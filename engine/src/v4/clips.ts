// Film Kit 4.0 — reusable animation clip library (pose-to-pose with key + breakdown poses).
// Clips are data: durations in seconds, keys at normalised time 0..1, each with its own easing INTO that key.
// `step` = anime timing (1 = on ones, 2 = on twos). `mask` = which bones the clip drives.
// `ik` channels let a clip reach to a semantic target supplied at use time (partner hand, table, cup, mouth).
// `events` mark prop hand-offs and contacts so the prop system and QA can check them.

import { ease, stepFrame, type EaseName, type Vec2 } from "./math.ts";
import { blendPose, type Pose } from "./skeleton.ts";

export type ClipKey = {
  t: number;
  kind: "key" | "breakdown" | "hold";
  ease?: EaseName;
  rot?: Record<string, number>;
  root?: Vec2;
  offset?: Record<string, Vec2>;
  scl?: Record<string, number>;
  /** hand-pose / part swaps that become active from this key (e.g. {handN: "grip"}) */
  swap?: Record<string, string>;
  /** IK weights per channel at this key (0..1) */
  ik?: Partial<Record<IKChannel, number>>;
};

export type IKChannel = "handN" | "handF" | "footN" | "footF";

export type ClipEvent = { t: number; type: "grab" | "release" | "contact" | "sfx"; channel?: IKChannel; name?: string };

export type ClipMask = "full" | "upper" | "head" | "arms";

export type Clip = {
  id: string;
  duration: number; // seconds
  mask: ClipMask;
  blend: "override" | "additive";
  step: 1 | 2 | 3;
  loop?: boolean;
  keys: ClipKey[];
  events?: ClipEvent[];
  /** whole-body root motion in rig px over the clip (forward = +x in facing space) */
  rootMotion?: Vec2;
  /** clips that may not blend directly into this one need a breakdown or cut (state machine rule) */
  requires?: { from: string[]; via: string };
  description: string;
};

// ------------------------------------------------------------------ sampling
export const sampleClip = (clip: Clip, tNorm: number, fps: number, startFrame = 0, frame?: number): {
  pose: Pose;
  swap: Record<string, string>;
  ik: Partial<Record<IKChannel, number>>;
} => {
  // anime stepping: quantise the sampling time to the clip's step grid
  let t = tNorm;
  if (clip.step > 1 && frame !== undefined) {
    const durF = Math.max(1, clip.duration * fps);
    const qf = stepFrame(frame, clip.step, startFrame);
    t = (qf - startFrame) / durF;
  }
  if (clip.loop) t = ((t % 1) + 1) % 1;
  else t = Math.min(1, Math.max(0, t));
  const keys = clip.keys;
  const swap: Record<string, string> = {};
  for (const k of keys) if (k.t <= t && k.swap) Object.assign(swap, k.swap);
  let i = 0;
  while (i < keys.length - 1 && keys[i + 1].t <= t) i++;
  const a = keys[i];
  const b = keys[Math.min(i + 1, keys.length - 1)];
  const span = Math.max(1e-6, b.t - a.t);
  const local = a === b ? 0 : (t - a.t) / span;
  const w = a.kind === "hold" ? 0 : ease(b.ease ?? "smooth", local);
  const pa: Pose = { rot: a.rot ?? {}, root: a.root ?? [0, 0], offset: a.offset ?? {}, scl: a.scl ?? {} };
  const pb: Pose = { rot: b.rot ?? {}, root: b.root ?? [0, 0], offset: b.offset ?? {}, scl: b.scl ?? {} };
  const ik: Partial<Record<IKChannel, number>> = {};
  for (const ch of ["handN", "handF", "footN", "footF"] as IKChannel[]) {
    const x = a.ik?.[ch];
    const y = b.ik?.[ch];
    if (x !== undefined || y !== undefined) ik[ch] = (x ?? 0) + ((y ?? 0) - (x ?? 0)) * w;
  }
  return { pose: blendPose(pa, pb, w), swap, ik };
};

// ------------------------------------------------------------------ library
// Angles: positive = clockwise on screen for a character FACING RIGHT.
// For the head/chest leaning forward (toward facing direction) use positive values.
// Upper arm swinging forward (toward facing) = negative (arm rotates counter-clockwise up toward +x).

const K = (t: number, kind: ClipKey["kind"], rot: Record<string, number>, extra: Partial<ClipKey> = {}): ClipKey => ({
  t,
  kind,
  rot,
  ...extra,
});

export const CLIPS: Record<string, Clip> = {
  nod: {
    id: "nod",
    description: "Gật đầu: hạ đầu nhanh, bật lên chậm, cổ đi trước đầu (overlap).",
    duration: 0.62,
    mask: "head",
    blend: "additive",
    step: 1,
    keys: [
      K(0, "key", { neck: 0, head: 0 }),
      K(0.12, "breakdown", { neck: -2, head: -3 }, { ease: "ease-out" }), // small anticipation up
      K(0.38, "key", { neck: 6, head: 12 }, { ease: "ease-in" }),
      K(0.62, "breakdown", { neck: 1, head: 3 }, { ease: "ease-out" }),
      K(1, "key", { neck: 0, head: 0 }, { ease: "smooth" }),
    ],
  },
  "nod-double": {
    id: "nod-double",
    description: "Gật hai nhịp (đồng ý nhiệt tình).",
    duration: 0.9,
    mask: "head",
    blend: "additive",
    step: 1,
    keys: [
      K(0, "key", { head: 0, neck: 0 }),
      K(0.22, "key", { head: 11, neck: 5 }, { ease: "ease-in" }),
      K(0.4, "breakdown", { head: 1, neck: 0 }, { ease: "ease-out" }),
      K(0.62, "key", { head: 8, neck: 3 }, { ease: "ease-in" }),
      K(1, "key", { head: 0, neck: 0 }, { ease: "smooth" }),
    ],
  },
  "shake-head": {
    id: "shake-head",
    description: "Lắc đầu: trong 2D cutout thể hiện bằng nghiêng đầu luân phiên + swap view mắt nếu có.",
    duration: 0.9,
    mask: "head",
    blend: "additive",
    step: 2,
    keys: [
      K(0, "key", { head: 0 }),
      K(0.2, "key", { head: -7, neck: -2 }, { ease: "ease-out", swap: { eyes: "look-back" } }),
      K(0.45, "key", { head: 7, neck: 2 }, { ease: "cubic-in-out", swap: { eyes: "look-fwd" } }),
      K(0.7, "key", { head: -5, neck: -1 }, { ease: "cubic-in-out", swap: { eyes: "look-back" } }),
      K(1, "key", { head: 0, neck: 0 }, { ease: "smooth", swap: { eyes: "default" } }),
    ],
  },
  bow: {
    id: "bow",
    description: "Cúi chào: anticipation thẳng lưng, gập từ hông, giữ, đứng lên chậm hơn lúc cúi.",
    duration: 1.6,
    mask: "full",
    blend: "override",
    step: 1,
    keys: [
      K(0, "key", {}),
      K(0.1, "breakdown", { spine: -3, head: -2 }, { ease: "ease-out" }),
      K(0.35, "key", { spine: 26, chest: 8, neck: 4, head: 6, upperArmN: 4, upperArmF: 4 }, { ease: "cubic-in-out", root: [-6, 6] }),
      K(0.6, "hold", { spine: 27, chest: 8, neck: 5, head: 7, upperArmN: 4, upperArmF: 4 }, { root: [-6, 6] }),
      K(0.65, "key", { spine: 27, chest: 8, neck: 5, head: 7, upperArmN: 4, upperArmF: 4 }, { root: [-6, 6] }),
      K(1, "key", {}, { ease: "smooth" }),
    ],
  },
  wave: {
    id: "wave",
    description: "Vẫy tay gần: nâng cánh tay theo cung, cẳng tay vẫy 3 nhịp, cổ tay trễ pha (follow-through).",
    duration: 1.4,
    mask: "arms",
    blend: "override",
    step: 2,
    keys: [
      K(0, "key", {}),
      K(0.18, "key", { upperArmN: -130, foreArmN: -40, handN: 0 }, { ease: "back-out", swap: { handN: "open" } }),
      K(0.32, "key", { upperArmN: -132, foreArmN: -15, handN: -15 }, { ease: "cubic-in-out" }),
      K(0.46, "key", { upperArmN: -130, foreArmN: -50, handN: 15 }, { ease: "cubic-in-out" }),
      K(0.6, "key", { upperArmN: -132, foreArmN: -15, handN: -15 }, { ease: "cubic-in-out" }),
      K(0.74, "key", { upperArmN: -130, foreArmN: -45, handN: 12 }, { ease: "cubic-in-out" }),
      K(1, "key", {}, { ease: "smooth", swap: { handN: "relaxed" } }),
    ],
  },
  point: {
    id: "point",
    description: "Chỉ tay: kéo tay về sau (anticipation) rồi duỗi về mục tiêu, giữ, hạ xuống.",
    duration: 1.3,
    mask: "upper",
    blend: "override",
    step: 1,
    keys: [
      K(0, "key", {}),
      K(0.14, "breakdown", { upperArmN: 15, foreArmN: -35, chest: -3 }, { ease: "ease-out" }),
      K(0.3, "key", { upperArmN: -78, foreArmN: -6, handN: 0, chest: 4, head: 3 }, { ease: "expo-out", swap: { handN: "point" } }),
      K(0.75, "hold", { upperArmN: -76, foreArmN: -6, handN: 0, chest: 4, head: 3 }),
      K(1, "key", {}, { ease: "smooth", swap: { handN: "relaxed" } }),
    ],
  },
  "cross-arms": {
    id: "cross-arms",
    description: "Khoanh tay: tay nâng lên ngực rồi swap sang lớp 'armsCrossed' (cần part riêng).",
    duration: 0.8,
    mask: "upper",
    blend: "override",
    step: 2,
    keys: [
      K(0, "key", {}),
      K(0.45, "breakdown", { upperArmN: -40, foreArmN: -110, upperArmF: -35, foreArmF: -105, chest: -2 }, { ease: "ease-out" }),
      K(0.6, "key", { chest: -3, head: -2 }, { ease: "ease-out", swap: { arms: "crossed" } }),
      K(1, "hold", { chest: -3, head: -2 }, { swap: { arms: "crossed" } }),
    ],
  },
  "hands-on-hips": {
    id: "hands-on-hips",
    description: "Chống nạnh: khuỷu tay mở ra ngoài, tay đặt hông, ngực ưỡn.",
    duration: 0.7,
    mask: "upper",
    blend: "override",
    step: 2,
    keys: [
      K(0, "key", {}),
      K(0.55, "key", { upperArmN: -38, foreArmN: -118, upperArmF: 38, foreArmF: -118, chest: -4, head: -3 }, { ease: "back-out", swap: { handN: "fist", handF: "fist" } }),
      K(1, "hold", { upperArmN: -38, foreArmN: -118, upperArmF: 38, foreArmF: -118, chest: -4, head: -3 }),
    ],
  },
  give: {
    id: "give",
    description: "Đưa đồ: thân đổ tới, tay gần vươn tới tay người nhận (IK target 'partnerHand'), nhả đồ ở 0.62.",
    duration: 1.2,
    mask: "upper",
    blend: "override",
    step: 1,
    keys: [
      K(0, "key", {}, { ik: { handN: 0 } }),
      K(0.18, "breakdown", { chest: -2, upperArmN: 10 }, { ease: "ease-out", ik: { handN: 0 } }),
      K(0.5, "key", { spine: 7, chest: 4, head: 4 }, { ease: "cubic-in-out", ik: { handN: 1 }, swap: { handN: "hold" } }),
      K(0.7, "hold", { spine: 7, chest: 4, head: 4 }, { ik: { handN: 1 }, swap: { handN: "open" } }),
      K(1, "key", {}, { ease: "smooth", ik: { handN: 0 }, swap: { handN: "relaxed" } }),
    ],
    events: [{ t: 0.62, type: "release", channel: "handN" }],
  },
  receive: {
    id: "receive",
    description: "Nhận đồ: tay vươn tới vị trí đồ vật (IK 'propAnchor'), nắm ở 0.6, kéo về ngực.",
    duration: 1.2,
    mask: "upper",
    blend: "override",
    step: 1,
    keys: [
      K(0, "key", {}, { ik: { handN: 0 } }),
      K(0.3, "breakdown", { spine: 3, head: 5 }, { ease: "ease-out", ik: { handN: 0.5 }, swap: { handN: "open" } }),
      K(0.55, "key", { spine: 6, chest: 3, head: 4 }, { ease: "cubic-in-out", ik: { handN: 1 } }),
      K(0.65, "hold", { spine: 6, chest: 3, head: 4 }, { ik: { handN: 1 }, swap: { handN: "grip" } }),
      K(1, "key", { upperArmN: -20, foreArmN: -95 }, { ease: "smooth", ik: { handN: 0 }, swap: { handN: "grip" } }),
    ],
    events: [{ t: 0.6, type: "grab", channel: "handN" }],
  },
  "pick-up": {
    id: "pick-up",
    description: "Nhặt đồ: khuỵu gối (hông hạ, chân giữ IK trên sàn), thân gập, tay chạm vật (IK 'floorTarget').",
    duration: 1.6,
    mask: "full",
    blend: "override",
    step: 1,
    keys: [
      K(0, "key", {}, { ik: { handN: 0, footN: 1, footF: 1 } }),
      K(0.4, "key", { spine: 34, chest: 10, head: 8 }, { ease: "cubic-in-out", root: [0, 70], ik: { handN: 1, footN: 1, footF: 1 }, swap: { handN: "open" } }),
      K(0.52, "hold", { spine: 34, chest: 10, head: 8 }, { root: [0, 70], ik: { handN: 1, footN: 1, footF: 1 }, swap: { handN: "grip" } }),
      K(1, "key", { upperArmN: -15, foreArmN: -60 }, { ease: "smooth", root: [0, 0], ik: { handN: 0, footN: 1, footF: 1 }, swap: { handN: "grip" } }),
    ],
    events: [{ t: 0.5, type: "grab", channel: "handN" }],
  },
  "put-down": {
    id: "put-down",
    description: "Đặt đồ xuống bàn (IK 'surfaceTarget'), nhả ở 0.55, rút tay về.",
    duration: 1.1,
    mask: "upper",
    blend: "override",
    step: 1,
    keys: [
      K(0, "key", {}, { ik: { handN: 0 } }),
      K(0.45, "key", { spine: 10, chest: 4, head: 6 }, { ease: "cubic-in-out", ik: { handN: 1 } }),
      K(0.6, "hold", { spine: 10, chest: 4, head: 6 }, { ik: { handN: 1 }, swap: { handN: "open" } }),
      K(1, "key", {}, { ease: "smooth", ik: { handN: 0 }, swap: { handN: "relaxed" } }),
    ],
    events: [{ t: 0.55, type: "release", channel: "handN" }],
  },
  drink: {
    id: "drink",
    description: "Uống: tay đưa ly lên miệng theo cung (IK 'mouth'), đầu ngửa nhẹ, giữ, hạ ly.",
    duration: 2.0,
    mask: "upper",
    blend: "override",
    step: 1,
    keys: [
      K(0, "key", {}, { ik: { handN: 0 } }),
      K(0.3, "key", { head: -6, neck: -3 }, { ease: "cubic-in-out", ik: { handN: 1 } }),
      K(0.65, "hold", { head: -9, neck: -4 }, { ik: { handN: 1 }, swap: { eyes: "closed-soft" } }),
      K(1, "key", {}, { ease: "smooth", ik: { handN: 0 }, swap: { eyes: "default" } }),
    ],
  },
  "type-keyboard": {
    id: "type-keyboard",
    description: "Gõ phím: hai tay luân phiên nhấp, vai rung nhỏ, đầu nghiêng về màn hình. Lặp, on twos.",
    duration: 0.8,
    mask: "upper",
    blend: "override",
    step: 2,
    loop: true,
    keys: [
      K(0, "key", { upperArmN: -42, foreArmN: -62, upperArmF: -40, foreArmF: -60, head: 6, chest: 3 }),
      K(0.25, "key", { upperArmN: -40, foreArmN: -68, upperArmF: -40, foreArmF: -58, head: 6, chest: 3 }, { ease: "ease-out" }),
      K(0.5, "key", { upperArmN: -42, foreArmN: -62, upperArmF: -38, foreArmF: -66, head: 7, chest: 3 }, { ease: "ease-out" }),
      K(0.75, "key", { upperArmN: -41, foreArmN: -64, upperArmF: -40, foreArmF: -60, head: 6, chest: 3 }, { ease: "ease-out" }),
      K(1, "key", { upperArmN: -42, foreArmN: -62, upperArmF: -40, foreArmF: -60, head: 6, chest: 3 }, { ease: "ease-out" }),
    ],
  },
  "phone-look": {
    id: "phone-look",
    description: "Xem điện thoại: tay cầm máy trước ngực, đầu cúi, ngón cái lướt (lặp chậm).",
    duration: 2.4,
    mask: "upper",
    blend: "override",
    step: 2,
    loop: true,
    keys: [
      K(0, "key", { upperArmN: -25, foreArmN: -112, head: 14, neck: 6 }, { swap: { handN: "phone" } }),
      K(0.5, "key", { upperArmN: -26, foreArmN: -115, head: 15, neck: 6, handN: 4 }, { ease: "smooth" }),
      K(1, "key", { upperArmN: -25, foreArmN: -112, head: 14, neck: 6 }, { ease: "smooth" }),
    ],
  },
  surprise: {
    id: "surprise",
    description: "Giật mình: co người (anticipation), bật lên-ra sau, tay nâng, rung tắt dần (settle).",
    duration: 1.1,
    mask: "full",
    blend: "override",
    step: 1,
    keys: [
      K(0, "key", {}),
      K(0.1, "breakdown", { spine: 5, head: 6 }, { ease: "ease-out", root: [0, 8], scl: { chest: 0.98 } }),
      K(0.26, "key", { spine: -12, chest: -6, head: -10, upperArmN: -55, foreArmN: -70, upperArmF: 40, foreArmF: -60 }, { ease: "expo-out", root: [-14, -26], scl: { chest: 1.02 }, swap: { handN: "open", handF: "open", eyes: "wide" } }),
      K(0.5, "breakdown", { spine: -7, chest: -3, head: -5, upperArmN: -40, foreArmN: -60, upperArmF: 30, foreArmF: -50 }, { ease: "ease-out", root: [-16, -4] }),
      K(0.7, "breakdown", { spine: -9, chest: -4, head: -7, upperArmN: -44, foreArmN: -64, upperArmF: 33, foreArmF: -54 }, { ease: "smooth", root: [-16, 0] }),
      K(1, "key", { spine: -4, head: -3, upperArmN: -20, foreArmN: -40, upperArmF: 15, foreArmF: -30 }, { ease: "smooth", root: [-16, 0] }),
    ],
    rootMotion: [-16, 0],
  },
  "angry-step": {
    id: "angry-step",
    description: "Tức giận: dậm tới, nắm tay, thân đổ về trước, đầu hất.",
    duration: 0.9,
    mask: "full",
    blend: "override",
    step: 1,
    keys: [
      K(0, "key", {}),
      K(0.2, "breakdown", { spine: -4, head: -4 }, { ease: "ease-out", root: [-4, -4] }),
      K(0.45, "key", { spine: 10, chest: 6, head: 6, upperArmN: 12, foreArmN: -40, upperArmF: -12, foreArmF: -40 }, { ease: "expo-out", root: [18, 4], swap: { handN: "fist", handF: "fist" } }),
      K(1, "key", { spine: 6, chest: 3, head: 3, upperArmN: 8, foreArmN: -30, upperArmF: -8, foreArmF: -30 }, { ease: "smooth", root: [18, 0] }),
    ],
    rootMotion: [18, 0],
  },
  embarrassed: {
    id: "embarrassed",
    description: "Ngượng: rụt vai, cúi đầu, hai tay đan trước bụng, lắc nhẹ người.",
    duration: 1.6,
    mask: "upper",
    blend: "override",
    step: 2,
    keys: [
      K(0, "key", {}),
      K(0.3, "key", { chest: 4, neck: 6, head: 12, upperArmN: -18, foreArmN: -70, upperArmF: -14, foreArmF: -72 }, { ease: "cubic-in-out", offset: { chest: [0, 6] }, swap: { eyes: "look-down" } }),
      K(0.55, "key", { spine: 3, chest: 4, neck: 6, head: 14, upperArmN: -18, foreArmN: -70, upperArmF: -14, foreArmF: -72 }, { ease: "smooth", offset: { chest: [0, 6] } }),
      K(0.8, "key", { spine: -3, chest: 4, neck: 6, head: 12, upperArmN: -18, foreArmN: -70, upperArmF: -14, foreArmF: -72 }, { ease: "smooth", offset: { chest: [0, 6] } }),
      K(1, "key", { chest: 3, neck: 5, head: 10, upperArmN: -16, foreArmN: -68, upperArmF: -12, foreArmF: -70 }, { ease: "smooth", offset: { chest: [0, 5] } }),
    ],
  },
  laugh: {
    id: "laugh",
    description: "Cười: đầu ngửa, vai nảy theo nhịp cười (on twos), giảm dần.",
    duration: 1.5,
    mask: "upper",
    blend: "additive",
    step: 2,
    keys: [
      K(0, "key", {}),
      K(0.15, "key", { head: -8, chest: -4 }, { ease: "ease-out", offset: { chest: [0, -6] } }),
      K(0.3, "key", { head: -5, chest: -2 }, { ease: "ease-in", offset: { chest: [0, 2] } }),
      K(0.45, "key", { head: -8, chest: -4 }, { ease: "ease-out", offset: { chest: [0, -5] } }),
      K(0.6, "key", { head: -4, chest: -2 }, { ease: "ease-in", offset: { chest: [0, 2] } }),
      K(0.78, "key", { head: -6, chest: -3 }, { ease: "ease-out", offset: { chest: [0, -3] } }),
      K(1, "key", {}, { ease: "smooth" }),
    ],
  },
  cry: {
    id: "cry",
    description: "Khóc: cúi đầu, tay gần đưa lên mắt, vai giật nhỏ không đều.",
    duration: 2.2,
    mask: "upper",
    blend: "override",
    step: 2,
    keys: [
      K(0, "key", {}),
      K(0.25, "key", { neck: 8, head: 14, chest: 5, upperArmN: -95, foreArmN: -120 }, { ease: "cubic-in-out", swap: { eyes: "closed-tears", handN: "relaxed" } }),
      K(0.4, "key", { neck: 8, head: 15, chest: 7, upperArmN: -96, foreArmN: -120 }, { ease: "ease-out", offset: { chest: [0, 4] } }),
      K(0.55, "key", { neck: 8, head: 14, chest: 5, upperArmN: -95, foreArmN: -120 }, { ease: "ease-in" }),
      K(0.72, "key", { neck: 8, head: 16, chest: 7, upperArmN: -96, foreArmN: -121 }, { ease: "ease-out", offset: { chest: [0, 4] } }),
      K(1, "hold", { neck: 8, head: 14, chest: 5, upperArmN: -95, foreArmN: -120 }),
    ],
  },
  "sit-down": {
    id: "sit-down",
    description: "Ngồi xuống: nhìn ghế, hông lùi + hạ (root), gập gối (IK chân giữ nguyên trên sàn), thân đổ tới để giữ thăng bằng rồi thẳng lại.",
    duration: 1.3,
    mask: "full",
    blend: "override",
    step: 1,
    keys: [
      K(0, "key", {}, { ik: { footN: 1, footF: 1 } }),
      K(0.15, "breakdown", { head: 8 }, { ease: "ease-out", ik: { footN: 1, footF: 1 } }),
      K(0.55, "key", { spine: 22, chest: 6, head: 2, upperArmN: -20, upperArmF: -18 }, { ease: "cubic-in-out", root: [-50, 95], ik: { footN: 1, footF: 1 } }),
      K(1, "key", { spine: 2, upperArmN: -10, foreArmN: -50, upperArmF: -8, foreArmF: -48 }, { ease: "ease-out", root: [-70, 130], ik: { footN: 1, footF: 1 } }),
    ],
    rootMotion: [-70, 130],
  },
  "stand-up": {
    id: "stand-up",
    description: "Đứng dậy: đổ người tới (anticipation, dồn trọng tâm lên chân), đẩy lên, thẳng lưng.",
    duration: 1.2,
    mask: "full",
    blend: "override",
    step: 1,
    keys: [
      K(0, "key", { spine: 2, upperArmN: -10, foreArmN: -50, upperArmF: -8, foreArmF: -48 }, { root: [-70, 130], ik: { footN: 1, footF: 1 } }),
      K(0.35, "key", { spine: 30, chest: 6, head: -4, upperArmN: 10, upperArmF: 12 }, { ease: "cubic-in-out", root: [-40, 120], ik: { footN: 1, footF: 1 } }),
      K(0.75, "breakdown", { spine: 8, head: -2 }, { ease: "ease-out", root: [-4, 12], ik: { footN: 1, footF: 1 } }),
      K(1, "key", {}, { ease: "smooth", root: [0, 0], ik: { footN: 1, footF: 1 } }),
    ],
    requires: { from: ["walk"], via: "sit-down" },
  },
  jump: {
    id: "jump",
    description: "Nhảy: ngồi thấp (anticipation squash), bật lên (stretch ≤3%), đỉnh cung, tiếp đất squash, hồi.",
    duration: 1.1,
    mask: "full",
    blend: "override",
    step: 1,
    keys: [
      K(0, "key", {}, { ik: { footN: 1, footF: 1 } }),
      K(0.2, "key", { spine: 14, head: 6, upperArmN: 30, upperArmF: 32 }, { ease: "ease-out", root: [0, 40], scl: { chest: 0.98 }, ik: { footN: 1, footF: 1 } }),
      K(0.36, "key", { spine: -6, head: -6, upperArmN: -120, upperArmF: -110 }, { ease: "expo-out", root: [0, -150], scl: { chest: 1.03 }, ik: { footN: 0, footF: 0 } }),
      K(0.55, "breakdown", { spine: 0, head: 2, upperArmN: -60, upperArmF: -55, thighN: -30, shinN: 50, thighF: -20, shinF: 40 }, { ease: "ease-in", root: [0, -160], ik: { footN: 0, footF: 0 } }),
      K(0.72, "key", { spine: 16, head: 6, upperArmN: 20, upperArmF: 22 }, { ease: "ease-in", root: [0, 40], scl: { chest: 0.97 }, ik: { footN: 1, footF: 1 } }),
      K(1, "key", {}, { ease: "smooth", ik: { footN: 1, footF: 1 } }),
    ],
  },
  stumble: {
    id: "stumble",
    description: "Loạng choạng sau va chạm: bị đẩy lùi, thân ngả sau, tay vung giữ thăng bằng, bước lùi, đứng vững.",
    duration: 1.2,
    mask: "full",
    blend: "override",
    step: 1,
    keys: [
      K(0, "key", {}),
      K(0.08, "key", { spine: -16, chest: -6, head: -14, upperArmN: -70, foreArmN: -40, upperArmF: 60, foreArmF: -30 }, { ease: "expo-out", root: [-26, -6], swap: { handN: "open", handF: "open", eyes: "wide" } }),
      K(0.35, "breakdown", { spine: -10, chest: -4, head: -6, upperArmN: -90, foreArmN: -20, upperArmF: 80, foreArmF: -20 }, { ease: "ease-out", root: [-60, 0] }),
      K(0.6, "breakdown", { spine: 6, head: 4, upperArmN: -30, upperArmF: 30 }, { ease: "cubic-in-out", root: [-70, 4] }),
      K(1, "key", {}, { ease: "smooth", root: [-72, 0] }),
    ],
    rootMotion: [-72, 0],
  },
  dodge: {
    id: "dodge",
    description: "Né: hạ người và nghiêng sang bên, đầu cúi, rồi trở lại.",
    duration: 0.8,
    mask: "full",
    blend: "override",
    step: 1,
    keys: [
      K(0, "key", {}),
      K(0.25, "key", { spine: -18, head: 10, upperArmN: -40, upperArmF: 30 }, { ease: "expo-out", root: [-30, 50] }),
      K(0.55, "hold", { spine: -18, head: 10, upperArmN: -40, upperArmF: 30 }, { root: [-30, 50] }),
      K(1, "key", {}, { ease: "smooth", root: [-20, 0] }),
    ],
  },
  hug: {
    id: "hug",
    description: "Ôm: bước tới, hai tay vòng (IK 'partnerBack'), đầu nghiêng tựa, giữ.",
    duration: 1.8,
    mask: "upper",
    blend: "override",
    step: 1,
    keys: [
      K(0, "key", {}, { ik: { handN: 0, handF: 0 } }),
      K(0.35, "key", { spine: 8, chest: 4, head: 8 }, { ease: "cubic-in-out", ik: { handN: 1, handF: 1 }, swap: { handN: "open", handF: "open" } }),
      K(1, "hold", { spine: 8, chest: 4, head: 10 }, { ik: { handN: 1, handF: 1 }, swap: { eyes: "closed-soft" } }),
    ],
  },
  "open-door": {
    id: "open-door",
    description: "Mở cửa: tay nắm tay nắm cửa (IK 'handle'), kéo/đẩy cùng root motion, nhả.",
    duration: 1.4,
    mask: "upper",
    blend: "override",
    step: 1,
    keys: [
      K(0, "key", {}, { ik: { handN: 0 } }),
      K(0.3, "key", { spine: 4 }, { ease: "cubic-in-out", ik: { handN: 1 }, swap: { handN: "grip" } }),
      K(0.75, "key", { spine: -4, chest: -2 }, { ease: "cubic-in-out", ik: { handN: 1 } }),
      K(1, "key", {}, { ease: "smooth", ik: { handN: 0 }, swap: { handN: "relaxed" } }),
    ],
    events: [
      { t: 0.3, type: "contact", channel: "handN", name: "door-handle" },
      { t: 0.85, type: "release", channel: "handN" },
    ],
  },
  "lean-in": {
    id: "lean-in",
    description: "Nghiêng người tới khi chú ý / chất vấn.",
    duration: 0.8,
    mask: "upper",
    blend: "additive",
    step: 1,
    keys: [
      K(0, "key", {}),
      K(0.5, "key", { spine: 8, chest: 3, head: 4 }, { ease: "cubic-in-out" }),
      K(1, "hold", { spine: 8, chest: 3, head: 4 }),
    ],
  },
  "head-tilt": {
    id: "head-tilt",
    description: "Nghiêng đầu khi nghe / thắc mắc (quay đầu trong mặt phẳng), cổ dẫn trước.",
    duration: 0.7,
    mask: "head",
    blend: "additive",
    step: 1,
    keys: [
      K(0, "key", {}),
      K(0.4, "key", { neck: 3, head: 9 }, { ease: "cubic-in-out" }),
      K(1, "hold", { neck: 3, head: 9 }),
    ],
  },
  sigh: {
    id: "sigh",
    description: "Thở dài: hít vào (ngực nâng), thả vai xuống chậm.",
    duration: 1.6,
    mask: "upper",
    blend: "additive",
    step: 1,
    keys: [
      K(0, "key", {}),
      K(0.35, "key", { chest: -3, head: -3 }, { ease: "cubic-in-out", scl: { chest: 1.015 }, offset: { chest: [0, -5] } }),
      K(0.8, "key", { chest: 4, head: 6, upperArmN: 3, upperArmF: -3 }, { ease: "cubic-in-out", offset: { chest: [0, 5] } }),
      K(1, "key", { chest: 2, head: 3 }, { ease: "smooth" }),
    ],
  },
};

export const listClipIds = (): string[] => Object.keys(CLIPS);
