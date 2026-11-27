import { Audio } from "@remotion/media";
import { Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, duckAmount } from "../logic";
import type { FilmData, SceneData } from "../types";

// Nhac nen (tu ha nho khi co giong doc) + am thanh moi truong (room tone/ambience) + SFX.
// Voice stems are optional, verified before final export.
const Music: React.FC<{ data: FilmData }> = ({ data }) => {
  const f = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const m = data.music;
  if (!m) return null;
  const d = duckAmount(data.speaking, f, Math.round(fps * 0.25));
  const fade = Math.min(1, f / fps, (durationInFrames - f) / (fps * 1.5));
  const vol = Math.max(0, m.volume * (1 - d * (1 - m.duck)) * Math.max(0, fade));
  return <Audio src={staticFile(m.src)} loop volume={vol} />;
};

const SceneAmbienceAudio: React.FC<{ scene: SceneData; speaking: Array<[number, number]> }> = ({ scene, speaking }) => {
  const relF = useCurrentFrame();
  const { fps } = useVideoConfig();
  const amb = scene.ambience;
  if (!amb) return null;
  const len = Math.max(1, scene.end - scene.start);
  const fin = Math.max(1, Math.round((amb.fadeIn ?? 0.35) * fps));
  const fout = Math.max(1, Math.round((amb.fadeOut ?? 0.35) * fps));
  const fade = clamp(Math.min(relF / fin, (len - relF) / fout));
  const d = duckAmount(speaking, scene.start + relF, Math.round(fps * 0.2));
  const vol = Math.max(0, amb.volume * fade * (1 - d * 0.28));
  return <Audio src={staticFile(amb.src)} loop volume={vol} />;
};

export const SoundTrack: React.FC<{ data: FilmData }> = ({ data }) => {
  const { fps } = useVideoConfig();
  return (
    <>
      <Music data={data} />
      {data.scenes.map((sc) =>
        sc.ambience ? (
          <Sequence key={`amb-${sc.id}`} from={sc.start} durationInFrames={Math.max(1, sc.end - sc.start)} layout="none">
            <SceneAmbienceAudio scene={sc} speaking={data.speaking} />
          </Sequence>
        ) : null,
      )}
      {data.voiceTracks.map((v) => (
        <Audio key={v.speaker} src={staticFile(v.src)} volume={v.volume} />
      ))}
      {data.scenes.flatMap((sc) =>
        (sc.sfx ?? []).map((s, i) => (
          <Sequence key={`sc-${sc.id}-${i}`} from={Math.max(0, sc.start + Math.round(s.at * fps))} layout="none">
            <Audio src={staticFile(s.src)} volume={s.volume} />
          </Sequence>
        )),
      )}
      {data.lines.flatMap((l) =>
        l.sfx.map((s, i) => (
          <Sequence key={`${l.id}-${i}`} from={Math.max(0, l.start + Math.round(s.at * fps))} layout="none">
            <Audio src={staticFile(s.src)} volume={s.volume} />
          </Sequence>
        )),
      )}
    </>
  );
};
