// Fixed-width terminal text set in VT323.
import { loadFont } from "./assets";
import { PixiText, type ColorSource, type Container } from "./pixi";

/** Shows the first `count` characters of the text on a line, or all of it. */
export type TerminalLine = (text: string, count?: number) => void;

/** The name under which the browser knows the terminal font. */
const fontFamily = "VT323";
/**
 * The size of the text, in pixels. VT323 imitates the pixels of a terminal with its outlines. At this size
 * every character is exactly glyphWidth wide and each scanline of the terminal is two pixels tall,
 * so the text stays sharp.
 */
const fontSize = 25;
/** The width of a character cell, in pixels. */
export const glyphWidth = 10;
/** The height of a character cell, in pixels. */
export const glyphHeight = 25;
/** PixiJS starts a text at the top of the tallest letters, such as Å. They rise this far above the cell. */
const riseAboveCell = 2;
/** How fast text is typed. */
export const charactersPerSecond = 8;

/** Loads VT323, which the functions below need before they create any text. */
export function loadTerminalFont(): Promise<void> {
  return loadFont("fonts/VT323-Regular.woff2", fontFamily);
}

/**
 * Creates terminal text whose position is the upper-left corner of its first character cell.
 * @param text - What the text says at first.
 * @param fill - The color of the text.
 * @param stretch - How many times wider than glyphWidth each character is drawn. The height stays the same.
 */
export function makeTerminalText(text: string, fill: ColorSource, stretch = 1): PixiText {
  return new PixiText({
    text, style: { fontFamily, fontSize, fill }, pivot: { x: 0, y: riseAboveCell }, scale: { x: stretch, y: 1 },
  });
}

/**
 * Adds an empty line of terminal text and returns a function that reveals a prefix of a text on it.
 * @param parent - The container that the line is added to.
 * @param x - The left edge of the first character cell, in the parent's pixels.
 * @param y - The top edge of the first character cell, in the parent's pixels.
 * @param fill - The color of the text.
 * @param stretch - How many times wider than glyphWidth each character is drawn.
 */
export function makeTerminalLine(parent: Container, x: number, y: number, fill: ColorSource, stretch = 1): TerminalLine {
  const line = makeTerminalText("", fill, stretch);
  line.position.set(x, y);
  parent.addChild(line);
  return (text: string, count = text.length): void => {
    line.text = text.slice(0, count);
  };
}

/** Counts the characters typed after the given number of seconds, up to the length of the text. */
export function typedCount(time: number, length: number): number {
  return Math.min(length, Math.floor(time * charactersPerSecond + 1e-6));
}
