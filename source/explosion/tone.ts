/** Turns the orange of everything that glows into another colour, as bright as it was. */

/** Rows from red, green and blue to how bright it is and which colour, and back. */
const IN = [
  [0.299, 0.587, 0.114],
  [0.5959, -0.2746, -0.3213],
  [0.2115, -0.5227, 0.3112]
];

const OUT = [
  [1, 0.956, 0.619],
  [1, -0.272, -0.647],
  [1, -1.106, 1.703]
];

/** What the fire is like by itself. */
const ORANGE = '#ff9a29';

const times = (rows: number[][], v: number[]) => rows.map((r) => r.reduce((sum, n, i) => sum + n * v[i], 0));

/** #rrggbb, as 0 to 1 each. */
export const rgb = (hex: string): [number, number, number] => {
  const n = /^#[\da-f]{6}$/i.test(hex) ? Number.parseInt(hex.slice(1), 16) : Number.NaN;

  if (Number.isNaN(n)) throw new Error(`A colour has to be written as #rrggbb, not ${hex}.`);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/** What `fire()` does to a colour, as its columns. */
export function turnTo(hex: string) {
  const [[, a, b], [, c, d]] = [times(IN, rgb(ORANGE)), times(IN, rgb(hex))];

  const long = a * a + b * b;

  // How far around, and how much more or less colourful.
  const [along, across] = [(a * c + b * d) / long, (a * d - b * c) / long];

  const calm = Math.min(1, 1.25 / Math.max(Math.hypot(along, across), 0.001));

  return [0, 1, 2].map((i) => {
    const [y, u, v] = IN.map((row) => row[i]);

    return times(OUT, [y, calm * (along * u - across * v), calm * (across * u + along * v)]);
  });
}

/** `fire()` for the shaders. */
export const tone = (hex?: string) =>
  hex
    ? `vec3 fire(vec3 c) { return max(mat3(${turnTo(hex)
        .flat()
        .map((n) => n.toFixed(4))
        .join()}) * c, 0.); }`
    : '#define fire(c) (c)';
