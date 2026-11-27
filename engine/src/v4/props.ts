// Film Kit 4.0 — prop ownership & state continuity.
// Story-level prop timeline (across shots): World → Character A → Character B → World, plus state
// (full/empty, open/closed, stained, broken). Shots read the state at their story time; QA checks that a
// state never reverts without an explicit event (the spilled cup can't be full again in the next shot).

export type PropOwner = { kind: "world"; at?: [number, number]; surface?: string } | { kind: "actor"; actor: string; hand: "handN" | "handF" | "both"; grip?: string };

export type PropState = {
  fill?: "full" | "half" | "empty";
  open?: boolean;
  stained?: boolean;
  broken?: boolean;
  wet?: boolean;
  [k: string]: string | boolean | number | undefined;
};

export type PropEvent = {
  /** story time in seconds (film timeline) */
  t: number;
  prop: string;
  owner?: PropOwner;
  set?: Partial<PropState>;
  /** explicit reason that permits reverting a state (e.g. "refill", "new-cup", "cleaned") */
  reason?: string;
  shot?: string;
};

export type PropTimeline = { initial: Record<string, { owner: PropOwner; state: PropState }>; events: PropEvent[] };

export const propAt = (tl: PropTimeline, prop: string, t: number): { owner: PropOwner; state: PropState } | null => {
  const init = tl.initial[prop];
  if (!init) return null;
  let owner = init.owner;
  let state: PropState = { ...init.state };
  for (const e of [...tl.events].filter((x) => x.prop === prop).sort((a, b) => a.t - b.t)) {
    if (e.t > t) break;
    if (e.owner) owner = e.owner;
    if (e.set) state = { ...state, ...e.set };
  }
  return { owner, state };
};

/** States that are irreversible without an explicit reason. */
const IRREVERSIBLE: Array<{ key: string; from: unknown; to: unknown; okReasons: string[] }> = [
  { key: "fill", from: "empty", to: "full", okReasons: ["refill", "new-cup"] },
  { key: "fill", from: "empty", to: "half", okReasons: ["refill", "new-cup"] },
  { key: "fill", from: "half", to: "full", okReasons: ["refill", "new-cup"] },
  { key: "stained", from: true, to: false, okReasons: ["cleaned", "replaced"] },
  { key: "broken", from: true, to: false, okReasons: ["repaired", "replaced"] },
];

export type ContinuityIssue = { prop: string; t: number; message: string; shot?: string };

export const checkContinuity = (tl: PropTimeline): ContinuityIssue[] => {
  const issues: ContinuityIssue[] = [];
  const byProp = new Map<string, PropEvent[]>();
  for (const e of tl.events) byProp.set(e.prop, [...(byProp.get(e.prop) ?? []), e]);
  for (const [prop, evs] of byProp) {
    if (!tl.initial[prop]) {
      issues.push({ prop, t: evs[0].t, message: "event for prop with no initial state" });
      continue;
    }
    let state: PropState = { ...tl.initial[prop].state };
    let owner = tl.initial[prop].owner;
    for (const e of evs.sort((a, b) => a.t - b.t)) {
      for (const [k, v] of Object.entries(e.set ?? {})) {
        const rule = IRREVERSIBLE.find((r) => r.key === k && r.from === state[k] && r.to === v);
        if (rule && !(e.reason && rule.okReasons.includes(e.reason)))
          issues.push({ prop, t: e.t, shot: e.shot, message: `${k}: ${String(state[k])} → ${String(v)} without reason (${rule.okReasons.join("/")})` });
      }
      if (e.owner && e.owner.kind === "actor" && owner.kind === "actor" && owner.actor !== e.owner.actor && !e.reason)
        issues.push({ prop, t: e.t, shot: e.shot, message: `hand-off ${owner.actor} → ${e.owner.actor} must be a give/receive event (reason: "hand-over")` });
      if (e.set) state = { ...state, ...e.set };
      if (e.owner) owner = e.owner;
    }
  }
  return issues;
};
