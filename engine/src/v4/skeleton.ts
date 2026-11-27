// Film Kit 4.0 — 2D skeleton: bone hierarchy, forward kinematics, two-bone IK with joint limits, look-at.
// Coordinates: rig space in pixels of the reference drawing, y grows DOWN (screen space).
// Rotations: degrees, positive = clockwise on screen (same as CSS rotate()).
// Bones rest pointing along local +Y (downwards) so limbs hang naturally at 0°.

import { apply, clamp, DEG, IDENTITY, mul, rotateDeg, translate, type Mat, type Vec2 } from "./math.ts";

export type BoneDef = {
  id: string;
  parent: string | null;
  /** joint position in the parent's local space (rig px) */
  pos: Vec2;
  /** rest rotation relative to parent (deg) */
  rest?: number;
  /** bone length along local +Y (rig px) — used by IK and end-effector queries */
  len?: number;
  /** allowed local rotation range relative to rest (deg) */
  limits?: [number, number];
};

export type SkeletonDef = {
  id: string;
  bones: BoneDef[];
  /** y of the ground in rig space when standing (feet soles) */
  groundY: number;
};

/** Animated pose: local rotation offsets (deg) per bone + root translation in rig px. */
export type Pose = {
  rot: Record<string, number>;
  root?: Vec2;
  /** optional per-bone translation offsets (e.g. squash of torso, hair bounce) */
  offset?: Record<string, Vec2>;
  /** optional per-bone uniform scale (used sparingly: breathing chest, squash ≤ 4 %) */
  scl?: Record<string, number>;
};

export const emptyPose = (): Pose => ({ rot: {}, root: [0, 0], offset: {}, scl: {} });

export type WorldBones = Record<string, Mat>;

/** Topologically order bones once (parents first). */
export const orderBones = (sk: SkeletonDef): BoneDef[] => {
  const byId = new Map(sk.bones.map((b) => [b.id, b]));
  const out: BoneDef[] = [];
  const seen = new Set<string>();
  const visit = (b: BoneDef, stack: Set<string>) => {
    if (seen.has(b.id)) return;
    if (stack.has(b.id)) throw new Error(`skeleton ${sk.id}: cycle at ${b.id}`);
    stack.add(b.id);
    if (b.parent) {
      const p = byId.get(b.parent);
      if (!p) throw new Error(`skeleton ${sk.id}: bone ${b.id} has unknown parent ${b.parent}`);
      visit(p, stack);
    }
    seen.add(b.id);
    out.push(b);
  };
  for (const b of sk.bones) visit(b, new Set());
  return out;
};

const orderCache = new WeakMap<SkeletonDef, BoneDef[]>();
const ordered = (sk: SkeletonDef) => {
  let o = orderCache.get(sk);
  if (!o) {
    o = orderBones(sk);
    orderCache.set(sk, o);
  }
  return o;
};

/** Clamp a local rotation to the bone's joint limits. */
export const limitRot = (b: BoneDef, deg: number): number => (b.limits ? clamp(deg, b.limits[0], b.limits[1]) : deg);

/** Forward kinematics: world matrix for every bone. `base` places the rig root in its parent space. */
export const solveFK = (sk: SkeletonDef, pose: Pose, base: Mat = IDENTITY): WorldBones => {
  const world: WorldBones = {};
  const root = pose.root ?? [0, 0];
  for (const b of ordered(sk)) {
    const parentM = b.parent ? world[b.parent] : mul(base, translate(root[0], root[1]));
    const off = pose.offset?.[b.id] ?? [0, 0];
    const r = (b.rest ?? 0) + limitRot(b, pose.rot[b.id] ?? 0);
    let m = mul(parentM, translate(b.pos[0] + off[0], b.pos[1] + off[1]));
    m = mul(m, rotateDeg(r));
    const s = pose.scl?.[b.id];
    if (s !== undefined && s !== 1) m = mul(m, [s, 0, 0, s, 0, 0]);
    world[b.id] = m;
  }
  return world;
};

export const jointWorld = (world: WorldBones, id: string): Vec2 => apply(world[id], [0, 0]);
export const tipWorld = (sk: SkeletonDef, world: WorldBones, id: string): Vec2 => {
  const b = sk.bones.find((x) => x.id === id);
  return apply(world[id], [0, b?.len ?? 0]);
};

// ------------------------------------------------------------------ two-bone IK
export type IKResult = {
  /** world-space direction angle of bone 1 / bone 2 measured from +Y (deg, clockwise) */
  a1World: number;
  a2World: number;
  /** local rotation of bone 2 relative to bone 1 (deg) */
  bend: number;
  elbow: Vec2;
  end: Vec2;
  reached: boolean;
};

/**
 * Analytic two-bone IK in a y-down plane.
 * bendSign +1 bends the middle joint clockwise (e.g. knee forward when facing right), -1 the other way.
 * Distance is clamped to [|l1-l2|+ε, l1+l2-ε] so limbs never hyper-extend or fold through themselves.
 */
export const twoBoneIK = (root: Vec2, target: Vec2, l1: number, l2: number, bendSign: 1 | -1): IKResult => {
  const dx = target[0] - root[0];
  const dy = target[1] - root[1];
  const rawDist = Math.hypot(dx, dy);
  const maxD = (l1 + l2) * 0.999;
  const minD = Math.abs(l1 - l2) + 1e-3;
  const dist = clamp(rawDist, minD, maxD);
  // angle of root->target measured from +Y, clockwise positive: atan2(-dx, dy)
  const base = Math.atan2(-dx, dy);
  const cosA = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1);
  const A = Math.acos(cosA);
  const cosB = clamp((l1 * l1 + l2 * l2 - dist * dist) / (2 * l1 * l2), -1, 1);
  const B = Math.acos(cosB); // interior angle at the middle joint
  const a1 = base - bendSign * A;
  const bend = bendSign * (Math.PI - B);
  const a2 = a1 + bend;
  const elbow: Vec2 = [root[0] - Math.sin(a1) * l1, root[1] + Math.cos(a1) * l1];
  const end: Vec2 = [elbow[0] - Math.sin(a2) * l2, elbow[1] + Math.cos(a2) * l2];
  return { a1World: a1 / DEG, a2World: a2 / DEG, bend: bend / DEG, elbow, end, reached: rawDist <= maxD + 1e-6 && rawDist >= minD - 1e-6 };
};

/**
 * Apply two-bone IK to a chain (upper -> lower) inside an existing pose, respecting joint limits.
 * Returns a new pose. World angle of the parent of `upper` is read from FK so it works at any depth.
 */
export const applyLimbIK = (
  sk: SkeletonDef,
  pose: Pose,
  upper: string,
  lower: string,
  target: Vec2,
  bendSign: 1 | -1,
  base: Mat = IDENTITY,
  weight = 1,
): { pose: Pose; ik: IKResult } => {
  const bu = sk.bones.find((b) => b.id === upper);
  const bl = sk.bones.find((b) => b.id === lower);
  if (!bu || !bl) throw new Error(`IK chain ${upper}/${lower} not in skeleton ${sk.id}`);
  const world = solveFK(sk, pose, base);
  const root = jointWorld(world, upper);
  const l1 = Math.hypot(bl.pos[0], bl.pos[1]) || bu.len || 1;
  const l2 = bl.len ?? l1;
  const ik = twoBoneIK(root, target, l1, l2, bendSign);
  const parentAngle = bu.parent ? Math.atan2(world[bu.parent][1], world[bu.parent][0]) / DEG : 0;
  const upLocal = ik.a1World - parentAngle - (bu.rest ?? 0);
  const loLocal = ik.bend - (bl.rest ?? 0);
  const cur1 = pose.rot[upper] ?? 0;
  const cur2 = pose.rot[lower] ?? 0;
  const next: Pose = {
    ...pose,
    rot: {
      ...pose.rot,
      [upper]: limitRot(bu, cur1 + (wrapDeg(upLocal - cur1)) * weight),
      [lower]: limitRot(bl, cur2 + (wrapDeg(loLocal - cur2)) * weight),
    },
  };
  return { pose: next, ik };
};

export const wrapDeg = (d: number): number => {
  let x = d % 360;
  if (x > 180) x -= 360;
  if (x < -180) x += 360;
  return x;
};

/** Head/eye look-at: returns a clamped local rotation that points `bone`'s +X/forward toward a target. */
export const lookAtAngle = (from: Vec2, target: Vec2, facing: 1 | -1, maxDeg: number): number => {
  const dx = (target[0] - from[0]) * facing;
  const dy = target[1] - from[1];
  // forward is +X when facing right; tilting the head down to look at something low is clockwise (positive)
  const ang = Math.atan2(dy, Math.max(1e-3, Math.abs(dx))) / DEG;
  return clamp(ang, -maxDeg, maxDeg) * facing;
};

/** Blend two poses (linear in angle space, shortest arc). */
export const blendPose = (a: Pose, b: Pose, t: number): Pose => {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const rot: Record<string, number> = {};
  const keys = new Set([...Object.keys(a.rot), ...Object.keys(b.rot)]);
  for (const k of keys) {
    const x = a.rot[k] ?? 0;
    const y = b.rot[k] ?? 0;
    rot[k] = x + wrapDeg(y - x) * t;
  }
  const ra = a.root ?? [0, 0];
  const rb = b.root ?? [0, 0];
  const offset: Record<string, Vec2> = {};
  for (const k of new Set([...Object.keys(a.offset ?? {}), ...Object.keys(b.offset ?? {})])) {
    const p = a.offset?.[k] ?? [0, 0];
    const q = b.offset?.[k] ?? [0, 0];
    offset[k] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  }
  const scl: Record<string, number> = {};
  for (const k of new Set([...Object.keys(a.scl ?? {}), ...Object.keys(b.scl ?? {})])) {
    const p = a.scl?.[k] ?? 1;
    const q = b.scl?.[k] ?? 1;
    scl[k] = p + (q - p) * t;
  }
  return { rot, root: [ra[0] + (rb[0] - ra[0]) * t, ra[1] + (rb[1] - ra[1]) * t], offset, scl };
};

/** Add pose `b` on top of `a` (additive layer, e.g. breathing, nods, gestures masked to upper body). */
export const addPose = (a: Pose, b: Pose, weight = 1, mask?: Set<string>): Pose => {
  const rot = { ...a.rot };
  for (const [k, v] of Object.entries(b.rot)) if (!mask || mask.has(k)) rot[k] = (rot[k] ?? 0) + v * weight;
  const offset = { ...(a.offset ?? {}) };
  for (const [k, v] of Object.entries(b.offset ?? {})) {
    if (mask && !mask.has(k)) continue;
    const p = offset[k] ?? [0, 0];
    offset[k] = [p[0] + v[0] * weight, p[1] + v[1] * weight];
  }
  const scl = { ...(a.scl ?? {}) };
  for (const [k, v] of Object.entries(b.scl ?? {})) {
    if (mask && !mask.has(k)) continue;
    scl[k] = (scl[k] ?? 1) * (1 + (v - 1) * weight);
  }
  const ra = a.root ?? [0, 0];
  const rb = b.root ?? [0, 0];
  return { rot, root: [ra[0] + rb[0] * weight, ra[1] + rb[1] * weight], offset, scl };
};

/** Overwrite pose `a` with `b` for masked bones (override layer with weight). */
export const overridePose = (a: Pose, b: Pose, weight: number, mask?: Set<string>): Pose => {
  if (weight <= 0) return a;
  const blended = blendPose(a, b, weight);
  if (!mask) return blended;
  const rot = { ...a.rot };
  for (const k of mask) if (k in blended.rot) rot[k] = blended.rot[k];
  return { ...a, rot, root: blended.root };
};
