import { CLEAR, covers } from '../checks.ts';
import type { Part } from '../motion.ts';
import { alone } from './look.ts';

const HEADING = 'h1,h2,h3,[role="heading"]';

const words = (el: Element) => ((el as HTMLElement).innerText ?? '').replace(/\s+/g, ' ').trim();

const css = (el: Element) => getComputedStyle(el);

const up = (el: Element): Element[] => (el.parentElement ? [el, ...up(el.parentElement)] : [el]);

const contains = (a: Element, b: Element) => a !== b && a.contains(b);

const DIALOG = 'dialog,[role="dialog"],[role="alertdialog"],[aria-modal="true"]';

/** Most of the page is in it, so it's the page itself, in a frame that scrolls. */
const holdsPage = (el: Element) => el.querySelectorAll('*').length > document.body.querySelectorAll('*').length / 2;

/** Cookie notices, chat bubbles and other things lying over the page. A bar along the top is part of it. */
function lyingOver(el: Element) {
  for (let e: Element | null = el; e && e !== document.body; e = e.parentElement) {
    if (e.matches(DIALOG)) return true;
    if (css(e).position !== 'fixed') continue;

    const r = e.getBoundingClientRect();

    if ((r.top > 60 || r.height > 200) && !holdsPage(e)) return true;
  }
  return false;
}

type Kept = Pick<Part, 'part' | 'nth' | 'lower' | 'also'> & { el: Element };

/** More would be too much to look through. */
const MOST_BELOW = 60;

const MOST_ALSO = 16;

/**
 * The parts that carry the page: what people read, press and look at on the first screen, and the headings, rows of
 * cards and pictures further down. Measured with every animation at its end and the page scrolled to its top.
 */
export function outline(): Part[] {
  const W = innerWidth;

  const H = innerHeight;

  const box = (el: Element) => el.getBoundingClientRect();

  const shown = (el: Element) => {
    const r = box(el);

    return (
      r.width > 12 &&
      r.height > 8 &&
      r.right > 8 &&
      r.left < W - 8 &&
      el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    );
  };

  /** Outside a frame that cuts it off, like the next slides of a slider. The page itself scrolls. */
  const cut = (el: Element) =>
    up(el)
      .slice(1, -2)
      .some((frame) => {
        const [a, b] = [box(el), box(frame)];

        const s = css(frame);

        return (
          (/hidden|clip/.test(s.overflowX) && (a.left >= b.right - 8 || a.right <= b.left + 8)) ||
          (/hidden|clip/.test(s.overflowY) && (a.top >= b.bottom - 8 || a.bottom <= b.top + 8))
        );
      });

  const first = (el: Element) => box(el).top < H * 0.92 && box(el).bottom > 0 && shown(el);

  const every = (selector: string) => [...document.body.querySelectorAll(selector)];

  const all = (selector: string) => every(selector).filter(first);

  const size = (el: Element) => Number.parseFloat(css(el).fontSize);

  const xywh = (el: Element) => [box(el).left, box(el).top, box(el).width, box(el).height];

  const across = (a: Element, b: Element) => box(a).left < box(b).right && box(b).left < box(a).right;

  const menu = all('header,nav,[role="banner"],[role="navigation"]').find((el) => {
    const r = box(el);

    return r.top < 160 && r.height < 200 && r.width > W / 2;
  });

  // Side menus and small ones too: nothing in them is the page's message.
  const inMenu = (el: Element) => !!el.closest('nav,[role="navigation"]') || (!!menu && menu.contains(el));

  const free = (el: Element) => !inMenu(el) && !lyingOver(el);

  /** Further down, and not in the footer. */
  const low = (el: Element) =>
    box(el).top >= H * 0.92 && shown(el) && !el.closest('footer,[role="contentinfo"]') && free(el);

  /** The blocks that hold text themselves, in reading order. */
  const textsOf = (list: Element[]) =>
    [
      ...new Set(
        list.flatMap((el) => {
          if (![...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim())) return [];

          let block: Element | null = el;

          while (block && css(block).display === 'inline') block = block.parentElement;
          return block && block !== document.body ? [block] : [];
        })
      )
    ].filter((el) => free(el) && !el.closest('[aria-hidden="true"]'));

  const texts = textsOf(all('*'));

  const biggest = (list: Element[]) =>
    list.filter((el) => words(el).length > 2).sort((a, b) => size(b) - size(a))[0] as Element | undefined;

  const whole = (el: Element) => box(el).bottom <= H;

  const headline =
    biggest(all(HEADING).filter((el) => free(el) && whole(el))) ??
    biggest(texts.filter((el) => size(el) >= 28 && whole(el)));

  // One at the bottom edge still counts: the first screen's button is often there.
  const buttons = every('a,button,[role="button"],input[type="submit"]')
    .filter((el) => shown(el) && box(el).bottom > 0 && box(el).top < H - 28)
    .filter((el) => {
      const r = box(el);

      const s = css(el);

      // Some are drawn behind the words, by a part of the button that isn't an element.
      const filled = [s, ...['::before', '::after'].map((part) => getComputedStyle(el, part))].some(
        (x) =>
          x.content !== 'none' &&
          (x.backgroundImage !== 'none' || !/^(transparent|rgba\(.*, 0\))$/.test(x.backgroundColor))
      );

      const says = words(el) || (el as HTMLInputElement).value || '';

      return (
        (filled || Number.parseFloat(s.borderTopWidth) > 0) &&
        r.height >= 28 &&
        r.height <= 96 &&
        r.width >= 56 &&
        r.width <= 440 &&
        says.length > 1 &&
        says.length < 40 &&
        free(el) &&
        (!headline || (Math.abs(r.top - box(headline).bottom) < 500 && r.top > box(headline).top))
      );
    })
    .slice(0, 2);

  const pressed = (el: Element) => buttons.some((b) => b.contains(el) || el.contains(b));

  const beside = headline ? texts.filter((el) => el !== headline && !headline.contains(el) && !pressed(el)) : [];

  const near = (low: Element, high: Element, gap: number) =>
    box(low).top >= box(high).bottom - 6 && box(low).top - box(high).bottom < gap;

  const kicker = headline
    ? beside.filter((el) => across(el, headline) && near(headline, el, 80) && size(el) < size(headline)).at(-1)
    : undefined;

  /** The text that goes on from a heading. */
  const under = (heading: Element, list: Element[]) =>
    biggest(list.filter((el) => across(el, heading) && near(el, heading, 260) && words(el).length > 24));

  const intro = headline && under(headline, beside);

  const message = [headline, intro, kicker, ...buttons].filter((el) => el !== undefined);

  const abreast = (a: Element, b: Element) => Math.abs(box(a).top - box(b).top) < 8;

  /** Rows of things that look alike: cards, products, pictures. The outer ones first. */
  const rows = (there: (el: Element) => boolean) =>
    every('*').flatMap((el) => {
      const kids = [...el.children].filter((k) => box(k).width >= 120 && box(k).height >= 80 && there(k) && !cut(k));

      const same = kids.filter(
        (k) => k.tagName === kids[0].tagName && Math.abs(box(k).width - box(kids[0]).width) < box(k).width * 0.06
      );

      // Slides lie on top of each other.
      const apart = new Set(same.filter((k) => abreast(k, same[0])).map((k) => Math.round(box(k).left / 20)));

      return apart.size > 2 && free(el) ? [same.slice(0, 8)] : [];
    });

  const cards = rows(first).find((row) => !row.some((k) => message.some((m) => k.contains(m)))) ?? [];

  const seen = (el: Element) => {
    const r = box(el);

    return Math.max(0, Math.min(r.right, W) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, H) - r.top);
  };

  const PICTURE = 'img,video,svg:not(svg svg),canvas,[style*="background-image"]';

  /** A picture moves with its frame, or it would slide around inside it. The frame can't hold any of the others. */
  const framed = (el: Element, others: Element[]): Element => {
    const frame = el.parentElement;

    if (!frame || frame === document.body || others.some((o) => frame.contains(o))) return el;

    const [a, b] = [box(el), box(frame)];

    return Math.abs(a.width - b.width) < 6 && Math.abs(a.height - b.height) < 6 ? framed(frame, others) : el;
  };

  const biggestPicture = all(PICTURE)
    .filter((el) => free(el) && seen(el) > W * H * 0.08 && !message.some((m) => el.contains(m)))
    .filter((el) => !cards.some((c) => c.contains(el) || el.contains(c)))
    .sort((a, b) => seen(b) - seen(a))[0] as Element | undefined;

  const picture = biggestPicture && framed(biggestPicture, message);

  const known = [...message, ...cards, menu, picture].filter((el) => el !== undefined);

  /** With a look of its own, like a window or a tile that isn't a picture. */
  const panel = (el: Element) => {
    const s = css(el);

    const share = seen(el) / (W * H);

    // A taller one holds the rest of the page.
    return (
      share > 0.03 &&
      share < 0.5 &&
      box(el).height < H * 1.2 &&
      (s.borderTopLeftRadius !== '0px' || s.boxShadow !== 'none')
    );
  };

  /** Next to the main picture and as wide: one of a row that isn't built as one. */
  const twin = ({ part, el }: { part: Part['part']; el: Element }) =>
    part === 'picture' && !!picture && Math.abs(box(el).width - box(picture).width) < box(el).width * 0.06;

  // What else stands out there. The sets leave it alone, but the page's one moment is often made of these.
  const others = [
    ...all('input,textarea').flatMap((el) => (box(el).width >= 120 ? [{ part: 'field' as const, el }] : [])),
    ...all(PICTURE).map((el) => ({
      part: seen(el) > W * H * 0.02 ? ('picture' as const) : ('drawing' as const),
      el: framed(el, known)
    })),
    ...all('*').flatMap((el) => (panel(el) ? [{ part: 'panel' as const, el }] : []))
  ]
    .filter(({ el }) => seen(el) >= 1200 && free(el) && !known.some((k) => k.contains(el) || el.contains(k)))
    .sort((a, b) => seen(b.el) - seen(a.el));

  /** Words stand on it that can't be read without it. */
  const carries = (el: Element) =>
    [...message, ...headings].some((w) => !el.contains(w) && covers(xywh(el), xywh(w)) && alone(w) < CLEAR);

  /** The properties to leave alone: the element, or what's in it or on it, needs them, or there's no room. */
  const taken = (el: Element) => {
    if (carries(el)) return ['translate', 'scale', 'rotate', 'opacity', 'filter', 'clip-path'];

    const s = css(el);

    const r = box(el);

    // As wide as the screen, it would stick out when it grows or turns.
    const tight = r.left < r.width * 0.12 || W - r.right < r.width * 0.12;

    const own = {
      translate: s.translate !== 'none',
      scale: tight || s.scale !== 'none',
      rotate: tight || s.rotate !== 'none',
      opacity: s.opacity !== '1',
      filter: s.filter !== 'none',
      'clip-path': s.clipPath !== 'none'
    };

    const list = Object.entries(own).flatMap(([property, used]) => (used ? [property] : []));

    if (s.display === 'inline') return [...new Set([...list, 'translate', 'scale', 'rotate', 'clip-path'])];
    // These would become the frame that a fixed or blurred-through part inside is placed in.
    return [...el.querySelectorAll('*')].some((k) => css(k).position === 'fixed')
      ? [...new Set([...list, 'translate', 'scale', 'rotate', 'filter', 'clip-path'])]
      : list;
  };

  // Most important first: of two that lie inside each other, the first one stays.
  const found = (
    [
      ['headline', [headline]],
      ['button', buttons],
      ['intro', [intro]],
      ['kicker', [kicker]],
      ['menu', [menu && !lyingOver(menu) ? menu : undefined]],
      ['card', cards],
      ['picture', [picture]]
    ] as [Part['part'], (Element | undefined)[]][]
  ).flatMap(([part, els]) => els.flatMap((el) => (el ? [{ part, el }] : [])));

  const lowRows = rows(low);

  const headings = every(HEADING)
    .filter((el) => size(el) >= 20 && words(el).length > 2 && low(el) && !el.closest('[aria-hidden="true"]'))
    .slice(0, 12);

  const lowPictures = every(PICTURE)
    .filter((el) => box(el).width * box(el).height > W * H * 0.08 && low(el) && !cut(el))
    .filter((el) => !headings.some((h) => el.contains(h)))
    .map((el) => framed(el, [...headings, ...lowRows.flat()]));

  const below = [
    ...lowRows.flatMap((row) =>
      row.map((el) => ({
        part: 'card' as const,
        el,
        nth: row.filter((k) => abreast(k, el) && box(k).left < box(el).left).length
      }))
    ),
    ...headings.map((el) => ({ part: 'heading' as const, el })),
    ...lowPictures.map((el) => ({ part: 'picture' as const, el }))
  ].map((p) => ({ ...p, lower: true as const }));

  const apart = <P extends { el: Element }>(list: P[]) =>
    list.filter(({ el }, i) => !list.slice(0, i).some(({ el: e }) => e === el || contains(e, el) || contains(el, e)));

  const onTop: Kept[] = [
    ...apart(found),
    ...apart(others)
      .slice(0, MOST_ALSO)
      .map((p) => ({ ...p, also: twin(p) ? undefined : (true as const) }))
  ];

  const kept: Kept[] = [
    ...onTop,
    ...apart(below)
      .filter(({ el }) => !onTop.some(({ el: e }) => contains(e, el) || contains(el, e)))
      .sort((a, b) => box(a.el).top - box(b.el).top)
      .slice(0, MOST_BELOW)
  ];

  const animated = (el: Element) => css(el).animationName !== 'none';

  const area = (el: Element) => box(el).width * box(el).height;

  /** Words that come in one by one count, a dot that blinks in it doesn't. */
  const inside = (el: Element) =>
    [...el.querySelectorAll('*')].filter(animated).reduce((sum, k) => sum + area(k), 0) > area(el) * 0.2;

  // Around the whole page there's often something that moves, which doesn't show on a single part.
  const small = (el: Element, lower = false) =>
    (lower ? Math.min(box(el).width, W) * Math.min(box(el).height, H) : seen(el)) < W * H * 0.6;

  return kept.flatMap(({ part, el, nth, lower, also }): Part[] => {
    const id = el.getAttribute('data-studio-id');

    const r = box(el);

    if (!id) return [];
    return [
      {
        id,
        part,
        words: words(el).slice(0, 80) || el.getAttribute('alt') || undefined,
        box: [r.left, r.top, r.width, r.height].map(Math.round) as Part['box'],
        taken: taken(el),
        moves: inside(el) || up(el).some((e) => small(e, lower) && animated(e)),
        nth,
        lower,
        also
      }
    ];
  });
}
