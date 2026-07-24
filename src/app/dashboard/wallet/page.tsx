"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDownToLine, ArrowUpFromLine, Gift, History, Ticket, Wallet as WalletIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/misc";
import { ItemCard } from "@/components/items/item-card";
import { CountUp } from "@/components/effects/count-up";
import { apiFetch, type InventoryItemDto, type UserProfile } from "@/types";
import { toast } from "@/stores/toasts";
import { useBalance } from "@/stores/balance";
import { useSfx } from "@/hooks/use-sfx";
import { DAILY_REWARDS } from "@/lib/constants";
import { cn, formatNumber, timeAgo } from "@/lib/utils";

interface HistoryData {
  transactions: { id: string; type: string; amount: number; balanceAfter: number; createdAt: string; meta: any }[];
  deposits: { id: string; value: number; status: string; description: string; createdAt: string }[];
  withdrawals: { id: string; value: number; status: string; items: any[]; createdAt: string }[];
}

const TX_STYLE: Record<string, string> = {
  DEPOSIT: "text-emerald-300", WIN: "text-emerald-300", DAILY_REWARD: "text-amber-300", PROMO: "text-amber-300",
  ADMIN_ADJUST: "text-neon-purple", AFFILIATE: "text-neon-blue", MISSION_REWARD: "text-amber-300",
  ITEM_SELL: "text-emerald-300", REFUND: "text-emerald-300",
  BET: "text-rose-400", WITHDRAWAL: "text-rose-400", CASE_OPEN: "text-rose-400",
};

const STATUS_TONE: Record<string, "gold" | "green" | "red" | "gray"> = {
  PENDING: "gold", APPROVED: "green", COMPLETED: "green", REJECTED: "red",
};

export default function WalletPage() {
  const queryClient = useQueryClient();
  const setBalance = useBalance((s) => s.setBalance);
  const sfx = useSfx();
  const [tab, setTab] = useState("transactions");
  const [promo, setPromo] = useState("");
  const [deposit, setDeposit] = useState({ value: 500, description: "" });
  const [tradeUrl, setTradeUrl] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const { data: me } = useQuery({
    queryKey: ["me"],
    queryFn: () => apiFetch<{ user: UserProfile }>("/api/user/me").then((r) => r.data.user),
  });
  const { data: history } = useQuery({
    queryKey: ["wallet-history"],
    queryFn: () => apiFetch<HistoryData>("/api/user/transactions").then((r) => r.data),
  });
  const { data: inventory } = useQuery({
    queryKey: ["inventory"],
    queryFn: () => apiFetch<{ items: InventoryItemDto[] }>("/api/inventory").then((r) => r.data),
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["me"] });
    queryClient.invalidateQueries({ queryKey: ["wallet-history"] });
    queryClient.invalidateQueries({ queryKey: ["inventory"] });
  };

  const redeemPromo = async () => {
    if (!promo.trim()) return;
    setBusy("promo");
    try {
      const { data } = await apiFetch<{ reward: number; balance: number }>("/api/user/promo", {
        method: "POST", body: JSON.stringify({ code: promo.trim() }),
      });
      setBalance(data.balance);
      sfx.win();
      toast.win("Promo redeemed!", `+${formatNumber(data.reward)} coins`);
      setPromo("");
      refresh();
    } catch (e) {
      toast.error("Invalid code", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(null);
    }
  };

  const claimDaily = async () => {
    setBusy("daily");
    try {
      const { data } = await apiFetch<{ reward: number; streak: number; balance: number }>("/api/user/daily", {
        method: "POST", body: "{}",
      });
      setBalance(data.balance);
      sfx.win();
      toast.win(`Day ${data.streak} reward!`, `+${formatNumber(data.reward)} coins — keep the streak alive`);
      refresh();
    } catch (e) {
      toast.info("Not yet!", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(null);
    }
  };

  const requestDeposit = async () => {
    setBusy("deposit");
    try {
      await apiFetch("/api/wallet/deposit", { method: "POST", body: JSON.stringify(deposit) });
      toast.success("Deposit requested", "Staff will review your trade shortly.");
      setDeposit({ value: 500, description: "" });
      refresh();
    } catch (e) {
      toast.error("Request failed", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(null);
    }
  };

  const requestWithdraw = async () => {
    setBusy("withdraw");
    try {
      await apiFetch("/api/wallet/withdraw", {
        method: "POST",
        body: JSON.stringify({ inventoryItemIds: selected, tradeUrl }),
      });
      toast.success("Withdrawal requested", "Items locked — we'll send the Roblox trade after review.");
      setSelected([]);
      refresh();
    } catch (e) {
      toast.error("Request failed", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(null);
    }
  };

  const selectedValue = (inventory?.items ?? [])
    .filter((i) => selected.includes(i.id))
    .reduce((a, i) => a + i.item.value, 0);

  const streak = me?.dailyStreak ?? 0;

  return (
    <div className="space-y-6">
      {/* balance + quick actions */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card glow="#fbbf24" className="flex flex-col justify-between p-6">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-400">
              <WalletIcon className="h-4 w-4" /> Coin balance
            </p>
            <p className="mt-2 font-mono text-4xl font-extrabold text-white">
              <CountUp value={me?.balance ?? 0} />
            </p>
          </div>
          <p className="mt-4 text-xs text-slate-500">
            Earn via daily rewards, missions, promos, affiliates — or request an item deposit below.
          </p>
        </Card>

        {/* daily reward */}
        <Card className="p-6">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-neon-purple">
            <Gift className="h-4 w-4" /> Daily reward
          </p>
          <div className="mt-3 flex items-center gap-1.5">
            {DAILY_REWARDS.map((r, i) => (
              <div
                key={i}
                className={cn(
                  "flex-1 rounded-lg border px-1 py-1.5 text-center font-mono text-[10px] font-bold",
                  i < streak
                    ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
                    : i === streak
                      ? "border-amber-400/60 bg-amber-400/10 text-amber-300 animate-pulse-glow"
                      : "border-white/10 text-slate-600"
                )}
              >
                {formatNumber(r)}
              </div>
            ))}
          </div>
          <Button onClick={claimDaily} loading={busy === "daily"} className="mt-3 w-full" variant="gold">
            Claim day {Math.min(streak + 1, 7)} · {formatNumber(DAILY_REWARDS[Math.min(streak, 6)])} coins
          </Button>
        </Card>

        {/* promo */}
        <Card className="p-6">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-neon-blue">
            <Ticket className="h-4 w-4" /> Promo code
          </p>
          <div className="mt-3 flex gap-2">
            <Input value={promo} onChange={(e) => setPromo(e.target.value.toUpperCase())} placeholder="WELCOME100" className="font-mono uppercase" />
            <Button onClick={redeemPromo} loading={busy === "promo"} disabled={promo.length < 3}>Redeem</Button>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Codes drop in chat, on missions, and during events. Try <span className="font-mono text-amber-300">WELCOME100</span>.
          </p>
        </Card>
      </div>

      {/* deposit + withdraw */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><ArrowDownToLine className="h-5 w-5 text-emerald-400" /> Request deposit</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field label="Estimated value (coins)">
              <Input type="number" min={10} value={deposit.value} onChange={(e) => setDeposit((d) => ({ ...d, value: Number(e.target.value) }))} />
            </Field>
            <Field label="What are you trading in?" hint="List the Roblox items you're offering — staff verifies via trade.">
              <Textarea value={deposit.description} onChange={(e) => setDeposit((d) => ({ ...d, description: e.target.value }))} placeholder="e.g. 2x Valkyrie Helm, 1x Dominus Frigidus…" />
            </Field>
            <Button onClick={requestDeposit} loading={busy === "deposit"} disabled={deposit.description.length < 4 || deposit.value < 10} className="w-full">
              Submit deposit request
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><ArrowUpFromLine className="h-5 w-5 text-neon-pink" /> Withdraw items</CardTitle>
            {selectedValue > 0 && <Badge tone="gold">{formatNumber(selectedValue)} selected</Badge>}
          </CardHeader>
          <CardContent className="space-y-4">
            <Field label="Roblox trade URL">
              <Input value={tradeUrl} onChange={(e) => setTradeUrl(e.target.value)} placeholder={me?.tradeUrl ?? "https://www.roblox.com/users/…/trade"} />
            </Field>
            {!inventory || inventory.items.length === 0 ? (
              <EmptyState icon="🎒" title="Inventory is empty" description="Open cases to collect items you can withdraw." />
            ) : (
              <div className="grid max-h-56 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
                {inventory.items.map((inv) => (
                  <ItemCard
                    key={inv.id}
                    item={inv.item}
                    size="sm"
                    selected={selected.includes(inv.id)}
                    onClick={() => setSelected((s) => (s.includes(inv.id) ? s.filter((x) => x !== inv.id) : [...s, inv.id]))}
                  />
                ))}
              </div>
            )}
            <Button onClick={requestWithdraw} loading={busy === "withdraw"} disabled={selected.length === 0 || tradeUrl.length < 12} variant="danger" className="w-full">
              Request withdrawal{selected.length > 0 ? ` (${selected.length})` : ""}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* history */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><History className="h-5 w-5 text-slate-400" /> History</CardTitle>
          <Tabs
            className="wallet"
            tabs={[
              { key: "transactions", label: "Coins" },
              { key: "deposits", label: "Deposits" },
              { key: "withdrawals", label: "Withdrawals" },
            ]}
            active={tab}
            onChange={setTab}
          />
        </CardHeader>
        <CardContent>
          {tab === "transactions" && (
            !history || history.transactions.length === 0 ? (
              <EmptyState icon="🪙" title="No transactions yet" />
            ) : (
              <div className="space-y-1.5">
                {history.transactions.map((t) => (
                  <div key={t.id} className="flex items-center gap-3 rounded-xl bg-white/[0.03] px-4 py-2.5 text-sm">
                    <span className="w-28 truncate text-xs font-bold uppercase tracking-wide text-slate-400">{t.type.replace(/_/g, " ")}</span>
                    <span className={cn("font-mono font-bold", TX_STYLE[t.type] ?? "text-slate-300")}>
                      {t.amount >= 0 ? "+" : ""}{formatNumber(t.amount)}
                    </span>
                    <span className="ml-auto font-mono text-xs text-slate-600">bal {t.balanceAfter >= 0 ? formatNumber(t.balanceAfter) : "—"}</span>
                    <span className="w-14 text-right text-[10px] text-slate-600">{timeAgo(t.createdAt)}</span>
                  </div>
                ))}
              </div>
            )
          )}
          {tab === "deposits" && (
            !history || history.deposits.length === 0 ? (
              <EmptyState icon="📥" title="No deposits requested" />
            ) : (
              <div className="space-y-1.5">
                {history.deposits.map((d) => (
                  <div key={d.id} className="flex items-center gap-3 rounded-xl bg-white/[0.03] px-4 py-2.5 text-sm">
                    <Badge tone={STATUS_TONE[d.status] ?? "gray"}>{d.status}</Badge>
                    <span className="truncate text-slate-300">{d.description}</span>
                    <span className="ml-auto font-mono text-xs font-bold text-amber-300">{formatNumber(d.value)}</span>
                    <span className="w-14 text-right text-[10px] text-slate-600">{timeAgo(d.createdAt)}</span>
                  </div>
                ))}
              </div>
            )
          )}
          {tab === "withdrawals" && (
            !history || history.withdrawals.length === 0 ? (
              <EmptyState icon="📤" title="No withdrawals requested" />
            ) : (
              <div className="space-y-1.5">
                {history.withdrawals.map((w) => (
                  <div key={w.id} className="flex items-center gap-3 rounded-xl bg-white/[0.03] px-4 py-2.5 text-sm">
                    <Badge tone={STATUS_TONE[w.status] ?? "gray"}>{w.status}</Badge>
                    <span className="truncate text-slate-300">
                      {Array.isArray(w.items) ? w.items.map((i: any) => `${i.emoji} ${i.name}`).join(", ") : "items"}
                    </span>
                    <span className="ml-auto font-mono text-xs font-bold text-amber-300">{formatNumber(w.value)}</span>
                    <span className="w-14 text-right text-[10px] text-slate-600">{timeAgo(w.createdAt)}</span>
                  </div>
                ))}
              </div>
            )
          )}
        </CardContent>
      </Card>
    </div>
  );
}
