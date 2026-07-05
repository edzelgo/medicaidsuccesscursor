import { Clock, Mail, Phone } from "lucide-react";
import { ContactForm } from "./contact-form";

export const metadata = { title: "Contact" };

const contactInfo = [
  { icon: Phone, label: "Phone", value: "(305) 555-0100", detail: "Mon–Fri, 9am–6pm ET" },
  { icon: Mail, label: "Email", value: "hello@medicaidsuccess.com", detail: "We reply within one business day" },
  { icon: Clock, label: "Free consultation", value: "No cost, no obligation", detail: "Eligibility pre-screen included" },
];

export default function ContactPage() {
  return (
    <div className="container py-20">
      <div className="mx-auto grid max-w-5xl gap-12 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <h1 className="text-4xl font-bold tracking-tight">Talk to a specialist</h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Whether you&apos;re just starting to explore Medicaid or you&apos;re mid-application
            and stuck, we&apos;ll tell you exactly where you stand — free.
          </p>
          <div className="mt-8 space-y-6">
            {contactInfo.map((item) => (
              <div key={item.label} className="flex items-start gap-3">
                <item.icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
                <div>
                  <p className="text-sm font-semibold">{item.label}</p>
                  <p className="text-sm">{item.value}</p>
                  <p className="text-xs text-muted-foreground">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="lg:col-span-3">
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
