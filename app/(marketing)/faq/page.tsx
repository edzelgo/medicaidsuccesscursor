import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { FaqAccordion } from "@/components/marketing/faq-accordion";
import { FAQ_CATEGORIES, FAQ_ITEMS, type FaqItem } from "@/lib/content/faq";

export const metadata = { title: "FAQ" };

const CATEGORY_ORDER: FaqItem["category"][] = [
  "eligibility",
  "process",
  "documents",
  "cost",
  "partners",
];

export default function FaqPage() {
  return (
    <div className="container py-20">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-4xl font-bold tracking-tight">Frequently asked questions</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Everything families and partners ask us about Medicaid eligibility and how our service
          works. Can&apos;t find your answer?{" "}
          <Link href="/contact" className="text-primary hover:underline">
            Contact us
          </Link>{" "}
          — the consultation is free.
        </p>

        <div className="mt-12 space-y-10">
          {CATEGORY_ORDER.map((category) => {
            const items = FAQ_ITEMS.filter((item) => item.category === category);
            if (items.length === 0) return null;
            return (
              <section key={category}>
                <h2 className="mb-4 text-xl font-semibold">{FAQ_CATEGORIES[category]}</h2>
                <FaqAccordion items={items} />
              </section>
            );
          })}
        </div>

        <div className="mt-16 flex flex-col items-center gap-4 rounded-lg border bg-slate-50 p-8 text-center">
          <h2 className="text-xl font-bold">Still have questions?</h2>
          <p className="text-muted-foreground">
            Every situation is different — tell us about yours and we&apos;ll point you in the
            right direction.
          </p>
          <div className="flex gap-3">
            <Link href="/contact" className={buttonVariants()}>
              Contact us
            </Link>
            <Link href="/apply" className={buttonVariants({ variant: "outline" })}>
              Start Application
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
