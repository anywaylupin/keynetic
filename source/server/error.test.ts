import { expect, it } from 'vitest';
import { inWords, StudioError } from './error.ts';

it('says what to do next', () => {
  const failed = (code: string) =>
    inWords(new Error(`page.goto: net::${code} at http://a.test/\nCall log:\n\u001b[2m  - navigating\u001b[22m`));

  expect(inWords(new StudioError('Give one.'))).toBe('Give one.');
  expect(failed('ERR_NAME_NOT_RESOLVED')).toMatch(/http:\/\/a\.test\/ .+online/);
  expect(failed('ERR_CONNECTION_REFUSED')).toMatch(/http:\/\/a\.test\/.+start it first/);
  expect(failed('ERR_CERT_DATE_INVALID')).toBe('Failed: page.goto: net::ERR_CERT_DATE_INVALID at http://a.test/');
});
