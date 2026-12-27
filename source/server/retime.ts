/**
 * Retiming keeps an element's own keyframes and changes only how they play, which is what
 * "make the hero slower" usually means. Overrides replace the keyframes with a preset;
 * retimes are the lighter touch, written as `animation-*` longhands so the page's animation names stay.
 */
export interface Retime {
  duration?: number;
  delay?: number;
  easing?: string;
  /** A count, or 'infinite'. */
  iterations?: number | 'infinite';
  direction?: 'normal' | 'reverse' | 'alternate' | 'alternate-reverse';
}

const declarations = (r: Retime) =>
  (
    [
      ['animation-duration', r.duration === undefined ? undefined : `${r.duration}ms`],
      ['animation-delay', r.delay === undefined ? undefined : `${r.delay}ms`],
      ['animation-timing-function', r.easing],
      ['animation-iteration-count', r.iterations === undefined ? undefined : String(r.iterations)],
      ['animation-direction', r.direction]
    ] satisfies [string, string | undefined][]
  ).filter((d): d is [string, string] => d[1] !== undefined);

/** How the page itself moves for visitors who ask for less motion is up to the page. */
export const unlessCalm = (css: string) => css && `@media (prefers-reduced-motion: no-preference) {\n${css}\n}`;

/** Rules for the live page and the standalone file: one per tagged element, `!important` like the overrides. */
export function retimeCss(retimes: Record<string, Retime>) {
  return Object.entries(retimes)
    .map(([id, r]) => {
      const d = declarations(r);

      return d.length ? `[data-studio-id="${id}"]{${d.map(([p, v]) => `${p}:${v} !important`).join(';')}}` : '';
    })
    .filter(Boolean)
    .join('\n');
}

/**
 * Rules for the CSS export, with readable selectors. The page's own rule is there by
 * definition, and often more specific than those.
 */
export function exportRetimeCss(retimes: Record<string, Retime>, selectorOf: (id: string) => string) {
  const rules = Object.entries(retimes).flatMap(([id, r]) => {
    const d = declarations(r);

    return d.length
      ? [`  ${selectorOf(id)} {\n${d.map(([p, v]) => `    ${p}: ${v} !important;`).join('\n')}\n  }`]
      : [];
  });

  return unlessCalm(rules.join('\n\n'));
}
