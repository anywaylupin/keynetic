import type { AnimSpec } from '../../engine/index.ts';
import type { Retime } from '../retime.ts';

/** What was changed on a page: animations of ours, and the page's own at other times. */
export interface Changes {
  overrides: Record<string, AnimSpec>;
  retimes: Record<string, Retime>;
}

/** What the panel needs to know about a page, next to its markup. */
export interface About extends Changes {
  title: string;
  viewport: { width: number; height: number };
  /** Of a website, which can have a cookie notice in front of it. */
  website: boolean;
}

/** One answer of `panel_page`: a piece of the markup, zipped, and with the first piece what else there is to know. */
export interface Piece {
  data: string;
  pieces: number;
  about?: About;
}

/** One animation on the timeline. */
export interface Row {
  id: string;
  label: string;
  delay: number;
  duration: number;
  /** null goes on forever. */
  iterations: number | null;
  easing: string;
}

/** From the panel to the page in it. */
export type ToStage =
  | ({ do: 'apply'; at: number } & Changes & Pick<About, 'website'>)
  | { do: 'seek'; at: number }
  | { do: 'find'; id: string };

/** And back. `end` is when everything was seen once. */
export type FromStage = { is: 'ready' } | { is: 'rows'; rows: Row[]; end: number };
