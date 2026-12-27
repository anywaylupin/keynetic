import { describe, expect, it } from 'vitest';
import { DEFAULT_SPEC, exportCss, normalizeUrl, scrollScript, waitingIn } from './engine.ts';

it('reads back what waits for scrolling from the script it wrote', () => {
  const script = scrollScript(['[data-studio-id="3"]', '[data-studio-id="12"]']);

  const page = (has?: string) =>
    ({ getElementById: (id: string) => (id === has ? { textContent: script } : null) }) as unknown as Document;

  expect(waitingIn(page('keynetic-scroll'))).toEqual(['3', '12']);
  expect(waitingIn(page())).toEqual([]);
});

it('exports rules that win over the page’s own, only where it has one', () => {
  const css = exportCss(
    { 1: DEFAULT_SPEC, 2: DEFAULT_SPEC },
    (id) => `#e${id}`,
    (id) => id === '2',
    'own-'
  );

  expect(css).toMatch(/#e1 \{\n {2}animation: own-fadeIn 600ms .+ both;\n\}/);
  expect(css).toMatch(/#e2 \{\n {2}animation: own-fadeIn 600ms .+ both !important;\n\}/);
  expect(css.match(/@keyframes own-fadeIn\{/g)).toHaveLength(1);
});

describe('normalizeUrl', () => {
  it('adds https to bare links and keeps full ones', () => {
    expect(normalizeUrl(' example.com/pricing ')).toBe('https://example.com/pricing');
    expect(normalizeUrl('http://example.com')).toBe('http://example.com/');
  });

  it('refuses things that are not public web addresses', () => {
    expect(normalizeUrl('')).toBeNull();
    expect(normalizeUrl('hello')).toBeNull();
    expect(normalizeUrl('javascript:alert(1)')).toBeNull();
    expect(normalizeUrl('ftp://example.com')).toBeNull();
  });
});
