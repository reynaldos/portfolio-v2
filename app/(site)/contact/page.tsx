import { Contact, type Social } from "@/components/contact/contact";
import { getMachineText, getProfile } from "@/lib/data";
import { mediaUrl } from "@/lib/site";

export const metadata = { title: "Contact" };

// The work order: the form rolls into a capsule, goes up the tube to Rey, and a punch ticket comes back.
export default async function ContactPage() {
  const [p, all] = await Promise.all([getProfile(), getMachineText()]);
  const links = ([["github", p.githubUrl], ["linkedin", p.linkedinUrl], ["x", p.xUrl], ["instagram", p.instagramUrl]] as const).filter((l): l is [Social, string] => !!l[1]).map(([kind, url]) => ({ kind, url }));
  return (
    <Contact
      text={all.contact}
      name={p.name}
      email={p.email}
      location={p.location}
      tz={p.timezone}
      face={p.portraitKey ? mediaUrl(p.portraitKey) : null}
      links={links}
      siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY}
    />
  );
}
