"use client";

import { closestCenter, DndContext, KeyboardSensor, PointerSensor, TouchSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useId } from "react";
import { cn } from "cn";

export const HELP = "Drag to reorder. Keyboard: Tab to it, Space to pick up, arrows to move, Space to drop.";

// moves one item to another index
export const reorder = <T,>(list: T[], from: number, to: number) => { const n = [...list]; n.splice(to, 0, ...n.splice(from, 1)); return n; };

// Drag to reorder: a vertical list, or wrapping chips. Children are SortItems with the same ids, in order.
export function Sortable({ ids, onMove, wrap, children }: { ids: string[]; onMove: (from: number, to: number) => void; wrap?: boolean; children: React.ReactNode }) {
  // a stable id: dnd-kit's own counter differs between the server and the browser
  const id = useId();
  // touch waits a moment, so a swipe still scrolls the page on a phone
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  function onDragEnd({ active, over }: DragEndEvent) {
    if (over && active.id !== over.id) onMove(ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
  }
  return (
    <DndContext id={id} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={ids} strategy={wrap ? rectSortingStrategy : verticalListSortingStrategy}>
        <ol className={wrap ? "flex flex-wrap gap-2" : "grid grid-cols-[minmax(0,1fr)] gap-1"}>{children}</ol>
      </SortableContext>
    </DndContext>
  );
}

// One sortable item. With grip, only the ⠿ handle drags (for rows that hold inputs); without it, the whole item does.
export function SortItem({ id, grip, label, className, children }: { id: string; grip?: boolean; label: string; className?: string; children: React.ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const drag = { ...attributes, ...listeners, "aria-label": `Drag ${label}`, "aria-roledescription": "sortable" };
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} {...(grip ? {} : drag)} className={cn(isDragging && "relative z-10 opacity-80", !grip && "cursor-grab touch-manipulation active:cursor-grabbing", className)}>
      {grip && <button type="button" {...drag} className="grid h-10 w-7 shrink-0 cursor-grab touch-none place-items-center text-dim active:cursor-grabbing">⠿</button>}
      {children}
    </li>
  );
}
