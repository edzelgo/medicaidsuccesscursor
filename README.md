# Medicaid Success

Full-stack multi-role AI client portal + Bolt-style CRM + completeness email
engine for Medicaid eligibility services.

**Stack:** Next.js 14+ (App Router, TypeScript strict), Tailwind, shadcn/ui,
React Email, Supabase (Postgres, Auth, Storage, Edge Functions, Realtime),
Anthropic Claude (server-side only), webhook-first Make.com automation.

## Build phases

- [x] Phase 1 — Migrations + RLS + triggers + seed *(approved)*
- [x] Phase 2 — Auth + role routing + layout shells *(approved)*
- [x] Phase 3 — Marketing site *(approved)*
- [x] Phase 4 — Client portal *(approved)*
- [x] Phase 5 — Completeness engine Edge Function + email system *(approved)*
- [x] Phase 6 — Agent portal *(approved)*
- [x] Phase 7 — Admin CRM: pipeline + case record *(approved)*
- [x] **Phase 8** — Admin CRM: remaining tabs *(approved)*
- [x] **Phase 9** — Referral portal + security-definer view *(approved)*
- [x] **Phase 10** — AI: chatbot + widget embed, document extraction, summarizer *(approved)*
- [x] **Phase 11** — Escalation cron + Make.com docs *(approved)*
- [x] **Phase 12** — Messaging (Realtime) + polish pass *(approved — build complete)*

## Database

```
supabase/
  migrations/
    20260705000001_master_schema.sql    # 11 core tables, triggers, RLS, storage bucket
    20260705000002_completeness_engine.sql  # requirements/checks/email log, queue triggers, referral view
    20260705000003_profile_bootstrap.sql    # auto-create profile on auth signup
    20260705000004_requirements_member_read.sql  # org members read requirements config
    20260705000005_case_tags.sql               # cases.tags for pipeline filters + case record
    20260705000006_referral_portal_security.sql  # security-definer views, drop direct case access
    20260705000007_ai_features.sql               # chat handoff + document.extract queue trigger
    20260705000008_escalation_templates.sql      # referral_stale email template key
    20260705000009_messages_realtime.sql         # Realtime publication on messages
  functions/
    check-application/                  # completeness engine (evaluate, dedupe, email, advance)
    chatbot/                            # public FAQ assistant + lead capture + handoff
    extract-document/                   # Claude doc intelligence → ai_extraction (human review)
    summarize-case/                     # client-safe case summary for portal sharing
    escalation-cron/                  # T+48h / T+5d / T+14d incomplete cadence
    _shared/                            # sendEmail() provider abstraction + email templates
  seed.sql                              # 1 org, 8 users, 8 cases, requirements, docs, checks, emails
```

Test the engine locally:

```bash
supabase functions serve check-application --env-file .env.local
curl -X POST http://127.0.0.1:54321/functions/v1/check-application \
  -H "Authorization: Bearer $SERVICE_ROLE_KEY" -H "Content-Type: application/json" \
  -d '{"case_id":"cccccccc-0000-0000-0000-000000000002","trigger":"manual"}'
```

AI functions (set `ANTHROPIC_API_KEY` in Supabase secrets first):

```bash
supabase functions serve chatbot extract-document summarize-case --env-file .env.local
# Embeddable widget script: http://localhost:3000/widget.js
# On-site chat: floating button on all marketing pages
```

## Make.com automation

See **[docs/make-com-automation.md](docs/make-com-automation.md)** for the full webhook-first guide:
outbox polling, daily escalation cron, email provider swap, and curl test commands.

```bash
# Daily escalation (dry run — no writes)
curl -X POST http://127.0.0.1:54321/functions/v1/escalation-cron \
  -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
  -H "Content-Type: application/json" \
  -d '{"dry_run":true}'
```

### Realtime messaging

Client ↔ agent threads use Supabase Realtime on the `messages` table. Open `/portal/messages`
as a client or the **Client messages** panel on an agent case record — both update live.

## Deploy to a live site

Full step-by-step: **[docs/deploy.md](docs/deploy.md)** (Supabase Cloud + Vercel).

Summary:

1. Create a Supabase project → `supabase link` → `supabase db push` → run `seed.sql` in SQL Editor
2. `supabase functions deploy` (all five functions) + `supabase secrets set APP_URL=...`
3. Push repo to GitHub → import on Vercel → add env vars from Supabase API settings
4. Set Supabase Auth **Site URL** + **Redirect URLs** to your Vercel domain

Demo logins after seed: password **`Password123!`** (see table below).

## Running locally

```bash
npm install
supabase start
supabase db reset            # runs migrations + seed.sql
cp .env.example .env.local   # fill in keys from `supabase status`
npm run dev
```

Seeded logins (password `Password123!`):


| Role     | Email                                                                                                                                                                                                               |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Admin    | [admin@medicaidsuccess.com](mailto:admin@medicaidsuccess.com)                                                                                                                                                       |
| Agent    | [maria.agent@medicaidsuccess.com](mailto:maria.agent@medicaidsuccess.com), [devon.agent@medicaidsuccess.com](mailto:devon.agent@medicaidsuccess.com)                                                                |
| Client   | [rosa.client@example.com](mailto:rosa.client@example.com) (complete), [james.client@example.com](mailto:james.client@example.com) (incomplete), [linda.client@example.com](mailto:linda.client@example.com) (stale) |
| Referral | [partner@sunrisehomecare.com](mailto:partner@sunrisehomecare.com), [partner@baysidelaw.com](mailto:partner@baysidelaw.com)                                                                                          |


## Environment

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ANTHROPIC_API_KEY=
RESEND_API_KEY=
EMAIL_PROVIDER=resend        # resend | make_webhook
MAKE_WEBHOOK_URL=
APP_URL=
```

