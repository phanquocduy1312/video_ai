// Film Kit 4.0 — facial animation: blink scheduler, gaze, eyebrows, emotion presets, viseme mouth with
// hold/coarticulation rules, listening reactions. Pure functions of frame.

import { clamp, rand } from "./math.ts";

export type EyeState = "open" | "half" | "closed" | "wide" | "happy" | "closed-soft" | "closed-tears" | "look-down";
export type BrowState = "neutral" | "raised" | "angry" | "sad" | "worried" | "skeptical";
/** 8 mouth shapes + emotional rest shapes. */
export type MouthShape = "X" | "A" | "E" | "I" | "O" | "U" | "MBP" | "FV" | "smile" | "smirk" | "frown" | "pout" | "open-shock" | "grit";

export type Emotion =
  | "neutral"
  | "happy"
  | "smirk"
  | "sad"
  | "crying"
  | "angry"
  | "surprised"
  | "fear"
  | "suspicious"
  | "confused"
  | "nervous"
  | "embarrassed"
  | "disbelief"
  | "cold";

export type EmotionPreset = { eyes: EyeState; brows: BrowState; rest: MouthShape; blush?: boolean; sweat?: boolean; tears?: boolean; blinkRate: number };

export const EMOTIONS: Record<Emotion, EmotionPreset> = {
  neutral: { eyes: "open", brows: "neutral", rest: "X", blinkRate: 1 },
  happy: { eyes: "open", brows: "raised", rest: "smile", blinkRate: 1 },
  smirk: { eyes: "half", brows: "skeptical", rest: "smirk", blinkRate: 0.7 },
  sad: { eyes: "half", brows: "sad", rest: "frown", blinkRate: 0.8 },
  crying: { eyes: "closed-tears", brows: "sad", rest: "frown", tears: true, blinkRate: 0 },
  angry: { eyes: "open", brows: "angry", rest: "grit", blinkRate: 0.5 },
  surprised: { eyes: "wide", brows: "raised", rest: "open-shock", blinkRate: 0.3 },
  fear: { eyes: "wide", brows: "worried", rest: "open-shock", sweat: true, blinkRate: 1.8 },
  suspicious: { eyes: "half", brows: "skeptical", rest: "X", blinkRate: 0.6 },
  confused: { eyes: "open", brows: "worried", rest: "pout", blinkRate: 1.2 },
  nervous: { eyes: "open", brows: "worried", rest: "X", sweat: true, blinkRate: 2.4 },
  embarrassed: { eyes: "look-down", brows: "worried", rest: "pout", blush: true, blinkRate: 1.6 },
  disbelief: { eyes: "wide", brows: "skeptical", rest: "X", blinkRate: 0.4 },
  cold: { eyes: "half", brows: "neutral", rest: "X", blinkRate: 0.55 },
};

/** Map Film Kit 3.0 Vietnamese expression ids to 4.0 emotions (migration). */
export const LEGACY_EXPRESSION: Record<string, Emotion> = {
  "binh-thuong": "neutral",
  vui: "happy",
  gian: "angry",
  "ngac-nhien": "surprised",
  "nhech-mep": "smirk",
  "tram-tu": "sad",
  "do-mat": "embarrassed",
  "phung-phiu": "confused",
  so: "fear",
  "lo-lang": "nervous",
  "lanh-lung": "cold",
};

// ------------------------------------------------------------------ blinks
export type BlinkKind = "blink" | "half" | "slow" | "rapid";
export type Blink = { at: number; kind: BlinkKind };

/** Frame pattern of each blink kind: eye state per frame offset (anime: closing on ones, opening slightly slower). */
export const BLINK_SHAPES: Record<BlinkKind, EyeState[]> = {
  blink: ["half", "closed", "closed", "half"],
  half: ["half", "half", "half"],
  slow: ["half", "half", "closed", "closed", "closed", "closed", "half", "half"],
  rapid: ["half", "closed", "half", "open", "half", "closed", "half"],
};

/**
 * Deterministic blink schedule for [from, to): intervals are jittered per character (never synchronised),
 * suppressed during the first frames of speech onsets, with occasional double/slow blinks on emotion beats.
 */
export const scheduleBlinks = (
  id: string,
  from: number,
  to: number,
  fps: number,
  intervalSec: number,
  rate: (f: number) => number,
  speechOnsets: number[] = [],
): Blink[] => {
  const out: Blink[] = [];
  let f = from + Math.floor(rand(`blink0-${id}`) * intervalSec * fps);
  let n = 0;
  while (f < to) {
    const r = rand(`blink-${id}-${n}`);
    const kind: BlinkKind = r < 0.08 ? "rapid" : r < 0.16 ? "slow" : r < 0.22 ? "half" : "blink";
    const nearOnset = speechOnsets.some((o) => f >= o - 2 && f < o + 4);
    const rr = rate(f);
    if (!nearOnset && rr > 0) out.push({ at: f, kind });
    const base = intervalSec / Math.max(0.15, rr || 0.15);
    // human-like irregular intervals: 0.45x .. 1.6x of the base
    f += Math.max(Math.round(fps * 0.6), Math.round(fps * base * (0.45 + rand(`bi-${id}-${n}`) * 1.15)));
    n++;
  }
  return out;
};

export const eyeAt = (blinks: Blink[], f: number, base: EyeState): EyeState => {
  // closed emotional states don't blink
  if (base === "closed-tears" || base === "closed-soft" || base === "happy") return base;
  for (const b of blinks) {
    const shape = BLINK_SHAPES[b.kind];
    if (f >= b.at && f < b.at + shape.length) {
      const s = shape[f - b.at];
      if (base === "wide" && s === "half") return "open";
      if (base === "half" && s === "open") return "half";
      return s;
    }
  }
  return base;
};

// ------------------------------------------------------------------ mouth (visemes)
/** Film Kit 3.0 analyser emits X/M/A/O/E; map them into the 8-shape set. */
export const LEGACY_VISEME: Record<string, MouthShape> = { X: "X", M: "MBP", A: "A", O: "O", E: "E", I: "I", U: "U", F: "FV" };

/**
 * Turn a per-frame viseme stream into a mouth track:
 * - closed (rest shape) outside speech windows — never random flapping;
 * - minimum hold of `minHold` frames so shapes don't flicker at 30 fps;
 * - bilabials (MBP) always shown at least 2 frames (lips must visibly close);
 * - when the RMS envelope is near silent the mouth closes even inside a window.
 */
export const mouthTrack = (
  visemes: (string | undefined)[],
  envelope: number[] | undefined,
  windows: Array<[number, number]>,
  rest: MouthShape,
  from: number,
  to: number,
  minHold = 2,
): MouthShape[] => {
  const out: MouthShape[] = [];
  const inWin = (f: number) => windows.some(([a, b]) => f >= a && f < b - 1);
  let cur: MouthShape = rest;
  let held = minHold;
  for (let f = from; f < to; f++) {
    let want: MouthShape = rest;
    if (inWin(f)) {
      const v = visemes[f];
      const amp = envelope?.[f];
      if (v && v !== "X") want = LEGACY_VISEME[v] ?? "E";
      else if (amp !== undefined && amp > 0.18) want = amp > 0.58 ? "A" : "E";
      if (amp !== undefined && amp < 0.06 && want !== "MBP") want = rest === "X" ? "X" : rest;
    }
    const minNeeded = cur === "MBP" ? Math.max(2, minHold) : minHold;
    if (want !== cur && held >= minNeeded) {
      cur = want;
      held = 1;
    } else held++;
    out.push(cur);
  }
  return out;
};

/** How open each shape is (0..1): used to drive jaw offset / fallback when a character lacks a shape. */
export const MOUTH_OPENNESS: Record<MouthShape, number> = {
  X: 0,
  MBP: 0,
  FV: 0.2,
  I: 0.3,
  E: 0.45,
  U: 0.35,
  O: 0.7,
  A: 1,
  smile: 0.05,
  smirk: 0.05,
  frown: 0,
  pout: 0.1,
  "open-shock": 0.8,
  grit: 0.15,
};

/** Fallback chain when an asset set lacks a shape (QA reports every fallback). */
export const MOUTH_FALLBACK: Record<MouthShape, MouthShape[]> = {
  X: [],
  MBP: ["X"],
  FV: ["I", "E", "X"],
  I: ["E", "X"],
  E: ["A", "X"],
  U: ["O", "E", "X"],
  O: ["A", "E", "X"],
  A: ["O", "E", "X"],
  smile: ["X"],
  smirk: ["smile", "X"],
  frown: ["X"],
  pout: ["U", "X"],
  "open-shock": ["O", "A", "X"],
  grit: ["X"],
};

export const resolveShape = (want: MouthShape, available: Set<string>): { shape: MouthShape; fallback: boolean } => {
  if (available.has(want)) return { shape: want, fallback: false };
  for (const f of MOUTH_FALLBACK[want]) if (available.has(f)) return { shape: f, fallback: true };
  return { shape: "X", fallback: true };
};

// ------------------------------------------------------------------ listening reactions
export type Reaction = { at: number; clip: "nod" | "nod-double" | "head-tilt"; emotion?: Emotion };

/**
 * Listener reactions keyed to the SPEAKER's phrase ends: nod / tilt after the profile's latency, never
 * in sync across listeners. Phrase ends = ends of the speaker's speech windows.
 */
export const listenerReactions = (
  listenerId: string,
  phraseEnds: number[],
  fps: number,
  latencySec: number,
  nodChance: number,
): Reaction[] => {
  const out: Reaction[] = [];
  phraseEnds.forEach((e, i) => {
    const r = rand(`react-${listenerId}-${i}`);
    if (r > nodChance) return;
    const jitter = Math.round((rand(`rj-${listenerId}-${i}`) - 0.3) * fps * 0.25);
    const at = e + Math.round(latencySec * fps) + jitter;
    out.push({ at, clip: r < nodChance * 0.25 ? "head-tilt" : r < nodChance * 0.4 ? "nod-double" : "nod" });
  });
  // keep reactions at least 0.9 s apart so listeners don't look like bobble-heads
  const filtered: Reaction[] = [];
  for (const x of out) if (!filtered.length || x.at - filtered[filtered.length - 1].at > fps * 0.9) filtered.push(x);
  return filtered;
};

export const blushAmount = (emotion: Emotion, f: number, since: number, fps: number): number =>
  EMOTIONS[emotion].blush ? clamp((f - since) / (fps * 0.5)) : 0;
