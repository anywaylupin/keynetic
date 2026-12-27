import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import type { Browser, Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { launchBrowser } from '../server/browser.ts';
import type * as Engine from './index.ts';

declare const engine: typeof Engine;

let browser: Browser;

let page: Page;

beforeAll(async () => {
  const { outputFiles } = await build({
    entryPoints: [fileURLToPath(new URL('./index.ts', import.meta.url))],
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'engine'
  });

  browser = await launchBrowser();
  page = await browser.newPage();
  await page.addScriptTag({ content: outputFiles[0].text });
});

afterAll(() => browser?.close());

const PAGE =
  '<main><div><h1>Hello</h1><p>One</p><p>Two</p></div><ul><li class="card"><b>A</b></li><li class="card"><b>B</b></li></ul></main>';

/** The text of what's found in a changed page, for elements of `PAGE`. */
const found = (after: string, ...selectors: string[]) =>
  page.evaluate(
    ([before, after, selectors]) => {
      const [old, now] = [before, after].map((html) => new DOMParser().parseFromString(html, 'text/html'));

      const [markOf, find] = [engine.marksIn(old), engine.findIn(now)];

      return selectors.map((s) => {
        const mark = markOf(engine.idOf(old.querySelector(s)) ?? '');

        const id = mark && find(mark);

        return id === null ? null : engine.elementOf(now, id)?.textContent;
      });
    },
    [PAGE, after, selectors] as const
  );

it('finds elements again when others were added, moved or taken out', async () => {
  const all = ['h1', 'p:nth-of-type(2)', 'li:nth-of-type(2)', 'div'];

  expect(await found(PAGE, ...all)).toEqual(['Hello', 'Two', 'B', 'HelloOneTwo']);
  // A new one of the same kind at the top moves every place.
  expect(await found(`<div><h1>Sale</h1><p>New</p></div>${PAGE}`, ...all)).toEqual([
    'Hello',
    'Two',
    'B',
    'HelloOneTwo'
  ]);
  expect(await found(PAGE.replace('<p>One</p>', ''), ...all)).toEqual(['Hello', 'Two', 'B', 'HelloTwo']);
  expect(await found(PAGE.replace('<li class="card"><b>A</b></li>', ''), 'li:nth-of-type(2)')).toEqual(['B']);
});

it('knows an element whose text was changed, and says so when one is gone', async () => {
  expect(await found(PAGE.replace('Hello', 'Welcome').replace('Two', '2'), 'h1', 'p:nth-of-type(2)')).toEqual([
    'Welcome',
    '2'
  ]);
  // What's at its place now is another one.
  expect(await found(PAGE.replace('<p>One</p>', ''), 'p')).toEqual([null]);
  expect(await found(PAGE.replace('<h1>Hello</h1>', ''), 'h1')).toEqual([null]);
});

it('keeps the ids of a page whose pictures go into the file', async () => {
  const ids = await page.evaluate(async () => {
    const html =
      '<picture><source srcset="https://a.test/a.webp"><img src="https://a.test/a.png" srcset="b.png 2x"></picture><h1>Hello</h1>';

    const packed = await engine.standaloneHtml(html, {}, async () => new Response('x'));

    return [html, packed.html].map((h) => {
      const doc = new DOMParser().parseFromString(h, 'text/html');

      engine.tagElements(doc);
      return engine.idOf(doc.querySelector('h1'));
    });
  });

  expect(ids[0]).toBe(ids[1]);
});
