"use client";

import Image from "next/image";
import { useId, useState } from "react";
import { HELP, SortItem, Sortable, reorder } from "@/components/admin/sortable";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { uploadUrl, type UploadKind } from "@/lib/actions/upload";
import { mediaUrl } from "@/lib/site";

// Form parts shared by every admin form, on the site tokens
export type Values = Record<string, string>;
export type Options = readonly (readonly [string, string])[];

export const hint = "text-xs text-dim";
export const IMG = "image/jpeg,image/png,image/webp";
export const MEDIA = `${IMG},video/mp4,video/webm`;

// a card with a folder tab on its top-left edge; the tab covers the border under it, so the two read as one part
export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="pt flat relative mt-8 min-w-0">
      <h2 className="lbl absolute bottom-full -left-0.5 border-2 border-b-0 border-ink bg-fill px-3 pt-1.5 pb-2 translate-y-0.5">{title}</h2>
      <div className="grid gap-3 p-4">{children}</div>
    </section>
  );
}

// One card with folder tabs on its top edge, as on the inbox; the open tab covers the border under it.
// Every tab stays in the form, so its fields post; a bad field in a closed tab opens that tab.
const FOLDER = "lbl border-2 border-ink px-3 pt-1.5 pb-2 bg-bg2 hover:text-ink data-[state=active]:translate-y-0.5 data-[state=active]:border-b-0 data-[state=active]:bg-fill data-[state=active]:text-ink";
export function FolderTabs({ label, tabs, children }: { label: string; tabs: { title: string; body: React.ReactNode }[]; children?: React.ReactNode }) {
  const [tab, setTab] = useState("0");
  const onInvalid = (e: React.FormEvent) => {
    const el = e.target as HTMLInputElement;
    const at = el.closest("[data-tab]")?.getAttribute("data-tab");
    if (at && at !== tab) { setTab(at); requestAnimationFrame(() => el.reportValidity()); }
  };
  return (
    <Tabs value={tab} onValueChange={setTab} className="min-w-0" onInvalidCapture={onInvalid}>
      <TabsList aria-label={label} className="relative z-10 -mb-0.5 items-end">
        {tabs.map((t, i) => <TabsTrigger key={t.title} value={String(i)} className={FOLDER}>{t.title}</TabsTrigger>)}
      </TabsList>
      <div className="pt flat min-w-0 p-4 grid gap-3">
        {children}
        {tabs.map((t, i) => <TabsContent key={t.title} value={String(i)} forceMount data-tab={i} className="grid gap-3 data-[state=inactive]:hidden">{t.body}</TabsContent>)}
      </div>
    </Tabs>
  );
}

// a label over one control; the control gets the id
export function Field({ label: l, children }: { label: string; children: (id: string) => React.ReactNode }) {
  const id = useId();
  return <div className="grid min-w-0 gap-1"><Label htmlFor={id}>{l}</Label>{children(id)}</div>;
}

export function Text({ name, label: l, v, type = "text", required }: { name: string; label: string; v: Values; type?: string; required?: boolean }) {
  return <Field label={l}>{(id) => <Input id={id} name={name} type={type} defaultValue={v[name] ?? ""} required={required} />}</Field>;
}

export function Area({ name, label: l, v, rows }: { name: string; label: string; v: Values; rows: number }) {
  return <Field label={l}>{(id) => <Textarea id={id} name={name} rows={rows} defaultValue={v[name] ?? ""} />}</Field>;
}

// a shadcn Select; with name it posts with the form, with value/onChange it is controlled
export function Pick({ name, label: l, options, defaultValue, value, onChange }: { name?: string; label: string; options: Options; defaultValue?: string; value?: string; onChange?: (v: string) => void }) {
  return (
    <Field label={l}>
      {(id) => (
        <Select name={name} defaultValue={defaultValue} value={value} onValueChange={onChange}>
          <SelectTrigger id={id}><SelectValue /></SelectTrigger>
          <SelectContent>{options.map(([val, text]) => <SelectItem key={val} value={val}>{text}</SelectItem>)}</SelectContent>
        </Select>
      )}
    </Field>
  );
}

export function Status({ state }: { state: { error: string } | { ok: true } | undefined }) {
  if (!state) return null;
  return "error" in state ? <p className="mono text-xs text-bad" role="alert">{state.error}</p> : <p className="mono text-xs text-ok" role="status">Saved.</p>;
}

// Sends one file straight to R2 and hands back its key
export async function putFile(kind: UploadKind, file: File) {
  const res = await uploadUrl(kind, file.name, file.type, file.size);
  if ("error" in res) return res;
  const put = await fetch(res.url, { method: "PUT", body: file, headers: { "content-type": file.type } }).catch(() => null);
  return put?.ok ? { key: res.key } : { error: "Upload failed. Check the R2 keys and bucket CORS." };
}

// the picker itself stays hidden behind a site button
export function FileButton({ children, accept, onPick, disabled, multiple }: { children: React.ReactNode; accept: string; onPick: (files: File[]) => void; disabled?: boolean; multiple?: boolean }) {
  return (
    <label className={`bt sm has-focus-visible:outline-2 has-focus-visible:outline-spot ${disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}`}>
      {children}
      <input type="file" accept={accept} multiple={multiple} disabled={disabled} onChange={(e) => { onPick(Array.from(e.target.files ?? [])); e.target.value = ""; }} className="sr-only" />
    </label>
  );
}

const isVideo = (key: string) => /\.(mp4|webm)$/i.test(key);

// A preview of an uploaded file: image, muted loop, or a link
export function Preview({ k, alt = "", className = "w-48" }: { k: string; alt?: string; className?: string }) {
  if (k.endsWith(".pdf")) return <a href={mediaUrl(k)} target="_blank" rel="noopener" className="mono text-xs break-all">{k}</a>;
  if (isVideo(k)) return <video src={mediaUrl(k)} muted loop autoPlay playsInline aria-label={alt || undefined} className={`${className} aspect-video object-cover border-2 border-ink shrink-0`} />;
  return <Image src={mediaUrl(k)} alt={alt} width={192} height={108} unoptimized className={`${className} aspect-video object-cover border-2 border-ink shrink-0`} />;
}

// One file field: picks, uploads, and keeps the R2 key in a hidden input
export function Upload({ name, kind, label: l, hint: h, accept, initial, enabled, required }: { name: string; kind: UploadKind; label: string; hint: string; accept: string; initial?: string; enabled: boolean; required?: boolean }) {
  const [key, setKey] = useState(initial ?? "");
  const [msg, setMsg] = useState("");
  async function onPick([file]: File[]) {
    if (!file) return;
    setMsg("Uploading…");
    const res = await putFile(kind, file);
    if ("error" in res) return setMsg(res.error);
    setKey(res.key);
    setMsg("Uploaded. Save to keep it.");
  }
  return (
    <div className="grid gap-2">
      <span className="lbl">{l}</span>
      <p className={`${hint} -mt-1`}>{h}</p>
      {key && <Preview k={key} />}
      <input type="hidden" name={name} value={key} />
      <div className="flex items-center gap-3 flex-wrap">
        <FileButton accept={accept} onPick={onPick} disabled={!enabled}>{key ? "Replace file" : "Choose file"}</FileButton>
        {key && !required && <button type="button" onClick={() => { setKey(""); setMsg("Removed. Save to keep it."); }} className="mono text-xs text-dim hover:text-ink underline">Remove</button>}
      </div>
      <p className="mono text-xs text-dim" aria-live="polite">{enabled ? msg : "Set the R2 keys in .env to upload."}</p>
    </div>
  );
}

// Ordered chips: drag to reorder, ✕ to remove, a bank of values used before. The form carries them one per line.
// free = type new values too; max = the most chips allowed.
export function Chips({ name, label: l, initial, bank, free, max, note }: { name: string; label: string; initial: string[]; bank: string[]; free?: boolean; max?: number; note?: string }) {
  const [chips, setChips] = useState(initial);
  const [draft, setDraft] = useState("");
  const full = max !== undefined && chips.length >= max;
  const add = (s: string) => { const v = s.trim(); if (v && !full && !chips.includes(v)) setChips([...chips, v]); setDraft(""); };
  const rest = bank.filter((b) => !chips.includes(b));
  return (
    <div className="grid gap-3">
      <span className="lbl">{l}{max !== undefined && ` · ${chips.length}/${max}`}</span>
      <p className={`${hint} -mt-2`}>{[note, chips.length > 1 && HELP].filter(Boolean).join(" ")}</p>
      <input type="hidden" name={name} value={chips.join("\n")} />
      {chips.length > 0 && (
        <Sortable ids={chips} onMove={(a, b) => setChips((c) => reorder(c, a, b))} wrap>
          {chips.map((s) => (
            <SortItem key={s} id={s} label={s} className="chip on gap-1 pr-0">
              {s}
              <button type="button" onClick={() => setChips((c) => c.filter((x) => x !== s))} aria-label={`Remove ${s}`} className="grid h-7 w-7 place-items-center">✕</button>
            </SortItem>
          ))}
        </Sortable>
      )}
      {free && (
        <Field label="Add one (Enter to add)">
          {(id) => <Input id={id} value={draft} disabled={full} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(draft); } }} onBlur={() => add(draft)} placeholder="Next.js" />}
        </Field>
      )}
      {rest.length > 0 && (
        <div className="grid gap-1">
          <span className="lbl">{free ? "Used before" : "Pick from the stack bank"}</span>
          <ul className="flex flex-wrap gap-2">{rest.map((s) => <li key={s}><button type="button" disabled={full} onClick={() => add(s)} className="chip border-dashed text-dim disabled:opacity-40">+ {s}</button></li>)}</ul>
        </div>
      )}
    </div>
  );
}
