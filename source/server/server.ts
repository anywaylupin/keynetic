import { basename, dirname } from 'node:path';
import published from '../../package.json' with { type: 'json' };
import { EASINGS, PRESETS, SAMPLES } from '../engine/index.ts';
import { atAddress } from './address.ts';
import { added, alike, checked, moving, overview } from './brief.ts';
import { panelPage, withGraphics } from './browser.ts';
import { inWords, StudioError } from './error.ts';
import { film, told } from './film.ts';
import { GUIDES, readGuide } from './guides.ts';
import { McpServer, ResourceTemplate, z } from './libraries.ts';
import { loading, report } from './loading.ts';
import { RECIPES } from './motion.ts';
import { parseViewport, Studio, USUAL, writeOut } from './studio.ts';

/** Apps cut this off, some after about 2,000 characters, so what a tool can say itself is in its description. */
const INSTRUCTIONS = `Finds what should move on a website, shows it on the real page, and puts the CSS into the website's files. Targets are layer ids or CSS selectors. Times are milliseconds. Answers are short and pictures small to save tokens: ask for more only when you need it.
To recommend animations for a website: open_page -> suggest_animations (its parts, in a picture) -> make_moment, one thing made for this page, or a ready set with use -> look at the frames and what the checks found, and fix it once -> show_page, so the person can watch it on the real website, or show_panel, in the chat -> add_to_website, when they want it in the website's files on this computer, or export.
To change something: open_page (a url, a file or a website's folder on this computer, html or a sample) -> list_layers for ids -> set_animation (a preset, or keyframes you write) or retime_animation (the page's own keyframes, timed differently) -> preview -> export.
Pages stay on this computer with their changes: list_pages has the ones from earlier chats.
A website that needs a sign-in or turns away automated browsers: sign_in opens a window, the person signs in there themselves, then open_page with window. Never ask for a password or a code, and never type one.
To share a page with a link: make_artifact writes the files -> publish them with your tool that publishes files from disk -> give the person the link, which only they can open until they share it. as page is for what the person made or owns, as proposal for somebody else's website: ask whose it is.
For what a preset can't do: read_guide has the ways to build a homepage that scrolls like a timeline, a page that turns into the next one, the paper explosion and a fast first load. film shows any page moving, and check_loading says what makes it slow.`;

/** What a tool does to what's there. Apps go by it when they decide what to ask the person about first. */
const READS = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };

const CHANGES = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };

/** Something can be gone afterwards: changes, or a file it writes over. */
const REPLACES = { readOnlyHint: false, destructiveHint: true, openWorldHint: false };

const ON_THE_WEB = { openWorldHint: true };

type Part = { type: 'text'; text: string } | { type: 'image'; data: string; mimeType: string };

const text = (value: unknown): Part => ({
  type: 'text',
  text: typeof value === 'string' ? value : JSON.stringify(value)
});

const image = (picture: Buffer): Part => ({
  type: 'image',
  data: picture.toString('base64'),
  mimeType: picture[0] === 0xff ? 'image/jpeg' : 'image/png'
});

/** Expected problems (bad selector, unknown preset) go back to the model as tool errors it can fix. */
async function show(fn: () => Promise<Part[]>) {
  try {
    return { content: await fn() };
  } catch (e) {
    return {
      content: [text(inWords(e as Error))],
      isError: true
    };
  }
}

const run = <T>(fn: () => Promise<T>) => show(async () => [text(await fn())]);

const oneOf = <K extends string>(options: Record<K, unknown>) => z.enum(Object.keys(options) as [K, ...K[]]);

const colour = z.string().regex(/^#[0-9a-f]{6}$/i, 'Use #rrggbb.');

const pageId = z.string();

const targets = z.array(z.string()).min(1).describe('Layer ids, or CSS selectors (each match is targeted).');

/** Milliseconds, as the instructions and the tools that take them say. */
const ms = z.number().min(0).max(600_000);

const easing = z
  .string()
  .describe(
    `CSS timing function (cubic-bezier(...), steps(n), ease, linear) or one of: ${EASINGS.map((e) => e.label).join(', ')}.`
  );

const repeat = z.enum(['once', 'count', 'forever']).optional();

const times = z.number().int().min(1).max(100).optional();

const direction = z.enum(['normal', 'reverse', 'alternate']).optional();

const when = z.enum(['load', 'scroll']).optional();

const keyframes = z.string().max(20_000).optional();

/** The panel, by the names that MCP Apps has for these things. Apps that don't know them leave them out. */
const PANEL = { uri: 'ui://keynetic/panel.html', mimeType: 'text/html;profile=mcp-app' };

const APPS = 'io.modelcontextprotocol/ui';

/** A longer export would fill up the chat. */
const MOST_TEXT = 20_000;

export function createServer(studio = new Studio()) {
  const server = new McpServer(
    { name: 'keynetic', title: 'Keynetic', version: published.version },
    { instructions: INSTRUCTIONS, capabilities: { extensions: { [APPS]: {} } } }
  );

  server.registerTool(
    'open_page',
    {
      title: 'Open a page',
      annotations: { ...CHANGES, ...ON_THE_WEB },
      description:
        'Load an HTML page in a headless browser and number its elements as layers. Give exactly one of url, path, html, sample or window. Returns a pageId and what already animates; for a folder also its other pages, and files it asked for that are not there. The page and its changes stay on this computer, so the pageId still works after a restart, except for a page read from the window.',
      inputSchema: {
        url: z.string().url().optional().describe('http(s) URL of a page.'),
        path: z
          .string()
          .optional()
          .describe(
            'On this computer: an .html file, or the folder of a website (absolute, or relative to the server), which opens like it would on the web. In a project, give its folder: the website it was built to is opened.'
          ),
        page: z
          .string()
          .optional()
          .describe('Which page of the folder, e.g. "about.html" or "/pricing". Defaults to index.html.'),
        html: z.string().optional().describe('Full HTML markup.'),
        sample: z
          .enum(SAMPLES.map((s) => s.id) as [string, ...string[]])
          .optional()
          .describe(`Built-in sample: ${SAMPLES.map((s) => `${s.id} (${s.label})`).join(', ')}.`),
        window: z
          .boolean()
          .optional()
          .describe('Read the page that is in the window sign_in opened, as the person sees it now.'),
        viewport: z
          .string()
          .optional()
          .describe('Width x height, e.g. "1280x720". Defaults to the sample\'s, else 1280x720.')
      }
    },
    (input) =>
      run(async () => {
        const { animated, ...page } = await studio.open(input);

        return { ...page, animated: moving(animated) };
      })
  );

  server.registerTool(
    'list_pages',
    {
      title: 'List pages',
      annotations: READS,
      description:
        'Pages that are open, and the ones kept from before with their changes, the last one worked on first. Use a pageId from here to go on with one: it opens by itself. The newest 20 are kept.',
      inputSchema: {}
    },
    () => run(() => studio.list())
  );

  server.registerTool(
    'sign_in',
    {
      title: 'Open a window to sign in',
      annotations: { ...CHANGES, ...ON_THE_WEB },
      description:
        "Open a website in a window on the person's screen, for one that needs a sign-in or turns away automated browsers. Tell the person to sign in there themselves, go to the page they want animated, and say when it's ready. Then call open_page with window: true. Never ask for a password or a code. What that page shows, you'll see too. The window starts signed out, and forgets the sign-in when it closes.",
      inputSchema: { url: z.string().url().describe('http(s) URL of the page, or of its sign-in page.') }
    },
    ({ url }) =>
      run(async () => {
        await studio.signIn(url);
        return { opened: url, next: 'Wait until the person says the page is ready. Then open_page with window: true.' };
      })
  );

  server.registerTool(
    'show_page',
    {
      title: 'Show it on the real website',
      annotations: { ...CHANGES, ...ON_THE_WEB },
      description:
        "Open the real website in a window on the person's screen with your changes playing on it. Its own scripts run, so menus, sliders, videos and drawings work, and what waits for scrolling starts when they scroll to it. Refreshing plays it again. Nothing changes on the website itself. Returns a picture of the window, and which changes didn't find their element there.",
      inputSchema: { pageId }
    },
    ({ pageId: id }) =>
      show(async () => {
        const { picture, missing } = await studio.show(id);

        return [
          text({
            opened: (await studio.get(id)).from,
            missing,
            note: missing.length
              ? 'The website is not built the same way on every visit, so these did not find their element this time.'
              : undefined
          }),
          image(picture)
        ];
      })
  );

  server.registerTool(
    'show_panel',
    {
      title: 'Show it in the chat',
      annotations: READS,
      description:
        'Play the page in a panel in the chat, for apps that have those: a copy of it with your changes, a timeline to drag, and controls for how long, when and with which easing each part moves. What the person changes there is saved on the page, and export and add_to_website have it. Show it after a change they may want to adjust. For the real website with its scripts, use show_page.',
      inputSchema: { pageId },
      _meta: { ui: { resourceUri: PANEL.uri } }
    },
    ({ pageId: id }) =>
      run(async () => {
        await studio.get(id);
        return server.server.getClientCapabilities()?.extensions?.[APPS]
          ? 'The page plays in a panel in the chat. The person can change its timing there. Read it with list_layers before you change the same layers.'
          : 'This app may not show panels. If the person sees none, show_page opens the page in a window, and preview has pictures of it.';
      })
  );

  server.registerTool(
    'panel_page',
    {
      title: 'Load the panel',
      annotations: READS,
      description: 'Only for the panel itself, which gets its page from here. Use show_panel.',
      inputSchema: { pageId, piece: z.number().int().min(0) },
      _meta: { ui: { visibility: ['app'] } }
    },
    ({ pageId: id, piece }) => run(() => studio.piece(id, piece))
  );

  server.registerTool(
    'list_layers',
    {
      title: 'List layers',
      annotations: READS,
      description:
        'Find layers by query, or with at what stands at a point of the screen: from the top layer to what holds it, with boxes (left, top, width, height). Gives their id, label (tag, id and classes), animation and what was changed on them.',
      inputSchema: {
        pageId,
        query: z.string().optional().describe('Part of the label, e.g. "h2" or ".card".'),
        animatedOnly: z.boolean().optional(),
        at: z
          .array(z.number().min(0).max(1))
          .length(2)
          .optional()
          .describe('Shares of the screen, e.g. [0.5, 0.3]: halfway across and 30% down.'),
        scrollTo: z.string().optional().describe('With at: the layer the picture was scrolled to.'),
        limit: z.number().int().min(1).max(300).optional().describe('Default 60.')
      }
    },
    ({ pageId: id, at, scrollTo, limit = 60, ...opts }) =>
      run(async () => {
        if (at) return { layers: await studio.at(id, at, scrollTo) };

        const rows = await studio.layers(id, opts);

        return {
          layers: rows.slice(0, limit).map(({ id: layer, label, animation, override, retime }) => ({
            id: layer,
            label,
            animation: animation ?? undefined,
            override,
            retime
          })),
          more: rows.length > limit ? rows.length - limit : undefined
        };
      })
  );

  server.registerTool(
    'suggest_animations',
    {
      title: 'Suggest animations',
      annotations: CHANGES,
      description:
        'What this page is made of: its main parts with their ids, sizes and places, a picture with them marked, and three ready sets of animations (quiet, lively, playful) in a line each. Start here, before make_moment. With use, puts a set on the page in place of an earlier set or moment, and returns frames of it and what the checks found. What the page animates itself is left alone. Rules find the parts, so trust the picture over them.',
      inputSchema: {
        pageId,
        use: oneOf(RECIPES).optional().describe('Put this set on the page.')
      }
    },
    ({ pageId: id, use }) =>
      show(async () => {
        if (!use) {
          const { parts, sets, picture } = await studio.suggest(id);

          return [text(overview(parts, sets)), image(picture)];
        }

        const { layers, end, problems, picture } = await studio.use(id, use);

        return [
          text(
            `The ${use} set moves ${layers.length} parts, the first screen's all in by ${end} ms. ${checked(problems)}`
          ),
          image(picture)
        ];
      })
  );

  server.registerTool(
    'make_moment',
    {
      title: 'Make one moment',
      annotations: CHANGES,
      description:
        "Put one moment on the page: the single thing worth remembering, made for this page and no other. First decide what visitors come for. To be won over (a shop, a product, an event): up to a second in which the page's own pictures, shapes or words act out what it offers, like project tiles dealt out like cards, or an arrow that draws itself. To read or to get something done (docs, news, a public service): one small thing under 300 ms, or nothing. Leave the rest still, and keep the headline and main button readable from the start. Fading in every section is not a moment. It takes the place of an earlier moment or set; other changes stay. Returns frames of it and what the checks found.",
      inputSchema: {
        pageId,
        idea: z
          .string()
          .trim()
          .min(1)
          .max(300)
          .describe('What happens and why it fits this page, in one sentence for the person.'),
        steps: z
          .array(
            z.object({
              targets: targets.describe('In the order they go.'),
              preset: z.string().optional(),
              keyframes,
              duration: ms.optional(),
              delay: ms.optional(),
              stagger: ms.optional().describe('Between one target and the next.'),
              easing: z.string().optional(),
              repeat,
              times,
              direction,
              when
            })
          )
          .min(1)
          .max(12)
          .describe('Each as for set_animation, with keyframes of your own rather than a preset.')
      }
    },
    ({ pageId: id, idea, steps }) =>
      show(async () => {
        const { layers, end, problems, picture } = await studio.moment(id, idea, steps);

        return [text(`${layers.length} layers move, all in by ${end} ms. ${checked(problems)}`), image(picture)];
      })
  );

  server.registerTool(
    'set_animation',
    {
      title: 'Set an animation',
      annotations: CHANGES,
      description:
        'Give the targets an animation in place of what they had: a preset, or keyframes you write yourself. Times are milliseconds. Fields you leave out keep their current value (or the default: fadeIn, 600 ms, Ease out, once). Clears any retime on those targets.',
      inputSchema: {
        pageId,
        targets,
        preset: z.enum(Object.keys(PRESETS) as [string, ...string[]]).optional(),
        keyframes: keyframes.describe(
          'Your own, as in CSS: "0% { opacity: 0; translate: 0 24px } 60% { opacity: 1 } 100% { translate: 0 0 }", or a whole @keyframes block to give them a name. A property without a 0% or 100% starts or ends at the element\'s own value. easing goes between each two of them, unless one has its own animation-timing-function. Move with translate, rotate and scale: transform would replace the one the element has. No url().'
        ),
        duration: ms.optional(),
        delay: ms.optional(),
        easing: easing.optional(),
        repeat: repeat.describe('"count" plays `times` times.'),
        times,
        direction,
        when: when.describe(
          'load: with the page (the default). scroll: once the element scrolls into view, for anything below the first screen.'
        )
      }
    },
    ({ pageId: id, targets: t, ...spec }) => run(async () => alike(await studio.setAnimation(id, t, spec)))
  );

  server.registerTool(
    'retime_animation',
    {
      title: 'Retime existing animations',
      annotations: CHANGES,
      description:
        "Keep the targets' own keyframes and change only timing, in milliseconds. If an element has several animations, the value applies to all of them. Clears any other change on those targets.",
      inputSchema: {
        pageId,
        targets,
        duration: ms.optional(),
        delay: ms.optional(),
        easing: z.string().optional().describe('As for set_animation.'),
        iterations: z.union([z.number().min(0), z.literal('infinite')]).optional(),
        direction: z.enum(['normal', 'reverse', 'alternate', 'alternate-reverse']).optional()
      }
    },
    ({ pageId: id, targets: t, ...r }) => run(async () => alike(await studio.retime(id, t, r)))
  );

  server.registerTool(
    'clear_animation',
    {
      title: 'Clear changes',
      annotations: REPLACES,
      description: 'Remove overrides and retimes from the targets, or from every layer with all: true.',
      inputSchema: { pageId, targets: targets.optional(), all: z.boolean().optional() }
    },
    ({ pageId: id, targets: t, all }) =>
      run(async () => {
        if (!all && !t) throw new StudioError('Give targets, or all: true.');
        return studio.clear(id, all ? 'all' : (t as string[]));
      })
  );

  server.registerTool(
    'get_timeline',
    {
      title: 'Read the timeline',
      annotations: READS,
      description:
        'Every running animation as a track (layer id, label, delay, duration, iterations; Infinity means forever) and when the first pass of everything ends. Restarts playback.',
      inputSchema: { pageId }
    },
    ({ pageId: id }) =>
      run(async () => {
        const t = await studio.timeline(id);

        // JSON has no Infinity.
        return {
          ...t,
          tracks: t.tracks.map((x) => ({ ...x, iterations: Number.isFinite(x.iterations) ? x.iterations : 'infinite' }))
        };
      })
  );

  server.registerTool(
    'preview',
    {
      title: 'Preview frames',
      annotations: READS,
      description:
        'What shows at these milliseconds from the start, e.g. at: [0, 300, 800, 2000], on the screen or around one layer. Several times come in one small picture, a single one in full size. For what starts on scroll, the time counts from when it came into view.',
      inputSchema: {
        pageId,
        at: z.array(ms).min(1).max(8),
        layer: z.string().optional().describe('Layer id or selector to crop to.'),
        scrollTo: z.string().optional().describe('Layer id or selector to scroll to first.'),
        large: z.boolean().optional().describe('Each time in full size, for small details. Costs many times more.')
      }
    },
    ({ pageId: id, at, ...where }) => show(async () => (await studio.preview(id, at, where)).map(image))
  );

  server.registerTool(
    'export',
    {
      title: 'Export',
      annotations: { ...REPLACES, ...ON_THE_WEB },
      description:
        'css: keyframes and rules to paste into a stylesheet, each with a selector that finds only its element, and a script for the end of the page when something starts on scroll. standalone: the page with its assets and the changes packed into one HTML file. Both show everything at once to visitors who ask for less motion. state: JSON of the changes for apply_state. With path, writes the file; without, returns the text if it is short. Also says what the checks found.',
      inputSchema: {
        pageId,
        format: z.enum(['css', 'standalone', 'state']),
        path: z
          .string()
          .optional()
          .describe('File to write (absolute, or relative to the server). Folders are created.')
      }
    },
    ({ pageId: id, format, path }) =>
      run(async () => {
        const out = await studio.export(id, format);

        const { text, ...rest } = out;

        const long = text.length + (out.script?.length ?? 0);

        if (!path && long > MOST_TEXT)
          throw new StudioError(`That is ${long} characters, too many for an answer. Give a path to write it to.`);
        if (!path && format === 'state') return JSON.parse(text);

        const problems = format === 'state' ? [] : await studio.problems(id);

        return {
          ...(path ? { written: await writeOut(path, text), bytes: Buffer.byteLength(text), ...rest } : out),
          checks: problems.length ? problems : undefined
        };
      })
  );

  server.registerTool(
    'add_to_website',
    {
      title: 'Put it in the website',
      annotations: { ...REPLACES, ...ON_THE_WEB },
      description:
        "Write the changes into the website's own file on this computer, as one marked block, and check them there at desktop and phone size. Only when the person wants that. By default it's the HTML file the page was opened from, or for a built page the one in its project. After more changes call it again: it takes the place of this page's block. undo takes the block out, and the rest of the file stays as it is. Returns the file, what plays on the page itself, what the checks found, and frames at the other size.",
      inputSchema: {
        pageId,
        file: z
          .string()
          .optional()
          .describe(
            "For a page opened by its address: the project's folder, its HTML file with the </head>, or a stylesheet that every page loads, like app/globals.css (absolute, or relative to the server). Remembered from then on."
          ),
        undo: z.boolean().optional().describe('Take it out again. From another chat, open the page first.')
      }
    },
    ({ pageId: id, file, undo }) =>
      show(async () => {
        if (undo) return [text(`Taken out of ${await studio.takeOut(id, file)}. The rest of the file is as it was.`)];

        const done = await studio.addTo(id, file);

        return [text(added(done)), ...(done.real?.picture ? [image(done.real.picture)] : [])];
      })
  );

  server.registerTool(
    'read_guide',
    {
      title: 'Read a guide',
      annotations: READS,
      description: `How to build what a preset can't do, with code that's ready to use. Read it before you write such code. ${Object.entries(
        GUIDES
      )
        .map(([name, about]) => `${name}: ${about}`)
        .join('. ')}.`,
      inputSchema: { guide: oneOf(GUIDES), part: z.string().optional().describe('A reference that the guide names.') }
    },
    ({ guide, part }) => run(() => readGuide(guide, part))
  );

  const website = {
    url: z.string().url().optional(),
    path: z.string().optional().describe('An .html file or the folder of a website on this computer, in place of url.'),
    page: z.string().optional().describe('With a folder: which page.')
  };

  server.registerTool(
    'film',
    {
      title: 'Film a page',
      annotations: { ...CHANGES, ...ON_THE_WEB },
      description:
        "Film a real page, scripts and WebGL too, while it loads or while the steps happen: one picture of the 12 moments in which most happens, and what jumps, flashes, stutters or vanishes. For motion that preview can't show: clicks, scrolling, page changes. Don't click what buys, sends or deletes.",
      inputSchema: {
        ...website,
        viewport: z.string().optional().describe('Like 390x844 for a phone. 1280x720 by default.'),
        steps: z
          .array(
            z
              .object({
                click: z.string(),
                hover: z.string(),
                key: z.string().describe('Like Escape or Tab.'),
                scroll: z.number().min(-20).max(20).describe('How many screens.'),
                scrollTo: z.string(),
                wait: ms.describe('How long to film after it.')
              })
              .partial()
              .strict()
          )
          .max(20)
          .default([])
          .describe('In order, with CSS selectors. Without any, it films the page loading. 30 s at most.'),
        calm: z.boolean().optional().describe('As for people who ask for less motion.')
      }
    },
    ({ viewport, steps, calm, ...where }) =>
      show(async () => {
        const got = await atAddress(where, (url) =>
          withGraphics((browser) => film(browser, url, { viewport: parseViewport(viewport ?? USUAL), steps, calm }))
        );

        return [text(told(got)), image(got.picture)];
      })
  );

  server.registerTool(
    'check_loading',
    {
      title: 'Check how fast it loads',
      annotations: { ...READS, ...ON_THE_WEB },
      description:
        'Load a page like somebody with a slow phone: when something can be seen, when the main part is there, and what to fix first. Give it the built website, not a server for developing.',
      inputSchema: website
    },
    (where) =>
      show(async () => {
        const got = await loading(where);

        return [text(report(got)), ...(got.picture ? [image(got.picture)] : [])];
      })
  );

  server.registerTool(
    'add_explosion',
    {
      title: 'Add the paper explosion',
      annotations: { ...REPLACES, ...ON_THE_WEB },
      description:
        "Let one part of the person's own website burn like paper, burst into a black universe with a few words in it, and come back. Only when they want it: it's the loudest moment a page can have. Writes one marked block, the script and pictures of the part into the website's files, and films it. Call it again after the part changed. undo takes all of it out.",
      inputSchema: {
        pageId,
        target: z.string().optional().describe('The part, as a layer id or a CSS selector.'),
        title: z.string().max(80).optional().describe('In the universe, with text and link. Or give inside.'),
        text: z.string().max(200).optional(),
        link: z.object({ text: z.string().max(60), href: z.string().max(500) }).optional(),
        inside: z.string().optional().describe('An element of the page to put there, which can be hidden.'),
        trigger: z.string().optional().describe('What starts it when pressed. By default the part.'),
        track: z.string().optional().describe('Scrolling through this tall element runs it, in place of a press.'),
        night: colour.optional(),
        fire: colour.optional(),
        file: z.string().optional().describe('As in add_to_website.'),
        undo: z.boolean().optional()
      }
    },
    ({ pageId: id, target, file, undo, ...options }) =>
      show(async () => {
        if (undo) return [text(`Taken out of ${await studio.unexplode(id, file)}, with its files.`)];
        if (!target) throw new StudioError('Give target: the part that explodes.');

        const done = await studio.explode(id, target, options, file);

        const about = `Added to ${done.file}, with ${done.files.map((f) => basename(f)).join(', ')} in ${dirname(done.files[0])}. It needs an address: it does nothing in a page that's opened as a file by a double click.`;

        if (!done.seen)
          return [
            text(
              `${about}\nNot filmed, as this page was opened from somewhere else. Build or start the website, then film it.`
            )
          ];
        return [text(`${about}\n${told(done.seen)}`), image(done.seen.picture)];
      })
  );

  server.registerTool(
    'make_artifact',
    {
      title: 'Get a page ready to share',
      annotations: { ...CHANGES, ...ON_THE_WEB },
      description:
        "Write a page with your changes as the files of a Claude artifact, to share with a link. as page: the whole page, for what the person made or owns (their website, a local file, a sample). as proposal: a page about the animations, for somebody else's website. It says that it's a proposal, plays what moves from pictures, says when and why, and has the CSS to copy. This only writes files. Then publish them as one artifact with your tool that publishes files from disk: every file under its as, with the title. It's private to the person, who shares it from its page on claude.ai. After more changes, write to the same folder and publish to the same artifact.",
      inputSchema: {
        pageId,
        as: z.enum(['page', 'proposal']),
        folder: z
          .string()
          .describe('A new folder for the files, inside the working folder (absolute, or relative to the server).'),
        mine: z
          .boolean()
          .optional()
          .describe(
            "For as page with a website: the person told you that it's theirs, or that they may publish it. Ask, don't assume."
          ),
        title: z.string().trim().min(1).max(120).optional(),
        about: z
          .string()
          .trim()
          .max(600)
          .optional()
          .describe('Two to four plain sentences on what the page is and how it looks, for finding it again.'),
        by: z.string().trim().min(1).max(60).optional().describe('Who the proposal is from, if they want that on it.')
      }
    },
    ({ pageId: id, folder, ...input }) =>
      run(async () => {
        const made = await studio.artifact(id, folder, input);

        const problems = await studio.problems(id);

        return { ...made, checks: problems.length ? problems : undefined };
      })
  );

  server.registerTool(
    'apply_state',
    {
      title: 'Apply saved changes',
      annotations: REPLACES,
      description:
        'Reapply a state exported earlier (overrides and retimes by layer id) to the same page opened again. It takes the place of the changes the page has now.',
      inputSchema: {
        pageId,
        state: z.object({
          overrides: z.record(z.string(), z.any()).optional(),
          retimes: z.record(z.string(), z.any()).optional()
        })
      }
    },
    ({ pageId: id, state }) => run(() => studio.applyState(id, state))
  );

  server.registerTool(
    'close_page',
    {
      title: 'Close a page',
      annotations: REPLACES,
      description: 'Close a page and forget it and its changes, on this computer too.',
      inputSchema: { pageId }
    },
    ({ pageId: id }) =>
      run(async () => {
        await studio.closePage(id);
        return { closed: id, pages: await studio.list() };
      })
  );

  server.registerResource(
    'panel',
    PANEL.uri,
    { title: 'Panel', description: 'What show_panel shows in the chat.', mimeType: PANEL.mimeType },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: PANEL.mimeType,
          text: await panelPage(),
          // It loads nothing from anywhere.
          _meta: { ui: { csp: {}, prefersBorder: true } }
        }
      ]
    })
  );

  server.registerResource(
    'presets',
    'keynetic://presets',
    {
      title: 'Animation presets and easings',
      description: 'Preset keyframes and named easings.',
      mimeType: 'application/json'
    },
    (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'application/json',
          text: JSON.stringify({ presets: PRESETS, easings: EASINGS }, null, 2)
        }
      ]
    })
  );

  server.registerResource(
    'samples',
    'keynetic://samples',
    {
      title: 'Sample pages',
      description: 'The built-in sample pages open_page accepts.',
      mimeType: 'application/json'
    },
    (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'application/json',
          text: JSON.stringify(
            SAMPLES.map(({ id, label, hint, viewport }) => ({ id, label, hint, viewport })),
            null,
            2
          )
        }
      ]
    })
  );

  server.registerResource(
    'page-state',
    new ResourceTemplate('keynetic://pages/{pageId}/state', {
      list: async () => ({
        resources: (await studio.list()).map((p) => ({
          uri: `keynetic://pages/${p.pageId}/state`,
          name: `${p.pageId} (${p.from})`
        }))
      })
    }),
    { title: 'Page changes', description: 'Overrides and retimes on an open page.', mimeType: 'application/json' },
    async (uri, { pageId: id }) => ({
      contents: [
        { uri: uri.href, mimeType: 'application/json', text: JSON.stringify(await studio.state(String(id)), null, 2) }
      ]
    })
  );

  return { server, studio };
}
