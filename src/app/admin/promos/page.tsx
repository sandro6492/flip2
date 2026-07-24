"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Ticket } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Field, Input } from "@/components/ui/input";
import { Switch, Skeleton, EmptyState } from "@/components/ui/misc";
import { Progress } from "@/components/ui/misc";
import { apiFetch } from "@/types";
import { toast } from "@/stores/toasts";
import { formatNumber, timeAgo } from "@/lib/utils";

interface Promo {
  id: string; code: string; reward: number; maxUses: number; uses: number;
  minLevel: number; active: boolean; expiresAt: string | null; createdAt: string;
}

export default function AdminPromos() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ code: "", reward: 100, maxUses: 1000, minLevel: 1, expiresAt: "" });
  const [busy, setBusy] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-promos"],
    queryFn: () => apiFetch<{ promos: Promo[] }>("/api/admin/promos").then((r) => r.data.promos),
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin-promos"] });

  const create = async () => {
    setBusy(true);
    try {
      await apiFetch("/api/admin/promos", {
        method: "POST",
        body: JSON.stringify({ ...form, expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null }),
      });
      toast.success(`Promo ${form.code.toUpperCase()} created`);
      setForm({ code: "", reward: 100, maxUses: 1000, minLevel: 1, expiresAt: "" });
      refresh();
    } catch (e) {
      toast.error("Create failed", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (id: string, active: boolean) => {
    try {
      await apiFetch("/api/admin/promos", { method: "PATCH", body: JSON.stringify({ id, active }) });
      toast.success(active ? "Promo enabled" : "Promo disabled");
      refresh();
    } catch (e) {
      toast.error("Update failed", e instanceof Error ? e.message : undefined);
    }
  };

  return (
    <div className="space-y-5">
      {/* create */}
      <Card glow="#fbbf24">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Plus className="h-5 w-5 text-amber-400" /> Create promo code</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Field label="Code">
              <Input value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))} placeholder="SUMMER500" className="font-mono uppercase" />
            </Field>
            <Field label="Reward (coins)">
              <Input type="number" min={1} value={form.reward} onChange={(e) => setForm((f) => ({ ...f, reward: Number(e.target.value) }))} className="font-mono" />
            </Field>
            <Field label="Max uses">
              <Input type="number" min={1} value={form.maxUses} onChange={(e) => setForm((f) => ({ ...f, maxUses: Number(e.target.value) }))} className="font-mono" />
            </Field>
            <Field label="Min level">
              <Input type="number" min={1} value={form.minLevel} onChange={(e) => setForm((f) => ({ ...f, minLevel: Number(e.target.value) }))} className="font-mono" />
            </Field>
            <Field label="Expires (optional)">
              <Input type="date" value={form.expiresAt} onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value }))} />
            </Field>
          </div>
          <Button onClick={create} loading={busy} disabled={form.code.length < 3 || form.reward < 1} className="mt-4">
            <Ticket className="h-4 w-4" /> Create code
          </Button>
        </CardContent>
      </Card>

      {/* list */}
      <Card>
        <CardHeader>
          <CardTitle>All codes</CardTitle>
          <Badge tone="gray">{data?.length ?? 0}</Badge>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
          ) : !data || data.length === 0 ? (
            <EmptyState icon="🎟️" title="No promo codes yet" />
          ) : (
            <div className="space-y-2">
              {data.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4">
                  <div className="min-w-[160px]">
                    <p className="font-mono text-base font-extrabold text-white">{p.code}</p>
                    <p className="text-xs text-slate-500">created {timeAgo(p.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone="gold">+{formatNumber(p.reward)}</Badge>
                    <Badge tone="blue">LV{p.minLevel}+</Badge>
                    {p.expiresAt && <Badge tone="gray">exp {new Date(p.expiresAt).toLocaleDateString()}</Badge>}
                  </div>
                  <div className="min-w-[140px] flex-1">
                    <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      <span>{formatNumber(p.uses)} used</span>
                      <span>{formatNumber(p.maxUses)}</span>
                    </div>
                    <Progress value={p.uses / p.maxUses} className="mt-1" />
                  </div>
                  <Switch checked={p.active} onChange={(v) => toggle(p.id, v)} label={`Toggle ${p.code}`} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
