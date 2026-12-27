import { describe, expect, it } from 'vitest';
import { DEFAULT_SPEC, NONE } from './engine.ts';
import { overrideCss, resolveUrl } from './standalone.ts';

describe('resolveUrl', () => {
  it('resolves relative links against the page', () => {
    expect(resolveUrl('img/a.png', 'https://site.test/blog/post.html')).toBe('https://site.test/blog/img/a.png');
    expect(resolveUrl('/app.css', 'https://site.test/blog/')).toBe('https://site.test/app.css');
  });

  it('leaves data, blob and fragment links alone', () => {
    expect(resolveUrl('data:image/png;base64,AAAA', null)).toBeNull();
    expect(resolveUrl('#logo', 'https://site.test/')).toBeNull();
    expect(resolveUrl('blob:https://site.test/x', null)).toBeNull();
  });

  it('gives up on relative links with nothing to resolve them against', () => {
    expect(resolveUrl('img/a.png', null)).toBeNull();
  });
});

describe('overrideCss', () => {
  it('is empty without overrides', () => {
    expect(overrideCss({})).toBe('');
  });

  it('targets the tagged element and ships its keyframes', () => {
    const css = overrideCss({ '3': { ...DEFAULT_SPEC, preset: 'pop', duration: 400 } });

    expect(css).toContain('@keyframes keynetic-pop{');
    expect(css).toMatch(/\[data-studio-id="3"\] \{\s+animation: keynetic-pop 400ms/);
    expect(css).toContain('!important');
  });

  it('puts everything in place at once for visitors who ask for less motion', () => {
    const css = overrideCss({
      '3': DEFAULT_SPEC,
      '5': { ...DEFAULT_SPEC, repeat: 'forever' },
      '7': { ...DEFAULT_SPEC, preset: NONE }
    });

    const [, calm] = css.split('@media (prefers-reduced-motion: reduce)');

    expect(calm).toContain('[data-studio-id="3"],\n  [data-studio-id="5"] {');
    expect(calm).toContain('animation-duration: 0.01ms !important');
    expect(calm).toContain('animation-iteration-count: 1 !important');
    // It has nothing to calm down.
    expect(calm).not.toContain('"7"');
    expect(overrideCss({ '7': { ...DEFAULT_SPEC, preset: NONE } })).not.toContain('@media');
  });
});
