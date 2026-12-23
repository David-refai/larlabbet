/* node view.mjs out.png '[shots]' W H cols [bin] */
import {build} from "vite"; import {readFileSync, writeFileSync} from "fs"; import {createRequire} from "module";
const root = new URL("../../", import.meta.url).pathname, {chromium} = createRequire(import.meta.url)(process.env.PW || "playwright");
const [out, spec, W = 420, H = 640, cols = 5, binf = root + "app/public/body/avatar.bin"] = process.argv.slice(2);
const r = await build({root, configFile: false, logLevel: "error", build: {write: false, minify: false, target: "es2022", lib: {entry: root + "tools/avatar/view.ts", formats: ["iife"], name: "P"}}});
const js = (Array.isArray(r) ? r[0] : r).output[0].code, bin = readFileSync(binf).toString("base64");
const b = await chromium.launch({args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]}), p = await b.newPage();
p.on("console", m => (m.type() === "error" || process.env.LOG) && console.log(m.text().slice(0, 1800))); p.on("pageerror", e => console.log("ERR", e.message));
await p.setContent("<body></body>"); await p.addScriptTag({content: js});
const url = await p.evaluate(([bin, spec, W, H, cols]) => Array.isArray(spec) ? P.sheet(bin, spec, W, H, cols) : P.group(bin, spec.figs, W, H, spec), [bin, JSON.parse(spec), +W, +H, +cols]);
writeFileSync(out, Buffer.from(url.split(",")[1], "base64")); await b.close();
