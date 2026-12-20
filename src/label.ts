// Text that is not typed on a terminal: the labels on the monitor's buttons and the headings of the lock screen,
// set in Rationale, and the address on the FBI card, set in TeX Gyre Heros.
import { loadFont } from "./assets";
import { PixiText, type ColorSource, type Container } from "./pixi";

/** The optional settings of a label. */
export type LabelOptions = {
  /**
   * The weight of the font, bold unless given. A font that has a single weight takes "normal",
   * or the browser fakes a bold one.
   */
  weight?: "normal" | "bold";
  /** How many times wider than the font makes it the text is drawn. The height stays the same. */
  stretch?: number;
  /**
   * The width of an outline in the color of the text, as a share of the font size. It makes the strokes heavier.
   * The outline is centered on the edge of each letter, so half of this width is added on each side of a stroke.
   */
  outline?: number;
};

/**
 * The typeface of the film's labels, as close as a free font comes: Rationale by Cyreal. It has a single weight.
 * Change it here to restyle the monitor's buttons and the headings of the lock screen.
 */
export const labelFont = "Rationale";
/** How many times wider than Rationale makes them the film's labels are. */
export const labelStretch = 1.6;

/**
 * The typeface of the address on the FBI card. The film sets it in Helvetica Bold,
 * and TeX Gyre Heros by GUST is a free font with the same letters. The page loads its bold weight under this name,
 * and the stylesheet sets the dinosaur window in the same family.
 */
export const addressFont = "TeX Gyre Heros";
/** How many times wider than the font makes it the film's address is. */
export const addressStretch = 1.13;

/**
 * Loads the fonts of the labels and of the address: Rationale and the bold weight of TeX Gyre Heros.
 * The text in labelFont and in addressFont needs them before it is created.
 */
export async function loadLabelFonts(): Promise<void> {
  await Promise.all([
    loadFont("fonts/Rationale-Regular.woff2", labelFont),
    loadFont("fonts/TeXGyreHeros-Bold.woff2", addressFont, "bold"),
  ]);
}

/**
 * Adds a PixiJS label, centered horizontally on x with its top edge at y. It is bold unless the options say otherwise.
 * @param parent - The container that the label is added to.
 * @param text - What the label says.
 * @param x - The middle of the label, in the parent's pixels.
 * @param y - The top edge of the label, in the parent's pixels.
 * @param fontSize - The size of the font, in pixels.
 * @param fill - The color of the text.
 * @param fontFamily - The name of the font.
 * @param options - The weight, the stretch, and the outline, where they differ from a plain bold label.
 */
export function label(parent: Container, text: string, x: number, y: number, fontSize: number,
  fill: ColorSource, fontFamily: string, { weight = "bold", stretch = 1, outline = 0 }: LabelOptions = {}): PixiText {
  const node = new PixiText({
    text,
    // Stretched text is drawn at twice the size and scaled down, which keeps its edges cleaner
    // than scaling up what was drawn at its own size.
    resolution: stretch === 1 ? undefined : 2,
    style: {
      fontFamily, fontSize, fill, fontWeight: weight,
      // Round joins keep the corners of the letters from growing spikes.
      ...outline > 0 && { stroke: { color: fill, width: outline * fontSize, join: "round" as const } },
    },
  });
  node.anchor.x = .5;
  node.scale.x = stretch;
  node.position.set(x, y);
  parent.addChild(node);
  return node;
}
