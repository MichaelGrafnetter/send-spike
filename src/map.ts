// The scrolling trace map and its waypoint readout.
import { loadTexture } from "./assets";
import { smoothstep } from "./easing";
import { Container, Graphics, Sprite, type Texture } from "./pixi";
import { makeTerminalText } from "./terminal";

/**
 * A stop on the route. Its name takes two or three lines on the lower-right display.
 * The last one is a little dimmer. It holds the country, or the city where the name gives no country.
 */
type Waypoint = { longitude: number; latitude: number; arrival: number; name: readonly string[] };

/**
 * Waypoints are listed in trace order, with arrival times measured from the start of the trace.
 * The line does not stop at a waypoint: it leaves for the next one as soon as it arrives.
 * The display has room for 21 characters on a line.
 */
export const waypoints = {
  severnaya: {
    longitude: 97, latitude: 63, arrival: 0, name: ["SPACE WEAPONS", "CONTROL CENTRE", "SEVERNAYA, RUSSIA"],
  },
  stPetersburg: { longitude: 30.3, latitude: 59.94, arrival: 3.2, name: ["UNIVERSITY OF", "ST. PETERSBURG"] },
  paris: { longitude: 2.35, latitude: 48.86, arrival: 4.65, name: ["PARIS", "FRANCE"] },
  london: { longitude: -.13, latitude: 51.51, arrival: 5.15, name: ["LONDON", "UNITED KINGDOM"] },
  reykjavik: { longitude: -21.94, latitude: 64.15, arrival: 6.7, name: ["REYKJAVIK", "ICELAND"] },
  newYork: { longitude: -74.01, latitude: 40.71, arrival: 8.4, name: ["NEW YORK", "USA"] },
  atlanta: { longitude: -84.4, latitude: 33.75, arrival: 10.1, name: ["ATLANTA", "USA"] },
} as const satisfies Record<string, Waypoint>;
/** The waypoints as a list, in the order the trace reaches them. */
const route = Object.values(waypoints);

/** The lower-right display's text, with a function that names a waypoint on it. */
type TraceReadout = { view: Container; show(waypoint: Waypoint): void };
/** The trace's scene node. Its show function returns where the Atlanta marker is on screen. */
export type Trace = { view: Container; show(time: number): { x: number; y: number } };

/**
 * Seconds into the trace at which the pan across Eurasia ends: just before the line reaches London.
 * From then on the map pans across the Atlantic, until just before the line reaches New York.
 */
const eurasiaPanEnd = waypoints.london.arrival - .05;
/** Seconds into the trace at which the pan across the Atlantic ends. */
export const atlanticPanEnd = waypoints.newYork.arrival - .05;
/** Seconds into the trace at which the line reaches Atlanta, its last stop. */
export const traceEnd = waypoints.atlanta.arrival;

/** The lower-right display drawn in assets/images/desktop/trace-screen.svg. */
export const mapDisplayPosition = { x: 397, y: 391 };
/** A waypoint's name is bright on the display, and its last line, mostly the country, is a little dimmer. */
const nameFill = "#e3eeff", countryFill = "#c8dbf3";
/**
 * Where the first line starts on the display, and how far it is from the top of one line to the top of the next.
 * Two lines leave a margin around them. Three lines fill the display's height and stand closer together.
 */
const twoLines = { top: 9, pitch: 31 }, threeLines = { top: 2, pitch: 24 };

/** Builds the text lines that name the current waypoint on the lower-right display. */
function makeTraceReadout(): TraceReadout {
  const view = new Container({ label: "Trace waypoint", x: mapDisplayPosition.x, y: mapDisplayPosition.y });
  const lines = [nameFill, nameFill, countryFill].map(fill => view.addChild(makeTerminalText("", fill)));
  let shown: Waypoint | undefined;
  return {
    view,
    /** Writes the name of a waypoint onto the display. */
    show(waypoint: Waypoint): void {
      // The text is laid out again only when the trace reaches the next waypoint.
      if (waypoint === shown) return;
      shown = waypoint;
      const { name } = waypoint;
      const { top, pitch } = name.length > 2 ? threeLines : twoLines;
      // The last line of the name always takes the last, dimmer line. A name of two lines leaves the first one empty.
      const unused = lines.length - name.length;
      lines.forEach((line, i) => {
        line.text = name[i - unused] ?? "";
        line.position.set(9, top + pitch * (i - unused));
      });
    },
  };
}

/** The colors of the traced route: a red line with a thin, darker edge, as in the film. */
const routeFill = "#a7243d", routeEdge = "#4a101d";
/** How wide the red line is, and how wide the edge on each side of it, in pixels. */
const routeWidth = 3, routeEdgeWidth = 1;

/** Loads the atlas that makeTrace expects, at twice its size so it stays sharp when zoomed in. */
export function loadTraceMap(): Promise<Texture> {
  return loadTexture("images/desktop/trace-map.svg", 2);
}

/** Builds the clipped atlas viewport, the geographic route, and the waypoint readout. */
export function makeTrace(texture: Texture): Trace {
  const x = 4, y = 72, w = 632, h = 305;
  const view = new Container({ label: "Trace viewport" });
  const atlas = new Sprite(texture);
  const marks = new Graphics({ label: "Trace route" });
  const mask = new Graphics().rect(x, y, w, h).fill("white");
  const contents = new Container({ mask });
  const readout = makeTraceReadout();
  contents.addChild(atlas, marks);
  view.addChild(contents, mask, readout.view);

  return {
    view,
    /**
     * Projects the atlas and the completed part of the route.
     * @param time - Seconds since the trace started.
     * @returns The screen position of the Atlanta marker, where the trace ends.
     */
    show(time: number): { x: number; y: number } {
      // The crossing pulls back over the Atlantic and lands on the final view of the eastern USA
      // in one move. The pull-back reaches far enough north and east to keep Iceland in the frame
      // for about a second after the trace arrives there. The final view has no room for it.
      const crossing = smoothstep((time - eurasiaPanEnd) / (atlanticPanEnd - eurasiaPanEnd));
      const zoomOut = 4 * crossing * (1 - crossing);
      const center = 62 + 27 * (1 - smoothstep(time / eurasiaPanEnd)) - 148.5 * crossing - 21 * zoomOut;
      const longitudeSpan = 172 - 69 * crossing + 66 * zoomOut;
      const north = 84 - 25 * crossing + 10 * zoomOut;
      const south = 29 - 11 * crossing - 34 * zoomOut;
      const west = center - longitudeSpan / 2;
      const scaleX = w / longitudeSpan;
      const scaleY = h / (north - south);
      // Transform the atlas sprite under a fixed viewport mask. Route markers stay screen-sized.
      atlas.scale.set(scaleX / 2, scaleY / 2);
      atlas.position.set(x - (west + 180) * scaleX, y - (90 - north) * scaleY);
      const waypoint = route.findLastIndex(({ arrival }) => time >= arrival);
      readout.show(route[waypoint] ?? route[0]);
      const points = route.map(({ longitude, latitude }) => (
        { x: x + (longitude - west) * scaleX, y: y + (north - latitude) * scaleY }
      ));
      // The part of the route traced so far, ending at the moving head of the line.
      const path = [points[0]];
      for (let i = 1; i < points.length && time > route[i - 1].arrival; i++) {
        const previous = route[i - 1].arrival;
        const part = Math.min(1, (time - previous) / (route[i].arrival - previous));
        const from = points[i - 1], to = points[i];
        path.push({ x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part });
      }

      // Draw the whole route in the edge color first and then again, thinner, in the fill color.
      // The line and the dots then merge into one shape with a single dark edge around it.
      marks.clear();
      for (const [color, grow] of [[routeEdge, routeEdgeWidth], [routeFill, 0]] as const) {
        marks.moveTo(path[0].x, path[0].y);
        for (const point of path.slice(1)) marks.lineTo(point.x, point.y);
        marks.stroke({ color, width: routeWidth + 2 * grow, join: "round", cap: "round" });
        for (let i = 0; i <= waypoint; i++) {
          const radius = i === route.length - 1 ? 6.5 : 5.5;
          marks.circle(points[i].x, points[i].y, radius + grow).fill(color);
        }
      }
      const end = points[points.length - 1];
      return { x: end.x, y: end.y };
    },
  };
}
