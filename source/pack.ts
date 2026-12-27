/**
 * What a release page has on it: keynetic.mcpb, which people open with Claude Desktop, and what the change log says
 * about this version. Both land in the root, and git leaves them out.
 *
 *   npm run pack
 */
import { execSync } from 'node:child_process';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import pack from '../package.json' with { type: 'json' };
import { ROOT } from './build.ts';
import listing from './listing.json' with { type: 'json' };
import { createServer } from './server/server.ts';

const client = new Client({ name: 'pack', version: '0' });

const [here, there] = InMemoryTransport.createLinkedPair();

await createServer().server.connect(there);
await client.connect(here);

const { tools } = await client.listTools();

const { name, version, description, author, homepage, license, keywords } = pack;

const manifest = {
  manifest_version: '0.3',
  name,
  display_name: listing.displayName,
  version,
  description,
  long_description: listing.description,
  author,
  repository: { type: 'git', url: pack.repository.url.replace('git+', '') },
  homepage,
  documentation: `${homepage.replace('#readme', '')}/blob/main/INSTALL.md`,
  support: pack.bugs,
  icon: 'icon.png',
  server: {
    type: 'node',
    entry_point: 'server/main.js',
    mcp_config: {
      command: 'node',
      // biome-ignore lint/suspicious/noTemplateCurlyInString: Claude Desktop fills these in
      args: ['${__dirname}/server/main.js'],
      // biome-ignore lint/suspicious/noTemplateCurlyInString: Claude Desktop fills these in
      env: { KEYNETIC_BROWSER: '${user_config.browser}' }
    }
  },
  user_config: {
    browser: {
      type: 'file',
      title: 'Browser',
      description: 'Another Chromium browser to use. Leave it empty for Chrome or Edge.',
      required: false,
      default: ''
    }
  },
  tools: tools.map((tool) => ({ name: tool.name, description: tool.title })),
  compatibility: { platforms: ['darwin', 'win32'], runtimes: { node: pack.engines.node } },
  keywords,
  license
};

const dir = await mkdtemp(join(tmpdir(), 'keynetic-mcpb-'));

for (const path of [...pack.files, 'LICENSE', 'package.json'])
  await cp(new URL(path, ROOT), join(dir, path), { recursive: true });
await cp(new URL('assets/icon.png', ROOT), join(dir, 'icon.png'));
await writeFile(join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2));
execSync(`npx --yes @anthropic-ai/mcpb@2.1.2 pack "${dir}" keynetic.mcpb`, {
  cwd: fileURLToPath(ROOT),
  stdio: 'inherit'
});
await rm(dir, { recursive: true, force: true, maxRetries: 5 });

const [, news] = (await readFile(new URL('CHANGELOG.md', ROOT), 'utf8')).split(`\n## ${version}`);

await writeFile(
  new URL('release-notes.md', ROOT),
  `${news.split('\n## ')[0].split('\n').slice(1).join('\n').trim()}\n`
);
