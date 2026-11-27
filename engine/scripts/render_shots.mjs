#!/usr/bin/env node
// render_shots.mjs - Render tang truong (incremental per-shot cache) roi ghep bang FFmpeg.
// Neu chi sua 1 shot va khong anh huong chuyen canh chong nhau (fade/slide), chi render lai dung nhom shot do.
// Dung: npm run render-shots -- [--final] [--audio films/<id>/audio/final-mix.wav] [--concurrency 2] [--browser /usr/bin/google-chrome]
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { flag, fmt, loadData, opt, remotion, ROOT } from "./_run.mjs";

const data = loadData();
const draft = flag("draft");
const voiced = data.voiceTracks?.length > 0;
if (flag("final") && !voiced) {
  console.error("Chưa có giọng đã kiểm tra. Chạy sync_voice.py và prepare-film --voice.");
  process.exit(1);
}

const filmDir = path.join(ROOT, data.source);
const cacheDir = path.join(filmDir, "cache", "shots");
const outDir = path.join(filmDir, "out");
fs.mkdirSync(cacheDir, { recursive: true });
fs.mkdirSync(outDir, { recursive: true });

// Gom cac canh lien tiep co chuyen canh overlap (fade/slide) vao chung 1 segment de khong bao gio hong crossfade!
const groups = [];
for (const sc of data.scenes) {
  const hasOverlap = sc.transition.type === "fade" || sc.transition.type === "slide" || sc.transition.type === "dip-black" || sc.transition.type === "flash-white";
  if (groups.length > 0 && hasOverlap && sc.transition.frames > 0) {
    groups[groups.length - 1].scenes.push(sc);
  } else {
    groups.push({ scenes: [sc] });
  }
}

const segs = groups.map((g, gi) => {
  const start = gi === 0 ? 0 : g.scenes[0].start;
  const end = gi === groups.length - 1 ? data.durationInFrames - 1 : g.scenes[g.scenes.length - 1].end - 1;
  const ids = g.scenes.map((s) => s.id);
  const segLines = data.lines.filter((l) => l.start <= end && l.end >= start);
  const payload = JSON.stringify({
    width: data.width,
    height: data.height,
    fps: data.fps,
    draft,
    captions: data.captions,
    titleCard: data.titleCard,
    logo: data.logo,
    start,
    end,
    scenes: g.scenes,
    lines: segLines,
    mouthEnvelopes: data.mouthEnvelopes ? Object.fromEntries(Object.entries(data.mouthEnvelopes).map(([k, v]) => [k, v.slice(start, end + 1)])) : undefined,
    mouthVisemes: data.mouthVisemes ? Object.fromEntries(Object.entries(data.mouthVisemes).map(([k, v]) => [k, v.slice(start, end + 1)])) : undefined,
    inputHashes: data.inputHashes,
  });
  const hash = createHash("sha256").update(payload).digest("hex").slice(0, 12);
  const label = ids.length === 1 ? ids[0] : `${ids[0]}__to__${ids[ids.length - 1]}`;
  const file = path.join(cacheDir, `seg-${String(gi + 1).padStart(2, "0")}-${label}-${hash}${draft ? "-draft" : ""}.mp4`);
  return { index: gi + 1, ids, start, end, hash, file };
});

console.log(`Render theo shot "${data.id}": ${data.scenes.length} cảnh -> ${segs.length} phân đoạn ghép an toàn (${fmt(data.durationInFrames, data.fps)}).`);

const audioArg = opt("audio");
const externalAudio = audioArg ? path.resolve(ROOT, audioArg) : null;
if (externalAudio && !fs.existsSync(externalAudio)) {
  console.error(`Không thấy file audio master: ${externalAudio}`);
  process.exit(1);
}

const fromIdx = opt("from") ? Number(opt("from")) : 1;
const toIdx = opt("to") ? Number(opt("to")) : segs.length;
const targetSegs = segs.filter((s) => s.index >= fromIdx && s.index <= toIdx);

let rendered = 0;
let cached = 0;
for (const seg of targetSegs) {
  if (fs.existsSync(seg.file) && !flag("force")) {
    console.log(`  [CACHE] Phân đoạn ${seg.index}/${segs.length} (${seg.ids.join(", ")}) [${seg.start}-${seg.end}] -> tái sử dụng ${path.basename(seg.file)}`);
    cached += 1;
    continue;
  }
  console.log(`  [RENDER] Phân đoạn ${seg.index}/${segs.length} (${seg.ids.join(", ")}) [${seg.start}-${seg.end}]...`);
  const tmp = seg.file.replace(/\.mp4$/, ".rendering.mp4");
  const args = [
    "render",
    "Main",
    tmp,
    `--frames=${seg.start}-${seg.end}`,
    "--codec=h264",
    "--pixel-format=yuv420p",
    ...(externalAudio ? ["--muted"] : ["--audio-codec=aac"]),
    ...(draft ? ["--scale=0.5", "--crf=28"] : ["--crf=18"]),
  ];
  if (opt("concurrency")) args.push(`--concurrency=${opt("concurrency")}`);
  if (opt("browser")) args.push(`--browser-executable=${opt("browser")}`);
  const code = remotion(args);
  if (code !== 0) process.exit(code);
  if (!flag("dry-run")) fs.renameSync(tmp, seg.file);
  rendered += 1;
}

if (flag("no-concat")) {
  console.log(`Xong shard [${fromIdx}-${toIdx}]: ${rendered} render mới, ${cached} cache.`);
  process.exit(0);
}

const outFile = path.join(outDir, `${data.id}${draft ? "-nhap" : voiced ? "-final" : "-capcut"}.mp4`);
const listFile = path.join(cacheDir, "concat.txt");
if (flag("dry-run")) {
  console.log(`DRY-RUN xong: ${rendered} phân đoạn cần render, ${cached} dùng cache -> ${path.relative(ROOT, outFile)}`);
  process.exit(0);
}

fs.writeFileSync(listFile, segs.map((s) => `file '${s.file.replace(/'/g, "'\\''")}'`).join("\n") + "\n", "utf8");
const tmpOut = outFile.replace(/\.mp4$/, "-concat.mp4");
const ffArgs = ["-hide_banner", "-y", "-f", "concat", "-safe", "0", "-i", listFile];
if (externalAudio) {
  ffArgs.push("-i", externalAudio, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", "-movflags", "+faststart", tmpOut);
} else {
  ffArgs.push("-c", "copy", "-movflags", "+faststart", tmpOut);
}
const r = spawnSync("ffmpeg", ffArgs, { stdio: "inherit" });
if (r.status !== 0) {
  console.error("Ghép FFmpeg thất bại.");
  process.exit(r.status ?? 1);
}

const probe = spawnSync("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", tmpOut], { encoding: "utf8" });
if (probe.status !== 0) {
  console.error("Không kiểm tra được ffprobe sau khi ghép.");
  process.exit(1);
}
const info = JSON.parse(probe.stdout);
const video = info.streams.find((s) => s.codec_type === "video");
const target = data.durationInFrames / data.fps;
const scale = draft ? 0.5 : 1;
const [num, den] = String(video?.avg_frame_rate ?? "0/1").split("/").map(Number);
if (
  !video ||
  video.width !== Math.round(data.width * scale) ||
  video.height !== Math.round(data.height * scale) ||
  Math.abs(num / den - data.fps) > 0.05 ||
  Math.abs(Number(info.format.duration) - target) > 0.2 ||
  ((voiced || externalAudio) && !info.streams.some((s) => s.codec_type === "audio"))
) {
  console.error("Video sau ghép không đạt kiểm tra kích thước/FPS/thời lượng/âm thanh.");
  process.exit(1);
}
fs.renameSync(tmpOut, outFile);
fs.writeFileSync(outFile + ".probe.json", probe.stdout);
console.log(`\nXong render-shots (${rendered} render mới, ${cached} tái sử dụng cache): ${path.relative(ROOT, outFile)}`);

