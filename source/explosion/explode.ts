/**
 * Lets an element of any website go up in flames like a sheet of paper. A black universe opens behind it with whatever
 * was put inside, and in the end a vacuum pulls all of it back into the element. With less motion, or where it can't be
 * drawn, the black only fades in and out.
 */
import { during, FIELDS, HOLD, place, shatter, WAYS, type Way } from './burst.ts';
import { hand, type Pointer } from './hand.ts';
import { clamp, share } from './maths.ts';
import { rgb } from './tone.ts';
import { universe } from './universe.ts';

export interface Options {
  /**
   * The address of a picture of the element, as a page can't draw itself. An <img> or a <canvas> doesn't need one.
   * `phone` is the one for windows under 720 px.
   */
  picture?: string;
  phone?: string;
  /** What's in the middle of the black. It can stay `hidden` on the page. */
  inside?: HTMLElement | null;
  /** The colour of the black and of the fire, as #rrggbb. */
  night?: string;
  fire?: string;
}

/** In `life`, from where on the canvas lies over the element, and until when. */
export const THERE = [0.14, 1.995] as const;

const CSS = `
[data-explosion] { position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0;
  padding: 0; border: 0; background: none; color: #f3e9dc; overflow: hidden; overscroll-behavior: contain; outline: none; }
[data-explosion]::backdrop { background: none; }
[data-explosion] > canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
[data-explosion] > div { position: absolute; inset: 0; display: grid; place-content: center; padding: 1.5rem;
  box-sizing: border-box; overflow: auto; overscroll-behavior: contain; opacity: 0; }
[data-explosion] > div > button { position: absolute; top: 1rem; right: 1rem; width: 2.75rem; height: 2.75rem; padding: 0;
  border: 0; border-radius: 50%; background: rgb(255 255 255 / 10%); color: inherit; font: 1.5rem/1 system-ui; cursor: pointer; }
[data-explosion] > div > button:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
:where([data-explosion] a) { color: inherit; }
[data-explosion][popover] { pointer-events: none; }
[data-explosion][popover] > div:not([inert]) > :not(button) { pointer-events: auto; }
[data-explosion][popover] > div > button { display: none; }`;

let styled = false;

function style() {
  if (styled) return;
  styled = true;

  const sheet = new CSSStyleSheet();

  sheet.replaceSync(CSS);
  document.adoptedStyleSheets.push(sheet);
}

/** An address, or an element that's a picture already. */
async function load(from: string | HTMLElement): Promise<ImageBitmap | HTMLCanvasElement> {
  if (from instanceof HTMLCanvasElement) return from;
  if (from instanceof HTMLImageElement) {
    await from.decode();
    return createImageBitmap(from);
  }
  if (typeof from !== 'string') throw new Error('It needs a picture of the element.');

  const answer = await fetch(from);

  if (!answer.ok) throw new Error(`There’s no picture at ${from}.`);
  return createImageBitmap(await answer.blob());
}

/** The picture as large as the element is, which it covers. */
function print(image: ImageBitmap | HTMLCanvasElement, w: number, h: number) {
  const sheet = document.createElement('canvas');

  const sharp = Math.min(2, 4096 / Math.max(w, h));

  sheet.width = Math.round(w * sharp);
  sheet.height = Math.round(h * sharp);

  const by = Math.max(sheet.width / image.width, sheet.height / image.height);

  sheet
    .getContext('2d')
    ?.drawImage(
      image,
      (sheet.width - image.width * by) / 2,
      (sheet.height - image.height * by) / 2,
      image.width * by,
      image.height * by
    );
  return sheet;
}

/** How a way through one half of `life` goes on from second to second. Only the browser's own clock is asked. */
const run = ({ pace, ease, from }: Way) => {
  const way = new Animation(
    new KeyframeEffect(null, null, { duration: 1000 * pace, easing: `cubic-bezier(${ease})`, fill: 'both' })
  );

  way.currentTime = 1000 * from;
  way.play();
  return way;
};

/** How far a way like that is: 0 to 1. */
const done = (way: Animation) => share(way.effect?.getComputedTiming().progress ?? 1, HOLD, 1 - HOLD);

export function explode(element: HTMLElement, { picture, phone, inside, night = '#0d0c0b', fire }: Options = {}) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const black = rgb(night);

  const stage = document.createElement('dialog');

  const canvas = document.createElement('canvas');

  const middle = document.createElement('div');

  style();
  stage.dataset.explosion = '';
  middle.inert = true;

  // It stays where it was on the page, so that the website's own css still fits it.
  const home = document.createComment('');

  const wasHidden = inside?.hidden;

  if (inside) {
    inside.replaceWith(home, stage);
    inside.hidden = false;
    middle.append(inside);
    stage.setAttribute('aria-label', inside.querySelector('h1, h2, h3')?.textContent?.trim() || 'Details');
  } else document.body.append(stage);
  if (!inside?.querySelector('[data-close]')) {
    const button = document.createElement('button');

    button.type = 'button';
    button.dataset.close = '';
    button.setAttribute('aria-label', 'Close');
    button.textContent = '×';
    middle.append(button);
  }
  stage.append(canvas, middle);

  let life = 0;

  /** What's going on by itself: the way out, or back. */
  let way: Animation | undefined;

  let state: 'whole' | 'opening' | 'open' | 'closing' = 'whole';

  let drawn: ReturnType<typeof universe> = null;

  /** It only fades. */
  let flat = false;

  let gone = false;

  let image: Awaited<ReturnType<typeof load>> | undefined;

  let shards: ReturnType<typeof shatter> = [];

  let states = new Float32Array();

  let touch: ReturnType<typeof hand> | undefined;

  let pointer: Pointer | undefined;

  const hub = { x: 0, y: 0 };

  const size = { w: 0, h: 0 };

  let [clock, was, slow, frame] = [3, 0, 0, 0];

  let dpr = Math.min(devicePixelRatio, 2);

  /** How many px one dot of the fire is. */
  let soft = 1;

  const arrange = () => {
    if (!drawn || !image) return;

    const win = { w: innerWidth, h: innerHeight };

    const box = element.getBoundingClientRect();

    const { borderRadius, boxShadow } = getComputedStyle(element);

    const small = win.w < 720;

    size.w = Math.max(box.width, 1);
    size.h = Math.max(box.height, 1);

    // As many as look good on something that's as wide as a laptop.
    const many = small ? 28 : clamp(Math.round(46 * Math.sqrt((size.w * size.h) / 500000)), 20, 46);

    const words = inside?.getBoundingClientRect();

    const star = { x: win.w / 2, y: win.h / 2, size: 0.7 * Math.min(win.w, win.h) };

    shards = shatter(size, many, small ? 8 : Math.round(many / 3), star, win, {
      x: (win.w - (words?.width ?? 0)) / 2,
      y: (win.h - (words?.height ?? 0)) / 2,
      w: words?.width ?? 0,
      h: words?.height ?? 0
    });
    states = new Float32Array(shards.length * FIELDS);
    touch = hand(shards, states, win);
    drawn.page(print(image, size.w, size.h));
    drawn.arrange({
      ...win,
      dpr,
      soft,
      star,
      hub,
      frame: size,
      round: Number.parseFloat(borderRadius) || 0,
      shadow: boxShadow === 'none' ? 0 : 1,
      shards,
      // Deeper than what's around it.
      night: black
    });
  };

  const paint = (at: number) => {
    const box = element.getBoundingClientRect();

    // Wherever the page has scrolled to by now.
    hub.x = box.x + box.width / 2;
    hub.y = box.y + box.height / 2;
    if (!drawn || !touch) return;
    for (const [i, s] of shards.entries())
      place(states, i * FIELDS, s, at, clock, hub, size.w, touch.mouse, touch.pushes[i]);
    drawn.draw({ life: at, clock, mouse: touch.mouse, pulse: 0.5 + 0.5 * Math.cos(clock), states });
  };

  /** Only the black, for when it can't be drawn, or not any more. */
  const giveUp = (e?: unknown) => {
    if (e) console.warn('The explosion only fades:', e);
    flat = true;
  };

  let started: Promise<void> | undefined;

  /** Loads the picture and gets the drawing ready, once. */
  const prepare = () => {
    started ??= (async () => {
      if (calm.matches) return;
      image = await load((innerWidth < 720 && phone) || picture || element);
      if (gone) return;
      drawn = universe(canvas, { fire });
      if (!drawn) return giveUp('there is no WebGL here, or only a slow one');
      arrange();
      // So that nothing has to be prepared in the middle of it.
      paint(0.55);
    })().catch(giveUp);
    return started;
  };

  const fades = () => flat || calm.matches || !drawn;

  const show = () => {
    const seen = fades()
      ? during(life, [0.35, 0.65]) * (1 - during(life, [1.35, 1.65]))
      : during(life, [0.62, 0.95]) * (1 - during(life, [1.02, 1.14]));

    middle.style.opacity = `${seen}`;
    middle.inert = seen < 0.9;
    canvas.hidden = fades();
    stage.style.background = fades() ? `rgb(from ${night} r g b / ${seen})` : '';

    // The element comes first at both ends, so there's never nothing.
    const [in_, out] = [share(life, THERE[0], 0.17), 1 - share(life, 1.94, THERE[1])];

    canvas.style.opacity = `${Math.min(in_, out)}`;
    element.style.visibility = !fades() && in_ === 1 && out === 1 ? 'hidden' : '';
  };

  const draw = (time: number) => {
    frame = requestAnimationFrame(draw);

    // After a pause it goes on from where it was.
    const dt = was && time - was < 200 ? (time - was) / 1000 : 0;

    was = time;
    clock += dt;
    if (way && state === 'opening') life = done(way);
    if (way && state === 'closing') life = 1 + done(way);
    // Where it's too much for the computer, it's drawn less sharp.
    slow = dt > 0.026 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 12 && (soft < 4 || (slow > 24 && dpr > 0.8))) {
      // The fire first, as that takes the most.
      if (soft < 4) soft = 4;
      else dpr *= 0.75;
      slow = 0;
      arrange();
    }
    show();
    if (fades()) return;
    touch?.move(pointer, { x: innerWidth / 2, y: innerHeight / 2 }, life, Math.min(dt, 0.05));
    if (pointer) pointer = { ...pointer, dx: 0, dy: 0 };
    try {
      paint(life);
    } catch (e) {
      giveUp(e);
    }
  };

  const start = (modal: boolean) => {
    if (modal) stage.showModal();
    else {
      stage.popover = 'manual';
      stage.showPopover();
    }
    // Its words have a size now, and the pieces leave room for them.
    arrange();
    was = 0;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  };

  const stop = () => {
    cancelAnimationFrame(frame);
    way = undefined;
    state = 'whole';
    life = 0;
    show();
    element.style.visibility = '';
    if (stage.popover) stage.hidePopover();
    stage.removeAttribute('popover');
    stage.close();
  };

  /** Goes along one of the ways, and is true if nothing came in between. */
  const go = async (next: 'opening' | 'closing') => {
    state = next;
    way = run(fades() ? { pace: 0.6, ease: [0, 0, 1, 1], from: 0 } : next === 'opening' ? WAYS.out : WAYS.back);

    const mine = way;

    await mine.finished.catch(() => {});
    return way === mine;
  };

  /** Lets it burn. It's over when what's inside is there. */
  const open = async () => {
    if (state !== 'whole') return;
    state = 'opening';
    // A slow line isn't waited for: then it fades.
    await Promise.race([prepare(), new Promise((r) => setTimeout(r, 1500))]);
    if (gone || state !== 'opening') return;
    start(true);
    if (!(await go('opening'))) return;
    state = 'open';
    life = 1;
    show();
    middle.querySelector<HTMLElement>('[autofocus], a[href], button, input, select, textarea')?.focus();
  };

  /** Pulls everything back. Before the universe is there, the fire only goes out again. */
  const close = async () => {
    if (state === 'opening' && way && way.playbackRate > 0) {
      way.updatePlaybackRate(-3);

      const back = way;

      // It started in the middle of its way, so that's where it's whole again.
      const at = () => {
        if (way !== back) return;
        if (Number(back.currentTime) > 1000 * (fades() ? 0 : WAYS.out.from)) return requestAnimationFrame(at);
        stop();
      };

      at();
      return;
    }
    if (state !== 'open') return;
    if (await go('closing')) stop();
  };

  /** Puts it at one point of its life, for scrolling through it: 0 is the whole element, 1 the universe, 2 whole again. */
  const seek = (to: number) => {
    if (state === 'opening' || state === 'closing' || stage.matches(':modal')) return;
    life = clamp(to, 0, 2);

    const on = life > THERE[0] && life < THERE[1];

    if (on) void prepare();
    if (on && state === 'whole') {
      state = 'open';
      start(false);
    } else if (!on && state === 'open') stop();
  };

  const remove = () => {
    gone = true;
    stop();
    listening.abort();
    near.disconnect();
    if (inside) {
      inside.hidden = wasHidden ?? false;
      home.replaceWith(inside);
    }
    stage.remove();
    canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
  };

  const listening = new AbortController();

  const { signal } = listening;

  const move = (e: PointerEvent) => {
    const [dx, dy] = pointer ? [e.clientX - pointer.x, e.clientY - pointer.y] : [0, 0];

    pointer = { x: e.clientX, y: e.clientY, dx, dy };
  };

  addEventListener('pointermove', move, { passive: true, signal });
  addEventListener('resize', arrange, { signal });
  canvas.addEventListener('webglcontextlost', () => !gone && giveUp('the graphics card took it away'), { signal });
  stage.addEventListener(
    'cancel',
    (e) => {
      e.preventDefault();
      close();
    },
    { signal }
  );
  // On the black, or on a button that's there for it.
  stage.addEventListener(
    'click',
    ({ target }) => {
      if (target === middle || target === canvas || (target as Element).closest('[data-close]')) void close();
    },
    { signal }
  );

  // Not before somebody comes near.
  const near = new IntersectionObserver(
    (all) => {
      if (!all.some((one) => one.isIntersecting)) return;
      near.disconnect();
      (window.requestIdleCallback ?? setTimeout)(() => void prepare());
    },
    { rootMargin: '50%' }
  );

  near.observe(element);
  return { open, close, seek, remove };
}
