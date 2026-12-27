import { mkdtempSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { pairsOf, readFrames } from './frames.ts';
import { connect } from './test-client.ts';

const dir = mkdtempSync(join(tmpdir(), 'keynetic-frames-'));

const { studio, call, data, close } = await connect(join(dir, 'home'));

afterAll(async () => {
  await close();
  await rm(dir, { recursive: true, force: true });
});

it('reads keyframes as CSS writes them', () => {
  expect(readFrames('from { opacity: 0; translate: 0 24px } to { translate: 0 0 }')).toEqual({
    preset: 'custom',
    keys: {
      // The element's own opacity, whatever that is.
      opacity: [
        { at: 0, value: '0' },
        { at: 1, value: '' }
      ],
      translate: [
        { at: 0, value: '0 24px' },
        { at: 1, value: '0 0' }
      ]
    }
  });

  const { preset, keys } = readFrames(`@keyframes hinge {
    /* a hinge */
    0%, 50.5% { rotate: x 90deg; animation-timing-function: steps(2, end); }
    100% { rotate: x 0deg }
  }`);

  expect(preset).toBe('hinge');
  expect(keys.rotate).toEqual([
    { at: 0, value: 'x 90deg', easing: 'steps(2, end)' },
    { at: 0.505, value: 'x 90deg', easing: 'steps(2, end)' },
    { at: 1, value: 'x 0deg' }
  ]);
  expect(readFrames('@keyframes pop { to { scale: 2 } }').preset).toBe('custom');
});

it('says how to write them when they can’t be read', () => {
  for (const css of [
    '',
    'opacity: 0',
    '0% {}',
    '0 { opacity: 0 }',
    '140% { opacity: 0 }',
    'start { opacity: 0 }',
    '0% { opacity: 0 } } body { display: none }',
    '.a { color: red } @keyframes x { to { opacity: 0 } }'
  ])
    expect(() => readFrames(css), css).toThrow('Write keyframes as in CSS');
});

it('keeps out what loads files, ends the style, or isn’t a keyframe’s', () => {
  const pairs = (css: string) => pairsOf(readFrames(css).keys);

  expect(pairs('to { filter: blur(4px) }')).toEqual([['filter', 'blur(4px)']]);
  for (const css of [
    'to { background-image: url(https://a.test/x.png) }',
    'to { background-image: u\\72l(https://a.test/x.png) }',
    'to { background-image: IMAGE-SET("a.png" 1x) }',
    'to { --x: </style><script>alert(1)</script> }'
  ])
    expect(() => pairs(css), css).toThrow("can't load files");
  expect(() => pairs('to { animation-duration: 2s }')).toThrow("animation-duration doesn't belong");
});

describe('keyframes Claude writes', () => {
  it('play on the page and go into every export, once for all the elements that share them', async () => {
    const { pageId } = await data('open_page', {
      html: '<style>.card{opacity:.6;animation:x 9s}@keyframes x{to{rotate:9deg}}</style><div class="card">One</div><div class="card">Two</div>'
    });

    const set = await data('set_animation', {
      pageId,
      targets: ['.card'],
      keyframes:
        '@keyframes hinge { from { opacity: 0; translate: 0 40px; animation-timing-function: linear } 50% { translate: 0 -8px } }',
      duration: 1000
    });

    // Both cards got the same, so it's said once.
    expect(set['0 1']).toMatchObject({ preset: 'hinge', duration: 1000, animates: ['opacity', 'translate'] });

    const { page } = await studio.get(pageId);

    const at = async (ms: number) => {
      await data('get_timeline', { pageId });
      return page.evaluate((t) => {
        for (const a of document.getAnimations()) {
          a.pause();
          a.currentTime = t;
        }

        const { opacity, translate } = getComputedStyle(document.querySelector('.card') as Element);

        return [Number(opacity).toFixed(2), translate];
      }, ms);
    };

    expect(await at(0)).toEqual(['0.00', '0px 40px']);
    expect(await at(250)).toEqual(['0.15', '0px 16px']);
    // Back to how the page has it.
    expect(await at(1000)).toEqual(['0.60', '0px']);

    const { text } = await data('export', { pageId, format: 'css' });

    expect(text.match(/@keyframes [\w-]+/g)).toEqual(['@keyframes hinge-0']);
    expect((await data('export', { pageId, format: 'standalone' })).text).toContain('@keyframes keynetic-hinge-0');

    const state = await data('export', { pageId, format: 'state' });

    expect(await data('clear_animation', { pageId, all: true })).toEqual({ cleared: 2, left: 0 });
    expect(await data('apply_state', { pageId, state })).toEqual({ changed: 2 });
    expect(await data('export', { pageId, format: 'state' })).toEqual(state);

    // Only its timing stays when it gets a preset instead.
    await data('set_animation', { pageId, targets: ['.card'], preset: 'pop' });

    const { overrides } = await data('export', { pageId, format: 'state' });

    expect(overrides['0']).toMatchObject({ preset: 'pop', duration: 1000 });
    expect(overrides['0'].keys).toBeUndefined();
  });

  it('are checked, wherever they come from', async () => {
    const { pageId } = await data('open_page', { html: '<h1>Hello</h1>' });

    const says = async (name: string, args: Record<string, unknown>) => {
      const res = await call(name, { pageId, ...args });

      expect(res.isError).toBe(true);
      return res.content[0].text;
    };

    const set = (args: Record<string, unknown>) => says('set_animation', { targets: ['h1'], ...args });

    expect(await set({ keyframes: '0% { opacity: 0; translate: 20; colour: red }' })).toContain(
      "doesn't take translate: 20; colour: red"
    );
    expect(await set({ keyframes: 'to { scale: 2; animation-timing-function: bouncy }' })).toContain(
      'not a CSS easing'
    );
    expect(await set({ keyframes: 'to { scale: 2 }', preset: 'pop' })).toContain('not both');

    const spec = { preset: 'x', duration: 1, delay: 0, easing: 'ease', repeat: 'once', times: 1, direction: 'normal' };

    const state = (change: Record<string, unknown>) =>
      says('apply_state', { state: { overrides: { 0: { ...spec, ...change } } } });

    expect(await state({ duration: '1ms}</style><script>' })).toContain('overrides.0.duration');
    expect(await state({ easing: 'ease}</style>' })).toContain('not a CSS easing');
    expect(await state({ keys: { color: [{ at: 0, value: 'red}</style>' }] } })).toContain("can't load files or have");
    expect(await state({ keys: { '--a: 1 } * { color': [{ at: 0, value: 'red' }] } })).toContain("can't load files");
    expect(await state({})).toContain('No preset "x"');
    expect(await state({ preset: 'pop', and: [{ ...spec, keys: { colour: [{ at: 0, value: 'red' }] } }] })).toContain(
      'colour: red'
    );
  });
});
