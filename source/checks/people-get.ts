import { execFileSync } from 'node:child_process';
import { cp } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT } from '../build.ts';

/** What people get: every file that git has or would take. */
export const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
  cwd: fileURLToPath(ROOT),
  encoding: 'utf8'
})
  .split('\0')
  .filter(Boolean);

/** Puts all of that in a folder, as if it was cloned there. */
export async function copyTo(folder: string) {
  for (const path of files) await cp(new URL(path, ROOT), join(folder, path));
}
