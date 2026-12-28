/**
 * Draws the explosion, the black universe it opens and the vacuum that takes it all back, on a canvas over the page's
 * own one. Where the pieces are and when what happens comes from `burst.ts`, how it looks from `shaders.ts`.
 */
import { crackAt, during, FIELDS, holeAt, type Moment, ORIGIN, type Shard, shakeAt, TIMES } from './burst.ts';
import { lerp, type Place, type Size, share, smooth } from './maths.ts';
import { CLOTH, DUST, FULL, GRAINS, GROUND, HALO, HAZE, LIGHT, PIECES, SPARKS, SQUARES } from './shaders.ts';
import { tone } from './tone.ts';

/** The clouds are soft, so they're drawn this much smaller. */
const SMALL = 4;

/** Texels a piece's shape takes: what it is, up to 12 edges and as many corners. */
const SHAPE = 25;

/** The back of the paper: red, green and blue, 0 to 255. */
export const PAPER = [237, 230, 214] as const;

/** Everything that stays the same until the window changes. Places and sizes are in px of the window. */
export interface Setting extends Size {
  dpr: number;
  /** How many px of the window one dot of the fire is. With 1 it's sharp, and with 4 it takes next to nothing. */
  soft?: number;
  /** The middle of the universe, and how much room there is around it. */
  star: Place & { size: number };
  /** The frame that breaks: its middle, its size, how round its corners are, and how much of a shadow it has. */
  hub: Place;
  frame: Size;
  round?: number;
  shadow?: number;
  shards: Shard[];
  /** The colour of the black, 0 to 1 each. */
  night: [number, number, number];
}

type Source = [vertex: string, fragment: string];

/** Uniforms by their names, set while the program is in use. Whole numbers are the ones that are named in `ints`. */
function program(gl: WebGL2RenderingContext, [vertex, fragment]: Source, fire?: string) {
  const made = gl.createProgram();

  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment]
  ] as const) {
    const shader = gl.createShader(type);

    if (!shader) continue;
    gl.shaderSource(shader, `#version 300 es\nprecision highp float;\nprecision highp int;\n${tone(fire)}\n${source}`);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);

  const found = new Map<string, WebGLUniformLocation | null>();

  let checked = false;

  const asks = gl.getExtension('KHR_parallel_shader_compile');

  /** Whether the graphics card has it. Using it before that holds the page up until then. */
  const ready = () => checked || !asks || gl.getProgramParameter(made, asks.COMPLETION_STATUS_KHR) !== false;

  const use = (values: Record<string, number | number[] | { int: number }>) => {
    // Not before it's needed: asking waits for the compiler, which works in the background until then.
    if (!checked && !gl.getProgramParameter(made, gl.LINK_STATUS)) {
      const said = gl.getAttachedShaders(made)?.map((one) => gl.getShaderInfoLog(one));

      throw new Error(`The universe can't be drawn: ${[gl.getProgramInfoLog(made), said].join(' ')}`);
    }
    checked = true;
    gl.useProgram(made);
    for (const [name, value] of Object.entries(values)) {
      if (!found.has(name)) found.set(name, gl.getUniformLocation(made, name));

      const at = found.get(name) ?? null;

      if (typeof value === 'number') gl.uniform1f(at, value);
      else if (!Array.isArray(value)) gl.uniform1i(at, value.int);
      else if (value.length === 2) gl.uniform2fv(at, value);
      else if (value.length === 3) gl.uniform3fv(at, value);
      else gl.uniform4fv(at, value);
    }
  };

  return Object.assign(use, { ready });
}

const xy = ({ x, y }: Place) => [x, y];

/** How strong the vacuum pulls at the black: it gives way slowly, and then it's gone in no time. */
const pullAt = (life: number) => {
  const q = share(life, ...TIMES.towel);

  return 0.13 * smooth(share(q, 0, 0.5)) + 0.87 * q ** 3.4;
};

/** Something of its own that's drawn in the middle, over the dust and under the pieces. */
export interface Own {
  /** Whatever has to be drawn into a picture first. */
  before?(life: number): void;
  draw(set: Setting, life: number): void;
}

/**
 * Nothing where there's no WebGL for it, or only a slow one. `fire` is the colour of everything that glows, as #rrggbb,
 * when it isn't the usual orange.
 */
export function universe<T extends Own = Own>(
  canvas: HTMLCanvasElement,
  { own, fire }: { own?: (kit: Kit) => T; fire?: string } = {}
) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: true
  });

  if (!gl) return null;

  // Dark clouds would have steps in them with 8 bits.
  const fine = gl.getExtension('EXT_color_buffer_float') ?? gl.getExtension('EXT_color_buffer_half_float');

  const programs = (
    [
      [FULL, LIGHT],
      [FULL, HAZE],
      [FULL, CLOTH],
      ...[DUST, GROUND, PIECES, GRAINS, SPARKS, HALO].map((s) => [s.vertex, s.fragment])
    ] as Source[]
  ).map((source) => program(gl, source, fire));

  const [light, haze, cloth, dust, ground, pieces, grains, sparks, halo] = programs;

  /** One per unit, so none of them has to be bound again. */
  let units = 0;

  const texture = (smoothly: number, wrap: number = gl.CLAMP_TO_EDGE): Texture => {
    const unit = units++;

    const made = gl.createTexture();

    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, smoothly);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, smoothly);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);

    let buffer: WebGLFramebuffer | undefined;

    return {
      unit,
      /** For drawing into it. */
      target() {
        if (!buffer) {
          buffer = gl.createFramebuffer();
          gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, made, 0);
        }
        return buffer;
      },
      picture(image: TexImageSource) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      }
    };
  };

  const [unlit, clouds] = [texture(gl.LINEAR), texture(gl.LINEAR, gl.MIRRORED_REPEAT)];

  const [page, shapes, turns] = [texture(gl.LINEAR), texture(gl.NEAREST), texture(gl.NEAREST)];

  const behind = texture(gl.LINEAR);

  gl.activeTexture(gl.TEXTURE0 + behind.unit);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([...PAPER, 255]));

  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let set: Setting | undefined;

  /** Half of the window's diagonal, and the sizes of the fire's picture and the clouds'. */
  let [reach, sharp, small] = [1, [1, 1], [1, 1]];

  let dimmed = false;

  const fill = (count = 1, vertices = 4) => gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, vertices, count);

  /** Draws all over a picture of this size. */
  const into = (picture: Texture, draw: () => void, [across, down]: number[]) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, picture.target());
    gl.viewport(0, 0, across, down);
    gl.disable(gl.BLEND);
    draw();
    fill(1, 3);
    gl.enable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };

  const kit: Kit = { gl, program: (source: Source) => program(gl, source), texture, into, fill, xy };

  const mine = own?.(kit) ?? ({ draw() {} } as Own as T);

  return {
    own: mine,

    /** Once it can be drawn without holding the page up. What's drawn in the middle has to ask for its own. */
    async ready() {
      while (!programs.every((one) => one.ready())) await new Promise(requestAnimationFrame);
    },

    arrange(next: Setting) {
      const { w, h, dpr, soft = 1, shards } = next;

      set = next;
      reach = Math.hypot(w, h) / 2;
      sharp = [Math.ceil(w / soft), Math.ceil(h / soft)];
      small = [Math.ceil(w / SMALL), Math.ceil(h / SMALL)];
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      for (const [{ unit }, [across, down]] of [
        [unlit, sharp],
        [clouds, small]
      ] as const) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          fine ? gl.RGBA16F : gl.RGBA8,
          across,
          down,
          0,
          gl.RGBA,
          fine ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
          null
        );
      }
      into(clouds, () => haze({ step_: SMALL, mid: xy(next.star), reach }), small);
      dimmed = false;

      const edges = new Float32Array(shards.length * SHAPE * 4);

      for (const [i, { corners, home, size, shows }] of shards.entries()) {
        const row = i * SHAPE * 4;

        edges.set([home.x, home.y, size, corners.length], row);
        for (const [k, a] of corners.entries()) {
          const b = corners[(k + 1) % corners.length];

          const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;

          const [nx, ny] = [(b[1] - a[1]) / long, (a[0] - b[0]) / long];

          // 2 for the page's own edges, 1 for where it tears.
          const outer =
            [a, b].every(
              ([x]) =>
                Math.abs(Math.abs(x + home.x) - next.frame.w / 2) < 0.01 &&
                x * a[0] >= 0 &&
                Math.abs(a[0] - b[0]) < 0.01
            ) ||
            [a, b].every(
              ([, y]) => Math.abs(Math.abs(y + home.y) - next.frame.h / 2) < 0.01 && Math.abs(a[1] - b[1]) < 0.01
            );

          edges.set([nx, ny, nx * a[0] + ny * a[1], outer ? 2 : 1], row + 4 * (1 + k));
          edges.set([...a, shows ? 1 : 0], row + 4 * (13 + k));
        }
      }
      gl.activeTexture(gl.TEXTURE0 + shapes.unit);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, SHAPE, shards.length, 0, gl.RGBA, gl.FLOAT, edges);
    },

    /** What's in the frame, and what's on its back, as large and seen through it. Without one it's plain paper. */
    page(image: TexImageSource, back?: TexImageSource) {
      page.picture(image);
      if (back) behind.picture(back);
    },

    draw({ life, clock, mouse, pulse, states }: Moment) {
      if (!set) return;

      const { w, h, dpr, hub, shards, night, round = 12, shadow = 1 } = set;

      const size = [w, h];

      const phone = w < 720;

      const from = { x: hub.x + ORIGIN.x * set.frame.w, y: hub.y + ORIGIN.y * set.frame.h };

      // It starts where the frame breaks, the star is in the middle of the stage, and the frame comes back to its place.
      const [there, back] = [during(life, [TIMES.blast, 0.62]), during(life, [1.2, 1.6])];

      const mid = {
        x: lerp(lerp(from.x, set.star.x, there), hub.x, back),
        y: lerp(lerp(from.y, set.star.y, there), hub.y, back)
      };

      const amp = during(life, [0.35, 0.42]) * (1 - during(life, [0.6, 0.94]));

      const flow = during(life, [1.1, 1.32]) * (1 - during(life, [1.68, 1.86]));

      if (amp || flow || !dimmed) {
        into(
          unlit,
          () =>
            light({
              step_: set?.soft ?? 1,
              mid: xy(mid),
              rad: reach * (0.12 + 0.29 * (1 - (1 - share(life, 0.36, 0.66)) ** 3)),
              amp,
              flow,
              // Faster and faster.
              run: 26 * share(life, 1.1, 1.86) ** 2.2,
              reach,
              t: 7.6 + 1.6 * life
            }),
          sharp
        );
        dimmed = !amp && !flow;
      }

      mine.before?.(life);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      // Its edge is uneven, so the farthest corners take a little longer.
      const open = 1.9 * smooth(share(life, 0.33, 0.58)) + smooth(share(life, 0.55, 0.75));

      if (open && life < TIMES.towel[1]) {
        cloth({
          light: { int: unlit.unit },
          haze: { int: clouds.unit },
          size,
          dpr,
          mid: xy(mid),
          star: xy(set.star),
          mouse: xy(mouse),
          reach,
          open,
          pull: pullAt(life),
          life,
          clock,
          glow: during(life, [0.6, 0.95]) * (1 - during(life, [1.05, 1.25])) * (0.85 + 0.3 * pulse),
          lit: 1 - during(life, [0.45, 0.6]),
          night
        });
        fill(1, 3);
      }

      const shake = shakeAt(life, clock, set.frame.w);

      const whole = life < 1 ? 1 - share(life, TIMES.blast, 0.42) : during(life, [1.83, 1.875]);

      if (whole) {
        ground({
          size,
          hub: xy(hub),
          frame: [set.frame.w, set.frame.h],
          shake: [shake.x, shake.y, shake.turn, shake.scale],
          origin: [ORIGIN.x * set.frame.w, ORIGIN.y * set.frame.h],
          // It's only seen where the paper is gone.
          hot: whole * (life < 1 ? share(life, 0.2, 0.21) : 1 - share(life, 1.92, 1.93)),
          shade: whole * shadow,
          round_: round
        });
        fill();
      }
      if (life > TIMES.blast && life < 1.87) {
        const [air, seeds, thrown] = phone ? [120, 90, 330] : [320, 240, 900];

        dust({
          size,
          from: xy(from),
          star: xy(set.star),
          hub: xy(hub),
          mouse: xy(mouse),
          life,
          clock,
          reach,
          blast: TIMES.blast,
          air: { int: air },
          seeds: { int: seeds }
        });
        fill(air + seeds + thrown);
      }

      mine.draw(set, life);

      gl.activeTexture(gl.TEXTURE0 + turns.unit);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, FIELDS / 4, shards.length, 0, gl.RGBA, gl.FLOAT, states);

      const at = {
        size,
        star: xy(mid),
        shape: { int: shapes.unit },
        state: { int: turns.unit },
        frame: [set.frame.w, set.frame.h],
        origin: [ORIGIN.x * set.frame.w, ORIGIN.y * set.frame.h],
        bulge: life < 1 ? share(life, 0.27, TIMES.blast) ** 2 : 0,
        clock
      };

      const hole = holeAt(life);

      const paper = life < 1 ? during(life, TIMES.paper) : 1 - during(life, [1.86, 1.925]);

      pieces({ ...at, page: { int: page.unit }, back: { int: behind.unit }, paper, hole, round_: round });
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6 * SQUARES ** 2, shards.length);
      if (life > TIMES.blast && life < 1.87) {
        const each = phone ? 70 : 130;

        grains({ ...at, each: { int: each } });
        fill(each * shards.length);
      }

      const flying = life < 1 ? during(life, [0.26, 0.31]) * (1 - during(life, [0.42, 0.5])) : 0;

      if (flying) {
        sparks({ size, at: xy(from), wide: Math.max(0.02, hole + 0.04) * set.frame.w, much: flying, clock });
        fill(phone ? 50 : 110);
      }

      const much = 0.6 * during(life, [0.31, 0.4]) * (1 - during(life, [0.42, 0.56]));

      if (much) {
        halo({ size, at: xy(from), half_: reach * lerp(0.2, 0.42, crackAt(Math.min(life, 1), 0.5)), much });
        fill();
      }
    }
  };
}

/** What something of its own is drawn with. */
export interface Kit {
  gl: WebGL2RenderingContext;
  program(source: Source): ReturnType<typeof program>;
  texture(smoothly: number, wrap?: number): Texture;
  /** Draws all over a picture, of the size given. */
  into(picture: Texture, draw: () => void, size: number[]): void;
  /** Draws squares, or a triangle over everything with 3 for the corners. */
  fill(count?: number, vertices?: number): void;
  xy(place: Place): number[];
}

interface Texture {
  unit: number;
  target(): WebGLFramebuffer;
  picture(image: TexImageSource): void;
}

export type Universe<T extends Own = Own> = NonNullable<ReturnType<typeof universe<T>>>;
