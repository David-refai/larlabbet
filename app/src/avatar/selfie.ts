/* The profile selfie (David 2026-12-24): the pupil picks one of 30 round pictures of their own figure, each with its own expression, hands and a small drawn extra
   (hearts, a halo, tears ...). Like the picker in Snapchat, but our own figure and our own drawings. The chosen one is saved as a name (`selfie` in Look3 later) and drawn on the device.
   A selfie is a still: the body is a moment of a recorded clip (moves/clips), or standing with the hands held at a place on the face, which a two-joint reach finds (`reachTo`);
   the face is the muscles of moves/face.ts, the same ones the recordings move. Nothing is fetched for it beyond the figure itself. */
import * as THREE from "three";
import {hold, type Hand, type Pose} from "./moves/selfie";
import {mood, type Part} from "./moves/face";
import {studio, stage, pause, Figure3, type Data} from "./figure";
import {SELFIE} from "./selfies";
import type {Look3} from "./look";
import {stickers, type Sticker} from "./stickers";
import {props, type Prop} from "./props";

export type {Hand};
export type Selfie = Pose & {
  id: string; name: string;
  /* the face: 0 = still, 1 = clearly on (moves/face.ts). plain: the look's own expression gives way */
  face?: Partial<Record<Part, number>>; plain?: number;
  /* the figure's left and right eye pressed shut, as in a wink: both lids draw together and the skin folds round them (with lidL or lidR at 1) */
  press?: [number, number];
  /* drawn on top, in front of or behind the figure (stickers.ts) */
  add?: Sticker[];
  /* a tint over the skin: anger, cold */
  tint?: [string, number];
  /* made in 3D in the figure's light (props.ts) */
  props?: Prop[];
  /* how much is seen from top to bottom (m, else .62 for the face alone and .74 with hands), more air above the head (m), the body turned (degrees), the eyes look away */
  see?: number; room?: number; yaw?: number; away?: boolean;
  /* the middle of the picture beside the head (m, + = towards the figure's left), for a hand that is held out */
  cx?: number;
};

type Inside = {mesh: Record<string, THREE.Mesh>; rest: Record<string, THREE.Vector3>};
/* how high the head reaches with its hair, hat or head cloth (as the pieces lie at rest) */
function topOf(f: Figure3) {
  const {mesh} = f as unknown as Inside; let top = 1.66;
  for (const [n, m] of Object.entries(mesh)) if (/^(hair|hat|cover)-/.test(n) && m.visible) { const g = m.geometry; g.boundingBox || g.computeBoundingBox(); top = Math.max(top, g.boundingBox!.max.y); }
  return Math.min(top, 1.86);
}
/* the picture: a round frame with the head and shoulders, drawn twice as big and made smaller. Air above the head for what floats there */
export function selfieShot(f: Figure3, st: ReturnType<typeof studio>, look: Look3, s: Selfie, size: number, out = document.createElement("canvas")) {
  f.wear(look); hold(s); f.pose("selfie", 0); hold(null); f.root.rotation.y = (s.yaw || 0) * Math.PI / 180; f.root.updateMatrixWorld(true);
  const {rest} = f as unknown as Inside, top = topOf(f), added: THREE.Object3D[] = [], hands = !!(s.L || s.R || s.clip);
  props(s.props || [], (o, on, at = [0, 0, 0]) => {
    if (on === "world") { const a = f.bones.handL.getWorldPosition(new THREE.Vector3()), b = f.bones.handR.getWorldPosition(new THREE.Vector3()); o.position.copy(a).add(b).multiplyScalar(.5).add(new THREE.Vector3(...(at || [0, .055, .05]) as [number, number, number])); st.s.add(o); }
    else if (on === "head") { o.position.set(at[0], at[1], at[2]).sub(rest.head); f.bones.head.add(o); } else f.bones[on].add(o);
    added.push(o);
  }, top, !!look.glass);
  const H = f.bones.head.getWorldPosition(new THREE.Vector3()), k = f.bones.head.getWorldScale(new THREE.Vector3()).y, see = (s.see || (hands ? .76 : .68)) * k, dist = see / 2 / Math.tan(10 * Math.PI / 180);
  const crown = f.bones.head.localToWorld(new THREE.Vector3(0, top - rest.head.y + (s.room || 0), 0)), y = crown.y + .075 * k - see * .5;
  st.r.setSize(size * 2, size * 2, false); st.cam.aspect = 1; st.cam.updateProjectionMatrix(); const X = H.x + (s.cx || 0) * k; st.cam.position.set(X, y + .02 * dist, dist); st.cam.lookAt(X, y, 0); st.cam.updateMatrixWorld();
  /* the eyes on the one who looks, unless the selfie says where they look */
  const face = {...s.face}; if (face.side == null && face.rise == null && !s.away) { const v = f.bones.head.worldToLocal(st.cam.position.clone()).sub(new THREE.Vector3(0, 1.4965, .07).sub(rest.head)); face.side = Math.max(-.4, Math.min(.4, Math.atan2(v.x, v.z))); face.rise = Math.max(-.26, Math.min(.26, Math.atan2(v.y, Math.hypot(v.x, v.z)))); }
  f.face(mood(face), undefined, s.plain ?? 0, s.press);
  st.r.setClearColor(0x000000, 0); st.r.render(st.s, st.cam);
  for (const o of added) { o.removeFromParent(); o.traverse(x => { const m = x as THREE.Mesh; m.geometry?.dispose(); ([] as THREE.Material[]).concat(m.material || []).forEach(q => { (q as THREE.MeshPhysicalMaterial).map?.dispose(); q.dispose(); }); }); }
  out.width = out.height = size; const g = out.getContext("2d")!; g.save(); g.beginPath(); g.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2); g.clip();
  const bg = g.createLinearGradient(0, 0, 0, size); bg.addColorStop(0, "#eef0f4"); bg.addColorStop(1, "#dfe3ea"); g.fillStyle = bg; g.fillRect(0, 0, size, size);
  const spots = places(f, st.cam, size), [behind, front] = stickers(s.add || []);
  behind(g, spots, size); g.imageSmoothingQuality = "high";
  if (s.tint) {
    /* a colour over the face and the neck only (cold, angry), laid on the figure's own pixels */
    const t = document.createElement("canvas"); t.width = t.height = size; const x = t.getContext("2d")!; x.imageSmoothingQuality = "high"; x.drawImage(st.r.domElement, 0, 0, size, size);
    x.globalCompositeOperation = "source-atop"; const [c, a] = s.tint, K = spots.scale, e = [(spots.eyeL[0] + spots.eyeR[0]) / 2, (spots.eyeL[1] + spots.eyeR[1]) / 2], d = [(spots.chin[0] - e[0]) / .14, (spots.chin[1] - e[1]) / .14];
    /* on the cheeks, the forehead and the nose, each fading out, so the face keeps its own shape and colour between them */
    for (const [px, py, r, w] of [[spots.eyeL[0] + d[0] * .055, spots.eyeL[1] + d[1] * .055, .06, 1], [spots.eyeR[0] + d[0] * .055, spots.eyeR[1] + d[1] * .055, .06, 1], [e[0] - d[0] * .03, e[1] - d[1] * .03, .05, .7], [e[0] + d[0] * .05, e[1] + d[1] * .05, .035, .7]]) {
      const q = x.createRadialGradient(px, py, 0, px, py, r * K); q.addColorStop(0, c); q.addColorStop(.5, c + "99"); q.addColorStop(1, c + "00"); x.globalAlpha = a * w; x.fillStyle = q; x.fillRect(0, 0, size, size); }
    g.drawImage(t, 0, 0);
  } else g.drawImage(st.r.domElement, 0, 0, size, size);
  front(g, spots, size); g.restore(); return out;
}
/* where the stickers go: the eyes, the top of the head, the mouth, the chin, in pixels of the picture, and how big the head is there */
export type Spots = {eyeL: number[]; eyeR: number[]; top: number[]; mouth: number[]; chin: number[]; head: number[]; scale: number; roll: number};
function places(f: Figure3, cam: THREE.Camera, size: number): Spots {
  const at = (x: number, y: number, z: number) => { const o = f.bones.head.localToWorld(new THREE.Vector3(x, y, z).sub((f as unknown as Inside).rest.head)).project(cam); return [(o.x + 1) / 2 * size, (1 - o.y) / 2 * size]; };
  const eyeL = at(.0645, 1.4965, .085), eyeR = at(-.0645, 1.4965, .085), top = at(0, 1.66, 0), a = at(0, 1.50, .08), b = at(.1, 1.50, .08);
  return {eyeL, eyeR, top, mouth: at(0, 1.395, .095), chin: at(0, 1.355, .08), head: at(0, 1.50, .0), scale: Math.hypot(b[0] - a[0], b[1] - a[1]) / .1, roll: Math.atan2(eyeL[1] - eyeR[1], eyeL[0] - eyeR[0])};
}
export type {Data};

/* ---------- for the app ---------- */
/* the picked selfie as the profile picture: the look's own figure in the booth of figure.ts, so nothing more is fetched or compiled. Null when the look has none */
export async function selfieFace(d: Data, l: Look3, size = 256): Promise<string | null> {
  const s = SELFIE[l.selfie]; if (!s) return null; const {st, f} = await stage(d, l); return selfieShot(f, st, l, s, size).toDataURL("image/webp", .9);
}
/* every selfie of a look as a small picture, one at a time with a breath between, so the page stays alive: `each` gets them as they are ready. `stop()` true ends it */
/* `next` names the one to draw now (the page asks for those in view first) and ends the round with nothing */
export async function selfieThumbs(d: Data, l: Look3, next: () => Selfie | undefined, size: number, each: (id: string, src: string) => void, stop: () => boolean) {
  for (let s = next(); s && !stop(); s = next()) { const {st, f} = await stage(d, l); if (stop()) return; each(s.id, selfieShot(f, st, l, s, size).toDataURL("image/webp", .86)); await pause(); }
}
export {SELFIES} from "./selfies";
