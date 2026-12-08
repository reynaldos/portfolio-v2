import { Contact } from "@/components/contact/contact";
import { profileLinks } from "@/components/site/social";
import { getMachineText, getProfile } from "@/lib/data";
import { mediaUrl } from "@/lib/site";
import { Belt } from "@/components/site/belt";

export const metadata = { title: "Contact" };

// The work order: the form rolls into a capsule, goes up the tube to Rey, and a punch ticket comes back.
export default async function ContactPage() {
  const [p, all] = await Promise.all([getProfile(), getMachineText()]);
  return (
    <Belt>
      <Contact
        text={all.contact}
        name={p.name}
        email={p.email}
        location={p.location}
        tz={p.timezone}
        face={p.portraitKey ? mediaUrl(p.portraitKey) : null}
        links={profileLinks(p)}
        siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY}
      />
    </Belt>
  );
}
