/**
 * What it takes to copy a page. Playwright's pages have it, and the web app's Worker makes its own: it can't run
 * Playwright, so `copy.ts` may not need that, or Node.
 */
export interface Tab {
  goto(
    url: string,
    options: { waitUntil: 'load'; timeout: number }
  ): Promise<{ ok(): boolean; status(): number; text(): Promise<string> } | null>;
  /** Sends a function to the page as text, so it can only use what's in it. */
  evaluate<T>(run: () => T | Promise<T>): Promise<T>;
  evaluate<T, A>(run: (given: A) => T | Promise<T>, given: A): Promise<T>;
  waitForLoadState(state: 'load' | 'networkidle', options?: { timeout: number }): Promise<void>;
  waitForTimeout(ms: number): Promise<void>;
  keyboard: { press(key: 'Escape'): Promise<void> };
}

/** A font that a page loaded, as the DevTools protocol tells of it. */
export interface Font {
  fontFamily: string;
  fontStyle: string;
  fontWeight: string;
  fontStretch: string;
  unicodeRange: string;
  /** Where it came from. */
  src: string;
}

/** The DevTools protocol of the browser a page is in. */
export interface Cdp {
  send(method: 'DOM.enable' | 'CSS.enable' | 'CSS.disable'): Promise<unknown>;
  send(method: 'Page.addScriptToEvaluateOnNewDocument', params: { source: string }): Promise<unknown>;
  on(event: 'CSS.fontsUpdated', hear: (params: { font?: Font }) => void): unknown;
}

/**
 * Opens a page and returns it the way a visitor sees it, as markup that looks the same on another site: without its
 * scripts and what covers it, and with its fonts inside.
 *
 * It's in `copy.ts`, and declared here for the Worker's type check: there's no DOM where that runs, so it can't check
 * the functions in there that run in pages.
 */
export declare function copy(page: Tab, cdp: Cdp, url: string): Promise<{ finalUrl: string; html: string }>;
