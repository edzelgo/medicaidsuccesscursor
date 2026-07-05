"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export function SidebarNavLinks({ items, tone }: { items: NavItem[]; tone: "dark" | "light" }) {
  const pathname = usePathname();
  const dark = tone === "dark";

  return (
    <>
      {items.map((item) => {
        const active =
          pathname === item.href ||
          (pathname.startsWith(`${item.href}/`) &&
            !["/portal", "/agent", "/referrals", "/admin"].includes(item.href));
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              dark
                ? active
                  ? "bg-slate-900 text-white"
                  : "text-slate-400 hover:bg-slate-900 hover:text-white"
                : active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
            aria-current={active ? "page" : undefined}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </>
  );
}
