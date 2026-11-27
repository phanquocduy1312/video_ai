// Film Kit 4.0 — React-free puppet pose solver (shared by renderer, prepare scripts and Motion QA).
import { applyConstraints, evaluateLayers, gazeAt, locomotion, profileOf, springAngle, DEFAULT_SPRINGS, type ActionInstance, type GazeEvent } from "./animator.ts";
import type { Emotion, MouthShape } from "./face.ts";
import { apply, type Vec2 } from "./math.ts";
import { SKELETONS } from "./rigs.ts";
import { solveFK, type Pose } from "./skeleton.ts";
import type { RigAsset } from "./types4.ts";

export type CarryItem = { src: string; hand: "handN" | "handF"; from: number; to: number; size: Vec2; offset: Vec2; rotate?: number };

export type PuppetFrameInput = {
  id: string;
  rig: RigAsset;
  view: string;
  f: number;
  fps: number;
  /** ground point on screen (px) and on-screen height (px) of the standing character */
  groundX: number;
  groundY: number;
  heightPx: number;
  facing: "left" | "right";
  /** distance travelled (rig px) and speed (rig px / frame) along the path */
  distance: number;
  speed: number;
  acting: string;
  actions: ActionInstance[];
  gaze: GazeEvent[];
  emotion: Emotion;
  mouth: MouthShape;
  listening: boolean;
  sceneStart: number;
  opacity?: number;
  blur?: number;
  /** LOD: 0 full, 1 twos + no iris, 2 threes + no face anim */
  lod?: 0 | 1 | 2;
  showLabel?: boolean;
  carry?: CarryItem[];
};


/** Compute the final pose for frame f (layers → IK → springs → look-at). Exported for QA (foot-slide checks). */
export const puppetPose = (p: PuppetFrameInput, f = p.f): { pose: Pose; swap: Record<string, string>; eyesDir: Vec2 } => {
  const sk = SKELETONS[p.rig.skeleton];
  const prof = profileOf(p.acting);
  const loco = locomotion(p.distance, p.speed, prof);
  const fr = evaluateLayers(p.id, f, p.fps, prof, loco, p.actions, p.listening);
  let pose = applyConstraints(sk, fr);
  // look-at: head angle in rig space (head pos approximated from the FK of the current pose)
  const world = solveFK(sk, pose);
  const headPos = apply(world.head, [0, -150]);
  const g = gazeAt(p.gaze, f, headPos, p.fps, 9);
  pose = { ...pose, rot: { ...pose.rot, head: (pose.rot.head ?? 0) + g.head * 0.7, neck: (pose.rot.neck ?? 0) + g.head * 0.3 } };
  // springs: hair/skirt/tie lag behind their parents' world rotation (follow-through & overlap).
  // One shared history pass (24 frames) feeds every spring bone.
  if ((p.lod ?? 0) === 0) {
    const springBones = ["hairBack", "hairSideN", "hairSideF", "skirt", "tie"].filter((b) => p.rig.views[p.view]?.parts.some((pt) => pt.bone === b));
    // during Remotion premount a scene can be evaluated before its first frame: no history yet → no springs
    if (springBones.length && f > p.sceneStart) {
      const WIN = 24;
      const start = Math.max(p.sceneStart, f - WIN);
      const hist = new Map<number, Record<string, number>>();
      for (let i = start; i <= f; i++) {
        const lo = locomotion(p.distance - (f - i) * p.speed, p.speed, prof);
        const lf = evaluateLayers(p.id, i, p.fps, prof, lo, p.actions, p.listening);
        const w = solveFK(sk, lf.pose);
        const rec: Record<string, number> = {};
        for (const b of springBones) {
          const par = sk.bones.find((x) => x.id === b)?.parent ?? "pelvis";
          rec[b] = (Math.atan2(w[par][1], w[par][0]) * 180) / Math.PI + (lf.pose.root?.[0] ?? 0) * 0.15 - (lf.pose.root?.[1] ?? 0) * 0.05;
        }
        hist.set(i, rec);
      }
      const rot = { ...pose.rot };
      for (const b of springBones) rot[b] = (rot[b] ?? 0) + springAngle((i) => hist.get(Math.max(start, i))![b], f, DEFAULT_SPRINGS[b], WIN, start);
      pose = { ...pose, rot };
    }
  }
  return { pose, swap: fr.swap, eyesDir: g.eyes };
};

