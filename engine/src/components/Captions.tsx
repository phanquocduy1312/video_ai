import { AbsoluteFill, interpolate } from "remotion";
import { CAPTION_FONT } from "../fonts";
import { lineAt } from "../logic";
import type { FilmData } from "../types";

// Phu de in thang vao video (chi khi film.json dat "captions": "burn").
export const Captions: React.FC<{ data: FilmData; f: number; W: number; H: number }> = ({ data, f, W, H }) => {
  const line = lineAt(data.lines, f);
  if (!line) return null;
  const c = data.captions;
  const t = f - line.start;
  const s = interpolate(t, [0, 4, 7], [0.9, 1.04, 1], { extrapolateRight: "clamp" });
  const fs = Math.min(H * c.size, W * 0.074);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: H * (H > W ? 0.17 : 0.06), pointerEvents: "none" }}>
      <div
        style={{
          maxWidth: W * 0.84,
          textAlign: "center",
          fontFamily: `'${CAPTION_FONT}', sans-serif`,
          fontWeight: 800,
          fontSize: fs,
          lineHeight: 1.25,
          color: c.color,
          WebkitTextStroke: `${Math.max(2, fs * 0.12)}px ${c.stroke}`,
          paintOrder: "stroke fill",
          textShadow: `0 ${fs * 0.06}px ${fs * 0.12}px rgba(0,0,0,0.45)`,
          textTransform: c.uppercase ? "uppercase" : "none",
          transform: `scale(${s})`,
        }}
      >
        {line.text}
      </div>
    </AbsoluteFill>
  );
};
