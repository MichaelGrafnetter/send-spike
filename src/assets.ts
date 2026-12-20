// Where the artwork, the model, and the font live under the web root, and how PixiJS loads them.
import type { Scene3DSource } from "@pixi/3d";
// The GIF add-on teaches the PixiJS asset loader to read a GIF. Importing it is enough to switch it on.
import "pixi.js/gif";
import type { GifSource } from "pixi.js/gif";
import { Assets, type Texture } from "./pixi";

/** The folder that holds the artwork and the font, relative to the page. */
const assetRoot = "assets";

/**
 * Loads a texture through the PixiJS asset loader.
 * @param path - Where the image is under the asset root, for example "images/icons/boris.png".
 * @param resolution - How many pixels the image is drawn with for each of its own units.
 */
export function loadTexture(path: string, resolution = 1): Promise<Texture> {
  return Assets.load<Texture>({ src: `${assetRoot}/${path}`, data: { resolution } });
}

/**
 * Loads a 3D model in the glTF format through the PixiJS asset loader, which PixiJS 3D teaches to read it.
 * @param path - Where the model is under the asset root, for example "images/icons/spike.gltf".
 */
export function loadModel(path: string): Promise<Scene3DSource> {
  return Assets.load<Scene3DSource>(`${assetRoot}/${path}`);
}

/**
 * Loads an animated GIF through the PixiJS asset loader, which gives each of its frames a texture of its own.
 * @param path - Where the GIF is under the asset root, for example "images/icons/spike-frames.gif".
 */
export function loadGif(path: string): Promise<GifSource> {
  return Assets.load<GifSource>(`${assetRoot}/${path}`);
}

/**
 * Loads a font file and registers it with the browser under a family name.
 * @param path - Where the font is under the asset root, for example "fonts/VT323-Regular.woff2".
 * @param family - The name that text asks for the font by.
 * @param weight - The weight that the file holds. Text that asks for another weight of the family
 * gets this one, made heavier by the browser where it asked for bold.
 */
export async function loadFont(path: string, family: string, weight: "normal" | "bold" = "normal"): Promise<void> {
  await Assets.load({ src: `${assetRoot}/${path}`, data: { family, weights: [weight] } });
}
