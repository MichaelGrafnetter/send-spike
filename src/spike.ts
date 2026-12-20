// The rotating trace spike that replaces the icon cube while the trace map is up.
// PixiJS 3D draws it where it is loaded. Elsewhere a sprite shows frames that PixiJS 3D drew ahead of time.
import type { Scene3DSource } from "@pixi/3d";
import type { GifSource } from "pixi.js/gif";
import { loadGif, loadModel } from "./assets";
import { makeIcon2D, makeIcon3D, type Icon } from "./icon";
import { Sprite } from "./pixi";
import type { Pixi3D } from "./pixi3d";

/** The spike's view with its fade, and the function that poses the spike for a moment of its time on screen. */
export type Spike = Icon & { show(time: number): void };

/** The glTF clip that holds the orb's roll and the wave of retracting spikes. */
const clipName = "Roll and retract";
/** The orb has a radius of 1 unit, and one unit takes this many pixels on screen. */
const unitSize = 21;

/**
 * The frames in assets/images/icons/spike-frames.gif, which npm run render draws with makeSpike3D.
 * They are squares of this many pixels with the spike in the middle, and the first one shows the spike as it comes on.
 * There is one frame for each frame of the animation, and together they show one loop of the spike's motion.
 * After the last frame the first one follows again.
 */
export const spikeFrames = { perSecond: 24, size: 72 };

/** Loads the orb and its animation clip. */
export function loadSpikeModel(): Promise<Scene3DSource> {
  return loadModel("images/icons/spike.gltf");
}

/**
 * Loads the spike and builds it: from its model if PixiJS 3D is loaded, and from its GIF of frames otherwise.
 * Only PixiJS 3D can read the model, so which file to fetch and what to build from it is a single choice.
 */
export async function loadSpike(pixi3d: Pixi3D | undefined): Promise<Spike> {
  return pixi3d
    ? makeSpike3D(pixi3d, await loadSpikeModel())
    : makeSpike2D(await loadGif("images/icons/spike-frames.gif"));
}

/** Builds the blue iron orb with its brass spikes in a small 3D view, lit from the upper left. */
export function makeSpike3D(pixi3d: Pixi3D, source: Scene3DSource): Spike & { duration: number } {
  const { DirectionalLight, Model3D } = pixi3d;
  const icon = makeIcon3D(pixi3d, "Rotating trace spike", unitSize);
  icon.view.environment = { skyColor: 0xdfe8ff, groundColor: 0x30364a, intensity: .55 };
  // A light shines along its own -Z axis, away from the viewer. Turning it this way aims it down and to the right.
  icon.view.root.addChild(new DirectionalLight({ intensity: 3.2, rotation: { x: -.6, y: -.6, z: 0 } }));

  const model = new Model3D({ source, parent: icon.view.root, autoUpdate: false });
  const motion = model.player?.getState(clipName);
  if (!motion) throw new Error(`The spike model has no "${clipName}" animation.`);
  const { duration } = motion.animation;

  return {
    ...icon,
    duration,
    /** Samples the clip at the requested time, so it follows pauses and seeks. */
    show(time: number): void {
      motion.gotoAndStop(time % duration);
    },
  };
}

/**
 * Builds the spike as a sprite that shows one frame of the GIF at a time.
 * The GIF does not play by its own clock: the playhead picks the frame, so the spike follows a pause or a seek.
 * The frames hold one loop of the motion, so they start over for as long as the spike stays on screen.
 */
function makeSpike2D(frames: GifSource): Spike {
  const icon = makeIcon2D("Rotating trace spike");
  const sprite = icon.view.addChild(new Sprite({ texture: frames.textures[0], anchor: .5 }));

  return {
    ...icon,
    /** Shows the frame for the requested time on screen. */
    show(time: number): void {
      sprite.texture = frames.textures[Math.floor(time * spikeFrames.perSecond) % frames.totalFrames];
    },
  };
}
