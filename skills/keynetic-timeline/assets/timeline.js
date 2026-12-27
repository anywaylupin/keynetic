/**
 * A page that scrolls like a timeline. Every scene is a keyframe, one window of scrolling apart, and `look` says what
 * things are like at any point between them. No dependencies.
 *
 *   const line = timeline(document.querySelector('#track'), {
 *     scenes: 4,
 *     look: (pos) => ({ x: lerp(0, 300, share(pos, 0, 1)), radius: lerp(12, 80, smooth(share(pos, 1, 2))) }),
 *     draw: ({ x, radius }, { pos, at, seen }) => { ... }
 *   });
 */
const clamp = (v, from, to) => Math.min(to, Math.max(from, v));

/** How far along something is that goes on from one point of the whole to another: 0 to 1. */
export const share = (at, from, to) => clamp((at - from) / (to - from), 0, 1);

export const smooth = (t) => t * t * (3 - 2 * t);

export const lerp = (a, b, t) => a + (b - a) * t;

/** Between two looks. What isn't a number changes halfway. */
export const mix = (a, b, t) => {
  if (typeof a === 'number' && typeof b === 'number') return lerp(a, b, t);
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return t < 0.5 ? a : b;

  const mixed = Object.keys(b).map((key) => [key, mix(a[key], b[key], t)]);

  return Array.isArray(b) ? mixed.map(([, v]) => v) : Object.fromEntries(mixed);
};

/** Calls `step` with 0 to 1, as evenly as a CSS easing says. Returns what stops it. */
function run(seconds, easing, step, then) {
  const clock = new Animation(new KeyframeEffect(null, null, { duration: 1000 * seconds, easing, fill: 'both' }));

  let frame = 0;

  const go = () => {
    const over = clock.playState === 'finished';

    step(over ? 1 : (clock.effect.getComputedTiming().progress ?? 0));
    if (over) then?.();
    else frame = requestAnimationFrame(go);
  };

  clock.play();
  frame = requestAnimationFrame(go);
  return () => {
    cancelAnimationFrame(frame);
    clock.cancel();
  };
}

const LEG = { pace: 1.2, ease: 'cubic-bezier(0.4, 0, 0.2, 1)' };

/**
 * `track` gets as tall as the scenes need. What's seen stands still in it, with position: sticky or fixed.
 * `legs[i]` is the way from scene i to the next: its `pace` in seconds, and its `ease`.
 * `hold` is how much of the way at each end belongs to the scene, so that it stands still for a moment.
 * `ride` is how long it takes straight to a scene further away, in seconds.
 */
export function timeline(track, { scenes, look, draw, legs = [], hold = 0.08, ride = 0.8, onScene }) {
  const less = matchMedia('(prefers-reduced-motion: reduce)');

  const listening = new AbortController();

  const last = scenes - 1;

  let [top, tall, wide, timer, frame, was, scene] = [0, 1, 0, 0, 0, scrollY, -1];

  let [forward, touched, scrubbing] = [true, false, false];

  /** What stops the way it's on by itself, and the way straight to a scene: from which look, to where, how far. */
  let stop;

  let riding = null;

  let now;

  const at = () => clamp((scrollY - top) / tall, 0, last);

  // With less motion nothing travels: each scene is there or it isn't.
  const posOf = (v) => (less.matches ? Math.round(v) : Math.floor(v) + share(v - Math.floor(v), hold, 1 - hold));

  // A website's own scroll-behavior: smooth would come on top.
  const put = (v) => scrollTo({ top: top + v * tall, behavior: 'instant' });

  const paint = () => {
    frame = 0;

    const pos = posOf(at());

    now = riding ? mix(riding.from, look(riding.to), riding.t) : look(pos);
    draw(now, {
      pos,
      at: riding ? lerp(riding.at, riding.to, riding.t) : at(),
      // For everything but the one thing that travels: it fades out where the page jumps, and in again.
      seen: riding ? Math.max(1 - share(riding.t, 0, 0.3), share(riding.t, 0.55, 1)) : 1
    });

    const near = Math.round(riding?.to ?? pos);

    if (near !== scene) onScene?.((scene = near));
  };

  const soon = () => {
    frame ||= requestAnimationFrame(paint);
  };

  const halt = () => {
    stop?.();
    stop = undefined;
    riding = null;
  };

  const measure = () => {
    // Only a phone's address bar that came or went.
    if (innerWidth === wide && Math.abs(innerHeight - tall) < 120) return soon();

    const v = now === undefined ? undefined : at();

    [wide, tall] = [innerWidth, innerHeight];
    track.style.height = `${scenes * tall}px`;
    top = track.getBoundingClientRect().top + scrollY;
    // In a window of another size it's still in the same place.
    if (v) put(v);
    soon();
  };

  /** Goes to a scene: along the timeline to the next one, straight there to one further away. */
  const go = (to) => {
    const from = at();

    const far = Math.abs(to - from);

    halt();
    clearTimeout(timer);
    if (less.matches || far < 0.001) return put(to);
    if (far <= 1.01) {
      const { pace, ease } = { ...LEG, ...legs[Math.min(to, Math.floor(from + 0.001))] };

      stop = run(Math.max(0.4, pace * far), ease, (t) => put(lerp(from, to, t)), halt);
      return;
    }

    // It's the same thing all the way, and it goes there from wherever it is right now.
    const start = now;

    let jumped = false;

    stop = run(
      ride,
      'cubic-bezier(0.4, 0, 0.1, 1)',
      (t) => {
        riding = { from: start, at: from, to, t };
        if (t > 0.4 && !jumped) {
          jumped = true;
          put(to);
        }
        soon();
      },
      () => {
        halt();
        soon();
      }
    );
  };

  /** Nobody leaves it between two scenes: it goes on to where it was heading. */
  const settle = () => {
    const v = at();

    if (stop || touched || scrubbing || Math.abs(v - Math.round(v)) < 0.002) return;
    // Above or below the timeline the page scrolls as ever.
    if (scrollY < top || scrollY > top + last * tall) return;
    go(forward ? Math.ceil(v) : Math.floor(v));
  };

  const wait = () => {
    clearTimeout(timer);
    timer = setTimeout(settle, 100);
  };

  const on = (types, listen) => {
    for (const type of types) addEventListener(type, listen, { passive: true, signal: listening.signal });
  };

  on(['scroll'], () => {
    if (scrollY !== was) forward = scrollY > was;
    was = scrollY;
    soon();
    wait();
  });
  // Whoever scrolls takes over at once, in the middle of anything.
  on(['wheel', 'touchstart', 'keydown'], (e) => {
    if (e.type === 'keydown' && !/^(Arrow|Page|Home|End| )/.test(e.key)) return;
    touched = e.type === 'touchstart';
    if (stop) halt();
    soon();
    wait();
  });
  on(['touchend', 'touchcancel'], () => {
    touched = false;
    wait();
  });
  on(['resize'], measure);
  less.addEventListener('change', soon, { signal: listening.signal });
  measure();

  return {
    go,
    /** Drags the playhead. It settles once it's let go. */
    scrub(v) {
      halt();
      scrubbing = true;
      put(clamp(v, 0, last));
    },
    drop() {
      scrubbing = false;
      wait();
    },
    get at() {
      return at();
    },
    remove() {
      halt();
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      listening.abort();
      track.style.height = '';
    }
  };
}
