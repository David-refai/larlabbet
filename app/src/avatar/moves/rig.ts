/* What every move gets: the joints and a few helpers. A move only turns joints, so everything that follows the skeleton
   (skin, hair, clothes, hats, glasses, earrings, head cloths) moves with it without knowing about the move. */
import type * as THREE from "three";

export type Side = "L" | "R";
export type Rig = {
  b: Record<string, THREE.Bone>;
  rest: Record<string, THREE.Vector3>;
  /* grades 7-9: g = 1 for the girl's body, m = 1 for the boy's; near = how far a leg leans towards the other; wide = how far the arms are held out from a wider build */
  g: number; m: number; near: number; wide: number;
  /* shorter steps in a skirt */
  stride: number;
  /* where the viewer is, seen from the figure: radians round the up axis, 0 = straight in front, + = to the figure's left */
  you: number;
  rx(n: string, x: number, y?: number, z?: number): void;
  arm(side: Side, x: number, out: number, y?: number): void;
  bend(n: "foreL" | "foreR", x: number, inn?: number): void;
  /* how far a wider build or a bag holds this arm out (radians) */
  out(side: Side): number;
  /* for moves that lift the feet: how far each ankle is from where it stood, and how the foot is turned. Else the feet stay (legs.ts) */
  foot: Record<Side, {way: THREE.Vector3; turn: THREE.Quaternion}>;
  /* for hands that touch the figure (touch.ts): everything it wears and its skin, in the stance, and how much larger the head is than in the file */
  worn?(): Record<string, THREE.BufferGeometry>; skull?: number;
};
/* a move: t in seconds since it began */
export type Move = (r: Rig, t: number) => void;

/* 0 below a, 1 above b, and a soft way between them */
export const soft = (a: number, b: number, x: number) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
/* 0 .. 1 with a soft start and end (also soft in speed, so a move never starts or stops with a jerk) */
export const ease = (x: number) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (x * (6 * x - 15) + 10);
/* how much of a move that lasts `len` seconds is on at t: in over `a`, out over `z` */
export const swell = (t: number, len: number, a = .35, z = .45) => Math.min(ease(t / a), ease((len - t) / z));
