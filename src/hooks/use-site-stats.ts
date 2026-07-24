"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetch, type SiteStats } from "@/types";
import type { WinFeedEvent } from "@/lib/socket-emit";

/** Polls public platform stats (works with or without a DB — demo fallback). */
export function useSiteStats() {
  return useQuery({
    queryKey: ["site-stats"],
    queryFn: () => apiFetch<SiteStats & { recentWins: WinFeedEvent[] }>("/api/stats").then((r) => r.data),
    refetchInterval: 15_000,
    staleTime: 5_000,
    placeholderData: (prev) => prev,
  });
}
