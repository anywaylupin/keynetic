/**
 * The files by which each tool knows this plugin, and the reviewer. They all come from two sources: ../package.json has
 * the name, the version and the links, and listing.json what people see in a store.
 */
import { readFile } from 'node:fs/promises';
import pack from '../package.json' with { type: 'json' };
import listing from './listing.json' with { type: 'json' };

const { name, version, description, keywords, license, author, homepage } = pack;

const repository = pack.repository.url.replace(/^git\+|\.git$/g, '');

const page = (file: string) => `${repository}/blob/main/${file}`;

const about = { name, version, description, author, homepage, repository, license, keywords };

/** How to start the server, from where a tool says that the plugin is. */
const servers = (root: string) => ({ [name]: { command: 'node', args: [`${root}/server/main.js`] } });

const REVIEWER = `${name}-reviewer`;

/** The review, for tools that let somebody else do it. Some refuse the file when its head has a field they don't know. */
async function reviewers() {
  const skill = await readFile(new URL(`../skills/${name}-review/SKILL.md`, import.meta.url), 'utf8');

  const [, about, text] = /^---\nname: .+\n(description: .+)\n---\n(.+)$/s.exec(skill) ?? [];

  if (!text) throw new Error('The review skill needs a head with a name and a description, and nothing else.');

  const reviewer = (more = '') => `---\nname: ${REVIEWER}\n${about}\n${more}---\n${text}`;

  return {
    [`agents/${REVIEWER}.md`]: reviewer(),
    [`agents/claude/${REVIEWER}.md`]: reviewer('disallowedTools: Write, Edit, NotebookEdit\ncolor: orange\n')
  };
}

const json: Record<string, unknown> = {
  // Claude Code, Cowork and Claude's directory. The server is in here and not in an .mcp.json of its own: Claude Code
  // would start that one, without the plugin around it, for everybody who only opens this repository.
  '.claude-plugin/plugin.json': {
    ...about,
    displayName: listing.displayName,
    icon: './assets/icon.png',
    documentationUrl: page('INSTALL.md'),
    supportUrl: pack.bugs,
    privacyPolicyUrl: page('SECURITY.md'),
    agents: [`./agents/claude/${REVIEWER}.md`],
    // biome-ignore lint/suspicious/noTemplateCurlyInString: Claude Code fills it in
    mcpServers: servers('${CLAUDE_PLUGIN_ROOT}')
  },
  // The repository is its own marketplace.
  '.claude-plugin/marketplace.json': {
    name,
    owner: author,
    description,
    plugins: [{ name, source: './', description }]
  },

  // The open format: Codex, Copilot CLI, VS Code, Antigravity.
  'plugin.json': {
    $schema: 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json',
    ...about,
    extensions: {
      'com.openai': {
        interface: {
          displayName: listing.displayName,
          shortDescription: listing.subtitle,
          longDescription: listing.description,
          developerName: author.name,
          category: listing.category,
          websiteURL: homepage,
          supportURL: pack.bugs,
          privacyPolicyURL: page('SECURITY.md'),
          defaultPrompt: listing.prompts,
          brandColor: listing.color,
          brandColorDark: listing.colorDark,
          composerIcon: './assets/icon.png',
          logo: './assets/icon.png'
        }
      }
    }
  },
  'mcp.json': {
    $schema: 'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json',
    mcpServers: {
      // biome-ignore lint/suspicious/noTemplateCurlyInString: the tool fills it in
      [name]: { type: 'stdio', ...servers('${PLUGIN_ROOT}')[name] }
    }
  },
  '.agents/plugins/marketplace.json': {
    name,
    interface: { displayName: listing.displayName },
    plugins: [
      {
        name,
        source: { source: 'url', url: `${repository}.git`, ref: 'main' },
        policy: { installation: 'AVAILABLE', authentication: 'ON_INSTALL' },
        category: listing.category
      }
    ]
  },

  // Grok Build, which knows other names for the plugin's folder.
  '.cursor-plugin/plugin.json': {
    ...about,
    logo: 'assets/logo.svg',
    agents: `./agents/${REVIEWER}.md`,
    // biome-ignore lint/suspicious/noTemplateCurlyInString: Grok Build fills it in
    mcpServers: servers('${CURSOR_PLUGIN_ROOT}')
  },

  'gemini-extension.json': {
    name,
    version,
    description,
    // biome-ignore lint/suspicious/noTemplateCurlyInString: Gemini CLI fills it in
    mcpServers: servers('${extensionPath}')
  },

  // The MCP Registry. It says where the npm package is.
  'server.json': {
    $schema: 'https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json',
    name: pack.mcpName,
    title: listing.displayName,
    description,
    repository: { url: repository, source: 'github' },
    version,
    packages: [
      {
        registryType: 'npm',
        identifier: name,
        version,
        transport: { type: 'stdio' },
        environmentVariables: [
          {
            name: 'KEYNETIC_BROWSER',
            description: 'A Chromium browser to use instead of Chrome or Edge.',
            format: 'filepath'
          },
          { name: 'KEYNETIC_HOME', description: 'Where pages are kept. ~/.keynetic without it.', format: 'filepath' }
        ]
      }
    ]
  }
};

/** Each file's path in the repository, and what's in it. */
export const manifests = async (): Promise<[string, string][]> => [
  ...Object.entries(json).map(([path, value]): [string, string] => [path, `${JSON.stringify(value, null, 2)}\n`]),
  ...Object.entries(await reviewers())
];
