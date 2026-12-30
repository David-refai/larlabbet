/* Does anything show between a top and what is worn below it? node waist.mjs <part.bin, or the folder with one file for each piece> [tops] [bottoms] [least millimetres]     (names with commas between, or "all")
   Every top against every bottom on the eight builds of the shared body, the girl's and the boy's, standing and five times in every movement. The numbers are millimetres: how far the edge of the trousers or the skirt
   reaches up behind the top's hem where it is least. Below 0 there is a gap. Long coats lift their hem with the knee in front of the body, so their numbers say nothing */
import {build} from "vite"; import {readFileSync, statSync} from "fs"; import {createRequire} from "module"; import {whole} from "./whole.mjs";
const root = new URL("../../", import.meta.url).pathname, {chromium} = createRequire(import.meta.url)(process.env.PW || "playwright"), [from = root + "app/public/body/avatar", t = "all", b = "all", least = 6] = process.argv.slice(2);
const r = await build({root, configFile: false, logLevel: "error", build: {write: false, minify: false, target: "es2022", lib: {entry: root + "tools/avatar/waist.ts", formats: ["iife"], name: "P"}}}), js = (Array.isArray(r) ? r[0] : r).output[0].code;
const web = await chromium.launch({args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]}), p = await web.newPage(); p.on("pageerror", e => console.log("ERR", e.message)); await p.setContent("<body></body>"); await p.addScriptTag({content: js});
const all = await p.evaluate(() => P.names()), pick = (s, l) => s === "all" ? l : s.split(","), poses = [["idle", 0], ...all.moves.flatMap(m => [.4, .8, 1.2, 1.7, 2.3].map(s => [m, s]))], tops = pick(t, all.tops), bottoms = pick(b, all.bottoms);
const {T, B} = await p.evaluate(a => P.measure(...a), [(statSync(from).isDirectory() ? whole(from) : readFileSync(from)).toString("base64"), tops, bottoms, poses, ["", "girl", "boy"], [0, 1, 2, 3, 4, 5, 6, 7]]); await web.close();
const none = [...tops.filter(q => !T[q]), ...bottoms.filter(q => !B[q])]; if (none.length) console.log("not in the file: " + none.join(", "));
const bad = [], on = bottoms.filter(q => B[q]), cell = s => String(s).slice(0, 6).padStart(7); console.log("".padEnd(13) + on.map(cell).join(""));
for (const q of tops.filter(q => T[q])) console.log(q.padEnd(13) + on.map(o => {
  let w = [9]; for (const k in T[q]) T[q][k].forEach((e, i) => e.forEach((y, j) => { const z = B[o][k][i][j]; if (y != null && z != null && z - y < w[0]) w = [z - y, k, ...poses[i]]; }));
  const mm = Math.round(w[0] * 1000); if (mm < least) bad.push([mm, q, o, ...w.slice(1)]); return cell(mm); }).join(""));
console.log(`${bad.length} of ${tops.length * on.length} pairs reach up less than ${least} mm`); for (const q of bad.sort((x, y) => x[0] - y[0]).slice(0, 12)) console.log(q.join("  ")); process.exitCode = +!!bad.length;
