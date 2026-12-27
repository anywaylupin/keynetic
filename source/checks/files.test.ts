import { readFile, stat } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import pack from '../../package.json' with { type: 'json' };
import { BUILT, built, ROOT } from '../build.ts';
import { GUIDES } from '../server/guides.ts';
import { files } from './people-get.ts';

const read = (path: string) => readFile(new URL(path, ROOT), 'utf8');

const json = async (path: string) => JSON.parse(await read(path));

const named = (pattern: RegExp) => files.filter((f) => pattern.test(f));

it('is what the source builds', async () => {
  const made = await built();

  for (const [path, data] of made)
    expect(
      data.equals(await readFile(new URL(path, ROOT)).catch(() => Buffer.alloc(0))),
      `${path}: npm run build`
    ).toBe(true);
  for (const folder of BUILT)
    expect(files.filter((f) => f.startsWith(`${folder}/`)).sort()).toEqual(
      [...made.keys()].filter((f) => f.startsWith(`${folder}/`)).sort()
    );
});

// What Claude's chat, Cowork, Claude Code and its directory refuse, or do on their own.
it('installs everywhere', async () => {
  const sizes = await Promise.all(files.map(async (f) => (await stat(new URL(f, ROOT))).size));

  expect(files.length).toBeLessThan(512);
  expect(files.filter((_, i) => sizes[i] > 5 * 1024 ** 2)).toEqual([]);
  expect(
    named(/^(bin\/|\.mcp\.json$|package-lock\.json$|npm-shrinkwrap\.json$|bun\.lockb?$|yarn\.lock$|pnpm-lock)/)
  ).toEqual([]);
  expect(named(/(^|\/)(\.DS_Store|Thumbs\.db|desktop\.ini|node_modules\/)/)).toEqual([]);
});

it('says in the change log what is new in this version', async () => {
  expect(await read('CHANGELOG.md')).toMatch(
    new RegExp(`^## ${pack.version.replaceAll('.', '\\.')}\\b.*\\n\\n[^\\s#]`, 'm')
  );
});

// Every tool has the heads of all skills in every chat, and reads a whole one when it's needed.
describe('skills', () => {
  const skills = named(/^skills\/[^/]+\/SKILL\.md$/);

  it('are the guides that the server hands out', () => {
    expect(skills.map((f) => f.split('/')[1]).sort()).toEqual(Object.keys(GUIDES).sort());
  });

  it.each(skills)('%s', async (path) => {
    const text = await read(path);

    // Nothing else in its head: some tools refuse a field they don't know.
    const [, name, description] = /^---\nname: (.+)\ndescription: (.+)\n---\n/.exec(text) ?? [];

    expect(name).toBe(path.split('/')[1]);
    expect(description.length).toBeLessThanOrEqual(500);
    expect(description).not.toContain(': ');
    expect(Buffer.byteLength(text)).toBeLessThanOrEqual(6000);
    for (const [, file] of text.matchAll(/`((?:references|assets)\/[^`]+)`/g))
      expect(files, `in ${path}`).toContain(`skills/${name}/${file}`);
  });

  it.each(named(/^skills\/.+\/references\//))('%s', async (path) => {
    expect(Buffer.byteLength(await read(path))).toBeLessThanOrEqual(7000);
  });
});

describe('tool files', () => {
  it('has a listing that stores take', async () => {
    const { interface: shown } = (await json('plugin.json')).extensions['com.openai'];

    expect(shown.displayName.length).toBeLessThanOrEqual(30);
    expect(shown.shortDescription.length).toBeLessThanOrEqual(30);
    expect(shown.defaultPrompt.length).toBeLessThanOrEqual(3);
    for (const prompt of shown.defaultPrompt) expect(prompt.length).toBeLessThanOrEqual(128);
    expect((await json('server.json')).description.length).toBeLessThanOrEqual(100);
    expect(pack.keywords.length).toBeLessThanOrEqual(25);
  });

  it('names files that are there', async () => {
    for (const path of ['.claude-plugin/plugin.json', '.cursor-plugin/plugin.json', 'plugin.json'])
      for (const [, file] of (await read(path)).matchAll(/"(?:\.\/|\$\{\w+\}\/)?((?:assets|agents|server)\/[^"]+)"/g))
        expect(files, `in ${path}`).toContain(file);
  });
});

it.each(named(/^[^/]+\.md$/))('%s has no dead ends', async (path) => {
  const text = await read(path);

  // A link to a heading of the same page, as GitHub writes it.
  const headings = [...text.matchAll(/^#+ (.+)$/gm)].map(([, h]) =>
    h
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]/gu, '')
      .replaceAll(' ', '-')
  );

  for (const [, link] of [...text.matchAll(/\]\(([^)\s]+)\)|(?:src|srcset|href)="([^"]+)"/g)].map((m) => [
    m[0],
    m[1] ?? m[2]
  ])) {
    if (/^https?:/.test(link)) continue;

    const [file, heading] = link.split('#');

    if (file) expect(files, `in ${path}`).toContain(file);
    else expect(headings, `in ${path}`).toContain(heading);
  }
});
