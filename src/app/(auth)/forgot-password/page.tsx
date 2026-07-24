"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { apiFetch } from "@/types";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [devLink, setDevLink] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await apiFetch<{ resetUrl?: string }>("/api/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setSent(true);
      setDevLink(data.resetUrl ?? null); // returned when no mail provider is configured
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="space-y-4 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-neon-blue/10">
          <Mail className="h-7 w-7 text-neon-blue" />
        </div>
        <h1 className="font-display text-xl font-bold text-white">Check your inbox</h1>
        <p className="text-sm text-slate-400">
          If an account exists for <span className="text-white">{email}</span>, a reset link is on its way.
        </p>
        {devLink && (
          <p className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-200">
            Dev mode (no mail provider configured):{" "}
            <a href={devLink} className="font-semibold underline">
              open your reset link
            </a>
          </p>
        )}
        <Link href="/login" className="block text-sm font-semibold text-neon-blue hover:underline">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="text-center">
        <h1 className="font-display text-2xl font-extrabold text-white">Reset password</h1>
        <p className="mt-1 text-sm text-slate-400">We&apos;ll email you a secure reset link</p>
      </div>
      <Field label="Email">
        <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
      </Field>
      <Button type="submit" loading={loading} className="w-full" size="lg">
        Send reset link
      </Button>
      <Link href="/login" className="block text-center text-sm font-semibold text-neon-blue hover:underline">
        Back to sign in
      </Link>
    </form>
  );
}
