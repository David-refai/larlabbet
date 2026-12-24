/* The profile selfie (David 2026-12-24): the pupil picks one of 30 round pictures of their own figure, each with its own expression, hands and a small drawn extra
   (hearts, a halo, tears ...). Like the picker in Snapchat, but our own figure and our own drawings. The chosen one is saved as a name (`selfie` in Look3 later) and drawn on the device.
   A selfie is a still: the body is a moment of a recorded clip (moves/clips), or standing with the hands held at a place on the face, which a two-joint reach finds (`reachTo`);
   the face is the muscles of moves/face.ts, the same ones the recordings move. Nothing is fetched for it beyond the figure itself. */
import * as THREE from "three";
import {GESTURES, type Rig} from "./moves";
import {fingers, type Grip} from "./moves/hands";
import {play} from "./moves/clip";
import {CLIPS} from "./moves/gestures";
import {mood, type Part} from "./moves/face";
import {studio, Figure3, type Data} from "./figure";
import type {Look3} from "./look";
import {stickers, type Sticker} from "./stickers";

type Side = "L" | "R";
/* a hand held at a place: `at` from the head's joint, in the head's own directions (x = the figure's left, y up, z to the front), in metres;
   `point` = where the fingers go, `palm` = where the palm faces (both in the head's directions), `grip` = the fingers (hands.ts), `pole` = where the elbow goes */
export type Hand = {at: [number, number, number]; point: [number, number, number]; palm: [number, number, number]; grip?: Grip; pole?: [number, number, number]};
export type Selfie = {
  id: string; name: string;
  /* a moment of a recorded gesture, laid under everything else */
  clip?: [keyof typeof CLIPS, number];
  /* the head: down (+) / up, turn to the figure's left (+), tilt to its left shoulder (+), radians, shared over neck and head */
  head?: [number, number, number];
  L?: Hand; R?: Hand;
  /* the face: 0 = still, 1 = clearly on (moves/face.ts). plain: the look's own expression gives way */
  face?: Partial<Record<Part, number>>; plain?: number;
  /* drawn on top, in front of or behind the figure (stickers.ts) */
  add?: Sticker[];
  /* a tint over the skin: anger, cold */
  tint?: [string, number];
};

const v = new THREE.Vector3(), w = new THREE.Vector3(), u = new THREE.Vector3(), q = new THREE.Quaternion(), p = new THREE.Quaternion(), m = new THREE.Matrix4(), n = new THREE.Matrix4();
/* a joint's place and turn in the figure's own space, from what its parents hold now */
function frame(b: THREE.Object3D, pos: THREE.Vector3, rot: THREE.Quaternion) {
  const chain: THREE.Object3D[] = []; for (let o: THREE.Object3D | null = b; o && (o as THREE.Bone).isBone; o = o.parent) chain.unshift(o);
  pos.set(0, 0, 0); rot.identity(); for (const o of chain) { pos.add(v.copy(o.position).applyQuaternion(rot)); rot.multiply(o.quaternion); }
}
const P = (): [THREE.Vector3, THREE.Quaternion] => [new THREE.Vector3(), new THREE.Quaternion()];
const [hp, hq] = P(), [ap, aq] = P(), [pp, pq] = P(), [ep, eq] = P();
/* turns that bring the arm's wrist to `to` (figure space), the elbow towards `pole`, and the hand to point and palm */
function reachTo(r: Rig, s: Side, to: THREE.Vector3, pole: THREE.Vector3, point: THREE.Vector3, palm: THREE.Vector3) {
  const {b, rest} = r, arm = b["arm" + s], fore = b["fore" + s], hand = b["hand" + s];
  const l1 = rest["fore" + s].distanceTo(rest["arm" + s]), l2 = rest["hand" + s].distanceTo(rest["fore" + s]);
  frame(arm.parent!, pp, pq); ap.copy(arm.position).applyQuaternion(pq).add(pp);
  const d = Math.min(Math.max(w.copy(to).sub(ap).length(), Math.abs(l1 - l2) + .01), l1 + l2 - .002), dir = w.normalize(), a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const side = u.copy(pole).sub(v.copy(dir).multiplyScalar(pole.dot(dir))).normalize(), elbow = ep.copy(ap).addScaledVector(dir, a).addScaledVector(side, h), wrist = new THREE.Vector3().copy(ap).addScaledVector(dir, d);
  /* the upper arm: from its own direction at rest to the elbow */
  const r1 = v.copy(rest["fore" + s]).sub(rest["arm" + s]).normalize(), t1 = u.copy(elbow).sub(ap).normalize();
  arm.quaternion.copy(pq).invert().multiply(q.setFromUnitVectors(r1, t1));
  frame(fore.parent!, pp, pq); const r2 = v.copy(rest["hand" + s]).sub(rest["fore" + s]).normalize(), t2 = u.copy(wrist).sub(elbow).normalize();
  fore.quaternion.copy(pq).invert().multiply(q.setFromUnitVectors(r2, t2));
  /* the hand: at rest the fingers hang down and the palm faces the body */
  frame(hand.parent!, pp, pq); const F0 = new THREE.Vector3(0, -1, .18).normalize(), N0 = new THREE.Vector3(s === "L" ? -1 : 1, 0, 0);
  const basis = (f: THREE.Vector3, nn: THREE.Vector3, out: THREE.Matrix4) => { const F = f.clone().normalize(), N = nn.clone().sub(F.clone().multiplyScalar(nn.dot(F))).normalize(); return out.makeBasis(F, N, F.clone().cross(N)); };
  const R = basis(point, palm, m).multiply(basis(F0, N0, n).invert()); p.setFromRotationMatrix(R); hand.quaternion.copy(pq).invert().multiply(p);
}
/* the head's directions -> the figure's */
function fromHead(r: Rig, x: number[], out: THREE.Vector3, dir = false) { frame(r.b.head, hp, hq); out.set(x[0], x[1], x[2]).applyQuaternion(hq); return dir ? out : out.add(hp); }

let now: Selfie | null = null;
/* the selfie as a move, laid over standing like any gesture, so the feet stay and the arms are spread along by twist() afterwards */
function selfieMove(r: Rig) {
  const s = now; if (!s) return;
  if (s.clip) play(r, CLIPS[s.clip[0]], s.clip[1]);
  if (s.head) { const [x, y, z] = s.head; for (const [j, k] of [["neck", .45], ["head", .55]] as const) r.b[j].quaternion.multiply(q.setFromEuler(new THREE.Euler(x * k, y * k, z * k))); }
  for (const side of ["L", "R"] as Side[]) {
    const h = s[side]; if (!h) continue; const k = side === "L" ? 1 : -1;
    const to = fromHead(r, h.at, new THREE.Vector3()), pole = fromHead(r, h.pole || [k * .8, -.5, -.3], new THREE.Vector3(), true).normalize();
    reachTo(r, side, to, pole, fromHead(r, h.point, new THREE.Vector3(), true), fromHead(r, h.palm, new THREE.Vector3(), true));
    fingers(r, side, h.grip || {});
  }
}
(GESTURES as Record<string, unknown>).selfie = selfieMove;

/* the picture: a round frame, the head and shoulders, drawn twice as big and made smaller */
export function selfieShot(f: Figure3, st: ReturnType<typeof studio>, look: Look3, s: Selfie, size: number, out = document.createElement("canvas")) {
  now = s; f.wear(look); f.pose("selfie" as never, 0); now = null;
  f.face(mood(s.face || {}), undefined, s.plain ?? 0);
  f.root.rotation.y = 0; f.root.updateMatrixWorld(true);
  const H = f.bones.head.getWorldPosition(new THREE.Vector3()), see = .72, dist = see / 2 / Math.tan(10 * Math.PI / 180), y = H.y + .075;
  st.r.setSize(size * 2, size * 2, false); st.cam.aspect = 1; st.cam.updateProjectionMatrix(); st.cam.position.set(H.x, y + .02 * dist, dist); st.cam.lookAt(H.x, y, 0); st.cam.updateMatrixWorld();
  st.r.setClearColor(0x000000, 0); st.r.render(st.s, st.cam);
  out.width = out.height = size; const g = out.getContext("2d")!; g.save(); g.beginPath(); g.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2); g.clip();
  g.fillStyle = "#e9ebf0"; g.fillRect(0, 0, size, size);
  const spots = places(f, st.cam, size), [behind, front] = stickers(s.add || []);
  behind(g, spots, size); g.imageSmoothingQuality = "high";
  if (s.tint) {
    /* a colour over the face and the neck only (cold, angry), laid on the figure's own pixels */
    const t = document.createElement("canvas"); t.width = t.height = size; const x = t.getContext("2d")!; x.imageSmoothingQuality = "high"; x.drawImage(st.r.domElement, 0, 0, size, size);
    x.globalCompositeOperation = "source-atop"; const [c, a] = s.tint, [hx, hy] = [spots.head[0], (spots.head[1] + spots.chin[1]) / 2], R = spots.scale * .2, q = x.createRadialGradient(hx, hy, R * .2, hx, hy, R);
    q.addColorStop(0, c); q.addColorStop(1, "transparent"); x.globalAlpha = a; x.fillStyle = q; x.fillRect(0, 0, size, size); g.drawImage(t, 0, 0);
  } else g.drawImage(st.r.domElement, 0, 0, size, size);
  front(g, spots, size); g.restore(); return out;
}
/* where the stickers go: the eyes, the top of the head, the mouth, the chin, in pixels of the picture, and how big the head is there */
export type Spots = {eyeL: number[]; eyeR: number[]; top: number[]; mouth: number[]; chin: number[]; head: number[]; scale: number; roll: number};
function places(f: Figure3, cam: THREE.Camera, size: number): Spots {
  const at = (x: number, y: number, z: number) => { const o = f.bones.head.localToWorld(new THREE.Vector3(x, y, z).sub((f as unknown as {rest: Record<string, THREE.Vector3>}).rest.head)).project(cam); return [(o.x + 1) / 2 * size, (1 - o.y) / 2 * size]; };
  const eyeL = at(.0645, 1.4965, .085), eyeR = at(-.0645, 1.4965, .085), top = at(0, 1.66, 0), a = at(0, 1.50, .08), b = at(.1, 1.50, .08);
  return {eyeL, eyeR, top, mouth: at(0, 1.395, .095), chin: at(0, 1.355, .08), head: at(0, 1.50, .0), scale: Math.hypot(b[0] - a[0], b[1] - a[1]) / .1, roll: Math.atan2(eyeL[1] - eyeR[1], eyeL[0] - eyeR[0])};
}
export type {Data};
