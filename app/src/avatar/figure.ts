/* The pupil's own figure in 3D (three.js). The meshes come from tools/avatar and lie packed in body/avatar/, a file for each piece: one skeleton, the skin,
   and separate pieces for hair, clothes and glasses that all follow the same skeleton. A look is a small record of choices,
   so it is cheap to store, to sync and later to show for a friend. */
import * as THREE from "three";
import {liftBag, overBag} from "./bags";
import {layStraps, unpress, type Strap} from "./straps";
import {mate} from "./bagshade";
import {armed, beside} from "./beside";
import {wrist, type Wrist} from "./wrist";
import {seat, setPhones, underCloth, underPhones, type Seat} from "./phones";
import {seenRings} from "./rings";
import {tip, tipFor, underPeak} from "./peak";
import {THIN, relit, tuckIn, type Rise} from "./tuck";
import {twin} from "./twin";
import {intoBoot, LACE, onBed, overBoot, overShoe, shin, type Bed, type Hall, type Hem} from "./hems";
import {apart} from "./apart";
import {SKIN, HAIRC, EYEC, CLOTH, HIDE, FRAME, HEIGHT, BEARD_IDS, BODIES, COVER_PIECE, KINDS, noRings, underChin, type Look3} from "./look";
import {eyeMaterial, eyePicture, facePicture, irisRoom, type Eye, type EyeUniforms, type Marks} from "./paint";
import {Mimic, ways, whole, type Net} from "./mimic";
import {Veil, lining, sides} from "./veil";
import {ISLES, ground} from "./ground";
import {material, scalp, dimmed, shadowOf, uni, type Kind} from "./shade";
import {MATT, sidelight, type Stuff} from "./fabric";
import type {Shot} from "./trip";
import {beardGeometry, onSkin, stubble, BURNS, type BeardInfo} from "./beard";
import {curlGeometry, type Curls} from "./curls";
import {Lashes, MASCARA} from "./lashes";
import {markPicture} from "./brands";
import {AWAY, BASES, CAPS, GESTURES, LINE, MORE, PART, PLAIN, Around, along, breathe, carry, cupped, feeling, upright, gripAt, hangFrom, folded, joined, LAST, lifted, ROUND as LOOPS, mood, onRoad, onShoulders, reach, Skirt, stance, stanceOf, stands, twist, type Base, type Gesture, type Hold, type Layer, type Mood, type Asks, type Rig, type Under} from "./moves";
export type {Layer} from "./moves";
export {Life} from "./moves";

type MeshInfo = {n: number; t: number; lo: number[]; sc: number[]; p: number; c: number; i: number; nm?: number; si?: number; sw?: number; uv?: number; us?: number[]; al?: number; f?: number; fl?: number[]; bone?: string; parts?: [string, number, number][]; twin?: 1; mo?: Record<string, [number, number, number, number, number?]>; locks?: Locks[]; beard?: BeardInfo; curls?: Curls[]};
/* a group of locks of hair: m paths of n points, k points round each lock, in = an inner layer, f = hangs free, so that no hat presses it; the numbers are explained in tools/avatar/hair.py */
type Locks = {m: number; n: number; k: number; tip: number[]; w: number; h: number; lo: number[]; sc: number[]; p: number; nm: number; x: number; q: number; c?: number; flip?: number; in?: number; f?: number; s?: number; turn?: number; braid?: number};
type Item = {rise?: Rise; slot: string; mat: string; stuff?: Stuff; dye?: string[]; probes?: number[][]; trunk?: number[]; straps?: Strap[]; carry?: number[]; duo?: string; pal?: string[]; hem?: Hem; web?: number; bed?: Bed; hall?: Hall; arms?: number[]; hides?: string[]; seam?: number[]; shine?: number; line?: number[][]; scalp?: number[]; dim?: number; tuck?: boolean; tail?: number; fringe?: number; ears?: number; rim?: number[]; fit?: (number | null)[]; peak?: number[]; drop?: number; knot?: number[]; logo?: string; tint?: string; dark?: number; bare?: number; cap?: number; hang?: number[]; gown?: number; knobs?: [number, number][]; rings?: Record<string, number[]>; hood?: number; stride?: number; /* a long coat: how far down it reaches and how much room there is for a skirt under it */ over?: number[]; /* where its hem is, in tenths of a millimetre, in 24 directions round the body from the front over the left side: it shades what is under it */ edge?: number[]; of?: string; with?: [string, string?, string?, Stuff?][]};
/* the skull every few degrees (tools/avatar/hats.py), to press hair under a hat */
type Skull = {R: number[]; rows: number; cols: number; step: number; c: number[]};
type Head = {meshes: Record<string, MeshInfo>; bones: [string, string | null, number[]][]; items: Record<string, Item>; marks: Marks; eyes: Eye[]; lean: number[]; skull?: Skull; hips?: Hips; files?: Record<string, [string, number[]]>; size?: number; in?: Record<string, string>};
/* fetches a piece's file: its name, and the mark that changes with what is in it */
type Get = (file: string, mark: string) => Promise<ArrayBuffer>;
export type Data = {h: Head; raw: Uint8Array; geo: Record<string, THREE.BufferGeometry>; get?: Get; here: Set<string>; coming: Record<string, Promise<void>>};

/* arrays are stored as differences to the row before, with the byte planes apart (tools/avatar/pack.py) */
function rows(raw: Uint8Array, at: number, n: number, k: number, bytes: 1 | 2) {
  const out = bytes === 2 ? new Uint16Array(n * k) : new Uint8Array(n * k), N = n * k;
  for (let c = 0; c < k; c++) for (let i = 0, v = 0; i < n; i++) { const s = c * n + i; v += raw[at + s] + (bytes === 2 ? raw[at + N + s] * 256 : 0); v &= bytes === 2 ? 65535 : 255; out[i * k + c] = v; }
  return out;
}
const unzip = (b: ArrayBuffer) => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
/* the first file says what there is and where it lies (`files`); with one large file of everything (tools/avatar/view.mjs) nothing more is fetched */
export async function unpack(b: ArrayBuffer, get?: Get): Promise<Data> {
  const all = await unzip(b), n = new DataView(all).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(all, 4, n))) as Head;
  /* the same shape as another piece, only drawn differently: what its row does not say is as for the other one (hood, stride, seams) */
  for (const [id, it] of Object.entries(h.items)) if (it.of) { h.meshes[id] = h.meshes[it.of]; h.items[id] = {...h.items[it.of], ...it}; }
  return {h, raw: h.files ? new Uint8Array(h.size!) : new Uint8Array(all, 4 + n), geo: {}, get, here: new Set(), coming: {}};
}
const shapeOf = (h: Head, name: string) => h.items[name]?.of || name, fileOf = (h: Head, name: string) => { const n = shapeOf(h, name); return h.in?.[n] || n; };
/* the moves a face is made of: eye3, nose7, chinB2 (cheekbones), chinJ1 (jawline), chinD1 (dimples), see faces.py */
const faceOf = (l: Look3) => [...(["eye", "mouth", "lips", "face", "chin", "nose"] as const).filter(k => l[k]).map(k => k + l[k]), ...l.bone ? ["chinB" + l.bone] : [], ...l.jaw ? ["chinJ" + l.jaw] : [], ...l.dimple ? ["chinD1"] : []];
/* how much of a chin or a jaw a face takes. A face with a small chin of its own (Smal, Hjärta, Diamant) takes only part of a chin that is narrower still (Spetsig, Liten, Lång), or the two together end in a needle,
   and only part of the broad one, or it stands out below the cheeks like a step. The full face (Fyllig) takes part of the marked jaw, or its corners stand out */
const CHIN_SHARE: Record<number, Record<number, number>> = {2: {1: .35, 3: .5, 5: .35, 6: .35}, 4: {1: .35, 3: .6, 5: .35, 6: .35}, 7: {1: .5, 3: .35, 5: .5, 6: .5}};
const chinShare = (l: Look3) => CHIN_SHARE[l.face]?.[l.chin] ?? 1, jawShare = (l: Look3) => l.face === 8 && l.jaw === 2 ? .6 : 1;
/* those that only some faces have lie in files of their own, with the shut eye beside the eye (tools/avatar/pack.py) */
const moveFile = (h: Head, key: string) => { const f = "skin-" + key.replace("shut", "eye"); return h.files?.[f] ? f : ""; };
function moveOf(d: Data, name: string, key: string) { const f = fileOf(d.h, name) === "skin" && moveFile(d.h, key); if (f && !d.here.has(f)) throw new Error(f + " has not been fetched (`need`)"); return d.h.meshes[name].mo![key]; }
/* the files a look is made of */
export const files = (d: Data, l: Look3) => [...new Set([...chosen(d.h, l).on.map(n => fileOf(d.h, n)), ...faceOf(l).map(k => moveFile(d.h, k)).filter(Boolean)])];
const missing = (d: Data, name: string) => { const f = fileOf(d.h, name); return d.h.files?.[f] && !d.here.has(f) ? f : ""; };
async function bring(d: Data, f: string) {
  try {
    const [mark, at] = d.h.files![f], b = new Uint8Array(await unzip(await d.get!(f, mark))); if (at.reduce((a, q, i) => a + (i % 2 ? q : 0), 0) !== b.length) throw new Error(f + " is from another version");
    for (let i = 0, o = 0; i < at.length; o += at[i + 1], i += 2) d.raw.set(b.subarray(o, o + at[i + 1]), at[i]);
    d.here.add(f);
  } finally { delete d.coming[f]; }
}
/* fetches what a look has on and nobody has worn before. Null when everything is here, so that it can be put on at once */
export function need(d: Data, l: Look3): Promise<unknown> | null {
  const more = files(d, l).filter(f => d.h.files?.[f] && !d.here.has(f)); return more.length ? Promise.all(more.map(f => d.coming[f] ||= bring(d, f))) : null;
}
const signed = (a: ArrayLike<number> & {buffer: ArrayBufferLike}) => new Int8Array(a.buffer);
const buf = (a: THREE.TypedArray, k: number, norm = false) => new THREE.BufferAttribute(a, k, norm);
/* a piece is unpacked the first time somebody puts it on; all figures share what never changes */
export function geometry(d: Data, name: string): THREE.BufferGeometry {
  name = shapeOf(d.h, name); if (d.geo[name]) return d.geo[name]; if (missing(d, name)) throw new Error(name + " has not been fetched (`need`)");
  const m = d.h.meshes[name]; if (m.beard) return d.geo[name] = beardGeometry((at, n, k, b) => rows(d.raw, at, n, k, b), m.beard, geometry(d, "skin"));
  if (m.curls) return d.geo[name] = curlGeometry((at, n, k, b) => rows(d.raw, at, n, k, b), m.curls);
  const g = m.locks ? hairLocks(d.raw, m.locks) : new THREE.BufferGeometry();
  if (!m.locks) {
    const raw = d.raw, q = rows(raw, m.p, m.n, 3, 2), pos = new Float32Array(m.n * 3);
    for (let i = 0; i < pos.length; i++) pos[i] = m.lo[i % 3] + q[i] / 65536 * m.sc[i % 3];
    g.setAttribute("position", buf(pos, 3)); g.setAttribute("rest", buf(pos, 3)); g.setAttribute("tint", buf(rows(raw, m.c, m.n, 4, 1), 4, true));
    if (m.si != null) { g.setAttribute("skinIndex", buf(rows(raw, m.si, m.n, 4, 1), 4)); g.setAttribute("skinWeight", buf(rows(raw, m.sw!, m.n, 4, 1), 4, true)); }
    g.setAttribute("huv", m.uv == null ? buf(new Uint8Array(m.n * 2), 2, true) : m.us ? buf(Float32Array.from(rows(raw, m.uv, m.n, 2, 2), (v, i) => m.us![i % 2 * 2] + v / 65535 * m.us![i % 2 * 2 + 1]), 2) : buf(rows(raw, m.uv, m.n, 2, 2), 2, true));
    /* loose clothes lie in folds: `cut` is where each point lay before the cloth fell. Seams, stripes and prints are drawn there, so that they follow the folds */
    if (m.f != null) { const q = rows(raw, m.f, m.n, 3, 2), c = new Float32Array(m.n * 3), l = m.fl!; for (let i = 0; i < c.length; i++) c[i] = l[i % 3] + q[i] / 65536 * l[3 + i % 3]; g.setAttribute("cut", buf(c, 3)); } else g.setAttribute("cut", g.getAttribute("rest"));
    if (m.al != null) { const q = signed(rows(raw, m.al, m.n, 3, 1)), l = new Int8Array(m.n * 4); for (let i = 0; i < q.length; i++) l[Math.floor(i / 3) * 4 + i % 3] = q[i]; g.setAttribute("along", buf(l, 4, true)); }
    g.setIndex(buf(rows(raw, m.i, m.t, 1, 2), 1)); if (m.nm != null) g.setAttribute("normal", buf(signed(rows(raw, m.nm, m.n, 3, 1)), 3, true)); else g.computeVertexNormals(); if (m.twin) twin(g, m.parts, d.h.bones); if (m.si != null) along(d.h.bones, g, /^(skin$|top-|dress-|suit-)/.test(name), /^(top|dress|suit)-/.test(name), m.parts);
    if (name === "skin") { g.userData.wrist = wrist(g, m.parts!, d.h.bones); g.userData.shin = shin(g, m.parts!); }
  }
  return d.geo[name] = g;
}
/* hair: flat, tapering locks laid along the stored paths (the same sums as `lay` in tools/avatar/hair.py). huv = metres across the lock and along it, so that a hair is equally thin
   in a wide lock and in a narrow one; along = which way the hairs run, and how near the edge of the lock a point is. c.s = how much of the normal comes from the calm shape of the
   whole head of hair (1) instead of the lock itself (0): the light then falls over the hair as a whole, and not on each lock as if it were a tube.
   c.turn = a loc: round all the way and not flat at the back, and the hairs wind round it (metres across for each metre along), so that it looks rolled; the light shows every knot in it.
   c.braid = a thin plait, also round: there is a grain on each side for every two points along it, half a step apart, so its outline is notched; the shader draws the grains (huv = 10 + the place across it, -1..1, and grains from the root) */
const INNER = 1, SINGLE = 2, FREE = 4, LONG = 8; /* what a point of the hair belongs to (`underHat`): an inner layer, a single hair, something that hangs free, a lock that ends below the mouth */
function hairLocks(raw: Uint8Array, groups: Locks[]) {
  let nv = 0, ni = 0; for (const c of groups) { nv += c.m * c.n * (c.c ? 1 : c.k + 1); ni += (c.c ? c.m / c.c * (c.c - 1) : c.m * c.k) * (c.n - 1) * 6; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), tan = new Int8Array(nv * 4), uv = new Float32Array(nv * 2), tint = new Uint8Array(nv * 4), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  const T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), q3 = new THREE.Vector3(), what = new Uint8Array(nv); let v = 0, o = 0;
  for (const c of groups) {
    const calm = c.s || 0; what.fill(c.f ? FREE : c.in ? INNER : !c.c && c.w < .003 ? SINGLE : 0, v, v + c.m * c.n * (c.c ? 1 : c.k + 1));
    const smooth = (t: number) => { const s = Math.max(0, Math.min(1, (t - c.tip[0]) / (c.tip[1] - c.tip[0]))); return s * s * (3 - 2 * s) * 255; };
    if (c.c) {
      /* a sheet: c.c columns side by side; the light comes from the shape itself */
      const K = c.c, q = rows(raw, c.p, c.m * c.n, 3, 2), x = rows(raw, c.x, c.m * c.n, 1, 1), a = rows(raw, c.q, c.m / K, 3, 1), v0 = v, s = c.flip ? -1 : 1, P = (k: number, j: number, r: number) => pos[(v0 + k * c.n + j) * 3 + r], mid = c.n >> 1;
      for (let i = 0; i < q.length; i++) pos[v0 * 3 + i] = c.lo[i % 3] + q[i] / 65536 * c.sc[i % 3];
      for (let i = 0, u = 0; i < c.m; i++) { const l = Math.floor(i / K), k = i % K; u = k ? u + Math.hypot(P(i, mid, 0) - P(i - 1, mid, 0), P(i, mid, 1) - P(i - 1, mid, 1), P(i, mid, 2) - P(i - 1, mid, 2)) : 0;
        for (let j = 0, far = 0; j < c.n; j++, v++) {
          const e = Math.max(j - 1, 0), f = Math.min(j + 1, c.n - 1), g = k ? i - 1 : i, h = k < K - 1 ? i + 1 : i; if (j) far += Math.hypot(P(i, j, 0) - P(i, j - 1, 0), P(i, j, 1) - P(i, j - 1, 1), P(i, j, 2) - P(i, j - 1, 2));
          T.set(P(i, f, 0) - P(i, e, 0), P(i, f, 1) - P(i, e, 1), P(i, f, 2) - P(i, e, 2)).normalize(); B.set(P(h, j, 0) - P(g, j, 0), P(h, j, 1) - P(g, j, 1), P(h, j, 2) - P(g, j, 2)); N.crossVectors(B, T).normalize().multiplyScalar(s);
          for (let r = 0; r < 3; r++) { nor[v * 3 + r] = N.getComponent(r); tan[v * 4 + r] = T.getComponent(r) * 127; }
          uv[v * 2] = u; uv[v * 2 + 1] = far; tint[v * 4] = x[i * c.n + j]; tint[v * 4 + 1] = smooth(j / (c.n - 1)); tint[v * 4 + 2] = a[l * 3]; tint[v * 4 + 3] = a[l * 3 + 1];
          if (j && k) { const y = v - 1, z = v - c.n; for (const w of c.flip ? [z - 1, v, y, z - 1, z, v] : [z - 1, y, v, z - 1, v, z]) idx[o++] = w; }
        } }
      continue;
    }
    const F = c.k - 2, X: number[] = [], Y: number[] = [], E: number[] = [], turn = c.turn || 0, wind = Math.hypot(1, turn);
    if (turn || c.braid) for (let k = 0; k <= c.k; k++) { const a = (k / c.k - .25) * 2 * Math.PI; X.push(Math.cos(a)); Y.push(Math.sin(a)); E.push(Y[k] < 0 ? -1 : -Math.abs(X[k])); }
    else for (let k = 0; k <= c.k; k++) { const j = k % c.k, a = -.12 + (Math.PI + .24) * j / (F - 1), s = Math.sin(a); X.push(j < F ? Math.cos(a) : j === F ? -.5 : .5); Y.push(j < F ? (s > 0 ? s : s * .6) : -.55); E.push(j < F ? 1 - 2 * j / (F - 1) : j === F ? -1 : 1); }
    const q = rows(raw, c.p, c.m * c.n, 3, 2), nm = signed(rows(raw, c.nm, c.m * c.n, 3, 1)), x = rows(raw, c.x, c.m * c.n, 3, 1), a = rows(raw, c.q, c.m, 3, 1), P = new Float32Array(q.length);
    for (let i = 0; i < P.length; i++) P[i] = c.lo[i % 3] + q[i] / 65536 * c.sc[i % 3];
    for (let i = 0; i < c.m; i++) { if (P[(i * c.n + c.n - 1) * 3 + 1] < 1.45) for (let j = 0, u = c.n * (c.k + 1); j < u; j++) what[v + j] |= LONG;
      let wide = 0; for (let j = 0; j < c.n; j++) wide = Math.max(wide, x[(i * c.n + j) * 3] / 255 * c.w);
      for (let j = 0, far = a[i * 3 + 2] / 1000; j < c.n; j++) {   // a lock that comes out of the hair itself, and not of the skin, has no dark root
        const p = i * c.n + j, e = Math.max(j - 1, 0) + i * c.n, f = Math.min(j + 1, c.n - 1) + i * c.n, W = x[p * 3] / 255 * c.w, H = x[p * 3 + 1] / 255 * c.h, tip = smooth(j / (c.n - 1));
        if (j) far += Math.hypot(P[p * 3] - P[p * 3 - 3], P[p * 3 + 1] - P[p * 3 - 2], P[p * 3 + 2] - P[p * 3 - 1]);
        T.set(P[f * 3] - P[e * 3], P[f * 3 + 1] - P[e * 3 + 1], P[f * 3 + 2] - P[e * 3 + 2]).normalize(); N.set(nm[p * 3], nm[p * 3 + 1], nm[p * 3 + 2]); B.crossVectors(T, N).normalize(); N.crossVectors(B, T);
        const swell = turn ? (x[f * 3] - x[e * 3]) / 255 * c.w / Math.max(Math.hypot(P[f * 3] - P[e * 3], P[f * 3 + 1] - P[e * 3 + 1], P[f * 3 + 2] - P[e * 3 + 2]), 1e-5) : 0;
        for (let k = 0; k <= c.k; k++, v++) {
          q3.set(0, 0, 0).addScaledVector(B, X[k] * H).addScaledVector(N, Y[k] * W).normalize(); if (calm && k % c.k < F) q3.lerp(N, calm).normalize();
          const w = c.braid ? W * (1 + .13 * X[k] * (j % 2 ? 1 : -1)) : W; for (let r = 0; r < 3; r++) { pos[v * 3 + r] = P[p * 3 + r] + B.getComponent(r) * w * X[k] + N.getComponent(r) * H * Y[k]; nor[v * 3 + r] = q3.getComponent(r); tan[v * 4 + r] = T.getComponent(r) * 127; }
          tan[v * 4 + 3] = E[k] * 127; uv[v * 2] = X[k] * wide; uv[v * 2 + 1] = far;
          if (turn) {
            const round = (k / c.k - .25) * 2 * Math.PI * wide; uv[v * 2] = (round - turn * far) / wind; uv[v * 2 + 1] = (far + turn * round) / wind + .3; q3.addScaledVector(T, -swell).normalize();
            for (let r = 0; r < 3; r++) { nor[v * 3 + r] = q3.getComponent(r); tan[v * 4 + r] = (T.getComponent(r) + turn * (N.getComponent(r) * X[k] - B.getComponent(r) * Y[k])) / wind * 127; }
          }
          if (c.braid) { uv[v * 2] = 10 + X[k]; uv[v * 2 + 1] = j / 2; }
          tint[v * 4] = x[p * 3 + 2]; tint[v * 4 + 1] = tip; tint[v * 4 + 2] = a[i * 3]; tint[v * 4 + 3] = a[i * 3 + 1];
          if (j && k) { const y = v - 1, z = v - c.k - 1; idx[o++] = z - 1; idx[o++] = v; idx[o++] = z; idx[o++] = z - 1; idx[o++] = y; idx[o++] = v; }
        }
      } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", buf(pos, 3)); g.setAttribute("rest", buf(pos, 3)); g.setAttribute("normal", buf(nor, 3)); g.setAttribute("along", buf(tan, 4, true)); g.setAttribute("tint", buf(tint, 4, true)); g.setAttribute("huv", buf(uv, 2)); g.setIndex(buf(idx, 1)); g.userData.what = what; return g;
}
/* the build of the body: every point of the skin, the clothes and the skeleton is moved by the same sums, so everything still fits.
   shoulder = metres outwards; hip, waist, limb and neck = thicker or thinner (a part of the width they have);
   chest = a narrower, flatter chest (below zero); broad = a broader upper body at the sides and the back (metres), never in front; belly = a round tummy forwards (metres); arm = the upper arm only, thigh and calf the two halves of the leg; out = arms held further from the body; soft = how much of a round, heavy body it is (1 = the heaviest): even padding round the arms, and hips and legs after SOFT; slope = shoulders and arms go down outwards (metres); hand = larger or smaller hands */
type Build = {shoulder: number; hip: number; waist: number; limb: number; neck: number; chest?: number; broad?: number; belly?: number; arm?: number; thigh?: number; calf?: number; out?: number; soft?: number; slope?: number; hand?: number};
export const BUILD: Build[] = [
  {shoulder: 0, hip: 0, waist: 0, limb: 0, neck: 0}, {shoulder: .014, hip: -.02, waist: .05, limb: .06, neck: .10}, {shoulder: .010, hip: .02, waist: .19, limb: .07, neck: .09, out: .06, soft: .3},
  /* added 2026-12-23 from David's sheet of ten bodies: thin, sporty, broad and strong, chubby, heavy */
  {shoulder: -.010, hip: -.10, waist: -.13, limb: -.17, neck: -.07, chest: -.07, calf: -.04},
  {shoulder: .022, hip: -.04, waist: -.03, limb: .08, neck: .12, broad: .011, arm: .14, thigh: .06, calf: .04, out: .04},
  {shoulder: .036, hip: .04, waist: .12, limb: .22, neck: .26, broad: .018, arm: .16, thigh: .14, calf: .06, out: .09},
  {shoulder: .012, hip: 0, waist: .32, limb: .08, neck: .18, broad: .006, belly: .032, out: .17, soft: .6},
  {shoulder: .016, hip: 0, waist: .48, limb: .10, neck: .26, broad: .008, belly: .05, out: .25, soft: 1},
];
/* grades 7-9: the same eight again for girls (numbers 8-15) and for boys (16-23). A girl: narrower, sloping shoulders, thinner arms, smaller hands, a very light waist, and a strong build shows in the shoulders and arms, not in the chest and thighs. A boy: broader and straighter.
   Never a bust, hips or any other grown-up shape: the figures are pupils */
const girl = (b: Build): Build => ({...b, shoulder: b.shoulder - .010, slope: .009, waist: b.waist - .05, limb: b.limb - .08, thigh: (b.thigh || 0) * .5 + .04, calf: (b.calf || 0) + .03, chest: (b.chest || 0) - .03, broad: 0, hand: -.06});
const boy = (b: Build): Build => ({...b, shoulder: b.shoulder + .008, slope: -.003, waist: b.waist + .02, limb: b.limb + .04, arm: (b.arm || 0) + .04, broad: (b.broad || 0) + .004, hand: .03, out: (b.out || 0) + .02});
BUILD.push(...BUILD.map(girl), ...BUILD.map(boy));
const step = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const line = (y: number, l: number[][]) => { let i = 0; while (i < l.length - 2 && y < l[i + 1][0]) i++; const [a, u] = l[i], [b, v] = l[i + 1]; return u + (v - u) * Math.max(0, Math.min(1, (y - a) / (b - a))); };
const bell = (y: number, m: number, w: number) => Math.exp(-(((y - m) / w) ** 2));
/* how far the outline of the hips and legs moves on the heaviest build, in metres: [height, outwards, towards the other leg, forwards, backwards].
   A leg that is only made thicker keeps its thigh, knee and calf and looks trained. This gives most where a leg is thin (the knee, under the seat) and least on the calf,
   so the hips go on straight down from the shirt and the legs get narrower evenly, all the way to the ankles */
const SOFT = [[.98, 0, 0, 0, 0], [.92, .014, 0, .002, .004], [.86, .038, 0, .016, .015], [.80, .054, 0, .042, .025], [.72, .056, .022, .055, .051], [.64, .055, .022, .042, .040], [.56, .054, .020, .037, .040],
  [.48, .052, .016, .035, .040], [.40, .047, .015, .035, .027], [.32, .034, .012, .031, .014], [.24, .028, .010, .022, .012], [.16, .016, .007, .007, .007], [.10, 0, 0, 0, 0]];
/* the same as a smooth curve: its four numbers at a height, worked out once for every millimetre */
const EVEN = Array.from({length: 881}, (_, k) => {
  const y = .98 - k / 1000, n = SOFT.length; let i = 0; while (i < n - 2 && y < SOFT[i + 1][0]) i++;
  const p = SOFT[i], q = SOFT[i + 1], h = q[0] - p[0], t = (y - p[0]) / h, u = 1 - t, slope = (j: number, c: number) => j && j < n - 1 ? (SOFT[j + 1][c] - SOFT[j - 1][c]) / (SOFT[j + 1][0] - SOFT[j - 1][0]) : 0;
  return [1, 2, 3, 4].map(c => u * u * (1 + 2 * t) * p[c] + t * t * (1 + 2 * u) * q[c] + h * t * u * (u * slope(i, c) - t * slope(i + 1, c)));
});
/* the middle of an arm and of a leg at each height (the joints of the skeleton) */
const ARMX = [[1.185, .148], [1, .249], [.84, .339], [.715, .360]], ARMZ = [[1.185, -.038], [1, -.036], [.84, .022], [.715, .033]], LEGX = [[.745, .080], [.43, .0936], [.10, .1105]], LEGZ = [[.745, -.025], [.43, -.041], [.10, -.061]];
/* a cloth over the shoulders lies about this far above the clothes (metres). Where the body widens less and less towards the neck, the cloth moves as the clothes under it do (`over`), or a wide collar would come out through it */
const ABOVE = .014;
/* `sleeve` = how much of each point of a top goes with the arms. The inner side of a wide sleeve lies nearer the body than the arm does, but it is moved as the arm in it is, or the arm would come out through it when it is lifted.
   `vest` = it hangs loose over the sleeves: under its armholes only what goes with the arms counts as arm. Its side goes out with the body there, or the end of the sleeve in under it came out through it */
function build(p: Float32Array | number[], B: Build, over = 0, sleeve?: Float32Array, vest = false) {
  const soft = B.soft || 0, broad = B.broad || 0, belly = B.belly || 0, upper = B.arm || 0, thigh = B.thigh || 0, calf = B.calf || 0, slope = B.slope || 0, hand = B.hand || 0, less = over && slope > 0 ? .5 : 1;      // on narrow, sloping shoulders a cloth over them sinks a little less than the clothes, or a shoulder would come out through it when the figure leans
  for (let i = 0; i < p.length; i += 3) {
    const y = p[i + 1]; if (y > 1.36 + over) continue;
    const s = p[i] < 0 ? -1 : 1, x = Math.abs(p[i]), z = p[i + 2], arm = y > .66 ? Math.max(step(-.018, .018, x - (.125 + Math.max(0, 1.185 - y) * .36)) * (vest ? Math.max(step(0, .25, sleeve![i / 3]), step(1.10, 1.17, y)) : 1), sleeve ? step(.4, .9, sleeve[i / 3]) : 0) : 0, leg = step(.76, .64, y) * (1 - arm), body = (1 - arm) * (1 - leg), low = 1 - step(1.22, 1.31, y - over);
    let dx = 0, dy = 0, dz = 0;
    /* the trunk. A loose jacket moves as many centimetres as a T-shirt (that is where tx and tz stop), or it would bulge. Less at the back, so no grown-up seat. A round body is widest low down (mid), and as wide at the hem as if it were not */
    const mid = .97 - .03 * soft, tx = Math.min(x, .135), tz = Math.max(-.10, Math.min(.105, z + .026)), k = B.hip * bell(y, .80, .11) + B.waist * bell(y, mid, y > mid ? .13 : .13 - .023 * soft) + (B.chest || 0) * bell(y, 1.09, .085) * low; dx += body * tx * k; dz += body * tz * k * (z < -.026 ? .8 : 1.15);
    /* broad: from the armpits down to the waist, and with the shoulders above it that gives one even slope. Never forwards, that looks like a bust */
    if (broad) { const v = body * broad * step(.80, 1.02, y) * (1 - step(1.12, 1.24, y - over)); dx += v * step(0, .11, x); dz -= .6 * v * step(-.026, -.09, z); }
    /* a round tummy: forwards in the middle, a little to the sides. It sits low, well under the chest */
    if (belly && z > -.06) { const t = body * belly * step(-.06, .04, z) * bell(y, .94, y > .94 ? .14 : .13); dz += t * bell(x, 0, .17); dx += t * .4 * step(0, .12, x) * bell(x, .11, .09); }
    dx += B.shoulder * (B.shoulder < 0 ? less : 1) * (arm + (1 - arm) * step(.02, .145, x) * step(.92, 1.10, y)) * low;
    /* an arm gets thicker round its own line, a leg round its own */
    if (arm > 0) { const t = step(1.24, 1.16, y) * step(.82, .90, y), m = t * (B.limb + upper * bell(y, 1.10, .07)), ax = x - line(y, ARMX), az = z - line(y, ARMZ), r = Math.hypot(ax, az) || 1, pad = .022 * soft * step(1.24, 1.14, y) * step(.80, .92, y) * (.55 + .45 * step(.95, 1.12, y)) / r;
      dx += arm * ax * (m + pad); dz += arm * az * (m + pad); }
    if (leg > 0 && y > .10) { const f = step(.10, .24, y), m = f * (B.limb + thigh * step(.40, .60, y) + calf * bell(y, .33, .09)), lx = x - line(y, LEGX), lz = z - line(y, LEGZ), near = m < 0 ? Math.min(1, .078 / (Math.hypot(lx, lz) || 1)) : 1;
      /* less towards the middle, so the thighs don't go into each other and a skirt doesn't fold over itself there. Round a thinner leg, loose clothes move in only as far as the leg does, or a knee would come through the skirt */
      dx += (leg * lx * m * near + leg * f * B.hip * .06) * (lx < 0 ? step(0, .05, x) : 1); dz += leg * lz * m * near; }
    /* the hips and legs of a soft build: the trunk from its own middle, each leg from its own line */
    if (soft && y > .10 && y < .98) {
      const k = (.98 - y) * 1000, j = Math.floor(k), a = EVEN[j], b = EVEN[j + 1] || a, at = (c: number) => soft * (a[c] + (b[c] - a[c]) * (k - j)), out = at(0), inn = at(1), fore = at(2), back = at(3);
      const lx = x - line(y, LEGX), lz = z - line(y, LEGZ), r = Math.hypot(lx, lz) || 1;
      dx += body * x / .135 * out + leg * ((out - inn) / 2 + lx / r * (out + inn) / 2) * (lx < 0 ? step(0, .05, x) : 1); dz += body * (z + .026) / .10 * (z < -.026 ? back : fore) + leg * lz / r * (lz < 0 ? back : fore);
    }
    /* sloping shoulders: they go down outwards, and the arms with them. A hand is made smaller or larger from the wrist */
    if (slope) dy -= slope * less * low * (arm + (1 - arm) * step(.045, .15, x) * step(.98, 1.14, y));
    if (hand && arm > 0 && y < .90) { const w = arm * hand * step(.90, .83, y); dx += w * (x - ARMX[2][1]); dy += w * (y - ARMX[2][0]); dz += w * (z - ARMZ[2][1]); }
    const n = step(1.17, 1.24, y) * (1 - step(1.29, 1.36, y - over)) * (1 - step(.070, .155, x)); dx += n * x * B.neck; dz += n * (z + .036) * B.neck;
    p[i] = s * (x + dx); p[i + 1] = y + dy; p[i + 2] = z + dz;
  }
}
/* a button (n points from `at`) goes along with the cloth under it, but it is hard: it keeps the shape it had */
function stiff(a: Float32Array, rest: Float32Array, at: number, n: number) {
  for (let k = 0; k < 3; k++) { let d = 0; for (let i = at; i < at + n; i++) d += a[i * 3 + k] - rest[i * 3 + k]; d /= n; for (let i = at; i < at + n; i++) a[i * 3 + k] = rest[i * 3 + k] + d; }
}
/* the cut of the clothes in grades 7-9. A girl's T-shirt has shorter sleeves, a little wider at the hem, and lies closer at the sides; its hem stays, or a gap would show when the arms go up. A boy's is looser and longer,
   and his jeans are wider from the knee down, outwards and backwards. Hems are drawn from the stored points, so the last 3 cm of a sleeve and the turned-up cuff of the jeans move in one piece */
function cut(a: Float32Array, name: string, girl: boolean) {
  const tee = name === "top-tee" || name === "top-fit" && girl; /* top-fit is only worn under the dresses, which are cut on it as it is: a boy's longer, looser T-shirt would come out through them */ if (!tee && (girl || name !== "bot-jeans")) return;
  for (let i = 0; i < a.length; i += 3) {
    const s = a[i] < 0 ? -1 : 1, x = Math.abs(a[i]), y = a[i + 1], z = a[i + 2]; let dx = 0, dy = 0, dz = 0;
    if (tee) {
      const arm = step(-.018, .018, x - (.125 + Math.max(0, 1.185 - y) * .36)), t = (x - .148) * .479 - (y - 1.185) * .878, far = (girl ? -.018 : .010) * arm * step(0, .085, t), wide = (girl ? .08 : .04) * arm * step(.03, .10, t);
      dx = far * .479 + wide * (x - line(y, ARMX)); dy = far * -.878; dz = wide * (z - line(y, ARMZ));
      const side = (1 - arm) * step(.05, .12, x); if (girl) dx -= side * .004 * bell(y, .985, .055); else { const l = (1 - arm) * step(1.05, .88, y); dx += side * .005 * step(1.12, 1.0, y); dy -= .010 * l; dz += (z < -.026 ? -.005 : .004) * l; }
    } else if (y < .50) { const lx = x - line(y, LEGX), lz = z - line(y, LEGZ), r = Math.hypot(lx, lz) || 1, w = step(.50, .26, y) / r; if (lx > 0) dx = .010 * w * lx; dz = (lz < 0 ? .010 : .002) * w * lz; }
    a[i] = s * (x + dx); a[i + 1] = y + dy; a[i + 2] = z + dz;
  }
}
/* a cloth that hangs from the head over the shoulders (n columns of m points each, from the top down, are the first points of the piece) doesn't follow every curve of a wider body:
   from where the body pushes it out it goes straight on down, and the push goes over softly from column to column */
function hanging(p: Float32Array, was: Float32Array, [n, m]: number[]) {
  let push = was.map((v, i) => p[i] - v);
  for (let i = 0; i < n; i++) for (let j = 1; j < m; j++) {
    const k = (i * m + j) * 3, x = was[k], z = was[k + 2] + .03, r = Math.hypot(x, z) || 1, more = ((push[k - 3] - push[k]) * x + (push[k - 1] - push[k + 2]) * z) / r; if (more > 0) { push[k] += more * x / r; push[k + 2] += more * z / r; }
  }
  for (let t = 0; t < 16; t++) push = push.map((v, q) => { const k = Math.floor(q / 3), j = k % m; return v / 2 + ((k >= m ? push[q - m * 3] : v) + (k < (n - 1) * m ? push[q + m * 3] : v) + (j ? push[q - 3] : v) + (j < m - 1 ? push[q + 3] : v)) / 8; });
  for (let i = 0; i < push.length; i++) p[i] = was[i] + push[i];
}
/* a dress that is one with its skirt (`gown`) doesn't follow every curve of a wider body either: from where the body pushes it out furthest it falls straight down, so it never shows the shape of what is under it.
   How far the body pushes is measured in a grid round the figure (A steps round, H down from GOWN[0] to GOWN[1]), so that every fold stays as it was.
   The sleeves go with the arms (`arm` = how much of each point does), or the cuff would end up beside the hand */
const GOWN = [1.04, .40];
function gown(p: Float32Array, was: Float32Array, arm: Float32Array) {
  const A = 48, H = 40, at = (i: number) => { const x = was[i], z = was[i + 2] + .03; return [(Math.atan2(x, z) / (2 * Math.PI) + 1) % 1 * A, (GOWN[0] - was[i + 1]) / (GOWN[0] - GOWN[1]) * (H - 1), Math.hypot(x, z)]; };
  const blur = (g: Float32Array, t: number) => { for (; t--;) g = g.map((v, q) => { const j = Math.floor(q / A), a = q % A; return v / 2 + (g[j * A + (a + 1) % A] + g[j * A + (a + A - 1) % A] + g[Math.min(j + 1, H - 1) * A + a] + g[Math.max(j - 1, 0) * A + a]) / 8; }); return g; };
  let n: Float32Array = new Float32Array(A * H), w: Float32Array = new Float32Array(A * H), d: Float32Array = new Float32Array(A * H);
  for (let i = 0; i < p.length; i += 3) { const [a, j, r] = at(i); if (j < 0 || j > H - 1 || arm[i / 3] > .5) continue; const q = Math.round(j) * A + Math.round(a) % A; n[q]++; w[q] += r; d[q] += Math.hypot(p[i], p[i + 2] + .03) - r; }
  n = blur(n, 12); w = blur(w, 12).map((v, q) => v / Math.max(n[q], 1e-6)); d = blur(d, 12).map((v, q) => v / Math.max(n[q], 1e-6));
  for (let a = 0; a < A; a++) for (let j = 0, wide = 0, own = 0; j < H; j++) { const q = j * A + a; wide = Math.max(wide, w[q] + d[q]); own = Math.max(own, w[q]); d[q] = Math.max(d[q], wide - own); }
  /* between two places where the body pushes it out it is stretched straight, so it never goes in at the waist and out again below */
  for (let a = 0; a < A; a++) { const up: number[] = [], g = (j: number) => d[j * A + a]; for (let j = 0; j < H; j++) { while (up.length > 1) { const [q, k] = up.slice(-2); if ((g(k) - g(q)) * (j - q) > (g(j) - g(q)) * (k - q)) break; up.pop(); } up.push(j); }
    for (let i = 1; i < up.length; i++) for (let q = up[i - 1], k = up[i], j = q + 1, y = g(q), e = g(k); j < k; j++) d[j * A + a] = y + (e - y) * (j - q) / (k - q); }
  d = blur(d, 10);
  for (let i = 0; i < p.length; i += 3) {
    const [a, j, r] = at(i); if (j <= 0) continue; const a0 = Math.floor(a), j0 = Math.min(Math.floor(j), H - 2), u = a - a0, v = Math.min(j - j0, 1), g = (y: number, x: number) => d[y * A + x % A], k = step(0, 6, j) * step(.9, .3, arm[i / 3]);
    const out = 1 + ((g(j0, a0) * (1 - u) + g(j0, a0 + 1) * u) * (1 - v) + (g(j0 + 1, a0) * (1 - u) + g(j0 + 1, a0 + 1) * u) * v) / Math.max(r, 1e-3); p[i] += k * (was[i] * out - p[i]); p[i + 2] += k * ((was[i + 2] + .03) * out - .03 - p[i + 2]);
  }
}
/* one figure's copy of a piece: its own points, everything else borrowed */
/* the corrective shape of the closed fist (tools/avatar/hands.py fist()): relative morph targets on the skin, fistL and fistR, with their normals. Each is blended in
   by how far that hand's four fingers are bent at their roots, read from the bones before the skin is drawn, so every movement, clip or still pose gets it.
   A file without them draws the hand as before */
const FISTS = ["fistL", "fistR", "thumbL", "thumbR", "sideL", "sideR", "upL", "upR"], QF = new THREE.Quaternion();
function fistTarget(d: Data, all: THREE.BufferGeometry, k: string) {
  const [r, at, first, n, way] = moveOf(d, "skin", k), v = new Int16Array(rows(d.raw, at, n, 3, 2).buffer), sc = r / 2047, rest = all.getAttribute("rest").array as Float32Array, dp = new Float32Array(rest.length);
  for (let i = 0; i < v.length; i++) dp[first * 3 + i] = v[i] * sc;
  const nm = (p: Float32Array) => { const t = new THREE.BufferGeometry(); t.setAttribute("position", buf(p, 3)); t.setIndex(all.index); t.computeVertexNormals(); const a = t.getAttribute("normal").array as Float32Array; t.dispose(); return a; };
  const moved = Float32Array.from(rest, (x, i) => x + dp[i]), n0 = nm(rest), n1 = nm(moved), dn = new Float32Array(rest.length);
  if (way != null) { const a = signed(rows(d.raw, way, n, 3, 1)); for (let i = 0; i < a.length; i++) dn[first * 3 + i] = a[i] * 2 / 127; }      // the raised hand's lie in the file (hands.py lit())
  else for (let i = first * 3; i < (first + n) * 3; i++) dn[i] = n1[i] - n0[i];
  return {p: buf(dp, 3), n: buf(dn, 3)};
}
function fistOn(d: Data, g: THREE.BufferGeometry, s: THREE.SkinnedMesh, bones: Record<string, THREE.Bone>) {
  const mo = d.h.meshes.skin.mo; if (!mo?.fistL || !mo.fistR) return;
  const all = geometry(d, "skin"), f = (all.userData.fist ||= FISTS.filter(k => mo[k]).map(k => fistTarget(d, all, k))) as {p: THREE.BufferAttribute; n: THREE.BufferAttribute}[];
  g.morphAttributes.position = f.map(q => q.p); g.morphAttributes.normal = f.map(q => q.n); g.morphTargetsRelative = true; s.updateMorphTargets();
  const roots = ["L", "R"].map(q => ["index", "middle", "grip", "little"].map(n => bones[n + q]).filter(Boolean)), w = s.morphTargetInfluences!;
  /* a fist bends the roots about 1.4 radians (moves/hands.ts); from a hand half closed on the shape comes in, and never while the index finger (the first) stands: half of it made that finger's edge wavy when it points */
  const bent = (l: THREE.Bone[]) => { if (!l.length) return 0; let a = 0; for (const b of l) a += 2 * Math.acos(Math.min(1, Math.abs(QF.copy(b.quaternion).w))); a = Math.min(a / l.length, 2 * Math.acos(Math.min(1, Math.abs(QF.copy(l[0].quaternion).w)))); const t = Math.min(1, Math.max(0, (a - .64) / .61)); return t * t * (3 - 2 * t); };
  /* the thumb's own shape (hands.py folded()) comes in as it folds over the fingers: both its last joint and the one where it leaves the hand must bend */
  const th = f.length > 2 ? ["L", "R"].map(q => [bones["thumb" + q], bones["thumbTip" + q]]) : [], over = (l: THREE.Bone[]) => { let m = 1; l.forEach((b, i) => { const a = 2 * Math.acos(Math.min(1, Math.abs(QF.copy(b.quaternion).w))), t = Math.min(1, Math.max(0, (a - .45) / (i ? .7 : .6))); m = Math.min(m, t * t * (3 - 2 * t)); }); return m; };
  /* and where the ring and the little finger are both folded they lie flat against each other (sideL, sideR), in the peace sign too, where the other two stand */
  const two = f.length > 4 ? roots.map(l => l.slice(2)) : [], both = (l: THREE.Bone[]) => { let m = 1; for (const b of l) { const t = Math.min(1, Math.max(0, (2 * Math.acos(Math.min(1, Math.abs(QF.copy(b.quaternion).w))) - .64) / .45)); m = Math.min(m, t * t * (3 - 2 * t)); } return m; };
  const joints = ["L", "R"].flatMap(q => ["index", "middle", "grip", "little", "thumb"].map(n => bones[n + "Tip" + q])), how = new Array(10).fill(0) as number[];
  /* where the tip of each finger is, seen from its last joint (tools/avatar/hands.py joints(), rig.py): sideways for the left hand, up, forwards */
  const TIPS = [[-.0056, -.0187, -.0013], [-.0064, -.0193, -.0034], [-.0038, -.0181, -.0055], [-.0024, -.0137, -.0042]], last = ["L", "R"].map(q => ["index", "middle", "grip", "little"].map(n => [bones[n + "Tip" + q], bones[n + "End" + q]]));
  s.onBeforeRender = () => { w[0] = bent(roots[0]); w[1] = bent(roots[1]); th.forEach((l, i) => w[2 + i] = over(l)); two.forEach((l, i) => w[4 + i] = both(l)); if (f.length > 6) { w[6] = upright(bones.thumbBaseL); w[7] = upright(bones.thumbBaseR); }     /* and the raised thumb of a thumbs-up (upL, upR) */
    /* where the thumbs are, for the shade they throw on the fingers under them (shade.ts overlaid()) */
    /* and how far each finger is bent, so that the colour of the skin over its joints follows it (shade.ts skinOf()) */
    joints.forEach((b, i) => { const a = b ? 2 * Math.acos(Math.min(1, Math.abs(QF.copy(b.quaternion).w))) : 0; how[i] = Math.min(1, Math.max(0, (a - .45) / (i % 5 === 4 ? .6 : .9))); });
    for (const m of [s.material].flat()) { const u = uni(m), at = u?.thumbs.value as THREE.Vector3[] | undefined, to = u?.ends.value as THREE.Vector3[] | undefined; if (u) { u.bend.value = how; (u.raise.value as THREE.Vector2).set(w[6] || 0, w[7] || 0); }
      /* and the fingers over the palm (shade.ts closing()) */
      if (to) last.forEach((l, i) => l.forEach(([mid, end], k) => { if (!mid || !end) return; to[i * 8 + k * 2].setFromMatrixPosition(mid.matrixWorld); to[i * 8 + k * 2 + 1].set(i ? -TIPS[k][0] : TIPS[k][0], TIPS[k][1], TIPS[k][2]).applyMatrix4(end.matrixWorld); }));
      if (at) th.forEach((l, i) => { if (!l[1]) return; at[i * 3].setFromMatrixPosition(l[0].matrixWorld); at[i * 3 + 1].setFromMatrixPosition(l[1].matrixWorld); at[i * 3 + 2].set(i ? .0035 : -.0035, -.0153, .0099).applyMatrix4(l[1].matrixWorld); }); } };
  s.onBeforeShadow = s.onBeforeRender as unknown as typeof s.onBeforeShadow;
}
function copy(g: THREE.BufferGeometry) { const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(g.index); return o; }
const RINGS = 12, ringAt = (j: number, x: number, y: number) => j / RINGS * (1 + .028 / Math.max(.02, Math.hypot(x, y))); // rings of points on an eyeball, the last one a little outside the edge of the lids
/* closing lids slide over the eyeball: halfway (w) they are as far from its middle as between open and shut, never on the straight line through it */
function slide(a: Float32Array, open: Float32Array, w: number, {c, r}: Eye, [lx, ly]: number[]) {
  const far = (x: number, y: number, z: number) => Math.hypot(x, y, z + x * lx + y * ly);
  for (let i = 0; i < a.length; i += 3) {
    const dx = a[i] - open[i], dy = a[i + 1] - open[i + 1], dz = a[i + 2] - open[i + 2]; if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) < 1e-5) continue;
    const s = open[i] < 0 ? -1 : 1, x = open[i] * s - c[0], y = open[i + 1] - c[1], z = open[i + 2] - c[2], r0 = far(x, y, z), r1 = far(x + dx * s / w, y + dy / w, z + dz / w); if (Math.max(r0, r1) > r * 1.5) continue;
    const X = a[i] * s - c[0], Y = a[i + 1] - c[1], Z = a[i + 2] - c[2] + X * lx + Y * ly, k = (r0 + (r1 - r0) * w) / Math.hypot(X, Y, Z);
    a[i] = s * (c[0] + X * k); a[i + 1] = c[1] + Y * k; a[i + 2] = c[2] + Z * k - X * k * lx - Y * k * ly;
  }
}
/* hair under a hat: where the hat sits, the hair is pressed until its surface lies just inside the hat, and below the band
   it slowly gets back its own shape, so it still hangs out under the hat. fit = [band at the forehead, band at the nape
   (degrees down from the top), how far above that the hat reaches at the forehead (half as far at the nape; null = over the whole top), room under the hat in metres, how soon the hair lets go below the band (degrees, `letGo`),
   for a hat pulled down to the brows: how many degrees to each side of the middle a fringe is tucked in, or its ends would stick out as stumps,
   and for a hat pulled over the ears: how many degrees further down the band goes there, and how far round it does so, to the front and to the back] */
const DEG = 180 / Math.PI, CELL = 3, ROUND = 360 / CELL, DOWN = 180 / CELL + 1, letGo = (flare: number) => 14 + 1.2 * flare;
const bandAt = (fit: number[], az: number) => fit[0] + (fit[1] - fit[0]) * (1 - Math.cos(az / DEG)) / 2 + (fit[6] || 0) * Math.exp(-(((Math.abs(az) - 88) / (fit[Math.abs(az) < 88 ? 7 : 8] || 26)) ** 2));
/* the same for every degree round the head, as it is asked for at every point */
function bands(fit: number[]) { const t = new Float32Array(362); for (let i = 0; i < 362; i++) t[i] = bandAt(fit, i - 180); return (az: number) => { const x = az + 180, i = Math.floor(x); return t[i] + (t[i + 1] - t[i]) * (x - i); }; }
/* what is worked out once and used again when the next hat is tried on: the last few of each kind */
const kept = new WeakMap<Skull, Map<string, unknown>>();
function keep<T>(sk: Skull, key: string, make: () => T): T {
  const all = kept.get(sk) || new Map<string, unknown>(); kept.set(sk, all); const v = all.has(key) ? all.get(key) as T : make(); all.delete(key); all.set(key, v); if (all.size > 8) all.delete(all.keys().next().value!); return v;
}
/* every point as (degrees from the front, degrees down from the top, metres from the middle of the head, how far out the skull lies there) */
function angles(a: ArrayLike<number>, sk: Skull) {
  const c = sk.c, head = skullMap(sk), at = new Float32Array(a.length / 3 * 4);
  for (let i = 0, k = 0; i < a.length; i += 3, k += 4) { const x = a[i] - c[0], y = a[i + 1] - c[1], z = a[i + 2] - c[2], l = Math.max(1e-6, Math.sqrt(x * x + y * y + z * z)); at[k] = Math.atan2(x, z) * DEG; at[k + 1] = Math.acos(Math.max(-1, Math.min(1, y / l))) * DEG; at[k + 2] = l; at[k + 3] = look(head, at[k], at[k + 1]); } return at;
}
/* a number for every direction from the middle of the head, in cells of CELL degrees (0 = nothing there) */
const look = (m: Float32Array, az: number, th: number) => {
  const x = az / CELL + ROUND, y = th / CELL, i = Math.floor(x), j = Math.min(DOWN - 2, Math.floor(y)), u = x - i, v = y - j, a = i % ROUND, b = (i + 1) % ROUND, p = m[j * ROUND + a], q = m[j * ROUND + b], r = m[(j + 1) * ROUND + a], s = m[(j + 1) * ROUND + b];
  const wp = p && (1 - u) * (1 - v), wq = q && u * (1 - v), wr = r && (1 - u) * v, ws = s && u * v, all = wp + wq + wr + ws; return all > 1e-3 ? (p * wp + q * wq + r * wr + s * ws) / all : 0;
};
const around = (m: Float32Array, i: number, j: number, n: number, f: (v: number, far: number) => void) => { for (let v = -n; v <= n; v++) for (let u = -n; u <= n; u++) f(j + v < 0 || j + v >= DOWN ? 0 : m[(j + v) * ROUND + (i + u + ROUND) % ROUND], (2 - Math.abs(u)) * (2 - Math.abs(v))); };
/* how far out the skull lies in every direction: the coarse table of the file, evened out and with a soft curve between its numbers, so that hair pressed on it gets no creases */
const heads = new WeakMap<Skull, Float32Array>();
function skullMap(sk: Skull) {
  const old = heads.get(sk); if (old) return old; const c = sk.cols, R = (i: number, j: number) => sk.R[Math.max(0, Math.min(sk.rows - 1, j)) * c + ((i % c) + c) % c] / 10000, even = (i: number, j: number) => (4 * R(i, j) + 2 * (R(i - 1, j) + R(i + 1, j) + R(i, j - 1) + R(i, j + 1)) + R(i - 1, j - 1) + R(i + 1, j - 1) + R(i - 1, j + 1) + R(i + 1, j + 1)) / 16;
  const curve = (a: number, b: number, c: number, d: number, t: number) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))), m = new Float32Array(ROUND * DOWN);
  for (let j = 0; j < DOWN; j++) for (let i = 0; i < ROUND; i++) { const x = (i * CELL + 180) / sk.step, y = j * CELL / sk.step, p = Math.floor(x), q = Math.floor(y), row = (n: number) => curve(even(p - 1, n), even(p, n), even(p + 1, n), even(p + 2, n), x - p); m[j * ROUND + i] = curve(row(q - 1), row(q), row(q + 1), row(q + 2), y - q); }
  heads.set(sk, m); return m;
}
/* the surface of a hairstyle as one sees it from outside: how far out the outermost locks lie in every direction (`top`), and where the head is well covered by them (`deep`, 0..1).
   All its pieces count together; inner layers, single hairs and what hangs free don't */
type Surface = {top: Float32Array; deep: Float32Array};
/* the puffs and hair bands of the pieces made for a closed hat hang below it */
const hangs = (name: string) => /^(cap|tie)-.+-hat$/.test(name);
const SPOTS = [[.5, .5, 0], [.5, 0, .5], [0, .5, .5], [1 / 3, 1 / 3, 1 / 3]], seen = new WeakMap<Data, Record<string, Surface>>();
function surface(d: Data, names: string[]): Surface {
  const all = seen.get(d) || {}, key = names.join(); seen.set(d, all); if (all[key]) return all[key]; const head = skullMap(d.h.skull!), raw = new Float32Array(ROUND * DOWN);
  for (const name of names) if (!hangs(name)) {
    const g = geometry(d, name), rest = g.getAttribute("rest").array, at = keep(d.h.skull!, name + "|0|0", () => angles(rest, d.h.skull!)), idx = g.index!.array, what = g.userData.what as Uint8Array | undefined, tail = d.h.items[name]?.tail || 9, fringe = d.h.items[name]?.fringe || 0;
    const out = (p: number) => what && (what[p / 4] & 7 || fringe && !(what[p / 4] & LONG) && Math.abs(at[p]) < fringe) || tail < 9 && at[p + 2] > at[p + 3] + tail, put = (az: number, th: number, l: number) => { const k = Math.min(DOWN - 1, Math.round(th / CELL)) * ROUND + (Math.round(az / CELL) + 2 * ROUND) % ROUND; if (l > raw[k]) raw[k] = l; };
    for (let p = 0; p < at.length; p += 4) if (!out(p)) put(at[p], at[p + 1], at[p + 2]);
    for (let i = 0; i < idx.length; i += 3) {
      const p = idx[i] * 4, q = idx[i + 1] * 4, r = idx[i + 2] * 4, a = at[p], near = (x: number) => x - a > 180 ? x - 360 : x - a < -180 ? x + 360 : x, b = near(at[q]), c = near(at[r]);
      /* a triangle larger than a cell is measured in four more places, or the long narrow ones would leave holes */
      if (Math.max(a, b, c) - Math.min(a, b, c) < CELL * .7 && Math.max(at[p + 1], at[q + 1], at[r + 1]) - Math.min(at[p + 1], at[q + 1], at[r + 1]) < CELL * .7 || out(p)) continue;
      for (const [u, v, w] of SPOTS) put(a * u + b * v + c * w, at[p + 1] * u + at[q + 1] * v + at[r + 1] * w, at[p + 2] * u + at[q + 2] * v + at[r + 2] * w);
    }
  }
  /* evened out, so that it doesn't follow every lock */
  let top = raw.slice(); for (let n = 0; n < 3; n++) { const m = top; top = m.map((_, k) => { let sum = 0, all = 0; around(m, k % ROUND, Math.floor(k / ROUND), 1, (h, w) => { if (h) { sum += h * w; all += w; } }); return all ? sum / all : 0; }); }
  const thick = raw.map((h, k) => h > head[k] + .006 ? 1 : 0); let deep = thick.map((_, k) => { let all = 1; around(thick, k % ROUND, Math.floor(k / ROUND), 2, h => { if (!h) all = 0; }); return all; });
  for (let n = 0; n < 2; n++) { const m = deep; deep = m.map((_, k) => { let sum = 0; around(m, k % ROUND, Math.floor(k / ROUND), 1, (h, w) => { sum += h * w; }); return sum / 16; }); }
  return all[key] = {top, deep};
}
/* where a hat presses the hair, the head gives way a few millimetres (with the ears, if the hair lies over them), or the skin would come through between the flat locks */
function giveWay(a: Float32Array, fit: (number | null)[] | undefined, sk: Skull | undefined, hair: Surface, face: string, key: string) {
  if (!fit || !sk) return; const c = sk.c, [at, by] = keep(sk, face + key, () => {
    const all = keep(sk, face, () => angles(a, sk)), end = letGo(fit[4]!), band = bands(fit as number[]), at: number[] = [], by: number[] = [];
    for (let k = 0; k < all.length; k += 4) {
      const az = all[k], th = all[k + 1], l = all[k + 2]; if (th < 40 || th > 150) continue; const w = look(hair.deep, az, th); if (!w) continue;
      const to = (Math.min(l, all[k + 3] - .006) / l - 1) * w * step(end + 6, end - 6, th - band(az)); if (to) { at.push(k / 4 * 3); by.push(1 + to); }
    } return [at, by]; });
  for (let n = 0; n < at.length; n++) { const i = at[n], k = by[n]; a[i] = c[0] + (a[i] - c[0]) * k; a[i + 1] = c[1] + (a[i + 1] - c[1]) * k; a[i + 2] = c[2] + (a[i + 2] - c[2]) * k; }
}
function underHat(a: Float32Array, key: string, fit?: (number | null)[], sk?: Skull, hair?: Surface, what?: Uint8Array, tuck = false, tail = 0, fringe = 0) {
  if (!fit || !sk || !hair) return; const [, , span, room, flare, low = 0] = fit as number[], brow = Math.max(low, fringe), deep = fringe ? 20 : 0, shut = span == null, end = letGo(flare), at = keep(sk, key, () => angles(a, sk)), bandOf = bands(fit as number[]);
  for (let i = 0; i < a.length; i += 3) {
    const kind = what ? what[i / 3] : 0; if (kind & FREE) continue;
    const j = i / 3 * 4, az = at[j], th = at[j + 1], l = at[j + 2], band = bandOf(az), below = Math.max(0, th - band) / end, above = shut ? 0 : Math.max(0, band - span * (.75 + .25 * Math.cos(az / DEG)) - th) / 26, r = at[j + 3]; let to = l;
    /* What lies under the surface keeps its order: pressed to one and the same height, the locks cut through each other and the hair looks torn. The first millimetres keep most of their depth, the rest a third,
       and what there is no room for goes in under the skin. Below the band the hair swells slowly, or it would stand out as a shelf. A ponytail (further out than `tail`) hangs outside the band of a visor */
    if (below < 1 && above < 1 && !(!shut && tail && l > r + tail)) { const top = r + room - (shut ? .003 : .002), far = look(hair.top, az, th) - l; if (far + l > top) { const flat = Math.min(l, top - (far > 0 ? .3 * far + .0016 * (1 - Math.exp(-far / .003)) : .0008 * (Math.exp(far / .003) - 1))); to = flat + (l - flat) * Math.max(step(0, 1, below), step(0, 1, above)); } }
    /* well inside a closed hat nobody sees the hair, so it goes in under the skin: a thin or low crown must not let it through */
    if (shut && to > r - .004) to += (r - .004 - to) * step(8, 20, band - th);
    /* a short style is tucked in: what would come out as stumps goes in under the skin from the hat's edge down, and the hair drawn on the skin shows */
    if (tuck) { const w = step(band - 17, band - 11, th); if (to > r - .012) to += (r - .012 - to) * w; }
    /* so does a long fringe that is parted in the middle (`fringe` = so many degrees to each side): flat against the temples its locks would come out of the skin as a torn edge. Above the band of a visor it shows. On short hair (100 degrees or more) the locks that hang beside the face go too */
    if (brow && (!(kind & LONG) || fringe > 99 && Math.abs(az) < 100)) { const w = step(brow + 14, brow, Math.abs(az)) * step(band + 34 + deep, band + 22 + deep, th) * (shut ? 1 : 1 - Math.min(1, above * 4)); if (to > r - .012) to += (r - .012 - to) * w; }
    const k = to / l; if (k !== 1) { a[i] = sk.c[0] + (a[i] - sk.c[0]) * k; a[i + 1] = sk.c[1] + (a[i + 1] - sk.c[1]) * k; a[i + 2] = sk.c[2] + (a[i + 2] - sk.c[2]) * k; }
  }
}
/* a brim that hangs down at the neck (`drop`) would cut through a low knot, so the knot goes in under it, and the hair that is combed to it follows.
   knot = where it is tied, how far it moves and how large it then is; two puffs are each other's mirror image */
function underBrim(a: Float32Array, [x, y, z, dx, dy, dz, size]: number[], what?: Uint8Array) {
  for (let i = 0; i < a.length; i += 3) {
    const s = x && a[i] < 0 ? -1 : 1, X = a[i] - s * x, Y = a[i + 1] - y, Z = a[i + 2] - z, far = Math.hypot(X, Y, Z), w = !what || what[i / 3] & FREE ? step(.30, .11, far) : step(.08, .015, far), k = 1 + (size - 1) * w;
    if (w) { a[i] = s * (x + dx * w) + X * k; a[i + 1] = y + dy * w + Y * k; a[i + 2] = z + dz * w + Z * k; }
  }
}
/* the hood of a hooded sweater lies on the back, and long hair falls over it: there the hair is moved back by as much as the hood sticks out (its middle and size: `hood` in tools/avatar/clothes.py).
   rim = plaits have to be out over the edge of the hood already where it begins: between which two heights they are moved. A plait keeps its shape, so each piece of it (`whole`: m locks of n rings with k + 1 points) goes as far as its middle does */
function overHood(a: Float32Array, rim = [1.39, 1.26], whole?: {m: number; n: number; k: number}[]) {
  const by = (x: number, y: number, z: number) => { x /= .15; const w = x * x < .8 ? (Math.sqrt(1 - x * x) - .44) / .56 : 0; return w <= 0 || y > rim[0] || z > -.06 ? 0 : .068 * w * step(rim[0], rim[1], y) * step(.06, .13, -z); };
  if (!whole) { for (let i = 0; i < a.length; i += 3) a[i + 2] -= by(a[i], a[i + 1], a[i + 2]); return; }
  let v = 0; for (const {m, n, k} of whole) {
    for (let j = 0; j < n; j++) { const at: number[] = [], c = [0, 0, 0]; for (let i = 0; i < m; i++) for (let q = 0; q <= k; q++) at.push((v + (i * n + j) * (k + 1) + q) * 3); for (const p of at) for (let r = 0; r < 3; r++) c[r] += a[p + r] / at.length; const d = by(c[0], c[1], c[2]); if (d) for (const p of at) a[p + 2] -= d; }
    v += m * n * (k + 1);
  }
}
/* a wide skirt, or trousers with a low crotch (`web`), is pressed in (only a little under a jacket that ends above that crotch: more makes a balloon of the leg), so that its folds don't come through: above the coat's hem no fold stands further out than `room`, and below the hem it opens again, slowly, or it looks like a bell */
type Hips = {top: number; low: number; na: number; at: number[]; r: number[]};
function underCoat(a: Float32Array, h: Hips, hem: number, room: number, run = .24) {
  const rows = h.r.length / h.na - 1;
  for (let i = 0; i < a.length; i += 3) {
    const y = a[i + 1]; if (y < hem - run) continue;
    const x = a[i] - h.at[0], z = a[i + 2] - h.at[1], r = Math.hypot(x, z), u = ((Math.atan2(x, z) / (2 * Math.PI) + 1) % 1) * h.na, v = Math.min(rows - 1e-6, Math.max(0, (h.top - y) / (h.top - h.low) * rows)), j = Math.floor(u), k = Math.floor(v), f = u - j, g = v - k, at = (p: number, q: number) => h.r[q * h.na + p % h.na] * 1e-4;
    const lie = (at(j, k) * (1 - f) + at(j + 1, k) * f) * (1 - g) + (at(j, k + 1) * (1 - f) + at(j + 1, k + 1) * f) * g, out = r - lie; if (out <= 0) continue;
    const s = 1 + (room * (1 - Math.exp(-out / room)) - out) * step(hem - run, hem - .005, y) / r; a[i] = h.at[0] + x * s; a[i + 2] = h.at[1] + z * s;
  }
}
/* the band of a hat that is tipped back lies higher at the forehead and lower at the nape */
const back = (fit: (number | null)[] | undefined, t: number) => fit && t ? [fit[0]! - t * 180 / Math.PI, fit[1]! + t * 180 / Math.PI, ...fit.slice(2)] : fit;
/* a face is the start face plus a few stored moves of its points, then the body gets its build; the light is worked out again afterwards.
   Hair and the bands in it follow the build too (B), as braids lie on the shoulders; other pieces that hang on a joint don't */
const wristOf = (d: Data) => geometry(d, "skin").userData.wrist as Wrist;
/* a piece with tights in it: a short skirt has them, and short dresses borrow them. They go down into the shoe, where a trouser leg hangs over it */
/* a foot in tights: these parts of the skin (in an open shoe) or of the shoe's sock are drawn smooth, in the colour of the tights and in the same light from the side as they */
const nylon = () => { const m = new THREE.MeshPhysicalMaterial({roughness: .95, specularIntensity: .3, sheen: .5, sheenRoughness: .55, sheenColor: "#383838"}); m.customProgramCacheKey = () => "stocking"; m.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 tint; varying float open_;").replace("#include <begin_vertex>", "#include <begin_vertex>\nopen_ = tint.r;");
  s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float open_;").replace("#include <color_fragment>", "diffuseColor.rgb *= mix(.3, 1., open_); const float hard = 0.; " + MATT).replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n" + sidelight(1));
}; return m; };
function stocking(m: THREE.Mesh, parts: [string, number, number][], names: string[], colour: string) { const l = m.material as THREE.Material[]; ((l[1] ||= nylon()) as THREE.MeshPhysicalMaterial).color.set(colour); for (const g of m.geometry.groups) if (parts.some(q => names.includes(q[0]) && q[1] === g.start)) g.materialIndex = 1; }
const stockings = (it?: Item) => !!it?.hides?.includes("sock") && (it.stride ?? 1) < 1;
function form(d: Data, name: string, g: THREE.BufferGeometry, on: Record<string, number>, body: number, hat = "", phones: Seat | null = null, cloth: THREE.BufferGeometry | null = null, hood = false, tipped = 0, hair: string[] = [], shoe = "") {
  const m = d.h.meshes[name], hem = shoe && /^(bot|dress)-/.test(name) && d.h.items[name]?.hides?.some(q => q === "legs" || q === "sock") && !stockings(d.h.items[name]) ? d.h.items[shoe]?.hem : undefined, hall = shoe && /^(bot|dress)-/.test(name) && !stockings(d.h.items[name]) && !["bot-leggings", "bot-shorts"].includes(name) && !d.h.items[name]?.hides?.includes("shaft") ? d.h.items[shoe]?.hall : undefined, into = shoe && name === "bot-leggings" ? d.h.items[shoe]?.hall : undefined, bed = shoe && (name === "skin" || m.parts?.some(q => q[0] === "ankle")) ? d.h.items[shoe]?.bed : undefined, coat = on.coat && d.h.hips && name.startsWith("bot-") && ((d.h.items[name]?.stride ?? 1) < 1 || d.h.items[name]?.web), own = Object.entries(on).filter(([k, w]) => w && (m.mo?.[k] || coat && (k === "coat" || k === "room") || k === "sleeve" && name === "skin" || k.startsWith("in-") && THIN.includes(shapeOf(d.h, name)))), B = m.bone && !m.locks && !name.startsWith("tie-") ? 0 : body, loose = /^(hair|cap|tie)-/.test(name) && d.h.items[name]?.mat !== "cloth" || name.startsWith("tie-"), press = hat && loose && !hangs(name) ? hat : "", knot = hat && loose && d.h.items[hat].drop ? d.h.items[name.replace(/^(cap|tie)-/, "hair-")]?.knot : undefined, band = phones && loose ? phones : null, over = hood && loose, sunk = hat && name === "skin" ? hair : [], below = tipped && /^(glass|lens)-/.test(name) ? d.h.items[hat].peak : undefined, key = JSON.stringify(below ? [own, B, hat, tipped] : sunk.length ? [own, B, hat, tipped, sunk] : cloth ? [own, B, cloth.id, cloth.userData.key] : band || press || over || knot ? [own, B, press, band, over, press && tipped, !!knot] : hem || hall || into ? [own, B, shoe] : [own, B]) + (bed ? shoe : ""), soft = !m.locks && m.nm == null; if ((g.userData.key || "[[],0]") === key) return;
  const rest = g.getAttribute("rest").array as Float32Array;
  if (!g.userData.key) { g.setAttribute("position", buf(new Float32Array(rest), 3)); if (soft) g.setAttribute("normal", buf(new Float32Array(rest.length), 3)); }
  const p = g.getAttribute("position"), a = p.array as Float32Array; a.set(rest);
  const move = ([k, w]: [string, number]) => { const [r, at, first, n] = moveOf(d, name, k), v = new Int16Array(rows(d.raw, at, n, 3, 2).buffer), s = r / 2047 * w; for (let i = 0; i < v.length; i++) a[first * 3 + i] += v[i] * s; };
  const shut = own.find(q => q[0].startsWith("shut")); own.forEach(q => q !== shut && m.mo?.[q[0]] && move(q)); if (coat) underCoat(a, d.h.hips!, on.coat, on.room + (on.coat > (d.h.items[name]?.web ?? 1) ? .034 : 0), on.coat < (d.h.items[name]?.web ?? 0) ? .38 : .24); if (on.sleeve && name === "skin") { const {at, way} = wristOf(d); at.forEach((i, j) => { for (let k = 0; k < 3; k++) a[i * 3 + k] += way[j * 3 + k]; }); } if (shut) { const open = a.slice(); move(shut); if (shut[1] < 1) slide(a, open, shut[1], d.h.eyes[+shut[0].slice(4)], d.h.lean); }
  /* the eyelids move where no hair is pressed, so a blink asks for the same points */
  if (sunk.length) giveWay(a, back(d.h.items[hat]?.fit, tipped), d.h.skull, surface(d, hair), JSON.stringify([own.filter(q => q !== shut), B]), JSON.stringify([hat, tipped, sunk]));
  if (over) { const own = name.replace(/^(cap|tie)-/, "hair-"), rim = d.h.items[own]?.rim, plaits = d.h.meshes[own]?.locks; overHood(a, rim, rim && plaits && (m.locks ? m.locks.map(c => ({m: c.m, n: c.n, k: c.c ? 0 : c.k})) : plaits.map(() => ({m: 1, n: 1, k: a.length / 3 / plaits.length - 1})))); }      // one bead on each plait
  const waist = own.find(q => q[0].startsWith("in-")); if (waist) { const was = a.slice(); const lit = tuckIn(a, d.h.items[waist[0].slice(3)].rise!, armed(g)); for (const [at, n] of d.h.items[name]?.knobs || []) stiff(a, was, at, n); g.setAttribute("normal", buf(relit(a, geometry(d, name).getAttribute("normal").array, g.index!, lit), 3)); g.userData.tucked = true; } else if (g.userData.tucked) { g.setAttribute("normal", geometry(d, name).getAttribute("normal")); g.userData.tucked = false; }
  if (B >= BODIES) cut(a, shapeOf(d.h, name), B < 2 * BODIES);
  if (into) intoBoot(a, into);
  if (B) { const grid = d.h.items[name]?.hang, was = grid ? a.slice(0, grid[0] * grid[1] * 3) : d.h.items[name]?.gown && a.slice(), sleeve = /^(top|dress)-/.test(name) ? armed(g) : undefined; build(a, BUILD[B], d.h.items[name]?.slot === "cover" ? ABOVE : 0, sleeve, m.parts?.some(q => q[0] === "vest")); if (was) grid ? hanging(a, was, grid) : gown(a, was, sleeve!); for (const [at, n] of d.h.items[name]?.knobs || []) stiff(a, rest, at, n); }
  if (hem) { const it = d.h.items[name]; overShoe(a, hem, it?.web ? 8 : undefined, it?.web && it.hides?.includes("shaft") ? LACE : 0); }
  if (hall) overBoot(a, hall);
  if (bed) onBed(a, bed);
  if (press) underHat(a, name + "|" + +over + "|" + B, back(d.h.items[press]?.fit, tipped), d.h.skull, surface(d, hair), geometry(d, name).userData.what, d.h.items[name]?.tuck, d.h.items[name]?.tail, d.h.items[name]?.fringe);
  if (knot) underBrim(a, knot, geometry(d, name).userData.what);
  if (band) underPhones(a, band);
  if (cloth) underCloth(a, cloth.getAttribute("position").array);
  if (below) underPeak(a, below, tipped);
  /* under the pressed hair nobody sees the skin, so its light stays the same when only the hat or the hair is new */
  const lit = JSON.stringify([own, B, bed && shoe]); g.userData.key = key; p.needsUpdate = true; if (soft && !(sunk.length && g.userData.lit === lit)) g.computeVertexNormals(); g.userData.lit = lit; if (name === "skin") whole(g);
}
/* what the living face needs of the start face, once for all figures (mimic.ts) */
const nets = new WeakMap<Data, Net>();
function net(d: Data): Net {
  const old = nets.get(d); if (old) return old; const g = geometry(d, "skin"), [, first, count] = d.h.meshes.skin.parts!.find(q => q[0] === "head")!, tri = (g.index!.array as Uint16Array).slice(first, first + count); let n = 0; for (const i of tri) if (i >= n) n = i + 1;
  const move = (name: string, key: string) => { const [r, at, from, k] = moveOf(d, name, key), v = new Int16Array(rows(d.raw, at, k, 3, 2).buffer), s = r / 2047, ix: number[] = [], w: number[] = []; for (let i = 0; i < k; i++) if (v[i * 3] || v[i * 3 + 1] || v[i * 3 + 2]) { ix.push(from + i); w.push(v[i * 3] * s, v[i * 3 + 1] * s, v[i * 3 + 2] * s); } return {at: Uint16Array.from(ix), d: Float32Array.from(w)}; };
  const tint = g.getAttribute("tint").array, parted = new Float32Array(n), laugh = move("skin", "mouth1"); laugh.at.forEach((i, k) => { if (i < n) parted[i] = laugh.d[k * 3 + 1]; });
  const all = ways(g.getAttribute("rest").array as Float32Array, g.getAttribute("normal").array as Float32Array, tri, n, i => tint[i * 4 + 3] > 127, parted, d.h.marks.slit.map(([u, v]) => [Math.abs(u * .44 - .22), 1.28 + v * .44]));
  const it: Net = {n, tri, ways: Object.values(all), lean: d.h.lean, shut: (k, name) => move(name, "shut" + k), own: k => move("skin", "mouth" + k), made: {}}; nets.set(d, it); return it;
}
const shade = (hex: string, k: number, to = "#000000") => "#" + new THREE.Color(hex).lerp(new THREE.Color(to), k).getHexString();
/* a colour of a sewn shoe's palette (tools/avatar/cobbler.py): "c" = the chosen colour as leather, "c+.3" = lighter, "c*.6" = darker, or a fixed one */
const dyed = (q: string, c: string) => q[0] !== "c" ? q : q[1] === "*" ? shade(c, 1 - +q.slice(2)) : q[1] === "+" ? shade(c, +q.slice(2), "#ffffff") : c;
const setCol = (m: THREE.MeshPhysicalMaterial, a: string, b?: string, c?: string) => { m.color.set(a); const u = uni(m); if (b) u.colB.value.set(b); if (c) u.colC.value.set(c); };

/* the second and third colour a material draws with (stripes, ribs, seams, lining) when they are not simply a darker shade of the chosen one: one line for each material */
const DYE: Record<string, (white: boolean) => [string?, string?]> = {
  shoe: white => [white ? "#ee8878" : undefined],
  jacket: white => [white ? "#34467a" : "#f1eee8"],
  bag: () => [undefined, "#26272c"],
};
const TEETH: [string, string] = ["#fbf6f0", "#c4605f"]; // and the tongue
/* a head cloth: the cap under a hijab is lighter (cap > 0) or darker than the cloth, as far as the colour allows; the shemagh is white with checks in its colour */
const scarf = (m: THREE.MeshPhysicalMaterial, c: string, checks: boolean, cap = 0) => { const l = new THREE.Color(c).getHSL({h: 0, s: 0, l: 0}).l; setCol(m, checks ? "#f3f0ea" : c, checks ? shade(c, .14) : (cap > 0 && l < .7) || l < .14 ? shade(c, Math.abs(cap), "#ffffff") : shade(c, Math.abs(cap)), "#25262b"); uni(m).seam.value.x = checks ? 1 : 0; };
const drop = (m: THREE.Mesh) => ([] as THREE.Material[]).concat(m.material, m.name.startsWith("skin") ? [] : m.customDepthMaterial || []).forEach(x => x.dispose());
/* the elbows bend forwards round the arm's own cross axis (the arms are modelled held a little out from the body) */
const UPPER = new THREE.Vector3(-.479, .878, -.009).normalize();      // the left upper arm at rest, from the elbow to the shoulder; the same on every build
const ELBOW = {foreL: new THREE.Vector3(.878, .479, -.042).normalize(), foreR: new THREE.Vector3(.878, -.479, .042).normalize()};
/* long hair hangs: down to the chin it goes with the head, and from the shoulders down it lies on the chest, so a tilted head doesn't swing the ends out in the air as if they were a board.
   Each point gets its share of the two (`tress` in Figure3); false = the hair ends above the shoulders and goes with the head alone. With the head straight and the arms down nothing moves.
   ASIDE: a lifted arm would come out through the locks in front of that shoulder, so they slide in over the chest and forwards (metres) */
const CHIN = 1.345, ONTO = 1.21, SHORT = 1.215, ASIDE = [.040, .034];
function falls(d: Data, name: string, g: THREE.BufferGeometry) {
  /* bands and beads go as the hair they sit on */
  const own = name.replace(/^(cap|tie)-/, "hair-"), all = geometry(d, d.h.meshes[own] ? own : name), low = all.userData.low ??= Array.from({length: all.getAttribute("rest").count}, (_, i) => all.getAttribute("rest").getY(i)).reduce((a, y) => Math.min(a, y), 9);
  if (low > SHORT) return false; if (g.getAttribute("skinIndex")) return true;
  const p = g.getAttribute("rest"), n = p.count, ix = new Uint8Array(n * 4), wt = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const w = Math.round(255 * step(CHIN, ONTO, p.getY(i))), x = p.getX(i), front = Math.round(w * step(.03, .08, Math.abs(x)) * step(-.02, .03, p.getZ(i)));
    ix[i * 4 + 1] = 1; ix[i * 4 + 2] = x > 0 ? 2 : 3; wt[i * 4] = 255 - w; wt[i * 4 + 1] = w - front; wt[i * 4 + 2] = front;
  }
  g.setAttribute("skinIndex", buf(ix, 4)); g.setAttribute("skinWeight", buf(wt, 4, true)); return true;
}
/* hairstyles that lie on the shoulders. They press the puffed sleeves of the blouse flat, as a hijab does (the move `laid`) */
const LAID = ["long", "wavy", "wavyfringe", "sidebraid", "layers", "boxbraids", "halfup", "blunt", "loclong", "boxbuns", "tightcurls"];
const turn = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
export type Move = Base | Gesture;
/* moves over standing in which the legs go far: a skirt gets new light in them, as when the figure walks (`hang`) */
const STEPS = new Set<Move>(["start", "stop", "startTwin", "stroll", "strollTwin", "arrive", "arriveTwin"]), LEAPS = new Set<Move>(["cheer", "hop", ...STEPS]);
/* the pieces of a look. A head cloth hides the hairstyle, which stays in the look; hair that is put up high has no room in a closed hat: there it is another piece, put up low at the neck
   (its name ends in "-hat"); a dress takes the place of top and bottom, which stay in the look too, and can be
   sewn from other pieces (`with`): [piece, material, colour, cloth], where nothing said means the dress's own (with a material of its own a piece keeps its own cloth). A jacket too can be worn with a tie or a jumper of its own */
function chosen({items, meshes}: Head, l: Look3) {
  const has = (kind: string, id: string) => id && items[kind + id] ? kind + id : "", cover = has("cover-", COVER_PIECE[l.cover] || l.cover), hat = cover ? "" : has("hat-", l.hat), hair = hat && items[hat].fit?.[2] == null && items["hair-" + l.hair + "-hat"] ? l.hair + "-hat" : l.hair, dress = has("dress-", l.dress), sewn = items[dress || has("top-", l.top)]?.with || [],
    onHead = cover ? [] : ["hair-" + hair, "cap-" + hair].filter(n => meshes[n]), top = dress ? "" : has("top-", l.top), bottom = dress ? "" : has("bot-", l.bottom);
  return {cover, hat, hair, onHead, dress, sewn, top, bottom, on: ["skin", cover, hat, ...onHead, dress, ...sewn.map(q => q[0]), top, bottom, has("shoe-", l.shoes), has("bag-", l.bag), has("glass-", l.glass), has("rings-", l.rings), has("phones-", l.phones), has("beard-", BEARD_IDS[l.beard])].filter(Boolean)};
}
export class Figure3 {
  root = new THREE.Group();
  bones: Record<string, THREE.Bone> = {};
  private rest: Record<string, THREE.Vector3> = {};
  private skel: THREE.Skeleton; private bind = new THREE.Matrix4();
  private mesh: Record<string, THREE.Mesh> = {}; private geo: Record<string, THREE.BufferGeometry> = {};
  private eyes: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>[] = [];
  private paint: {face: THREE.Texture; surf: THREE.Texture} | null = null; private paintKey = "";
  constructor(private d: Data) {
    for (const [n, , at] of d.h.bones) { const b = new THREE.Bone(); b.name = n; this.rest[n] = new THREE.Vector3(...at as [number, number, number]); this.bones[n] = b; }
    /* all of them first: a joint may hang on one that comes later in the list (the thumb on thumbBase) */
    for (const [n, p] of d.h.bones) { const b = this.bones[n]; b.position.copy(this.rest[n]); if (p) { b.position.sub(this.rest[p]); this.bones[p].add(b); } else this.root.add(b); }
    /* the joints along the arms (moves/twist.ts) sit where the arm's own joint is; they are not in the files */
    cupped(this.bones, this.rest);
    for (const [n, on] of MORE) { const b = new THREE.Bone(); b.name = n; this.rest[n] = this.rest[on].clone(); this.bones[n] = b; this.bones[on].add(b); }
    for (const [n, on, to] of CAPS) { const b = new THREE.Bone(); b.name = n; this.rest[n] = this.rest[to].clone(); b.position.copy(this.rest[to]).sub(this.rest[on]); this.bones[n] = b; this.bones[on].add(b); }
    for (const [n, q] of LINE) this.rest[n] = new THREE.Vector3(...q);
    this.root.updateMatrixWorld(true);
    for (const b of this.drop) { b.position.copy(this.rest.head).sub(this.rest.chest); this.bones.chest.add(b); b.updateMatrixWorld(true); } this.tress = new THREE.Skeleton([this.bones.head, ...this.drop]);
    this.skel = new THREE.Skeleton(Object.values(this.bones)); this.names = Object.keys(this.bones); this.bent.value.set(0, 0, this.names.indexOf("armL"), this.names.indexOf("armR")); this.first.value = this.names.indexOf(MORE[0][0]); this.held = this.names.map(() => new THREE.Quaternion());
    const idx: number[] = []; for (let j = 0; j < RINGS; j++) for (let i = 0; i < 36; i++) { const a = j * 36 + i, b = j * 36 + (i + 1) % 36; idx.push(a, a + 36, b, b, a + 36, b + 36); }
    for (const s of [1, -1]) {
      const g = new THREE.BufferGeometry(), n = (RINGS + 1) * 36; for (const [k, m] of [["position", 3], ["normal", 3], ["uv", 2], ["look", 2]] as const) g.setAttribute(k, buf(new Float32Array(n * m), m)); g.setIndex(s > 0 ? idx : idx.slice().reverse());
      const e = new THREE.Mesh(g, eyeMaterial()); e.receiveShadow = true; e.frustumCulled = false; this.bones.head.add(e); this.eyes.push(e);
    }
  }
  /* what long hair hangs from below the chin (`falls`): behind, in front on the left, in front on the right. They sit where the joint of the head does, but go with the chest */
  private drop = [0, 1, 2].map(() => new THREE.Bone()); private tress: THREE.Skeleton;
  /* no earring can be seen: the hair lies over both ears */
  earless = false;
  /* leaves out the hair, what is worn on the head and, when asked, the bag, for a picture of the clothes alone. A head cloth stays. Gives back how to undo it */
  bare(bag: boolean) { const off = Object.values(this.mesh).filter(m => m.visible && (/^(hair|cap|tie|hat|hatlogo|glass|lens|phones|rings|beard)-/.test(m.name) || bag && m.name.startsWith("bag-"))); for (const m of off) m.visible = false; return () => { for (const m of off) m.visible = true; }; }
  /* only the earrings that nothing lies over are drawn. low = under a turban or a beanie, only the first corners */
  private ears(l: Look3, low: number[] | undefined, over: string[], shut: boolean) {
    const id = "rings-" + l.rings, m = this.mesh[id]; this.earless = shut; if (!m) return; const g = m.geometry, start = (n: string) => geometry(this.d, n).getAttribute("rest").array, all = geometry(this.d, id).index!.array; if (g.index!.array === all) g.setIndex(buf(all.slice(), 1));
    const see = seenRings(g.getAttribute("position").array, all, low ? low[1] : all.length, [start(id), start("skin")], this.geo.skin.getAttribute("position").array, over.filter(n => this.mesh[n]).map(n => this.geo[n])); g.index!.array.set(see); g.index!.needsUpdate = true; g.setDrawRange(0, see.length); this.earless = !see.length;
  }
  /* headphones over the ears or round the neck (phones.ts) */
  private listen(id: string, s: Seat, cover = "") {
    const m = this.mesh[id], g = this.geo[id], own = geometry(this.d, id), at = (n: string) => this.geo[n].getAttribute("position").array as Float32Array, b = s.neck ? "chest" : "head", h = this.rest[b], hang = this.d.h.items[cover]?.hang, p = buf(new Float32Array(own.getAttribute("rest").array), 3);
    setPhones(p.array as Float32Array, own.getAttribute("rest").array, s, s.neck ? Object.keys(this.mesh).filter(n => /^(skin$|top-|dress-)/.test(n)).map(at) : [], hang && at(cover).subarray(0, hang[0] * hang[1] * 3)); g.setAttribute("position", p);
    if (s.neck) { g.setAttribute("normal", buf(new Float32Array(p.array.length), 3)); g.computeVertexNormals(); } else g.setAttribute("normal", own.getAttribute("normal"));
    this.bones[b].add(m); m.position.set(-h.x, -h.y, -h.z);
  }
  /* each kind of eye has its own eyeball. Only what shows between the lids is there, and a little more; the picture lies flat on it and knows where the lids are */
  private eyeball(kind: number, colour: number) {
    const o = this.d.h.eyes[kind], h = this.rest.head; this.eyes.forEach((e, k) => e.position.set((k ? -1 : 1) * o.c[0] - h.x, o.c[1] - h.y, o.c[2] - h.z));
    const key = kind + "," + colour; if (this.iris === key) return; this.iris = key; const mx = o.open.reduce((a, q) => a + q[0], 0) / 36, my = o.open.reduce((a, q) => a + q[1], 0) / 36;
    this.eyes.forEach((e, k) => {
      const s = k ? -1 : 1, {uv} = e.geometry.attributes, p = eyePicture(EYEC[colour] || EYEC[0], o, s), m = e.material, u = m.userData.u as EyeUniforms;
      for (let j = 0; j <= RINGS; j++) for (let i = 0; i < 36; i++) { const q = o.open[i], f = ringAt(j, q[0] - mx, q[1] - my); uv.setXY(j * 36 + i, .5 + s * (mx + (q[0] - mx) * f) / 2.02, .5 + (my + (q[1] - my) * f) / 2.02); } uv.needsUpdate = true;
      for (const t of [m.map, u.iris.value, u.over.value]) t?.dispose(); m.map = p.under; u.iris.value = p.iris; u.over.value = p.over; m.needsUpdate = true;
    }); this.turnEyes(o);
  }
  /* the eyeballs as the lids are now, and the iris where the eyes are turned: side = to the figure's left, rise = up (radians) */
  private turnEyes(o: Eye, face: Mimic | null = null, side = [0, 0], rise = 0) {
    const [lx, ly] = this.d.h.lean, room = irisRoom(o), A = Math.sin(rise), B = Math.cos(rise);
    this.eyes.forEach((e, k) => {
      const s = k ? -1 : 1, {position: p, normal: n, look} = e.geometry.attributes, by = face?.edge(k as 0 | 1), at = by ? o.open.map((q, i) => { const [a, b] = by(i); return [q[0] + a / o.r, q[1] + b / o.r]; }) : o.open, mx = at.reduce((a, q) => a + q[0], 0) / 36, my = at.reduce((a, q) => a + q[1], 0) / 36, S = Math.sin(side[k]), C = Math.cos(side[k]);
      for (let j = 0; j <= RINGS; j++) for (let i = 0; i < 36; i++) {
        const q = at[i], f = ringAt(j, q[0] - mx, q[1] - my), x = mx + (q[0] - mx) * f, y = my + (q[1] - my) * f, z = Math.sqrt(Math.max(0, 1 - x * x - y * y)), v = j * 36 + i, l = Math.hypot(x + z * lx, y + z * ly, z), X = s * x;
        p.setXYZ(v, X * o.r, y * o.r, (z - x * lx - y * ly) * o.r); n.setXYZ(v, s * (x + z * lx) / l, (y + z * ly) / l, z / l); look.setXY(v, .5 + (X * C - z * S) / room, .5 + (y * B - A * (X * S + z * C)) / room);
      }
      p.needsUpdate = n.needsUpdate = look.needsUpdate = true;
      /* the glint sits just below the lid when the eye is narrow */
      const u = e.material.userData.u as EyeUniforms, R = o.iris, gx = -.35 * R, top = [34, 35, ...Array(17).keys()].map(i => at[i]), lid = Math.min(...top.map((q, i) => { const r = top[i + 1], a = gx * s; return r && (q[0] - a) * (r[0] - a) <= 0 ? q[1] + (r[1] - q[1]) * (a - q[0]) / (r[0] - q[0] || 1) : 9; })), gy = Math.min(.36 * R, lid - .31 * R), big = 1 - .22 * step(.13 * R, .07 * R, gy);
      u.ball.value = o.r; u.glint.value.set(gx, gy, .21 * R * big, .24 * R * big); u.spark.value.set(.38 * R, -.44 * R, .10 * R);
    });
  }
  private put(name: string, kind: Kind, stuff?: Stuff) {
    const info = this.d.h.meshes[name], g = this.geo[name] ||= copy(geometry(this.d, name)); if (kind === "logo" && !g.getAttribute("uv")) g.setAttribute("uv", g.getAttribute("huv")); const it = this.d.h.items[name], mt = material(kind, it?.seam, stuff); uni(mt).air = this.air; uni(mt).bent = this.bent; uni(mt).joint = this.joint; uni(mt).stout = this.stout; uni(mt).girth = this.girth; uni(mt).first = this.first; uni(mt).past.value = geometry(this.d, name).userData.past ?? 1; uni(mt).wide.value = geometry(this.d, name).userData.wide ?? 0; let m: THREE.Mesh; uni(mt).gloss.value = this.d.h.items[name]?.shine ?? 1;
    if (it?.carry) { m = new THREE.Mesh(g, mt); this.root.add(m); }
    else if (info.bone === "head" && /^(hair|cap|tie)-/.test(name) && falls(this.d, name, g)) { const s = new THREE.SkinnedMesh(g, mt); this.root.add(s); s.bind(this.tress, this.bind); m = s; }
    else if (info.bone) { m = new THREE.Mesh(g, mt); const b = this.rest[info.bone]; m.position.set(-b.x, -b.y, -b.z); this.bones[info.bone].add(m); }
    else { const s = new THREE.SkinnedMesh(g, info.parts ? [mt] as unknown as THREE.Material : mt); this.root.add(s); s.bind(this.skel, this.bind); m = s; if (name === "skin") fistOn(this.d, g, s, this.bones); if (g.getAttribute("loose")) s.customDepthMaterial = shadowOf(uni(mt)); }
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.name = name; m.userData.kind = kind + (stuff || ""); m.renderOrder = kind === "hair" ? 2 : kind === "lash" ? 1 : 0; this.mesh[name] = m; return m;
  }
  /* puts on everything the look asks for and takes the rest off */
  wear(l: Look3) {
    this.lashK = 0; this.worn++; this.face(null); this.mimic = null; this.awake = false; if (l.beard && underChin(l)) l = {...l, beard: 0}; const skin = SKIN[l.skin] || SKIN[2], hc = HAIRC[l.hairC] || HAIRC[0], beard = (k: number) => new THREE.Color(hc.brow || hc.c).lerp(new THREE.Color(hc.brow ? hc.c : hc.tip), k), items = this.d.h.items, hide = new Set<string>(), want: Record<string, (m: THREE.Mesh) => void> = {};
    const pk = JSON.stringify([l.skin, l.brow, l.hairC, l.freck, l.gloss, l.beard, l.nose, l.chin === 4, l.dimple, l.eye, l.mole, l.moleS, l.moleZ, l.moleC, l.freckK, !!(l.lash || l.lashK), l.rouge, l.contour, l.shadow, l.stick]);
    if (pk !== this.paintKey) { this.paint?.face.dispose(); this.paint?.surf.dispose(); this.paint = facePicture(l, this.d.h.marks, {c: skin.c, lip: skin.lip, blush: skin.blush, hair: hc.brow || hc.c}); this.paintKey = pk; }
    /* a mesh in parts only draws the parts that nothing else covers, but the hand goes on into the sleeve (wrist.ts) */
    const show = (m: THREE.Mesh) => { m.geometry.clearGroups(); for (const [n, a, k] of this.d.h.meshes[m.name].parts!) { const q = !hide.has(n) ? k : n === "fore" ? wristOf(this.d).n : n === "legs" && !hide.has("sock") && items["shoe-" + l.shoes]?.bed ? geometry(this.d, "skin").userData.shin : 0; if (q) m.geometry.addGroup(a + k - q, q, 0); } return (m.material as THREE.MeshPhysicalMaterial[])[0]; };
    /* under a hijab no short hair is drawn on the skin either, as its edge lies on the sideburns */
    const {cover, hat, hair, onHead, dress, sewn, top, bottom} = chosen(this.d.h, l), bare = !!cover && !!items[cover].bare;
    want.skin = m => { const mt = show(m); if (tights && items["shoe-" + l.shoes]?.bed) stocking(m, this.d.h.meshes.skin.parts!, ["feet"], tights); setCol(mt, skin.c, hc.c); uni(mt).colC.value.copy(beard(.2)); mt.sheenColor.set(skin.glow); uni(mt).face.value = this.paint!.face; uni(mt).surf.value = this.paint!.surf; const st = bare ? undefined : items["hair-" + hair]; scalp(mt, st?.line, st?.scalp); const dim = cover ? items[cover].dim : hat ? undefined : st?.dim; dimmed(mt, dim != null ? rows(this.d.raw, dim, 128 * 48, 1, 1) as Uint8Array : undefined); uni(mt).beard.value.set(...([[0, 1, 0], [.14, .50, .30]][l.beard] || [0, 1, 0]) as [number, number, number]); uni(mt).burn.value.set(st?.line ? BURNS[l.beard] || 0 : 0, st?.scalp ? 0 : 1); uni(mt).stub.value = l.beard === 1 ? stubble() : null; };
    const made: Record<string, string> = {}, cloths: Record<string, Stuff | undefined> = {}, kind = (n: string) => (made[n] || items[n]?.mat || "skin") as Kind;
    let tights = ""; const use = (id: string, colour: string, mat = items[id]?.mat, stuff = items[id]?.stuff) => { const it = items[id]; if (!it) return; made[id] = mat; cloths[id] = stuff; (it.hides || []).forEach(h => hide.add(h));
      want[id] = m => { const raw = CLOTH[colour] || FRAME[colour] || CLOTH.white, k = /^(top|bot|dress|suit|cover)-/.test(id) ? {...raw, c: apart(raw.c, l.skin)} : raw /* never the colour of the skin (apart.ts) */, mt = this.d.h.meshes[id].parts ? show(m) : m.material as THREE.MeshPhysicalMaterial; if (tights && it.slot === "shoe") stocking(m, this.d.h.meshes[id].parts!, ["foot", "sock"], tights);
        if (it.slot === "beard") { mt.color.copy(beard(.2)); uni(mt).colB.value.copy(beard(1)); mt.roughness = .8; } else if (mat === "hair") setCol(mt, hc.c, hc.tip); else if (id === "teeth") { setCol(mt, ...TEETH); m.visible = true; } else if (mat === "hat") setCol(mt, k.c, shade(k.c, .42), "#26272d"); else if (mat === "scarf") scarf(mt, k.c, it.slot === "cover" && l.cover === "shemagh", it.cap); else if (mat === "lash") { setCol(mt, MASCARA); m.visible = false; /* only its points are used: the line and the hairs are made from them (`comb`) */ } else if (it.pal) it.pal.forEach((q, i) => (uni(mt).kpal.value as THREE.Color[])[i].set(q === "sock" ? tights || "#f3f1ec" : dyed(q, HIDE[colour] || k.c))); else { const [b, c] = it.dye || DYE[mat]?.(colour === "white") || []; setCol(mt, k.c, (mat === "bag" ? mate(k.c, it.duo) : b) || k.b || shade(k.c, .28), c || (mat === "denim" && [1, 14].includes(it.seam?.[2] ?? 0) ? skin.c /* seen through a worn knee */ : it.slot === "bot" ? "#2b2d38" : "#f7f6f3")); } }; };
    use(dress, l.dressC); for (const [n, mat, colour, stuff] of sewn) use(n, colour || (dress ? l.dressC : l.topC), mat || items[dress || top].mat, stuff || items[mat ? n : dress || top]?.stuff); use(top, l.topC); use(bottom, l.botC); if (!hide.has("fore")) hide.delete("upper"); /* a look into a short, wide sleeve on a lifted arm */ if (l.shoes) use("shoe-" + l.shoes, l.shoesC); const socks = want["bot-tights"] ? "bot-tights" : Object.keys(want).find(n => stockings(items[n])); if (socks) tights = ["check", "cord", "flora"].includes(made[socks] || "") ? "#55565f" : "#2b2d38";      /* tights go on down into the shoe, in the shade they have on that cloth (shade.ts) */
      /* in the sewn shoes the foot of the tights is the shoe's own sock, and in an open shoe the figure's own foot (cobbler.py, sandals.py) */
      if (hide.has("sock")) hide.add("cuff"); if (socks && ["foot", "cuff"].every(p => this.d.h.meshes["shoe-" + l.shoes]?.parts?.some(q => q[0] === p))) { hide.delete("sock"); hide.add("ankle"); }
    if (l.bag) use("bag-" + l.bag, l.bagC);
    if (cover) use(cover, l.coverC); else if (hair) { for (const n of onHead) use(n, ""); if (items["tie-" + hair]) use("tie-" + hair, items["tie-" + hair].tint || l.scarfC); }
    if (l.lash || l.lashK) use("lash", ""); if (l.mouth === 1) use("teeth", "");
    /* glasses with their lenses, and earrings where the ears can be seen (rings.ts) */
    const lain = items["hair-" + hair]?.ears || 0, hid = !cover && lain === 1;      // less than 1: the lobes show
    const gear = (id: string, colour: string) => { if (items[id]) want[id] = m => { const k = FRAME[colour] || CLOTH[colour] || FRAME.ink, mt = m.material as THREE.MeshPhysicalMaterial, t = items[id];
      if (t.mat === "lens") { m.castShadow = false; mt.color.set(t.tint || "#eef4f8"); mt.opacity = t.dark || .07; } else { setCol(mt, k.c, "#c9ccd2", k.k); uni(mt).gloss.value = k.k ? 2 : 1; if (t.slot === "phones") mt.roughness = .48; } }; };
    if (l.glass) { gear("glass-" + l.glass, l.glassC); gear("lens-" + l.glass, ""); } if (l.rings && !noRings(l) && !hid) gear("rings-" + l.rings, l.ringsC); if (l.phones) gear("phones-" + l.phones, l.phonesC);
    if (l.beard && items["beard-" + BEARD_IDS[l.beard]]) use("beard-" + BEARD_IDS[l.beard], "");
    /* a hat (not over a head cloth), and on some hats a brand mark */
    if (hat) { use(hat, l.hatC); const lg = items[hat].logo; if (lg && l.brand) { const ink = (CLOTH[l.hatC] || CLOTH.navy).c, light = new THREE.Color(ink).getHSL({h: 0, s: 0, l: 0}).l < .55, key = l.brand + (light ? "w" : "k");
      want[lg] = m => { const mt = m.material as THREE.MeshPhysicalMaterial; if (mt.userData.mark === key) return; const pic = markPicture(l.brand, light ? "#ffffff" : "#1d1f26", () => { if (mt.map) mt.map.needsUpdate = true; }); if (!pic) { m.visible = false; return; }
        mt.map?.dispose(); mt.map = new THREE.Texture(pic); mt.map.colorSpace = THREE.SRGBColorSpace; mt.map.anisotropy = 4; mt.map.needsUpdate = true; mt.needsUpdate = true; mt.userData.mark = key; m.visible = true; }; } }
    for (const h of hide) delete want[h];
    for (const n of Object.keys(this.mesh)) if (!want[n] || this.mesh[n].userData.kind !== kind(n) + (cloths[n] || "")) { const m = this.mesh[n]; m.removeFromParent(); drop(m); delete this.mesh[n]; }
    for (const [n, f] of Object.entries(want)) { if (!this.d.h.meshes[n]) continue; f(this.mesh[n] || this.put(n, kind(n), cloths[n])); }
    /* the shade under a hem: a top's on the skirt or the trousers, a skirt's on the legs and the shoes (`under` in shade.ts). A dress shades its own parts */
    const high = bottom && items[bottom].rise ? bottom : "", tucked = high && THIN.includes(shapeOf(this.d.h, top)) && top;
    const edgeOf = (n: string) => items[shapeOf(this.d.h, n)]?.edge, hem = (p: string) => Object.keys(want).some(n => n.startsWith("dress-")) && p === "top-" ? undefined : edgeOf(Object.keys(want).find(n => n.startsWith(p) && edgeOf(n)) || ""), upper = tucked ? undefined : hem("top-"), skirtHem = hem("bot-");
    for (const n of Object.keys(this.mesh)) { const bot = n.startsWith("bot-"), e = bot ? upper : n === "skin" || n.startsWith("shoe-") ? skirtHem : undefined, q = this.mesh[n].material, u = uni((Array.isArray(q) ? q[0] : q) as THREE.Material); if (!u?.edgeK) continue; u.edgeK.value.set(e ? bot ? .84 : .76 : 0, bot ? .044 : .10); if (e) u.edge.value = e.map(x => x * 1e-4); }
    /* ears lie flat under a head cloth. They stand out from the head (face.py), so hair that covers them (`ears`) lays them back too, and a little further still, or they would show as a bump between the cheek and the hair */
    const hood = Object.keys(want).some(n => items[n]?.hood) && !hide.has("hood"), over = Object.keys(want).map(n => items[n]?.over).find(q => q), on: Record<string, number> = {flat: cover ? 1 : lain === 1 ? 1.35 : Math.max(lain, hat === "hat-beanie" ? .6 : 0) /* the beanie is pulled over the ears */, hood: hood ? 1 : 0, coat: over ? over[0] : 0, room: over ? over[1] : 0, sleeve: hide.has("fore") ? 1 : 0, laid: (cover ? cover !== "cover-turban" : LAID.includes(l.hair)) ? 1 : 0, ["veil" + cover.slice(5)]: 1, under: high && !tucked ? 1 : 0, ...tucked ? {["in-" + high]: 1} : {}}; for (const k of faceOf(l)) on[k] = 1; if (l.chin) on["chin" + l.chin] = chinShare(l); if (l.jaw) on["chinJ" + l.jaw] = jawShare(l);
    this.on = on; this.mouth = l.mouth || 0; this.lid = this.d.h.eyes[l.eye] ? l.eye : 0; this.who = KINDS.findIndex(q => q.id === l.kind) + 1; this.body = (l.body < BODIES ? l.body : 0) + this.who * BODIES; this.stand(); const ph = l.phones && this.mesh["phones-" + l.phones] ? "phones-" + l.phones : "", worn = hat || cover; let sit: Seat | null = null;
    /* under a turban or the beanie only what hangs in the lobe is drawn, and the turban covers the lobes too, so there it is let down until it shows below the edge (`lobes` in tools/avatar/covers.py) */
    const drops = this.mesh["rings-" + l.rings], low = items[cover || hat]?.rings?.[l.rings]; if (drops && low) drops.position.y -= low[0];
    /* what is on the head comes first: hair and headphones, and the arms of the glasses under a cloth close round the face, fit themselves to it */
    const peak = items[hat]?.peak, tipped = peak && this.mesh["glass-" + l.glass] ? tipFor(peak, geometry(this.d, "glass-" + l.glass).getAttribute("rest").array) : 0;
    for (const n of [hat, items[hat]?.logo]) if (n && this.mesh[n]) tip(this.mesh[n], this.rest.head, tipped);      // a cap is worn a little higher with big glasses (peak.ts)
    if (worn && this.geo[worn]) form(this.d, worn, this.geo[worn], on, this.body, hat);
    if (ph) sit = worn && this.geo[worn] ? seat(this.geo[worn].getAttribute("position").array) : seat(onHead.flatMap(n => [...this.geo[n].getAttribute("rest").array]), true);
    this.under = {hat, tipped, hair: items["hair-" + hair]?.tuck ? [] : onHead};      // the head gives way under pressed hair, also while the eyes are shut (blink)
    for (const n of Object.keys(this.mesh)) if (n !== ph) form(this.d, n, this.geo[n], on, this.body, hat, sit, bare && n.startsWith("glass-") ? this.geo[cover] : null, hood, tipped, n === "skin" ? this.under.hair : onHead, l.shoes ? "shoe-" + l.shoes : "");
    if (sit) this.listen(ph, sit, cover);
    /* a bag, and its straps on what is worn (straps.ts): only when the bag, the clothes or the body is new */
    const names = Object.keys(this.mesh), bagn = names.find(n => n.startsWith("bag-") && !items[n].carry), clothes = names.filter(n => /^(top|bot|dress)-/.test(n)), straps = bagn && items[bagn].straps, shape = () => JSON.stringify([this.body, ...[bagn || "", ...clothes].map(n => [n, this.geo[n]?.userData.key || "[[],0]"])]);
    if (this.strapped !== shape()) {
      const arm = new Set(this.names.flatMap((n, i) => /^(cap|ball|arm|turn|low|fore|roll|hand)/.test(n) ? [i] : [])); clothes.forEach(n => unpress(this.geo[n])); if (bagn) liftBag(this.geo[bagn], items[bagn].probes || [], clothes.map(n => this.geo[n]), items[bagn].trunk, clothes.map(n => { const p = this.d.h.meshes[n].parts?.find(q => q[0] === "hood"); return p && [p[1], p[2], items[n].hood || 1]; }));
      if (straps) layStraps(this.geo[bagn], geometry(this.d, bagn), straps, clothes.map(n => ({g: this.geo[n], hood: (this.d.h.meshes[n].parts || []).filter(q => q[0] === "hood").map(q => [q[1], q[2]]), firm: n.startsWith("bot-")})), arm, this.names.length, p => { if (this.body) build(p, BUILD[this.body]); }, items[bagn].trunk); this.strapped = shape();
    }
    for (const n of Object.keys(this.mesh)) if (/^(hair|cap|tie|cover)-/.test(n)) overBag(this.geo[n], bagn ? this.geo[bagn] : null, n.startsWith("cover"));
    const tops = Object.keys(this.mesh).filter(n => /^(top|dress)-/.test(n) && this.geo[n].getAttribute("skinIndex")).map(n => this.geo[n]); for (const n of Object.keys(this.mesh)) if (n.startsWith("cover-")) onShoulders(this.geo[n], geometry(this.d, n), tops, this.names, !!items[n].hang); /* they go with a lifted arm */
    this.ears(l, low, [...onHead, "tie-" + hair, sit && !sit.neck ? ph : ""], hid);
    for (const n of Object.keys(this.mesh)) if (this.d.h.meshes[n].beard) onSkin(this.geo[n], geometry(this.d, n), this.geo.skin, geometry(this.d, "skin"), !items["hair-" + hair]?.scalp);
    this.geo.skin.setAttribute("tint", on.sleeve ? wristOf(this.d).tint : geometry(this.d, "skin").getAttribute("tint"));
    this.eyeball(this.lid, l.eyes);
    this.lashK = this.mesh.lash ? l.lashK || 1 : 0; this.comb();
    this.stride = Math.min(1, ...Object.keys(want).map(n => items[n]?.stride ?? 1)); /* a skirt makes the steps shorter */
    const bagArms = (bagn && items[bagn].arms) || [0, 0], wide = items[dress]?.arms || [0, 0]; this.spread = [0, 1].map(i => Math.max(bagArms[i], wide[i]));      /* a wide skirt holds them out too */
    this.trunk = new Around(Object.keys(this.mesh).filter(n => /^(top|bot|dress|suit)-/.test(n) && this.geo[n].getAttribute("skinWeight")).map(n => this.geo[n]));
    this.tall = HEIGHT[l.h] || HEIGHT[1]; this.takes(names.find(n => items[n]?.carry), clothes); this.pose("idle", 0);
    const more = beside(this.mesh.skin as THREE.SkinnedMesh, Object.keys(this.mesh).filter(n => /^(top|bot|dress|suit)-/.test(n)).map(n => this.mesh[n] as THREE.SkinnedMesh), this.names); if (Math.max(...more) > 0) { this.spread = this.spread.map((q, i) => q + more[i]); if (this.hold) this.hold.stance = []; this.pose("idle", 0); }      /* and so does a wide coat (beside.ts) */
  }
  private trunk: Around | null = null;
  /* a bag under the arm holds it out a little (`arms` in the bag's row: radians for the left and the right arm) */ private spread = [0, 0]; private tall = HEIGHT[1]; private on: Record<string, number> = {}; private under = {hat: "", tipped: 0, hair: [] as string[]}; private body = 0; private who = 0; private iris = ""; private lid = 0; private stride = 1;
  /* a bag in the hand (moves/carry.ts): the arm is held out just so far that the bag hangs free of what is worn round the legs. `carry` in its row = where the hand holds it, and half its thickness */
  private strapped = ""; private hold: Hold | null = null; private inHand: THREE.Mesh | null = null;
  private takes(bag: string | undefined, clothes: string[]) {
    this.inHand = bag ? this.mesh[bag] : null; this.hold = null; if (!bag) return; const [x, y, z, half] = this.d.h.items[bag].carry!, grip = new THREE.Vector3(x, y, z), hand = this.d.h.bones.find(q => q[0] === "handL")![2], h: Hold = this.hold = {grip, from: grip.clone().sub(new THREE.Vector3(...hand as [number, number, number])), stance: []}; let wide = 0;
    for (const n of clothes) { const p = this.geo[n].getAttribute("position").array; for (let i = 0; i < p.length; i += 3) if (p[i + 1] > .34 && p[i + 1] < .70 && p[i] > wide) wide = p[i]; }
    const held = this.spread; this.spread = [0, 0]; this.pose("idle", 0); const at = gripAt(this.rig, h, new THREE.Vector3()); this.spread = [Math.max(held[0], Math.min(.5, (wide + half + .012 - at.x) / (this.rest.armL.y - at.y))), held[1]]; h.stance = [];
  }
  /* a height on the start figure -> the same place on this one, and how much bigger it is there: a taller body lifts the head, but the head itself keeps nearly the same size */
  place(y: number): [number, number] { const T = this.tall, j = this.rest.head.y; return y > j ? [T.k * j + T.head * (y - j), T.head] : [T.k * y, T.k]; }
  /* one frame of a move; t in seconds. The moves are in moves/; a gesture as `mv` is laid over standing.
     `layers` are gestures laid over the base move, each with its own time and weight */
  pose(mv: Move, t: number, layers: Layer[] = [], you = 0) {
    const b = this.bones, rig = this.rig; this.clock = t; rig.you = you; rig.stride = this.road ? 1 : this.stride; /* on a road the whole step is made smaller (onRoad) */
    rig.wide = BUILD[this.body]?.out || 0; rig.g = +(this.who === 1); rig.m = +(this.who === 2); rig.near = rig.g * .032 - rig.m * .026;
    const hold = this.hold; if (hold && !hold.stance.length) stanceOf(rig, hold);
    const none = () => { for (const n in b) b[n].rotation.set(0, 0, 0); b.hips.position.copy(this.rest.hips); for (const s of ["L", "R"] as const) { b["shoulder" + s].position.copy(this.rest["shoulder" + s]).sub(this.rest.chest); rig.foot[s].way.set(0, 0, 0); rig.foot[s].turn.identity(); } };
    /* the arms go round the body and what is worn, not through it (clear.ts): what that takes is worked out the first time a move is used in an outfit. Only for the recorded moves: an arm that is posed by hand (arm.ts) stays as it was put */
    const trunk = this.trunk; for (const n of [mv, ...layers.map(l => l.mv)]) if (trunk && (n in LOOPS || n in LAST) && !trunk.has(n)) trunk.make(rig, n, {long: LOOPS[n as "run"] || LAST[n as "wave"] || 1, round: n in LOOPS, at: joined(n) || BASES[n as Base] || GESTURES[n as Gesture]}, () => { none(); BASES.idle(rig); });
    none();
    /* standing: the feet stay where they are in the stance (`stands`), whatever the body above them does */
    const base = mv in BASES ? mv as Base : "idle", stand = base === "idle"; BASES[base](rig, t); trunk?.put(rig, base, t); if (stand) { stands(rig, this.feet); if (t > 0 && base === mv) breathe(rig, t); }
    this.felt.fill(0); this.away = this.plain = 0;
    for (const l of base !== mv ? [{mv: mv as Gesture, t, w: 1}, ...layers] : layers) if (l.w > .001) {
      const w = Math.min(1, l.w), e = feeling(l.mv, l.t); this.lay((r, t) => { GESTURES[l.mv](r, t); trunk?.put(r, l.mv, t); }, l.t, w); this.away += (+AWAY.has(l.mv) - this.away) * w; this.plain += (+PLAIN.has(l.mv) - this.plain) * w;
      if (e) for (let i = 0; i < e.length; i++) this.felt[i] += (e[i] - this.felt[i]) * w;
    }
    const on = base !== mv ? 1 : Math.min(1, layers.reduce((a, l) => a + l.w, t)); if (stand && on > 0 && !STEPS.has(mv) && !layers.some(l => STEPS.has(l.mv))) reach(rig, this.feet, on);
    if (this.road) this.asks = onRoad(rig, this.steps, this.road);
    if (hold) carry(rig, hold, base, [...(base !== mv ? [[mv, 1] as [string, number]] : []), ...layers.map((l): [string, number] => [l.mv, l.w])]);
    twist(rig); if (hold && this.inHand) hangFrom(rig, hold, this.inHand); this.air.value.set(lifted(rig, "L"), lifted(rig, "R")); folded(rig, this.bent.value);
    /* taller pupils have longer legs and body, not a bigger head */
    const T = this.tall; this.root.scale.setScalar(T.k); b.head.scale.setScalar(T.head / T.k); this.drop.forEach((d, i) => { const s = [0, 1, -1][i], k = s && this.air.value.getComponent(i - 1); d.scale.copy(b.head.scale); d.position.copy(this.rest.head).sub(this.rest.chest); d.position.x -= s * k * ASIDE[0]; d.position.z += k * ASIDE[1]; }); if (!this.unseen) this.hang(!stand || LEAPS.has(mv) || layers.some(l => LEAPS.has(l.mv)));
  }
  /* on a road (walker.ts) the steps and the head follow it. asks = what the feet ask of the hips there */
  road: Under | null = null; asks: Asks = {up: 0, down: 0}; private steps = stance();
  /* only the joints are wanted, not a picture */
  unseen = false;
  /* how big its steps are: how big the figure is, and what a skirt leaves of them */
  get gait() { return {size: this.tall.k, stride: this.stride}; }
  /* lays a gesture over what the joints hold now: with w < 1 each joint goes only that part of the way */
  private lay(g: (r: Rig, t: number) => void, t: number, w: number) {
    const b = this.bones, names = this.names, q = this.held, {L, R} = this.rig.foot, ways = [b.hips.position, L.way, R.way], turns = [L.turn, R.turn];
    if (w < 1) { names.forEach((n, i) => q[i].copy(b[n].quaternion)); ways.forEach((v, i) => this.ways[i].copy(v)); turns.forEach((v, i) => this.turns[i].copy(v)); }
    g(this.rig, t);
    if (w < 1) { names.forEach((n, i) => b[n].quaternion.slerpQuaternions(q[i], this.tmp.copy(b[n].quaternion), w)); ways.forEach((v, i) => v.lerpVectors(this.ways[i], this.tmp3.copy(v), w)); turns.forEach((v, i) => v.slerpQuaternions(this.turns[i], this.tmp.copy(v), w)); }
  }
  private names: string[] = []; private held: THREE.Quaternion[] = []; private ways = [0, 1, 2].map(() => new THREE.Vector3()); private turns = [0, 1].map(() => new THREE.Quaternion()); private tmp = new THREE.Quaternion(); private tmp3 = new THREE.Vector3(); private feet = stance(); private air = {value: new THREE.Vector2()}; private bent = {value: new THREE.Vector4()}; private first = {value: 0}; private joint = {value: new THREE.Vector3()}; private stout = {value: 1}; private girth = {value: .0436};
  private rig: Rig = (() => {
    const S = this, rx = (n: string, x: number, y = 0, z = 0) => { S.bones[n].rotation.set(x, y, z); };
    const foot = () => ({way: new THREE.Vector3(), turn: new THREE.Quaternion()});
    return {b: this.bones, rest: this.rest, g: 0, m: 0, near: 0, wide: 0, stride: 1, you: 0, rx, foot: {L: foot(), R: foot()}, worn: () => Object.fromEntries(Object.keys(S.mesh).map(n => [n, S.geo[n]])), get skull() { return S.tall.head / S.tall.k; }, out: (side: "L" | "R") => S.rig.wide + S.spread[side === "L" ? 0 : 1],
      bend: (n: "foreL" | "foreR", x: number, inn = 0) => { const b = S.bones[n]; b.quaternion.setFromAxisAngle(ELBOW[n], -x); if (inn) b.quaternion.premultiply(turn.setFromAxisAngle(Z, n === "foreL" ? -inn : inn)); },
      arm: (side: "L" | "R", x: number, out: number, y = 0) => { const s = side === "L" ? 1 : -1, w = S.rig.wide; rx("arm" + side, x, y * s, s * ((out < 0 ? out + w : out) + S.spread[side === "L" ? 0 : 1])); }};
  })();
  /* between two striding legs a skirt is pulled so wide that its stored light no longer fits: while walking, a still copy is made of how the cloth hangs just then, with new light */
  private hung: Skirt[] = []; private veil: Veil | null = null;
  /* the tights in a piece: [first corner, how many] */
  private tights(n: string) { return (this.d.h.meshes[n].parts || []).filter(p => /^(tights|ankle)$/.test(p[0])).map(p => [p[1], p[2]]); }
  private hang(on: boolean) {
    const skirts = Object.values(this.mesh).filter(q => q.name !== "bot-tights" && (this.d.h.items[q.name]?.stride ?? 1) < 1) as THREE.SkinnedMesh[]; if (this.hung.some((h, i) => h.of.geometry !== skirts[i]?.geometry)) this.unhang();
    skirts.forEach(m => { m.visible = !on; }); this.hung.forEach(h => h.meshes.forEach(m => { m.visible = on; })); this.veil?.show(on); if (!on || !skirts.length) return;
    if (this.hung.length < skirts.length) { this.unhang(); this.hung = skirts.map(m => new Skirt(m, this.geo.skin, ["leg", "shin", "foot"].map(n => this.rest[n + "L"].y), this.tights(m.name))); this.root.add(...this.hung.flatMap(h => h.meshes));
      /* and a leg that comes out through it all the same is not drawn there */
      for (const {of, mesh, whole} of this.hung) { const o = of.geometry.userData.outer ||= sides(of.geometry, this.tights(of.name)); whole.setAttribute("outer", o); mesh.geometry.setAttribute("lining", lining(o)); }
      const legs = [...["skin", "bot-tights"].filter(n => this.mesh[n]).map(n => this.mesh[n]), ...this.hung.filter(h => this.tights(h.of.name).length).map(h => h.mesh)]; this.veil = new Veil(this.hung, legs.map(m => [m, uni((Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material)]), Math.min(...this.hung.map(h => h.hem)), Math.min(...this.hung.map(h => h.short)), Object.values(this.mesh).find(m => m.name.startsWith("shoe-"))); this.veil.show(true); }
    this.root.updateMatrixWorld(true); this.hung.forEach((h, i) => { h.wear(skirts[i].material); h.lay(); }); this.veil!.legs(this.bones, this.root);
  }
  private unhang() { this.hung.forEach(h => h.dispose()); this.hung = []; this.veil?.dispose(); this.veil = null; }
  /* the living face (mimic.ts): m = one number for each of FACE (moves/face.ts), or null while it is still. What it needs is made once for each look */
  private mimic: Mimic | null = null;
  /* makes that ahead of time, one step per call, so that the first moment after a change does not stop the picture; true when all of it is ready */
  readyFace() {
    /* the teeth and the tongue belong to every face that can open its mouth; they show only while it is open */
    if (!this.mesh.teeth && this.mesh.skin) { const m = this.put("teeth", this.d.h.items.teeth.mat as Kind); setCol(m.material as THREE.MeshPhysicalMaterial, ...TEETH); form(this.d, "teeth", this.geo.teeth, this.on, this.body); m.visible = false; }
    if (!this.mimic && this.mesh.skin) { this.mimic = new Mimic(net(this.d), this.own("skin"), this.d.h.eyes[this.lid], this.lid, this.mouth, this.mesh.lash ? this.own("lash") : null, this.own("teeth")); this.follow = Object.keys(this.mesh).filter(n => this.d.h.meshes[n].beard || n.startsWith("cover-")); return false; }
    /* a beard and a head cloth go with the face they lie on */
    const n = this.follow.pop(); if (n && this.mimic) { const g = this.own(n), {an, share} = geometry(this.d, n).userData as {an?: Uint16Array; share?: Float32Array}; this.mimic.ride(an && share ? {g, i: Uint32Array.from({length: an.length / 3}, (_, i) => i), an, w: share} : this.mimic.beside(g)); return false; }
    return true;
  }
  /* a piece with the shape of the start figure uses the numbers that all figures share (`form`). What goes with the living face gets its own, or the face of this figure would show on the others */
  private own(n: string) { const g = this.geo[n], all = geometry(this.d, n); for (const k of ["position", "normal"]) { const a = g.getAttribute(k) as THREE.BufferAttribute; if (a === all.getAttribute(k)) g.setAttribute(k, buf(Float32Array.from(a.array, v => a.normalized ? v / 127 : v), 3)); } return g; }
  /* the single lashes (lashes.ts) grow out of the dark band as it lies now, so this comes after everything that moves the lids */
  private lashK = 0; private fringe = new Lashes(); private hairs: THREE.Mesh | null = null; private combed = -1; private worn = 0; private laid: number[] = [];
  private comb(m: Mood | null = null) {
    const band = this.mesh.lash; if (!this.lashK || !band) { if (this.hairs) this.hairs.visible = false; return; }
    /* a face that is as good as still needs nothing new */
    const lay = m ? Array.from(m.subarray(0, PART.side)) : []; if (this.combed === this.worn && lay.length === this.laid.length && lay.every((v, i) => Math.abs(v - this.laid[i]) < .004)) return; this.laid = lay;
    const at = (g: THREE.BufferGeometry, n = "position") => g.getAttribute(n).array, skin = this.mesh.skin.geometry, now = [at(band.geometry), at(skin), at(skin, "normal")] as const;
    if (this.combed !== this.worn) { this.combed = this.worn; this.fringe.fit(this.lashK, band.geometry.index!.array, ...now, this.d.h.eyes[this.lid], Object.keys(this.mesh).some(n => n.startsWith("glass-")), this.lid === 3 ? .55 : 1);  /* Tunga lock: the fold hangs close over the lid */ } else this.fringe.follow(...now);
    const h = this.hairs ||= new THREE.Mesh(this.fringe.geometry, band.material); if (!h.parent) { h.name = "lashes"; h.frustumCulled = false; h.renderOrder = 1; this.bones.head.add(h); }
    h.geometry = this.fringe.geometry; h.material = band.material; h.position.copy(band.position); h.visible = true;
  }
  private follow: string[] = []; private mouth = 0;
  face(m: Mood | null, side = m ? [m[PART.side], m[PART.side]] : [0, 0], plain = 0, press = [0, 0]) {
    const eye = this.d.h.eyes[this.lid], shut = m ? Math.max(m[PART.lidL], m[PART.lidR]) : 0, skin = !!m && m.subarray(0, PART.side).some(v => Math.abs(v) > .002); if (!this.mesh.skin) return;
    const su = uni(([] as THREE.Material[]).concat(this.mesh.skin.material)[0] as THREE.MeshPhysicalMaterial); (su.press.value as THREE.Vector2).set(press[0], press[1]); (su.orb.value as THREE.Vector3).set(eye.c[0], eye.c[1], eye.r);  /* the folds round an eye that is pressed shut (PRESSED in shade.ts) */
    if (skin) { while (!this.readyFace()); this.mimic!.show(m!, plain, press); } else this.mimic?.rest(); const teeth = this.mesh.teeth; if (teeth) { teeth.visible = !!this.on.mouth1 || skin && (m![PART.jaw] > .02 || m![PART.upper] > .05); uni(teeth.material as THREE.MeshPhysicalMaterial).gloss.value = skin ? Math.max(0, 1 - 3 * m![PART.jaw]) : 1; }
    /* where the lids of a pressed eye meet, from the nose outwards in radii of the eyeball: the skin draws a dark line there, or without make-up one could hardly see that the eye is shut */
    press.forEach((w, k) => { if (!w || !skin) return; const by = this.mimic!.edge(k as 0 | 1), l = eye.open.map(([x, y], i) => { const [a, b] = by(i); return [x + a / eye.r, y + b / eye.r]; }).slice(16, 35).sort((a, b) => a[0] - b[0]), n = l.length - 1, seam = su.meet.value as number[]; (su.span.value as THREE.Vector2).set(l[0][0], l[n][0]);
      for (let j = 0, i = 0; j < 12; j++) { const x = l[0][0] + (l[n][0] - l[0][0]) * j / 11; while (i < n - 1 && x > l[i + 1][0]) i++; const [a, b] = [l[i], l[i + 1]]; seam[j] = a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0] || 1))); } });
    this.turnEyes(eye, skin ? this.mimic : null, side, m ? m[PART.rise] : 0); this.eyes.forEach((e, k) => { e.visible = press[k] < .8; }); for (const e of this.eyes) e.position.z = eye.c[2] - this.rest.head.z - eye.r * .1 * step(.6, 1, shut); /* behind closed lids the eyeball draws back a little */
    this.comb(skin ? m : null);
  }
  /* the face that goes with the gestures of the last `pose` (recorded with them), and how much the eyes look where that person looked instead of at the pupil */
  private felt: Mood = mood(); private away = 0; private plain = 0; private seen: Mood = mood(); private to = new THREE.Vector3();
  /* the living face of this picture: that face, a blink on top of it (lid 0 .. 1), and the eyes on the one who looks: `at` = that place in the room, side and rise = how far beside it they look just now (radians) */
  live(at: THREE.Vector3, lid = 0, side = 0, rise = 0) {
    if (!this.mesh.skin) return; if (!this.awake) { this.awake = this.readyFace(); this.since = this.clock; }
    const m = this.seen, h = this.bones.head, {side: S, rise: R, lidL, lidR} = PART, clip = (x: number, m: number) => x / (1 + (x / m) ** 6) ** (1 / 6); m.set(this.felt); h.updateWorldMatrix(true, false); const v = h.worldToLocal(this.to.copy(at)), y = Math.atan2(v.x, v.z), see = step(1.0, .6, Math.abs(y)) * (1 - this.away); /* who stands too far to the side can't be seen */
    const turn = this.eyes.map(e => clip((Math.atan2(v.x - e.position.x, v.z - e.position.z)) * see + side * (1 - this.away) + m[S] * this.away, .40)), up = clip(Math.atan2(v.y - this.eyes[0].position.y, Math.hypot(v.x, v.z)) * see + rise * (1 - this.away) + m[R] * this.away, .26);
    /* the upper lid goes with an eye that looks down or up (in a recording it does already) */
    for (const k of [lidL, lidR]) m[k] = Math.max(m[k] - up * (1 - this.away) * (up < 0 ? .9 : .45), lid);
    /* just after a change of the look the eyes go on, and the face comes back softly as soon as it can. */
    const on = this.awake ? step(0, .3, this.clock - this.since) : 0; for (let k = 0; k < S; k++) m[k] *= on;
    m[S] = 0; m[R] = up; this.face(m, turn, this.plain * on);
  }
  /* whether the face of this look is ready to move, since when, and the time of the last `pose` */
  private awake = false; private since = 0; private clock = 0;
  /* closes the eyes: 0 open .. 1 shut */
  blink(k: number) { this.face(k ? mood({lidL: k, lidR: k}) : null); }
  /* the joints follow the build of the body, and what hangs on a joint keeps its place on the head or the chest */
  private stand() {
    const at: Record<string, THREE.Vector3> = {}; for (const [n, , p] of this.d.h.bones) { const q = [...p]; if (this.body) build(q, BUILD[this.body]); at[n] = new THREE.Vector3(q[0], q[1], q[2]); }
    for (const [n, p] of this.d.h.bones) { this.rest[n].copy(at[n]); this.bones[n].rotation.set(0, 0, 0); this.bones[n].position.copy(at[n]); if (p) this.bones[n].position.sub(at[p]); this.bones[n].scale.setScalar(1); }
    for (const [n, on] of MORE) { this.rest[n].copy(at[on]); this.bones[n].rotation.set(0, 0, 0); }
    for (const [n, p] of LINE) { const q = [...p]; if (this.body) build(q, BUILD[this.body]); this.rest[n].set(q[0], q[1], q[2]); }
    for (const [n, on, to] of CAPS) { this.rest[n].copy(at[to]); this.bones[n].rotation.set(0, 0, 0); this.bones[n].position.copy(at[to]).sub(at[on]); this.bones[n].updateMatrix(); }
    this.joint.value.copy(at.foreL); const side = [.289, 1, -.036]; if (this.body) build(side, BUILD[this.body]); this.stout.value = (side[0] - at.foreL.x) / .04;      /* a place 4 cm beside the elbow: how much thicker the arm is than on the first body */
    /* and how thick the upper arm is, metres from its own line (HELD in shade.ts), at the back, where it is thickest: 6 cm above the elbow on some builds, 11 cm above it on others. Never under 39 mm: by the armpit a thin arm is not much thinner */
    this.girth.value = Math.max(.039, ...[[.06, .0466], [.11, .0425]].map(([a, r]) => { const q = [.249 - .479 * a, 1 + .878 * a, -.036 - r]; if (this.body) build(q, BUILD[this.body]); const d = new THREE.Vector3(q[0], q[1], q[2]).sub(at.foreL), up = Math.max(0, d.dot(UPPER) - .08); return -d.addScaledVector(UPPER, -d.dot(UPPER)).z - .003 + .06 * up; }));
    for (const [n, m] of Object.entries(this.mesh)) { const b = this.d.h.meshes[n].bone; if (b && !this.d.h.items[n]?.carry) m.position.copy(this.rest[b]).negate(); }
    this.root.scale.setScalar(1); const m = this.root.parent, r = this.root.rotation.y; m?.remove(this.root); this.root.rotation.y = 0; this.root.updateMatrixWorld(true); this.skel.calculateInverses(); this.root.rotation.y = r; m?.add(this.root);
  }
  dispose() { this.unhang(); for (const m of Object.values(this.mesh)) drop(m); for (const g of Object.values(this.geo)) g.dispose(); this.paint?.face.dispose(); this.paint?.surf.dispose(); this.fringe.dispose(); for (const e of this.eyes) { const {iris, over} = e.material.userData.u; for (const t of [e.material.map, iris.value, over.value]) t?.dispose(); e.geometry.dispose(); e.material.dispose(); } this.skel.dispose(); }
}

/* ---------- light and camera, the same for the design page and for the pictures on the islands ---------- */
const FOV = 20;
/* the room the figure mirrors: a pale sky, a warm floor and three large lamps */
function room() {
  const s = new THREE.Scene(), sky = new THREE.Mesh(new THREE.SphereGeometry(9, 32, 24), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying vec3 p; void main(){ vec3 c = mix(vec3(1.02,.90,.82), vec3(.92,.95,1.06), smoothstep(-.45,.35,p.y)); gl_FragColor = vec4(c * .95, 1.); }"}));
  s.add(sky);
  const lamp = (x: number, y: number, z: number, w: number, h: number, c: string, k: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  lamp(-3.2, 3.2, 4.4, 3.4, 3.4, "#fff3e6", 5.5); lamp(4.4, 1.6, 3.6, 3, 3.6, "#e6eeff", 2.2); lamp(2.6, 3.6, -4, 3, 2.4, "#fff0f4", 5); lamp(-3.6, 2.6, -3.6, 2.4, 2.4, "#e2ebff", 3); return s;
}
export function studio(canvas?: HTMLCanvasElement, w = 512, h = 768, ratio = 1) {
  const r = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true, preserveDrawingBuffer: true}); r.setPixelRatio(ratio); r.setSize(w, h, false);
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(r), rm = room(), env = pm.fromScene(rm, .02); s.environment = env.texture; s.environmentIntensity = .50; pm.dispose(); rm.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material)?.dispose(); });
  const key = new THREE.DirectionalLight("#fff0e0", 2.35); key.position.set(-1.25, 2.5, 3); key.target.position.set(0, .85, 0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = .55; key.shadow.bias = -.0008; key.shadow.normalBias = .014; key.shadow.intensity = .8;
  const c = key.shadow.camera; c.left = -1.05; c.right = 1.05; c.top = 1.15; c.bottom = -1.05; c.near = .5; c.far = 7;
  const fill = new THREE.DirectionalLight("#dbe7ff", .45); fill.position.set(2.4, 1.3, 2.2); const rim = new THREE.DirectionalLight("#fff0f4", 1.5); rim.position.set(1.3, 2.3, -2.4); const rim2 = new THREE.DirectionalLight("#dfe9ff", .8); rim2.position.set(-1.8, 1.9, -2);
  s.add(key, key.target, fill, rim, rim2);
  const cam = new THREE.PerspectiveCamera(FOV, w / h, .1, 20);
  return {r, s, cam, key, dispose() { env.dispose(); key.shadow.map?.dispose(); r.dispose(); }};
}

/* a round step to stand on, with the figure's own shadow on it */
export function podium(r = .46, colour = "#f1effc") {
  const h = .05, e = .016, pts = [[0, 0], [r - e, 0], ...[0, 1, 2, 3, 4, 5, 6].map(i => [r - e + e * Math.sin(i * Math.PI / 12), -e + e * Math.cos(i * Math.PI / 12)]), [r, -h]].map(([x, y]) => new THREE.Vector2(x, y)).reverse();
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 96), new THREE.MeshPhysicalMaterial({color: colour, roughness: .55, sheen: .3, sheenRoughness: .6, side: THREE.DoubleSide})); m.receiveShadow = true;
  /* the soft dark spot where the feet touch the ground */
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!, q = g.createRadialGradient(64, 64, 4, 64, 64, 62); q.addColorStop(0, "rgba(70,62,120,.62)"); q.addColorStop(.45, "rgba(70,62,120,.30)"); q.addColorStop(1, "rgba(70,62,120,0)"); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(.62, .46), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false})); s.rotation.x = -Math.PI / 2; s.position.set(0, .002, .02); m.add(s); return m;
}

/* ---------- where the camera looks ---------- */
/* the moving pictures on the islands: the frame of the standing picture with the same lower edge and scale, but taller, so the hop fits above it */
export const HOP_SEE = 2.22, HOP_Y = .94 - (2.06 - HOP_SEE) / 2;
export type View = "body" | "hop" | "face" | "shape" | "eye" | "brow" | "nose" | "mouth" | "chin" | "beard" | "build" | "hair" | "glass" | "top" | "bottom" | "shoes" | "hat" | "cover" | "phones" | "rings" | "kind" | "coat" | "dress" | "back" | "hand" | "right";
/* height in metres on the start figure, how much is seen (metres from top to bottom), how far the figure is turned.
   The whole body has the same frame for everyone, so the heights can be compared: the tallest hat on the tallest figure reaches 1.93 */
const VIEW: Record<View, [number, number, number]> = {body: [.94, 2.06, 16], hop: [HOP_Y, HOP_SEE, 16], face: [1.50, .56, 12], shape: [1.49, .52, 6], eye: [1.502, .235, 0], brow: [1.545, .24, 0], nose: [1.44, .22, 34], mouth: [1.395, .20, 8], chin: [1.375, .25, 14], beard: [1.355, .42, 20], build: [.98, 1.16, 8],
  hair: [1.50, .64, 26], glass: [1.49, .38, 14], top: [1.03, .68, 18], bottom: [.45, 1, 22], shoes: [.165, .50, 38], hat: [1.53, .70, 24], cover: [1.43, .78, 18], phones: [1.53, .66, 28], rings: [1.46, .30, 38],
  /* the question girl or boy: from the knees up, so that the face is big enough to tell by */ kind: [1.12, 1.62, 16],
  /* cards of clothes, up to the neck: a long coat, a dress or a sport set, and bags on the back, in the left hand and at the right hip */ coat: [.86, 1.02, 18], dress: [.655, 1.42, 16], back: [.90, .84, 150], hand: [.48, .70, -62], right: [.88, .84, 40]};
export function spot(f: Figure3, v: View): [number, number, number] { const [y, see, yaw] = VIEW[v]; if (v === "body" || v === "hop") return [y, see, yaw]; const [at, k] = f.place(y); return [at, see * k, yaw]; }
export function aim(st: ReturnType<typeof studio>, f: Figure3, y: number, see: number, yaw: number, aspect: number) {
  const dist = see / 2 / Math.tan(FOV / 2 * Math.PI / 180); f.root.rotation.y = yaw * Math.PI / 180;
  st.cam.aspect = aspect; st.cam.updateProjectionMatrix(); st.cam.position.set(0, y + .04 * dist, dist); st.cam.lookAt(0, y, 0);
}

/* the card of a piece the big figure wears is a picture of that figure, taken with its own renderer between two frames (Stage in Studio.tsx): nothing more is made or fetched for it.
   The canvas keeps its size, so the card is cut out of the middle of it. `step` = what the figure stands on, which is left out */
export function snap(st: ReturnType<typeof studio>, f: Figure3, v: View, step: THREE.Object3D, w: number, h: number) {
  const [y, see, yaw] = spot(f, v), el = st.r.domElement, wide = el.width / el.height, all = Math.max(see, see * w / h / wide), back = f.bare(v !== "back" && v !== "hand" && v !== "right"), out = document.createElement("canvas"); out.width = w; out.height = h;
  step.visible = false; f.pose("idle", 0); f.face(null); aim(st, f, y, all, yaw, wide); st.r.render(st.s, st.cam); step.visible = true; back();
  const q = el.height * see / all, p = q * w / h, g = out.getContext("2d")!; g.imageSmoothingQuality = "high"; g.drawImage(el, (el.width - p) / 2, (el.height - q) / 2, p, q, 0, 0, w, h); return out.toDataURL("image/webp", .9);
}

/* ---------- pictures ---------- */
/* one hidden renderer with one figure makes all still pictures: keeping them means the shaders are compiled once.
   They are put away when nothing has been drawn for a while. Everything is drawn at double size and made smaller, so thin hair stays smooth. */
let shared: {st: ReturnType<typeof studio>; f: Figure3; out: HTMLCanvasElement; under: ReturnType<typeof ground>} | null = null, rest = 0;
function open(d: Data) {
  if (!shared) { shared = {st: studio(), f: new Figure3(d), out: document.createElement("canvas"), under: ground(ISLES, false)}; shared.st.s.add(shared.f.root); }
  clearTimeout(rest); rest = window.setTimeout(() => { shared?.f.dispose(); shared?.under.dispose(); shared?.st.dispose(); shared?.st.r.forceContextLoss(); shared = null; }, 20000); return shared;
}
/* waits until the pieces are here and the graphics card has its programs ready, without stopping the page meanwhile; if that can't be told, the first picture simply takes longer */
export const warm = (st: ReturnType<typeof studio>) => st.r.compileAsync(st.s, st.cam).then(() => {}, () => {});
export async function warmBooth(d: Data, l: Look3) { await need(d, l); if (shared) return; const {st, f} = open(d); f.wear(l); await warm(st); }
/* the booth with this look on its figure, for a picture with a camera of its own (walker.ts) */
export async function stage(d: Data, l: Look3) { await warmBooth(d, l); const b = open(d); b.f.wear(l); return b; }
/* stands = with its shadow on the ground (ground.ts) */
export function booth(d: Data, l: Look3, mv: Move, t: number, v: View, w: number, h: number, layers?: Layer[], turned?: number, stands = false) {
  const {st, f, out, under} = open(d);
  st.r.setSize(w * 2, h * 2, false); f.wear(l); f.pose(mv, t, layers); const [y, see, yaw] = spot(f, v); aim(st, f, y, see, turned ?? yaw, w / h); if (stands) { st.s.add(under.all); under.lay(st, f, f.gait.size); } st.r.render(st.s, st.cam); under.all.removeFromParent();
  out.width = w; out.height = h; const g = out.getContext("2d")!; g.imageSmoothingQuality = "high"; g.drawImage(st.r.domElement, 0, 0, w, h); return out;
}
export const pause = () => new Promise(r => setTimeout(r));
export async function shoot(d: Data, l: Look3) {
  await warmBooth(d, l); const face = booth(d, l, "idle", 0, "face", 256, 256).toDataURL("image/webp", .9); await pause();
  return {face, body: booth(d, l, "idle", 0, "body", 324, 480, undefined, undefined, true).toDataURL("image/webp", .9)};
}
/* one sheet with every picture of the figure on the islands that moves (trip.ts says which, `cols` in a row). Drawn on its own, after the other pictures, so nothing waits for it.
   Each is as wide as the standing picture at half size, and taller (HOP_SEE) */
const CELL_W = 162, CELL_H = Math.round(240 * HOP_SEE / 2.06);
export async function shootMoves(d: Data, l: Look3, shots: Shot[], cols: number) {
  await warmBooth(d, l); const c = document.createElement("canvas"); c.width = CELL_W * cols; c.height = CELL_H * Math.ceil(shots.length / cols); const g = c.getContext("2d")!;
  for (const [i, {mv, t, w, yaw}] of shots.entries()) { await pause(); g.drawImage(mv === "run" ? booth(d, l, mv, t, "hop", CELL_W, CELL_H, [], yaw, true) : booth(d, l, "idle", 0, "hop", CELL_W, CELL_H, [{mv, t, w}], yaw, true), i % cols * CELL_W, Math.floor(i / cols) * CELL_H); }
  return packed(c);
}
/* such a sheet is large, so it is packed beside the page */
export async function packed(c: HTMLCanvasElement) {
  const pack = await new Promise<Blob>((r, no) => c.toBlob(b => b ? r(b) : no(new Error("no picture")), "image/webp", .82));
  return new Promise<string>((r, no) => { const f = new FileReader(); f.onload = () => r(f.result as string); f.onerror = () => no(f.error); f.readAsDataURL(pack); });
}
