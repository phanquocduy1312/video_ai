import { AbsoluteFill, Img, staticFile } from "remotion";
import {
  actorLayout,
  cameraTransform,
  clamp,
  evaluateActor,
  focusAt,
  impactAt,
  lineAt,
  pickPose,
  sceneStyle,
  shakeAt,
  speedLinesAt,
  stateAt,
} from "../logic";
import type { FilmData, SceneData } from "../types";
import { Actor } from "./Actor";
import { Atmosphere } from "./Atmosphere";
import { ImpactOverlay, LightingOverlay, PropLayer, SpeedLinesOverlay } from "./CinematicOverlays";
import { Effects } from "./Effects";

type Props = { scene: SceneData; data: FilmData; f: number; hidden: boolean; W: number; H: number; fps: number };

export const SceneView: React.FC<Props> = ({ scene: s, data, f, hidden, W, H, fps }) => {
  const st = sceneStyle(s, f, W);
  const cam = cameraTransform(s, f, W, H);
  const shake = shakeAt(s, f, H);
  const speedWin = speedLinesAt(s, f);
  const impact = impactAt(s, f);

  // Zoom vao nhan vat dang noi (focus) co kiem soat vung an toan dau & mat
  const focus = focusAt(s, f, fps);
  let fx = W / 2;
  let fy = H / 2;
  let fz = 1;
  let ftx = 0;
  let fty = 0;
  const allowSafeGuard = s.safeZone !== false && s.shot !== "insert" && s.shot !== "extreme-close-up";

  if (focus) {
    const a = s.actors.find((x) => x.id === focus.target);
    const ch = a ? data.characters[a.id] : undefined;
    if (a && ch) {
      const ev = evaluateActor(a, stateAt(a.states, f), f);
      const lay = actorLayout(ev, ch, pickPose(ch, ev.pose), W, H);
      fx = lay.ax;
      fy = lay.headTop + lay.charH * 0.28;
      fz = 1 + (focus.zoom - 1) * focus.amount;
      ftx = (W / 2 - fx) * 0.45 * focus.amount;
      fty = (H * 0.42 - fy) * 0.35 * focus.amount;
      if (allowSafeGuard) {
        const topAfter = fy + (lay.headTop - lay.charH * 0.1 - fy) * fz + fty;
        if (topAfter < H * 0.05) fty += H * 0.05 - topAfter;
        const faceBottom = fy + (lay.headTop + lay.charH * 0.45 - fy) * fz + fty;
        const capSafeBottom = H * (H > W ? 0.78 : 0.86);
        if (faceBottom > capSafeBottom) fty -= faceBottom - capSafeBottom;
      }
      // Giu khung focus luon phu kin 100% viewport [0..W]x[0..H], khong bao gio lo vien nen trong
      ftx = clamp(ftx, -(W - fx) * (fz - 1), fx * (fz - 1));
      fty = clamp(fty, -(H - fy) * (fz - 1), fy * (fz - 1));
    }
  }

  // Parallax da lop (background cham hon 0.65x, midground 0.85x, actor 1.0x, foreground nhanh hon 1.35x)
  const bgTx = cam.tx * 0.65 + shake.x * 0.7;
  const bgTy = cam.ty * 0.65 + shake.y * 0.7;
  const bgScale = 1.04 + (cam.scale - 1) * 0.78 + (s.blur > 0 ? 0.04 : 0.02);

  const fgTx = cam.tx * 1.35 + shake.x * 1.25;
  const fgTy = cam.ty * 1.35 + shake.y * 1.25;
  const fgScale = 1.08 + (cam.scale - 1) * 1.2;

  const camBlur = clamp((s.motionBlur ?? 0) + (cam.vel > 0.012 ? (cam.vel - 0.012) * 80 : 0) + shake.strength * 0.8, 0, 3.0);

  const line = lineAt(data.lines, f);
  const actors = [...s.actors].sort((a, b) => a.z - b.z);
  const propsList = [...(s.props ?? [])].sort((a, b) => a.z - b.z);
  const backProps = propsList.filter((p) => p.z < 0);
  const frontProps = propsList.filter((p) => p.z >= 0);
  const atmospheres = [s.atmosphere, ...(s.atmosphereExtra ?? [])].filter((k) => k !== "none");
  const parallaxOffset = { x: cam.tx, y: cam.ty };
  const activeSpeakerId = line && line.scene === s.id ? line.speaker : null;

  return (
    <AbsoluteFill
      style={{
        opacity: hidden ? 0 : st.opacity,
        transform: `translateX(${st.tx}px)`,
        overflow: "hidden",
        background: s.bgColor,
      }}
    >
      <AbsoluteFill
        style={{
          transform: `translate(${ftx}px, ${fty}px) scale(${fz})`,
          transformOrigin: `${fx}px ${fy}px`,
          filter: camBlur > 0.15 ? `blur(${camBlur.toFixed(2)}px)` : undefined,
        }}
      >
        {/* LOP 1: Hau canh (parallax 0.65x) */}
        <AbsoluteFill
          style={{
            transform: `translate(${bgTx}px, ${bgTy}px) rotate(${cam.rotate * 0.7}deg) scale(${bgScale})`,
            transformOrigin: "50% 55%",
          }}
        >
          {s.background ? (
            <Img
              src={staticFile(s.background)}
              style={{
                position: "absolute",
                width: "100%",
                height: "100%",
                objectFit: "cover",
                filter: s.blur > 0 ? `blur(${s.blur}px)` : undefined,
              }}
            />
          ) : null}
          {s.midground ? (
            <Img
              src={staticFile(s.midground)}
              style={{
                position: "absolute",
                width: "100%",
                height: "100%",
                objectFit: "cover",
                transform: `translate(${cam.tx * 0.2}px, ${cam.ty * 0.2}px) scale(1.03)`,
              }}
            />
          ) : null}
        </AbsoluteFill>

        {/* LOP 2: Khong khi sau + Nhan vat + Dao cu (parallax 1.0x) */}
        <AbsoluteFill
          style={{
            transform: `translate(${cam.tx + shake.x}px, ${cam.ty + shake.y}px) rotate(${cam.rotate}deg) scale(${cam.scale})`,
            transformOrigin: "50% 55%",
          }}
        >
          {atmospheres.map((k, idx) => (
            <Atmosphere key={`b-${k}-${idx}`} kind={k} layer="back" f={f} W={W} H={H} fps={fps} seed={`${s.id}-${idx}`} />
          ))}

          {backProps.length ? (
            <PropLayer
              propsList={backProps}
              actors={actors}
              characters={data.characters}
              sceneEnd={s.end}
              fps={fps}
              f={f}
              W={W}
              H={H}
              parallaxOffset={parallaxOffset}
            />
          ) : null}

          {actors.map((a) => {
            const ch = data.characters[a.id];
            const voiceKey = line && line.scene === s.id && line.speaker === a.id && line.voiceRole ? line.voiceRole : a.id;
            return ch ? (
              <Actor
                key={a.id}
                actor={a}
                character={ch}
                f={f}
                fps={fps}
                W={W}
                H={H}
                sceneEnd={s.end}
                otherTalking={Boolean(activeSpeakerId && activeSpeakerId !== a.id)}
                mouthEnvelope={data.mouthEnvelopes?.[voiceKey] ?? data.mouthEnvelopes?.narrator}
                mouthVisemes={data.mouthVisemes?.[voiceKey] ?? data.mouthVisemes?.narrator}
                parallaxOffset={parallaxOffset}
              />
            ) : null;
          })}

          {frontProps.length ? (
            <PropLayer
              propsList={frontProps}
              actors={actors}
              characters={data.characters}
              sceneEnd={s.end}
              fps={fps}
              f={f}
              W={W}
              H={H}
              parallaxOffset={parallaxOffset}
            />
          ) : null}

          {line && line.scene === s.id ? <Effects line={line} scene={s} data={data} f={f} fps={fps} W={W} H={H} /> : null}

          {atmospheres.map((k, idx) => (
            <Atmosphere key={`f-${k}-${idx}`} kind={k} layer="front" f={f} W={W} H={H} fps={fps} seed={`${s.id}-${idx}`} />
          ))}
        </AbsoluteFill>

        {/* LOP 3: Tien canh (parallax 1.35x + DoF blur) */}
        {s.foreground ? (
          <AbsoluteFill
            style={{
              pointerEvents: "none",
              transform: `translate(${fgTx}px, ${fgTy}px) rotate(${cam.rotate * 1.15}deg) scale(${fgScale})`,
              transformOrigin: "50% 55%",
            }}
          >
            <Img
              src={staticFile(s.foreground)}
              style={{
                position: "absolute",
                width: "100%",
                height: "100%",
                objectFit: "cover",
                opacity: s.foregroundOpacity ?? 0.92,
                filter: (s.foregroundBlur ?? 0) > 0 ? `blur(${s.foregroundBlur}px)` : undefined,
              }}
            />
          </AbsoluteFill>
        ) : null}
      </AbsoluteFill>

      {/* LOP 4: Anh sang dien anh, Speed Lines, Impact Frame, Vignette */}
      <LightingOverlay preset={s.lighting} f={f} fps={fps} />
      <SpeedLinesOverlay win={speedWin} f={f} W={W} H={H} />
      <ImpactOverlay impact={impact} W={W} H={H} />

      {s.vignette > 0 ? (
        <AbsoluteFill
          style={{
            background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,${s.vignette}) 100%)`,
            pointerEvents: "none",
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};
