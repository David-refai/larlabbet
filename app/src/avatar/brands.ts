/* Brand marks for hats. A mark is a small picture laid on the front of a hat (the piece hatlogo-<hat> in avatar.bin), so a brand can be
   swapped without touching the 3D file. David decided 2026-12-23 that real brands are shown everywhere; he was told that a public or sold
   app needs the brands' permission. The real marks are simple drawings here; a better picture can replace one by giving it `src`.
   Stars: a suggestion only. The shop is not built; nothing here takes stars from anyone. */
export type Brand = {id: string; name: string; stars: number; src?: string; draw?: (g: CanvasRenderingContext2D) => void};
/* marks are drawn in a box of 100 x 100: the sign above, the name below */
const sign = (g: CanvasRenderingContext2D, d: string) => g.fill(new Path2D(d));
const word = (g: CanvasRenderingContext2D, t: string, size = 17) => { g.font = `800 ${size}px system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, 50, 88); };
export const BRANDS: Brand[] = [
  {id: "nike", name: "Nike", stars: 200, draw: g => { sign(g, "M96 22C70 34 44 46 30 51 16 56 8 53 9 45 10 39 15 33 21 27 14 37 13 44 19 46 25 48 38 43 96 22Z"); word(g, "NIKE", 17); }},
  {id: "adidas", name: "Adidas", stars: 200, draw: g => { sign(g, "M18 66 30 59 40 74H24ZM36 56 49 48 66 74H50ZM54 44 68 36 92 74H76Z"); word(g, "adidas", 19); }},
  {id: "puma", name: "Puma", stars: 180, draw: g => { g.font = "900 34px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("PUMA", 50, 52); }},
  {id: "norrsken", name: "Norrsken", stars: 150, draw: g => { sign(g, "M50 4 57 27 81 28 62 42 69 66 50 52 31 66 38 42 19 28 43 27Z"); word(g, "NORRSKEN", 15); }},
  {id: "blixt", name: "Blixt", stars: 150, draw: g => { sign(g, "M58 2 28 42h18l-7 30 33-42H54Z"); word(g, "BLIXT", 19); }},
  {id: "fjall", name: "Fjäll", stars: 120, draw: g => { sign(g, "M6 70 34 24l13 19 15-25 32 52Z"); word(g, "FJÄLL", 18); }},
  {id: "horisont", name: "Horisont", stars: 100, draw: g => { g.lineWidth = 9; g.beginPath(); g.arc(50, 50, 24, Math.PI, 0); g.stroke(); g.fillRect(14, 54, 72, 8); word(g, "HORISONT", 14); }},
];
/* a plain hat costs its own stars; a branded one costs the brand's stars instead, so it feels worth saving for */
export const HAT_STARS: Record<string, number> = {cap: 40, snap: 50, visor: 30, bucket: 50, fedora: 80, straw: 60, fez: 70, beret: 60, flat: 70, cowboy: 90};
export const brandOf = (id: string) => BRANDS.find(b => b.id === id);

/* the picture laid on the hat: drawn once per brand and ink colour */
const made = new Map<string, HTMLCanvasElement | HTMLImageElement>();
export function markPicture(id: string, ink: string, done?: () => void) {
  const b = brandOf(id), k = id + ink; if (!b) return null; const have = made.get(k); if (have) return have;
  if (b.src) { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => done?.(); im.src = b.src; made.set(k, im); return im; }
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!; g.fillStyle = g.strokeStyle = ink; g.scale(2.56, 2.56); b.draw?.(g); made.set(k, c); return c;
}
