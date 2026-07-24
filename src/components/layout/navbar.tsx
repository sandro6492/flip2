"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Gamepad2, Menu, MessageSquare, Volume2, VolumeX, X } from "lucide-react";
import { Logo } from "./logo";
import { UserMenu } from "./user-menu";
import { NotificationBell } from "./notification-bell";
import { Button } from "@/components/ui/button";
import { GAMES } from "@/lib/constants";
import { apiFetch, type UserProfile } from "@/types";
import { useBalance } from "@/stores/balance";
import { useLive } from "@/stores/live";
import { useSettings } from "@/stores/settings";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/cases", label: "Cases" },
  { href: "/games", label: "All Games" },
  { href: "/leaderboard", label: "Leaderboard" },
];

export function Navbar() {
  const { data: session, status } = useSession();
  const [gamesOpen, setGamesOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const setBalance = useBalance((s) => s.setBalance);
  const online = useLive((s) => s.online);
  const sound = useSettings((s) => s.sound);
  const toggleSound = useSettings((s) => s.toggleSound);
  const toggleChat = useSettings((s) => s.toggleChat);

  // Keep the global balance mirror fresh
  const { data: me } = useQuery({
    queryKey: ["me"],
    queryFn: () => apiFetch<{ user: UserProfile }>("/api/user/me").then((r) => r.data.user),
    enabled: status === "authenticated",
    refetchInterval: 60_000,
  });

  useEffect(() => {
    if (me) setBalance(me.balance);
  }, [me, setBalance]);

  useEffect(() => setMobileOpen(false), [pathname]);

  const sessionUser =
    status === "authenticated" && session?.user
      ? { id: session.user.id, email: session.user.email ?? "", username: session.user.username, role: session.user.role }
      : null;

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="border-b border-white/[0.06] bg-night-950/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Logo />

            {/* Desktop nav */}
            <nav className="hidden items-center gap-1 lg:flex">
              <div
                className="relative"
                onMouseEnter={() => setGamesOpen(true)}
                onMouseLeave={() => setGamesOpen(false)}
              >
                <button className="flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-300 transition hover:bg-white/[0.06] hover:text-white">
                  <Gamepad2 className="h-4 w-4 text-neon-blue" />
                  Games
                  <ChevronDown className={cn("h-3.5 w-3.5 transition", gamesOpen && "rotate-180")} />
                </button>
                <AnimatePresence>
                  {gamesOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      transition={{ duration: 0.18 }}
                      className="absolute left-0 top-full w-[26rem] pt-2"
                    >
                      <div className="grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-night-900/95 p-2 shadow-2xl backdrop-blur-xl">
                        {GAMES.map((g) => (
                          <Link
                            key={g.key}
                            href={g.href}
                            onClick={() => setGamesOpen(false)}
                            className="group rounded-xl p-3 transition hover:bg-white/[0.05]"
                          >
                            <p className="text-sm font-bold text-white transition group-hover:text-neon-blue">
                              {g.name}
                            </p>
                            <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{g.description}</p>
                          </Link>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              {NAV_LINKS.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className={cn(
                    "rounded-xl px-3.5 py-2 text-sm font-semibold transition hover:bg-white/[0.06]",
                    pathname === l.href ? "text-neon-blue" : "text-slate-300 hover:text-white"
                  )}
                >
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {/* online pill */}
            <div className="hidden items-center gap-1.5 rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 md:flex">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              <span className="text-xs font-bold text-emerald-300">{online.toLocaleString()} online</span>
            </div>

            <button
              onClick={toggleSound}
              aria-label="Toggle sound"
              className="hidden h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-300 transition hover:text-white sm:flex"
            >
              {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            <button
              onClick={toggleChat}
              aria-label="Toggle chat"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-300 transition hover:text-white"
            >
              <MessageSquare className="h-4 w-4" />
            </button>

            {status === "loading" ? (
              <div className="h-9 w-28 animate-pulse rounded-xl bg-white/[0.06]" />
            ) : sessionUser ? (
              <>
                <NotificationBell initialUnread={me?.unreadNotifications ?? 0} />
                <UserMenu user={sessionUser} />
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login">
                  <Button variant="ghost" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link href="/register" className="hidden sm:block">
                  <Button size="sm">Play now</Button>
                </Link>
              </div>
            )}

            {/* mobile hamburger */}
            <button
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-white lg:hidden"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-b border-white/[0.06] bg-night-950/95 backdrop-blur-xl lg:hidden"
          >
            <div className="grid grid-cols-2 gap-1 p-3">
              {[...GAMES.map((g) => ({ href: g.href, label: g.name })), ...NAV_LINKS.filter((l) => l.href !== "/games")].map(
                (l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-white/[0.06] hover:text-white"
                  >
                    {l.label}
                  </Link>
                )
              )}
              {!sessionUser && (
                <Link href="/register" className="col-span-2">
                  <Button className="mt-1 w-full">Create free account</Button>
                </Link>
              )}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
