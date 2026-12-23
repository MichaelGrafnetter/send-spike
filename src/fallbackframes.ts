// Draws fallback frames from the live meshes for render.mjs.
import { GIFEncoder, applyPalette, quantize } from "gifenc";
import { globeFrames, makeGlobe3D } from "./globe";
import { slideDuration, trackerDuration } from "./orbit-screen";
import { Application } from "./pixi";
import { loadPixi3D } from "./pixi3d";
import { loadSpikeModel, makeSpike3D, spikeFrames } from "./spike";

/** Draws the visible part of the Earth's turn or one cycle of the spike for the canvas renderer. */
export async function renderFrames(object: "spike" | "globe"): Promise<string> {
  const { perSecond, size } = object === "spike" ? spikeFrames : globeFrames;
  const pixi3d = await loadPixi3D();
  if (!pixi3d) throw new Error("The fallback frame renderer requires WebGL 2.");
  const app = new Application();
  await app.init({
    width: size, height: size, autoStart: false, antialias: false, backgroundAlpha: 0, preference: "webgl",
  });
  const start = object === "globe" ? -slideDuration : 0;
  const scene = object === "spike"
    ? makeSpike3D(pixi3d, await loadSpikeModel())
    : { ...await makeGlobe3D(pixi3d), duration: trackerDuration - start };
  const count = object === "spike" ? Math.round(scene.duration * perSecond) : Math.ceil(scene.duration * perSecond);
  scene.view.position.set(size / 2);
  app.stage.addChild(scene.view);

  // The frames are collected below one another on a tall canvas, so that their pixels follow one another too.
  const strip = document.createElement("canvas");
  strip.width = size;
  strip.height = count * size;
  const pen = strip.getContext("2d");
  if (!pen) throw new Error("This browser has no 2D canvas to collect the frames on.");
  for (let i = 0; i < count; i++) {
    scene.show(start + i / perSecond);
    app.render();
    // The freshly drawn frame is copied at once, before the browser clears the stage for the next one.
    pen.drawImage(app.canvas, 0, i * size);
  }
  const pixels = pen.getImageData(0, 0, strip.width, strip.height).data;

  // A GIF has at most 256 colors, and one of them is see-through. They are picked once from all of the frames,
  // so the GIF stores a single palette. The spike's edge is not smoothed, so each pixel is either solid or clear.
  const format = "rgba4444";
  const palette = quantize(pixels, 256, { format, oneBitAlpha: true });
  const transparentIndex = palette.findIndex(([, , , alpha]) => alpha === 0);
  // From here on each pixel is the number of its color in the palette.
  const indexed = applyPalette(pixels, palette, format);
  const gif = GIFEncoder();
  const frameLength = size * size;
  for (let i = 0; i < count; i++) {
    gif.writeFrame(indexed.subarray(i * frameLength, (i + 1) * frameLength), size, size, {
      // The palette of the first frame serves all of them.
      palette: i === 0 ? palette : undefined,
      transparent: true, transparentIndex,
      // A GIF counts its delays in hundredths of a second, so on its own it plays a little fast.
      // The animation picks the frames itself and never reads the delay.
      delay: 1000 / perSecond,
      // Clear each frame before the next one, or the spikes would pile up through the clear pixels.
      dispose: 2,
    });
  }
  gif.finish();
  // The bytes travel to render.mjs as text, one character for each byte, packed in base64.
  return btoa(Array.from(gif.bytes(), byte => String.fromCharCode(byte)).join(""));
}
