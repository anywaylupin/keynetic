import { esc } from './escape.ts';

/** A page as the files of a Claude artifact: one document, and its pictures, fonts and videos beside it. */
export interface ArtifactFile {
  /** Where the artifact serves it, from `index.html`. */
  as: string;
  data: string | Buffer;
}

/** One publish takes 256 files, and the document is one of them. */
const MOST_FILES = 250;

/** Whoever publishes has to name each file, so only the biggest get one while the document stays small enough. */
const FEW_FILES = 40;

export const MB = 1024 * 1024;

/** The most an artifact's document can be, and everything together. */
export const LIMITS = { page: 16 * MB, all: 64 * MB };

const DATA = /data:([\w.+-]+\/[\w.+-]+)(?:;[\w-]+=[\w-]+)*;base64,([A-Za-z0-9+/]{400,}={0,2})/g;

const SCRIPTS = /(<script\b[\s\S]*?<\/script>)/i;

/** By what's in it: servers often call a font or a picture something else. */
function kind(bytes: Buffer, mime: string) {
  const start = bytes.toString('hex', 0, 12);

  const known: [RegExp, string][] = [
    [/^89504e47/, 'png'],
    [/^ffd8ff/, 'jpg'],
    [/^47494638/, 'gif'],
    [/^52494646.{8}57454250/, 'webp'],
    [/^.{8}66747970617669/, 'avif'],
    [/^.{8}66747970/, 'mp4'],
    [/^1a45dfa3/, 'webm'],
    [/^774f4632/, 'woff2'],
    [/^774f4646/, 'woff'],
    [/^4f54544f/, 'otf'],
    [/^(00010000|74727565)/, 'ttf'],
    [/^00000100/, 'ico']
  ];

  return known.find(([is]) => is.test(start))?.[1] ?? (/svg/.test(mime) ? 'svg' : null);
}

/** Moves what's packed into a page out into files. Scripts keep theirs: they may do more with it than show it. */
export function unpack(html: string): ArtifactFile[] {
  const parts = html.split(SCRIPTS);

  const isScript = (_: string, i: number) => i % 2 === 1;

  const packed = new Map<string, { bytes: Buffer; type: string }>();

  for (const part of parts.filter((p, i) => !isScript(p, i)))
    for (const [uri, mime, base64] of part.matchAll(DATA)) {
      if (packed.has(uri)) continue;

      const bytes = Buffer.from(base64, 'base64');

      const type = kind(bytes, mime);

      if (type) packed.set(uri, { bytes, type });
    }

  const sorted = [...packed].sort(([, a], [, b]) => b.bytes.length - a.bytes.length);

  const rest = sorted.slice(FEW_FILES).reduce((sum, [uri]) => sum + uri.length, 0);

  const files = new Map(
    sorted
      .slice(0, rest < 4 * MB ? FEW_FILES : MOST_FILES)
      .map(([uri, { bytes, type }], i) => [uri, { as: `files/${i + 1}.${type}`, data: bytes }])
  );

  const index = parts
    .map((p, i) => (isScript(p, i) ? p : p.replace(DATA, (uri) => files.get(uri)?.as ?? uri)))
    .join('');

  return [{ as: 'index.html', data: index }, ...files.values()];
}

/** On every document written here, so a new one never replaces a file that's somebody's own. */
const MADE_HERE = '<meta name="generator" content="Keynetic">';

export const madeHere = (html: string) => html.includes(MADE_HERE);

const SEARCH = /<meta name="claude:search"[^>]*>/i;

/** Marks a document as made here, names it, and says what it is for whoever searches for it. */
export function label(html: string, title: string, about?: string) {
  const search = about ? `<meta name="claude:search" content="${esc(about)}">` : '';

  const head = `<meta charset="utf-8"><title>${esc(title)}</title>${search}${MADE_HERE}`;

  const rest = html.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, '').replace(SEARCH, '');

  // As a function: a "$" in the title means nothing here.
  return rest.replace(/<head[^>]*>/i, (open) => `${open}${head}`);
}
