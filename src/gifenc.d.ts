// Types for the parts of the gifenc package that spikeframes.ts uses. The package brings none of its own.
declare module "gifenc" {
  /** The colors of a GIF, each as its red, green, blue, and alpha bytes. */
  type Palette = number[][];

  /** Picks the colors that suit an image best, from its pixels as RGBA bytes. */
  export function quantize(pixels: Uint8ClampedArray, maxColors: number,
    options: { format: "rgba4444"; oneBitAlpha: boolean }): Palette;

  /** Replaces every pixel of an image with the number of the palette color nearest to it. */
  export function applyPalette(pixels: Uint8ClampedArray, palette: Palette, format: "rgba4444"): Uint8Array;

  /** Starts a GIF, to which frames are added until it is finished. */
  export function GIFEncoder(): {
    writeFrame(index: Uint8Array, width: number, height: number, options: {
      palette?: Palette; transparent: boolean; transparentIndex: number; delay: number; dispose: number;
    }): void;
    finish(): void;
    bytes(): Uint8Array;
  };
}
