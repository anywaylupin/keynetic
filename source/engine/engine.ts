import { framesCss, type Keys, keysOf, splitTransform } from './keys.ts';
import { PRESETS } from './presets.ts';

/** once = 1 iteration, count = `times`, forever = infinite. */
export type RepeatMode = 'once' | 'count' | 'forever';

export type Direction = 'normal' | 'reverse' | 'alternate' | 'alternate-reverse';

/** One element's animation override. */
export interface AnimSpec {
  /** Where its keyframes come from: one of `PRESETS`, the page's own animation by its name, or `NONE`. */
  preset: string;
  duration: number;
  delay: number;
  easing: string;
  repeat: RepeatMode;
  times: number;
  direction: Direction;
  /** Its keyframes, once they aren't the preset's any more. */
  keys?: Keys;
  /** `both` unless the page says otherwise. */
  fill?: string;
  /** More animations on the same element. */
  and?: AnimSpec[];
  /** What starts it: the page's load unless it says `scroll`, which waits until its element scrolls into view. */
  when?: 'load' | 'scroll';
}

/** The preset that stops the page's own animation and puts nothing in its place. */
export const NONE = 'none';

export interface Layer {
  id: string;
  label: string;
  /** Readable selector for lists; it can match other elements too. `selectorFor` gives one that doesn't. */
  selector: string;
  depth: number;
}

export interface Track {
  id: string;
  label: string;
  delay: number;
  duration: number;
  iterations: number;
}

/** Same names as the app's motion tokens, so designers and devs share one vocabulary. */
export const EASINGS = [
  { label: 'Ease out', value: 'cubic-bezier(.2,.8,.2,1)' },
  { label: 'Ease in-out', value: 'cubic-bezier(.65,0,.35,1)' },
  { label: 'Back out', value: 'cubic-bezier(.34,1.56,.64,1)' },
  { label: 'Ease', value: 'ease' },
  { label: 'Linear', value: 'linear' },
  { label: 'Steps (8)', value: 'steps(8)' }
];

/**
 * How the motion feels, in words a designer would use, over a subset of `EASINGS`. `curve` is an SVG path in a 20x20
 * box (time right, progress up), to draw on each option.
 */
export const FEELS = [
  {
    label: 'Smooth',
    hint: 'Starts quick, settles gently',
    value: 'cubic-bezier(.2,.8,.2,1)',
    curve: 'M2 18C6 4 10 2 18 2'
  },
  { label: 'Gentle', hint: 'Eases in and out', value: 'cubic-bezier(.65,0,.35,1)', curve: 'M2 18C12 18 8 2 18 2' },
  {
    label: 'Springy',
    hint: 'Overshoots a little, then settles',
    value: 'cubic-bezier(.34,1.56,.64,1)',
    curve: 'M2 18C5 -4 10 0 18 2'
  },
  { label: 'Even', hint: 'Same speed all the way', value: 'linear', curve: 'M2 18L18 2' },
  { label: 'Stepped', hint: 'Jumps in 8 steps, like a flipbook', value: 'steps(8)', curve: 'M2 18h4v-4h4v-4h4v-4h4' }
];

export const DEFAULT_SPEC: AnimSpec = {
  preset: 'fadeIn',
  duration: 600,
  delay: 0,
  easing: EASINGS[0].value,
  repeat: 'once',
  times: 2,
  direction: 'normal'
};

const ATTR = 'data-studio-id';

/** The style that holds the overrides in a previewed page. */
export const STYLE_ID = 'studio-animations';

/** The script in an exported page that makes some of its animations wait. */
export const SCROLL_ID = 'keynetic-scroll';

/** That script in a page. */
export const scrollIn = (doc: Document) => doc.getElementById(SCROLL_ID);

const SKIP = new Set(['SCRIPT', 'STYLE', 'LINK', 'META', 'NOSCRIPT', 'BR', 'TEMPLATE', 'TITLE']);

// shortcut: elements past this can't be picked, raise it if that matters (only the far end of a long YouTube comment list gets there).
const MAX_LAYERS = 10_000;

const iterationCount = (s: AnimSpec) =>
  s.repeat === 'forever' ? 'infinite' : s.repeat === 'once' ? '1' : String(s.times);

const timing = (s: AnimSpec) =>
  `${s.duration}ms ${s.easing} ${s.delay}ms ${iterationCount(s)} ${s.direction} ${s.fill ?? 'both'}`;

/** The presets' keyframes, for the ones an element plays as they come. */
export const keyframes = (prefix: string, names: Iterable<string>) =>
  [...new Set(names)].map((n) => `@keyframes ${prefix}${n}{${PRESETS[n]}}`).join('\n');

/** The animations of one override, without the ones that aren't there. */
export const animationsOf = (s: AnimSpec) => [s, ...(s.and ?? [])].filter((a) => a.preset !== NONE);

/**
 * The stylesheet for some overrides: the keyframes they need, then a rule for each element. `strong` ones win over
 * whatever the page's own rules say.
 */
export function animationCss(
  overrides: Record<string, AnimSpec>,
  prefix: string,
  selector: (id: string) => string,
  strong: (id: string) => boolean = () => true
) {
  // What several elements play is written once.
  const frames = new Map<string, { names: string[]; css: string }>();

  const rules = Object.entries(overrides).map(([id, spec]) => {
    const list = animationsOf(spec).flatMap((s, i) => {
      const own = !!s.keys || !(s.preset in PRESETS);

      const key = own ? `${s.preset} ${JSON.stringify(s.keys)}` : s.preset;

      const made =
        frames.get(key) ??
        (own
          ? // The page's own names can hold anything a CSS escape can.
            framesCss(keysOf(s), `${prefix}${s.preset.replace(/[^\w-]/g, '_')}-${id}${i ? `-${i}` : ''}`)
          : { names: [`${prefix}${s.preset}`], css: keyframes(prefix, [s.preset]) });

      frames.set(key, made);
      return made.names.map((n) => `${n} ${timing(s)}`);
    });

    return `${selector(id)} {\n  animation: ${list.join(', ') || NONE}${strong(id) ? ' !important' : ''};\n}`;
  });

  return [...[...frames.values()].map((f) => f.css), ...rules].join('\n\n');
}

function label(el: Element) {
  const cls = [...el.classList]
    .slice(0, 2)
    .map((c) => `.${c}`)
    .join('');

  return `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${cls}`;
}

const selectorOf = (el: Element) => (el.id ? `#${el.id}` : label(el));

/** Tag every element (ids follow DOM order, so overrides survive a reload) and list them for the layers panel. */
export function tagElements(doc: Document): Layer[] {
  const layers: Layer[] = [];

  const walk = (parent: Element, depth: number) => {
    for (const el of parent.children) {
      if (SKIP.has(el.tagName) || layers.length >= MAX_LAYERS) continue;

      const id = String(layers.length);

      el.setAttribute(ATTR, id);
      layers.push({ id, label: label(el), selector: selectorOf(el), depth });
      walk(el, depth + 1);
    }
  };

  if (doc.body) walk(doc.body, 0);
  return layers;
}

/** The layers of a page that has their ids in its markup already. */
export const layersOf = (doc: Document): Layer[] =>
  [...doc.querySelectorAll(`[${ATTR}]`)].map((el) => ({
    id: el.getAttribute(ATTR) as string,
    label: label(el),
    selector: selectorOf(el),
    depth: 0
  }));

/** The shortest selector that finds this element and no other. */
export function selectorFor(el: Element): string {
  const alone = (selector: string) => el.ownerDocument.querySelectorAll(selector).length === 1;

  const id = el.id && `#${CSS.escape(el.id)}`;

  if (id && alone(id)) return id;

  const own = [el.localName, ...[...el.classList].slice(0, 2).map((c) => CSS.escape(c))].join('.');

  if (alone(own)) return own;

  const parent = el.parentElement;

  if (!parent) return el.localName;

  const same = [...parent.children].filter((k) => k.localName === el.localName);

  return `${selectorFor(parent)} > ${el.localName}${same.length > 1 ? `:nth-of-type(${same.indexOf(el) + 1})` : ''}`;
}

export const elementOf = (doc: Document, id: string) => doc.querySelector(`[${ATTR}="${id}"]`);

/** Duck-typed on purpose: nodes from the preview iframe fail `instanceof Element` (different realm). */
export const idOf = (target: EventTarget | null) =>
  target && typeof (target as Element).closest === 'function'
    ? ((target as Element).closest(`[${ATTR}]`)?.getAttribute(ATTR) ?? null)
    : null;

/** Writes the override rules into the previewed page. */
export function injectStyles(doc: Document, overrides: Record<string, AnimSpec>) {
  let style = doc.getElementById(STYLE_ID);

  if (!style) {
    style = doc.createElement('style');
    style.id = STYLE_ID;
    doc.head.append(style);
  }

  style.textContent = [
    animationCss(overrides, 'studio-', (id) => `[${ATTR}="${id}"]`),
    '*{cursor:default !important}'
  ].join('\n');
}

const kebab = (property: string) => property.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** What a keyframe from `getKeyframes` says about itself, next to the properties it sets. */
const ABOUT = new Set(['offset', 'computedOffset', 'easing', 'composite']);

/** An animation the browser made from the page's CSS, as a spec that plays the same. */
function specOf(a: CSSAnimation): AnimSpec {
  const effect = a.effect as KeyframeEffect;

  const { duration, delay = 0, iterations = 1, direction = 'normal', fill = 'none' } = effect.getTiming();

  const frames = effect.getKeyframes();

  const easing = frames[0]?.easing ?? 'linear';

  const keys: Keys = {};

  for (const f of frames) {
    for (const [property, value] of Object.entries(f)) {
      if (ABOUT.has(property)) continue;

      const name = kebab(property);

      keys[name] = [
        ...(keys[name] ?? []),
        { at: f.computedOffset, value: String(value), ...(f.easing !== easing && { easing: f.easing }) }
      ];
    }
  }

  return {
    preset: a.animationName,
    duration: Number(duration),
    delay,
    easing,
    repeat: iterations === 1 ? 'once' : Number.isFinite(iterations) ? 'count' : 'forever',
    times: Number.isFinite(iterations) ? iterations : 2,
    direction,
    fill,
    keys
  };
}

/** The ids that already wait for scrolling in a page that was exported. A preview doesn't run the script that says so. */
export const waitingIn = (doc: Document) =>
  [...(scrollIn(doc)?.textContent ?? '').matchAll(/data-studio-id=\\"(\d+)/g)].map(([, id]) => id);

/**
 * What the page animates by itself, by element. Read it when the page has just loaded, before any override is in.
 * Its animations start over from it.
 */
// shortcut: not the ones on ::before and ::after, which play but can't be edited. Give them ids if someone asks.
export function pageSpecs(doc: Document): Record<string, AnimSpec> {
  const found = new Map<string, AnimSpec[]>();

  for (const a of doc.getAnimations()) {
    const effect = a.effect as KeyframeEffect | null;

    const id = idOf(effect?.target ?? null);

    // Ones driven by scrolling have no times to show.
    if (!('animationName' in a) || !id || effect?.pseudoElement || a.timeline !== doc.timeline) continue;
    if (Number(effect?.getTiming().duration) > 0) found.set(id, [...(found.get(id) ?? []), specOf(a as CSSAnimation)]);
  }

  // Keyframes replace an element's own `transform`, but `translate` and the others would add to it.
  const still = doc.createElement('style');

  still.textContent = '*{animation:none !important}';
  doc.head.append(still);

  const moves = (id: string) => {
    const el = elementOf(doc, id);

    return !!el && doc.defaultView?.getComputedStyle(el).transform === NONE;
  };

  const waiting = new Set(waitingIn(doc));

  const specs = [...found].map(([id, list]) => {
    const free = moves(id);

    const [first, ...and] = list.map((s) => (free && s.keys ? { ...s, keys: splitTransform(s.keys) } : s));

    return [id, { ...first, ...(waiting.has(id) && { when: 'scroll' }), ...(and.length && { and }) }];
  });

  still.remove();
  return Object.fromEntries(specs);
}

/** The page's own animation on an element, as a CSS shorthand, or null. */
export function pageAnimation(doc: Document, id: string) {
  const el = elementOf(doc, id);

  if (!el || !doc.defaultView) return null;

  const cs = doc.defaultView.getComputedStyle(el);

  // Some elements, like a video's <source>, have no style at all.
  return !cs.animationName || cs.animationName === NONE
    ? null
    : `${cs.animationName} ${cs.animationDuration} ${cs.animationTimingFunction} ${cs.animationDelay} ${cs.animationIterationCount}`;
}

/** Every running animation in the page, flattened to timeline rows. */
export function tracks(doc: Document, layers: Layer[]): Track[] {
  const byId = new Map(layers.map((l) => [l.id, l.label]));

  return doc.getAnimations().flatMap((a) => {
    const id = idOf((a.effect as KeyframeEffect | null)?.target ?? null);

    const timing = a.effect?.getComputedTiming();

    // Ones driven by scrolling have no times to show.
    if (!id || !timing || a.timeline !== doc.timeline) return [];

    return [
      {
        id,
        label: byId.get(id) ?? id,
        delay: Number(timing.delay ?? 0),
        duration: Number(timing.duration ?? 0),
        iterations: Number(timing.iterations ?? 1)
      }
    ];
  });
}

/** When a track finishes its first pass; infinite tracks count one iteration. */
export const trackEnd = (t: Track) => t.delay + t.duration * (Number.isFinite(t.iterations) ? t.iterations : 1);

/** Finds the selector for a layer of this page. */
export const selectorIn = (doc: Document) => (id: string) => {
  const el = elementOf(doc, id);

  return el ? selectorFor(el) : `[${ATTR}="${id}"]`;
};

/**
 * For visitors who ask for less motion: everything is in its last frame at once, and nothing goes on. Taking the
 * animations off instead would leave what a page itself hides until its entrance out of sight.
 */
export function calmCss(overrides: Record<string, AnimSpec>, selector: (id: string) => string) {
  const moving = Object.keys(overrides).filter((id) => animationsOf(overrides[id]).length > 0);

  if (!moving.length) return '';
  return `@media (prefers-reduced-motion: reduce) {
  ${moving.map(selector).join(',\n  ')} {
    animation-duration: 0.01ms !important;
    animation-delay: 0s !important;
    animation-iteration-count: 1 !important;
  }
}`;
}

/**
 * The changes as a developer would paste them. `moves` says which elements the page's own CSS animates: its rule for
 * one is often more specific than a selector that only has to find it. `prefix` keeps the names of keyframes apart
 * from the website's own.
 */
export const exportCss = (
  overrides: Record<string, AnimSpec>,
  selectorOf: (id: string) => string,
  moves: (id: string) => boolean,
  prefix = ''
) => [animationCss(overrides, prefix, selectorOf, moves), calmCss(overrides, selectorOf)].filter(Boolean).join('\n\n');

/** The ids that wait for the element to scroll into view. */
export const onScroll = (overrides: Record<string, AnimSpec>) =>
  Object.keys(overrides).filter((id) => overrides[id].when === 'scroll' && overrides[id].preset !== NONE);

/**
 * The script that makes them wait. CSS alone can only tie an animation to the scrollbar, or start it on scroll in
 * Chrome and Edge. Without the script they play when the page loads, so nothing stays hidden.
 */
export function scrollScript(selectors: string[]) {
  if (selectors.length === 0) return '';
  return `// Holds each animation until its element scrolls into view.
{
  const held = new Set();

  const hold = (el) => {
    const moves = el.getAnimations().filter((a) => a instanceof CSSAnimation);

    for (const a of moves) {
      a.pause();
      a.currentTime = 0;
    }

    // Unseen until then, but whole: what a clip-path cuts off never counts as in view.
    const wait = el.animate({ opacity: 0, clipPath: 'none' }, { duration: 0, fill: 'forwards' });

    // Once a fifth of it has come up from below, or a tenth of the screen when it's tall.
    const up = Math.round(Math.min(el.getBoundingClientRect().height * 0.2, innerHeight * 0.1));

    new IntersectionObserver(
      ([seen], watch) => {
        if (!seen.isIntersecting) return;
        watch.disconnect();
        wait.cancel();
        for (const a of moves) a.play();
      },
      { rootMargin: \`0px 0px -\${up}px\` }
    ).observe(el);
  };

  const look = () => {
    for (const el of document.querySelectorAll(${JSON.stringify(selectors.join(', '))})) {
      if (held.has(el)) continue;
      held.add(el);
      hold(el);
    }
    if (held.size >= ${selectors.length}) later.disconnect();
  };

  // Where scripts put the page together, its elements come later.
  const later = new MutationObserver(look);

  // Nothing waits for visitors who ask for less motion.
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    later.observe(document.documentElement, { childList: true, subtree: true });
    look();
  }
}`;
}

/** Points relative URLs of a fetched page back at its origin, or at the <base> it has itself. */
export function withBase(html: string, url: string) {
  const own = /<base\s[^>]*?href=["']?([^"'\s>]+)/i.exec(html.replace(/<!--[\s\S]*?-->/g, ''))?.[1] ?? '';

  const href = new URL(URL.canParse(own, url) ? own : '', url).href.replaceAll('"', '%22');

  return /<head[^>]*>/i.test(html)
    ? html.replace(/<head[^>]*>/i, (m) => `${m}<base href="${href}">`)
    : `<base href="${href}">${html}`;
}

/** "example.com/x" -> "https://example.com/x"; null when it can't be a web address. */
export function normalizeUrl(raw: string) {
  const text = raw.trim();

  if (!text) return null;

  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `https://${text}`);

    return /^https?:$/.test(url.protocol) && url.hostname.includes('.') ? url.href : null;
  } catch {
    return null;
  }
}
