import { resolveUrl } from '../../engine/index.ts';

/** Where an artifact may load scripts and stylesheets from. Everything else has to come with it. */
const OPEN =
  /^https:\/\/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net\/npm|unpkg\.com|cdn\.tailwindcss\.com|code\.jquery\.com|cdn\.plot\.ly|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;

const AVIF = /data:image\/avif;base64,[A-Za-z0-9+/=]+/g;

/** Artifacts can't show AVIF to people outside the organization. */
async function toWebp(uri: string, quality = 0.9) {
  try {
    const picture = await createImageBitmap(await (await fetch(uri)).blob());

    const canvas = document.createElement('canvas');

    canvas.width = picture.width;
    canvas.height = picture.height;
    canvas.getContext('2d')?.drawImage(picture, 0, 0);
    return canvas.toDataURL('image/webp', quality);
  } catch {
    return uri;
  }
}

/** A packed page the way Claude artifacts take it, and the addresses it still loads from, which they block. */
export async function fit(html: string) {
  const doc = new DOMParser().parseFromString(html, 'text/html');

  const base = doc.querySelector('base[href]')?.getAttribute('href') ?? null;

  for (const a of doc.querySelectorAll('a[href], area[href]')) {
    const url = resolveUrl(a.getAttribute('href') ?? '', base);

    if (url) a.setAttribute('href', url);
  }

  // Its files lie next to it, so nothing may point somewhere else for them.
  for (const el of doc.querySelectorAll(
    'base, meta[http-equiv="Content-Security-Policy" i], meta[http-equiv="refresh" i], link[rel~="manifest"], link[rel~="preload"], link[rel~="modulepreload"]'
  ))
    el.remove();

  // A copy of a form goes nowhere, and nobody should type a password into one.
  for (const input of doc.querySelectorAll('input[type="password"], input[autocomplete^="cc-"]'))
    input.setAttribute('disabled', '');
  if (doc.querySelector('form')) {
    const script = doc.createElement('script');

    script.textContent = "addEventListener('submit', (e) => e.preventDefault(), true);";
    doc.head.prepend(script);
  }

  const outside = new Set<string>();

  for (const el of doc.querySelectorAll('[src], [poster], [srcset], link[rel~="stylesheet"][href], iframe[srcdoc]')) {
    if (el.matches('iframe[srcdoc]')) outside.add('a page inside the page');
    for (const attr of ['src', 'poster', 'srcset', 'href']) {
      const url = el.getAttribute(attr)?.trim().split(/\s/)[0] ?? '';

      if (/^(https?:)?\/\//i.test(url) && !(el.matches('script, link') && OPEN.test(url))) outside.add(url);
    }
  }
  for (const style of doc.querySelectorAll('style, [style*="url("]'))
    for (const [, url] of (style.getAttribute('style') ?? style.textContent ?? '').matchAll(
      /url\(\s*["']?(https?:[^"')]+)/gi
    ))
      if (!OPEN.test(url)) outside.add(url);

  let text = `<!doctype html>\n${doc.documentElement.outerHTML}`;

  for (const uri of new Set(text.match(AVIF))) text = text.replaceAll(uri, await toWebp(uri));

  return { html: text, outside: [...outside] };
}

/** Pictures that are worth making smaller, in characters. */
const BIG = /data:image\/(?:png|jpeg|webp|avif);base64,[A-Za-z0-9+/=]{60000,}/g;

/**
 * A packed page for the panel in a chat, which gets it in pieces: without anything that runs or plays, and with lighter
 * pictures of the same size. Ids stay as they are.
 */
export async function light(packed: string) {
  // biome-ignore lint/suspicious/noFocusedTests: it's the function above
  const doc = new DOMParser().parseFromString((await fit(packed)).html, 'text/html');

  for (const el of doc.querySelectorAll('script, noscript, link[rel~="icon"]')) el.remove();
  for (const frame of doc.querySelectorAll('iframe, object, embed'))
    for (const attr of ['src', 'srcdoc', 'data']) frame.removeAttribute(attr);
  for (const video of doc.querySelectorAll('video, audio, video source, audio source')) video.removeAttribute('src');

  let text = `<!doctype html>\n${doc.documentElement.outerHTML}`;

  for (const uri of new Set(text.match(BIG))) {
    const small = await toWebp(uri, 0.75);

    if (small.length < uri.length) text = text.replaceAll(uri, small);
  }
  return text;
}
