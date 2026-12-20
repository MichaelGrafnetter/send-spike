// The "Unauthorized Access Detected" alert that covers the command prompt.
import { loadTexture } from "./assets";
import { blinksPerSecond } from "./chevron";
import { smoothstep } from "./easing";
import { Container, Sprite, type Texture } from "./pixi";
import { glyphHeight, glyphWidth, makeTerminalLine } from "./terminal";

/** The alert's scene node, with functions to animate it by its time on screen and to hide it. */
export type Alert = { view: Container; show(time: number): void; hide(): void };

/** The two lines of the alert's text. */
const lines = ["Unauthorized Access", "Detected"];
/** How far it is from the top of the first line to the top of the second, in pixels. */
const lineSpacing = 34;
/** How long the alert stays, in seconds: three and a half blinks of the chevron. */
export const alertDuration = 3.5 / blinksPerSecond;
/**
 * How many times the text blinks, at the chevron's rate. It appears lit, goes dark for the second half
 * of each of these blinks, and then stays lit until the alert fades.
 */
const textBlinks = 2;

/** Loads the panel artwork that makeAlert expects. */
export function loadAlertPanel(): Promise<Texture> {
  return loadTexture("images/desktop/access-denied.svg");
}

/** Builds the alert from its panel artwork and centers its text on it. */
export function makeAlert(panel: Texture): Alert {
  const view = new Container({ label: lines.join(" "), visible: false });
  // Scale about the center of the panel, which matches the command prompt underneath.
  view.pivot.set(panel.width / 2, panel.height / 2);
  view.position.copyFrom(view.pivot);
  const text = new Container();
  lines.forEach((line, i) => {
    // Whole pixels keep the text sharp.
    const x = Math.round((panel.width - line.length * glyphWidth) / 2);
    const y = Math.round((panel.height - glyphHeight - (lines.length - 1) * lineSpacing) / 2) + i * lineSpacing;
    makeTerminalLine(text, x, y, "#41291f")(line);
  });
  view.addChild(new Sprite(panel), text);

  return {
    view,
    /** Expands the alert, blinks its text twice, and fades it out as its time on screen runs out. */
    show(time: number): void {
      const reveal = smoothstep(time / .45);
      view.visible = true;
      view.scale.set(.5 + .5 * reveal);
      view.alpha = (.8 + .2 * reveal) * smoothstep((alertDuration - time) / .35);
      const blink = time * blinksPerSecond;
      text.visible = blink % 1 < .5 || blink >= textBlinks;
    },
    /** Takes the alert off the prompt. */
    hide(): void {
      view.visible = false;
    },
  };
}
