// Film Kit 4.0 — data contracts produced by scripts/prepare_v4.mjs and consumed by the v4 renderer.
import type { ActionInstance } from "./animator.ts";
import type { NpcTrack } from "./crowd.ts";
import type { Emotion } from "./face.ts";
import type { Vec2 } from "./math.ts";
import type { SetLayout } from "./spatial.ts";
import type { CarryItem } from "./posing.ts";

/** One drawable part of a rigged character, riding on a bone. */
export type RigPart = {
  id: string;
  bone: string;
  src: string;
  /** pixel in the part image that sits on the bone's joint origin */
  pivot: Vec2;
  /** image size in px (rig px = image px at scale 1) */
  size: Vec2;
  z: number;
  /** swap group / variant: drawn only when swap[group] === variant (default variant: "default") */
  group?: string;
  variant?: string;
};

export type RigFace = {
  bone: string; // usually "head"
  /** position of each feature layer in head-bone space (where the image's top-left goes) */
  eyes: Record<string, { src: string; at: Vec2; size: Vec2 }>;
  /** iris layer moved by gaze inside the eye-white mask */
  iris?: { src: string; at: Vec2; size: Vec2; mask: string; range: Vec2 };
  brows: Record<string, { src: string; at: Vec2; size: Vec2 }>;
  mouth: Record<string, { src: string; at: Vec2; size: Vec2 }>;
  blush?: { src: string; at: Vec2; size: Vec2 };
};

export type RigView = { parts: RigPart[]; face?: RigFace };

export type RigAsset = {
  id: string;
  skeleton: string;
  /** standing height in rig px (feet to top of head) */
  height: number;
  views: Record<string, RigView>;
  /** label shown in QA: "production" or "tech-puppet (not production art)" */
  provenance: string;
};

/** Face patches for Film Kit 3.0 whole-body characters (registered-variant transfer). */
export type FacePatch = { src: string; offset: Vec2; size: Vec2 };
export type FacePatchSet = Record<string, { blink?: FacePatch; mouth_open?: FacePatch; mouth_wide?: FacePatch }>; // key: pose/expression

export type PathKey = { frame: number; x: number; y: number; ease?: string; facing?: "left" | "right" };
export type PuppetAction = ActionInstance & { targetScreen?: Vec2; targetChannel?: "handN" | "handF" };

export type PuppetActorData = {
  id: string;
  rig: string; // key into FilmData4.rigs
  view: string;
  facing: "left" | "right";
  /** ground point path in normalised screen coords */
  path: PathKey[];
  /** on-screen standing height as fraction of frame height; if omitted, set perspective decides */
  size?: number;
  heightScale: number;
  acting: string;
  actions: PuppetAction[];
  /** gaze targets are screen points (normalised) or another actor id */
  gaze: Array<{ at: number; target: Vec2 | string | null }>;
  emotions: Array<{ at: number; emotion: Emotion }>;
  talking: Array<[number, number]>;
  visible: Array<[number, number]>;
  z: number;
  blur?: number;
  label?: string | null;
  carry?: CarryItem[];
};

export type SetLayer = { id: string; src?: string; rect?: [number, number, number, number]; frontY?: number; kind?: "sway" | "drift" | "flicker"; pivotY?: number; amp?: number; period?: number };

export type SceneV4 = {
  set?: SetLayout & { occluders?: SetLayer[]; env?: SetLayer[] };
  floorLock?: boolean;
  crowd?: NpcTrack[];
  crowdBlur?: number;
  puppets?: PuppetActorData[];
  /** legacy actors were re-sized from the set's perspective at prepare time */
  autoScale?: boolean;
};

export type FilmData4 = {
  rigs: Record<string, RigAsset>;
  /** extra id → rig key */
  extras: Record<string, string>;
  facePatches: Record<string, FacePatchSet>;
  scenes: Record<string, SceneV4>;
  /** per character blink schedule source: interval etc. computed at render */
  version: "4.0";
};
