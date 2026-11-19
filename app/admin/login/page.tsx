import { LoginForm } from "@/components/admin/login-form";

export const metadata = { title: "Admin login", robots: { index: false } };

export default function Login() {
  return (
    <main className="min-h-dvh grid place-items-center p-4">
      <div className="pt w-full max-w-sm">
        <h1 className="pt sp flat -m-0.5 px-4 py-3 mono text-[13px] font-bold">reysanchez.dev · Admin</h1>
        <div className="p-4">
          <LoginForm siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} />
        </div>
      </div>
    </main>
  );
}
