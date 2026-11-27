// Film Kit 4.0 — spatial layout of a location camera setup ("set"): ground plane perspective, walkable
// floor, obstacles (furniture footprints), foreground occluders, waypoints, seats and work spots.
// All coordinates are normalised screen coordinates of the background plate (0..1), y down.

import { clamp, type Vec2 } from "./math.ts";

export type Seat = { id: string; at: Vec2; facing: "left" | "right"; kind: "chair" | "sofa" | "stool" | "bench"; activity?: string };
export type Spot = { id: string; at: Vec2; facing?: "left" | "right"; kind: "counter" | "desk" | "elevator" | "door" | "window" | "reception" | "board" | "generic" };
export type Occluder = { id: string; src?: string; /** characters whose foot y is ABOVE (smaller than) this line are drawn behind */ frontY: number; xRange: [number, number] };

export type SetLayout = {
  id: string;
  background: string;
  /** horizon line (normalised y). Ground objects shrink linearly toward it. */
  horizonY: number;
  /** calibration: a standing adult chibi whose feet are at refY is refSize × frame height tall */
  refY: number;
  refSize: number;
  /** walkable floor polygon */
  floor: Vec2[];
  /** furniture footprints etc. (not walkable) */
  obstacles: Vec2[][];
  occluders?: Occluder[];
  waypoints: Record<string, Vec2>;
  /** undirected edges between waypoint ids */
  edges: Array<[string, string]>;
  /** off-screen spawn / exit waypoint ids */
  spawns: string[];
  /** spawns that are visible doorways (elevator, door): extras fade in/out there instead of walking in from off-screen */
  doorSpawns?: string[];
  seats?: Seat[];
  spots?: Spot[];
  notes?: string;
};

export const sizeAtY = (L: SetLayout, y: number): number => {
  const k = (y - L.horizonY) / Math.max(1e-3, L.refY - L.horizonY);
  return Math.max(0.02, L.refSize * k);
};

export const pointInPoly = (p: Vec2, poly: Vec2[]): boolean => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi + 1e-12) + xi) inside = !inside;
  }
  return inside;
};

/** Spawn/exit points may lie outside the frame; they count as walkable if they're off-screen. */
export const isWalkable = (L: SetLayout, p: Vec2): boolean => {
  const offscreen = p[0] < 0 || p[0] > 1 || p[1] > 1;
  if (!offscreen && !pointInPoly(p, L.floor)) return false;
  return !L.obstacles.some((o) => pointInPoly(p, o));
};

const segHitsPoly = (a: Vec2, b: Vec2, poly: Vec2[], samples = 24): boolean => {
  for (let i = 1; i < samples; i++) {
    const t = i / samples;
    if (pointInPoly([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], poly)) return true;
  }
  return false;
};

export const validateLayout = (L: SetLayout): string[] => {
  const issues: string[] = [];
  if (!(L.horizonY < L.refY)) issues.push(`${L.id}: horizonY must be above refY`);
  if (L.floor.length < 3) issues.push(`${L.id}: floor polygon needs ≥ 3 points`);
  for (const [a, b] of L.edges) {
    const pa = L.waypoints[a];
    const pb = L.waypoints[b];
    if (!pa || !pb) {
      issues.push(`${L.id}: edge ${a}-${b} references unknown waypoint`);
      continue;
    }
    for (const o of L.obstacles) if (segHitsPoly(pa, pb, o)) issues.push(`${L.id}: edge ${a}-${b} crosses an obstacle`);
  }
  for (const [id, p] of Object.entries(L.waypoints)) if (!isWalkable(L, p)) issues.push(`${L.id}: waypoint ${id} is not walkable`);
  for (const s of L.spawns) {
    const p = L.waypoints[s];
    if (!p) issues.push(`${L.id}: spawn ${s} unknown`);
    else if (p[0] >= 0 && p[0] <= 1 && p[1] <= 1 && !(L.doorSpawns ?? []).includes(s))
      issues.push(`${L.id}: spawn ${s} should be off-screen (or listed in doorSpawns) so extras never pop in`);
  }
  return issues;
};

/** A* over the waypoint graph. Returns waypoint ids from start to goal (inclusive) or [] if unreachable. */
export const findPath = (L: SetLayout, start: string, goal: string): string[] => {
  const nbr = new Map<string, string[]>();
  for (const [a, b] of L.edges) {
    nbr.set(a, [...(nbr.get(a) ?? []), b]);
    nbr.set(b, [...(nbr.get(b) ?? []), a]);
  }
  const d = (a: string, b: string) => {
    const pa = L.waypoints[a];
    const pb = L.waypoints[b];
    // vertical screen distance is "deeper" in the scene: weight it to approximate ground distance
    return Math.hypot(pa[0] - pb[0], (pa[1] - pb[1]) * 2.2);
  };
  const open = new Set([start]);
  const came = new Map<string, string>();
  const g = new Map<string, number>([[start, 0]]);
  const fS = new Map<string, number>([[start, d(start, goal)]]);
  while (open.size) {
    let cur = "";
    let best = Infinity;
    for (const n of open) {
      const v = fS.get(n) ?? Infinity;
      if (v < best || (v === best && n < cur)) {
        best = v;
        cur = n;
      }
    }
    if (cur === goal) {
      const path = [cur];
      while (came.has(path[0])) path.unshift(came.get(path[0])!);
      return path;
    }
    open.delete(cur);
    for (const n of nbr.get(cur) ?? []) {
      const tg = (g.get(cur) ?? Infinity) + d(cur, n);
      if (tg < (g.get(n) ?? Infinity)) {
        came.set(n, cur);
        g.set(n, tg);
        fS.set(n, tg + d(n, goal));
        open.add(n);
      }
    }
  }
  return [];
};

/** Push a point out of obstacles / back onto the floor (used by crowd avoidance). */
export const projectWalkable = (L: SetLayout, p: Vec2, fallback: Vec2): Vec2 => (isWalkable(L, p) ? p : fallback);

export const depthOf = (footY: number): number => clamp(footY, -1, 2);
