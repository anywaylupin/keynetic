/**
 * Runs inside the page the server drives (bundled by esbuild, evaluated in headless Chromium).
 * Tagging, overrides, timeline and standalone export are the engine's.
 */
import {
  type AnimSpec,
  elementOf,
  exportCss,
  idOf,
  injectStyles,
  type Layer,
  NONE,
  onScroll,
  pageAnimation,
  STYLE_ID,
  scrollScript,
  selectorIn,
  standaloneHtml,
  tagElements,
  trackEnd,
  tracks
} from '../../engine/index.ts';
import { AWAY, putAway } from '../copy.ts';
import { fit, light } from './fit.ts';
import { look } from './look.ts';
import { outline } from './outline.ts';

/** The new times in a page that's open. An exported one has them under another id, so they stay when that's opened again. */
const RETIME_ID = 'studio-retimes';

let layers: Layer[] = [];

interface LayerAt extends Layer {
  box: number[];
}

interface Fetched {
  status: number;
  type: string;
  base64: string;
}

declare global {
  /** Exposed by the server: fetches from Node, so no CORS and file:// works. */
  function __keyneticFetch(url: string): Promise<Fetched>;
}

function scan() {
  layers = tagElements(document);
  return layers;
}

/** Whether the page still has the layers its markup had when it was sent, or scripts changed them since. */
function asSent(source: string) {
  const sent = tagElements(new DOMParser().parseFromString(source, 'text/html'));

  const now = scan();

  return sent.length === now.length && sent.every((l, i) => l.label === now[i].label && l.depth === now[i].depth);
}

/** Every layer with the animation it plays right now (the page's own, or an override), as a CSS shorthand. */
function describe() {
  return layers.map((l) => ({
    ...l,
    animation: elementOf(document, l.id)?.checkVisibility() ? pageAnimation(document, l.id) : null
  }));
}

function apply(overrides: Record<string, AnimSpec>, retimeCss: string) {
  injectStyles(document, overrides);

  let style = document.getElementById(RETIME_ID);

  if (!style) {
    style = document.createElement('style');
    style.id = RETIME_ID;
    document.head.append(style);
  }
  style.textContent = retimeCss;
  restart();
}

/** The animations that run on time. Ones driven by scrolling have no times to set. */
const timed = () => document.getAnimations().filter((a) => a.timeline === document.timeline);

const videos = () => [...document.querySelectorAll('video')].filter((v) => v.autoplay);

/** Every animation from its first frame, the way a page load would play them. */
function restart() {
  for (const a of timed()) {
    a.cancel();
    a.play();
  }
  for (const v of videos()) v.play().catch(() => {});
}

function timeline() {
  const list = tracks(document, layers);

  return { tracks: list, end: list.reduce((m, t) => Math.max(m, trackEnd(t)), 0) };
}

/** Freezes every animation at `ms` from the start, like dragging a playhead. */
function seek(ms: number) {
  for (const a of timed()) {
    a.pause();
    a.currentTime = ms;
  }
  // Running on, they would make every picture of a series a different one.
  for (const v of videos()) v.pause();
}

/** Clears the view of the page, and says of what. With everything at its end, as a notice may still be on its way in. */
function tidy() {
  seek(60_000);

  const away = putAway();

  restart();
  return away;
}

const undo: (() => void)[] = [];

/** Scrolls a layer to the top of the screen, or everything back to where it was. What was changed is never left out. */
function view(id: string | null, changed: string[] = []) {
  for (const back of undo.splice(0)) back();
  for (const c of changed) elementOf(document, c)?.closest(`[${AWAY}]`)?.removeAttribute(AWAY);

  const el = id === null ? null : elementOf(document, id);

  for (let e = el?.parentElement; e; e = e.parentElement) {
    const { scrollTop: top, scrollLeft: left } = e;

    const box = e;

    undo.push(() => box.scrollTo({ top, left, behavior: 'instant' }));
  }
  if (!el) return;
  el.scrollIntoView({ block: 'start', behavior: 'instant' });
  // Clear of a menu that stays at the top.
  scrollBy({ top: -90, behavior: 'instant' });
}

/** Whether every picture on the screen has loaded. Many only start to when they come near it. */
const ready = () =>
  [...document.images].every((img) => {
    const r = img.getBoundingClientRect();

    return img.complete || !r.width || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth;
  });

/** Which of these layers can be seen as the page is scrolled now, and where on the screen. */
const onScreen = (ids: string[]) =>
  ids.flatMap((id) => {
    const r = elementOf(document, id)?.getBoundingClientRect();

    return r && r.bottom > 0 && r.top < innerHeight ? [{ id, box: [r.left, r.top, r.width, r.height] }] : [];
  });

/** What stands at a point of the screen, given as shares of its width and height: the top layer, then those around it. */
function at(x: number, y: number) {
  const list: LayerAt[] = [];

  for (let el = document.elementFromPoint(x * innerWidth, y * innerHeight); el; el = el.parentElement) {
    const layer = layers.find((l) => l.id === el?.getAttribute('data-studio-id'));

    const { left, top, width, height } = el.getBoundingClientRect();

    if (layer) list.push({ ...layer, box: [left, top, width, height].map(Math.round) });
  }
  return list;
}

/** Where layers are and what they say, with the page at rest and at its top. */
const where = (ids: string[]) =>
  ids.flatMap((id) => {
    const el = elementOf(document, id) as HTMLElement | null;

    const words = (el?.innerText ?? '').replace(/\s+/g, ' ').trim();

    return el
      ? [
          {
            id,
            top: el.getBoundingClientRect().top,
            words: words.length > 60 ? `${words.slice(0, 60).replace(/\s+\S*$/, '')}…` : words
          }
        ]
      : [];
  });

/** The ones that the page's own CSS animates. */
function moving(ids: string[]) {
  const ours = [STYLE_ID, RETIME_ID].flatMap((id) => (document.getElementById(id) as HTMLStyleElement | null) ?? []);

  for (const style of ours) style.disabled = true;

  const list = ids.filter((id) => pageAnimation(document, id));

  for (const style of ours) style.disabled = false;
  return list;
}

/** The changes as a developer would paste them: a selector for each layer that finds only it. */
function code(overrides: Record<string, AnimSpec>, retimed: string[], prefix: string) {
  const selectorOf = selectorIn(document);

  const selectors = Object.fromEntries([...Object.keys(overrides), ...retimed].map((id) => [id, selectorOf(id)]));

  const own = moving(Object.keys(overrides));

  return {
    css: exportCss(overrides, selectorOf, (id) => own.includes(id), prefix),
    script: scrollScript(onScroll(overrides).map(selectorOf)),
    selectors
  };
}

/** On the website itself: gives what these selectors find the ids it has here, and returns the ones that found it. */
function adopt(selectors: Record<string, string>) {
  return Object.entries(selectors).flatMap(([id, selector]) => {
    const found = document.querySelectorAll(selector);

    if (found.length !== 1) return [];
    found[0].setAttribute('data-studio-id', id);
    return [id];
  });
}

/** What these layers play, however it's named here and on the website. */
const plays = (ids: string[]) =>
  Object.fromEntries(
    ids.map((id) => [id, (pageAnimation(document, id) ?? NONE).replace(/\b(studio|p[\da-f]{6})-/g, '')])
  );

/** Whether visitors can scroll the page sideways, as it is now. */
function sideways() {
  const { documentElement: html, body } = document;

  const { scrollWidth, clientWidth } = html;

  return scrollWidth > clientWidth + 1 && ![html, body].some((e) => /hidden|clip/.test(getComputedStyle(e).overflowX));
}

/** Layer ids for a CSS selector: each match, or the nearest tagged ancestor when the match itself isn't tagged. */
function resolve(selector: string) {
  const ids = new Set<string>();

  for (const el of document.querySelectorAll(selector)) {
    const id = idOf(el);

    if (id) ids.add(id);
  }
  return [...ids];
}

const supports = (prop: string, value: string) => CSS.supports(prop, value);

/** The ones that this browser wouldn't take. */
const refused = (pairs: [string, string][]) => pairs.filter(([prop, value]) => !CSS.supports(prop, value));

async function pack(source: string, overrides: Record<string, AnimSpec>, retimeCss: string) {
  const style = `<style id="keynetic-retime">${retimeCss}</style>`;

  const html = !retimeCss
    ? source
    : /<\/head>/i.test(source)
      ? source.replace(/<\/head>/i, () => `${style}</head>`)
      : style + source;

  return standaloneHtml(html, overrides, async (url) => {
    const r = await __keyneticFetch(url);

    const bytes = Uint8Array.from(atob(r.base64), (c) => c.charCodeAt(0));

    return new Response(r.status === 200 ? bytes : null, {
      status: r.status,
      headers: { 'content-type': r.type }
    });
  });
}

(globalThis as unknown as { __keynetic: unknown }).__keynetic = {
  scan,
  asSent,
  outline,
  describe,
  apply,
  restart,
  timeline,
  seek,
  tidy,
  view,
  ready,
  onScreen,
  at,
  look,
  where,
  code,
  adopt,
  plays,
  sideways,
  resolve,
  supports,
  refused,
  pack,
  fit,
  light
};
