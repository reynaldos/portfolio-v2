"use client";

import { useActionState, useState, useTransition } from "react";
import { Field, Section, Status, hint } from "@/components/admin/fields";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { resetMachine, saveMachine } from "@/lib/actions/machine";
import type { SaveResult } from "@/lib/actions/profile";
import { DEFAULT_TEXT, type MachineText } from "@/lib/machine/text";

type Props = { initial: MachineText; ready: boolean };

const get = (o: unknown, path: string[]) => path.reduce<unknown>((v, k) => (v as Record<string, unknown>)[k], o) as string;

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
      const parent = path.slice(0, -1).reduce<Record<string, unknown>>((v, k) => v[k] as Record<string, unknown>, next as unknown as Record<string, unknown>);
      parent[last] = value;
      return next;
    });
  // a plain function, not a component, so typing keeps focus
  const F = (path: string[], label: string) => (
    <Field key={path.join(".")} label={label}>{(id) => <Input id={id} value={get(text, path)} onChange={(e) => set(path, e.target.value)} />}</Field>
  );
  const group = (key: "parts" | "strip" | "card" | "readout" | "feed" | "patent" | "detail" | "banner" | "warehouse" | "case") =>
    Object.keys(text[key]).map((k) => F([key, k], k));

  return (
    <form action={action} className="grid gap-6 max-w-2xl">
      <input type="hidden" name="data" value={JSON.stringify(text)} />
      <p className={hint}>Placeholders: <code>{"{n}"}</code> item number, <code>{"{total}"}</code> item count, <code>{"{name}"}</code> project name, <code>{"{type}"}</code> project type, <code>{"{idea}"}</code> the visitor idea, <code>{"{no}"}</code> station number, <code>{"{label}"}</code> station name, <code>{"{z}"}</code> zoom factor. Keep them as typed.</p>
      <Section title="Stations">
        <p className={hint}>Seven stations. The order is fixed. The plate is the small label on the machine; it may be empty.</p>
        {text.stations.map((_, i) => (
          <div key={i} className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(["no", "label", "step", "plate"] as const).map((k) => F(["stations", String(i), k], `${i + 1} · ${k}`))}
          </div>
        ))}
      </Section>
      <Section title="X-ray findings">{text.xray.map((_, i) => F(["xray", String(i)], `Finding ${i + 1}`))}</Section>
      <Section title="Signs">{text.signs.map((_, i) => F(["signs", String(i)], `Sign ${i + 1}`))}</Section>
      <Section title="Tags">{text.tags.map((_, i) => F(["tags", String(i)], `Tag ${i + 1}`))}</Section>
      <Section title="Part labels">{group("parts")}</Section>
      <Section title="Output strip">{group("strip")}</Section>
      <Section title="Card">{group("card")}</Section>
      <Section title="Readout">{group("readout")}</Section>
      <Section title="Feed It">{group("feed")}</Section>
      <Section title="Patent sheet">{group("patent")}</Section>
      <Section title="Detail window">{group("detail")}</Section>
      <Section title="Banners">{group("banner")}</Section>
      <Section title="Warehouse">
        <p className={hint}>The work page: heading, switch and lamp labels, shelf plates, lever, inspection table and the YOUR PROJECT bay. <code>{"{n}"}</code> is a count, <code>{"{from}"}</code> and <code>{"{to}"}</code> the open bay numbers.</p>
        {group("warehouse")}
      </Section>
      <Section title="Case study">
        <p className={hint}>The project page: header, PULL APART, layer panel and parts list. <code>{"{name}"}</code> project name, <code>{"{slug}"}</code> its URL part, <code>{"{n}"}</code> its number, <code>{"{total}"}</code> project count, <code>{"{type}"}</code> project type.</p>
        {group("case")}
      </Section>
      <Section title="About">
        <p className={hint}>The about page: headings, portrait notes, specs labels, warnings, troubleshooting and instruments. In a note, split lines with <code>|</code>; skills are profile skills split with commas (shown with their project count). A row link starts with <code>/</code> or <code>https://</code>. <code>{"{city}"}</code> is the city of the profile location.</p>
        {Object.keys(text.about).filter((k) => typeof text.about[k as keyof MachineText["about"]] === "string").map((k) => F(["about", k], k))}
        {text.about.notes.map((_, i) => (
          <div key={i} className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(["no", "name", "lines", "skills"] as const).map((k) => F(["about", "notes", String(i), k], `Note ${i + 1} · ${k}`))}
          </div>
        ))}
        {text.about.rows.map((_, i) => (
          <div key={i} className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(["symptom", "cause", "remedy", "link"] as const).map((k) => F(["about", "rows", String(i), k], `Row ${i + 1} · ${k}`))}
          </div>
        ))}
      </Section>
      <Section title="Contact">
        <p className={hint}>The contact page: header, work order, error lines, the send, the punch ticket and the tube drawing. <code>job1</code>–<code>job4</code> are the chip labels; <code>phrase1</code>–<code>phrase4</code> the ticket line for each job. In the note, split lines with <code>|</code>. <code>{"{n}"}</code> a number, <code>{"{min}"}</code> the message minimum, <code>{"{no}"}</code> the order number, <code>{"{idea}"}</code> the visitor idea, <code>{"{name}"}</code> the profile name.</p>
        {Object.keys(text.contact).map((k) => F(["contact", k], k))}
      </Section>
      <Section title="Other">
        {F(["stamp"], "Stamp")}
        {F(["reverse"], "Reverse tag")}
        {F(["hint"], "Hint")}
      </Section>
      <div className="flex items-center gap-4 flex-wrap">
        <button type="submit" disabled={pending || !ready} className="bt go">{pending ? "Saving…" : "Save"}</button>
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
