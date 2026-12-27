import { expect, it } from 'vitest';
import { advice, type File, type Measured } from './loading.ts';

const file = (url: string, more: Partial<File> = {}): File => ({
  url: `https://shop.example${url}`,
  kind: 'script',
  kb: 10,
  from: 200,
  to: 400,
  blocks: false,
  zipped: true,
  keeps: 31_536_000,
  ...more
});

const fine: Measured = {
  local: false,
  first: 900,
  main: { t: 1200, name: 'h1', url: '', lazy: false, hurry: false },
  files: [file('/', { kind: 'document', from: 0, to: 300 }), file('/a-B7vz61Mx.js')],
  empty: false,
  pictures: [],
  hiding: [],
  shift: { sum: 0, names: [] },
  busy: 0
};

it('has nothing to say about a page that loads well', () => {
  expect(advice(fine)).toEqual([]);
});

it('puts what costs the most time first', () => {
  const said = advice({
    ...fine,
    main: { ...fine.main, t: 6000 },
    files: [
      ...fine.files,
      file('/css', { url: 'https://fonts.example/css', kind: 'stylesheet', blocks: true, to: 1500 }),
      file('/big.js', { kb: 800, unused: 0.75 }),
      file('/late.js', { kb: 800, unused: 0.9, from: 7000 }),
      file('/hero.jpg', { kind: 'image', kb: 100 })
    ],
    pictures: [{ url: 'https://shop.example/hero.jpg', has: 4_000_000, needs: 1_000_000 }]
  });

  expect(said[0]).toContain('600 KB of script never ran: big.js (75% of 800 KB). ');
  expect(said[1]).toContain('Nothing is drawn before fonts.example/css is there: 1.2 s');
  expect(said[1]).toContain('What comes from fonts.example needs a line of its own');
  expect(said[2]).toContain('hero.jpg (100 KB, 4 times the pixels)');
  expect(said[3]).toContain('hero.jpg (100 KB): about half as large as webp');
});

it('knows names that change with what is in the file', () => {
  const asked = (name: string) => advice({ ...fine, files: [...fine.files, file(name, { keeps: 600 })] }).length;

  for (const name of ['/index-B-7vz61M.css', '/app.3f9a01bc.js', '/a/38C55E86-23B4582FE1906BEB.jpg'])
    expect(asked(name), name).toBe(1);
  for (const name of ['/home-blue_856.png', '/ai-feature_480.png', '/federated-analytics-uav1.js', '/app.js'])
    expect(asked(name), name).toBe(0);
});
