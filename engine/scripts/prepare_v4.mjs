#!/usr/bin/env node
// Film Kit 4.0 — post-pass after prepare.mjs. Adds `data.v4` (face patches, set layouts, simulated crowd,
// rigged puppets, perspective auto-scale, floor lock) for scenes that declare a "v4" block in film.json.
// Films without v4 blocks are left byte-identical (backward compatible).
// Usage: node scripts/prepare_v4.mjs --film <id>     (run AFTER npm run prepare-film)
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { simulateCrowd } from "../src/v4/crowd.ts";
import { sizeAtY, validateLayout } from "../src/v4/spatial.ts";
import { validateTransitions } from "../src/v4/animator.ts";
import { CLIPS } from "../src/v4/clips.ts";

const ENGINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = path.resolve(ENGINE, "..");
const OUT = path.join(ENGINE, "public", "film");
const argv = process.argv.slice(2);
const opt = (n, d = null) => {
  const i = argv.indexOf(`--${n}`);
  return i >= 0 ? argv[i + 1] : d;
};
const filmId = opt("film");
if (!filmId) {
  console.error("Usage: prepare_v4.mjs --film <id>");
  process.exit(2);
}
const FILM_DIR = path.join(ROOT, "films", filmId);
const film = JSON.parse(fs.readFileSync(path.join(FILM_DIR, "film.json"), "utf8"));
const dataPath = path.join(OUT, "data.json");
const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));
if (data.id !== (film.id ?? filmId)) {
  console.error(`data.json belongs to "${data.id}", not "${filmId}". Run prepare-film for this film first.`);
  process.exit(1);
}
const sha = (p) => createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const warnings = [];
const errors = [];
const fps = data.fps;
const W = data.width;
const H = data.height;
const toF = (sec) => Math.round(sec * fps);

// ------------------------------------------------------------------ assets
const copied = new Map();
const safe = (s) =>
  s
    .split(/[\\/]/)
    .map((seg) => seg.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9._-]+/g, "-"))
    .join("/");
const asset = (abs) => {
  if (copied.has(abs)) return copied.get(abs);
  if (!fs.existsSync(abs)) throw new Error(`missing asset ${abs}`);
  const rel = safe(path.relative(ROOT, abs));
  const dest = path.join(OUT, "assets", "v4", rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(abs, dest);
  const url = `film/assets/v4/${rel}`;
  copied.set(abs, url);
  return url;
};
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));

// ------------------------------------------------------------------ rigs
const rigs = {};
const loadRig = (rel) => {
  if (rigs[rel]) return rel;
  const abs = path.join(ROOT, rel);
  const dir = path.dirname(abs);
  const r = JSON.parse(fs.readFileSync(abs, "utf8"));
  for (const v of Object.values(r.views)) {
    for (const p of v.parts) p.src = asset(path.join(dir, p.src));
    if (v.face) {
      for (const k of ["eyes", "brows", "mouth"]) for (const e of Object.values(v.face[k])) e.src = asset(path.join(dir, e.src));
      if (v.face.iris) {
        v.face.iris.src = asset(path.join(dir, v.face.iris.src));
        v.face.iris.mask = asset(path.join(dir, v.face.iris.mask));
      }
      if (v.face.blush) v.face.blush.src = asset(path.join(dir, v.face.blush.src));
    }
  }
  if (String(r.provenance).startsWith("tech-puppet")) warnings.push(`rig ${r.id}: ${r.provenance} — previs only, not releasable`);
  rigs[rel] = r;
  return rel;
};

// ------------------------------------------------------------------ face patches for 3.0 whole-body cast
const facePatches = {};
for (const [cid, rel] of Object.entries(film.cast ?? {})) {
  const fm = path.join(ROOT, rel, "face", "face-manifest.json");
  if (!fs.existsSync(fm)) continue;
  const man = JSON.parse(fs.readFileSync(fm, "utf8"));
  const set = {};
  for (const [key, entry] of Object.entries(man.map)) {
    const out = {};
    for (const [slot, name] of Object.entries(entry)) {
      if (!name) continue;
      const p = man.patches[name];
      if (!p || p.qa?.status === "reject") continue;
      out[slot] = { src: asset(path.join(ROOT, rel, p.file)), offset: p.offset, size: p.size };
    }
    if (Object.keys(out).length) set[key] = out;
  }
  facePatches[cid] = set;
}

// ------------------------------------------------------------------ extras pool
const extrasMan = fs.existsSync(path.join(ROOT, "library/extras/manifest.json")) ? readJson("library/extras/manifest.json") : { extras: [] };
const extras = {};
const pool = extrasMan.extras.map((e) => ({ id: e.id, heightScale: e.heightScale, activities: e.activities, tags: e.tags }));

// ------------------------------------------------------------------ scenes
const heightScale = film.v4?.heightScale ?? {};
const scenesV4 = {};
const crowdCache = new Map();
for (const s of data.scenes) {
  const key = s.id.split("#")[0];
  const def = film.scenes[key]?.v4;
  if (!def) continue;
  const out = {};
  let L = null;
  if (def.set) {
    L = readJson(`library/sets/${def.set}.json`);
    for (const issue of validateLayout(L)) errors.push(`${key}: ${issue}`);
    for (const o of L.occluders ?? []) if (o.src) o.src = asset(path.join(ROOT, o.src));
    for (const o of L.env ?? []) if (o.src) o.src = asset(path.join(ROOT, o.src));
    out.set = L;
    out.floorLock = def.floorLock !== false;
  }
  // legacy (whole-PNG) actors: perspective auto-scale from the set (feet on the floor, size from depth)
  if (L && def.autoScale !== false) {
    for (const a of s.actors) {
      const hs = heightScale[a.id] ?? 1;
      const before = a.size;
      a.size = +(sizeAtY(L, a.y) * hs).toFixed(4);
      for (const k of a.keyframes ?? []) if (k.y !== undefined) k.size = +(sizeAtY(L, k.y) * hs).toFixed(4);
      if (Math.abs(before - a.size) > 0.08) warnings.push(`${key}: ${a.id} size ${before} → ${a.size} (perspective from set ${L.id})`);
    }
    out.autoScale = true;
  }
  // crowd
  if (def.crowd && L) {
    // crowd groups: consecutive shots on the same set share ONE simulation, so extras keep their positions across cuts
    const group = def.crowd.group;
    let tracks;
    if (group && crowdCache.has(group)) tracks = crowdCache.get(group);
    else {
      const members = group ? data.scenes.filter((x) => film.scenes[x.id.split("#")[0]]?.v4?.crowd?.group === group) : [s];
      const from = Math.min(...members.map((m) => m.start)) - toF(1);
      const to = Math.max(...members.map((m) => m.end)) + 1;
      const events = members.flatMap((m) => (film.scenes[m.id.split("#")[0]].v4.crowd.events ?? []).map((e) => ({ ...e, at: m.start + toF(e.at) })));
      const spec = { ...def.crowd, events };
      tracks = simulateCrowd(L, spec, pool, from, to, fps, 2);
      if (group) crowdCache.set(group, tracks);
    }
    for (const t of tracks) {
      const e = extrasMan.extras.find((x) => x.id === t.extra);
      extras[t.extra] = loadRig(e.rig);
    }
    out.crowd = tracks;
    out.crowdBlur = def.crowdBlur ?? Math.max(0, (s.blur ?? 0) * 0.5);
  }
  // rigged puppets (Tier A/B/C characters with rig.json)
  if (Array.isArray(def.puppets)) {
    out.puppets = def.puppets.map((p) => {
      const rigKey = loadRig(p.rig);
      const actions = (p.actions ?? []).map((a) => {
        if (!CLIPS[a.clip]) errors.push(`${key}/${p.id}: unknown clip ${a.clip}`);
        return {
          clip: a.clip,
          from: s.start + toF(a.at),
          ...(a.duration ? { frames: toF(a.duration) } : {}),
          ...(a.hold !== undefined ? { holdUntil: s.start + toF(a.hold) } : {}),
          ...(a.strength !== undefined ? { strength: a.strength } : {}),
          ...(a.target ? { targetScreen: a.target, targetChannel: a.channel ?? "handN" } : {}),
        };
      });
      for (const iss of validateTransitions(actions)) errors.push(`${key}/${p.id}: ${iss.message} @${iss.at}`);
      return {
        id: p.id,
        rig: rigKey,
        view: p.view ?? "q-right",
        facing: p.facing ?? "right",
        path: (p.path ?? [{ at: 0, x: p.x ?? 0.5, y: p.y ?? 0.9 }]).map((k) => ({ frame: s.start + toF(k.at), x: k.x, y: k.y, ...(k.facing ? { facing: k.facing } : {}), ...(k.ease ? { ease: k.ease } : {}) })),
        ...(p.size ? { size: p.size } : {}),
        heightScale: p.heightScale ?? 1,
        acting: p.acting ?? "neutral",
        actions,
        gaze: (p.gaze ?? []).map((g) => ({ at: s.start + toF(g.at), target: g.target ?? null })),
        emotions: (p.emotions ?? [{ at: 0, emotion: p.emotion ?? "neutral" }]).map((e) => ({ at: s.start + toF(e.at), emotion: e.emotion })),
        talking: (p.talking ?? []).map(([a, b]) => [s.start + toF(a), s.start + toF(b)]),
        visible: (p.visible ?? [[0, (s.end - s.start) / fps]]).map(([a, b]) => [s.start + toF(a), s.start + toF(b)]),
        z: p.z ?? 0,
        ...(p.blur ? { blur: p.blur } : {}),
        label: p.label ?? null,
        carry: (p.carry ?? []).map((c) => ({
          src: asset(path.join(ROOT, c.file)),
          hand: c.hand ?? "handN",
          from: s.start + toF(c.from ?? 0),
          to: s.start + toF(c.to ?? (s.end - s.start) / fps),
          size: c.size,
          offset: c.offset ?? [0, 20],
          rotate: c.rotate ?? 0,
        })),
      };
    });
  }
  scenesV4[s.id] = out;
}

data.v4 = { version: "4.0", rigs, extras, facePatches, scenes: scenesV4 };
const extraInputs = [...copied.keys()].map((p) => ({ file: path.relative(ROOT, p).split(path.sep).join("/"), sha256: sha(p) }));
data.inputHashes = [...(data.inputHashes ?? []), ...extraInputs];
fs.writeFileSync(path.join(OUT, "data.tmp"), JSON.stringify(data));
fs.renameSync(path.join(OUT, "data.tmp"), dataPath);

const nCrowd = Object.values(scenesV4).reduce((n, s) => n + (s.crowd?.length ?? 0), 0);
const nPup = Object.values(scenesV4).reduce((n, s) => n + (s.puppets?.length ?? 0), 0);
const nPatch = Object.values(facePatches).reduce((n, s) => n + Object.keys(s).length, 0);
console.log(`v4: ${Object.keys(scenesV4).length} v4 scenes, ${nCrowd} crowd tracks, ${nPup} puppets, ${Object.keys(rigs).length} rigs, face patches for ${nPatch} pose/expressions, ${copied.size} files.`);
for (const w of warnings) console.log("  ! " + w);
if (errors.length) {
  for (const e of errors) console.log("  ✗ " + e);
  process.exit(1);
}
