/* node tools/avatar/selfies.mjs out.png '[selfies as JSON, or a file]' size cols '{look}' [part.bin or folder] */
import {build} from "vite"; import {readFileSync, statSync, writeFileSync, existsSync} from "fs"; import {createRequire} from "module"; import {whole} from "./whole.mjs";
const root = new URL("../../", import.meta.url).pathname, {chromium} = createRequire(import.meta.url)(process.env.PW || "playwright");
const [out, spec, size = 240, cols = 5, look = "{}", from = root + "app/public/body/avatar"] = process.argv.slice(2);
const list = existsSync(spec) ? JSON.parse(readFileSync(spec, "utf8")) : /^[\[{]/.test(spec) ? JSON.parse(spec) : spec;
const r = await build({root, configFile: false, logLevel: "error", build: {write: false, minify: false, target: "es2022", lib: {entry: root + "tools/avatar/selfie-view.ts", formats: ["iife"], name: "P"}}});
const js = (Array.isArray(r) ? r[0] : r).output[0].code, bin = (statSync(from).isDirectory() ? whole(from) : readFileSync(from)).toString("base64");
const b = await chromium.launch({args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]}), p = await b.newPage();
p.on("console", m => console.log(m.text().slice(0, 600))); p.on("pageerror", e => console.log("ERR", e.message));
await p.setContent("<body></body>"); await p.addScriptTag({content: js});
const url = await p.evaluate(([bin, list, size, cols, look]) => P.sheet(bin, list, size, cols, look), [bin, list, +size, +cols, JSON.parse(look)]);
writeFileSync(out, Buffer.from(url.split(",")[1], "base64")); await b.close();
