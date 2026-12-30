/* sheets of selfies for looking at them outside the app: node selfies.mjs out.png '[selfies]' size cols [look] */
import {unpack, Figure3, studio} from "../../app/src/avatar/figure";
import {START, type Look3} from "../../app/src/avatar/look";
import {selfieShot, type Selfie} from "../../app/src/avatar/selfie"; import {said} from "../../app/src/avatar/moves/selfie"; import {SELFIES} from "../../app/src/avatar/selfies";
export async function sheet(bin: string, list: any, size: number, cols: number, look: Partial<Look3>) {
  const d = await unpack(Uint8Array.from(atob(bin), c => c.charCodeAt(0)).buffer), st = studio(undefined, size * 2, size * 2), f = new Figure3(d); st.s.add(f.root);
  if (typeof list === "string") { const ids = list.split(","); list = list === "all" ? SELFIES : ids.map(i => SELFIES.find(s => s.id === i)!); }
  cols = Math.min(cols, list.length); const gap = Math.round(size * .08), c = document.createElement("canvas"); c.width = cols * (size + gap) + gap; c.height = Math.ceil(list.length / cols) * (size + gap) + gap;
  const g = c.getContext("2d")!; g.fillStyle = "#ffffff"; g.fillRect(0, 0, c.width, c.height); g.font = `${Math.round(size * .07)}px sans-serif`;
  list.forEach((s, i) => { const t = performance.now(), one = selfieShot(f, st, {...START, ...look, ...s.look} as Look3, s, size); const x = gap + i % cols * (size + gap), y = gap + Math.floor(i / cols) * (size + gap); g.drawImage(one, x, y); console.log(i, s.id, Math.round(performance.now() - t) + " ms", said.join("; ")); });
  return c.toDataURL("image/png");
}
