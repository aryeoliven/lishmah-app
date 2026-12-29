import manifest from './manifest.json';

export type Point = [number, number, number];

/** The camera: field of view and tilt in degrees, scene width that fills the screen, height it looks at. */
export const FRAME = { fov: 18, pitch: 22, width: 6.95, lookY: 2.13 };
/** How far a completed stone sinks into the mountain. */
export const PRESS_DEPTH = 0.4;

const PITCH = (FRAME.pitch * Math.PI) / 180;

export const cameraDistance = (aspect: number) =>
  FRAME.width / aspect / 2 / Math.tan((FRAME.fov * Math.PI) / 360);

/** The point on a stone where its pearls sit: the lower edge of the front face. */
export function pearlAnchor(index: number, sunk: number): Point {
  const { center, size, yaw } = manifest.stones[index];
  return [
    center[0] + Math.sin(yaw) * size[2] * 0.52,
    center[1] - size[1] * 0.5,
    center[2] + Math.cos(yaw) * size[2] * 0.52 - sunk,
  ];
}

export const stoneCenter = (index: number, sunk: number): Point => {
  const { center, size } = manifest.stones[index];
  return [center[0], center[1], center[2] + size[2] * 0.4 - sunk];
};

export const SUMMIT: Point = [0, manifest.height + 1.5, 0];

/**
 * Where a point falls on the stage at rest, in stage widths from the stage's center.
 * Used by the still picture that stands in when 3D is not available.
 */
export function projectAtRest([x, y, z]: Point): { x: number; y: number } {
  const aspect = 430 / 932;
  const distance = cameraDistance(aspect);
  const dy = y - FRAME.lookY;
  const depth = distance - (dy * Math.sin(PITCH) + z * Math.cos(PITCH));
  const scale = distance / depth / FRAME.width;
  return { x: x * scale, y: -(dy * Math.cos(PITCH) - z * Math.sin(PITCH)) * scale };
}
