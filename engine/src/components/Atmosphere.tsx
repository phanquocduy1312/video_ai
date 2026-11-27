import { AbsoluteFill, random } from "remotion";
import type { Atmosphere as Kind } from "../types";

type Props = { kind: Kind; layer: "back" | "front"; f: number; W: number; H: number; fps: number; seed: string };

// Khong khi & hat moi truong dien anh xac dinh theo frame (khong dung Math.random).
export const Atmosphere: React.FC<Props> = ({ kind, layer, f, W, H, fps, seed }) => {
  if (kind === "none") return null;
  const t = f / fps;
  const r = (k: string) => random(`${seed}-${kind}-${layer}-${k}`);
  const items: React.ReactNode[] = [];

  if (kind === "bokeh" && layer === "back") {
    for (let i = 0; i < 26; i++) {
      const size = H * (0.03 + r(`s${i}`) * 0.07);
      const x = (r(`x${i}`) * 1.2 - 0.1) * W + Math.sin(t * 0.3 + i) * W * 0.01;
      const y = r(`y${i}`) * 0.75 * H - ((t * H * 0.006 * (0.5 + r(`v${i}`))) % (H * 0.2));
      const hue = [330, 45, 200, 280][i % 4];
      items.push(
        <div
          key={i}
          style={{
            position: "absolute",
            left: x,
            top: y,
            width: size,
            height: size,
            borderRadius: "50%",
            background: `hsla(${hue}, 90%, 80%, ${0.18 + 0.2 * r(`a${i}`) + 0.08 * Math.sin(t * 1.5 + i)})`,
            filter: "blur(2px)",
          }}
        />,
      );
    }
  }
  if (kind === "petals" && layer === "front") {
    for (let i = 0; i < 22; i++) {
      const speed = 0.05 + r(`v${i}`) * 0.06;
      const p = (r(`o${i}`) + t * speed) % 1;
      const x = r(`x${i}`) * W + Math.sin(t * 1.2 + i) * W * 0.03 - p * W * 0.1;
      const y = p * H * 1.15 - H * 0.08;
      const s = H * (0.012 + r(`s${i}`) * 0.014);
      items.push(
        <div
          key={i}
          style={{
            position: "absolute",
            left: x,
            top: y,
            width: s * 1.6,
            height: s,
            borderRadius: "70% 0 70% 0",
            background: "rgba(255, 170, 200, 0.85)",
            transform: `rotate(${t * 90 * (r(`d${i}`) - 0.5) * 2 + i * 40}deg)`,
          }}
        />,
      );
    }
  }
  if (kind === "dust") {
    const count = layer === "back" ? 18 : 14;
    for (let i = 0; i < count; i++) {
      const speed = 0.015 + r(`v${i}`) * 0.025;
      const p = (r(`o${i}`) + t * speed) % 1;
      const x = ((r(`x${i}`) + p * 0.14) % 1.05) * W + Math.sin(t * 0.9 + i) * W * 0.012;
      const y = (1 - ((r(`y${i}`) + p * 0.35) % 1)) * H;
      const s = H * (layer === "front" ? 0.004 + r(`s${i}`) * 0.006 : 0.003 + r(`s${i}`) * 0.004);
      const a = (0.28 + 0.35 * Math.sin(t * 1.8 + i * 2.1)) * (layer === "front" ? 0.9 : 0.65);
      items.push(
        <div
          key={i}
          style={{
            position: "absolute",
            left: x,
            top: y,
            width: s,
            height: s,
            borderRadius: "50%",
            background: "rgba(255, 244, 205, 0.92)",
            boxShadow: "0 0 8px rgba(255, 232, 170, 0.7)",
            opacity: Math.max(0.08, a),
            filter: layer === "front" ? "blur(0.6px)" : undefined,
          }}
        />,
      );
    }
  }
  if (kind === "wind" && layer === "front") {
    for (let i = 0; i < 12; i++) {
      const p = (r(`o${i}`) + t * (0.45 + r(`v${i}`) * 0.35)) % 1.25;
      const x = (p - 0.25) * W * 1.2;
      const y = r(`y${i}`) * H * 0.9 + Math.sin(t * 2 + i) * H * 0.015;
      const len = W * (0.12 + r(`l${i}`) * 0.16);
      items.push(
        <div
          key={i}
          style={{
            position: "absolute",
            left: x,
            top: y,
            width: len,
            height: 2,
            borderRadius: 99,
            background: "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.48) 55%, rgba(255,255,255,0) 100%)",
            transform: "rotate(-4deg)",
          }}
        />,
      );
    }
  }
  if (kind === "hearts" && layer === "front") {
    for (let i = 0; i < 14; i++) {
      const p = (r(`o${i}`) + t * (0.06 + r(`v${i}`) * 0.05)) % 1;
      const x = r(`x${i}`) * W + Math.sin(t * 1.6 + i) * W * 0.025;
      const y = (1 - p) * H * 1.05;
      const s = H * (0.014 + r(`s${i}`) * 0.014);
      const op = Math.sin(p * Math.PI) * 0.78;
      items.push(
        <svg
          key={i}
          width={s}
          height={s}
          viewBox="0 0 24 24"
          style={{ position: "absolute", left: x, top: y, opacity: op, transform: `rotate(${Math.sin(t + i) * 14}deg)` }}
        >
          <path
            d="M12 21s-6.7-4.35-9.2-8.2C.9 9.8 2.4 5.5 6.3 4.8c2.1-.4 4.1.6 5.7 2.4 1.6-1.8 3.6-2.8 5.7-2.4 3.9.7 5.4 5 3.5 8-2.5 3.85-9.2 8.2-9.2 8.2z"
            fill="rgba(255, 130, 175, 0.9)"
          />
        </svg>,
      );
    }
  }
  if (kind === "rain" && layer === "front") {
    for (let i = 0; i < 70; i++) {
      const p = (r(`o${i}`) + t * (1.1 + r(`v${i}`) * 0.6)) % 1;
      const x = r(`x${i}`) * W * 1.2 - p * W * 0.12;
      const y = p * H * 1.2 - H * 0.1;
      items.push(
        <div
          key={i}
          style={{
            position: "absolute",
            left: x,
            top: y,
            width: 2,
            height: H * 0.06,
            background: "rgba(200, 220, 255, 0.45)",
            transform: "rotate(12deg)",
          }}
        />,
      );
    }
  }
  if (kind === "snow" && layer === "front") {
    for (let i = 0; i < 50; i++) {
      const p = (r(`o${i}`) + t * (0.04 + r(`v${i}`) * 0.05)) % 1;
      const x = r(`x${i}`) * W + Math.sin(t + i) * W * 0.015;
      const s = H * (0.004 + r(`s${i}`) * 0.007);
      items.push(
        <div
          key={i}
          style={{
            position: "absolute",
            left: x,
            top: p * H * 1.1 - H * 0.05,
            width: s,
            height: s,
            borderRadius: "50%",
            background: "rgba(255,255,255,0.9)",
          }}
        />,
      );
    }
  }
  if (kind === "sparkle" && layer === "front") {
    for (let i = 0; i < 18; i++) {
      const tw = Math.max(0, Math.sin(t * (2 + r(`v${i}`) * 2) + i * 1.7));
      const s = H * (0.015 + r(`s${i}`) * 0.025) * tw;
      items.push(
        <div
          key={i}
          style={{
            position: "absolute",
            left: r(`x${i}`) * W,
            top: r(`y${i}`) * H * 0.8,
            width: s,
            height: s,
            background: "rgba(255, 250, 210, 0.95)",
            clipPath: "polygon(50% 0, 60% 40%, 100% 50%, 60% 60%, 50% 100%, 40% 60%, 0 50%, 40% 40%)",
          }}
        />,
      );
    }
  }
  if ((kind === "aura-cold" || kind === "aura-warm" || kind === "aura-dark") && layer === "back") {
    const pulse = 0.72 + 0.28 * Math.sin(t * 2.4);
    const palette =
      kind === "aura-cold"
        ? ["rgba(30, 50, 120, 0.55)", "rgba(85, 145, 240, 0.25)"]
        : kind === "aura-warm"
          ? ["rgba(255, 145, 175, 0.42)", "rgba(255, 210, 140, 0.22)"]
          : ["rgba(24, 8, 42, 0.72)", "rgba(85, 20, 110, 0.34)"];
    items.push(
      <AbsoluteFill
        key="aura-bg"
        style={{
          background: `radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 24%, ${palette[1]} 65%, ${palette[0]} 100%)`,
          opacity: pulse,
        }}
      />,
    );
    // Cac luong khi cam xuc bay len cham rai o vien khung
    for (let i = 0; i < 10; i++) {
      const p = (r(`ao${i}`) + t * (0.18 + r(`av${i}`) * 0.14)) % 1;
      const x = r(`ax${i}`) * W;
      const y = (1 - p) * H;
      const w = W * (0.04 + r(`aw${i}`) * 0.06);
      const h = H * (0.18 + r(`ah${i}`) * 0.22);
      items.push(
        <div
          key={`w${i}`}
          style={{
            position: "absolute",
            left: x,
            top: y,
            width: w,
            height: h,
            borderRadius: "50%",
            background: palette[0],
            filter: "blur(24px)",
            opacity: Math.sin(p * Math.PI) * 0.45,
          }}
        />,
      );
    }
  }
  if (kind === "dark" && layer === "front") {
    const flick = 0.06 * Math.max(0, Math.sin(t * Math.PI * 1.5)) * (r(`f${Math.floor(t * 2)}`) > 0.6 ? 1 : 0);
    items.push(
      <AbsoluteFill
        key="d"
        style={{
          background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 30%, rgba(5,0,20,0.75) 100%)",
          opacity: 0.85 + flick,
        }}
      />,
    );
  }
  return <AbsoluteFill style={{ pointerEvents: "none" }}>{items}</AbsoluteFill>;
};
