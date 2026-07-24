"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Gamepad2, Save } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch, Skeleton } from "@/components/ui/misc";
import { apiFetch } from "@/types";
import { toast } from "@/stores/toasts";
import { GAME_MAP, type GameKey } from "@/lib/constants";
import { formatNumber } from "@/lib/utils";

interface GameConfig {
  game: GameKey;
  enabled: boolean;
  minBet: number;
  maxBet: number;
}

export default function AdminGames() {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<Record<string, GameConfig>>({});
  const [saving, setSaving] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-games"],
    queryFn: () => apiFetch<{ configs: GameConfig[] }>("/api/admin/games").then((r) => r.data.configs),
  });

  useEffect(() => {
    if (data) setDraft(Object.fromEntries(data.map((c) => [c.game, c])));
  }, [data]);

  const save = async (game: GameKey) => {
    if (!draft[game]) return;
    setSaving(game);
    try {
      await apiFetch("/api/admin/games", { method: "PATCH", body: JSON.stringify(draft[game]) });
      toast.success(`${GAME_MAP[game].name} config saved`);
      queryClient.invalidateQueries({ queryKey: ["admin-games"] });
    } catch (e) {
      toast.error("Save failed", e instanceof Error ? e.message : undefined);
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 font-display text-xl font-extrabold text-white">
          <Gamepad2 className="h-5 w-5 text-neon-blue" /> Game management
        </h1>
        <p className="mt-1 text-sm text-slate-400">Toggle games live and tune bet limits. Changes apply instantly.</p>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">{[...Array(8)].map((_, i) => <Skeleton key={i} className="h-40" />)}</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {(Object.values(draft) as GameConfig[]).map((cfg) => {
            const meta = GAME_MAP[cfg.game];
            return (
              <Card key={cfg.game} glow={cfg.enabled ? meta.accent : undefined} className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-lg font-bold text-white">{meta.name}</h3>
                      <Badge tone={cfg.enabled ? "green" : "red"}>{cfg.enabled ? "live" : "disabled"}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">House edge {meta.edge}</p>
                  </div>
                  <Switch
                    checked={cfg.enabled}
                    onChange={(v) => setDraft((d) => ({ ...d, [cfg.game]: { ...cfg, enabled: v } }))}
                    label={`Toggle ${meta.name}`}
                  />
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Min bet</label>
                    <Input
                      type="number" min={1} value={cfg.minBet}
                      onChange={(e) => setDraft((d) => ({ ...d, [cfg.game]: { ...cfg, minBet: Number(e.target.value) } }))}
                      className="mt-1 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Max bet</label>
                    <Input
                      type="number" min={1} value={cfg.maxBet}
                      onChange={(e) => setDraft((d) => ({ ...d, [cfg.game]: { ...cfg, maxBet: Number(e.target.value) } }))}
                      className="mt-1 font-mono"
                    />
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <p className="text-xs text-slate-600">
                    limits {formatNumber(cfg.minBet)} – {formatNumber(cfg.maxBet)} coins
                  </p>
                  <Button size="sm" onClick={() => save(cfg.game)} loading={saving === cfg.game}>
                    <Save className="h-3.5 w-3.5" /> Save
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
