/* Every joint of the figure to its end, one at a time, in any piece of clothing: does the body, or what is worn under it, come through?
     node joints.mjs <part.bin, or the folder with one file for each piece> <pieces> [builds] [out.png] [least square millimetres] [half]
   Pieces by the names of their files with commas between (top-tee,bot-jeans,dress-tiered,shoe-high,bag-cross,cover-classic), or tops, bottoms, dresses, shoes, bags, covers, all. A build is 0, 4girl, 7boy. `half` also looks half-way to each end.
   Prints for each piece what was found, with the joint that makes it, and draws the largest ones with a ring round them in out.png. "sheet" instead of the builds draws the movement itself in the first of the pieces.
   About 50 seconds for a piece on one build. What counts as a fault, and the movement: joints.ts */
import {build} from "vite"; import {readFileSync, statSync, writeFileSync} from "fs"; import {createRequire} from "module"; import {whole} from "./whole.mjs";
const root = new URL("../../", import.meta.url).pathname, {chromium} = createRequire(import.meta.url)(process.env.PW || "playwright"), [from = root + "app/public/body/avatar", what = "tops", builds = "0", out = "", least = 100, half] = process.argv.slice(2);
const r = await build({root, configFile: false, logLevel: "error", build: {write: false, minify: false, target: "es2022", lib: {entry: root + "tools/avatar/joints.ts", formats: ["iife"], name: "P"}}}), js = (Array.isArray(r) ? r[0] : r).output[0].code, bin = (statSync(from).isDirectory() ? whole(from) : readFileSync(from)).toString("base64");
const web = await chromium.launch({args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]}), p = await web.newPage(); p.on("pageerror", e => console.log("ERR", e.message)); p.on("console", m => m.type() === "error" && console.log(m.text().slice(0, 900))); await p.setContent("<body></body>"); await p.addScriptTag({content: js}); await p.evaluate(async bin => { window.C = await P.Check.of(bin); }, bin);
const all = await p.evaluate(() => P.names()), KINDS = {tops: "top-", bottoms: "bot-", dresses: "dress-", shoes: "shoe-", bags: "bag-", covers: "cover-", all: ""}, pieces = what.split(",").flatMap(q => q in KINDS ? all.filter(n => n.startsWith(KINDS[q])) : [q]), strange = pieces.filter(q => !all.includes(q));
if (strange.length) { console.log("no such piece: " + strange.join(", ")); process.exit(2); }
const save = u => writeFileSync(out, Buffer.from(u.split(",")[1], "base64"));
if (builds === "sheet") { save(await p.evaluate(q => { C.wear(P.lookOf(q, "0")); return C.sheet(["up", "low"], 25, 230, 8); }, pieces[0])); await web.close(); process.exit(0); }
const pictures = []; let bad = 0;
for (const body of builds.split(",")) for (const piece of pieces) {
  const t0 = Date.now(), {found, shots} = await p.evaluate(([piece, body, least, ways, draw]) => {
    C.wear(P.lookOf(piece, body)); const best = {}; for (const q of C.run(P.tried(piece), [0, 60, -60, 180], least, ways)) { const k = [q.what, q.piece, q.by, q.row].join(); if (!best[k] || best[k].mm < q.mm) best[k] = q; }
    const found = Object.values(best).filter(q => q.piece.startsWith(piece) || q.by.startsWith(piece)).sort((a, b) => b.mm - a.mm); return {found, shots: draw ? found.filter((q, i) => found.findIndex(o => o.what === q.what && o.piece === q.piece && o.by === q.by) === i).slice(0, 4).map(q => C.picture(q, 240).toDataURL("image/png")) : []};
  }, [piece, body, +least, half ? [.5, 1] : [1], !!out]);
  bad += +!!found.length; console.log(`${piece}  build ${body}  ${Math.round((Date.now() - t0) / 1000)} s  ${found.length ? "" : "nothing"}`);
  /* one line for each kind of fault: the joints that make it, the worst first */
  const kinds = new Map(); for (const q of found) { const name = q.what === "through" ? `${q.piece} through ${q.by}` : q.what === "inside" ? `the inside of ${q.piece}` : `${q.piece} drawn out`, l = kinds.get(name); if (l) l.push(q); else kinds.set(name, [q]); }
  for (const [name, l] of kinds) console.log(`    ${name}: ` + l.slice(0, 4).map(q => `${q.row}${q.k < 1 ? " half-way" : ""} (${{0: "front", 60: "its right", "-60": "its left", 180: "back"}[q.turn]}, ${q.mm} mm2${q.what === "drawn" ? `, ${q.much} times` : ""})`).join(", ") + (l.length > 4 ? ` and ${l.length - 4} more` : ""));
  shots.forEach((u, i) => pictures.push([u, `${piece} ${body}: ${found.filter((q, i) => found.findIndex(o => o.what === q.what && o.piece === q.piece && o.by === q.by) === i)[i].row}`]));
  if (out && pictures.length) save(await p.evaluate(async l => { const s = 240, n = 8, c = document.createElement("canvas"); c.width = s * Math.min(n, l.length); c.height = (s + 16) * Math.ceil(l.length / n); const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.font = "11px sans-serif";
    for (const [i, [u, name]] of l.entries()) { const im = new Image(); im.src = u; await im.decode(); const x = i % n * s, y = Math.floor(i / n) * (s + 16); g.drawImage(im, x, y); g.fillStyle = "#222"; g.fillText(name, x + 4, y + s + 12); } return c.toDataURL("image/png"); }, pictures));
}
await web.close(); console.log(`${pieces.length * builds.split(",").length} looks, ${bad} with something in them`); process.exitCode = +!!bad;
