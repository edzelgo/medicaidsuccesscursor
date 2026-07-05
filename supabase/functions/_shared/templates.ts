// Email templates for the completeness engine (Deno runtime).
// Rules for every template: brand header, ☐ checklist, ONE CTA button,
// plain-text fallback, unsubscribe footer, and NO PHI — cases are
// referenced by case_ref / last-4 only, never applicant details
// beyond a first name.

export interface MissingItem {
  field_key: string;
  field_label: string;
  field_type: string;
}

export interface EmailMessage {
  subject: string;
  html: string;
  text: string;
}

const BRAND = "Medicaid Success";
const BRAND_COLOR = "#0f766e";
const ACCENT = "#f59e0b";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function layout(opts: {
  preheader: string;
  bodyHtml: string;
  ctaLabel: string;
  ctaUrl: string;
}): string {
  return `<!doctype html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
  <span style="display:none;max-height:0;overflow:hidden;">${esc(opts.preheader)}</span>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:24px 0;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:8px;overflow:hidden;">
        <tr>
          <td style="background:${BRAND_COLOR};padding:20px 32px;">
            <span style="color:#ffffff;font-size:18px;font-weight:bold;">${BRAND}</span>
          </td>
        </tr>
        <tr>
          <td style="padding:32px;">
            ${opts.bodyHtml}
            <table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0;">
              <tr><td style="border-radius:6px;background:${BRAND_COLOR};">
                <a href="${opts.ctaUrl}" style="display:inline-block;padding:12px 28px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">${esc(opts.ctaLabel)}</a>
              </td></tr>
            </table>
            <p style="font-size:12px;color:#64748b;margin:0;">
              If the button doesn't work, copy this link into your browser:<br>
              <span style="word-break:break-all;color:#64748b;">${opts.ctaUrl}</span>
            </p>
          </td>
        </tr>
        <tr>
          <td style="padding:20px 32px;border-top:1px solid #e2e8f0;">
            <p style="font-size:11px;color:#94a3b8;margin:0;line-height:1.6;">
              You're receiving this because you have an active application or account with ${BRAND}.
              To change how we contact you, adjust your notification settings in your portal,
              or reply to this email with "unsubscribe".
              <br>© ${new Date().getFullYear()} ${BRAND}. This message contains no protected health information.
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function checklistHtml(items: MissingItem[]): string {
  const rows = items
    .map(
      (i) =>
        `<tr><td style="padding:6px 0;font-size:14px;">
          <span style="display:inline-block;width:16px;height:16px;border:2px solid ${ACCENT};border-radius:3px;vertical-align:middle;margin-right:10px;"></span>
          ${esc(i.field_label)}
        </td></tr>`,
    )
    .join("");
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:16px 0;background:#fffbeb;border:1px solid #fde68a;border-radius:6px;padding:12px 16px;width:100%;">${rows}</table>`;
}

function checklistText(items: MissingItem[]): string {
  return items.map((i) => `  [ ] ${i.field_label}`).join("\n");
}

const FOOTER_TEXT = `\n--\nYou're receiving this because you have an active application or account with ${BRAND}. To change how we contact you, adjust your notification settings in your portal, or reply with "unsubscribe".`;

// ------------------------------------------------------------------
// incomplete_client — warm, low-friction
// ------------------------------------------------------------------
export function incompleteClient(opts: {
  firstName: string;
  caseIdLast4: string;
  missing: MissingItem[];
  link: string;
}): EmailMessage {
  const n = opts.missing.length;
  const estMinutes = Math.max(3, n * 2);
  const subject = `Action needed: ${n} item${n === 1 ? "" : "s"} to finish your application`;

  const bodyHtml = `
    <h1 style="font-size:20px;margin:0 0 12px;">You're almost done, ${esc(opts.firstName)}</h1>
    <p style="font-size:14px;line-height:1.6;margin:0 0 8px;">
      Your application (ref …${esc(opts.caseIdLast4)}) is saved and nothing is lost.
      We just need the following:
    </p>
    ${checklistHtml(opts.missing)}
    <p style="font-size:14px;line-height:1.6;margin:0;">
      Tap below to pick up right where you left off — this takes about
      <strong>${estMinutes} minutes</strong>.
    </p>`;

  const text = `You're almost done, ${opts.firstName}

Your application (ref ...${opts.caseIdLast4}) is saved and nothing is lost. We just need:

${checklistText(opts.missing)}

Pick up right where you left off (about ${estMinutes} minutes):
${opts.link}
${FOOTER_TEXT}`;

  return {
    subject,
    html: layout({
      preheader: `${n} item${n === 1 ? "" : "s"} left — your progress is saved.`,
      bodyHtml,
      ctaLabel: "Complete My Application",
      ctaUrl: opts.link,
    }),
    text,
  };
}

// ------------------------------------------------------------------
// incomplete_agent — operational, scannable
// ------------------------------------------------------------------
export function incompleteAgent(opts: {
  caseRef: string;
  clientName: string;
  missing: MissingItem[];
  notifiedAt: string;
  link: string;
}): EmailMessage {
  const n = opts.missing.length;
  const subject = `[Case ${opts.caseRef}] Incomplete — ${n} missing item${n === 1 ? "" : "s"}`;

  const bodyHtml = `
    <h1 style="font-size:18px;margin:0 0 12px;">Case ${esc(opts.caseRef)} failed the completeness check</h1>
    <p style="font-size:14px;line-height:1.6;margin:0 0 8px;">
      Client: <strong>${esc(opts.clientName)}</strong>. Missing:
    </p>
    ${checklistHtml(opts.missing)}
    <p style="font-size:14px;line-height:1.6;margin:0;">
      Client was notified ${esc(opts.notifiedAt)}. If there's no response in 48h,
      this case will surface in your follow-up queue.
    </p>`;

  const text = `Case ${opts.caseRef} failed the completeness check.

Client: ${opts.clientName}
Missing:
${checklistText(opts.missing)}

Client was notified ${opts.notifiedAt}. If no response in 48h, this will surface in your follow-up queue.

Open case: ${opts.link}
${FOOTER_TEXT}`;

  return {
    subject,
    html: layout({
      preheader: `${n} missing item${n === 1 ? "" : "s"} — client notified.`,
      bodyHtml,
      ctaLabel: "Open Case",
      ctaUrl: opts.link,
    }),
    text,
  };
}

// ------------------------------------------------------------------
// incomplete_referral — counts only, protects the relationship
// ------------------------------------------------------------------
export function incompleteReferral(opts: {
  clientFirstName: string;
  missingCount: number;
  link: string;
}): EmailMessage {
  const subject = `Update on your referral: ${opts.clientFirstName} — pending items`;

  const bodyHtml = `
    <h1 style="font-size:18px;margin:0 0 12px;">A quick status update</h1>
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">
      Your referred applicant, <strong>${esc(opts.clientFirstName)}</strong>, has
      <strong>${opts.missingCount} outstanding item${opts.missingCount === 1 ? "" : "s"}</strong>
      before we can proceed.
    </p>
    <p style="font-size:14px;line-height:1.6;margin:0;">
      We've reached out to them directly — <strong>no action is needed from you</strong>.
      We'll update you as soon as it moves.
    </p>`;

  const text = `A quick status update

Your referred applicant, ${opts.clientFirstName}, has ${opts.missingCount} outstanding item(s) before we can proceed.

We've reached out to them directly — no action needed from you. We'll update you when it moves.

View referral status: ${opts.link}
${FOOTER_TEXT}`;

  return {
    subject,
    html: layout({
      preheader: "Pending items on your referral — no action needed.",
      bodyHtml,
      ctaLabel: "View Referral Status",
      ctaUrl: opts.link,
    }),
    text,
  };
}

// ------------------------------------------------------------------
// complete_confirmation — client + referral when everything clears
// ------------------------------------------------------------------
export function completeConfirmation(opts: {
  firstName: string;
  caseIdLast4: string;
  link: string;
}): EmailMessage {
  const subject = "You're all set — application received in full";

  const bodyHtml = `
    <h1 style="font-size:20px;margin:0 0 12px;">Everything's in, ${esc(opts.firstName)} 🎉</h1>
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">
      Your application (ref …${esc(opts.caseIdLast4)}) is complete. Our specialists are
      reviewing it now and will handle the next steps with the state.
    </p>
    <p style="font-size:14px;line-height:1.6;margin:0;">
      We'll email you the moment anything changes — you can also check status anytime in your portal.
    </p>`;

  const text = `Everything's in, ${opts.firstName}!

Your application (ref ...${opts.caseIdLast4}) is complete. Our specialists are reviewing it now and will handle the next steps with the state.

We'll email you the moment anything changes. Check status anytime:
${opts.link}
${FOOTER_TEXT}`;

  return {
    subject,
    html: layout({
      preheader: "Your application is complete and in review.",
      bodyHtml,
      ctaLabel: "View My Status",
      ctaUrl: opts.link,
    }),
    text,
  };
}

// ------------------------------------------------------------------
// referral_stale — soft counts-only note when a referral goes inactive
// ------------------------------------------------------------------
export function referralStaleNotice(opts: {
  clientFirstName: string;
  link: string;
}): EmailMessage {
  const subject = `Update on your referral: ${opts.clientFirstName}`;

  const bodyHtml = `
    <h1 style="font-size:18px;margin:0 0 12px;">Status update — no action needed</h1>
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">
      We haven't heard from <strong>${esc(opts.clientFirstName)}</strong> in a while, so their
      application is on hold pending their response.
    </p>
    <p style="font-size:14px;line-height:1.6;margin:0;">
      We've paused active follow-up for now. If they reach out, we'll pick it back up automatically.
      <strong>No action is needed from you.</strong>
    </p>`;

  const text = `Status update — no action needed

We haven't heard from ${opts.clientFirstName} in a while, so their application is on hold pending their response.

We've paused active follow-up for now. No action is needed from you.

View referral status: ${opts.link}
${FOOTER_TEXT}`;

  return {
    subject,
    html: layout({
      preheader: "Referral on hold — no action needed from you.",
      bodyHtml,
      ctaLabel: "View Referral Status",
      ctaUrl: opts.link,
    }),
    text,
  };
}
