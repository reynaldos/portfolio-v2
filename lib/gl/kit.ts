import type { WebGLRenderer } from "three";

// One WebGL canvas for the 3D views, made here (not by React). three.js loads on first use; every caller keeps a 2D path.

export type Kit = { gl: WebGLRenderer; canvas: HTMLCanvasElement };

let ok: boolean | null = null;
// three.js needs WebGL 2; the test context is given back at once
export function hasGl() {
  if (ok == null)
    try {
      const c = document.createElement("canvas").getContext("webgl2");
      ok = !!c;
      c?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      ok = false;
    }
  return ok;
}

let kit: Promise<Kit | null> | null = null;
export function ensureGl(): Promise<Kit | null> {
  if (!hasGl()) return Promise.resolve(null);
  return (kit ??= import("three").then(
    ({ WebGLRenderer }) => {
      const canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      try {
        const gl = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
        gl.setPixelRatio(Math.min(2, devicePixelRatio || 1));
        return { gl, canvas };
      } catch {
        ok = false;
        return null;
      }
    },
    // a failed chunk load can be tried again later
    () => ((kit = null), null),
  ));
}

// a view token, read again after each view change
export const cssVar = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
