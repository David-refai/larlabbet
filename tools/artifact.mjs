/* Builds the trial app for claude.ai into dist/artifact/: node tools/artifact.mjs
   Without the 3D explorer. The pupil's figure is in js/figure.js, and small files lie together in packs/ (tools/packs.mjs says which, tools/packer.mjs puts them there). */
import {execSync} from "node:child_process";
import {packUp} from "./packer.mjs";
import {LATER, packs} from "./packs.mjs";
execSync("npx vite build --config vite.artifact.config.ts --logLevel warn", {stdio: "inherit", env: {...process.env, VITE_WITH3D: "0"}});
const r = packUp("dist/artifact", packs("app/public", LATER), LATER.map(n => `body/avatar/${n}.bin`));
console.log(`${r.files} files, ${(r.bytes / 1e6).toFixed(1)} MB`);
