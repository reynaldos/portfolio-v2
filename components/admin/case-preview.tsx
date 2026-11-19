"use client";

import { useState } from "react";
import { Preview } from "@/components/admin/fields";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { SECTION_KINDS } from "@/lib/admin-schemas";

type Sec = { kind: string; heading: string; body: string; mediaKey?: string; mediaAlt?: string };
type Media = { key: string; alt: string };

const lines = (v: FormDataEntryValue | null) => String(v ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
const json = <T,>(v: FormDataEntryValue | null): T[] => { try { return JSON.parse(String(v || "[]")); } catch { return []; } };
const paras = (t: string) => t.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);

// The case study as the form holds it now, saved or not. A plain stand-in until the real page (Phase 7) takes over.
export function CasePreview({ form }: { form: React.RefObject<HTMLFormElement | null> }) {
  const [data, setData] = useState<FormData | null>(null);
  const g = (k: string) => String(data?.get(k) ?? "").trim();
  const stack = lines(data?.get("stack") ?? null);
  const proof = lines(data?.get("proof") ?? null);
  const sections = json<Sec>(data?.get("sections") ?? null);
  const media = json<Media>(data?.get("media") ?? null);
  const years = [g("yearStart"), g("yearEnd") || (g("yearStart") && "now")].filter(Boolean).join("–");
  const meta = [g("type"), g("role"), g("company"), years].filter(Boolean);
  const layers = [["10 IDEA", g("summary")], ["20 DESIGN", g("designNote")], ["30 BUILD", stack.join(" · ")], ["40 TEST", g("testNote")], ["50 SHIP", g("liveUrl") && `${g("linkStatus").toUpperCase()} · ${g("liveUrl")}`]].filter(([, t]) => t);
  const kind = (k: string) => SECTION_KINDS.find(([x]) => x === k)?.[1] ?? k;

  return (
    <>
      <button type="button" onClick={() => form.current && setData(new FormData(form.current))} className="bt">Preview</button>
      <Dialog open={!!data} onOpenChange={(o) => !o && setData(null)}>
        <DialogContent title="Case study preview · from the form, not saved" className="w-[min(960px,calc(100%-32px))]">
          <article className="grid gap-6">
            {g("coverKey") ? <Preview k={g("coverKey")} alt={g("coverAlt")} className="w-full" /> : <div className="cv-open aspect-video border-2 border-ink" />}
            <header className="grid gap-2">
              <h1 className="h1">{g("title")}</h1>
              {g("subtitle") && <p className="text-lg">{g("subtitle")}</p>}
              {meta.length > 0 && <p className="lbl">{meta.join(" · ")}</p>}
              {stack.length > 0 && <ul className="flex flex-wrap gap-2">{stack.map((s) => <li key={s} className="chip">{s}</li>)}</ul>}
              {(g("liveUrl") || g("repoUrl")) && (
                <p className="mono flex flex-wrap gap-4 text-xs">
                  {g("liveUrl") && <a href={g("liveUrl")} target="_blank" rel="noopener">VISIT ↗</a>}
                  {g("repoUrl") && <a href={g("repoUrl")} target="_blank" rel="noopener">REPO ↗</a>}
                </p>
              )}
            </header>
            {layers.length > 0 && (
              <dl className="grid gap-px border-2 border-ink bg-ink sm:grid-cols-2">
                {layers.map(([k, t]) => <div key={k} className="grid gap-1 bg-fill p-3"><dt className="lbl">{k}</dt><dd className="text-sm break-words">{t}</dd></div>)}
              </dl>
            )}
            {proof.length > 0 && <ul className="grid gap-1">{proof.map((p) => <li key={p} className="warn w-fit">{p}</li>)}</ul>}
            {sections.map((s, i) => (
              <section key={i} className="grid gap-2">
                <p className="lbl">{kind(s.kind)}</p>
                <h2 className="h2">{s.heading}</h2>
                {paras(s.body).map((p, j) => <p key={j} className="max-w-prose">{p}</p>)}
                {s.mediaKey && <Preview k={s.mediaKey} alt={s.mediaAlt} className="w-full" />}
              </section>
            ))}
            {media.length > 0 && <div className="grid gap-3 sm:grid-cols-2">{media.map((m) => <Preview key={m.key} k={m.key} alt={m.alt} className="w-full" />)}</div>}
          </article>
        </DialogContent>
      </Dialog>
    </>
  );
}
