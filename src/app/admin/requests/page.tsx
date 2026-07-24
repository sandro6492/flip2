"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ExternalLink, Inbox, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { apiFetch } from "@/types";
import { toast } from "@/stores/toasts";
import { formatNumber, timeAgo } from "@/lib/utils";

interface WithdrawRow {
  id: string; value: number; tradeUrl: string; items: any[]; createdAt: string;
  user: { username: string; robloxUsername: string | null; level: number };
}
interface DepositRow {
  id: string; value: number; description: string; createdAt: string;
  user: { username: string; robloxUsername: string | null; level: number };
}

export default function AdminRequests() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("PENDING");
  const [busy, setBusy] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-requests", status],
    queryFn: () =>
      apiFetch<{ withdrawals: WithdrawRow[]; deposits: DepositRow[] }>(`/api/admin/requests?status=${status}`).then((r) => r.data),
  });

  const act = async (id: string, kind: "withdraw" | "deposit", action: "approve" | "reject" | "complete") => {
    setBusy(id + action);
    try {
      await apiFetch("/api/admin/requests", { method: "PATCH", body: JSON.stringify({ id, kind, action }) });
      toast.success(`Request ${action}d`);
      queryClient.invalidateQueries({ queryKey: ["admin-requests"] });
    } catch (e) {
      toast.error("Action failed", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 font-display text-xl font-extrabold text-white">
          <Inbox className="h-5 w-5 text-neon-pink" /> Trade requests
        </h1>
        <Tabs
          className="requests"
          tabs={["PENDING", "APPROVED", "COMPLETED", "REJECTED"].map((s) => ({ key: s, label: s }))}
          active={status}
          onChange={setStatus}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        {/* withdrawals */}
        <Card>
          <CardHeader>
            <CardTitle>Withdrawals</CardTitle>
            <Badge tone="gold">{data?.withdrawals.length ?? 0}</Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            {isLoading ? (
              [...Array(3)].map((_, i) => <Skeleton key={i} className="h-24" />)
            ) : !data || data.withdrawals.length === 0 ? (
              <EmptyState icon="📤" title={`No ${status.toLowerCase()} withdrawals`} />
            ) : (
              data.withdrawals.map((w) => (
                <div key={w.id} className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-bold text-white">{w.user.username}</span>
                    <span className="text-xs text-slate-500">LV{w.user.level}{w.user.robloxUsername ? ` · 🎮 ${w.user.robloxUsername}` : ""}</span>
                    <Badge tone="gold" className="ml-auto">{formatNumber(w.value)} value</Badge>
                    <span className="text-[10px] text-slate-600">{timeAgo(w.createdAt)}</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    {Array.isArray(w.items) ? w.items.map((i: any) => `${i.emoji} ${i.name}`).join(" · ") : ""}
                  </p>
                  <a href={w.tradeUrl} target="_blank" rel="noreferrer" className="mt-1.5 flex items-center gap-1 truncate font-mono text-[11px] text-neon-blue hover:underline">
                    {w.tradeUrl} <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                  {status === "PENDING" && (
                    <div className="mt-3 flex gap-2">
                      <Button size="sm" variant="gold" loading={busy === w.id + "approve"} onClick={() => act(w.id, "withdraw", "approve")}>
                        <Check className="h-3.5 w-3.5" /> Approve
                      </Button>
                      <Button size="sm" variant="secondary" loading={busy === w.id + "reject"} onClick={() => act(w.id, "withdraw", "reject")}>
                        <X className="h-3.5 w-3.5" /> Reject & refund
                      </Button>
                    </div>
                  )}
                  {status === "APPROVED" && (
                    <Button size="sm" className="mt-3" loading={busy === w.id + "complete"} onClick={() => act(w.id, "withdraw", "complete")}>
                      Mark completed (trade sent)
                    </Button>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* deposits */}
        <Card>
          <CardHeader>
            <CardTitle>Deposits</CardTitle>
            <Badge tone="green">{data?.deposits.length ?? 0}</Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            {isLoading ? (
              [...Array(3)].map((_, i) => <Skeleton key={i} className="h-24" />)
            ) : !data || data.deposits.length === 0 ? (
              <EmptyState icon="📥" title={`No ${status.toLowerCase()} deposits`} />
            ) : (
              data.deposits.map((d) => (
                <div key={d.id} className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-bold text-white">{d.user.username}</span>
                    <span className="text-xs text-slate-500">LV{d.user.level}{d.user.robloxUsername ? ` · 🎮 ${d.user.robloxUsername}` : ""}</span>
                    <Badge tone="green" className="ml-auto">+{formatNumber(d.value)}</Badge>
                    <span className="text-[10px] text-slate-600">{timeAgo(d.createdAt)}</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-400">{d.description}</p>
                  {status === "PENDING" && (
                    <div className="mt-3 flex gap-2">
                      <Button size="sm" variant="gold" loading={busy === d.id + "approve"} onClick={() => act(d.id, "deposit", "approve")}>
                        <Check className="h-3.5 w-3.5" /> Credit coins
                      </Button>
                      <Button size="sm" variant="secondary" loading={busy === d.id + "reject"} onClick={() => act(d.id, "deposit", "reject")}>
                        <X className="h-3.5 w-3.5" /> Reject
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
