import manifest from './manifest.json';

export type Point = [number, number, number];

/** The camera: field of view and tilt in degrees, scene width that fills the screen, height it looks at. */
export const FRAME = { fov: 18, pitch: 22, width: 6.95, lookY: 2.13 };
/** How far a completed stone sinks into the mountain. */
export const PRESS_DEPTH = 0.15;

const PITCH = (FRAME.pitch * Math.PI) / 180;
/** Height of the scene on a 390 by 844 phone. Every window keeps its proportions. */
export const SCENE_HEIGHT = (FRAME.width * 844) / 390;

/** The flat picture shows a little more than the stage, to fill phones of every length. */
export const PICTURE_HEIGHT = 17;

export const cameraDistance = (aspect: number) =>
  Math.max(FRAME.width / aspect, SCENE_HEIGHT) / 2 / Math.tan((FRAME.fov * Math.PI) / 360);

export const stoneCenter = (index: number): Point => {
  const { center, size } = manifest.stones[index];
  return [center[0], center[1], center[2] + size[2] * 0.4];
};

export const SUMMIT: Point = [0, manifest.height + 0.75, 0];

/**
 * Where a point falls on the stage at rest, in units of the scene from the stage's center.
 * Used by the still picture that stands in when 3D is not available.
 */
export function projectAtRest([x, y, z]: Point): { x: number; y: number } {
  const distance = cameraDistance(390 / 844);
  const dy = y - FRAME.lookY;
  const depth = distance - (dy * Math.sin(PITCH) + z * Math.cos(PITCH));
  const scale = distance / depth;
  return { x: x * scale, y: -(dy * Math.cos(PITCH) - z * Math.sin(PITCH)) * scale };
}
