"use client";

import { useLayoutEffect, useRef } from "react";

// a fixed-size drawing that scales down to the width of its wrapper, never up
export function useFit<T extends HTMLElement = HTMLDivElement>(w: number, h: number) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const box = ref.current!;
    const d = box.firstElementChild as HTMLElement;
    const f = () => {
      const k = Math.min(1, (box.clientWidth || w) / w);
      d.style.transform = `scale(${k})`;
      box.style.height = `${Math.ceil(h * k)}px`;
    };
    f();
    const ro = new ResizeObserver(f);
    ro.observe(box);
    return () => ro.disconnect();
  }, [w, h]);
  return ref;
}
