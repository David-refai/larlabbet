/* The profile selfie on the design page (David 2026-12-24, after Snapchat's "Välj en selfie"): thirty round pictures of the pupil's own figure, as it is dressed right now.
   A tap picks one, and it becomes the picture of the pupil everywhere the app shows one (`selfie` in Look3; index.ts draws it as `face`). A tap on the picked one takes it away again.
   The pictures are drawn on the device, one at a time while the page stays alive: the picked one, then those in view (also after a scroll), then the rest.
   They are kept as long as the figure looks the same */
import {useEffect, useRef, useState} from "react";
import "./selfiepick.css";
import type {engine, meshes} from "./index";
import {SELFIE_IDS, type Look3} from "./look";

type Kit = {e: Awaited<ReturnType<typeof engine>>; d: Awaited<ReturnType<typeof meshes>>};
const SIZE = 168, drawn = new Map<string, Record<string, string>>(), KEEP = 3;
export function SelfiePick({kit, look, pick}: {kit: Kit | null; look: Look3; pick: (id: string) => void}) {
  const plain = {...look, selfie: ""}, k = JSON.stringify(plain), [got, setGot] = useState<Record<string, string>>(() => drawn.get(k) || {}), [names, setNames] = useState<Record<string, string>>({}), grid = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const have = drawn.get(k) || {}; setGot(have); if (!kit) return; let stop = false;
    (async () => {
      try {
        const s = await import("./selfie"); if (stop) return; setNames(Object.fromEntries(s.SELFIES.map(x => [x.id, x.name])));
        const all = {...have}; drawn.delete(k); drawn.set(k, all); if (drawn.size > KEEP) drawn.delete(drawn.keys().next().value!);
        const seen = (id: string) => { const g = grid.current, b = g?.querySelector(`[data-s="${id}"]`)?.getBoundingClientRect(), v = (g?.closest(".avpanel") || g)?.getBoundingClientRect(); return !!b && !!v && b.bottom > v.top && b.top < v.bottom; };
        const next = () => { const left = s.SELFIES.filter(x => !all[x.id]); return left.find(x => x.id === look.selfie) || left.find(x => seen(x.id)) || left[0]; };
        await kit.e.warmBooth(kit.d, plain);
        await s.selfieThumbs(kit.d, plain, next, SIZE, (id, src) => { all[id] = src; if (!stop) setGot({...all}); }, () => stop);
      } catch (e) { console.warn("selfie pictures", e); }
    })();
    return () => { stop = true; };
  }, [kit, k]);
  return <fieldset className="avset"><legend>Välj en selfie</legend>
    <div className="avselfies" ref={grid}>{SELFIE_IDS.map(id => <button key={id} data-s={id} aria-pressed={look.selfie === id} aria-label={names[id] || "Selfie"} title={names[id]} onClick={() => pick(look.selfie === id ? "" : id)}>{got[id] ? <img src={got[id]} alt="" /> : <i />}</button>)}</div>
    <p className="avnote">Din selfie blir din profilbild. Tryck en gång till för att ta bort den.</p></fieldset>;
}
