/* Which small files lie in which pack in the trial app on claude.ai, where a page may hold only so many files (tools/packer.mjs writes the packs, app/src/packs.ts reads them).
   A pack holds what is shown at the same time, or small pieces of one kind, so that a phone never fetches much for one small thing. Everywhere else every file is served by itself.
   What isn't in a pack stays a file of its own: the large pieces of clothing, and the few pictures that are shown alone. */
import {readdirSync, statSync} from "node:fs";
/* pieces that wait for David's yes (WAITING in look.ts): left out by hand */
export const LATER = ["dress-fest", "dress-velvet", "shoe-chunky", "shoe-derby"];
const KB = 1024, SMALL = 75 * KB, PIECES = 160 * KB, PICS = 150 * KB; // sizes before base64, which adds a third

/* files of one kind that are not shown together: as many in each pack as there is room for, in the order of their names */
function fill(out, name, files, size, room) {
  let n = 0, sum = 0;
  for (const f of files) { const s = size(f); if (!n || sum + s > room) { n++; sum = 0; } sum += s; (out[`${name}-${n}`] ??= []).push(f); }
}
const CARDS = {coats: "top", sweaters: "top", smart: "top", tracktops: "top", trousers: "low", skirts: "low", trackbottoms: "low", shoes: "low"}; // the rest: dresses, sets, bags
const THEMES = ["nat-cloud", "nat-fox", "nat-spruce", "nat-butterfly", "nat-bee", "nat-frog", "nat-water-lily", "moon-night"], ANIMALS = ["nat-squirrel", "nat-hare", "nat-bear", "nat-moose", "nat-woodpecker", "nat-perch"]; // as in hz.tsx

/* {name of the pack: [paths]}, paths as the page writes them. `skip`: pieces of the figure that are not served at all */
export function packs(pub, skip = []) {
  const out = {}, ls = d => readdirSync(`${pub}/${d}`).filter(f => /\.(webp|bin)$/.test(f)).sort().map(f => `${d}/${f}`), size = f => statSync(`${pub}/${f}`).size;
  const put = (name, f) => (out[name] ??= []).push(f), base = f => f.split("/").pop().replace(/\.\w+$/, "");
  /* a story: the pictures of one unit, in two halves, so that its first page doesn't wait for the last */
  const pages = {}; for (const f of ls("story")) (pages[base(f).replace(/-\d+$/, "")] ??= []).push(f);
  for (const [u, l] of Object.entries(pages)) l.forEach((f, i) => put(`story-${u}-${i < l.length / 2 ? 1 : 2}`, f));
  /* the islands: the ground for a phone (n-) and for a wide screen (w-), and what stands on it. The island from outside is shown before the rest */
  for (const d of readdirSync(`${pub}/body`).filter(n => /^isle\d*$/.test(n))) for (const f of ls("body/" + d)) if (base(f) !== "out") put(`${d}-${/^[nw]-/.test(base(f)) ? base(f)[0] : /^cloud/.test(base(f)) ? "sky" : "things"}`, f);
  /* The figure's own files, here and at the end, are grouped by tools/avatar/packs.mjs once that is there (PR 9's part); until then this stands in for it.
     The cards of the design page: a pupil sees one skin colour */
  for (const f of ls("body/avatar/cards")) { const m = base(f).match(/^(\w+)-(\d)$/); if (m) put(`cards-${CARDS[m[1]] || "more"}-${m[2]}`, f); }
  /* what a pupil picks from in their profile: the themes (two pictures each, shown behind the pages) and the animals */
  for (const f of ls("body")) if (THEMES.includes(base(f))) put("pic-themes", f); else if (ANIMALS.includes(base(f))) put("pic-animals", f);
  /* "Utforska kroppen": the body in layers, which are shown together, and the organs one opens */
  for (const f of ls("body")) if (/-front$|^body-glass$/.test(base(f))) put("pic-body", f); else if (/^organ-|^(brain-parts|heart-inside|lungs-tree|alveoli)$/.test(base(f))) put("pic-organs", f);
  /* the other pictures */
  const taken = new Set(Object.values(out).flat()), pics = ls("body").filter(f => !taken.has(f)), kind = f => base(f).match(/^(av|fig|hz|owl|nat)-/)?.[1] || "no";
  for (const k of ["av", "fig", "hz", "owl", "nat", "no"]) fill(out, "pic-" + k, pics.filter(f => kind(f) === k && !/^fig-(start|group)$/.test(base(f))), size, PICS);
  /* the small pieces of the figure, by kind: skin, hair, hat … */
  const small = ls("body/avatar").filter(f => size(f) < SMALL && base(f) !== "index" && !skip.includes(base(f)));
  for (const k of new Set(small.map(f => base(f).split("-")[0]))) fill(out, "fig-" + k, small.filter(f => base(f).split("-")[0] === k), size, PIECES);
  /* a pack with one file is only that file */
  for (const k in out) if (out[k].length < 2) delete out[k];
  return out;
}
