// The prompt chevron (›). It blinks on the loop's clock, independently of the text typed next to it.
import type { Container } from "./pixi";
import { makeTerminalText } from "./terminal";

/** The chevron's scene node, with functions to run its blink and to show or hide it. */
export type Chevron = {
  view: Container;
  /** True during the lit half of a blink. Text that blinks with the chevron follows it. */
  readonly lit: boolean;
  blink(time: number): void;
  show(x: number, y: number): void;
  hide(): void;
};

/** How many times a second the chevron blinks, and with it the text that blinks at its rate. */
export const blinksPerSecond = 1.5;
/**
 * The glyph rests on the baseline, level with the lowercase letters. Raising it by this many pixels
 * centers it on the capitals instead, as in the film.
 */
const lift = 2;

/**
 * Creates the one chevron that the command prompt and the FBI reply share.
 * It completes a whole number of blinks per loop, so the last blink runs into the first.
 */
export function makeChevron(loopDuration: number): Chevron {
  const view = makeTerminalText("›", "#dcf2ff");
  view.label = "Prompt chevron";
  view.visible = false;
  const blinks = Math.round(loopDuration * blinksPerSecond);
  let lit = false;

  return {
    view,
    /** True during the lit half of a blink. */
    get lit(): boolean {
      return lit;
    },
    /** Sets the blink phase for a loop time and hides the chevron until a scene shows it, at its full opacity. */
    blink(time: number): void {
      lit = time / loopDuration * blinks % 1 < .5;
      view.visible = false;
      view.alpha = 1;
    },
    /** Places the chevron beside a text row at a screen position. It appears only during the lit half of a blink. */
    show(x: number, y: number): void {
      view.position.set(x, y - lift);
      view.visible = lit;
    },
    /** Hides the chevron until a scene shows it again. */
    hide(): void {
      view.visible = false;
    },
  };
}
