/**
 * The parts of PixiJS that the animation uses, gathered in one place.
 * The build puts them into the script from node_modules, and leaves out the parts that nothing uses.
 */
export {
  AlphaFilter, Application, Assets, Container, FillGradient, Graphics, GraphicsContext, Matrix, Sprite,
  Text as PixiText, Texture, UPDATE_PRIORITY, type ColorSource,
} from "pixi.js";
