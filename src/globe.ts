// The Earth on the satellite display, seen from above the Gulf of Alaska.
import type { GifSource } from "pixi.js/gif";
import { loadGif, loadModel } from "./assets";
import { type Container, Sprite } from "./pixi";
import type { Pixi3D } from "./pixi3d";

/** The sphere's view and the function that samples its rotation at a playhead time. */
export type Globe = { view: Container; show(time: number): void };

/** Dimensions and sampling rate for the fallback on renderers without WebGL 2. */
export const globeFrames = { size: 364, perSecond: 24 };

/** Builds the tilted Earth with a perspective camera three Earth radii from its center. */
export async function makeGlobe3D(pixi3d: Pixi3D): Promise<Globe> {
  const { Model3D, View3D } = pixi3d;
  const { size } = globeFrames;
  const view = new View3D({ label: "Earth", width: size, height: size, anchor: .5 });
  const source = await loadModel("images/desktop/globe.gltf");
  const model = new Model3D({ source, parent: view.root, autoUpdate: false });
  view.camera = model.cameras[0];
  const clips = ["Earth rotation", "Petya orbit", "Mischa orbit"].map(name => {
    const clip = model.player?.getState(name);
    if (!clip) throw new Error(`The globe model has no "${name}" animation.`);
    return clip;
  });
  return {
    view,
    /** Negative playhead times on the returning slide sample the end of each clip. */
    show(time: number): void {
      for (const clip of clips) {
        const { duration } = clip.animation;
        clip.gotoAndStop(((time % duration) + duration) % duration);
      }
    },
  };
}

/** Loads the live mesh or its pre-rendered frames for a renderer without WebGL 2. */
export async function loadGlobe(pixi3d: Pixi3D | undefined, slideDuration: number): Promise<Globe> {
  return pixi3d
    ? makeGlobe3D(pixi3d)
    : makeGlobe2D(await loadGif("images/desktop/globe-frames.gif"), slideDuration);
}

/** Builds the Earth as a sprite whose frame follows the playhead. */
function makeGlobe2D(frames: GifSource, slideDuration: number): Globe {
  const view = new Sprite({ label: "Earth", anchor: .5, texture: frames.textures[0] });
  return {
    view,
    /** The first frame starts the slide back into view before the loop restarts. */
    show(time: number): void {
      const index = Math.floor((time + slideDuration) * globeFrames.perSecond);
      view.texture = frames.textures[Math.max(0, Math.min(frames.totalFrames - 1, index))];
    },
  };
}
