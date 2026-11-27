import { AbsoluteFill, Img, interpolate, staticFile } from "remotion";
import { CAPTION_FONT } from "../fonts";
import type { FilmData } from "../types";

export const TitleCard: React.FC<{ data: FilmData; f: number; W: number; H: number; fps: number }> = ({ data, f, W, H, fps }) => {
  const tc = data.titleCard;
  if (!tc || f >= tc.frames) return null;
  const inF = Math.min(Math.round(fps * 0.5), Math.max(1, Math.floor(tc.frames / 3)));
  const o = Math.min(1, f / inF, (tc.frames - f) / inF);
  const s = interpolate(f, [0, inF], [0.85, 1], { extrapolateRight: "clamp" });
  const fs = Math.min(H * 0.085, W * 0.11);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: o, background: "rgba(20, 8, 40, 0.35)" }}>
      <div style={{ transform: `scale(${s})`, textAlign: "center", fontFamily: `'${CAPTION_FONT}', sans-serif`, fontWeight: 800 }}>
        <div style={{ fontSize: fs, color: "#fff", WebkitTextStroke: `${fs * 0.1}px #c2185b`, paintOrder: "stroke fill", textShadow: "0 0 30px rgba(255,120,180,0.8)" }}>
          {tc.text}
        </div>
        {tc.subtitle ? (
          <div style={{ marginTop: fs * 0.2, fontSize: fs * 0.45, color: "#ffe14d", WebkitTextStroke: `${fs * 0.05}px #000`, paintOrder: "stroke fill" }}>
            {tc.subtitle}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

export const Logo: React.FC<{ data: FilmData; W: number; H: number }> = ({ data, H }) => {
  const l = data.logo;
  if (!l) return null;
  const pad = H * 0.03;
  const pos: React.CSSProperties = {
    position: "absolute",
    height: H * l.size,
    opacity: l.opacity,
    ...(l.corner.includes("t") ? { top: pad } : { bottom: pad }),
    ...(l.corner.includes("l") ? { left: pad } : { right: pad }),
  };
  return <Img src={staticFile(l.src)} style={pos} />;
};
