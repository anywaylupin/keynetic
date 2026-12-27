import { expect, it } from 'vitest';
import { label, madeHere, unpack } from './artifact.ts';
import { proposalHtml } from './proposal.ts';

const picture = (fill: number) =>
  `data:text/plain;base64,${Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.alloc(600, fill)]).toString('base64')}`;

it('moves each packed picture into one file, named by what it is, and leaves scripts alone', () => {
  const [a, b] = [picture(1), picture(2)];

  const [index, ...files] = unpack(
    `<img src="${a}"><i style="background:url(&quot;${a}&quot;)"></i><img src="${b}"><script>use("${a}")</script>`
  );

  expect(index.data).toBe(
    `<img src="files/1.png"><i style="background:url(&quot;files/1.png&quot;)"></i><img src="files/2.png"><script>use("${a}")</script>`
  );
  expect(files.map((f) => [f.as, f.data.length])).toEqual([
    ['files/1.png', 608],
    ['files/2.png', 608]
  ]);
});

it('knows what it wrote', () => {
  expect(madeHere(label('<head></head>', 'Mine'))).toBe(true);
  expect(madeHere('<meta name="generator" content="Hugo">')).toBe(false);
});

it('names a page without letting the name break it', () => {
  const html = label('<html><head><title>Old</title></head><body>$1</body></html>', '$& <b>', 'A "page".');

  expect(html).toContain('<title>$&#38; &#60;b&#62;</title><meta name="claude:search" content="A &#34;page&#34;.">');
  expect(html).not.toContain('Old');
  expect(html).toContain('<body>$1</body>');
});

it('writes words from a website into a proposal as words', () => {
  const html = proposalHtml({
    name: 'example.com',
    website: true,
    viewport: { width: 1280, height: 720 },
    scenes: [
      {
        from: null,
        end: 600,
        rows: [{ what: 'Headline', words: '<img src=x onerror=alert(1)>', look: 'Rise', start: 0, end: 600 }],
        picture: 'files/1.jpg',
        count: 9,
        step: 80
      }
    ],
    more: 0,
    css: 'a > b { color: red } </style><script>alert(1)</script>'
  });

  expect(html).not.toContain('<img src=x');
  expect(html).not.toContain('<script>alert(1)');
  expect(html).toContain('This page isn’t the website or from the people behind it');
});
