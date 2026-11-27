import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import "../fonts";
import { flashAt, transitionIn } from "../logic";
import type { FilmProps } from "../Root";
import { Captions } from "./Captions";
import { Logo, TitleCard } from "./TitleCard";
import { SceneView } from "./SceneView";
import { SoundTrack } from "./SoundTrack";

export const Film: React.FC<FilmProps> = ({ data }) => {
  const f = useCurrentFrame();
  const { fps, width: W, height: H, durationInFrames } = useVideoConfig();

  if (!data) {
    return (
      <AbsoluteFill style={{ background: "#222", color: "#fff", justifyContent: "center", alignItems: "center", fontSize: 48, fontFamily: "sans-serif", textAlign: "center", padding: 80 }}>
        Chưa có dữ liệu phim. Chạy: npm run prepare-film -- --film &lt;tên-phim&gt;
      </AbsoluteFill>
    );
  }

  const premount = fps; // nap truoc canh sau 1 giay de anh kip tai
  const scenes = data.scenes;
  const flash = flashAt(scenes, f);
  const fadeIn = interpolate(f, [0, Math.round(fps * 0.4)], [1, 0], { extrapolateRight: "clamp" });
  const fadeOut = interpolate(f, [durationInFrames - Math.round(fps * 0.6), durationInFrames - 1], [0, 1], { extrapolateLeft: "clamp" });

  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      {scenes.map((s, i) => {
        const from = s.start - transitionIn(s);
        const next = scenes[i + 1];
        const to = s.end + (next ? transitionIn(next) : 0);
        if (f < from - premount || f >= to) return null;
        return <SceneView key={s.id} scene={s} data={data} f={f} hidden={f < from} W={W} H={H} fps={fps} />;
      })}
      {data.captions.mode === "burn" ? <Captions data={data} f={f} W={W} H={H} /> : null}
      <Logo data={data} W={W} H={H} />
      <TitleCard data={data} f={f} W={W} H={H} fps={fps} />
      {flash ? <AbsoluteFill style={{ background: flash.color, opacity: flash.opacity }} /> : null}
      <AbsoluteFill style={{ background: "#000", opacity: Math.max(fadeIn, fadeOut), pointerEvents: "none" }} />
      <SoundTrack data={data} />
    </AbsoluteFill>
  );
};
