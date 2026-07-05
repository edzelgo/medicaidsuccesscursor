-- ============================================================
-- MEDICAID SUCCESS — Phase 9
-- Harden referral partner data access:
--   • Remove direct SELECT on cases (metadata leak)
--   • Security-definer views are the ONLY referral window
--   • Timeline view exposes counts, never missing-item detail
--   • Service-role helper to resolve client email → user id
-- ============================================================

-- Referral partners must not read cases directly (metadata, docs, etc.)
drop policy if exists cases_referral_read on cases;

-- Recreate status view as security definer (owner bypasses cases RLS;
-- auth.uid() still scopes rows to the caller's referrals).
drop view if exists referral_case_view;

create view public.referral_case_view
with (security_invoker = false) as
select
  c.id,
  c.case_ref,
  c.status as stage,
  coalesce(jsonb_array_length(c.metadata -> 'completeness' -> 'missing_items'), 0)
    as missing_item_count,
  c.created_at,
  c.updated_at
from public.cases c
where c.referral_source_id = auth.uid();

grant select on public.referral_case_view to authenticated;

-- Counts-only activity timeline — never field labels or PHI.
drop view if exists referral_case_timeline;

create view public.referral_case_timeline
with (security_invoker = false) as
select
  c.id as case_id,
  c.case_ref,
  'referred'::text as event_type,
  c.created_at as event_at,
  null::int as missing_item_count
from public.cases c
where c.referral_source_id = auth.uid()

union all

select
  c.id,
  c.case_ref,
  case when ac.is_complete then 'check_complete' else 'check_incomplete' end,
  ac.checked_at,
  coalesce(jsonb_array_length(ac.missing_items), 0)
from public.application_checks ac
inner join public.cases c on c.id = ac.case_id
where c.referral_source_id = auth.uid();

grant select on public.referral_case_timeline to authenticated;

-- Resolve auth user id by email (submit-referral server action only).
create or replace function public.fn_user_id_by_email(p_email text)
returns uuid
language sql
security definer
set search_path = public, auth
as $$
  select id from auth.users where lower(email) = lower(trim(p_email)) limit 1;
$$;

revoke all on function public.fn_user_id_by_email(text) from public;
grant execute on function public.fn_user_id_by_email(text) to service_role;
