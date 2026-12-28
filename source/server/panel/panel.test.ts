import { randomBytes } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Browser, FrameLocator, Page } from 'playwright-core';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { launchBrowser } from '../browser.ts';
import { connect } from '../test-client.ts';

const dir = mkdtempSync(join(tmpdir(), 'keynetic-panel-'));

const { client, call, data, close } = await connect(join(dir, 'home'));

/** What an app allows a panel that asks for nothing, by the specification of MCP Apps. */
const STRICT =
  "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' data:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'self'";

/** As much of a chat as the panel needs: it answers, passes tool calls on, and keeps what it hears. */
const CHAT = `<!doctype html><body style="margin:0;background:#eee"><script>
const heard = window.heard = [];
const panel = document.createElement('iframe');
panel.sandbox = 'allow-scripts';
panel.src = '/panel';
panel.style = 'width:720px;height:200px;border:0;display:block';
document.body.append(panel);
const send = (m) => panel.contentWindow.postMessage({ jsonrpc: '2.0', ...m }, '*');
addEventListener('message', async ({ source, data }) => {
  if (source !== panel.contentWindow) return;
  heard.push(data);
  const { id, method, params } = data;
  if (method === 'ui/initialize') send({ id, result: { protocolVersion: params.protocolVersion, hostInfo: { name: 'test', version: '0' },
    hostCapabilities: { serverTools: {}, updateModelContext: { text: {} } }, hostContext: { theme: 'dark', availableDisplayModes: ['inline', 'fullscreen'] } } });
  else if (method === 'ui/notifications/initialized') send({ method: 'ui/notifications/tool-input', params: { arguments: { pageId: new URL(location).searchParams.get('page') } } });
  else if (method === 'ui/notifications/size-changed') panel.style.height = params.height + 'px';
  else if (method === 'tools/call') send({ id, result: await callTool(params) });
  else if (id !== undefined && method) send({ id, result: {} });
});
</script></body>`;

const HTML = `<!doctype html><html lang="en"><head><title>Bakery</title><style>
@keyframes in { from { opacity: 0 } } body { margin: 0; font: 20px serif } h1 { animation: in 1s linear both } #low { margin-top: 2000px }
</style></head><body><h1>Fresh bread</h1><p>Baked at six.</p><a href="https://example.com">Order</a><p id="low">Rye</p>
<script>document.body.dataset.ran = 'yes'; parent.postMessage({ is: 'rows', rows: [], end: 1 }, '*');</script><img src="x" onerror="document.body.dataset.ran = 'yes'">
</body></html>`;

let [browser, web, tab, pageId] = [] as unknown as [Browser, Server, Page, string];

let panel: FrameLocator;

let shown: FrameLocator;

const wrong: string[] = [];

beforeAll(async () => {
  const { contents } = await client.readResource({ uri: 'ui://keynetic/panel.html' });

  const { text } = contents[0] as { text: string };

  web = createServer((req, res) => {
    const own = req.url === '/panel';

    res.setHeader('content-type', 'text/html; charset=utf-8');
    if (own) res.setHeader('content-security-policy', STRICT);
    res.end(own ? text : CHAT);
  });
  await new Promise<void>((done) => web.listen(0, '127.0.0.1', done));
  browser = await launchBrowser();
  tab = await browser.newPage();
  tab.on('pageerror', (e) => wrong.push(e.message));
  await tab.exposeFunction('callTool', (params: Parameters<typeof client.callTool>[0]) => client.callTool(params));
});

/** Opens a chat with a new page in the panel. */
beforeEach(async () => {
  ({ pageId } = await data('open_page', { html: HTML }));
  await data('set_animation', { pageId, targets: ['p:not(#low)'], preset: 'slideUp', duration: 600 });
  await tab.goto(`http://127.0.0.1:${(web.address() as AddressInfo).port}/?page=${pageId}`);
  panel = tab.frameLocator('iframe');
  shown = panel.frameLocator('#page');
  await panel.locator('.row').first().waitFor();
});

afterAll(async () => {
  await browser.close();
  web.close();
  await close();
  await rm(dir, { recursive: true, force: true });
});

const opacity = (selector: string) => shown.locator(selector).evaluate((e) => Number(getComputedStyle(e).opacity));

/** Drags a slider there in one go. */
const drag = (id: string, to: number) =>
  panel.locator(id).evaluate((el, value) => {
    (el as HTMLInputElement).value = String(value);
    for (const type of ['input', 'change']) el.dispatchEvent(new Event(type));
  }, to);

type Heard = { method: string; params: object }[];

const heard = async (method: string) =>
  (await tab.evaluate(() => (window as unknown as { heard: Heard }).heard)).filter((h) => h.method === method);

it('says what shows it, and whom its loader is for', async () => {
  const { tools } = await client.listTools();

  const meta = (name: string) => tools.find((t) => t.name === name)?._meta;

  expect(meta('show_panel')).toEqual({ ui: { resourceUri: 'ui://keynetic/panel.html' } });
  expect(meta('panel_page')).toEqual({ ui: { visibility: ['app'] } });
  expect(client.getServerCapabilities()?.extensions).toHaveProperty(['io.modelcontextprotocol/ui']);
  // This client has no panels.
  expect((await call('show_panel', { pageId })).content[0].text).toContain('show_page');
  expect((await call('show_panel', { pageId: 'p000000' })).isError).toBe(true);
});

it('plays the page, and stops where the playhead is put', async () => {
  await expect.poll(() => panel.locator('#play').getAttribute('aria-label'), { timeout: 5000 }).toBe('Play');
  expect(await panel.locator('#end').textContent()).toBe('1.00');
  expect(await panel.locator('.row span').allTextContents()).toEqual(['h1', 'p']);
  await drag('#at', 500);
  await expect.poll(() => opacity('h1')).toBeCloseTo(0.5, 1);
  // Back again after it was over.
  await drag('#at', 1000);
  await expect.poll(() => opacity('h1')).toBe(1);
  await drag('#at', 250);
  await expect.poll(() => opacity('h1')).toBeCloseTo(0.25, 1);
});

it("runs nothing of the page's own", async () => {
  expect(await shown.locator('body').getAttribute('data-ran')).toBeNull();
  await shown.locator('a').click();
  expect(await shown.locator('h1').textContent()).toBe('Fresh bread');
});

it('changes how a part moves, keeps it on the page and tells the model', async () => {
  await panel.locator('.row', { hasText: /^p/ }).click();
  await drag('#duration', 1500);
  await panel.getByRole('button', { name: 'Springy' }).click();
  await panel.getByText('Saved on this page').waitFor();
  await expect
    .poll(async () => Object.values((await data('export', { pageId, format: 'state' })).overrides)[0])
    .toMatchObject({ preset: 'slideUp', duration: 1500, easing: 'cubic-bezier(.34,1.56,.64,1)' });
  expect(await panel.locator('#end').textContent()).toBe('1.50');
  await expect
    .poll(async () => JSON.stringify((await heard('ui/update-model-context')).at(-1)))
    .toContain('1500 ms long, after 0 ms, Springy');
});

it("retimes the page's own animation", async () => {
  await panel.locator('.row', { hasText: 'h1' }).click();
  await drag('#delay', 400);
  await expect
    .poll(async () => Object.values((await data('export', { pageId, format: 'state' })).retimes))
    .toEqual([{ delay: 400 }]);
  expect(await panel.locator('#end').textContent()).toBe('1.40');
});

it('says so when the page is gone', async () => {
  await data('close_page', { pageId });
  await tab.reload();
  await panel.getByText(`No page "${pageId}"`).waitFor();
});

it('gets a big page in pieces', async () => {
  // Noise can't be zipped.
  const noise = randomBytes(300_000).toString('base64');

  ({ pageId } = await data('open_page', { html: HTML.replace('</h1>', `</h1><!--${noise}-->`) }));
  expect((await data('panel_page', { pageId, piece: 0 })).pieces).toBeGreaterThan(3);
  await tab.goto(`${tab.url().split('?')[0]}?page=${pageId}`);
  await panel.locator('.row').first().waitFor();
  expect(await shown.locator('h1').textContent()).toBe('Fresh bread');
  expect((await call('panel_page', { pageId, piece: 99 })).isError).toBe(true);
});

it('has no errors', () => {
  expect(wrong).toEqual([]);
});
