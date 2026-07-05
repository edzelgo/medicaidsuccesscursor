import { LayoutDashboard, List, Settings, UserPlus } from "lucide-react";
import { AppShell, type NavItem } from "@/components/shared/app-shell";
import { requireRole } from "@/lib/auth/roles";

const nav: NavItem[] = [
  { label: "Dashboard", href: "/referrals", icon: LayoutDashboard },
  { label: "New Referral", href: "/referrals/new", icon: UserPlus },
  { label: "My Referrals", href: "/referrals/list", icon: List },
  { label: "Settings", href: "/referrals/settings", icon: Settings },
];

export default async function ReferralsLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireRole("referral");

  return (
    <AppShell
      tone="light"
      brand="Medicaid Success"
      brandHref="/referrals"
      nav={nav}
      userName={profile.full_name ?? "Partner"}
      userRole="referral partner"
    >
      {children}
    </AppShell>
  );
}
