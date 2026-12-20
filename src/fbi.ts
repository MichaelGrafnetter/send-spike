// The FBI card that grows out of the Atlanta marker, and the reply typed underneath it.
import { loadTexture } from "./assets";
import type { Chevron } from "./chevron";
import { addressFont, addressStretch, label } from "./label";
import { Container, Sprite, type Texture } from "./pixi";
import { charactersPerSecond, makeTerminalLine, typedCount } from "./terminal";

/**
 * The three lines of the address: what each says, its top edge on the card, and the size of its font, in pixels.
 * As in the film, the first two are the same size, and the third is smaller and stands a little further down.
 */
const addressLines = [
  ["FBI HEADQUARTERS", 247, 23],
  ["COMPUTER FRAUD DIVISION", 275, 23],
  ["ATLANTA, GEORGIA", 310, 19],
] as const;
/** The top edge of the reply box on the card, in pixels. */
const replyTop = 353;
/** Where the reply text starts inside fbi-reply.svg, from its left edge. */
const replyTextX = 50;
/** Where the chevron of the reply stands inside fbi-reply.svg, from its left edge. */
const replyChevronX = 30;
/** The tops of the reply's two rows inside fbi-reply.svg. */
const replyRows = [29, 57];
/** The first row of the reply. The reply is typed as one text that runs on from this row to the second. */
const firstLine = "Better Luck Next Time";
/** The second row of the reply. */
const secondLine = "Slug-heads!";
/** How long the reply takes to type, in seconds. */
export const fbiReplyDuration = (firstLine.length + secondLine.length) / charactersPerSecond;

/** The artwork: the full-screen card, and the box the reply is typed into. */
export type FbiArt = { card: Texture; replyBox: Texture };
/** The card with its reply, the card alone for caching, and the functions that place them and fade them out. */
export type Fbi = {
  view: Container;
  card: Container;
  show(x?: number, y?: number, scale?: number, alpha?: number, replyTime?: number): void;
  fade(opacity: number): void;
};

/** Loads the card and the reply box that makeFbi expects. */
export async function loadFbiArt(): Promise<FbiArt> {
  const [card, replyBox] = await Promise.all([
    loadTexture("images/desktop/fbi-card.svg"), loadTexture("images/desktop/fbi-reply.svg"),
  ]);
  return { card, replyBox };
}

/**
 * Builds the FBI card from its artwork and adds the address and the two-line terminal reply.
 * The shared chevron marks the row that is being typed.
 */
export function makeFbi(art: FbiArt, chevron: Chevron): Fbi {
  const view = new Container({ label: "FBI card" });
  const card = new Container();
  card.addChild(new Sprite(art.card));
  for (const [line, top, size] of addressLines) {
    label(card, line, art.card.width / 2, top, size, "#1b2b47", addressFont, { stretch: addressStretch });
  }
  // The reply box is centered on the card. Whole pixels keep the glyphs of the reply sharp.
  const reply = new Container({
    label: "FBI reply", x: Math.round((art.card.width - art.replyBox.width) / 2), y: replyTop,
  });
  reply.addChild(new Sprite(art.replyBox));
  const first = makeTerminalLine(reply, replyTextX, replyRows[0], "#bfedfb");
  const second = makeTerminalLine(reply, replyTextX, replyRows[1], "#bfedfb");
  view.addChild(card, reply);

  /** Places the card and types the reply up to a time. Without a time the reply stays hidden. */
  function place(x: number, y: number, scale: number, alpha: number, replyTime?: number): void {
    view.visible = true;
    view.position.set(x, y);
    view.scale.set(scale);
    view.alpha = alpha;
    reply.visible = replyTime !== undefined;
    if (replyTime !== undefined) {
      const count = typedCount(replyTime, firstLine.length + secondLine.length);
      first(firstLine, count);
      second(secondLine, Math.max(0, count - firstLine.length));
    }
  }

  return {
    view,
    card,
    /** Positions the card as an inset or full screen and optionally types the reply. */
    show(x = 0, y = 0, scale = 1, alpha = 1, replyTime?: number): void {
      place(x, y, scale, alpha, replyTime);
      // The reply is typed only while the card fills the screen, so its own position is the screen's.
      // The chevron stays on the first row while the second is typed.
      if (replyTime !== undefined) chevron.show(reply.x + replyChevronX, reply.y + replyRows[0]);
    },
    /**
     * Shows the full-screen card with its finished reply at an opacity from 1 down to 0, on top of the next scene.
     * It leaves the chevron alone, which that scene has by then.
     */
    fade(opacity: number): void {
      place(0, 0, 1, opacity, Infinity);
    },
  };
}
