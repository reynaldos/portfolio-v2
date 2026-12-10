"use client";

import * as React from "react";
import { cn } from "cn";
import { Dialog as DialogPrimitive } from "radix-ui";

function Dialog(props: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogTrigger(props: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogClose(props: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

// A part on the overlay: a header bar with the title and a close button, then the body. Scrolls inside on a short screen.
// overlayClassName restyles the ground behind it; decor holds trim drawn on the part itself, outside the scrolling body.
function DialogContent({ className, overlayClassName, decor, title, children, ...props }: React.ComponentProps<typeof DialogPrimitive.Content> & { title: React.ReactNode; overlayClassName?: string; decor?: React.ReactNode }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className={cn("fixed inset-0 z-50", overlayClassName ?? "bg-black/60")} />
      <DialogPrimitive.Content data-slot="dialog-content" aria-describedby={undefined} className={cn("pt flat fixed top-1/2 left-1/2 z-50 flex max-h-[88dvh] w-[min(640px,calc(100%-32px))] -translate-x-1/2 -translate-y-1/2 flex-col outline-none", className)} {...props}>
        {decor}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b-2 border-ink py-1 pr-1 pl-4">
          <DialogPrimitive.Title data-slot="dialog-title" className="lbl">{title}</DialogPrimitive.Title>
          <DialogPrimitive.Close aria-label="Close" className="grid h-11 w-11 place-items-center">✕</DialogPrimitive.Close>
        </div>
        <div className="min-h-0 overflow-y-auto p-4">{children}</div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export { Dialog, DialogClose, DialogContent, DialogTrigger };
