// Film Kit 4.0 — crowd simulation. Runs ONCE at prepare time (deterministic from seed), produces compact
// per-NPC tracks; the renderer only samples tracks by frame (safe for parallel, out-of-order rendering).

import { clamp, hashStr, prng, type Vec2 } from "./math.ts";
import { findPath, isWalkable, sizeAtY, type SetLayout } from "./spatial.ts";

export type NpcActivity = "walk" | "idle" | "wait" | "sit" | "talk" | "phone" | "read" | "type" | "drink" | "look";

export type ExtraDef = {
  id: string;
  /** body height relative to an adult main character (children ~0.75, tall adults ~1.05) */
  heightScale: number;
  /** activities this extra has art for (Tier C manifest) */
  activities: NpcActivity[];
  tags?: string[]; // e.g. "office", "cafe-staff", "security", "reception", "street"
};

export type CrowdSpec = {
  seed: number;
  /** concurrent walkers to maintain */
  walkers: number;
  /** extras placed at seats with seated activities */
  sitters?: number;
  /** groups of 2–3 standing and talking at spots */
  talkGroups?: number;
  /** extras waiting at spots (elevator, counter) */
  waiters?: number;
  /** pool restrictions */
  tags?: string[];
  /** mains' screen regions that walkers must not cross in front of (normalised rect x0,y0,x1,y1) */
  keepOut?: Array<[number, number, number, number]>;
  /** world events extras react to (turn & look) */
  events?: Array<{ at: number; pos: Vec2; radius: number; kind: "look" | "startle" }>;
  /** walking speed range in normalised-ground units per second at refY */
  speed?: [number, number];
};

export type TrackSeg = { f0: number; f1: number; p0: Vec2; p1: Vec2; act: NpcActivity; facing: "left" | "right" };
export type NpcTrack = {
  npc: string; // instance id
  extra: string; // ExtraDef id
  seed: number;
  heightScale: number;
  segs: TrackSeg[];
  /** react-to-event windows: [from, to, lookAt] */
  looks: Array<[number, number, Vec2]>;
  /** phase offset (frames) for activity loops so identical extras never sync */
  phase: number;
};

const pickExtra = (pool: ExtraDef[], act: NpcActivity, rnd: () => number, used: Map<string, number>): ExtraDef | null => {
  const ok = pool.filter((e) => e.activities.includes(act));
  if (!ok.length) return null;
  // prefer least-used extras to avoid visible clones
  ok.sort((a, b) => (used.get(a.id) ?? 0) - (used.get(b.id) ?? 0) || (a.id < b.id ? -1 : 1));
  const minUse = used.get(ok[0].id) ?? 0;
  const tier = ok.filter((e) => (used.get(e.id) ?? 0) === minUse);
  const e = tier[Math.floor(rnd() * tier.length)];
  used.set(e.id, (used.get(e.id) ?? 0) + 1);
  return e;
};

const inRect = (p: Vec2, r: [number, number, number, number]) => p[0] >= r[0] && p[0] <= r[2] && p[1] >= r[1] && p[1] <= r[3];

/** Build a walking route between two spawns as a polyline (screen coords). */
const routeBetween = (L: SetLayout, a: string, b: string): Vec2[] => findPath(L, a, b).map((id) => L.waypoints[id]);

/**
 * Simulate the crowd for frames [from, to). Walkers move along A* routes with per-NPC speed, perspective-
 * correct ground speed (slower on screen near the horizon), simple separation (lateral sidestep) and
 * keep-out regions. Output segments are sampled every `step` frames.
 */
export const simulateCrowd = (L: SetLayout, spec: CrowdSpec, pool: ExtraDef[], from: number, to: number, fps: number, step = 2): NpcTrack[] => {
  const rnd = prng(spec.seed ^ hashStr(L.id));
  const used = new Map<string, number>();
  const tracks: NpcTrack[] = [];
  const pl = spec.tags?.length ? pool.filter((e) => e.tags?.some((t) => spec.tags!.includes(t))) : pool;
  const spd = spec.speed ?? [0.09, 0.15];
  let inst = 0;
  const newTrack = (e: ExtraDef): NpcTrack => ({
    npc: `${e.id}#${inst++}`,
    extra: e.id,
    seed: Math.floor(rnd() * 1e9),
    heightScale: e.heightScale * (0.96 + rnd() * 0.08),
    segs: [],
    looks: [],
    phase: Math.floor(rnd() * fps * 3),
  });

  // ---------------- seated extras (static positions, looping activities)
  const seats = [...(L.seats ?? [])];
  for (let i = 0; i < (spec.sitters ?? 0) && seats.length; i++) {
    const s = seats.splice(Math.floor(rnd() * seats.length), 1)[0];
    const act = (s.activity as NpcActivity) ?? (["type", "phone", "read", "drink"] as NpcActivity[])[Math.floor(rnd() * 4)];
    const e = pickExtra(pl, act, rnd, used) ?? pickExtra(pl, "sit", rnd, used);
    if (!e) break;
    const t = newTrack(e);
    t.segs.push({ f0: from, f1: to, p0: s.at, p1: s.at, act: e.activities.includes(act) ? act : "sit", facing: s.facing });
    tracks.push(t);
  }

  // ---------------- talking groups at spots
  const spots = [...(L.spots ?? [])].filter((s) => s.kind === "generic" || s.kind === "window" || s.kind === "counter");
  for (let g = 0; g < (spec.talkGroups ?? 0) && spots.length; g++) {
    const s = spots.splice(Math.floor(rnd() * spots.length), 1)[0];
    const n = 2 + (rnd() < 0.35 ? 1 : 0);
    for (let k = 0; k < n; k++) {
      const e = pickExtra(pl, "talk", rnd, used);
      if (!e) break;
      const t = newTrack(e);
      const sz = sizeAtY(L, s.at[1]);
      const off = (k - (n - 1) / 2) * sz * 0.42;
      const p: Vec2 = [s.at[0] + off, s.at[1] + (k === 1 && n === 3 ? sz * 0.04 : 0)];
      const facing = off < 0 ? "right" : off > 0 ? "left" : rnd() < 0.5 ? "left" : "right";
      t.segs.push({ f0: from, f1: to, p0: p, p1: p, act: "talk", facing });
      tracks.push(t);
    }
  }

  // ---------------- waiters at elevator / counter / reception
  const waitSpots = (L.spots ?? []).filter((s) => s.kind === "elevator" || s.kind === "counter" || s.kind === "reception");
  for (let i = 0; i < (spec.waiters ?? 0) && waitSpots.length; i++) {
    const s = waitSpots[i % waitSpots.length];
    const e = pickExtra(pl, rnd() < 0.5 ? "phone" : "wait", rnd, used) ?? pickExtra(pl, "idle", rnd, used);
    if (!e) break;
    const t = newTrack(e);
    const sz = sizeAtY(L, s.at[1]);
    const p: Vec2 = [s.at[0] + (rnd() - 0.5) * sz * 0.8, s.at[1] + (rnd() - 0.5) * 0.02];
    const act: NpcActivity = e.activities.includes("phone") && rnd() < 0.5 ? "phone" : "wait";
    t.segs.push({ f0: from, f1: to, p0: p, p1: p, act, facing: s.facing ?? (p[0] < 0.5 ? "right" : "left") });
    tracks.push(t);
  }

  // ---------------- walkers: staggered spawns, maintain `walkers` concurrently
  type Live = { t: NpcTrack; route: Vec2[]; seg: number; pos: Vec2; speed: number; lane: number; alive: boolean };
  const live: Live[] = [];
  const spawnWalker = (f: number, prewarm = 0): void => {
    if (L.spawns.length < 2) return;
    const a = L.spawns[Math.floor(rnd() * L.spawns.length)];
    let b = L.spawns[Math.floor(rnd() * L.spawns.length)];
    for (let k = 0; k < 6 && b === a; k++) b = L.spawns[Math.floor(rnd() * L.spawns.length)];
    if (a === b) return;
    const route = routeBetween(L, a, b);
    if (route.length < 2) return;
    const e = pickExtra(pl, "walk", rnd, used);
    if (!e) return;
    const t = newTrack(e);
    const w: Live = { t, route, seg: 0, pos: [...route[0]] as Vec2, speed: spd[0] + rnd() * (spd[1] - spd[0]), lane: (rnd() - 0.5) * 0.03, alive: true };
    // prewarm: advance along route so the scene doesn't start with everyone entering
    for (let i = 0; i < prewarm; i += step) advance(w, step, f);
    w.t.segs = [];
    live.push(w);
    tracks.push(t);
  };

  const advance = (w: Live, dtF: number, f: number): void => {
    let remain = (w.speed * dtF) / fps;
    while (remain > 0 && w.seg < w.route.length - 1) {
      const a = w.pos;
      const b = w.route[w.seg + 1];
      // perspective: ground speed shrinks on screen with depth
      const k = clamp(sizeAtY(L, a[1]) / L.refSize, 0.15, 2.5);
      const dx = b[0] - a[0];
      const dy = (b[1] - a[1]) * 2.2;
      const dist = Math.hypot(dx, dy);
      const stepLen = remain * k;
      if (dist <= stepLen) {
        w.pos = [b[0], b[1]];
        w.seg++;
        remain -= dist / k;
      } else {
        w.pos = [a[0] + (dx / dist) * stepLen, a[1] + ((dy / dist) * stepLen) / 2.2];
        remain = 0;
      }
    }
    if (w.seg >= w.route.length - 1) w.alive = false;
    void f;
  };

  const initial = spec.walkers;
  for (let i = 0; i < initial; i++) spawnWalker(from, Math.floor(rnd() * fps * 8));
  let nextSpawn = from + Math.floor(fps * (0.5 + rnd() * 2));

  for (let f = from; f < to; f += step) {
    // separation: sidestep perpendicular to motion when another walker is too close (scaled by depth)
    for (const w of live) {
      if (!w.alive) continue;
      const prev: Vec2 = [w.pos[0], w.pos[1]];
      advance(w, step, f);
      let side = 0;
      const myR = sizeAtY(L, w.pos[1]) * 0.22;
      for (const o of live) {
        if (o === w || !o.alive) continue;
        const d = Math.hypot(o.pos[0] - w.pos[0], (o.pos[1] - w.pos[1]) * 2.2);
        if (d < myR) side += o.pos[1] > w.pos[1] ? -1 : 1;
      }
      const dir: Vec2 = [w.pos[0] - prev[0], w.pos[1] - prev[1]];
      const len = Math.hypot(dir[0], dir[1]) || 1;
      const perp: Vec2 = [-dir[1] / len, dir[0] / len];
      const push = clamp(side, -1, 1) * myR * 0.25 + w.lane * 0.15;
      let cand: Vec2 = [w.pos[0] + perp[0] * push * 0.2, w.pos[1] + perp[1] * push * 0.2];
      // keep-out (mains' staging area): stay behind / around it
      for (const r of spec.keepOut ?? []) {
        if (inRect(cand, r)) cand = [cand[0], Math.min(cand[1], r[1] - 0.005)];
      }
      if (isWalkable(L, cand)) w.pos = cand;
      const facing: "left" | "right" = w.pos[0] >= prev[0] ? "right" : "left";
      const last = w.t.segs[w.t.segs.length - 1];
      const seg: TrackSeg = { f0: f, f1: f + step, p0: prev, p1: [w.pos[0], w.pos[1]], act: "walk", facing };
      if (last && last.f1 === f && last.facing === facing && last.act === "walk") {
        // merge collinear-ish samples to keep tracks compact
        const ex = last.p0[0] + ((last.p1[0] - last.p0[0]) * (f + step - last.f0)) / Math.max(1, last.f1 - last.f0);
        const ey = last.p0[1] + ((last.p1[1] - last.p0[1]) * (f + step - last.f0)) / Math.max(1, last.f1 - last.f0);
        if (Math.hypot(ex - w.pos[0], ey - w.pos[1]) < 0.002) {
          last.f1 = f + step;
          last.p1 = [w.pos[0], w.pos[1]];
          continue;
        }
      }
      w.t.segs.push(seg);
    }
    const aliveCount = live.filter((w) => w.alive).length;
    if (f >= nextSpawn && aliveCount < spec.walkers) {
      spawnWalker(f);
      nextSpawn = f + Math.floor(fps * (1.2 + rnd() * 3.5));
    }
  }

  // ---------------- event reactions (turn & look, delay grows with distance; not synchronised)
  for (const ev of spec.events ?? []) {
    for (const t of tracks) {
      const s = t.segs.find((sg) => ev.at >= sg.f0 && ev.at < sg.f1) ?? t.segs[0];
      if (!s) continue;
      const d = Math.hypot(s.p0[0] - ev.pos[0], s.p0[1] - ev.pos[1]);
      if (d > ev.radius) continue;
      const r = prng(t.seed ^ ev.at)();
      const delay = Math.round(fps * (0.15 + d * 1.2 + r * 0.35));
      t.looks.push([ev.at + delay, ev.at + delay + Math.round(fps * (1.2 + r * 1.5)), ev.pos]);
    }
  }
  return tracks.filter((t) => t.segs.length);
};

/** Sample an NPC at frame f. Returns null when not on screen (despawned / not yet spawned). */
export const sampleNpc = (t: NpcTrack, f: number): { pos: Vec2; act: NpcActivity; facing: "left" | "right"; moving: boolean; lookAt: Vec2 | null } | null => {
  let lo = 0;
  let hi = t.segs.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const s = t.segs[mid];
    if (f < s.f0) hi = mid - 1;
    else if (f >= s.f1) lo = mid + 1;
    else {
      const k = (f - s.f0) / Math.max(1, s.f1 - s.f0);
      const pos: Vec2 = [s.p0[0] + (s.p1[0] - s.p0[0]) * k, s.p0[1] + (s.p1[1] - s.p0[1]) * k];
      const look = t.looks.find(([a, b]) => f >= a && f < b);
      return { pos, act: s.act, facing: look ? (look[2][0] < pos[0] ? "left" : "right") : s.facing, moving: s.act === "walk", lookAt: look ? look[2] : null };
    }
  }
  return null;
};

/** Level of detail from on-screen height: 0 = full, 1 = reduced (on twos), 2 = far (on threes, no face anim). */
export const lodFor = (sizeH: number): 0 | 1 | 2 => (sizeH >= 0.34 ? 0 : sizeH >= 0.17 ? 1 : 2);
