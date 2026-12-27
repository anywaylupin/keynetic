import { copyFile, mkdir, readdir, rm, rmdir, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import type { Browser } from 'playwright-core';
import { headOf } from '../engine/index.ts';
import { StudioError } from './error.ts';
import { readyFile } from './guides.ts';
import { MARKUP, read } from './website.ts';

export interface Explosion {
  /** What's in the middle of the universe: an element that's on the page, or words. */
  inside?: string;
  title?: string;
  text?: string;
  link?: { text: string; href: string };
  /** What starts it when pressed, in place of the part itself. */
  trigger?: string;
  /** A tall part of the page: scrolling through it runs through the explosion. */
  track?: string;
  night?: string;
  fire?: string;
}

/** Where its files are, next to the page or in the folder that a build copies as it is. */
const FOLDER = 'keynetic';

const NOTE = 'An explosion made with Keynetic. Delete this block and its pictures to take it out.';

/** Its own kind of block, so that taking out animations leaves it, and the other way around. */
const BLOCK = /(?<![ \t])[ \t]*<!-- keynetic-explosion:start (\w+) [\s\S]*?keynetic-explosion:end -->(?:\r?\n)?/g;

const BY_HAND = 'Put it in by hand then, as read_guide keynetic-explosion says.';

const isFolder = (path: string) =>
  stat(path).then(
    (s) => s.isDirectory(),
    () => false
  );

const escaped = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string
  );

/** Where files go that come with this page, and what the page calls that place. */
async function placeFor(file: string, base: string) {
  if (!MARKUP.test(file))
    throw new StudioError(`${basename(file)} isn't an HTML page that this can be added to. ${BY_HAND}`);

  for (let at = dirname(file), i = 0; i < 4 && at !== dirname(at); at = dirname(at), i++) {
    if (!(await stat(join(at, 'package.json')).catch(() => null))) continue;
    for (const name of ['public', 'static']) {
      const folder = join(at, name);

      // A page in there is served from there.
      if ((await isFolder(folder)) && !file.startsWith(folder))
        return { folder: join(folder, FOLDER), address: `${base}${FOLDER}/` };
    }
    // Only a page that has to be built first gets that folder, as others are served the way they are.
    if (/<script\b[^>]*\ssrc=["']?\/?src\//i.test(await read(file)))
      return { folder: join(at, 'public', FOLDER), address: `${base}${FOLDER}/` };
    break;
  }
  if (!/\.html?$/i.test(file))
    throw new StudioError(`I don't know which folder of this website is served with ${basename(file)}. ${BY_HAND}`);

  const [, to] = /<base\b[^>]*?\shref=["']?([^"'\s>]+)/i.exec(await read(file)) ?? [];

  if (to && !/^\.?\/?$/.test(to))
    throw new StudioError(
      `This page's <base> sends all its addresses to ${to}, so files next to it aren't found. ${BY_HAND}`
    );
  return { folder: join(dirname(file), FOLDER), address: `${FOLDER}/` };
}

/** The end of the page's body, where a block can have things to see in it. */
function endOf(html: string) {
  const start = headOf(html);

  const at = html.toLowerCase().lastIndexOf('</body');

  if (at < start) return html.length;

  let end = at;

  while (/[ \t]/.test(html[end - 1] ?? '')) end--;
  return end;
}

/** What people see on the website: everything but http(s), mail and addresses within it could run a script. */
const SAFE = /^(?:https?:|mailto:|[/#?.]|[\w-]+(?:[/.#?]|$))/i;

function insideOf(id: string, { inside, title, text, link }: Explosion) {
  if (inside) return { selector: inside, html: [] };
  if (!title && !text && !link) return { html: [] };
  if (link && (!SAFE.test(link.href) || /^\w+script:/i.test(link.href)))
    throw new StudioError(`${link.href} isn't an address to link to.`);

  // The website's own colours are for its own background.
  const light = 'style="color:inherit"';

  return {
    selector: `#keynetic-${id}`,
    html: [
      `<div id="keynetic-${id}" style="text-align:center" hidden>`,
      ...(title ? [`  <h2 ${light}>${escaped(title)}</h2>`] : []),
      ...(text ? [`  <p ${light}>${escaped(text)}</p>`] : []),
      ...(link ? [`  <p><a href="${escaped(link.href)}" ${light}>${escaped(link.text)}</a></p>`] : []),
      '</div>'
    ]
  };
}

export interface Pictures {
  wide: Buffer;
  phone?: Buffer;
}

/** Only what was written here. Other pages of the website can have explosions of their own. */
async function dropPictures(folder: string, ids: string[]) {
  for (const id of ids)
    for (const name of [`${id}.webp`, `${id}-phone.webp`]) await rm(join(folder, name), { force: true });
}

/** Writes the explosion's files, and its block into the page in place of the one that was there. */
export async function addExplosion(
  file: string,
  { id, part, base, pictures, ...options }: Explosion & { id: string; part: string; base: string; pictures: Pictures }
) {
  const { folder, address } = await placeFor(file, base);

  const { selector, html } = insideOf(id, options);

  const attributes = {
    src: `${address}explosion.js`,
    'data-explode': part,
    'data-picture': `${address}${id}.webp`,
    'data-phone': pictures.phone && `${address}${id}-phone.webp`,
    'data-inside': selector,
    'data-trigger': options.trigger,
    'data-track': options.track,
    'data-night': options.night,
    'data-fire': options.fire
  };

  const list = Object.entries(attributes).flatMap(([name, v]) => (v ? [`${name}="${escaped(v)}"`] : []));

  const before = await read(file);

  // Also one that was made for this part in another chat, or two would lie on top of each other.
  const old = [...before.matchAll(BLOCK)]
    .filter(([block, of]) => of === id || block.includes(`data-explode="${escaped(part)}"`))
    .map(([, of]) => of);

  const text = before.replace(BLOCK, (block, of) => (old.includes(of) ? '' : block));

  const at = endOf(text);

  const block = [
    ...(at === text.length && at > 0 && !text.endsWith('\n') ? [''] : []),
    `<!-- keynetic-explosion:start ${id} ${NOTE} -->`,
    ...html,
    `<script type="module" ${list.join(' ')}></script>`,
    '<!-- keynetic-explosion:end -->',
    ''
  ]
    .join('\n')
    .replaceAll('\n', before.includes('\r\n') ? '\r\n' : '\n');

  const files = [
    { name: 'explosion.js' },
    { name: `${id}.webp`, data: pictures.wide },
    ...(pictures.phone ? [{ name: `${id}-phone.webp`, data: pictures.phone }] : [])
  ];

  await mkdir(folder, { recursive: true });
  for (const { name, data } of files) {
    if (data) await writeFile(join(folder, name), data);
    else await copyFile(readyFile('keynetic-explosion', name), join(folder, name));
  }
  // Only now, so the page never asks for something that isn't there.
  await writeFile(file, text.slice(0, at) + Buffer.from(block).toString('latin1') + text.slice(at), 'latin1');
  await dropPictures(
    folder,
    old.filter((of) => of !== id)
  );
  return files.map(({ name }) => join(folder, name));
}

/** Takes a page's explosion out again with its files, or all of them when it has none of its own there. */
export async function takeExplosion(file: string, id: string, base: string) {
  const before = await read(file);

  const blocks = [...before.matchAll(BLOCK)].map(([, of]) => of);

  const gone = blocks.includes(id) ? [id] : blocks;

  if (!gone.length) throw new StudioError(`There is no explosion in ${file}.`);

  const { folder } = await placeFor(file, base);

  await writeFile(
    file,
    before.replace(BLOCK, (block, of) => (gone.includes(of) ? '' : block)),
    'latin1'
  );
  await dropPictures(folder, gone);

  const left = await readdir(folder).catch(() => [] as string[]);

  if (!left.some((name) => name.endsWith('.webp'))) await rm(join(folder, 'explosion.js'), { force: true });
  // Goes only when it's empty.
  await rmdir(folder).catch(() => {});
}

/** The part as it looks on the website itself, twice as sharp, in a usual window and on a phone. */
export async function picturesOf(browser: Browser, url: string, part: string, others: string[]): Promise<Pictures> {
  const take = async (viewport: { width: number; height: number }) => {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 2, reducedMotion: 'reduce' });

    try {
      const page = await context.newPage();

      await page.goto(url, { waitUntil: 'load', timeout: 30_000 });
      await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
      await page.evaluate(() => document.fonts.ready.then(() => {}));

      const missing = await page.evaluate((list) => list.filter((q) => !document.querySelector(q)), [part, ...others]);

      if (missing.length) throw new StudioError(`Nothing on the page is ${missing.join(' or ')}.`);

      const el = page.locator(part).first();

      if (!(await el.isVisible())) return;

      const png = (await el.screenshot({ animations: 'disabled', timeout: 10_000 })).toString('base64');

      const empty = await context.newPage();

      const webp = await empty.evaluate(async (data) => {
        const img = new Image();

        img.src = `data:image/png;base64,${data}`;
        await img.decode();

        const canvas = document.createElement('canvas');

        // As large as every graphics card takes it.
        const k = Math.min(1, 4096 / Math.max(img.width, img.height));

        canvas.width = Math.round(img.width * k);
        canvas.height = Math.round(img.height * k);
        canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/webp', 0.86).split(',')[1];
      }, png);

      return Buffer.from(webp, 'base64');
    } finally {
      await context.close();
    }
  };

  const [wide, phone] = await Promise.all([take({ width: 1280, height: 800 }), take({ width: 390, height: 844 })]);

  if (!wide)
    throw new StudioError(`${part} can't be seen in a window of 1280 x 800, so there is nothing to take a picture of.`);
  return { wide, phone };
}
