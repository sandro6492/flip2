"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Gamepad2, KeyRound, Link2, Moon, ShieldCheck, Sun, Unlink, User, Volume2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, Switch } from "@/components/ui/misc";
import { FairModal } from "@/components/games/fair-modal";
import { apiFetch, type UserProfile } from "@/types";
import { toast } from "@/stores/toasts";
import { useSettings } from "@/stores/settings";
import { formatNumber } from "@/lib/utils";

interface RobloxLinkResponse {
  roblox: { id: number; username: string; displayName: string; avatar: string | null };
  inventoryPreview: { assetId: number; name: string; recentAveragePrice?: number; serialNumber?: number | null }[];
}

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const settings = useSettings();
  const [busy, setBusy] = useState<string | null>(null);
  const [fairOpen, setFairOpen] = useState(false);

  const { data: me } = useQuery({
    queryKey: ["me"],
    queryFn: () => apiFetch<{ user: UserProfile }>("/api/user/me").then((r) => r.data.user),
  });

  const [username, setUsername] = useState("");
  const [robloxName, setRobloxName] = useState("");
  const [tradeUrl, setTradeUrl] = useState("");
  const [preview, setPreview] = useState<RobloxLinkResponse["inventoryPreview"]>([]);
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["me"] });

  const saveUsername = async () => {
    setBusy("username");
    try {
      await apiFetch("/api/user/profile", { method: "PATCH", body: JSON.stringify({ username }) });
      toast.success("Username updated");
      refresh();
    } catch (e) {
      toast.error("Update failed", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(null);
    }
  };

  const connectRoblox = async () => {
    setBusy("roblox");
    try {
      const { data } = await apiFetch<RobloxLinkResponse>("/api/user/roblox", {
        method: "POST",
        body: JSON.stringify({ username: robloxName }),
      });
      setPreview(data.inventoryPreview);
      toast.success(`Connected as ${data.roblox.username} 🎮`);
      setRobloxName("");
      refresh();
    } catch (e) {
      toast.error("Connection failed", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(null);
    }
  };

  const unlinkRoblox = async () => {
    setBusy("unlink");
    try {
      await apiFetch("/api/user/roblox", { method: "DELETE" });
      toast.info("Roblox account unlinked");
      setPreview([]);
      refresh();
    } finally {
      setBusy(null);
    }
  };

  const saveTradeUrl = async () => {
    setBusy("trade");
    try {
      await apiFetch("/api/user/roblox", { method: "PATCH", body: JSON.stringify({ tradeUrl }) });
      toast.success("Trade URL saved");
      refresh();
    } catch (e) {
      toast.error("Save failed", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(null);
    }
  };

  const changePassword = async () => {
    if (passwords.next !== passwords.confirm) return toast.error("New passwords don't match");
    setBusy("password");
    try {
      await apiFetch("/api/user/password", {
        method: "POST",
        body: JSON.stringify({ currentPassword: passwords.current, newPassword: passwords.next }),
      });
      toast.success("Password updated");
      setPasswords({ current: "", next: "", confirm: "" });
    } catch (e) {
      toast.error("Change failed", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-extrabold text-white">Settings</h1>

      {/* profile */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><User className="h-5 w-5 text-neon-blue" /> Profile</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Username" hint={me ? `Currently ${me.username}` : undefined}>
            <div className="flex gap-2">
              <Input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="new_username" />
              <Button onClick={saveUsername} loading={busy === "username"} disabled={username.length < 3}>Save</Button>
            </div>
          </Field>
          <Field label="Email">
            <Input readOnly value={me?.email ?? ""} className="opacity-60" />
          </Field>
        </CardContent>
      </Card>

      {/* roblox */}
      <Card glow="#ec4899">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Gamepad2 className="h-5 w-5 text-neon-pink" /> Roblox connection</CardTitle>
          {me?.robloxUsername && <Badge tone="green">Connected</Badge>}
        </CardHeader>
        <CardContent className="space-y-5">
          {me?.robloxUsername ? (
            <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <Avatar name={me.robloxUsername} src={me.robloxAvatar} size={56} />
              <div className="flex-1">
                <p className="font-display text-lg font-bold text-white">{me.robloxUsername}</p>
                <p className="text-xs text-slate-500">Linked account · avatar synced from Roblox</p>
              </div>
              <Button variant="ghost" onClick={unlinkRoblox} loading={busy === "unlink"}>
                <Unlink className="h-4 w-4" /> Unlink
              </Button>
            </div>
          ) : (
            <Field label="Roblox username" hint="We resolve your account via the public Roblox API — never your password.">
              <div className="flex gap-2">
                <Input value={robloxName} onChange={(e) => setRobloxName(e.target.value)} placeholder="Builderman" />
                <Button onClick={connectRoblox} loading={busy === "roblox"} disabled={robloxName.length < 3}>
                  <Link2 className="h-4 w-4" /> Connect
                </Button>
              </div>
            </Field>
          )}

          <Field label="Trade URL" hint="Your roblox.com trade link — required for item withdrawals.">
            <div className="flex gap-2">
              <Input
                defaultValue={me?.tradeUrl ?? ""}
                onChange={(e) => setTradeUrl(e.target.value)}
                placeholder="https://www.roblox.com/users/12345678/trade"
                className="font-mono text-xs"
              />
              <Button variant="secondary" onClick={saveTradeUrl} loading={busy === "trade"} disabled={tradeUrl.length < 12}>
                Save
              </Button>
            </div>
          </Field>

          {preview.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-slate-500">
                Inventory preview ({preview.length} collectibles)
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                {preview.map((p) => (
                  <div key={p.assetId} className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-3 text-center">
                    <p className="truncate text-xs font-semibold text-white">{p.name}</p>
                    {p.recentAveragePrice != null && (
                      <p className="mt-0.5 font-mono text-[10px] text-amber-300">RAP {formatNumber(p.recentAveragePrice)}</p>
                    )}
                    {p.serialNumber != null && <p className="text-[10px] text-slate-500">#{p.serialNumber}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* security */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><KeyRound className="h-5 w-5 text-amber-400" /> Security</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <Field label="Current password">
            <Input type="password" value={passwords.current} onChange={(e) => setPasswords((p) => ({ ...p, current: e.target.value }))} />
          </Field>
          <Field label="New password">
            <Input type="password" value={passwords.next} onChange={(e) => setPasswords((p) => ({ ...p, next: e.target.value }))} />
          </Field>
          <Field label="Confirm new password">
            <div className="flex gap-2">
              <Input type="password" value={passwords.confirm} onChange={(e) => setPasswords((p) => ({ ...p, confirm: e.target.value }))} />
              <Button onClick={changePassword} loading={busy === "password"} disabled={passwords.next.length < 8 || !passwords.current}>
                Update
              </Button>
            </div>
          </Field>
        </CardContent>
      </Card>

      {/* preferences + fairness */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Volume2 className="h-5 w-5 text-neon-blue" /> Preferences</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-white">Sound effects</p>
                <p className="text-xs text-slate-500">Bet, win & case opening sounds</p>
              </div>
              <Switch checked={settings.sound} onChange={() => settings.toggleSound()} label="Sound effects" />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {settings.theme === "dark" ? <Moon className="h-4 w-4 text-slate-400" /> : <Sun className="h-4 w-4 text-amber-400" />}
                <div>
                  <p className="text-sm font-semibold text-white">Theme</p>
                  <p className="text-xs text-slate-500">Dark mode recommended for gameplay</p>
                </div>
              </div>
              <div className="flex gap-1 rounded-xl border border-white/10 p-1">
                {(["dark", "light"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => settings.setTheme(t)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize transition ${settings.theme === t ? "bg-white/15 text-white" : "text-slate-500 hover:text-white"}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-emerald-400" /> Provably fair</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-xl bg-white/[0.03] p-3">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Active server seed hash</p>
              <p className="mt-1 break-all font-mono text-[11px] text-emerald-300">{me?.serverSeedHash ?? "—"}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-white/[0.03] p-3">
                <p className="font-bold uppercase tracking-widest text-slate-500">Client seed</p>
                <p className="mt-1 truncate font-mono text-slate-300">{me?.clientSeed ?? "—"}</p>
              </div>
              <div className="rounded-xl bg-white/[0.03] p-3">
                <p className="font-bold uppercase tracking-widest text-slate-500">Nonce</p>
                <p className="mt-1 font-mono text-slate-300">{me?.nonce ?? 0}</p>
              </div>
            </div>
            <Button variant="outline" className="w-full" onClick={() => setFairOpen(true)}>
              Open fairness inspector
            </Button>
          </CardContent>
        </Card>
      </div>

      <FairModal game="COINFLIP" open={fairOpen} onClose={() => setFairOpen(false)} />
    </div>
  );
}
