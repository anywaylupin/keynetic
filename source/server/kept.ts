import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { AnimSpec } from '../engine/index.ts';
import type { Local } from './folder.ts';
import type { Part } from './motion.ts';
import type { Retime } from './retime.ts';

/** What brings a page back, next to its markup. */
export interface Kept {
  id: string;
  title: string;
  from: string;
  /** Its address in the browser: about:blank for markup that comes from nowhere. */
  url: string;
  /** The folder it's from, when it opens like a website. */
  local?: Local;
  /** The file of the website that its changes were added to. */
  file?: string;
  viewport: { width: number; height: number };
  overrides: Record<string, AnimSpec>;
  retimes: Record<string, Retime>;
  /** What `suggest` took the layers for. */
  parts: Record<string, Part['part']>;
  /** The moment or the set that's on the page. A new one takes its place. */
  moment?: Moment;
}

export interface Moment {
  /** Its layers. */
  ids: string[];
  /** What happens and why, in a sentence. A set has none. */
  idea?: string;
  /** It may bounce. */
  playful?: boolean;
}

type Row = Kept & { changed: string };

/** How many pages stay. The ones that nothing was changed on go first, then the oldest. */
const MOST = 20;

const worked = (k: Kept) => Object.keys(k.overrides).length + Object.keys(k.retimes).length > 0;

/** Ids come from whoever asks, and end up in the names of files. */
const files = (dir: string, id: string) =>
  /^p[0-9a-f]{6}$/.test(id) ? { page: join(dir, `${id}.html`), changes: join(dir, `${id}.json`) } : null;

/** The pages in a folder, the last one worked on first. */
export async function keptIn(dir: string) {
  const names = await readdir(dir).catch(() => []);

  const rows = await Promise.all(
    names
      .filter((n) => n.endsWith('.json'))
      .map((n) =>
        readFile(join(dir, n), 'utf8')
          .then((text) => JSON.parse(text) as Row)
          .catch(() => null)
      )
  );

  return rows.filter((r) => r !== null).sort((a, b) => b.changed.localeCompare(a.changed));
}

/** Writes a page's changes, and its markup the first time. */
export async function keep(dir: string, page: Kept, source: string) {
  const at = files(dir, page.id);

  if (!at) return;
  await mkdir(dir, { recursive: true });
  await writeFile(at.page, source, { flag: 'wx' }).catch((e: NodeJS.ErrnoException) => {
    if (e.code !== 'EEXIST') throw e;
  });
  // In two steps, so that being closed halfway leaves the changes from before.
  await writeFile(`${at.changes}.new`, JSON.stringify({ ...page, changed: new Date().toISOString() } satisfies Row));
  await rename(`${at.changes}.new`, at.changes);

  const all = await keptIn(dir);

  for (const old of [...all.filter(worked), ...all.filter((k) => !worked(k))].slice(MOST)) await forget(dir, old.id);
}

export async function recall(dir: string, id: string) {
  const at = files(dir, id);

  if (!at) return null;
  try {
    const [changes, source] = await Promise.all([readFile(at.changes, 'utf8'), readFile(at.page, 'utf8')]);

    return { ...(JSON.parse(changes) as Row), source };
  } catch {
    return null;
  }
}

export async function forget(dir: string, id: string) {
  for (const file of Object.values(files(dir, id) ?? {})) await rm(file, { force: true });
}
