import type { Browser, CDPSession, Page } from 'playwright-core';
import { atAddress, type Whereabouts } from './address.ts';
import { type Shot, sheet, withGraphics } from './browser.ts';
import { StudioError } from './error.ts';

/** A phone from a few years ago, on a line like many people have on the way. */
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };

const LINE = { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 0.75e6 / 8 };

const SLOWER = 4;

/** How many KB come over that line in a second. */
const KB_A_SECOND = 200;

export interface File {
  url: string;
  /** document, stylesheet, script, image, font and so on. */
  kind: string;
  /** What came over the line, in KB. */
  kb: number;
  /** When it was asked for, and when it was there, in ms. */
  from: number;
  to: number;
  /** Nothing is drawn before it's there. */
  blocks: boolean;
  zipped: boolean;
  /** How long browsers keep it, in seconds. */
  keeps: number;
  /** How much of a script never ran, 0 to 1. */
  unused?: number;
}

export interface Measured {
  /** On this computer: how it's packed and kept says nothing then about the real host. */
  local: boolean;
  first: number;
  /** The largest thing in the window. */
  main: { t: number; name: string; url: string; lazy: boolean; hurry: boolean };
  files: File[];
  /** Whether there's anything to see without scripts. */
  empty: boolean;
  pictures: { url: string; has: number; needs: number }[];
  /** Fonts whose words can't be seen until they're there. */
  hiding: string[];
  shift: { sum: number; names: string[] };
  /** How long scripts kept the page from answering, in ms. */
  busy: number;
}

const kb = (n: number) => `${n < 10 ? n.toFixed(1) : Math.round(n)} KB`;

const s = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

const nameOf = (url: string) => {
  const { host, pathname } = new URL(url);

  const last = pathname.split('/').pop() ?? '';

  // Names like "css" say nothing by themselves.
  return last.includes('.') ? last : `${host}/${last}`;
};

const some = (files: { url: string }[], about: (f: never) => string = () => '') =>
  files
    .slice(0, 3)
    .map((f) => `${nameOf(f.url)}${about(f as never)}`)
    .join(', ') + (files.length > 3 ? ` and ${files.length - 3} more` : '');

/** A name that changes with what's in the file, so nobody ever has to ask for it again: app-B7vz61Mx.js, app.3f9a01bc.js. */
const hashed = (url: string) => {
  const [, end = ''] = /[.-]([\w-]{8,})\.(?:js|css|woff2?|avif|webp|png|jpe?g|svg)$/.exec(new URL(url).pathname) ?? [];

  return [/(?:^|-)(?=[a-f]*\d)(?=\d*[a-f])[\da-f]{8,}$/i, /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])[\w-]{8}$/].some((r) =>
    r.test(end)
  );
};

/** What to fix, the most time first. */
export function advice(m: Measured) {
  const list: { gain: number; what: string }[] = [];

  const add = (gain: number, what: string) => list.push({ gain, what });

  const page = m.files.find((f) => f.kind === 'document');

  const host = page && new URL(page.url).host;

  const [start, sum] = [page?.to ?? 0, (files: File[]) => files.reduce((all, f) => all + f.kb, 0)];

  const others = m.files.filter((f) => f !== page);

  if (m.empty)
    add(
      m.main.t - start,
      `Nothing can be seen until scripts ran. Put the first screen into the HTML itself (read_guide keynetic-loading, part first-screen).`
    );

  const blocking = others.filter((f) => f.blocks);

  const wait = Math.max(0, ...blocking.map((f) => f.to)) - start;

  if (wait > 300) {
    const away = [...new Set(blocking.map((f) => new URL(f.url).host))].filter((h) => h !== host);

    add(
      wait,
      `Nothing is drawn before ${some(blocking)} ${blocking.length > 1 ? 'are' : 'is'} there: ${s(wait)}. Put the styles of the first screen into the page, and give scripts defer or type="module".${away.length ? ` What comes from ${away.join(' and ')} needs a line of its own first: keep it on your own server.` : ''}`
    );
  }

  const unused = others
    // What comes after the main part is in nobody's way.
    .filter((f) => (f.unused ?? 0) * f.kb > 20 && f.from < m.main.t)
    .sort((a, b) => b.kb * (b.unused ?? 0) - a.kb * (a.unused ?? 0));

  if (unused.length) {
    const spare = unused.reduce((all, f) => all + f.kb * (f.unused ?? 0), 0);

    add(
      (1000 * spare) / KB_A_SECOND,
      `${kb(spare)} of script never ran: ${some(unused, (f: File) => ` (${Math.round(100 * (f.unused ?? 0))}% of ${kb(f.kb)})`)}. Load it with import() when it's needed.`
    );
  }

  const main = m.files.find((f) => f.url === m.main.url);

  if (m.main.lazy)
    add(
      1000,
      `The largest picture, ${nameOf(m.main.url)}, waits because of loading="lazy". Take that away from what's in the first screen.`
    );
  else if (main && main.from - start > 400)
    add(
      main.from - start,
      `The largest picture, ${nameOf(main.url)}, is only asked for after ${s(main.from)}. Name it in the HTML${m.main.hurry ? '' : ' with fetchpriority="high"'}, not in a stylesheet or a script.`
    );

  const large = m.pictures
    .map((p) => ({ ...p, kb: m.files.find((f) => f.url === p.url)?.kb ?? 0 }))
    .filter((p) => p.kb > 30 && p.has > 2 * p.needs)
    .map((p) => ({ ...p, spare: p.kb * (1 - p.needs / p.has) }))
    .sort((a, b) => b.spare - a.spare);

  if (large.length)
    add(
      (1000 * large.reduce((all, p) => all + p.spare, 0)) / KB_A_SECOND,
      `Larger than they're shown: ${some(large, (p: { kb: number; has: number; needs: number }) => ` (${kb(p.kb)}, ${Math.round(p.has / p.needs)} times the pixels)`)}. Give srcset and sizes.`
    );

  const old = others.filter(
    (f) => f.kind === 'image' && f.kb > 40 && /\.(png|jpe?g|gif)$/i.test(new URL(f.url).pathname)
  );

  if (old.length)
    add(
      (500 * sum(old)) / KB_A_SECOND,
      `${some(old, (f: File) => ` (${kb(f.kb)})`)}: about half as large as webp or avif.`
    );

  const fonts = others.filter((f) => f.kind === 'font');

  if (fonts.length > 3 || sum(fonts) > 120)
    add(
      (500 * sum(fonts)) / KB_A_SECOND,
      `${fonts.length} font files, ${kb(sum(fonts))}. Keep one or two as woff2, with only the letters the site uses.`
    );
  if (m.hiding.length)
    add(
      600,
      `The words in ${m.hiding.slice(0, 3).join(', ')} can't be seen until the font is there. Give it font-display: swap.`
    );

  const plain = m.local
    ? []
    : others.concat(page ?? []).filter((f) => /document|stylesheet|script/.test(f.kind) && !f.zipped && f.kb > 5);

  if (plain.length)
    add(
      (700 * sum(plain)) / KB_A_SECOND,
      `Sent without being zipped: ${some(plain, (f: File) => ` (${kb(f.kb)})`)}. Switch on brotli or gzip.`
    );

  const asked = m.local ? [] : others.filter((f) => hashed(f.url) && new URL(f.url).host === host && f.keeps < 2.6e6);

  if (asked.length)
    add(
      200,
      `Asked for again on every visit, though their names change with what's in them: ${some(asked)}. Send Cache-Control: public, max-age=31536000, immutable.`
    );
  if (m.shift.sum > 0.1)
    add(
      500 + 1000 * m.shift.sum,
      `Things move while it loads (${m.shift.sum.toFixed(2)}, good is under 0.1): ${m.shift.names.join(', ') || 'unknown'}. Give pictures width and height, and keep room for what comes later.`
    );
  if (m.busy > 300)
    add(m.busy, `Scripts keep it from answering for ${s(m.busy)}. Do less at the start, or in smaller parts.`);
  return list.sort((a, b) => b.gain - a.gain).map((x) => x.what);
}

/** Runs in the page before anything else. */
function watch() {
  // biome-ignore lint/suspicious/noExplicitAny: only this file reads it
  const seen: any = { main: { t: 0, name: '', url: '', lazy: false, hurry: false }, shift: 0, names: [], busy: 0 };

  // biome-ignore lint/suspicious/noExplicitAny: these entries have no types yet
  const on = (type: string, see: (entry: any) => void) =>
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) see(entry);
    }).observe({ type, buffered: true });

  const name = (el?: Element | null) =>
    el ? `${el.localName}${el.id ? `#${el.id}` : el.classList[0] ? `.${el.classList[0]}` : ''}` : '';

  on('largest-contentful-paint', (e) => {
    seen.main = {
      t: e.startTime,
      name: name(e.element),
      url: e.url,
      lazy: e.element?.getAttribute('loading') === 'lazy',
      hurry: e.element?.getAttribute('fetchpriority') === 'high'
    };
  });
  on('layout-shift', (e) => {
    if (e.hadRecentInput) return;
    seen.shift += e.value;
    for (const { node } of e.sources ?? []) {
      const who = name(node?.nodeType === 1 ? node : node?.parentElement);

      if (who && !seen.names.includes(who) && seen.names.length < 4) seen.names.push(who);
    }
  });
  on('longtask', (e) => {
    seen.busy += e.duration - 50;
  });
  Object.assign(window, { __loading: seen });
}

/** Runs in the page at the end. */
function look() {
  // biome-ignore lint/suspicious/noExplicitAny: from `watch`
  const seen = (window as any).__loading;

  const paint = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0;

  const blocks = (
    performance.getEntriesByType('resource') as (PerformanceResourceTiming & { renderBlockingStatus?: string })[]
  )
    .filter((e) => e.renderBlockingStatus === 'blocking')
    .map((e) => e.name);

  const pictures = [...document.images].flatMap((img) => {
    const { width, height } = img.getBoundingClientRect();

    if (!img.currentSrc || !width || !height || /\.svg|^data:/.test(img.currentSrc)) return [];
    return [
      { url: img.currentSrc, has: img.naturalWidth * img.naturalHeight, needs: width * height * devicePixelRatio ** 2 }
    ];
  });

  const hiding = [...document.fonts]
    .filter((f) => f.status === 'loaded' && /^(auto|block)$/.test(f.display))
    .map((f) => f.family.replace(/["']/g, ''));

  return { ...seen, paint, blocks, pictures, hiding: [...new Set(hiding)] };
}

/** Everything that came over the line, by when it was asked for. */
async function listen(cdp: CDPSession) {
  const files = new Map<string, File>();

  let start = 0;

  await cdp.send('Network.enable');
  cdp.on('Network.requestWillBeSent', ({ requestId, request, timestamp, type }) => {
    start ||= timestamp;
    if (!/^https?:/.test(request.url)) return;
    files.set(requestId, {
      url: request.url,
      kind: (type ?? 'other').toLowerCase(),
      kb: 0,
      from: 1000 * (timestamp - start),
      to: 0,
      blocks: false,
      zipped: false,
      keeps: 0
    });
  });
  cdp.on('Network.responseReceived', ({ requestId, response }) => {
    const file = files.get(requestId);

    if (!file) return;

    const head = Object.fromEntries(Object.entries(response.headers).map(([k, v]) => [k.toLowerCase(), v]));

    file.zipped = !!head['content-encoding'];
    file.keeps = Number(/max-age=(\d+)/.exec(head['cache-control'] ?? '')?.[1] ?? 0);
  });
  cdp.on('Network.loadingFinished', ({ requestId, encodedDataLength, timestamp }) => {
    const file = files.get(requestId);

    if (!file) return;
    file.kb = encodedDataLength / 1000;
    file.to = 1000 * (timestamp - start);
  });
  return files;
}

const settled = async (page: Page, url: string) => {
  const res = await page.goto(url, { waitUntil: 'load', timeout: 45_000 }).catch((e: Error) => {
    // What's there by then is what people got too.
    if (e.name !== 'TimeoutError') throw e;
  });

  if (res && !res.ok()) throw new StudioError(`The site answered ${res.status()}.`);
  await page.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => {});
};

/** On a fast line: which scripts were for nothing, and whether there's anything without them. */
async function without(browser: Browser, url: string) {
  const [first, second] = [
    await browser.newContext(PHONE),
    await browser.newContext({ ...PHONE, javaScriptEnabled: false })
  ];

  const unusedIn = async () => {
    const page = await first.newPage();

    await page.coverage.startJSCoverage();
    await settled(page, url);

    const unused = new Map<string, number>();

    for (const { url: at, source, functions } of await page.coverage.stopJSCoverage()) {
      if (!source || at === page.url()) continue;

      const ran = new Uint8Array(source.length).fill(1);

      // From the outside in, so what's inside has the last word.
      for (const { ranges } of functions)
        for (const { startOffset, endOffset, count } of ranges) ran.fill(count ? 1 : 0, startOffset, endOffset);
      unused.set(at, 1 - ran.reduce((sum, v) => sum + v, 0) / source.length);
    }
    return unused;
  };

  const emptyIn = async () => {
    const page = await second.newPage();

    await settled(page, url);
    return page.evaluate(() => {
      for (const el of document.querySelectorAll('noscript')) el.remove();

      const words = (document.body?.innerText ?? '').trim().length;

      return (
        words < 30 &&
        ![...document.querySelectorAll('img, svg, video')].some((el) => el.clientWidth * el.clientHeight > 2000)
      );
    });
  };

  try {
    const [unused, empty] = await Promise.all([unusedIn(), emptyIn()]);

    return { unused, empty };
  } finally {
    await Promise.all([first.close(), second.close()]);
  }
}

/** When people look at the clock, in ms. */
const LOOKS = [500, 1000, 2000, 4000];

/** Opens a page like somebody with a slow phone who was never there. */
export async function loading(where: Whereabouts) {
  return atAddress(where, async (url, local) => {
    const { unused, empty } = await withGraphics((browser) => without(browser, url));

    // In a browser of its own: what the graphics card still does for a page that's gone keeps the next one waiting.
    return withGraphics(async (browser) => {
      const context = await browser.newContext(PHONE);

      const page = await context.newPage();

      const cdp = await context.newCDPSession(page);

      const files = await listen(cdp);

      await cdp.send('Network.emulateNetworkConditions', LINE);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: SLOWER });
      await page.addInitScript(watch);

      const shots: { t: number; jpeg: string }[] = [];

      cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
        shots.push({ t: 1000 * (metadata.timestamp ?? Date.now() / 1000), jpeg: data });
        cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
      });
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 70, maxWidth: 390, maxHeight: 844 });
      await settled(page, url);
      // Scripts can be busy for long after everything is there, and nothing is drawn in that time.
      await page
        .waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length > 0, undefined, {
          timeout: 20_000
        })
        .catch(() => {
          throw new StudioError('Nothing was drawn on this page within 20 s after it had loaded.');
        });
      await page.waitForTimeout(500);

      const { main, shift, names, busy, paint, blocks, pictures, hiding } = await page.evaluate(look);

      const began = await page.evaluate(() => performance.timeOrigin);

      await cdp.send('Page.stopScreencast');

      // What was in the window before belongs to the empty tab.
      const drawn = shots.map((v) => ({ ...v, t: v.t - began })).filter((v) => v.t > 0);

      const last = drawn.at(-1);

      const seen: Shot[] = [...LOOKS, Number.POSITIVE_INFINITY].flatMap((t) => {
        if (last && t !== Number.POSITIVE_INFINITY && t >= last.t) return [];

        const shot = drawn.findLast((v) => v.t <= t);

        const about = t === Number.POSITIVE_INFINITY ? 'In the end' : s(t);

        return shot ? [{ about, png: Buffer.from(shot.jpeg, 'base64') }] : [];
      });

      const measured: Measured = {
        local,
        first: paint,
        main,
        files: [...files.values()].map((f) => ({ ...f, blocks: blocks.includes(f.url), unused: unused.get(f.url) })),
        empty,
        pictures,
        hiding,
        shift: { sum: shift, names },
        busy
      };

      return {
        ...measured,
        picture: seen.length ? (await sheet(page, seen, { area: 195 * 422, across: 1200 })).picture : null
      };
    });
  });
}

/** What Claude reads of it. */
export function report(m: Measured) {
  const kinds = Object.entries(Object.groupBy(m.files, (f) => f.kind))
    .map(([kind, files = []]) => ({ kind, count: files.length, kb: files.reduce((sum, f) => sum + f.kb, 0) }))
    .sort((a, b) => b.kb - a.kb);

  const all = kinds.reduce((sum, k) => sum + k.kb, 0);

  const todo = advice(m);

  return [
    `On a slow phone (1.6 Mbit/s, 150 ms away, a processor ${SLOWER} times slower than this one), on a first visit:`,
    `First seen after ${s(m.first)}${m.first > 1850 ? ' (good is under 1.8 s)' : ''}. Main part there after ${s(m.main.t)}${m.main.name ? ` (${m.main.name})` : ''}${m.main.t > 2550 ? ', good is under 2.5 s' : ''}.`,
    `${kb(all)} in ${m.files.length} files: ${kinds
      .slice(0, 5)
      .map((k) => `${k.kind} ${kb(k.kb)}`)
      .join(', ')}.`,
    ...(m.local ? ['It was read from this computer, so how the web host zips and keeps files is not checked.'] : []),
    '',
    ...(todo.length
      ? ['What to fix, the most time first:', ...todo.map((t, i) => `${i + 1}. ${t}`)]
      : ['Nothing stands out that would make it faster.'])
  ].join('\n');
}
