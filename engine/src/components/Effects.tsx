import { Img, staticFile } from "remotion";
import { actionPhysics, actorLayout, effectMotion, enterAnim, evaluateActor, pickPose, stateAt, windowAt } from "../logic";
import type { FilmData, LineData, SceneData } from "../types";

type Props = { line: LineData; scene: SceneData; data: FilmData; f: number; fps: number; W: number; H: number };

// Sticker cam xuc bam sat vi tri nhan vat (ke ca khi nhan vat di chuyen bang keyframe/action).
export const Effects: React.FC<Props> = ({ line, scene, data, f, fps, W, H }) => {
  const t = f - line.start;
  const len = line.end - line.start;
  return (
    <>
      {line.effects.map((e, i) => {
        const a = scene.actors.find((x) => x.id === e.on);
        const ch = a ? data.characters[a.id] : undefined;
        if (!a || !ch) return null;
        const win = windowAt(a.visible, f);
        if (!win) return null;
        const st = stateAt(a.states, f);
        const ev = evaluateActor(a, st, f);
        const lay = actorLayout(ev, ch, pickPose(ch, ev.pose), W, H);
        const en = enterAnim(a, win, f, fps, scene.end, W);
        const phys = actionPhysics(a.actions, f, ev.facing, W, lay.charH);
        const size = e.size * lay.charH;
        const dir = ev.facing === "left" ? -1 : 1;
        const cx = lay.ax + en.dx + phys.dx;
        const yHead = lay.headTop + phys.dy;
        const spots: Array<[number, number, boolean]> = [];
        if (e.slot === "above") spots.push([cx + dir * lay.bodyW * 0.08, Math.max(size * 0.52, yHead - size * 0.3), false]);
        else if (e.slot === "front") spots.push([cx + dir * lay.bodyW * 0.45, yHead + lay.charH * 0.1, false]);
        else if (e.slot === "back") spots.push([cx - dir * lay.bodyW * 0.42, yHead + lay.charH * 0.1, false]);
        else {
          spots.push([cx - lay.bodyW * 0.56, yHead + lay.charH * 0.08, true]);
          spots.push([cx + lay.bodyW * 0.56, yHead + lay.charH * 0.08, false]);
        }
        return spots.map(([x, y, mirror], k) => {
          const m = effectMotion(e.anim, t - k * 2, len, fps, `${line.id}-${i}-${k}`, size);
          return (
            <Img
              key={`${i}-${k}`}
              src={staticFile(e.src)}
              style={{
                position: "absolute",
                left: x + m.dx,
                top: y + m.dy,
                height: size,
                transform: `translate(-50%, -50%) scale(${(mirror ? -1 : 1) * m.scale}, ${m.scale}) rotate(${m.rotate}deg)`,
                opacity: m.opacity * en.opacity * ev.opacity,
                pointerEvents: "none",
              }}
            />
          );
        });
      })}
    </>
  );
};
