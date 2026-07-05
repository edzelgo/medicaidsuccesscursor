-- ============================================================
-- MEDICAID SUCCESS — Phase 11
-- Allow referral_stale template for T+14d escalation emails
-- ============================================================

alter table email_notifications
  drop constraint if exists email_notifications_template_key_check;

alter table email_notifications
  add constraint email_notifications_template_key_check
  check (template_key in (
    'incomplete_client', 'incomplete_agent', 'incomplete_referral', 'complete_confirmation',
    'welcome_client', 'partner_approved', 'agent_invite', 'doc_request', 'stage_changed_client',
    'referral_stale'
  ));
