"use client";

import { useActionState } from "react";
import { Field, Section, Status } from "@/components/admin/fields";
import { Input } from "@/components/ui/input";
import { changePassword, logoutEverywhere, type PasswordResult } from "@/lib/actions/auth";

export function PasswordForm({ fromDb }: { fromDb: boolean }) {
  const [state, action, pending] = useActionState<PasswordResult, FormData>(changePassword, undefined);
  return (
    <div className="grid gap-6 max-w-md">
      <form action={action} className="grid gap-6">
        <Section title="Change password">
          <p className="text-xs text-dim -mt-1">{fromDb ? "The password is set here." : "The password comes from ADMIN_PASSWORD_HASH until you set one here."} A change ends every other session.</p>
          <Field label="Current password">{(id) => <Input id={id} name="current" type="password" required autoComplete="current-password" />}</Field>
          <Field label="New password (12+ characters)">{(id) => <Input id={id} name="next" type="password" required minLength={12} autoComplete="new-password" />}</Field>
          <Field label="New password again">{(id) => <Input id={id} name="repeat" type="password" required minLength={12} autoComplete="new-password" />}</Field>
        </Section>
        <div className="flex items-center gap-4">
          <button type="submit" disabled={pending} className="bt go">{pending ? "Saving…" : "Change password"}</button>
          <Status state={state} />
        </div>
      </form>
      <form action={logoutEverywhere} onSubmit={(e) => { if (!confirm("Log out every browser, this one too?")) e.preventDefault(); }} className="border-t-2 border-ink pt-4 grid gap-2">
        <p className="text-xs text-dim">Lost a device? This ends every session, this one too.</p>
        <button type="submit" className="bt sm w-fit">Log out everywhere</button>
      </form>
    </div>
  );
}
