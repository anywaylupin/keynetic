import { execSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { ROOT } from '../build.ts';
import { GUIDES } from '../server/guides.ts';
import { write } from '../server/test-client.ts';

const dir = mkdtempSync(join(tmpdir(), 'keynetic-bare-'));

const client = new Client({ name: 'bare', version: '0' });

/** The tools that were used, which has to be all of them. */
const used = new Set<string>();

type Answer = { content: { type: string; text?: string; mimeType?: string }[]; isError?: boolean };

async function use(name: string, args: Record<string, unknown> = {}) {
  const { content, isError } = (await client.callTool({ name, arguments: args }, undefined, {
    timeout: 180_000
  })) as Answer;

  const text = content.find((c) => c.type === 'text')?.text ?? '';

  if (isError) throw new Error(`${name}: ${text}`);
  used.add(name);
  return { text, picture: content.some((c) => c.type === 'image') };
}

const PAGE = `<!doctype html><html lang="en"><head><title>Bare</title><meta name="viewport" content="width=device-width">
<style>@keyframes in { from { opacity: 0 } } body { margin: 0; font: 20px serif } h1 { animation: in .5s both }
#card { width: 400px; height: 260px; background: #c63; color: #fff }</style></head>
<body><h1>Fresh bread</h1><p>Baked at six, gone by noon.</p><a href="#card">Order</a><div id="card">Today: rye</div></body></html>`;

// What npm would send, unpacked in a folder that has nothing else around it.
beforeAll(async () => {
  execSync(`npm pack --pack-destination "${dir}"`, { cwd: fileURLToPath(ROOT), stdio: 'pipe' });
  execSync(`tar -xf ${(await readdir(dir))[0]}`, { cwd: dir });
  await client.connect(
    new StdioClientTransport({
      // GitHub also runs it with the oldest Node that people can have.
      command: process.env.SERVER_NODE || process.execPath,
      args: [join(dir, 'package/server/main.js')],
      env: { ...(process.env as Record<string, string>), KEYNETIC_HOME: join(dir, 'home') },
      stderr: 'inherit'
    })
  );
});

afterAll(async () => {
  await client.close();
  await rm(dir, { recursive: true, force: true, maxRetries: 5 });
});

it('does everything from the packed file, with nothing installed', async () => {
  const { tools } = await client.listTools();

  const site = await write(join(dir, 'site'), { 'index.html': PAGE });

  const file = join(site, 'index.html');

  const { pageId } = JSON.parse((await use('open_page', { path: site })).text);

  expect((await use('list_pages')).text).toContain(pageId);
  expect((await use('list_layers', { pageId, query: 'h1' })).text).toContain('"label":"h1"');
  await use('retime_animation', { pageId, targets: ['h1'], duration: 900 });
  expect((await use('get_timeline', { pageId })).text).toContain('900');
  expect((await use('suggest_animations', { pageId })).picture).toBe(true);
  await use('make_moment', {
    pageId,
    idea: 'The card is put on the table.',
    steps: [{ targets: ['#card'], keyframes: 'from { opacity: 0; translate: 0 40px }', duration: 400 }]
  });
  await use('set_animation', { pageId, targets: ['p'], preset: 'slideUp' });
  expect((await use('preview', { pageId, at: [0, 400] })).picture).toBe(true);

  await use('show_panel', { pageId });
  expect(JSON.parse((await use('panel_page', { pageId, piece: 0 })).text)).toMatchObject({ pieces: 1 });

  const { contents } = await client.readResource({ uri: 'ui://keynetic/panel.html' });

  expect((contents[0] as { text: string }).text).toContain('Built from ../source');

  const state = JSON.parse((await use('export', { pageId, format: 'state' })).text);

  await use('clear_animation', { pageId, all: true });
  await use('apply_state', { pageId, state });
  expect((await use('export', { pageId, format: 'css' })).text).toContain('@keyframes');

  await use('add_to_website', { pageId });
  expect(await readFile(file, 'utf8')).toContain('keynetic:start');
  await use('add_to_website', { pageId, undo: true });
  expect(await readFile(file, 'utf8')).toBe(PAGE);

  expect((await use('add_explosion', { pageId, target: '#card', title: 'Gone' })).picture).toBe(true);
  await use('add_explosion', { pageId, undo: true });
  expect(await readFile(file, 'utf8')).toBe(PAGE);

  expect((await use('film', { path: site, steps: [{ scroll: 1, wait: 300 }] })).picture).toBe(true);
  expect((await use('check_loading', { path: site })).text).toContain('ms');
  for (const guide of Object.keys(GUIDES)) await use('read_guide', { guide });
  await use('make_artifact', { pageId, as: 'proposal', folder: join(dir, 'share') });
  await use('close_page', { pageId });

  // The other two open a window on somebody's screen.
  expect([...used, 'show_page', 'sign_in'].sort()).toEqual(tools.map((t) => t.name).sort());
  expect(tools).toHaveLength(23);
});
