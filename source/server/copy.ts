import type { copy as Copy, Font, Tab } from './tab.ts';

/** Runs in the page before its scripts: keeps what they draw in 3D, which is otherwise gone once it's on the screen. */
export function holdDrawings() {
  const proto = HTMLCanvasElement.prototype as { getContext(kind: string, options?: object): RenderingContext | null };

  const get = proto.getContext;

  proto.getContext = function (this: HTMLCanvasElement, kind, options) {
    return get.call(this, kind, /webgl/.test(kind) ? { ...options, preserveDrawingBuffer: true } : options);
  };
}

/** Runs in the page: writes what scripts drew or started into the markup, which is all that a copy keeps. */
async function settle() {
  const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

  /** What it shows now, as a picture. Empty when that comes from another site, which a page may not read. */
  const still = (el: HTMLCanvasElement | HTMLVideoElement, width: number, height: number) =>
    new Promise<string>((done) => {
      setTimeout(done, 500, '');
      // Right after the page draws, for a canvas that `holdDrawings` came too late for.
      requestAnimationFrame(() => {
        const copy = document.createElement('canvas');

        copy.width = width;
        copy.height = height;
        try {
          copy.getContext('2d')?.drawImage(el, 0, 0, width, height);
          done(copy.toDataURL('image/webp', 0.9));
        } catch {
          done('');
        }
      });
    });

  const drawn = [...document.querySelectorAll('canvas')].filter((c) => c.clientWidth * c.clientHeight > 1000);

  for (const canvas of drawn.slice(0, 12)) {
    // Many only draw while they can be seen.
    canvas.scrollIntoView({ block: 'center', behavior: 'instant' });
    await pause(150);

    const picture = await still(canvas, canvas.clientWidth, canvas.clientHeight);

    if (!picture) continue;
    // Still a canvas, so every element keeps its place.
    canvas.style.backgroundImage = `url("${picture}")`;
    canvas.style.backgroundSize = '100% 100%';
  }

  // Of the sizes and kinds a picture comes in, a copy keeps the one that's showing.
  for (const img of document.images) if (/^https?:/.test(img.currentSrc)) img.setAttribute('src', img.currentSrc);

  for (const video of document.querySelectorAll('video')) {
    // A browser only starts a video by itself when it's muted, and scripts mute it without a word in the markup.
    if (video.muted && (video.currentTime > 0 || !video.paused))
      for (const a of ['autoplay', 'muted', 'playsinline']) video.setAttribute(a, '');

    if (/^https?:/.test(video.currentSrc)) {
      if (!video.querySelector('source[src]')) video.setAttribute('src', video.currentSrc);
    } else if (video.videoWidth) {
      // It streams in pieces that scripts put together, so only a picture of it can stay.
      const picture = await still(video, video.videoWidth, video.videoHeight);

      video.removeAttribute('src');
      if (picture) video.poster = picture;
    }
  }

  if (drawn.length) {
    scrollTo({ top: 0, behavior: 'instant' });
    await pause(300);
  }

  // What scripts are still bringing in has arrived in the copy: the markup only says where it started from.
  // shortcut: only knows animations that the browser runs for them, wait for the others when a page comes out half there.
  for (const a of document.getAnimations()) {
    if (a instanceof CSSAnimation || a instanceof CSSTransition || a.timeline !== document.timeline) continue;
    try {
      a.finish();
      a.commitStyles();
    } catch {
      // It never ends, or is on something that isn't shown.
    }
  }
}

/** Runs in the page: the document as it stands, without the scripts that built it. */
function snapshot() {
  for (const el of document.querySelectorAll(
    'script, noscript, link[rel~="preload"], link[rel~="modulepreload"], meta[http-equiv="Content-Security-Policy" i], meta[http-equiv="refresh" i]'
  ))
    el.remove();

  const cssOf = (sheet: CSSStyleSheet) => [...sheet.cssRules].map((r) => r.cssText).join('\n');

  const shadowRoots: ShadowRoot[] = [];

  // Rules added from script (CSS-in-JS, adopted sheets) aren't in the markup; write them back.
  const visit = (root: Document | ShadowRoot) => {
    for (const style of root.querySelectorAll('style')) {
      if (!style.sheet) continue;

      const written = new CSSStyleSheet();

      written.replaceSync(style.textContent);
      if (written.cssRules.length !== style.sheet.cssRules.length) style.textContent = cssOf(style.sheet);
    }
    for (const sheet of root.adoptedStyleSheets) {
      const style = document.createElement('style');

      style.textContent = cssOf(sheet);
      (root instanceof Document ? root.head : root).append(style);
    }
    for (const el of root.querySelectorAll('*')) {
      if (!el.shadowRoot) continue;
      shadowRoots.push(el.shadowRoot);
      visit(el.shadowRoot);
    }
  };

  visit(document);

  const [open] = (document.documentElement.cloneNode(false) as Element).outerHTML.split('</html>');

  return `<!doctype html>\n${open}${document.documentElement.getHTML({ shadowRoots })}</html>`;
}

/** Runs in the page: scrolls through the first screens and back, so lazy images and sections load. */
export async function wake() {
  for (let i = 1; i <= 10 && scrollY + innerHeight < document.documentElement.scrollHeight; i++) {
    scrollTo({ top: i * innerHeight, behavior: 'instant' });
    await new Promise((done) => setTimeout(done, 200));
  }
  scrollTo({ top: 0, behavior: 'instant' });
}

/** The page as it looks now, as markup that needs no scripts. */
export async function take(page: Tab) {
  await page.evaluate(settle);
  return page.evaluate(snapshot);
}

/** On what `putAway` hid. */
export const AWAY = 'data-studio-away';

/**
 * Runs in the page: hides what covers it until a visitor answers, like cookie notices, dialogs, and the veils behind
 * them. Returns what that was.
 */
export function putAway() {
  const AWAY = 'data-studio-away';

  const DIALOG = 'dialog,[role="dialog"],[role="alertdialog"],[aria-modal="true"]';

  const NOTICE = /cookie|consent|gdpr|onetrust/i;

  // shortcut: only knows a notice that's part of the page by English buttons, add words when one in another language shows.
  const ANSWER = /\b(accept|agree|allow|reject|decline|necessary|essential)\b/i;

  const [W, H] = [innerWidth, innerHeight];

  const words = (el: Element) => ((el as HTMLElement).innerText ?? '').replace(/\s+/g, ' ').trim();

  /** Most of the page is in it, so it's the page itself, in a frame that scrolls. */
  const holdsPage = (el: Element) => el.querySelectorAll('*').length > document.body.querySelectorAll('*').length / 2;

  const hides = (el: Element) => {
    const dialog = el.matches(DIALOG);

    const named = NOTICE.test(`${el.id} ${el.getAttribute('class')} ${el.getAttribute('aria-label')}`);

    const { position, zIndex } = getComputedStyle(el);

    if (!dialog && !named && position !== 'fixed') return false;

    const r = el.getBoundingClientRect();

    if (
      r.width < 40 ||
      r.height < 20 ||
      !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) ||
      holdsPage(el)
    )
      return false;
    if (named && [...el.querySelectorAll('button,[role="button"],input')].some((b) => ANSWER.test(words(b))))
      return true;
    if ((!dialog && position !== 'fixed') || el.querySelector('nav,main')) return false;

    const large = r.width * r.height > W * H * 0.9;

    // Nothing in it, over everything: it only dims the page.
    if (large && Number(zIndex) > 0 && !el.childElementCount && !words(el)) return true;

    const top = document.elementFromPoint(
      Math.min(W - 1, Math.max(0, r.left + r.width / 2)),
      Math.min(H - 1, Math.max(0, r.top + r.height / 2))
    );

    // A menu at the side belongs to the page, and so does what lies behind it.
    return el.contains(top) && (dialog || named || large);
  };

  const walk = (parent: Element): Element[] =>
    [...parent.children].flatMap((el) => (hides(el) ? [el] : el.matches('svg') ? [] : walk(el)));

  const style = document.createElement('style');

  style.textContent = `[${AWAY}]{display:none !important}`;
  document.head.append(style);

  // What was under one can only be seen once that's gone.
  for (let i = 0; i < 3; i++) for (const el of walk(document.body)) el.setAttribute(AWAY, '');

  return [...document.querySelectorAll(`[${AWAY}]`)].map(
    (el) => `${el.localName}${el.id ? `#${el.id}` : el.classList[0] ? `.${el.classList[0]}` : ''}`
  );
}

/**
 * Loads a page the way a visitor gets it and gives its scripts time to finish. Returns the markup as it was sent, or
 * null when that's more than the browser keeps, which is about 10 MB.
 */
export async function visit(page: Tab, url: string) {
  const res = await page.goto(url, { waitUntil: 'load', timeout: 30_000 });

  if (res && !res.ok()) throw new Error(`The site answered ${res.status()}.`);

  const sent = (await res?.text().catch(() => null)) ?? null;

  // A server for developing can load the page again right after it opened.
  await page.evaluate(wake).catch(async () => {
    await page.waitForLoadState('load');
    await page.evaluate(wake);
  });
  // Many sites never go quiet (video, analytics), so this is a limit, not a requirement.
  await page.waitForLoadState('networkidle', { timeout: 8_000 }).catch(() => {});
  // Closes what popped up over the page without agreeing to anything. In a copy nothing can close it any more.
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  return sent;
}

/**
 * Runs in the page: puts what a site only gives to its own pages into the markup, which are its fonts, and pictures
 * that cut out a shape, like a logo in one colour.
 */
async function holdFiles(fonts: Font[]) {
  /** A file as a data: URL, or nothing when there's no getting it. */
  const inside = async (address: string) => {
    const res = await fetch(address).catch(() => null);

    if (!res?.ok) return '';

    const reader = new FileReader();

    reader.readAsDataURL(await res.blob());
    await new Promise((done) => reader.addEventListener('loadend', done));
    return String(reader.result);
  };

  // shortcut: not for the ones on ::before and ::after, add rules for those when a site's icons are missing.
  for (const el of document.querySelectorAll<HTMLElement>('body *')) {
    const [, address] = /^url\("(https?:[^"]+)"\)$/.exec(getComputedStyle(el).maskImage) ?? [];

    const data = address && (await inside(address));

    if (data) el.style.maskImage = `url("${data}")`;
  }

  const rules = fonts.map(async ({ src, fontFamily, fontStyle, fontWeight, fontStretch, unicodeRange }) => {
    const data = await inside(src);

    return (
      data &&
      `@font-face{font-family:${JSON.stringify(fontFamily)};font-style:${fontStyle};font-weight:${fontWeight};font-stretch:${fontStretch};unicode-range:${unicodeRange};src:url("${data}")}`
    );
  });

  const style = document.createElement('style');

  style.textContent = (await Promise.all(rules)).join('\n');
  // Last, as of two rules for the same font that one counts.
  document.head.append(style);
}

/** Runs in the page: takes off what makes a browser ask the site first, which now may say no to where the copy is. */
function askNobody() {
  for (const el of document.querySelectorAll('[crossorigin],[integrity]'))
    for (const a of ['crossorigin', 'integrity']) el.removeAttribute(a);
}

export const copy: typeof Copy = async (page, cdp, url) => {
  const fonts = new Map<string, Font>();

  cdp.on('CSS.fontsUpdated', ({ font: f }) => {
    if (f) fonts.set([f.fontFamily, f.fontStyle, f.fontWeight, f.fontStretch, f.unicodeRange].join(), f);
  });
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: `(${holdDrawings})()` });
  await cdp.send('DOM.enable');
  // From the start, as fonts that scripts bring are only told of while they load.
  await cdp.send('CSS.enable');
  await visit(page, url);
  // A PDF or a picture opens too, in a page that the browser makes for it.
  if (!/html/.test(await page.evaluate(() => document.contentType))) throw new Error('That link is not a web page.');
  // And again, which tells of those that were there before it could.
  await cdp.send('CSS.disable');
  await cdp.send('CSS.enable');

  await page.evaluate(putAway);
  await page.evaluate(settle);
  await page.evaluate(holdFiles, [...fonts.values()]);
  await page.evaluate(askNobody);
  return { finalUrl: await page.evaluate(() => location.href), html: await page.evaluate(snapshot) };
};
