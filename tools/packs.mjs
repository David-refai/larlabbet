/* Which small files lie in which pack in the trial app on claude.ai, where a page may hold only so many files (tools/packer.mjs writes the packs, app/src/packs.ts reads them).
   A pack holds what is shown at the same time, or small pieces of one kind, so that a phone never fetches much for one small thing. Everywhere else every file is served by itself.
   What isn't in a pack stays a file of its own, such as the few pictures that are shown alone. The figure's own files are grouped by tools/avatar/packs.mjs. */
import {execFileSync} from "node:child_process";
import {readdirSync, statSync} from "node:fs";
import {join} from "./packer.mjs";
const KB = 1024, PICS = 150 * KB; // before base64, which adds a third

/* files of one kind that are not shown together: as many in each pack as there is room for, in the order of their names */
function fill(out, name, files, size, room) {
  let n = 0, sum = 0;
  for (const f of files) { const s = size(f); if (!n || sum + s > room) { n++; sum = 0; } sum += s; (out[`${name}-${n}`] ??= []).push(f); }
}
const THEMES = ["nat-cloud", "nat-fox", "nat-spruce", "nat-butterfly", "nat-bee", "nat-frog", "nat-water-lily", "moon-night"], ANIMALS = ["nat-squirrel", "nat-hare", "nat-bear", "nat-moose", "nat-woodpecker", "nat-perch"]; // as in hz.tsx

/* the pictures of the stories, the islands and the lessons: {name of the pack: [paths]}, paths as the page writes them */
export function packs(pub) {
  const out = {}, ls = d => readdirSync(`${pub}/${d}`).filter(f => /\.(webp|bin)$/.test(f)).sort().map(f => `${d}/${f}`), size = f => statSync(`${pub}/${f}`).size;
  const put = (name, f) => (out[name] ??= []).push(f), base = f => f.split("/").pop().replace(/\.\w+$/, "");
  /* a story: the pictures of one unit, in two halves, so that its first page doesn't wait for the last */
  const pages = {}; for (const f of ls("story")) (pages[base(f).replace(/-\d+$/, "")] ??= []).push(f);
  for (const [u, l] of Object.entries(pages)) l.forEach((f, i) => put(`story-${u}-${i < l.length / 2 ? 1 : 2}`, f));
  /* the islands: the ground for a phone (n-) and for a wide screen (w-), and what stands on it. The island from outside is shown before the rest */
  for (const d of readdirSync(`${pub}/body`).filter(n => /^isle\d*$/.test(n))) for (const f of ls("body/" + d)) if (base(f) !== "out") put(`${d}-${/^[nw]-/.test(base(f)) ? base(f)[0] : /^cloud/.test(base(f)) ? "sky" : "things"}`, f);
  /* what a pupil picks from in their profile: the themes (two pictures each, shown behind the pages) and the animals */
  for (const f of ls("body")) if (THEMES.includes(base(f))) put("pic-themes", f); else if (ANIMALS.includes(base(f))) put("pic-animals", f);
  /* "Utforska kroppen": the body in layers, which are shown together, and the organs one opens */
  for (const f of ls("body")) if (/-front$|^body-glass$/.test(base(f))) put("pic-body", f); else if (/^organ-|^(brain-parts|heart-inside|lungs-tree|alveoli)$/.test(base(f))) put("pic-organs", f);
  /* the other pictures */
  const taken = new Set(Object.values(out).flat()), pics = ls("body").filter(f => !taken.has(f)), kind = f => base(f).match(/^(av|fig|hz|owl|nat)-/)?.[1] || "no";
  for (const k of ["av", "fig", "hz", "owl", "nat", "no"]) fill(out, "pic-" + k, pics.filter(f => kind(f) === k && !/^fig-(start|group)$/.test(base(f))), size, PICS);
  /* a pack with one file is only that file */
  for (const k in out) if (out[k].length < 2) delete out[k];
  return out;
}

/* with the figure's own packs, and the files of the figure that are not served yet */
const figure = (pub, ...more) => execFileSync(process.execPath, [new URL("./avatar/packs.mjs", import.meta.url).pathname, pub, ...more], {encoding: "utf8", stdio: ["ignore", "pipe", "ignore"]}).trim();
export const everything = pub => join(packs(pub), JSON.parse(figure(pub)));
export const waiting = pub => figure(pub, "--waiting").split(",").filter(Boolean);
