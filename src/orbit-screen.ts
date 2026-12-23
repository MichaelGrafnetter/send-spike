// The lock screen of another computer, which only a dinosaur sees. It follows the film's password screen:
// green lines on black, a panel of orbit coordinates, a password prompt, and the pin-up beside it.
// It opens as a satellite tracker. The pin-up's head comes up over it and moves to its place while the tracker
// fades away, her body is uncovered from the top down, and the prompt stretches out from the left.
// The password triggers a bulge at both cups.
import { BulgePinchFilter } from "pixi-filters/bulge-pinch";
import { loadTexture } from "./assets";
import { makeChevron } from "./chevron";
import { smoothstep } from "./easing";
import type { Globe } from "./globe";
import { label, labelFont, labelStretch } from "./label";
import { AlphaFilter, Container, Graphics, Sprite, type Texture } from "./pixi";
import { loadPortrait, portraitPosition } from "./trace-prompt";
import { charactersPerSecond, glyphWidth, makeTerminalLine, typedCount } from "./terminal";

/**
 * The artwork of the lock screen: the backdrop with its green lines,
 * the frame of the prompt, Boris's portrait, and the pin-up cut out on a transparent background.
 */
export type LockScreenArt = { screen: Texture; frame: Texture; portrait: Texture; pinUp: Texture };
/** The lock screen's scene node, and the function that draws it and says in words what it shows. */
export type LockScreen = { view: Container; show(position: number): string };

/** What the prompt asks for on its first line, where a colon follows it. */
const question = "Enter Password";
/** The password. Unlike the password of the search program, it is typed in the clear. */
const password = "Knockers";
/** Extra time the opening coordinates hold while the globe turns. */
const coordinateHold = 1;
/** Seconds into the loop at which the pin-up's head starts to come up. Until then the tracker stands alone. */
const headAt = 1.5 + coordinateHold + 2;
/** How long the head crossfades with the globe, tracker frames, and captions, in seconds. */
const trackerCrossfadeDuration = 2;
/** Last moment for which the fallback needs an Earth frame. */
export const trackerDuration = headAt + trackerCrossfadeDuration;
/** Seconds into the loop at which the head starts to move to its place, and how long the move takes. */
const moveAt = trackerDuration, moveDuration = 1.2;
/** Seconds into the loop at which the body starts to show, and how long it takes to be uncovered down to the knees. */
const uncoverAt = moveAt + moveDuration, uncoverDuration = 1;
/**
 * Seconds into the loop at which the frame of the prompt comes up, how long it takes to fade in,
 * and how long it takes to stretch to its full width.
 */
const frameAt = uncoverAt + .2, frameFadeDuration = .3, stretchDuration = 1;
/** Seconds into the loop at which the portrait and the question come up in the finished frame, and how long they fade in. */
const questionAt = frameAt + stretchDuration, questionFadeDuration = .4;
/** Seconds into the loop at which the password starts to type. The prompt waits until then. */
const typingAt = questionAt + questionFadeDuration + 1.5;
/** Seconds into the loop at which the bulge starts, a moment after the last character. */
const bulgeAt = typingAt + password.length / charactersPerSecond + .5;
/** How long the bulge takes to reach full strength, in seconds. */
const bulgeDuration = 1;
/** How long the lock screen stays before it starts to slide away, in seconds. */
export const lockScreenDuration = bulgeAt + bulgeDuration + 1.5;
/** How long the lock screen takes to slide away, and to slide back in as the loop ends. */
export const slideDuration = 1;

/**
 * How many times wider than usual the terminal font is drawn: for the prompt, and for the coordinates.
 * The film sets the former in a wide typeface and the latter in a narrow one,
 * and the terminal font is stretched or squeezed to the same widths.
 */
const wide = 1.4, narrow = .8;
/** The colors of the text: in the prompt, of the labels, of the headings, of the coordinates, and of the tracker's countdown. */
const promptFill = "#dfe6e6", labelFill = "#a3b4cc", headingFill = "#cfe0dc", coordinateFill = "#d5e2ea",
  countdownFill = "#e3e8ee";
/**
 * The size of labelFont for the labels and the headings. Its capitals are then as tall as those of the terminal font.
 * The film's strokes are about twice as heavy as the font's, which the outline makes up for.
 */
const headingSize = 20, headingOutline = .04;
/**
 * How many times wider than the font makes them the labels on the left are drawn.
 * The film sets them narrower than the headings, which take labelStretch.
 */
const labelWidth = 1.3;

// Everything below is placed on orbit-screen.svg, in its pixels. A terminal text's place is the upper-left corner
// of its first character cell, and a label's is its top edge and its left edge or its middle.

/** The labels on the left of the lower panel, with the left edge and the top of each. */
const labels = [{ text: "ACTION:", x: 16, y: 361 }, { text: "PLOT ORBIT", x: 10, y: 422 }];
/**
 * The two columns of coordinates: the heading, the middle of the column that centers it,
 * and the left edge of the digits.
 */
const columns = [
  { heading: "LONG", center: 192, x: 151, key: "longitude" },
  { heading: "LAT", center: 293, x: 252, key: "latitude" },
] as const;
/** The opening and settled readings come from the film crops. The intermediate readings are made for the animation. */
const coordinateFrames = [
  { at: 0, longitude: ["248:183:230", "143:045:012", "110:132:280"], latitude: ["152:112:110", "812:203:141", "171:452:221"] },
  { at: .50, longitude: ["218:194:175", "118:081:042", "112:134:213"], latitude: ["202:113:084", "652:153:148", "142:364:228"] },
  { at: .68, longitude: ["167:201:122", "089:122:061", "115:135:146"], latitude: ["252:114:062", "491:104:156", "114:276:236"] },
  { at: .86, longitude: ["117:207:068", "063:163:077", "118:136:079"], latitude: ["302:114:041", "331:054:164", "086:188:243"] },
  { at: 1.04, longitude: ["087:212:015", "042:205:090", "120:137:015"], latitude: ["344:114:021", "170:005:171", "057:100:250"] },
];
/** The top of the headings, the top of the first row of coordinates, and how far one row is from the next. */
const headingTop = 357, firstRowTop = 382, rowPitch = 24;
/** The enlarged tracker label under the earth, with its left edge and top. */
const countdown = { text: "COLLISION 375 DAYS", x: 50, y: 282, size: 40, stretch: 1.15 };
/** The tracker's notice in the box on the right, with its middle and its top. */
const notice = { text: "TRACKING...", center: 517, y: 294 };
/**
 * The part of orbit-screen.svg that holds the tracker's frames: everything to the right of the dividing line,
 * down to the bottom of the top edge of the lower panel. The color is that of the backdrop,
 * so a sheet of this size and color hides the frames.
 */
const trackerFrames = { x: 389, y: 0, width: 251, height: 353, fill: "#0b0b0e" };
/** The tracker's message at the lower right, with the left edge of its lines and the top of each. */
const message = { lines: ["SATELLITE ORBITAL", "CLEARANCE :-", "CHECK SCHEDULE"], x: 376, tops: [369, 400, 431] };
/** The upper-left corner of the prompt's frame. */
const promptPosition = { x: 16, y: 100 };
/**
 * The two lines of text inside the frame: where both start, the top of the question,
 * and the top of the chevron with the password after it.
 */
const textX = 177, questionTop = 32, passwordTop = 70;
/**
 * The upper-left corner and scale of the restored pin-up on the lock screen.
 * Her knees reach into the lower panel, and the prompt's frame overlaps her shoulder.
 */
const pinUpPosition = { x: 330, y: 40 }, pinUpScale = .273;
/**
 * The middle of the head in pixels of the restored image.
 * The head starts at headStart at headScale times its settled size.
 */
const head = { x: 560, y: 214 }, headScale = 2.25, headStart = { x: 168, y: 166 };
/** The lower edge of the head mask follows the hair and jaw around the neck, in texture pixels. */
const headOutline = [
  [495, 420], [506, 415], [512, 399], [526, 407], [544, 414], [560, 415],
  [581, 410], [603, 401], [624, 387], [641, 372], [650, 380], [663, 387], [680, 394], [700, 420],
] as const;
/** The lowest and highest points of the mask edge before the body is revealed. */
const headBottom = 420, revealTop = 372;
/** How narrow the frame of the prompt is when it comes up, as a share of its full width. */
const squeezedWidth = .12;
/** The centers of the cups in the restored image, in texture pixels. */
const cupCenters = [{ x: 420, y: 758 }, { x: 662, y: 766 }];
/** The effect's radius in screen pixels and peak strength on a scale from 0 to 1. */
const bulgeRadius = 50, bulgeStrength = .48;

/** Loads the artwork that makeLockScreen expects. */
export async function loadLockScreen(): Promise<LockScreenArt> {
  const [screen, frame, portrait, pinUp] = await Promise.all([
    loadTexture("images/desktop/orbit-screen.svg"),
    loadTexture("images/desktop/orbit-prompt.svg"), loadPortrait(), loadTexture("images/icons/pin-up.png"),
  ]);
  return { screen, frame, portrait, pinUp };
}

/**
 * Builds the lock screen from its artwork. It opens with the tracker, the pin-up, and the prompt in turn.
 * The question is white and steady. On the line below it the chevron
 * blinks, before the password, while it is typed after the chevron, and afterwards.
 * The chevron completes a whole number of blinks in a loop of the given duration, so it blinks on evenly
 * from the lock screen that slides back in at the end of the loop to the one that the loop starts with.
 */
export function makeLockScreen(art: LockScreenArt, globe: Globe, loopDuration: number): LockScreen {
  const view = new Container({ label: "Lock screen", visible: false });
  // The backdrop and its labels are drawn once. The coordinate readings update separately.
  const backdrop = new Container({ label: "Backdrop" });
  backdrop.addChild(new Sprite(art.screen));
  const headingStyle = { weight: "normal", outline: headingOutline } as const;
  for (const { text, x, y } of labels) {
    // A label is centered on its place unless its anchor moves to its left edge.
    label(backdrop, text, x, y, headingSize, labelFill, labelFont, { ...headingStyle, stretch: labelWidth }).anchor.x = 0;
  }
  for (const { heading, center } of columns) {
    label(backdrop, heading, center, headingTop, headingSize, headingFill, labelFont,
      { ...headingStyle, stretch: labelStretch });
  }
  backdrop.cacheAsTexture(true);
  const coordinates = new Container({ label: "Orbit coordinates" });
  const coordinateLines = columns.map(({ x, key }) => ({
    key,
    lines: coordinateFrames[0][key].map((_, row) =>
      makeTerminalLine(coordinates, x, firstRowTop + row * rowPitch, coordinateFill, narrow)),
  }));
  let shownCoordinates: (typeof coordinateFrames)[number] | undefined;

  // The backdrop has the frames of the satellite tracker, which the film shows before the pin-up.
  // A sheet in the backdrop's color masks them when she comes.
  const { x: framesX, y: framesY, width: framesWidth, height: framesHeight, fill: framesFill } = trackerFrames;
  const sheet = new Graphics({ label: "Tracker frames cover" })
    .rect(framesX, framesY, framesWidth, framesHeight).fill(framesFill);
  // The labels sit in front of the orbit scene and can be drawn once.
  const tracker = new Container({ label: "Satellite tracker" });
  label(tracker, countdown.text, countdown.x, countdown.y, countdown.size, countdownFill, labelFont,
    { ...headingStyle, stretch: countdown.stretch }).anchor.x = 0;
  label(tracker, notice.text, notice.center, notice.y, headingSize, headingFill, labelFont,
    { ...headingStyle, stretch: labelStretch });
  for (const [i, text] of message.lines.entries()) {
    label(tracker, text, message.x, message.tops[i], headingSize, labelFill, labelFont,
      { ...headingStyle, stretch: labelWidth }).anchor.x = 0;
  }
  tracker.cacheAsTexture(true);
  globe.view.position.set(182, 172);
  const orbitalDisplay = new Container({ label: "Earth and satellite orbits" });
  orbitalDisplay.addChild(globe.view);
  // View3D needs a filter to fade its output. The canvas fallback inherits alpha from its parent.
  const trackerFade = globe.view instanceof Sprite ? undefined : new AlphaFilter();
  if (trackerFade) orbitalDisplay.filters = [trackerFade];

  // The figure holds the pin-up and turns about the middle of her head, so the head shrinks in place as it moves.
  const figure = new Container({ label: "Pin-up figure", pivot: { x: head.x, y: head.y } });
  const headPlace = { x: pinUpPosition.x + head.x * pinUpScale, y: pinUpPosition.y + head.y * pinUpScale };
  const pinUp = new Sprite({ label: "Pin-up", texture: art.pinUp });
  const bulges = cupCenters.map(({ x, y }) => {
    const filter = new BulgePinchFilter({
      center: { x: x / art.pinUp.width, y: y / art.pinUp.height }, radius: bulgeRadius,
    });
    // Keep the centers fixed to the artwork while the lock screen slides off the screen.
    filter.clipToViewport = false;
    return filter;
  });
  pinUp.filters = bulges;
  // The mask keeps the head visible while a straight reveal line moves down over the body.
  const cover = new Graphics({ label: "Pin-up cover" });
  figure.addChild(pinUp, cover);
  figure.mask = cover;
  let uncoveredRows: number | undefined;

  /** Shows the head silhouette and all rows above the descending reveal line. */
  function uncover(rows: number): void {
    if (rows === uncoveredRows) return;
    uncoveredRows = rows;
    const { width } = art.pinUp;
    cover.clear();
    if (rows >= headBottom) {
      cover.rect(0, 0, width, rows).fill("white");
    } else {
      const outline = headOutline.flatMap(([x, y]) => [x, Math.max(rows, y)]);
      cover.poly([0, 0, 0, headBottom, ...outline, width, headBottom, width, 0]).fill("white");
    }
  }

  // The frame of the prompt stretches on its own. Its contents come up once it has its full width.
  const prompt = new Container({ label: "Password prompt", ...promptPosition });
  const frame = new Sprite(art.frame);
  const contents = new Container({ label: "Portrait and text" });
  contents.addChild(new Sprite({ texture: art.portrait, ...portraitPosition }));
  makeTerminalLine(contents, textX, questionTop, promptFill, wide)(`${question}:`);
  // The chevron is as wide as the text that follows it.
  const chevron = makeChevron(loopDuration);
  chevron.view.scale.x = wide;
  contents.addChild(chevron.view);
  const typed = makeTerminalLine(contents, textX + glyphWidth * wide, passwordTop, promptFill, wide);
  prompt.addChild(frame, contents);
  view.addChild(backdrop, coordinates, sheet, orbitalDisplay, tracker, figure, prompt);

  return {
    view,
    /**
     * Draws the lock screen for a playhead position and returns what it shows, for the accessible status.
     * Once the lock screen has slid away, it shows its first frame again: locked, as it slides back in.
     */
    show(position: number): string {
      const time = position < lockScreenDuration + slideDuration ? position : 0;
      let readings = coordinateFrames[0];
      for (const frame of coordinateFrames) {
        if (time < frame.at + coordinateHold) break;
        readings = frame;
      }
      if (readings !== shownCoordinates) {
        shownCoordinates = readings;
        for (const { key, lines } of coordinateLines) {
          readings[key].forEach((value, row) => lines[row](value));
        }
      }
      // The entire tracker fades out as the head fades in.
      const headOpacity = smoothstep((time - headAt) / trackerCrossfadeDuration);
      const trackerOpacity = 1 - headOpacity;
      sheet.alpha = headOpacity;
      sheet.visible = headOpacity > 0;
      if (trackerFade) {
        trackerFade.alpha = trackerOpacity;
        trackerFade.enabled = headOpacity > 0;
      } else {
        orbitalDisplay.alpha = trackerOpacity;
      }
      orbitalDisplay.visible = trackerOpacity > 0;
      tracker.alpha = trackerOpacity;
      tracker.visible = tracker.alpha > 0;
      if (orbitalDisplay.visible) {
        // Negative time on the returning slide leads continuously into frame zero.
        globe.show(position < lockScreenDuration ? position : position - loopDuration);
      }
      figure.alpha = headOpacity;
      figure.visible = headOpacity > 0;
      // The head then moves to its place and shrinks to its size. Whole pixels keep the figure sharp once it is there.
      const arrival = smoothstep((time - moveAt) / moveDuration);
      figure.scale.set(pinUpScale * (headScale + (1 - headScale) * arrival));
      figure.position.set(
        Math.round(headStart.x + (headPlace.x - headStart.x) * arrival),
        Math.round(headStart.y + (headPlace.y - headStart.y) * arrival),
      );
      // The body is uncovered at a steady pace, from under the chin down to the knees.
      const uncovered = Math.max(0, Math.min(1, (time - uncoverAt) / uncoverDuration));
      uncover(Math.round(revealTop + (art.pinUp.height - revealTop) * uncovered));
      // The frame of the prompt fades in squeezed against its left edge and stretches to the right.
      frame.alpha = smoothstep((time - frameAt) / frameFadeDuration);
      frame.scale.x = squeezedWidth + (1 - squeezedWidth) * smoothstep((time - frameAt) / stretchDuration);
      prompt.visible = frame.alpha > 0;
      contents.alpha = smoothstep((time - questionAt) / questionFadeDuration);
      contents.visible = contents.alpha > 0;
      chevron.blink(position);
      chevron.show(textX, passwordTop);
      typed(password, typedCount(Math.max(0, time - typingAt), password.length));
      const strength = bulgeStrength * smoothstep((time - bulgeAt) / bulgeDuration);
      for (const filter of bulges) {
        filter.strength = strength;
        // Skip the filter at zero strength to keep the figure sharp.
        filter.enabled = strength > 0;
      }
      if (time < headAt) return `Satellite tracker: ${countdown.text}`;
      if (time < questionAt) return "Lock screen: the pin-up appears";
      return time < typingAt ? `Lock screen: ${question}` : `Entering the password: ${password}`;
    },
  };
}
