"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Gamepad2, Inbox, LayoutDashboard, ShieldAlert, Ticket, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/games", label: "Games", icon: Gamepad2 },
  { href: "/admin/promos", label: "Promo codes", icon: Ticket },
  { href: "/admin/requests", label: "Requests", icon: Inbox },
  { href: "/admin/logs", label: "Audit logs", icon: Activity },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <aside className="space-y-4">
      <div className="flex items-center gap-2">
        <ShieldAlert className="h-5 w-5 text-neon-purple" />
        <span className="font-display text-lg font-extrabold text-white">Admin</span>
        <Badge tone="purple">staff</Badge>
      </div>
      <nav className="flex gap-1 overflow-x-auto pb-2 lg:sticky lg:top-20 lg:flex-col lg:overflow-visible lg:pb-0">
        {NAV.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex shrink-0 items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition",
                active
                  ? "bg-gradient-to-r from-neon-purple/20 to-neon-blue/10 text-white shadow-inner-glow"
                  : "text-slate-400 hover:bg-white/[0.05] hover:text-white"
              )}
            >
              <item.icon className={cn("h-4 w-4", active ? "text-neon-purple" : "text-slate-500")} />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
