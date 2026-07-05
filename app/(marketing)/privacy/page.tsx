export const metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <div className="container py-20">
      <article className="prose-custom mx-auto max-w-3xl space-y-8">
        <header>
          <h1 className="text-4xl font-bold tracking-tight">Privacy Policy</h1>
          <p className="mt-2 text-sm text-muted-foreground">Last updated: July 5, 2026</p>
        </header>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">1. Who we are</h2>
          <p className="text-muted-foreground">
            Medicaid Success (&quot;we&quot;, &quot;us&quot;) provides Medicaid eligibility
            services, including application preparation, document collection, and submission
            support. This policy explains what information we collect, how we use it, and the
            choices you have.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">2. Information we collect</h2>
          <p className="text-muted-foreground">
            <strong className="text-foreground">Information you provide:</strong> contact details,
            application information (income, household, and asset details), and documents you
            upload (identification, financial statements, authorizations). We collect only what is
            needed to evaluate and prepare a Medicaid application.
          </p>
          <p className="text-muted-foreground">
            <strong className="text-foreground">Information collected automatically:</strong>{" "}
            basic usage data such as pages visited and device type, used to keep the service
            secure and improve it. We do not sell advertising and do not use cross-site tracking.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">3. How we use your information</h2>
          <ul className="list-disc space-y-1 pl-6 text-muted-foreground">
            <li>To evaluate eligibility and prepare and submit your Medicaid application</li>
            <li>To communicate with you about your application status and missing items</li>
            <li>To provide status-level updates (never document contents) to the partner who referred you, if any</li>
            <li>To meet legal and regulatory obligations</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">4. How we protect it</h2>
          <p className="text-muted-foreground">
            Documents and application data are stored encrypted at rest and in transit. Access is
            role-restricted: only the specialist assigned to your case and authorized
            administrators can view your file. Referral partners see stage-level status only.
            Emails we send reference your case by number and never include protected health
            information.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">5. Sharing</h2>
          <p className="text-muted-foreground">
            We share your information only with the state Medicaid agency (to file your
            application), service providers who help us operate (under confidentiality
            obligations), and as required by law. We never sell your information.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">6. Your choices</h2>
          <p className="text-muted-foreground">
            You may request a copy of your information, ask us to correct it, or ask us to delete
            your account and data (subject to record-keeping requirements). You can opt out of
            non-essential emails at any time using the unsubscribe link in any message.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">7. Contact</h2>
          <p className="text-muted-foreground">
            Questions about this policy: email{" "}
            <a href="mailto:privacy@medicaidsuccess.com" className="text-primary hover:underline">
              privacy@medicaidsuccess.com
            </a>{" "}
            or call (305) 555-0100.
          </p>
        </section>
      </article>
    </div>
  );
}
