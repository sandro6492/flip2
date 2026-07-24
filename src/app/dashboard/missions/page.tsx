"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { CalendarDays, CalendarRange, Check, Coins, Target } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState, Progress, Skeleton } from "@/components/ui/misc";
import { apiFetch, type MissionDto } from "@/types";
import { toast } from "@/stores/toasts";
import { useBalance } from "@/stores/balance";
import { useSfx } from "@/hooks/use-sfx";
import { formatNumber } from "@/lib/utils";

function MissionRow({ mission, onClaim, claiming }: { mission: MissionDto; onClaim: (id: string) => void; claiming: boolean }) {
  const pct = Math.min(1, mission.progress / mission.goal);
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <Card className={`p-4 ${mission.claimed ? "opacity-50" : ""}`}>
        <div className="flex flex-wrap items-center gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="font-bold text-white">{mission.name}</p>
              {mission.completed && !mission.claimed && <Badge tone="green" className="animate-pulse">Complete</Badge>}
              {mission.claimed && <Badge tone="gray"><Check className="h-3 w-3" /> Claimed</Badge>}
            </div>
            <p className="mt-0.5 text-xs text-slate-500">{mission.description}</p>
            <div className="mt-2 flex items-center gap-3">
              <Progress value={pct} className="max-w-xs" />
              <span className="font-mono text-xs text-slate-400">
                {formatNumber(Math.min(mission.progress, mission.goal))}/{formatNumber(mission.goal)}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="flex items-center gap-1 font-mono text-sm font-extrabold text-amber-300">
                <Coins className="h-3.5 w-3.5" /> {formatNumber(mission.reward)}
              </p>
              <p className="text-[10px] uppercase tracking-wider text-slate-600">+{mission.xpReward} XP</p>
            </div>
            <Button
              size="sm"
              variant={mission.completed && !mission.claimed ? "gold" : "secondary"}
              disabled={!mission.completed || mission.claimed}
              loading={claiming}
              onClick={() => onClaim(mission.id)}
            >
              {mission.claimed ? "Done" : "Claim"}
            </Button>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

export default function MissionsPage() {
  const queryClient = useQueryClient();
  const setBalance = useBalance((s) => s.setBalance);
  const sfx = useSfx();

  const { data, isLoading } = useQuery({
    queryKey: ["missions"],
    queryFn: () => apiFetch<{ missions: MissionDto[] }>("/api/missions").then((r) => r.data.missions),
  });

  const claim = async (missionId: string) => {
    try {
      const { data: res } = await apiFetch<{ reward: number; balance: number }>("/api/missions", {
        method: "POST",
        body: JSON.stringify({ missionId }),
      });
      setBalance(res.balance);
      sfx.win();
      toast.win("Mission reward claimed!", `+${formatNumber(res.reward)} coins`);
      queryClient.invalidateQueries({ queryKey: ["missions"] });
    } catch (e) {
      toast.error("Nope", e instanceof Error ? e.message : undefined);
    }
  };

  const daily = (data ?? []).filter((m) => m.type === "DAILY");
  const weekly = (data ?? []).filter((m) => m.type === "WEEKLY");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-3 font-display text-2xl font-extrabold text-white">
          <Target className="h-6 w-6 text-neon-blue" /> Missions & challenges
        </h1>
        <p className="mt-1 text-sm text-slate-400">Complete objectives for coins and XP. Daily resets at midnight UTC.</p>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : !data || data.length === 0 ? (
        <Card>
          <EmptyState icon="🎯" title="No missions available" description="Run the database seed to load daily & weekly missions." />
        </Card>
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-slate-400">
              <CalendarDays className="h-4 w-4 text-neon-blue" /> Daily missions
            </h2>
            {daily.map((m) => (
              <MissionRow key={m.id} mission={m} onClaim={claim} claiming={false} />
            ))}
          </section>
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-slate-400">
              <CalendarRange className="h-4 w-4 text-neon-purple" /> Weekly challenges
            </h2>
            {weekly.map((m) => (
              <MissionRow key={m.id} mission={m} onClaim={claim} claiming={false} />
            ))}
          </section>
        </>
      )}
      <Card>
        <CardContent>
          <p className="text-xs leading-relaxed text-slate-500">
            Progress updates automatically as you play: wagers count towards coin goals, wins towards win goals and
            case openings towards case goals. Unclaimed rewards disappear when the mission resets — claim in time!
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
