import { type AnimSpec, PRESET_INFO } from '../engine/index.ts';
import { esc } from './escape.ts';
import { endOf, type Part } from './motion.ts';

/** Something on the page that moves. */
export interface Moving {
  id: string;
  /** The part of the page it is, when that's known. */
  part?: Part['part'];
  label: string;
  words?: string;
  why?: string;
  /** From the top of the page, in pixels. */
  top: number;
  spec: Pick<AnimSpec, 'preset' | 'delay' | 'duration' | 'repeat' | 'times' | 'when' | 'and'>;
}

export interface Row {
  what: string;
  words?: string;
  look: string;
  start: number;
  end: number;
  why?: string;
}

export interface Scene {
  /** The layer to scroll to, or null for the first screen. */
  from: string | null;
  rows: Row[];
  /** When everything is in, in milliseconds. */
  end: number;
}

const MOST_FURTHER = 3;

const NAMES: Record<Part['part'], [string, string]> = {
  menu: ['Menu', 'menus'],
  kicker: ['Line above the headline', 'lines'],
  headline: ['Headline', 'headlines'],
  intro: ['Intro', 'intros'],
  button: ['Button', 'buttons'],
  picture: ['Picture', 'pictures'],
  card: ['Card', 'cards'],
  heading: ['Heading', 'headings'],
  drawing: ['Drawing', 'drawings'],
  field: ['Field', 'fields'],
  panel: ['Panel', 'panels']
};

/** What a kind of motion is called: a preset's name, or the one Claude gave its own. */
function lookOf(preset: string) {
  if (!preset) return 'Its own motion, retimed';
  if (preset === 'custom') return 'Made for this page';

  const name = preset.replace(/[-_]+/g, ' ').trim();

  return PRESET_INFO[preset]?.label ?? `${name.charAt(0).toUpperCase()}${name.slice(1)}`;
}

function scene(list: Moving[], from: string | null): Scene {
  const sort = (m: Moving) => `${m.part ?? m.label} ${m.spec.preset}`;

  const rows = [...new Set(list.map(sort))].map((name): Row => {
    const same = list.filter((m) => sort(m) === name);

    const [m] = same;

    const [one, many] = m.part ? NAMES[m.part] : [m.label, m.label];

    const after = m.spec.and?.[0];

    return {
      what: same.length > 1 ? `${same.length} ${many}` : one,
      words: same.length > 1 ? undefined : m.words,
      look: `${lookOf(m.spec.preset)}${after ? `, then ${lookOf(after.preset)} without end` : ''}`,
      start: Math.min(...same.map((x) => x.spec.delay)),
      end: Math.max(...same.map((x) => endOf(x.spec))),
      why: m.why
    };
  });

  return { from, rows: rows.sort((a, b) => a.start - b.start), end: Math.max(...rows.map((r) => r.end)) };
}

/** The screens worth showing: the first one, and those further down where something starts on scroll. */
export function plan(moving: Moving[], height: number) {
  const further: Moving[][] = [];

  for (const m of moving.filter((x) => x.spec.when === 'scroll').sort((a, b) => a.top - b.top)) {
    const last = further.at(-1);

    if (last && m.top <= last[0].top + height * 0.75) last.push(m);
    else further.push([m]);
  }

  const first = moving.filter((m) => m.spec.when !== 'scroll');

  return {
    scenes: [
      ...(first.length ? [scene(first, null)] : []),
      ...further.slice(0, MOST_FURTHER).map((list) => scene(list, list[0].id))
    ],
    /** How many more start further down than the screens show. */
    more: further.slice(MOST_FURTHER).flat().length
  };
}

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

/** Moves the strip of pictures up by one at a time. */
const PLAY = `
for (const scene of document.querySelectorAll('.scene')) {
  const picture = scene.querySelector('img');
  const [end, count, step] = ['end', 'count', 'step'].map((k) => Number(scene.dataset[k]));
  let run = 0;

  const show = (ms) => {
    scene.style.setProperty('--i', Math.min(count - 1, Math.floor(ms / step)));
    scene.style.setProperty('--at', Math.min(1, ms / end));
  };

  const play = async () => {
    const mine = ++run;

    picture.loading = 'eager';
    await picture.decode().catch(() => {});
    const start = performance.now();
    const tick = () => {
      if (mine !== run) return;
      const ms = performance.now() - start;
      show(ms);
      if (ms < end + step) requestAnimationFrame(tick);
    };

    tick();
  };

  scene.querySelector('button').addEventListener('click', play);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) continue;
  const seen = new IntersectionObserver((all) => {
    if (!all.some((e) => e.isIntersecting)) return;
    seen.disconnect();
    play();
  }, { threshold: 0.5 });

  seen.observe(scene.querySelector('.frames'));
}

for (const button of document.querySelectorAll('[data-copy]'))
  button.addEventListener('click', async () => {
    const code = document.getElementById(button.dataset.copy);

    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = 'Copied';
    } catch {
      getSelection().selectAllChildren(code);
      button.textContent = 'Selected, now press Ctrl+C';
    }
  });
`;

const STYLE = `
:root{color-scheme:light dark;--ground:light-dark(#faf9f5,#1a1918);--field:light-dark(#f0eee6,#262624);--ink:light-dark(#141413,#faf9f5);--soft:light-dark(#65645e,#b0aea5);--line:light-dark(#dedcd1,#3d3d3a);--accent:light-dark(#c6613f,#d97757)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--ground);color:var(--ink);font:16px/1.55 'Bricolage Grotesque',system-ui,sans-serif;overflow-x:clip}
.wrap{max-width:1240px;margin:auto;padding:0 20px}
header{padding:40px 0 28px}
h1{margin:0 0 10px;font-size:clamp(30px,4.6vw,48px);line-height:1.06;font-weight:600;letter-spacing:-.02em;text-wrap:balance}
h2{margin:0;font-size:20px;line-height:1.25;font-weight:600}
p{margin:0;max-width:68ch}header p,.soft{color:var(--soft)}header .idea{margin-bottom:12px;font-size:20px;line-height:1.4;color:var(--ink)}
.scene{display:grid;grid-template-columns:minmax(0,1.9fr) minmax(0,1fr);gap:20px 32px;align-items:start;padding-bottom:56px}
.frames{position:relative;aspect-ratio:var(--ratio);overflow:hidden;border-radius:10px;background:var(--field);box-shadow:0 0 0 1px var(--line)}
.frames img{position:absolute;inset:0 0 auto;width:100%;height:auto;transform:translateY(calc(var(--i)*-100%/var(--n)))}
.top{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:8px}
button{flex:none;min-height:44px;padding:0 18px;border:0;border-radius:8px;background:var(--ink);color:var(--ground);font:inherit;font-weight:500;cursor:pointer}
button:hover{opacity:.86}button:focus-visible,pre:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
ol{list-style:none;margin:0;padding:0}
li{padding:12px 0;border-top:1px solid var(--line)}
li b{font-weight:600}
.words{overflow-wrap:anywhere}
.when{display:flex;justify-content:space-between;gap:12px;font-size:14px;color:var(--soft)}
.bar{position:relative;height:6px;margin:6px 0 8px;border-radius:3px;background:var(--field)}
.bar i{position:absolute;inset-block:0;border-radius:3px;background:var(--ink)}
.bar::after{content:'';position:absolute;inset-block:-3px;left:calc(var(--at,1)*100%);width:2px;margin-left:-1px;background:var(--accent)}
.why{font-size:14px;color:var(--soft)}
.code{background:var(--field);padding:40px 0 56px}
.code .top{margin-top:28px}
pre{margin:0;max-height:320px;overflow:auto;padding:16px;border-radius:10px;background:var(--ground);font:13px/1.6 'IBM Plex Mono',ui-monospace,monospace}
@media(max-width:860px){.scene{grid-template-columns:minmax(0,1fr)}header{padding-top:28px}}
`;

export interface Proposal {
  /** The website's address, or the page's title. */
  name: string;
  /** What happens on it and why, in a sentence. */
  idea?: string;
  /** Who it's from. */
  by?: string;
  website: boolean;
  viewport: { width: number; height: number };
  /** Each with a strip of `count` pictures below each other, `step` milliseconds apart. */
  scenes: (Scene & { picture: string; count: number; step: number })[];
  more: number;
  css: string;
  script?: string;
}

/** A page about the animations, for a website that isn't the person's own: what moves, when and why, and the CSS. */
export function proposalHtml({ name, idea, by, website, viewport, scenes, more, css, script }: Proposal) {
  const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  const screens = scenes.map(({ from, rows, end, picture, count, step }, i) => {
    const title = from === null ? 'When the page opens' : i > 1 ? 'And further down' : 'After scrolling down';

    const list = rows.map(
      (r) => `<li><div class="top" style="margin:0"><b>${esc(r.what)}</b><span class="soft">${esc(r.look)}</span></div>
${r.words ? `<div class="words">“${esc(r.words)}”</div>` : ''}
<div class="bar"><i style="left:${((r.start / end) * 100).toFixed(1)}%;width:${(((r.end - r.start) / end) * 100).toFixed(1)}%"></i></div>
<div class="when"><span>starts at ${seconds(r.start)}</span><span>done at ${seconds(r.end)}</span></div>
${r.why ? `<div class="why">${esc(r.why)}</div>` : ''}</li>`
    );

    return `<section class="scene" data-end="${end}" data-count="${count}" data-step="${step}" style="--ratio:${viewport.width}/${viewport.height};--n:${count};--i:${count - 1}">
<div class="frames"><img src="${esc(picture)}"${i ? ' loading="lazy"' : ''} alt="${esc(`${name}, ${title.toLowerCase()}`)}"></div>
<div><div class="top"><h2>${title}</h2><button type="button">Play again</button></div><ol>${list.join('')}</ol></div>
</section>`;
  });

  const block = (id: string, title: string, code: string) =>
    `<div class="top"><h2>${title}</h2><button type="button" data-copy="${id}">Copy</button></div><pre id="${id}" tabindex="0">${esc(code)}</pre>`;

  return `<!doctype html>
<html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..600&family=IBM+Plex+Mono&display=swap">
<style>${STYLE}</style></head><body>
<div class="wrap"><header><h1>Animation ideas for ${esc(name)}</h1>
${idea ? `<p class="idea">${esc(idea)}</p>\n` : ''}<p>A proposal${by ? ` by ${esc(by)}` : ''}, made with Keynetic on ${date}. ${
    website
      ? 'These are pictures of the website with animations added to them. This page isn’t the website or from the people behind it, and nothing on the website has changed.'
      : 'These are pictures of the page with the animations on it.'
  }</p></header>
<main>${screens.join('\n')}${more ? `<p class="soft" style="padding-bottom:56px">${more} more ${more > 1 ? 'parts start' : 'part starts'} the same way further down. The CSS has all of them.</p>` : ''}</main></div>
<section class="code"><div class="wrap"><h2>To build it in</h2>
<p class="soft">Add the CSS to the website’s stylesheet${script ? ' and the script to the end of the page. It starts what waits for scrolling' : ''}. Visitors who asked for less motion see everything in place at once.</p>
${block('css', 'CSS', css)}${script ? block('script', 'Script', script) : ''}</div></section>
<script>{${PLAY}}</script></body></html>`;
}
