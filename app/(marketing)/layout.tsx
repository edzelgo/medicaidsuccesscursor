import Link from "next/link";
import { ChatWidget } from "@/components/marketing/chat-widget";
import { buttonVariants } from "@/components/ui/button";
const navLinks = [
  { label: "About", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "Partners", href: "/partners" },
  { label: "FAQ", href: "/faq" },
  { label: "Contact", href: "/contact" },
];

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/" className="text-lg font-bold tracking-tight text-primary">
            Medicaid Success
          </Link>
          <nav className="hidden items-center gap-6 md:flex" aria-label="Main">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-medium text-muted-foreground hover:text-foreground"
            >
              Sign in
            </Link>
            <Link href="/apply" className={buttonVariants({ size: "sm" })}>
              Start Application
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1">{children}</main>

      <footer className="border-t bg-slate-50">
        <div className="container grid gap-8 py-12 md:grid-cols-4">
          <div className="md:col-span-2">
            <p className="text-lg font-bold text-primary">Medicaid Success</p>
            <p className="mt-2 max-w-sm text-sm text-muted-foreground">
              We guide families through Medicaid eligibility from intake to approval — document
              collection, pre-screening, and expert application submission.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold">Company</p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li><Link href="/about" className="hover:text-foreground">About</Link></li>
              <li><Link href="/services" className="hover:text-foreground">Services</Link></li>
              <li><Link href="/partners" className="hover:text-foreground">Partners</Link></li>
              <li><Link href="/contact" className="hover:text-foreground">Contact</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold">Legal</p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li><Link href="/privacy" className="hover:text-foreground">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-foreground">Terms of Service</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t py-4">
          <p className="container text-xs text-muted-foreground">
            © {new Date().getFullYear()} Medicaid Success. All rights reserved.
          </p>
        </div>
      </footer>

      <ChatWidget />
    </div>  );
}
