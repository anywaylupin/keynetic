import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { StudioError } from './error.ts';

/** The plugin's skills, for apps that have no plugins: the same files, handed out by a tool. */
export const GUIDES = {
  keynetic: 'one moment, or small motion, on any page',
  'keynetic-timeline': 'a homepage that scrolls like a timeline, whose scenes turn into each other',
  'keynetic-explosion': 'a part of a page burns, bursts into a black universe, and comes back',
  'keynetic-passage': 'one page turns into the next, like a homepage into its app',
  'keynetic-loading': 'something to see right away on a slow phone',
  'keynetic-review': 'what to look for in motion, and how to report it'
};

export type Guide = keyof typeof GUIDES;

/** Next to `server`, which is what's built, or seen from this file. */
const HOME = ['../skills/', '../../skills/']
  .map((path) => new URL(path, import.meta.url))
  .find((home) => existsSync(home));

const at = (path: string) => {
  if (!HOME) throw new Error('The skills are missing from this install.');
  return fileURLToPath(new URL(path, HOME));
};

/** A file that a skill has ready to use. */
export const readyFile = (skill: Guide, name: string) => at(`${skill}/assets/${name}`);

/** What's before the first heading is for apps with skills. */
const withoutHead = (text: string) => text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n+/, '');

const namesIn = (dir: string) => readdir(dir).catch(() => [] as string[]);

/** A guide, or one of its parts, and what else it has. */
export async function readGuide(guide: Guide, part?: string) {
  const [parts, files] = await Promise.all(['references', 'assets'].map((d) => namesIn(at(`${guide}/${d}`))));

  const known = parts.map((p) => p.replace(/\.md$/, ''));

  if (part) {
    const name = part.replace(/^references\//, '').replace(/\.md$/, '');

    if (!known.includes(name))
      throw new StudioError(`${guide} has ${known.length ? `these parts: ${known.join(', ')}` : 'no parts'}.`);
    return readFile(at(`${guide}/references/${name}.md`), 'utf8');
  }
  return [
    withoutHead(await readFile(at(`${guide}/SKILL.md`), 'utf8')).trimEnd(),
    ...(known.length ? [`Its references, for read_guide's part: ${known.join(', ')}.`] : []),
    ...(files.length
      ? [`Its files are on this computer, to copy: ${files.map((f) => readyFile(guide, f)).join(', ')}.`]
      : [])
  ].join('\n\n');
}
