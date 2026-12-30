import type { MountainScene } from './MountainScene';
import ground from './files/ground.webp?url';
import lightIn from './files/light-in.webp?url';
import lightOut from './files/light-out.webp?url';
import mesh from './files/mountain.gz.bin?url';
import rocks from './files/rocks.webp?url';
import sky from './files/sky.webp?url';

/** The downloaded files of the scene: the packed mesh and the pictures. */
export interface MountainFiles {
  mesh: Blob;
  rocks: Blob;
  lightOut: Blob;
  lightIn: Blob;
  ground: Blob;
  sky: Blob;
}

async function download(url: string): Promise<Blob> {
  // Low: the app itself and the opening come first
  const response = await fetch(url, { priority: 'low' });
  if (!response.ok) throw new Error(`Mountain file ${url}: ${response.status}`);
  return response.blob();
}

async function downloadAll(): Promise<MountainFiles> {
  const [meshFile, ...maps] = await Promise.all(
    [mesh, rocks, lightOut, lightIn, ground, sky].map(download)
  );
  return {
    mesh: meshFile,
    rocks: maps[0],
    lightOut: maps[1],
    lightIn: maps[2],
    ground: maps[3],
    sky: maps[4],
  };
}

let loading: Promise<MountainScene> | null = null;
let ready = false;

/**
 * Loads the 3D scene once: its code, in its own chunk, together with its files. `main.tsx` calls
 * it as soon as the app opens. A failed load is tried again on the next call.
 */
export function loadMountain(): Promise<MountainScene> {
  loading ??= Promise.all([import('./MountainScene'), downloadAll()])
    .then(([module, files]) => module.MountainScene.load(files))
    .then((scene) => {
      ready = true;
      return scene;
    })
    .catch((error: unknown) => {
      loading = null;
      throw error;
    });
  return loading;
}

export const isMountainReady = () => ready;
