/**
 * PixiJS 3D, which draws the icon cube and the trace spike. It needs WebGL 2, and on a WebGL 1 renderer
 * it stops the renderer from starting. So the page starts it only where WebGL 2 is available.
 * Elsewhere the cube and the spike are drawn in 2D, which looks the same.
 */

/** Everything that PixiJS 3D exports. The modules that draw in 3D receive it instead of importing it. */
export type Pixi3D = typeof import("@pixi/3d");

/**
 * Loads PixiJS 3D if the browser can create a WebGL 2 context, and leaves it out otherwise.
 * Call this before the renderer starts: PixiJS 3D adds its parts to every renderer that starts after it loads.
 */
export async function loadPixi3D(): Promise<Pixi3D | undefined> {
  // Some browsers know WebGL 2 but run on a graphics chip that only offers WebGL 1, so only a real context tells.
  const context = document.createElement("canvas").getContext("webgl2");
  if (!context) return undefined;
  // The test context has done its job. Give it back at once, since a page may only hold a few.
  context.getExtension("WEBGL_lose_context")?.loseContext();
  // The build puts PixiJS 3D into the script, but none of it runs before this import asks for it.
  return import("@pixi/3d");
}
