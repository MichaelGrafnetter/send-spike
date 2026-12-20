// The small view in the lower-left corner of the monitor, where the icon cube and the trace spike take turns.
// It is a 3D view where PixiJS 3D is loaded, and a plain container elsewhere.
import type { View3D } from "@pixi/3d";
import { AlphaFilter, Container } from "./pixi";
import type { Pixi3D } from "./pixi3d";

/** A view on the stage and the function that makes it more or less transparent. */
export type Icon = { view: Container; fade(opacity: number): void };

/** The middle of the view on the monitor. */
const viewX = 72, viewY = 428;
/**
 * A 3D view is a square window on the stage, wide enough for its object at any angle.
 * Around the object it is transparent.
 */
const viewSize = 96;

/**
 * Creates a 3D view with a camera that looks straight at the middle of its scene, without perspective.
 * @param pixi3d - The loaded PixiJS 3D library.
 * @param label - The name of the view in the scene graph.
 * @param unitSize - How many screen pixels one unit of the 3D scene takes.
 */
export function makeIcon3D(pixi3d: Pixi3D, label: string, unitSize: number): Icon & { view: View3D } {
  const view = new pixi3d.View3D({ label, width: viewSize, height: viewSize, anchor: .5, x: viewX, y: viewY });
  // An orthographic camera is sized by half the width that it shows, in units of the scene.
  view.camera.useOrthographic(viewSize / 2 / unitSize);
  view.camera.position.z = 5;
  // A 3D view ignores its own alpha, so a filter fades its finished picture instead.
  const fader = new AlphaFilter();
  view.filters = [fader];

  return {
    view,
    /** Shows the view at an opacity from 0, which hides it, to 1. */
    fade(opacity: number): void {
      fader.alpha = opacity;
      view.visible = opacity > 0;
    },
  };
}

/**
 * Creates a plain container in the same place, for an icon that is drawn in 2D around its own origin.
 * @param label - The name of the container in the scene graph.
 */
export function makeIcon2D(label: string): Icon {
  const view = new Container({ label, x: viewX, y: viewY });

  return {
    view,
    /** Shows the view at an opacity from 0, which hides it, to 1. */
    fade(opacity: number): void {
      view.alpha = opacity;
      view.visible = opacity > 0;
    },
  };
}
