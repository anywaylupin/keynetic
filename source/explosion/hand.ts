/** The pieces can be pushed with the mouse while they float, and everything moves a little against it. */
import { FIELDS, type Nudge, type Shard } from './burst.ts';
import type { Place, Size } from './maths.ts';

/** A nudge, and how fast each part of it is going. */
interface Push extends Nudge {
  vx: number;
  vy: number;
  spin: Nudge['turn'];
  under: boolean;
}

const calmly = (): Push => ({ x: 0, y: 0, turn: [0, 0, 0], shine: 0, vx: 0, vy: 0, spin: [0, 0, 0], under: false });

/** Whether the pointer is on a piece, which can be turned in any way. */
function isOn({ corners }: Shard, states: Float32Array, at: number, p: Place) {
  const [x, y, scale, , ax, ay, , , bx, by, , burnt] = states.subarray(at, at + 12);

  const turned = (ax * by - ay * bx) * scale;

  // It's seen from its edge, or it's ash.
  if (Math.abs(turned) < 0.08 || burnt > 0.8) return false;

  const [dx, dy] = [p.x - x, p.y - y];

  const [u, v] = [(dx * by - dy * bx) / turned, (dy * ax - dx * ay) / turned];

  return corners.every(([cx, cy], i) => {
    const [ex, ey] = corners[(i + 1) % corners.length];

    return (ex - cx) * (v - cy) - (ey - cy) * (u - cx) >= 0;
  });
}

/** Where the pointer is, and how far it came since it was last asked, in px. */
export type Pointer = Place & { dx: number; dy: number };

/** Follows the pointer over these pieces, whose `states` are the ones that `place` writes. */
export function hand(shards: Shard[], states: Float32Array, { w, h }: Size) {
  const pushes = shards.map(calmly);

  /** From the middle of the window, -1 to 1. */
  const mouse = { x: 0, y: 0 };

  return {
    mouse,
    pushes,
    /** `rest` is where the pointer counts as when there's none, and `dt` is in seconds. */
    move(pointer: Pointer | undefined, rest: Place, life: number, dt: number) {
      const eager = 1 - Math.exp(-dt * 4);

      mouse.x += (((pointer?.x ?? rest.x) / w) * 2 - 1 - mouse.x) * eager;
      mouse.y += (((pointer?.y ?? rest.y) / h) * 2 - 1 - mouse.y) * eager;
      for (const [i, p] of pushes.entries()) {
        const under = !!pointer && life > 0.8 && life < 1.3 && isOn(shards[i], states, i * FIELDS, pointer);

        if (under && !p.under && pointer) {
          const [dx, dy] = [states[i * FIELDS] - pointer.x, states[i * FIELDS + 1] - pointer.y];

          const [x, y] = [dx * 1.6 + pointer.dx * 5, dy * 1.6 + pointer.dy * 5];

          const soft = Math.min(1, 150 / (Math.hypot(x, y) || 1));

          p.vx += x * soft;
          p.vy += y * soft;
          p.spin = [
            p.spin[0] - y * soft * 0.016,
            p.spin[1] + x * soft * 0.016,
            p.spin[2] + (dx * y - dy * x) * soft * 0.0002
          ];
        }
        p.under = under;
        p.shine += (Number(under) - p.shine) * (1 - Math.exp(-dt * (under ? 9 : 2.5)));
        p.vx += (-14 * p.x - 3.4 * p.vx) * dt;
        p.vy += (-14 * p.y - 3.4 * p.vy) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        for (const k of [0, 1, 2]) {
          p.spin[k] += (-9 * p.turn[k] - 2.6 * p.spin[k]) * dt;
          p.turn[k] += p.spin[k] * dt;
        }
      }
    }
  };
}
