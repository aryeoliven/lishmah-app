import * as THREE from 'three';
import { carvedWord } from './carvedLetters';
import {
  cameraDistance,
  FRAME,
  pearlAnchor,
  PRESS_DEPTH,
  SUMMIT,
  type Point,
} from './framing';
import manifest from './manifest.json';
import {
  FIGURE_VERTEX,
  FLAT_FRAGMENT,
  GROUND_FRAGMENT,
  GROUND_VERTEX,
  MOUNTAIN_FRAGMENT,
  MOUNTAIN_VERTEX,
  PAINTED_VERTEX,
  ROCK_FRAGMENT,
  ROCK_VERTEX,
} from './shaders';

const ASSETS = '/illustrations/mountain/';
const STONES = manifest.stones.length;
const TURN = Math.PI * 2;
const MAX_ZOOM = 4;
/** Seconds without a touch before the mountain turns back to its front. */
const REST_AFTER = 5;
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
  scale: number;
  visible: boolean;
}

export interface MountainHandlers {
  onTapStone: (index: number) => void;
  onTapSummit: () => void;
  /** After every drawn frame, for the HTML that rides on the scene. */
  onFrame: (stones: Anchor[], summit: Anchor) => void;
}

interface Stone {
  group: THREE.Group;
  body: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  label: THREE.CanvasTexture;
  labelKey: string;
  facing: THREE.Vector3;
  sunk: number;
  speed: number;
  tint: number;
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

/** Splits shared corners, so every facet gets its own flat normal. */
function faceted(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const flat = geometry.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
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
  private readonly clouds: THREE.Mesh;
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

  static async load(): Promise<MountainScene> {
    const loader = new THREE.TextureLoader();
    const texture = async (name: string) => {
      const map = await loader.loadAsync(`${ASSETS}${name}.webp`);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      return map;
    };
    const [response, rocks, lightOut, lightIn, ground] = await Promise.all([
      fetch(`${ASSETS}mountain.bin`),
      texture('rocks'),
      texture('light-out'),
      texture('light-in'),
      texture('ground'),
      document.fonts?.load('500 40px Heebo', 'שלישי').catch(() => undefined),
    ]);
    if (!response.ok) throw new Error(`Mountain mesh: ${response.status}`);
    return new MountainScene(await response.arrayBuffer(), { rocks, lightOut, lightIn, ground });
  }

  private constructor(
    buffer: ArrayBuffer,
    maps: Record<'rocks' | 'lightOut' | 'lightIn' | 'ground', THREE.Texture>
  ) {
    const mesh = (info: unknown) => readGeometry(buffer, info as MeshInfo);
    const page = new THREE.Color(token('--kviyus-surface'));

    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.scene.background = page;
    this.canvas.className = 'absolute inset-0 w-full h-full touch-none cursor-grab active:cursor-grabbing';
    this.canvas.setAttribute('aria-hidden', 'true');

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(manifest.groundSize, manifest.groundSize),
      new THREE.ShaderMaterial({
        uniforms: { map: { value: maps.ground }, page: { value: page } },
        vertexShader: GROUND_VERTEX,
        fragmentShader: GROUND_FRAGMENT,
      })
    );
    ground.rotation.x = -Math.PI / 2;

    this.mountain = new THREE.Mesh(
      faceted(mesh(manifest.mountain)),
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        vertexColors: true,
        uniforms: {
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
    const warm = new THREE.Color(token('--kviyus-today'));
    const rocks = manifest.rocks.map(
      (info, i) =>
        new THREE.Mesh(
          mesh(info),
          new THREE.ShaderMaterial({
            uniforms: {
              map: { value: maps.rocks },
              done: { value: 0 },
              glow: { value: 0 },
              warm: { value: warm },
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

    const painted = () =>
      new THREE.ShaderMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        vertexShader: PAINTED_VERTEX,
        fragmentShader: FLAT_FRAGMENT,
      });
    this.clouds = new THREE.Mesh(mesh(manifest.clouds), painted());
    const fence = new THREE.Mesh(mesh(manifest.fence), painted());

    this.scene.add(ground, this.mountain, ...this.summit, this.clouds, fence);
    this.scene.add(...this.stones.map((s) => s.group), ...this.makeCrowd(buffer, mesh));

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
    return { group, body, label, labelKey: '', facing, sunk: 0, speed: 0, tint: 0 };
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
    pen.font = '500 92px Heebo, sans-serif';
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
      pen.fillStyle = token('--kviyus-surface');
      write(3);
      pen.globalAlpha = 1;
    }
    pen.fillStyle = token(done ? '--kviyus-surface' : '--kviyus-reading');
    write(0);
    stone.label.needsUpdate = true;
  }

  private makeCrowd(buffer: ArrayBuffer, mesh: (info: unknown) => THREE.BufferGeometry) {
    const { offset, count, stride } = manifest.people;
    const people = new Float32Array(buffer, offset, count * stride);
    const matrix = new THREE.Matrix4();
    const turn = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const material = new THREE.ShaderMaterial({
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
    this.pointers.clear();
    this.canvas.remove();
    this.host = null;
    this.handlers = null;
  }

  /** `celebrate` is the stone that was just completed: it sinks after `delay` ms, with a wave of light. */
  setWeek(next: Week, celebrate: number | null = null, delay = 0) {
    window.clearTimeout(this.weekTimer);
    this.weekTimer = 0;
    const alreadyIn = this.hasWeek && celebrate !== null && this.week.completed[celebrate];
    if (celebrate === null || alreadyIn || this.reducedMotion.matches) {
      const jump = !this.hasWeek || this.reducedMotion.matches;
      this.week = next;
      this.hasWeek = true;
      if (jump) this.settle();
      return;
    }
    if (!this.hasWeek) {
      this.week = { ...next, completed: next.completed.map((c, i) => c && i !== celebrate) };
      this.hasWeek = true;
      this.settle();
    }
    this.weekTimer = window.setTimeout(() => {
      this.weekTimer = 0;
      this.week = next;
      this.stones[celebrate].speed += 3.2;
      this.pulseUniform.value.set(...(manifest.stones[celebrate].center as Point), 0);
    }, delay);
  }

  /** A locked stone answers with a small push and stays where it is. */
  nudge(index: number) {
    if (!this.reducedMotion.matches) this.stones[index].speed += 1.1;
  }

  resetView = () => {
    this.zoomTarget = 1;
    this.panTarget.set(0, 0);
    this.turnSpeed = 0;
    this.idle = REST_AFTER;
  };

  private settle() {
    this.stones.forEach((stone, i) => {
      stone.sunk = this.week.completed[i] ? PRESS_DEPTH : 0;
      stone.tint = this.week.completed[i] ? 1 : 0;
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
    const next = clamp(this.zoomTarget * factor, 1, MAX_ZOOM);
    const ratio = next / this.zoomTarget;
    this.panTarget.add(at).multiplyScalar(ratio).sub(at);
    this.zoomTarget = next;
    this.limitPan();
    this.idle = 0;
  }

  private onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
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
      const step = (dx * Math.PI * 1.15) / this.width / Math.sqrt(this.zoom);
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
      if (this.idle > REST_AFTER && this.zoomTarget < 1.05) {
        const front = Math.round(this.turn / TURN) * TURN;
        this.turn += (front - this.turn) * (still ? 1 : 1 - Math.exp(-dt * 1.6));
      }
    }
    const ease = still ? 1 : 1 - Math.exp(-dt * 12);
    this.zoom += (this.zoomTarget - this.zoom) * ease;
    this.pan.lerp(this.panTarget, ease);
    this.moveCamera();

    this.turnUniform.value = this.turn;
    this.pulseUniform.value.w += dt;
    if (!still) {
      this.clouds.rotation.y = Math.sin(this.time * 0.1) * 0.1;
      this.clouds.position.y = Math.sin(this.time * 0.5) * 0.025;
    }
    this.stones.forEach((stone, i) => this.moveStone(stone, i, dt, still));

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
    const breath = still ? 0 : Math.sin(this.time * 2.4);
    const rest = done ? PRESS_DEPTH : today ? -0.018 - 0.018 * breath : 0;

    // A spring: pressed in, a small bounce back, and locked in place
    const steps = Math.max(1, Math.ceil(dt / 0.008));
    for (let i = 0; i < steps; i++) {
      const h = dt / steps;
      stone.speed += ((rest - stone.sunk) * 170 - stone.speed * 15) * h;
      stone.sunk += stone.speed * h;
    }
    stone.sunk = Math.min(stone.sunk, PRESS_DEPTH * 1.3);
    stone.tint += ((done ? 1 : 0) - stone.tint) * (1 - Math.exp(-dt * 3));

    stone.group.position.z = -stone.sunk;
    const { uniforms } = stone.body.material;
    uniforms.done.value = stone.tint;
    uniforms.glow.value = today ? 0.55 + 0.2 * breath : 0;
    this.pressedUniform.value[index] = clamp(stone.sunk / PRESS_DEPTH, 0, 1);
    this.drawLabel(stone, this.week.labels[index] ?? '', done);
  }

  private anchor(point: Point, facing?: THREE.Vector3): Anchor {
    const at = new THREE.Vector3(...point);
    const toCamera = this.camera.position.clone().sub(at).setY(0).normalize();
    at.project(this.camera);
    return {
      x: ((at.x + 1) / 2) * this.width,
      y: ((1 - at.y) / 2) * this.height,
      scale: this.zoom,
      visible: !facing || facing.dot(toCamera) > 0.45,
    };
  }

  private reportAnchors() {
    if (!this.handlers) return;
    this.handlers.onFrame(
      this.stones.map((s, i) => this.anchor(pearlAnchor(i, s.sunk), s.facing)),
      this.anchor(SUMMIT)
    );
  }
}

