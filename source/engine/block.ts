import { inBlock } from './standalone.ts';

/** Our blocks in a file, each with the page it's from. Every page has its own, as apps have all of theirs in one file. */
const BLOCK = /(?<![ \t])[ \t]*(?:<!--|\/\*) keynetic:start (\w+) [\s\S]*?keynetic:end (?:-->|\*\/)(?:\r?\n)?/g;

const NOTE = 'Animations made with Keynetic. Delete this block to take them out.';

/** The pages that have a block in a file, in order. */
export const blocksIn = (text: string) => [...text.matchAll(BLOCK)].map(([, of]) => of);

/** A file without the blocks of these pages. */
export const withoutBlocks = (text: string, pages: string[]) =>
  text.replace(BLOCK, (block, of) => (pages.includes(of) ? '' : block));

/** Where the page's <head> ends, or the end of a page that doesn't say. */
export function headOf(html: string) {
  const bare = html.replace(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>/gi, (x) => ' '.repeat(x.length));

  const tag = bare.search(/<\/head\s*>|<body\b/i);

  let at = tag < 0 ? html.length : tag;

  // Before the spaces in front of it, as they'd count as ours when it's taken out.
  while (/[ \t]/.test(html[at - 1] ?? '')) at--;
  return at;
}

/** A letter for each byte, so that everything around our block stays as it is, whatever the file's encoding. */
export function lettersOf(bytes: Uint8Array) {
  let text = '';

  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return text;
}

export const bytesOf = (letters: string) => Uint8Array.from(letters, (c) => c.charCodeAt(0));

/**
 * A file, in `lettersOf`, with a page's block in place of the one it had. A stylesheet can't hold the script, so that
 * has to go somewhere else.
 */
export function withBlock(
  before: string,
  page: string,
  { css, script }: { css: string; script: string },
  sheet = false
) {
  const text = withoutBlocks(before, [page]);

  const lines = sheet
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

  const at = sheet ? text.length : headOf(text);

  return text.slice(0, at) + lettersOf(new TextEncoder().encode(block)) + text.slice(at);
}
