/* Draws arms and hands posed by hand.  node arms.mjs out.png '[shots]' W H cols [part.bin or the folder with the files]     shots: see arms-view.ts.
   `all` instead of shots: the sheet with every part on its own, from one end to the other (node arms.mjs out.png all 300 270 5) */
import {build} from "vite"; import {readFileSync, statSync, writeFileSync} from "fs"; import {createRequire} from "module"; import {whole} from "./whole.mjs";
const root = new URL("../../", import.meta.url).pathname, {chromium} = createRequire(import.meta.url)(process.env.PW || "playwright");
const [out, spec, W = 300, H = 300, cols = 6, from = root + "app/public/body/avatar"] = process.argv.slice(2), shots = spec === "all" ? null : JSON.parse(spec[0] === "@" ? readFileSync(spec.slice(1), "utf8") : spec);
const r = await build({root, configFile: false, logLevel: "error", build: {write: false, minify: false, target: "es2022", lib: {entry: root + "tools/avatar/arms-view.ts", formats: ["iife"], name: "P"}}});
const js = (Array.isArray(r) ? r[0] : r).output[0].code, bin = (statSync(from).isDirectory() ? whole(from) : readFileSync(from)).toString("base64");
const b = await chromium.launch({args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]}), p = await b.newPage(); p.on("console", m => m.type() === "error" && console.log(m.text().slice(0, 600))); p.on("pageerror", e => console.log("ERR", e.message));
await p.setContent("<body></body>"); await p.addScriptTag({content: js}); const url = await p.evaluate(([bin, s, W, H, cols]) => P.sheet(bin, s, W, H, cols), [bin, shots, +W, +H, +cols]); writeFileSync(out, Buffer.from(url.split(",")[1], "base64")); await b.close();
