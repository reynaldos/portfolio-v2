import { redirect } from "next/navigation";

// Profile is the first screen until the inbox lands here (Phase 9)
export default function AdminHome() {
  redirect("/admin/profile");
}
