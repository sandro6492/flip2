"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, UserPlus, Users, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, EmptyState, Skeleton } from "@/components/ui/misc";
import { apiFetch, type FriendDto } from "@/types";
import { toast } from "@/stores/toasts";
import { timeAgo } from "@/lib/utils";

interface FriendsData {
  friends: FriendDto[];
  incoming: FriendDto[];
  outgoing: FriendDto[];
}

export default function FriendsPage() {
  const queryClient = useQueryClient();
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["friends"],
    queryFn: () => apiFetch<FriendsData>("/api/friends").then((r) => r.data),
  });

  const act = async (payload: Record<string, string>, successMsg: string) => {
    setBusy(true);
    try {
      await apiFetch("/api/friends", { method: "POST", body: JSON.stringify(payload) });
      toast.success(successMsg);
      queryClient.invalidateQueries({ queryKey: ["friends"] });
    } catch (e) {
      toast.error("Action failed", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  const send = () => {
    if (username.trim().length < 3) return;
    act({ action: "send", username: username.trim() }, `Request sent to ${username.trim()}`);
    setUsername("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-3 font-display text-2xl font-extrabold text-white">
          <Users className="h-6 w-6 text-neon-blue" /> Friends
        </h1>
        <p className="mt-1 text-sm text-slate-400">Add friends to see what they're unboxing and compare profiles.</p>
      </div>

      {/* add */}
      <Card className="p-5">
        <div className="flex gap-2">
          <Input value={username} onChange={(e) => setUsername(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Enter a username…" />
          <Button onClick={send} loading={busy} disabled={username.trim().length < 3}>
            <UserPlus className="h-4 w-4" /> Add friend
          </Button>
        </div>
      </Card>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* requests */}
          <Card>
            <CardHeader>
              <CardTitle>Requests</CardTitle>
              {(data?.incoming.length ?? 0) > 0 && <Badge tone="blue">{data!.incoming.length} pending</Badge>}
            </CardHeader>
            <CardContent className="space-y-2">
              {!data || (data.incoming.length === 0 && data.outgoing.length === 0) ? (
                <EmptyState icon="📨" title="No pending requests" />
              ) : (
                <>
                  {data.incoming.map((r) => (
                    <div key={r.id} className="flex items-center gap-3 rounded-xl bg-white/[0.03] p-3">
                      <Avatar name={r.username} size={36} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-white">{r.username}</p>
                        <p className="text-xs text-slate-500">Level {r.level} · {timeAgo(r.since)}</p>
                      </div>
                      <Button size="icon" variant="secondary" onClick={() => act({ action: "accept", requestId: r.id }, `You're now friends with ${r.username}`)}>
                        <Check className="h-4 w-4 text-emerald-400" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => act({ action: "decline", requestId: r.id }, "Request declined")}>
                        <X className="h-4 w-4 text-rose-400" />
                      </Button>
                    </div>
                  ))}
                  {data.outgoing.map((r) => (
                    <div key={r.id} className="flex items-center gap-3 rounded-xl bg-white/[0.03] p-3 opacity-70">
                      <Avatar name={r.username} size={36} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-white">{r.username}</p>
                        <p className="text-xs text-slate-500">Requested {timeAgo(r.since)}</p>
                      </div>
                      <Button size="sm" variant="ghost" onClick={() => act({ action: "cancel", requestId: r.id }, "Request cancelled")}>
                        Cancel
                      </Button>
                    </div>
                  ))}
                </>
              )}
            </CardContent>
          </Card>

          {/* friends */}
          <Card>
            <CardHeader>
              <CardTitle>Your friends</CardTitle>
              <Badge tone="gray">{data?.friends.length ?? 0}</Badge>
            </CardHeader>
            <CardContent className="space-y-2">
              {!data || data.friends.length === 0 ? (
                <EmptyState icon="👥" title="No friends yet" description="Send a request to get started." />
              ) : (
                data.friends.map((f) => (
                  <div key={f.id} className="flex items-center gap-3 rounded-xl bg-white/[0.03] p-3">
                    <Avatar name={f.username} size={36} src={f.image} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-white">{f.username}</p>
                      <p className="text-xs text-slate-500">Level {f.level} · friends since {timeAgo(f.since)}</p>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => act({ action: "remove", requestId: f.id }, `Removed ${f.username}`)}>
                      Remove
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
