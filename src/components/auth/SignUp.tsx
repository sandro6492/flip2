"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { UserPlus, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { apiFetch } from "@/types";
import { registerSchema } from "@/lib/validations";
import { toast } from "@/stores/toasts";

type FormState = {
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
};

const initialState: FormState = {
  email: "",
  username: "",
  password: "",
  confirmPassword: "",
};

export default function SignUp() {
  const router = useRouter();
  const params = useSearchParams();
  const [form, setForm] = useState<FormState>(initialState);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  const validation = useMemo(() => {
    const result = registerSchema.safeParse({
      email: form.email,
      username: form.username,
      password: form.password,
      ref: params.get("ref") ?? undefined,
    });

    if (result.success) return {} as Record<string, string>;

    return result.error.issues.reduce<Record<string, string>>((acc, issue) => {
      const key = issue.path[0]?.toString() ?? "form";
      acc[key] = issue.message;
      return acc;
    }, {});
  }, [form.email, form.password, form.username, params]);

  const confirmError = form.confirmPassword && form.password !== form.confirmPassword ? "Die Passwörter stimmen nicht überein." : null;

  const setField = (field: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
    if (field === "confirmPassword") setErrors((prev) => ({ ...prev, form: "" }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setSuccess(null);
    setLoading(true);

    const parsed = registerSchema.safeParse({
      email: form.email,
      username: form.username,
      password: form.password,
      ref: params.get("ref") ?? undefined,
    });

    if (!parsed.success) {
      const fieldErrors = parsed.error.issues.reduce<Record<string, string>>((acc, issue) => {
        const key = issue.path[0]?.toString() ?? "form";
        acc[key] = issue.message;
        return acc;
      }, {});
      setErrors(fieldErrors);
      setLoading(false);
      return;
    }

    if (form.password !== form.confirmPassword) {
      setErrors((prev) => ({ ...prev, confirmPassword: "Die Passwörter stimmen nicht überein." }));
      setLoading(false);
      return;
    }

    try {
      await apiFetch("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ email: form.email, username: form.username, password: form.password, ref: params.get("ref") ?? undefined }),
      });

      setSuccess("Konto erstellt. Du wirst direkt angemeldet…");
      const res = await signIn("credentials", { email: form.email, password: form.password, redirect: false });
      if (res?.error) {
        toast.error("Anmeldung fehlgeschlagen", "Bitte melde dich manuell an.");
        router.push("/login");
        return;
      }

      toast.success("Willkommen bei NovaFlip!");
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Etwas ist schiefgelaufen.";
      setErrors({ form: message });
      toast.error("Registrierung fehlgeschlagen", message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <div className="text-center">
        <h1 className="font-display text-2xl font-extrabold text-white">Konto erstellen</h1>
        <p className="mt-1 text-sm text-slate-400">Kostenlos für immer · dein erster Promo-Code wartet schon.</p>
      </div>

      {success ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          {success}
        </div>
      ) : null}

      <Field label="E-Mail" error={errors.email || validation.email}>
        <Input type="email" required autoComplete="email" value={form.email} onBlur={() => undefined} onChange={setField("email")} placeholder="du@example.com" className={errors.email || validation.email ? "border-rose-500/60" : undefined} />
      </Field>

      <Field label="Benutzername" error={errors.username || validation.username} hint="3–16 Zeichen · Buchstaben, Zahlen, Unterstrich">
        <Input required autoComplete="username" value={form.username} onChange={setField("username")} placeholder="nova_hunter" className={errors.username || validation.username ? "border-rose-500/60" : undefined} />
      </Field>

      <Field label="Passwort" error={errors.password || validation.password} hint="Mindestens 8 Zeichen mit Buchstaben und Zahlen">
        <Input type="password" required autoComplete="new-password" value={form.password} onChange={setField("password")} placeholder="••••••••" className={errors.password || validation.password ? "border-rose-500/60" : undefined} />
      </Field>

      <Field label="Passwort bestätigen" error={errors.confirmPassword || confirmError}>
        <Input type="password" required autoComplete="new-password" value={form.confirmPassword} onChange={setField("confirmPassword")} placeholder="••••••••" className={errors.confirmPassword || confirmError ? "border-rose-500/60" : undefined} />
      </Field>

      {errors.form ? <p className="text-sm text-rose-400">{errors.form}</p> : null}

      <Button type="submit" loading={loading} className="w-full" size="lg">
        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserPlus className="mr-2 h-4 w-4" />}
        Konto erstellen
      </Button>

      <p className="text-center text-sm text-slate-400">
        Bereits registriert?{" "}
        <Link href="/login" className="font-semibold text-neon-blue hover:underline">
          Anmelden
        </Link>
      </p>
    </form>
  );
}
