import { mkdtempSync } from 'node:fs';
import { readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { addExplosion, takeExplosion } from './explosion.ts';
import { write } from './test-client.ts';

const dir = mkdtempSync(join(tmpdir(), 'keynetic-explosion-'));

afterAll(() => rm(dir, { recursive: true, force: true }));

const about = { id: 'p1', part: '#hero', base: '/', pictures: { wide: Buffer.from('w'), phone: Buffer.from('p') } };

const there = (path: string) => readdir(path).catch(() => []);

describe('an explosion in a website’s files', () => {
  it('goes in before the end of the body and out again without a trace', async () => {
    const path = await write(join(dir, 'plain'), {});

    const file = join(dir, 'plain.html');

    // Line ends from Windows, a letter in an old encoding, and a body's end that isn't one.
    const was = Buffer.from(
      '<!doctype html>\r\n<body><p id="hero">Caf\xe9</p><script>"</body>"</script>\r\n</body>\r\n',
      'latin1'
    );

    await writeFile(file, was);
    await addExplosion(file, { ...about, title: 'Night <b>', link: { text: 'Go', href: '/a?b="c"' } });

    const now = await readFile(file, 'latin1');

    expect(now).toContain('Night &lt;b&gt;</h2>\r\n');
    expect(now).toContain('href="/a?b=&quot;c&quot;"');
    expect(now).toContain('data-inside="#keynetic-p1"');
    expect(now.indexOf('keynetic-explosion:end')).toBeLessThan(now.lastIndexOf('</body>'));
    expect(now.indexOf('keynetic-explosion:start')).toBeGreaterThan(now.indexOf('"</body>"'));
    expect((await there(join(dir, 'keynetic'))).sort()).toEqual(['explosion.js', 'p1-phone.webp', 'p1.webp']);

    // Once more takes its place, and another page's own stays when this one goes.
    await addExplosion(file, { ...about, title: 'Day' });
    expect((await readFile(file, 'latin1')).match(/keynetic-explosion:start/g)).toHaveLength(1);
    await addExplosion(file, { ...about, id: 'p2', part: '#other' });
    await takeExplosion(file, 'p1', '/');
    expect((await there(join(dir, 'keynetic'))).sort()).toEqual(['explosion.js', 'p2-phone.webp', 'p2.webp']);
    // The same part from another chat, where the page has another id.
    await addExplosion(file, { ...about, id: 'p3', part: '#other' });
    expect((await readFile(file, 'latin1')).match(/keynetic-explosion:start/g)).toHaveLength(1);
    expect((await there(join(dir, 'keynetic'))).sort()).toEqual(['explosion.js', 'p3-phone.webp', 'p3.webp']);
    await takeExplosion(file, 'p2', '/');
    expect(await readFile(file)).toEqual(was);
    expect(await there(join(dir, 'keynetic'))).toEqual([]);
    expect(await there(path)).toEqual([]);
    await expect(takeExplosion(file, 'p2', '/')).rejects.toThrow('There is no explosion');
  });

  it('puts its files where a project’s build takes them from', async () => {
    const path = await write(join(dir, 'project'), {
      'package.json': '{}',
      'index.html': '<body><script type="module" src="/src/main.ts"></script></body>'
    });

    await addExplosion(join(path, 'index.html'), about);
    expect(await there(join(path, 'public/keynetic'))).toContain('explosion.js');
    expect(await readFile(join(path, 'index.html'), 'utf8')).toContain('src="/keynetic/explosion.js"');
  });

  it('refuses stylesheets, templates it can’t place, and links that run scripts', async () => {
    const path = await write(join(dir, 'odd'), {
      'a.css': 'a{}',
      'a.liquid': '<body></body>',
      'a.html': '<body></body>',
      'b.html': '<base target="_top" href="https://x.example/a"><body></body>'
    });

    await expect(addExplosion(join(path, 'a.css'), about)).rejects.toThrow('read_guide keynetic-explosion');
    await expect(addExplosion(join(path, 'b.html'), about)).rejects.toThrow('https://x.example/a');
    await expect(addExplosion(join(path, 'a.liquid'), about)).rejects.toThrow('read_guide keynetic-explosion');
    for (const href of ['javascript:alert(1)', ' JavaScript:alert(1)', 'data:text/html,x', 'java\nscript:alert(1)'])
      await expect(addExplosion(join(path, 'a.html'), { ...about, link: { text: 'x', href } })).rejects.toThrow(
        'address'
      );
    expect(await readFile(join(path, 'a.html'), 'utf8')).toBe('<body></body>');
  });
});
