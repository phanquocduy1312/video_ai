// Film Kit 4.0 — scene composition helpers: depth-sorted render list (legacy actors, puppets, crowd,
// occluders), set environment layers (sway), puppet/NPC frame inputs. Pure per frame.
import { Img, staticFile } from "remotion";
import { distanceAt, type RootPath } from "./animator.ts";
import { lodFor, sampleNpc, type NpcTrack } from "./crowd.ts";
import { EMOTIONS, mouthTrack, type Emotion, type MouthShape } from "./face.ts";
import { clamp, ease, rand, type Vec2 } from "./math.ts";
import { Puppet } from "./Puppet.tsx";
import type { PuppetFrameInput } from "./posing.ts";
import { sizeAtY } from "./spatial.ts";
import type { FilmData4, PuppetActorData, SceneV4, SetLayer } from "./types4.ts";

// ------------------------------------------------------------------ path sampling (normalised screen coords)
export const samplePath = (path: PuppetActorData["path"], f: number): { x: number; y: number; facing?: "left" | "right" } => {
  if (!path.length) return { x: 0.5, y: 0.9 };
  let facing: "left" | "right" | undefined;
  for (const k of path) if (k.frame <= f && k.facing) facing = k.facing;
  if (f <= path[0].frame) return { x: path[0].x, y: path[0].y, facing };
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    if (f >= a.frame && f <= b.frame) {
      const t = ease((b.ease as never) ?? "smooth", (f - a.frame) / Math.max(1, b.frame - a.frame));
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, facing };
    }
  }
  const l = path[path.length - 1];
  return { x: l.x, y: l.y, facing };
};

const visibleAt = (wins: Array<[number, number]>, f: number) => wins.some(([a, b]) => f >= a && f < b);

const emotionAt = (ev: Array<{ at: number; emotion: Emotion }>, f: number): Emotion => {
  let e: Emotion = ev[0]?.emotion ?? "neutral";
  for (const x of ev) if (x.at <= f) e = x.emotion;
  return e;
};

// ------------------------------------------------------------------ render items
export type RenderItem =
  | { kind: "legacy"; id: string; footY: number; z: number }
  | { kind: "puppet"; key: string; footY: number; z: number; input: PuppetFrameInput; label?: string | null }
  | { kind: "occluder"; key: string; footY: number; z: number; layer: SetLayer };

type Ctx = { f: number; fps: number; W: number; H: number; sceneStart: number; sceneEnd: number; v4: FilmData4; sv: SceneV4; envelope?: number[]; visemes?: string[] };

const heightPxAt = (sv: SceneV4, y: number, H: number, size?: number, hs = 1) => (size ? size * H : (sv.set ? sizeAtY(sv.set, y) : 0.6) * H * hs);

/** Ground distance in rig px between frames (perspective-aware: depth motion counts ×2.2 like the planner). */
const rigDistance = (pathFn: (i: number) => { x: number; y: number }, from: number, f: number, sv: SceneV4, H: number, W: number, rigH: number, size?: number, hs = 1) => {
  const root: RootPath = (i) => {
    const p = pathFn(i);
    const k = heightPxAt(sv, p.y, H, size, hs) / rigH;
    return { x: (p.x * W) / k, y: ((p.y * H) / k) * 2.2 };
  };
  return { dist: distanceAt(root, from, f), speed: Math.hypot(root(f + 2).x - root(f - 2).x, root(f + 2).y - root(f - 2).y) / 4 };
};

export const puppetItems = (ctx: Ctx, legacyHeads: Record<string, Vec2>): RenderItem[] => {
  const { f, fps, W, H, sv, v4 } = ctx;
  const out: RenderItem[] = [];
  for (const p of sv.puppets ?? []) {
    if (!visibleAt(p.visible, f)) continue;
    const rig = v4.rigs[p.rig];
    if (!rig) continue;
    const pos = samplePath(p.path, f);
    const heightPx = heightPxAt(sv, pos.y, H, p.size, p.heightScale);
    const k = heightPx / rig.height;
    const facing = pos.facing ?? p.facing;
    const flip = facing === "left" ? -1 : 1;
    const toRig = (pt: Vec2): Vec2 => [((pt[0] * W - pos.x * W) / k) * flip, (pt[1] * H - pos.y * H) / k];
    const { dist, speed } = rigDistance((i) => samplePath(p.path, i), ctx.sceneStart, f, sv, H, W, rig.height, p.size, p.heightScale);
    const actions = p.actions.map((a) => (a.targetScreen ? { ...a, targets: { [a.targetChannel ?? "handN"]: toRig(a.targetScreen) } } : a));
    const gaze = p.gaze.map((g) => {
      if (g.target === null) return { at: g.at, target: null };
      const t = typeof g.target === "string" ? legacyHeads[g.target] : (g.target as Vec2);
      return { at: g.at, target: t ? toRig(t) : null };
    });
    const emo = emotionAt(p.emotions, f);
    const talking = p.talking.some(([a, b]) => f >= a && f < b);
    const mouth: MouthShape = talking
      ? mouthTrack(ctx.visemes ?? [], ctx.envelope, p.talking, EMOTIONS[emo].rest, f, f + 1)[0]
      : EMOTIONS[emo].rest;
    out.push({
      kind: "puppet",
      key: `p-${p.id}`,
      footY: pos.y,
      z: p.z,
      label: p.label,
      input: {
        id: p.id,
        rig,
        view: p.view,
        f,
        fps,
        groundX: pos.x * W,
        groundY: pos.y * H,
        heightPx,
        facing,
        distance: dist,
        speed,
        acting: p.acting,
        actions,
        gaze,
        emotion: emo,
        mouth,
        listening: false,
        sceneStart: ctx.sceneStart,
        blur: p.blur,
        carry: p.carry,
      },
    });
  }
  return out;
};

const NPC_CLIP: Record<string, string | null> = { phone: "phone-look", type: "type-keyboard", talk: null, read: "phone-look", drink: null, wait: null, idle: null, look: null, walk: null, sit: null };

export const crowdItems = (ctx: Ctx, mainsFootY: number[]): RenderItem[] => {
  const { f, fps, W, H, sv, v4 } = ctx;
  const out: RenderItem[] = [];
  for (const t of sv.crowd ?? []) {
    const s = sampleNpc(t as NpcTrack, f);
    if (!s) continue;
    const rigKey = v4.extras[t.extra];
    const rig = rigKey ? v4.rigs[rigKey] : undefined;
    if (!rig) continue;
    const heightPx = (sv.set ? sizeAtY(sv.set, s.pos[1]) : 0.4) * H * t.heightScale;
    const lod = lodFor(heightPx / H);
    // distance along the track (for foot-locked walking) — integrate the sampled positions
    const first = t.segs[0].f0;
    const root: RootPath = (i) => {
      const q = sampleNpc(t as NpcTrack, Math.max(first, i)) ?? s;
      const k = (sv.set ? sizeAtY(sv.set, q.pos[1]) : 0.4) * H * t.heightScale / rig.height;
      return { x: (q.pos[0] * W) / k, y: ((q.pos[1] * H) / k) * 2.2 };
    };
    const dist = s.moving ? distanceAt(root, first, f) : 0;
    const speed = s.moving ? Math.hypot(root(f + 2).x - root(f - 2).x, root(f + 2).y - root(f - 2).y) / 4 : 0;
    const clip = NPC_CLIP[s.act];
    const actions = clip ? [{ clip, from: first - t.phase, holdUntil: t.segs[t.segs.length - 1].f1 }] : [];
    // talkers: alternate gestures, seeded (no two groups in sync)
    if (s.act === "talk") {
      for (let k2 = 0; k2 < 6; k2++) {
        const at = first + t.phase + Math.round(k2 * fps * (1.6 + rand(`tk-${t.npc}-${k2}`) * 1.4));
        actions.push({ clip: rand(`tc-${t.npc}-${k2}`) < 0.5 ? "nod" : "head-tilt", from: at, holdUntil: at + Math.round(fps * 0.9) });
      }
    }
    const k = heightPx / rig.height;
    const flip = s.facing === "left" ? -1 : 1;
    const gaze = s.lookAt ? [{ at: f - 1, target: [((s.lookAt[0] - s.pos[0]) * W) / k * flip, ((s.lookAt[1] - 0.25 - s.pos[1]) * H) / k] as Vec2 }] : [];
    const talkMouth: MouthShape = s.act === "talk" && lod < 2 && Math.floor((f + t.phase) / 4) % 3 !== 0 && rand(`tm-${t.npc}-${Math.floor((f + t.phase) / 40)}`) < 0.5 ? (rand(`tmm-${t.npc}-${Math.floor(f / 4)}`) < 0.5 ? "A" : "E") : "X";
    // extras in front of a main character's feet are allowed only when explicitly passing; otherwise keep subtle
    const inFront = mainsFootY.length > 0 && s.pos[1] > Math.max(...mainsFootY) + 0.02;
    out.push({
      kind: "puppet",
      key: `npc-${t.npc}`,
      footY: s.pos[1],
      z: -1,
      input: {
        id: t.npc,
        rig,
        view: "q-right",
        f,
        fps,
        groundX: s.pos[0] * W,
        groundY: s.pos[1] * H,
        heightPx,
        facing: s.facing,
        distance: dist,
        speed,
        acting: "extra-busy",
        actions,
        gaze,
        emotion: "neutral",
        mouth: talkMouth,
        listening: false,
        sceneStart: ctx.sceneStart,
        lod,
        blur: (sv.crowdBlur ?? 0) * (lod === 2 ? 1.3 : lod === 1 ? 1 : 0.6) + (inFront ? 1.5 : 0),
        // fade in after spawning / fade out before despawning (door spawns are on-screen doorways)
        opacity: Math.min(clamp((f - t.segs[0].f0) / 8 + 0.0001, 0, 1), clamp((t.segs[t.segs.length - 1].f1 - f) / 8, 0, 1)),
      },
    });
  }
  return out;
};

export const occluderItems = (sv: SceneV4): RenderItem[] =>
  (sv.set?.occluders ?? []).filter((o) => o.src).map((o) => ({ kind: "occluder" as const, key: `occ-${o.id}`, footY: o.frontY ?? 1, z: 0, layer: o }));

export const RenderItemView: React.FC<{ item: RenderItem; W: number; H: number }> = ({ item, W, H }) => {
  if (item.kind === "puppet") return <Puppet {...item.input} />;
  if (item.kind === "occluder" && item.layer.src && item.layer.rect) {
    const [x0, y0, x1, y1] = item.layer.rect;
    return <Img src={staticFile(item.layer.src)} style={{ position: "absolute", left: x0 * W, top: y0 * H, width: (x1 - x0) * W, height: (y1 - y0) * H }} />;
  }
  return null;
};

/** Environment animation layers cut from the plate (planters, vines): gentle wind sway about a base pivot. */
export const EnvLayers: React.FC<{ sv: SceneV4; f: number; fps: number; W: number; H: number }> = ({ sv, f, fps, W, H }) => (
  <>
    {(sv.set?.env ?? []).map((e) => {
      if (!e.src || !e.rect) return null;
      const [x0, y0, x1, y1] = e.rect;
      const t = f / fps;
      const per = e.period ?? 3.5;
      // two incommensurate sines + gust envelope: wind, not a metronome
      const gust = 0.6 + 0.4 * Math.sin((t / (per * 3.7)) * Math.PI * 2 + rand(`g-${e.id}`) * 6);
      const ang = (Math.sin((t / per) * Math.PI * 2 + rand(`s-${e.id}`) * 6) * 0.7 + Math.sin((t / (per * 0.43)) * Math.PI * 2) * 0.3) * (e.amp ?? 0.5) * gust;
      const pivotY = ((e.pivotY ?? y1) - y0) / (y1 - y0);
      return (
        <Img
          key={e.id}
          src={staticFile(e.src)}
          style={{ position: "absolute", left: x0 * W, top: y0 * H, width: (x1 - x0) * W, height: (y1 - y0) * H, transformOrigin: `50% ${pivotY * 100}%`, transform: `rotate(${ang.toFixed(3)}deg) skewX(${(ang * 0.6).toFixed(3)}deg)` }}
        />
      );
    })}
  </>
);
