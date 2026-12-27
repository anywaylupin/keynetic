# The first screen in the HTML

- [Which way](#which-way)
- [Written while the site is built](#written-while-the-site-is-built)
- [An app's empty shell](#an-apps-empty-shell)
- [From the still picture to the real page](#from-the-still-picture-to-the-real-page)
- [Files that come later](#files-that-come-later)
- [What the host sends](#what-the-host-sends)
- [What went wrong for us](#what-went-wrong-for-us)

## Which way

| The page | Take |
|---|---|
| The framework can do it (Next, Nuxt, Astro, SvelteKit, Remix) | Its own static or server rendering. Check that the first screen isn't in a part that only runs in the browser |
| The same for everybody, in a single page app | Written while the site is built |
| Different for everybody, or drawn by a script | An empty shell with the right sizes |
| A canvas or WebGL scene | A still picture of its first frame, as avif, under the canvas |

## Written while the site is built

With Vite, a small plugin after the build renders the first scene to HTML and puts it into the page:

```ts
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { type Plugin, runnerImport } from 'vite';

export const prerender = (root: string): Plugin => ({
  name: 'prerender',
  apply: 'build',
  async writeBundle({ dir = '' }) {
    // Has `body()`, which is renderToStaticMarkup of the first screen, and `head`, its styles.
    const { module } = await runnerImport<{ head: string; body(): string }>(path.join(root, 'src/still.tsx'), {
      root,
      configFile: false
    });

    const file = path.join(dir, 'index.html');

    const page = await readFile(file, 'utf8');

    const done = page.replace('</head>', `${module.head}</head>`).replace('<div id="root">', `${module.body()}$&`);

    if (done === page) throw new Error('index.html has no place for what’s seen first.');
    await writeFile(file, done);
  }
});
```

Windows have all sizes, and the build doesn't know them. So the still picture takes its sizes from
CSS (`min()`, `clamp()`, `vw`, media queries) and never from a measured number. Compare it with the
real page at ten sizes or more, and in every theme.

## An app's empty shell

What's there before the script: the background and the bars in the right theme, panels where this
person left them, and nothing that looks like content. Read theme and panels from `localStorage` in a
tiny script in the `<head>` that only sets CSS variables, before anything is drawn. Keep the whole
shell under 14 KB zipped, so it comes with the first answer.

## From the still picture to the real page

- The still one lies over the real one (`position: fixed`, `aria-hidden`, `inert`), and is taken away
  two frames after the real one has drawn: `requestAnimationFrame` twice. After one, people see the
  gap.
- Links and buttons in it are real links, so a click works before the script is there.
- Hydration (React making the still one alive) saves a moment, but only works when both are exactly
  the same. Where the page has to measure the window first, laying one over the other is safer.
- What moves on the first screen starts from exactly the still picture.

## Files that come later

```js
const Editor = lazy(() => import('./editor'));

// Fetched as soon as somebody is about to open it.
link.addEventListener('pointerover', () => import('./editor'), { once: true });
```

Look at what's really in the files (`vite build` lists them, `rollup-plugin-visualizer` draws them),
and look twice at what the first file imports by accident: one helper from a big module brings all of
it. Give what's shown in its place the same size.

A page that's open during an update asks for files that aren't there any more. Load it afresh once
when an `import()` fails.

## What the host sends

- Files with a hash in their name: `Cache-Control: public, max-age=31536000, immutable`, if the host
  answers with an error for files that don't exist. If it answers everything with the app's page, as
  many do for single page apps, keep it short instead: `max-age=3600, stale-while-revalidate=31536000`.
  During an update a new name can be answered with the page, and that would stay for a year.
- The HTML: `no-cache`, which means ask every time, not never keep.
- On Cloudflare and Netlify this is a `_headers` file in the folder that's served.
- Brotli or gzip for text, which most hosts do by themselves. Pictures and woff2 are small already.

Go easy on `preload`: everything shares one line, so what's fetched early makes something else wait.
The first screen's font and script, not more.

## What went wrong for us

- One bar of the still picture was 4 px less tall than the app's on phones, so everything hopped. Only
  comparing at many sizes found it.
- The heaviest file belonged to a part of the app that most people never open.
- A picture of 180 KB for a later scene was fetched at the start. Now it's fetched one scene before
  it's needed.
