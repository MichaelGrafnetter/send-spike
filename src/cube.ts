// The rotating icon cube in the lower-left corner of the monitor.
// It makes one full turn at a time, each in the next direction of a fixed sequence.
// PixiJS 3D draws it where it is loaded. Elsewhere six skewed sprites draw the same picture, with or without WebGL.
import { loadTexture } from "./assets";
import { makeIcon2D, makeIcon3D, type Icon } from "./icon";
import { DPadState } from "./trace-screen";
import { Matrix, Sprite, type Texture } from "./pixi";
import type { Pixi3D } from "./pixi3d";

/**
 * Face artwork in assets/images/cube: the four sides in the order a turn to the left brings them to the front,
 * then the top and the bottom.
 */
const cubeFaceFiles = [
  "smiley.svg", "video-phone.svg", "starfleet.svg", "folder-glasses.svg",
  "masked-face.svg", "spiked-ball.svg",
];
/** The directions of the cube's turns, one after another. After the last one the sequence starts over. */
const turnSequence = [DPadState.Left, DPadState.Right, DPadState.Down, DPadState.Up];
/** How long one full turn takes, in seconds. The cube stretches or shortens it a little to fit the loop. */
const turnDuration = 4.5;
/** The resting pose, in radians: how far the top leans towards the viewer, and how far the front is turned aside. */
const restPitch = .12, restYaw = .35;
/** The cube is 2 units wide, and one unit takes this many pixels on screen. */
const unitSize = 25;
/** A quarter of a full turn, in radians. */
const quarterTurn = Math.PI / 2;

/** The cube's view with its fade, and the function that poses the cube and tells which way it is turning. */
export type Cube = Icon & { show(time: number): DPadState };
/**
 * A drawn cube in its resting lean, and the function that turns it, in radians:
 * spin to the right about its upright axis, and roll downwards about its side-to-side axis.
 */
type CubeBody = Icon & { pose: (spin: number, roll: number) => void };
/** A point of the cube: x to the right, y upwards, and z towards the viewer. */
type Point = readonly [x: number, y: number, z: number];

/** Loads the six face textures that makeCube expects, in the order of cubeFaceFiles. */
export function loadCubeFaces(): Promise<Texture[]> {
  return Promise.all(cubeFaceFiles.map(file => loadTexture(`images/cube/${file}`)));
}

/**
 * Builds the cube from its six faces, in 3D if PixiJS 3D is loaded and in 2D otherwise.
 * The cube rests leaning towards the viewer just enough for a sliver of its top to show that it is a cube.
 * From there it makes one full turn after another: to the left or right about its upright axis, or up or down
 * about its side-to-side axis. Both axes run through the middle of the cube and the middles of two opposite faces.
 * Every turn ends in the resting pose, and a whole number of turns fits the loop,
 * so the cube does not jump when the loop restarts.
 */
export function makeCube(pixi3d: Pixi3D | undefined, textures: readonly Texture[], loopDuration: number): Cube {
  const { pose, ...icon } = pixi3d ? makeCube3D(pixi3d, textures) : makeCube2D(textures);
  const turns = Math.round(loopDuration / turnDuration);

  return {
    ...icon,
    /** Poses the cube for a playhead position and returns the direction of the turn it is making. */
    show(time: number): DPadState {
      const turn = time / loopDuration * turns;
      const direction = turnSequence[Math.floor(turn) % turnSequence.length];
      const angle = turn % 1 * Math.PI * 2;
      // A turn to the right or down counts forwards from the resting pose, and a turn to the left or up backwards.
      pose(
        restYaw + (direction === DPadState.Right ? angle : direction === DPadState.Left ? -angle : 0),
        direction === DPadState.Down ? angle : direction === DPadState.Up ? -angle : 0,
      );
      return direction;
    },
  };
}

/**
 * Tells how a square that faces the viewer reaches its place as one of the cube's faces: it is pushed out to the
 * front, tilted about the X axis, then turned about the Y axis. The four sides turn to their places around the cube,
 * the fifth square tilts up onto the top, and the sixth down onto the bottom.
 */
function placeFace(index: number): { tilt: number; turn: number } {
  if (index < 4) return { tilt: 0, turn: index * quarterTurn };
  return { tilt: index === 4 ? -quarterTurn : quarterTurn, turn: 0 };
}

/** Builds the cube from six textured squares in a small 3D view. */
function makeCube3D(pixi3d: Pixi3D, textures: readonly Texture[]): CubeBody {
  const { Container3D, FlatMaterial, Mesh3D, PlaneGeometry } = pixi3d;
  const icon = makeIcon3D(pixi3d, "Rotating icon cube");
  icon.view.camera.useOrthographic(icon.view.width / 2 / unitSize);
  icon.view.camera.position.z = 5;

  // Three nested nodes, all centered on the cube. The outer one holds the lean. Inside it the cube spins left and
  // right about its own upright axis, and inside that it rolls up and down about its own side-to-side axis.
  const lean = new Container3D({ parent: icon.view.root, rotation: { x: restPitch, y: 0, z: 0 } });
  const spinner = new Container3D({ parent: lean });
  const roller = new Container3D({ parent: spinner });
  const square = new PlaneGeometry({ width: 2, height: 2, flipV: true });
  textures.forEach((texture, i) => {
    const { tilt, turn } = placeFace(i);
    const placed = new Container3D({ parent: roller, rotation: { x: tilt, y: turn, z: 0 } });
    placed.addChild(new Mesh3D({
      label: cubeFaceFiles[i], geometry: square, material: new FlatMaterial({ baseColorTexture: texture }),
      position: { x: 0, y: 0, z: 1 },
    }));
  });

  return {
    ...icon,
    /** Turns the two inner nodes. */
    pose(spin: number, roll: number): void {
      spinner.rotation.y = spin;
      roller.rotation.x = roll;
    },
  };
}

/**
 * Builds the cube from six sprites, one for each face.
 * Seen straight on and without perspective, a square face of a turned cube is a parallelogram on screen.
 * That is the shape a sprite takes when it is scaled and skewed, so three projected corners place each face exactly.
 */
function makeCube2D(textures: readonly Texture[]): CubeBody {
  const icon = makeIcon2D("Rotating icon cube");
  // The corners that place the square facing the viewer: its upper left, its upper right, and its lower left.
  const frontCorners: Point[] = [[-1, 1, 1], [1, 1, 1], [-1, -1, 1]];
  const faces = textures.map((texture, i) => {
    const { tilt, turn } = placeFace(i);
    return {
      sprite: icon.view.addChild(new Sprite({ label: cubeFaceFiles[i], texture })),
      corners: frontCorners.map(corner => turnAboutY(turnAboutX(corner, tilt), turn)),
    };
  });
  const transform = new Matrix();

  return {
    ...icon,
    /** Turns the corners of every face the way the 3D cube nests its turns, and lays each sprite over its face. */
    pose(spin: number, roll: number): void {
      for (const { sprite, corners } of faces) {
        // A point lands on screen at its x and y. The scene's y points up, and the screen's y points down.
        const [[originX, originY], [rightX, rightY], [downX, downY]] = corners.map(corner => {
          const [x, y] = turnAboutX(turnAboutY(turnAboutX(corner, roll), spin), restPitch);
          return [x * unitSize, -y * unitSize];
        });
        // The matrix takes the texture's upper-left corner to the first of the three corners,
        // and carries each pixel across and down the texture towards the other two.
        const { width, height } = sprite.texture;
        transform.set((rightX - originX) / width, (rightY - originY) / width,
          (downX - originX) / height, (downY - originY) / height, originX, originY);
        // A face that looks away from the viewer comes out mirrored, and one seen edge-on has no area.
        // Either way the cube hides it, and the faces in front never overlap.
        const { a, b, c, d } = transform;
        sprite.visible = a * d - b * c > .001;
        if (sprite.visible) sprite.setFromMatrix(transform);
      }
    },
  };
}

/** Turns a point about the X axis, which points to the right. A positive angle brings the top towards the viewer. */
function turnAboutX([x, y, z]: Point, angle: number): Point {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  return [x, y * cos - z * sin, y * sin + z * cos];
}

/** Turns a point about the Y axis, which points up. A positive angle brings the front to the right. */
function turnAboutY([x, y, z]: Point, angle: number): Point {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  return [x * cos + z * sin, y, z * cos - x * sin];
}
