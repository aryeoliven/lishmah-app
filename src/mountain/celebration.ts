import * as THREE from 'three';
import { BIRD_FRAGMENT, BIRD_VERTEX, BOLT_FRAGMENT, BOLT_VERTEX } from './shaders';

/** The point behind the tablets that the light comes from. */
const SOURCE = new THREE.Vector3(0, 4.95, 0);
const BIRDS = 40;

const between = (a: number, b: number) => a + (b - a) * Math.random();
const smooth = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
const along = (x: number, y: number, angle: number, length: number) =>
  new THREE.Vector3(x + Math.sin(angle) * length, y + Math.cos(angle) * length, 0);

/** A line that breaks gently, again and again. */
function jagged(from: THREE.Vector3, to: THREE.Vector3, amount: number, times: number) {
  let points = [from, to];
  for (let i = 0; i < times; i++) {
    const next = [points[0]];
    for (let j = 1; j < points.length; j++) {
      const span = points[j].clone().sub(points[j - 1]);
      const length = span.length() || 1;
      const push = between(-amount, amount);
      const middle = points[j - 1].clone().lerp(points[j], between(0.4, 0.6));
      middle.x -= (span.y / length) * push;
      middle.y += (span.x / length) * push;
      next.push(middle, points[j]);
    }
    points = next;
    amount *= 0.5;
  }
  return points;
}

interface Bird {
  at: THREE.Vector3;
  speed: THREE.Vector3;
  /** Seconds in the air. Below zero: about to leave. Infinity: not flying. */
  age: number;
  phase: number;
  size: number;
  wild: number;
}

/** Straight triangles: body, then the two wings. */
const BIRD_SHAPE = [
  [0, 0.012, 0.085], [0, 0.03, -0.01], [0, -0.012, -0.01], [0, 0.012, 0.085], [0.02, 0.006, -0.005], [0, 0.03, -0.01],
  [0, 0.012, 0.085], [0, 0.03, -0.01], [-0.02, 0.006, -0.005], [0.02, 0.006, -0.005], [0, 0.004, -0.095], [0, 0.03, -0.01],
  [-0.02, 0.006, -0.005], [0, 0.03, -0.01], [0, 0.004, -0.095], [0.012, 0.016, 0.04], [0.15, 0.016, -0.03],
  [0.012, 0.016, -0.04], [0.085, 0.016, 0.03], [0.15, 0.016, -0.03], [0.012, 0.016, 0.04], [-0.012, 0.016, 0.04],
  [-0.012, 0.016, -0.04], [-0.15, 0.016, -0.03], [-0.085, 0.016, 0.03], [-0.012, 0.016, 0.04], [-0.15, 0.016, -0.03],
];

/**
 * An aliyah is completed: the sky darkens, thin lightning breaks from behind the tablets, white
 * birds scatter and the ground shakes a little. One soft flash only, so it is safe for everyone.
 * With reduced motion only a light shade passes. No sound.
 */
export class Celebration {
  readonly objects: THREE.Object3D[];
  readonly storm = { value: 0 };
  readonly flash = { value: new THREE.Vector3(0.55, 0.4, 0.95) };
  readonly source = { value: new THREE.Vector2(0.5, 0.6) };
  readonly seed = { value: 0 };
  readonly fear = { value: new THREE.Vector4(0, 0, 0, 99) };
  quake = 0;

  private age = 99;
  private power = 1;
  private readonly boltLight = { alpha: { value: 0 }, reach: { value: 0 } };
  private readonly bolts: THREE.Mesh;
  private readonly flock: THREE.InstancedMesh;
  private readonly flaps = new THREE.InstancedBufferAttribute(new Float32Array(BIRDS * 2), 2);
  private readonly birds: Bird[];
  private birdsOut = false;

  constructor() {
    this.bolts = new THREE.Mesh(
      new THREE.BufferGeometry(),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: this.boltLight,
        vertexShader: BOLT_VERTEX,
        fragmentShader: BOLT_FRAGMENT,
      })
    );
    this.bolts.visible = false;
    this.bolts.frustumCulled = false;
    this.bolts.renderOrder = -5;

    const bird = new THREE.BufferGeometry();
    bird.setAttribute('position', new THREE.Float32BufferAttribute(BIRD_SHAPE.flat(), 3));
    bird.setAttribute('flap', this.flaps);
    this.flock = new THREE.InstancedMesh(
      bird,
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        vertexShader: BIRD_VERTEX,
        fragmentShader: BIRD_FRAGMENT,
      }),
      BIRDS
    );
    this.flock.frustumCulled = false;
    this.flock.visible = false;
    this.birds = Array.from({ length: BIRDS }, () => ({
      at: new THREE.Vector3(),
      speed: new THREE.Vector3(),
      age: Infinity,
      phase: between(0, 6),
      size: between(1.1, 1.6),
      wild: between(3, 6),
    }));
    this.objects = [this.bolts, this.flock];
  }

  get isOn() {
    return this.age < 5;
  }

  start(stone: THREE.Vector3, options: { last: boolean; turn: number; aspect: number; distance: number; still: boolean }) {
    const { last, turn, aspect, distance, still } = options;
    this.power = last ? 1.35 : 1;
    this.age = 0;
    this.seed.value = between(0, 9);
    this.fear.value.set(stone.x, 0, stone.z, still ? 99 : -0.1);
    if (still) return;
    this.scatter(turn, last ? BIRDS : BIRDS * 0.8);
    this.strike(last ? 24 : 17, Math.min(11, 8.2 * Math.max(1, aspect * 1.25)), turn, distance);
    this.quake = 0.45;
  }

  update(dt: number, camera: THREE.Camera, still: boolean) {
    this.age += dt;
    this.fear.value.w += dt;
    const t = Math.max(0, this.age - 0.05);
    const hold = 0.9 * this.power;
    this.storm.value = smooth(0, 0.3, t) * (1 - smooth(hold, hold + 1.9, t)) * (still ? 0.35 : 1);
    const at = SOURCE.clone().project(camera);
    this.source.value.set(at.x / 2 + 0.5, at.y / 2 + 0.5);
    this.boltLight.reach.value = 1.95 * (1 - Math.exp(-t * 3));
    this.boltLight.alpha.value = smooth(0, 0.1, t) * (1 - smooth(hold + 0.2, hold + 1.5, t));
    if (t > hold + 1.6) this.bolts.visible = false;
    this.quake *= Math.exp(-dt * 6);
    if (this.birdsOut) this.fly(dt);
  }

  private strike(count: number, length: number, turn: number, distance: number) {
    const positions: number[] = [];
    const lines: number[] = [];
    const ribbon = (points: THREE.Vector3[], width: number, from: number, light: number) => {
      const last = points.length - 1;
      const edges = points.map((p, i) => {
        const a = points[Math.max(0, i - 1)];
        const b = points[Math.min(last, i + 1)];
        const span = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const half = width * (1 - (0.55 * i) / last);
        const x = ((b.y - a.y) / span) * half;
        const y = ((b.x - a.x) / span) * half;
        return [p.x - x, p.y + y, p.x + x, p.y - y, from + ((1 - from) * i) / last];
      });
      for (let i = 1; i <= last; i++) {
        const [ax, ay, bx, by, u] = edges[i - 1];
        const [cx, cy, dx, dy, w] = edges[i];
        positions.push(ax, ay, 0, bx, by, 0, dx, dy, 0, ax, ay, 0, dx, dy, 0, cx, cy, 0);
        lines.push(-1, u, light, 1, u, light, 1, w, light, -1, u, light, 1, w, light, -1, w, light);
      }
    };
    const bolt = (a: THREE.Vector3, b: THREE.Vector3, width: number, light: number, splits: number, from: number) => {
      const reach = a.distanceTo(b);
      const points = jagged(a, b, reach * 0.05, 5);
      ribbon(points, width, from, light);
      if (splits === 0) return;
      for (let j = 2 + Math.floor(between(0, 3)); j > 0; j--) {
        const k = Math.floor(between(0.2, 0.8) * (points.length - 1));
        const part = k / (points.length - 1);
        const start = points[k].clone();
        const angle =
          Math.atan2(b.x - a.x, b.y - a.y) + (Math.random() < 0.5 ? -1 : 1) * between(0.25, 0.65);
        const end = along(start.x, start.y, angle, reach * (1 - part) * between(0.35, 0.65));
        bolt(start, end, width * 0.62, light * 0.85, splits - 1, from + (1 - from) * part);
      }
    };
    const width = 0.034 * Math.max(1, 10.4 / (distance * 0.3168));
    for (let i = 0; i < count; i++) {
      const angle = ((i + 0.5) / count) * 4.6 - 2.3 + between(-0.08, 0.08);
      bolt(
        along(SOURCE.x, SOURCE.y, angle, 0.3),
        along(SOURCE.x, SOURCE.y, angle, length * between(0.7, 1.1)),
        width * between(0.8, 1.2),
        between(0.7, 1),
        2,
        0
      );
    }
    this.bolts.geometry.dispose();
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('along', new THREE.Float32BufferAttribute(lines, 3));
    this.bolts.geometry = geometry;
    this.bolts.rotation.y = turn;
    this.bolts.position.set(-Math.sin(turn) * 1.2, 0, -Math.cos(turn) * 1.2);
    this.bolts.visible = true;
  }

  private scatter(turn: number, count: number) {
    this.birds.forEach((bird, i) => {
      if (i >= count) return;
      const angle = turn + (i % 2 ? 1 : -1) * between(0.35, 1.75);
      const y = between(1.3, 4.3);
      const radius = (1 - y / 5.2) * 2.7 + 0.45;
      bird.at.set(Math.sin(angle) * radius, y, Math.cos(angle) * radius);
      bird.speed
        .set(bird.at.x, 0, bird.at.z)
        .normalize()
        .multiplyScalar(between(1.7, 2.9))
        .add(new THREE.Vector3(between(-0.8, 0.8), between(1.2, 2.8), between(-0.8, 0.8)));
      bird.age = -between(0.1, 0.5);
      bird.wild = between(3, 6);
    });
    this.birdsOut = true;
    this.flock.visible = true;
  }

  private fly(dt: number) {
    const matrix = new THREE.Matrix4();
    const turn = new THREE.Quaternion();
    const angles = new THREE.Euler(0, 0, 0, 'YXZ');
    const size = new THREE.Vector3();
    let flying = 0;
    this.birds.forEach((bird, i) => {
      bird.age += dt;
      const { at, speed, age, phase, wild } = bird;
      if (age > 4) bird.age = Infinity;
      else flying++;
      let wings = 0;
      let grown = 0;
      if (age > 0 && age <= 4) {
        speed.x += Math.sin(age * wild * 2.1 + phase) * dt * 5;
        speed.z += Math.cos(age * wild * 1.7 + phase * 2) * dt * 5;
        speed.y += (Math.sin(age * wild + phase) * 2.6 + 0.7) * dt;
        at.addScaledVector(speed, dt);
        speed.multiplyScalar(1 + dt * 0.3);
        wings = 0.15 + 0.95 * Math.sin(age * 30 + phase);
        grown = bird.size * Math.min(1, age * 7);
        angles.set(
          -Math.atan2(speed.y, Math.hypot(speed.x, speed.z)) * 0.6,
          Math.atan2(speed.x, speed.z),
          Math.sin(age * wild * 1.7 + phase) * 0.6
        );
      }
      matrix.compose(at, turn.setFromEuler(angles), size.setScalar(Math.max(1e-5, grown)));
      this.flock.setMatrixAt(i, matrix);
      this.flaps.setXY(i, wings, 0);
    });
    this.flock.instanceMatrix.needsUpdate = true;
    this.flaps.needsUpdate = true;
    this.birdsOut = flying > 0;
    this.flock.visible = this.birdsOut;
  }
}
