import { AlarmClock, LayoutDashboard } from "lucide-react";
import { AppShell, type NavItem } from "@/components/shared/app-shell";
import { requireRole } from "@/lib/auth/roles";

const nav: NavItem[] = [
  { label: "My Queue", href: "/agent", icon: LayoutDashboard },
  { label: "Follow-ups", href: "/agent/followups", icon: AlarmClock },
];

export default async function AgentLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireRole("agent", "admin");

  return (
    <AppShell
      tone="light"
      brand="Medicaid Success"
      brandHref="/agent"
      nav={nav}
      userName={profile.full_name ?? "Agent"}
      userRole={profile.role}
    >
      {children}
    </AppShell>
  );
}
