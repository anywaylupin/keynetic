import { expect, it } from 'vitest';
import { alike, checked, moving, overview } from './brief.ts';
import { moods, type Part } from './motion.ts';

it('says once what a page animates many times', () => {
  const dots = Array.from({ length: 16 }, (_, i) => ({
    id: `${i}`,
    label: 'circle.dot',
    animation: `dot-loop-${i} 1.2s steps(1) ${i / 10}s infinite`
  }));

  const spin = { id: '20', label: 'i.icon', animation: 'spin 1s linear 0s infinite' };

  expect(moving([...dots, spin])).toEqual([
    '0 circle.dot and 15 more like it: dot-loop-0 1.2s steps(1) 0s infinite',
    '20 i.icon: spin 1s linear 0s infinite'
  ]);

  const kinds = Array.from({ length: 14 }, (_, i) => ({ ...spin, id: `${i}`, animation: `spin ${i}s linear` }));

  expect(moving(kinds)).toHaveLength(13);
  expect(moving(kinds).at(-1)).toMatch(/^2 more kinds/);
});

it('puts layers that got the same together', () => {
  expect(alike({ 1: { preset: 'pop' }, 2: { preset: 'fadeIn' }, 3: { preset: 'pop' } })).toEqual({
    '1 3': { preset: 'pop' },
    2: { preset: 'fadeIn' }
  });
});

it('describes a page in a line for each part, or for a row of them', () => {
  const part = (id: string, name: Part['part'], box: Part['box'], more: Partial<Part> = {}): Part => ({
    id,
    part: name,
    box,
    taken: [],
    moves: false,
    ...more
  });

  const parts = [
    part('1', 'headline', [40, 100, 600, 80], {
      words: 'Bread worth waking up for, every day of the week and on Sunday'
    }),
    part('2', 'drawing', [700, 90, 60, 60], { also: true }),
    part('3', 'card', [40, 900, 300, 200], { lower: true, words: 'Rye' }),
    part('4', 'card', [360, 902, 302, 200], { lower: true }),
    part('5', 'card', [40, 1200, 300, 200], { lower: true, moves: true })
  ];

  const says = overview(parts, moods(parts)).split('\n');

  expect(says).toEqual(
    expect.arrayContaining([
      '1 headline 600x80 at 40,100 "Bread worth waking up for, every day of the…"',
      '2 drawing 60x60 at 700,90',
      '3 4 2 cards in a row, each 300x200 at 40,900 "Rye"',
      '5 card 300x200 at 40,1200, moves already'
    ])
  );
  expect(says.find((l) => l.startsWith('quiet'))).toMatch(
    /^quiet: headline lift, all in by 600 ms; on scroll 2 card slideUp\. Pages people come to read/
  );
  expect(overview([], moods([]))).toContain('No main parts found');
});

it('says what the checks found, or that there was nothing', () => {
  expect(checked([])).toBe('The checks found nothing to fix.');
  expect(checked(['a', 'b'])).toBe('The checks found:\n- a\n- b');
});
