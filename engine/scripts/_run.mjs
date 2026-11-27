// Tien ich chung cho qa.mjs va render.mjs
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ENGINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const ROOT = path.resolve(ENGINE, "..");
export const argv = process.argv.slice(2);
export const flag = (n) => argv.includes(`--${n}`);
export const opt = (n, d = null) => {
  const i = argv.indexOf(`--${n}`);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : d;
};

export const loadData = () => {
  const p = path.join(ENGINE, "public", "film", "data.json");
  if (!fs.existsSync(p)) {
    console.error("Chưa có dữ liệu phim. Chạy trước: npm run prepare-film -- --film <tên-phim>");
    process.exit(1);
  }
  const data = JSON.parse(fs.readFileSync(p, "utf8"));
  for (const h of data.inputHashes ?? []) {
    const src = path.join(ROOT,h.file);
    if (!fs.existsSync(src) || createHash("sha256").update(fs.readFileSync(src)).digest("hex") !== h.sha256) {
      console.error(`Dữ liệu đã thay đổi: ${h.file}. Chạy prepare-film lại.`); process.exit(1);
    }
  }
  return data;
};

export const remotion = (args) => {
  const cmd = process.platform === "win32" ? "npx.cmd" : "npx";
  console.log(`> npx remotion ${args.join(" ")}`);
  if (flag("dry-run")) return 0;
  const bin = path.join(ENGINE,"node_modules","remotion");
  if (!fs.existsSync(path.join(bin,"package.json"))) { console.error("Chưa cài Remotion. Chạy npm ci trong engine/."); return 1; }
  const r = spawnSync(cmd, ["--no-install", "remotion", ...args], { cwd: ENGINE, stdio: "inherit", shell: process.platform === "win32" });
  return r.status ?? 1;
};

export const fmt = (frames, fps) => {
  const s = frames / fps;
  return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
};
