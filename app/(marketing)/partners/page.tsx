import Link from "next/link";
import { BellRing, Eye, HeartHandshake, ShieldCheck, TrendingUp, UserPlus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export const metadata = { title: "Referral Partners" };

const partnerTypes = [
  "Home care agencies",
  "Elder law attorneys",
  "Skilled nursing facilities",
  "Assisted living communities",
  "Geriatric care managers",
  "Hospital discharge planners",
];

const valueProps = [
  {
    icon: Eye,
    title: "Full status transparency",
    body: "See the stage of every referral you've made — new, in review, approved, submitted — from your own dashboard, updated in real time.",
  },
  {
    icon: ShieldCheck,
    title: "Privacy built in",
    body: "You see stages and counts, never application contents or documents. Your clients' details stay protected, and you stay informed.",
  },
  {
    icon: BellRing,
    title: "Proactive updates",
    body: "When something needs attention, we contact the family directly — and send you a soft status note. No action ever required from you.",
  },
  {
    icon: TrendingUp,
    title: "Faster outcomes for your clients",
    body: "Families you refer get a specialist, a guided checklist, and completeness checks that keep applications from stalling.",
  },
  {
    icon: HeartHandshake,
    title: "Protect your relationship",
    body: "You made the introduction — we make you look good. Families know you connected them to someone who delivered.",
  },
  {
    icon: UserPlus,
    title: "Two-minute referrals",
    body: "Submit a referral with a short form. We invite the family by email and take it from there.",
  },
];

const steps = [
  { step: "1", title: "Apply for a partner account", body: "Takes two minutes. Our team reviews and approves partners within one business day." },
  { step: "2", title: "Refer a client", body: "A short form — name and contact info. We invite the family and start the guided intake." },
  { step: "3", title: "Watch it move", body: "Track every referral's stage from your dashboard, with updates when things change." },
];

export default function PartnersPage() {
  return (
    <>
      <section className="border-b bg-gradient-to-b from-primary/5 to-background">
        <div className="container py-20">
          <h1 className="max-w-2xl text-4xl font-bold tracking-tight">
            Refer with confidence. Stay in the loop. Never touch the paperwork.
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
            You help families every day — Medicaid eligibility shouldn&apos;t be the thing that
            slows their care down. Refer them to us and keep full visibility into how their
            application is progressing.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/signup?role=referral" className={buttonVariants({ size: "lg" })}>
              Become a Partner
            </Link>
            <Link href="/contact" className={buttonVariants({ size: "lg", variant: "outline" })}>
              Talk to our partner team
            </Link>
          </div>
          <p className="mt-6 text-sm text-muted-foreground">
            Built for: {partnerTypes.join(" · ")}
          </p>
        </div>
      </section>

      <section className="container py-20">
        <h2 className="text-3xl font-bold">Why partners refer to Medicaid Success</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {valueProps.map((v) => (
            <div key={v.title} className="rounded-lg border bg-card p-6">
              <v.icon className="h-8 w-8 text-primary" aria-hidden />
              <h3 className="mt-4 text-lg font-semibold">{v.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{v.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t bg-slate-50">
        <div className="container py-20">
          <h2 className="text-3xl font-bold">How it works</h2>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {steps.map((s) => (
              <div key={s.step} className="flex gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">
                  {s.step}
                </div>
                <div>
                  <h3 className="font-semibold">{s.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{s.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container flex flex-col items-center gap-4 py-16 text-center">
        <h2 className="text-2xl font-bold">Ready to refer your first client?</h2>
        <Link href="/signup?role=referral" className={buttonVariants({ size: "lg" })}>
          Apply for a partner account
        </Link>
        <p className="text-sm text-muted-foreground">Reviewed and approved within one business day.</p>
      </section>
    </>
  );
}
