import { describe, expect, it } from 'vitest';
import { type AnimSpec, DEFAULT_SPEC, parseKeys } from '../engine/index.ts';
import { check, type Moments, type Seen } from './checks.ts';
import type { Part } from './motion.ts';
import { left } from './page/look.ts';

const REST: Seen = { opacity: 1, blur: 0, shown: 1, box: [100, 100, 400, 80], alone: 21, own: [] };

/** What's found about changes to one layer, which looks like `REST` unless something else is said. */
const found = (
  spec: Partial<AnimSpec>,
  { part, playful, ...at }: { [K in keyof Moments]?: Partial<Seen> } & { part?: Part['part']; playful?: boolean } = {}
) => {
  const seen = (moment: keyof Moments) => ({ '1': { ...REST, ...at[moment] } });

  return check({
    overrides: { '1': { ...DEFAULT_SPEC, ...spec } },
    parts: part ? { '1': part } : {},
    screen: { width: 1280, height: 720 },
    playful,
    opens: seen('opens'),
    changedOpens: seen('changedOpens'),
    over: seen('over'),
    changedOver: seen('changedOver')
  });
};

describe('checks', () => {
  it('say nothing about a change that works', () => {
    expect(found({ preset: 'slideUp' }, { changedOpens: { opacity: 0 } })).toEqual([]);
    expect(found({ preset: 'lift' }, { part: 'headline', changedOpens: { box: [100, 114, 400, 80] } })).toEqual([]);
  });

  it('want the headline and the buttons there from the start', () => {
    for (const changedOpens of [{ opacity: 0 }, { shown: 0 }, { blur: 16 }, { box: [100, 900, 400, 80] }])
      expect(found({}, { part: 'headline', changedOpens })[0]).toMatch(/^1 headline can't be read when the page opens/);
    expect(found({}, { part: 'button', changedOpens: { box: [300, 140, 0, 0] } })).toHaveLength(1);
    // The page hides it itself until its own entrance.
    expect(found({}, { part: 'headline', opens: { opacity: 0 }, changedOpens: { opacity: 0 } })).toEqual([]);
  });

  it('want what the headline stands on there from the start too', () => {
    const about = (alone: number, photo: Partial<Seen>) => {
      const own = { headline: { ...REST, alone }, photo: { ...REST, box: [0, 0, 1280, 600] } };

      return check({
        overrides: { photo: DEFAULT_SPEC },
        parts: { headline: 'headline', photo: 'picture' },
        screen: { width: 1280, height: 720 },
        opens: own,
        changedOpens: { ...own, photo: { ...own.photo, ...photo } },
        over: own,
        changedOver: own
      });
    };

    for (const photo of [{ opacity: 0 }, { shown: 0 }, { box: [0, 700, 1280, 600] }])
      expect(about(1.2, photo)).toEqual([expect.stringMatching(/^headline headline can't be read .+ stands on photo/)]);
    expect(about(1.2, { box: [0, 40, 1280, 600] })).toEqual([]);
    // Dark words on a light page need no photo behind them.
    expect(about(12, { opacity: 0 })).toEqual([]);
  });

  it('say which property the page needs itself', () => {
    const about = (own: string[], keyframes: string) => {
      const [was, moved] = [{ a: { ...REST, own } }, { a: { ...REST, own, box: [300, 100, 400, 80] } }];

      return check({
        overrides: { a: { ...DEFAULT_SPEC, keys: parseKeys(keyframes) } },
        parts: {},
        screen: { width: 1280, height: 720 },
        opens: was,
        changedOpens: moved,
        over: was,
        changedOver: moved
      });
    };

    expect(about(['translate'], 'from{translate:0 9px}to{translate:0 0}')).toEqual([
      expect.stringMatching(/^a ends somewhere else, because the page itself sets translate there\./)
    ]);
    // The attribute that places a part of a drawing counts from the origin.
    expect(about(['transform'], 'from{scale:0;transform-origin:50% 50%}to{scale:1;transform-origin:50% 50%}')).toEqual([
      expect.stringContaining('sets transform-origin there')
    ]);
    expect(about(['translate'], 'from{scale:0}to{scale:2}')).toEqual([expect.stringMatching(/^a doesn't end the way/)]);
  });

  it('want everything to end up the way the page has it', () => {
    expect(found({}, { changedOver: { opacity: 0 } })).toEqual([expect.stringContaining('1 is gone once')]);
    expect(found({}, { changedOver: { box: [100, 120, 400, 80] } })).toEqual([
      expect.stringContaining("1 doesn't end the way the page has it")
    ]);
    // What never ends has no end to be wrong.
    expect(found({ repeat: 'forever' }, { changedOver: { box: [100, 120, 400, 80] } })).toEqual([]);
    expect(found({}, { over: { opacity: 0 }, changedOver: { opacity: 0 } })).toEqual([]);
  });

  it('know what is too long, too much or unsafe', () => {
    expect(found({ duration: 1200 })).toEqual([expect.stringContaining('longer than 800 ms')]);
    expect(found({ delay: 1400 })).toEqual([expect.stringContaining('only after 2000 ms')]);
    expect(found({ delay: 1400, when: 'scroll' })).toEqual([]);
    expect(found({ keys: parseKeys('from{width:0}') })).toEqual([expect.stringContaining('in the layout')]);
    expect(found({ preset: 'blink', duration: 200, repeat: 'forever' })).toEqual([
      expect.stringContaining('flashes more than three times a second')
    ]);
    expect(found({ preset: 'pulse', duration: 200, repeat: 'forever' })).toEqual([]);
  });

  it('take a bounce only from a playful page', () => {
    expect(found({ preset: 'bounceIn' })).toEqual([expect.stringContaining('1 bounces')]);
    expect(found({ easing: 'cubic-bezier(.3, 2.4, .6, 1)' })).toEqual([expect.stringContaining('1 bounces')]);
    expect(found({ easing: 'cubic-bezier(.34,1.56,.64,1)' })).toEqual([]);
    expect(found({ preset: 'bounceIn' }, { playful: true })).toEqual([]);
  });

  it('count what never stops, and what starts with the page', () => {
    const many = (count: number, spec: Partial<AnimSpec>) => {
      const all = <T>(value: T) => Object.fromEntries(Array.from({ length: count }, (_, i) => [`${i}`, value]));

      return check({
        overrides: all({ ...DEFAULT_SPEC, ...spec }),
        parts: {},
        screen: { width: 1280, height: 720 },
        opens: all(REST),
        changedOpens: all(REST),
        over: all(REST),
        changedOver: all(REST)
      });
    };

    expect(many(2, { repeat: 'forever' })).toEqual([expect.stringContaining('0, 1 never stop')]);
    expect(many(12, {})).toEqual([]);
    expect(many(13, {})).toEqual(['13 parts move when the page opens. Leave most of them still.']);
    expect(many(13, { when: 'scroll' })).toEqual([]);
  });
});

it('knows how much a clip-path leaves', () => {
  expect(left('none', 100, 50)).toBe(1);
  expect(left('inset(0px 0px 0px 100%)', 100, 50)).toBe(0);
  expect(left('inset(-20%)', 100, 50)).toBe(1);
  expect(left('inset(25px 50% 0px 0px round 8px)', 100, 50)).toBe(0.25);
  expect(left('circle(0% at 50% 50%)', 100, 50)).toBe(0);
});
