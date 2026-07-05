-- Phase 7/8: case tags used by admin case record and pipeline filters
alter table cases add column if not exists tags text[] not null default '{}';

create index if not exists idx_cases_tags on cases using gin (tags);
