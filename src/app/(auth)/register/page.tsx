"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { apiFetch } from "@/types";
import { toast } from "@/stores/toasts";

function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [form, setForm] = useState({ email: "", username: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setLoading(true);
    try {
      await apiFetch("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ ...form, ref: params.get("ref") ?? undefined }),
      });
      const res = await signIn("credentials", { email: form.email, password: form.password, redirect: false });
      if (res?.error) {
        toast.info("Account created", "Please sign in manually.");
        router.push("/login");
      } else {
        toast.success("Welcome to NovaFlip!", "Check the missions page — your first rewards await.");
        router.push("/dashboard");
        router.refresh();
      }
    } catch (err) {
      toast.error("Registration failed", err instanceof Error ? err.message : undefined);
      setErrors({ form: err instanceof Error ? err.message : "Something went wrong" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="text-center">
        <h1 className="font-display text-2xl font-extrabold text-white">Create your account</h1>
        <p className="mt-1 text-sm text-slate-400">
          Free forever · promo code <span className="font-mono font-bold text-amber-300">WELCOME100</span> inside
        </p>
      </div>

      <Field label="Email" error={errors.email}>
        <Input type="email" required autoComplete="email" value={form.email} onChange={set("email")} placeholder="you@example.com" />
      </Field>
      <Field label="Username" error={errors.username} hint="3–16 chars · letters, numbers, underscore">
        <Input required autoComplete="username" value={form.username} onChange={set("username")} placeholder="nova_hunter" />
      </Field>
      <Field label="Password" error={errors.password ?? errors.form} hint="8+ chars with a letter and a number">
        <Input type="password" required autoComplete="new-password" value={form.password} onChange={set("password")} placeholder="••••••••" />
      </Field>

      <Button type="submit" loading={loading} className="w-full" size="lg">
        <UserPlus className="h-4 w-4" /> Create account
      </Button>

      <p className="text-center text-sm text-slate-400">
        Already registered?{" "}
        <Link href="/login" className="font-semibold text-neon-blue hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}
