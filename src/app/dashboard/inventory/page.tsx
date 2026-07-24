"use client";

import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowUpRight, Coins, Package, Swords } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState, Skeleton, Progress } from "@/components/ui/misc";
import { ItemCard } from "@/components/items/item-card";
import { apiFetch, type InventoryItemDto, type ItemDto } from "@/types";
import { toast } from "@/stores/toasts";
import { useBalance } from "@/stores/balance";
import { useSfx } from "@/hooks/use-sfx";
import { fireWinConfetti } from "@/lib/confetti";
import { formatNumber, sleep } from "@/lib/utils";

export default function InventoryPage() {
  const queryClient = useQueryClient();
  const setBalance = useBalance((s) => s.setBalance);
  const sfx = useSfx();
  const [selected, setSelected] = useState<string[]>([]);
  const [upgradeFrom, setUpgradeFrom] = useState<string | null>(null);
  const [upgradeTarget, setUpgradeTarget] = useState<string | null>(null);
  const [rolling, setRolling] = useState<{ chance: number } | null>(null);
  const [busy, setBusy] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["inventory"],
    queryFn: () => apiFetch<{ items: InventoryItemDto[]; totalValue: number }>("/api/inventory").then((r) => r.data),
  });
  const { data: catalogue } = useQuery({
    queryKey: ["items"],
    queryFn: () => apiFetch<{ items: ItemDto[] }>("/api/items").then((r) => r.data.items),
    retry: 1,
  });

  const items = data?.items ?? [];
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const selectedValue = items.filter((i) => selected.includes(i.id)).reduce((a, i) => a + i.item.value, 0);
  const fromItem = items.find((i) => i.id === upgradeFrom);

  const upgradeTargets = useMemo(() => {
    if (!fromItem || !catalogue) return [];
    return catalogue.filter((t) => t.value > fromItem.item.value).slice(-50).reverse();
  }, [fromItem, catalogue]);

  const targetItem = catalogue?.find((t) => t.id === upgradeTarget);
  const chance = fromItem && targetItem ? Math.min(0.8, (fromItem.item.value / targetItem.value) * 0.95) : 0;

  const sell = async (ids: string[]) => {
    if (ids.length === 0) return;
    setBusy(true);
    try {
      const { data: res } = await apiFetch<{ credited: number; balance: number }>("/api/inventory/sell", {
        method: "POST",
        body: JSON.stringify({ inventoryItemIds: ids }),
      });
      setBalance(res.balance);
      sfx.coin();
      toast.success(`Sold ${ids.length} item${ids.length > 1 ? "s" : ""}`, `+${formatNumber(res.credited)} coins`);
      setSelected([]);
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
    } catch (e) {
      toast.error("Sell failed", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  const runUpgrade = async () => {
    if (!upgradeFrom || !upgradeTarget) return;
    setBusy(true);
    setRolling({ chance });
    sfx.bet();
    try {
      const api = apiFetch<{ won: boolean; wonItem: ItemDto | null }>("/api/inventory/upgrade", {
        method: "POST",
        body: JSON.stringify({ inventoryItemId: upgradeFrom, targetItemId: upgradeTarget }),
      });
      await sleep(2400); // let the suspense bar breathe
      const { data: res } = await api;
      setRolling(null);
      if (res.won && res.wonItem) {
        sfx.bigWin();
        fireWinConfetti(false);
        toast.win("Upgrade successful!", `${res.wonItem.emoji} ${res.wonItem.name} is in your inventory`);
      } else {
        sfx.lose();
        toast.error("Upgrade failed", "Your item was consumed by the machine.");
      }
      setUpgradeFrom(null);
      setUpgradeTarget(null);
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
    } catch (e) {
      setRolling(null);
      toast.error("Upgrade failed", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-28" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">{[...Array(12)].map((_, i) => <Skeleton key={i} className="h-36" />)}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* summary + bulk actions */}
      <Card glow="#a855f7" className="flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-neon-purple">
            <Package className="h-4 w-4" /> Inventory value
          </p>
          <p className="mt-1 font-mono text-3xl font-extrabold text-white">{formatNumber(data?.totalValue ?? 0)}</p>
          <p className="text-xs text-slate-500">{items.length} item{items.length === 1 ? "" : "s"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setSelected(items.map((i) => i.id))} disabled={items.length === 0}>
            Select all
          </Button>
          <Button variant="gold" onClick={() => sell(selected)} loading={busy} disabled={selected.length === 0}>
            <Coins className="h-4 w-4" /> Sell {selected.length > 0 ? `${selected.length} for ${formatNumber(selectedValue)}` : "selected"}
          </Button>
        </div>
      </Card>

      {items.length === 0 ? (
        <Card>
          <EmptyState
            icon="🎁"
            title="Nothing here yet"
            description="Open cases on the cases page to start your collection."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
          {items.map((inv, i) => (
            <motion.div key={inv.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.03, 0.6) }}>
              <ItemCard item={inv.item} selected={selected.includes(inv.id)} onClick={() => toggle(inv.id)} />
            </motion.div>
          ))}
        </div>
      )}

      {/* upgrade */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Swords className="h-5 w-5 text-neon-pink" /> Upgrade machine</CardTitle>
          <Badge tone="gray">Risk an item for a rarer one</Badge>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <EmptyState icon="⚙️" title="Open some cases first" description="You need an item to risk in the upgrade machine." />
          ) : (
            <div className="grid items-center gap-4 md:grid-cols-[1fr_auto_1fr_auto]">
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Your item</p>
                <div className="grid max-h-52 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
                  {items.map((inv) => (
                    <ItemCard key={inv.id} item={inv.item} size="sm" selected={upgradeFrom === inv.id}
                      onClick={() => { setUpgradeFrom(inv.id === upgradeFrom ? null : inv.id); setUpgradeTarget(null); }} />
                  ))}
                </div>
              </div>
              <ArrowUpRight className="mx-auto h-6 w-6 text-slate-600" />
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Target (rarer)</p>
                <div className="grid max-h-52 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
                  {upgradeTargets.map((t) => (
                    <ItemCard key={t.id} item={t} size="sm" selected={upgradeTarget === t.id}
                      onClick={() => setUpgradeTarget(t.id === upgradeTarget ? null : t.id)} />
                  ))}
                  {fromItem && upgradeTargets.length === 0 && (
                    <p className="col-span-4 py-6 text-center text-xs text-slate-500">No rarer items available — you own the top shelf!</p>
                  )}
                  {!fromItem && <p className="col-span-4 py-6 text-center text-xs text-slate-500">Pick your item first</p>}
                </div>
              </div>
              <div className="w-full min-w-[190px] space-y-3 text-center md:w-48">
                {fromItem && targetItem ? (
                  <>
                    <div>
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-slate-400">Chance</span>
                        <span className="text-neon-blue">{(chance * 100).toFixed(1)}%</span>
                      </div>
                      <Progress value={chance} className="mt-1.5" />
                    </div>
                    <p className="text-xs text-slate-500">
                      {formatNumber(fromItem.item.value)} → {formatNumber(targetItem.value)}
                    </p>
                    <Button onClick={runUpgrade} loading={busy} variant="danger" className="w-full" disabled={!!rolling}>
                      Roll the upgrade
                    </Button>
                  </>
                ) : (
                  <p className="text-xs text-slate-500">Select an item and a target to see your odds</p>
                )}
              </div>
            </div>
          )}
          {rolling && (
            <div className="mt-4 overflow-hidden rounded-xl border border-white/10">
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: "0%" }}
                transition={{ duration: 2.3, ease: [0.2, 0.8, 0.3, 1] }}
                className="h-3 bg-gradient-to-r from-neon-pink via-neon-purple to-neon-blue"
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
