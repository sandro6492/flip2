"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Link2, Package, Settings, Target, Users, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/wallet", label: "Wallet", icon: Wallet },
  { href: "/dashboard/inventory", label: "Inventory", icon: Package },
  { href: "/dashboard/missions", label: "Missions", icon: Target },
  { href: "/dashboard/friends", label: "Friends", icon: Users },
  { href: "/dashboard/affiliates", label: "Affiliates", icon: Link2 },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[220px_1fr]">
      {/* side nav */}
      <aside>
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
                    ? "bg-gradient-to-r from-neon-blue/15 to-neon-violet/15 text-white shadow-inner-glow"
                    : "text-slate-400 hover:bg-white/[0.05] hover:text-white"
                )}
              >
                <item.icon className={cn("h-4 w-4", active ? "text-neon-blue" : "text-slate-500")} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <section className="min-w-0">{children}</section>
    </div>
  );
}
