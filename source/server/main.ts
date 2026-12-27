#!/usr/bin/env node
/** Keynetic's MCP server. Apps start it and talk to it over stdin and stdout, so anything else goes to stderr. */
import { StdioServerTransport } from './libraries.ts';
import { createServer } from './server.ts';

if (Number.parseInt(process.versions.node, 10) < 20) {
  console.error(`Keynetic needs Node 20 or newer, and this is ${process.versions.node}: https://nodejs.org`);
  process.exit(1);
}

// Somebody typed it, where an app should have started it.
if (process.stdin.isTTY) {
  console.log(`Keynetic is for your coding agent, which starts it by itself. To add it:

  Claude Code     claude plugin marketplace add anywaylupin/keynetic
                  claude plugin install keynetic@keynetic
  Codex           codex mcp add keynetic -- npx -y keynetic
  Any other app   command npx, arguments -y keynetic

All the ways: https://github.com/anywaylupin/keynetic/blob/main/INSTALL.md`);
  process.exit(0);
}

const { server, studio } = createServer();

const shutdown = async () => {
  await studio.close();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
process.stdin.on('close', shutdown);

await server.connect(new StdioServerTransport());
console.error('keynetic MCP server ready on stdio');
