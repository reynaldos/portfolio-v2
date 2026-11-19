import { Lost } from "@/components/site/lost";
import { Shell } from "@/components/site/shell";

export const metadata = { title: "Not found" };

// Unknown URLs: the floor plan, inside the site shell
export default function NotFound() {
  return (
    <Shell>
      <Lost />
    </Shell>
  );
}
