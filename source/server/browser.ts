import { isUtf8 } from 'node:buffer';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { Browser, BrowserContext, LaunchOptions, Page } from 'playwright-core';
import { type Folder, fileAt, type Place, typeOf } from '../engine/index.ts';
import { StudioError } from './error.ts';

/** Chrome with its own sandbox, which Playwright leaves off: any website can be opened in it. */
async function start(options: LaunchOptions) {
  // Half of the time it takes to start, so it waits for the first page.
  const { chromium } = await import('playwright-core');

  return chromium.launch({ ...options, chromiumSandbox: true }).catch((e: Error) => {
    // Most containers have none to give, and neither has root.
    if (process.platform !== 'linux' || !/sandbox/i.test(e.message)) throw e;
    console.error("Chrome can't start its sandbox here, so pages run without it.");
    return chromium.launch(options);
  });
}

/**
 * The browser the server drives. It uses the Chrome or Edge already on the machine, so there is
 * no extra download; set KEYNETIC_BROWSER to a Chromium executable to pick another one.
 */
export async function launchBrowser(headless = true, ...more: string[]): Promise<Browser> {
  const path = process.env.KEYNETIC_BROWSER;

  // A window as big as the pages in it are read at, with room for its bars.
  const options = { headless, args: ['--window-size=1296,820', ...more] };

  if (path)
    return start({ ...options, executablePath: path }).catch((e: Error) => {
      throw new StudioError(
        `KEYNETIC_BROWSER names ${path}, and that doesn't start. Name a Chromium browser there, or take the setting out to use Chrome or Edge. (${e.message.split('\n')[0]})`
      );
    });

  const errors: string[] = [];

  for (const channel of ['chrome', 'msedge', 'chromium']) {
    try {
      return await start({ ...options, channel });
    } catch (e) {
      errors.push(`${channel}: ${(e as Error).message.split('\n')[0]}`);
    }
  }
  throw new StudioError(
    `No Chromium browser found. Install Chrome or Edge, or set KEYNETIC_BROWSER to a Chromium executable.\n${errors.join('\n')}`
  );
}

/** A browser that draws with the graphics card, for as long as `work` takes: without that, WebGL is too slow to film. */
export async function withGraphics<T>(work: (browser: Browser) => Promise<T>) {
  const browser = await launchBrowser(true, '--enable-gpu', '--ignore-gpu-blocklist');

  try {
    return await work(browser);
  } finally {
    await browser.close();
  }
}

let agent: Promise<string> | undefined;

/** esbuild options for the in-page agent; the package build uses the same ones. */
export const AGENT_BUILD = {
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'chrome120',
  logLevel: 'silent'
} as const;

/**
 * The in-page agent (engine included) as one script. The published package ships it prebuilt as
 * agent.js next to the server; from source it's bundled once per process.
 */
export function agentScript() {
  agent ??= readFile(new URL('./agent.js', import.meta.url), 'utf8').catch(async () => {
    const { build } = await import('esbuild');

    const r = await build({
      ...AGENT_BUILD,
      entryPoints: [fileURLToPath(new URL('./page/agent.ts', import.meta.url))],
      write: false
    });

    return r.outputFiles[0].text;
  });
  return agent;
}

let panel: Promise<string> | undefined;

/** The panel that chats show, as one page. Like the agent, it's built once from source and published as a file. */
export function panelPage() {
  panel ??= readFile(new URL('./panel.html', import.meta.url), 'utf8').catch(async () =>
    (await import('./panel/build.ts')).buildPanel()
  );
  return panel;
}

/** Fetches from Node: no CORS, and local files work. Failures come back as a status. */
export async function fetchAsset(url: string) {
  try {
    if (url.startsWith('file:')) {
      const bytes = await readFile(fileURLToPath(url));

      return {
        status: 200,
        type: typeOf(new URL(url).pathname) ?? 'application/octet-stream',
        base64: bytes.toString('base64')
      };
    }

    const res = await fetch(url);

    if (!res.ok) return { status: res.status, type: '', base64: '' };
    return {
      status: 200,
      type: res.headers.get('content-type')?.split(';')[0] ?? '',
      base64: Buffer.from(await res.arrayBuffer()).toString('base64')
    };
  } catch {
    return { status: 502, type: '', base64: '' };
  }
}

/** Like `fetchAsset`, but gets what the page got: with its sign-in, and the fonts Google only sends to a browser. */
export async function fetchAsPage(context: BrowserContext, url: string) {
  try {
    const res = await context.request.get(url);

    if (!res.ok()) return { status: res.status(), type: '', base64: '' };
    return {
      status: 200,
      type: res.headers()['content-type']?.split(';')[0] ?? '',
      base64: (await res.body()).toString('base64')
    };
  } catch {
    return { status: 502, type: '', base64: '' };
  }
}

/** A folder that opens like a website, at an address that only exists in the browser. */
export interface Site extends Pick<Place, 'base'> {
  origin: string;
  folder: Folder;
}

/** What a web host would answer an address of the site with, or null. */
export async function answer({ folder, base }: Site, url: string) {
  try {
    const found = await fileAt(folder, base, decodeURIComponent(new URL(url).pathname));

    if (!found) return null;
    return {
      type: typeOf(found.file) ?? 'application/octet-stream',
      bytes: Buffer.from(await found.blob.arrayBuffer())
    };
  } catch {
    // An address with a % that means nothing.
    return null;
  }
}

/** Answers what a site's pages ask for from its files, so that nothing has to listen on a port. */
export async function serve(context: BrowserContext, site: Site, missing?: Set<string>) {
  const here = `${site.origin}/**`;

  // The windows people see all share one context, and the same page can be shown twice.
  await context.unroute(here);
  await context.route(here, async (route) => {
    const url = route.request().url();

    const { pathname } = new URL(url);

    // An app has addresses that no file is at. Hosts answer those with its one page.
    const app = route.request().isNavigationRequest() && !/\.[^/]+$/.test(pathname);

    const got = (await answer(site, url)) ?? (app ? await answer(site, site.origin + site.base) : null);

    if (!got) missing?.add(pathname);

    const text = got?.type.startsWith('text/') && isUtf8(got.bytes) ? '; charset=utf-8' : '';

    await route
      .fulfill(
        got
          ? { contentType: got.type + text, body: got.bytes }
          : { status: 404, contentType: 'text/plain', body: `There is no ${pathname} in this folder.` }
      )
      // The page was closed in the meantime.
      .catch(() => {});
  });
}

/** What a canvas gave as a data: URL. */
const bytesOf = (drawn: string) => Buffer.from(drawn.slice(drawn.indexOf(',') + 1), 'base64');

/** A picture of the page, with what to mark on it. */
export interface Shot {
  /** Written above it. */
  about: string;
  png: Buffer;
  /** Layers with their place on it: left, top, width and height. */
  marks?: { id: string; box: number[]; also?: boolean }[];
}

/** About how many pixels each picture on a sheet gets, and how wide the sheet may be before some models shrink it. */
export const SHEETS = {
  one: { area: 784 * 441, across: 1554 },
  page: { area: 560 * 315, across: 1126 },
  frames: { area: 384 * 216, across: 1554 }
};

/**
 * Pictures of the same size together in one small one, and whether they all show the same. Claude pays for a picture
 * by its size, so this is most of what makes a look at a page cheap. `page` is an empty one to draw it in.
 */
export async function sheet(page: Page, shots: Shot[], size: { area: number; across: number }) {
  const { drawn, same } = await page.evaluate(
    async ({ list, area, across }) => {
      const pictures = await Promise.all(
        list.map(async ({ png }) => {
          const img = new Image();

          img.src = `data:image/png;base64,${png}`;
          await img.decode();
          return img;
        })
      );

      const [{ width, height }] = pictures;

      const w = Math.round(Math.min(width, Math.sqrt((area * width) / height)));

      const k = w / width;

      const h = Math.round(height * k);

      const [gap, bar, tag] = [6, 18, 14];

      const cols = Math.max(1, Math.min(list.length, Math.floor((across + gap) / (w + gap))));

      const canvas = document.createElement('canvas');

      canvas.width = cols * (w + gap) - gap;
      canvas.height = Math.ceil(list.length / cols) * (bar + h + gap) - gap;

      // Without this, the browser would change how it scales pictures after the first few are read back.
      const ctx = canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;

      ctx.fillStyle = '#111';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingQuality = 'high';

      let before: Uint8ClampedArray | undefined;

      let same = true;

      for (const [i, { about, marks = [] }] of list.entries()) {
        const left = (i % cols) * (w + gap);

        const top = Math.floor(i / cols) * (bar + h + gap) + bar;

        ctx.save();
        ctx.fillStyle = '#fff';
        ctx.font = '600 13px system-ui';
        ctx.fillText(about, left + 5, top - 5, w - 10);
        ctx.beginPath();
        ctx.rect(left, top, w, h);
        ctx.clip();
        ctx.drawImage(pictures[i], left, top, w, h);

        const now = ctx.getImageData(left, top, w, h).data;

        // Along the edge of something cut off, colours differ by a shade that nobody sees.
        same &&= !before || now.every((v, at) => Math.abs(v - (before as Uint8ClampedArray)[at]) < 8);
        before = now;
        ctx.font = '700 12px system-ui';
        for (const { id, box, also } of marks) {
          // Inside the picture, or the lines of what's as wide as the screen wouldn't show.
          const [x, y] = [Math.max(1, box[0] * k), Math.max(1, box[1] * k)];

          const [right, bottom] = [Math.min(w - 1, (box[0] + box[2]) * k), Math.min(h - 1, (box[1] + box[3]) * k)];

          const wide = ctx.measureText(id).width + 6;

          const across = left + Math.min(x, w - wide);

          // On top of something small it would cover it.
          const down = top + (bottom - y < 40 && y > tag ? y - tag : y);

          ctx.fillStyle = ctx.strokeStyle = also ? '#0a7cff' : '#ff2d78';
          ctx.lineWidth = 2;
          ctx.strokeRect(left + x, top + y, right - x, bottom - y);
          ctx.fillRect(across, down, wide, tag);
          ctx.fillStyle = '#fff';
          ctx.fillText(id, across + 3, down + 11);
        }
        ctx.restore();
      }
      return { drawn: canvas.toDataURL('image/jpeg', 0.85), same };
    },
    { ...size, list: shots.map((s) => ({ ...s, png: s.png.toString('base64') })) }
  );

  return { picture: bytesOf(drawn), same };
}

/** Puts screenshots of the same size below each other in one JPEG. `page` is an empty one to draw it in. */
export async function strip(page: Page, frames: Buffer[]) {
  const drawn = await page.evaluate(
    async (list) => {
      const pictures = await Promise.all(
        list.map(async (base64) => {
          const img = new Image();

          img.src = `data:image/jpeg;base64,${base64}`;
          await img.decode();
          return img;
        })
      );

      const [{ width, height }] = pictures;

      const canvas = document.createElement('canvas');

      canvas.width = width;
      canvas.height = pictures.length * (height + 2);

      const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;

      for (const [i, img] of pictures.entries()) {
        const top = i * (height + 2);

        ctx.drawImage(img, 0, top);
        // Its last line again, so that nothing of the next one shows when the strip lands between two pixels.
        ctx.drawImage(img, 0, height - 1, width, 1, 0, top + height, width, 2);
      }
      return canvas.toDataURL('image/jpeg', 0.75);
    },
    frames.map((f) => f.toString('base64'))
  );

  return bytesOf(drawn);
}
