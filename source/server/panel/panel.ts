/** The panel in the chat: the page itself, a playhead to drag, and how long, when and with which easing a part moves. */
import { type AnimSpec, FEELS } from '../../engine/index.ts';
import type { Retime } from '../retime.ts';
import { type Around, connect, tell, toggleFull, tool } from './host.ts';
import type { About, FromStage, Piece, Row, ToStage } from './messages.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const [frame, slider, duration, delay] = [
  $<HTMLIFrameElement>('page'),
  $<HTMLInputElement>('at'),
  $<HTMLInputElement>('duration'),
  $<HTMLInputElement>('delay')
];

const RATES = [1, 0.5, 0.25];

/** What the sliders reach, in milliseconds, unless the page has something longer. */
const REACH = { duration: 3000, delay: 3000 };

let pageId = '';

let about: About;

let rows: Row[] = [];

let end = 0;

let at = 0;

let rate = 1;

/** The time of the last frame while it plays. */
let since: number | null = null;

let chosen: string | undefined;

/** What the person changed here, by layer, in words for the model. */
const changed = new Map<string, string>();

const seconds = (ms: number) => (ms / 1000).toFixed(2);

const toPage = (message: ToStage) => frame.contentWindow?.postMessage(message, '*');

function say(text: string, wrong = false) {
  $('said').textContent = text;
  $('said').classList.toggle('wrong', wrong);
}

/** Moves the playhead, and the page with it. */
function seek(to: number) {
  at = Math.min(Math.max(to, 0), end);
  slider.value = String(at);
  slider.setAttribute('aria-valuetext', `${seconds(at)} s`);
  $('now').textContent = seconds(at);
  ($('head').firstElementChild as HTMLElement).style.left = `${end ? (at / end) * 100 : 0}%`;
  toPage({ do: 'seek', at });
}

function tick(now: number) {
  if (since === null) return;
  seek(at + (now - since) * rate);
  since = now;
  if (at >= end) stop();
  else requestAnimationFrame(tick);
}

function play() {
  if (at >= end) seek(0);
  since = performance.now();
  $('play').setAttribute('aria-label', 'Pause');
  requestAnimationFrame(tick);
}

function stop() {
  since = null;
  $('play').setAttribute('aria-label', 'Play');
}

const apply = () => {
  const { overrides, retimes, website } = about;

  toPage({ do: 'apply', overrides, retimes, website, at });
};

/** 0.2 and .2 are the same, and so are the spaces around them. */
const plain = (easing: string) => easing.replace(/\s/g, '').replace(/\b0\./g, '.');

/** The first easing of a list, which has commas of its own. */
const first = (easings: string) => /^[^(,]+(\([^)]*\))?/.exec(easings)?.[0] ?? '';

/** How a layer is timed: by our own animation on it, by a new time for the page's, or by the page. */
function timing(id: string) {
  const { duration, delay, easing } = rows.find((r) => r.id === id) as Row;

  return about.overrides[id] ?? { duration, delay, easing: first(easing), ...about.retimes[id] };
}

function button(text: string, press: () => void) {
  const b = document.createElement('button');

  b.type = 'button';
  b.textContent = text;
  b.addEventListener('click', press);
  return b;
}

const press = (group: string, is: (b: HTMLElement) => boolean) => {
  for (const b of $(group).children) b.setAttribute('aria-pressed', String(is(b as HTMLElement)));
};

function showRows() {
  // The person may be on one of them with the keyboard.
  const focused = [...$('rows').children].indexOf(document.activeElement as Element);

  $('rows').replaceChildren(
    ...rows.map((r) => {
      const b = button('', () => choose(r.id));

      const [name, lane, bar] = ['span', 'div', 'i'].map((tag) => document.createElement(tag));

      name.textContent = r.label;
      b.className = 'row';
      b.dataset.id = r.id;
      b.title = `${r.label}, from ${seconds(r.delay)} s, ${seconds(r.duration)} s long`;
      bar.style.left = `${(r.delay / end) * 100}%`;
      bar.style.width = `${((r.duration * (r.iterations ?? 1e3)) / end) * 100}%`;
      lane.className = 'lane';
      lane.append(bar);
      b.append(name, lane);
      return b;
    })
  );
  ($('rows').children[focused] as HTMLElement | undefined)?.focus();
  press('rows', (b) => b.dataset.id === chosen);
}

function showControls() {
  $('controls').hidden = chosen === undefined;
  if (chosen === undefined) return;

  const now = timing(chosen);

  for (const [input, name, out] of [
    [duration, 'duration', 'long'],
    [delay, 'delay', 'after']
  ] as const) {
    input.max = String(Math.max(REACH[name], now[name] ?? 0, Number(input.max)));
    input.value = String(now[name]);
    $(out).textContent = `${seconds(now[name] ?? 0)} s`;
  }
  press('feels', (b) => plain(b.dataset.easing as string) === plain(now.easing ?? ''));
}

function choose(id: string) {
  chosen = id;
  duration.max = delay.max = '0';
  press('rows', (b) => b.dataset.id === id);
  showControls();
  toPage({ do: 'find', id });
}

type Timing = Pick<Retime, 'duration' | 'delay' | 'easing'>;

/** Shows a new time at once. The server has the last word on it, once `save` told it. */
function change(what: Timing) {
  const id = chosen as string;

  const own = about.overrides[id];

  if (own) about.overrides[id] = { ...own, ...what } as AnimSpec;
  else about.retimes[id] = { ...about.retimes[id], ...what };
  apply();
  showControls();
}

let saving: Promise<unknown> = Promise.resolve();

/** Keeps a change on the page, one after the other, so that the last one stays. */
function save(what: Timing) {
  const id = chosen as string;

  const label = rows.find((r) => r.id === id)?.label ?? id;

  const name = about.overrides[id] ? 'set_animation' : 'retime_animation';

  const { duration, delay, easing = '' } = timing(id);

  const feel = FEELS.find((f) => plain(f.value) === plain(easing));

  say('Saving…');
  saving = saving
    .then(() => tool(name, { pageId, targets: [id], ...what }))
    .then(() => {
      changed.set(id, `layer ${id} (${label}): ${duration} ms long, after ${delay} ms, ${feel?.label ?? easing}`);
      say('Saved on this page. The website itself has not changed.');
      return tell(
        `In the panel, the person changed these on page ${pageId}. It is saved there already: ${[...changed.values()].join('; ')}.`
      );
    })
    .catch((e: Error) => say(`That wasn't saved: ${e.message}`, true));
}

/** As wide as the chat, and in full screen as big as there's room for. */
function size() {
  if (!about) return;

  const { width, height } = about.viewport;

  const full = document.documentElement.dataset.mode === 'fullscreen';

  const room = full ? innerHeight - $('tools').offsetHeight : 480;

  const scale = Math.min(1, document.body.clientWidth / width, Math.max(120, room) / height);

  Object.assign(frame.style, {
    width: `${width}px`,
    height: `${height}px`,
    transform: `scale(${scale})`,
    marginLeft: `${(document.body.clientWidth - width * scale) / 2}px`
  });
  $('screen').style.height = `${Math.round(height * scale)}px`;
}

function dress({ theme, styles, displayMode, availableDisplayModes }: Around) {
  const root = document.documentElement;

  root.dataset.theme = theme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  root.dataset.mode = displayMode ?? 'inline';
  for (const [name, value] of Object.entries(styles?.variables ?? {}))
    if (value && name.startsWith('--')) root.style.setProperty(name, value);
  $('full').hidden = !availableDisplayModes?.includes('fullscreen');
  $('full').setAttribute('aria-label', displayMode === 'fullscreen' ? 'Leave full screen' : 'Full screen');
  size();
}

const piece = async (n: number) => JSON.parse(await tool('panel_page', { pageId, piece: n })) as Piece;

async function markup() {
  const start = await piece(0);

  const data = [start.data];

  for (let n = 1; n < start.pieces; n++) {
    $('note').textContent = `Opening the page… ${Math.round((n / start.pieces) * 100)}%`;
    data.push((await piece(n)).data);
  }
  about = start.about as About;

  const zipped = Uint8Array.from(atob(data.join('')), (c) => c.charCodeAt(0));

  return new Response(new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
}

async function open(id: string) {
  pageId = id;

  const html = await markup();

  // Only our own script runs in it, whatever the page has.
  const nonce = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');

  frame.title = about.title || 'The page';
  size();
  frame.srcdoc = html.replace(
    /<head[^>]*>/i,
    (head) =>
      `${head}<meta http-equiv="Content-Security-Policy" content="script-src 'nonce-${nonce}'; form-action 'none'"><script nonce="${nonce}">${$('stage').textContent}</script>`
  );
}

let shown = false;

addEventListener('message', ({ source, data }: MessageEvent<FromStage>) => {
  if (source !== frame.contentWindow) return;
  if (data.is === 'ready') return apply();
  if (data.is !== 'rows') return;
  ({ rows, end } = data);
  slider.max = String(end);
  $('end').textContent = seconds(end);
  if (!rows.some((r) => r.id === chosen)) chosen = undefined;
  showRows();
  if (shown) {
    if (at > end) seek(end);
    else seek(at);
    return;
  }
  shown = true;
  $('note').hidden = true;
  $('tools').hidden = false;
  if (!rows.length) {
    say('Nothing moves on this page yet.');
    $<HTMLButtonElement>('play').disabled = true;
    $('timeline').hidden = true;
    return;
  }
  // What was made here comes first, or else the page's own.
  choose((rows.find((r) => about.overrides[r.id] || about.retimes[r.id]) ?? rows[0]).id);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) seek(end);
  else play();
});

$('play').addEventListener('click', () => (since === null ? play() : stop()));
slider.addEventListener('input', () => {
  stop();
  seek(Number(slider.value));
});

for (const r of RATES)
  $('rates').append(
    button(`${r}×`, () => {
      rate = r;
      press('rates', (b) => b.textContent === `${r}×`);
    })
  );
press('rates', (b) => b.textContent === '1×');

for (const { label, hint, value, curve } of FEELS) {
  const b = button(label, () => {
    change({ easing: value });
    save({ easing: value });
    seek(0);
    play();
  });

  b.title = hint;
  b.dataset.easing = value;
  b.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${curve}"/></svg>`);
  $('feels').append(b);
}

for (const [input, name] of [
  [duration, 'duration'],
  [delay, 'delay']
] as const) {
  input.addEventListener('input', () => {
    stop();
    change({ [name]: Number(input.value) });
  });
  input.addEventListener('change', () => {
    save({ [name]: Number(input.value) });
    seek(0);
    play();
  });
}

$('full').addEventListener('click', () => toggleFull().catch(() => {}));
addEventListener('resize', size);

const failed = (e: Error) => {
  $('note').hidden = false;
  $('note').textContent = e.message;
};

connect({
  input: ({ pageId: id }) => {
    if (typeof id === 'string' && id !== pageId) open(id).catch(failed);
  },
  around: dress
}).catch(failed);
