import { z } from "zod";
import { DEFAULT_TEXT, type MachineText } from "@/lib/machine/text";
import { slugify } from "@/lib/site";

// Form parsers for the admin actions. Plain module: "use server" files may export only async functions.

export const SECTION_KINDS = [
  ["problem", "Problem"],
  ["role", "Role & team"],
  ["approach", "Approach"],
  ["decisions", "Key decisions"],
  ["result", "Result"],
  ["change", "What I'd change"],
] as const;

export const issues = (e: z.ZodError) => e.issues.map((i) => (i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message)).join(", ");

const opt = z.string().trim().transform((v) => v || null);
const url = z.string().trim().pipe(z.url().or(z.literal(""))).transform((v) => v || null);
// textareas submit \r\n; the pages split paragraphs on \n\n
const text = z.string().transform((v) => v.replace(/\r\n?/g, "\n").trim());
const lines = z.string().transform((v) => [...new Set(v.split(/\r?\n/).map((s) => s.trim()).filter(Boolean))]);
const year = z.string().trim().transform((v) => (v ? Number(v) : null)).pipe(z.number().int().min(1990).max(2100).nullable());
const json = <T extends z.ZodType>(schema: T) =>
  z.string().transform((v, ctx) => {
    try {
      return JSON.parse(v || "[]");
    } catch {
      ctx.addIssue({ code: "custom", message: "Bad list data. Reload and try again." });
      return z.NEVER;
    }
  }).pipe(schema);
const validZone = (tz: string) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

// one job on the About page; projects are the slugs of the work done there
const Experience = z
  .object({
    company: z.string().trim().min(1, "Every experience row needs a company."),
    role: z.string().trim().min(1, "Every experience row needs a role."),
    dates: z.string().trim().min(1, "Every experience row needs its dates."),
    url: z.string().trim().pipe(z.url().or(z.literal(""))),
    logoKey: z.string().optional(),
    points: text,
    projects: z.array(z.string()),
  })
  // no empty logo field in the saved JSON
  .transform(({ logoKey, ...x }) => (logoKey ? { ...x, logoKey } : x));
export type Xp = z.input<typeof Experience>;

export const ProfileInput = z
  .object({
    name: z.string().trim().min(1),
    role: z.string().trim().min(1),
    intro: z.string().trim().min(1),
    location: z.string().trim().min(1),
    timezone: z.string().trim().refine(validZone, "Use an IANA time zone, like America/New_York."),
    availability: z.string().trim().min(1),
    education: z.string().trim().min(1),
    bio: text.pipe(z.string().min(1)),
    bioShort: text.pipe(z.string().min(1)),
    taglines: lines,
    skills: lines.pipe(z.array(z.string()).max(8, "Pick up to 8 skills.")),
    email: z.string().trim().pipe(z.email()),
    phone: opt,
    githubUrl: url,
    linkedinUrl: url,
    xUrl: url,
    instagramUrl: url,
    portraitKey: opt,
    portraitAlt: opt,
    resumeKey: opt,
    experience: json(z.array(Experience)),
  })
  .refine((p) => !p.portraitKey || p.portraitAlt, { path: ["portraitAlt"], message: "Describe the portrait (alt text)." });

const Section = z
  .object({
    kind: z.enum(SECTION_KINDS.map(([k]) => k)),
    heading: z.string().trim().min(1, "Every section needs a heading."),
    body: text.pipe(z.string().min(1, "Every section needs text.")),
    mediaKey: z.string().optional(),
    mediaAlt: z.string().trim().optional(),
  })
  .refine((s) => !s.mediaKey || s.mediaAlt, { path: ["mediaAlt"], message: "Describe the section media (alt text)." })
  // no empty media fields in the saved JSON
  .transform(({ mediaKey, mediaAlt, ...s }) => (mediaKey ? { ...s, mediaKey, mediaAlt } : s));

const Media = z.object({ key: z.string().min(1), alt: z.string().trim().min(1, "Every media file needs alt text."), kind: z.enum(["image", "video"]) });

export const ProjectInput = z
  .object({
    title: z.string().trim().min(1),
    slug: z.string().transform(slugify).pipe(z.string().min(1, "The slug needs a letter or a number.")),
    subtitle: z.string().trim(),
    summary: text,
    type: z.enum(["client", "work", "personal", "experiment"]),
    role: opt,
    company: opt,
    yearStart: year,
    yearEnd: year,
    stack: lines,
    liveUrl: url,
    repoUrl: url,
    linkStatus: z.enum(["live", "archived", "offline"]),
    proof: lines,
    coverKey: z.string().trim(),
    coverAlt: z.string().trim(),
    designNote: text.transform((v) => v || null),
    testNote: text.transform((v) => v || null),
    sections: json(z.array(Section)),
    media: json(z.array(Media)),
    status: z.enum(["draft", "published"]),
  })
  .superRefine((p, ctx) => {
    if (p.yearStart && p.yearEnd && p.yearEnd < p.yearStart) ctx.addIssue({ code: "custom", path: ["yearEnd"], message: "The end year is before the start year." });
    if (p.coverKey && !p.coverAlt) ctx.addIssue({ code: "custom", path: ["coverAlt"], message: "Describe the cover (alt text)." });
    // a draft can be half done; a published project must look finished on every page
    if (p.status !== "published") return;
    for (const [k, ok] of [["subtitle", p.subtitle], ["summary", p.summary], ["stack", p.stack.length], ["coverKey", p.coverKey]] as const)
      if (!ok) ctx.addIssue({ code: "custom", path: [k], message: "Needed to publish." });
  });

// hero machine text: the same shape as lib/machine/text.json
const label = z.string().trim().min(1).max(80);
const line = z.string().trim().min(1).max(120);
const fixed = <T extends z.ZodType>(item: T, n: number) => z.array(item).length(n);
export const MachineInput = z.object({
  stations: fixed(z.object({ no: label, label, step: label, plate: z.string().trim().max(80) }), 7),
  xray: fixed(label, 3),
  signs: fixed(label, 4),
  tags: fixed(label, 5),
  parts: z.object({ drive: label, die: label, gauge: label, motor: label, found: label, reading: label }),
  stamp: label,
  reverse: label,
  hint: line,
  strip: z.object({ title: label, count: line, empty: line }),
  card: z.object({ kicker: line, keep: label, open: label, nextUp: line, paused: line, kept: line }),
  readout: z.object({ needsRey: label, stopped: label, jam: label, yourIdea: label, yourIdeaStopped: line }),
  feed: z.object({ label, button: label, placeholder: label, empty: line }),
  patent: z.object({ title: line, fig: line, caption: line, send: label, download: label, back: label, status: label, stoppedAt: label, noteA: line, noteB: line, stamp: label, statusLabel: label, stoppedLabel: label, dateLabel: label, saved: line, failed: line }),
  detail: z.object({ caption: line, mark: label, scale: label }),
  banner: z.object({ estop: line, jam: line, reset: label, clear: label }),
  warehouse: z.object({
    caption: line, title: label, count: line, groupBy: label, lightUp: label, lampsOn: line, rack: label, list: label, listCaption: line, openBays: line, rackTag: label, tableTag: label,
    plateClient: label, plateWork: label, platePersonal: label, plateYours: label, plateExperiments: label, emptyCrate: label, leverTag: label, leverLabel: label, shelfOpen: line,
    shipped: label, open: label, yourBay: label, yourLine: line, yourType: label, filed: label, filedLine: line, send: label, order: label, openProject: label, visit: label, repo: label,
  }),
  case: z.object({
    caption: line, path: line, allWork: label, prev: line, next: line, stamp: label, count: line,
    parts: label, type: label, role: label, company: label, stack: label, live: label, repoRow: label, year: label, archived: label, offline: label, visit: label, repo: label, play: label, pause: label,
    plate: label, plates: label, enlarge: label, platePrev: label, plateNext: label, design: label, test: label,
  }),
  about: z.object({
    caption: line, label: line, title: label, quick: label, resume: label, experience: label, built: label, figCaption: line, explode: label, portrait: line, part: line,
    notes: fixed(z.object({ no: label, name: label, lines: z.string().trim().max(300), skills: z.string().trim().max(200) }), 4),
    specs: label, specName: label, specRole: label, specLocation: label, specEducation: label, specAvailability: label, specInput: label, specInputValue: label, specOutput: label, specOutputValue: label,
    warnings: label, caution: label, warning: label, warnHint: line, trouble: label, symptom: label, cause: label, remedy: label,
    rows: fixed(z.object({ symptom: line, cause: line, remedy: line, link: z.string().trim().max(200).refine((v) => !v || /^\/(?![/\\])/.test(v) || /^https:\/\//.test(v), "A link starts with / or https://.") }), 2),
    replySymptom: line, nightCause: line, nightRemedy: line, dayCause: line, dayRemedy: line, orderSymptom: line, orderCause: line, orderRemedy: label,
    instruments: label, gauges: z.string().trim().min(1).max(200), report: label, reportOne: line, reportMany: line, reportNone: line, chart: line, extension: label, chartAlt: line, shipped: label, slots: label, years: label,
  }),
  // every contact word is one line; the keys match text.json
  contact: z.object(Object.fromEntries(Object.keys(DEFAULT_TEXT.contact).map((k) => [k, line])) as Record<keyof MachineText["contact"], typeof line>),
  footer: z.object(Object.fromEntries(Object.keys(DEFAULT_TEXT.footer).map((k) => [k, line])) as Record<keyof MachineText["footer"], typeof line>),
  map: z.object(Object.fromEntries(Object.keys(DEFAULT_TEXT.map).map((k) => [k, line])) as Record<keyof MachineText["map"], typeof line>),
});

export const Ids = z.array(z.string().min(1)).max(500).refine((ids) => new Set(ids).size === ids.length, "An id is in the list two times.");
export const FeaturedIds = Ids.pipe(z.array(z.string()).max(4, "Pick up to 4 projects."));
export const Status = z.enum(["draft", "published"]);

// the list's Live switch uses this; the form gives a message per field instead
export const publishable = (p: { subtitle: string; summary: string; stack: string[]; coverKey: string }) => !!(p.subtitle && p.summary && p.stack.length && p.coverKey);

// every stack item on any project, A to Z: the chip bank for stacks and skills
export const stackBank = (rows: { stack: string[] }[]) => [...new Set(rows.flatMap((r) => r.stack))].sort((a, b) => a.localeCompare(b));
