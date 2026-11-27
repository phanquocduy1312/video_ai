// Film Kit 4.0 — renders a rigged 2D character: per-bone parts via FK matrices (CSS matrix()), part swaps,
// face feature layers (eyes / iris with mask / brows / mouth), contact shadow. Pure per frame.
import { Img, staticFile } from "remotion";
import { profileOf } from "./animator.ts";
import { EMOTIONS, eyeAt, scheduleBlinks, resolveShape } from "./face.ts";
import { ease, mul, rotateDeg, scale as scaleM, translate, type Mat, type Vec2 } from "./math.ts";
import { puppetPose, type PuppetFrameInput } from "./posing.ts";
import { SKELETONS } from "./rigs.ts";
import { solveFK } from "./skeleton.ts";

export type { PuppetFrameInput } from "./posing.ts";

const cssMatrix = (m: Mat) => `matrix(${m.map((v) => (Math.abs(v) < 1e-9 ? 0 : +v.toFixed(5))).join(",")})`;


export const Puppet: React.FC<PuppetFrameInput> = (p) => {
  const view = p.rig.views[p.view] ?? Object.values(p.rig.views)[0];
  const sk = SKELETONS[p.rig.skeleton];
  if (!view || !sk) return null;
  const lod = p.lod ?? 0;
  const step = lod === 2 ? 3 : lod === 1 ? 2 : 1;
  const fq = step > 1 ? p.f - (((p.f - p.sceneStart) % step) + step) % step : p.f;
  const { pose, swap, eyesDir } = puppetPose(p, fq);
  const world = solveFK(sk, pose);
  const k = p.heightPx / p.rig.height;
  const flip = p.facing === "left" ? -1 : 1;
  // screen = T(ground) · S(k·flip, k) · rig
  const base: Mat = mul(translate(p.groundX, p.groundY), scaleM(k * flip, k));

  const parts = view.parts
    .filter((pt) => {
      if (!pt.group) return true;
      const raw = swap[pt.group] ?? "default";
      const want = raw === "relaxed" ? "default" : raw; // clips say "relaxed"; the relaxed drawing is the default variant
      return (pt.variant ?? "default") === want;
    })
    .sort((a, b) => a.z - b.z);

  // face state
  const prof = profileOf(p.acting);
  const emo = EMOTIONS[p.emotion] ?? EMOTIONS.neutral;
  const blinks = lod === 2 ? [] : scheduleBlinks(p.id, p.sceneStart, p.sceneStart + 9000, p.fps, prof.blinkInterval, () => emo.blinkRate);
  const swapEyes = swap.eyes && swap.eyes !== "default" ? swap.eyes : null;
  const eyeState = eyeAt(blinks, p.f, (swapEyes as never) ?? emo.eyes);
  const face = view.face;
  const faceM = face ? mul(base, world[face.bone]) : null;
  const shadowW = p.heightPx * 0.34;

  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, opacity: p.opacity ?? 1, filter: p.blur ? `blur(${p.blur.toFixed(2)}px)` : undefined }}>
      {/* contact shadow: shrinks when the pelvis rises (jumps), stays on the ground */}
      <div
        style={{
          position: "absolute",
          left: p.groundX - shadowW / 2,
          top: p.groundY - shadowW * 0.07,
          width: shadowW,
          height: shadowW * 0.14,
          borderRadius: "50%",
          background: "radial-gradient(ellipse at center, rgba(20,12,40,0.32) 0%, rgba(20,12,40,0) 72%)",
          transform: `scaleX(${1 - Math.min(0.4, Math.max(0, -(pose.root?.[1] ?? 0)) / 400)})`,
        }}
      />
      {parts.map((pt) => {
        const m = mul(mul(base, world[pt.bone]), translate(-pt.pivot[0], -pt.pivot[1]));
        return (
          <Img
            key={pt.id}
            src={staticFile(pt.src)}
            style={{ position: "absolute", left: 0, top: 0, width: pt.size[0], height: pt.size[1], transformOrigin: "0 0", transform: cssMatrix(m) }}
          />
        );
      })}
      {(p.carry ?? [])
        .filter((c) => p.f >= c.from && p.f < c.to)
        .map((c, i) => {
          const m = mul(mul(mul(base, world[c.hand]), translate(c.offset[0], c.offset[1])), rotateDeg(c.rotate ?? 0));
          return (
            <Img
              key={`carry-${i}`}
              src={staticFile(c.src)}
              style={{ position: "absolute", left: 0, top: 0, width: c.size[0], height: c.size[1], transformOrigin: "0 0", transform: cssMatrix(mul(m, translate(-c.size[0] / 2, -c.size[1] / 2))) }}
            />
          );
        })}
      {face && faceM ? (
        <>
          {(() => {
            const e = face.eyes[eyeState] ?? face.eyes.open;
            if (!e) return null;
            const showIris = face.iris && (eyeState === "open" || eyeState === "wide") && lod === 0;
            const irisOff: Vec2 = face.iris ? [eyesDir[0] * flip * face.iris.range[0], eyesDir[1] * face.iris.range[1]] : [0, 0];
            return (
              <>
                <Img src={staticFile(e.src)} style={{ position: "absolute", left: 0, top: 0, width: e.size[0], height: e.size[1], transformOrigin: "0 0", transform: cssMatrix(mul(faceM, translate(e.at[0], e.at[1]))) }} />
                {showIris && face.iris ? (
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      top: 0,
                      width: face.iris.size[0],
                      height: face.iris.size[1],
                      transformOrigin: "0 0",
                      transform: cssMatrix(mul(faceM, translate(face.iris.at[0], face.iris.at[1]))),
                      WebkitMaskImage: `url(${staticFile(face.iris.mask)})`,
                      WebkitMaskSize: "100% 100%",
                      maskImage: `url(${staticFile(face.iris.mask)})`,
                      maskSize: "100% 100%",
                    }}
                  >
                    <Img src={staticFile(face.iris.src)} style={{ position: "absolute", left: irisOff[0], top: irisOff[1], width: "100%", height: "100%" }} />
                  </div>
                ) : null}
              </>
            );
          })()}
          {(() => {
            const b = face.brows[(swap.brows as string) ?? emo.brows] ?? face.brows.neutral;
            return b ? <Img src={staticFile(b.src)} style={{ position: "absolute", left: 0, top: 0, width: b.size[0], height: b.size[1], transformOrigin: "0 0", transform: cssMatrix(mul(faceM, translate(b.at[0], b.at[1]))) }} /> : null;
          })()}
          {(() => {
            const shape = resolveShape(p.mouth, new Set(Object.keys(face.mouth))).shape;
            const mo = face.mouth[shape] ?? face.mouth.X;
            return mo ? <Img src={staticFile(mo.src)} style={{ position: "absolute", left: 0, top: 0, width: mo.size[0], height: mo.size[1], transformOrigin: "0 0", transform: cssMatrix(mul(faceM, translate(mo.at[0], mo.at[1]))) }} /> : null;
          })()}
          {face.blush && emo.blush ? (
            <Img src={staticFile(face.blush.src)} style={{ position: "absolute", left: 0, top: 0, width: face.blush.size[0], height: face.blush.size[1], opacity: ease("smooth", 0.85), transformOrigin: "0 0", transform: cssMatrix(mul(faceM, translate(face.blush.at[0], face.blush.at[1]))) }} />
          ) : null}
        </>
      ) : null}
    </div>
  );
};
