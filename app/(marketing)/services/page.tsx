import Link from "next/link";
import {
  Banknote,
  ClipboardCheck,
  FileSearch,
  FolderCheck,
  Landmark,
  MessagesSquare,
  ShieldCheck,
  Timer,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export const metadata = { title: "Services" };

const services = [
  {
    icon: FileSearch,
    title: "Free eligibility pre-screen",
    body: "We review income, assets, and care needs against current Medicaid rules and tell you exactly where you stand — before you commit to anything.",
  },
  {
    icon: ClipboardCheck,
    title: "Guided intake & document collection",
    body: "A 10-minute guided application plus a personalized document checklist. Every upload is verified on arrival, and you're told immediately if something needs attention.",
  },
  {
    icon: Landmark,
    title: "Qualified Income Trusts",
    body: "Over the income limit? We establish and document Miller Trusts so excess income doesn't disqualify an otherwise eligible applicant.",
  },
  {
    icon: ShieldCheck,
    title: "Application preparation & submission",
    body: "Specialists assemble a complete, well-documented application and file it with the state — complete the first time, so it isn't bounced back for gaps.",
  },
  {
    icon: MessagesSquare,
    title: "State follow-up & advocacy",
    body: "We respond to caseworker requests, track deadlines, and push the application through to a decision — you see every update in your portal.",
  },
  {
    icon: FolderCheck,
    title: "Annual renewals",
    body: "Medicaid isn't one-and-done. We handle recertification paperwork so coverage doesn't lapse.",
  },
];

const benefits = [
  { icon: Timer, title: "Faster approvals", body: "Complete applications move through state review with fewer information requests." },
  { icon: Banknote, title: "Protect savings", body: "Every month of delay is out-of-pocket care costs. Speed is money — often thousands per month." },
  { icon: ShieldCheck, title: "No surprises", body: "Flat-fee pricing and a live status view. You always know what's happening and why." },
  { icon: MessagesSquare, title: "One point of contact", body: "A named specialist owns your case and answers your questions directly." },
];

export default function ServicesPage() {
  return (
    <>
      <section className="border-b bg-gradient-to-b from-primary/5 to-background">
        <div className="container py-20">
          <h1 className="max-w-2xl text-4xl font-bold tracking-tight">
            Medicaid eligibility services, end to end
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
            Intake → document collection → eligibility pre-screen → agent review → submission.
            One team, one flat fee, one place to see it all.
          </p>
          <div className="mt-8">
            <Link href="/apply" className={buttonVariants({ size: "lg" })}>
              Start with a free pre-screen
            </Link>
          </div>
        </div>
      </section>

      <section className="container py-20">
        <h2 className="text-3xl font-bold">What we do</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <div key={s.title} className="rounded-lg border bg-card p-6">
              <s.icon className="h-8 w-8 text-primary" aria-hidden />
              <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t bg-slate-50">
        <div className="container py-20">
          <h2 className="text-3xl font-bold">Why families choose us</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map((b) => (
              <div key={b.title} className="flex items-start gap-3">
                <b.icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
                <div>
                  <p className="font-semibold">{b.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{b.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container flex flex-col items-center gap-4 py-16 text-center">
        <h2 className="text-2xl font-bold">Not sure which service you need?</h2>
        <p className="max-w-xl text-muted-foreground">
          Start with the free pre-screen — it tells you exactly what your situation requires.
        </p>
        <div className="flex gap-3">
          <Link href="/apply" className={buttonVariants({ size: "lg" })}>
            Start Application
          </Link>
          <Link href="/contact" className={buttonVariants({ size: "lg", variant: "outline" })}>
            Contact us
          </Link>
        </div>
      </section>
    </>
  );
}
