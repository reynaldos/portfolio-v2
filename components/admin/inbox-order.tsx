"use client";

import { useState } from "react";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { deleteOrder, markRead, setInboxStatus } from "@/lib/actions/inbox";

export type InboxRow = { id: string; no: number; when: string; name: string; email: string; jobType: string; idea: string | null; message: string; emailSent: boolean; status: "new" | "read" | "archived" };

// One work order: the summary line opens it, and the first open marks it Read
export function InboxOrder({ o }: { o: InboxRow }) {
  const [fresh, setFresh] = useState(o.status === "new");
  const wo = `WO-${o.no}`;
  const archived = o.status === "archived";
  function onToggle(e: React.SyntheticEvent<HTMLDetailsElement>) {
    if (!e.currentTarget.open || !fresh) return;
    setFresh(false);
    void markRead(o.id);
  }
  return (
    <li>
      <details onToggle={onToggle} className="border-2 border-ink bg-bg2">
        <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 [&::-webkit-details-marker]:hidden">
          <span className="mono text-xs font-bold">{wo}</span>
          {fresh && <span className="mono text-[11px] text-spot">NEW</span>}
          <span className="min-w-0 flex-1 truncate text-sm">{o.name}</span>
          <span className="mono text-[11px]">{o.jobType}</span>
          {!o.emailSent && <span className="mono text-[11px] text-bad">EMAIL NOT SENT</span>}
          <span className="mono text-[11px] text-dim">{o.when}</span>
        </summary>
        <div className="grid gap-3 border-t-2 border-ink p-3">
          <a href={`mailto:${o.email}`} className="mono text-xs break-all">{o.email}</a>
          {o.idea && <p className="text-sm"><span className="lbl">Idea on file · </span>{o.idea}</p>}
          <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{o.message}</p>
          <div className="flex flex-wrap items-center gap-2">
            <a href={`mailto:${o.email}?subject=${encodeURIComponent(`Re: ${wo}`)}`} className="bt sm go">Reply</a>
            <form action={setInboxStatus.bind(null, o.id, archived ? "read" : "archived")}>
              <button type="submit" className="bt sm">{archived ? "Unarchive" : "Archive"}</button>
            </form>
            <Dialog>
              <DialogTrigger className="bt sm">Delete</DialogTrigger>
              <DialogContent title={`Delete ${wo}?`}>
                <div className="grid gap-4">
                  <p className="text-sm">The order from {o.name} is gone for good. This cannot be undone.</p>
                  <div className="flex items-center gap-4">
                    <form action={deleteOrder.bind(null, o.id)}><button type="submit" className="bt go">Delete</button></form>
                    <DialogClose className="mono text-xs text-dim">Cancel</DialogClose>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </details>
    </li>
  );
}
