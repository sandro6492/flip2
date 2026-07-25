"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { toast } from "@/stores/toasts";

export default function SignIn() {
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
      const code = res.error;
      const message =
        code === "suspended"
          ? "Dieses Konto wurde gesperrt."
          : code === "unavailable"
            ? "Unsere Server sind vorübergehend nicht erreichbar. Bitte versuche es in wenigen Augenblicken erneut."
            : "E-Mail oder Passwort ist falsch.";
      setError(message);
      toast.error("Anmeldung fehlgeschlagen", message);
      return;
    }

    toast.success("Willkommen zurück!");
    router.push(params.get("callbackUrl") ?? "/dashboard");
    router.refresh();
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="text-center">
        <h1 className="font-display text-2xl font-extrabold text-white">Willkommen zurück</h1>
        <p className="mt-1 text-sm text-slate-400">Melde dich erneut an, um deine Streak weiterzuführen.</p>
      </div>

      <Field label="E-Mail" error={error}>
        <Input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="du@example.com" />
      </Field>
      <Field label="Passwort" error={error}>
        <Input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
      </Field>

      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-xs font-semibold text-neon-blue hover:underline">
          Passwort vergessen?
        </Link>
      </div>

      <Button type="submit" loading={loading} className="w-full" size="lg">
        <LogIn className="h-4 w-4" /> Anmelden
      </Button>

      <p className="text-center text-sm text-slate-400">
        Neu hier?{" "}
        <Link href="/register" className="font-semibold text-neon-blue hover:underline">
          Konto erstellen
        </Link>
      </p>
    </form>
  );
}
