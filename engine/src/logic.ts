// Ham thuan (khong phu thuoc React): tinh trang thai tung frame tu data.json.
// Film Kit 3.0: bo sung 2-bone IK, foot-locked stride cycle, acting profiles rieng tung nhan vat,
// phan ung lang nghe, dao cu gan tay (hand-anchored props), viseme + RMS lip-sync.
import { Easing, interpolate, random } from "remotion";
import type {
  ActorActingStyle,
  ActorAction,
  ActorData,
  ActorState,
  CameraKeyframe,
  CharacterAsset,
  EasingName,
  EffectAnim,
  ImpactWindow,
  LineData,
  PoseAsset,
  PropAnchorPoint,
  PropData,
  SceneData,
  SpeedLinesWindow,
  Variant,
} from "./types";

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const getEase = (name?: EasingName): ((t: number) => number) => {
  switch (name) {
    case "linear":
      return (t) => t;
    case "ease-in":
      return Easing.in(Easing.cubic);
    case "ease-out":
      return Easing.out(Easing.cubic);
    case "back-out":
      return Easing.out(Easing.back(1.35));
    case "expo-out":
      return Easing.out(Easing.exp);
    case "cubic-in-out":
      return Easing.inOut(Easing.cubic);
    case "smooth":
    default:
      return Easing.inOut(Easing.sin);
  }
};

export const windowAt = (wins: Array<[number, number]>, f: number): [number, number] | null => {
  for (const w of wins) if (f >= w[0] && f < w[1]) return w;
  return null;
};

export const stateAt = (states: ActorState[], f: number): ActorState => {
  let cur = states[0];
  for (const s of states) {
    if (s.from <= f) cur = s;
    else break;
  }
  return cur;
};

export const prevStateAt = (states: ActorState[], f: number): ActorState | null => {
  let prev: ActorState | null = null;
  let cur = states[0];
  for (const s of states) {
    if (s.from <= f) {
      prev = cur;
      cur = s;
    } else break;
  }
  return prev && prev !== cur ? prev : null;
};

export const lineAt = (lines: LineData[], f: number): LineData | null => {
  let lo = 0;
  let hi = lines.length - 1;
  let found: LineData | null = null;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].start <= f) {
      found = lines[mid];
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found && f < found.end ? found : null;
};

export const pickPose = (ch: CharacterAsset, name: string): PoseAsset =>
  ch.poses[name] ?? ch.poses[Object.keys(ch.poses)[0]];

export const pickVariant = (pose: PoseAsset, expr: string): Variant =>
  pose.expressions[expr] ?? pose.expressions["binh-thuong"] ?? pose.expressions[Object.keys(pose.expressions)[0]];

// ---------------------------------------------------------------- mieng (viseme + RMS 3 muc) va mat
export type MouthLevel = "closed" | "open" | "wide";

export const visemeToMouthLevel = (viseme?: string): MouthLevel => {
  if (!viseme || viseme === "X" || viseme === "M") return "closed";
  if (viseme === "A" || viseme === "O") return "wide";
  return "open";
};

export const mouthLevelAt = (
  id: string,
  win: [number, number] | null,
  f: number,
  fps: number,
  envelope?: number[],
  visemes?: string[],
): MouthLevel => {
  if (!win) return "closed";
  if (f >= win[1] - Math.max(1, Math.round(fps * 0.067))) return "closed";
  if (visemes && f >= 0 && f < visemes.length) {
    return visemeToMouthLevel(visemes[f]);
  }
  if (envelope && f >= 0 && f < envelope.length) {
    const amp = envelope[f];
    if (amp >= 0.58) return "wide";
    if (amp >= 0.18) return "open";
    return "closed";
  }
  const seg = Math.floor((f - win[0]) / Math.max(1, Math.round(fps * 0.095)));
  const r = random(`mouth-${id}-${seg}`);
  if (r > 0.72) return "wide";
  if (r > 0.32) return "open";
  return "closed";
};

export const mouthOpen = (id: string, win: [number, number], f: number, fps: number): boolean =>
  mouthLevelAt(id, win, f, fps) !== "closed";

export const isBlinking = (id: string, f: number, fps: number, acting: ActorActingStyle = "neutral"): boolean => {
  const baseSec = acting === "ceo-calm" ? 4.3 : acting === "heiress-lively" ? 2.9 : acting === "rival-sharp" ? 3.9 : 3.6;
  const cycle = Math.round(baseSec * fps);
  // Lech pha doc lap giua cac nhan vat de khong bao gio chop mat dong bo
  const phaseShift = Math.floor(random(`blink-phase-${id}`) * cycle);
  const shifted = f + phaseShift;
  const k = Math.floor(shifted / cycle);
  const offset = Math.floor(random(`blink-${id}-${k}`) * Math.max(4, cycle - 8));
  const pos = shifted - k * cycle;
  return pos >= offset && pos < offset + Math.max(2, Math.round(fps * 0.13));
};

export const breath = (id: string, f: number, fps: number, acting: ActorActingStyle = "neutral"): number => {
  const phase = random(`breath-${id}`) * Math.PI * 2;
  const period = acting === "ceo-calm" ? 3.8 : acting === "heiress-lively" ? 2.7 : acting === "rival-sharp" ? 3.4 : 3.2;
  const amp = acting === "ceo-calm" ? 0.0055 : acting === "heiress-lively" ? 0.0095 : 0.0075;
  return 1 + amp * Math.sin((f / fps) * ((Math.PI * 2) / period) + phase);
};

// Chuyen dong thu cap & dien xuat rieng theo tinh cach nhan vat (khong dong bo giua cac nhan vat)
export const secondaryMotion = (
  id: string,
  f: number,
  fps: number,
  talking: boolean,
  movingSpeed: number,
  acting: ActorActingStyle = "neutral",
  listening = false,
) => {
  const sec = f / fps;
  const phase = random(`sec-${id}`) * Math.PI * 2;
  const freqScale = acting === "ceo-calm" ? 0.72 : acting === "heiress-lively" ? 1.18 : acting === "rival-sharp" ? 0.88 : 1.0;
  const ampScale = acting === "ceo-calm" ? 0.55 : acting === "heiress-lively" ? 1.2 : acting === "rival-sharp" ? 0.75 : 1.0;

  const isMoving = movingSpeed > 0.0012;
  const swayAmp = isMoving ? 1.9 : talking ? 1.05 * ampScale : listening ? 0.65 * ampScale : 0.36 * ampScale;
  const swayFreq = (isMoving ? 7.2 : talking ? 3.1 : listening ? 1.85 : 1.25) * freqScale;
  const rot = Math.sin(sec * swayFreq + phase) * swayAmp;
  // follow-through tre 4 frame cho toc/trang phuc khi co rig phan lop
  const lagRot = Math.sin((sec - 4 / fps) * swayFreq + phase) * (swayAmp * 1.45);
  const walkBob = isMoving ? Math.abs(Math.sin(sec * 8.2 + phase)) : 0;

  // Phan ung lang nghe tu nhien: gat/nghieng dau tinh te khi nhan vat khac dang noi
  const listenNod =
    listening && !talking && !isMoving
      ? Math.max(0, Math.sin(sec * (1.7 * freqScale) + phase * 1.3) - 0.55) * (acting === "ceo-calm" ? 1.4 : 2.6)
      : 0;

  const headTilt = talking
    ? Math.sin(sec * 4.1 * freqScale + phase) * (1.6 * ampScale)
    : listening
      ? Math.sin(sec * 1.5 * freqScale + phase) * (1.0 * ampScale) + listenNod
      : Math.sin(sec * 1.1 * freqScale + phase) * (0.45 * ampScale);

  return {
    bodyRotate: rot,
    hairLagRotate: lagRot,
    headTilt,
    armSwing: isMoving ? Math.sin(sec * 8.2 + phase) * 14 : talking ? Math.sin(sec * 3.4 * freqScale + phase) * (4.5 * ampScale) : rot * 1.4,
    legSwing: isMoving ? Math.sin(sec * 8.2 + phase) * 18 : 0,
    walkBob,
    listenDy: listenNod * 0.8,
  };
};

// ---------------------------------------------------------------- Inverse Kinematics 2 khop (2-Bone Analytical IK)
export const solveTwoBoneIK = (
  root: [number, number],
  target: [number, number],
  len1: number,
  len2: number,
  bendDir: 1 | -1 = 1,
): { angle1Deg: number; angle2Deg: number; elbow: [number, number] } => {
  const dx = target[0] - root[0];
  const dy = target[1] - root[1];
  const maxDist = Math.max(1e-4, len1 + len2 - 1e-3);
  const minDist = Math.max(1e-4, Math.abs(len1 - len2) + 1e-3);
  const dist = clamp(Math.hypot(dx, dy), minDist, maxDist);

  const baseAngle = Math.atan2(dy, dx);
  const cosA = clamp((len1 * len1 + dist * dist - len2 * len2) / (2 * len1 * dist), -1, 1);
  const cosB = clamp((len1 * len1 + len2 * len2 - dist * dist) / (2 * len1 * len2), -1, 1);
  const angle1 = baseAngle + bendDir * Math.acos(cosA);
  const angle2 = bendDir * (Math.PI - Math.acos(cosB));
  const elbow: [number, number] = [root[0] + Math.cos(angle1) * len1, root[1] + Math.sin(angle1) * len1];
  return {
    angle1Deg: (angle1 * 180) / Math.PI,
    angle2Deg: (angle2 * 180) / Math.PI,
    elbow,
  };
};

// ---------------------------------------------------------------- keyframe nhan vat + foot locking
export type EvaluatedActor = {
  x: number;
  y: number;
  size: number;
  rotate: number;
  opacity: number;
  blur: number;
  facing: "left" | "right";
  pose: string;
  expression: string;
  speed: number; // normalized distance per frame
  velX: number;
  distanceTraveled: number; // tich luy quang duong ngang de khoa buoc chan (foot locking)
};

export const evaluateActor = (a: ActorData, st: ActorState, f: number): EvaluatedActor => {
  const kfs = a.keyframes;
  const base: EvaluatedActor = {
    x: a.x,
    y: a.y,
    size: a.size,
    rotate: 0,
    opacity: a.opacity ?? 1,
    blur: a.blur ?? 0,
    facing: a.facing,
    pose: st.pose,
    expression: st.expression,
    speed: 0,
    velX: 0,
    distanceTraveled: 0,
  };
  if (!kfs || kfs.length === 0) return base;

  const sampleNumeric = (key: "x" | "y" | "size" | "rotate" | "opacity" | "blur", fallback: number, atF: number) => {
    const pts = kfs.filter((k) => k[key] !== undefined);
    if (!pts.length) return fallback;
    if (atF <= pts[0].frame) return pts[0][key] as number;
    if (atF >= pts[pts.length - 1].frame) return pts[pts.length - 1][key] as number;
    for (let i = 0; i < pts.length - 1; i++) {
      const aPt = pts[i];
      const bPt = pts[i + 1];
      if (atF >= aPt.frame && atF <= bPt.frame) {
        const span = Math.max(1, bPt.frame - aPt.frame);
        const t = getEase(bPt.ease ?? aPt.ease)(clamp((atF - aPt.frame) / span));
        return (aPt[key] as number) + ((bPt[key] as number) - (aPt[key] as number)) * t;
      }
    }
    return fallback;
  };

  const x = sampleNumeric("x", base.x, f);
  const y = sampleNumeric("y", base.y, f);
  const prevX = sampleNumeric("x", base.x, f - 1);
  const prevY = sampleNumeric("y", base.y, f - 1);
  const size = sampleNumeric("size", base.size, f);
  const rotate = sampleNumeric("rotate", base.rotate, f);
  const opacity = sampleNumeric("opacity", base.opacity, f);
  const blur = sampleNumeric("blur", base.blur, f);

  let facing = base.facing;
  let pose = base.pose;
  let expression = base.expression;
  for (const k of kfs) {
    if (k.frame <= f) {
      if (k.facing) facing = k.facing;
      if (k.pose) pose = k.pose;
      if (k.expression) expression = k.expression;
    } else break;
  }

  // Tinh quang duong ngang tich luy qua cac doan keyframe (chinh xac, O(kfs)) de foot-locking khong truot chan
  let dist = 0;
  const xPts = kfs.filter((k) => k.x !== undefined);
  for (let i = 0; i < xPts.length - 1; i++) {
    const aPt = xPts[i];
    const bPt = xPts[i + 1];
    if (f <= aPt.frame) break;
    if (f >= bPt.frame) {
      dist += Math.abs((bPt.x as number) - (aPt.x as number));
    } else {
      const curAtF = sampleNumeric("x", base.x, f);
      dist += Math.abs(curAtF - (aPt.x as number));
      break;
    }
  }

  const velX = x - prevX;
  const speed = Math.hypot(velX, y - prevY);
  return { x, y, size, rotate, opacity, blur, facing, pose, expression, speed, velX, distanceTraveled: dist };
};

// Chon frame trong chu ky di bo / chay co FOOT LOCKING (buoc chan khop quang duong mat dat)
export const cycleFrameSrc = (
  pose: PoseAsset,
  v: Variant,
  f: number,
  fps: number,
  speed: number,
  distanceTraveled = 0,
  charSize = 0.65,
  aspect = 16 / 9,
): string | null => {
  const seq = v.frames?.length ? v.frames : pose.frames?.length ? pose.frames : null;
  if (!seq || seq.length < 2) return null;
  // Khi nhan vat di chuyen co quang duong: tien frame theo buoc chan thuc te (tranh truot chan)
  if (distanceTraveled > 0.001 && speed > 0.0004) {
    // 1 chu ky di bo (2 buoc trai+phai) ung voi ~0.48 * chieu cao chibi quy doi sang don vi chieu rong man hinh
    const strideW = Math.max(0.05, ((pose.strideRatio ?? 0.48) * charSize) / aspect);
    const phase = (distanceTraveled / strideW) * seq.length;
    const idx = Math.floor(Math.max(0, phase)) % seq.length;
    return seq[idx];
  }
  const rate = pose.cycleFps ?? (speed > 0.005 ? 10 : 7);
  const step = Math.max(1, Math.round(fps / rate));
  const idx = Math.floor(Math.max(0, f) / step) % seq.length;
  return seq[idx];
};

// ---------------------------------------------------------------- hanh dong vat ly (tiet che, khong meo anh)
export const actionPhysics = (actions: ActorAction[] | undefined, f: number, facing: "left" | "right", W: number, charH: number) => {
  let dx = 0;
  let dy = 0;
  let sx = 1;
  let sy = 1;
  let rot = 0;
  if (!actions?.length) return { dx, dy, sx, sy, rot };
  const dir = facing === "left" ? -1 : 1;

  for (const act of actions) {
    const t = f - act.from;
    if (t < 0 || t > act.frames) continue;
    const p = clamp(t / Math.max(1, act.frames));
    const s = act.strength;
    switch (act.kind) {
      case "stumble":
      case "bump": {
        if (p < 0.16) {
          const q = p / 0.16;
          dx += dir * W * 0.01 * q * s;
          sx *= 1 + 0.025 * q * s;
          sy *= 1 - 0.025 * q * s;
          rot += dir * 3.5 * q * s;
        } else if (p < 0.55) {
          const q = Easing.out(Easing.cubic)((p - 0.16) / 0.39);
          dx += -dir * W * 0.036 * q * s;
          dy += -charH * 0.035 * Math.sin(q * Math.PI) * s;
          sx *= 1 - 0.035 * Math.sin(q * Math.PI) * s;
          sy *= 1 + 0.04 * Math.sin(q * Math.PI) * s;
          rot += -dir * 9.5 * Math.sin(q * Math.PI) * s;
        } else {
          const q = (p - 0.55) / 0.45;
          const damp = Math.exp(-q * 3.5) * Math.cos(q * Math.PI * 2);
          dx += -dir * W * 0.036 * (1 - Easing.out(Easing.cubic)(q)) * s;
          rot += -dir * 3.2 * damp * s;
          sy *= 1 - 0.018 * damp * s;
          sx *= 1 + 0.018 * damp * s;
        }
        break;
      }
      case "recoil":
      case "startle":
      case "flinch": {
        const peak = Math.sin(Math.min(1, p / 0.45) * Math.PI);
        const settle = p > 0.45 ? Math.exp(-((p - 0.45) / 0.55) * 4) * Math.sin(((p - 0.45) / 0.55) * Math.PI * 2) : 0;
        const mag = act.kind === "flinch" ? 0.65 : 1.0;
        dy += -charH * 0.038 * peak * s * mag;
        dx += -dir * W * 0.02 * Math.sin(p * Math.PI) * s * mag;
        sy *= 1 + 0.04 * peak * s * mag - 0.015 * settle * s * mag;
        sx *= 1 - 0.03 * peak * s * mag + 0.015 * settle * s * mag;
        rot += -dir * 4.5 * peak * s * mag + dir * 1.5 * settle * s * mag;
        break;
      }
      case "lean-in":
      case "step-forward":
      case "hand-over": {
        const wave = Math.sin(p * Math.PI);
        dx += dir * W * (act.kind === "hand-over" ? 0.024 : 0.022) * wave * s;
        rot += dir * (act.kind === "hand-over" ? 5.2 : 3.8) * wave * s;
        dy += -charH * 0.008 * Math.abs(Math.sin(p * Math.PI * 2)) * s;
        break;
      }
      case "receive":
      case "pick-up":
      case "place": {
        const wave = Math.sin(p * Math.PI);
        dx += dir * W * 0.014 * wave * s;
        dy += charH * (act.kind === "pick-up" ? 0.045 : 0.018) * wave * s;
        rot += dir * (act.kind === "pick-up" ? 10 : 4.5) * wave * s;
        break;
      }
      case "bow": {
        const wave = Math.sin(p * Math.PI);
        rot += dir * 12 * wave * s;
        dy += charH * 0.016 * wave * s;
        break;
      }
      case "nod": {
        const wave = Math.sin(p * Math.PI * 2);
        dy += charH * 0.01 * Math.max(0, wave) * s;
        rot += dir * 2.8 * Math.max(0, wave) * s;
        break;
      }
      case "jump": {
        const arc = Math.sin(p * Math.PI);
        dy += -charH * 0.14 * arc * s;
        sy *= 1 + (p < 0.15 || p > 0.85 ? -0.04 : 0.04) * s;
        sx *= 1 + (p < 0.15 || p > 0.85 ? 0.04 : -0.03) * s;
        break;
      }
      case "sit": {
        const e = Easing.out(Easing.cubic)(p);
        dy += charH * 0.075 * e * s;
        rot += -dir * 2.2 * e * s;
        break;
      }
      case "stand": {
        const e = 1 - Easing.out(Easing.cubic)(p);
        dy += charH * 0.075 * e * s;
        rot += dir * 2.5 * Math.sin(p * Math.PI) * s;
        break;
      }
      case "turn": {
        // Quay nguoi gon gang voi anticipation nhe
        const dip = Math.sin(p * Math.PI);
        sx *= 1 - 0.18 * dip * s;
        dy += -charH * 0.012 * dip * s;
        break;
      }
      case "sigh": {
        const wave = Math.sin(p * Math.PI);
        dy += charH * 0.014 * wave * s;
        rot += -dir * 2.2 * wave * s;
        break;
      }
      case "smirk-tilt": {
        const wave = Math.sin(p * Math.PI);
        rot += -dir * 3.2 * wave * s;
        dy += -charH * 0.008 * wave * s;
        break;
      }
      case "fidget": {
        const w = Math.sin(p * Math.PI * 3);
        dx += W * 0.006 * w * s;
        rot += 2.2 * w * s;
        break;
      }
      case "walk":
      case "run":
      case "idle":
      default:
        break;
    }
  }
  return { dx, dy, sx, sy, rot };
};

// ---------------------------------------------------------------- bo cuc nhan vat & diem neo ban tay
export type Layout = {
  left: number;
  top: number;
  width: number;
  height: number;
  scale: number;
  ax: number;
  ay: number;
  anchorX: number;
  anchorY: number;
  headTop: number;
  bodyW: number;
  charH: number;
};

export const actorLayout = (
  a: { x: number; y: number; size: number },
  ch: CharacterAsset,
  pose: PoseAsset,
  W: number,
  H: number,
): Layout => {
  const charH = a.size * H;
  const scale = charH / ch.refHeight;
  const ax = a.x * W;
  const ay = a.y * H;
  return {
    left: ax - pose.anchor[0] * scale,
    top: ay - pose.anchor[1] * scale,
    width: pose.canvas[0] * scale,
    height: pose.canvas[1] * scale,
    scale,
    ax,
    ay,
    anchorX: pose.anchor[0] * scale,
    anchorY: pose.anchor[1] * scale,
    headTop: ay - pose.height * scale,
    bodyW: pose.width * scale,
    charH,
  };
};

// Tinh toa do diem neo (tay truoc, tay sau, nguc, dau, chan) theo don vi [0..1] tren man hinh
export const actorAnchorWorld = (
  a: ActorData,
  ch: CharacterAsset,
  f: number,
  fps: number,
  sceneEnd: number,
  W: number,
  H: number,
  anchor: PropAnchorPoint,
): { x: number; y: number; charH: number; facing: "left" | "right"; opacity: number } | null => {
  const win = windowAt(a.visible, f);
  if (!win) return null;
  const st = stateAt(a.states, f);
  const ev = evaluateActor(a, st, f);
  const pose = pickPose(ch, ev.pose);
  const lay = actorLayout(ev, ch, pose, W, H);
  const en = enterAnim(a, win, f, fps, sceneEnd, W);
  const phys = actionPhysics(a.actions, f, ev.facing, W, lay.charH);
  const dir = ev.facing === "left" ? -1 : 1;

  let localDx = 0;
  let localDy = 0;
  if (anchor === "hand-front") {
    if (pose.handAnchor) {
      localDx = (pose.handAnchor[0] - pose.anchor[0] / pose.canvas[0]) * lay.width * dir;
      localDy = (pose.handAnchor[1] - pose.anchor[1] / pose.canvas[1]) * lay.height;
    } else {
      localDx = dir * lay.bodyW * 0.36;
      localDy = -lay.charH * 0.34;
    }
  } else if (anchor === "hand-back") {
    localDx = -dir * lay.bodyW * 0.28;
    localDy = -lay.charH * 0.33;
  } else if (anchor === "chest") {
    localDx = dir * lay.bodyW * 0.08;
    localDy = -lay.charH * 0.36;
  } else if (anchor === "head") {
    localDx = 0;
    localDy = -lay.charH * 0.85;
  } else {
    localDx = 0;
    localDy = 0;
  }

  const wx = (lay.ax + en.dx + phys.dx + localDx) / W;
  const wy = (lay.ay + phys.dy + localDy) / H;
  return { x: wx, y: wy, charH: lay.charH, facing: ev.facing, opacity: en.opacity * ev.opacity };
};

export const enterAnim = (
  a: ActorData,
  win: [number, number],
  f: number,
  fps: number,
  sceneEnd: number,
  W: number,
): { opacity: number; dx: number; scale: number; sx: number; sy: number } => {
  const t = f - win[0] - a.enterDelay;
  const dur = Math.round(0.55 * fps);
  let opacity = 1;
  let dx = 0;
  let scale = 1;
  let sx = 1;
  let sy = 1;
  if (a.enter !== "none") {
    const p = clamp(t / dur);
    const e = Easing.out(Easing.back(1.3))(p);
    if (t < 0) opacity = 0;
    if (a.enter === "slide") {
      dx = (1 - e) * (a.x < 0.5 ? -1 : 1) * W * 0.35;
      opacity = t < 0 ? 0 : clamp(p * 3);
      const settle = p > 0.6 ? Math.sin(((p - 0.6) / 0.4) * Math.PI) : 0;
      sx = 1 + 0.02 * settle;
      sy = 1 - 0.02 * settle;
    } else if (a.enter === "pop") {
      scale = t < 0 ? 0 : 0.45 + 0.55 * e;
      opacity = t < 0 ? 0 : clamp(p * 4);
      const squash = Math.sin(p * Math.PI) * 0.035;
      sy = 1 + squash;
      sx = 1 - squash * 0.7;
    } else if (a.enter === "fade") {
      opacity = t < 0 ? 0 : p;
    }
  }
  if (win[1] < sceneEnd) {
    const out = Math.round(0.4 * fps);
    const q = clamp((f - (win[1] - out)) / out);
    if (q > 0) {
      dx += Easing.in(Easing.cubic)(q) * (a.x < 0.5 ? -1 : 1) * W * 0.4;
      opacity *= 1 - q;
    }
  }
  return { opacity, dx, scale, sx, sy };
};

export const hop = (
  talk: [number, number] | null,
  f: number,
  charH: number,
  acting: ActorActingStyle = "neutral",
): { dy: number; sx: number; sy: number } => {
  if (!talk) return { dy: 0, sx: 1, sy: 1 };
  const t = f - talk[0];
  if (t < 0 || t > 9) return { dy: 0, sx: 1, sy: 1 };
  // Tong tai diềm tĩnh không nhảy bật mạnh như tiểu thư
  const scaleAmp = acting === "ceo-calm" ? 0.35 : acting === "rival-sharp" ? 0.65 : acting === "heiress-lively" ? 1.0 : 0.85;
  if (t < 2) {
    return { dy: charH * 0.003 * (t / 2) * scaleAmp, sx: 1 + 0.015 * scaleAmp, sy: 1 - 0.015 * scaleAmp };
  }
  const q = (t - 2) / 7;
  const arc = Math.sin(q * Math.PI);
  return {
    dy: -charH * 0.016 * arc * scaleAmp,
    sx: 1 - 0.014 * arc * scaleAmp,
    sy: 1 + 0.018 * arc * scaleAmp,
  };
};

export const exprPop = (st: ActorState, winStart: number, f: number): { sx: number; sy: number; blend: number } => {
  if (st.from <= winStart) return { sx: 1, sy: 1, blend: 1 };
  const t = f - st.from;
  if (t < 0 || t > 8) return { sx: 1, sy: 1, blend: 1 };
  const blend = clamp(t / 3);
  const wave = Math.sin((t / 8) * Math.PI);
  return {
    sx: 1 - 0.015 * wave,
    sy: 1 + 0.022 * wave,
    blend,
  };
};

// ---------------------------------------------------------------- dao cu (props) theo keyframe & gan tay
export type EvaluatedProp = {
  x: number;
  y: number;
  size: number;
  rotate: number;
  scaleX: number;
  scaleY: number;
  opacity: number;
  blur: number;
  vel: number;
};

export const evaluateProp = (
  p: PropData,
  f: number,
  attachedWorld?: { x: number; y: number; charH: number; facing: "left" | "right"; opacity: number } | null,
  W = 1920,
  H = 1080,
): EvaluatedProp | null => {
  const kfs = p.keyframes;
  if (!kfs.length) return null;
  if (f < kfs[0].frame || f > kfs[kfs.length - 1].frame) return null;

  const sampleAt = (atF: number) => {
    if (atF <= kfs[0].frame) {
      const k = kfs[0];
      return {
        x: k.x,
        y: k.y,
        size: k.size,
        rotate: k.rotate ?? 0,
        scaleX: k.scaleX ?? 1,
        scaleY: k.scaleY ?? 1,
        opacity: k.opacity ?? 1,
        blur: k.blur ?? 0,
      };
    }
    for (let i = 0; i < kfs.length - 1; i++) {
      const a = kfs[i];
      const b = kfs[i + 1];
      if (atF >= a.frame && atF <= b.frame) {
        const span = Math.max(1, b.frame - a.frame);
        const t = getEase(b.ease ?? a.ease)(clamp((atF - a.frame) / span));
        const lerp = (v0: number, v1: number) => v0 + (v1 - v0) * t;
        return {
          x: lerp(a.x, b.x),
          y: lerp(a.y, b.y),
          size: lerp(a.size, b.size),
          rotate: lerp(a.rotate ?? 0, b.rotate ?? 0),
          scaleX: lerp(a.scaleX ?? 1, b.scaleX ?? 1),
          scaleY: lerp(a.scaleY ?? 1, b.scaleY ?? 1),
          opacity: lerp(a.opacity ?? 1, b.opacity ?? 1),
          blur: lerp(a.blur ?? 0, b.blur ?? 0),
        };
      }
    }
    const last = kfs[kfs.length - 1];
    return {
      x: last.x,
      y: last.y,
      size: last.size,
      rotate: last.rotate ?? 0,
      scaleX: last.scaleX ?? 1,
      scaleY: last.scaleY ?? 1,
      opacity: last.opacity ?? 1,
      blur: last.blur ?? 0,
    };
  };

  const cur = sampleAt(f);
  const prev = sampleAt(Math.max(kfs[0].frame, f - 1));

  // Neu prop dang trong cua so attachTo: khoa toa do theo diem neo ban tay nhan vat
  const att = p.attachTo;
  const inAttachWin =
    att &&
    attachedWorld &&
    (att.fromFrame === undefined || f >= att.fromFrame) &&
    (att.toFrame === undefined || f <= att.toFrame);

  if (inAttachWin && att && attachedWorld) {
    const dir = attachedWorld.facing === "left" ? -1 : 1;
    const ox = ((att.offsetX ?? 0) * attachedWorld.charH * dir) / W;
    const oy = ((att.offsetY ?? 0) * attachedWorld.charH) / H;
    return {
      ...cur,
      x: attachedWorld.x + ox,
      y: attachedWorld.y + oy,
      opacity: cur.opacity * attachedWorld.opacity,
      vel: 0,
    };
  }

  const vel = Math.hypot(cur.x - prev.x, cur.y - prev.y) + Math.abs(cur.rotate - prev.rotate) * 0.002;
  return { ...cur, vel };
};

// ---------------------------------------------------------------- may quay dien anh
const smooth = Easing.inOut(Easing.sin);

export const evaluateCameraKeyframes = (
  kfs: CameraKeyframe[] | undefined,
  f: number,
  W: number,
  H: number,
): { scale: number; tx: number; ty: number; rotate: number; vel: number } | null => {
  if (!kfs || !kfs.length) return null;
  const sampleAt = (atF: number) => {
    if (atF <= kfs[0].frame) return kfs[0];
    if (atF >= kfs[kfs.length - 1].frame) return kfs[kfs.length - 1];
    for (let i = 0; i < kfs.length - 1; i++) {
      const a = kfs[i];
      const b = kfs[i + 1];
      if (atF >= a.frame && atF <= b.frame) {
        const span = Math.max(1, b.frame - a.frame);
        const t = getEase(b.ease ?? a.ease)(clamp((atF - a.frame) / span));
        return {
          frame: atF,
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t,
          zoom: a.zoom + (b.zoom - a.zoom) * t,
          rotate: (a.rotate ?? 0) + ((b.rotate ?? 0) - (a.rotate ?? 0)) * t,
        };
      }
    }
    return kfs[kfs.length - 1];
  };
  const cur = sampleAt(f);
  const prev = sampleAt(f - 1);
  const tx = (0.5 - cur.x) * W * cur.zoom;
  const ty = (0.5 - cur.y) * H * cur.zoom;
  const vel = Math.hypot(cur.x - prev.x, cur.y - prev.y) + Math.abs(cur.zoom - prev.zoom);
  return { scale: cur.zoom, tx, ty, rotate: cur.rotate ?? 0, vel };
};

export const cameraTransform = (s: SceneData, f: number, W: number, H = 1080) => {
  const kfCam = evaluateCameraKeyframes(s.cameraKeyframes, f, W, H);
  if (kfCam) return kfCam;
  const p = smooth(clamp((f - s.start) / Math.max(1, s.end - s.start)));
  const sec = (f - s.start) / 30;
  switch (s.camera) {
    case "push-in":
      return { scale: 1 + 0.08 * p, tx: 0, ty: 0, rotate: 0, vel: 0 };
    case "pull-out":
      return { scale: 1.08 - 0.08 * p, tx: 0, ty: 0, rotate: 0, vel: 0 };
    case "pan-left":
      return { scale: 1.1, tx: (0.04 - 0.08 * p) * W, ty: 0, rotate: 0, vel: 0.002 };
    case "pan-right":
      return { scale: 1.1, tx: (-0.04 + 0.08 * p) * W, ty: 0, rotate: 0, vel: 0.002 };
    case "track-right":
      return { scale: 1.12, tx: (0.045 - 0.09 * p) * W, ty: 0, rotate: 0, vel: 0.004 };
    case "track-left":
      return { scale: 1.12, tx: (-0.045 + 0.09 * p) * W, ty: 0, rotate: 0, vel: 0.004 };
    case "dolly-zoom":
      return { scale: 1 + 0.12 * Easing.out(Easing.cubic)(p), tx: 0, ty: -0.018 * H * p, rotate: 0.45 * p, vel: 0.003 };
    case "reveal-up":
      return { scale: 1.09, tx: 0, ty: (-0.03 + 0.06 * p) * H, rotate: 0, vel: 0.002 };
    case "handheld":
      return {
        scale: 1.05,
        tx: Math.sin(sec * 2.1) * W * 0.0045 + Math.cos(sec * 3.7) * W * 0.0018,
        ty: Math.cos(sec * 1.9) * H * 0.0045,
        rotate: Math.sin(sec * 1.6) * 0.38,
        vel: 0.001,
      };
    default:
      return { scale: 1, tx: 0, ty: 0, rotate: 0, vel: 0 };
  }
};

export const focusAt = (s: SceneData, f: number, fps: number) => {
  const inF = Math.round(0.35 * fps);
  const outF = Math.round(0.45 * fps);
  for (const w of s.focus) {
    if (f >= w.from && f < w.to + outF) {
      const pin = Easing.out(Easing.cubic)(clamp((f - w.from) / inF));
      const pout = 1 - Easing.inOut(Easing.cubic)(clamp((f - w.to) / outF));
      return { target: w.target, amount: Math.min(pin, pout), zoom: w.zoom };
    }
  }
  return null;
};

export const shakeAt = (s: SceneData, f: number, H: number) => {
  for (const w of s.shakes) {
    const len = w.strength > 1 ? 20 : 13;
    const t = f - w.from;
    if (t >= 0 && t < len) {
      const amp = H * (w.strength > 1 ? 0.017 : 0.008) * (1 - t / len);
      return {
        x: amp * Math.sin(t * 1.9 + 0.5) * Math.cos(t * 0.7),
        y: amp * Math.cos(t * 2.3) * 0.8,
        strength: (1 - t / len) * w.strength,
      };
    }
  }
  return { x: 0, y: 0, strength: 0 };
};

export const speedLinesAt = (s: SceneData, f: number): SpeedLinesWindow | null => {
  for (const w of s.speedLines ?? []) {
    if (f >= w.from && f < w.to) return w;
  }
  return null;
};

export const impactAt = (s: SceneData, f: number): { style: ImpactWindow["style"]; progress: number } | null => {
  for (const w of s.impacts ?? []) {
    if (f >= w.from && f < w.from + w.frames) {
      return { style: w.style, progress: (f - w.from) / Math.max(1, w.frames) };
    }
  }
  return null;
};

// ---------------------------------------------------------------- chuyen canh
export const transitionIn = (s: SceneData) =>
  s.transition.type === "fade" || s.transition.type === "slide" ? Math.round(s.transition.frames / 2) : 0;

export const sceneStyle = (s: SceneData, f: number, W: number): { opacity: number; tx: number } => {
  const half = transitionIn(s);
  if (half === 0) return { opacity: 1, tx: 0 };
  const p = clamp((f - (s.start - half)) / (2 * half));
  if (s.transition.type === "fade") return { opacity: smooth(p), tx: 0 };
  return { opacity: 1, tx: (1 - Easing.out(Easing.cubic)(p)) * W };
};

export const flashAt = (scenes: SceneData[], f: number): { color: string; opacity: number } | null => {
  for (const s of scenes) {
    const t = s.transition;
    if (t.type !== "dip-black" && t.type !== "flash-white") continue;
    const half = Math.max(1, Math.round(t.frames / 2));
    const d = Math.abs(f - s.start);
    if (d < half) {
      return { color: t.type === "dip-black" ? "#000" : "#fff", opacity: 1 - d / half };
    }
  }
  return null;
};

// ---------------------------------------------------------------- hieu ung
export const effectMotion = (anim: EffectAnim, t: number, len: number, fps: number, seed: string, size: number) => {
  const pop = interpolate(t, [0, 5, 9], [0, 1.15, 1], CL);
  const fadeOut = interpolate(t, [len - 6, len], [1, 0], CL);
  let dx = 0;
  let dy = 0;
  let scale = pop;
  let rotate = 0;
  let opacity = fadeOut * clamp(t / 3);
  const sec = t / fps;
  switch (anim) {
    case "jitter": {
      const k = Math.floor(t / 2);
      dx = (random(`${seed}x${k}`) - 0.5) * size * 0.05;
      dy = (random(`${seed}y${k}`) - 0.5) * size * 0.05;
      rotate = (random(`${seed}r${k}`) - 0.5) * 6;
      break;
    }
    case "drip":
      dy = size * 0.16 * clamp(sec / 0.9);
      break;
    case "pulse":
      scale *= 1 + 0.1 * Math.abs(Math.sin(sec * Math.PI * 2.4));
      break;
    case "twinkle":
      opacity *= 0.65 + 0.35 * Math.sin(sec * Math.PI * 2.8);
      rotate = sec * 22;
      break;
    case "float":
      dy = -size * 0.28 * ((sec % 1.6) / 1.6);
      opacity *= 1 - 0.45 * ((sec % 1.6) / 1.6);
      break;
    case "bob":
      dy = Math.sin(sec * Math.PI * 1.6) * size * 0.05;
      break;
    default:
      break;
  }
  return { dx, dy, scale, rotate, opacity };
};

// ---------------------------------------------------------------- am thanh
export const duckAmount = (speaking: Array<[number, number]>, f: number, ramp: number): number => {
  let best = 0;
  for (const [a, b] of speaking) {
    if (f < a - ramp) break;
    if (f > b + ramp) continue;
    const v = f < a ? 1 - (a - f) / ramp : f > b ? 1 - (f - b) / ramp : 1;
    best = Math.max(best, v);
    if (best >= 1) break;
  }
  return clamp(best);
};
