export interface Place {
  x: number;
  y: number;
}

export interface Size {
  w: number;
  h: number;
}

export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** How far along something is that goes on from one point of the whole to another. */
export const share = (at: number, from: number, to: number) => clamp((at - from) / (to - from), 0, 1);

export const smooth = (t: number) => t * t * (3 - 2 * t);

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
