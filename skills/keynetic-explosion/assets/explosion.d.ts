export interface Options {
  /** The address of a picture of the element. An <img> or a <canvas> doesn't need one. */
  picture?: string;
  /** The one for windows under 720 px. */
  phone?: string;
  /** What's in the middle of the universe. It moves into the explosion's own dialog. */
  inside?: HTMLElement | null;
  /** The colour of the black and of the fire, as #rrggbb. */
  night?: string;
  fire?: string;
}

export function explode(
  element: HTMLElement,
  options?: Options
): {
  open(): Promise<void>;
  close(): Promise<void>;
  /** 0 is whole, 1 the universe, 2 whole again. For scrolling. */
  seek(life: number): void;
  /** Takes it off the page again. */
  remove(): void;
};
