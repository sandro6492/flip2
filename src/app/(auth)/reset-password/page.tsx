"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { apiFetch } from "@/types";
import { toast } from "@/stores/toasts";

function ResetForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirm) return setError("Passwords don't match");
    setLoading(true);
    try {
      await apiFetch("/api/auth/reset-password", { method: "POST", body: JSON.stringify({ token, password }) });
      toast.success("Password updated", "Sign in with your new password.");
      router.push("/login");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed");
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="text-center">
        <h1 className="font-display text-xl font-bold text-white">Invalid reset link</h1>
        <p className="mt-2 text-sm text-slate-400">Request a fresh one from the forgot password page.</p>
        <Link href="/forgot-password" className="mt-4 inline-block text-sm font-semibold text-neon-blue hover:underline">
          Request new link
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="text-center">
        <h1 className="font-display text-2xl font-extrabold text-white">Choose a new password</h1>
        <p className="mt-1 text-sm text-slate-400">Make it strong — 8+ chars, letters & numbers</p>
      </div>
      <Field label="New password">
        <Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
      </Field>
      <Field label="Confirm password" error={error}>
        <Input type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="••••••••" />
      </Field>
      <Button type="submit" loading={loading} className="w-full" size="lg">
        <KeyRound className="h-4 w-4" /> Update password
      </Button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetForm />
    </Suspense>
  );
}
