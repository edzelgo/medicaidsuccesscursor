-- ============================================================
-- MEDICAID SUCCESS — Phase 1, migration 0002
-- Completeness engine: application_requirements,
-- application_checks, email_notifications, queue triggers,
-- referral_case_view (security definer) + RLS.
-- ============================================================

-- ------------------------------------------------------------
-- application_requirements
-- What "complete" means, per org and per role. Admins edit these
-- rows from /admin/requirements — no redeploys.
-- ------------------------------------------------------------
create table application_requirements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id),
  applies_to_role text not null check (applies_to_role in ('client','agent','referral')),
  field_key text not null,            -- e.g. 'applicant_dob', 'bank_statement', 'hipaa_authorization'
  field_label text not null,          -- human-readable, used in emails
  field_type text not null check (field_type in ('form_field','document','signature')),
  is_required boolean not null default true,
  sort_order int not null default 0,
  unique (organization_id, applies_to_role, field_key)
);

create index idx_app_requirements_lookup
  on application_requirements (organization_id, applies_to_role, is_required, sort_order);

-- ------------------------------------------------------------
-- application_checks — snapshot of every completeness check
-- ------------------------------------------------------------
create table application_checks (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references cases(id) on delete cascade,
  organization_id uuid not null references organizations(id),
  checked_at timestamptz not null default now(),
  is_complete boolean not null,
  missing_items jsonb not null default '[]',   -- [{field_key, field_label, field_type}]
  triggered_by text not null check (triggered_by in ('submission','update','manual','cron'))
);

create index idx_app_checks_case on application_checks (case_id, checked_at desc);
create index idx_app_checks_org on application_checks (organization_id, checked_at desc);

-- ------------------------------------------------------------
-- email_notifications — every outbound email (outbox + dedupe)
-- ------------------------------------------------------------
create table email_notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id),
  case_id uuid references cases(id) on delete set null,
  recipient_profile_id uuid references profiles(id),
  recipient_email text not null,
  template_key text not null check (template_key in (
    'incomplete_client','incomplete_agent','incomplete_referral','complete_confirmation',
    'welcome_client','partner_approved','agent_invite','doc_request','stage_changed_client')),
  subject text,
  status text not null default 'queued'
    check (status in ('queued','sent','failed','bounced','opened')),
  provider_message_id text,
  error_detail text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

-- Anti-spam dedupe: "same template to same recipient on same case in
-- the last 24h?" resolves via one index range scan.
create index idx_email_dedupe
  on email_notifications (case_id, recipient_profile_id, template_key, created_at desc);
create index idx_email_org_status
  on email_notifications (organization_id, status, created_at desc);
create index idx_email_provider_message
  on email_notifications (provider_message_id);   -- webhook status updates

-- ------------------------------------------------------------
-- Queue triggers — enqueue a completeness check on every
-- submission/update. Triggers stay tiny and never call the
-- network; the check-application Edge Function consumes the
-- automation_events outbox.
-- ------------------------------------------------------------

-- Case-level: insert, or change to form data / status.
create or replace function fn_queue_completeness_check()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- Loop guard: the check-application function writes its result
  -- into metadata.completeness. Compare metadata EXCLUDING that key —
  -- if nothing else changed (and status didn't change), this update
  -- came from the engine (or is a no-op) and must not re-enqueue,
  -- or the engine would trigger itself forever.
  if TG_OP = 'UPDATE'
     and (new.metadata - 'completeness') is not distinct from (old.metadata - 'completeness')
     and new.status is not distinct from old.status then
    return new;
  end if;

  insert into automation_events (organization_id, event_type, payload, status)
  values (
    new.organization_id,
    'application.check_completeness',
    jsonb_build_object(
      'case_id', new.id,
      'trigger', case when TG_OP = 'INSERT' then 'submission' else 'update' end
    ),
    'pending'
  );
  return new;
end;
$$;

create trigger trg_case_completeness
  after insert or update of metadata, status on cases
  for each row execute function fn_queue_completeness_check();

-- Document-level: looks up the parent case's id/org from the row.
create or replace function fn_queue_completeness_check_from_document()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into automation_events (organization_id, event_type, payload, status)
  values (
    new.organization_id,
    'application.check_completeness',
    jsonb_build_object('case_id', new.case_id, 'trigger', 'update'),
    'pending'
  );
  return new;
end;
$$;

create trigger trg_document_completeness
  after insert or update of review_status on documents
  for each row execute function fn_queue_completeness_check_from_document();

-- ------------------------------------------------------------
-- referral_case_view — the ONLY way referral partners see cases.
-- Security-definer semantics (owner bypasses cases RLS); the view
-- itself filters to the caller's referrals and exposes only
-- status-level columns: case_ref, stage, missing-item count,
-- timestamps. Never metadata, documents, or message content.
-- ------------------------------------------------------------
create view referral_case_view as
select
  c.id,
  c.case_ref,
  c.status as stage,
  coalesce(jsonb_array_length(c.metadata -> 'completeness' -> 'missing_items'), 0)
    as missing_item_count,
  c.created_at,
  c.updated_at
from cases c
where c.referral_source_id = auth.uid();

grant select on referral_case_view to authenticated;

-- ------------------------------------------------------------
-- RLS
--   requirements: admin CRUD, agent read (spec: no requirements
--     CRUD for agents);
--   checks: admin org-wide, assigned agent, case's client (read);
--   email log: admin org-wide, agent for own cases only;
--   referral partners get NO row access to any of these — counts
--   surface only through referral_case_view.
--   All writes come from service-role Edge Functions.
-- ------------------------------------------------------------
alter table application_requirements enable row level security;
alter table application_checks       enable row level security;
alter table email_notifications      enable row level security;

create policy app_requirements_admin_all on application_requirements
  for all using (organization_id = fn_current_org_id() and fn_current_role() = 'admin');
create policy app_requirements_agent_read on application_requirements
  for select using (organization_id = fn_current_org_id() and fn_current_role() = 'agent');

create policy app_checks_admin_read on application_checks
  for select using (organization_id = fn_current_org_id() and fn_current_role() = 'admin');
create policy app_checks_agent_read on application_checks
  for select using (exists (
    select 1 from cases c where c.id = case_id and c.assigned_agent_id = auth.uid()));
create policy app_checks_client_read on application_checks
  for select using (exists (
    select 1 from cases c where c.id = case_id and c.customer_id = auth.uid()));

create policy email_notifications_admin_read on email_notifications
  for select using (organization_id = fn_current_org_id() and fn_current_role() = 'admin');
create policy email_notifications_agent_read on email_notifications
  for select using (exists (
    select 1 from cases c where c.id = case_id and c.assigned_agent_id = auth.uid()));
