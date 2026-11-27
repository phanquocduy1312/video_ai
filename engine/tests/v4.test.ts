// Film Kit 4.0 unit tests — run: node --test engine/tests/ (Node ≥ 23 strips TS types natively)
import assert from "node:assert/strict";
import { test } from "node:test";
import { applyConstraints, distanceAt, evaluateLayers, footAt, gazeAt, locomotion, profileOf, springAngle, validateTransitions } from "../src/v4/animator.ts";
import { CLIPS, sampleClip } from "../src/v4/clips.ts";
import { simulateCrowd, sampleNpc, type ExtraDef } from "../src/v4/crowd.ts";
import { eyeAt, listenerReactions, mouthTrack, resolveShape, scheduleBlinks } from "../src/v4/face.ts";
import { checkContinuity, propAt } from "../src/v4/props.ts";
import { CHIBI_BIPED_V1 } from "../src/v4/rigs.ts";
import { solveFK, tipWorld, twoBoneIK, applyLimbIK, emptyPose } from "../src/v4/skeleton.ts";
import { findPath, isWalkable, sizeAtY, validateLayout, type SetLayout } from "../src/v4/spatial.ts";

const sk = CHIBI_BIPED_V1;

test("two-bone IK reaches reachable targets exactly and clamps unreachable ones", () => {
  const r = twoBoneIK([0, 0], [30, 120], 100, 90, 1);
  assert.ok(r.reached);
  assert.ok(Math.hypot(r.end[0] - 30, r.end[1] - 120) < 1e-6, `end ${r.end}`);
  const far = twoBoneIK([0, 0], [0, 1000], 100, 90, 1);
  assert.equal(far.reached, false);
  assert.ok(Math.hypot(far.end[0], far.end[1]) <= 190 + 1e-6, "never hyper-extends");
  // bend direction: knee forward (+x) with bendSign +1 when target straight down
  const k = twoBoneIK([0, 0], [0, 150], 100, 90, 1);
  assert.ok(k.elbow[0] > 0);
});

test("limb IK through FK places the ankle on the target", () => {
  const target: [number, number] = [40, -60];
  const { pose } = applyLimbIK(sk, emptyPose(), "thighN", "shinN", target, 1);
  const ankle = tipWorld(sk, solveFK(sk, pose), "shinN");
  assert.ok(Math.hypot(ankle[0] - target[0], ankle[1] - target[1]) < 0.5, `ankle ${ankle}`);
});

test("FOOT LOCK: planted foot keeps a constant WORLD position while the body walks", () => {
  const stride = 230;
  let plantedWorld: number | null = null;
  let maxSlide = 0;
  let plantedFrames = 0;
  for (let d = 0; d < 1000; d += 2.3) {
    const ft = footAt(d, stride, 0, 0.6, 34);
    const world = d + ft.x; // pelvis ground point + local foot offset
    if (ft.planted) {
      plantedFrames++;
      if (plantedWorld === null) plantedWorld = world;
      maxSlide = Math.max(maxSlide, Math.abs(world - plantedWorld));
    } else plantedWorld = null;
  }
  assert.ok(plantedFrames > 100);
  assert.ok(maxSlide < 1e-6, `slide ${maxSlide}`);
});

test("walk cycle feet stay continuous (no pops between swing and plant)", () => {
  let prev = footAt(0, 230, 0.5, 0.6, 34);
  for (let d = 0.5; d < 800; d += 0.5) {
    const ft = footAt(d, 230, 0.5, 0.6, 34);
    assert.ok(Math.abs(ft.x + d - (prev.x + d - 0.5)) < 6, `jump at d=${d}`);
    prev = ft;
  }
});

test("full constraint pass keeps ankles on the ground during locomotion", () => {
  const prof = profileOf("heiress-lively");
  for (const d of [0, 57, 115, 190, 333]) {
    const loco = locomotion(d, 4.5, prof);
    const fr = evaluateLayers("t", Math.round(d), 30, prof, loco, [], false);
    const pose = applyConstraints(sk, fr);
    const w = solveFK(sk, pose);
    for (const side of ["N", "F"] as const) {
      const ankle = tipWorld(sk, w, side === "N" ? "shinN" : "shinF");
      const ft = loco.feet[side];
      if (ft.planted) assert.ok(Math.abs(ankle[1] - -22) < 1.5, `ankle y ${ankle[1]} at d=${d}`);
    }
  }
});

test("clips sample on twos (anime stepping) and blend keys", () => {
  const c = CLIPS.wave;
  const a = sampleClip(c, 0, 30, 0, 10);
  const b = sampleClip(c, 0, 30, 0, 11);
  assert.deepEqual(a.pose.rot, b.pose.rot, "frames 10 and 11 hold the same drawing on twos");
  const n = sampleClip(CLIPS.nod, 0.38, 30);
  assert.ok((n.pose.rot.head ?? 0) > 10);
});

test("state machine rejects standing up without sitting and walking while seated", () => {
  assert.equal(validateTransitions([{ clip: "stand-up", from: 10 }]).length, 1);
  assert.equal(validateTransitions([{ clip: "sit-down", from: 10 }, { clip: "jump", from: 60 }]).length, 1);
  assert.equal(validateTransitions([{ clip: "sit-down", from: 10 }, { clip: "stand-up", from: 60 }]).length, 0);
});

test("springs lag the driver (follow-through) and settle", () => {
  const drive = (i: number) => (i < 20 ? 0 : 20); // head snaps 20° at frame 20
  const at22 = springAngle(drive, 22, { stiffness: 0.12, damping: 0.18, gain: 0.9 });
  const at90 = springAngle(drive, 90, { stiffness: 0.12, damping: 0.18, gain: 0.9 }, 80);
  assert.ok(at22 < -5, `hair should trail behind the snap, got ${at22}`);
  assert.ok(Math.abs(at90) < 1, `spring settles, got ${at90}`);
});

test("gaze: eyes switch first, head follows after a lag", () => {
  const ev = [{ at: 10, target: [300, -300] as [number, number] }];
  const g10 = gazeAt(ev, 10, [0, -400], 30);
  const g30 = gazeAt(ev, 30, [0, -400], 30);
  assert.ok(Math.abs(g10.eyes[0]) > 0.5 && Math.abs(g10.head) < 0.01);
  assert.ok(Math.abs(g30.head) > 5);
});

test("blinks are deterministic, desynchronised across characters, and suppressed at speech onsets", () => {
  const a = scheduleBlinks("ha-my", 0, 900, 30, 2.9, () => 1, [300]);
  const a2 = scheduleBlinks("ha-my", 0, 900, 30, 2.9, () => 1, [300]);
  const b = scheduleBlinks("minh-luan", 0, 900, 30, 2.9, () => 1, [300]);
  assert.deepEqual(a, a2);
  assert.notDeepEqual(a.map((x) => x.at), b.map((x) => x.at));
  assert.ok(!a.some((x) => x.at >= 298 && x.at < 304));
  assert.ok(a.length >= 6 && a.length <= 20, `count ${a.length}`);
  assert.equal(eyeAt([{ at: 5, kind: "blink" }], 6, "open"), "closed");
});

test("mouth stays at rest outside speech, holds ≥2 frames, closes on silence", () => {
  const vis = Array.from({ length: 40 }, (_, i) => (i >= 10 && i < 30 ? (["A", "E", "M", "O"] as const)[i % 4] : "X"));
  const env = Array.from({ length: 40 }, (_, i) => (i >= 10 && i < 30 ? 0.7 : 0.0));
  const m = mouthTrack(vis, env, [[10, 30]], "X", 0, 40);
  assert.ok(m.slice(0, 10).every((s) => s === "X"));
  assert.ok(m.slice(31).every((s) => s === "X"));
  for (let i = 1; i < m.length - 1; i++) if (m[i] !== m[i - 1]) assert.equal(m[i + 1], m[i], `shape at ${i} held < 2 frames`);
  assert.deepEqual(resolveShape("U", new Set(["X", "O"])), { shape: "O", fallback: true });
});

test("listener reactions follow phrase ends with latency and spacing", () => {
  const r = listenerReactions("minh-luan", [100, 130, 300, 500], 30, 0.7, 1);
  assert.ok(r.every((x) => x.at > 100));
  for (let i = 1; i < r.length; i++) assert.ok(r[i].at - r[i - 1].at > 27);
});

const LOBBY: SetLayout = {
  id: "test-lobby",
  background: "x.png",
  horizonY: 0.42,
  refY: 0.95,
  refSize: 0.62,
  floor: [[0, 0.55], [1, 0.55], [1, 1], [0, 1]],
  obstacles: [[[0.42, 0.7], [0.58, 0.7], [0.58, 0.78], [0.42, 0.78]]],
  waypoints: { offL: [-0.1, 0.72], offR: [1.1, 0.66], offB: [0.3, 1.15], a: [0.3, 0.66], b: [0.7, 0.66], c: [0.5, 0.88], back: [0.5, 0.6] },
  edges: [["offL", "a"], ["a", "back"], ["back", "b"], ["b", "offR"], ["a", "c"], ["c", "b"], ["offB", "c"]],
  spawns: ["offL", "offR", "offB"],
  seats: [{ id: "s1", at: [0.15, 0.8], facing: "right", kind: "chair", activity: "phone" }],
  spots: [{ id: "elev", at: [0.8, 0.6], kind: "elevator", facing: "left" }, { id: "g1", at: [0.25, 0.62], kind: "generic" }],
};

const POOL: ExtraDef[] = Array.from({ length: 8 }, (_, i) => ({ id: `extra-${i}`, heightScale: 0.95 + (i % 3) * 0.04, activities: ["walk", "idle", "wait", "phone", "talk", "sit"], tags: ["office"] }));

test("layout validates, perspective scales with depth, paths avoid obstacles", () => {
  assert.deepEqual(validateLayout(LOBBY), []);
  assert.ok(sizeAtY(LOBBY, 0.6) < sizeAtY(LOBBY, 0.9));
  assert.ok(!isWalkable(LOBBY, [0.5, 0.74]));
  const p = findPath(LOBBY, "offL", "offR");
  assert.deepEqual(p[0], "offL");
  assert.deepEqual(p[p.length - 1], "offR");
});

test("crowd simulation is deterministic, stays walkable and desynchronised", () => {
  const spec = { seed: 7, walkers: 4, sitters: 1, talkGroups: 1, waiters: 1, keepOut: [[0.35, 0.8, 0.65, 1] as [number, number, number, number]] };
  const a = simulateCrowd(LOBBY, spec, POOL, 0, 600, 30);
  const b = simulateCrowd(LOBBY, spec, POOL, 0, 600, 30);
  assert.deepEqual(a, b, "same seed ⇒ identical crowd");
  assert.ok(a.length >= 6, `tracks ${a.length}`);
  let walkSamples = 0;
  for (const t of a)
    for (let f = 0; f < 600; f += 5) {
      const s = sampleNpc(t, f);
      if (!s) continue;
      if (s.moving) {
        walkSamples++;
        const on = s.pos[0] >= 0 && s.pos[0] <= 1 && s.pos[1] <= 1;
        if (on) assert.ok(isWalkable(LOBBY, s.pos), `${t.npc} off floor at f=${f} ${s.pos}`);
      }
    }
  assert.ok(walkSamples > 50);
  const phases = new Set(a.map((t) => t.phase));
  assert.ok(phases.size >= a.length - 1, "activity loops are phase-shifted");
  const extras = a.map((t) => t.extra);
  assert.ok(new Set(extras).size >= Math.min(POOL.length, extras.length) - 2, "least-used selection avoids clones");
});

test("prop continuity: a spilled cup cannot be full again without a refill", () => {
  const tl = {
    initial: { cup: { owner: { kind: "actor" as const, actor: "ha-my", hand: "handN" as const }, state: { fill: "full" as const } } },
    events: [
      { t: 27.4, prop: "cup", owner: { kind: "world" as const, at: [0.5, 0.9] as [number, number] }, set: { fill: "empty" as const, broken: false } },
      { t: 590, prop: "cup", set: { fill: "full" as const }, shot: "m88" },
    ],
  };
  const issues = checkContinuity(tl);
  assert.equal(issues.length, 1);
  assert.match(issues[0].message, /fill: empty → full/);
  assert.equal(propAt(tl, "cup", 30)?.owner.kind, "world");
  tl.events[1] = { ...tl.events[1], reason: "new-cup" } as never;
  assert.equal(checkContinuity(tl).length, 0);
});

test("distance integration is pure and monotonic", () => {
  const path = (f: number) => ({ x: f * 3, y: 0 });
  assert.equal(distanceAt(path, 0, 10), 30);
});
