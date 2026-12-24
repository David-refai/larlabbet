/* Draws the ready-made pictures of the cards on the design page (app/src/avatar/cards.ts) from the figure's files. Run it after every new build of the figure, before build.sh:
     node cards.mjs              the lists whose pieces, colours or order have changed since their pictures were drawn
     node cards.mjs all          every list (ten minutes or so): after a change of the light, the cloth or the camera
     node cards.mjs coats bags   only these
     node cards.mjs check        draws nothing: says which lists are out of date, and ends with an error if there are any
   It writes app/public/body/avatar/cards/, the same into body/avatar/cards/, and app/src/avatar/cards.json. With OUT=folder everything goes there instead, to be looked at first */
import {build} from "vite"; import {createHash} from "crypto"; import {createRequire} from "module"; import {existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from "fs"; import {gunzipSync} from "zlib"; import {whole} from "./whole.mjs";
const root = new URL("../../", import.meta.url).pathname, {chromium} = createRequire(import.meta.url)(process.env.PW || "playwright"), from = root + "app/public/body/avatar", {OUT} = process.env, asked = process.argv.slice(2);
const to = OUT ? [OUT] : [from + "/cards", root + "body/avatar/cards"], said = OUT ? OUT + "/cards.json" : root + "app/src/avatar/cards.json", mark = b => createHash("sha1").update(b).digest("hex").slice(0, 8);
const r = await build({root, configFile: false, logLevel: "error", build: {write: false, minify: false, target: "es2022", lib: {entry: root + "tools/avatar/cards.ts", formats: ["iife"], name: "P"}}});
const b = await chromium.launch({args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]}), p = await b.newPage(); p.setDefaultTimeout(0);
p.on("pageerror", e => { console.log("ERR", e.message); process.exitCode = 1; });
await p.setContent("<body></body>"); await p.addScriptTag({content: (Array.isArray(r) ? r[0] : r).output[0].code}); await p.evaluate(bin => P.open(bin), whole(from).toString("base64"));
const {files} = JSON.parse((q => q.subarray(4, 4 + q.readUInt32LE(0)))(gunzipSync(readFileSync(from + "/index.bin")))), lists = await p.evaluate(() => Object.keys(P.LISTS)), old = existsSync(said) ? JSON.parse(readFileSync(said, "utf8")) : {}, now = {}, names = (l, s) => s.skins > 1 ? Array.from({length: s.skins}, (_, i) => `${l}-${i}.webp`) : [l + ".webp"];
for (const l of lists) { const {rows, files: f} = await p.evaluate(l => P.needs(l), l); now[l] = mark(JSON.stringify([rows, f.map(n => files[n]?.[0])])); }
const stale = lists.filter(l => old[l]?.from !== now[l] || !names(l, old[l]).every(n => existsSync(to[0] + "/" + n)));
if (asked[0] === "check") { console.log(stale.length ? "out of date: " + stale.join(", ") : "all pictures are of the present figure"); process.exitCode = stale.length ? 1 : 0; }
else {
  for (const to1 of to) mkdirSync(to1, {recursive: true});
  const save = () => writeFileSync(said, "{\n" + lists.filter(l => old[l]).map(l => JSON.stringify(l) + ": " + JSON.stringify(old[l])).join(",\n") + "\n}\n");
  for (const l of asked[0] === "all" ? lists : asked.length ? asked : stale) {
    const t = Date.now(), {pictures, cards, ...s} = await p.evaluate(l => P.sheets(l), l), bytes = pictures.map(u => Buffer.from(u.split(",")[1], "base64"));
    old[l] = {...s, mark: mark(Buffer.concat(bytes)), from: now[l], cards}; names(l, s).forEach((n, i) => { for (const to1 of to) writeFileSync(to1 + "/" + n, bytes[i]); }); save();
    console.log(l.padEnd(13), String(Object.keys(cards).length).padStart(2), "cards,", String(Math.round(bytes[0].length / 1000)).padStart(3), "KB a sheet,", ((Date.now() - t) / 1000).toFixed(0), "s");
  }
  const all = lists.filter(l => old[l]).flatMap(l => names(l, old[l])); for (const to1 of to) for (const f of readdirSync(to1)) if (f.endsWith(".webp") && !all.includes(f)) rmSync(to1 + "/" + f);
}
await b.close();
