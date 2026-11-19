"use client";

import Script from "next/script";
import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login, type LoginResult } from "@/lib/actions/auth";

export function LoginForm({ siteKey }: { siteKey?: string }) {
  const [state, action, pending] = useActionState<LoginResult, FormData>(login, undefined);
  return (
    <form action={action} className="grid gap-3">
      <div className="grid gap-1">
        <Label htmlFor="password">Password</Label>
        <Input id="password" name="password" type="password" required autoFocus autoComplete="current-password" aria-describedby={state?.error ? "login-error" : undefined} aria-invalid={!!state?.error || undefined} />
      </div>
      {state?.error && <p id="login-error" className="mono text-xs text-bad" role="alert">{state.error}</p>}
      {siteKey && <><Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="lazyOnload" /><div className="cf-turnstile" data-sitekey={siteKey} data-theme="auto" data-size="flexible" /></>}
      <button type="submit" disabled={pending} className="bt go">{pending ? "Checking…" : "Log in"}</button>
    </form>
  );
}
