# Make.com automation guide

Medicaid Success uses a **webhook-first outbox** pattern: the database writes rows to
`automation_events` with `status = 'pending'`. Make.com (or a cron job) polls or receives
webhooks, invokes the matching Supabase Edge Function, then marks the event `sent` or `failed`.

This keeps business logic in Edge Functions (TypeScript, tested, version-controlled) while
Make.com handles scheduling, retries, and integrations (Slack, CRM, spreadsheets, etc.).

## Architecture

```
Postgres trigger / cron
        │
        ▼
 automation_events (pending)
        │
        ▼
   Make.com scenario
        │
        ├──► POST /functions/v1/check-application
        ├──► POST /functions/v1/extract-document
        ├──► POST /functions/v1/escalation-cron
        └──► (optional) Slack, Google Sheets, task tools…
        │
        ▼
 Mark event sent / failed in Supabase
```

**Auth:** every Edge Function call uses the Supabase **service role key** in the
`Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY>` header. Never expose this key in the
browser or client apps.

**Base URL (local):** `http://127.0.0.1:54321/functions/v1`  
**Base URL (prod):** `https://<project-ref>.supabase.co/functions/v1`

---

## Scenario 1 — Process the automation outbox (recommended)

Run every **1–5 minutes** (Make.com scheduler or Supabase webhook on insert).

### Step 1 — List pending events

**HTTP module → Supabase REST** (or Postgres module):

```
GET /rest/v1/automation_events?status=eq.pending&order=created_at.asc&limit=25
Headers:
  apikey: <SERVICE_ROLE_KEY>
  Authorization: Bearer <SERVICE_ROLE_KEY>
```

### Step 2 — Router on `event_type`

| `event_type` | Edge Function | POST body |
|---|---|---|
| `application.check_completeness` | `check-application` | `{ "case_id": "<payload.case_id>", "trigger": "<payload.trigger or update>" }` |
| `document.extract` | `extract-document` | `{ "document_id": "<payload.document_id>" }` |
| `application.completed` | *(your choice)* | Notify Slack, update external CRM, etc. |
| `referral.submitted` | *(your choice)* | Alert intake team |
| `lead.created` | *(your choice)* | Push to marketing CRM |
| `escalation.reminder_48h` | *(optional)* | Slack agent channel |
| `escalation.call_required` | *(optional)* | Create call task in external tool |
| `escalation.moved_stale` | *(optional)* | Log for reporting |

### Step 3 — Invoke the function

**HTTP module → Make a request**

```
URL:     {{SUPABASE_URL}}/functions/v1/check-application
Method:  POST
Headers:
  Authorization: Bearer {{SERVICE_ROLE_KEY}}
  Content-Type: application/json
Body:    { "case_id": "{{payload.case_id}}", "trigger": "update" }
```

Repeat with the appropriate URL/body per event type.

### Step 4 — Update event status

On HTTP 200:

```
PATCH /rest/v1/automation_events?id=eq.{{event.id}}
Body: { "status": "sent", "attempts": {{event.attempts + 1}} }
```

On failure:

```
PATCH …
Body: {
  "status": "failed",
  "attempts": {{event.attempts + 1}},
  "last_error": "{{http.status}} {{http.body}}"
}
```

Failed events appear in **Admin → Automations** with a **Retry** button.

---

## Scenario 2 — Daily escalation cron

Run once per day (e.g. 8:00 AM America/New_York).

**HTTP module:**

```
POST {{SUPABASE_URL}}/functions/v1/escalation-cron
Authorization: Bearer {{SERVICE_ROLE_KEY}}
Content-Type: application/json
Body: {}
```

Optional body:

```json
{ "organization_id": "<uuid>", "dry_run": true }
```

`dry_run: true` returns counts without writing — useful for testing.

### What the cron does

| Age since first incomplete notice | Action |
|---|---|
| **T+48h** | Re-runs `check-application` (client reminder #2 if 24h dedupe allows), adds `follow-up` tag |
| **T+5d** | Sets priority `urgent`, adds `call-required` tag, internal system note |
| **T+14d** | Moves case to **Stale**, emails referral partner (`referral_stale` template, counts only) |

Escalation anchor = first `incomplete_client` email, else `metadata.completeness.checked_at`, else `cases.updated_at`.

Cases with an admin **completeness exception** are skipped.

Agent visibility: **Agent → Follow-ups** (`/agent/followups`).

---

## Scenario 3 — Email delivery webhooks (Resend)

Already implemented at `POST /api/webhooks/email` on the Next.js app.

Point Resend's webhook to:

```
https://<your-domain>/api/webhooks/email
```

Events update `email_notifications.status` (`opened`, `bounced`, etc.).

---

## Scenario 4 — Email via Make instead of Resend

Set Supabase secrets:

```bash
supabase secrets set EMAIL_PROVIDER=make_webhook MAKE_WEBHOOK_URL=https://hook.us1.make.com/...
```

The `sendEmail()` helper in Edge Functions POSTs `{ to, subject, html, text }` to your Make
webhook. Build a Make scenario that receives the webhook and sends via Gmail/Outlook.

---

## Environment & secrets

Set on Supabase (Edge Functions):

```bash
supabase secrets set \\
  APP_URL=https://medicaidsuccess.com \\
  ANTHROPIC_API_KEY=sk-... \\
  EMAIL_PROVIDER=resend \\
  RESEND_API_KEY=re_... \\
  EMAIL_FROM="Medicaid Success <no-reply@medicaidsuccess.com>" \\
  MAKE_WEBHOOK_URL=https://hook.us1.make.com/...
```

Set on Next.js (`.env.local` / Vercel):

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
APP_URL=
RESEND_WEBHOOK_SECRET=
```

---

## Local testing (curl)

```bash
# Completeness engine
curl -X POST http://127.0.0.1:54321/functions/v1/check-application \\
  -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"case_id":"cccccccc-0000-0000-0000-000000000002","trigger":"manual"}'

# Document extraction
curl -X POST http://127.0.0.1:54321/functions/v1/extract-document \\
  -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"document_id":"dddddddd-0000-0000-0000-000000000004"}'

# Escalation cron (dry run)
curl -X POST http://127.0.0.1:54321/functions/v1/escalation-cron \\
  -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"dry_run":true}'

# Chatbot
curl -X POST http://127.0.0.1:54321/functions/v1/chatbot \\
  -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"message":"What are the income limits?","visitor_id":"test_visitor_12345678"}'
```

Serve functions locally:

```bash
supabase functions serve check-application extract-document escalation-cron chatbot summarize-case --env-file .env.local
```

---

## Event reference (all `automation_events.event_type` values)

| Event | Source | Typical Make action |
|---|---|---|
| `application.check_completeness` | DB trigger on case/doc change | Invoke `check-application` |
| `document.extract` | DB trigger on document upload | Invoke `extract-document` |
| `application.completed` | `check-application` when complete | Celebrate / notify ops |
| `referral.submitted` | Referral portal action | Alert intake |
| `lead.created` | Contact form action | CRM / nurture sequence |
| `escalation.reminder_48h` | `escalation-cron` | Optional Slack nudge |
| `escalation.call_required` | `escalation-cron` | Create call task |
| `escalation.moved_stale` | `escalation-cron` | Reporting / partner comms |

---

## Security checklist

- Service role key **server-side only** (Make.com vault, Supabase secrets, Next.js server env).
- RLS enforces tenant isolation — Edge Functions use service role but scope queries by org/case.
- No PHI in email bodies, webhook payloads, or Make.com logs — use `case_ref` last-4 only.
- Resend webhook verifies HMAC signature when `RESEND_WEBHOOK_SECRET` is set.
