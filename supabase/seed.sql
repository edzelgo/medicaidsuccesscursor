-- ============================================================
-- MEDICAID SUCCESS — seed data
-- 1 org, 1 admin, 2 agents, 3 clients (complete / incomplete /
-- stale), 2 referral partners, 8 cases across all stages,
-- Medicaid-eligibility requirements, sample documents, checks,
-- email logs, automation events, leads, notes, messages.
-- All seeded users log in with password: Password123!
-- ============================================================

begin;

-- Disable triggers (audit, completeness queue, case_ref gen) so the
-- seed is deterministic; case_refs are provided explicitly below.
set session_replication_role = replica;

-- ------------------------------------------------------------
-- organization
-- ------------------------------------------------------------
insert into organizations (id, name, slug, settings) values (
  '11111111-1111-1111-1111-111111111111',
  'Medicaid Success',
  'medicaid-success',
  jsonb_build_object(
    'case_ref_prefix', 'MS',
    'branding', jsonb_build_object('primary_color', '#0f766e', 'accent_color', '#f59e0b', 'tone', 'professional-warm'),
    'email_sender', jsonb_build_object('name', 'Medicaid Success', 'email', 'no-reply@medicaidsuccess.com'),
    'chatbot_system_prompt', 'You are a friendly assistant for Medicaid Success, a Medicaid eligibility services company. Answer questions about the application process, required documents, and timelines. Never give legal advice. If a visitor wants to apply, guide them to /apply. If they want to speak to a person, offer the handoff.',
    'stage_labels', jsonb_build_object('new','New','incomplete','Incomplete','in_review','In Review','approved','Approved','submitted','Submitted','won','Won','lost','Lost','stale','Stale')
  )
);

-- ------------------------------------------------------------
-- auth users (local dev only; password Password123!)
-- ------------------------------------------------------------
insert into auth.users
  (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
   raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select
  u.id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
  u.email, crypt('Password123!', gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now()
from (values
  ('aaaaaaaa-0000-0000-0000-000000000001'::uuid, 'admin@medicaidsuccess.com'),
  ('aaaaaaaa-0000-0000-0000-000000000002'::uuid, 'maria.agent@medicaidsuccess.com'),
  ('aaaaaaaa-0000-0000-0000-000000000003'::uuid, 'devon.agent@medicaidsuccess.com'),
  ('aaaaaaaa-0000-0000-0000-000000000004'::uuid, 'rosa.client@example.com'),
  ('aaaaaaaa-0000-0000-0000-000000000005'::uuid, 'james.client@example.com'),
  ('aaaaaaaa-0000-0000-0000-000000000006'::uuid, 'linda.client@example.com'),
  ('aaaaaaaa-0000-0000-0000-000000000007'::uuid, 'partner@sunrisehomecare.com'),
  ('aaaaaaaa-0000-0000-0000-000000000008'::uuid, 'partner@baysidelaw.com')
) as u(id, email);

insert into auth.identities
  (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
select
  gen_random_uuid(), u.id, u.id::text, 'email',
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  now(), now(), now()
from auth.users u
where u.id::text like 'aaaaaaaa-%';

-- ------------------------------------------------------------
-- profiles
-- ------------------------------------------------------------
insert into profiles (id, organization_id, role, full_name, phone, is_approved) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'admin',    'Alex Rivera',        '305-555-0100', true),
  ('aaaaaaaa-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'agent',    'Maria Gonzalez',     '305-555-0101', true),
  ('aaaaaaaa-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'agent',    'Devon Carter',       '305-555-0102', true),
  ('aaaaaaaa-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'client',   'Rosa Martinez',      '786-555-0201', true),
  ('aaaaaaaa-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111', 'client',   'James Okafor',       '786-555-0202', true),
  ('aaaaaaaa-0000-0000-0000-000000000006', '11111111-1111-1111-1111-111111111111', 'client',   'Linda Tran',         '786-555-0203', true),
  ('aaaaaaaa-0000-0000-0000-000000000007', '11111111-1111-1111-1111-111111111111', 'referral', 'Sunrise Home Care',  '305-555-0301', true),
  ('aaaaaaaa-0000-0000-0000-000000000008', '11111111-1111-1111-1111-111111111111', 'referral', 'Bayside Elder Law',  '305-555-0302', true);

-- ------------------------------------------------------------
-- application requirements — Medicaid eligibility, client role
-- ------------------------------------------------------------
insert into application_requirements
  (organization_id, applies_to_role, field_key, field_label, field_type, is_required, sort_order)
values
  ('11111111-1111-1111-1111-111111111111', 'client', 'applicant_full_name',  'Applicant full legal name',        'form_field', true, 1),
  ('11111111-1111-1111-1111-111111111111', 'client', 'applicant_dob',        'Date of birth',                    'form_field', true, 2),
  ('11111111-1111-1111-1111-111111111111', 'client', 'applicant_ssn_last4',  'Last 4 digits of SSN',             'form_field', true, 3),
  ('11111111-1111-1111-1111-111111111111', 'client', 'household_size',       'Household size',                   'form_field', true, 4),
  ('11111111-1111-1111-1111-111111111111', 'client', 'monthly_income',       'Gross monthly income',             'form_field', true, 5),
  ('11111111-1111-1111-1111-111111111111', 'client', 'photo_id',             'Government-issued photo ID',       'document',   true, 6),
  ('11111111-1111-1111-1111-111111111111', 'client', 'proof_of_income',      'Proof of income (pay stub/award letter)', 'document', true, 7),
  ('11111111-1111-1111-1111-111111111111', 'client', 'bank_statement',       'Most recent bank statement',       'document',   true, 8),
  ('11111111-1111-1111-1111-111111111111', 'client', 'medicare_card',        'Medicare card (if applicable)',    'document',   false, 9),
  ('11111111-1111-1111-1111-111111111111', 'client', 'hipaa_authorization',  'HIPAA authorization signature',    'signature',  true, 10),
  ('11111111-1111-1111-1111-111111111111', 'referral', 'referral_contact_phone', 'Referral contact phone', 'form_field', true, 1);

-- ------------------------------------------------------------
-- cases — 8 across all stages
--   Rosa (complete, in_review), James (incomplete), Linda (stale)
-- ------------------------------------------------------------
insert into cases
  (id, organization_id, case_ref, customer_id, assigned_agent_id, referral_source_id,
   status, priority, metadata, created_at, updated_at)
values
  -- 1: new, just arrived, unassigned
  ('cccccccc-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'MS-2026-0001',
   'aaaaaaaa-0000-0000-0000-000000000004', null, null,
   'new', 'normal', '{}', now() - interval '2 hours', now() - interval '2 hours'),

  -- 2: incomplete — James, missing income doc + bank statement + signature
  ('cccccccc-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'MS-2026-0002',
   'aaaaaaaa-0000-0000-0000-000000000005', 'aaaaaaaa-0000-0000-0000-000000000002',
   'aaaaaaaa-0000-0000-0000-000000000007',
   'incomplete', 'high',
   jsonb_build_object(
     'applicant_full_name', 'James Okafor',
     'applicant_dob', '1958-03-14',
     'applicant_ssn_last4', '4821',
     'household_size', 2,
     'completeness', jsonb_build_object(
       'checked_at', (now() - interval '1 day')::text,
       'missing_items', jsonb_build_array(
         jsonb_build_object('field_key','monthly_income','field_label','Gross monthly income','field_type','form_field'),
         jsonb_build_object('field_key','proof_of_income','field_label','Proof of income (pay stub/award letter)','field_type','document'),
         jsonb_build_object('field_key','bank_statement','field_label','Most recent bank statement','field_type','document'),
         jsonb_build_object('field_key','hipaa_authorization','field_label','HIPAA authorization signature','field_type','signature')))),
   now() - interval '3 days', now() - interval '1 day'),

  -- 3: in_review — Rosa, everything complete
  ('cccccccc-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'MS-2026-0003',
   'aaaaaaaa-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-000000000002',
   'aaaaaaaa-0000-0000-0000-000000000007',
   'in_review', 'normal',
   jsonb_build_object(
     'applicant_full_name', 'Rosa Martinez',
     'applicant_dob', '1949-11-02',
     'applicant_ssn_last4', '7733',
     'household_size', 1,
     'monthly_income', 1480,
     'hipaa_authorization', true,
     'completeness', jsonb_build_object(
       'checked_at', (now() - interval '2 days')::text,
       'missing_items', jsonb_build_array())),
   now() - interval '10 days', now() - interval '2 days'),

  -- 4: approved — Devon's case
  ('cccccccc-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'MS-2026-0004',
   'aaaaaaaa-0000-0000-0000-000000000005', 'aaaaaaaa-0000-0000-0000-000000000003',
   'aaaaaaaa-0000-0000-0000-000000000008',
   'approved', 'normal',
   '{"applicant_full_name":"James Okafor","applicant_dob":"1958-03-14","applicant_ssn_last4":"4821","household_size":2,"monthly_income":2100,"hipaa_authorization":true}',
   now() - interval '20 days', now() - interval '4 days'),

  -- 5: submitted
  ('cccccccc-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111', 'MS-2026-0005',
   'aaaaaaaa-0000-0000-0000-000000000006', 'aaaaaaaa-0000-0000-0000-000000000003', null,
   'submitted', 'normal',
   '{"applicant_full_name":"Linda Tran","applicant_dob":"1952-06-21","applicant_ssn_last4":"9052","household_size":3,"monthly_income":1720,"hipaa_authorization":true}',
   now() - interval '30 days', now() - interval '6 days'),

  -- 6: won
  ('cccccccc-0000-0000-0000-000000000006', '11111111-1111-1111-1111-111111111111', 'MS-2026-0006',
   'aaaaaaaa-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-000000000002',
   'aaaaaaaa-0000-0000-0000-000000000008',
   'won', 'normal',
   '{"applicant_full_name":"Rosa Martinez","applicant_dob":"1949-11-02","applicant_ssn_last4":"7733","household_size":1,"monthly_income":1480,"hipaa_authorization":true}',
   now() - interval '60 days', now() - interval '12 days'),

  -- 7: lost
  ('cccccccc-0000-0000-0000-000000000007', '11111111-1111-1111-1111-111111111111', 'MS-2026-0007',
   'aaaaaaaa-0000-0000-0000-000000000005', 'aaaaaaaa-0000-0000-0000-000000000003', null,
   'lost', 'low',
   '{"applicant_full_name":"James Okafor","applicant_dob":"1958-03-14"}',
   now() - interval '75 days', now() - interval '40 days'),

  -- 8: stale — Linda, no response for 15 days
  ('cccccccc-0000-0000-0000-000000000008', '11111111-1111-1111-1111-111111111111', 'MS-2026-0008',
   'aaaaaaaa-0000-0000-0000-000000000006', 'aaaaaaaa-0000-0000-0000-000000000002',
   'aaaaaaaa-0000-0000-0000-000000000007',
   'stale', 'urgent',
   jsonb_build_object(
     'applicant_full_name', 'Linda Tran',
     'applicant_dob', '1952-06-21',
     'completeness', jsonb_build_object(
       'checked_at', (now() - interval '15 days')::text,
       'missing_items', jsonb_build_array(
         jsonb_build_object('field_key','applicant_ssn_last4','field_label','Last 4 digits of SSN','field_type','form_field'),
         jsonb_build_object('field_key','household_size','field_label','Household size','field_type','form_field'),
         jsonb_build_object('field_key','monthly_income','field_label','Gross monthly income','field_type','form_field'),
         jsonb_build_object('field_key','photo_id','field_label','Government-issued photo ID','field_type','document'),
         jsonb_build_object('field_key','proof_of_income','field_label','Proof of income (pay stub/award letter)','field_type','document'),
         jsonb_build_object('field_key','bank_statement','field_label','Most recent bank statement','field_type','document'),
         jsonb_build_object('field_key','hipaa_authorization','field_label','HIPAA authorization signature','field_type','signature')))),
   now() - interval '25 days', now() - interval '15 days');

-- Keep generated refs ahead of seeded ones
select setval('case_ref_seq', 8);

-- ------------------------------------------------------------
-- documents
-- ------------------------------------------------------------
insert into documents
  (id, case_id, organization_id, uploaded_by, storage_path, doc_type, ai_extraction, review_status, created_at)
values
  -- Rosa in_review: full doc set, approved
  ('dddddddd-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000003',
   '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000004',
   '11111111-1111-1111-1111-111111111111/cccccccc-0000-0000-0000-000000000003/photo_id/drivers-license.pdf',
   'photo_id',
   '{"name":"Rosa Martinez","dob":"1949-11-02","id_number":"M652-***","expires":"2028-11-02","anomalies":[]}',
   'approved', now() - interval '9 days'),
  ('dddddddd-0000-0000-0000-000000000002', 'cccccccc-0000-0000-0000-000000000003',
   '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000004',
   '11111111-1111-1111-1111-111111111111/cccccccc-0000-0000-0000-000000000003/proof_of_income/ssa-award-letter.pdf',
   'proof_of_income',
   '{"income_type":"SSA award","monthly_amount":1480,"year":2026,"anomalies":[]}',
   'approved', now() - interval '9 days'),
  ('dddddddd-0000-0000-0000-000000000003', 'cccccccc-0000-0000-0000-000000000003',
   '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000004',
   '11111111-1111-1111-1111-111111111111/cccccccc-0000-0000-0000-000000000003/bank_statement/june-statement.pdf',
   'bank_statement',
   '{"institution":"Chase","period":"2026-06","ending_balance":1893.22,"anomalies":[]}',
   'approved', now() - interval '8 days'),

  -- James incomplete: photo ID pending AI review
  ('dddddddd-0000-0000-0000-000000000004', 'cccccccc-0000-0000-0000-000000000002',
   '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000005',
   '11111111-1111-1111-1111-111111111111/cccccccc-0000-0000-0000-000000000002/photo_id/state-id.jpg',
   'photo_id',
   '{"name":"James Okafor","dob":"1958-03-14","anomalies":["low image quality"]}',
   'pending', now() - interval '2 days'),

  -- Stale case: one flagged doc (counts as missing)
  ('dddddddd-0000-0000-0000-000000000005', 'cccccccc-0000-0000-0000-000000000008',
   '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000006',
   '11111111-1111-1111-1111-111111111111/cccccccc-0000-0000-0000-000000000008/photo_id/expired-id.jpg',
   'photo_id',
   '{"name":"Linda Tran","dob":"1952-06-21","expires":"2024-01-15","anomalies":["document expired"]}',
   'flagged', now() - interval '20 days');

-- ------------------------------------------------------------
-- application checks (history)
-- ------------------------------------------------------------
insert into application_checks
  (case_id, organization_id, checked_at, is_complete, missing_items, triggered_by)
values
  ('cccccccc-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111',
   now() - interval '3 days', false,
   '[{"field_key":"monthly_income","field_label":"Gross monthly income","field_type":"form_field"},
     {"field_key":"photo_id","field_label":"Government-issued photo ID","field_type":"document"},
     {"field_key":"proof_of_income","field_label":"Proof of income (pay stub/award letter)","field_type":"document"},
     {"field_key":"bank_statement","field_label":"Most recent bank statement","field_type":"document"},
     {"field_key":"hipaa_authorization","field_label":"HIPAA authorization signature","field_type":"signature"}]',
   'submission'),
  ('cccccccc-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111',
   now() - interval '1 day', false,
   '[{"field_key":"monthly_income","field_label":"Gross monthly income","field_type":"form_field"},
     {"field_key":"proof_of_income","field_label":"Proof of income (pay stub/award letter)","field_type":"document"},
     {"field_key":"bank_statement","field_label":"Most recent bank statement","field_type":"document"},
     {"field_key":"hipaa_authorization","field_label":"HIPAA authorization signature","field_type":"signature"}]',
   'update'),
  ('cccccccc-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111',
   now() - interval '2 days', true, '[]', 'update'),
  ('cccccccc-0000-0000-0000-000000000008', '11111111-1111-1111-1111-111111111111',
   now() - interval '15 days', false,
   '[{"field_key":"applicant_ssn_last4","field_label":"Last 4 digits of SSN","field_type":"form_field"},
     {"field_key":"household_size","field_label":"Household size","field_type":"form_field"},
     {"field_key":"monthly_income","field_label":"Gross monthly income","field_type":"form_field"},
     {"field_key":"photo_id","field_label":"Government-issued photo ID","field_type":"document"},
     {"field_key":"proof_of_income","field_label":"Proof of income (pay stub/award letter)","field_type":"document"},
     {"field_key":"bank_statement","field_label":"Most recent bank statement","field_type":"document"},
     {"field_key":"hipaa_authorization","field_label":"HIPAA authorization signature","field_type":"signature"}]',
   'cron');

-- ------------------------------------------------------------
-- email notifications
-- ------------------------------------------------------------
insert into email_notifications
  (organization_id, case_id, recipient_profile_id, recipient_email, template_key,
   subject, status, provider_message_id, sent_at, created_at)
values
  ('11111111-1111-1111-1111-111111111111', 'cccccccc-0000-0000-0000-000000000002',
   'aaaaaaaa-0000-0000-0000-000000000005', 'james.client@example.com', 'incomplete_client',
   'Action needed: 4 item(s) to finish your application', 'opened',
   'resend_msg_001', now() - interval '1 day', now() - interval '1 day'),
  ('11111111-1111-1111-1111-111111111111', 'cccccccc-0000-0000-0000-000000000002',
   'aaaaaaaa-0000-0000-0000-000000000002', 'maria.agent@medicaidsuccess.com', 'incomplete_agent',
   '[Case MS-2026-0002] Incomplete — 4 missing item(s)', 'sent',
   'resend_msg_002', now() - interval '1 day', now() - interval '1 day'),
  ('11111111-1111-1111-1111-111111111111', 'cccccccc-0000-0000-0000-000000000002',
   'aaaaaaaa-0000-0000-0000-000000000007', 'partner@sunrisehomecare.com', 'incomplete_referral',
   'Update on your referral: James — pending items', 'sent',
   'resend_msg_003', now() - interval '1 day', now() - interval '1 day'),
  ('11111111-1111-1111-1111-111111111111', 'cccccccc-0000-0000-0000-000000000003',
   'aaaaaaaa-0000-0000-0000-000000000004', 'rosa.client@example.com', 'complete_confirmation',
   'You''re all set — application received in full', 'sent',
   'resend_msg_004', now() - interval '2 days', now() - interval '2 days'),
  ('11111111-1111-1111-1111-111111111111', 'cccccccc-0000-0000-0000-000000000008',
   'aaaaaaaa-0000-0000-0000-000000000006', 'linda.client@example.com', 'incomplete_client',
   'Action needed: 7 item(s) to finish your application', 'failed',
   null, null, now() - interval '15 days'),
  ('11111111-1111-1111-1111-111111111111', null,
   'aaaaaaaa-0000-0000-0000-000000000004', 'rosa.client@example.com', 'welcome_client',
   'Welcome to Medicaid Success', 'sent',
   'resend_msg_005', now() - interval '10 days', now() - interval '10 days');

-- ------------------------------------------------------------
-- automation events
-- ------------------------------------------------------------
insert into automation_events (organization_id, event_type, payload, status, attempts, created_at) values
  ('11111111-1111-1111-1111-111111111111', 'application.check_completeness',
   '{"case_id":"cccccccc-0000-0000-0000-000000000002","trigger":"update"}', 'sent', 1, now() - interval '1 day'),
  ('11111111-1111-1111-1111-111111111111', 'application.completed',
   '{"case_id":"cccccccc-0000-0000-0000-000000000003"}', 'sent', 1, now() - interval '2 days'),
  ('11111111-1111-1111-1111-111111111111', 'application.check_completeness',
   '{"case_id":"cccccccc-0000-0000-0000-000000000008","trigger":"cron"}', 'failed', 3, now() - interval '15 days'),
  ('11111111-1111-1111-1111-111111111111', 'application.check_completeness',
   '{"case_id":"cccccccc-0000-0000-0000-000000000001","trigger":"submission"}', 'pending', 0, now() - interval '2 hours');

-- ------------------------------------------------------------
-- leads, notes, messages
-- ------------------------------------------------------------
insert into leads (organization_id, name, email, phone, source, message) values
  ('11111111-1111-1111-1111-111111111111', 'Carmen Diaz', 'carmen.d@example.com', '786-555-0400',
   'contact_form', 'My mother needs help applying for long-term care Medicaid. What documents do we need?'),
  ('11111111-1111-1111-1111-111111111111', 'Robert Chen', 'r.chen@example.com', null,
   'chatbot', 'Asked about income limits for 2026; qualified, interested in applying.');

insert into case_notes (case_id, author_id, body, visibility, created_at) values
  ('cccccccc-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000002',
   'Called James — he will upload the bank statement this week. Income doc pending from SSA.', 'internal', now() - interval '20 hours'),
  ('cccccccc-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000002',
   'All documents verified. Ready for eligibility pre-screen.', 'internal', now() - interval '2 days'),
  ('cccccccc-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000002',
   'Your application is complete and now in review — we''ll update you within 5 business days.', 'shared', now() - interval '2 days');

insert into messages (case_id, sender_id, body, read_at, created_at) values
  ('cccccccc-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000005',
   'Hi, I''m having trouble finding my most recent bank statement. Does a printout from the branch work?', now() - interval '22 hours', now() - interval '23 hours'),
  ('cccccccc-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000002',
   'Yes — a stamped branch printout is fine. Upload it under "Bank statement" and we''ll take it from there.', null, now() - interval '21 hours');

-- ------------------------------------------------------------
-- sample chatbot conversation
-- ------------------------------------------------------------
insert into chat_conversations (id, organization_id, visitor_id, created_at) values
  ('eeeeeeee-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'visitor_abc123', now() - interval '5 hours');

insert into chat_messages (conversation_id, role, content, created_at) values
  ('eeeeeeee-0000-0000-0000-000000000001', 'user', 'What are the income limits for Medicaid in Florida?', now() - interval '5 hours'),
  ('eeeeeeee-0000-0000-0000-000000000001', 'assistant', 'For 2026, the individual income limit for long-term care Medicaid in Florida is $2,901/month. If you''re over the limit, a qualified income trust may help — our team handles that as part of the application. Would you like to start an application?', now() - interval '5 hours'),
  ('eeeeeeee-0000-0000-0000-000000000001', 'user', 'Yes, how do I start?', now() - interval '5 hours'),
  ('eeeeeeee-0000-0000-0000-000000000001', 'assistant', 'Great — you can begin at medicaidsuccess.com/apply. It takes about 10 minutes and your progress is saved automatically.', now() - interval '5 hours');

set session_replication_role = origin;

commit;
