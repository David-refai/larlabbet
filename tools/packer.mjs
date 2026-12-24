/* Puts small files together in a built page, for claude.ai, where a page may hold only so many files. app/src/packs.ts reads them.
     node tools/packer.mjs <built folder> <groups.json> [more groups.json] [--without=body/avatar/x.bin,…]
   A groups file is {"<pack>": ["body/avatar/x.bin", "story/y.webp", …], …}, paths from the page. The page itself must be built with the same groups as __PACKS__ (`define` in the vite config).
   - <pack> becomes packs/<pack>.json: {path: [base64 in strings of 20,000 characters]}, and its files are taken away. A file that a style sheet asks for stays as well.
   - a .bin that is in no pack becomes a .json with the same kind of list.
   - --without: files that are not to be served at all. */
import {existsSync, mkdirSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";

/* one object of several, and a stop if two packs have the same name or hold the same file */
export function join(...groups) {
  const out = {}, seen = new Map();
  for (const g of groups) for (const [k, files] of Object.entries(g)) {
    if (out[k]) throw new Error(`two packs are called ${k}`); out[k] = files;
    for (const f of files) { if (seen.has(f)) throw new Error(`${f} is in both ${seen.get(f)} and ${k}`); seen.set(f, k); }
  }
  return out;
}
export function packUp(dir, groups, without = []) {
  const at = f => `${dir}/${f}`, all = () => readdirSync(dir, {recursive: true, withFileTypes: true}).filter(e => e.isFile()).map(e => `${e.parentPath}/${e.name}`.slice(dir.length + 1));
  const text = f => readFileSync(at(f)).toString("base64").match(/.{1,20000}/g) ?? [], write = (f, o) => writeFileSync(at(f), JSON.stringify(o).replaceAll('","', '",\n"'));
  const styles = all().filter(f => f.endsWith(".css")).map(f => readFileSync(at(f), "utf8")).join();
  for (const f of without) if (existsSync(at(f))) unlinkSync(at(f));
  mkdirSync(at("packs"), {recursive: true});
  for (const [name, files] of Object.entries(groups)) {
    const gone = files.filter(f => !existsSync(at(f))); if (gone.length) throw new Error(`${name}: not in ${dir}: ${gone}`);
    write(`packs/${name}.json`, Object.fromEntries(files.map(f => [f, text(f)])));
    for (const f of files) if (!styles.includes(f)) unlinkSync(at(f));
  }
  for (const f of all().filter(f => f.endsWith(".bin"))) { write(f.replace(/bin$/, "json"), text(f)); unlinkSync(at(f)); }
  const sizes = all().map(f => statSync(at(f)).size); return {files: sizes.length, bytes: sizes.reduce((a, b) => a + b, 0)};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), opt = args.find(a => a.startsWith("--without=")), [dir, ...groups] = args.filter(a => !a.startsWith("--"));
  if (!dir || !groups.length) { console.error("node tools/packer.mjs <built folder> <groups.json> [more groups.json] [--without=file,file]"); process.exit(1); }
  const r = packUp(dir.replace(/\/$/, ""), join(...groups.map(g => JSON.parse(readFileSync(g, "utf8")))), opt ? opt.slice(10).split(",") : []);
  console.log(`${r.files} files, ${(r.bytes / 1e6).toFixed(1)} MB`);
}
