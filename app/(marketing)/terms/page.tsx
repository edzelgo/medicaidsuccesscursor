export const metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return (
    <div className="container py-20">
      <article className="mx-auto max-w-3xl space-y-8">
        <header>
          <h1 className="text-4xl font-bold tracking-tight">Terms of Service</h1>
          <p className="mt-2 text-sm text-muted-foreground">Last updated: July 5, 2026</p>
        </header>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">1. The service</h2>
          <p className="text-muted-foreground">
            Medicaid Success assists individuals and families with Medicaid eligibility:
            pre-screening, document collection, application preparation, and submission support.
            We are a private service and are not affiliated with any government agency.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">2. Not legal or medical advice</h2>
          <p className="text-muted-foreground">
            Information provided through the site, portal, chatbot, or by our staff is for
            assistance with the application process and does not constitute legal, medical, or
            financial advice. For legal advice, consult a licensed attorney.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">3. No guarantee of approval</h2>
          <p className="text-muted-foreground">
            Eligibility decisions are made solely by the state Medicaid agency. While complete,
            well-prepared applications improve processing speed, we cannot and do not guarantee
            approval or processing timelines.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">4. Your responsibilities</h2>
          <ul className="list-disc space-y-1 pl-6 text-muted-foreground">
            <li>Provide accurate and complete information</li>
            <li>Upload authentic documents that belong to you or someone you are authorized to represent</li>
            <li>Keep your account credentials confidential</li>
            <li>Respond to requests for missing items in a timely manner</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">5. Fees</h2>
          <p className="text-muted-foreground">
            Our fees are flat and disclosed before you engage us. The initial consultation and
            eligibility pre-screen are free. Fees are for our preparation and support services and
            are not contingent on approval.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">6. Referral partners</h2>
          <p className="text-muted-foreground">
            Partner accounts are subject to approval and may be revoked for misuse. Partners
            receive stage-level status about their referrals only and must not attempt to access
            application contents.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">7. Limitation of liability</h2>
          <p className="text-muted-foreground">
            To the maximum extent permitted by law, our liability arising from the service is
            limited to the fees you paid us in the twelve months preceding the claim.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">8. Changes</h2>
          <p className="text-muted-foreground">
            We may update these terms; material changes will be announced by email or in the
            portal. Continued use after changes take effect constitutes acceptance.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">9. Contact</h2>
          <p className="text-muted-foreground">
            Questions:{" "}
            <a href="mailto:legal@medicaidsuccess.com" className="text-primary hover:underline">
              legal@medicaidsuccess.com
            </a>{" "}
            or (305) 555-0100.
          </p>
        </section>
      </article>
    </div>
  );
}
