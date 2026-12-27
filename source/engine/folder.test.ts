import { describe, expect, it } from 'vitest';
import { type Folder, fileAt, findPage, fromFolder, isShell, typeOf } from './folder.ts';

const folder =
  (files: Record<string, string>): Folder =>
  async (path) =>
    path in files ? new Blob([files[path]]) : null;

const APP =
  '<html><head><title>Shop</title></head><body><div id="root"></div><script src="/a.js"></script></body></html>';

const TEXT = '<body><h1>Bread worth waking up for</h1></body>';

describe('finding a page in a folder', () => {
  it('opens index.html, or the page that is asked for by file or by address', async () => {
    const site = folder({ 'index.html': TEXT, 'about.html': TEXT, 'blog/index.html': TEXT, 'site.css': '' });

    const at = async (page?: string) => {
      const { place } = await findPage(site, page);

      return place && `${place.file} ${place.address}`;
    };

    expect(await at()).toBe('index.html /');
    expect(await at('index.html')).toBe('index.html /');
    expect(await at('about.html')).toBe('about.html /about.html');
    expect(await at('/about')).toBe('about.html /about');
    expect(await at('blog/')).toBe('blog/index.html /blog/');
    expect(await at('site.css')).toBeUndefined();
    expect(await at('abuot.html')).toBeUndefined();
    // Nothing of it is made by scripts, so this isn't an address of an app.
    expect(await at('pricing')).toBeUndefined();
  });

  it('opens what a project was built to, and says what needs the build', async () => {
    const vite = { 'index.html': '<div id="root"></div><script type="module" src="/src/main.tsx"></script>' };

    expect(await findPage(folder(vite))).toEqual({ needs: '/src/main.tsx' });
    expect(await findPage(folder({ ...vite, 'dist/index.html': APP, 'dist/a.js': '' }))).toEqual({
      place: { root: 'dist/', file: 'index.html', base: '/', address: '/' },
      needs: '/src/main.tsx'
    });
    // Create React App has only a template, in public.
    expect(await findPage(folder({ 'public/index.html': '<link href="%PUBLIC_URL%/x.css">' }))).toEqual({
      needs: '%PUBLIC_URL%'
    });
  });

  it('tells source files from built ones by what they import', async () => {
    const page = '<script type="module" src="/main.js"></script>';

    const files = { 'index.html': page, 'package.json': '{}' };

    expect(await findPage(folder({ ...files, 'main.js': "import { createApp } from 'vue'" }))).toEqual({
      needs: '/main.js'
    });
    for (const main of ["import './app.css'", "import App from './App'", "import logo from '../logo.svg'"])
      expect(await findPage(folder({ ...files, 'main.js': main }))).toEqual({ needs: '/main.js' });
    for (const main of [
      'import{a}from"./b.js"',
      "import a from '/a.mjs?v=2'",
      'import d from "./d.json" with {type:"json"}'
    ])
      expect((await findPage(folder({ ...files, 'main.js': main }))).place).toBeDefined();
    expect(
      (
        await findPage(
          folder({ ...files, 'index.html': `<script type="importmap">{}</script>${page}`, 'main.js': 'import "x"' })
        )
      ).place
    ).toBeDefined();
  });

  it('finds the folder of a website that it was built for', async () => {
    const app = '<script src="https://cdn.test/x.js"></script><script src="/my/shop/assets/a.js"></script>';

    const { place } = await findPage(
      folder({ 'index.html': app, 'about/index.html': app, 'assets/a.js': '' }),
      'about'
    );

    expect(place).toMatchObject({ base: '/my/shop/', address: '/my/shop/about/' });
  });

  it('gives an app its own addresses', async () => {
    const app = folder({ 'dist/index.html': APP, 'dist/a.js': '' });

    expect((await findPage(app, '/pricing')).place).toEqual({
      root: 'dist/',
      file: 'index.html',
      base: '/',
      address: '/pricing'
    });
    expect((await findPage(app, 'pricing.html')).place).toBeUndefined();
  });

  it('knows a page that is empty without its scripts', () => {
    expect(isShell(APP)).toBe(true);
    expect(isShell(`${TEXT}<script></script>`)).toBe(false);
    expect(isShell('<body><div class="ball"></div></body>')).toBe(false);
  });
});

it('answers an address with a file, like a web host', async () => {
  const site = folder({ 'a b.png': '', 'about.html': '', 'index.html': '' });

  const at = async (address: string, base = '/') => (await fileAt(site, base, address))?.file;

  expect(await at('/a b.png')).toBe('a b.png');
  expect(await at('/shop/about', '/shop/')).toBe('about.html');
  expect(await at('/shop/', '/shop/')).toBe('index.html');
  expect(await at('/a b.png', '/shop/')).toBe('a b.png');
  expect(await at('/none')).toBeUndefined();
});

it('leads what stays outside a page to the files again', () => {
  const at = (file: string, address: string, base = '/') =>
    fromFolder(
      `<base href="http://p1.localhost${address}"><img src="http://p1.localhost${base}big.png"><a href="/x">`,
      'http://p1.localhost',
      { root: '', file, base, address }
    );

  expect(at('index.html', '/')).toBe('<img src="./big.png"><a href="/x">');
  expect(at('blog/post.html', '/blog/post.html')).toBe('<img src="../big.png"><a href="/x">');
  expect(at('about.html', '/shop/about', '/shop/')).toBe('<img src="./big.png"><a href="/x">');
  // An app's one page answers this address, and that page is at the top.
  expect(at('index.html', '/team/anna')).toBe('<img src="./big.png"><a href="/x">');
});

it('knows the kinds of files pages are made of', () => {
  expect(typeOf('assets/Logo.SVG')).toBe('image/svg+xml');
  expect(typeOf('fonts/a.b.woff2')).toBe('font/woff2');
  expect(typeOf('taxes.pdf')).toBeUndefined();
  expect(typeOf('LICENSE')).toBeUndefined();
});
