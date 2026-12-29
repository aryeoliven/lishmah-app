import * as THREE from 'three';
import manifest from './manifest.json';
import { CLIMBER_VERTEX, FLAT_FRAGMENT } from './shaders';

const HIPS = 0.09;
const LAST = manifest.stones.length - 1;

interface Pose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  legL: number;
  legR: number;
  armL: number;
  armR: number;
  lean: number;
  roll: number;
  bob: number;
}
const JOINTS = ['yaw', 'legL', 'legR', 'armL', 'armR', 'lean', 'roll', 'bob'] as const;
const stillPose = (): Pose => ({
  x: 0, y: 0, z: 0, yaw: 0, legL: 0, legR: 0, armL: 0, armR: 0, lean: 0, roll: 0, bob: 0,
});

interface Home {
  x: number;
  y: number;
  z: number;
  dir: number;
}

/** From one stone to the next: a walk to the wall, a climb, a pull over the edge, and a walk. */
interface Route {
  a: Home;
  b: Home;
  heights: number[];
  low: number;
  high: number;
  wallX: number;
  wallZ: number;
  topX: number;
  topY: number;
  walk: number;
  finish: number;
}
const CLIMB = 2.7;
const PULL = 0.9;
const STEPS = 80;

const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const ease = (u: number) => u * u * (3 - 2 * u);

/** Where the stones are right now: how far each one sank, and how far it dropped with it. */
export interface StoneState {
  sunk: number;
  tint: number;
}

/**
 * A small figure without a face, like the people around the mountain. It stands on the stone of
 * today and climbs, by its own hands, to the next one when an aliyah is completed.
 */
export class Climber {
  readonly figure = new THREE.Group();
  private readonly body = new THREE.Group();
  private readonly armL: THREE.Group;
  private readonly armR: THREE.Group;
  private readonly legL: THREE.Group;
  private readonly legR: THREE.Group;
  private readonly homes: Home[];
  private readonly routes: Route[];
  private readonly now = stillPose();
  private at = 0;
  private goal = 0;
  private cheers = false;
  /** Seconds since the climb began; null while standing. */
  private climbing: number | null = null;
  private time = 0;

  constructor(stones: THREE.Mesh[], light: Record<'storm' | 'flash', THREE.IUniform>) {
    const material = new THREE.ShaderMaterial({
      vertexColors: true,
      uniforms: light,
      vertexShader: CLIMBER_VERTEX,
      fragmentShader: FLAT_FRAGMENT,
    });
    const part = (
      geometry: THREE.BufferGeometry,
      color: THREE.Color,
      parent: THREE.Object3D,
      x: number,
      y: number,
      z: number
    ) => {
      const count = geometry.attributes.position.count;
      const colors = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) color.toArray(colors, i * 3);
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    };
    const cloth = new THREE.Color(0x9a8f80);
    const pants = cloth.clone().multiplyScalar(0.42);
    const skin = cloth.clone().multiplyScalar(1.35).addScalar(0.05);
    const shoe = new THREE.Color().setRGB(0.03, 0.02, 0.02);
    const hair = new THREE.Color().setRGB(0.055, 0.035, 0.03);

    this.body.position.y = HIPS;
    this.figure.add(this.body);
    part(new THREE.BoxGeometry(0.072, 0.07, 0.042), cloth, this.body, 0, 0.035, 0);
    part(new THREE.IcosahedronGeometry(0.027, 0), skin, this.body, 0, 0.096, 0);
    part(new THREE.IcosahedronGeometry(0.0285, 0), hair, this.body, 0, 0.102, -0.004).scale.y = 0.8;

    const limb = (x: number, y: number, length: number, width: number, color: THREE.Color, parent: THREE.Object3D) => {
      const joint = new THREE.Group();
      joint.position.set(x, y, 0);
      parent.add(joint);
      part(new THREE.BoxGeometry(width, length, width * 1.1), color, joint, 0, -length / 2, 0);
      return joint;
    };
    this.armL = limb(-0.046, 0.064, 0.066, 0.016, cloth, this.body);
    this.armR = limb(0.046, 0.064, 0.066, 0.016, cloth, this.body);
    this.legL = limb(-0.018, HIPS, 0.075, 0.027, pants, this.figure);
    this.legR = limb(0.018, HIPS, 0.075, 0.027, pants, this.figure);
    for (const arm of [this.armL, this.armR]) {
      part(new THREE.BoxGeometry(0.015, 0.016, 0.017), skin, arm, 0, -0.072, 0);
    }
    for (const leg of [this.legL, this.legR]) {
      part(new THREE.BoxGeometry(0.028, 0.016, 0.042), shoe, leg, 0, -0.082, 0.006);
    }

    // The heights are cut from the stones themselves, along the line of the walk
    const ray = new THREE.Raycaster();
    const down = new THREE.Vector3(0, -1, 0);
    const heightAt = (over: THREE.Mesh[], x: number, z: number) => {
      ray.set(new THREE.Vector3(x, 9, z), down);
      return ray.intersectObjects(over, false)[0]?.point.y ?? null;
    };
    this.homes = manifest.stones.map(({ center, size }, i) => {
      const next = manifest.stones[i + 1];
      const dir = next ? Math.sign(next.center[0] - center[0]) : 1;
      const x = center[0] - dir * size[0] * 0.2;
      const z = center[2] + 0.12;
      return { x, z, dir, y: heightAt([stones[i]], x, z) ?? center[1] + size[1] / 2 };
    });
    this.routes = this.homes.slice(0, LAST).map((a, i) => {
      const b = this.homes[i + 1];
      const xs: number[] = [];
      const zs: number[] = [];
      const heights: number[] = [];
      for (let k = 0; k <= STEPS; k++) {
        xs.push(lerp(a.x, b.x, k / STEPS));
        zs.push(lerp(a.z, b.z, k / STEPS));
        heights.push(heightAt([stones[i], stones[i + 1]], xs[k], zs[k]) ?? heights[k - 1] ?? a.y);
      }
      let foot = heights.findIndex((h, k) => k > 0 && h - heights[k - 1] > 0.05) - 1;
      if (foot < 0) foot = Math.floor(STEPS * 0.4);
      const low = heights[foot];
      const high = Math.max(...heights.slice(foot));
      let top = foot + 1;
      while (top < STEPS && heights[top] < high - 0.04) top++;
      let wall = foot;
      while (wall < top && heights[wall] < low + 0.18) wall++;
      const landing = Math.min(STEPS, top + 3);
      const wallX = xs[wall] - a.dir * 0.05;
      return {
        a, b, heights, low, high, wallX,
        wallZ: zs[wall],
        topX: xs[landing],
        topY: heights[landing],
        walk: Math.max(0.3, Math.abs(wallX - a.x) / 0.45),
        finish: Math.max(0.3, Math.abs(b.x - xs[landing]) / 0.45),
      };
    });
  }

  /** The stone to stand on. `climb`: gets there on its own feet, if it is one stone away. */
  setGoal(stone: number, climb: boolean, cheers: boolean) {
    const next = clamp(stone, 0, LAST);
    this.cheers = cheers;
    if (next === this.goal) return;
    this.goal = next;
    if (climb && next === this.at + 1) {
      this.climbing = -0.35;
    } else {
      this.at = next;
      this.climbing = null;
    }
  }

  get isClimbing() {
    return this.climbing !== null;
  }

  update(dt: number, stones: StoneState[], still: boolean) {
    this.time += dt;
    let pose: Pose;
    const route = this.routes[this.at];
    if (this.climbing !== null && route) {
      this.climbing += dt;
      const t = this.climbing;
      if (t >= route.walk + CLIMB + PULL + route.finish) {
        this.at += 1;
        this.climbing = null;
        pose = this.stand(stones, still);
      } else if (t <= 0) {
        pose = this.stand(stones, still);
      } else {
        pose = this.climb(route, t);
        const { sunk, tint } = stones[this.at];
        pose.z -= sunk * (1 - ease(clamp(t / 0.5 + 0.7, 0, 1)));
        if (t < route.walk) pose.y -= 0.05 * tint;
      }
    } else {
      pose = this.stand(stones, still);
    }

    const follow = 1 - Math.exp(-dt * (still ? 60 : 16));
    for (const joint of JOINTS) this.now[joint] += (pose[joint] - this.now[joint]) * follow;
    this.figure.position.set(pose.x, pose.y, pose.z);
    this.figure.rotation.y = this.now.yaw;
    this.legL.rotation.x = this.now.legL;
    this.legR.rotation.x = this.now.legR;
    this.armL.rotation.x = this.now.armL;
    this.armR.rotation.x = this.now.armR;
    this.body.rotation.set(this.now.lean, 0, this.now.roll);
    this.body.position.y = HIPS + this.now.bob;
  }

  private stand(stones: StoneState[], still: boolean): Pose {
    const home = this.homes[this.at];
    const { sunk, tint } = stones[this.at];
    const pose = stillPose();
    pose.x = home.x;
    pose.y = home.y - 0.05 * tint;
    pose.z = home.z - sunk;
    pose.yaw = home.dir * 0.6;
    if (still) return pose;
    pose.bob = Math.sin(this.time * 1.9) * 0.0015;
    pose.armL = Math.sin(this.time * 1.7) * 0.05;
    pose.armR = -pose.armL;
    if (this.cheers && this.at === LAST) {
      const jump = Math.abs(Math.sin(this.time * 5));
      pose.armL = pose.armR = -2.9 + 0.2 * Math.sin(this.time * 9);
      pose.yaw = 0;
      pose.y += jump * 0.03;
      pose.legL = pose.legR = -0.25 * jump;
      pose.bob = 0;
    }
    return pose;
  }

  private walking(from: number, to: number, part: number, dir: number): Pose {
    const pose = stillPose();
    const u = clamp(part, 0, 1);
    const gait = Math.sin(this.time * 8.5);
    pose.x = lerp(from, to, u * 0.5 + ease(u) * 0.5);
    pose.yaw = dir * 1.25;
    pose.legL = gait * 0.75;
    pose.legR = -pose.legL;
    pose.armL = -gait * 0.6;
    pose.armR = -pose.armL;
    pose.bob = Math.abs(gait) * 0.006;
    pose.lean = 0.07;
    return pose;
  }

  private climb(r: Route, start: number): Pose {
    const { a, b } = r;
    const heightOn = (x: number) => {
      const u = clamp((x - a.x) / (b.x - a.x), 0, 1) * STEPS;
      const k = Math.min(STEPS - 1, Math.floor(u));
      return lerp(r.heights[k], r.heights[k + 1], u - k);
    };
    let t = start;
    if (t < r.walk) {
      const pose = this.walking(a.x, r.wallX, t / r.walk, a.dir);
      pose.y = Math.min(heightOn(pose.x), r.low + 0.02);
      pose.z = lerp(a.z, r.wallZ, ease(t / r.walk));
      return pose;
    }
    t -= r.walk;
    if (t < CLIMB) {
      // Three pulls, with a short rest between them
      const pulls = 3;
      const k = (t / CLIMB) * pulls;
      const pull = Math.min(pulls - 1, Math.floor(k));
      const f = k - pull;
      let height = (pull + (f < 0.6 ? 1 - Math.pow(1 - f / 0.6, 3) : 1)) / pulls;
      if (pull < pulls - 1) height -= 0.014 * Math.sin(clamp((f - 0.6) / 0.4, 0, 1) * Math.PI);
      const pose = stillPose();
      pose.x = r.wallX + Math.sin(t * 9) * 0.0025;
      pose.y = lerp(r.low, r.high - 0.075, height);
      pose.z = r.wallZ;
      pose.yaw = a.dir * 1.25;
      const reach = lerp(-1.1, -2.9, ease(Math.min(1, f / 0.3)));
      const hold = lerp(-2.9, -1.1, ease(Math.min(1, f / 0.5)));
      const push = ease(Math.min(1, f / 0.4));
      const kneeUp = lerp(-0.35, -1.25, push);
      const kneeDown = lerp(-1.25, -0.35, push);
      const left = pull % 2 === 1;
      pose.armL = left ? reach : hold;
      pose.armR = left ? hold : reach;
      pose.legL = left ? kneeDown : kneeUp;
      pose.legR = left ? kneeUp : kneeDown;
      pose.lean = 0.16 + 0.06 * Math.sin(t * 5);
      pose.roll = Math.sin(t * 13) * (f < 0.6 ? 0.05 : 0.02);
      pose.bob = -0.004;
      return pose;
    }
    t -= CLIMB;
    if (t < PULL) {
      const u = t / PULL;
      const e = ease(u);
      const pose = stillPose();
      pose.x = lerp(r.wallX, r.topX, e);
      pose.y = lerp(r.high - 0.075, r.topY, 1 - Math.pow(1 - e, 2));
      pose.z = r.wallZ;
      pose.yaw = a.dir * 1.25;
      pose.lean = lerp(0.75, 0, e);
      pose.armL = pose.armR = lerp(-2.6, 0.15, ease(clamp((u - 0.15) / 0.75, 0, 1)));
      pose.legL = lerp(-1.1, 0, e);
      pose.legR = lerp(-0.45, 0, e);
      pose.roll = Math.sin(t * 12) * 0.03 * (1 - u);
      return pose;
    }
    t -= PULL;
    const pose = this.walking(r.topX, b.x, t / r.finish, a.dir);
    pose.y = Math.max(heightOn(pose.x), r.topY - 0.03);
    pose.z = lerp(r.wallZ, b.z, ease(clamp(t / r.finish, 0, 1)));
    return pose;
  }
}
