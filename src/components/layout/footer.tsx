import Link from "next/link";
import { Logo } from "./logo";
import { GAMES, SITE_NAME } from "@/lib/constants";

const columns = [
  {
    title: "Games",
    links: GAMES.slice(0, 5).map((g) => ({ href: g.href, label: g.name })),
  },
  {
    title: "Platform",
    links: [
      { href: "/leaderboard", label: "Leaderboard" },
      { href: "/dashboard/missions", label: "Missions" },
      { href: "/dashboard/affiliates", label: "Affiliates" },
      { href: "/dashboard/settings", label: "Provably Fair" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/register", label: "Create account" },
      { href: "/login", label: "Sign in" },
      { href: "/dashboard", label: "Profile" },
      { href: "/dashboard/wallet", label: "Wallet" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="relative z-10 mt-24 border-t border-white/[0.06] bg-night-900/40">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-xs text-sm leading-relaxed text-slate-500">
            A next-generation virtual coin arcade. Provably fair games, live multiplayer and deep progression — no
            real money, ever.
          </p>
          <div className="flex items-center gap-2 pt-1">
            <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-bold text-slate-300">
              18+
            </span>
            <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-bold text-slate-300">
              Provably Fair
            </span>
            <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-bold text-slate-300">
              Virtual Currency
            </span>
          </div>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <h4 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-400">{col.title}</h4>
            <ul className="space-y-2.5">
              {col.links.map((l) => (
                <li key={l.href + l.label}>
                  <Link href={l.href} className="text-sm text-slate-500 transition hover:text-neon-blue">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/[0.05]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-slate-600 sm:px-6 md:flex-row">
          <p>© {new Date().getFullYear()} {SITE_NAME}. All rights reserved.</p>
          <p className="max-w-xl text-center md:text-right">
            {SITE_NAME} uses virtual coins with no monetary value and is not affiliated with, endorsed by, or
            sponsored by Roblox Corporation. Play responsibly.
          </p>
        </div>
      </div>
    </footer>
  );
}
