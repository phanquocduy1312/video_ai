import { Img, staticFile } from "remotion";
import {
  actionPhysics,
  actorLayout,
  breath,
  clamp,
  cycleFrameSrc,
  enterAnim,
  evaluateActor,
  exprPop,
  hop,
  isBlinking,
  mouthLevelAt,
  pickPose,
  pickVariant,
  prevStateAt,
  secondaryMotion,
  solveTwoBoneIK,
  stateAt,
  windowAt,
} from "../logic";
import type { ActorData, CharacterAsset } from "../types";
import { eyeAt, scheduleBlinks } from "../v4/face.ts";
import { profileOf } from "../v4/animator.ts";
import type { FacePatchSet } from "../v4/types4.ts";

type Props = {
  actor: ActorData;
  character: CharacterAsset;
  f: number;
  fps: number;
  W: number;
  H: number;
  sceneEnd: number;
  otherTalking?: boolean;
  mouthEnvelope?: number[];
  mouthVisemes?: string[];
  parallaxOffset?: { x: number; y: number };
  /** Film Kit 4.0: registered-variant face patches (blink / mouth) for this character */
  facePatches?: FacePatchSet;
};

export const Actor: React.FC<Props> = ({
  actor: a,
  character: ch,
  f,
  fps,
  W,
  H,
  sceneEnd,
  otherTalking = false,
  mouthEnvelope,
  mouthVisemes,
  parallaxOffset,
  facePatches,
}) => {
  const win = windowAt(a.visible, f);
  if (!win) return null;
  const acting = a.acting ?? "neutral";
  const st = stateAt(a.states, f);
  const prevSt = prevStateAt(a.states, f);
  const ev = evaluateActor(a, st, f);
  const pose = pickPose(ch, ev.pose);
  const v = pickVariant(pose, ev.expression);
  const talk = windowAt(a.talking, f);
  const mLevel = mouthLevelAt(a.id, talk, f, fps, mouthEnvelope, mouthVisemes);
  const visCode = talk && mouthVisemes && f >= 0 && f < mouthVisemes.length ? mouthVisemes[f] : undefined;
  const visemeSrc = visCode && v.visemes ? v.visemes[visCode as keyof NonNullable<typeof v.visemes>] : undefined;
  const openWide = !visemeSrc && mLevel === "wide" && Boolean(v.wide);
  const openMid = !visemeSrc && (mLevel === "open" || (mLevel === "wide" && !v.wide)) && Boolean(v.open);
  const isSpeakingOpen = Boolean(visemeSrc && visCode !== "X" && visCode !== "M") || openWide || openMid;
  const blink = !isSpeakingOpen && Boolean(v.blink) && isBlinking(a.id, f, fps, acting);
  // ---- Film Kit 4.0 face patches: fill in blinks / talking mouths the pose image lacks
  const fp = facePatches?.[`${ev.pose}/${ev.expression}`];
  const patchMouth =
    !visemeSrc && !v.open && fp && (mLevel === "open" || mLevel === "wide") ? (mLevel === "wide" ? fp.mouth_wide ?? fp.mouth_open : fp.mouth_open) : undefined;
  const v4Acting = acting === "neutral" ? "neutral" : acting;
  const patchBlink =
    !v.blink && fp?.blink && !patchMouth && !isSpeakingOpen
      ? (() => {
          const blinks = scheduleBlinks(a.id, win[0], win[1], fps, profileOf(v4Acting).blinkInterval, () => 1, a.talking.map((w) => w[0]));
          const st4 = eyeAt(blinks, f, "open");
          return st4 === "closed" || st4 === "closed-soft" ? fp.blink : undefined;
        })()
      : undefined;
  const patchImg = (pt: { src: string; offset: [number, number]; size: [number, number] } | undefined) =>
    pt ? (
      <Img
        src={staticFile(pt.src)}
        style={{ position: "absolute", left: pt.offset[0] * lay.scale, top: pt.offset[1] * lay.scale, width: pt.size[0] * lay.scale, height: pt.size[1] * lay.scale }}
      />
    ) : null;

  const lay = actorLayout(ev, ch, pose, W, H);
  const en = enterAnim(a, win, f, fps, sceneEnd, W);
  const totalOpacity = en.opacity * ev.opacity;
  if (totalOpacity <= 0.001) return null;

  const by = breath(a.id, f, fps, acting);
  const talkHop = hop(talk, f, lay.charH, acting);
  const pop = exprPop(st, win[0], f);
  const phys = actionPhysics(a.actions, f, ev.facing, W, lay.charH);
  const sec = secondaryMotion(a.id, f, fps, Boolean(talk), ev.speed, acting, otherTalking && !talk);
  const walkBounceY = ev.speed > 0.0012 ? -lay.charH * 0.015 * sec.walkBob : 0;

  const flip = ev.facing === "left";
  const origin = `${lay.anchorX}px ${lay.anchorY}px`;
  const cycleSrc = cycleFrameSrc(pose, v, f, fps, ev.speed, ev.distanceTraveled, ev.size, W / Math.max(1, H));

  // Motion blur co kiem soat khi nhan vat di chuyen nhanh
  const velBlur = ev.speed > 0.008 ? clamp((ev.speed - 0.008) * 120, 0, 2.4) : 0;
  const totalBlur = ev.blur + velBlur;

  const px = (parallaxOffset?.x ?? 0) * ((a.parallax ?? 1) - 1);
  const py = (parallaxOffset?.y ?? 0) * ((a.parallax ?? 1) - 1);

  const totalDx = en.dx + phys.dx + px;
  const totalDy = talkHop.dy + phys.dy + walkBounceY + sec.listenDy + py;
  const totalSx = en.scale * en.sx * talkHop.sx * pop.sx * phys.sx;
  const totalSy = en.scale * en.sy * talkHop.sy * pop.sy * phys.sy;
  const totalRot = ev.rotate + phys.rot + sec.bodyRotate;

  const crossfadePrev =
    !cycleSrc && prevSt && prevSt.pose === st.pose && prevSt.expression !== st.expression && pop.blend < 1
      ? pickVariant(pose, prevSt.expression)
      : null;

  const shadowLift = clamp(1 - Math.abs(totalDy) / Math.max(1, lay.charH * 0.25), 0.55, 1);

  const layer = (src: string | undefined, opacity: number, extraStyle?: React.CSSProperties) =>
    src ? (
      <Img
        src={staticFile(src)}
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: lay.width,
          height: lay.height,
          opacity,
          ...extraStyle,
        }}
      />
    ) : null;

  const rig = pose.layers;
  const pivotStr = (pt: [number, number] | undefined, fbX: number, fbY: number) =>
    pt ? `${pt[0] * lay.scale}px ${pt[1] * lay.scale}px` : `${fbX}px ${fbY}px`;

  const headPivot = pivotStr(rig?.pivots?.head ?? rig?.headPivot, lay.anchorX, lay.height * 0.42);
  const neckPivot = pivotStr(rig?.pivots?.neck, lay.anchorX, lay.height * 0.47);
  const hipPivot = pivotStr(rig?.pivots?.hip, lay.anchorX, lay.height * 0.68);
  const armLPivot = pivotStr(rig?.pivots?.shoulderLeft ?? rig?.armPivot, lay.anchorX - lay.bodyW * 0.16, lay.height * 0.52);
  const armRPivot = pivotStr(rig?.pivots?.shoulderRight ?? rig?.armPivot, lay.anchorX + lay.bodyW * 0.16, lay.height * 0.52);
  const elbowRPivot = pivotStr(rig?.pivots?.elbowRight, lay.anchorX + lay.bodyW * 0.22, lay.height * 0.62);
  const legLPivot = pivotStr(rig?.pivots?.hipLeft, lay.anchorX - lay.bodyW * 0.1, lay.height * 0.72);
  const legRPivot = pivotStr(rig?.pivots?.hipRight, lay.anchorX + lay.bodyW * 0.1, lay.height * 0.72);

  // 2-bone IK cho tay phai neu asset co tach upperArmRight + foreArmRight + ikHandTarget
  let ikUpperRot = sec.armSwing;
  let ikForeRot = sec.armSwing * 0.4;
  if (rig?.upperArmRight && rig?.foreArmRight && rig?.ikHandTarget && rig?.pivots?.shoulderRight && rig?.pivots?.elbowRight) {
    const sh = rig.pivots.shoulderRight;
    const el = rig.pivots.elbowRight;
    const l1 = Math.max(10, Math.hypot(el[0] - sh[0], el[1] - sh[1]));
    const l2 = l1 * 0.92;
    const tgt: [number, number] = [rig.ikHandTarget[0] * pose.canvas[0], rig.ikHandTarget[1] * pose.canvas[1]];
    const ik = solveTwoBoneIK(sh, tgt, l1, l2, 1);
    ikUpperRot = clamp(ik.angle1Deg - 90, -55, 55);
    ikForeRot = clamp(ik.angle2Deg, -65, 65);
  }

  return (
    <div
      style={{
        position: "absolute",
        left: lay.left,
        top: lay.top,
        width: lay.width,
        height: lay.height,
        opacity: totalOpacity,
        filter: totalBlur > 0.1 ? `blur(${totalBlur.toFixed(2)}px)` : undefined,
        transform: `translate(${totalDx}px, 0px)`,
        transformOrigin: origin,
      }}
    >
      {/* Bong tiep xuc mat dat - bam sat chan, co gian theo do nay */}
      <div
        style={{
          position: "absolute",
          left: lay.anchorX - lay.bodyW * 0.44,
          top: lay.anchorY - lay.bodyW * 0.065,
          width: lay.bodyW * 0.88,
          height: lay.bodyW * 0.135,
          borderRadius: "50%",
          background: "radial-gradient(ellipse at center, rgba(25, 15, 45, 0.30) 0%, rgba(25, 15, 45, 0) 75%)",
          filter: "blur(3px)",
          transform: `scaleX(${(1 + (by - 1) * 1.6) * shadowLift * en.scale}) scaleY(${shadowLift})`,
          opacity: shadowLift,
        }}
      />

      {/* Than nhan vat: anticipation, follow-through, acting profile */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `translate(0px, ${totalDy}px) rotate(${totalRot}deg) scale(${totalSx}, ${totalSy})`,
          transformOrigin: origin,
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            transform: `scaleX(${flip ? -1 : 1}) scaleY(${by})`,
            transformOrigin: origin,
          }}
        >
          {rig ? (
            <>
              {layer(rig.hairBack, 1, {
                transform: `rotate(${sec.hairLagRotate}deg)`,
                transformOrigin: headPivot,
              })}
              {layer(rig.legLeft, 1, {
                transform: `rotate(${sec.legSwing}deg)`,
                transformOrigin: legLPivot,
              })}
              {layer(rig.legRight, 1, {
                transform: `rotate(${-sec.legSwing}deg)`,
                transformOrigin: legRPivot,
              })}
              {layer(rig.armLeft, 1, {
                transform: `rotate(${-sec.armSwing}deg)`,
                transformOrigin: armLPivot,
              })}
              {layer(rig.skirtOrCoat, 1, {
                transform: `rotate(${sec.hairLagRotate * 0.45}deg)`,
                transformOrigin: hipPivot,
              })}
              {layer(rig.body, 1)}
              {layer(rig.neck, 1, {
                transform: `rotate(${sec.headTilt * 0.35}deg)`,
                transformOrigin: neckPivot,
              })}
              {layer(rig.head, 1, {
                transform: `rotate(${sec.headTilt}deg)`,
                transformOrigin: headPivot,
              })}
              {layer(rig.hairFront, 1, {
                transform: `rotate(${sec.hairLagRotate * 0.85}deg)`,
                transformOrigin: headPivot,
              })}
              {rig.upperArmRight ? (
                <div style={{ position: "absolute", inset: 0, transform: `rotate(${ikUpperRot}deg)`, transformOrigin: armRPivot }}>
                  {layer(rig.upperArmRight, 1)}
                  {layer(rig.foreArmRight, 1, {
                    transform: `rotate(${ikForeRot}deg)`,
                    transformOrigin: elbowRPivot,
                  })}
                </div>
              ) : (
                layer(rig.armRight, 1, {
                  transform: `rotate(${sec.armSwing}deg)`,
                  transformOrigin: armRPivot,
                })
              )}
            </>
          ) : cycleSrc ? (
            layer(cycleSrc, 1)
          ) : (
            <>
              {crossfadePrev ? layer(crossfadePrev.closed, 1 - pop.blend) : null}
              {visemeSrc ? (
                layer(visemeSrc, 1)
              ) : (
                <>
                  {layer(v.closed, (!isSpeakingOpen && !blink ? 1 : 0) * (crossfadePrev ? pop.blend : 1))}
                  {layer(v.open, openMid ? 1 : 0)}
                  {layer(v.wide, openWide ? 1 : 0)}
                  {layer(v.blink, blink ? 1 : 0)}
                  {patchImg(patchMouth)}
                  {patchImg(patchBlink)}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
