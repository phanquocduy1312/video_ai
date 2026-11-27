// Film Kit 4.0 — pure math helpers (no React / Remotion imports so they run in Node tests and prepare scripts).

export type Vec2 = [number, number];
/** 2D affine matrix [a, b, c, d, e, f] — same layout as CSS matrix(a,b,c,d,e,f): x' = a x + c y + e, y' = b x + d y + f. */
export type Mat = [number, number, number, number, number, number];

export const clamp = (v: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const DEG = Math.PI / 180;

export const IDENTITY: Mat = [1, 0, 0, 1, 0, 0];

export const mul = (m: Mat, n: Mat): Mat => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];

export const translate = (x: number, y: number): Mat => [1, 0, 0, 1, x, y];
export const rotateDeg = (deg: number): Mat => {
  const c = Math.cos(deg * DEG);
  const s = Math.sin(deg * DEG);
  return [c, s, -s, c, 0, 0];
};
export const scale = (sx: number, sy: number = sx): Mat => [sx, 0, 0, sy, 0, 0];
export const apply = (m: Mat, p: Vec2): Vec2 => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];
export const matAngleDeg = (m: Mat): number => Math.atan2(m[1], m[0]) / DEG;

// ------------------------------------------------------------------ easing (named to match film.json "ease")
export type EaseName =
  | "linear"
  | "smooth"
  | "ease-in"
  | "ease-out"
  | "cubic-in-out"
  | "back-out"
  | "expo-out"
  | "anticipate"
  | "overshoot"
  | "hold";

export const ease = (name: EaseName | undefined, t: number): number => {
  const x = clamp(t);
  switch (name) {
    case "linear":
      return x;
    case "ease-in":
      return x * x * x;
    case "ease-out":
      return 1 - Math.pow(1 - x, 3);
    case "cubic-in-out":
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    case "back-out": {
      const c1 = 1.35;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    }
    case "expo-out":
      return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
    case "anticipate": {
      // small wind-up in the opposite direction, then fast commit (anticipation principle)
      const c = 1.7;
      return x * x * ((c + 1) * x - c);
    }
    case "overshoot": {
      const c = 2.2;
      return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
    }
    case "hold":
      return x < 1 ? 0 : 1;
    case "smooth":
    default:
      return -(Math.cos(Math.PI * x) - 1) / 2;
  }
};

// ------------------------------------------------------------------ deterministic randomness
/** FNV-1a string hash -> uint32. */
export const hashStr = (s: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
};
/** Stateless seeded random in [0,1) for a key. */
export const rand = (key: string): number => {
  let t = (hashStr(key) + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** Stateful PRNG (mulberry32) for simulations that run once at prepare time. */
export const prng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** Quantise a frame to animation "on ones / twos / threes" (anime timing). */
export const stepFrame = (f: number, step: number, origin = 0): number =>
  step <= 1 ? f : origin + Math.floor((f - origin) / step) * step;

/** Smooth value noise in [-1,1], deterministic per key (for idle micro-motion without sine regularity). */
export const noise1 = (key: string, t: number): number => {
  const i = Math.floor(t);
  const fr = t - i;
  const a = rand(`${key}:${i}`) * 2 - 1;
  const b = rand(`${key}:${i + 1}`) * 2 - 1;
  const u = fr * fr * (3 - 2 * fr);
  return a + (b - a) * u;
};
