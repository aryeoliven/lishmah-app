import * as THREE from 'three';
import { carvedWord } from './carvedLetters';
import { Celebration } from './celebration';
import { Climber } from './climber';
import { cameraDistance, FRAME, PRESS_DEPTH, stoneCenter, SUMMIT, type Point } from './framing';
import type { MountainFiles } from './loadMountain';
import manifest from './manifest.json';
import {
  CLOUD_VERTEX,
  FIGURE_VERTEX,
  FLAT_FRAGMENT,
  GROUND_VERTEX,
  groundFragment,
  MOUNTAIN_FRAGMENT,
  MOUNTAIN_VERTEX,
  PAINTED_VERTEX,
  ROCK_FRAGMENT,
  ROCK_VERTEX,
  SKY_FRAGMENT,
  SKY_VERTEX,
} from './shaders';

const STONES = manifest.stones.length;
const TURN = Math.PI * 2;
const MIN_ZOOM = 0.75;
const MAX_ZOOM = 4;
/** From here on the title and the menu give way to the mountain. */
const CLOSE_UP = 1.15;
/** Entering a stone: how close the camera comes, when it is there and the stone sinks, and how
 *  long after that the study opens. */
const ENTRY_ZOOM = 2.4;
const ENTRY_SINKS_MS = 450;
const ENTRY_OPENS_MS = 450;
/** Seconds without a touch before the mountain turns back to its front. */
const REST_AFTER = 5;
/** Seconds without a touch before a close-up ends, so the menu always comes back. */
const CLOSE_UP_ENDS_AFTER = 8;
/** Frames per second while nothing but the clouds moves. */
const IDLE_FPS = 30;
/** Height of the carved letters on the 512 by 160 label. */
const LETTER_HEIGHT = 74;

interface MeshInfo {
  vertices: number;
  index: { offset: number; count: number };
  attributes: Record<
    string,
    { offset: number; size: number; type: string; min?: number[]; span?: number[] }
  >;
}

export interface Week {
  /** Completed, by stone, from the first day up. */
  completed: boolean[];
  /** The stone that invites a tap, or null when it is already completed. */
  todayIndex: number | null;
  labels: string[];
}

/** A place on the stage, in CSS pixels from its top left corner. */
export interface Anchor {
  x: number;
  y: number;
}

/** What the title and the menu, which lie over the scene, answer to. */
export type Mood = 'calm' | 'close-up' | 'entering' | 'storm';

export interface MountainHandlers {
  onTapStone: (index: number) => void;
  onTapSummit: () => void;
  /** After every drawn frame, for the HTML that rides on the scene. */
  onFrame: (stones: Anchor[], summit: Anchor) => void;
  onMood: (mood: Mood) => void;
}

interface Stone {
  group: THREE.Group;
  body: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  label: THREE.CanvasTexture;
  labelKey: string;
  sunk: number;
  speed: number;
  tint: number;
  active: number;
}

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function readGeometry(buffer: ArrayBuffer, info: MeshInfo): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(
    new THREE.BufferAttribute(new Uint16Array(buffer, info.index.offset, info.index.count), 1)
  );
  for (const [name, a] of Object.entries(info.attributes)) {
    const length = info.vertices * a.size;
    if (a.type === 'u8') {
      geometry.setAttribute(
        name,
        new THREE.BufferAttribute(new Uint8Array(buffer, a.offset, length), a.size, name === 'color')
      );
      continue;
    }
    const packed = new Uint16Array(buffer, a.offset, length);
    const values = new Float32Array(length);
    for (let i = 0; i < length; i++) {
      const axis = i % a.size;
      values[i] = (a.min?.[axis] ?? 0) + (packed[i] / 65535) * (a.span?.[axis] ?? 1);
    }
    geometry.setAttribute(name, new THREE.BufferAttribute(values, a.size));
  }
  return geometry;
}

/** The mesh is stored compressed, because the server does not compress this kind of file. */
async function unpack(file: Blob): Promise<ArrayBuffer> {
  if ('DecompressionStream' in window) {
    return new Response(file.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  // iPhones before iOS 16.4
  const { gunzipSync } = await import('three/examples/jsm/libs/fflate.module.js');
  const bytes: Uint8Array = gunzipSync(new Uint8Array(await file.arrayBuffer()));
  return bytes.slice().buffer as ArrayBuffer;
}

async function readTexture(file: Blob): Promise<THREE.Texture> {
  const url = URL.createObjectURL(file);
  try {
    const map = await new THREE.TextureLoader().loadAsync(url);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return map;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Splits shared corners, so every facet gets its own flat normal. */
function faceted(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const flat = geometry.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

/** Gives every corner of a lump of cloud the middle of its lump, which it grows from. */
function withMiddles(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const at = geometry.attributes.position;
  const lump = geometry.attributes.lump;
  const sums = new Map<number, [number, number, number, number]>();
  for (let i = 0; i < at.count; i++) {
    const sum = sums.get(lump.getX(i)) ?? [0, 0, 0, 0];
    sum[0] += at.getX(i);
    sum[1] += at.getY(i);
    sum[2] += at.getZ(i);
    sum[3] += 1;
    sums.set(lump.getX(i), sum);
  }
  const middles = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) {
    const [x, y, z, count] = sums.get(lump.getX(i))!;
    middles.set([x / count, y / count, z / count], i * 3);
  }
  geometry.setAttribute('middle', new THREE.BufferAttribute(middles, 3));
  return geometry;
}

/**
 * Mount Sinai: the live scene behind the path screen. One scene serves the whole session.
 * The screen attaches it on entry and detaches it on exit, and nothing is drawn in between.
 */
export class MountainScene {
  readonly canvas = document.createElement('canvas');

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(FRAME.fov, 1, 0.5, 80);
  private readonly raycaster = new THREE.Raycaster();
  private readonly mountain: THREE.Mesh;
  private readonly summit: THREE.Mesh[];
  private readonly climber: Climber;
  private readonly celebration = new Celebration();
  private readonly cloudUniforms = { time: { value: 6 }, gust: { value: 0 } };
  private readonly resolution = { value: new THREE.Vector2(1, 1) };
  private readonly stones: Stone[];
  private readonly turnUniform = { value: 0 };
  private readonly pressedUniform = { value: new Array<number>(STONES).fill(0) };
  private readonly pulseUniform = { value: new THREE.Vector4(0, 0, 0, 9) };
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  private host: HTMLElement | null = null;
  private handlers: MountainHandlers | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private frameRequest = 0;
  private lastFrame = 0;
  private weekTimer = 0;
  private hasWeek = false;
  /** The stone on its way to open. Touches wait until it does. */
  private entry: { index: number; closeUp: boolean; pressed: boolean; timer: number } | null = null;
  /** The stone whose storm already began, so a redraw of the screen does not begin it again. */
  private celebrated: number | null = null;
  private mood: Mood = 'calm';
  private week: Week = { completed: new Array(STONES).fill(false), todayIndex: null, labels: [] };

  private width = 1;
  private height = 1;
  private distance = 1;
  private time = 0;
  private idle = REST_AFTER;
  private turn = 0;
  private turnSpeed = 0;
  private zoom = 1;
  private zoomTarget = 1;
  private readonly pan = new THREE.Vector2();
  private readonly panTarget = new THREE.Vector2();

  private readonly pointers = new Map<number, [number, number]>();
  private travelled = 0;
  private pinch = 0;

  static async load(files: MountainFiles): Promise<MountainScene> {
    const [buffer, rocks, lightOut, lightIn, ground, sky] = await Promise.all([
      unpack(files.mesh),
      readTexture(files.rocks),
      readTexture(files.lightOut),
      readTexture(files.lightIn),
      readTexture(files.ground),
      readTexture(files.sky),
      document.fonts?.load('40px "Secular One"', 'שלישי').catch(() => undefined),
    ]);
    const mountain = new MountainScene(buffer, { rocks, lightOut, lightIn, ground, sky });
    // The shaders are prepared before the first frame, so the opening keeps moving
    await mountain.renderer.compileAsync(mountain.scene, mountain.camera);
    return mountain;
  }

  private constructor(
    buffer: ArrayBuffer,
    maps: Record<'rocks' | 'lightOut' | 'lightIn' | 'ground' | 'sky', THREE.Texture>
  ) {
    const mesh = (info: unknown) => readGeometry(buffer, info as MeshInfo);
    const { storm, flash, source, seed, fear } = this.celebration;
    const light = { storm, flash };
    maps.sky.minFilter = THREE.LinearFilter;
    maps.sky.generateMipmaps = false;
    const sky = { ...light, source, seed, paperMap: { value: maps.sky }, res: this.resolution };

    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.canvas.className =
      'absolute inset-0 w-full h-full touch-none cursor-grab active:cursor-grabbing';
    this.canvas.setAttribute('aria-hidden', 'true');

    const backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: sky,
        depthTest: false,
        depthWrite: false,
        vertexShader: SKY_VERTEX,
        fragmentShader: SKY_FRAGMENT,
      })
    );
    backdrop.frustumCulled = false;
    backdrop.renderOrder = -9;

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(manifest.groundSize, manifest.groundSize),
      new THREE.ShaderMaterial({
        uniforms: { ...sky, map: { value: maps.ground } },
        vertexShader: GROUND_VERTEX,
        fragmentShader: groundFragment(manifest.groundSize),
      })
    );
    ground.rotation.x = -Math.PI / 2;

    this.mountain = new THREE.Mesh(
      faceted(mesh(manifest.mountain)),
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        vertexColors: true,
        uniforms: {
          ...light,
          lightOut: { value: maps.lightOut },
          lightIn: { value: maps.lightIn },
          turn: this.turnUniform,
          pressed: this.pressedUniform,
          pulse: this.pulseUniform,
          stones: { value: manifest.stones.map((s) => new THREE.Vector3(...(s.center as Point))) },
        },
        vertexShader: MOUNTAIN_VERTEX,
        fragmentShader: MOUNTAIN_FRAGMENT,
      })
    );

    // The first seven rocks are the stones; then the two tablets and the summit slab
    const rocks = manifest.rocks.map(
      (info, i) =>
        new THREE.Mesh(
          mesh(info),
          new THREE.ShaderMaterial({
            uniforms: {
              ...light,
              map: { value: maps.rocks },
              done: { value: 0 },
              today: { value: 0 },
              glow: { value: 0 },
              offset: { value: i * 1.7 },
              turn: this.turnUniform,
            },
            vertexShader: ROCK_VERTEX,
            fragmentShader: ROCK_FRAGMENT,
          })
        )
    );
    this.summit = rocks.slice(STONES);
    this.summit[2].scale.set(0.955, 1, 0.955);
    this.stones = rocks.slice(0, STONES).map((body, i) => this.makeStone(body, i));

    const painted = (vertexShader: string, extra = {}) =>
      new THREE.ShaderMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        uniforms: { ...light, ...extra },
        vertexShader,
        fragmentShader: FLAT_FRAGMENT,
      });
    const clouds = new THREE.Mesh(
      withMiddles(mesh(manifest.clouds)),
      painted(CLOUD_VERTEX, this.cloudUniforms)
    );
    clouds.frustumCulled = false;
    const fence = new THREE.Mesh(mesh(manifest.fence), painted(PAINTED_VERTEX));

    this.climber = new Climber(this.stones.map((s) => s.body), light);
    this.scene.add(backdrop, ground, this.mountain, ...this.summit, clouds, fence);
    this.scene.add(...this.stones.map((s) => s.group), this.climber.figure);
    this.scene.add(...this.makeCrowd(buffer, mesh, { ...light, fear }), ...this.celebration.objects);

    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerEnd);
    this.canvas.addEventListener('pointercancel', this.onPointerEnd);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    this.canvas.addEventListener('dblclick', this.resetView);
  }

  // ---- Building ----

  private makeStone(body: Stone['body'], index: number): Stone {
    const { center, yaw } = manifest.stones[index];
    const middle = new THREE.Vector3(...(center as Point));
    const facing = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const side = new THREE.Vector3(facing.z, 0, -facing.x);

    // The name sits just above the highest point of the chiselled front
    let front = 0;
    for (let u = -0.28; u <= 0.281; u += 0.04) {
      for (let v = -0.07; v <= 0.071; v += 0.035) {
        const from = middle.clone().addScaledVector(side, u).addScaledVector(facing, 3);
        from.y += v;
        this.raycaster.set(from, facing.clone().negate());
        const hit = this.raycaster.intersectObject(body)[0];
        if (hit) front = Math.max(front, 3 - hit.distance);
      }
    }

    const image = document.createElement('canvas');
    image.width = 512;
    image.height = 160;
    const label = new THREE.CanvasTexture(image);
    label.colorSpace = THREE.SRGBColorSpace;
    label.anisotropy = 8;
    const name = new THREE.Mesh(
      new THREE.PlaneGeometry(0.8, 0.25),
      new THREE.MeshBasicMaterial({
        map: label,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      })
    );
    name.position.copy(middle).addScaledVector(facing, front + 0.003);
    name.rotation.y = yaw;

    const group = new THREE.Group();
    group.add(body, name);
    return { group, body, label, labelKey: '', sunk: 0, speed: 0, tint: 0, active: 0 };
  }

  private drawLabel(stone: Stone, text: string, done: boolean) {
    const key = `${text}|${done}`;
    if (stone.labelKey === key) return;
    stone.labelKey = key;
    const image = stone.label.image as HTMLCanvasElement;
    const pen = image.getContext('2d');
    if (!pen) return;
    pen.clearRect(0, 0, image.width, image.height);
    const x = image.width / 2;
    const middle = image.height / 2;
    const word = carvedWord(text, x, middle, LETTER_HEIGHT);
    // A name with letters that were never carved is written in the app's font
    pen.textAlign = 'center';
    pen.direction = 'rtl';
    pen.font = `92px ${token('--font-ui')}`;
    const base = middle + pen.measureText('ח').actualBoundingBoxAscent / 2;
    const write = (drop: number) => {
      if (!word) {
        pen.fillText(text, x, base + drop);
        return;
      }
      pen.save();
      pen.translate(0, drop);
      pen.fill(word);
      pen.restore();
    };
    if (!done) {
      // A lit lower edge makes the name look carved
      pen.globalAlpha = 0.55;
      pen.fillStyle = token('--color-white');
      write(3);
      pen.globalAlpha = 1;
    }
    pen.fillStyle = token(done ? '--color-white' : '--color-ink');
    write(0);
    stone.label.needsUpdate = true;
  }

  private makeCrowd(
    buffer: ArrayBuffer,
    mesh: (info: unknown) => THREE.BufferGeometry,
    uniforms: Record<string, THREE.IUniform>
  ) {
    const { offset, count, stride } = manifest.people;
    const people = new Float32Array(buffer, offset, count * stride);
    const matrix = new THREE.Matrix4();
    const turn = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: FIGURE_VERTEX,
      fragmentShader: FLAT_FRAGMENT,
    });
    return manifest.figures.map((info, figure) => {
      const members: number[] = [];
      for (let i = 0; i < count; i++) if (people[i * stride + 3] === figure) members.push(i * stride);
      const crowd = new THREE.InstancedMesh(faceted(mesh(info)), material, members.length);
      members.forEach((at, i) => {
        const [x, z, angle, , scale, cloth] = people.subarray(at, at + stride);
        matrix.compose(
          new THREE.Vector3(x, 0, z),
          turn.setFromAxisAngle(up, angle),
          new THREE.Vector3(scale, scale, scale)
        );
        crowd.setMatrixAt(i, matrix);
        crowd.setColorAt(i, new THREE.Color().fromArray(manifest.cloth[cloth]));
      });
      crowd.frustumCulled = false;
      return crowd;
    });
  }

  // ---- What the screen uses ----

  attach(host: HTMLElement, handlers: MountainHandlers) {
    this.detach();
    this.host = host;
    this.handlers = handlers;
    host.prepend(this.canvas);
    this.resetView();
    this.zoom = 1;
    this.turn = 0;
    this.pan.set(0, 0);
    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(host);
    this.resize();
    this.lastFrame = performance.now();
    this.frameRequest = requestAnimationFrame(this.loop);
  }

  detach() {
    cancelAnimationFrame(this.frameRequest);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    if (this.weekTimer) {
      // Left before the stone sank: next time it is simply in its place
      window.clearTimeout(this.weekTimer);
      this.weekTimer = 0;
      this.hasWeek = false;
    }
    if (this.entry) window.clearTimeout(this.entry.timer);
    this.entry = null;
    this.setMood('calm');
    this.pointers.clear();
    this.canvas.remove();
    this.host = null;
    this.handlers = null;
  }

  /** `celebrate` is the stone that was just completed, for the first time or again: it sinks after
   *  `delay` ms, with a storm above the mountain, and the climber goes on to the next one. */
  setWeek(next: Week, celebrate: number | null = null, delay = 0) {
    window.clearTimeout(this.weekTimer);
    this.weekTimer = 0;
    if (celebrate === null) this.celebrated = null;
    if (celebrate === null || celebrate === this.celebrated) {
      const jump = !this.hasWeek || this.reducedMotion.matches;
      this.week = next;
      this.hasWeek = true;
      this.placeClimber(false);
      if (jump) this.settle();
      return;
    }
    if (!this.hasWeek) {
      this.week = { ...next, completed: next.completed.map((c, i) => c && i !== celebrate) };
      this.hasWeek = true;
      // It begins on the stone that is about to sink
      this.climber.setGoal(celebrate, false, false);
      this.settle();
    }
    this.weekTimer = window.setTimeout(() => {
      this.weekTimer = 0;
      this.celebrated = celebrate;
      this.week = next;
      const still = this.reducedMotion.matches;
      const center = new THREE.Vector3(...(manifest.stones[celebrate].center as Point));
      if (still) this.settle();
      else {
        this.stones[celebrate].speed += 3.2;
        this.pulseUniform.value.set(center.x, center.y, center.z, 0);
      }
      this.celebration.start(center, {
        last: next.completed.every(Boolean),
        turn: this.turn,
        aspect: this.width / this.height,
        distance: this.distance,
        still,
      });
      this.placeClimber(!still);
    }, delay);
  }

  /** A locked stone answers with a small push and stays where it is. */
  nudge(index: number) {
    if (!this.reducedMotion.matches) this.stones[index].speed += 1.1;
  }

  /** The stone sinks, and then `onOpen` runs. With `closeUp` the camera first comes close to it.
   *  Leaving the screen on the way cancels it. */
  enter(index: number, closeUp: boolean, onOpen: () => void) {
    if (this.entry) return;
    if (this.reducedMotion.matches) {
      onOpen();
      return;
    }
    this.pointers.clear();
    this.turnSpeed = 0;
    this.idle = 0;
    const entry = { index, closeUp, pressed: false, timer: 0 };
    this.entry = entry;
    if (closeUp) {
      const at = this.placeAtFront(stoneCenter(index));
      this.zoomTarget = ENTRY_ZOOM;
      this.panTarget.set(at.x * ENTRY_ZOOM, at.y * ENTRY_ZOOM);
    }
    entry.timer = window.setTimeout(() => {
      entry.pressed = true;
      this.pulseUniform.value.set(...(manifest.stones[index].center as Point), 0);
      entry.timer = window.setTimeout(onOpen, ENTRY_OPENS_MS);
    }, closeUp ? ENTRY_SINKS_MS : 0);
  }

  /** Where a point falls on the screen, from -1 to 1, when the mountain faces front at zoom 1. */
  private placeAtFront(point: Point): THREE.Vector3 {
    const camera = new THREE.PerspectiveCamera(FRAME.fov, this.camera.aspect, 0.5, 80);
    const pitch = (FRAME.pitch * Math.PI) / 180;
    camera.position.set(
      0,
      FRAME.lookY + Math.sin(pitch) * this.distance,
      Math.cos(pitch) * this.distance
    );
    camera.lookAt(0, FRAME.lookY, 0);
    camera.updateMatrixWorld();
    return new THREE.Vector3(...point).project(camera);
  }

  resetView = () => {
    this.zoomTarget = 1;
    this.panTarget.set(0, 0);
    this.turnSpeed = 0;
    this.idle = REST_AFTER;
  };

  /** On the stone of today. When it is completed, on the next one, waiting for tomorrow. */
  private placeClimber(climb: boolean) {
    const { completed, todayIndex } = this.week;
    const stone = todayIndex ?? completed.lastIndexOf(true) + 1;
    this.climber.setGoal(stone, climb, completed.every(Boolean));
  }

  private setMood(mood: Mood) {
    if (mood === this.mood) return;
    this.mood = mood;
    this.handlers?.onMood(mood);
  }

  private settle() {
    this.stones.forEach((stone, i) => {
      stone.sunk = this.week.completed[i] ? PRESS_DEPTH : 0;
      stone.tint = this.week.completed[i] ? 1 : 0;
      stone.active = i === this.week.todayIndex ? 1 : 0;
      stone.speed = 0;
    });
  }

  // ---- Touch ----

  private toView(event: { clientX: number; clientY: number }): THREE.Vector2 {
    const box = this.canvas.getBoundingClientRect();
    return new THREE.Vector2(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      1 - ((event.clientY - box.top) / box.height) * 2
    );
  }

  private pick(event: { clientX: number; clientY: number }): number | 'summit' | null {
    this.raycaster.setFromCamera(this.toView(event), this.camera);
    const bodies = this.stones.map((s) => s.body);
    const hit = this.raycaster.intersectObjects([this.mountain, ...bodies, ...this.summit])[0]?.object;
    if (!hit) return null;
    if (this.summit.includes(hit as THREE.Mesh)) return 'summit';
    const index = bodies.indexOf(hit as Stone['body']);
    return index < 0 ? null : index;
  }

  private limitPan() {
    const reach = Math.max(0, this.zoomTarget - 1);
    this.panTarget.clampScalar(-reach, reach);
  }

  /** Zooms while the point under the fingers stays under the fingers. */
  private zoomAt(factor: number, at: THREE.Vector2) {
    const next = clamp(this.zoomTarget * factor, MIN_ZOOM, MAX_ZOOM);
    const ratio = next / this.zoomTarget;
    this.panTarget.add(at).multiplyScalar(ratio).sub(at);
    this.zoomTarget = next;
    this.limitPan();
    this.idle = 0;
  }

  private onPointerDown = (event: PointerEvent) => {
    if (this.entry || (event.pointerType === 'mouse' && event.button !== 0)) return;
    if (this.pointers.size === 0) this.travelled = 0;
    this.pointers.set(event.pointerId, [event.clientX, event.clientY]);
    this.pinch = 0;
    this.turnSpeed = 0;
    this.canvas.setPointerCapture(event.pointerId);
  };

  private onPointerMove = (event: PointerEvent) => {
    const before = this.pointers.get(event.pointerId);
    if (!before) {
      if (event.pointerType === 'mouse') {
        this.canvas.style.cursor = this.pick(event) === null ? '' : 'pointer';
      }
      return;
    }
    const dx = event.clientX - before[0];
    const dy = event.clientY - before[1];
    this.pointers.set(event.pointerId, [event.clientX, event.clientY]);
    this.travelled += Math.hypot(dx, dy);
    this.idle = 0;

    if (this.pointers.size === 1) {
      const step = (dx * Math.PI * 1.15) / Math.min(this.width, 560) / Math.sqrt(this.zoom);
      this.turn -= step;
      this.turnSpeed = -step * 60;
      if (this.zoomTarget > 1.02) this.panTarget.y += (dy / this.height) * 2;
    } else {
      const [a, b] = [...this.pointers.values()];
      const gap = Math.hypot(a[0] - b[0], a[1] - b[1]);
      const middle = this.toView({ clientX: (a[0] + b[0]) / 2, clientY: (a[1] + b[1]) / 2 });
      if (this.pinch > 0) this.zoomAt(gap / this.pinch, middle);
      this.pinch = gap;
      this.panTarget.x -= dx / this.width;
      this.panTarget.y += dy / this.height;
    }
    this.limitPan();
  };

  private onPointerEnd = (event: PointerEvent) => {
    if (!this.pointers.delete(event.pointerId)) return;
    this.pinch = 0;
    if (event.type !== 'pointerup' || this.pointers.size > 0 || this.travelled > 7) return;
    const target = this.pick(event);
    if (target === 'summit') this.handlers?.onTapSummit();
    else if (target !== null) this.handlers?.onTapStone(target);
  };

  private onWheel = (event: WheelEvent) => {
    event.preventDefault();
    if (this.entry) return;
    // A trackpad pinch arrives as a wheel with ctrlKey
    this.zoomAt(Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0016)), this.toView(event));
  };

  // ---- Drawing ----

  private resize = () => {
    if (!this.host) return;
    const width = this.host.clientWidth;
    const height = this.host.clientHeight;
    if (!width || !height) return;
    this.width = width;
    this.height = height;
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.setSize(width, height, false);
    this.renderer.getDrawingBufferSize(this.resolution.value);
    this.camera.aspect = width / height;
    this.distance = cameraDistance(this.camera.aspect);
    this.draw(0);
  };

  private loop = (now: number) => {
    this.frameRequest = requestAnimationFrame(this.loop);
    const elapsed = now - this.lastFrame;
    const busy =
      this.pointers.size > 0 ||
      this.idle < 1.5 ||
      this.pulseUniform.value.w < 2.4 ||
      this.celebration.isOn ||
      this.climber.isClimbing ||
      Math.abs(this.zoomTarget - this.zoom) > 0.002 ||
      this.stones.some((s) => Math.abs(s.speed) > 0.05);
    if (!busy && elapsed < 1000 / IDLE_FPS - 2) return;
    this.lastFrame = now;
    this.draw(Math.min(0.05, elapsed / 1000));
  };

  private draw(dt: number) {
    this.time += dt;
    this.idle += dt;
    const still = this.reducedMotion.matches;

    if (this.pointers.size === 0) {
      this.turn += this.turnSpeed * dt;
      this.turnSpeed *= Math.exp(-dt * 3.2);
      if (this.entry?.closeUp || (this.idle > REST_AFTER && this.zoomTarget < 1.05)) {
        const front = Math.round(this.turn / TURN) * TURN;
        this.turn += (front - this.turn) * (still ? 1 : 1 - Math.exp(-dt * (this.entry?.closeUp ? 7 : 1.6)));
      }
      if (this.idle > CLOSE_UP_ENDS_AFTER && this.zoomTarget !== 1) this.resetView();
    }
    const ease = still ? 1 : 1 - Math.exp(-dt * (this.entry?.closeUp ? 7 : 12));
    this.zoom += (this.zoomTarget - this.zoom) * ease;
    this.pan.lerp(this.panTarget, ease);
    this.moveCamera();

    this.turnUniform.value = this.turn;
    this.pulseUniform.value.w += dt;
    this.celebration.update(dt, this.camera, still);
    const { time, gust } = this.cloudUniforms;
    if (!still) time.value += dt;
    gust.value += ((still ? 0 : this.celebration.storm.value) - gust.value) * (1 - Math.exp(-dt * 1.1));
    this.stones.forEach((stone, i) => this.moveStone(stone, i, dt, still));
    this.climber.update(dt, this.stones, still);
    this.setMood(
      this.celebration.storm.value > 0.35
        ? 'storm'
        : this.entry?.closeUp
        ? 'entering'
        : this.zoomTarget > CLOSE_UP
        ? 'close-up'
        : 'calm'
    );

    this.renderer.render(this.scene, this.camera);
    this.reportAnchors();
  }

  private moveCamera() {
    const pitch = (FRAME.pitch * Math.PI) / 180;
    const { camera, distance, turn } = this;
    camera.position.set(
      Math.sin(turn) * Math.cos(pitch) * distance,
      FRAME.lookY + Math.sin(pitch) * distance,
      Math.cos(turn) * Math.cos(pitch) * distance
    );
    camera.lookAt(0, FRAME.lookY, 0);
    const { quake } = this.celebration;
    if (quake > 0.01) {
      camera.position.x += Math.sin(this.time * 71) * 0.02 * quake;
      camera.position.y += Math.sin(this.time * 57 + 1) * 0.026 * quake;
    }
    camera.zoom = this.zoom;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.premultiply(
      new THREE.Matrix4().makeTranslation(-this.pan.x, -this.pan.y, 0)
    );
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
  }

  private moveStone(stone: Stone, index: number, dt: number, still: boolean) {
    const done = this.week.completed[index];
    const today = index === this.week.todayIndex;
    const beat = still ? 0 : Math.max(0, Math.sin(this.time * 2.6)) ** 2;
    const entered = this.entry?.pressed === true && this.entry.index === index;
    // Deeper than a completed stone, so it is felt also on a stone that is already in
    const rest = entered ? PRESS_DEPTH * 1.4 : done ? PRESS_DEPTH : today ? -0.03 - 0.1 * beat : 0;

    // A spring: pressed in, a small bounce back, and locked in place
    const steps = Math.max(1, Math.ceil(dt / 0.008));
    for (let i = 0; i < steps; i++) {
      const h = dt / steps;
      stone.speed += ((rest - stone.sunk) * 170 - stone.speed * 15) * h;
      stone.sunk += stone.speed * h;
    }
    stone.sunk = Math.min(stone.sunk, PRESS_DEPTH * 2);
    stone.tint += ((done ? 1 : 0) - stone.tint) * (1 - Math.exp(-dt * 3));

    stone.active += ((today ? 1 : 0) - stone.active) * (1 - Math.exp(-dt * 5));

    stone.group.position.set(0, -0.05 * stone.tint, -stone.sunk);
    const { uniforms } = stone.body.material;
    uniforms.done.value = stone.tint;
    uniforms.today.value = stone.active;
    uniforms.glow.value = today ? 0.22 * beat : 0;
    this.pressedUniform.value[index] = clamp(stone.sunk / PRESS_DEPTH, 0, 1);
    this.drawLabel(stone, this.week.labels[index] ?? '', done);
  }

  private anchor(point: Point): Anchor {
    const at = new THREE.Vector3(...point).project(this.camera);
    return { x: ((at.x + 1) / 2) * this.width, y: ((1 - at.y) / 2) * this.height };
  }

  private reportAnchors() {
    if (!this.handlers) return;
    this.handlers.onFrame(
      this.stones.map((_, i) => this.anchor(stoneCenter(i))),
      this.anchor(SUMMIT)
    );
  }
}

