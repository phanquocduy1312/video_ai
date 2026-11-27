#!/usr/bin/env node
// render.mjs - Xuat video. Dung: npm run render  (ban cuoi)  |  npm run render -- --draft  (ban nhap nhanh)
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { flag, fmt, loadData, remotion, ROOT, opt } from "./_run.mjs";

const data = loadData();
const draft = flag("draft");
if (draft && flag("final")) { console.error("--draft và --final không dùng cùng lúc."); process.exit(2); }
const voiced = data.voiceTracks?.length > 0;
if (flag("final") && !voiced) { console.error("Chưa có giọng đã kiểm tra. Chạy sync_voice.py và prepare-film --voice."); process.exit(1); }
const dir = path.join(ROOT, data.source, "out");
fs.mkdirSync(dir, { recursive: true });
const file = path.join(dir, `${data.id}${draft ? "-nhap" : voiced ? "-final" : "-capcut"}.mp4`);
const temp = file.replace(/\.mp4$/, "-rendering.mp4");
const args = ["render", "Main", temp, "--codec=h264", "--pixel-format=yuv420p", "--audio-codec=aac"];
args.push(...(draft ? ["--scale=0.5", "--crf=28"] : ["--crf=18"]));
console.log(`Xuất "${data.id}" (${fmt(data.durationInFrames, data.fps)}, ${data.width}x${data.height}${draft ? ", bản nháp 50%" : ""})`);
if (opt("concurrency")) args.push(`--concurrency=${opt("concurrency")}`);
if (opt("browser")) args.push(`--browser-executable=${opt("browser")}`);
const code = remotion(args);
if (code === 0 && !flag("dry-run")) {
  const probe=spawnSync("ffprobe",["-v","error","-show_streams","-show_format","-of","json",temp],{encoding:"utf8"});
  if(probe.status!==0){console.error("Render xong nhưng chưa kiểm tra được ffprobe.");process.exit(1);}
  const info=JSON.parse(probe.stdout); const video=info.streams.find(s=>s.codec_type==="video");
  const target=data.durationInFrames/data.fps; const scale=draft?.5:1;
  const [num,den]=String(video?.avg_frame_rate??"0/1").split("/").map(Number);
  if(!video||video.width!==Math.round(data.width*scale)||video.height!==Math.round(data.height*scale)||Math.abs(num/den-data.fps)>.01||Math.abs(Number(info.format.duration)-target)>.15||(voiced&&!info.streams.some(s=>s.codec_type==="audio"))){console.error("Video không đạt kiểm tra kích thước/FPS/thời lượng/âm thanh.");process.exit(1);}
  fs.renameSync(temp,file);
  fs.writeFileSync(file+".probe.json",probe.stdout);
  console.log(`\nXong, đã kiểm tra ffprobe: ${path.relative(ROOT,file)}`);
}
process.exit(code);
