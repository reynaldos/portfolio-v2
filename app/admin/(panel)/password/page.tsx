import { PasswordForm } from "@/components/admin/password-form";
import { adminRow } from "@/lib/auth";

export const instant = false;

export default async function AdminPassword() {
  const { fromDb } = await adminRow();
  return (
    <>
      <h1 className="h2 mb-6">Password</h1>
      <PasswordForm fromDb={fromDb} />
    </>
  );
}
