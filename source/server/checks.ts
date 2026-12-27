import { type AnimSpec, animationsOf, keysOf } from '../engine/index.ts';
import { endOf, type Part } from './motion.ts';

/** How well a layer can be seen at one moment. */
export interface Seen {
  /** With that of everything around it. */
  opacity: number;
  /** In pixels. */
  blur: number;
  /** What a clip-path leaves of it, from 0 to 1. */
  shown: number;
  /** Left, top, width and height on the screen. */
  box: number[];
  /** The contrast its words have without any picture that lies behind them, from 1 to 21. */
  alone: number;
  /** The properties set on it that place it or change how it looks, like translate. */
  own: string[];
}

/** Below this, words need what lies behind them. */
export const CLEAR = 3;

/** Whether one box lies over more than half of the other. */
export function covers([x, y, width, height]: number[], [left, top, w, h]: number[]) {
  const across = Math.min(x + width, left + w) - Math.max(x, left);

  const down = Math.min(y + height, top + h) - Math.max(y, top);

  return across > 0 && down > 0 && across * down > (w * h) / 2;
}

/** Layers by id when the page opens and when everything is over, as the page is and with the changes on it. */
export interface Moments {
  opens: Record<string, Seen>;
  changedOpens: Record<string, Seen>;
  over: Record<string, Seen>;
  changedOver: Record<string, Seen>;
}

interface Checked extends Moments {
  overrides: Record<string, AnimSpec>;
  /** What the layers are, as far as that's known. */
  parts: Record<string, Part['part']>;
  screen: { width: number; height: number };
  /** With the changes the page can be scrolled sideways when it opens, and it can't without them. */
  sideways?: boolean;
  /** The page is one that may bounce. */
  playful?: boolean;
}

const LONG = 800;

const LATE = 1500;

const MANY = 12;

/** Three flashes a second is the most that's safe for everybody (WCAG 2.3.1). */
const FLASH = 1000 / 3;

const BOUNCY = new Set(['elastic', 'bounceIn', 'bounce', 'swingIn', 'rollIn', 'jello', 'wobble', 'tada']);

/** Changing these moves what's around the element too, for every frame. */
const LAYOUT =
  /^((min-|max-)?(width|height|inline-size|block-size)|top|right|bottom|left|inset|margin|padding|gap|font-size|line-height|letter-spacing|word-spacing|border-.*width|flex-basis|grid-template)/;

const FLASHES = /^(opacity|visibility|filter|color|background)/;

const overshoots = (easing: string) => {
  const [, y1 = 0, , y2 = 0] = (/^cubic-bezier\(([^)]*)\)/.exec(easing)?.[1] ?? '').split(',').map(Number);

  return Math.max(y1, y2) > 1.7 || Math.min(y1, y2) < -0.7;
};

const area = ({ box: [, , width, height] }: Seen) => width * height;

/** What a designer would send back. Each one says which layers it's about and what to do instead. */
export function check({ overrides, parts, screen, sideways, playful, ...at }: Checked) {
  const found: string[] = [];

  const say = (ids: string[], what: (are: boolean) => string) => {
    if (!ids.length) return;

    const names = ids.slice(0, 5).map((id) => (parts[id] ? `${id} ${parts[id]}` : id));

    found.push(`${names.join(', ')}${ids.length > 5 ? ` and ${ids.length - 5} more` : ''} ${what(ids.length > 1)}`);
  };

  const readable = (now: Seen, over: Seen) => {
    const [x, y] = [now.box[0] + now.box[2] / 2, now.box[1] + now.box[3] / 2];

    return (
      now.opacity >= over.opacity * 0.5 &&
      now.shown >= over.shown * 0.7 &&
      now.blur < over.blur + 3 &&
      area(now) >= area(over) * 0.5 &&
      x > 0 &&
      x < screen.width &&
      y > 0 &&
      y < screen.height
    );
  };

  const all = Object.entries(overrides).map(([id, spec]) => ({ id, spec, list: animationsOf(spec) }));

  const having = (test: (a: AnimSpec) => boolean) => all.filter(({ list }) => list.some(test)).map(({ id }) => id);

  const endless = having((a) => a.repeat === 'forever');

  // What the page hides itself is its own business.
  const main = Object.keys(parts).filter(
    (id) => /^(headline|button)$/.test(parts[id]) && at.over[id] && readable(at.opens[id], at.over[id])
  );

  const unread = main.filter((id) => !readable(at.changedOpens[id], at.over[id]));

  say(unread, () => "can't be read when the page opens. Move it into place without hiding it, or leave it still.");
  for (const id of main) {
    if (unread.includes(id) || at.over[id].alone >= CLEAR) continue;

    const { box } = at.over[id];

    const missing = all.find(({ id: under }) => {
      const [now, own] = [at.changedOpens[under], at.over[under]];

      return (
        under !== id &&
        own?.opacity > 0.5 &&
        covers(own.box, box) &&
        (now.opacity < 0.5 || now.shown < 0.5 || !covers(now.box, box))
      );
    });

    if (missing)
      say([id], () => `can't be read when the page opens, because it stands on ${missing.id}, which isn't there yet.`);
  }
  say(
    having((a) => a.repeat !== 'once' && a.duration < FLASH && Object.keys(keysOf(a)).some((p) => FLASHES.test(p))),
    (are) => `flash${are ? '' : 'es'} more than three times a second, which can cause seizures.`
  );

  if (sideways) {
    const ids = Object.keys(overrides);

    const out = ids.filter(
      (id) => at.changedOpens[id] && at.changedOpens[id].box[0] + at.changedOpens[id].box[2] > screen.width + 1
    );

    say(
      out.length ? out : ids,
      (are) =>
        `make${are ? '' : 's'} the page wider than the screen on the way in, so it can be scrolled sideways. Come from the left or from below, or give what holds ${are ? 'them' : 'it'} overflow: clip.`
    );
  }

  const ended = all
    .map(({ id }) => id)
    .filter((id) => !endless.includes(id) && at.over[id] && at.over[id].opacity > 0.05 && area(at.over[id]) > 0);

  const gone = ended.filter((id) => {
    const now = at.changedOver[id];

    return now.opacity < 0.05 || now.shown < 0.05 || area(now) < 1;
  });

  say(
    gone,
    (are) => `${are ? 'are' : 'is'} gone once everything is over. That's only right for something that leaves.`
  );

  const other = ended.filter((id) => {
    const [now, own] = [at.changedOver[id], at.over[id]];

    return (
      !gone.includes(id) &&
      (Math.abs(now.opacity - own.opacity) > 0.05 ||
        Math.abs(now.shown - own.shown) > 0.05 ||
        Math.abs(now.blur - own.blur) > 0.5 ||
        now.box.some((v, i) => Math.abs(v - own.box[i]) > 2))
    );
  });

  /** What the page sets on a layer itself, and the keyframes too. */
  const both = (id: string) =>
    animationsOf(overrides[id])
      .flatMap((a) => Object.keys(keysOf(a)))
      .filter((p) => at.over[id].own.includes(p === 'transform-origin' ? 'transform' : p));

  const placed = other.filter((id) => both(id).length);

  say(
    placed,
    (are) =>
      `end${are ? '' : 's'} somewhere else, because the page itself sets ${[...new Set(placed.flatMap(both))].join(' and ')} there. Leave that out, or animate the layer around ${are ? 'them' : 'it'}.`
  );
  say(
    other.filter((id) => !placed.includes(id)),
    (are) =>
      `${are ? "don't" : "doesn't"} end the way the page has ${are ? 'them' : 'it'}. A property left out of the last keyframe ends there.`
  );
  say(
    having((a) => Object.keys(keysOf(a)).some((p) => LAYOUT.test(p))),
    () => 'changes its size or place in the layout, which pushes the page around. Use translate, scale or clip-path.'
  );
  if (endless.length > 1) say(endless, () => 'never stop. One thing at most, and not next to text.');

  const first = all.filter(({ spec }) => spec.when !== 'scroll');

  const last = Math.max(0, ...first.flatMap(({ list }) => list.filter((a) => a.repeat !== 'forever').map(endOf)));

  if (last > LATE) found.push(`Everything is in only after ${last} ms. Aim for 1200 at most.`);
  say(
    having((a) => a.repeat === 'once' && a.duration > LONG),
    (are) =>
      `take${are ? '' : 's'} longer than ${LONG} ms. 500 to 800 is enough for the main thing, 150 to 300 for the rest.`
  );
  if (!playful)
    say(
      having((a) => BOUNCY.has(a.preset) || overshoots(a.easing)),
      (are) => `bounce${are ? '' : 's'}. That only suits a page that's playful itself.`
    );
  if (first.length > MANY) found.push(`${first.length} parts move when the page opens. Leave most of them still.`);
  return found;
}
