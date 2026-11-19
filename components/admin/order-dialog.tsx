"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Preview } from "@/components/admin/fields";
import { HELP, SortItem, Sortable, reorder } from "@/components/admin/sortable";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { setFeatured, setOrder } from "@/lib/actions/projects";

export type ListItem = { id: string; title: string; live: boolean; cover: string };

// A dialog with a drag list inside; Save sends the ids top to bottom
function ListDialog({ button, title, disabled, initial, save, pick }: { button: string; title: string; disabled?: boolean; initial: ListItem[]; save: (ids: string[]) => Promise<{ ok: true } | { error: string }>; pick?: { from: ListItem[]; max: number } }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [list, setList] = useState(initial);
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  function onOpen(o: boolean) {
    if (o) { setList(initial); setMsg(""); }
    setOpen(o);
  }
  async function onSave() {
    setSaving(true);
    const res = await save(list.map((x) => x.id));
    setSaving(false);
    if ("error" in res) return setMsg(res.error);
    setOpen(false);
    router.refresh();
  }
  const rest = pick?.from.filter((p) => !list.some((x) => x.id === p.id)) ?? [];
  const full = !!pick && list.length >= pick.max;

  return (
    <Dialog open={open} onOpenChange={onOpen}>
      <DialogTrigger disabled={disabled} className="bt sm">{button}</DialogTrigger>
      <DialogContent title={title}>
        <div className="grid gap-4">
          <p className="text-xs text-dim">{HELP}</p>
          {list.length === 0 && <p className="mono text-xs text-dim">Empty.</p>}
          <Sortable ids={list.map((x) => x.id)} onMove={(a, b) => setList((l) => reorder(l, a, b))}>
            {list.map((item, i) => (
              <SortItem key={item.id} id={item.id} label={item.title} className="flex items-center gap-2 border-2 border-ink bg-bg2 select-none">
                <div className="flex min-w-0 flex-1 items-center gap-3 p-1.5">
                  <span className="mono w-6 text-right text-xs text-dim">{String(i + 1).padStart(2, "0")}</span>
                  {item.cover ? <Preview k={item.cover} className="w-14" /> : <span className="aspect-video w-14 shrink-0 border-2 border-dashed border-dim" />}
                  <span className="flex-1 truncate text-sm">{item.title}</span>
                  {!pick && <span className="mono text-[11px] text-dim">{item.live ? "LIVE" : "DRAFT"}</span>}
                </div>
                {pick && <button type="button" onClick={() => setList((l) => l.filter((x) => x.id !== item.id))} aria-label={`Remove ${item.title}`} className="mono grid h-10 w-10 place-items-center text-xs">✕</button>}
              </SortItem>
            ))}
          </Sortable>
          {pick && (
            <div className="grid gap-1">
              <span className="lbl">Add a published project {full && `(full: ${pick.max} max)`}</span>
              <ul className="flex flex-wrap gap-2">{rest.map((p) => <li key={p.id}><button type="button" disabled={full} onClick={() => setList((l) => [...l, p])} className="chip border-dashed disabled:opacity-40">+ {p.title}</button></li>)}</ul>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={onSave} disabled={saving} className="bt go">{saving ? "Saving…" : "Save"}</button>
            <DialogClose className="mono text-xs text-dim">Cancel</DialogClose>
            {msg && <p className="mono text-xs text-bad" role="alert">{msg}</p>}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function OrderDialog({ items }: { items: ListItem[] }) {
  return <ListDialog button="Set order" title="Project order (Work page and prev / next)" disabled={items.length < 2} initial={items} save={setOrder} />;
}

// featured = the hero line and the output strip, slots 1–4 from the top
export function FeaturedDialog({ featured, published }: { featured: ListItem[]; published: ListItem[] }) {
  return <ListDialog button="Featured" title="Featured: hero line and output strip, up to 4" initial={featured} save={setFeatured} pick={{ from: published, max: 4 }} />;
}
