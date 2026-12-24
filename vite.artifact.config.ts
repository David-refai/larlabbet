import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";
import {EMPTY} from "./app/src/packs";
import {LATER, packs} from "./tools/packs.mjs";

/* The trial app on claude.ai: the page, its script and the 3D figure as files of their own, so that the figure is only fetched when it is needed, and small files together in packs. Run by tools/artifact.mjs.
   Some lines are changed while it is built, the files themselves are not touched:
   - avatar/index.ts keeps the figure on although the 3D explorer is left out (VITE_WITH3D=0), and reads its pieces through packs.ts; avatar/cards.ts fetches its pictures without the ?mark.
   - every address of a picture that begins with body/ or story/ gets EMPTY in front of it (see app/src/packs.ts).
   The build stops if a line can't be found. */
const swaps: [string, RegExp, string][] = [
  ["/avatar/index.ts", /^const WITH3D = .*$/m, "const WITH3D = true;"],
  ["/avatar/index.ts", /^const file = async \(name: string.*$/m, 'import {bytes} from "../packs"; const file = (name: string, _mark: string | number) => bytes(`body/avatar/${name}.bin`);'],
  ["/avatar/cards.ts", /\?\$\{s\.mark\}/, ""],
  ["/isle/Isle.tsx", /new Image\(\)\.src = x;/, "soon(x);"],
  ["/isle/Isle.tsx", /^/, 'import {soon} from "../../../packs"; '],
];
const inPacks = {name: "in-packs", enforce: "pre" as const,
  transform(code: string, id: string) {
    if (!/\/app\/src\/.*\.(js|tsx?)$/.test(id) || id.endsWith("/packs.ts")) return;
    for (const [f, was, now] of swaps) if (id.endsWith(f)) { if (!was.test(code)) throw new Error(`${f}: ${was} not found`); code = code.replace(was, () => now); }
    if (id.endsWith("/main.tsx")) code = 'import "./packs";' + code;
    return code.replace(/(["'`])(?=(body|story)\/)(?!body\/avatar\/\$\{name\}\.bin)/g, (_, q) => q + EMPTY);
  }};

export default defineConfig({
  define: {__PACKS__: JSON.stringify(packs("app/public", LATER))},
  root: "app", base: "./", plugins: [react(), inPacks],
  build: {outDir: "../dist/artifact", emptyOutDir: true, target: "es2022", modulePreload: false, chunkSizeWarningLimit: 8000,
    rollupOptions: {output: {entryFileNames: "js/app.js", chunkFileNames: "js/[name].js", assetFileNames: "[name][extname]"}}},
});
