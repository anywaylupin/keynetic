/**
 * Builds what people get from this folder: ../server, which needs nothing installed, the explosion's file in its skill,
 * and the files by which each tool knows the plugin. Never change those by hand, `npm test` compares them with this.
 *
 *   npm run build
 */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type BuildOptions, build } from 'esbuild';
import { manifests } from './manifests.ts';
import { AGENT_BUILD } from './server/browser.ts';
import { buildPanel } from './server/panel/build.ts';

/** The repository. */
export const ROOT = new URL('../', import.meta.url);

/** The folders that have nothing else in them. */
export const BUILT = ['server', 'agents'];

const PACKAGES = new URL('node_modules/', import.meta.url);

/** Of the package that drives Chrome, what we need: its files as they are. The rest is for testing and for recording. */
const CHROME = [
  'LICENSE',
  'NOTICE',
  'ThirdPartyNotices.txt',
  'browsers.json',
  'index.js',
  'index.mjs',
  'package.json',
  'lib/bootstrap.js',
  'lib/coreBundle.js',
  'lib/package.js',
  'lib/serverRegistry.js',
  'lib/serverRegistry.js.LICENSE',
  'lib/utilsBundle.js',
  'lib/utilsBundle.js.LICENSE'
];

/** What the server imports as a file next to it. */
const BESIDE: Record<string, string> = {
  './libraries.ts': './libraries.js',
  'playwright-core': './playwright-core/index.mjs'
};

const MADE = 'Built from ../source. Change it there, then run `npm run build`.';

const SERVER: BuildOptions = {
  platform: 'node',
  format: 'esm',
  target: 'node20',
  external: ['esbuild'],
  plugins: [
    {
      name: 'beside',
      setup: ({ onResolve }) =>
        onResolve({ filter: /^(\.\/libraries\.ts|playwright-core)$/ }, ({ path, kind }) =>
          kind === 'entry-point' ? undefined : { path: BESIDE[path], external: true }
        )
    }
  ]
};

async function bundle(from: string, options: BuildOptions) {
  const { outputFiles, metafile } = await build({
    ...options,
    bundle: true,
    write: false,
    metafile: true,
    logLevel: 'warning',
    // Its comments name each file from here, on every computer the same.
    absWorkingDir: fileURLToPath(new URL('.', import.meta.url)),
    entryPoints: [from]
  });

  return { data: Buffer.from(outputFiles[0].contents), inputs: Object.keys(metafile.inputs) };
}

/** The licences of the packages that these files come from. */
async function licences(files: string[]) {
  const names = new Set(files.flatMap((f) => /node_modules\/((?:@[^/]+\/)?[^/]+)\//.exec(f)?.[1] ?? []));

  const texts = [...names].sort().map(async (name) => {
    const { version, license } = JSON.parse(await readFile(new URL(`${name}/package.json`, PACKAGES), 'utf8'));

    const text = await readFile(new URL(`${name}/LICENSE`, PACKAGES), 'utf8');

    return `${name} ${version}, ${license}\n\n${text.replaceAll('\r', '').trim()}\n`;
  });

  return `libraries.js has these packages in it.\n\n${(await Promise.all(texts)).join(`\n${'-'.repeat(80)}\n\n`)}`;
}

/** Everything that's built: each file's path in the repository, and what's in it. */
export async function built() {
  const [main, libraries, agent, explosion, panel] = await Promise.all([
    bundle('./server/main.ts', { ...SERVER, banner: { js: `// ${MADE}` } }),
    bundle('./server/libraries.ts', {
      ...SERVER,
      banner: {
        // Some of them are written for require().
        js: `// The MCP SDK and Zod, as they are on npm: licenses.txt. ${MADE}\nimport { createRequire } from 'node:module';\nconst require = createRequire(import.meta.url);`
      }
    }),
    bundle('./server/page/agent.ts', { ...AGENT_BUILD, banner: { js: `// What runs in the page. ${MADE}` } }),
    bundle('./explosion/file.ts', {
      format: 'esm',
      target: 'es2022',
      banner: {
        js: `/* The paper explosion, made with Keynetic. MIT, (c) 2026 Lupin, https://github.com/anywaylupin/keynetic
   Noise after Inigo Quilez, (c) 2013, and Dave Hoskins, (c) 2014, random numbers after PCG, (c) 2014 Melissa O'Neill,
   all MIT. */`
      }
    }),
    buildPanel()
  ]);

  return new Map<string, Buffer>([
    ['server/main.js', main.data],
    ['server/agent.js', agent.data],
    [
      'server/panel.html',
      Buffer.from(panel.replace('<!doctype html>', `<!doctype html>\n<!-- What chats show. ${MADE} -->`))
    ],
    ['server/libraries.js', libraries.data],
    ['server/licenses.txt', Buffer.from(await licences(libraries.inputs))],
    ...(await Promise.all(
      CHROME.map(
        async (path) =>
          [`server/playwright-core/${path}`, await readFile(new URL(`playwright-core/${path}`, PACKAGES))] as const
      )
    )),
    ['skills/keynetic-explosion/assets/explosion.js', explosion.data],
    ...(await manifests()).map(([path, text]) => [path, Buffer.from(text)] as const)
  ]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = await built();

  for (const folder of BUILT) await rm(new URL(`${folder}/`, ROOT), { recursive: true, force: true });
  for (const [path, data] of files) {
    const to = new URL(path, ROOT);

    await mkdir(dirname(fileURLToPath(to)), { recursive: true });
    await writeFile(to, data);
  }
  console.log(`Built ${files.size} files.`);
}
