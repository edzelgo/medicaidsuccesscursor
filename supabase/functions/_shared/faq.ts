// FAQ knowledge base for the chatbot Edge Function.
// Keep in sync with lib/content/faq.ts

export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: "What are the Medicaid income limits for 2026?",
    answer:
      "For long-term care Medicaid in Florida, the 2026 individual income limit is $2,901 per month and the asset limit is $2,000 for a single applicant. If your income is over the limit, you may still qualify using a Qualified Income Trust (Miller Trust) — setting those up is part of our service.",
  },
  {
    question: "My income is over the limit. Can I still qualify?",
    answer:
      "Often, yes. A Qualified Income Trust (also called a Miller Trust) lets excess income flow through a dedicated account so you can still meet the eligibility threshold. We evaluate this in your pre-screen and handle the setup as part of your application.",
  },
  {
    question: "Does my house count against the asset limit?",
    answer:
      "Your primary residence is generally exempt up to an equity limit ($730,000 in Florida for 2026) as long as you, a spouse, or a dependent lives there or you intend to return home.",
  },
  {
    question: "How long does the Medicaid application process take?",
    answer:
      "The state typically takes 30–90 days to process a long-term care application once it's submitted. Complete, well-documented applications move fastest.",
  },
  {
    question: "What does the process look like from start to finish?",
    answer:
      "Three steps: (1) a guided intake that takes about 10 minutes, (2) document collection where we tell you exactly what's needed, and (3) our specialists pre-screen eligibility, prepare the application, and submit it.",
  },
  {
    question: "Can I save my application and finish it later?",
    answer:
      "Yes. Every field saves automatically as you type. You can stop anytime and pick up right where you left off — from any device.",
  },
  {
    question: "What documents will I need?",
    answer:
      "Typically: a government-issued photo ID, proof of income, your most recent bank statements, and a signed HIPAA authorization. Your portal shows a personalized checklist.",
  },
  {
    question: "How much does your service cost?",
    answer:
      "We charge a flat fee for the full application service. Contact us for current pricing; the initial consultation and eligibility pre-screen are free.",
  },
  {
    question: "How does the referral partner program work?",
    answer:
      "Home care agencies, elder law attorneys, and care managers refer clients through a partner portal. Partners see status-level updates only — never application contents or documents.",
  },
];

export function faqKnowledgeBase(): string {
  return FAQ_ITEMS.map((item) => `Q: ${item.question}\nA: ${item.answer}`).join("\n\n");
}
