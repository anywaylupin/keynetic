import {
  type AnimSpec,
  animationCss,
  calmCss,
  onScroll,
  SCROLL_ID,
  scrollIn,
  scrollScript,
  tagElements,
  waitingIn
} from './engine.ts';

/** Biggest single asset worth turning into a data URI; anything larger stays a link. */
const MAX_INLINE_BYTES = 5 * 1024 * 1024;

const CSS_URL = /url\(\s*(['"]?)([^'")]+)\1\s*\)/g;

export interface StandaloneResult {
  html: string;
  /** Stylesheets, scripts and media now inside the file. */
  inlined: number;
  /** Assets that couldn't be fetched (CORS, offline, too big) and stay as absolute links. */
  linked: number;
}

type Fetcher = (url: string) => Promise<Response>;

/** The override rules as they ship: same ids as the preview, so each rule hits exactly the element picked. */
export function overrideCss(overrides: Record<string, AnimSpec>) {
  const selector = (id: string) => `[data-studio-id="${id}"]`;

  return [animationCss(overrides, 'keynetic-', selector), calmCss(overrides, selector)].filter(Boolean).join('\n\n');
}

/** CSS for a <style>. It means the same this way, and doesn't end the block early. */
export const inBlock = (css: string) => css.replace(/<\/(?=style)/gi, '<\\/');

/** Absolute URL, or null for data:, blob:, fragments and anything that can't be resolved. */
export function resolveUrl(raw: string, base: string | null) {
  const url = raw.trim();

  if (!url || url.startsWith('#') || /^(data|blob|javascript|about):/i.test(url)) return null;
  try {
    return new URL(url, base ?? undefined).href;
  } catch {
    return null;
  }
}

/**
 * Packs a page and the designer's animation overrides into one HTML file: stylesheets and scripts
 * become inline blocks, images and fonts become data URIs, and the overrides go in last.
 * Whatever can't be fetched (usually CORS) stays as an absolute link, so the file still works online.
 */
export async function standaloneHtml(
  source: string,
  overrides: Record<string, AnimSpec>,
  fetcher: Fetcher = (url) => fetch(url)
): Promise<StandaloneResult> {
  const doc = new DOMParser().parseFromString(source, 'text/html');

  const base = doc.querySelector('base[href]')?.getAttribute('href') ?? null;

  let inlined = 0;

  let linked = 0;

  const cache = new Map<string, Promise<Blob | null>>();

  const get = (url: string) => {
    let hit = cache.get(url);

    if (!hit) {
      hit = fetcher(url)
        .then((res) => (res.ok ? res.blob() : null))
        .then((blob) => (blob && blob.size <= MAX_INLINE_BYTES ? blob : null))
        .catch(() => null);
      cache.set(url, hit);
    }
    return hit;
  };

  const dataUri = async (url: string) => {
    const blob = await get(url);

    if (!blob) return null;

    const bytes = new Uint8Array(await blob.arrayBuffer());

    let bin = '';

    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));

    return `data:${blob.type || 'application/octet-stream'};base64,${btoa(bin)}`;
  };

  /** Rewrites every url() in a stylesheet: inlined when fetchable, absolute otherwise. */
  const inlineCssUrls = async (css: string, from: string | null) => {
    const found = [...css.matchAll(CSS_URL)];

    const replacements = await Promise.all(
      found.map(async ([, , raw]) => {
        const url = resolveUrl(raw, from);

        if (!url) return null;

        const data = await dataUri(url);

        data ? inlined++ : linked++;
        return data ?? url;
      })
    );

    let i = 0;

    return css.replace(CSS_URL, (whole) => {
      const next = replacements[i++];

      return next ? `url("${next}")` : whole;
    });
  };

  const text = async (url: string) => {
    const blob = await get(url);

    return blob ? blob.text() : null;
  };

  // Stylesheets: <link> becomes <style>, with its own url()s resolved against the stylesheet.
  for (const link of doc.querySelectorAll<HTMLLinkElement>('link[rel~="stylesheet"][href]')) {
    const url = resolveUrl(link.getAttribute('href') ?? '', base);

    const css = url ? await text(url) : null;

    if (css === null) {
      if (url) link.setAttribute('href', url);
      linked++;
      continue;
    }

    const style = doc.createElement('style');

    for (const attr of ['media', 'id']) {
      const v = link.getAttribute(attr);
      if (v) style.setAttribute(attr, v);
    }
    style.textContent = inBlock(await inlineCssUrls(css, url));
    link.replaceWith(style);
    inlined++;
  }

  for (const style of doc.querySelectorAll('style'))
    style.textContent = await inlineCssUrls(style.textContent ?? '', base);

  for (const el of doc.querySelectorAll<HTMLElement>('[style*="url("]')) {
    el.setAttribute('style', await inlineCssUrls(el.getAttribute('style') ?? '', base));
  }

  // Scripts keep running in the downloaded file, just from inside it.
  const deferred: Element[] = [];

  for (const script of doc.querySelectorAll('script[src]')) {
    const url = resolveUrl(script.getAttribute('src') ?? '', base);

    const js = url ? await text(url) : null;

    if (js === null) {
      if (url) script.setAttribute('src', url);
      linked++;
      continue;
    }
    script.removeAttribute('src');
    script.removeAttribute('integrity');
    script.textContent = js.replaceAll('</script', '<\\/script');
    // Inline scripts ignore defer/async and would run before the body exists; the end of the body is
    // where a deferred script would have run anyway. Modules are deferred by default and keep their type.
    if (script.hasAttribute('defer') || script.hasAttribute('async')) {
      script.removeAttribute('defer');
      script.removeAttribute('async');
      deferred.push(script);
    }
    inlined++;
  }

  for (const script of deferred) (doc.body ?? doc.documentElement).append(script);

  // Media and icons. The srcset of one, or of a <source> in its <picture>, would win over the inlined src, so it goes
  // once that is inside the file. The <source> itself stays: ids count it.
  const media: [string, string][] = [
    ['img[src]', 'src'],
    ['source[src]', 'src'],
    ['video[src]', 'src'],
    ['video[poster]', 'poster'],
    ['input[type="image"][src]', 'src'],
    ['link[rel~="icon"][href]', 'href']
  ];

  // Without a src there would be nothing to put inside the file.
  for (const img of doc.querySelectorAll('img[srcset]:not([src])'))
    img.setAttribute('src', img.getAttribute('srcset')?.trim().split(/\s/)[0] ?? '');

  for (const [selector, attr] of media) {
    for (const el of doc.querySelectorAll(selector)) {
      const url = resolveUrl(el.getAttribute(attr) ?? '', base);

      if (!url) continue;

      const data = await dataUri(url);

      if (data) {
        el.setAttribute(attr, data);
        el.removeAttribute('srcset');
        if (el.matches('picture > img'))
          for (const s of el.parentElement?.querySelectorAll('source') ?? []) s.removeAttribute('srcset');
        inlined++;
      } else {
        el.setAttribute(attr, url);
        linked++;
      }
    }
  }

  // The file is written in this encoding, whatever the page was in.
  for (const old of doc.querySelectorAll('meta[charset], meta[http-equiv="content-type" i]')) old.remove();

  const charset = doc.createElement('meta');

  charset.setAttribute('charset', 'utf-8');
  doc.head?.prepend(charset);

  // Same ids, in the same order, as the preview tagged, so the overrides land on the picked elements.
  tagElements(doc);

  const css = overrideCss(overrides);

  if (css) {
    const style = doc.createElement('style');
    style.id = 'keynetic-overrides';
    style.textContent = inBlock(css);
    (doc.head ?? doc.documentElement).append(style);
  }

  // A page that was exported before says what waits in its own script. What was changed since goes before that.
  const before = waitingIn(doc).filter((id) => !(id in overrides));

  scrollIn(doc)?.remove();

  const wait = scrollScript([...before, ...onScroll(overrides)].map((id) => `[data-studio-id="${id}"]`));

  if (wait) {
    const script = doc.createElement('script');
    script.id = SCROLL_ID;
    script.textContent = wait;
    (doc.body ?? doc.documentElement).append(script);
  }

  // With everything inside the file the <base> only matters for links that stayed links.
  if (linked === 0) doc.querySelector('base')?.remove();

  return { html: `<!doctype html>\n${doc.documentElement.outerHTML}`, inlined, linked };
}
