import { readFile, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fileAt, inBlock } from '../engine/index.ts';
import { StudioError } from './error.ts';
import { onDisk } from './folder.ts';

/** Files with the <head> of a page, and stylesheets. In others, like .tsx, a block of HTML would break the code. */
export const MARKUP = /\.(html?|php|liquid|njk|hbs|ejs|erb|twig|jinja2?|j2)$/i;

const STYLES = /\.(css|scss|less|pcss)$/i;

/** What every page of a project loads, in the ones that have no HTML file. */
const SHARED = [
  'src/app.html',
  'app/globals.css',
  'src/app/globals.css',
  'styles/globals.css',
  'src/styles/globals.css',
  'src/styles/global.css',
  'app/app.css'
];

const HELP =
  "Give file: the project's folder, its HTML file with the </head>, or a stylesheet that every page loads (.css), like app/globals.css.";

const kindOf = (path: string) =>
  stat(path).then(
    (s) => (s.isDirectory() ? 'folder' : 'file'),
    () => null
  );

/** The project a page was built in, and the page's place in what was built. The next build writes over that. */
async function projectOf(page: string) {
  for (let at = dirname(page); at !== dirname(at); at = dirname(at)) {
    if (!/^(dist|build|out|_site)$/i.test(basename(at))) continue;
    if (basename(at) === '_site' || (await kindOf(join(dirname(at), 'package.json'))))
      return { dir: dirname(at), page: relative(at, page).replaceAll('\\', '/') };
  }
}

/** The file with a page's <head> in the folder of a website or a project, or else a stylesheet that it loads. */
async function headIn(dir: string, page: string) {
  // An app answers all its addresses with one page.
  for (const name of /\.[^/]+$/.test(page) ? [page] : [page, ''])
    for (const root of ['', 'public/', 'src/']) {
      const found = await fileAt(onDisk(join(dir, root)), '/', `/${name}`);

      if (found && MARKUP.test(found.file)) return join(dir, root, found.file);
    }
  for (const name of SHARED) if ((await kindOf(join(dir, name))) === 'file') return join(dir, name);
}

/**
 * The file of a website that a page's changes go into. `from` is where the page was opened: its file or its address.
 * `given` is a file, or the folder of the website.
 */
export async function fileFor(from: string, given?: string) {
  const at = given && resolve(given);

  const kind = at && (await kindOf(at));

  if (kind === null) throw new StudioError(`There is nothing at ${at}. ${HELP}`);
  if (at && kind === 'file') return at;

  const own = /^file:/i.test(from) ? fileURLToPath(from) : undefined;

  const built = own ? await projectOf(own) : undefined;

  if (own && !at && !built) return own;

  const dir = at || built?.dir;

  if (!dir) throw new StudioError(`This page was opened by its address, so I don't know its files. ${HELP}`);

  const inside = own ? relative(dir, own).replaceAll('\\', '/') : decodeURIComponent(new URL(from).pathname).slice(1);

  const file = await headIn(dir, built ? built.page : inside);

  if (file) return file;
  throw new StudioError(
    `${built ? 'This page was built, so what is added to it is gone after the next build. ' : ''}I found no file with the page's <head> in ${dir}. ${HELP}`
  );
}

/** Our blocks in a file, each with the page it's from. Every page has its own, as apps have all of theirs in one file. */
const BLOCK = /(?<![ \t])[ \t]*(?:<!--|\/\*) keynetic:start (\w+) [\s\S]*?keynetic:end (?:-->|\*\/)(?:\r?\n)?/g;

export const hasBlock = (text: string) => text.search(BLOCK) >= 0;

/** A letter for each byte, so that everything around our block stays as it is, whatever the file's encoding. */
export async function read(file: string) {
  if (!MARKUP.test(file) && !STYLES.test(file)) throw new StudioError(`I can't add to ${basename(file)}. ${HELP}`);

  const text = await readFile(file, 'latin1');

  if (text.includes('\0')) throw new StudioError(`${file} isn't text that I can add to.`);
  return text;
}

/** Where the page's <head> ends, or the end of a page that doesn't say. */
export function headOf(html: string) {
  const bare = html.replace(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>/gi, (x) => ' '.repeat(x.length));

  const tag = bare.search(/<\/head\s*>|<body\b/i);

  let at = tag < 0 ? html.length : tag;

  // Before the spaces in front of it, as they'd count as ours when it's taken out.
  while (/[ \t]/.test(html[at - 1] ?? '')) at--;
  return at;
}

const NOTE = 'Animations made with Keynetic. Delete this block to take them out.';

/** Puts a page's block into a file, in place of the one it had. Returns the script that a stylesheet can't hold. */
export async function addBlock(file: string, page: string, { css, script }: { css: string; script: string }) {
  const before = await read(file);

  const text = before.replace(BLOCK, (block, of) => (of === page ? '' : block));

  const styles = STYLES.test(file);

  const lines = styles
    ? [`/* keynetic:start ${page} ${NOTE} */`, css, '/* keynetic:end */', '']
    : [
        `<!-- keynetic:start ${page} ${NOTE} -->`,
        '<style>',
        inBlock(css),
        '</style>',
        // As a module it runs once the whole page is there.
        ...(script ? ['<script type="module">', script, '</script>'] : []),
        '<!-- keynetic:end -->',
        ''
      ];

  const block = lines.join('\n').replaceAll('\n', before.includes('\r\n') ? '\r\n' : '\n');

  const at = styles ? text.length : headOf(text);

  const after = text.slice(0, at) + Buffer.from(block).toString('latin1') + text.slice(at);

  if (after !== before) await writeFile(file, after, 'latin1');
  return styles && script ? script : undefined;
}

/** Takes a page's block out of a file, or all of ours when it has none of its own there. Returns how many that were. */
export async function takeBlocks(file: string, page: string) {
  const before = await read(file);

  const blocks = [...before.matchAll(BLOCK)];

  const mine = blocks.filter(([, of]) => of === page);

  const gone = mine.length ? mine : blocks;

  if (gone.length) {
    const ids = new Set(gone.map(([, of]) => of));

    await writeFile(
      file,
      before.replace(BLOCK, (block, of) => (ids.has(of) ? '' : block)),
      'latin1'
    );
  }
  return gone.length;
}

/**
 * Class names that build tools make up, like css-1x2y3z, Hero_title__a1B2c, _card_1k9d2_7, EgL3uq_logo or sc-bdVaJa.
 * They change when the website's styles do.
 */
const MADE_UP =
  /\.(?:css-[a-z\d]{5,}|sc-[a-zA-Z]{5,}|svelte-[a-z\d]{5,}|jsx-\d{4,}|[\w-]+__(?=[\w-]*[\dA-Z])[\w-]{5}|_[\w-]+_[a-z\d]{5}_\d+|(?=[\w-]{0,5}\d)(?=[\w-]{0,5}[A-Z])[\w-]{6}_[a-z][\w-]*)(?![\w-])/g;

export const madeUp = (selectors: string[]) => [...new Set(selectors.flatMap((s) => s.match(MADE_UP) ?? []))];
