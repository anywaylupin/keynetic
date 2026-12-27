import { PRESETS } from './presets.ts';

/** A keyframe of one property. */
export interface Key {
  /** How far through the animation it sits, 0 to 1. */
  at: number;
  /** Empty stands for the element's own value, as in CSS when a stop leaves a property out. */
  value: string;
  /** The speed on the way to the next one, where it isn't the animation's own. */
  easing?: string;
}

/** Keyframes by CSS property, in order. A property holds its first value before them and its last one after. */
export type Keys = Record<string, Key[]>;

const EDGE: Record<string, number> = { from: 0, to: 1 };

/** The inside of an `@keyframes` block, by property. */
export function parseKeys(css: string): Keys {
  const keys: Keys = {};

  for (const [, stops, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const { 'animation-timing-function': easing, ...rules } = Object.fromEntries(
      body.split(';').map((rule) => rule.split(/:(.*)/s).map((x) => x.trim()))
    );

    for (const stop of stops.split(',')) {
      const at = EDGE[stop.trim()] ?? Number.parseFloat(stop) / 100;

      for (const [property, value] of Object.entries(rules))
        if (value) keys[property] = [...(keys[property] ?? []), { at, value, ...(easing && { easing }) }];
    }
  }
  for (const list of Object.values(keys)) list.sort((a, b) => a.at - b.at);
  return keys;
}

const PRESET_KEYS = Object.fromEntries(Object.entries(PRESETS).map(([name, css]) => [name, parseKeys(css)]));

/** An animation's keyframes: its own, or its preset's. */
export const keysOf = (spec: { preset: string; keys?: Keys }): Keys => spec.keys ?? PRESET_KEYS[spec.preset] ?? {};

interface Stop {
  /** Undefined takes the animation's own, null doesn't matter: nothing changes from here to the next one. */
  easing: string | null | undefined;
  rules: string[];
}

const agree = (a: Stop['easing'], b: Stop['easing']) => a === b || a === null || b === null;

/**
 * Keyframes as CSS. One `@keyframes` stop has one speed for everything in it, so properties that leave the same
 * moment at different speeds are written as separate animations, which play together.
 */
export function framesCss(keys: Keys, name: string): { names: string[]; css: string } {
  const sets: Map<number, Stop>[] = [];

  for (const [property, list] of Object.entries(keys)) {
    const [first, last] = [list[0], list.at(-1)];

    if (!first || !last) continue;

    const stops = list.map((k): [number, Stop] => [
      k.at,
      { easing: k === last ? null : k.easing, rules: k.value ? [`${property}: ${k.value};`] : [] }
    ]);

    // Written out, or the browser would move it from the element's own value to the first one.
    if (first.at > 0) stops.unshift([0, { easing: null, rules: [`${property}: ${first.value};`] }]);
    if (last.at < 1) stops.push([1, { easing: null, rules: [`${property}: ${last.value};`] }]);

    let set = sets.find((s) => stops.every(([at, stop]) => !s.has(at) || agree(s.get(at)?.easing, stop.easing)));

    if (!set) {
      set = new Map();
      sets.push(set);
    }

    for (const [at, stop] of stops) {
      const there = set.get(at);

      set.set(
        at,
        there
          ? { easing: there.easing === null ? stop.easing : there.easing, rules: [...there.rules, ...stop.rules] }
          : stop
      );
    }
  }

  const names = sets.map((_, i) => (i ? `${name}-${i + 1}` : name));

  const css = sets.map((set, i) => {
    const stops = [...set]
      .filter(([, { easing, rules }]) => easing || rules.length)
      .sort(([a], [b]) => a - b)
      .map(([at, { easing, rules }]) => {
        const all = easing ? [...rules, `animation-timing-function: ${easing};`] : rules;

        return `  ${Number((at * 100).toFixed(3))}% { ${all.join(' ')} }`;
      });

    return `@keyframes ${names[i]} {\n${stops.join('\n')}\n}`;
  });

  return { names, css: css.join('\n\n') };
}

const SIMPLE = /^(?:translate(X|Y)?\(([^()]+)\))?\s*(?:rotateZ?\(([^()]+)\))?\s*(?:scale(X|Y)?\(([^()]+)\))?$/;

/** A `transform` as `translate`, `rotate` and `scale`, or null when they can't say the same thing. */
function split(value: string) {
  if (value === 'none') return {};

  const m = SIMPLE.exec(value.trim());

  if (!m) return null;

  const [, moveAxis, move, rotate, scaleAxis, scale] = m;

  const pair = (axis: string | undefined, v: string, rest: string, twice: boolean) => {
    const [x, y = twice ? x : rest] = v.split(',').map((n) => n.trim());

    return axis === 'X' ? `${x} ${rest}` : axis === 'Y' ? `${rest} ${x}` : `${x} ${y}`;
  };

  return {
    ...(move && { translate: pair(moveAxis, move, '0px', false) }),
    ...(rotate && { rotate: rotate.trim() }),
    ...(scale && { scale: pair(scaleAxis, scale, '1', true) })
  };
}

const STILL: Record<string, string> = { translate: '0px 0px', rotate: '0deg', scale: '1' };

/** Trades `transform` keyframes for ones per property, which can be edited one by one. Left alone if they can't be. */
export function splitTransform({ transform, ...rest }: Keys): Keys {
  const parts = transform?.map((k) => split(k.value));

  if (!parts) return rest;
  if (parts.some((p) => !p)) return { ...rest, transform };

  const used = Object.keys(STILL).filter((p) => parts.some((part) => part && p in part));

  return {
    ...Object.fromEntries(
      used.map((p) => [
        p,
        transform.map((k, i) => ({ ...k, value: (parts[i] as Record<string, string>)[p] ?? STILL[p] }))
      ])
    ),
    ...rest
  };
}
