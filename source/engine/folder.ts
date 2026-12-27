/**
 * A folder with a website in it, wherever its files are: on disk for the MCP server, picked by somebody in the web app.
 * Gives the file at a path from the folder, like "css/site.css", or null when there is none.
 */
export type Folder = (path: string) => Promise<Blob | null>;

/** Where a page is in a folder, and the address it opens at on a web host. */
export interface Place {
  /** The part of the folder that is the website: '', or 'dist/' in a project that was built. */
  root: string;
  /** The page's file, from there. */
  file: string;
  /** What its addresses start with: '/', or '/shop/' when it was built to live in that folder of a website. */
  base: string;
  address: string;
}

export interface Found {
  place?: Place;
  /** What the folder's own page loads that no browser runs before a build step, like "/src/main.tsx". */
  needs?: string;
}

const TYPES: Record<string, string> = {
  html: 'text/html',
  htm: 'text/html',
  xhtml: 'application/xhtml+xml',
  css: 'text/css',
  js: 'text/javascript',
  mjs: 'text/javascript',
  json: 'application/json',
  webmanifest: 'application/manifest+json',
  wasm: 'application/wasm',
  svg: 'image/svg+xml',
  png: 'image/png',
  apng: 'image/apng',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  avif: 'image/avif',
  bmp: 'image/bmp',
  ico: 'image/x-icon',
  woff: 'font/woff',
  woff2: 'font/woff2',
  ttf: 'font/ttf',
  otf: 'font/otf',
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  ogg: 'audio/ogg',
  wav: 'audio/wav',
  vtt: 'text/vtt',
  glb: 'model/gltf-binary',
  gltf: 'model/gltf+json',
  lottie: 'application/zip',
  riv: 'application/octet-stream'
};

/** The kind of a file, by its name. Undefined for what pages aren't made of. */
export const typeOf = (path: string): string | undefined => TYPES[/\.([^./\\]+)$/.exec(path)?.[1].toLowerCase() ?? ''];

export const PAGE = /\.x?html?$/i;

/** Where projects put the website that they build, after the project itself. */
const ROOTS = ['', 'dist/', 'build/', 'out/', '_site/', 'public/'];

/** The file that a web host answers an address with: "/about" finds about.html, and "/blog/" its index.html. */
export async function fileAt(folder: Folder, base: string, address: string) {
  const path = address.startsWith(base) ? address.slice(base.length) : address.slice(1);

  const name = path.replace(/\/+$/, '');

  for (const file of name ? [name, `${name}.html`, `${name}/index.html`] : ['index.html', 'index.htm']) {
    const blob = await folder(file);

    if (blob) return { file, blob };
  }
  return null;
}

/** Whether a page is empty until its scripts fill it, as most apps are. */
export const isShell = (html: string) =>
  /<script\b/i.test(html) &&
  html.replace(/<!--[\s\S]*?-->|<(script|style|noscript|template|title)\b[\s\S]*?<\/\1>|<[^>]*>/gi, '').trim().length <
    20;

/** Imports that only a build step can follow: packages by their name, styles, pictures, and files without an ending. */
const BUILDS = /\b(?:import|from)\s*["'](?!https?:|[./][^"']*(?:\.m?js(?:\?[^"']*)?["']|["']\s*with\b))/;

/** What a page loads that needs a build step first, or undefined. */
async function sourceIn(folder: Folder, file: string, html: string) {
  const [blank] = /%PUBLIC_URL%|<%=[^%]*%>/.exec(html) ?? [];

  if (blank) return blank;

  for (const [tag, src] of html.matchAll(/<script\b[^>]*?\ssrc=["']?([^"'\s>]+)[^>]*>/gi)) {
    if (/\.(tsx?|jsx|vue|svelte)(\?|$)/i.test(src)) return src;

    const from = `http://here/${file}`;

    const url = URL.canParse(src, from) ? new URL(src, from) : undefined;

    // An import map says where names lead without a build step.
    if (url?.host !== 'here' || !/\stype=["']?module/i.test(tag) || /type=["']?importmap/i.test(html)) continue;

    const script = await folder(url.pathname.slice(1));

    // Imports come first. Further down, a file that was built can hold whole examples of code.
    if (script && (await folder('package.json')) && BUILDS.test((await script.text()).slice(0, 2000))) return src;
  }
}

/** The folder of a website that a page was built for: its links start with it, and the files aren't in one like that. */
async function baseOf(folder: Folder, html: string) {
  for (const [, path] of html.matchAll(/<(?:script|link)\b[^>]*?\s(?:src|href)=["']?\/([^/"'\s>?#][^"'\s>?#]*)/gi)) {
    if (await folder(path)) return '/';
    for (let i = path.indexOf('/'); i > 0; i = path.indexOf('/', i + 1))
      if (await folder(path.slice(i + 1))) return `/${path.slice(0, i + 1)}`;
  }
  return '/';
}

/**
 * Finds a page in a folder: its index.html, or the one that's asked for by file ("blog/post.html") or address
 * ("/pricing"). In a project that has to be built first, that's the page in what it was built to.
 */
export async function findPage(folder: Folder, page = ''): Promise<Found> {
  const name = page.replace(/^\/+|\/+$/g, '');

  let needs: string | undefined;

  for (const root of ROOTS) {
    const inside: Folder = (path) => folder(root + path);

    const found = await fileAt(inside, '/', `/${name}`);

    if (!found || !PAGE.test(found.file)) continue;

    const { file } = found;

    const html = await found.blob.text();

    const source = await sourceIn(inside, file, html);

    if (source) {
      needs ??= source;
      continue;
    }

    const base = await baseOf(inside, html);

    const at = file === `${name}.html` ? name : file.replace(/(^|\/)index\.html?$/i, '$1');

    return { place: { root, file, base, address: base + at.split('/').map(encodeURIComponent).join('/') }, needs };
  }

  // An app with addresses of its own: hosts answer all of them with the one page it has.
  if (name && !/\.[^/]+$/.test(name)) {
    const { place } = await findPage(folder);

    const home = place && (await folder(place.root + place.file));

    if (home && isShell(await home.text())) return { place: { ...place, address: place.base + name }, needs };
  }
  return { needs };
}

/**
 * Takes a made-up address out of a page again. What couldn't go into the page then leads to the files from where the
 * page's own file is, so it still works next to that.
 */
export function fromFolder(html: string, origin: string, { base, file }: Place) {
  const up = '../'.repeat(file.split('/').length - 1) || './';

  return html
    .replace(new RegExp(`<base href="${origin}[^"]*">`), '')
    .replaceAll(origin + base, up)
    .replaceAll(origin, '');
}
