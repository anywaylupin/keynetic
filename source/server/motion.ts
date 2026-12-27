import { type AnimSpec, DEFAULT_SPEC, EASINGS, type Keys, keysOf, PRESET_INFO, parseKeys } from '../engine/index.ts';

/** A part of a page, at rest. */
export interface Part {
  /** Layer id. */
  id: string;
  part:
    | 'menu'
    | 'kicker'
    | 'headline'
    | 'intro'
    | 'button'
    | 'picture'
    | 'card'
    | 'heading'
    | 'drawing'
    | 'field'
    | 'panel';
  words?: string;
  /** Left, top, width and height in the page, in pixels. */
  box: [number, number, number, number];
  /** CSS properties to leave alone: it needs them itself, words stand on it, or there's no room for the move. */
  taken: string[];
  /** The page animates it, or much of what's in it, already. */
  moves: boolean;
  /** Below the first screen, so it waits until it scrolls into view. */
  lower?: true;
  /** How many stand to the left of it in its row. */
  nth?: number;
  /** It stands out on the first screen, but the sets leave it alone. */
  also?: true;
}

export type Mood = 'quiet' | 'lively' | 'playful';

interface Recipe {
  fits: string;
  /** What each part can do, best first: presets, or one of `MOVES`. Parts that aren't here stay still. */
  parts: Partial<Record<Part['part'], string[]>>;
  /** Between one part and the next, in milliseconds. */
  step: number;
  /** The entrance of these overshoots a little. */
  springy: Part['part'][];
  /** What goes on once everything is in. */
  after: Partial<Record<Part['part'], string>>;
}

/** For words and buttons, which can be read from the first frame, so that nobody waits for them. */
const MOVES: Record<string, Keys> = {
  lift: parseKeys('from{translate:0 14px}to{translate:0 0}'),
  climb: parseKeys('from{translate:0 36px}to{translate:0 0}'),
  lean: parseKeys('from{translate:-18px 0}to{translate:0 0}'),
  swell: parseKeys('from{scale:.88}to{scale:1}'),
  boing: parseKeys('0%{scale:.92}45%{scale:1.05}72%{scale:.985}100%{scale:1}')
};

export const RECIPES: Record<Mood, Recipe> = {
  quiet: {
    fits: 'Pages people come to read or to trust: software, finance, health, news, portfolios.',
    parts: {
      kicker: ['lift'],
      headline: ['lift'],
      intro: ['lift'],
      button: ['lift'],
      picture: ['fadeIn'],
      card: ['slideUp', 'fadeIn']
    },
    step: 60,
    springy: [],
    after: {}
  },
  lively: {
    fits: 'Pages that sell or launch something: shops, products, apps, events.',
    parts: {
      kicker: ['lean'],
      headline: ['climb'],
      intro: ['climb'],
      button: ['swell', 'lift'],
      picture: ['wipeIn', 'slideUp', 'fadeIn'],
      card: ['zoomIn', 'slideUp', 'fadeIn']
    },
    step: 90,
    springy: ['headline', 'button'],
    after: {}
  },
  playful: {
    fits: 'Pages that are fun themselves: games, food, parties, brands for children or teens.',
    parts: {
      kicker: ['swell', 'lift'],
      headline: ['boing', 'climb'],
      intro: ['climb'],
      button: ['bounce'],
      picture: ['swingIn', 'wipeIn', 'fadeIn'],
      card: ['swingIn', 'zoomIn', 'fadeIn']
    },
    step: 110,
    springy: ['kicker', 'intro'],
    after: { button: 'pulse', picture: 'float' }
  }
};

/** In the order they come in, and what the motion does for each. */
export const ORDER: Partial<Record<Part['part'], string>> = {
  kicker: 'It leads into the headline.',
  headline: 'The one thing everybody reads, so it gets the clearest entrance.',
  intro: 'It follows once the headline has been noticed.',
  picture: 'It fills in while people read.',
  button: 'It comes after the words that explain it, so the eye ends where people press.',
  card: 'One after another, so they read as a set.'
};

/** When the first round of an animation is over. One without end counts once. */
export const endOf = ({ delay, duration, repeat, times }: Pick<AnimSpec, 'delay' | 'duration' | 'repeat' | 'times'>) =>
  delay + duration * (repeat === 'count' ? times : 1);

const suits = (name: string, { taken }: Part) =>
  Object.keys(MOVES[name] ?? keysOf({ preset: name })).every((property) => !taken.includes(property));

/** Cards follow each other faster than the parts do. */
const CARD_STEP = 70;

const REST = 400;

/** No entrance takes longer, whatever a preset looks best at. */
const LONGEST = 800;

export interface Idea {
  fits: string;
  /** When everything is in, in milliseconds. */
  end: number;
  overrides: Record<string, AnimSpec>;
}

/** One recipe on these parts, in the order they come in. */
function idea({ fits, parts: names, step, springy, after }: Recipe, all: Part[]): Idea {
  /** Cards side by side move alike, so what the outer ones have no room for, none of them does. */
  const row = (p: Part) =>
    p.part === 'card' ? all.filter((o) => o.part === 'card' && Math.abs(o.box[1] - p.box[1]) < 8) : [p];

  const enter = (p: Part) => {
    const preset = names[p.part]?.find((name) => row(p).every((o) => suits(name, o)));

    if (!preset) return [];

    const { duration = DEFAULT_SPEC.duration, easing = EASINGS[springy.includes(p.part) ? 2 : 0].value } =
      PRESET_INFO[preset] ?? {};

    const spec: AnimSpec = { ...DEFAULT_SPEC, preset, duration: Math.min(duration, LONGEST), easing };

    if (MOVES[preset]) spec.keys = MOVES[preset];
    return [{ ...p, spec }];
  };

  const list = all.filter((p) => !p.lower).flatMap(enter);

  let start = 0;

  for (const [i, p] of list.entries()) {
    if (i) start += p.part === 'card' && list[i - 1].part === 'card' ? CARD_STEP : step;
    p.spec.delay = start;
  }

  const lower = all.filter((p) => p.lower).flatMap(enter);

  for (const p of lower) {
    p.spec.when = 'scroll';
    p.spec.delay = (p.nth ?? 0) * CARD_STEP;
  }

  const end = Math.max(0, ...list.map((p) => endOf(p.spec)));

  // One thing that keeps moving draws the eye, two compete.
  for (const p of list) {
    const preset = after[p.part];

    // Nothing as wide as the screen, which has no room to turn, should keep moving.
    if (!preset || !suits(preset, p) || p.taken.includes('rotate')) continue;

    const { duration = DEFAULT_SPEC.duration, easing = DEFAULT_SPEC.easing } = PRESET_INFO[preset];

    // Without a fill, or its first frame would hide the entrance until it starts.
    p.spec.and = [{ ...DEFAULT_SPEC, preset, duration, easing, delay: end + REST, repeat: 'forever', fill: 'none' }];
    break;
  }

  return { fits, end, overrides: Object.fromEntries([...list, ...lower].map(({ id, spec }) => [id, spec])) };
}

/** Every mood as animations for the parts that don't move yet, ready to use as overrides. */
export function moods(parts: Part[]) {
  const names = Object.keys(ORDER);

  const still = parts
    .filter((p) => !p.moves && !p.also && names.includes(p.part))
    .sort((a, b) => names.indexOf(a.part) - names.indexOf(b.part));

  return Object.fromEntries(Object.entries(RECIPES).map(([mood, r]) => [mood, idea(r, still)])) as Record<Mood, Idea>;
}
