/* Which of the figure's files lie together where an app may only hold so many: a version of an artifact on claude.ai takes 512 files, and the figure alone has more than four hundred.
   In the app itself each piece stays a file of its own (pack.py); only the builds for claude.ai put them together, with tools/packer.mjs, and app/src/packs.ts reads them.
     node packs.mjs [folder]              prints the packs, {"fig-hat1": ["body/avatar/hat-cap.bin", ...], ...}. What is not named there stays a file of its own. folder = where body/avatar lies, app/public if left out
     node packs.mjs [folder] --waiting    prints the files of what is made but still waits for a yes (WAITING in look.ts), for packer.mjs --without=
   What is fetched together lies together, and a phone never fetches much for something small:
   - what the first figure of a new pupil needs stays alone, so that it comes as quickly as before, and so does every piece over LARGE. Only the index and the skin share a pack: no figure is drawn without both,
   - a piece that is only ever worn with another one lies with it (the shirt of a suit jacket, the buttons of a dress),
   - small pieces lie together in the order of the lists on the design page, where neighbours are drawn together. The parts of the face in smaller packs, because a pupil's own face needs five of them,
   - the pictures on the cards by the tabs they are shown on, for one skin colour at a time. Those of the start figures stay alone: they are the first thing a new pupil sees.
   A new piece finds its place by itself. */
import {build} from "vite"; import {readFileSync, readdirSync, statSync} from "fs";
const args = process.argv.slice(2), root = new URL("../../", import.meta.url).pathname, dir = (args.find(a => !a.startsWith("--")) || root + "app/public") + "/body/avatar/", LARGE = 100e3, PACK = 150e3, FACE = 45e3, OF_FACE = ["face", "chin", "eye", "nose", "lips"];
/* the tabs (Studio.tsx) whose sheets share a pack. A list that is not named here gets a pack of its own for each skin colour */
const TABS = {jackets: ["coats", "sets", "tracktops", "trackbottoms"], sweaters: ["sweaters", "smart", "bags"], trousers: ["trousers", "shoes"], skirts: ["skirts", "dresses"]};

const r = await build({root, configFile: false, logLevel: "error", build: {write: false, minify: false, target: "es2022", lib: {entry: root + "tools/avatar/packs.ts", formats: ["iife"], name: "P"}}});
const P = new Function((Array.isArray(r) ? r[0] : r).output[0].code + "; return P;")(), there = new Set(readdirSync(dir).filter(f => f.endsWith(".bin")).map(f => f.slice(0, -4))), size = f => statSync(dir + f + ".bin").size;
const {first, waiting, rows} = await P.choices(new Uint8Array(readFileSync(dir + "index.bin")).buffer), users = {}, packs = [], place = {}, open = {};
rows.forEach((row, i) => { for (const f of row.own) (users[f] ||= []).push(i); });
const put = (f, p) => { if (!packs.includes(p)) packs.push(p); p.files.push(f); p.size += size(f); place[f] = p; }, fresh = list => ({list, files: [], size: 0});
for (const f of new Set(first)) put(f, f === "skin" ? place.index : fresh(""));
for (const {list, own} of rows) for (const f of [...own].sort((a, b) => size(b) - size(a))) {
  if (place[f]) continue; if (!there.has(f)) throw new Error(f + ".bin is not in " + dir);
  const mate = own.find(g => g !== f && place[g] && !first.includes(g) && String(users[g]) === String(users[f])), most = OF_FACE.includes(list) ? FACE : PACK;
  if (mate) put(f, place[mate]); else if (size(f) > LARGE) put(f, fresh("")); else { const room = (open[list] ||= []).find(p => p.size + size(f) <= most) || open[list][open[list].push(fresh(list)) - 1]; put(f, room); }
}
const out = {}, count = {}, path = f => `body/avatar/${f}.bin`, left = [...there].filter(f => !place[f]), odd = left.filter(f => !waiting.includes(f)); if (odd.length) throw new Error("no choice fetches " + odd.join(", "));
for (const p of packs) if (p.files.length > 1) out[`fig-${p.list ? p.list + (count[p.list] = (count[p.list] || 0) + 1) : p.files[0]}`] = p.files.map(path);
const sheets = readdirSync(dir + "cards").filter(f => f.endsWith(".webp")), tab = l => Object.keys(TABS).find(t => TABS[t].includes(l)) || l;
for (const f of sheets) { const [, l, skin] = /^(.+?)(-\d+)?\.webp$/.exec(f); if (skin) (out["cards-" + tab(l) + skin] ||= []).push(`body/avatar/cards/${f}`); }
if (args.includes("--waiting")) console.log(left.map(path).join()); else console.log(JSON.stringify(out, null, 1));
const all = there.size + sheets.length - left.length, n = Object.keys(out).length, alone = all - Object.values(out).flat().length; console.error(`${all} files become ${n + alone}: ${n} packs and ${alone} files of their own; waiting: ${left.join(", ") || "nothing"}`);
