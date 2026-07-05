import Link from "next/link";
import { HeartHandshake, Target, UserRound } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export const metadata = { title: "About" };

const values = [
  {
    icon: Target,
    title: "Complete the first time",
    body: "Most Medicaid delays come from missing paperwork. Our entire system is built around catching gaps before the state ever sees your file.",
  },
  {
    icon: HeartHandshake,
    title: "Radical transparency",
    body: "You, your family, and whoever referred you can see exactly where things stand — no chasing, no wondering, no black box.",
  },
  {
    icon: UserRound,
    title: "People, not portals",
    body: "Software keeps us fast, but a named specialist owns your case from intake to approval and picks up the phone when you need them.",
  },
];

const team = [
  { name: "Founder & Principal", role: "Medicaid planning specialist — 15+ years", initials: "FP" },
  { name: "Director of Operations", role: "Case management & state liaison", initials: "DO" },
  { name: "Senior Eligibility Agent", role: "Document review & pre-screening", initials: "EA" },
  { name: "Partner Success Lead", role: "Referral partner program", initials: "PS" },
];

export default function AboutPage() {
  return (
    <>
      <section className="border-b bg-gradient-to-b from-primary/5 to-background">
        <div className="container py-20">
          <h1 className="max-w-2xl text-4xl font-bold tracking-tight">
            We started this because the Medicaid process fails the families who need it most
          </h1>
          <div className="mt-6 max-w-2xl space-y-4 text-lg text-muted-foreground">
            <p>
              Applying for long-term care Medicaid means income rules, asset tests, five-year
              lookbacks, and a stack of documents — usually while a family is already in crisis.
              One missing bank statement can stall an approval for months, and every month of
              delay is a month of care someone pays for out of pocket.
            </p>
            <p>
              Medicaid Success exists to take that burden off families. We combine specialists who
              have filed hundreds of applications with software that checks every submission for
              completeness the moment it arrives — so applications go in complete, and approvals
              come back faster.
            </p>
          </div>
        </div>
      </section>

      <section className="container py-20">
        <h2 className="text-3xl font-bold">What we believe</h2>
        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {values.map((v) => (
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
          <h2 className="text-3xl font-bold">The team</h2>
          <p className="mt-2 max-w-xl text-muted-foreground">
            A small, senior team — every case is handled by someone who has done this hundreds of
            times.
          </p>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {team.map((member) => (
              <div key={member.name} className="rounded-lg border bg-card p-6 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-lg font-bold text-primary">
                  {member.initials}
                </div>
                <p className="mt-4 font-semibold">{member.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">{member.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container flex flex-col items-center gap-4 py-16 text-center">
        <h2 className="text-2xl font-bold">Have questions about your situation?</h2>
        <Link href="/contact" className={buttonVariants({ size: "lg" })}>
          Talk to us — it&apos;s free
        </Link>
      </section>
    </>
  );
}
