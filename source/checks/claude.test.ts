import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { copyTo } from './people-get.ts';

const dir = mkdtempSync(join(tmpdir(), 'keynetic-claude-'));

/** Claude Code with nothing in it: no settings, no sign-in, no other plugin. */
const claude = (args: string) => {
  const { status, stdout, stderr } = spawnSync(`claude ${args}`, {
    cwd: dir,
    encoding: 'utf8',
    shell: true,
    env: {
      ...process.env,
      CLAUDE_CONFIG_DIR: join(dir, 'config'),
      HOME: join(dir, 'home'),
      USERPROFILE: join(dir, 'home')
    }
  });

  if (status) throw new Error(`claude ${args}\n${stdout}${stderr}`);
  return stdout;
};

// Left out on a computer without Claude Code.
describe.skipIf(spawnSync('claude --version', { shell: true }).status)('an empty Claude Code', () => {
  beforeAll(() => copyTo(join(dir, 'keynetic')));

  afterAll(() => rm(dir, { recursive: true, force: true, maxRetries: 5 }));

  it('accepts every file, the way its directory looks at them', () => {
    expect(claude('plugin validate ./keynetic --profile directory --strict')).toContain('Validation passed');
  });

  it('installs it, and has all of it', () => {
    claude('plugin marketplace add ./keynetic');
    claude('plugin install keynetic@keynetic');

    const has = claude('plugin details keynetic@keynetic');

    expect(has).toMatch(/Skills\D+6\b/);
    expect(has).toMatch(/Agents\D+1\b/);
    expect(has).toMatch(/MCP servers\D+1\b/);
  });
});
