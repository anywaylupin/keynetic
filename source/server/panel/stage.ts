/**
 * Runs in the page that the panel shows, next to nothing else: the page's own scripts are taken out, and its security
 * policy blocks what's left of them. The panel says what plays and where the playhead is.
 */
import { elementOf, idOf, injectStyles, layersOf, trackEnd, tracks } from '../../engine/index.ts';
import { AWAY, putAway } from '../copy.ts';
import { retimeCss } from '../retime.ts';
import type { FromStage, Row, ToStage } from './messages.ts';

const say = (message: FromStage) => parent.postMessage(message, '*');

/** How much of a loop there's room for on the timeline, in milliseconds. */
const LOOPS = 3000;

const sheet = document.createElement('style');

/** Held on to, because the browser no longer lists one that's over. */
let playing: Animation[] = [];

let tidied = false;

function seek(at: number) {
  for (const a of playing) a.currentTime = at;
}

/** Starts everything over and holds it, so that only the playhead moves it. */
function hold() {
  const still = document.createElement('style');

  still.textContent = '*, ::before, ::after { animation: none !important }';
  document.head.append(still);
  document.getAnimations();
  still.remove();
  // Ones driven by scrolling have no times to set.
  playing = document.getAnimations().filter((a) => a.timeline === document.timeline);
  for (const a of playing) a.pause();
}

function rows(): Row[] {
  return tracks(document, layersOf(document)).map((t) => {
    const el = elementOf(document, t.id);

    return {
      ...t,
      iterations: Number.isFinite(t.iterations) ? t.iterations : null,
      easing: el ? getComputedStyle(el).animationTimingFunction : ''
    };
  });
}

function apply({ overrides, retimes, website, at }: Extract<ToStage, { do: 'apply' }>) {
  injectStyles(document, overrides);
  sheet.textContent = retimeCss(retimes);
  document.head.append(sheet);
  hold();
  if (website && !tidied) {
    // A notice may still be on its way in.
    seek(60_000);
    putAway();
    hold();
  }
  tidied = true;
  // What was changed is never left out.
  for (const id of [...Object.keys(overrides), ...Object.keys(retimes)])
    elementOf(document, id)?.closest(`[${AWAY}]`)?.removeAttribute(AWAY);

  // What goes on forever would make the rest too small to see.
  const ends = tracks(document, layersOf(document)).map((t) =>
    Number.isFinite(t.iterations) ? trackEnd(t) : Math.min(trackEnd(t), LOOPS)
  );

  say({ is: 'rows', rows: rows(), end: Math.max(0, ...ends) });
  seek(at);
}

/** Scrolls to a layer, unless it's on the screen already. */
function find(id: string) {
  const el = elementOf(document, id);

  const box = el?.getBoundingClientRect();

  if (el && box && (box.bottom < 0 || box.top > innerHeight * 0.9)) el.scrollIntoView({ block: 'center' });
}

addEventListener('message', ({ source, data }: MessageEvent<ToStage>) => {
  if (source !== parent) return;
  if (data.do === 'apply') apply(data);
  else if (data.do === 'seek') seek(data.at);
  else if (data.do === 'find') find(data.id);
});

// A copy goes nowhere: neither its links nor its forms.
for (const event of ['click', 'submit'] as const)
  addEventListener(
    event,
    (e) => {
      if (event === 'submit' || (idOf(e.target) && (e.target as Element).closest('a, area'))) e.preventDefault();
    },
    true
  );

let blocked = false;

addEventListener('securitypolicyviolation', (e) => {
  blocked ||= e.effectiveDirective === 'font-src';
});

/** Some apps allow no fonts, not even the ones inside the page. Given as bytes they aren't loaded from anywhere. */
async function fonts() {
  await document.fonts.ready;
  if (!blocked) return;
  for (const { cssRules } of document.styleSheets)
    for (const rule of cssRules) {
      if (!(rule instanceof CSSFontFaceRule)) continue;

      const { style } = rule;

      const get = (name: string) => style.getPropertyValue(name);

      const data = /url\("?data:[^,]*;base64,([^")]+)/.exec(get('src'))?.[1];

      if (!data) continue;

      const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));

      const font = new FontFace(get('font-family').replace(/^["']|["']$/g, ''), bytes, {
        style: get('font-style') || 'normal',
        weight: get('font-weight') || 'normal',
        stretch: get('font-stretch') || 'normal',
        unicodeRange: get('unicode-range') || 'U+0-10FFFF'
      });

      document.fonts.add(font);
      await font.load().catch(() => {});
    }
}

const ready = () =>
  fonts()
    // A page without its fonts is still worth a look.
    .catch(() => {})
    .then(() => say({ is: 'ready' }));

if (document.readyState === 'complete') ready();
else addEventListener('load', ready);
