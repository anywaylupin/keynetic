import { elementOf } from '../../engine/index.ts';
import type { Seen } from '../checks.ts';

/** How much of an element a clip-path leaves, from 0 to 1. */
export function left(clip: string, width: number, height: number) {
  const sides = /^inset\(([^)]*?)(?: round [^)]*)?\)/.exec(clip)?.[1].trim().split(/\s+/);

  if (!sides) return /^(circle|ellipse)\(0/.test(clip) ? 0 : 1;

  const [t, r = t, b = t, l = r] = sides;

  // What sticks out over the edge doesn't show more of it.
  const share = (side: string, whole: number) =>
    Math.max(0, Number.parseFloat(side) / (side.endsWith('%') ? 100 : whole) || 0);

  return Math.max(0, 1 - share(t, height) - share(b, height)) * Math.max(0, 1 - share(l, width) - share(r, width));
}

let pen: OffscreenCanvasRenderingContext2D | null | undefined;

/** A colour's red, green, blue and alpha from 0 to 255, in whatever way CSS has it. */
function rgba(colour: string) {
  pen ??= new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });
  if (!pen) return [0, 0, 0, 0];
  pen.clearRect(0, 0, 1, 1);
  pen.fillStyle = colour;
  pen.fillRect(0, 0, 1, 1);
  return [...pen.getImageData(0, 0, 1, 1).data];
}

const luminance = (colour: string) => {
  const [r, g, b] = rgba(colour).map((v) => (v <= 10 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** The contrast that words have (1 to 21, as WCAG counts it) without any picture that lies behind them. */
export function alone(el: Element) {
  let behind = '#fff';

  for (let e: Element | null = el; e; e = e.parentElement) {
    const { backgroundColor, backgroundImage } = getComputedStyle(e);

    // It has something of its own to stand on.
    if (backgroundImage !== 'none') return 21;
    if (rgba(backgroundColor)[3] < 128) continue;
    behind = backgroundColor;
    break;
  }

  const [a, b] = [luminance(getComputedStyle(el).color), luminance(behind)];

  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const PLACES = ['translate', 'scale', 'rotate', 'transform', 'filter', 'clip-path'];

/** How well some layers can be seen right now, with everything around them that hides or moves them. */
export const look = (ids: string[]): Record<string, Seen> =>
  Object.fromEntries(
    ids.flatMap((id) => {
      const el = elementOf(document, id);

      if (!el) return [];

      const seen = { opacity: 1, blur: 0, shown: 1 };

      for (let e: Element | null = el; e; e = e.parentElement) {
        const { opacity, filter, clipPath } = getComputedStyle(e);

        const { width, height } = e.getBoundingClientRect();

        seen.opacity *= Number(opacity);
        seen.blur = Math.max(seen.blur, Number(/blur\(([\d.]+)px\)/.exec(filter)?.[1] ?? 0));
        seen.shown = Math.min(seen.shown, left(clipPath, width, height));
      }

      const r = el.getBoundingClientRect();

      const own = PLACES.filter((p) => getComputedStyle(el).getPropertyValue(p) !== 'none');

      return [[id, { ...seen, box: [r.left, r.top, r.width, r.height], alone: alone(el), own }]];
    })
  );
