# Deploy Medicaid Success (Supabase + Vercel)

This app needs **two hosts**:

| Part | Host | What runs there |
|------|------|-----------------|
| **Frontend** | [Vercel](https://vercel.com) | Next.js (marketing, portals, admin CRM) |
| **Backend** | [Supabase Cloud](https://supabase.com) | Postgres, Auth, Storage, Edge Functions, Realtime |

Estimated time: **30–45 minutes** the first time.

---

## 0. Prerequisites (install once)

On Windows, open **PowerShell** and install:

1. **Node.js 20 LTS** — https://nodejs.org/ (includes `npm`)
2. **Supabase CLI** — https://supabase.com/docs/guides/cli/getting-started  
   ```powershell
   scoop install supabase
   # or: npm install -g supabase
   ```
3. **Git** — https://git-scm.com/
4. Accounts (free tiers are fine):
   - [supabase.com](https://supabase.com)
   - [vercel.com](https://vercel.com)
   - [github.com](https://github.com) (to connect Vercel)

Verify:

```powershell
node -v
npm -v
supabase --version
git --version
```

---

## 1. Supabase Cloud project

### Create project

1. Go to [supabase.com/dashboard](https://supabase.com/dashboard) → **New project**
2. Choose a region close to your users, set a **strong DB password** (save it)
3. Wait until the project is **Active**

### Link CLI

In your project folder:

```powershell
cd "C:\Users\Jann Edzel Go\Projects\medicaid-success"
supabase login
supabase link --project-ref YOUR_PROJECT_REF
```

`YOUR_PROJECT_REF` is the ID in the dashboard URL:  
`https://supabase.com/dashboard/project/<project-ref>`

### Push database (migrations)

```powershell
supabase db push
```

This applies all 9 migrations (schema, RLS, triggers, Realtime on `messages`).

### Load demo data (seed)

For a **demo/staging** site with test logins, run the seed in the SQL Editor:

1. Dashboard → **SQL Editor** → **New query**
2. Paste the full contents of `supabase/seed.sql`
3. **Run**

All demo users use password: **`Password123!`**

> **Production:** Do not run `seed.sql` on a live production database with real PHI. Create real users via signup/admin invite instead.

### Deploy Edge Functions

```powershell
supabase functions deploy check-application
supabase functions deploy chatbot
supabase functions deploy extract-document
supabase functions deploy summarize-case
supabase functions deploy escalation-cron
```

### Set Edge Function secrets

```powershell
supabase secrets set `
  APP_URL=https://YOUR-VERCEL-URL.vercel.app `
  EMAIL_PROVIDER=resend `
  EMAIL_FROM="Medicaid Success <no-reply@medicaidsuccess.com>"
```

Optional (AI + email):

```powershell
supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
supabase secrets set RESEND_API_KEY=re_...
```

Without `ANTHROPIC_API_KEY`, chatbot/extraction/summarizer return safe fallbacks — the rest of the app still works.

### Copy API keys

Dashboard → **Project Settings** → **API**:

- **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
- **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- **service_role** key → `SUPABASE_SERVICE_ROLE_KEY` (server only — never expose to browser)

---

## 2. Auth URLs (required for login)

After you know your Vercel URL (step 3), configure Supabase Auth:

Dashboard → **Authentication** → **URL Configuration**

| Setting | Value |
|---------|--------|
| **Site URL** | `https://YOUR-VERCEL-URL.vercel.app` |
| **Redirect URLs** | `https://YOUR-VERCEL-URL.vercel.app/**` |

Also add `http://localhost:3000/**` if you still develop locally.

Magic links and OAuth callbacks use `/auth/callback`.

---

## 3. Vercel (Next.js frontend)

### Push code to GitHub

If this folder is not on GitHub yet:

```powershell
cd "C:\Users\Jann Edzel Go\Projects\medicaid-success"
git init
git add .
git commit -m "Initial commit — Medicaid Success full stack"
```

Create a repo on GitHub, then:

```powershell
git remote add origin https://github.com/edzelgo/medicaidsuccesscursor.git
git branch -M main
git push -u origin main
```

Or create via browser: https://github.com/new?name=medicaidsuccesscursor — **do not** add README/license (this repo already has them).

Remote is already set to:

```text
https://github.com/edzelgo/medicaidsuccesscursor.git
```

Then:

```powershell
git push -u origin main
```

### Import to Vercel

1. [vercel.com/new](https://vercel.com/new) → **Import** your GitHub repo
2. Framework: **Next.js** (auto-detected)
3. **Environment variables** — add all of these:

| Name | Value | Notes |
|------|--------|--------|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://xxx.supabase.co` | From Supabase API settings |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `eyJ...` | Anon key only |
| `SUPABASE_SERVICE_ROLE_KEY` | `eyJ...` | Server actions / webhooks |
| `APP_URL` | `https://YOUR-VERCEL-URL.vercel.app` | Must match live URL |
| `EMAIL_PROVIDER` | `resend` | Or `make_webhook` |
| `RESEND_API_KEY` | `re_...` | Optional for emails |
| `ANTHROPIC_API_KEY` | `sk-ant-...` | Optional; Edge Functions use Supabase secrets |

4. **Deploy**

After the first deploy, copy the production URL (e.g. `https://medicaid-success.vercel.app`).

### Update URLs everywhere

1. **Vercel** → Project → Settings → Environment Variables → set `APP_URL` to the final URL → **Redeploy**
2. **Supabase secrets** → `supabase secrets set APP_URL=https://YOUR-FINAL-URL.vercel.app`
3. **Supabase Auth** → URL Configuration (step 2 above)

---

## 4. Smoke test checklist

Open your live URL and verify:

| Test | URL / login |
|------|-------------|
| Marketing home + chat widget | `/` |
| Login as admin | `admin@medicaidsuccess.com` / `Password123!` → `/admin` |
| Pipeline kanban | `/admin/pipeline` |
| Agent queue | `maria.agent@medicaidsuccess.com` / `Password123!` |
| Client portal | `james.client@example.com` / `Password123!` → `/portal` |
| Realtime messages | `/portal/messages` + agent case open in second tab |
| Referral portal | `partner@sunrisehomecare.com` / `Password123!` → `/referrals` |
| Widget embed | `/widget.js` |

---

## 5. Optional: daily escalation cron

In Make.com (see `docs/make-com-automation.md`), schedule daily:

```
POST https://YOUR_PROJECT_REF.supabase.co/functions/v1/escalation-cron
Authorization: Bearer YOUR_SERVICE_ROLE_KEY
Body: {}
```

Or use Supabase **Cron** / **pg_cron** on paid plans.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Login redirects to localhost | Update Supabase **Site URL** and **Redirect URLs** to Vercel domain |
| “Invalid API key” | Re-copy anon/service keys; redeploy Vercel after env changes |
| Edge Function 404 | Run `supabase functions deploy ...` for each function |
| Empty admin dashboard | Run `seed.sql` in SQL Editor |
| Chatbot / AI silent | Set `ANTHROPIC_API_KEY` in Supabase secrets |
| Emails not sending | Set `RESEND_API_KEY` + verify sender domain in Resend |
| Realtime messages don’t update | Confirm migration `00009` applied (`messages` in Realtime publication) |
| Build fails on Vercel | Run `npm run build` locally; fix TypeScript errors first |

---

## Quick local preview (before cloud)

If you only want to test on your machine first:

```powershell
npm install
supabase start
supabase db reset
# Copy keys from: supabase status
# Paste into .env.local
npm run dev
```

Open http://localhost:3000
