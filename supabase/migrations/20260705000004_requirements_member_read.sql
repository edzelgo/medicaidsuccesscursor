-- ============================================================
-- MEDICAID SUCCESS — Phase 4, migration 0004
-- Clients (and referral partners) need to READ the requirements
-- config: the portal renders document upload slots and checklist
-- labels from it. Requirements contain no PII — just field
-- definitions — so org-wide read is safe. CRUD stays admin-only.
-- ============================================================

drop policy if exists app_requirements_agent_read on application_requirements;

create policy app_requirements_member_read on application_requirements
  for select using (organization_id = fn_current_org_id());
