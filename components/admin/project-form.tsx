"use client";

import { useActionState, useRef, useState } from "react";
import { CasePreview } from "@/components/admin/case-preview";
import { Area, Chips, Field, FileButton, IMG, MEDIA, Pick, Preview, Section, Status, Text, Upload, hint, putFile, type Values } from "@/components/admin/fields";
import { HELP, SortItem, Sortable, reorder } from "@/components/admin/sortable";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SECTION_KINDS } from "@/lib/admin-schemas";
import { deleteProject, saveProject, type SaveResult } from "@/lib/actions/projects";
import { slugify } from "@/lib/site";

export type Media = { key: string; alt: string; kind: "image" | "video" };
export type Sec = { kind: string; heading: string; body: string; mediaKey?: string; mediaAlt?: string };
type Props = { id: string; values: Values; stack: string[]; bank: string[]; media: Media[]; sections: Sec[]; uploads: boolean };

const TYPES = [["client", "Client"], ["work", "Work (employer)"], ["personal", "Personal"], ["experiment", "Experiment"]] as const;
const LINKS = [["live", "Live"], ["archived", "Archived"], ["offline", "Offline"]] as const;
const STATUS = [["draft", "Draft (hidden)"], ["published", "Published"]] as const;

export function ProjectForm({ id, values, stack, bank, media, sections, uploads }: Props) {
  const [state, action, pending] = useActionState<SaveResult, FormData>(saveProject.bind(null, id), undefined);
  const form = useRef<HTMLFormElement>(null);
  return (
    <div className="grid gap-6 max-w-2xl">
      <form ref={form} action={action} className="grid gap-6">
        <Section title="Project">
          <TitleSlug title={values.title} slug={values.slug} />
          <Text name="subtitle" label="Subtitle (one line)" v={values} />
          <Area name="summary" label="Summary, 1–3 sentences (shows below the title)" v={values} rows={3} />
          <div className="grid sm:grid-cols-2 gap-3">
            <Pick name="type" label="Type" options={TYPES} defaultValue={values.type} />
            <Text name="role" label="Role" v={values} />
            <Text name="company" label="Company" v={values} />
            <div className="grid grid-cols-2 gap-3">
              <Text name="yearStart" label="Start year" v={values} type="number" />
              <Text name="yearEnd" label="End (empty = now)" v={values} type="number" />
            </div>
          </div>
        </Section>
        <Section title="Stack">
          <Chips name="stack" label="Stack, in order" initial={stack} bank={bank} free note="The first one is the main framework (STACK grouping on the Work page)." />
        </Section>
        <Section title="Links and proof">
          <div className="grid sm:grid-cols-2 gap-3">
            <Text name="liveUrl" label="Live URL" v={values} type="url" />
            <Text name="repoUrl" label="Repo URL" v={values} type="url" />
          </div>
          <Pick name="linkStatus" label="Link status" options={LINKS} defaultValue={values.linkStatus} />
          <Area name="proof" label="Proof, one per line (real numbers only)" v={values} rows={3} />
        </Section>
        <Section title="Cover">
          <Upload name="coverKey" kind="cover" label="Cover image" hint="Needed to publish. JPG, PNG or WebP under 10 MB." accept={IMG} initial={values.coverKey} enabled={uploads} required />
          <Text name="coverAlt" label="Cover alt text" v={values} />
        </Section>
        <Section title="Media">
          <MediaList initial={media} enabled={uploads} />
        </Section>
        <Section title="Case study">
          <Area name="designNote" label="Design note (shows beside the media)" v={values} rows={3} />
          <Area name="testNote" label="Test note: one bug, limit or trade-off (shows beside the media)" v={values} rows={3} />
          <Sections initial={sections} enabled={uploads} />
        </Section>
        <Section title="Publish">
          <Pick name="status" label="Status" options={STATUS} defaultValue={values.status} />
          <p className={hint}>Publish needs a subtitle, summary, stack and cover. A draft leaves the featured slots.</p>
          {values.status === "published" ? (
            <a href={`/work/${values.slug}`} target="_blank" rel="noopener" className="mono text-xs w-fit">View on the site ↗</a>
          ) : (
            <a href={`/admin/draft?id=${id}`} target="_blank" rel="noopener" className="mono text-xs w-fit">Preview the saved draft on the site ↗</a>
          )}
        </Section>
        <div className="flex items-center gap-3 flex-wrap">
          <button type="submit" disabled={pending} className="bt go">{pending ? "Saving…" : "Save"}</button>
          <CasePreview form={form} />
          <Status state={state} />
        </div>
      </form>
      <form action={deleteProject.bind(null, id)} onSubmit={(e) => { if (!confirm("Delete this project and its files? This cannot be undone.")) e.preventDefault(); }} className="border-t-2 border-ink pt-4">
        <button type="submit" className="mono text-xs text-bad underline">Delete project</button>
      </form>
    </div>
  );
}

// The slug follows the title until it is edited by hand
function TitleSlug({ title: t0, slug: s0 }: { title: string; slug: string }) {
  const [title, setTitle] = useState(t0);
  const [slug, setSlug] = useState(s0);
  const [follow, setFollow] = useState(s0 === slugify(t0));
  return (
    <>
      <Field label="Title">{(id) => <Input id={id} name="title" value={title} required onChange={(e) => { setTitle(e.target.value); if (follow) setSlug(slugify(e.target.value)); }} />}</Field>
      <Field label={`URL slug ${follow ? "(follows the title)" : "(edited by hand)"}`}>
        {(id) => (
          <span className="flex items-center gap-1">
            <span className="mono text-sm text-dim">/work/</span>
            <Input id={id} name="slug" value={slug} required onChange={(e) => { setSlug(e.target.value); setFollow(false); }} onBlur={() => setSlug(slugify(slug))} />
          </span>
        )}
      </Field>
    </>
  );
}

// Images and short muted loops: upload many, alt text each, drag to order. The form carries one JSON field.
function MediaList({ initial, enabled }: { initial: Media[]; enabled: boolean }) {
  const [items, setItems] = useState(initial);
  const [msg, setMsg] = useState("");
  async function onPick(files: File[]) {
    setMsg(`Uploading ${files.length}…`);
    for (const file of files) {
      const res = await putFile("media", file);
      if ("error" in res) return setMsg(`${file.name}: ${res.error}`);
      setItems((s) => [...s, { key: res.key, alt: "", kind: file.type.startsWith("video/") ? "video" : "image" }]);
    }
    setMsg("Uploaded. Save to keep them.");
  }
  return (
    <>
      <p className={`${hint} -mt-1`}>Images under 10 MB; mp4 or webm loops under 25 MB (played muted). Shown on the case study in this order. {items.length > 1 && HELP}</p>
      <input type="hidden" name="media" value={JSON.stringify(items)} />
      {items.length > 0 && (
        <Sortable ids={items.map((m) => m.key)} onMove={(a, b) => setItems((s) => reorder(s, a, b))}>
          {items.map((m, i) => (
            <SortItem key={m.key} id={m.key} grip label={m.alt || `media ${i + 1}`} className="flex items-center gap-2 border-2 border-ink bg-bg2 p-1.5 pl-0">
              <Preview k={m.key} className="w-16 sm:w-24" />
              <Input value={m.alt} onChange={(e) => setItems((all) => all.map((x, k) => (k === i ? { ...x, alt: e.target.value } : x)))} placeholder="Describe it (alt text)" aria-label="Alt text" className="grow" />
              <button type="button" onClick={() => setItems((s) => s.filter((_, k) => k !== i))} aria-label="Remove" className="mono grid h-10 w-9 shrink-0 place-items-center text-xs">✕</button>
            </SortItem>
          ))}
        </Sortable>
      )}
      <div className="flex items-center gap-3 flex-wrap">
        <FileButton accept={MEDIA} multiple onPick={onPick} disabled={!enabled}>Add media</FileButton>
        <p className="mono text-xs text-dim" aria-live="polite">{enabled ? msg : "Set the R2 keys in .env to upload."}</p>
      </div>
    </>
  );
}

// a heading still at its default follows the kind
const kindName = (k: string) => SECTION_KINDS.find(([x]) => x === k)?.[1] ?? "";
type Row = Sec & { uid: string };
let uids = 0;
const withUid = (s: Sec): Row => ({ ...s, uid: `s${uids++}` });

// Case sections: compact rows to drag into order; a row opens its editor in a modal.
// Any of the six kinds, a kind can repeat; heading, text, optional media.
function Sections({ initial, enabled }: { initial: Sec[]; enabled: boolean }) {
  const [list, setList] = useState(() => initial.map(withUid));
  const [editing, setEditing] = useState<string | null>(null);
  const set = (uid: string, patch: Partial<Sec>) => setList((all) => all.map((s) => (s.uid === uid ? { ...s, ...patch } : s)));
  function add() {
    const row = withUid({ kind: "problem", heading: "Problem", body: "" });
    setList((l) => [...l, row]);
    setEditing(row.uid);
  }
  const open = list.find((s) => s.uid === editing);
  return (
    <div className="grid gap-3">
      <span className="lbl">Written sections · {list.length}</span>
      {list.length > 1 && <p className={`${hint} -mt-2`}>{HELP}</p>}
      <input type="hidden" name="sections" value={JSON.stringify(list, (k, v) => (k === "uid" ? undefined : v))} />
      {list.length > 0 && (
        <Sortable ids={list.map((s) => s.uid)} onMove={(a, b) => setList((l) => reorder(l, a, b))}>
          {list.map((s) => (
            <SortItem key={s.uid} id={s.uid} grip label={s.heading || kindName(s.kind)} className="flex items-center gap-2 border-2 border-ink bg-bg2 pr-1">
              <button type="button" onClick={() => setEditing(s.uid)} className="flex min-w-0 flex-1 flex-col items-start py-1.5 text-left">
                <span className="lbl">{kindName(s.kind)}{s.mediaKey && " · media"}</span>
                <span className="w-full truncate text-sm">{s.heading || "(no heading)"}{!s.body.trim() && <span className="text-bad"> · no text</span>}</span>
              </button>
              <button type="button" onClick={() => setEditing(s.uid)} className="bt sm">Edit</button>
              <button type="button" onClick={() => setList((l) => l.filter((x) => x.uid !== s.uid))} aria-label={`Remove ${s.heading}`} className="mono grid h-10 w-9 place-items-center text-xs">✕</button>
            </SortItem>
          ))}
        </Sortable>
      )}
      <button type="button" onClick={add} className="bt sm w-fit">Add section</button>
      <Dialog open={!!open} onOpenChange={(o) => !o && setEditing(null)}>
        {open && (
          <DialogContent title={`Section: ${kindName(open.kind)}`}>
            <SectionEditor s={open} set={(p) => set(open.uid, p)} enabled={enabled} />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

// edits one section in place; the list and the hidden field update as you type
function SectionEditor({ s, set, enabled }: { s: Sec; set: (p: Partial<Sec>) => void; enabled: boolean }) {
  const [msg, setMsg] = useState("");
  async function upload([file]: File[]) {
    if (!file) return;
    setMsg("Uploading…");
    const res = await putFile("media", file);
    if ("error" in res) return setMsg(res.error);
    set({ mediaKey: res.key });
    setMsg("Uploaded. Save the project to keep it.");
  }
  return (
    <div className="grid gap-3">
      <Pick label="Kind" options={SECTION_KINDS} value={s.kind} onChange={(k) => set({ kind: k, ...((!s.heading || s.heading === kindName(s.kind)) && { heading: kindName(k) }) })} />
      <Field label="Heading">{(id) => <Input id={id} value={s.heading} onChange={(e) => set({ heading: e.target.value })} />}</Field>
      <Field label="Text (blank line between paragraphs)">{(id) => <Textarea id={id} value={s.body} rows={8} onChange={(e) => set({ body: e.target.value })} />}</Field>
      <div className="flex flex-wrap items-center gap-3">
        {s.mediaKey && <Preview k={s.mediaKey} className="w-28" />}
        <FileButton accept={MEDIA} onPick={upload} disabled={!enabled}>{s.mediaKey ? "Replace media" : "Add media"}</FileButton>
        {s.mediaKey && <button type="button" onClick={() => set({ mediaKey: undefined, mediaAlt: undefined })} className="mono text-xs text-dim underline">Remove media</button>}
      </div>
      {s.mediaKey && <Field label="Media alt text">{(id) => <Input id={id} value={s.mediaAlt ?? ""} onChange={(e) => set({ mediaAlt: e.target.value })} />}</Field>}
      <p className="mono text-xs text-dim" aria-live="polite">{enabled ? msg : "Set the R2 keys in .env to upload media."}</p>
      <DialogClose className="bt go w-fit">Done</DialogClose>
    </div>
  );
}
