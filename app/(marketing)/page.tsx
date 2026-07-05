import Link from "next/link";
import {
  BadgeCheck,
  ClipboardCheck,
  Clock,
  FileText,
  Lock,
  Quote,
  ShieldCheck,
  Users,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { FaqAccordion } from "@/components/marketing/faq-accordion";
import { FAQ_ITEMS } from "@/lib/content/faq";

const steps = [
  {
    icon: FileText,
    title: "1. Tell us about your situation",
    body: "A guided application that takes about 10 minutes. Your progress saves automatically — finish anytime, from any device.",
  },
  {
    icon: ClipboardCheck,
    title: "2. Upload your documents",
    body: "We tell you exactly what's needed and check everything the moment it arrives, so nothing falls through the cracks.",
  },
  {
    icon: ShieldCheck,
    title: "3. We handle the rest",
    body: "Our specialists pre-screen your eligibility, prepare the application, and submit it — keeping you updated at every step.",
  },
];

const trustBadges = [
  { icon: Lock, label: "HIPAA-conscious handling", detail: "Documents encrypted in transit and at rest" },
  { icon: BadgeCheck, label: "Complete-first filing", detail: "Every application checked before submission" },
  { icon: Clock, label: "Free pre-screen", detail: "Know where you stand before you commit" },
  { icon: Users, label: "Trusted by partners", detail: "Home care agencies & elder law attorneys refer to us" },
];

const testimonials = [
  {
    quote:
      "They told us exactly what was missing, we uploaded it from a phone, and the application went through the first time. Night and day compared to doing it alone.",
    name: "Daughter of an applicant",
    context: "Long-term care Medicaid",
  },
  {
    quote:
      "As a home care agency, the partner portal means I can tell families where their application stands without making a single phone call.",
    name: "Referral partner",
    context: "Home care agency owner",
  },
  {
    quote:
      "The checklist emails kept my mother's application moving even when we got busy. Nothing ever fell through the cracks.",
    name: "Family caregiver",
    context: "Miami, FL",
  },
];

export default function LandingPage() {
  const topFaqs = FAQ_ITEMS.slice(0, 5);

  return (
    <>
      {/* Hero */}
      <section className="border-b bg-gradient-to-b from-primary/5 to-background">
        <div className="container flex flex-col items-center gap-6 py-24 text-center">
          <h1 className="max-w-3xl text-4xl font-bold tracking-tight md:text-5xl">
            Medicaid eligibility, handled by people who do this every day
          </h1>
          <p className="max-w-2xl text-lg text-muted-foreground">
            From first questions to final approval — we collect the paperwork, pre-screen your
            eligibility, and submit a complete application the first time.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/apply" className={buttonVariants({ size: "lg" })}>
              Start Application
            </Link>
            <Link href="/partners" className={buttonVariants({ size: "lg", variant: "outline" })}>
              Partner With Us
            </Link>
          </div>
          <p className="text-sm text-muted-foreground">
            Free eligibility pre-screen · No obligation · Takes about 10 minutes
          </p>
        </div>
      </section>

      {/* Trust badges */}
      <section className="border-b bg-slate-50">
        <div className="container grid gap-6 py-10 sm:grid-cols-2 lg:grid-cols-4">
          {trustBadges.map((badge) => (
            <div key={badge.label} className="flex items-start gap-3">
              <badge.icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
              <div>
                <p className="text-sm font-semibold">{badge.label}</p>
                <p className="text-xs text-muted-foreground">{badge.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="container py-20">
        <h2 className="text-center text-3xl font-bold">How it works</h2>
        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {steps.map((step) => (
            <div key={step.title} className="rounded-lg border bg-card p-6">
              <step.icon className="h-8 w-8 text-primary" aria-hidden />
              <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="border-y bg-slate-50">
        <div className="container py-20">
          <h2 className="text-center text-3xl font-bold">Families and partners on working with us</h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {testimonials.map((t) => (
              <figure key={t.quote} className="flex flex-col rounded-lg border bg-card p-6">
                <Quote className="h-6 w-6 text-primary/40" aria-hidden />
                <blockquote className="mt-4 flex-1 text-sm leading-relaxed">{t.quote}</blockquote>
                <figcaption className="mt-4 text-sm">
                  <p className="font-semibold">{t.name}</p>
                  <p className="text-muted-foreground">{t.context}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ preview */}
      <section className="container py-20">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-center text-3xl font-bold">Common questions</h2>
          <div className="mt-10">
            <FaqAccordion items={topFaqs} />
          </div>
          <p className="mt-6 text-center">
            <Link href="/faq" className="text-sm font-medium text-primary hover:underline">
              See all frequently asked questions →
            </Link>
          </p>
        </div>
      </section>

      {/* Final CTA */}
      <section className="border-t bg-primary">
        <div className="container flex flex-col items-center gap-4 py-16 text-center">
          <h2 className="max-w-2xl text-3xl font-bold text-primary-foreground">
            Find out where you stand — free
          </h2>
          <p className="max-w-xl text-primary-foreground/80">
            Start the guided application or talk to us first. Either way, you&apos;ll know your
            options before spending a dollar.
          </p>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            <Link href="/apply" className={buttonVariants({ size: "lg", variant: "secondary" })}>
              Start Application
            </Link>
            <Link
              href="/contact"
              className="inline-flex h-11 items-center justify-center rounded-md border border-primary-foreground/40 px-8 text-base font-medium text-primary-foreground transition-colors hover:bg-primary-foreground/10"
            >
              Talk to us first
            </Link>
          </div>
        </div>
      </section>

    </>
  );
}
