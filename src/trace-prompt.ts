// The monitor's command prompt with Boris's portrait, which the lock screen shows in a prompt of its own.
import { loadTexture } from "./assets";
import { blinksPerSecond, type Chevron } from "./chevron";
import { Container, Sprite, type Texture } from "./pixi";
import { makeTerminalLine, typedCount } from "./terminal";

/** The artwork of the command prompt: its frame and Boris's portrait. */
export type PromptArt = { frame: Texture; portrait: Texture };
/** The prompt's scene node, with functions to type its lines and to print them. */
export type Prompt = {
  view: Container;
  type(time: number, lines: readonly string[], blinkingRow?: number): void;
  print(lines: readonly string[], blinkTime?: number): void;
};

/** The portrait crosses the inner top edge and reaches the outer bottom edge of both prompt frames. */
export const portraitPosition = { x: 30, y: 4, scale: 128 / 118 };

/** The color of the first and the last row. */
const white = "#e9e9ff";
/** The color of the middle row. */
const amber = "#edd991";
/** Where the rows start inside the frame, the top of the first row, and how far one row is from the next. */
const textX = 155, textY = 21, rowHeight = 26;
/**
 * How many times a row blinks when it comes up, and how many times a second. It appears lit, goes dark
 * for the second half of each blink, and then stays lit. This is its own clock, faster than the chevron's,
 * so the two do not blink together.
 */
const rowBlinks = 2, rowBlinksPerSecond = 2;

/** Loads Boris's portrait, which keeps its hard pixel edges when scaled. */
export async function loadPortrait(): Promise<Texture> {
  const portrait = await loadTexture("images/icons/boris.png");
  portrait.source.scaleMode = "nearest";
  return portrait;
}

/** Loads the prompt frame and Boris's portrait. */
export async function loadPromptArt(): Promise<PromptArt> {
  const [frame, portrait] = await Promise.all([loadTexture("images/desktop/trace-prompt.svg"), loadPortrait()]);
  return { frame, portrait };
}

/**
 * Creates the command prompt from its frame artwork: the portrait and the three typing rows.
 * The middle row is amber. It holds the confirmation of the spike, and later the password prompt.
 * The chevron marks the row that is being typed. It belongs next to the prompt, in the same container.
 */
export function makePrompt(art: PromptArt, chevron: Chevron): Prompt {
  const view = new Container({ label: "Command prompt" });
  view.addChild(new Sprite(art.frame), new Sprite({ texture: art.portrait, ...portraitPosition }));
  const rows = [white, amber, white].map((color, i) => makeTerminalLine(view, textX, textY + rowHeight * i, color));

  return {
    view,
    /**
     * Reveals the active row, which is the last one, while retaining earlier rows in full.
     * @param time - Seconds since the active row started to type.
     * @param lines - The text of each row, from the top down.
     * @param blinkingRow - A row that came up at time 0, counted from 0. It blinks rowBlinks times
     * and then stays lit. Without it every row is steady, and a typed line stays lit when it is finished.
     */
    type(time: number, lines: readonly string[], blinkingRow?: number): void {
      const activeRow = lines.length - 1;
      const count = typedCount(time, lines[activeRow].length);
      chevron.show(view.x + textX - 20, view.y + textY + activeRow * rowHeight);
      const blink = time * rowBlinksPerSecond;
      rows.forEach((draw, i) => {
        const text = lines[i] ?? "";
        const dark = i === blinkingRow && blink < rowBlinks && blink % 1 >= .5;
        draw(text, dark ? 0 : i === activeRow ? count : text.length);
      });
    },
    /**
     * Shows every line in full, with no chevron.
     * @param lines - The text of each row, from the top down.
     * @param blinkTime - How long the lines have been up, in seconds. If it is given, the last line blinks
     * at the chevron's rate, and it starts out lit. Without it every line is steady.
     */
    print(lines: readonly string[], blinkTime?: number): void {
      const dark = blinkTime !== undefined && blinkTime * blinksPerSecond % 1 >= .5;
      rows.forEach((draw, i) => draw(lines[i] ?? "", dark && i === lines.length - 1 ? 0 : undefined));
      chevron.hide();
    },
  };
}
