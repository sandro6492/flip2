"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Ban, ChevronLeft, ChevronRight, Coins, Search, ShieldCheck, Undo2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Field, Textarea, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/misc";
import { apiFetch } from "@/types";
import { toast } from "@/stores/toasts";
import { formatNumber, timeAgo } from "@/lib/utils";

interface AdminUser {
  id: string; email: string; username: string; role: "USER" | "MODERATOR" | "ADMIN";
  balance: number; level: number; totalWagered: number; banned: boolean; banReason: string | null;
  robloxUsername: string | null; createdAt: string;
  _count: { bets: number; referrals: number };
}

interface UsersData {
  users: AdminUser[]; total: number; page: number; pages: number;
}

export default function AdminUsers() {
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [coinModal, setCoinModal] = useState<AdminUser | null>(null);
  const [banModal, setBanModal] = useState<AdminUser | null>(null);
  const [coinAmount, setCoinAmount] = useState(1000);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-users", query, page],
    queryFn: () =>
      apiFetch<UsersData>(`/api/admin/users?query=${encodeURIComponent(query)}&page=${page}`).then((r) => r.data),
    placeholderData: (prev) => prev,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin-users"] });

  const patch = async (payload: unknown, success: string) => {
    setBusy(true);
    try {
      await apiFetch("/api/admin/users", { method: "PATCH", body: JSON.stringify(payload) });
      toast.success(success);
      setCoinModal(null);
      setBanModal(null);
      setReason("");
      refresh();
    } catch (e) {
      toast.error("Action failed", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  const roleTone = { ADMIN: "purple", MODERATOR: "blue", USER: "gray" } as const;

  return (
    <div className="space-y-5">
      <Card className="p-4">
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-slate-500" />
          <Input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            placeholder="Search username, email or Roblox name…"
            className="border-0 bg-transparent focus:ring-0"
          />
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Users</CardTitle>
          <Badge tone="gray">{data?.total ?? 0} total</Badge>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">{[...Array(8)].map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/[0.06] text-[11px] uppercase tracking-wider text-slate-500">
                      <th className="pb-2 pr-4">User</th>
                      <th className="pb-2 pr-4">Role</th>
                      <th className="pb-2 pr-4 text-right">Balance</th>
                      <th className="pb-2 pr-4 text-right">Wagered</th>
                      <th className="pb-2 pr-4 text-right">Bets</th>
                      <th className="pb-2 pr-4">Status</th>
                      <th className="pb-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data?.users.map((u) => (
                      <tr key={u.id} className="border-b border-white/[0.04] transition hover:bg-white/[0.02]">
                        <td className="py-3 pr-4">
                          <p className="font-bold text-white">{u.username} <span className="ml-1 text-[10px] font-normal text-slate-500">LV{u.level}</span></p>
                          <p className="text-xs text-slate-500">{u.email}{u.robloxUsername ? ` · 🎮 ${u.robloxUsername}` : ""}</p>
                        </td>
                        <td className="pr-4"><Badge tone={roleTone[u.role]}>{u.role}</Badge></td>
                        <td className="pr-4 text-right font-mono text-amber-300">{formatNumber(u.balance)}</td>
                        <td className="pr-4 text-right font-mono text-slate-400">{formatNumber(u.totalWagered)}</td>
                        <td className="pr-4 text-right font-mono text-slate-400">{formatNumber(u._count.bets)}</td>
                        <td className="pr-4">
                          {u.banned ? <Badge tone="red">banned</Badge> : <Badge tone="green">active</Badge>}
                        </td>
                        <td className="py-2 text-right">
                          <div className="flex justify-end gap-1.5">
                            <Button size="icon" variant="secondary" title="Adjust coins" onClick={() => { setCoinModal(u); setCoinAmount(1000); }}>
                              <Coins className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              size="icon" variant="secondary" title={u.banned ? "Unban" : "Ban"}
                              onClick={() => (u.banned ? patch({ op: "ban", data: { userId: u.id, banned: false } }, `${u.username} unbanned`) : setBanModal(u))}
                            >
                              {u.banned ? <Undo2 className="h-3.5 w-3.5 text-emerald-400" /> : <Ban className="h-3.5 w-3.5 text-rose-400" />}
                            </Button>
                            <Select
                              value={u.role}
                              onChange={(e) => patch({ op: "role", data: { userId: u.id, role: e.target.value } }, `Role updated to ${e.target.value}`)}
                              className="h-9 w-28 px-2 text-xs"
                            >
                              <option value="USER">USER</option>
                              <option value="MODERATOR">MODERATOR</option>
                              <option value="ADMIN">ADMIN</option>
                            </Select>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <p className="text-xs text-slate-500">Page {data?.page} of {data?.pages}</p>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="secondary" disabled={page >= (data?.pages ?? 1)} onClick={() => setPage((p) => p + 1)}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* coins modal */}
      <Modal open={!!coinModal} onClose={() => setCoinModal(null)} title={`Adjust coins — ${coinModal?.username}`}>
        <div className="space-y-4">
          <p className="text-sm text-slate-400">
            Current balance: <span className="font-mono font-bold text-amber-300">{formatNumber(coinModal?.balance ?? 0)}</span>
          </p>
          <Field label="Amount (negative to deduct)">
            <div className="flex gap-2">
              {[-10000, -1000, 1000, 10000].map((v) => (
                <Button key={v} size="sm" variant="ghost" onClick={() => setCoinAmount(v)}>{v > 0 ? `+${v / 1000}K` : `${v / 1000}K`}</Button>
              ))}
            </div>
            <Input type="number" value={coinAmount} onChange={(e) => setCoinAmount(Number(e.target.value))} className="mt-2 font-mono" />
          </Field>
          <Field label="Reason (optional)">
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Compensation, contest prize, correction…" />
          </Field>
          <Button
            className="w-full"
            loading={busy}
            onClick={() => patch({ op: "coins", data: { userId: coinModal!.id, amount: coinAmount, reason: reason || undefined } }, "Balance adjusted")}
            disabled={!coinAmount}
          >
            Apply adjustment
          </Button>
        </div>
      </Modal>

      {/* ban modal */}
      <Modal open={!!banModal} onClose={() => setBanModal(null)} title={<span className="text-rose-400">Ban {banModal?.username}</span>}>
        <div className="space-y-4">
          <p className="text-sm text-slate-400">
            Banned users can't sign in, bet, or trade. Their balance & inventory stay frozen.
          </p>
          <Field label="Ban reason (shown to the user)">
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Violation of platform rules…" />
          </Field>
          <Button
            variant="danger" className="w-full" loading={busy}
            onClick={() => patch({ op: "ban", data: { userId: banModal!.id, banned: true, reason: reason || undefined } }, `${banModal?.username} banned`)}
          >
            <ShieldCheck className="h-4 w-4" /> Confirm ban
          </Button>
        </div>
      </Modal>
    </div>
  );
}
