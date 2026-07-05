import Link from "next/link";
import { cn } from "@/lib/utils";
import { MobileNav } from "./mobile-nav";
import { SignOutButton } from "./sign-out-button";
import { SidebarNavLinks, type NavItem } from "./sidebar-nav";

export type { NavItem };

interface AppShellProps {
  /** dark = Bolt-style admin CRM; light = client/agent/referral portals */
  tone: "dark" | "light";
  brand: string;
  brandHref: string;
  nav: NavItem[];
  userName: string;
  userRole: string;
  children: React.ReactNode;
}

export function AppShell({
  tone,
  brand,
  brandHref,
  nav,
  userName,
  userRole,
  children,
}: AppShellProps) {
  const dark = tone === "dark";

  return (
    <div className="flex min-h-screen">
      <aside
        className={cn(
          "hidden w-60 shrink-0 flex-col border-r md:flex",
          dark ? "border-slate-800 bg-slate-950 text-slate-300" : "bg-card",
        )}
      >
        <div className={cn("flex h-16 items-center px-5", dark && "border-b border-slate-800")}>
          <Link
            href={brandHref}
            className={cn("text-base font-bold tracking-tight", dark ? "text-white" : "text-primary")}
          >
            {brand}
          </Link>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          <SidebarNavLinks items={nav} tone={tone} />
        </nav>

        <div className={cn("border-t p-3", dark ? "border-slate-800" : "")}>
          <div className="px-3 pb-2">
            <p className={cn("truncate text-sm font-medium", dark ? "text-white" : "")}>
              {userName}
            </p>
            <p className={cn("text-xs capitalize", dark ? "text-slate-500" : "text-muted-foreground")}>
              {userRole}
            </p>
          </div>
          <SignOutButton
            className={
              dark
                ? "text-slate-400 hover:bg-slate-900 hover:text-white"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            }
          />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col bg-slate-50">
        {/* Mobile top bar */}
        <header className="flex h-14 items-center justify-between border-b bg-card px-4 md:hidden">
          <Link href={brandHref} className="font-bold text-primary">
            {brand}
          </Link>
          <span className="truncate text-sm text-muted-foreground">{userName}</span>
        </header>

        <MobileNav items={nav} />

        <main id="main-content" className="flex-1 p-4 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
