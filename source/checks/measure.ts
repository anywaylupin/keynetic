/**
 * The three numbers in the README, on this computer. CONTRIBUTING.md says how they're counted.
 *
 *   npm run measure
 *   npm run measure -- https://example.com   the third one for websites instead of the sample page
 */
import { execSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import pack from '../../package.json' with { type: 'json' };
import { ROOT } from '../build.ts';
import { MOMENT, STILL } from './demo.ts';

const dir = mkdtempSync(join(tmpdir(), 'keynetic-measure-'));

const env = { ...(process.env as Record<string, string>), KEYNETIC_HOME: dir };

async function start() {
  const client = new Client({ name: 'measure', version: '0' });

  const from = performance.now();

  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [fileURLToPath(new URL('server/main.js', ROOT))],
      env,
      stderr: 'ignore'
    })
  );
  await client.listTools();
  return { client, took: performance.now() - from };
}

// 1. What an install brings with it.
const { size, unpackedSize } = JSON.parse(
  execSync('npm pack --dry-run --json --ignore-scripts', { cwd: fileURLToPath(ROOT), encoding: 'utf8', stdio: 'pipe' })
)[0];

const mb = (bytes: number) => `${(bytes / 1e6).toFixed(1)} MB`;

console.log(
  `Packages to install: ${Object.keys('dependencies' in pack ? (pack.dependencies as object) : {}).length} (${mb(size)} to download, ${mb(unpackedSize)} on disk)`
);

// 2. From starting it until the tools are listed. The first one isn't counted, the computer reads the files then.
const times: number[] = [];

for (let i = 0; i < 12; i++) {
  const { client, took } = await start();

  if (i) times.push(took);
  await client.close();
}
times.sort((a, b) => a - b);
console.log(`Tools ready: ${Math.round(times[5])} ms (${Math.round(times[0])} to ${Math.round(times[10])})`);

// 3. Everything that's said between the agent and the tools for one recommendation, with a second try at the moment.
const { client } = await start();

/** A PNG says its size at its beginning, and a JPEG in the part that starts with C0 or C2. */
function sizeOf(picture: Buffer) {
  if (picture[0] !== 0xff) return [picture.readUInt32BE(16), picture.readUInt32BE(20)];
  for (let at = 2; ; at += 2 + picture.readUInt16BE(at + 2))
    if ([0xc0, 0xc2].includes(picture[at + 1])) return [picture.readUInt16BE(at + 7), picture.readUInt16BE(at + 5)];
}

async function recommend(page: { url: string } | { path: string }) {
  let words = 0;

  let pictures = 0;

  async function use(name: string, args: Record<string, unknown>) {
    const { content, isError } = (await client.callTool({ name, arguments: args })) as {
      content: { text?: string; data?: string }[];
      isError?: boolean;
    };

    if (isError) throw new Error(content[0].text);
    words += JSON.stringify(args).length;
    for (const { data, text } of content)
      if (data) pictures += sizeOf(Buffer.from(data, 'base64')).reduce((sum, side) => sum * Math.ceil(side / 28), 1);
      else words += text?.length ?? 0;
    return content[0].text ?? '';
  }

  const { pageId } = JSON.parse(await use('open_page', page));

  const parts = await use('suggest_animations', { pageId });

  // The same moment everywhere, only on other parts: what's counted is its length and what comes back.
  const ids = [...parts.matchAll(/^(\d+) (?!menu)\w/gm)].map(([, id]) => id);

  const steps = 'url' in page ? MOMENT.steps.map((s, i) => ({ ...s, targets: [ids[i % ids.length]] })) : MOMENT.steps;

  for (let i = 0; i < 2; i++) await use('make_moment', { pageId, idea: MOMENT.idea, steps });
  await use('export', { pageId, format: 'css' });
  await client.callTool({ name: 'close_page', arguments: { pageId } });
  return [words / 3.5, pictures].map(Math.round);
}

const still = join(dir, 'still.html');

await writeFile(still, STILL);

const addresses = process.argv.slice(2);

for (const page of addresses.length ? addresses.map((url) => ({ url })) : [{ path: still }]) {
  const [words, pictures] = await recommend(page);

  console.log(
    `A recommendation: ${words + pictures} tokens, ${pictures} of them for pictures${'url' in page ? `, ${page.url}` : ''}`
  );
}

await client.close();
await rm(dir, { recursive: true, force: true, maxRetries: 5 });
