import { expect, it } from 'vitest';
import { rgb, tone, turnTo } from './tone.ts';

const fire = (hex: string, c: number[]) =>
  [0, 1, 2].map((row) => turnTo(hex).reduce((sum, column, i) => sum + column[row] * c[i], 0));

it('leaves the orange as it is', () => {
  for (const c of [rgb('#ff9a29'), [0.4, 0.1, 0.05], [1, 1, 1]])
    for (const [i, v] of fire('#ff9a29', c).entries()) expect(v).toBeCloseTo(c[i], 1);
  expect(tone()).toBe('#define fire(c) (c)');
});

it('turns it into another colour, and white stays white', () => {
  const [r, , b] = fire('#2f6bff', rgb('#ff9a29'));

  expect(b).toBeGreaterThan(r + 0.4);
  for (const v of fire('#2f6bff', [1, 1, 1])) expect(v).toBeCloseTo(1, 1);
});

it.each(['red', '#fff', '', '#12345g'])('says what a colour has to look like, for %s', (hex) => {
  expect(() => rgb(hex)).toThrow('#rrggbb');
});
