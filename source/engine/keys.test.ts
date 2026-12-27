import { describe, expect, it } from 'vitest';
import { type AnimSpec, animationCss, DEFAULT_SPEC, NONE } from './engine.ts';
import { framesCss, keysOf, parseKeys, splitTransform } from './keys.ts';
import { PRESET_INFO, PRESETS } from './presets.ts';

const one = (value: string, at = 0) => [{ at, value }];

describe('reading keyframes', () => {
  it('sorts stops by property, whatever order and grouping they came in', () => {
    expect(parseKeys('0%,100%{opacity:1;translate:0 0}40%{opacity:.5}')).toEqual({
      opacity: [
        { at: 0, value: '1' },
        { at: 0.4, value: '.5' },
        { at: 1, value: '1' }
      ],
      translate: [
        { at: 0, value: '0 0' },
        { at: 1, value: '0 0' }
      ]
    });
  });

  it('gives what leaves a stop the speed that’s set there', () => {
    expect(parseKeys('from{scale:0;animation-timing-function:steps(2, end)}to{scale:1}')).toEqual({
      scale: [
        { at: 0, value: '0', easing: 'steps(2, end)' },
        { at: 1, value: '1' }
      ]
    });
  });

  it('knows every preset from its first moment to its last', () => {
    expect(Object.keys(PRESET_INFO)).toEqual(Object.keys(PRESETS));
    for (const preset of Object.keys(PRESETS)) {
      const lists = Object.values(keysOf({ preset }));

      expect(lists.length, preset).toBeGreaterThan(0);
      for (const list of lists) expect([list[0].at, list.at(-1)?.at], preset).toEqual([0, 1]);
    }
  });
});

describe('writing keyframes', () => {
  it('shares stops between properties and holds a value where a property has none yet', () => {
    const { names, css } = framesCss(
      {
        opacity: [
          { at: 0, value: '0' },
          { at: 0.5, value: '1' }
        ],
        rotate: [
          { at: 0.5, value: '0deg', easing: 'linear' },
          { at: 1, value: '9deg' }
        ]
      },
      'x'
    );

    expect(names).toEqual(['x']);
    expect(css).toBe(
      [
        '@keyframes x {',
        '  0% { opacity: 0; rotate: 0deg; }',
        '  50% { opacity: 1; rotate: 0deg; animation-timing-function: linear; }',
        '  100% { opacity: 1; rotate: 9deg; }',
        '}'
      ].join('\n')
    );
  });

  it('leaves a property out where it has the element’s own value', () => {
    const own = { opacity: [...one('0'), ...one('', 1)], scale: [...one(''), ...one('2', 0.5), ...one('', 1)] };

    expect(framesCss(own, 'x').css).toBe('@keyframes x {\n  0% { opacity: 0; }\n  50% { scale: 2; }\n}');
  });

  it('splits properties that leave one moment at different speeds', () => {
    const { names, css } = framesCss(
      {
        opacity: [
          { at: 0, value: '0' },
          { at: 1, value: '1' }
        ],
        scale: [
          { at: 0, value: '0', easing: 'linear' },
          { at: 1, value: '1' }
        ]
      },
      'x'
    );

    expect(names).toEqual(['x', 'x-2']);
    expect(css).toContain('@keyframes x {\n  0% { opacity: 0; }');
    expect(css).toContain('@keyframes x-2 {\n  0% { scale: 0; animation-timing-function: linear; }');
  });
});

describe('taking a transform apart', () => {
  it('gives each part its own keyframes', () => {
    const transform = [
      { at: 0, value: 'translateY(40px) rotate(-4deg)' },
      { at: 1, value: 'none', easing: 'linear' }
    ];

    expect(splitTransform({ opacity: one('0'), transform })).toEqual({
      translate: [
        { at: 0, value: '0px 40px' },
        { at: 1, value: '0px 0px', easing: 'linear' }
      ],
      rotate: [
        { at: 0, value: '-4deg' },
        { at: 1, value: '0deg', easing: 'linear' }
      ],
      opacity: one('0')
    });
    expect(splitTransform({ transform: one('scaleX(.5)') })).toEqual({ scale: one('.5 1') });
    expect(splitTransform({ transform: one('scale(.5)') })).toEqual({ scale: one('.5 .5') });
  });

  it('leaves what it can’t say another way', () => {
    for (const value of ['rotate(9deg) translate(1px, 2px)', 'skewX(4deg)', 'matrix(1, 0, 0, 1, 0, 0)']) {
      expect(splitTransform({ transform: one(value) })).toEqual({ transform: one(value) });
    }
  });
});

describe('the stylesheet', () => {
  const css = (overrides: Record<string, AnimSpec>) =>
    animationCss(
      overrides,
      '',
      (id) => `#e${id}`,
      () => false
    );

  it('writes a preset once and an edited one for its element', () => {
    const edited = { ...DEFAULT_SPEC, keys: { opacity: [...one('.2'), ...one('1', 1)] } };

    const text = css({ 1: DEFAULT_SPEC, 2: DEFAULT_SPEC, 3: edited });

    expect(text.match(/@keyframes fadeIn\{/g)).toHaveLength(1);
    expect(text).toContain('@keyframes fadeIn-3 {\n  0% { opacity: .2; }');
    expect(text).toMatch(/#e3 \{\n {2}animation: fadeIn-3 600ms/);
  });

  it('writes keyframes that several elements share once', () => {
    const made = { ...DEFAULT_SPEC, preset: 'unfold', keys: { opacity: [...one('.2'), ...one('1', 1)] } };

    const other = { ...made, keys: { opacity: [...one('.4'), ...one('1', 1)] } };

    const text = css({ 1: made, 2: { ...made, delay: 90 }, 3: other });

    expect(text.match(/@keyframes [\w-]+/g)).toEqual(['@keyframes unfold-1', '@keyframes unfold-3']);
    expect(text).toMatch(/#e2 \{\n {2}animation: unfold-1 600ms [^,]*\([^)]*\) 90ms/);
  });

  it('plays several on one element, and none at all when they’re removed', () => {
    const loop = { ...DEFAULT_SPEC, preset: 'float', repeat: 'forever' as const };

    expect(css({ 1: { ...DEFAULT_SPEC, and: [loop] } })).toMatch(/animation: fadeIn [^,]*\([^)]*\)[^,]*, float /);
    expect(css({ 1: { ...DEFAULT_SPEC, preset: NONE } })).toBe('#e1 {\n  animation: none;\n}');
  });
});
