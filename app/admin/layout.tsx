import {
  BarChart3,
  FolderOpen,
  Kanban,
  LayoutDashboard,
  ListChecks,
  Mail,
  Settings,
  Users,
  UsersRound,
  Zap,
} from "lucide-react";
import { AppShell, type NavItem } from "@/components/shared/app-shell";
import { CommandPalette } from "@/components/crm/command-palette";
import { requireRole } from "@/lib/auth/roles";

const nav: NavItem[] = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Pipeline", href: "/admin/pipeline", icon: Kanban },
  { label: "Contacts", href: "/admin/contacts", icon: Users },
  { label: "Documents", href: "/admin/documents", icon: FolderOpen },
  { label: "Emails", href: "/admin/emails", icon: Mail },
  { label: "Automations", href: "/admin/automations", icon: Zap },
  { label: "Requirements", href: "/admin/requirements", icon: ListChecks },
  { label: "Reports", href: "/admin/reports", icon: BarChart3 },
  { label: "Team", href: "/admin/team", icon: UsersRound },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireRole("admin");

  return (
    <AppShell
      tone="dark"
      brand="Medicaid Success"
      brandHref="/admin"
      nav={nav}
      userName={profile.full_name ?? "Admin"}
      userRole="admin"
    >
      <CommandPalette />
      {children}
    </AppShell>
  );
}
