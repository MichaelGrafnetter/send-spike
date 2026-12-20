// The page script that draws the spike frames for npm run render. render.mjs bundles it and runs it in a headless browser.
// It draws the 3D spike frame by frame into the GIF that the animation shows where PixiJS 3D cannot run.
import { GIFEncoder, applyPalette, quantize } from "gifenc";
import { Application } from "./pixi";
import { loadPixi3D } from "./pixi3d";
import { loadSpikeModel, makeSpike3D, spikeFrames } from "./spike";

/** Draws every frame of the spike and returns a GIF that holds them all, as base64 text. */
export async function renderSpikeFrames(): Promise<string> {
  const { perSecond, size } = spikeFrames;
  const pixi3d = await loadPixi3D();
  if (!pixi3d) throw new Error("This browser has no WebGL 2 to draw the spike with.");
  // The stage is one transparent frame, with the spike in its middle.
  const app = new Application();
  await app.init({
    width: size, height: size, autoStart: false, antialias: false, backgroundAlpha: 0, preference: "webgl",
  });
  const spike = makeSpike3D(pixi3d, await loadSpikeModel());
  const count = Math.round(spike.duration * perSecond);
  spike.view.position.set(size / 2);
  app.stage.addChild(spike.view);

  // The frames are collected below one another on a tall canvas, so that their pixels follow one another too.
  const strip = document.createElement("canvas");
  strip.width = size;
  strip.height = count * size;
  const pen = strip.getContext("2d");
  if (!pen) throw new Error("This browser has no 2D canvas to collect the frames on.");
  for (let i = 0; i < count; i++) {
    spike.show(i / perSecond);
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
