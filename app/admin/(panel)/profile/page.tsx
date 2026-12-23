import { ProfileForm } from "@/components/admin/profile-form";
import { stackBank } from "@/lib/admin-schemas";
import { readExperience } from "@/lib/data";
import { db } from "@/lib/db";
import { r2Ready } from "@/lib/r2";

export const instant = false;

export default async function AdminProfile() {
  const [p, used, experience] = await Promise.all([
    db.profile.findUnique({ where: { id: 1 }, omit: { experience: true } }),
    db.project.findMany({ select: { stack: true, slug: true, title: true }, orderBy: { sortOrder: "asc" } }),
    readExperience(),
  ]);
  if (!p) return <p className="mono text-sm text-dim">No profile row. Run the seed first.</p>;
  const { skills, ...rest } = p;
  const values = Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, Array.isArray(v) ? v.join("\n") : v == null ? "" : String(v)]));
  return (
    <>
      <h1 className="h2 mb-6">Profile</h1>
      <ProfileForm values={values} skills={skills} bank={stackBank(used)} uploads={r2Ready()} experience={experience} projects={used.map(({ slug, title }) => ({ slug, title }))} />
    </>
  );
}
