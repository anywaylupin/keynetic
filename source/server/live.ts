/**
 * The changes on the real website, as a script that runs before the site's own on every load, so refreshing plays
 * them again. It puts in exactly the CSS and script that `export` gives.
 */
export const liveScript = (address: string, css: string, script: string, selectors: string[]) => {
  const hold = selectors.length ? `${selectors.join(', ')} { animation-play-state: paused !important }` : '';

  return `(() => {
  // Only this page: on the site's other pages the selectors would find other things.
  if (top !== self || location.href.split(/[?#]/)[0] !== ${JSON.stringify(address.split(/[?#]/)[0])}) return;

  const sheet = (css) => {
    const s = new CSSStyleSheet();

    s.replaceSync(css);
    return s;
  };

  const hold = sheet(${JSON.stringify(hold)});

  let begun = false;

  // Held on the first frame while the site is still putting itself together.
  const begin = () => {
    if (begun) return;
    begun = true;
    ${script}
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== hold);
  };

  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet(${JSON.stringify(css)}), hold];
  addEventListener('load', () => setTimeout(begin, 300));
  addEventListener('DOMContentLoaded', () => setTimeout(begin, 5000));
})();`;
};
