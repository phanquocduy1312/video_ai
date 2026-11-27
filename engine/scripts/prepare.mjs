#!/usr/bin/env node
// prepare.mjs - Gom mot phim thanh du lieu cho engine:
//   films/<id>/film.json + films/<id>/subs/timeline.json + characters/* + library/*
//   -> engine/public/film/data.json + engine/public/film/assets/...
// Ho tro day du tinh nang dien anh (walk-cycle, 3-muc mieng, layered rig, parallax, keyframes,
// props, lighting, speedLines, impact, action physics, scene sfx, audio mouth envelopes)
// va giu tuong thich nguoc 100% voi Film Kit 2.0 goc.
import fs from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ENGINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ENGINE, "public", "film");
const sha = (p) => createHash("sha256").update(fs.readFileSync(p)).digest("hex");
fs.rmSync(path.join(OUT, "data.json"), { force: true });

// ------------------------------------------------------------------ tham so
const argv = process.argv.slice(2);
const opt = (name, def = null) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : def;
};
const flag = (name) => argv.includes(`--${name}`);
const ROOT = path.resolve(opt("root", path.resolve(ENGINE, "..")));
const filmArg = opt("film");
if (!filmArg) {
  console.error("Thiếu --film <tên-phim>. Ví dụ: npm run prepare-film -- --film tap-01");
  process.exit(2);
}
const FILM_DIR =
  fs.existsSync(filmArg) && fs.statSync(filmArg).isDirectory() ? path.resolve(filmArg) : path.resolve(ROOT, "films", filmArg);
const inside = (base, p) => {
  const r = path.relative(base, p);
  return r !== ".." && !r.startsWith(".." + path.sep) && !path.isAbsolute(r);
};
if (!inside(path.join(ROOT, "films"), FILM_DIR) || FILM_DIR === path.join(ROOT, "films")) {
  throw new Error("Film must be inside films/");
}

const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

const readJson = (p, what) => {
  try {
    return JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
  } catch (e) {
    console.error(`Không đọc được ${what}: ${p}\n  ${e.message}`);
    process.exit(1);
  }
};

const film = readJson(path.join(FILM_DIR, "film.json"), "film.json");
const tlPath = path.resolve(FILM_DIR, film.timeline ?? "subs/timeline.json");
if (!fs.existsSync(tlPath)) {
  console.error(`Chưa có ${path.relative(ROOT, tlPath)}. Chạy skill voice-srt (lệnh build) trước để có mốc thời gian.`);
  process.exit(1);
}
if (!inside(FILM_DIR, tlPath)) throw new Error("Timeline must be inside film folder");
const timeline = readJson(tlPath, "timeline.json");
const linesPath = path.join(FILM_DIR, "lines.json");
if (timeline.source_sha256 !== sha(linesPath)) throw new Error("lines.json changed or old timeline. Rebuild SRT first.");
const validId = (x) => typeof x === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x);
if (!validId(film.id ?? path.basename(FILM_DIR))) throw new Error("Invalid film id (use lowercase ASCII and hyphens)");
if (!Array.isArray(timeline.lines) || timeline.lines.length === 0 || !Number.isFinite(timeline.duration) || timeline.duration <= 0) {
  throw new Error("Invalid timeline");
}
let lastEnd = 0;
const ids = new Set();
for (const l of timeline.lines) {
  if (
    !Number.isInteger(l.id) ||
    ids.has(l.id) ||
    !Number.isFinite(l.start) ||
    !Number.isFinite(l.end) ||
    l.start < lastEnd ||
    l.end <= l.start ||
    l.end > timeline.duration ||
    typeof l.text !== "string" ||
    !l.text.trim() ||
    !validId(l.speaker)
  ) {
    throw new Error(`Invalid or overlapping cue: ${l.id}`);
  }
  if (!Number.isFinite(l.predicted_speech) || l.predicted_speech <= 0) throw new Error(`Invalid speech duration: ${l.id}`);
  ids.add(l.id);
  lastEnd = l.end;
}
if (!film.scenes || typeof film.scenes !== "object" || Array.isArray(film.scenes)) throw new Error("Missing scenes");
const syncPath = path.join(FILM_DIR, "subs", "voice-sync.json");
const sync = flag("voice") ? readJson(syncPath, "voice-sync.json") : null;
if (sync && sync.timeline_sha256 !== sha(tlPath)) throw new Error("Voice sync is stale; regenerate from current SRT.");
if (
  sync &&
  (!Array.isArray(sync.tracks) ||
    sync.tracks.length !== new Set(timeline.lines.map((l) => l.speaker)).size ||
    new Set(sync.tracks.map((t) => t.speaker)).size !== sync.tracks.length ||
    sync.tracks.some((t) => !timeline.lines.some((l) => l.speaker === t.speaker)))
) {
  throw new Error("Voice tracks do not match speakers");
}
if (sync) {
  for (const l of timeline.lines) {
    const wins = sync.windows?.[String(l.id)];
    if (
      !Array.isArray(wins) ||
      !wins.length ||
      wins.some((w) => !Array.isArray(w) || w.length !== 2 || !w.every(Number.isFinite) || w[0] < l.start - 0.001 || w[1] > l.end + 0.001 || w[1] <= w[0])
    ) {
      throw new Error(`Invalid measured speech windows: ${l.id}`);
    }
  }
}

const fps = film.format?.fps ?? timeline.fps ?? 30;
const W = film.format?.width ?? 1920;
const H = film.format?.height ?? 1080;
if (![24, 25, 30, 50, 60].includes(fps) || fps !== timeline.fps || ![W, H].every((x) => Number.isInteger(x) && x >= 240 && x <= 4096 && x % 2 === 0)) {
  throw new Error("Invalid resolution or FPS mismatch (lines.json and film.json must agree)");
}
const toF = (sec) => Math.round(sec * fps);
const speechWindows = (l) =>
  (sync ? sync.windows[String(l.id)] : [[l.start, Math.min(l.end, l.start + l.predicted_speech)]]).map(([a, b]) => [
    toF(a),
    Math.max(toF(a) + 1, toF(b)),
  ]);

// ------------------------------------------------------------------ tai nguyen
const resolveIn = (p) => {
  if (typeof p !== "string" || path.isAbsolute(p)) throw new Error("Asset must use a project-relative path");
  const full = p.startsWith("./") ? path.resolve(FILM_DIR, p) : path.resolve(ROOT, p);
  if (!inside(ROOT, full)) throw new Error(`Asset outside project: ${p}`);
  return full;
};
const safe = (s) =>
  s
    .split(/[\\/]/)
    .map((seg) =>
      seg
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/Đ/g, "D")
        .replace(/[^A-Za-z0-9._-]+/g, "-"),
    )
    .join("/");
const copied = new Map();
const manifests = new Set();
const asset = (abs) => {
  if (copied.has(abs)) return copied.get(abs);
  if (!fs.statSync(abs).isFile() || !inside(fs.realpathSync(ROOT), fs.realpathSync(abs))) throw new Error(`Invalid asset: ${abs}`);
  const rel = safe(path.relative(ROOT, abs).replace(/^(\.\.[\\/])+/, "ngoai/"));
  const dest = path.join(OUT, "assets", rel);
  if (fs.existsSync(dest)) throw new Error(`Asset filename collision: ${rel}`);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(abs, dest);
  const url = `film/assets/${rel}`;
  copied.set(abs, url);
  return url;
};
const findWithExt = (base, exts) => {
  if (fs.existsSync(base) && fs.statSync(base).isFile()) return base;
  for (const e of exts) if (fs.existsSync(base + e)) return base + e;
  return null;
};

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

// ------------------------------------------------------------------ nhan vat
const cast = film.cast ?? {};
const characters = {};
const loadCharacter = (id) => {
  if (characters[id]) return characters[id];
  if (!cast[id]) {
    err(`Nhân vật "${id}" không có trong "cast" của film.json.`);
    return null;
  }
  const dir = resolveIn(cast[id]);
  const manPath = path.join(dir, "manifest.json");
  if (!fs.existsSync(manPath)) {
    err(`Thiếu ${path.relative(ROOT, manPath)}. Chạy skill character-kit (lệnh build) cho nhân vật "${id}".`);
    return null;
  }
  const man = readJson(manPath, "manifest nhân vật");
  manifests.add(manPath);
  const poses = {};
  for (const [pname, p] of Object.entries(man.poses ?? {})) {
    const expressions = {};
    for (const [ename, v] of Object.entries(p.expressions ?? {})) {
      const out = {};
      for (const k of ["closed", "open", "wide", "blink"]) {
        if (!v[k]) continue;
        const abs = path.resolve(dir, v[k]);
        if (fs.existsSync(abs)) out[k] = asset(abs);
        else warn(`${id}/${pname}/${ename}: thiếu file ${v[k]}`);
      }
      if (Array.isArray(v.frames) && v.frames.length) {
        const frs = [];
        for (const rel of v.frames) {
          const abs = path.resolve(dir, rel);
          if (fs.existsSync(abs)) frs.push(asset(abs));
          else warn(`${id}/${pname}/${ename}: thiếu frame ${rel}`);
        }
        if (frs.length) {
          out.frames = frs;
          if (!out.closed) out.closed = frs[0];
        }
      }
      if (out.closed) expressions[ename] = out;
      else if (out.open || out.wide || out.blink) warn(`${id}/${pname}/${ename}: không có ảnh miệng khép, bỏ qua biểu cảm này`);
    }
    let poseFrames;
    if (Array.isArray(p.frames) && p.frames.length) {
      poseFrames = [];
      for (const rel of p.frames) {
        const abs = path.resolve(dir, rel);
        if (fs.existsSync(abs)) poseFrames.push(asset(abs));
        else warn(`${id}/${pname}: thiếu frame chu kỳ ${rel}`);
      }
      if (poseFrames.length && !Object.keys(expressions).length) {
        expressions["binh-thuong"] = { closed: poseFrames[0], frames: poseFrames };
      }
    }
    let layers;
    if (p.layers && typeof p.layers === "object") {
      const rig = {};
      for (const lk of [
        "hairBack",
        "skirtOrCoat",
        "legLeft",
        "legRight",
        "thighLeft",
        "shinLeft",
        "thighRight",
        "shinRight",
        "body",
        "neck",
        "head",
        "hairFront",
        "armLeft",
        "armRight",
        "upperArmLeft",
        "foreArmLeft",
        "upperArmRight",
        "foreArmRight",
      ]) {
        if (!p.layers[lk]) continue;
        const abs = path.resolve(dir, p.layers[lk]);
        if (fs.existsSync(abs)) rig[lk] = asset(abs);
        else warn(`${id}/${pname}: thiếu lớp rig ${p.layers[lk]}`);
      }
      if (rig.body) {
        if (Array.isArray(p.layers.headPivot)) rig.headPivot = p.layers.headPivot;
        if (Array.isArray(p.layers.armPivot)) rig.armPivot = p.layers.armPivot;
        if (p.layers.pivots && typeof p.layers.pivots === "object") rig.pivots = p.layers.pivots;
        if (Array.isArray(p.layers.ikHandTarget)) rig.ikHandTarget = p.layers.ikHandTarget;
        layers = rig;
      }
    }
    if (Object.keys(expressions).length) {
      poses[pname] = {
        canvas: p.canvas,
        anchor: p.anchor,
        height: p.height,
        width: p.width ?? Math.round(p.height * 0.45),
        ...(p.cycleFps ? { cycleFps: p.cycleFps } : {}),
        ...(p.strideRatio ? { strideRatio: p.strideRatio } : {}),
        ...(Array.isArray(p.handAnchor) ? { handAnchor: p.handAnchor } : {}),
        ...(poseFrames?.length ? { frames: poseFrames } : {}),
        ...(layers ? { layers } : {}),
        expressions,
      };
    }
  }
  if (!Object.keys(poses).length) {
    err(`Nhân vật "${id}" không có tư thế nào dùng được.`);
    return null;
  }
  const ref = poses.dung ?? poses[Object.keys(poses)[0]];
  characters[id] = { name: man.name ?? id, refHeight: ref.height, poses };
  return characters[id];
};

// ------------------------------------------------------------------ hieu ung, am thanh
const FX = {
  "tia-set": { anim: "jitter", slot: "around", size: 0.42 },
  "giot-mo-hoi": { anim: "drip", slot: "back", size: 0.16 },
  "dau-gian": { anim: "pulse", slot: "back", size: 0.14 },
  "lap-lanh": { anim: "twinkle", slot: "around", size: 0.22 },
  "tim-hong": { anim: "float", slot: "above", size: 0.2 },
  "may-u-am": { anim: "bob", slot: "above", size: 0.26 },
  "dau-hoi": { anim: "pop", slot: "above", size: 0.16 },
  "dau-than": { anim: "pop", slot: "above", size: 0.16 },
  "hoa-hong": { anim: "float", slot: "around", size: 0.3 },
  "do-mat": { anim: "pulse", slot: "front", size: 0.18 },
};
const VALID_ATMO = new Set([
  "none",
  "bokeh",
  "petals",
  "rain",
  "sparkle",
  "snow",
  "dark",
  "dust",
  "wind",
  "hearts",
  "aura-cold",
  "aura-warm",
  "aura-dark",
]);
const VALID_LIGHTING = new Set(["none", "morning-sun", "golden-hour", "night-city", "dramatic-rim", "cold-office", "spotlight"]);
const VALID_CAMERAS = new Set([
  "static",
  "push-in",
  "pull-out",
  "pan-left",
  "pan-right",
  "track-right",
  "track-left",
  "dolly-zoom",
  "reveal-up",
  "handheld",
]);
const VALID_ACTIONS = new Set([
  "recoil",
  "lean-in",
  "stumble",
  "startle",
  "bump",
  "bow",
  "nod",
  "step-forward",
  "walk",
  "run",
  "idle",
  "turn",
  "sit",
  "stand",
  "jump",
  "hand-over",
  "receive",
  "pick-up",
  "place",
  "sigh",
  "flinch",
  "smirk-tilt",
  "fidget",
]);
const VALID_ACTING = new Set(["neutral", "ceo-calm", "heiress-lively", "rival-sharp"]);
const VALID_ANCHORS = new Set(["hand-front", "hand-back", "chest", "head", "feet"]);

const effectsDir = resolveIn(film.library?.effects ?? "library/effects");
const sfxDir = resolveIn(film.library?.sfx ?? "library/sfx");
const effectSrc = (name) => {
  const p = findWithExt(path.join(effectsDir, name), [".png", ".webp"]);
  return p ? asset(p) : null;
};
const sfxSrc = (name) => {
  const p = findWithExt(path.join(sfxDir, name), [".mp3", ".wav", ".ogg", ".m4a"]);
  return p ? asset(p) : null;
};

// ------------------------------------------------------------------ dong thoai -> canh
const sceneDefs = film.scenes ?? {};
const sceneKeys = Object.keys(sceneDefs);
if (!sceneKeys.length) err('film.json chưa có "scenes".');
const rawLines = [...(timeline.lines ?? [])].sort((a, b) => a.start - b.start);
if (!rawLines.length) err("timeline.json không có dòng thoại nào.");

let prevScene = sceneKeys[0];
for (const l of rawLines) {
  l.scene = l.scene ?? prevScene;
  prevScene = l.scene;
  if (!sceneDefs[l.scene]) err(`Dòng ${l.id} ("${String(l.text).slice(0, 30)}…") thuộc cảnh "${l.scene}" nhưng film.json không định nghĩa cảnh này.`);
}

const runs = [];
for (const l of rawLines) {
  const last = runs[runs.length - 1];
  if (last && last.key === l.scene) last.lines.push(l);
  else runs.push({ key: l.scene, lines: [l] });
}
const durationSec = Math.max(timeline.duration ?? 0, rawLines.length ? rawLines[rawLines.length - 1].end + 0.5 : 1);
const durationInFrames = Math.ceil(durationSec * fps);

const used = new Set();
const scenes = [];
const outLines = [];
let prevActors = new Set();

runs.forEach((run, ri) => {
  const def = sceneDefs[run.key];
  if (!def) return;
  used.add(run.key);
  const startSec = ri === 0 ? 0 : Math.max(runs[ri - 1].lines.at(-1).end, run.lines[0].start - 0.3);
  const start = toF(startSec);
  const endSec = ri === runs.length - 1 ? durationSec : Math.max(run.lines.at(-1).end, runs[ri + 1].lines[0].start - 0.3);
  const end = Math.max(start + 1, toF(endSec));
  const id = runs.filter((r, k) => k < ri && r.key === run.key).length ? `${run.key}#${ri}` : run.key;

  const loadOptImg = (relPath, label) => {
    if (!relPath) return null;
    const p = resolveIn(relPath);
    if (fs.existsSync(p)) return asset(p);
    warn(`Cảnh ${run.key}: không thấy ${label} ${relPath}.`);
    return null;
  };
  const background = loadOptImg(def.background, "ảnh nền");
  const midground = loadOptImg(def.midground, "ảnh trung cảnh");
  const foreground = loadOptImg(def.foreground, "ảnh tiền cảnh");

  let ttype = ri === 0 ? "none" : def.transition ?? film.defaults?.transition ?? "fade";
  if (!["fade", "dip-black", "slide", "flash-white", "none"].includes(ttype)) {
    warn(`Cảnh ${run.key}: kiểu chuyển cảnh "${ttype}" không hỗ trợ, dùng "fade".`);
    ttype = "fade";
  }
  const tframes = Math.round((def.transitionSeconds ?? (ttype === "fade" || ttype === "slide" ? 0.5 : 0.35)) * fps);

  const camera = def.camera ?? film.defaults?.camera ?? "push-in";
  if (!VALID_CAMERAS.has(camera)) warn(`Cảnh ${run.key}: camera "${camera}" không hợp lệ, dùng "push-in".`);
  const atmosphere = def.atmosphere ?? "none";
  if (!VALID_ATMO.has(atmosphere)) warn(`Cảnh ${run.key}: không khí "${atmosphere}" không hỗ trợ.`);
  const atmosphereExtra = (def.atmosphereExtra ?? []).filter((a) => {
    if (!VALID_ATMO.has(a)) {
      warn(`Cảnh ${run.key}: không khí bổ sung "${a}" không hỗ trợ.`);
      return false;
    }
    return true;
  });
  const lighting = def.lighting ?? film.defaults?.lighting ?? "none";
  if (!VALID_LIGHTING.has(lighting)) warn(`Cảnh ${run.key}: ánh sáng "${lighting}" không hỗ trợ.`);

  // camera keyframes (at tinh bang giay tu dau canh)
  const cameraKeyframes = Array.isArray(def.cameraKeyframes)
    ? def.cameraKeyframes
        .map((k) => ({
          frame: start + toF(k.at ?? 0),
          x: k.x ?? 0.5,
          y: k.y ?? 0.5,
          zoom: k.zoom ?? 1,
          ...(k.rotate !== undefined ? { rotate: k.rotate } : {}),
          ...(k.ease ? { ease: k.ease } : {}),
        }))
        .sort((a, b) => a.frame - b.frame)
    : undefined;

  // dao cu (props) co keyframe theo thoi gian canh
  const props = [];
  for (const rawP of def.props ?? []) {
    if (!rawP?.file || !Array.isArray(rawP.keyframes) || !rawP.keyframes.length) {
      warn(`Cảnh ${run.key}: prop thiếu file hoặc keyframes.`);
      continue;
    }
    const fp = resolveIn(rawP.file);
    if (!fs.existsSync(fp)) {
      warn(`Cảnh ${run.key}: thiếu ảnh đạo cụ ${rawP.file}.`);
      continue;
    }
    let attachTo;
    if (rawP.attachTo && typeof rawP.attachTo === "object" && rawP.attachTo.actor) {
      const anchor = VALID_ANCHORS.has(rawP.attachTo.anchor) ? rawP.attachTo.anchor : "hand-front";
      attachTo = {
        actor: rawP.attachTo.actor,
        anchor,
        ...(rawP.attachTo.offsetX !== undefined ? { offsetX: rawP.attachTo.offsetX } : {}),
        ...(rawP.attachTo.offsetY !== undefined ? { offsetY: rawP.attachTo.offsetY } : {}),
        ...(rawP.attachTo.from !== undefined ? { fromFrame: start + toF(rawP.attachTo.from) } : {}),
        ...(rawP.attachTo.to !== undefined ? { toFrame: start + toF(rawP.attachTo.to) } : {}),
      };
    }
    props.push({
      id: rawP.id ?? `prop-${props.length + 1}`,
      src: asset(fp),
      z: rawP.z ?? 5,
      ...(rawP.parallax !== undefined ? { parallax: rawP.parallax } : {}),
      ...(rawP.motionBlur ? { motionBlur: true } : {}),
      ...(attachTo ? { attachTo } : {}),
      ...(Number.isFinite(rawP.depthY) ? { depthY: rawP.depthY } : {}),
      keyframes: rawP.keyframes
        .map((k) => ({
          frame: start + toF(k.at ?? 0),
          x: k.x ?? 0.5,
          y: k.y ?? 0.5,
          size: k.size ?? 0.25,
          ...(k.rotate !== undefined ? { rotate: k.rotate } : {}),
          ...(k.scaleX !== undefined ? { scaleX: k.scaleX } : {}),
          ...(k.scaleY !== undefined ? { scaleY: k.scaleY } : {}),
          ...(k.opacity !== undefined ? { opacity: k.opacity } : {}),
          ...(k.blur !== undefined ? { blur: k.blur } : {}),
          ...(k.ease ? { ease: k.ease } : {}),
        }))
        .sort((a, b) => a.frame - b.frame),
    });
  }

  // dien vien
  const specs = def.actors ?? [];
  const actors = [];
  const here = new Set();
  specs.forEach((spec, i) => {
    if (!validId(spec.id) || here.has(spec.id)) {
      err(`Duplicate or invalid actor in ${run.key}: ${spec.id}`);
      return;
    }
    for (const [key, min, max] of [
      ["x", -0.5, 1.5],
      ["y", 0, 2.2],
      ["size", 0.1, 2.6],
    ]) {
      if (spec[key] !== undefined && (!Number.isFinite(spec[key]) || spec[key] < min || spec[key] > max)) {
        err(`Actor ${spec.id}: invalid ${key}`);
      }
    }
    const ch = loadCharacter(spec.id);
    if (!ch) return;
    here.add(spec.id);
    let pose = spec.pose ?? (ch.poses.dung ? "dung" : Object.keys(ch.poses)[0]);
    if (!ch.poses[pose]) {
      warn(`Cảnh ${run.key}: ${spec.id} không có tư thế "${pose}", dùng "${Object.keys(ch.poses)[0]}".`);
      pose = Object.keys(ch.poses)[0];
    }
    const fixExpr = (p, e, where) => {
      if (ch.poses[p].expressions[e]) return e;
      const fb = ch.poses[p].expressions["binh-thuong"] ? "binh-thuong" : Object.keys(ch.poses[p].expressions)[0];
      warn(`${where}: ${spec.id} (tư thế ${p}) chưa có biểu cảm "${e}", tạm dùng "${fb}". Tạo thêm bằng character-kit nếu cần.`);
      return fb;
    };
    let expression = fixExpr(pose, spec.expression ?? "binh-thuong", `Cảnh ${run.key}`);
    const x = spec.x ?? (i + 1) / (specs.length + 1);
    const states = [{ from: start, pose, expression }];
    const talking = [];
    const visible = [];
    const actions = [];
    if (Array.isArray(spec.actions)) {
      for (const act of spec.actions) {
        if (!VALID_ACTIONS.has(act.kind)) {
          warn(`Cảnh ${run.key}: action "${act.kind}" không hỗ trợ.`);
          continue;
        }
        actions.push({
          from: start + toF(act.at ?? 0),
          frames: Math.max(4, toF(act.duration ?? 0.55)),
          kind: act.kind,
          strength: act.strength ?? 1,
        });
      }
    }
    const keyframes = Array.isArray(spec.keyframes)
      ? spec.keyframes
          .map((k) => {
            const np = k.pose && ch.poses[k.pose] ? k.pose : undefined;
            if (k.pose && !np) warn(`Cảnh ${run.key}: keyframe ${spec.id} thiếu tư thế "${k.pose}".`);
            const activePose = np ?? pose;
            const ne = k.expression ? fixExpr(activePose, k.expression, `Cảnh ${run.key} keyframe`) : undefined;
            return {
              frame: start + toF(k.at ?? 0),
              ...(k.x !== undefined ? { x: k.x } : {}),
              ...(k.y !== undefined ? { y: k.y } : {}),
              ...(k.size !== undefined ? { size: k.size } : {}),
              ...(k.rotate !== undefined ? { rotate: k.rotate } : {}),
              ...(k.opacity !== undefined ? { opacity: k.opacity } : {}),
              ...(k.blur !== undefined ? { blur: k.blur } : {}),
              ...(k.facing ? { facing: k.facing } : {}),
              ...(np ? { pose: np } : {}),
              ...(ne ? { expression: ne } : {}),
              ...(k.ease ? { ease: k.ease } : {}),
            };
          })
          .sort((a, b) => a.frame - b.frame)
      : undefined;

    let openAt = spec.hidden ? null : start;
    const exitF = Math.round(0.4 * fps);
    for (const l of run.lines) {
      const ls = toF(l.start);
      if ((l.enter ?? []).includes(spec.id) && openAt === null) openAt = ls;
      if ((l.leave ?? []).includes(spec.id) && openAt !== null) {
        visible.push([openAt, Math.min(end, toF(l.end) + exitF)]);
        openAt = null;
      }
      let changed = false;
      let delay = 0;
      if (l.poses?.[spec.id]) {
        const np = l.poses[spec.id];
        if (ch.poses[np]) {
          pose = np;
          changed = true;
        } else warn(`Dòng ${l.id}: ${spec.id} không có tư thế "${np}".`);
      }
      if (l.character === spec.id && l.emotion) {
        expression = l.emotion;
        changed = true;
      }
      if (l.reactions?.[spec.id]) {
        expression = l.reactions[spec.id];
        delay = Math.round(0.12 * fps);
        changed = true;
      }
      if (changed) {
        expression = fixExpr(pose, expression, `Dòng ${l.id}`);
        states.push({ from: ls + delay, pose, expression });
      }
      if (l.actions?.[spec.id]) {
        const rawAct = typeof l.actions[spec.id] === "string" ? { kind: l.actions[spec.id] } : l.actions[spec.id];
        if (VALID_ACTIONS.has(rawAct.kind)) {
          actions.push({
            from: ls + toF(rawAct.at ?? 0),
            frames: Math.max(4, toF(rawAct.duration ?? 0.55)),
            kind: rawAct.kind,
            strength: rawAct.strength ?? 1,
          });
        } else warn(`Dòng ${l.id}: action "${rawAct.kind}" không hỗ trợ.`);
      }
      if (l.character === spec.id) {
        talking.push(...speechWindows(l));
      }
    }
    if (openAt !== null) visible.push([openAt, end]);
    states.sort((a, b) => a.from - b.from);
    actions.sort((a, b) => a.from - b.from);
    const acting = spec.acting ?? film.actingProfiles?.[spec.id];
    if (acting && !VALID_ACTING.has(acting)) {
      warn(`Cảnh ${run.key}: acting "${acting}" không hỗ trợ cho ${spec.id}.`);
    }
    actors.push({
      id: spec.id,
      x,
      y: spec.y ?? 0.95,
      size: spec.size ?? 0.72,
      facing: spec.facing ?? (x < 0.5 ? "right" : "left"),
      z: spec.z ?? i,
      ...(acting && VALID_ACTING.has(acting) ? { acting } : {}),
      ...(spec.blur !== undefined ? { blur: spec.blur } : {}),
      ...(spec.opacity !== undefined ? { opacity: spec.opacity } : {}),
      ...(spec.parallax !== undefined ? { parallax: spec.parallax } : {}),
      enter: spec.enter ?? (prevActors.has(spec.id) ? "none" : "pop"),
      enterDelay: i * Math.round(0.12 * fps),
      visible,
      states,
      talking,
      ...(keyframes?.length ? { keyframes } : {}),
      ...(actions.length ? { actions } : {}),
    });
  });

  // focus, rung, speedLines, impacts, scene sfx
  const focus = [];
  const shakes = (def.shakes ?? []).map((sh) => ({
    from: start + toF(sh.at ?? 0),
    strength: sh.strength === "strong" ? 2 : Number(sh.strength ?? 1),
  }));
  const speedLines = (def.speedLines ?? []).map((sl) => ({
    from: start + toF(sl.at ?? 0),
    to: start + toF((sl.at ?? 0) + (sl.duration ?? 0.7)),
    style: sl.style === "horizontal" ? "horizontal" : "radial",
    intensity: sl.intensity ?? 1,
    ...(sl.color ? { color: sl.color } : {}),
  }));
  const impacts = (def.impacts ?? []).map((im) => ({
    from: start + toF(im.at ?? 0),
    frames: Math.max(2, Math.min(6, im.frames ?? 3)),
    style: ["flash", "invert-hit", "comic-burst"].includes(im.style) ? im.style : "comic-burst",
  }));
  const sceneSfx = [];
  for (const rawS of def.sfx ?? []) {
    const sObj = typeof rawS === "string" ? { name: rawS } : rawS;
    const src = sfxSrc(sObj.name);
    if (!src) {
      warn(`Cảnh ${run.key}: thiếu tiếng động library/sfx/${sObj.name}.(mp3|wav)`);
      continue;
    }
    sceneSfx.push({
      src,
      at: sObj.at ?? 0,
      volume: sObj.volume ?? 0.8,
      ...(sObj.pan !== undefined ? { pan: Math.max(-1, Math.min(1, Number(sObj.pan))) } : {}),
    });
  }
  let ambience;
  if (def.ambience) {
    const aObj = typeof def.ambience === "string" ? { name: def.ambience } : def.ambience;
    const src = aObj.file ? (fs.existsSync(resolveIn(aObj.file)) ? asset(resolveIn(aObj.file)) : null) : sfxSrc(aObj.name);
    if (!src) {
      warn(`Cảnh ${run.key}: thiếu âm thanh môi trường ${aObj.file ?? aObj.name}`);
    } else {
      ambience = {
        src,
        volume: aObj.volume ?? 0.14,
        ...(aObj.fadeIn !== undefined ? { fadeIn: aObj.fadeIn } : {}),
        ...(aObj.fadeOut !== undefined ? { fadeOut: aObj.fadeOut } : {}),
      };
    }
  }

  for (const l of run.lines) {
    const ls = toF(l.start);
    const le = toF(l.end);
    const speaker = l.character && here.has(l.character) ? l.character : null;
    if (l.character && cast[l.character] && !here.has(l.character)) {
      warn(`Dòng ${l.id}: ${l.character} nói nhưng không có mặt trong cảnh ${run.key} (sẽ không mấp máy miệng).`);
    }
    let target = l.focus === "speaker" ? speaker : l.focus && here.has(l.focus) ? l.focus : null;
    if (l.focus && l.focus !== "speaker" && l.focus !== "none" && !here.has(l.focus)) {
      warn(`Dòng ${l.id}: focus vào "${l.focus}" nhưng nhân vật này không có trong cảnh.`);
    }
    if (target) {
      const zoom = Math.min(1.6, Math.max(1.05, l.zoom ?? 1.15));
      const last = focus[focus.length - 1];
      if (last && last.target === target && last.to >= ls - Math.round(0.6 * fps)) last.to = le;
      else focus.push({ from: ls, to: le, target, zoom });
    }
    if (l.shake) shakes.push({ from: ls, strength: l.shake === "strong" ? 2 : 1 });
    if (l.speedLines) {
      const sl = typeof l.speedLines === "object" ? l.speedLines : { style: l.speedLines === "horizontal" ? "horizontal" : "radial" };
      speedLines.push({
        from: ls + toF(sl.at ?? 0),
        to: sl.duration ? ls + toF((sl.at ?? 0) + sl.duration) : le,
        style: sl.style === "horizontal" ? "horizontal" : "radial",
        intensity: sl.intensity ?? 1,
        ...(sl.color ? { color: sl.color } : {}),
      });
    }
    if (l.impact) {
      const im = typeof l.impact === "object" ? l.impact : { style: typeof l.impact === "string" ? l.impact : "comic-burst" };
      impacts.push({
        from: ls + toF(im.at ?? 0),
        frames: Math.max(2, Math.min(6, im.frames ?? 3)),
        style: ["flash", "invert-hit", "comic-burst"].includes(im.style) ? im.style : "comic-burst",
      });
    }

    const effects = [];
    for (const raw of l.effects ?? []) {
      const e = typeof raw === "string" ? { name: raw } : raw;
      const on = e.on ?? speaker;
      if (!on || !here.has(on)) {
        warn(`Dòng ${l.id}: hiệu ứng "${e.name}" không biết gắn vào ai (thêm "on" hoặc để nhân vật đang nói).`);
        continue;
      }
      const src = effectSrc(e.name);
      if (!src) {
        warn(`Dòng ${l.id}: thiếu hiệu ứng library/effects/${e.name}.png`);
        continue;
      }
      const d = FX[e.name] ?? { anim: "pop", slot: "above", size: 0.2 };
      effects.push({ name: e.name, src, on, anim: e.anim ?? d.anim, slot: e.slot ?? d.slot, size: e.size ?? d.size });
    }
    const sfx = [];
    for (const raw of l.sfx ?? []) {
      const s = typeof raw === "string" ? { name: raw } : raw;
      const src = sfxSrc(s.name);
      if (!src) {
        warn(`Dòng ${l.id}: thiếu tiếng động library/sfx/${s.name}.(mp3|wav)`);
        continue;
      }
      sfx.push({
        src,
        at: s.at ?? 0,
        volume: s.volume ?? 0.8,
        ...(s.pan !== undefined ? { pan: Math.max(-1, Math.min(1, Number(s.pan))) } : {}),
      });
    }
    const measured = speechWindows(l);
    outLines.push({
      id: l.id,
      start: ls,
      end: le,
      speakEnd: Math.min(le, measured.at(-1)[1]),
      text: l.text,
      speaker,
      voiceRole: l.speaker,
      scene: id,
      effects,
      sfx,
    });
  }

  scenes.push({
    id,
    start,
    end,
    ...(def.shot ? { shot: def.shot } : {}),
    ...(def.location ? { location: def.location } : {}),
    background,
    ...(midground ? { midground } : {}),
    ...(foreground ? { foreground } : {}),
    ...(def.foregroundBlur !== undefined ? { foregroundBlur: def.foregroundBlur } : {}),
    ...(def.foregroundOpacity !== undefined ? { foregroundOpacity: def.foregroundOpacity } : {}),
    bgColor: def.bgColor ?? "#2a2140",
    blur: def.blur ?? film.defaults?.blur ?? 3,
    camera: VALID_CAMERAS.has(camera) ? camera : "push-in",
    ...(cameraKeyframes?.length ? { cameraKeyframes } : {}),
    ...(def.safeZone !== undefined ? { safeZone: Boolean(def.safeZone) } : {}),
    ...(def.motionBlur !== undefined ? { motionBlur: def.motionBlur } : {}),
    atmosphere: VALID_ATMO.has(atmosphere) ? atmosphere : "none",
    ...(atmosphereExtra.length ? { atmosphereExtra } : {}),
    ...(lighting !== "none" && VALID_LIGHTING.has(lighting) ? { lighting } : {}),
    vignette: def.vignette ?? film.defaults?.vignette ?? 0.25,
    transition: { type: ttype, frames: tframes },
    actors,
    ...(props.length ? { props } : {}),
    focus,
    shakes,
    ...(speedLines.length ? { speedLines } : {}),
    ...(impacts.length ? { impacts } : {}),
    ...(sceneSfx.length ? { sfx: sceneSfx } : {}),
    ...(ambience ? { ambience } : {}),
  });
  prevActors = here;
});

// Kiem tra quy tac truc 180 do giua 2 shot lien tiep cung dia diem (canh bao nhe, chi bao khi co location)
for (let i = 1; i < scenes.length; i++) {
  const prev = scenes[i - 1];
  const cur = scenes[i];
  if (!prev.location || prev.location !== cur.location) continue;
  if (cur.shot === "establishing" || cur.shot === "insert" || prev.shot === "establishing" || prev.shot === "insert") continue;
  const shared = cur.actors.filter((a) => prev.actors.some((b) => b.id === a.id));
  if (shared.length >= 2) {
    const a1 = shared[0];
    const a2 = shared[1];
    const p1 = prev.actors.find((x) => x.id === a1.id);
    const p2 = prev.actors.find((x) => x.id === a2.id);
    if (p1 && p2 && Math.sign(p1.x - p2.x) !== 0 && Math.sign(a1.x - a2.x) !== 0 && Math.sign(p1.x - p2.x) !== Math.sign(a1.x - a2.x)) {
      warn(`Trục 180°: cảnh "${cur.id}" đảo vị trí trái/phải của ${a1.id} & ${a2.id} so với "${prev.id}" (cùng địa điểm "${cur.location}").`);
    }
  }
}

for (const k of sceneKeys) if (!used.has(k)) warn(`Cảnh "${k}" có trong film.json nhưng không dòng thoại nào dùng.`);

// ------------------------------------------------------------------ nhac, logo, phu de
let music = null;
if (film.music?.file) {
  const p = resolveIn(film.music.file);
  if (fs.existsSync(p)) music = { src: asset(p), volume: film.music.volume ?? 0.18, duck: film.music.duck ?? 0.45 };
  else warn(`Không thấy nhạc nền ${film.music.file}.`);
}
let logo = null;
if (film.logo?.file) {
  const p = resolveIn(film.logo.file);
  if (fs.existsSync(p)) logo = { src: asset(p), corner: film.logo.corner ?? "tr", size: film.logo.size ?? 0.08, opacity: film.logo.opacity ?? 0.9 };
  else warn(`Không thấy logo ${film.logo.file}.`);
}
const cap = typeof film.captions === "string" ? { mode: film.captions } : film.captions ?? {};
const captions = {
  mode: cap.mode === "burn" ? "burn" : "none",
  uppercase: cap.uppercase ?? true,
  color: cap.color ?? "#FFE14D",
  stroke: cap.stroke ?? "#111111",
  size: cap.size ?? 0.058,
};
const titleCard = film.titleCard?.text
  ? { text: film.titleCard.text, subtitle: film.titleCard.subtitle ?? "", frames: Math.round((film.titleCard.seconds ?? 3) * fps) }
  : null;

if (titleCard && outLines.length && outLines[0].start < titleCard.frames) {
  warn(
    `Dòng thoại đầu tiên bắt đầu khi tiêu đề còn đang hiện: thêm "pause_before": ${(titleCard.frames / fps).toFixed(1)} vào dòng đầu trong lines.json rồi build lại SRT.`,
  );
}
const speaking = rawLines.flatMap(speechWindows).sort((a, b) => a[0] - b[0]);
const voiceTracks = sync
  ? sync.tracks.map((t) => {
      const p = resolveIn(t.file);
      if (sha(p) !== t.sha256) throw new Error(`Voice track changed: ${t.file}`);
      return { src: asset(p), volume: 1, speaker: t.speaker };
    })
  : [];
const mouthEnvelopes = sync?.envelopes && typeof sync.envelopes === "object" ? sync.envelopes : undefined;
const mouthVisemes = sync?.visemes && typeof sync.visemes === "object" ? sync.visemes : undefined;
const lipSyncMethod = sync?.method ?? undefined;

const inputs = [...new Set([path.join(FILM_DIR, "film.json"), linesPath, tlPath, ...(sync ? [syncPath] : []), ...manifests, ...copied.keys()])];
const inputHashes = inputs.map((p) => ({ file: path.relative(ROOT, p).split(path.sep).join("/"), sha256: sha(p) }));

const data = {
  id: film.id ?? path.basename(FILM_DIR),
  source: path.relative(ROOT, FILM_DIR).split(path.sep).join("/"),
  title: film.title ?? "",
  width: W,
  height: H,
  fps,
  durationInFrames,
  captions,
  titleCard,
  logo,
  music,
  voiceTracks,
  ...(mouthEnvelopes ? { mouthEnvelopes } : {}),
  ...(mouthVisemes ? { mouthVisemes } : {}),
  ...(lipSyncMethod ? { lipSyncMethod } : {}),
  inputHashes,
  characters,
  scenes,
  lines: outLines,
  speaking,
};

// ------------------------------------------------------------------ bao cao
const mm = Math.floor(durationSec / 60);
const ss = (durationSec % 60).toFixed(1);
console.log(
  `Phim "${data.id}": ${W}x${H} ${fps}fps, ${mm} phút ${ss} giây, ${scenes.length} lượt cảnh, ${outLines.length} dòng thoại, ${Object.keys(characters).length} nhân vật, ${copied.size} file tư liệu.`,
);
if (warnings.length) {
  console.log(`\n${warnings.length} cảnh báo:`);
  for (const w of warnings) console.log("  ! " + w);
}
if (errors.length) {
  console.log(`\n${errors.length} LỖI (phải sửa):`);
  for (const e of errors) console.log("  ✗ " + e);
  process.exit(1);
}
if (flag("strict") && warnings.length) process.exit(1);
fs.writeFileSync(path.join(OUT, "data.tmp"), JSON.stringify(data));
fs.renameSync(path.join(OUT, "data.tmp"), path.join(OUT, "data.json"));
console.log("\nĐã ghi engine/public/film/data.json. Xem thử: npm run dev  |  Ảnh kiểm tra: npm run qa  |  Xuất video: npm run render");
