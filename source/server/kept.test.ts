import { mkdtempSync } from 'node:fs';
import { readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { connect, write } from './test-client.ts';

const dir = mkdtempSync(join(tmpdir(), 'keynetic-kept-'));

const home = join(dir, 'home');

afterAll(() => rm(dir, { recursive: true, force: true }));

describe('kept pages', () => {
  it('come back in the next Claude chat, with their changes, until they are closed', async () => {
    const path = await write(join(dir, 'kept'), {
      'index.html': '<title>Bakery</title><h1>Bread worth waking up for</h1><img src="/a.svg">',
      'a.svg': '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"/>'
    });

    const before = await connect(home);

    const { pageId } = await before.data('open_page', { path, viewport: '800x600' });

    const words = await before.data('open_page', { html: '<h1>Just words</h1>' });

    await before.data('set_animation', { pageId, targets: ['h1'], preset: 'pop', duration: 700 });
    await before.close();

    // The page as it was: its work may not land on other elements because the file changed.
    await writeFile(join(path, 'index.html'), '<nav>New</nav><h1>Other</h1>');

    const after = await connect(home);

    try {
      const listed = await after.data('list_pages', {});

      expect(listed.find((p: { pageId: string }) => p.pageId === pageId)).toMatchObject({
        title: 'Bakery',
        viewport: '800x600',
        changed: 1,
        open: false
      });

      const { tracks } = await after.data('get_timeline', { pageId });

      expect(tracks).toEqual([expect.objectContaining({ label: 'h1', duration: 700 })]);
      expect((await after.data('export', { pageId, format: 'standalone' })).text).toContain('src="data:image/svg+xml');
      expect((await after.data('list_layers', { pageId: words.pageId })).layers[0].label).toBe('h1');

      // Its tab can go too, with the browser.
      await (await after.studio.get(pageId)).page.close();
      expect((await after.data('get_timeline', { pageId })).tracks).toHaveLength(1);

      await after.data('close_page', { pageId });
      expect((await after.call('get_timeline', { pageId })).content[0].text).toContain('list_pages');
      expect((await readdir(join(home, 'pages'))).join()).not.toContain(pageId);
    } finally {
      await after.close();
    }
  });

  it('come back without their files when their folder is gone', async () => {
    const path = await write(join(dir, 'gone'), {
      'index.html': '<title>Gone</title><h1>Still here</h1><img src="/a.svg">',
      'a.svg': '<svg xmlns="http://www.w3.org/2000/svg"/>'
    });

    const before = await connect(home);

    const { pageId } = await before.data('open_page', { path });

    await before.close();
    await rm(path, { recursive: true });

    const after = await connect(home);

    try {
      expect((await after.data('list_layers', { pageId, query: 'h1' })).layers).toHaveLength(1);
      expect((await after.data('export', { pageId, format: 'standalone' })).linked).toBe(1);
    } finally {
      await after.close();
    }
  });

  it('are the ones worked on when there are too many', async () => {
    const small = await connect(join(dir, 'small'));

    try {
      const { pageId } = await small.data('open_page', { html: '<h1>Mine</h1>' });

      await small.data('set_animation', { pageId, targets: ['h1'], preset: 'pop' });

      const later: string[] = [];

      for (let i = 0; i < 21; i++) later.push((await small.data('open_page', { html: `<h1>${i}</h1>` })).pageId);

      const files = (await readdir(join(dir, 'small', 'pages'))).join();

      expect(files).toContain(pageId);
      expect(files).not.toContain(later[0]);
      expect(files).toContain(later[20]);
      // Gone from the disk, but still open here.
      expect((await small.data('list_layers', { pageId: later[0] })).layers).toHaveLength(1);
    } finally {
      await small.close();
    }
  });
});
