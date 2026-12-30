/* What each choice on the design page fetches, in the order of the page. packs.mjs decides from it which files lie together. Runs in Node, without drawing anything */
import {files, unpack} from "../../app/src/avatar/figure";
import * as L from "../../app/src/avatar/look";

type Row = {list: string; own: string[]};
const ids = (l: {id: string}[]) => l.map(o => o.id).filter(Boolean), after = (l: unknown[]) => l.map((_, i) => i).slice(1);
/* each list with the field its choices are saved in and what the files of its pieces begin with. The parts of the face have files of their own only for the moves of the skin */
const LISTS: [string, keyof L.Look3, string, (string | number)[]][] = [
  ["face", "face", "", after(L.FACES)], ["chin", "chin", "", after(L.CHINS)], ["chin", "bone", "", after(L.BONES)], ["chin", "jaw", "", after(L.JAWS)], ["chin", "dimple", "", [1]], ["eye", "eye", "", after(L.EYES)],
  ["nose", "nose", "", after(L.NOSES)], ["lips", "lips", "", after(L.LIPS)], ["lips", "mouth", "", after(L.MOUTHS)], ["beard", "beard", "", L.BEARD_ORDER.slice(1)],
  ["hair", "hair", "hair-", ids(L.HAIRS)], ["cover", "cover", "cover-", ids(L.COVERS)], ["hat", "hat", "hat-", ids(L.HATS)], ["glass", "glass", "glass-", ids(L.GLASSES)], ["glass", "phones", "phones-", ids(L.PHONES)], ["glass", "rings", "rings-", ids(L.RINGS)],
  ["top", "top", "top-", ids([...L.COATS, ...L.SWEATERS, ...L.SMART, ...L.TRACK_TOPS])], ["bottom", "bottom", "bot-", ids([...L.TROUSERS, ...L.TRACK_BOTTOMS, ...L.SKIRTS])], ["dress", "dress", "dress-", ids(L.DRESSES)], ["bag", "bag", "bag-", ids(L.BAGS)], ["shoe", "shoes", "shoe-", ids(L.SHOES)]];
export async function choices(index: ArrayBuffer): Promise<{first: string[]; waiting: string[]; rows: Row[]}> {
  const d = await unpack(index, () => Promise.reject(new Error("only the index is here"))), of = (l: Partial<L.Look3>) => files(d, {...L.START, ...l}), plain = new Set(of({}));
  const row = (list: string, l: Partial<L.Look3>, own = ""): Row => ({list, own: of(l).filter(f => !plain.has(f) || f === own)}), rows: Row[] = [];
  for (const [list, field, start, l] of LISTS) for (const id of l) { rows.push(row(list, {[field]: id}, start && start + id)); if (field === "hair") rows.push(row(list, {hair: id as string, hat: "cap"}, start + id)); }
  /* the first figure a new pupil meets: one up to grade 6 and before the question, and then a girl or a boy */
  const first = ["", "girl", "boy"].flatMap(k => files(d, L.asKind(L.READY[L.firstFor(k)[0]], k)));
  return {first: ["index", ...new Set(first)], waiting: L.WAITING, rows: rows.map(r => ({...r, own: r.own.filter(f => f !== "hat-cap" || r.list === "hat")}))};
}
