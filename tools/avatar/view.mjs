/* node view.mjs out.png '[shots]' W H cols [part.bin, or the folder with one file for each piece]   (or '{"secs":12,"step":0.1,"react":[3]}' for a film of the design page's life, see film() in view.ts) */
import {build} from "vite"; import {readFileSync, statSync, writeFileSync} from "fs"; import {createRequire} from "module"; import {whole} from "./whole.mjs";
const root = new URL("../../", import.meta.url).pathname, {chromium} = createRequire(import.meta.url)(process.env.PW || "playwright");
const [out, spec, W = 420, H = 640, cols = 5, from = root + "app/public/body/avatar"] = process.argv.slice(2);
const what = JSON.parse(spec); for (const s of Array.isArray(what) ? what : [what]) if (typeof s.clip === "string") s.clip = JSON.parse(readFileSync(s.clip));
const r = await build({root, configFile: false, logLevel: "error", build: {write: false, minify: false, target: "es2022", lib: {entry: root + "tools/avatar/view.ts", formats: ["iife"], name: "P"}}});
const js = (Array.isArray(r) ? r[0] : r).output[0].code, bin = (statSync(from).isDirectory() ? whole(from) : readFileSync(from)).toString("base64");
const b = await chromium.launch({args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]}), p = await b.newPage();
p.on("console", m => (m.type() === "error" || process.env.LOG) && console.log(m.text().slice(0, 1800))); p.on("pageerror", e => console.log("ERR", e.message));
await p.setContent("<body></body>"); await p.addScriptTag({content: js});
const url = await p.evaluate(([bin, spec, W, H, cols]) => Array.isArray(spec) ? P.sheet(bin, spec, W, H, cols) : spec.pair ? P.pair(bin, spec, W, H) : spec.secs ? P.film(bin, spec, W, H, cols) : P.group(bin, spec.figs, W, H, spec), [bin, what, +W, +H, +cols]);
if (url[0] === "[") JSON.parse(url).forEach((u, i) => writeFileSync(out.replace("%", String(i).padStart(4, "0")), Buffer.from(u.split(",")[1], "base64"))); else writeFileSync(out, Buffer.from(url.split(",")[1], "base64")); await b.close();
