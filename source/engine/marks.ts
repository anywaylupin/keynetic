import { elementOf, idOf, selectorFor, tagElements } from './engine.ts';

/**
 * What an element is known by in a later version of its page. Ids are places in the page's order, so there the same id
 * can be another element.
 */
export interface Mark {
  selector: string;
  /** What it looks like, with all of its text and then with only its own, and which one of how many it was. */
  looks: [look: string, nth: number, of: number][];
  /** How many elements the page had. */
  all: number;
}

/** Short, and it doesn't give the text away. */
function hash(text: string) {
  let h = 0x811c9dc5;

  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
}

function looksOf(el: Element) {
  const about = [el.localName, el.id, el.className, el.getAttribute('alt')].map(String).join('|');

  const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent);

  return [el.textContent, own.join(' ')].map((text) => hash(`${about}|${text?.replace(/\s+/g, ' ').trim()}`));
}

/** The elements of a page by what they look like: once with all of their text, once with their own. */
function byLook(doc: Document) {
  const all = tagElements(doc).flatMap(({ id }) => elementOf(doc, id) ?? []);

  const groups = [new Map<string, Element[]>(), new Map<string, Element[]>()];

  for (const el of all)
    for (const [i, look] of looksOf(el).entries()) {
      const same = groups[i].get(look);

      if (same) same.push(el);
      else groups[i].set(look, [el]);
    }
  return { all: all.length, groups };
}

/** Gives what an element of this page is known by. Its ids are given out anew. */
export function marksIn(doc: Document) {
  const { all, groups } = byLook(doc);

  return (id: string): Mark | null => {
    const el = elementOf(doc, id);

    if (!el) return null;

    const looks = looksOf(el).map((look, i): Mark['looks'][number] => {
      const same = groups[i].get(look) ?? [];

      return [look, same.indexOf(el), same.length];
    });

    return { selector: selectorFor(el), looks, all };
  };
}

/** Finds elements in this page by what they were known by. Null for one that's gone, or that could be several. */
export function findIn(doc: Document) {
  const { all, groups } = byLook(doc);

  return (mark: Mark): string | null => {
    for (const [i, [look, nth, of]] of mark.looks.entries()) {
      const same = groups[i]?.get(look);

      if (same?.length === of && same[nth]) return idOf(same[nth]);
    }

    let found: ArrayLike<Element> = [];

    try {
      found = doc.querySelectorAll(mark.selector);
    } catch {
      // It can come out of a file that somebody wrote in.
    }

    // A place says nothing any more once there are more or fewer elements.
    const holds = mark.all === all || !mark.selector.includes(':nth-of-type');

    return found.length === 1 && holds ? idOf(found[0]) : null;
  };
}
