/* Draws the ready-made pictures of the cards (app/src/avatar/cards.ts says what they are for). Run with cards.mjs. */
import {booth, files, unpack, type Data, type View} from "../../app/src/avatar/figure";
import {GAP, framed} from "../../app/src/avatar/cards";
import {BAGS, BAG_START, BOT_START, COATS, DRESSES, DRESS_START, KINDS, READY, SETS, SHOES, SHOE_START, SKIN, SKIRTS, SMART, START, SWEATERS, TOP_START, TRACK_BOTTOMS, TRACK_TOPS, TROUSERS, asKind, firstFor, type Look3, type Opt} from "../../app/src/avatar/look";

/* id, colour, what is worn, what is seen */
type Row = [string, string, Partial<Look3>, View];
type List = {w: number; h: number; big?: boolean; rows: Row[]};
/* worn beside the piece itself: plain and light, so that the piece is what one looks at. Bags hang over the white hoodie they were approved on, and shoes are seen without trousers */
const PLAIN: Look3 = {...START, hair: "crop", top: "tee", topC: "white", bottom: "jeans", botC: "denim"};
const SQUARE = {w: 224, h: 224}, TALL = {w: 204, h: 289};
const tops = (l: Opt[]): List => ({...SQUARE, rows: l.map(o => [o.id, TOP_START[o.id], {top: o.id, topC: TOP_START[o.id]}, framed("top", o.id)])});
const bottoms = (l: Opt[]): List => ({...SQUARE, rows: l.map(o => [o.id, BOT_START[o.id], {bottom: o.id, botC: BOT_START[o.id]}, framed("bottom", o.id)])});
/* the start figures that are offered to a girl, to a boy and to everybody (firstFor in look.ts): a card shows exactly what the pupil gets. By number, because that is how the keys of cards.json come back, whatever order they were written in */
const figures = (kind: string): List => ({w: 336, h: 476, big: true, rows: [...firstFor(kind)].sort((a, b) => a - b).map(i => [String(i), "", asKind(READY[i], kind), "body"])});
export const LISTS: Record<string, List> = {
  coats: tops(COATS), sweaters: tops(SWEATERS), smart: tops(SMART), tracktops: tops(TRACK_TOPS),
  trousers: bottoms(TROUSERS), skirts: bottoms(SKIRTS), trackbottoms: bottoms(TRACK_BOTTOMS),
  sets: {...TALL, rows: SETS.map(o => [o.id, o.topC, {top: o.top, topC: o.topC, bottom: o.bottom, botC: o.botC}, framed("dress", o.id)])},
  dresses: {...TALL, rows: DRESSES.map(o => [o.id || "none", DRESS_START[o.id] || "", {dress: o.id, dressC: DRESS_START[o.id]}, framed("dress", o.id)])},
  bags: {...SQUARE, rows: BAGS.map(o => [o.id || "none", BAG_START[o.id] || "", {top: "hoodie", botC: "denimD", bag: o.id, bagC: BAG_START[o.id]}, framed("bag", o.id)])},
  shoes: {...SQUARE, rows: SHOES.map(o => [o.id, SHOE_START[o.id], {bottom: "shorts", shoes: o.id, shoesC: SHOE_START[o.id]}, framed("shoes", o.id)])},
  ready: figures(""), "ready-girl": figures("girl"), "ready-boy": figures("boy"),
  kind: {w: 336, h: 476, big: true, rows: KINDS.map(k => [k.id, "", {...asKind(READY[firstFor(k.id)[0]], k.id), h: 1}, "kind"])},
};
let d: Data;
export async function open(bin: string) { d = await unpack(Uint8Array.from(atob(bin), c => c.charCodeAt(0)).buffer); }
const dressed = (l: List, look: Partial<Look3>): Look3 => l.big ? {...START, ...look} : {...PLAIN, ...look};
/* what a list's pictures are made of: the looks, and the files they need. cards.mjs tells by this if the pictures are out of date */
export const needs = (name: string) => ({rows: LISTS[name].rows, files: [...new Set(LISTS[name].rows.flatMap(r => files(d, dressed(LISTS[name], r[2]))))].sort()});
/* one list: a sheet for each skin colour, or a single one of whole figures, which have their own */
export function sheets(name: string) {
  const l = LISTS[name], {w, h, rows} = l, cols = Math.min(l.big ? 4 : 5, rows.length), all = Array.from({length: l.big ? 1 : SKIN.length}, () => { const c = document.createElement("canvas"); c.width = (w + GAP) * cols; c.height = (h + GAP) * Math.ceil(rows.length / cols); return c; });
  rows.forEach(([, , look, view], i) => all.forEach((c, skin) => c.getContext("2d")!.drawImage(booth(d, l.big ? dressed(l, look) : {...dressed(l, look), skin}, "idle", 0, view, w, h), i % cols * (w + GAP), Math.floor(i / cols) * (h + GAP))));
  return {w, h, cols, skins: all.length, cards: Object.fromEntries(rows.map(r => [r[0], r[1]])), pictures: all.map(c => c.toDataURL("image/webp", .86))};
}
