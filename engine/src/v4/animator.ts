// Film Kit 4.0 — animator: locomotion (distance-driven, foot-locked), idle acting, clip layering,
// IK constraints, look-at and spring secondary motion. Every function is a PURE function of the frame,
// so Remotion can render frames in any order on any worker and get identical results.

import { CLIPS, sampleClip, type Clip, type IKChannel } from "./clips.ts";
import { clamp, ease, lerp, noise1, rand, type Vec2 } from "./math.ts";
import { ARMS, HEAD_ONLY, SPRING_BONES, UPPER_BODY } from "./rigs.ts";
import { addPose, applyLimbIK, emptyPose, overridePose, solveFK, tipWorld, type Pose, type SkeletonDef } from "./skeleton.ts";

// ------------------------------------------------------------------ acting profile
export type ActingProfile = {
  id: string;
  /** breathing period (s) and chest scale amplitude */
  breathPeriod: number;
  breathAmp: number;
  /** idle weight-shift period (s) and pelvis sway (rig px) */
  shiftPeriod: number;
  shiftAmp: number;
  /** head micro-motion amplitude (deg) */
  headJitter: number;
  /** listening reaction latency (s) and nod probability per phrase end */
  reactLatency: number;
  nodChance: number;
  /** walk: stride length (rig px), pelvis bob (rig px), arm swing (deg), forward lean (deg) */
  stride: number;
  bob: number;
  armSwing: number;
  lean: number;
  /** gesture energy multiplier (scales clip angles) */
  energy: number;
  /** blink base interval (s) */
  blinkInterval: number;
};

export const ACTING: Record<string, ActingProfile> = {
  neutral: { id: "neutral", breathPeriod: 3.4, breathAmp: 0.008, shiftPeriod: 7, shiftAmp: 3, headJitter: 0.8, reactLatency: 0.35, nodChance: 0.5, stride: 230, bob: 7, armSwing: 18, lean: 3, energy: 1, blinkInterval: 3.6 },
  "ceo-calm": { id: "ceo-calm", breathPeriod: 4.2, breathAmp: 0.006, shiftPeriod: 11, shiftAmp: 1.5, headJitter: 0.35, reactLatency: 0.7, nodChance: 0.25, stride: 250, bob: 4, armSwing: 10, lean: 1, energy: 0.7, blinkInterval: 4.6 },
  "heiress-lively": { id: "heiress-lively", breathPeriod: 2.8, breathAmp: 0.011, shiftPeriod: 4.5, shiftAmp: 4.5, headJitter: 1.4, reactLatency: 0.18, nodChance: 0.8, stride: 205, bob: 10, armSwing: 24, lean: 4, energy: 1.25, blinkInterval: 2.9 },
  "rival-sharp": { id: "rival-sharp", breathPeriod: 3.6, breathAmp: 0.007, shiftPeriod: 8, shiftAmp: 2.5, headJitter: 0.6, reactLatency: 0.45, nodChance: 0.2, stride: 240, bob: 5, armSwing: 12, lean: 0, energy: 0.9, blinkInterval: 4.0 },
  "extra-busy": { id: "extra-busy", breathPeriod: 3.2, breathAmp: 0.007, shiftPeriod: 6, shiftAmp: 2, headJitter: 0.7, reactLatency: 0.5, nodChance: 0.3, stride: 235, bob: 6, armSwing: 14, lean: 4, energy: 0.8, blinkInterval: 3.8 },
};

export const profileOf = (id?: string): ActingProfile => ACTING[id ?? "neutral"] ?? ACTING.neutral;

// ------------------------------------------------------------------ root motion (from world keyframes)
/** A function giving the character's root (ground point) in RIG units along its path at frame f. */
export type RootPath = (f: number) => { x: number; y: number };

/** Smoothed speed (rig px / frame) — symmetric window, pure in f. */
export const speedAt = (path: RootPath, f: number, win = 3): number => {
  const a = path(f - win);
  const b = path(f + win);
  return Math.hypot(b.x - a.x, b.y - a.y) / (2 * win);
};

/** Distance travelled since `from`, integrated at 1-frame resolution (pure; O(f-from)). */
export const distanceAt = (path: RootPath, from: number, f: number): number => {
  let d = 0;
  let prev = path(from);
  for (let i = from + 1; i <= f; i++) {
    const p = path(i);
    d += Math.hypot(p.x - prev.x, p.y - prev.y);
    prev = p;
  }
  return d;
};

// ------------------------------------------------------------------ locomotion
export type FootState = { x: number; lift: number; planted: boolean };

/**
 * Foot position (relative to pelvis ground point, rig px, +x = facing direction) for a distance-driven cycle.
 * Plants are at fixed ground distances, so while planted the foot's WORLD position is constant ⇒ no sliding.
 * `contact` = fraction of the stride a foot stays planted (0.5–0.65 for walks, < 0.5 for runs).
 */
export const footAt = (d: number, stride: number, phaseOffset: number, contact: number, liftH: number): FootState => {
  const S = stride;
  const u = d / S + phaseOffset; // cycles
  const k = Math.floor(u);
  const local = u - k; // 0..1 within this foot's cycle
  // plant k sits at distance (k - phaseOffset + 0.5)*S : the hip passes over the planted foot mid-contact
  const plantD = (k - phaseOffset + contact / 2) * S;
  if (local < contact) {
    return { x: plantD - d, lift: 0, planted: true };
  }
  const s = (local - contact) / (1 - contact); // swing progress
  const nextPlantD = plantD + S;
  const e = ease("cubic-in-out", s);
  const x = lerp(plantD, nextPlantD, e) - d;
  const lift = Math.sin(Math.PI * s) * liftH * (s < 0.5 ? 1 : 0.85);
  return { x, lift, planted: false };
};

export type LocomotionOut = {
  pose: Pose;
  feet: { N: FootState; F: FootState };
  weight: number; // 0 idle .. 1 full walk
};

export const locomotion = (
  d: number,
  speed: number,
  prof: ActingProfile,
  run = false,
  stanceHalf = 26,
): LocomotionOut => {
  const walkRef = run ? 10 : 4.5; // rig px / frame at which the cycle is at full amplitude
  const w = clamp(speed / walkRef);
  const stride = prof.stride * (run ? 1.6 : 1);
  const contact = run ? 0.38 : 0.6;
  const liftH = run ? 60 : 34;
  const nW = footAt(d, stride, 0, contact, liftH);
  const fW = footAt(d, stride, 0.5, contact, liftH);
  // idle stance (feet slightly apart); blend targets, not angles, so feet stay on the ground
  const N: FootState = { x: lerp(stanceHalf * 0.6, nW.x, w), lift: nW.lift * w, planted: w < 0.05 || nW.planted };
  const F: FootState = { x: lerp(-stanceHalf * 0.6, fW.x, w), lift: fW.lift * w, planted: w < 0.05 || fW.planted };
  const cyc = (d / stride) * Math.PI * 2;
  const u = ((d / stride) % 1 + 1) % 1; // near-foot cycle phase (0 = near foot plants)
  // Pelvis height follows the feet: lowest at double support (both feet down, legs apart), highest at
  // passing (one leg straight under the hip). Double support centres are at u = 0.05 and 0.55 for contact 0.6.
  // The drop at double support is exactly what the stride geometry needs, so legs stay nearly straight
  // (anime chibi walks read best with ~10–15° knee bend at passing, not a crouch).
  const legLen = 299;
  const reachX = contact * 0.5 * stride + 20;
  const need = legLen - Math.sqrt(Math.max(0, legLen * legLen - reachX * reachX));
  const ds = (1 + Math.cos(4 * Math.PI * (u - contact / 12))) / 2; // 1 at double support, 0 at passing
  const drop = w * (need * ds + 3 + (run ? 18 : 0));
  const rise = w * prof.bob * 0.35 * (1 - ds); // small lift at passing (weight over the straight leg)
  const pose = emptyPose();
  pose.root = [0, drop - rise];
  // arms counter-swing the legs: near arm is BACK when the near foot is forward (u ≈ 0.05)
  const swing = Math.cos(2 * Math.PI * (u - contact / 12)) * prof.armSwing * w * (run ? 1.6 : 1);
  pose.rot.upperArmN = swing;
  pose.rot.upperArmF = -swing;
  pose.rot.foreArmN = -Math.max(0, -swing) * 0.6 - (run ? 70 : 10) * w;
  pose.rot.foreArmF = -Math.max(0, swing) * 0.6 - (run ? 70 : 10) * w;
  pose.rot.spine = prof.lean * w * (run ? 2.5 : 1);
  pose.rot.chest = -Math.cos(2 * Math.PI * u) * 1.5 * w; // shoulders counter-rotate the hips
  // head stabilises against the bob with a 2-frame-ish lag (follow-through), keeping the eye line level
  pose.rot.head = -Math.sin(cyc * 2 - 0.6) * 1.0 * w;
  return { pose, feet: { N, F }, weight: w };
};

// ------------------------------------------------------------------ idle acting (not a sine metronome)
export const idleLayer = (id: string, f: number, fps: number, prof: ActingProfile, listening: boolean): Pose => {
  const t = f / fps;
  const ph = rand(`ph-${id}`) * 10;
  const p = emptyPose();
  const br = Math.sin(((t + ph) / prof.breathPeriod) * Math.PI * 2);
  p.scl = { chest: 1 + br * prof.breathAmp };
  p.offset = { chest: [0, -br * 2.2] };
  // weight shift: slow noise, pelvis sways and spine compensates (balance)
  const shift = noise1(`shift-${id}`, (t + ph) / prof.shiftPeriod);
  p.root = [shift * prof.shiftAmp, 0];
  p.rot.spine = -shift * 1.4;
  p.rot.chest = shift * 0.6;
  // head micro-motion: noise, larger when listening
  const hj = prof.headJitter * (listening ? 1.6 : 1);
  p.rot.head = noise1(`head-${id}`, (t + ph) * 0.45) * hj;
  p.rot.neck = noise1(`neck-${id}`, (t + ph) * 0.3) * hj * 0.4;
  // relaxed arms hang with slight asymmetric drift
  p.rot.upperArmN = 4 + noise1(`aN-${id}`, t * 0.2) * 2;
  p.rot.upperArmF = -3 + noise1(`aF-${id}`, t * 0.22) * 2;
  p.rot.foreArmN = -8;
  p.rot.foreArmF = -6;
  return p;
};

// ------------------------------------------------------------------ action instances & state machine
export type ActionInstance = {
  clip: string;
  from: number; // frame
  /** optional override of clip duration (frames) */
  frames?: number;
  /** IK targets in rig space of THIS character (prepare converts world targets) */
  targets?: Partial<Record<IKChannel, Vec2>>;
  /** hold the final pose after the clip ends until this frame (e.g. sat down) */
  holdUntil?: number;
  strength?: number;
};

const MASKS: Record<Clip["mask"], Set<string> | undefined> = {
  full: undefined,
  upper: UPPER_BODY,
  head: HEAD_ONLY,
  arms: ARMS,
};

export type TransitionIssue = { at: number; from: string; to: string; message: string };

/**
 * State-machine validation: whole-body clips need a valid predecessor (e.g. stand-up only after sit-down).
 * Gestures (upper/head/arms) layer freely. Returns issues instead of throwing so QA can report them.
 */
export const validateTransitions = (actions: ActionInstance[]): TransitionIssue[] => {
  const issues: TransitionIssue[] = [];
  const full = actions.filter((a) => CLIPS[a.clip]?.mask === "full").sort((a, b) => a.from - b.from);
  let state = "stand";
  for (const a of actions) if (!CLIPS[a.clip]) issues.push({ at: a.from, from: "?", to: a.clip, message: `unknown clip ${a.clip}` });
  for (const a of full) {
    if (a.clip === "stand-up" && state !== "sit") issues.push({ at: a.from, from: state, to: a.clip, message: "stand-up requires a prior sit-down" });
    if (a.clip !== "stand-up" && state === "sit")
      issues.push({ at: a.from, from: state, to: a.clip, message: `cannot ${a.clip} while seated — insert stand-up first` });
    if (a.clip === "sit-down") state = "sit";
    else if (a.clip === "stand-up") state = "stand";
  }
  return issues;
};

const BLEND_IN = 5;
const BLEND_OUT = 7;

export type AnimFrame = {
  pose: Pose;
  swap: Record<string, string>;
  ikWeights: Partial<Record<IKChannel, number>>;
  ikTargets: Partial<Record<IKChannel, Vec2>>;
  activeClips: string[];
  feet: { N: FootState; F: FootState };
  seated: boolean;
};

/** Evaluate all layers for frame f (before IK). */
export const evaluateLayers = (
  id: string,
  f: number,
  fps: number,
  prof: ActingProfile,
  loco: LocomotionOut,
  actions: ActionInstance[],
  listening: boolean,
): AnimFrame => {
  let pose = addPose(loco.pose, idleLayer(id, f, fps, prof, listening), 1 - loco.weight * 0.85);
  const swap: Record<string, string> = {};
  const ikWeights: Partial<Record<IKChannel, number>> = {};
  const ikTargets: Partial<Record<IKChannel, Vec2>> = {};
  const active: string[] = [];
  let seated = false;
  for (const a of [...actions].sort((x, y) => x.from - y.from)) {
    const clip = CLIPS[a.clip];
    if (!clip) continue;
    const durF = a.frames ?? Math.round(clip.duration * fps);
    const end = a.from + durF;
    const holdEnd = a.holdUntil ?? (clip.loop ? end : end);
    if (f < a.from || f > Math.max(end, holdEnd) + BLEND_OUT) continue;
    const tNorm = clip.loop ? (f - a.from) / Math.max(1, Math.round(clip.duration * fps)) : (f - a.from) / Math.max(1, durF);
    const s = sampleClip(clip, Math.min(clip.loop ? tNorm : 1, tNorm), fps, a.from, f);
    let w = clamp((f - a.from) / BLEND_IN);
    const lastF = Math.max(end, holdEnd);
    if (f > lastF) w *= 1 - clamp((f - lastF) / BLEND_OUT);
    // whole-body ending clips (sit-down) keep their pose while held; others blend back out at their end
    if (clip.mask === "full" && clip.blend === "override" && a.holdUntil === undefined && !clip.loop) {
      // keys already return to neutral at t=1 for these clips
    }
    const strength = (a.strength ?? 1) * prof.energy;
    const scaled: Pose = { ...s.pose, rot: Object.fromEntries(Object.entries(s.pose.rot).map(([k, v]) => [k, v * strength])) };
    if (clip.blend === "additive") pose = addPose(pose, scaled, w, MASKS[clip.mask]);
    else pose = overridePose(pose, addPose(scaled, { rot: {}, root: pose.root }, 1), w, MASKS[clip.mask]);
    Object.assign(swap, s.swap);
    for (const [ch, v] of Object.entries(s.ik) as [IKChannel, number][]) {
      ikWeights[ch] = Math.max(ikWeights[ch] ?? 0, v * w);
      if (a.targets?.[ch]) ikTargets[ch] = a.targets[ch]!;
    }
    if (a.clip === "sit-down" && f >= end) seated = true;
    if (a.clip === "stand-up" && f >= a.from) seated = false;
    active.push(a.clip);
  }
  return { pose, swap, ikWeights, ikTargets, activeClips: active, feet: loco.feet, seated };
};

// ------------------------------------------------------------------ constraints: feet on ground, hand targets
export const applyConstraints = (sk: SkeletonDef, fr: AnimFrame): Pose => {
  let pose = fr.pose;
  const root = pose.root ?? [0, 0];
  const ankleH = 22;
  // FEET: always solve leg IK against the ground (contacts locked unless a clip lifts them, e.g. jump)
  for (const side of ["N", "F"] as const) {
    const ft = fr.feet[side];
    const ch: IKChannel = side === "N" ? "footN" : "footF";
    const w = fr.ikWeights[ch] ?? 1;
    if (w <= 0) continue;
    // feet are expressed relative to the ground point; root offset moves the pelvis, not the feet
    // targets are absolute rig coordinates (ground point = origin): moving the pelvis via pose.root bends the legs instead of sliding the feet
    const target: Vec2 = [ft.x + (side === "N" ? 10 : -10), sk.groundY - ankleH - ft.lift];
    const res = applyLimbIK(sk, { ...pose, root: [root[0], root[1]] }, side === "N" ? "thighN" : "thighF", side === "N" ? "shinN" : "shinF", target, 1, undefined, w);
    pose = res.pose;
    // keep the sole flat: foot counter-rotates the leg chain
    const world = solveFK(sk, pose);
    const shin = side === "N" ? "shinN" : "shinF";
    const shinAng = Math.atan2(world[shin][1], world[shin][0]) * (180 / Math.PI);
    pose = { ...pose, rot: { ...pose.rot, [side === "N" ? "footN" : "footF"]: -shinAng * (ft.lift > 1 ? 0.5 : 1) } };
  }
  // HANDS: reach semantic targets with elbow bending backwards (bendSign -1)
  for (const side of ["N", "F"] as const) {
    const ch: IKChannel = side === "N" ? "handN" : "handF";
    const w = fr.ikWeights[ch] ?? 0;
    const tg = fr.ikTargets[ch];
    if (w <= 0 || !tg) continue;
    pose = applyLimbIK(sk, pose, side === "N" ? "upperArmN" : "upperArmF", side === "N" ? "foreArmN" : "foreArmF", tg, -1, undefined, w).pose;
  }
  return pose;
};

// ------------------------------------------------------------------ look-at with eye lead / head lag
export type GazeEvent = { at: number; target: Vec2 | null }; // null = forward / neutral

/** Head angle toward the current gaze target: eyes switch first (returned separately), head eases in after `lag`. */
export const gazeAt = (
  events: GazeEvent[],
  f: number,
  headPos: Vec2,
  fps: number,
  maxHead = 10,
): { head: number; eyes: Vec2 } => {
  if (!events.length) return { head: 0, eyes: [0, 0] };
  const sorted = [...events].sort((a, b) => a.at - b.at);
  let cur = sorted[0];
  let prev: GazeEvent | null = null;
  for (const e of sorted) {
    if (e.at <= f) {
      prev = cur === e ? prev : cur;
      cur = e;
    }
  }
  const angTo = (t: Vec2 | null) => {
    if (!t) return 0;
    const dx = t[0] - headPos[0];
    const dy = t[1] - headPos[1];
    return clamp((Math.atan2(dy, Math.max(30, Math.abs(dx))) * 180) / Math.PI, -maxHead, maxHead);
  };
  const eyeDir = (t: Vec2 | null): Vec2 => {
    if (!t) return [0, 0];
    const dx = t[0] - headPos[0];
    const dy = t[1] - headPos[1];
    const n = Math.max(1, Math.hypot(dx, dy));
    return [dx / n, dy / n];
  };
  const lag = Math.round(fps * 0.08);
  const turn = Math.round(fps * 0.3);
  const k = cur.at <= f ? ease("cubic-in-out", clamp((f - cur.at - lag) / turn)) : 0;
  const a0 = prev ? angTo(prev.target) : 0;
  const a1 = angTo(cur.at <= f ? cur.target : null);
  return { head: lerp(a0, a1, k), eyes: cur.at <= f ? eyeDir(cur.target) : [0, 0] };
};

// ------------------------------------------------------------------ springs (hair, skirt, tie)
export type SpringParams = { stiffness: number; damping: number; gain: number };
export const DEFAULT_SPRINGS: Record<string, SpringParams> = {
  hairBack: { stiffness: 0.12, damping: 0.18, gain: 0.9 },
  hairFront: { stiffness: 0.2, damping: 0.25, gain: 0.5 },
  hairSideN: { stiffness: 0.14, damping: 0.2, gain: 1.1 },
  hairSideF: { stiffness: 0.14, damping: 0.2, gain: 1.1 },
  skirt: { stiffness: 0.16, damping: 0.22, gain: 0.6 },
  tie: { stiffness: 0.1, damping: 0.14, gain: 1.2 },
};

/**
 * Deterministic spring: re-simulated from `f - window` each frame with zero initial state.
 * `driver(i)` returns the parent's world angle (deg) at frame i; the spring lags it (follow-through / overlap).
 */
export const springAngle = (driver: (i: number) => number, f: number, p: SpringParams, window = 45, minFrame = -Infinity): number => {
  const start = Math.max(minFrame, f - window);
  let x = 0; // spring displacement (deg) relative to parent
  let v = 0;
  let prevDrive = driver(start);
  for (let i = start + 1; i <= f; i++) {
    const d = driver(i);
    const accel = d - prevDrive; // parent angular velocity in deg/frame
    prevDrive = d;
    // the bone resists the parent's motion (inertia), then springs back
    v += -accel * p.gain - x * p.stiffness - v * p.damping;
    x += v;
  }
  return clamp(x, -25, 25);
};

export const SPRING_LIST = SPRING_BONES;

// ------------------------------------------------------------------ end effectors (for props / QA)
export const handWorld = (sk: SkeletonDef, pose: Pose, side: "N" | "F"): Vec2 => tipWorld(sk, solveFK(sk, pose), side === "N" ? "handN" : "handF");
