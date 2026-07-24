"use client";

/**
 * Provably-fair inspector: shows the active seed hash, lets players change
 * the client seed, rotate the server seed (revealing the old one), and verify
 * any past round against the public verifier.
 */
import { useState } from "react";
import { useSession } from "next-auth/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, RefreshCw, ShieldCheck } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { apiFetch, type UserProfile } from "@/types";
import { toast } from "@/stores/toasts";
import type { GameKey } from "@/lib/constants";

export function FairModal({ game, open, onClose }: { game: GameKey; open: boolean; onClose: () => void }) {
  const { status } = useSession();
  const queryClient = useQueryClient();
  const [clientSeed, setClientSeed] = useState("");
  const [verifyNonce, setVerifyNonce] = useState("1");
  const [verifySeed, setVerifySeed] = useState("");
  const [verifyOut, setVerifyOut] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const { data: me } = useQuery({
    queryKey: ["me"],
    queryFn: () => apiFetch<{ user: UserProfile }>("/api/user/me").then((r) => r.data.user),
    enabled: open && status === "authenticated",
  });

  const copy = (text: string, label: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    toast.info(`${label} copied`);
  };

  const rotate = async () => {
    setBusy(true);
    try {
      const { data } = await apiFetch<{ revealedServerSeed: string }>("/api/user/seeds", { method: "PATCH", body: "{}" });
      toast.success("Server seed rotated", "Your previous server seed was revealed below — save it to verify history.");
      setVerifySeed(data.revealedServerSeed);
      queryClient.invalidateQueries({ queryKey: ["me"] });
    } catch (e) {
      toast.error("Rotation failed", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  const saveClientSeed = async () => {
    setBusy(true);
    try {
      await apiFetch("/api/user/seeds", { method: "POST", body: JSON.stringify({ clientSeed }) });
      toast.success("Client seed updated");
      setClientSeed("");
      queryClient.invalidateQueries({ queryKey: ["me"] });
    } catch (e) {
      toast.error("Update failed", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    setBusy(true);
    try {
      const body = await fetch("/api/fair/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serverSeed: verifySeed, clientSeed: me?.clientSeed, nonce: Number(verifyNonce), game }),
      }).then((r) => r.json());
      setVerifyOut(JSON.stringify(body.data ?? body, null, 2));
    } catch {
      setVerifyOut("Verification failed — check your inputs.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={
      <span className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-emerald-400" /> Provably fair — {game}</span>
    } size="lg">
      {status !== "authenticated" ? (
        <p className="py-6 text-center text-sm text-slate-400">Sign in to inspect your seeds and verify rounds.</p>
      ) : !me ? (
        <p className="py-6 text-center text-sm text-slate-500">Loading…</p>
      ) : (
        <div className="space-y-5 text-sm">
          <p className="leading-relaxed text-slate-400">
            Outcomes are computed as <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-neon-blue">HMAC_SHA256(serverSeed, clientSeed:nonce)</code>.
            We publish the server seed <em>hash</em> before any bet. Rotate to reveal and verify everything retroactively.
          </p>

          <div className="grid gap-3">
            <Field label="Active server seed hash" hint="Published before you bet — immutable until you rotate.">
              <div className="flex gap-2">
                <Input readOnly value={me.serverSeedHash} className="font-mono text-xs" />
                <Button type="button" variant="secondary" size="icon" onClick={() => copy(me.serverSeedHash, "Hash")}>
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Your client seed">
                <div className="flex gap-2">
                  <Input readOnly value={me.clientSeed} className="font-mono text-xs" />
                  <Button type="button" variant="secondary" size="icon" onClick={() => copy(me.clientSeed, "Seed")}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </Field>
              <Field label="Nonce (bets placed)">
                <Input readOnly value={String(me.nonce)} className="font-mono text-xs" />
              </Field>
            </div>

            <Field label="Change client seed" hint="Alphanumeric, 4–64 chars. Changing it resets your nonce.">
              <div className="flex gap-2">
                <Input value={clientSeed} onChange={(e) => setClientSeed(e.target.value)} placeholder="new-client-seed" className="font-mono text-xs" />
                <Button type="button" variant="secondary" onClick={saveClientSeed} disabled={clientSeed.length < 4 || busy}>
                  Save
                </Button>
              </div>
            </Field>

            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <p className="text-xs text-slate-400">Rotate the server seed to reveal the current one.</p>
              <Button type="button" variant="outline" size="sm" onClick={rotate} loading={busy}>
                <RefreshCw className="h-3.5 w-3.5" /> Rotate
              </Button>
            </div>

            <Field label="Verify a past round" hint="Paste a revealed server seed + nonce to recompute the outcome.">
              <div className="space-y-2">
                <Input value={verifySeed} onChange={(e) => setVerifySeed(e.target.value)} placeholder="revealed server seed" className="font-mono text-xs" />
                <div className="flex gap-2">
                  <Input value={verifyNonce} onChange={(e) => setVerifyNonce(e.target.value)} placeholder="nonce" className="w-28 font-mono text-xs" />
                  <Button type="button" variant="secondary" size="sm" onClick={verify} disabled={verifySeed.length < 16 || busy}>
                    Verify
                  </Button>
                </div>
                {verifyOut && (
                  <pre className="max-h-40 overflow-auto rounded-xl border border-white/10 bg-night-950 p-3 font-mono text-[11px] text-emerald-300">
                    {verifyOut}
                  </pre>
                )}
              </div>
            </Field>
          </div>
        </div>
      )}
    </Modal>
  );
}
