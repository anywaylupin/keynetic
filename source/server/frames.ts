import { type Keys, PRESETS, parseKeys } from '../engine/index.ts';
import { StudioError } from './error.ts';

const BLOCK = /^@(?:-webkit-)?keyframes\s+([\w-]+)\s*\{([\s\S]*)\}$/;

const STOP = /([^{}]+)\{[^{}]*\}/g;

const HOW =
  'Write keyframes as in CSS, from 0% to 100%: "0% { opacity: 0; translate: 0 24px } 60% { opacity: 1 } 100% { translate: 0 0 }".';

/** Keyframes as CSS has them, the inside of an `@keyframes` block or all of it, as part of an animation. */
export function readFrames(css: string): { preset: string; keys: Keys } {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '').trim();

  const [, name, inside] = BLOCK.exec(text) ?? ['', 'custom', text];

  const stops = [...inside.matchAll(STOP)].flatMap(([, list]) => list.split(',').map((s) => s.trim()));

  const keys = parseKeys(inside);

  if (
    inside.replace(STOP, '').trim() ||
    !Object.keys(keys).length ||
    !stops.every((s) => /^(from|to|(\d+|\d*\.\d+)%)$/.test(s) && !(Number.parseFloat(s) > 100))
  )
    throw new StudioError(HOW);

  for (const list of Object.values(keys)) {
    // As in CSS, a property that isn't at an end has the element's own value there.
    if (list[0].at > 0) list.unshift({ at: 0, value: '' });
    if (list[list.length - 1].at < 1) list.push({ at: 1, value: '' });
  }
  // Under a preset's name they would pass for that preset.
  return { preset: name in PRESETS ? 'custom' : name, keys };
}

/** What would load a file, or could end the style that the keyframes are written in. */
const LEADS_OUT = /[\\<]|(?:url|src|image|image-set|cross-fade|element|paint)\(/i;

/** The browser takes anything after the -- of a name. */
const NAME = /^[\w-]+$/;

/** Every property with its values, for the browser to check. Throws for what must not get into a page. */
export function pairsOf(keys: Keys): [string, string][] {
  const pairs = Object.entries(keys).flatMap(([property, list]) =>
    list.filter((k) => k.value).map((k): [string, string] => [property, k.value])
  );

  const [property, value] = pairs.find(([p, v]) => !NAME.test(p) || LEADS_OUT.test(v)) ?? [];

  if (property !== undefined)
    throw new StudioError(`Keyframes can't load files or have \\ or < in them: ${property}: ${value}.`);

  const own = pairs.find(([p]) => p.startsWith('animation'));

  if (own) throw new StudioError(`${own[0]} doesn't belong in keyframes. Set it next to them.`);
  return pairs;
}
