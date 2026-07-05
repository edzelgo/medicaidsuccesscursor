// Single source of FAQ content. Rendered on /faq and on the landing
// page, and fed to the chatbot's knowledge base in Phase 10.

export interface FaqItem {
  question: string;
  answer: string;
  category: "eligibility" | "process" | "documents" | "cost" | "partners";
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    category: "eligibility",
    question: "What are the Medicaid income limits for 2026?",
    answer:
      "For long-term care Medicaid in Florida, the 2026 individual income limit is $2,901 per month and the asset limit is $2,000 for a single applicant. If your income is over the limit, you may still qualify using a Qualified Income Trust (Miller Trust) — setting those up is part of our service.",
  },
  {
    category: "eligibility",
    question: "My income is over the limit. Can I still qualify?",
    answer:
      "Often, yes. A Qualified Income Trust (also called a Miller Trust) lets excess income flow through a dedicated account so you can still meet the eligibility threshold. We evaluate this in your pre-screen and handle the setup as part of your application.",
  },
  {
    category: "eligibility",
    question: "Does my house count against the asset limit?",
    answer:
      "Your primary residence is generally exempt up to an equity limit ($730,000 in Florida for 2026) as long as you, a spouse, or a dependent lives there or you intend to return home. Vehicles, prepaid burial plans, and certain other assets are also typically exempt. We review your full picture in the pre-screen.",
  },
  {
    category: "process",
    question: "How long does the Medicaid application process take?",
    answer:
      "The state typically takes 30–90 days to process a long-term care application once it's submitted. Complete, well-documented applications move fastest — that's exactly what our completeness checks are designed to guarantee before anything is filed.",
  },
  {
    category: "process",
    question: "What does the process look like from start to finish?",
    answer:
      "Three steps: (1) a guided intake that takes about 10 minutes, (2) document collection where we tell you exactly what's needed and verify each item as it arrives, and (3) our specialists pre-screen your eligibility, prepare the application, and submit it. You can track every step from your portal.",
  },
  {
    category: "process",
    question: "Can I save my application and finish it later?",
    answer:
      "Yes. Every field saves automatically as you type. You can stop anytime and pick up right where you left off — from any device. If anything is missing, we'll email you a checklist with a link that takes you straight to the incomplete items.",
  },
  {
    category: "documents",
    question: "What documents will I need?",
    answer:
      "Typically: a government-issued photo ID, proof of income (pay stubs or award letters), your most recent bank statements, and a signed HIPAA authorization. Depending on your situation we may also need a Medicare card, insurance policies, or property records. Your portal shows a personalized checklist.",
  },
  {
    category: "documents",
    question: "How do I send you my documents?",
    answer:
      "Upload them directly in your secure portal — photos from your phone work fine. Each document is checked when it arrives, and you'll see its status (received, approved, or needs attention) in real time.",
  },
  {
    category: "cost",
    question: "How much does your service cost?",
    answer:
      "We charge a flat fee for the full application service — no hourly billing and no surprise charges. Contact us for current pricing; the initial consultation and eligibility pre-screen are free.",
  },
  {
    category: "cost",
    question: "Is the initial consultation really free?",
    answer:
      "Yes. We review your situation, run a preliminary eligibility screen, and explain your options at no cost and with no obligation.",
  },
  {
    category: "partners",
    question: "How does the referral partner program work?",
    answer:
      "Home care agencies, elder law attorneys, skilled nursing facilities, and care managers refer clients to us through a partner portal. You see the stage of every referral you've made — without ever handling the paperwork or accessing protected details. Partner accounts are approved by our team, typically within one business day.",
  },
  {
    category: "partners",
    question: "What information can referral partners see?",
    answer:
      "Partners see status-level updates only: the case stage, how many items are outstanding, and timestamps. They never see application contents, documents, or messages — protecting your privacy while keeping the people who referred you informed.",
  },
];

export const FAQ_CATEGORIES: Record<FaqItem["category"], string> = {
  eligibility: "Eligibility",
  process: "The Process",
  documents: "Documents",
  cost: "Pricing",
  partners: "Referral Partners",
};
