"use client";

import { useActionState, useState, useTransition } from "react";
import { Field, FolderTabs, Status, hint } from "@/components/admin/fields";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { resetMachine, saveMachine } from "@/lib/actions/machine";
import type { SaveResult } from "@/lib/actions/profile";
import { DEFAULT_TEXT, type MachineText } from "@/lib/machine/text";

type Props = { initial: MachineText; ready: boolean };
// a dotted path to one node ("about.notes"), or the string keys of one group from one key to another
type Part = string | readonly [group: string, from: string, to: string];
type Tab = { title: string; hint?: React.ReactNode; parts: Part[] };
type Page = { id: string; title: string; hint: React.ReactNode; tabs: Tab[] };

const PAGE_TAB = "bt data-[state=active]:bg-ink data-[state=active]:text-bg";
const v = (k: string) => <code>{`{${k}}`}</code>;

// One page per site page, one tab per part of that page. Every machine word sits in exactly one tab.
export const PAGES: Page[] = [
  {
    id: "hero", title: "Hero machine",
    hint: <>{v("n")} item number, {v("total")} item count, {v("name")} project name, {v("type")} project type, {v("idea")} the visitor idea, {v("no")} station number, {v("label")} station name, {v("z")} zoom factor.</>,
    tabs: [
      { title: "Stations", hint: "Seven stations. The order is fixed. The plate is the small label on the machine.", parts: ["stations"] },
      { title: "Lists", parts: ["xray", "signs", "tags"] },
      { title: "Parts", parts: ["parts", "strip"] },
      { title: "Card", parts: ["card", "readout"] },
      { title: "Feed It", parts: ["feed"] },
      { title: "Patent", parts: ["patent"] },
      { title: "Detail", parts: ["detail", "banner"] },
      { title: "Other", parts: ["stamp", "reverse", "hint"] },
    ],
  },
  {
    id: "work", title: "Work",
    hint: <>The warehouse page. {v("n")} is a count, {v("total")} the item count, {v("from")} and {v("to")} the open bay numbers.</>,
    tabs: [
      { title: "Header", parts: [["warehouse", "caption", "listCaption"]] },
      { title: "Shelves", parts: [["warehouse", "openBays", "shelfOpen"]] },
      { title: "Bays", parts: [["warehouse", "shipped", "repo"]] },
    ],
  },
  {
    id: "case", title: "Case study",
    hint: <>The project page. {v("name")} project name, {v("slug")} its URL part, {v("n")} its number, {v("total")} project count, {v("type")} project type.</>,
    tabs: [
      { title: "Header", parts: [["case", "caption", "count"]] },
      { title: "Layers", parts: [["case", "apart", "testLamps"]] },
      { title: "Parts list", parts: [["case", "parts", "pause"]] },
    ],
  },
  {
    id: "about", title: "About",
    hint: <>The about page. {v("city")} is the city of the profile location, {v("n")} a number, {v("name")} the profile name.</>,
    tabs: [
      { title: "Header", parts: [["about", "caption", "part"]] },
      { title: "Notes", hint: <>The portrait notes. Split lines with <code>|</code>. Skills are profile skills split with commas.</>, parts: ["about.notes"] },
      { title: "Specs", parts: [["about", "specs", "specOutputValue"]] },
      { title: "Warnings", parts: [["about", "warnings", "warnHint"]] },
      { title: "Trouble", hint: <>A row link starts with <code>/</code> or <code>https://</code>.</>, parts: [["about", "trouble", "remedy"], "about.rows", ["about", "replySymptom", "orderRemedy"]] },
      { title: "Instruments", parts: [["about", "instruments", "years"]] },
    ],
  },
  {
    id: "contact", title: "Contact",
    hint: <>The contact page. {v("n")} a number, {v("min")} the message minimum, {v("no")} the order number, {v("idea")} the visitor idea, {v("name")} the profile name.</>,
    tabs: [
      { title: "Header", parts: [["contact", "caption", "sub"]] },
      { title: "Work order", hint: <><code>job1</code>–<code>job4</code> are the chip labels.</>, parts: [["contact", "order", "copies"]] },
      { title: "Errors", parts: [["contact", "errName", "rate"]] },
      { title: "Ticket", hint: <><code>phrase1</code>–<code>phrase4</code> are the ticket line for each job.</>, parts: [["contact", "ticket", "newOrder"]] },
      { title: "Tube", hint: <>In the note, split lines with <code>|</code>.</>, parts: [["contact", "noBell", "face"]] },
    ],
  },
  {
    id: "footer", title: "Footer",
    hint: <>The loading dock under every page. {v("n")} a number, {v("dock")} crates on the dock, {v("loaded")} crates in the truck, {v("cap")} crates one truck holds, {v("name")} a project or profile name, {v("idea")} the visitor idea, {v("ago")} time since the last push, {v("year")} this year.</>,
    tabs: [
      { title: "Dock", parts: [["footer", "caption", "ideaLabel"]] },
      { title: "Manifest", parts: [["footer", "manifest", "tear"]] },
      { title: "Title block", parts: [["footer", "revisions", "end"]] },
      { title: "Sheets", hint: "The SHEET cell for each page.", parts: [["footer", "sheetHome", "sheetLost"]] },
    ],
  },
  {
    id: "map", title: "Map",
    hint: <>The floor plan (MAP button, <code>map</code> command). {v("n")} the published projects, {v("name")} the profile name.</>,
    tabs: [
      { title: "Plan", parts: [["map", "caption", "hint"]] },
      { title: "Rooms", parts: [["map", "hallPage", "recLine"]] },
    ],
  },
];

const get = (o: unknown, path: string[]) => path.reduce<unknown>((x, k) => (x as Record<string, unknown>)[k], o);
const leaves = (node: unknown, path: string[]): string[][] =>
  typeof node === "string" ? [path] : Object.entries(node as object).flatMap(([k, x]) => leaves(x, [...path, k]));

// every leaf path one part covers
export function partPaths(text: MachineText, part: Part): string[][] {
  if (typeof part === "string") return leaves(get(text, part.split(".")), part.split("."));
  const [g, from, to] = part;
  const group = get(text, [g]) as Record<string, unknown>;
  const keys = Object.keys(group);
  return keys.slice(keys.indexOf(from), keys.indexOf(to) + 1).filter((k) => typeof group[k] === "string").map((k) => [g, k]);
}

export function MachineForm({ initial, ready }: Props) {
  const [text, setText] = useState(initial);
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<SaveResult, FormData>(saveMachine, undefined);
  const [resetState, setResetState] = useState<SaveResult>();
  const [resetting, startReset] = useTransition();
  const reset = () =>
    startReset(async () => {
      const res = await resetMachine();
      setResetState(res);
      if (res && "ok" in res) { setText(DEFAULT_TEXT); setOpen(false); }
    });

  // path is like ["card", "kicker"] or ["stations", "0", "no"]
  const set = (path: string[], value: string) =>
    setText((t) => {
      const next = structuredClone(t);
      const last = path[path.length - 1];
      const parent = path.slice(0, -1).reduce<Record<string, unknown>>((x, k) => x[k] as Record<string, unknown>, next as unknown as Record<string, unknown>);
      parent[last] = value;
      return next;
    });
  // a plain function, not a component, so typing keeps focus
  const F = (path: string[], label: string) => (
    <Field key={path.join(".")} label={label}>{(id) => <Input id={id} value={get(text, path) as string} onChange={(e) => set(path, e.target.value)} />}</Field>
  );
  // a list of records shows one row per record; anything else one field per word
  const part = (p: Part) => {
    const node = typeof p === "string" ? get(text, p.split(".")) : null;
    if (Array.isArray(node) && typeof node[0] === "object") {
      return node.map((item, i) => (
        <div key={`${p}.${i}`} className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Object.keys(item).map((k) => F([...(p as string).split("."), String(i), k], `${i + 1} · ${k}`))}
        </div>
      ));
    }
    return partPaths(text, p).map((path) => {
      const last = path[path.length - 1];
      return F(path, /^\d+$/.test(last) ? `${path[path.length - 2]} ${Number(last) + 1}` : last);
    });
  };

  return (
    <form action={action} className="grid gap-6 max-w-2xl">
      <input type="hidden" name="data" value={JSON.stringify(text)} />
      <Tabs defaultValue={PAGES[0].id} className="grid gap-4">
        <TabsList aria-label="Site page">
          {PAGES.map((pg) => <TabsTrigger key={pg.id} value={pg.id} className={PAGE_TAB}>{pg.title}</TabsTrigger>)}
        </TabsList>
        {PAGES.map((pg) => (
          <TabsContent key={pg.id} value={pg.id} className="mt-6 min-w-0">
            <FolderTabs
              label={`${pg.title} section`}
              tabs={pg.tabs.map((t) => ({
                title: t.title,
                body: (
                  <>
                    {t.hint && <p className={hint}>{t.hint}</p>}
                    {t.parts.map((p) => (
                      <div key={String(p)} className="grid gap-3">
                        {t.parts.length > 1 && typeof p === "string" && <h3 className="lbl mt-2">{p}</h3>}
                        {part(p)}
                      </div>
                    ))}
                  </>
                ),
              }))}
            >
              <p className={hint}>Placeholders: {pg.hint} Keep them as typed.</p>
            </FolderTabs>
          </TabsContent>
        ))}
      </Tabs>
      <div className="flex items-center gap-4 flex-wrap">
        <button type="submit" disabled={pending || !ready} className="bt go">{pending ? "Saving…" : "Save all"}</button>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><button type="button" disabled={!ready} className="bt">Reset to default</button></DialogTrigger>
          <DialogContent title="Reset to default?">
            <div className="grid gap-4">
              <p className="text-sm">Every machine word goes back to the built-in text. Your saved override is removed.</p>
              <div className="flex items-center gap-3 flex-wrap">
                <button type="button" onClick={reset} disabled={resetting} className="bt go">{resetting ? "Resetting…" : "Reset"}</button>
                <DialogClose className="bt">Cancel</DialogClose>
                <Status state={resetState} />
              </div>
            </div>
          </DialogContent>
        </Dialog>
        <Status state={state} />
      </div>
    </form>
  );
}
