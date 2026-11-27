// Film Kit 4.0 — standard skeletons. Asset parts declare which bone they ride on, so one clip library
// animates every character that uses the same skeleton id (mains, supporting cast and extras alike).
//
// Naming: N = near side (closer to camera), F = far side. For 3/4 and profile views this is what
// matters for draw order; facing left is handled by mirroring the whole rig.
// Rig origin (0,0) = ground point under the pelvis. Units = px of the reference drawing (chibi ≈ 1000 px tall).

import type { SkeletonDef } from "./skeleton.ts";

export const CHIBI_BIPED_V1: SkeletonDef = {
  id: "chibi-biped-v1",
  groundY: 0,
  bones: [
    { id: "pelvis", parent: null, pos: [0, -330] },
    { id: "spine", parent: "pelvis", pos: [0, -10], limits: [-30, 30] },
    { id: "chest", parent: "spine", pos: [0, -110], limits: [-20, 20] },
    { id: "neck", parent: "chest", pos: [0, -70], limits: [-22, 22] },
    { id: "head", parent: "neck", pos: [0, -25], limits: [-28, 28] },
    { id: "hairBack", parent: "head", pos: [0, -210], limits: [-25, 25] },
    { id: "hairFront", parent: "head", pos: [0, -260], limits: [-18, 18] },
    { id: "hairSideN", parent: "head", pos: [70, -200], limits: [-30, 30] },
    { id: "hairSideF", parent: "head", pos: [-70, -200], limits: [-30, 30] },
    // arms (shoulder joints sit inside the torso drawing so rotation never opens a gap)
    { id: "upperArmN", parent: "chest", pos: [22, -45], limits: [-170, 120] },
    { id: "foreArmN", parent: "upperArmN", pos: [0, 92], len: 84, limits: [-150, 4] },
    { id: "handN", parent: "foreArmN", pos: [0, 84], len: 34, limits: [-50, 50] },
    { id: "upperArmF", parent: "chest", pos: [-22, -45], limits: [-170, 120] },
    { id: "foreArmF", parent: "upperArmF", pos: [0, 92], len: 84, limits: [-150, 4] },
    { id: "handF", parent: "foreArmF", pos: [0, 84], len: 34, limits: [-50, 50] },
    // legs (knee bends forward = positive bend when facing right)
    { id: "thighN", parent: "pelvis", pos: [20, 8], limits: [-100, 95] },
    { id: "shinN", parent: "thighN", pos: [0, 150], len: 150, limits: [-2, 150] },
    { id: "footN", parent: "shinN", pos: [0, 150], len: 22, limits: [-35, 35] },
    { id: "thighF", parent: "pelvis", pos: [-20, 8], limits: [-100, 95] },
    { id: "shinF", parent: "thighF", pos: [0, 150], len: 150, limits: [-2, 150] },
    { id: "footF", parent: "shinF", pos: [0, 150], len: 22, limits: [-35, 35] },
    // secondary (spring-driven)
    { id: "skirt", parent: "pelvis", pos: [0, 0], limits: [-14, 14] },
    { id: "tie", parent: "chest", pos: [4, -40], limits: [-25, 25] },
  ],
};

export const SKELETONS: Record<string, SkeletonDef> = {
  [CHIBI_BIPED_V1.id]: CHIBI_BIPED_V1,
};

export const UPPER_BODY = new Set([
  "spine",
  "chest",
  "neck",
  "head",
  "upperArmN",
  "foreArmN",
  "handN",
  "upperArmF",
  "foreArmF",
  "handF",
  "tie",
]);
export const HEAD_ONLY = new Set(["neck", "head"]);
export const ARMS = new Set(["upperArmN", "foreArmN", "handN", "upperArmF", "foreArmF", "handF"]);
export const SPRING_BONES = ["hairBack", "hairFront", "hairSideN", "hairSideF", "skirt", "tie"] as const;
