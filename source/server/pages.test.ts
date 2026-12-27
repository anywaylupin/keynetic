import { mkdtempSync } from 'node:fs';
import { readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { GUIDES } from './guides.ts';
import { connect, write } from './test-client.ts';

const dir = mkdtempSync(join(tmpdir(), 'keynetic-pages-'));

const { call, data, close } = await connect(join(dir, 'home'));

afterAll(async () => {
  await close();
  await rm(dir, { recursive: true, force: true });
});

const says = async (name: string, args: Record<string, unknown>) => {
  const { content, isError } = await call(name, args);

  return { text: content[0].text as string, isError, picture: content[1]?.mimeType };
};

/** One of each thing that goes wrong, and one that's fine, on a computer that can't always keep up. */
const FAULTS = `<!doctype html><title>Faults</title><style>
  div { position: absolute; width: 260px; height: 180px; top: 40px }
  #jump { left: 40px; background: #c33 } #a, #b { left: 400px; transition: opacity .4s } #a { background: #2a5 }
  #b { background: #25a; opacity: 0 } #pop { left: 760px; width: 400px; height: 300px; background: #b80 }
  #fine { left: 40px; top: 380px; background: #63a; transition: translate .5s }
  #light { left: 500px; top: 380px; width: 500px; height: 300px; background: #000 }</style>
<button id="go">Go</button><div id="jump"></div><div id="a"></div><div id="b"></div><div id="pop"></div><div id="fine"></div>
<div id="light"></div><script>const stall = (ms) => { for (const t = performance.now(); performance.now() - t < ms;); };
go.onclick = () => {
  setTimeout(() => stall(75), 150);
  setTimeout(() => { jump.style.translate = '0 420px' }, 400);
  setTimeout(() => { stall(150); pop.style.display = 'none' }, 700);
  a.style.opacity = 0; b.style.opacity = 1; fine.style.translate = '400px 0';
  let n = 0;
  const i = setInterval(() => { light.style.background = n++ % 2 ? '#000' : '#fff'; if (n > 12) clearInterval(i) }, 90);
}</script>`;

/** Shows nothing without its script, which mostly does nothing, and keeps the largest picture waiting. */
const SLOW = {
  'index.html': `<!doctype html><title>Slow</title><meta name="viewport" content="width=device-width">
    <link rel="stylesheet" href="a.css"><link rel="stylesheet" href="b.css"><div id="app"></div><script src="app.js"></script>`,
  'a.css': `body{margin:0}${Array.from({ length: 4000 }, (_, i) => `.a${i * 7919}{color:#${(i * 48271).toString(16).padStart(6, '0').slice(-6)}}`).join('')}`,
  'b.css': `@import "a.css?again";h1{font:3rem serif}`,
  'app.js': `document.querySelector('#app').innerHTML = '<h1>Here at last</h1><img loading="lazy" src="big.svg" width="390" height="500">';
    function never() { return ${JSON.stringify(Array.from({ length: 9000 }, (_, i) => (i * 2654435761) % 4294967296))} }`,
  'big.svg':
    '<svg xmlns="http://www.w3.org/2000/svg" width="390" height="500"><rect width="390" height="500" fill="#c63"/></svg>'
};

describe('pages as people get them', () => {
  it('hands out every guide, with its parts and its files', async () => {
    for (const guide of Object.keys(GUIDES)) {
      const { text, isError } = await says('read_guide', { guide });

      expect(isError, guide).toBeFalsy();
      expect(text.length, guide).toBeGreaterThan(500);
      expect(text, guide).not.toMatch(/^---/);
      for (const part of /read_guide's part: (.+)\./.exec(text)?.[1].split(', ') ?? [])
        expect((await says('read_guide', { guide, part })).text, part).toMatch(/^# /);
      for (const file of /to copy: (.+)\.$/.exec(text)?.[1].split(', ') ?? [])
        expect((await readFile(file)).length, file).toBeGreaterThan(100);
    }
    expect((await says('read_guide', { guide: 'keynetic-passage', part: '../../../x' })).text).toContain(
      'these parts: ways'
    );
  });

  // Again when a computer was too busy to show one of the flashes. What's found in a film is tested in seen.test.ts.
  it('films what goes wrong when something is pressed', { retry: 2 }, async () => {
    const path = join(await write(dir, { 'faults.html': FAULTS }), 'faults.html');

    const { text, picture } = await says('film', { path, steps: [{ click: '#go' }, { wait: 1700 }] });

    expect(text).toMatch(/Jumps, \d+ ms: div#jump by 420 px/);
    expect(text).toMatch(/at once, \d+ ms: div#pop is gone/);
    expect(text).toContain('div#a fades into div#b');
    expect(text).toMatch(/Flashes [4-7] times/);
    expect(text).not.toContain('div#fine');
    expect(picture).toBe('image/jpeg');

    expect((await says('film', { path, steps: [{ hover: '#fine' }] })).text).toContain('Nothing on the page changed');
    expect(await says('film', { path, steps: [{ click: '#nobody' }] })).toMatchObject({
      isError: true,
      text: expect.stringContaining('#nobody')
    });
    expect((await says('film', { path, steps: [{ wait: 40_000 }] })).text).toContain('at most 30 s');
  });

  it.concurrent('says what keeps a page from being seen', async () => {
    const path = await write(join(dir, 'slow'), SLOW);

    const { text, picture } = await says('check_loading', { path });

    expect(text).toContain('Nothing can be seen until scripts ran');
    expect(text).toContain('Nothing is drawn before a.css');
    expect(text).toMatch(/of script never ran: app\.js \(\d+% of/);
    expect(text).toContain('It was read from this computer');
    expect(picture).toBe('image/jpeg');
  });

  it.concurrent('lets a part of a page explode, and takes that out again', async () => {
    const was =
      '<!doctype html><title>Shop</title><body><h1 id="hero" style="width:600px;padding:80px;background:#264;color:#fff">Coffee</h1></body>';

    const path = await write(join(dir, 'shop'), { 'index.html': was });

    const { pageId } = await data('open_page', { path });

    expect((await says('add_explosion', { pageId, target: '#hero', trigger: '#nobody' })).text).toContain(
      'Nothing on the page is #nobody'
    );
    expect(await readFile(join(path, 'index.html'), 'utf8')).toBe(was);

    const { text, picture } = await says('add_explosion', { pageId, target: '#hero', title: 'The night roast' });

    expect(text).toContain('explosion.js');
    expect(text).not.toContain('Flashes');
    expect(picture).toBe('image/jpeg');
    expect((await says('add_explosion', { pageId, undo: true })).text).toContain('Taken out');
    expect(await readFile(join(path, 'index.html'), 'utf8')).toBe(was);
  });
});
