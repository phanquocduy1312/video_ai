// Kieu du lieu cua public/film/data.json (do scripts/prepare.mjs tao ra).
// Moi moc thoi gian deu tinh bang FRAME tuyet doi.
// Film Kit 3.0: ho tro 2D skeletal rig + IK, foot-locked walk/run, acting profiles,
// hand-anchored physical props, viseme + RMS lip-sync, stereo pan, ambience/room-tone
// va giu tuong thich nguoc 100% voi Film Kit 2.0 / 2.1.

export type Camera =
  | "static"
  | "push-in"
  | "pull-out"
  | "pan-left"
  | "pan-right"
  | "track-right"
  | "track-left"
  | "dolly-zoom"
  | "reveal-up"
  | "handheld";

export type ShotType =
  | "establishing"
  | "wide"
  | "medium"
  | "close-up"
  | "extreme-close-up"
  | "ots"
  | "reaction"
  | "pov"
  | "insert"
  | "reveal";

export type Atmosphere =
  | "none"
  | "bokeh"
  | "petals"
  | "rain"
  | "sparkle"
  | "snow"
  | "dark"
  | "dust"
  | "wind"
  | "hearts"
  | "aura-cold"
  | "aura-warm"
  | "aura-dark";

export type LightingPreset =
  | "none"
  | "morning-sun"
  | "golden-hour"
  | "night-city"
  | "dramatic-rim"
  | "cold-office"
  | "spotlight";

export type TransitionType = "fade" | "dip-black" | "slide" | "flash-white" | "none";
export type EnterType = "none" | "slide" | "pop" | "fade";
export type EffectAnim = "jitter" | "drip" | "pulse" | "twinkle" | "float" | "bob" | "pop";
export type EffectSlot = "front" | "back" | "above" | "around";
export type EasingName = "linear" | "smooth" | "ease-in" | "ease-out" | "back-out" | "cubic-in-out" | "expo-out";

export type ActorActingStyle = "neutral" | "ceo-calm" | "heiress-lively" | "rival-sharp";

export type ActorActionKind =
  | "recoil"
  | "lean-in"
  | "stumble"
  | "startle"
  | "bump"
  | "bow"
  | "nod"
  | "step-forward"
  | "walk"
  | "run"
  | "idle"
  | "turn"
  | "sit"
  | "stand"
  | "jump"
  | "hand-over"
  | "receive"
  | "pick-up"
  | "place"
  | "sigh"
  | "flinch"
  | "smirk-tilt"
  | "fidget";

export type Variant = {
  closed: string;
  open?: string;
  wide?: string;
  blink?: string;
  frames?: string[];
  visemes?: Partial<Record<"X" | "M" | "A" | "O" | "E", string>>;
};

export type RigPivots = {
  hip?: [number, number];
  neck?: [number, number];
  head?: [number, number];
  shoulderLeft?: [number, number];
  elbowLeft?: [number, number];
  shoulderRight?: [number, number];
  elbowRight?: [number, number];
  hipLeft?: [number, number];
  kneeLeft?: [number, number];
  hipRight?: [number, number];
  kneeRight?: [number, number];
  handFront?: [number, number];
  handBack?: [number, number];
};

export type LayeredRig = {
  hairBack?: string;
  skirtOrCoat?: string;
  legLeft?: string;
  legRight?: string;
  thighLeft?: string;
  shinLeft?: string;
  thighRight?: string;
  shinRight?: string;
  body: string;
  neck?: string;
  head?: string;
  hairFront?: string;
  armLeft?: string;
  armRight?: string;
  upperArmLeft?: string;
  foreArmLeft?: string;
  upperArmRight?: string;
  foreArmRight?: string;
  headPivot?: [number, number];
  armPivot?: [number, number];
  pivots?: RigPivots;
  ikHandTarget?: [number, number]; // optional normalized target for 2-bone arm IK
};

export type PoseAsset = {
  canvas: [number, number];
  anchor: [number, number];
  height: number;
  width: number;
  cycleFps?: number;
  strideRatio?: number; // ground distance (in multiples of charH) covered per full walk cycle
  handAnchor?: [number, number]; // normalized [0..1, 0..1] front hand position relative to pose canvas
  frames?: string[];
  layers?: LayeredRig;
  expressions: Record<string, Variant>;
};

export type CharacterAsset = {
  name: string;
  refHeight: number;
  poses: Record<string, PoseAsset>;
};

export type ActorState = { from: number; pose: string; expression: string };

export type ActorKeyframe = {
  frame: number;
  x?: number;
  y?: number;
  size?: number;
  rotate?: number;
  opacity?: number;
  blur?: number;
  facing?: "left" | "right";
  pose?: string;
  expression?: string;
  ease?: EasingName;
};

export type ActorAction = {
  from: number;
  frames: number;
  kind: ActorActionKind;
  strength: number;
};

export type ActorData = {
  id: string;
  x: number;
  y: number;
  size: number;
  facing: "left" | "right";
  z: number;
  acting?: ActorActingStyle;
  blur?: number;
  opacity?: number;
  parallax?: number;
  enter: EnterType;
  enterDelay: number;
  visible: Array<[number, number]>;
  states: ActorState[];
  talking: Array<[number, number]>;
  keyframes?: ActorKeyframe[];
  actions?: ActorAction[];
};

export type PropAnchorPoint = "hand-front" | "hand-back" | "chest" | "head" | "feet";

export type PropAttach = {
  actor: string;
  anchor: PropAnchorPoint;
  offsetX?: number; // multiples of actor charH (respects actor facing)
  offsetY?: number; // multiples of actor charH
  fromFrame?: number;
  toFrame?: number;
};

export type PropKeyframe = {
  frame: number;
  x: number;
  y: number;
  size: number;
  rotate?: number;
  scaleX?: number;
  scaleY?: number;
  opacity?: number;
  blur?: number;
  ease?: EasingName;
};

export type PropData = {
  id: string;
  src: string;
  z: number;
  parallax?: number;
  motionBlur?: boolean;
  attachTo?: PropAttach;
  /** Film Kit 4.0: ground depth (normalised foot-y) so the prop joins the depth-sorted render list */
  depthY?: number;
  keyframes: PropKeyframe[];
};

export type CameraKeyframe = {
  frame: number;
  x: number; // normalized focus point 0..1 (0.5 = center)
  y: number; // normalized focus point 0..1 (0.5 = center)
  zoom: number;
  rotate?: number;
  ease?: EasingName;
};

export type FocusWindow = { from: number; to: number; target: string; zoom: number };
export type ShakeWindow = { from: number; strength: number };
export type SpeedLinesWindow = { from: number; to: number; style: "radial" | "horizontal"; intensity: number; color?: string };
export type ImpactWindow = { from: number; frames: number; style: "flash" | "invert-hit" | "comic-burst" };

export type SfxCue = { src: string; at: number; volume: number; pan?: number };

export type SceneAmbience = {
  src: string;
  volume: number;
  fadeIn?: number;
  fadeOut?: number;
};

export type SceneData = {
  id: string;
  start: number;
  end: number;
  shot?: ShotType;
  location?: string;
  background: string | null;
  midground?: string | null;
  foreground?: string | null;
  foregroundBlur?: number;
  foregroundOpacity?: number;
  bgColor: string;
  blur: number;
  camera: Camera;
  cameraKeyframes?: CameraKeyframe[];
  safeZone?: boolean;
  motionBlur?: number;
  atmosphere: Atmosphere;
  atmosphereExtra?: Atmosphere[];
  lighting?: LightingPreset;
  vignette: number;
  transition: { type: TransitionType; frames: number };
  actors: ActorData[];
  props?: PropData[];
  focus: FocusWindow[];
  shakes: ShakeWindow[];
  speedLines?: SpeedLinesWindow[];
  impacts?: ImpactWindow[];
  sfx?: SfxCue[];
  ambience?: SceneAmbience;
};

export type LineEffect = {
  name: string;
  src: string;
  on: string;
  anim: EffectAnim;
  slot: EffectSlot;
  size: number;
};

export type LineData = {
  id: number;
  start: number;
  end: number;
  speakEnd: number;
  text: string;
  speaker: string | null;
  voiceRole?: string;
  scene: string;
  effects: LineEffect[];
  sfx: SfxCue[];
};

export type FilmData = {
  id: string;
  source: string;
  title: string;
  width: number;
  height: number;
  fps: number;
  durationInFrames: number;
  captions: { mode: "none" | "burn"; uppercase: boolean; color: string; stroke: string; size: number };
  titleCard: null | { text: string; subtitle: string; frames: number };
  logo: null | { src: string; corner: "tl" | "tr" | "bl" | "br"; size: number; opacity: number };
  music: null | { src: string; volume: number; duck: number };
  voiceTracks: Array<{ src: string; volume: number; speaker: string }>;
  mouthEnvelopes?: Record<string, number[]>; // per-frame 0..1 RMS amplitude from real synced audio
  mouthVisemes?: Record<string, string[]>; // optional per-frame viseme codes ("X"|"M"|"A"|"O"|"E")
  lipSyncMethod?: string;
  characters: Record<string, CharacterAsset>;
  scenes: SceneData[];
  lines: LineData[];
  speaking: Array<[number, number]>;
};
