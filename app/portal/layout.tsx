import { FileText, FolderOpen, LayoutDashboard, MessageSquare, Settings } from "lucide-react";
import { AppShell, type NavItem } from "@/components/shared/app-shell";
import { requireRole } from "@/lib/auth/roles";

const nav: NavItem[] = [
  { label: "Dashboard", href: "/portal", icon: LayoutDashboard },
  { label: "My Application", href: "/portal/application", icon: FileText },
  { label: "Documents", href: "/portal/documents", icon: FolderOpen },
  { label: "Messages", href: "/portal/messages", icon: MessageSquare },
  { label: "Settings", href: "/portal/settings", icon: Settings },
];

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireRole("client");

  return (
    <AppShell
      tone="light"
      brand="Medicaid Success"
      brandHref="/portal"
      nav={nav}
      userName={profile.full_name ?? "Client"}
      userRole="client"
    >
      {children}
    </AppShell>
  );
}
