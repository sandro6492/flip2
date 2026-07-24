"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { signOut } from "next-auth/react";
import {
  ChevronDown,
  Coins,
  Gift,
  LayoutDashboard,
  Link2,
  LogOut,
  Package,
  Settings,
  Shield,
  Target,
  Users,
  Wallet,
} from "lucide-react";
import { Avatar } from "@/components/ui/misc";
import { useBalance } from "@/stores/balance";
import { formatNumber } from "@/lib/utils";
import { toast } from "@/stores/toasts";
import { apiFetch } from "@/types";
import type { SessionUser } from "@/lib/api";

const links = [
  { href: "/dashboard", label: "Profile", icon: LayoutDashboard },
  { href: "/dashboard/wallet", label: "Wallet", icon: Wallet },
  { href: "/dashboard/inventory", label: "Inventory", icon: Package },
  { href: "/dashboard/missions", label: "Missions", icon: Target },
  { href: "/dashboard/friends", label: "Friends", icon: Users },
  { href: "/dashboard/affiliates", label: "Affiliates", icon: Link2 },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function UserMenu({ user }: { user: SessionUser }) {
  const [open, setOpen] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const balance = useBalance((s) => s.balance);
  const setBalance = useBalance((s) => s.setBalance);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const claimDaily = async () => {
    setClaiming(true);
    try {
      const { data } = await apiFetch<{ reward: number; streak: number; balance: number }>("/api/user/daily", {
        method: "POST",
        body: JSON.stringify({}),
      });
      setBalance(data.balance);
      toast.win(`Daily reward claimed!`, `+${formatNumber(data.reward)} coins · ${data.streak} day streak`);
    } catch (e) {
      toast.info(e instanceof Error ? e.message : "Come back later");
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      {/* Balance chip */}
      <Link
        href="/dashboard/wallet"
        className="hidden items-center gap-2 rounded-xl border border-amber-400/25 bg-amber-400/10 px-3 py-1.5 transition hover:border-amber-400/50 sm:flex"
      >
        <Coins className="h-4 w-4 text-amber-400" />
        <span className="font-mono text-sm font-bold text-amber-300">
          {balance == null ? "—" : formatNumber(balance)}
        </span>
      </Link>

      {/* Daily reward */}
      <button
        onClick={claimDaily}
        disabled={claiming}
        title="Claim daily reward"
        className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-300 transition hover:border-neon-gold/40 hover:text-amber-300"
      >
        <Gift className={claiming ? "h-4 w-4 animate-bounce" : "h-4 w-4"} />
      </button>

      {/* User dropdown */}
      <div ref={ref} className="relative">
        <button
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] py-1.5 pl-1.5 pr-2.5 transition hover:border-white/25"
        >
          <Avatar name={user.username} size={26} />
          <span className="hidden max-w-[100px] truncate text-sm font-semibold text-white md:block">
            {user.username}
          </span>
          <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition ${open ? "rotate-180" : ""}`} />
        </button>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.97 }}
              transition={{ duration: 0.16 }}
              className="absolute right-0 top-12 z-50 w-56 overflow-hidden rounded-2xl border border-white/10 bg-night-900/95 py-2 shadow-2xl backdrop-blur-xl"
            >
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-white/[0.05] hover:text-white"
                >
                  <l.icon className="h-4 w-4 text-slate-500" />
                  {l.label}
                </Link>
              ))}
              {user.role === "ADMIN" && (
                <Link
                  href="/admin"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 border-t border-white/[0.06] px-4 py-2.5 text-sm font-semibold text-neon-purple transition hover:bg-white/[0.05]"
                >
                  <Shield className="h-4 w-4" />
                  Admin Panel
                </Link>
              )}
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="flex w-full items-center gap-3 border-t border-white/[0.06] px-4 py-2.5 text-sm text-rose-400 transition hover:bg-white/[0.05]"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
