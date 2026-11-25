"use server";

import { draftMode } from "next/headers";
import { redirect } from "next/navigation";

// ends the draft preview in this browser
export async function exitDraft() {
  (await draftMode()).disable();
  redirect("/admin/projects");
}
