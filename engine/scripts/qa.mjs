#!/usr/bin/env node
// qa.mjs - Xuat anh kiem tra o cac khoanh khac quan trong (vao/giua/cuoi canh, hieu ung, zoom, rung, impact, prop/keyframe)
// vao films/<phim>/qa/ kem frames.txt mo ta tung anh. Dung: npm run qa [-- --max 40 --full]
import fs from "node:fs";
import path from "node:path";
import { flag, fmt, loadData, opt, remotion, ROOT } from "./_run.mjs";

const data = loadData();
const fps = data.fps;
const max = Number(opt("max", 36));
const picks = new Map();
const add = (f, why) => {
  f = Math.max(0, Math.min(data.durationInFrames - 1, Math.round(f)));
  if (!picks.has(f)) picks.set(f, why);
};
for (const s of data.scenes) {
  add(s.start + Math.max(s.transition.frames, Math.round(fps * 0.45)), `vào cảnh ${s.id}${s.shot ? ` (${s.shot})` : ""}`);
  add((s.start + s.end) / 2, `giữa cảnh ${s.id}`);
  add(s.end - Math.round(fps * 0.2), `cuối cảnh ${s.id}`);
  // Chup truoc, trong va sau impact/hanh dong quan trong (QA Film Kit 3.0)
  for (const im of s.impacts ?? []) {
    add(Math.max(s.start, im.from - Math.round(fps * 0.15)), `trước va chạm/impact (${s.id})`);
    add(im.from + Math.floor(im.frames / 2), `trong va chạm/impact (${s.id})`);
    add(Math.min(s.end - 1, im.from + im.frames + Math.round(fps * 0.25)), `sau va chạm/impact (${s.id})`);
  }
  for (const a of s.actors ?? []) {
    for (const act of a.actions ?? []) {
      if (["stumble", "bump", "hand-over", "pick-up", "place", "jump"].includes(act.kind)) {
        add(Math.max(s.start, act.from - 3), `trước hành động ${act.kind} ${a.id} (${s.id})`);
        add(act.from + Math.floor(act.frames * 0.45), `trong hành động ${act.kind} ${a.id} (${s.id})`);
        add(Math.min(s.end - 1, act.from + act.frames), `sau hành động ${act.kind} ${a.id} (${s.id})`);
      }
    }
  }
  for (const p of s.props ?? []) {
    if (p.keyframes.length >= 2) {
      const mid = Math.round((p.keyframes[0].frame + p.keyframes.at(-1).frame) / 2);
      add(mid, `đạo cụ ${p.id} (${s.id})`);
    }
  }
}
for (const l of data.lines) {
  const tags = [];
  if (l.effects.length) tags.push("hiệu ứng " + l.effects.map((e) => e.name).join(", "));
  if (data.scenes.some((s) => s.focus.some((w) => w.from === l.start))) tags.push("zoom");
  if (data.scenes.some((s) => s.shakes.some((w) => w.from === l.start))) tags.push("rung");
  if (tags.length) add(l.start + fps * 0.45, `dòng ${l.id}: ${tags.join(" + ")}`);
}
add(data.durationInFrames - 1, "khung cuối");
let frames = [...picks.keys()].sort((a, b) => a - b);
if (frames.length > max) {
  const step = frames.length / max;
  frames = Array.from({ length: max }, (_, i) => frames[Math.floor(i * step)]);
}

const out = path.join(ROOT, data.source, "qa");
if (!flag("dry-run")) {
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
}
const lineAt = (f) => data.lines.find((l) => f >= l.start && f < l.end);
const desc = frames.map((f) => {
  const l = lineAt(f);
  return `frame ${f}  [${fmt(f, fps)}]  ${picks.get(f)}${l ? `  | "${l.text}"` : ""}`;
});
if (!flag("dry-run")) fs.writeFileSync(path.join(out, "frames.txt"), desc.join("\n") + "\n");
const args = ["render", "Main", out, `--frames=${frames.join(",")}`, "--sequence", "--image-format=jpeg", "--image-sequence-pattern=frame-[frame].[ext]"];
if (!flag("full")) args.push("--scale=0.5");
if (opt("browser")) args.push(`--browser-executable=${opt("browser")}`);
if (opt("concurrency")) args.push(`--concurrency=${opt("concurrency")}`);
const code = remotion(args);
if (code === 0 && !flag("dry-run")) {
  console.log(`\nĐã xuất ${frames.length} ảnh vào ${path.relative(ROOT, out)}/ (tên file chứa số frame, mô tả trong frames.txt). Hãy mở xem từng ảnh.`);
}
process.exit(code);
