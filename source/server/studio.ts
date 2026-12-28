import { randomBytes } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import type { Browser, BrowserContext, Page } from 'playwright-core';
import {
  type AnimSpec,
  DEFAULT_SPEC,
  EASINGS,
  fromFolder,
  type Keys,
  type Layer,
  NONE,
  PRESETS,
  SAMPLES,
  type Sample,
  type Track,
  withBase
} from '../engine/index.ts';
import { atAddress } from './address.ts';
import { type ArtifactFile, LIMITS, label, MB, madeHere, unpack } from './artifact.ts';
import {
  agentScript,
  answer,
  fetchAsPage,
  fetchAsset,
  launchBrowser,
  SHEETS,
  type Shot,
  type Site,
  serve,
  sheet,
  strip,
  withGraphics
} from './browser.ts';
import { check, type Moments } from './checks.ts';
import { holdDrawings, take, visit, wake } from './copy.ts';
import { StudioError } from './error.ts';
import { addExplosion, type Explosion, picturesOf, takeExplosion } from './explosion.ts';
import { film } from './film.ts';
import { findLocal, type Local, onDisk } from './folder.ts';
import { pairsOf, readFrames } from './frames.ts';
import { forget, type Kept, keep, keptIn, recall } from './kept.ts';
import { z } from './libraries.ts';
import { liveScript } from './live.ts';
import { endOf, type Mood, moods, ORDER, type Part } from './motion.ts';
import type { About, Piece } from './panel/messages.ts';
import { type Moving, type Proposal, plan, proposalHtml } from './proposal.ts';
import { exportRetimeCss, type Retime, retimeCss, unlessCalm } from './retime.ts';
import { addBlock, fileFor, hasBlock, madeUp, takeBlocks } from './website.ts';

export interface OpenInput {
  url?: string;
  /** An HTML file, or the folder of a website. */
  path?: string;
  /** Which page of the folder. */
  page?: string;
  html?: string;
  sample?: string;
  /** The page that's in the window `signIn` opened. */
  window?: boolean;
  viewport?: string;
}

interface Session extends Kept {
  page: Page;
  /** The page as it was sent: original markup, with a <base> for pages from a URL or file. */
  source: string;
  /** Read from the window, where somebody may have signed in. */
  signedIn: boolean;
  layers: Layer[];
  /** Its markup for the panel, zipped and in pieces. The changes aren't in there, so it stays the same. */
  pieces?: Promise<string[]>;
}

export interface LayerRow extends Layer {
  animation: string | null;
  override?: object;
  retime?: Retime;
}

type Patch = Partial<AnimSpec> & {
  /** Claude's own, as CSS, in place of a preset. */
  keyframes?: string;
};

/** A part of a moment. */
export interface Step extends Patch {
  targets: string[];
  /** Between one target and the next, in milliseconds. */
  stagger?: number;
}

/** What `export` with format "state" writes: enough to reapply the work with `apply_state`. */
export interface StudioState {
  from: string;
  viewport: string;
  overrides: Record<string, AnimSpec>;
  retimes: Record<string, Retime>;
}

export const parseViewport = (v: string) => {
  const m = /^(\d{2,5})\s*[x×]\s*(\d{2,5})$/i.exec(v.trim());

  if (!m) throw new StudioError(`Viewport "${v}" should look like 1280x720.`);
  return { width: Number(m[1]), height: Number(m[2]) };
};

function isPreset(name: string) {
  if (!Object.hasOwn(PRESETS, name))
    throw new StudioError(`No preset "${name}". Presets: ${Object.keys(PRESETS).join(', ')}.`);
}

/** An animation in an answer, where the keyframes themselves would take up a lot of room. */
const brief = ({ keys, times, direction, and, ...spec }: AnimSpec): object => ({
  ...spec,
  ...(spec.repeat === 'count' && { times }),
  ...(direction !== 'normal' && { direction }),
  ...(keys && { animates: Object.keys(keys) }),
  ...(and && { and: and.map(brief) })
});

const MAX_FRAMES = 8;

/** When all but the loops is over, in milliseconds. */
const OVER = 60_000;

const WEBSITE = /^https?:/i;

/** What's around a layer in a picture of it, in pixels. */
const AROUND = 24;

/** Between one picture and the next in a proposal, in milliseconds. */
const STEP = 80;

/** The most pictures of one screen in a proposal, after the first. A longer animation gets them further apart. */
const MOST_STEPS = 24;

/** How the changes do on the website itself, after they were added to its file. */
export interface OnWebsite {
  /** What the browser said, when the page didn't open. */
  why?: string;
  /** Selectors that don't find their element there. */
  missing: string[];
  /** Selectors of what plays something else there. */
  other: string[];
  /** Of the page at the other size. There is none while nothing of it is on the website yet. */
  picture?: Buffer;
}

export interface ArtifactInput {
  as: 'page' | 'proposal';
  /** The person said that the website is theirs. */
  mine?: boolean;
  title?: string;
  about?: string;
  by?: string;
}

export const USUAL = '1280x720';

/** The other size to look at a page in: a phone's, or a desktop's for one that was made for phones. */
const OTHER = {
  phone: { width: 390, height: 844 },
  desktop: { width: 1280, height: 720 }
};

const time = z.number().min(-600_000).max(600_000);

const DIRECTION = z.enum(['normal', 'reverse', 'alternate', 'alternate-reverse']);

const SPEC = z.object({
  preset: z.string().max(200),
  duration: time.min(0),
  delay: time,
  easing: z.string(),
  repeat: z.enum(['once', 'count', 'forever']),
  times: z.number().min(0),
  direction: DIRECTION,
  keys: z
    .record(
      z.string(),
      z.array(z.object({ at: z.number().min(0).max(1), value: z.string(), easing: z.string().optional() })).min(1)
    )
    .optional(),
  fill: z.enum(['none', 'forwards', 'backwards', 'both']).optional(),
  when: z.enum(['load', 'scroll']).optional()
});

/** Changes that were exported. The file can be somebody else's, and what's in it goes into pages. */
const STATE = z.object({
  overrides: z.record(z.string(), SPEC.extend({ and: z.array(SPEC).optional() })).default({}),
  retimes: z
    .record(
      z.string(),
      z.object({
        duration: time.min(0).optional(),
        delay: time.optional(),
        easing: z.string().optional(),
        iterations: z.union([z.number().min(0), z.literal('infinite')]).optional(),
        direction: DIRECTION.optional()
      })
    )
    .default({})
});

/** Apps don't hand the panel an answer of more than about 150,000 characters. */
const PIECE = 100_000;

/** The biggest page for the panel, in pieces. */
const MOST_PIECES = 100;

/** How many files or pages to name. */
const MOST_LISTED = 20;

const LOADING = { waitUntil: 'load', timeout: 30_000 } as const;

/** A folder at an address of its own, so that two of them can be open at once. */
const siteOf = (id: string, { dir, parts, place }: Local): Site => ({
  origin: `http://${id}.localhost`,
  folder: onDisk(join(dir, place.root), parts),
  base: place.base
});

/** Puts a page's markup at the address it came from, so its pictures and fonts still load. */
async function put(page: Page, url: string, source: string) {
  await page.route('**/*', (r) =>
    r.request().isNavigationRequest() && r.request().frame() === page.mainFrame()
      ? r.fulfill({ contentType: 'text/html; charset=utf-8', body: source })
      : r.fallback()
  );
  // Going to where it already is wouldn't load it again.
  await (page.url() === 'about:blank' ? page.goto(url, LOADING) : page.reload(LOADING));
  await page.evaluate(await agentScript());
}

const idsOf = (parts: Part[]) => parts.map((p) => p.id);

/** The layers that something was changed on. */
const changedOf = ({ overrides, retimes }: Pick<Kept, 'overrides' | 'retimes'>) => [
  ...Object.keys(overrides),
  ...Object.keys(retimes)
];

/** Screens further down worth a picture: each starts at a part, and together they show as many parts as they can. */
function stops(parts: Part[], height: number, most: number) {
  const list: Part[] = [];

  for (const p of parts)
    if (p.lower && (!list.length || p.box[1] > (list.at(-1) as Part).box[1] + height * 0.75)) list.push(p);
  return idsOf(list.slice(0, most));
}

interface Loaded extends Pick<Session, 'source' | 'from' | 'local'> {
  notes: string[];
  /** The other pages in its folder. */
  pages?: string[];
  /** Files it asked for that aren't there. */
  missing?: Set<string>;
}

/** Puts the page in the browser, with the agent in it, and returns its source for exports. URLs and files load from where they live. */
async function load(
  page: Page,
  id: string,
  input: OpenInput,
  sample: Sample | null | undefined,
  window: Page | undefined
): Promise<Loaded> {
  const agent = await agentScript();

  if (window) {
    const url = window.url();

    if (!/^https?:/i.test(url)) throw new StudioError('There is no website in the window yet.');
    await window.evaluate(wake);

    const source = withBase(await take(window), url);

    await page.context().addCookies(await window.context().cookies());
    await put(page, url, source);
    return { source, from: url, notes: ['A copy of what the window shows now, without its scripts.'] };
  }

  if (input.url === undefined && input.path === undefined) {
    const source = sample?.html ?? (input.html as string);

    await page.setContent(source, LOADING);
    await page.evaluate(agent);
    return { source, from: sample ? `sample:${sample.id}` : 'inline html', notes: [] };
  }

  const path = input.path ?? (/^file:/i.test(input.url as string) ? fileURLToPath(input.url as string) : undefined);

  const found = path === undefined ? undefined : await findLocal(path, input.page);

  const missing = new Set<string>();

  let url = input.url as string;

  if (found?.local) {
    const site = siteOf(id, found.local);

    await serve(page.context(), site, missing);
    url = site.origin + found.local.place.address;
  } else if (found) {
    url = pathToFileURL(found.file).href;
    page.on('requestfailed', (r) => r.url().startsWith('file:') && missing.add(r.url()));
  }

  if (!/^(https?|file):/i.test(url)) throw new StudioError('url must be http(s) or file.');

  const got = await visit(page, url).catch((e: Error) => {
    if (!/answered (401|403|429)/.test(e.message)) throw e;
    throw new StudioError(
      `${e.message} It may need a sign-in, or turn away browsers that nobody is sitting at. With sign_in the person can open it themselves in a window, and you read it from there. They can also save the page in their own browser and give you the file.`
    );
  });

  const loaded = {
    from: found ? pathToFileURL(found.file).href : url,
    local: found?.local,
    pages: found?.pages,
    missing
  };

  const notes = found?.notes ?? [];

  const sent = found ? await readFile(found.file, 'utf8') : got;

  const same = sent && withBase(sent, page.url());

  await page.evaluate(agent);
  if (same && (await page.evaluate(`window.__keynetic.asSent(${JSON.stringify(same)})`)))
    return { ...loaded, source: same, notes };

  // Scripts built or changed the page. Keep what they made, without them: an export starts from the source, and
  // has to find the same layers there.
  const source = withBase(await take(page), page.url());

  await put(page, page.url(), source);
  return {
    ...loaded,
    source,
    notes: [...notes, 'Scripts built this page, so it is a picture of what they made, without them.']
  };
}

/** Open pages in one shared headless browser, each with its own overrides. */
export class Studio {
  private browser: Promise<Browser> | undefined;

  private sessions = new Map<string, Session>();

  /** Pages on their way back into the browser. */
  private returning = new Map<string, Promise<Session>>();

  /** Where pages are kept, for when Claude was closed. */
  private shelf: string;

  private writing: Promise<void> = Promise.resolve();

  /** The windows people see. They start signed out everywhere, and forget everything when they close. */
  private front: Promise<BrowserContext> | undefined;

  private hidden: boolean;

  /** `hidden` keeps the windows off the screen, for tests. */
  constructor(hidden = false, home = process.env.KEYNETIC_HOME || join(homedir(), '.keynetic')) {
    this.hidden = hidden;
    this.shelf = join(home, 'pages');
  }

  /** Opens a browser for them the first time. */
  windows() {
    this.front ??= launchBrowser(this.hidden)
      .then((b) => {
        b.on('disconnected', () => {
          this.front = undefined;
        });
        return b.newContext({ viewport: null, bypassCSP: true });
      })
      .catch((e) => {
        this.front = undefined;
        throw e;
      });
    return this.front;
  }

  private launch() {
    this.browser ??= launchBrowser()
      .then((b) =>
        b.on('disconnected', () => {
          this.browser = undefined;
        })
      )
      .catch((e) => {
        this.browser = undefined;
        throw e;
      });
    return this.browser;
  }

  /** An empty tab, signed out of everything. `strict` ones keep to a page's security policy, as visitors' browsers do. */
  private async tab(viewport: Session['viewport'], strict = false) {
    const context = await (await this.launch()).newContext({ viewport, bypassCSP: !strict, serviceWorkers: 'block' });

    await context.addInitScript(holdDrawings);

    const page = await context.newPage();

    page.on('close', () => void context.close().catch(() => {}));
    return page;
  }

  async close() {
    const [b, f] = [this.browser, this.front];

    this.browser = undefined;
    this.front = undefined;
    await this.writing.catch(() => {});
    this.sessions.clear();
    if (f)
      await (await f)
        .browser()
        ?.close()
        .catch(() => {});
    if (b) await (await b).close().catch(() => {});
  }

  /** A page by its id. One from before Claude was closed comes back by itself. */
  async get(id: string) {
    const s = this.sessions.get(id);

    if (s && !s.page.isClosed()) return s;

    const back = this.returning.get(id) ?? this.bring(id, s).finally(() => this.returning.delete(id));

    this.returning.set(id, back);
    return back;
  }

  /** Puts a page back in the browser, from `gone` when only its tab was closed. */
  private async bring(id: string, gone: Session | undefined) {
    const was = gone ?? (await recall(this.shelf, id));

    if (!was) throw new StudioError(`No page "${id}". Open one with open_page, or find it with list_pages.`);

    const page = await this.tab(was.viewport);

    try {
      const s: Session = { signedIn: false, ...was, page, layers: [] };

      if (s.local) await serve(page.context(), siteOf(id, s.local));
      if (/^about:/.test(s.url)) {
        await page.setContent(s.source, LOADING);
        await page.evaluate(await agentScript());
      } else await put(page, s.url, s.source);
      s.layers = await this.call<Layer[]>(s, 'scan');
      await this.tidy(s);
      await this.call(s, 'apply', s.overrides, retimeCss(s.retimes));
      this.sessions.set(id, s);
      return s;
    } catch (e) {
      await page.close().catch(() => {});
      throw e;
    }
  }

  /** Keeps a page on this computer, except for what was read behind a sign-in. */
  private save(s: Session) {
    const { id, title, from, url, local, file, viewport, overrides, retimes, parts, moment } = s;

    // One after the other, or an older version could end up over a newer one.
    this.writing = this.writing
      .catch(() => {})
      .then(() =>
        s.signedIn || !this.sessions.has(id)
          ? undefined
          : keep(
              this.shelf,
              { id, title, from, url, local, file, viewport, overrides, retimes, parts, moment },
              s.source
            )
      );
    return this.writing;
  }

  private call<T>(s: Session, fn: string, ...args: unknown[]): Promise<T> {
    // A string, not a closure, so nothing from the Node-side build leaks into the page.
    return s.page.evaluate(`window.__keynetic.${fn}(...${JSON.stringify(args)})`) as Promise<T>;
  }

  /** Clears a website of cookie notices and the like, which pictures would show in place of the page. */
  private tidy = async (s: Session) => (WEBSITE.test(s.from) ? this.call<string[]>(s, 'tidy') : []);

  /** An empty page next to a page, to draw or to pack something in. */
  private async desk<T>(s: Session, work: (desk: Page) => Promise<T>) {
    const page = await s.page.context().newPage();

    try {
      return await work(page);
    } finally {
      await page.close();
    }
  }

  async open(input: OpenInput) {
    const given = [input.url, input.path, input.html, input.sample, input.window || undefined].filter(
      (v) => v !== undefined
    );

    if (given.length !== 1) throw new StudioError('Give exactly one of url, path, html, sample or window.');
    if (input.page !== undefined && input.path === undefined)
      throw new StudioError('page goes with a folder. Give the folder as path.');

    // The newest tab: signing in often opens another one.
    const window = input.window ? (await this.front)?.pages().at(-1) : undefined;

    if (input.window && !window) throw new StudioError('No window is open. sign_in opens one.');

    const sample =
      input.sample !== undefined ? SAMPLES.find((x) => x.id === input.sample || x.file === input.sample) : null;

    if (input.sample !== undefined && !sample)
      throw new StudioError(`No sample "${input.sample}". Samples: ${SAMPLES.map((x) => x.id).join(', ')}.`);

    const viewport = parseViewport(input.viewport ?? sample?.viewport ?? USUAL);

    // Not a number that counts up: every Claude chat has a server of its own, and they keep their pages in one place.
    const id = `p${randomBytes(3).toString('hex')}`;

    const page = await this.tab(viewport);

    try {
      const { source, from, local, notes, pages = [], missing } = await load(page, id, input, sample, window);

      const session: Session = {
        id,
        page,
        url: page.url(),
        title: await page.title(),
        source,
        from,
        local,
        signedIn: !!window,
        viewport,
        layers: [],
        overrides: {},
        retimes: {},
        parts: {}
      };

      session.layers = await this.call<Layer[]>(session, 'scan');

      const away = await this.tidy(session);

      if (away.length)
        notes.push(`Left out of the pictures, because it covers the page: ${[...new Set(away)].join(', ')}.`);
      if (hasBlock(source))
        notes.push('Animations that add_to_website put in are part of it. Its undo takes them out.');
      if (!window && /<input\b[^>]*\stype=["']?password/i.test(source))
        notes.push(
          'It asks for a password. If it stands in front of the page you want, open that one with sign_in instead.'
        );
      this.sessions.set(id, session);
      await this.save(session).catch((e: Error) =>
        notes.push(`It could not be kept on this computer (${e.message}), so it is gone once Claude closes.`)
      );

      const lost = [...(missing ?? [])].filter((f) => !f.endsWith('/favicon.ico'));

      if (lost.length && local?.parts !== false)
        notes.push(
          'Some files were not found. If this page is part of a website, open the folder of the whole website as path, with this page as page.'
        );

      return {
        pageId: id,
        from,
        title: session.title,
        note: notes.join(' ') || undefined,
        missing: lost.length ? lost.slice(0, MOST_LISTED) : undefined,
        pages: pages.length ? pages.slice(0, MOST_LISTED) : undefined,
        viewport: `${viewport.width}x${viewport.height}`,
        layerCount: session.layers.length,
        animated: await this.layers(id, { animatedOnly: true })
      };
    } catch (e) {
      await page.close().catch(() => {});
      throw e;
    }
  }

  async layers(id: string, opts: { query?: string; animatedOnly?: boolean } = {}): Promise<LayerRow[]> {
    const s = await this.get(id);

    const q = opts.query?.toLowerCase();

    return (await this.call<LayerRow[]>(s, 'describe'))
      .map((r) => ({ ...r, override: s.overrides[r.id] && brief(s.overrides[r.id]), retime: s.retimes[r.id] }))
      .filter((r) => !opts.animatedOnly || r.animation || r.override)
      .filter((r) => !q || r.label.toLowerCase().includes(q) || r.selector.toLowerCase().includes(q));
  }

  /** What stands at a point of the screen, given as shares of its width and height, from the top layer outwards. */
  async at(id: string, [x, y]: number[], scrollTo?: string) {
    const s = await this.get(id);

    const from = scrollTo === undefined ? null : (await this.targets(id, [scrollTo]))[0];

    await this.call(s, 'seek', OVER);

    const found = await this.there(s, from, () => this.call<(Layer & { box: number[] })[]>(s, 'at', x, y));

    await this.call(s, 'restart');
    return found.slice(0, MAX_FRAMES).map(({ id: layer, label: name, box }) => ({ id: layer, label: name, box }));
  }

  /** Layer ids, from ids as given or from CSS selectors resolved in the page. */
  async targets(id: string, targets: string[]) {
    const s = await this.get(id);

    const known = new Set(s.layers.map((l) => l.id));

    const ids = new Set<string>();

    for (const t of targets) {
      if (known.has(t)) {
        ids.add(t);
        continue;
      }

      let found: string[];

      try {
        found = await this.call<string[]>(s, 'resolve', t);
      } catch {
        throw new StudioError(`"${t}" is neither a layer id nor a valid CSS selector.`);
      }
      if (found.length === 0) throw new StudioError(`"${t}" matches no layer on the page.`);
      for (const f of found) ids.add(f);
    }
    return [...ids];
  }

  /** Easing as a label from `EASINGS` ("Back out") or any CSS timing function the browser accepts. */
  async easing(id: string, value: string) {
    const named = EASINGS.find((e) => e.label.toLowerCase() === value.trim().toLowerCase());

    if (named) return named.value;
    if (!(await this.call<boolean>(await this.get(id), 'supports', 'animation-timing-function', value)))
      throw new StudioError(
        `"${value}" is not a CSS easing. Use a cubic-bezier(), steps(), a keyword or one of: ${EASINGS.map((e) => e.label).join(', ')}.`
      );
    return value;
  }

  private async apply(s: Session) {
    await this.call(s, 'apply', s.overrides, retimeCss(s.retimes));
    // open_page says so when there's no room for it.
    await this.save(s).catch(() => {});
  }

  /** Keyframes that this page's browser takes, with easings it knows. They can come from anywhere. */
  private async checked(id: string, keys: Keys): Promise<Keys> {
    const bad = await this.call<[string, string][]>(await this.get(id), 'refused', pairsOf(keys));

    if (bad.length)
      throw new StudioError(
        `The browser doesn't take ${bad.map((pair) => pair.join(': ')).join('; ')}. Check names and units.`
      );

    const easings = new Map<string, string>();

    for (const { easing } of Object.values(keys).flat())
      if (easing && !easings.has(easing)) easings.set(easing, await this.easing(id, easing));

    return Object.fromEntries(
      Object.entries(keys).map(([property, list]) => [
        property,
        list.map((k) => (k.easing ? { ...k, easing: easings.get(k.easing) } : k))
      ])
    );
  }

  /** An animation as it was asked for, once it's sure that the page can play it. */
  private async read(id: string, { keyframes, ...patch }: Patch): Promise<Partial<AnimSpec>> {
    if (patch.preset !== undefined) isPreset(patch.preset);
    if (patch.preset !== undefined && keyframes !== undefined)
      throw new StudioError('Give preset or keyframes, not both.');

    const spec = { ...patch };

    if (spec.easing !== undefined) spec.easing = await this.easing(id, spec.easing);
    if (keyframes !== undefined) {
      const { preset, keys } = readFrames(keyframes);

      Object.assign(spec, { preset, keys: await this.checked(id, keys) });
    }
    return spec;
  }

  async setAnimation(id: string, targets: string[], patch: Patch) {
    const s = await this.get(id);

    const spec = await this.read(id, patch);

    const ids = await this.targets(id, targets);

    for (const t of ids) {
      // Only its timing stays when it gets other keyframes.
      const { keys, and, ...before } = s.overrides[t] ?? DEFAULT_SPEC;

      s.overrides[t] = { ...before, ...(!spec.preset && { ...(keys && { keys }), ...(and && { and }) }), ...spec };
      // A retime is for the page's own keyframes, which these replace.
      delete s.retimes[t];
    }
    await this.apply(s);
    return Object.fromEntries(ids.map((t) => [t, brief(s.overrides[t])]));
  }

  async retime(id: string, targets: string[], patch: Retime) {
    const s = await this.get(id);

    const r = { ...patch };

    if (r.easing !== undefined) r.easing = await this.easing(id, r.easing);

    const ids = await this.targets(id, targets);

    for (const t of ids) {
      s.retimes[t] = { ...s.retimes[t], ...r };
      delete s.overrides[t];
    }
    await this.apply(s);
    return Object.fromEntries(ids.map((t) => [t, s.retimes[t]]));
  }

  async clear(id: string, targets: string[] | 'all') {
    const s = await this.get(id);

    const gone = targets === 'all' ? changedOf(s) : await this.targets(id, targets);

    this.drop(s, gone);
    await this.apply(s);
    return { cleared: gone.length, left: changedOf(s).length };
  }

  private drop(s: Session, ids: string[]) {
    for (const t of ids) {
      delete s.overrides[t];
      delete s.retimes[t];
    }
    if (s.moment) s.moment = { ...s.moment, ids: s.moment.ids.filter((t) => !ids.includes(t)) };
    if (!s.moment?.ids.length) s.moment = undefined;
  }

  /** The page's main parts, measured at rest: before an entrance its element is see-through, moved or cut off. */
  private async measure(s: Session) {
    await this.call(s, 'apply', {}, '');
    await this.call(s, 'seek', OVER);

    const parts = await this.call<Part[]>(s, 'outline');

    s.parts = Object.fromEntries(parts.map((p) => [p.id, p.part]));
    return parts;
  }

  /** The page's main parts with a picture of them, and the sets that would move them. */
  async suggest(id: string) {
    const s = await this.get(id);

    const parts = await this.measure(s);

    const shots: Shot[] = [];

    // Four pictures fill a sheet.
    for (const from of [null, ...stops(parts, s.viewport.height, 3)]) {
      const here = parts.filter((p) => !p.lower === (from === null));

      shots.push(
        await this.there(s, from, async () => ({
          about: from === null ? 'First screen' : `Scrolled to ${from}`,
          png: await this.shoot(s),
          marks: (await this.call<{ id: string; box: number[] }[]>(s, 'onScreen', idsOf(here))).map((m) => ({
            ...m,
            also: here.find((p) => p.id === m.id)?.also
          }))
        }))
      );
    }
    await this.apply(s);
    return { parts, sets: moods(parts), ...(await this.sheet(s, shots, SHEETS.page)) };
  }

  /** Puts one of the sets on the page's main parts, in place of what they had. */
  async use(id: string, mood: Mood) {
    const s = await this.get(id);

    const parts = await this.measure(s);

    const { overrides, end } = moods(parts)[mood];

    const changed = Object.keys(overrides);

    if (!changed.length) {
      await this.apply(s);
      throw new StudioError(
        'Nothing on the page is free to animate: the page moves its main parts itself, or none were found. retime_animation, make_moment and set_animation still work on any layer.'
      );
    }
    this.drop(s, [...(s.moment?.ids ?? []), ...idsOf(parts)]);
    Object.assign(s.overrides, overrides);
    s.moment = { ids: changed, playful: mood === 'playful' || undefined };
    await this.apply(s);

    const shots = end
      ? await this.frames(
          s,
          [0, 0.3, 0.6, 1].map((x) => Math.round(end * x))
        )
      : [];

    // Halfway in, so it shows what moves.
    for (const from of stops(parts, s.viewport.height, 4)) shots.push(...(await this.frames(s, [250], from)));
    return {
      layers: changed,
      end,
      problems: await this.problems(id),
      ...(await this.sheet(s, shots))
    };
  }

  /** Puts one moment on the page, in place of the one before or of a set. Other changes stay. */
  async moment(id: string, idea: string, steps: Step[]) {
    const s = await this.get(id);

    const overrides: Record<string, AnimSpec> = {};

    for (const { targets, stagger = 0, ...step } of steps) {
      const spec = { ...DEFAULT_SPEC, ...(await this.read(id, step)) };

      for (const [i, t] of (await this.targets(id, targets)).entries()) {
        const one = { ...spec, delay: spec.delay + i * stagger };

        const before = overrides[t];

        // A second one on the same layer leaves it alone until it starts.
        overrides[t] = before ? { ...before, and: [...(before.and ?? []), { ...one, fill: 'forwards' }] } : one;
      }
    }

    const changed = Object.keys(overrides);

    this.drop(s, [...(s.moment?.ids ?? []), ...changed]);
    Object.assign(s.overrides, overrides);
    s.moment = { ids: changed, idea };
    await this.apply(s);

    const { end, shots } = await this.story(s, overrides, MAX_FRAMES);

    const problems = await this.problems(id);

    const { picture, same } = await this.sheet(s, shots);

    if (same)
      problems.unshift(
        'Nothing can be seen moving. It may be covered, or have the same colour behind it. Try the layer around it: list_layers with at names it.'
      );
    return { layers: changed, end, problems, picture };
  }

  /** Frames of some changes from start to end: of the first screen, or of the first one that waits for scrolling. */
  private async story(s: Session, overrides: Session['overrides'], count: number) {
    const all = Object.entries(overrides);

    const first = all.filter(([, { when }]) => when !== 'scroll');

    const end = Math.max(...(first.length ? first : all).flatMap(([, spec]) => [spec, ...(spec.and ?? [])]).map(endOf));

    const times = Array.from({ length: count }, (_, i) => Math.round((end * i) / (count - 1)));

    return { end, shots: await this.frames(s, times, first.length ? null : all[0][0]) };
  }

  /** What a designer would send back about the changes on a page. */
  async problems(id: string) {
    const s = await this.get(id);

    if (!Object.keys(s.overrides).length) return [];
    if (!Object.keys(s.parts).length) await this.measure(s);

    const watched = [
      ...new Set([
        ...Object.keys(s.overrides),
        ...Object.keys(s.parts).filter((p) => /^(headline|button)$/.test(s.parts[p]))
      ])
    ];

    const seen = async (at: number) => {
      await this.call(s, 'seek', at);
      return this.call<Moments['opens']>(s, 'look', watched);
    };

    await this.call(s, 'apply', {}, '');

    const opens = await seen(0);

    const wide = await this.call<boolean>(s, 'sideways');

    const over = await seen(OVER);

    await this.call(s, 'apply', s.overrides, retimeCss(s.retimes));

    const changedOpens = await seen(0);

    const sideways = !wide && (await this.call<boolean>(s, 'sideways'));

    const changedOver = await seen(OVER);

    await this.call(s, 'restart');
    return check({
      opens,
      over,
      changedOpens,
      changedOver,
      overrides: s.overrides,
      parts: s.parts,
      screen: s.viewport,
      sideways,
      playful: s.moment?.playful
    });
  }

  private sheet = (s: Session, shots: Shot[], size = SHEETS.frames) => this.desk(s, (desk) => sheet(desk, shots, size));

  /** Scrolls to a layer, or stays at the top, for as long as `work` takes. */
  private async there<T>(s: Session, from: string | null, work: () => Promise<T>) {
    await this.call(s, 'view', from, changedOf(s));
    // One that never comes shouldn't hold up the rest.
    await s.page.waitForFunction('window.__keynetic.ready()', null, { timeout: 3000 }).catch(() => {});
    try {
      return await work();
    } finally {
      if (from !== null) await this.call(s, 'view', null);
    }
  }

  private shoot = (s: Session, clip?: { x: number; y: number; width: number; height: number }) =>
    s.page.screenshot({ type: 'png', animations: 'allow', clip });

  /** The screen at these times from the start, at the top of the page or scrolled to a layer, or only that layer. */
  private async frames(s: Session, at: number[], from: string | null = null, crop = false): Promise<Shot[]> {
    const shots = await this.there(s, from, async () => {
      const list: Shot[] = [];

      const clip = crop && from !== null ? await this.around(s, from) : undefined;

      for (const ms of at) {
        await this.call(s, 'seek', ms);
        list.push({ about: `${ms} ms`, png: await this.shoot(s, clip) });
      }
      return list;
    });

    await this.call(s, 'restart');
    return shots;
  }

  /** Where a layer ends up on the screen, with some room around it. It can start somewhere else, or at no size at all. */
  private async around(s: Session, layer: string) {
    await this.call(s, 'seek', OVER);

    const [found] = await this.call<{ box: number[] }[]>(s, 'onScreen', [layer]);

    const [left = 0, top = 0, width = 0, height = 0] = found?.box ?? [];

    if (!width || !height) throw new StudioError(`Layer ${layer} can't be seen on the page.`);

    const [x, y] = [Math.max(0, left - AROUND), Math.max(0, top - AROUND)];

    return {
      x,
      y,
      width: Math.min(s.viewport.width, left + width + AROUND) - x,
      height: Math.min(s.viewport.height, top + height + AROUND) - y
    };
  }

  async timeline(id: string) {
    const s = await this.get(id);

    await this.call(s, 'restart');
    return this.call<{ tracks: Track[]; end: number }>(s, 'timeline');
  }

  /**
   * What shows at the given times from the start, on the screen (scrolled to a layer or not) or of one layer. Several
   * come as one small picture, unless they should be large.
   */
  async preview(
    id: string,
    at: number[],
    { layer, scrollTo, large }: { layer?: string; scrollTo?: string; large?: boolean } = {}
  ) {
    const s = await this.get(id);

    if (at.length === 0 || at.length > MAX_FRAMES) throw new StudioError(`Ask for 1 to ${MAX_FRAMES} frames.`);

    const target = layer ?? scrollTo;

    const from = target === undefined ? null : (await this.targets(id, [target]))[0];

    const shots = await this.frames(s, at, from, layer !== undefined);

    return large || shots.length === 1 ? shots.map((shot) => shot.png) : [(await this.sheet(s, shots)).picture];
  }

  async state(id: string): Promise<StudioState> {
    const s = await this.get(id);

    return {
      from: s.from,
      viewport: `${s.viewport.width}x${s.viewport.height}`,
      overrides: s.overrides,
      retimes: s.retimes
    };
  }

  async applyState(id: string, given: unknown) {
    const s = await this.get(id);

    const { success, data: state, error } = STATE.safeParse(given);

    if (!success) {
      const [{ path, message }] = error.issues;

      throw new StudioError(`This isn't a state from export. ${path.join('.')}: ${message}`);
    }

    const known = new Set(s.layers.map((l) => l.id));

    const unknown = [...Object.keys(state.overrides), ...Object.keys(state.retimes)].filter((k) => !known.has(k));

    if (unknown.length)
      throw new StudioError(`Layer ids not on this page: ${unknown.join(', ')}. Is it the same page?`);

    for (const spec of Object.values(state.overrides).flatMap((o) => [o, ...(o.and ?? [])])) {
      spec.easing = await this.easing(id, spec.easing);
      if (spec.keys) spec.keys = await this.checked(id, spec.keys);
      else if (spec.preset !== NONE) isPreset(spec.preset);
    }
    for (const r of Object.values(state.retimes)) if (r.easing) r.easing = await this.easing(id, r.easing);
    s.overrides = state.overrides;
    s.retimes = state.retimes;
    s.moment = undefined;
    await this.apply(s);
    return { changed: changedOf(s).length };
  }

  /** The changes as CSS to paste, and the script that starts the ones that wait for scrolling. */
  async code(s: Session, prefix = '') {
    const { css, script, selectors } = await this.call<{
      css: string;
      script: string;
      selectors: Record<string, string>;
    }>(s, 'code', s.overrides, Object.keys(s.retimes), prefix);

    return {
      css: [css, exportRetimeCss(s.retimes, (t) => selectors[t])].filter(Boolean).join('\n\n'),
      script,
      selectors
    };
  }

  /** A window on a website for the person to sign in themselves. */
  async signIn(url: string) {
    if (!/^https?:/i.test(url)) throw new StudioError('url must be http(s).');

    const page = await (await this.windows()).newPage();

    await page.goto(url, { waitUntil: 'commit', timeout: 30_000 });
    await page.bringToFront();
  }

  /** A window with the real website, its own scripts running, and the changes playing on it. */
  async show(id: string) {
    const s = await this.get(id);

    const page = await (await this.windows()).newPage();

    // The size it was made for. The usual one fits the window as it is, which people can then resize.
    if ((await this.state(id)).viewport !== USUAL) await page.setViewportSize(s.viewport);

    /** The window can have any size, so a small one is drawn. */
    const picture = async () => {
      const shot = { about: 'The window', png: await page.screenshot({ type: 'png', animations: 'allow' }) };

      return (await this.sheet(s, [shot], SHEETS.one)).picture;
    };

    if (!/^(https?|file):/i.test(s.from)) {
      await page.setContent((await this.export(id, 'standalone')).text, LOADING);
      return { picture: await picture(), missing: [] };
    }

    const { css, script, selectors } = await this.code(s);

    const { url } = s;

    if (s.local) await serve(page.context(), siteOf(id, s.local));
    await page.addInitScript(liveScript(url, css, script, Object.values(selectors)));
    // A site that never finishes loading is still there to look at.
    await page.goto(url, LOADING).catch((e: Error) => {
      if (e.name !== 'TimeoutError') throw e;
    });
    await page.bringToFront();
    // Until the entrances are over.
    await page.waitForTimeout(2500);

    const found = await page.evaluate(
      (list) => list.map((q) => document.querySelectorAll(q).length === 1),
      Object.values(selectors)
    );

    return { picture: await picture(), missing: Object.values(selectors).filter((_, i) => !found[i]) };
  }

  /** Takes a page's changes out of the website's file again. */
  async takeOut(id: string, given?: string) {
    const s = await this.get(id);

    const file = await fileFor(s.from, given ?? s.file);

    if (!(await takeBlocks(file, id))) throw new StudioError(`Nothing that was made here is in ${file}.`);
    return file;
  }

  /** Puts the changes into the website's own file, and looks at them on the page as visitors get it. */
  async addTo(id: string, given?: string) {
    const s = await this.get(id);

    if (!/^(https?|file):/i.test(s.from))
      throw new StudioError(
        "This page isn't part of a website. Open the website itself, by its folder or its address."
      );
    if (!changedOf(s).length)
      throw new StudioError('Nothing on this page was changed yet, so there is nothing to add.');

    const file = await fileFor(s.from, given ?? s.file);

    // Names of its own, as the website can have a fadeIn too.
    const { css, script, selectors } = await this.code(s, `${id}-`);

    const left = await addBlock(file, id, { css, script });

    s.file = file;
    await this.save(s).catch(() => {});

    const own = s.from === pathToFileURL(file).href;

    const size = s.viewport.width > 600 ? 'phone' : 'desktop';

    const [here, before] = [s.viewport, await this.problems(id)];

    try {
      const look = async () => (s.signedIn ? undefined : this.real(s, selectors, OTHER[size]));

      let real = await look();

      // A server for developing loads the page again when it sees that a file changed, which can be in the middle of it.
      if (!real?.picture && WEBSITE.test(s.from)) real = await look();

      s.viewport = OTHER[size];
      await s.page.setViewportSize(s.viewport);

      const also = (await this.problems(id)).filter((p) => !before.includes(p));

      return {
        file,
        from: s.from,
        own,
        script: left,
        size,
        real,
        problems: before,
        also,
        madeUp: madeUp(Object.values(selectors))
      };
    } finally {
      s.viewport = here;
      await s.page.setViewportSize(here);
    }
  }

  /** Lets one part of the website explode, in its own files, and films a click on it where the page can be opened. */
  async explode(id: string, target: string, options: Explosion, given?: string) {
    const { s, file, base } = await this.forExplosion(id, given);

    if (s.signedIn) throw new StudioError('A page from behind a sign-in has no address that this can be checked at.');

    const [part, more] = await this.targets(id, [target]);

    if (more) throw new StudioError(`"${target}" is more than one part of the page. Give the id of one layer.`);

    const { selectors } = await this.call<{ selectors: Record<string, string> }>(s, 'code', {}, [part], '');

    const where = s.local
      ? { local: s.local }
      : WEBSITE.test(s.from)
        ? { url: s.url }
        : { path: fileURLToPath(s.from) };

    const { inside, trigger, track } = options;

    // One of its own, as the graphics card draws it.
    return withGraphics(async (browser) => {
      const pictures = await atAddress(where, (url) =>
        picturesOf(
          browser,
          url,
          selectors[part],
          [inside, trigger, track].filter((q) => q !== undefined)
        )
      );

      const files = await addExplosion(file, { ...options, id, part: selectors[part], base, pictures });

      s.file = file;
      await this.save(s).catch(() => {});

      const own = s.from === pathToFileURL(file).href;

      // What's on the web doesn't have it yet, and neither has what was built before.
      if (!own && !/^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])[:/]/i.test(s.url)) return { file, files };

      const steps = track
        ? [{ scrollTo: track }, { scroll: 4 }]
        : [{ click: trigger ?? selectors[part] }, { wait: 5600 }, { key: 'Escape' }, { wait: 5000 }];

      return {
        file,
        files,
        seen: await atAddress(where, (url) => film(browser, url, { viewport: s.viewport, steps }))
      };
    });
  }

  async unexplode(id: string, given?: string) {
    const { file, base } = await this.forExplosion(id, given);

    await takeExplosion(file, id, base);
    return file;
  }

  private async forExplosion(id: string, given?: string) {
    const s = await this.get(id);

    if (!/^(https?|file):/i.test(s.from))
      throw new StudioError(
        "This page isn't part of a website. Open the website itself, by its folder or its address."
      );
    return { s, file: await fileFor(s.from, given ?? s.file), base: s.local?.place.base ?? '/' };
  }

  /** What the changed layers do on the website itself, at the page's size and at another one. */
  private async real(s: Session, selectors: Record<string, string>, other: Session['viewport']): Promise<OnWebsite> {
    const page = await this.tab(s.viewport, true);

    const real = { ...s, page };

    try {
      if (s.local) await serve(page.context(), siteOf(s.id, s.local));
      // What serves a website that's being worked on takes a moment to see that a file changed.
      else await page.waitForTimeout(500);
      await visit(page, s.url);
      await page.evaluate(await agentScript());
      await this.tidy(real);

      const differs = async () => {
        const found = await this.call<string[]>(real, 'adopt', selectors);

        const [now, should] = [
          await this.call<Record<string, string>>(real, 'plays', found),
          await this.call<Record<string, string>>(s, 'plays', found)
        ];

        return { found, other: found.filter((id) => now[id] !== should[id]) };
      };

      const wide = await differs();

      const missing = Object.keys(selectors).filter((id) => !wide.found.includes(id));

      const named = (ids: string[]) => ids.map((id) => selectors[id]);

      // Not one of them is there.
      if (wide.other.length === wide.found.length) return { missing: named(missing), other: named(wide.other) };
      real.viewport = other;
      for (const p of [page, s.page]) await p.setViewportSize(other);
      // Scripts that lay the page out for this size get to do it.
      await page.waitForTimeout(300);

      const narrow = await differs();

      const { shots } = Object.keys(s.overrides).length
        ? await this.story(real, s.overrides, 4)
        : { shots: await this.frames(real, [0, 300, 600, OVER]) };

      return {
        missing: named(missing),
        other: named([...new Set([...wide.other, ...narrow.other])]),
        picture: (await this.sheet(real, shots)).picture
      };
    } catch (e) {
      return { why: (e as Error).message.split('\n')[0], missing: [], other: [] };
    } finally {
      await page.close();
    }
  }

  /** Everything that was changed, with where it is on the page. */
  private async moving(s: Session): Promise<Moving[]> {
    const { tracks } = await this.timeline(s.id);

    await this.call(s, 'apply', {}, '');
    await this.call(s, 'seek', OVER);

    const found = await this.call<{ id: string; top: number; words: string }[]>(s, 'where', changedOf(s));

    await this.apply(s);

    return found.flatMap(({ id, top, words }) => {
      const part = s.parts[id];

      const track = tracks.find((t) => t.id === id);

      const spec = s.overrides[id] ?? (track && { ...DEFAULT_SPEC, ...track, preset: '' });

      if (!spec) return [];
      return [
        {
          id,
          part,
          label: s.layers.find((l) => l.id === id)?.label ?? id,
          words: words || undefined,
          why: part && ORDER[part],
          top,
          spec
        }
      ];
    });
  }

  /** A page of our own about the changes: the screens where something moves, frame by frame, and the CSS. */
  private async proposal(s: Session, name: string, by?: string) {
    const { scenes, more } = plan(await this.moving(s), s.viewport.height);

    if (!scenes.length) throw new StudioError('Nothing on this page was changed yet, so there is nothing to propose.');

    const pictures: ArtifactFile[] = [];

    const shown: Proposal['scenes'] = [];

    for (const scene of scenes) {
      const step = Math.max(STEP, Math.ceil(scene.end / MOST_STEPS));

      const frames: Buffer[] = [];

      await this.there(s, scene.from, async () => {
        for (let at = 0; at < scene.end + step; at += step) {
          await this.call(s, 'seek', at);
          frames.push(await s.page.screenshot({ type: 'jpeg', quality: 90, animations: 'allow' }));
        }
      });

      const as = `files/${pictures.length + 1}.jpg`;

      pictures.push({ as, data: await this.desk(s, (desk) => strip(desk, frames)) });
      shown.push({ ...scene, picture: as, count: frames.length, step });
    }
    await this.call(s, 'restart');

    const { css, script } = await this.code(s);

    return {
      html: proposalHtml({
        name,
        idea: s.moment?.idea,
        by,
        website: WEBSITE.test(s.from),
        viewport: s.viewport,
        scenes: shown,
        more,
        css,
        script: script || undefined
      }),
      pictures
    };
  }

  /** Writes a page as the files of a Claude artifact: the page itself, or a proposal about its animations. */
  async artifact(id: string, folder: string, { as, mine, about, by, ...input }: ArtifactInput) {
    const s = await this.get(id);

    const website = WEBSITE.test(s.from);

    if (as === 'page' && website && !mine)
      throw new StudioError(
        "This page comes from a website. Publishing all of it is for people's own websites: a copy of somebody else's could pass for the real one. Ask the person whose it is. If it's theirs, call again with mine: true. If not, use as: proposal."
      );

    const at = resolve(folder);

    const before = await readFile(join(at, 'index.html'), 'utf8').catch(() => null);

    if (before !== null && !madeHere(before))
      throw new StudioError(`${at} already has an index.html that wasn't made here. Give another folder.`);

    const own = (await s.page.title()) || 'Untitled page';

    const name = website && as === 'proposal' ? new URL(s.from).hostname.replace(/^www\./, '') : own;

    const title = input.title ?? (as === 'proposal' ? `Animation ideas for ${name}` : own);

    let files: ArtifactFile[];

    let outside: string[] = [];

    if (as === 'proposal') {
      const { html, pictures } = await this.proposal(s, name, by);

      files = [{ as: 'index.html', data: label(html, title, about) }, ...pictures];
    } else {
      const packed = await this.export(id, 'artifact');

      outside = packed.outside ?? [];
      files = unpack(label(packed.text, title, about));
    }

    const sizes = files.map((f) => Buffer.byteLength(f.data));

    const bytes = sizes.reduce((a, b) => a + b, 0);

    if (sizes[0] > LIMITS.page || bytes > LIMITS.all)
      throw new StudioError(
        `This page is too big for an artifact: ${Math.ceil(sizes[0] / MB)} MB of page (16 at most) and ${Math.ceil(bytes / MB)} MB with its files (64 at most). A proposal of it would fit.`
      );

    for (const f of files) await writeOut(join(at, f.as), f.data);

    return {
      title,
      folder: at,
      bytes,
      files: files.map((f) => ({ as: f.as, path: join(at, f.as) })),
      // Artifacts block these without a word.
      wontLoad: outside.length ? { count: outside.length, first: outside.slice(0, 8) } : undefined,
      private: s.signedIn
        ? 'This page was read behind a sign-in, so it can show private things. Go through it with the person, and publish only after they said yes.'
        : undefined
    };
  }

  async export(
    id: string,
    format: 'css' | 'standalone' | 'state' | 'artifact'
  ): Promise<{ text: string; script?: string; inlined?: number; linked?: number; outside?: string[] }> {
    const s = await this.get(id);

    if (format === 'state') return { text: JSON.stringify(await this.state(id), null, 2) };

    if (format === 'css') {
      const { css, script } = await this.code(s);

      return { text: css, script: script || undefined };
    }
    return this.packed(s, s, format);
  }

  /** A page with everything it needs inside, and these changes on it. */
  private async packed(
    s: Session,
    { overrides, retimes }: Pick<Kept, 'overrides' | 'retimes'>,
    format: 'standalone' | 'artifact' | 'panel'
  ) {
    const site = s.local && siteOf(s.id, s.local);

    const none = { status: 404, type: '', base64: '' };

    const get = async (url: string) => {
      if (site && url.startsWith(`${site.origin}/`)) {
        const got = await answer(site, url);

        return got ? { status: 200, type: got.type, base64: got.bytes.toString('base64') } : none;
      }
      if (WEBSITE.test(url)) return fetchAsPage(s.page.context(), url);
      // Only a page that's opened as a file reaches the rest of the computer.
      return site || WEBSITE.test(s.from) ? none : fetchAsset(url);
    };

    // The address of a folder means nothing outside this browser.
    const out = (text: string) => (site && s.local ? fromFolder(text, site.origin, s.local.place) : text);

    // In a page of its own: a website's scripts must not reach what fetches files and local addresses from Node.
    return this.desk(s, async (desk) => {
      await desk.exposeFunction('__keyneticFetch', get);
      await desk.evaluate(await agentScript());

      const there = { ...s, page: desk };

      const packed = await this.call<{ html: string; inlined: number; linked: number }>(
        there,
        'pack',
        s.source,
        overrides,
        unlessCalm(retimeCss(retimes))
      );

      if (format === 'panel') return { text: await this.call<string>(there, 'light', packed.html) };

      if (format === 'artifact') {
        const { html, outside } = await this.call<{ html: string; outside: string[] }>(there, 'fit', packed.html);

        return { text: out(html), outside: outside.map(out) };
      }
      return { text: out(packed.html), inlined: packed.inlined, linked: packed.linked };
    });
  }

  /** A page for the panel in a chat, piece by piece. The first one says what was changed on it. */
  async piece(id: string, n: number): Promise<Piece> {
    const s = await this.get(id);

    s.pieces ??= this.packed(s, { overrides: {}, retimes: {} }, 'panel').then(async ({ text }) => {
      const data = (await promisify(gzip)(text)).toString('base64');

      return Array.from({ length: Math.ceil(data.length / PIECE) }, (_, i) => data.slice(i * PIECE, (i + 1) * PIECE));
    });

    const pieces = await s.pieces.catch((e) => {
      s.pieces = undefined;
      throw e;
    });

    if (pieces.length > MOST_PIECES)
      throw new StudioError('This page is too big for the panel. show_page opens it in a window.');
    if (n >= pieces.length) throw new StudioError(`There are only ${pieces.length} pieces.`);

    const { title, viewport, overrides, retimes } = s;

    const about: About | undefined = n
      ? undefined
      : { title, viewport, overrides, retimes, website: WEBSITE.test(s.from) };

    return { data: pieces[n], pieces: pieces.length, about };
  }

  async closePage(id: string) {
    const s = this.sessions.get(id);

    if (!s && !(await recall(this.shelf, id)))
      throw new StudioError(`No page "${id}". list_pages has the ones there are.`);
    this.sessions.delete(id);
    await s?.page.close();
    // After what is still being written.
    await this.writing.catch(() => {});
    await forget(this.shelf, id);
  }

  /** Every page there is: open ones, then those kept from before, the last one worked on first. */
  async list() {
    const kept = (await keptIn(this.shelf)).filter((k) => !this.sessions.has(k.id));

    const about = (s: Kept) => ({
      pageId: s.id,
      title: s.title,
      from: s.from,
      viewport: `${s.viewport.width}x${s.viewport.height}`,
      changed: changedOf(s).length
    });

    return [
      ...[...this.sessions.values()].map((s) => ({ ...about(s), open: true })),
      ...kept.map((k) => ({ ...about(k), open: false, last: k.changed }))
    ];
  }
}

export async function writeOut(path: string, text: string | Buffer) {
  const full = resolve(path);

  await mkdir(dirname(full), { recursive: true });
  await writeFile(full, text, 'utf8');
  return full;
}
