"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { toast } from "@/stores/toasts";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (res?.error) {
      const msg = res.error.includes("BANNED")
        ? "This account has been suspended."
        : "Invalid email or password.";
      setError(msg);
      toast.error("Sign in failed", msg);
      return;
    }
    toast.success("Welcome back!");
    router.push(params.get("callbackUrl") ?? "/dashboard");
    router.refresh();
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="text-center">
        <h1 className="font-display text-2xl font-extrabold text-white">Welcome back</h1>
        <p className="mt-1 text-sm text-slate-400">Sign in to keep your streak alive</p>
      </div>

      <Field label="Email" error={error && " "}>
        <Input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
      </Field>
      <Field label="Password" error={error}>
        <Input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
      </Field>

      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-xs font-semibold text-neon-blue hover:underline">
          Forgot password?
        </Link>
      </div>

      <Button type="submit" loading={loading} className="w-full" size="lg">
        <LogIn className="h-4 w-4" /> Sign in
      </Button>

      <p className="text-center text-sm text-slate-400">
        New here?{" "}
        <Link href="/register" className="font-semibold text-neon-blue hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
