// The monitor behind every scene, with its button labels, amber D-pad button, and minimap.
import { loadTexture } from "./assets";
import { label, labelFont, labelStretch } from "./label";
import { mapDisplayPosition, waypoints } from "./map";
import { Container, Sprite, type Texture } from "./pixi";

/** The monitor artwork, including the amber D-pad button and the marked world overview. */
export type MonitorArt = { screen: Texture; dpadButton: Texture; minimap: Texture; minimapMarker: Texture };

/** Which of the D-pad's five buttons is amber. Hidden leaves all five blue. */
export enum DPadState { Hidden, Center, Left, Right, Up, Down }

/** The monitor's scene node and its controls for the D-pad and minimap. */
export type Monitor = {
  view: Container;
  setDPad(state: DPadState): void;
  setMinimapVisible(visible: boolean): void;
};

/** How the labels on the monitor's buttons are set: in the single weight of labelFont, stretched as in the film. */
const labelStyle = { weight: "normal", stretch: labelStretch } as const;
/** The middle one of the five blue D-pad buttons in trace-screen.svg, and the distance from it to each of its neighbors. */
const dpadX = 194, dpadY = 428, dpadSpacing = 30;
/** How many buttons to the right of the middle one and below it the amber button sits in each state. */
const dpadOffsets: Record<DPadState, readonly [right: number, down: number] | undefined> = {
  [DPadState.Hidden]: undefined,
  [DPadState.Center]: [0, 0],
  [DPadState.Left]: [-1, 0],
  [DPadState.Right]: [1, 0],
  [DPadState.Up]: [0, -1],
  [DPadState.Down]: [0, 1],
};

/** The part of the world that assets/images/desktop/world-overview.svg shows, in its own units. */
const overviewViewBox = { top: 18, width: 720, height: 278 };

/** Builds the minimap that fills the lower-right display outside the trace. */
function makeMinimap(art: MonitorArt): Container {
  const view = new Container({ label: "Minimap" });
  const map = new Sprite({ texture: art.minimap, x: mapDisplayPosition.x, y: mapDisplayPosition.y });
  const { longitude, latitude } = waypoints.severnaya;
  // Use the same Severnaya coordinates as the large map and account for the cropped SVG.
  const markerX = map.x + (longitude + 180) * 2 * map.width / overviewViewBox.width;
  const markerY = map.y + ((90 - latitude) * 2 - overviewViewBox.top) * map.height / overviewViewBox.height;
  // The marker sits on whole pixels, so that its artwork is drawn as sharp as it was made.
  const marker = new Sprite({
    label: "Severnaya minimap marker", texture: art.minimapMarker, anchor: .5, x: Math.round(markerX), y: Math.round(markerY),
  });
  view.addChild(map, marker);
  return view;
}

/** Loads the screen, amber D-pad button, and minimap with its marker. */
export async function loadMonitor(): Promise<MonitorArt> {
  const [screen, dpadButton, minimap, minimapMarker] = await Promise.all([
    loadTexture("images/desktop/trace-screen.svg"), loadTexture("images/buttons/dpad-button.svg"),
    loadTexture("images/desktop/world-overview.svg"), loadTexture("images/icons/minimap-marker.svg"),
  ]);
  return { screen, dpadButton, minimap, minimapMarker };
}

/** Builds the monitor with button labels, an amber D-pad button, and a minimap. */
export function makeMonitor(art: MonitorArt): Monitor {
  const screen = new Container({ label: "Screen and button labels" });
  screen.addChild(new Sprite(art.screen));

  // Toolbar buttons sit in two columns of two, followed by three contact buttons.
  [["SEND", "PREFS"], ["FORUM", "B/BOARD"]].forEach((labels, column) => {
    labels.forEach((text, row) => {
      label(screen, text, 65.5 + column * 127, 8 + row * 35, 16, "#dcecff", labelFont, labelStyle);
    });
  });
  // The film shows the waiting-message notice under the third contact in yellow.
  const contacts = [["NATALYA", "OFFLINE", "#dcecff"], ["LUKE", "OFFLINE", "#dcecff"], ["PETER", "MESSAGE", "#edd991"]];
  contacts.forEach(([name, state, stateColor], i) => {
    const center = 319.5 + i * 127;
    label(screen, name, center, 22, 14, "#dcecff", labelFont, labelStyle);
    label(screen, state, center, 40, 14, stateColor, labelFont, labelStyle);
  });
  ["PREFS", "IMPORT", "LOCATE"].forEach((text, i) => {
    label(screen, text, 320, 394 + i * 28, 12, "#c4d6fa", labelFont, labelStyle);
  });
  // The screen and its labels never change, so they are drawn once. The amber button stays outside to move freely.
  screen.cacheAsTexture(true);

  const dpadButton = new Sprite({
    label: "Amber D-pad button", texture: art.dpadButton, anchor: .5, x: dpadX, y: dpadY,
  });
  const view = new Container({ label: "Monitor" });
  const minimap = makeMinimap(art);
  view.addChild(screen, dpadButton, minimap);

  return {
    view,
    /** Shows or hides the minimap and its marker together. */
    setMinimapVisible(visible: boolean): void {
      minimap.visible = visible;
    },
    /** Covers one of the blue D-pad buttons with the amber one, or takes the amber button away. */
    setDPad(state: DPadState): void {
      const offset = dpadOffsets[state];
      dpadButton.visible = offset !== undefined;
      if (offset) dpadButton.position.set(dpadX + offset[0] * dpadSpacing, dpadY + offset[1] * dpadSpacing);
    },
  };
}
