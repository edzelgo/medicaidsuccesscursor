-- ============================================================
-- MEDICAID SUCCESS — Phase 2, migration 0003
-- Auto-create a profile row on auth signup.
-- Self-signup only produces client or referral profiles; agents
-- and admins are invited from /admin/team (Phase 8) and get their
-- role set by the service role. Referral partners start
-- unapproved (is_approved = false) pending admin review.
-- ============================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  org uuid;
  requested_role text;
begin
  -- v1 is single-tenant: attach to the first (only) organization.
  select id into org from organizations order by created_at limit 1;
  if org is null then
    raise exception 'No organization exists; run the seed first';
  end if;

  requested_role := coalesce(new.raw_user_meta_data ->> 'role', 'client');
  -- Privilege guard: self-signup can never mint admin/agent accounts.
  if requested_role not in ('client', 'referral') then
    requested_role := 'client';
  end if;

  insert into profiles (id, organization_id, role, full_name, is_approved)
  values (
    new.id,
    org,
    requested_role,
    new.raw_user_meta_data ->> 'full_name',
    requested_role <> 'referral'   -- partners await admin approval
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
