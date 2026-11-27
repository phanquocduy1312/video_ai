import { Composition, staticFile } from "remotion";
import { Film } from "./components/Film";
import type { FilmData } from "./types";

export type FilmProps = { data: FilmData | null };

// Doc public/film/data.json (do `npm run prepare-film` tao) de biet kich thuoc, fps, thoi luong.
const calculateMetadata = async ({ abortSignal }: { abortSignal: AbortSignal }) => {
  try {
    const res = await fetch(staticFile("film/data.json"), { signal: abortSignal });
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as FilmData;
    return {
      durationInFrames: Math.max(1, data.durationInFrames),
      fps: data.fps,
      width: data.width,
      height: data.height,
      props: { data },
    };
  } catch {
    return { durationInFrames: 90, fps: 30, width: 1920, height: 1080, props: { data: null } };
  }
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="Main"
      component={Film}
      durationInFrames={90}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ data: null } as FilmProps}
      calculateMetadata={calculateMetadata}
    />
  );
};
