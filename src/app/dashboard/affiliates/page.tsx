"use client";

import { useQuery } from "@tanstack/react-query";
import { Copy, Link2, Users, Wallet } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, EmptyState, Skeleton } from "@/components/ui/misc";
import { CountUp } from "@/components/effects/count-up";
import { apiFetch, type UserProfile } from "@/types";
import { toast } from "@/stores/toasts";
import { AFFILIATE_RATE } from "@/lib/constants";
import { formatNumber, timeAgo } from "@/lib/utils";

interface ReferralRow {
  username: string;
  level: number;
  totalWagered: number;
  commission: number;
  createdAt: string;
}

export default function AffiliatesPage() {
  const { data: me, isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: () => apiFetch<{ user: UserProfile }>("/api/user/me").then((r) => r.data.user),
  });
  const { data: referrals } = useQuery({
    queryKey: ["referrals"],
    queryFn: () => apiFetch<{ referrals: ReferralRow[] }>("/api/user/referrals").then((r) => r.data.referrals),
  });

  const link = me ? `${typeof window !== "undefined" ? window.location.origin : ""}/register?ref=${me.referralCode}` : "";

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied`);
    } catch {
      toast.error("Copy failed");
    }
  };

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-32" /><Skeleton className="h-64" /></div>;
  if (!me) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-3 font-display text-2xl font-extrabold text-white">
          <Link2 className="h-6 w-6 text-neon-purple" /> Affiliate program
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Earn <span className="font-bold text-neon-blue">{AFFILIATE_RATE * 100}% of every wager</span> your referrals
          make — forever. Paid instantly in coins, win or lose.
        </p>
      </div>

      {/* link card */}
      <Card glow="#8b5cf6" className="p-6">
        <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Your referral link</p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <code className="flex-1 truncate rounded-xl border border-white/10 bg-night-950/80 px-4 py-3 font-mono text-sm text-neon-blue">
            {link}
          </code>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => copy(link, "Link")}>
              <Copy className="h-4 w-4" /> Copy link
            </Button>
            <Button variant="outline" onClick={() => copy(me.referralCode, "Code")}>
              Code: {me.referralCode}
            </Button>
          </div>
        </div>
      </Card>

      {/* stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { icon: Users, label: "Total referrals", value: me.referralCount, accent: "#38e1ff" },
          { icon: Wallet, label: "Lifetime commission", value: me.affiliateEarnings, accent: "#fbbf24" },
          {
            icon: Link2, label: "Est. per 100K wagered", value: Math.floor(100_000 * AFFILIATE_RATE), accent: "#a855f7",
          },
        ].map((s) => (
          <Card key={s.label} className="p-5">
            <s.icon className="h-5 w-5" style={{ color: s.accent }} />
            <p className="mt-2 font-mono text-2xl font-extrabold text-white">
              <CountUp value={s.value} />
            </p>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{s.label}</p>
          </Card>
        ))}
      </div>

      {/* referrals table */}
      <Card>
        <CardHeader>
          <CardTitle>Your referrals</CardTitle>
          <Badge tone="gray">{referrals?.length ?? 0}</Badge>
        </CardHeader>
        <CardContent>
          {!referrals || referrals.length === 0 ? (
            <EmptyState icon="🔗" title="No referrals yet" description="Share your link — when someone registers through it, they appear here." />
          ) : (
            <div className="space-y-1.5">
              {referrals.map((r) => (
                <div key={r.username} className="flex items-center gap-3 rounded-xl bg-white/[0.03] px-4 py-2.5 text-sm">
                  <Avatar name={r.username} size={32} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-white">{r.username}</p>
                    <p className="text-xs text-slate-500">Level {r.level} · joined {timeAgo(r.createdAt)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-xs text-slate-400">wagered {formatNumber(r.totalWagered)}</p>
                    <p className="font-mono text-xs font-bold text-emerald-300">+{formatNumber(r.commission)} earned</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
