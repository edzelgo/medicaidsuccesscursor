-- ============================================================
-- MEDICAID SUCCESS — Phase 10
-- Chat handoff flag + document extraction queue trigger
-- ============================================================

alter table chat_conversations
  add column if not exists needs_human boolean not null default false,
  add column if not exists metadata jsonb not null default '{}';

create index if not exists idx_chat_conversations_handoff
  on chat_conversations (organization_id, needs_human, created_at desc)
  where needs_human = true;

-- Queue AI document extraction on every new upload (nothing auto-approves).
create or replace function fn_queue_document_extract()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.ai_extraction is not null then
    return new;
  end if;

  insert into automation_events (organization_id, event_type, payload, status)
  values (
    new.organization_id,
    'document.extract',
    jsonb_build_object('document_id', new.id, 'case_id', new.case_id),
    'pending'
  );
  return new;
end;
$$;

drop trigger if exists trg_document_extract on documents;
create trigger trg_document_extract
  after insert on documents
  for each row execute function fn_queue_document_extract();
