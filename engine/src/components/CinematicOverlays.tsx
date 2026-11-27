import { AbsoluteFill, Img, random, staticFile } from "remotion";
import { actorAnchorWorld, clamp, evaluateProp } from "../logic";
import type { ActorData, CharacterAsset, ImpactWindow, LightingPreset, PropData, SpeedLinesWindow } from "../types";

export const PropLayer: React.FC<{
  propsList: PropData[];
  actors?: ActorData[];
  characters?: Record<string, CharacterAsset>;
  sceneEnd?: number;
  fps?: number;
  f: number;
  W: number;
  H: number;
  parallaxOffset: { x: number; y: number };
}> = ({ propsList, actors = [], characters = {}, sceneEnd = 0, fps = 30, f, W, H, parallaxOffset }) => {
  return (
    <>
      {propsList.map((p) => {
        let attachedWorld = null;
        if (p.attachTo) {
          const targetActor = actors.find((a) => a.id === p.attachTo?.actor);
          const ch = targetActor ? characters[targetActor.id] : undefined;
          if (targetActor && ch) {
            attachedWorld = actorAnchorWorld(targetActor, ch, f, fps, sceneEnd, W, H, p.attachTo.anchor);
          }
        }
        const ev = evaluateProp(p, f, attachedWorld, W, H);
        if (!ev || ev.opacity <= 0.001) return null;
        const px = parallaxOffset.x * ((p.parallax ?? 1) - 1);
        const py = parallaxOffset.y * ((p.parallax ?? 1) - 1);
        const mBlur = p.motionBlur && ev.vel > 0.01 ? clamp((ev.vel - 0.01) * 110, 0, 3.2) : 0;
        const totalBlur = ev.blur + mBlur;
        const h = ev.size * H;
        return (
          <Img
            key={p.id}
            src={staticFile(p.src)}
            style={{
              position: "absolute",
              left: ev.x * W + px,
              top: ev.y * H + py,
              height: h,
              opacity: ev.opacity,
              zIndex: p.z,
              filter: totalBlur > 0.1 ? `blur(${totalBlur.toFixed(2)}px)` : undefined,
              transform: `translate(-50%, -50%) rotate(${ev.rotate}deg) scale(${ev.scaleX}, ${ev.scaleY})`,
              pointerEvents: "none",
            }}
          />
        );
      })}
    </>
  );
};

export const LightingOverlay: React.FC<{ preset?: LightingPreset; f: number; fps: number }> = ({ preset, f, fps }) => {
  if (!preset || preset === "none") return null;
  const sec = f / fps;
  const breathe = 0.92 + 0.08 * Math.sin(sec * 1.1);

  if (preset === "morning-sun") {
    return (
      <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen", opacity: 0.42 * breathe }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(125deg, rgba(255,244,205,0.55) 0%, rgba(255,228,175,0.18) 38%, rgba(255,255,255,0) 68%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: "52%",
            top: "-18%",
            width: "58%",
            height: "140%",
            background:
              "linear-gradient(118deg, rgba(255,250,220,0) 20%, rgba(255,246,200,0.28) 46%, rgba(255,250,220,0) 72%)",
            transform: `translateX(${Math.sin(sec * 0.4) * 14}px)`,
          }}
        />
      </AbsoluteFill>
    );
  }
  if (preset === "golden-hour") {
    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          mixBlendMode: "screen",
          opacity: 0.38 * breathe,
          background:
            "radial-gradient(circle at 82% 24%, rgba(255,190,115,0.6) 0%, rgba(255,150,110,0.18) 45%, rgba(0,0,0,0) 78%)",
        }}
      />
    );
  }
  if (preset === "night-city") {
    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          mixBlendMode: "screen",
          opacity: 0.34,
          background:
            "linear-gradient(180deg, rgba(70,110,255,0.22) 0%, rgba(190,95,220,0.12) 55%, rgba(255,175,110,0.18) 100%)",
        }}
      />
    );
  }
  if (preset === "cold-office") {
    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          mixBlendMode: "soft-light",
          opacity: 0.45,
          background: "linear-gradient(160deg, rgba(160,210,255,0.45) 0%, rgba(20,35,70,0.35) 100%)",
        }}
      />
    );
  }
  if (preset === "dramatic-rim") {
    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "radial-gradient(ellipse at 50% 42%, rgba(255,255,255,0.06) 0%, rgba(15,10,35,0.38) 82%, rgba(8,4,22,0.68) 100%)",
        }}
      />
    );
  }
  if (preset === "spotlight") {
    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "radial-gradient(circle at 50% 38%, rgba(255,248,225,0.16) 0%, rgba(0,0,0,0) 36%, rgba(10,6,20,0.62) 85%)",
        }}
      />
    );
  }
  return null;
};

export const SpeedLinesOverlay: React.FC<{ win: SpeedLinesWindow | null; f: number; W: number; H: number }> = ({
  win,
  f,
  W,
  H,
}) => {
  if (!win) return null;
  const step = Math.floor(f / 2); // nhip 15fps kieu anime (muot ma khong nhap nhay gay kho chiu)
  const color = win.color ?? "rgba(255, 255, 255, 0.85)";
  const lines: React.ReactNode[] = [];
  const fade = clamp(Math.min((f - win.from + 1) / 3, (win.to - f) / 4));

  if (win.style === "radial") {
    const count = Math.round(34 * win.intensity);
    const rOuter = Math.hypot(W, H) * 0.62;
    const cx = W / 2;
    const cy = H / 2;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (random(`sl-a-${step}-${i}`) - 0.5) * 0.08;
      const rInner = Math.min(W, H) * (0.28 + random(`sl-r-${step}-${i}`) * 0.14);
      const thick = 2 + random(`sl-w-${step}-${i}`) * 5 * win.intensity;
      const x1 = cx + Math.cos(ang) * rInner;
      const y1 = cy + Math.sin(ang) * rInner;
      const x2 = cx + Math.cos(ang) * rOuter;
      const y2 = cy + Math.sin(ang) * rOuter;
      lines.push(
        <line
          key={i}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke={color}
          strokeWidth={thick}
          strokeLinecap="round"
          opacity={0.45 + random(`sl-o-${step}-${i}`) * 0.45}
        />,
      );
    }
  } else {
    const count = Math.round(22 * win.intensity);
    for (let i = 0; i < count; i++) {
      const y = random(`hl-y-${i}`) * H;
      const xStart = ((random(`hl-x-${i}`) + step * 0.17) % 1.2 - 0.2) * W;
      const len = W * (0.22 + random(`hl-l-${i}`) * 0.35);
      const thick = 1.5 + random(`hl-w-${i}`) * 3.5;
      lines.push(
        <line
          key={i}
          x1={xStart}
          y1={y}
          x2={xStart + len}
          y2={y}
          stroke={color}
          strokeWidth={thick}
          strokeLinecap="round"
          opacity={0.35 + random(`hl-o-${step}-${i}`) * 0.4}
        />,
      );
    }
  }

  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: fade }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        {lines}
      </svg>
    </AbsoluteFill>
  );
};

export const ImpactOverlay: React.FC<{
  impact: { style: ImpactWindow["style"]; progress: number } | null;
  W: number;
  H: number;
}> = ({ impact, W, H }) => {
  if (!impact) return null;
  const o = 1 - impact.progress;
  if (impact.style === "flash") {
    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background: "radial-gradient(circle at 50% 48%, rgba(255,255,255,0.95) 0%, rgba(255,240,210,0.55) 70%, rgba(255,255,255,0.15) 100%)",
          opacity: o * 0.85,
        }}
      />
    );
  }
  if (impact.style === "invert-hit") {
    return (
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          backdropFilter: impact.progress < 0.5 ? "contrast(2.1) saturate(0.2)" : "contrast(1.3)",
          background: impact.progress < 0.5 ? "rgba(255,255,255,0.28)" : "rgba(255,255,255,0.08)",
          opacity: o,
        }}
      />
    );
  }
  // comic-burst: anh sang bung va cham anime tinh te (khong che mat nhan vat bang vien den tho)
  const cx = W * 0.52;
  const cy = H * 0.48;
  const rays: React.ReactNode[] = [];
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.15;
    const r0 = Math.min(W, H) * (0.06 + 0.08 * impact.progress);
    const r1 = Math.min(W, H) * (0.34 + 0.18 * impact.progress);
    rays.push(
      <line
        key={i}
        x1={cx + Math.cos(a) * r0}
        y1={cy + Math.sin(a) * r0}
        x2={cx + Math.cos(a) * r1}
        y2={cy + Math.sin(a) * r1}
        stroke="rgba(255, 250, 225, 0.92)"
        strokeWidth={i % 2 === 0 ? 7 : 3.5}
        strokeLinecap="round"
      />,
    );
  }
  const ringR = Math.min(W, H) * (0.12 + 0.24 * impact.progress);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: o * 0.88 }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(circle at 52% 48%, rgba(255,252,235,0.72) 0%, rgba(255,235,190,0.22) 32%, rgba(255,255,255,0) 64%)`,
        }}
      />
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <circle cx={cx} cy={cy} r={ringR} fill="none" stroke="rgba(255, 248, 220, 0.82)" strokeWidth={5 * o} />
        {rays}
      </svg>
    </AbsoluteFill>
  );
};

