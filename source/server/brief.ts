import type { Idea, Part } from './motion.ts';
import type { LayerRow, Studio } from './studio.ts';

/** What tools answer with, in few words: all of it stays with Claude for the rest of the chat. */

const MOST_KINDS = 12;

const MOST_LOWER = 12;

const MOST_WORDS = 48;

const short = (words: string) =>
  words.length > MOST_WORDS ? `${words.slice(0, MOST_WORDS).replace(/\s+\S*$/, '')}…` : words;

/** Things by what `key` says about them, in the order they first came. */
function grouped<T>(list: T[], key: (item: T) => string) {
  const groups = new Map<string, T[]>();

  for (const item of list) groups.set(key(item), [...(groups.get(key(item)) ?? []), item]);
  return [...groups];
}

/** What a page animates itself. Loops and staggers often number their names, so those count as one kind. */
export function moving(rows: Pick<LayerRow, 'id' | 'label' | 'animation'>[]) {
  const kinds = grouped(rows, ({ animation }) => {
    const [name, duration] = (animation ?? '').split(' ');

    return `${name.replace(/[-_]?\d+$/, '')} ${duration}`;
  });

  const lines = kinds
    .slice(0, MOST_KINDS)
    .map(
      ([, [{ id, label, animation }, ...more]]) =>
        `${id} ${label}${more.length ? ` and ${more.length} more like it` : ''}: ${animation}`
    );

  const left = kinds.length - lines.length;

  return left > 0 ? [...lines, `${left} more kinds. list_layers with animatedOnly has them.`] : lines;
}

/** Layers that got the same, as one entry. */
export const alike = (byLayer: Record<string, unknown>) =>
  Object.fromEntries(
    grouped(Object.entries(byLayer), ([, value]) => JSON.stringify(value)).map(([, list]) => [
      list.map(([id]) => id).join(' '),
      list[0][1]
    ])
  );

/** A line for each part, with one for a row of things that look alike. */
function lines(parts: Part[]) {
  const rows: Part[][] = [];

  for (const p of parts) {
    const [first] = rows.at(-1) ?? [];

    const same =
      first?.part === p.part &&
      first.moves === p.moves &&
      Math.abs(first.box[1] - p.box[1]) < 8 &&
      Math.abs(first.box[2] - p.box[2]) < p.box[2] * 0.06;

    if (same) rows.at(-1)?.push(p);
    else rows.push([p]);
  }

  return rows.map((row) => {
    const [{ part, box, moves, words }] = row;

    const [left, top, width, height] = box;

    return [
      row.map((p) => p.id).join(' '),
      row.length > 1 ? `${row.length} ${part}s in a row, each` : part,
      `${width}x${height} at ${left},${top}${moves ? ', moves already' : ''}`,
      words && `"${short(words)}"`
    ]
      .filter(Boolean)
      .join(' ');
  });
}

/** A set in one line: what each part does, when all of it is in, and what it's for. */
function setLine(name: string, { overrides, end, fits }: Idea, parts: Part[]) {
  const does = (scroll: boolean) =>
    grouped(
      Object.entries(overrides)
        .filter(([, { when }]) => (when === 'scroll') === scroll)
        .sort(([, a], [, b]) => a.delay - b.delay),
      ([id, { preset, and }]) =>
        `${parts.find((p) => p.id === id)?.part} ${preset}${and ? `, then ${and[0].preset} without end` : ''}`
    )
      .map(([what, list]) => (list.length > 1 ? `${list.length} ${what}` : what))
      .join(', ');

  const [now, later] = [does(false), does(true)];

  return `${name}: ${[now && `${now}, all in by ${end} ms`, later && `on scroll ${later}`].filter(Boolean).join('; ') || 'nothing is free to move'}. ${fits}`;
}

/** The page's main parts, and the sets that would move them. */
export function overview(parts: Part[], sets: Record<string, Idea>) {
  if (!parts.length) return 'No main parts found. list_layers says what stands at a point of the screen.';

  const block = (title: string, list: Part[]) => (list.length ? [title, ...lines(list)] : []);

  const lower = block(
    'Further down:',
    parts.filter((p) => p.lower)
  );

  return [
    ...block(
      'First screen (width x height at left,top in pixels):',
      parts.filter((p) => !p.lower && !p.also)
    ),
    ...block(
      'Also there, blue in the picture:',
      parts.filter((p) => p.also)
    ),
    ...lower.slice(0, MOST_LOWER + 1),
    ...(lower.length > MOST_LOWER + 1 ? [`and ${lower.length - MOST_LOWER - 1} more like these.`] : []),
    parts.every((p) => p.moves)
      ? 'The page already animates all of these itself. retime_animation can change how.'
      : 'Now decide what people come to this page for, and use make_moment. These ready sets are for when nothing about the page suggests a moment. They leave headings, menus and blue parts still, and words and buttons never fade:',
    ...Object.entries(sets).map(([name, set]) => setLine(name, set, parts))
  ].join('\n');
}

export const checked = (problems: string[]) =>
  problems.length ? `The checks found:\n- ${problems.join('\n- ')}` : 'The checks found nothing to fix.';

const some = (list: string[]) =>
  `${list.slice(0, 5).join('; ')}${list.length > 5 ? ` and ${list.length - 5} more` : ''}`;

/** What became of the changes in the website's own file. */
export function added({
  file,
  from,
  own,
  script,
  size,
  real,
  problems,
  also,
  madeUp
}: Awaited<ReturnType<Studio['addTo']>>) {
  const there = () => {
    if (!real) return 'The page was read behind a sign-in, so it could not be checked there.';
    if (real.picture)
      return [
        `Checked on the page itself, at desktop and phone size: ${real.missing.length + real.other.length ? 'most of it plays' : 'all of it plays'}. The picture is at ${size} size.`,
        real.missing.length && `Not found there: ${some(real.missing)}.`,
        real.other.length && `Something else plays there on: ${some(real.other)}.`
      ];
    if (own && !real.why)
      return "But the page doesn't play it. Its security policy (CSP) may not allow styles inside the page. Take this out with undo, and give one of the website's stylesheets as file.";
    return `It isn't on ${from} yet${real.why ? ` (${real.why})` : ''}. Build, start or publish the website the way that's usually done, then call this again to check it there.`;
  };

  return [
    `Added to ${file}, as one block between two comments that say keynetic. undo takes it out again.`,
    there(),
    (problems.length > 0 || !also.length) && checked(problems),
    also.length && `The checks found, only at ${size} size:\n- ${also.join('\n- ')}`,
    !own &&
      'Other pages use this file too, and the same selectors can find something else there. Look at those as well.',
    madeUp.length &&
      `A build tool made up these class names: ${some(madeUp)}. They change when the styles do, and then this stops. Give what has them an id in the website's source, open the page again, and add it once more.`,
    script &&
      `What starts on scroll needs this script in a file that every page loads. Without it, that plays when the page loads.\n${script}`
  ]
    .flat()
    .filter(Boolean)
    .join('\n');
}
