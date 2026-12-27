import { readdir, readFile, realpath, stat } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { type Folder, fileAt, findPage, PAGE, type Place, typeOf } from '../engine/index.ts';
import { StudioError } from './error.ts';

/** A website in a folder on this computer. */
export interface Local {
  dir: string;
  /** Only the kinds of files pages are made of may be read, because nobody picked this folder: a page in it was opened. */
  parts: boolean;
  place: Place;
}

/** Hidden files, also by the short names that Windows gives them, like ENV~1 for .env. */
const HIDDEN = /^\.|~\d/;

/** The files in a folder on this computer, without hidden ones and links that lead out of it. */
export function onDisk(dir: string, parts = false): Folder {
  return async (path) => {
    if (path.split(/[\\/]/).some((name) => HIDDEN.test(name)) || (parts && !typeOf(path))) return null;
    try {
      const [top, file] = await Promise.all([realpath(dir), realpath(join(dir, path))]);

      const way = relative(top, file);

      return way.startsWith('..') || isAbsolute(way) ? null : new Blob([await readFile(file)]);
    } catch {
      // There is no such file, or it's a folder.
      return null;
    }
  };
}

/** How far to look for pages: people can give a folder with everything they have in it. */
const MOST = { folders: 2000, pages: 60 };

/** The pages in a folder and the folders in it, nearest first. */
async function pagesIn(dir: string) {
  const found: string[] = [];

  const folders = [''];

  // The list grows while it's gone through.
  for (const [i, at] of folders.entries()) {
    if (i > MOST.folders || found.length > MOST.pages) break;
    for (const e of await readdir(join(dir, at), { withFileTypes: true }).catch(() => [])) {
      if (e.name.startsWith('.') || e.name === 'node_modules') continue;
      if (e.isDirectory()) folders.push(`${at}${e.name}/`);
      else if (PAGE.test(e.name)) found.push(at + e.name);
    }
  }
  return found;
}

const some = (list: string[]) => `${list.slice(0, 12).join(', ')}${list.length > 12 ? ' and more' : ''}`;

/** Why there is no page to open in a folder, and what would help. */
async function nothingIn(dir: string, page: string | undefined, needs: string | undefined) {
  if (needs)
    return `${dir} is a project that has to be built first: its page loads ${needs}, which no browser can run, and no built website is in it (dist, build or out). Run its build, or start it and open its http://localhost address with url.`;

  const pages = await pagesIn(dir);

  if (pages.length)
    return `There is no ${page ?? 'index.html'} in ${dir}. It has these pages: ${some(pages)}. Give one as page, or the folder it's in as path.`;
  return `There is no HTML page in ${dir}.${(await onDisk(dir)('package.json')) ? ' If it is a project, start it and open its http://localhost address with url, or build it first.' : ''}`;
}

/** Links from the top of the website, and module scripts: neither works in a page that's opened as a file. */
const NEEDS_ADDRESS =
  /<(?:script|link|img|source|video)\b[^>]*?\s(?:src|href)=["']?\/(?!\/)|<script\b[^>]*?\stype=["']?module/i;

/** What a path on this computer opens: a page as a file, or a folder like a website. `page` picks one in a folder. */
export async function findLocal(path: string, page?: string) {
  const full = resolve(path);

  const there = await stat(full).catch(() => null);

  if (!there) throw new StudioError(`There is nothing at ${full}.`);

  const parts = there.isFile();

  if (parts && page !== undefined) throw new StudioError('page goes with a folder. Give the folder as path.');
  if (parts && !PAGE.test(full))
    throw new StudioError(`${full} isn't an HTML page. Give an .html file, or the folder of a website.`);
  if (parts && !NEEDS_ADDRESS.test(await readFile(full, 'utf8'))) return { file: full, pages: [], notes: [] };

  const dir = parts ? dirname(full) : full;

  const { place, needs } = await findPage(onDisk(dir, parts), parts ? basename(full) : page);

  if (!place) throw new StudioError(await nothingIn(dir, page, needs));

  const file = join(dir, place.root, place.file);

  const notes: string[] = [];

  if (needs)
    notes.push(
      `The folder's own page loads ${needs}, which has to be built first. So this is the built page, from ${(await stat(file)).mtime.toLocaleString('sv')}. Build it again if the project changed since.`
    );
  if (!(await fileAt(onDisk(join(dir, place.root), parts), place.base, decodeURIComponent(place.address))))
    notes.push(`There is no file for ${page}, so this is ${place.file} at that address, as web hosts do it for apps.`);

  return {
    file,
    local: { dir, parts, place } satisfies Local,
    // The folder of a single page may not be where its website starts.
    pages: parts ? [] : (await pagesIn(join(dir, place.root))).filter((p) => p !== place.file),
    notes
  };
}
