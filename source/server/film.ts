import type { Browser, Page } from 'playwright-core';
import { sheet } from './browser.ts';
import { StudioError } from './error.ts';
import { find, flashesIn, type Sample } from './seen.ts';

/** One thing that somebody does on the page. */
export interface Step {
  click?: string;
  hover?: string;
  key?: string;
  /** How many screens, up when it's below 0. */
  scroll?: number;
  scrollTo?: string;
  wait?: number;
}

/** The longest film, in ms. */
const MOST = 30_000;

/** How many pictures of it are given back. */
const PICTURES = 12;

const SHEET = { area: 384 * 216, across: 1554 };

/** How long one screen of scrolling takes, in ms. Not in one go, as nobody scrolls like that. */
const SCREEN = 700;

/** How long it goes on after the last step, in ms, unless that says so itself. */
const AFTER = 1200;

/** Runs in the page: on every frame, where everything is that people would notice, and how much it's seen. */
function watch() {
  const send = (window as unknown as { __filmed(batch: unknown): void }).__filmed;

  if (top !== self || !send) return;

  const home = Math.random().toString(36).slice(2, 6);

  const ids = new Map<Element, string>();

  let [batch, watched, looked, sent]: [unknown[], Element[], number, number] = [[], [], -1000, 0];

  const nameOf = (el: Element) => {
    const words = (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 24);

    const kind = [...el.classList].slice(0, 2).map((c) => `.${c}`);

    return `${el.localName}${el.id ? `#${el.id}` : kind.join('')}${words ? ` "${words}"` : ''}`;
  };

  /** Pictures, headings, buttons and whatever has a background of its own. */
  const choose = () => {
    const list: [Element, number][] = [];

    for (const el of document.querySelectorAll('body *')) {
      const { width, height } = el.getBoundingClientRect();

      if (width * height < 400) continue;
      if (!/^(img|video|canvas|svg|iframe|h1|h2|h3|button)$/.test(el.localName)) {
        const { backgroundColor, backgroundImage, borderTopWidth } = getComputedStyle(el);

        if (/^rgba\(.*, 0\)$/.test(backgroundColor) && backgroundImage === 'none' && borderTopWidth === '0px') continue;
      }
      if (!el.parentElement?.closest('svg')) list.push([el, width * height]);
      if (list.length > 2000) break;
    }
    watched = list
      .sort((a, b) => b[1] - a[1])
      .slice(0, 120)
      .map(([el]) => el);
  };

  const look = (t: number) => {
    requestAnimationFrame(look);
    if (!document.body) return;
    if (t - looked > 300) {
      choose();
      looked = t;
    }

    const animated = new Set(
      document
        .getAnimations()
        .filter((a) => a.playState === 'running')
        .map((a) => (a.effect as KeyframeEffect | null)?.target)
    );

    /** How much it's seen, and whether something is moving it. Both also come from what it's in. */
    const seen = new Map<Element, [number, boolean]>();

    const stateOf = (el: Element | null): [number, boolean] => {
      if (!el) return [1, false];

      const known = seen.get(el);

      if (known) return known;

      const [around, moving] = stateOf(el.parentElement);

      const state: [number, boolean] = [Number(getComputedStyle(el).opacity) * around, moving || animated.has(el)];

      seen.set(el, state);
      return state;
    };

    const names: Record<string, string> = {};

    const things = watched.flatMap((el) => {
      if (!el.isConnected || !el.checkVisibility({ visibilityProperty: true })) return [];

      const { x, y, width, height } = el.getBoundingClientRect();

      if (y > innerHeight || y + height < 0 || x > innerWidth || x + width < 0) return [];

      let id = ids.get(el);

      if (!id) {
        id = `${home}${ids.size}`;
        ids.set(el, id);
        names[id] = nameOf(el);
      }

      const [opacity, busy] = stateOf(el);

      return [[id, ...[x, y, width, height].map(Math.round), Math.round(100 * opacity) / 100, busy]];
    });

    batch.push({ page: home, t: performance.timeOrigin + t, scroll: Math.round(scrollY), things, names });
    if (t - sent < 250) return;
    sent = t;
    send(batch);
    batch = [];
  };

  requestAnimationFrame(look);
}

/** How many places a picture is wide, to find flashes in it, and to tell two pictures apart. */
const [FINE, ROUGH] = [320, 64];

/** Runs in an empty page: how bright each place in every picture is, 0 to 255, and the flashes in all of them. */
async function measure(
  pictures: string[],
  times: number[],
  viewport: Look['viewport'],
  [fine, rough]: number[],
  find: typeof flashesIn
) {
  const read = (across: number) => {
    const down = Math.round((across * viewport.height) / viewport.width);

    const ctx = new OffscreenCanvas(across, down).getContext('2d', { willReadFrequently: true });

    if (!ctx) throw new Error('No canvas.');
    ctx.imageSmoothingQuality = 'high';
    return {
      grid: [across, down],
      light(img: HTMLImageElement) {
        ctx.drawImage(img, 0, 0, across, down);

        const { data } = ctx.getImageData(0, 0, across, down);

        return Uint8Array.from({ length: across * down }, (_, i) => {
          const [r, g, b] = [linear[data[4 * i]], linear[data[4 * i + 1]], linear[data[4 * i + 2]]];

          return Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
        });
      }
    };
  };

  const linear = Array.from({ length: 256 }, (_, v) => 255 * (v / 255) ** 2.2);

  const [all, some] = [read(fine), read(rough)];

  const [close, far]: [Uint8Array[], number[][]] = [[], []];

  for (const base64 of pictures) {
    const img = new Image();

    img.src = `data:image/jpeg;base64,${base64}`;
    await img.decode();
    close.push(all.light(img));
    far.push([...some.light(img)]);
  }
  return { grid: some.grid, light: far, flashes: find(close, times, all.grid, viewport) };
}

const whatOf = (s: Step) =>
  s.click !== undefined
    ? `click ${s.click}`
    : s.hover !== undefined
      ? `hover ${s.hover}`
      : s.key !== undefined
        ? `press ${s.key}`
        : s.scroll !== undefined
          ? `scroll ${s.scroll}`
          : s.scrollTo !== undefined
            ? `scroll to ${s.scrollTo}`
            : '';

/** Does one of the steps, the way somebody at the page would. */
async function act(page: Page, step: Step) {
  const point = async (selector: string) => {
    const el = page.locator(selector).first();

    const box = await el
      .waitFor({ state: 'visible', timeout: 4000 })
      .then(() => el.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => {}))
      .then(() => el.boundingBox())
      .catch(() => null);

    if (!box) throw new StudioError(`Nothing on the page is ${selector}, or it can't be seen.`);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 5 });
  };

  if (step.click !== undefined) {
    await point(step.click);
    await page.mouse.down();
    await page.mouse.up();
  } else if (step.hover !== undefined) await point(step.hover);
  else if (step.key !== undefined) await page.keyboard.press(step.key);
  else if (step.scroll !== undefined) {
    const { height } = page.viewportSize() as { height: number };

    const count = Math.max(1, Math.round((Math.abs(step.scroll) * SCREEN) / 16));

    for (let i = 0; i < count; i++) {
      await page.mouse.wheel(0, (step.scroll * height) / count);
      await page.waitForTimeout(12);
    }
  } else if (step.scrollTo !== undefined) {
    const found = await page.evaluate((q) => {
      const el = document.querySelector(q);

      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return !!el;
    }, step.scrollTo);

    if (!found) throw new StudioError(`Nothing on the page is ${step.scrollTo}.`);
  }
  if (step.wait !== undefined) await page.waitForTimeout(step.wait);
}

export interface Look {
  viewport: { width: number; height: number };
  steps: Step[];
  /** As for somebody who asked for less motion. */
  calm?: boolean;
}

/**
 * Films a page while somebody does something on it, or while it opens. Gives a sheet with the pictures in which the most
 * happens, and what was wrong with the motion between them.
 */
export async function film(browser: Browser, url: string, { viewport, steps, calm }: Look) {
  const long = steps.reduce((sum, s) => sum + (s.wait ?? 0) + Math.abs(s.scroll ?? 0) * SCREEN, 0);

  if (long > MOST) throw new StudioError(`That is ${Math.round(long / 1000)} s. A film is at most ${MOST / 1000} s.`);

  const context = await browser.newContext({ viewport, reducedMotion: calm ? 'reduce' : 'no-preference' });

  try {
    const page = await context.newPage();

    const samples: Sample[] = [];

    const names: Record<string, string> = {};

    const said: string[] = [];

    page.on('console', (m) => {
      const file = m.text().startsWith('Failed to load') ? `: ${m.location().url.split('#')[0]}` : '';

      if (/^(warning|error)$/.test(m.type())) said.push(`${m.text().split('\n')[0].slice(0, 200)}${file}`);
    });
    page.on('pageerror', (e) => said.push(e.message.split('\n')[0]));
    await context.exposeFunction('__filmed', (batch: (Sample & { names: Record<string, string> })[]) => {
      for (const { names: more, ...sample } of batch) {
        Object.assign(names, more);
        samples.push(sample);
      }
    });
    await context.addInitScript(watch);

    const cdp = await context.newCDPSession(page);

    const shots: { t: number; jpeg: string }[] = [];

    cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
      shots.push({ t: 1000 * (metadata.timestamp ?? Date.now() / 1000), jpeg: data });
      cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
    });

    const start = () =>
      cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, maxWidth: 640, maxHeight: 640 });

    const arrive = async () => {
      const res = await page.goto(url, { waitUntil: 'load', timeout: 30_000 });

      if (res && !res.ok()) throw new StudioError(`The site answered ${res.status()}.`);
    };

    let began: number;

    const did: { t: number; what: string }[] = [];

    if (steps.length) {
      await arrive();
      // Until what it does by itself at the start is over.
      await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(1200);
      await start();
      await page.waitForTimeout(150);
      began = Date.now();
      for (const step of steps) {
        const what = whatOf(step);

        if (what) did.push({ t: Date.now() - began, what });
        await act(page, step);
      }
      if (steps.at(-1)?.wait === undefined) await page.waitForTimeout(AFTER);
    } else {
      await start();
      began = Date.now();
      await arrive();
      await page.waitForTimeout(2500);
    }

    const length = Date.now() - began;

    // What it saw last is still on its way.
    await page.waitForTimeout(300);
    await cdp.send('Page.stopScreencast');

    const frames = shots
      .map((s) => ({ ...s, t: s.t - began }))
      .filter((s, i, all) => s.t <= length && (s.t >= 0 || !all[i + 1] || all[i + 1].t > 0))
      .map((s) => ({ ...s, t: Math.max(0, Math.round(s.t)) }));

    if (!frames.length) throw new Error('The browser gave no pictures of the page.');

    const desk = await context.browser()?.newPage();

    if (!desk) throw new Error('The browser closed.');
    try {
      const given = [frames.map((v) => v.jpeg), frames.map((v) => v.t), viewport, [FINE, ROUGH]];

      const { grid, light, flashes } = (await desk.evaluate(
        `(${measure})(...${JSON.stringify(given)}, ${flashesIn})`
      )) as Awaited<ReturnType<typeof measure>>;

      const { moments, ...found } = find({
        pictures: frames.map((v, i) => ({ t: v.t, light: light[i] })),
        flashes,
        grid,
        viewport,
        names,
        samples: samples.map((s) => ({ ...s, t: s.t - began })).filter((s) => s.t >= 0 && s.t <= length),
        most: PICTURES
      });

      const { picture } = await sheet(
        desk,
        moments.map((i) => ({ about: `${frames[i].t} ms`, png: Buffer.from(frames[i].jpeg, 'base64') })),
        SHEET
      );

      return { ...found, length, did, said: [...new Set(said)].slice(0, 5), picture };
    } finally {
      await desk.close();
    }
  } finally {
    await context.close();
  }
}

/** What Claude reads of a film. */
export function told({
  length,
  did,
  still,
  jumps,
  pops,
  swaps,
  flash,
  blink,
  slow,
  said
}: Awaited<ReturnType<typeof film>>) {
  const found = [
    ...jumps.map((v) => `Jumps, ${v}.`),
    ...pops.map((v) => `There or gone at once, ${v}.`),
    ...swaps.map((v) => `Two things swap in one place, ${v}. One thing that changes reads better.`),
    ...(flash
      ? [`Flashes ${flash.count} times within a second from ${flash.t} ms on. More than three can cause seizures.`]
      : []),
    ...(blink ? [`One ${blink.to} picture in between at ${blink.t} ms.`] : []),
    ...(slow
      ? [
          `Stutters: ${slow.count} ${slow.count > 1 ? 'frames' : 'frame'} took over 50 ms, the longest ${Math.round(slow.ms)} ms at ${Math.round(slow.t)} ms.`
        ]
      : [])
  ];

  return [
    `${(length / 1000).toFixed(1)} s. ${did.length ? did.map((d) => `${d.t} ms: ${d.what}`).join(', ') : 'From when it starts to load'}.`,
    ...(still
      ? ['Nothing on the page changed.']
      : found.length
        ? found
        : ['Nothing jumps, flashes, stutters or vanishes. Look at the pictures for the rest.']),
    ...(said.length ? [`The page says: ${said.join(' | ')}`] : [])
  ].join('\n');
}
