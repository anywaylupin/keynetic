import { mkdtempSync } from 'node:fs';
import { readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { connect, write } from './test-client.ts';
import { addBlock, fileFor, madeUp, takeBlocks } from './website.ts';

const dir = mkdtempSync(join(tmpdir(), 'keynetic-website-'));

const { studio, call, data, close } = await connect(join(dir, 'home'));

afterAll(async () => {
  await close();
  await rm(dir, { recursive: true, force: true });
});

const says = async (args: Record<string, unknown>) => {
  const { content, isError } = await call('add_to_website', args);

  return { text: content[0].text as string, isError, picture: content[1]?.mimeType };
};

/** Opens a page and gives one of its elements an animation. */
async function animated(open: Record<string, unknown>, target: string, spec: Record<string, unknown> = {}) {
  const { pageId, note } = await data('open_page', open);

  await data('set_animation', { pageId, targets: [target], preset: 'pop', ...spec });
  return { pageId, note };
}

describe.concurrent('changes in a website', () => {
  it('go into the page’s own file and out of it without a trace', async () => {
    const path = await write(join(dir, 'own'), { 'site.css': '.hero > .top h1{animation:in 3s}@keyframes in{}' });

    const file = join(path, 'index.html');

    // Line ends from Windows, and a letter in an old encoding.
    const was = Buffer.from(
      '<!doctype html>\r\n<head><title>Caf\xe9</title>\r\n<link rel="stylesheet" href="site.css">  </head>\r\n<div class="hero"><div class="top"><h1>Hello</h1></div></div>\r\n<p>More</p>',
      'latin1'
    );

    await writeFile(file, was);

    const { pageId } = await animated({ path }, 'h1');

    const first = await says({ pageId });

    expect(first.text).toContain(`Added to ${file}`);
    // The page's own rule for the heading is more specific than a selector that only finds it.
    expect(first.text).toContain('all of it plays');
    expect(first.picture).toBe('image/jpeg');

    await data('set_animation', { pageId, targets: ['p'], preset: 'fadeIn' });
    expect((await says({ pageId })).text).toContain('all of it plays');

    const now = await readFile(file, 'latin1');

    expect(now.match(/keynetic:start/g)).toHaveLength(1);
    // The website can have a fadeIn of its own.
    expect(now).toContain(`@keyframes ${pageId}-fadeIn{`);
    expect(now).not.toMatch(/[^\r]\n/);
    expect((await says({ pageId, undo: true })).text).toContain('Taken out of');
    expect(await readFile(file)).toEqual(was);
    expect((await says({ pageId, undo: true })).isError).toBe(true);
  });

  it('stay next to the ones from another chat, which can take out all of them', async () => {
    const path = await write(join(dir, 'twice'), { 'index.html': '<head></head><h1>One</h1><p>Two</p>' });

    const one = await animated({ path }, 'h1');

    await says(one);

    const two = await animated({ path }, 'p');

    expect(two.note).toContain('add_to_website put in');
    await says(two);

    const now = () => readFile(join(path, 'index.html'), 'utf8');

    expect((await now()).match(/keynetic:start/g)).toHaveLength(2);
    await says({ ...two, undo: true });
    expect(await now()).toContain(`keynetic:start ${one.pageId} `);

    const { pageId } = await data('open_page', { path });

    await says({ pageId, undo: true });
    expect(await now()).toBe('<head></head><h1>One</h1><p>Two</p>');
  });

  it('go into the project of a page that was built', async () => {
    const page = (script: string) =>
      `<!doctype html><html><head><title>Shop</title><script type="module" src="${script}"></script></head><body><div id="root"></div></body></html>`;

    const path = await write(join(dir, 'project'), {
      'package.json': '{}',
      'index.html': page('/src/main.tsx'),
      'dist/index.html': page('/main.js'),
      'dist/main.js': 'document.querySelector("#root").innerHTML = "<h1>Built</h1>"'
    });

    const { pageId } = await animated({ path }, 'h1');

    const { text, picture } = await says({ pageId });

    expect(text).toContain(`Added to ${join(path, 'index.html')}`);
    expect(text).toMatch(/isn't on file:.+dist\/index\.html yet/);
    expect(text).toContain('Other pages use this file too');
    expect(picture).toBeUndefined();

    // What a build does.
    const source = await readFile(join(path, 'index.html'), 'utf8');

    await writeFile(join(path, 'dist/index.html'), source.replace('/src/main.tsx', '/main.js'));
    expect((await says({ pageId })).text).toContain('all of it plays');
  });

  it('wait for scrolling in a page that its scripts put together', async () => {
    const path = await write(join(dir, 'served'), {
      'index.html':
        '<!doctype html><html><head><title>App</title></head><body><main></main><script>setTimeout(() => { document.querySelector("main").innerHTML = "<div style=height:1500px>Top</div><h2>Later</h2>"; }, 200)</script></body></html>'
    });

    const file = join(path, 'index.html');

    const server = createServer(async (_, res) => {
      res.setHeader('content-type', 'text/html');
      res.end(await readFile(file));
    });

    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    try {
      const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;

      const { pageId } = await animated({ url }, 'h2', { when: 'scroll' });

      expect((await says({ pageId })).text).toContain("opened by its address, so I don't know its files");
      expect((await says({ pageId, file: path })).text).toContain('all of it plays');

      const visitor = await (await studio.windows()).newPage();

      const h2 = () =>
        visitor.evaluate(() => {
          const el = document.querySelector('h2') as Element;

          return [getComputedStyle(el).opacity, ...el.getAnimations().map((a) => a.playState)];
        });

      await visitor.goto(url);
      await visitor.waitForSelector('h2', { state: 'attached' });
      expect(await h2()).toEqual(['0', 'paused', 'finished']);
      await visitor.evaluate(() => scrollTo(0, 2000));
      await expect.poll(h2, { timeout: 5000 }).toEqual(['1', 'finished']);
    } finally {
      server.close();
    }
  });

  it('go into a stylesheet when there is no other place, with the script on its own', async () => {
    const was = 'h1{color:red}';

    const path = await write(join(dir, 'styles'), {
      'index.html': '<head><link rel="stylesheet" href="css/all.css"></head><h1>Hello</h1>',
      'css/all.css': was
    });

    const file = join(path, 'css/all.css');

    const { pageId } = await animated({ path }, 'h1', { when: 'scroll' });

    const { text } = await says({ pageId, file });

    expect(text).toContain('all of it plays');
    expect(text).toContain('new IntersectionObserver');
    // It's remembered.
    await says({ pageId, undo: true });
    expect(await readFile(file, 'utf8')).toBe(was);
  });

  it('are looked at on a phone, where other things go wrong', async () => {
    const path = await write(join(dir, 'phone'), {
      'index.html':
        '<head><style>body{margin:0}h1{width:300px;margin:0 auto}</style></head><h1>Hello</h1><style>.x{color:red}</style>'
    });

    const { pageId } = await animated({ path }, 'h1', { preset: undefined, keyframes: 'from{translate:400px 0}' });

    const { text } = await says({ pageId });

    expect(text).toMatch(
      /found, only at phone size:\n- 0 headline can't be read .+\n- 0 headline makes the page wider/
    );
    expect(text).not.toContain('nothing to fix');
  });

  it('say so when the page doesn’t take them', async () => {
    const path = await write(join(dir, 'strict'), {
      'index.html':
        '<head><meta http-equiv="Content-Security-Policy" content="style-src \'self\'"></head><h1>Hello</h1>'
    });

    const { pageId } = await animated({ path }, 'h1');

    expect((await says({ pageId })).text).toContain('Its security policy (CSP) may not allow styles');
  });

  it('are refused where they would break something', async () => {
    const path = await write(join(dir, 'refused'), { 'index.html': '<h1>Hello</h1>', 'layout.tsx': '<head></head>' });

    const { pageId } = await animated({ path }, 'h1');

    expect(await says({ pageId, file: join(path, 'layout.tsx') })).toMatchObject({
      isError: true,
      text: expect.stringContaining("I can't add to layout.tsx")
    });
    expect((await says({ pageId, file: join(path, 'none.css') })).text).toContain('There is nothing at');

    const sample = await animated({ sample: 'launch' }, 'h1');

    expect((await says(sample)).text).toContain("isn't part of a website");
  });
});

it('finds the place for a block in any page, and leaves everything else as it was', async () => {
  const pages = {
    '<head>\n  <title>A</title>\n  </head>\n<body>': '<head>\n  <title>A</title>\n|  </head>\n<body>',
    '<head><title>A</title>\t</head><body>': '<head><title>A</title>|\t</head><body>',
    '<head><!-- </head> --><script>"</head>"</script></HEAD >':
      '<head><!-- </head> --><script>"</head>"</script>|</HEAD >',
    '<title>A</title><body class="x">': '<title>A</title>|<body class="x">',
    '<title>A</title><h1>A</h1>  ': '<title>A</title><h1>A</h1>|  '
  };

  const file = join(dir, 'place.html');

  for (const [page, placed] of Object.entries(pages)) {
    await writeFile(file, page);
    await addBlock(file, 'p1', { css: 'a{content:"</style>"}', script: '' });

    const now = await readFile(file, 'utf8');

    expect(now.replace(/<!-- keynetic:start[\s\S]*keynetic:end -->\n/, '|')).toBe(placed);
    expect(now).toContain('content:"<\\/style>"');
    expect(await takeBlocks(file, 'p1')).toBe(1);
    expect(await readFile(file, 'utf8')).toBe(page);
  }
});

it('finds the file that a page’s <head> is in', async () => {
  const at = await write(join(dir, 'files'), {
    'vite/package.json': '{}',
    'vite/index.html': '<head></head>',
    'vite/dist/index.html': '<head></head>',
    'next/package.json': '{}',
    'next/src/app/globals.css': '',
    'next/out/index.html': '<head></head>',
    'static/index.html': '<head></head>',
    'static/about.html': '<head></head>',
    'static/build/old.html': '<head></head>',
    'other/package.json': '{}',
    'other/build/index.html': '<head></head>'
  });

  const file = (path: string) => `file:///${join(at, path).replaceAll('\\', '/').replace(/^\//, '')}`;

  const found = async (from: string, given?: string) =>
    (await fileFor(from, given && join(at, given))).slice(at.length + 1).replaceAll('\\', '/');

  expect(await found(file('vite/dist/index.html'))).toBe('vite/index.html');
  expect(await found(file('next/out/index.html'))).toBe('next/src/app/globals.css');
  expect(await found(file('static/about.html'))).toBe('static/about.html');
  // Nothing says that a build made this one.
  expect(await found(file('static/build/old.html'))).toBe('static/build/old.html');
  expect(await found('https://a.test/about', 'static')).toBe('static/about.html');
  expect(await found('http://localhost:5173/pricing', 'vite')).toBe('vite/index.html');
  await expect(found(file('other/build/index.html'))).rejects.toThrow('gone after the next build');
});

it('knows class names that a build tool made up', () => {
  const made = ['.css-1dbjc4n', '.Hero_title__a1B2c', '._card_1k9d2_7', '.EgL3uq_logo', '.svelte-1a2b3c'];

  expect(madeUp([...made, `h1${made[0]} > p:nth-of-type(2)`])).toEqual(made);
  expect(madeUp(['h1.hero__title', 'a.nav__links.is-on', 'p.mt-4', 'main > div:nth-of-type(2)', '#buy'])).toEqual([]);
});
