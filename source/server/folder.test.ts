import { mkdtempSync } from 'node:fs';
import { readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { connect, write } from './test-client.ts';

const dir = mkdtempSync(join(tmpdir(), 'keynetic-folder-'));

const { studio, call, data, close } = await connect(join(dir, 'home'));

afterAll(async () => {
  await close();
  await rm(dir, { recursive: true, force: true });
});

const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"/>';

const MOVES = 'h1{color:rgb(1, 2, 3);animation:in 1s}@keyframes in{from{opacity:0}}';

const page = (body: string) =>
  `<!doctype html><html><head><title>Bakery</title><link rel="stylesheet" href="/css/site.css"></head><body><h1>Bread worth waking up for</h1>${body}</body></html>`;

/** What Vite and the like put out: a page that its script fills. */
const APP = {
  'index.html':
    '<!doctype html><html><head><title>Shop</title><script type="module" crossorigin src="/assets/a.js"></script></head><body><div id="root"></div></body></html>',
  'assets/a.js':
    // biome-ignore lint/suspicious/noTemplateCurlyInString: it's the page's own script
    'import { words } from "./b.js"; document.querySelector("#root").innerHTML = `<main><h1>${words}</h1><p>${location.pathname}</p><img src="${new URL("c.svg", import.meta.url).href}"></main>`;',
  'assets/b.js': 'export const words = "Built bread";',
  'assets/c.svg': SVG
};

describe('folders', () => {
  it('open like websites, with links from the top and the other pages', async () => {
    const path = await write(join(dir, 'site'), {
      'index.html': page('<img src="/img/a.svg"><img src="/img/none.svg"><a href="/about.html">About</a>'),
      'about.html': page('<p>We are three bakers</p>'),
      'blog/index.html': page('<img src="../img/a.svg"><img src="../big.svg">'),
      'css/site.css': `${MOVES}body{background:url(/img/a.svg)}p::after{content:"</style><i>"}`,
      'img/a.svg': SVG,
      '.env': 'KEY=1',
      '.git/index.html': 'hidden',
      'node_modules/x/index.html': 'not one of its pages'
    });

    const opened = await data('open_page', { path });

    expect(opened).toMatchObject({
      title: 'Bakery',
      missing: ['/img/none.svg'],
      pages: ['about.html', 'blog/index.html']
    });
    expect(opened.from).toMatch(/^file:.+site\/index\.html$/);
    expect(opened.animated).toEqual([expect.stringMatching(/^\d+ h1: /)]);

    const { text, inlined, linked } = await data('export', { pageId: opened.pageId, format: 'standalone' });

    expect({ inlined, linked }).toEqual({ inlined: 3, linked: 1 });
    expect(text).toContain('color:rgb(1, 2, 3)');
    // Written into the page as it is, it would end the stylesheet there.
    expect(text).toContain('content:"<\\/style><i>"');
    // What stays outside is found from where the page is, not at an address that only this browser knows.
    expect(text).toContain('src="./img/none.svg"');
    expect(text).not.toMatch(/localhost|<base/);

    const deeper = await data('open_page', { path, page: 'blog/' });

    expect(deeper.missing).toEqual(['/big.svg']);
    expect((await data('export', { pageId: deeper.pageId, format: 'standalone' })).text).toContain('src="../big.svg"');

    // Only the page's own files, and none that are hidden.
    const s = await studio.get(opened.pageId);

    const status = (url: string) => s.page.evaluate((u) => fetch(u).then((r) => r.status), url);

    expect(await status('/about')).toBe(200);
    expect(await status('/.env')).toBe(404);
    // What Windows also calls it.
    expect(await status('/ENV~1')).toBe(404);
    expect(await status('/..%2f..%2f..%2fpackage.json')).toBe(404);
    expect(await status('/..%5c..%5c..%5cpackage.json')).toBe(404);

    expect((await data('show_page', { pageId: opened.pageId })).missing).toEqual([]);

    const window = (await studio.windows()).pages().at(-1);

    expect(await window?.evaluate(() => getComputedStyle(document.querySelector('h1') as Element).color)).toBe(
      'rgb(1, 2, 3)'
    );
  });

  it('open what a project was built to, and an address of an app', async () => {
    const path = await write(join(dir, 'app'), {
      'index.html': '<div id="root"></div><script type="module" src="/src/main.tsx"></script>',
      'package.json': '{}',
      ...Object.fromEntries(Object.entries(APP).map(([name, text]) => [`dist/${name}`, text]))
    });

    const opened = await data('open_page', { path });

    expect(opened.title).toBe('Shop');
    expect(opened.note).toMatch(/\/src\/main\.tsx.+has to be built.+built page, from \d{4}-/);
    expect(opened.note).toContain('Scripts built this page');

    const { text } = await data('export', { pageId: opened.pageId, format: 'standalone' });

    expect(text).toContain('Built bread');
    expect(text).toContain('src="data:image/svg+xml;base64,');

    const deeper = await data('open_page', { path, page: '/pricing' });

    expect(deeper.note).toContain('There is no file for /pricing');
    expect((await data('export', { pageId: deeper.pageId, format: 'standalone' })).text).toContain(
      '<p data-studio-id="3">/pricing</p>'
    );

    // The page itself, for who points at that.
    expect((await data('open_page', { path: join(path, 'dist', 'index.html') })).layerCount).toBe(5);
  });

  it('say what is wrong when there is no page to open', async () => {
    const path = await write(join(dir, 'source'), {
      'index.html': '<script type="module" src="/src/main.ts"></script>',
      'package.json': '{}',
      'docs/guide.html': page('')
    });

    const says = async (args: Record<string, unknown>) => {
      const res = await call('open_page', args);

      expect(res.isError).toBe(true);
      return res.content[0].text;
    };

    expect(await says({ path })).toMatch(/has to be built first: its page loads \/src\/main\.ts/);
    expect(await says({ path: join(path, 'docs') })).toMatch(/no index\.html in .+docs.+guide\.html/);
    expect(await says({ path: join(path, 'nowhere') })).toContain('There is nothing at');
    expect(await says({ path: join(path, 'package.json') })).toContain("isn't an HTML page");
    expect(await says({ path: join(path, 'docs', 'guide.html'), page: 'x' })).toContain('page goes with a folder');
    expect(await says({ url: 'https://a.test/', page: 'x' })).toContain('page goes with a folder');
  });

  it('are not opened for a page that works as a file, which can use what is next to its folder', async () => {
    const path = await write(join(dir, 'files'), {
      'pages/a.html': '<link rel="stylesheet" href="../css/site.css"><h1>Hello</h1><img src="none.png">',
      'css/site.css': MOVES
    });

    const opened = await data('open_page', { path: join(path, 'pages', 'a.html') });

    expect(opened.animated).toHaveLength(1);
    expect(opened.missing).toEqual([expect.stringMatching(/^file:.+pages\/none\.png$/)]);
    expect(opened.note).toContain('open the folder of the whole website');
  });
});

it('opens a page that is larger than what the browser keeps of one', async () => {
  const path = join(dir, 'large.html');

  await writeFile(
    path,
    `<h1>Large</h1><img src="data:image/svg+xml;base64,${Buffer.from(SVG).toString('base64')}"><!--${'x'.repeat(24_000_000)}-->`
  );

  const opened = await data('open_page', { path });

  expect(opened.layerCount).toBe(2);

  const out = join(dir, 'large-out.html');

  await data('export', { pageId: opened.pageId, format: 'standalone', path: out });
  expect((await readFile(out)).length).toBeGreaterThan(24_000_000);
});
