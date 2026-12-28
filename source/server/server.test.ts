import { mkdtempSync } from 'node:fs';
import { readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer as createSite, type RequestListener } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { connect } from './test-client.ts';

const dir = mkdtempSync(join(tmpdir(), 'keynetic-mcp-'));

const { client, studio, call, data, close } = await connect(join(dir, 'home'));

/** A website on this computer, for as long as `visit` takes. */
async function withSite(answer: RequestListener, visit: (origin: string) => Promise<void>) {
  const site = createSite(answer);

  await new Promise<void>((done) => site.listen(0, '127.0.0.1', done));
  try {
    await visit(`http://127.0.0.1:${(site.address() as AddressInfo).port}`);
  } finally {
    site.close();
  }
}

afterAll(async () => {
  await close();
  await rm(dir, { recursive: true, force: true });
});

/** The tab the person would be looking at. */
async function newestWindow() {
  const pages = (await studio.windows()).pages();

  return pages[pages.length - 1];
}

describe('keynetic MCP', () => {
  let page: string;

  it('says what every tool is called, and whether it changes something', async () => {
    const { tools } = await client.listTools();

    const yes = expect.any(Boolean);

    for (const { name, title, annotations } of tools) {
      expect(title, name).toBeTruthy();
      expect(annotations, name).toEqual({ readOnlyHint: yes, destructiveHint: yes, openWorldHint: yes });
    }

    const names = (hint: 'readOnlyHint' | 'destructiveHint') =>
      tools.filter((t) => t.annotations?.[hint]).map((t) => t.name);

    expect(names('readOnlyHint')).toEqual([
      'list_pages',
      'show_panel',
      'panel_page',
      'list_layers',
      'get_timeline',
      'preview',
      'read_guide',
      'check_loading'
    ]);
    expect(names('destructiveHint')).toEqual([
      'clear_animation',
      'export',
      'add_to_website',
      'add_explosion',
      'apply_state',
      'close_page'
    ]);
  });

  it('fits in what apps read of it', async () => {
    const { tools } = await client.listTools();

    expect(client.getInstructions()?.length).toBeLessThan(2000);
    for (const { name, description } of tools) expect(description?.length, name).toBeLessThan(2000);
    // All of it is in every chat, whether it's about animations or not.
    expect(JSON.stringify(tools).length).toBeLessThan(30_000);
  });

  it('opens a sample and reports what already animates', async () => {
    const opened = await data('open_page', { sample: 'launch' });

    page = opened.pageId;
    expect(opened.viewport).toBe('1280x720');
    expect(opened.layerCount).toBeGreaterThan(5);
    expect(opened.animated.length).toBeGreaterThan(0);
    expect(opened.animated[0]).toMatch(/^\d+ \S+: \S+ [\d.]+s /);
  });

  it('sets a preset by selector and shows it on the timeline', async () => {
    const set = await data('set_animation', {
      pageId: page,
      targets: ['h1'],
      preset: 'pop',
      duration: 900,
      easing: 'Back out'
    });

    const [id] = Object.keys(set);

    expect(set[id]).toMatchObject({ preset: 'pop', duration: 900, easing: 'cubic-bezier(.34,1.56,.64,1)' });

    const { layers } = await data('list_layers', { pageId: page, query: 'h1' });

    expect(layers).toEqual([
      { id, label: 'h1.headline', animation: expect.stringMatching(/^studio-pop 0.9s/), override: set[id] }
    ]);

    const timeline = await data('get_timeline', { pageId: page });

    expect(timeline.tracks.find((t: { id: string }) => t.id === id)?.duration).toBe(900);
  });

  it('retimes the page’s own animation without replacing it', async () => {
    const about = { pageId: page, query: 'nav', animatedOnly: true };

    const [nav] = (await data('list_layers', about)).layers;

    await data('retime_animation', { pageId: page, targets: [nav.id], duration: 1500, delay: 100 });

    const [now] = (await data('list_layers', about)).layers;

    expect(now.animation).toContain('1.5s');
    expect(now.animation).toContain(nav.animation.split(' ')[0]);
  });

  it('lists a few layers, says how many more there are, and finds what stands at a point', async () => {
    const few = await data('list_layers', { pageId: page, limit: 2 });

    expect(few.layers).toHaveLength(2);
    expect(few.more).toBeGreaterThan(2);

    const { pageId } = await data('open_page', {
      html: '<style>body{margin:0}h1{margin:180px 320px;width:640px;height:72px}</style><main><h1>Here</h1></main>'
    });

    expect((await data('list_layers', { pageId, at: [0.5, 0.3] })).layers).toMatchObject([
      { label: 'h1', box: [320, 180, 640, 72] },
      { label: 'main' }
    ]);
  });

  it('rejects what it cannot do, as a tool error', async () => {
    expect((await call('set_animation', { pageId: page, targets: ['.nope'], preset: 'pop' })).isError).toBe(true);
    expect((await call('set_animation', { pageId: page, targets: ['h1'], easing: 'wobbly' })).isError).toBe(true);
    expect((await call('list_layers', { pageId: 'p99' })).isError).toBe(true);
  });

  it('previews frames as images that change over time', async () => {
    const at = [0, 3000];

    const large = (await call('preview', { pageId: page, at, large: true })).content;

    expect(large.map((c) => c.mimeType)).toEqual(['image/png', 'image/png']);
    expect(large[0].data).not.toBe(large[1].data);

    // One small picture of both.
    const small = (await call('preview', { pageId: page, at })).content;

    expect(small.map((c) => c.mimeType)).toEqual(['image/jpeg']);
    expect((small[0].data as string).length).toBeLessThan((large[0].data as string).length);
  });

  it('exports css, standalone html and state that reapplies', async () => {
    const css = await data('export', { pageId: page, format: 'css' });

    expect(css.text).toContain('@keyframes pop');
    expect(css.text).toContain('animation-duration: 1500ms');

    const out = join(dir, 'out', 'page.html');

    const written = await data('export', { pageId: page, format: 'standalone', path: out });

    expect(written.written).toBe(out);

    const html = await readFile(out, 'utf8');

    expect(html).toContain('id="keynetic-overrides"');
    expect(html).toContain('id="keynetic-retime"');
    expect(html).toContain('data-studio-id=');

    // The new times stay when it's opened again and something else changes.
    const { pageId } = await data('open_page', { path: out });

    await data('set_animation', { pageId, targets: ['h1'], preset: 'fadeIn' });
    expect((await data('get_timeline', { pageId })).tracks[0]).toMatchObject({ label: 'nav.nav', duration: 1500 });

    const state = await data('export', { pageId: page, format: 'state' });

    const again = await data('open_page', { sample: 'launch' });

    const { changed } = await data('apply_state', { pageId: again.pageId, state });

    expect(changed).toBe(2);
    expect(await data('export', { pageId: again.pageId, format: 'state' })).toEqual(state);
  });

  it('writes a long export to a file only', async () => {
    const { pageId } = await data('open_page', { html: `<h1>Long</h1><p>${'word '.repeat(5000)}</p>` });

    const res = await call('export', { pageId, format: 'standalone' });

    expect(res.isError).toBe(true);
    expect(res.content[0].text).toContain('Give a path');
  });

  it('opens a local file and inlines its assets', async () => {
    await writeFile(
      join(dir, 'site.css'),
      '.box{width:40px;height:40px;background:red;animation:spin 1s linear infinite}@keyframes spin{to{transform:rotate(1turn)}}'
    );
    await writeFile(
      join(dir, 'index.html'),
      '<!doctype html><html><head><link rel="stylesheet" href="site.css"></head><body><div class="box"></div></body></html>'
    );

    const opened = await data('open_page', { path: join(dir, 'index.html'), viewport: '400x300' });

    expect(opened.animated).toEqual([expect.stringMatching(/^\d+ div\.box: spin 1s linear/)]);

    const packed = await data('export', { pageId: opened.pageId, format: 'standalone' });

    expect(packed.inlined).toBe(1);
    expect(packed.text).toContain('animation:spin 1s linear infinite');
  });

  it('says when a page wants a sign-in', async () => {
    const { pageId, note } = await data('open_page', { html: '<h1>Welcome back</h1><input type="password">' });

    expect(note).toContain('sign_in');
    await call('close_page', { pageId });
  });

  it('recommends animations for a website that scripts build, and exports them on the right elements', async () => {
    const secret = join(dir, 'secret.svg');

    await writeFile(secret, '<svg xmlns="http://www.w3.org/2000/svg"/>');

    const answer: RequestListener = (_, res) => {
      res.setHeader('content-type', 'text/html');
      res.end(`<!doctype html><html><head><style>
body{margin:0} header{height:60px} h1{font-size:60px} a.cta{display:inline-block;padding:12px 30px;background:#06c;color:#fff}
.tilt{translate:10px 0} .hero{width:600px;height:300px;background:teal} main{height:3000px}
.row{display:flex;gap:20px;margin-top:900px} .row div{width:200px;height:200px;background:gold}
#cookies{position:fixed;inset:auto 0 0;height:300px;background:#fff}
@supports (animation-timeline: scroll()) { main { animation: far linear; animation-timeline: scroll() } } @keyframes far { to { outline-color: red } }
</style></head><body><div id="app"></div><img src="${pathToFileURL(secret)}" width="9" height="9"><script>
app.innerHTML = '<header>Shop Sale Help</header><main><h1>Shoes for rain</h1><p class="tilt">Dry feet all day, wherever you walk.</p><a class="cta">Shop now</a><svg class="hero"></svg><h2 style="margin-top:900px">Reviews</h2><div class="row"><div>One</div><div>Two</div><div>Three</div></div><canvas width="90" height="90"></canvas></main><div id="cookies">We use cookies. <button>Accept all</button></div>';
const pen = document.querySelector('canvas').getContext('2d');
pen.fillStyle = 'red';
pen.fillRect(0, 0, 90, 90);
const hero = document.querySelector('.hero');
hero.style.opacity = 0;
hero.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 60000, fill: 'both' });
</script></body></html>`);
    };

    await withSite(answer, async (origin) => {
      const { pageId, note } = await data('open_page', { url: `${origin}/#top` });

      expect(note).toContain('without them');
      expect(note).toContain('covers the page: div#cookies.');

      const { content } = await call('suggest_animations', { pageId });

      expect(content.map((c) => c.mimeType ?? c.type)).toEqual(['text', 'image/jpeg']);

      const says = content[0].text as string;

      const parts = [...says.matchAll(/^[\d ]+ (\w+|3 cards in a row, each) \d+x\d+ at .+?( ".+")?$/gm)];

      expect(parts.map((p) => p[1] + (p[2] ?? ''))).toEqual([
        'headline "Shoes for rain"',
        'button "Shop now"',
        'intro "Dry feet all day, wherever you walk."',
        'menu "Shop Sale Help"',
        'picture',
        'heading "Reviews"',
        '3 cards in a row, each "One"'
      ]);
      // The page moves the intro with translate itself, so that's not free for it.
      expect(says).toMatch(
        /^quiet: headline lift, picture fadeIn, button lift, all in by \d+ ms; on scroll 3 card slideUp\./m
      );

      const used = await call('suggest_animations', { pageId, use: 'quiet' });

      expect(used.content.map((c) => c.mimeType ?? c.type)).toEqual(['text', 'image/jpeg']);
      expect(used.content[0].text).toMatch(/moves 6 parts.+found nothing to fix/);

      const { text } = await data('export', { pageId, format: 'standalone' });

      const h1 = /<h1 data-studio-id="(\d+)">Shoes for rain/.exec(text)?.[1];

      expect(text).toContain(`[data-studio-id="${h1}"] {\n  animation: keynetic-lift-`);
      // Out of the pictures, but still on the page.
      expect(text).toContain('We use cookies');
      expect(text).not.toContain('data-studio-away');
      expect(text.match(/<script/g)).toHaveLength(1);
      expect(text).toContain('<script id="keynetic-scroll">');
      // What a script drew stays as a picture.
      expect(text).toMatch(/<canvas[^>]+background-image: url\(&quot;data:image\/webp/);
      // A website can't pull files off this computer into the export.
      expect(text).not.toContain('data:image/svg+xml');

      const css = await data('export', { pageId, format: 'css' });

      expect(css.text).toContain('div.row > div:nth-of-type(2) {\n  animation: slideUp');

      const shown = await data('show_page', { pageId });

      expect(shown.missing).toEqual([]);

      const window = await newestWindow();

      const plays = () =>
        window.evaluate(() =>
          ['h1', '.row div:last-child'].map((q) => {
            const el = document.querySelector(q) as Element;

            return `${el.getAnimations()[0].playState} ${getComputedStyle(el).opacity}`;
          })
        );

      expect(await plays()).toEqual(['finished 1', 'paused 0']);
      await window.evaluate(() => document.querySelector('.row')?.scrollIntoView({ block: 'end' }));
      await expect.poll(plays, { timeout: 5000 }).toEqual(['finished 1', 'finished 1']);

      // For somebody who asked for less motion: all of it there, and nothing that waits for them to scroll.
      await window.emulateMedia({ reducedMotion: 'reduce' });
      await window.reload();
      await window.setContent(text);
      await expect.poll(plays, { timeout: 5000 }).toEqual(['finished 1', 'finished 1']);
    });
  });

  it('puts one moment on a page, checks it, and takes the place of the one before', async () => {
    const { pageId } = await data('open_page', {
      html: `<style>body{margin:0} h1{font-size:60px} .tiles{display:flex;gap:20px} .tiles div{width:300px;height:300px;background:gold}</style>
<h1>Every project in one place</h1><div class="tiles"><div>One</div><div>Two</div><div>Three</div></div>`
    });

    const idea = 'The projects are dealt out like cards.';

    const deal = {
      targets: ['.tiles div'],
      keyframes: 'from { translate: 90px 500px; rotate: -7deg }',
      duration: 600,
      stagger: 90
    };

    const made = await call('make_moment', { pageId, idea, steps: [deal] });

    expect(made.content.map((c) => c.mimeType ?? c.type)).toEqual(['text', 'image/jpeg']);
    expect(made.content[0].text).toBe('3 layers move, all in by 780 ms. The checks found nothing to fix.');

    const { overrides } = await data('export', { pageId, format: 'state' });

    expect(Object.values(overrides).map((o) => (o as { delay: number }).delay)).toEqual([0, 90, 180]);

    // Set by hand, so it stays. The headline would be gone at first, which the checks say.
    await data('set_animation', { pageId, targets: ['.tiles'], preset: 'fadeIn', duration: 300 });

    const second = await call('make_moment', {
      pageId,
      idea,
      steps: [
        { targets: ['h1'], preset: 'fadeIn', duration: 400 },
        { targets: ['h1'], keyframes: 'to { scale: 1 } from { scale: 1.04 }', duration: 200, delay: 400 }
      ]
    });

    expect(second.content[0].text).toMatch(
      /^1 layers move, all in by 600 ms\. The checks found:\n- \d+ headline can't be read/
    );

    const after = await data('export', { pageId, format: 'state' });

    expect(Object.values(after.overrides)).toMatchObject([
      { preset: 'fadeIn', and: [{ delay: 400, fill: 'forwards' }] },
      { preset: 'fadeIn', duration: 300 }
    ]);

    const { checks } = await data('export', { pageId, format: 'css' });

    expect(checks).toEqual([expect.stringContaining("headline can't be read")]);
  });

  it('keeps the photo that a headline stands on, and says so when a moment takes it away', async () => {
    const { pageId } = await data('open_page', {
      html: `<style>body{margin:0;background:#faf6ee} svg{position:absolute;background:#321} h1{position:relative;margin:0;padding:300px 80px;font-size:70px;color:#fff}</style>
<svg width="1280" height="600"></svg><h1>Made from scratch</h1><div class="same" style="height:90px;background:#faf6ee"></div>`
    });

    const says = (await call('suggest_animations', { pageId })).content[0].text;

    expect(says).toMatch(/^\d+ picture 1280x600/m);
    for (const set of ['quiet', 'lively', 'playful'])
      expect(says).toMatch(new RegExp(`^${set}: headline \\w+, all in by`, 'm'));

    const made = await call('make_moment', {
      pageId,
      idea: 'Too much',
      steps: [{ targets: ['svg'], preset: 'fadeIn' }]
    });

    expect(made.content[0].text).toMatch(/headline can't be read when the page opens, because it stands on \d+/);
    expect(made.content[0].text).not.toContain('Nothing can be seen moving');

    const same = await call('make_moment', {
      pageId,
      idea: 'In the colour of the page',
      steps: [{ targets: ['.same'], preset: 'wipeIn' }]
    });

    expect(same.content[0].text).toContain('Nothing can be seen moving');
  });

  it('reads a page behind a sign-in from the window somebody signed in to', async () => {
    const answer: RequestListener = (req, res) => {
      const member = req.headers.cookie?.includes('member=yes');

      if (req.url === '/welcome') res.setHeader('set-cookie', 'member=yes; HttpOnly');
      else if (!member) res.statusCode = 401;

      const picture = req.url === '/me.svg' && member;

      res.setHeader('content-type', picture ? 'image/svg+xml' : 'text/html');
      res.end(
        picture
          ? '<svg xmlns="http://www.w3.org/2000/svg"/>'
          : `<!doctype html><h1>${member ? 'Your orders' : 'Hello'}</h1><img src="/me.svg"><script></script>`
      );
    };

    await withSite(answer, async (origin) => {
      const refused = await call('open_page', { url: `${origin}/orders` });

      expect(refused.content[0].text).toMatch(/answered 401.+sign_in/);

      await data('sign_in', { url: `${origin}/welcome` });
      // The person's part: they sign in, and go to the page.
      await (await newestWindow()).goto(`${origin}/orders`);

      const { pageId, from, title } = await data('open_page', { window: true });

      expect(from).toBe(`${origin}/orders`);
      expect(title).toBe('');
      // What only that person may see isn't written down.
      expect((await readdir(join(dir, 'home', 'pages'))).join()).not.toContain(pageId);

      const { text } = await data('export', { pageId, format: 'standalone' });

      expect(text).toContain('Your orders');
      expect(text).toContain('src="data:image/svg+xml;base64,');
      expect(text).not.toContain('<script');
    });
  });

  it('writes a page as an artifact, all of it only when it is the person’s own', async () => {
    const answer: RequestListener = (req, res) => {
      // Like Google Fonts, which has other files for programs.
      if (req.url === '/fonts.css') {
        const to = req.headers['user-agent']?.startsWith('Mozilla') ? 'a-browser' : 'a-program';

        res.writeHead(200, { 'content-type': 'text/css' }).end(`h1{--sent-to:${to}}`);
        return;
      }
      res
        .writeHead(req.url === '/no.png' ? 404 : 200, { 'content-type': 'text/html' })
        .end(
          '<!doctype html><html><head><title>Shop</title><link rel="stylesheet" href="/fonts.css"></head><body><h1>Good coffee</h1><a href="/about">About</a><img src="/no.png" width="20" height="20"><form><input type="password"></form></body></html>'
        );
    };

    await withSite(answer, async (origin) => {
      const { pageId } = await data('open_page', { url: `${origin}/` });

      const folder = join(dir, 'page');

      const theirs = await call('make_artifact', { pageId, as: 'page', folder });

      expect(theirs.isError).toBe(true);
      expect(theirs.content[0].text).toContain('Ask the person whose it is');
      expect((await call('make_artifact', { pageId, as: 'proposal', folder })).isError).toBe(true);

      await data('set_animation', { pageId, targets: ['h1'], preset: 'slideUp', duration: 200 });

      const made = await data('make_artifact', { pageId, as: 'page', folder, mine: true, about: 'A coffee shop.' });

      const index = await readFile(made.files[0].path, 'utf8');

      expect(made).toMatchObject({ title: 'Shop', wontLoad: { count: 1, first: [`${origin}/no.png`] } });
      expect(index).toContain('keynetic-slideUp');
      expect(index).toContain('--sent-to:a-browser');
      expect(index).toContain(`href="${origin}/about"`);
      expect(index).not.toContain('<base');
      expect(index).toMatch(/<input type="password"[^>]* disabled/);

      const idea = await data('make_artifact', { pageId, as: 'proposal', folder: join(dir, 'idea'), by: 'Ann' });

      const proposal = await readFile(idea.files[0].path, 'utf8');

      expect(idea.title).toBe('Animation ideas for 127.0.0.1');
      expect(idea.files).toHaveLength(2);
      // From 0 ms, every 80 ms until it's over.
      expect(proposal).toContain('data-count="4"');
      expect((await readFile(idea.files[1].path)).subarray(0, 2).toString('hex')).toBe('ffd8');
      expect(proposal).toContain('A proposal by Ann');
      expect(proposal).toContain('“Good coffee”');
      expect(proposal).toContain('@keyframes slideUp');

      await writeFile(join(dir, 'index.html'), 'mine');

      const taken = await call('make_artifact', { pageId, as: 'proposal', folder: dir });

      expect(taken.content[0].text).toContain('Give another folder');
      expect(await readFile(join(dir, 'index.html'), 'utf8')).toBe('mine');
    });
  });

  it('serves presets and samples as resources', async () => {
    const res = await client.readResource({ uri: 'keynetic://presets' });

    expect(JSON.parse((res.contents[0] as { text: string }).text).presets.pop).toBeDefined();
  });
});
