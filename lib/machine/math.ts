// Small math for the machine. sg = 0..1 progress of x between a and b.
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const sg = (x: number, a: number, b: number) => clamp((x - a) / (b - a), 0, 1);
export const ez = (x: number) => x * x * (3 - 2 * x);
export const tri = (x: number) => 1 - Math.abs(2 * x - 1);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
// ease in-out cubic, and ease out cubic
export const mv = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const eo = (t: number) => 1 - Math.pow(1 - t, 3);
export const TAU = Math.PI * 2;
export const R2D = 180 / Math.PI;
