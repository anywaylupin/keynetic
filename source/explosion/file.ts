/**
 * The explosion as one file for other websites. It works by itself for every script tag that says what explodes:
 *
 *   <script type="module" src="explosion.js" data-explode="#hero" data-picture="hero.webp" data-inside="#more"></script>
 *
 * or from a script: import { explode } from './explosion.js'.
 */

import { HOLD } from './burst.ts';
import { explode } from './explode.ts';
import { share } from './maths.ts';

export { explode };

const find = (selector?: string) => (selector ? document.querySelector<HTMLElement>(selector) : null);

for (const { dataset } of document.querySelectorAll<HTMLScriptElement>('script[data-explode]')) {
  const element = find(dataset.explode);

  if (!element) {
    console.warn(`Nothing on this page is ${dataset.explode}, so nothing explodes.`);
    continue;
  }

  const boom = explode(element, { ...dataset, inside: find(dataset.inside) });

  const track = find(dataset.track);

  if (track) {
    /** Scrolling through a tall part of the page, with the element standing still in it, runs through all of it. */
    const follow = () => {
      const { top, height } = track.getBoundingClientRect();

      const at = 2 * share(-top, 0, height - innerHeight);

      boom.seek(Math.floor(at) + share(at - Math.floor(at), HOLD, 1 - HOLD));
    };

    addEventListener('scroll', follow, { passive: true });
    addEventListener('resize', follow);
    follow();
    continue;
  }

  const trigger = find(dataset.trigger) ?? element;

  // Whoever has no mouse has to get there too.
  if (!trigger.matches('a[href], button, summary, [tabindex]') && !trigger.querySelector('a[href], button, input')) {
    trigger.tabIndex = 0;
    trigger.setAttribute('role', 'button');
    trigger.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      void boom.open();
    });
  }
  trigger.addEventListener('click', (e) => {
    // Links and buttons inside of it still do what they're for.
    if (
      (e.target as Element).closest('a[href], button, input, select, textarea, summary') !== null &&
      e.target !== trigger &&
      !trigger.matches('a, button, summary')
    )
      return;
    e.preventDefault();
    void boom.open();
  });
}
