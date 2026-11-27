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
import { crowdItems, EnvLayers, occluderItems, puppetItems, RenderItemView, type RenderItem } from "../v4/SceneLayers.tsx";
import type { FilmData4 } from "../v4/types4.ts";

type Props = { scene: SceneData; data: FilmData; f: number; hidden: boolean; W: number; H: number; fps: number };

export const SceneView: React.FC<Props> = ({ scene: s, data, f, hidden, W, H, fps }) => {
  const st = sceneStyle(s, f, W);
  const camRaw = cameraTransform(s, f, W, H);
  // Film Kit 4.0 floor lock has no background overscan: keep every camera move inside the plate
  // (transform origin is 50% 55%), so re-framing never exposes the frame edge.
  const isFloorLocked = Boolean((data as unknown as { v4?: FilmData4 }).v4?.scenes?.[s.id]?.floorLock);
  const cam = isFloorLocked
    ? {
        ...camRaw,
        scale: Math.max(1, camRaw.scale),
        tx: clamp(camRaw.tx, -(W * 0.5) * (Math.max(1, camRaw.scale) - 1), W * 0.5 * (Math.max(1, camRaw.scale) - 1)),
        ty: clamp(camRaw.ty, -(H * 0.45) * (Math.max(1, camRaw.scale) - 1), H * 0.55 * (Math.max(1, camRaw.scale) - 1)),
      }
    : camRaw;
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

  // Film Kit 4.0: scenes staged on a set layout lock the floor plate to the actors (same transform) so feet
  // never slide over the floor during camera moves. Legacy scenes keep the 3.0 parallax (0.65x).
  const v4 = (data as unknown as { v4?: FilmData4 }).v4;
  const sv = v4?.scenes?.[s.id];
  const floorLock = Boolean(sv?.floorLock);
  // Parallax da lop (background cham hon 0.65x, midground 0.85x, actor 1.0x, foreground nhanh hon 1.35x)
  const bgTx = floorLock ? cam.tx + shake.x : cam.tx * 0.65 + shake.x * 0.7;
  const bgTy = floorLock ? cam.ty + shake.y : cam.ty * 0.65 + shake.y * 0.7;
  const bgScale = floorLock ? cam.scale : 1.04 + (cam.scale - 1) * 0.78 + (s.blur > 0 ? 0.04 : 0.02);

  const fgTx = cam.tx * 1.35 + shake.x * 1.25;
  const fgTy = cam.ty * 1.35 + shake.y * 1.25;
  const fgScale = 1.08 + (cam.scale - 1) * 1.2;

  const camBlur = clamp((s.motionBlur ?? 0) + (cam.vel > 0.012 ? (cam.vel - 0.012) * 80 : 0) + shake.strength * 0.8, 0, 3.0);

  const line = lineAt(data.lines, f);
  const actors = [...s.actors].sort((a, b) => a.z - b.z);
  const propsList = [...(s.props ?? [])].sort((a, b) => a.z - b.z);
  // v4: props with depthY are depth-sorted with characters/occluders instead of drawn in a fixed layer
  const backProps = propsList.filter((p) => p.z < 0 && p.depthY === undefined);
  const frontProps = propsList.filter((p) => p.z >= 0 && p.depthY === undefined);
  const depthProps = propsList.filter((p) => p.depthY !== undefined);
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
            transform: `translate(${bgTx}px, ${bgTy}px) rotate(${cam.rotate * (floorLock ? 1 : 0.7)}deg) scale(${bgScale})`,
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
          {sv ? (
            <div style={{ position: "absolute", inset: 0, filter: s.blur > 0 ? `blur(${s.blur}px)` : undefined }}>
              <EnvLayers sv={sv} f={f} fps={fps} W={W} H={H} />
            </div>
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

          {(() => {
            const renderLegacy = (a: (typeof actors)[number]) => {
            const ch = data.characters[a.id];
            const voiceKey = line && line.scene === s.id && line.speaker === a.id && line.voiceRole ? line.voiceRole : a.id;
            return ch ? (
              <Actor
                facePatches={v4?.facePatches?.[a.id]}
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
            };
            if (!sv || !v4) return actors.map(renderLegacy);
            // v4: one depth-sorted list (feet lower on screen = closer = drawn later)
            const legacyFoot: Record<string, number> = {};
            const legacyHeads: Record<string, [number, number]> = {};
            for (const a of actors) {
              const ev = evaluateActor(a, stateAt(a.states, f), f);
              legacyFoot[a.id] = ev.y;
              legacyHeads[a.id] = [ev.x, ev.y - ev.size * 0.8];
            }
            const ctx = { f, fps, W, H, sceneStart: s.start, sceneEnd: s.end, v4, sv, envelope: data.mouthEnvelopes?.narrator, visemes: data.mouthVisemes?.narrator };
            const items: Array<RenderItem | { kind: "legacy-actor"; footY: number; z: number; a: (typeof actors)[number] }> = [
              ...actors.map((a) => ({ kind: "legacy-actor" as const, footY: legacyFoot[a.id], z: a.z, a })),
              ...puppetItems(ctx, legacyHeads),
              ...crowdItems(ctx, Object.values(legacyFoot)),
              ...occluderItems(sv),
            ];
            const depthItems = depthProps.map((p) => ({ kind: "depth-prop" as const, footY: p.depthY as number, z: p.z, p }));
            const all = [...items, ...depthItems].sort((p, q) => p.footY - q.footY || p.z - q.z);
            return all.map((it) =>
              it.kind === "legacy-actor" ? (
                <div key={`la-${it.a.id}`}>{renderLegacy(it.a)}</div>
              ) : it.kind === "depth-prop" ? (
                <PropLayer
                  key={`dp-${it.p.id}`}
                  propsList={[{ ...it.p, z: 0 }] /* z-index would override the depth order */}
                  actors={actors}
                  characters={data.characters}
                  sceneEnd={s.end}
                  fps={fps}
                  f={f}
                  W={W}
                  H={H}
                  parallaxOffset={parallaxOffset}
                />
              ) : (
                <RenderItemView key={(it as { key: string }).key} item={it as RenderItem} W={W} H={H} />
              ),
            );
          })()}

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
