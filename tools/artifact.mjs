/* Builds the trial app for claude.ai into dist/artifact/: node tools/artifact.mjs
   Without the 3D explorer. The pupil's figure is in js/figure.js, and small files lie together in packs/ (tools/packs.mjs and tools/avatar/packs.mjs say which, tools/packer.mjs puts them there). */
import {execSync} from "node:child_process";
import {packUp} from "./packer.mjs";
import {everything, waiting} from "./packs.mjs";
const groups = everything("app/public");
execSync("npx vite build --config vite.artifact.config.ts --logLevel warn", {stdio: "inherit", env: {...process.env, VITE_WITH3D: "0", PACKS: JSON.stringify(groups)}});
const r = packUp("dist/artifact", groups, waiting("app/public"));
console.log(`${r.files} files, ${(r.bytes / 1e6).toFixed(1)} MB`);
