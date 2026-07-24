"use client";

import { useQuery } from "@tanstack/react-query";
import { Activity } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { apiFetch } from "@/types";
import { timeAgo } from "@/lib/utils";

interface LogRow {
  id: string;
  action: string;
  target: string | null;
  meta: Record<string, unknown> | null;
  createdAt: string;
  admin: { username: string };
}

const ACTION_TONE: Record<string, "red" | "green" | "blue" | "gold" | "purple" | "gray"> = {
  USER_BAN: "red",
  USER_UNBAN: "green",
  COIN_ADJUST: "gold",
  ROLE_CHANGE: "purple",
  PROMO_CREATE: "blue",
  PROMO_ENABLE: "green",
  PROMO_DISABLE: "red",
  GAME_CONFIG: "blue",
  REQUEST_APPROVE: "green",
  REQUEST_REJECT: "red",
  REQUEST_COMPLETE: "green",
};

export default function AdminLogs() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-logs"],
    queryFn: () => apiFetch<{ logs: LogRow[] }>("/api/admin/logs").then((r) => r.data.logs),
    refetchInterval: 30_000,
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Activity className="h-5 w-5 text-neon-blue" /> Audit log</CardTitle>
        <Badge tone="gray">latest 200</Badge>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">{[...Array(8)].map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
        ) : !data || data.length === 0 ? (
          <EmptyState icon="📋" title="No admin actions recorded yet" />
        ) : (
          <div className="space-y-1">
            {data.map((log) => (
              <div key={log.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-white/[0.03] px-4 py-2.5 text-sm">
                <Badge tone={ACTION_TONE[log.action] ?? "gray"}>{log.action.replace(/_/g, " ")}</Badge>
                <span className="text-slate-300">
                  <span className="font-semibold text-white">{log.admin.username}</span>
                  {log.target ? <span className="text-slate-500"> → {log.target}</span> : null}
                </span>
                {log.meta && (
                  <code className="hidden max-w-xs truncate text-[10px] text-slate-600 md:block">
                    {JSON.stringify(log.meta)}
                  </code>
                )}
                <span className="ml-auto text-[10px] text-slate-600">{timeAgo(log.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
