"use client";

import { useActionState, useState } from "react";
import { Area, Chips, Field, FileButton, FolderTabs, hint, IMG, Preview, putFile, Status, Text, Upload, type Values } from "@/components/admin/fields";
import { HELP, SortItem, Sortable, reorder } from "@/components/admin/sortable";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { saveProfile, type SaveResult } from "@/lib/actions/profile";
import type { Xp } from "@/lib/admin-schemas";

type Proj = { slug: string; title: string };
type Props = { values: Values; skills: string[]; bank: string[]; uploads: boolean; experience: Xp[]; projects: Proj[] };

export function ProfileForm({ values, skills, bank, uploads, experience, projects }: Props) {
  const [state, action, pending] = useActionState<SaveResult, FormData>(saveProfile, undefined);
  return (
    <form action={action} className="grid gap-6 max-w-2xl">
      <FolderTabs
        label="Profile section"
        tabs={[
          { title: "Hero", body: (
            <>
              <Text name="name" label="Name" v={values} required />
              <Text name="role" label="Role line (hero)" v={values} required />
              <Text name="intro" label="Intro (hero line under the name)" v={values} required />
              <Text name="availability" label="Availability" v={values} required />
            </>
          ) },
          { title: "About", body: (
            <>
              <div className="grid sm:grid-cols-2 gap-3">
                <Text name="location" label="Location" v={values} required />
                <Text name="timezone" label="Time zone (IANA)" v={values} required />
              </div>
              <Text name="education" label="Education" v={values} required />
              <Area name="bio" label="Bio, About page (blank line between paragraphs)" v={values} rows={8} />
              <Area name="bioShort" label="Short bio (meta description, llms.txt)" v={values} rows={3} />
              <Area name="taglines" label="Taglines, one per line, in order (About warning labels)" v={values} rows={8} />
              <Chips name="skills" label="Skills (tech chips and About gauges)" initial={skills} bank={bank} max={8} note="Picked from the stack of your projects, so every chip lights up work. Order = display order." />
            </>
          ) },
          { title: "Experience", body: <Experience initial={experience} projects={projects} enabled={uploads} /> },
          { title: "Files", body: (
            <>
              <Upload name="portraitKey" kind="portrait" label="Portrait" hint="JPG, PNG or WebP under 10 MB." accept={IMG} initial={values.portraitKey} enabled={uploads} />
              <Text name="portraitAlt" label="Portrait alt text" v={values} />
              <Upload name="resumeKey" kind="resume" label="Résumé (PDF)" hint="One PDF under 10 MB." accept="application/pdf" initial={values.resumeKey} enabled={uploads} />
            </>
          ) },
          { title: "Contact", body: (
            <>
              <div className="grid sm:grid-cols-2 gap-3">
                <Text name="email" label="Email" v={values} type="email" required />
                <Text name="phone" label="Phone (stored, not shown)" v={values} type="tel" />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <Text name="githubUrl" label="GitHub URL" v={values} type="url" />
                <Text name="linkedinUrl" label="LinkedIn URL" v={values} type="url" />
                <Text name="xUrl" label="X URL" v={values} type="url" />
                <Text name="instagramUrl" label="Instagram URL" v={values} type="url" />
              </div>
            </>
          ) },
        ]}
      />
      <div className="flex items-center gap-4 flex-wrap">
        <button type="submit" disabled={pending} className="bt go">{pending ? "Saving…" : "Save"}</button>
        <Status state={state} />
      </div>
    </form>
  );
}

type Row = Xp & { uid: string };
let uids = 0;
const withUid = (x: Xp): Row => ({ ...x, uid: `x${uids++}` });

// The jobs on the About page: compact rows to drag into order; a row opens its editor in a modal. The form carries one JSON field.
function Experience({ initial, projects, enabled }: { initial: Xp[]; projects: Proj[]; enabled: boolean }) {
  const [list, setList] = useState(() => initial.map(withUid));
  const [editing, setEditing] = useState<string | null>(null);
  const set = (uid: string, patch: Partial<Xp>) => setList((all) => all.map((x) => (x.uid === uid ? { ...x, ...patch } : x)));
  function add() {
    const row = withUid({ company: "", role: "", dates: "", url: "", points: "", projects: [] });
    setList((l) => [...l, row]);
    setEditing(row.uid);
  }
  const open = list.find((x) => x.uid === editing);
  return (
    <div className="grid gap-3">
      <span className="lbl">Experience · {list.length}</span>
      <p className={`${hint} -mt-2`}>Shown on the About page in this order, newest first. {list.length > 1 && HELP}</p>
      <input type="hidden" name="experience" value={JSON.stringify(list, (k, v) => (k === "uid" ? undefined : v))} />
      {list.length > 0 && (
        <Sortable ids={list.map((x) => x.uid)} onMove={(a, b) => setList((l) => reorder(l, a, b))}>
          {list.map((x) => (
            <SortItem key={x.uid} id={x.uid} grip label={x.company || "new row"} className="flex items-center gap-2 border-2 border-ink bg-bg2 pr-1">
              <button type="button" onClick={() => setEditing(x.uid)} className="flex min-w-0 flex-1 flex-col items-start py-1.5 text-left">
                <span className="lbl">{x.dates || "no dates"}{x.projects.length > 0 && ` · ${x.projects.length} projects`}</span>
                <span className="w-full truncate text-sm">{x.company || "(no company)"}{x.role && ` / ${x.role}`}</span>
              </button>
              <button type="button" onClick={() => setEditing(x.uid)} className="bt sm">Edit</button>
              <button type="button" onClick={() => setList((l) => l.filter((y) => y.uid !== x.uid))} aria-label={`Remove ${x.company}`} className="mono grid h-10 w-9 place-items-center text-xs">✕</button>
            </SortItem>
          ))}
        </Sortable>
      )}
      <button type="button" onClick={add} className="bt sm w-fit">Add experience</button>
      <Dialog open={!!open} onOpenChange={(o) => !o && setEditing(null)}>
        {open && (
          <DialogContent title={`Experience: ${open.company || "new row"}`}>
            <ExperienceEditor x={open} set={(p) => set(open.uid, p)} projects={projects} enabled={enabled} />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

// edits one job in place; the list and the hidden field update as you type
function ExperienceEditor({ x, set, projects, enabled }: { x: Xp; set: (p: Partial<Xp>) => void; projects: Proj[]; enabled: boolean }) {
  const [msg, setMsg] = useState("");
  async function upload([file]: File[]) {
    if (!file) return;
    setMsg("Uploading…");
    const res = await putFile("logo", file);
    if ("error" in res) return setMsg(res.error);
    set({ logoKey: res.key });
    setMsg("Uploaded. Save the profile to keep it.");
  }
  const toggle = (slug: string) => set({ projects: x.projects.includes(slug) ? x.projects.filter((s) => s !== slug) : [...x.projects, slug] });
  return (
    <div className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Company or kind of work">{(id) => <Input id={id} value={x.company} placeholder="AppVault · Freelance" onChange={(e) => set({ company: e.target.value })} />}</Field>
        <Field label="Role">{(id) => <Input id={id} value={x.role} placeholder="Senior Software Engineer" onChange={(e) => set({ role: e.target.value })} />}</Field>
        <Field label="Dates">{(id) => <Input id={id} value={x.dates} placeholder="2025 – now" onChange={(e) => set({ dates: e.target.value })} />}</Field>
        <Field label="Link (optional)">{(id) => <Input id={id} type="url" value={x.url} placeholder="https://" onChange={(e) => set({ url: e.target.value })} />}</Field>
      </div>
      <Field label="What you did, one short line each (1 to 3 lines)">{(id) => <Textarea id={id} value={x.points} rows={4} onChange={(e) => set({ points: e.target.value })} />}</Field>
      {projects.length > 0 && (
        <div className="grid gap-2">
          <span className="lbl">Projects built here</span>
          <p className={`${hint} -mt-1`}>The About page links these under the row. Only published projects show.</p>
          <div className="flex flex-wrap gap-2">
            {projects.map((p) => (
              <button key={p.slug} type="button" className="chip" aria-pressed={x.projects.includes(p.slug)} onClick={() => toggle(p.slug)}>{p.title}</button>
            ))}
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {x.logoKey && <Preview k={x.logoKey} className="w-16" />}
        <FileButton accept={IMG} onPick={upload} disabled={!enabled}>{x.logoKey ? "Replace logo" : "Add logo (optional)"}</FileButton>
        {x.logoKey && <button type="button" onClick={() => set({ logoKey: undefined })} className="mono text-xs text-dim underline">Remove logo</button>}
      </div>
      <p className="mono text-xs text-dim" aria-live="polite">{enabled ? msg : "Set the R2 keys in .env to upload a logo. Without a logo, the row shows the first letter."}</p>
      <DialogClose className="bt go w-fit">Done</DialogClose>
    </div>
  );
}
