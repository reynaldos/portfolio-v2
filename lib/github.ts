import { cacheLife } from "next/cache";

// One day of the public calendar: a cell with the date and an id, and a tooltip "12 contributions on March 3rd."
const CELL = /<td[^>]*data-date="(\d{4}-\d\d-\d\d)"[^>]*id="([^"]+)"/g;
const TIP = /<tool-tip[^>]*for="([^"]+)"[^>]*>\s*(\d+|No) contributions?/g;

// Daily contribution counts for the last 52 weeks (364 days), oldest first, the date of the last day, the year now,
// and the year the GitHub account started.
// Read from the public profile calendar, which also counts private work (the API with a read-only token does not).
// days is null when GitHub fails or the page changes; the chart then hides (for at most the cache hour).
export async function getBench(login: string): Promise<{ days: number[] | null; end: string; year: number; since: number | null }> {
  "use cache";
  cacheLife("hours");
  const year = new Date().getFullYear();
  const since = await accountYear(login);
  const none = { days: null, end: "", year, since };
  if (!login) return none;
  try {
    const res = await fetch(`https://github.com/users/${login}/contributions`, { headers: { "User-Agent": "portfolio-site" }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return none;
    const html = await res.text();
    const tips = new Map([...html.matchAll(TIP)].map((m) => [m[1], m[2] === "No" ? 0 : +m[2]]));
    const days = [...html.matchAll(CELL)].map((m) => ({ date: m[1], n: tips.get(m[2]) })).sort((a, b) => a.date.localeCompare(b.date));
    if (days.length < 300 || days.some((d) => d.n === undefined)) return none;
    return { days: days.slice(-364).map((d) => d.n!), end: days[days.length - 1].date, year, since };
  } catch {
    return none;
  }
}

// the year the GitHub account was made (public REST API, no token): the start of YEARS RUNNING
async function accountYear(login: string) {
  if (!login) return null;
  try {
    const res = await fetch(`https://api.github.com/users/${login}`, { headers: { "User-Agent": "portfolio-site" }, signal: AbortSignal.timeout(8000) });
    const y = res.ok ? parseInt((await res.json())?.created_at, 10) : NaN;
    return y > 2000 ? y : null;
  } catch {
    return null;
  }
}

export type Revision = { sha: string; date: string; msg: string };
const SITE_REPO = "reynaldos/portfolio-v2";

// The last 3 commits of this site's repo (public REST API, no token), for the footer REVISIONS.
// null when GitHub fails or the repo is private; the table then hides.
export async function getRevisions(): Promise<Revision[] | null> {
  "use cache";
  // a failure (rate limit, private repo) is kept 15 min, not hours
  const miss = () => (cacheLife({ stale: 60, revalidate: 900, expire: 3600 }), null);
  try {
    const res = await fetch(`https://api.github.com/repos/${SITE_REPO}/commits?per_page=3`, { headers: { "User-Agent": "portfolio-site" }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return miss();
    const rows: { sha: string; commit: { message: string; author: { date: string } } }[] = await res.json();
    if (!rows.length) return miss();
    cacheLife("hours");
    return rows.map((r) => ({ sha: r.sha.slice(0, 7), date: r.commit.author.date, msg: r.commit.message.split("\n")[0] }));
  } catch {
    return miss();
  }
}
