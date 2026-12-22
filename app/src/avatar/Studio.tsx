/* The design page: the figure in 3D (drag to turn it) beside the choices, each shown as a small picture on the pupil's own figure.
   Used by Min figur (grades 2-6) and Min profil (grades 7-9). All clothes here are free. */
import {useEffect, useRef, useState, type ReactNode} from "react";
import "./studio.css";
import {engine, firstLook, meshes, myLook, pics, saveLook} from "./index";
import {BOTTOMS, BROWS, CLOTH, COLOURS, DENIMS, EYEC, EYE_NAMES, FACES, GLASSES, HAIRC, HAIRS, HAIR_NAMES, HEIGHTS, NOSES, SHOES, SKIN, TOPS, clean, type Look3, type Opt} from "./look";
import type {Move, View} from "./figure";

type Tab = "face" | "hair" | "top" | "bottom" | "shoes" | "glass";
const TABS: [Tab, string][] = [["face", "Ansikte"], ["hair", "Hår"], ["top", "Överdel"], ["bottom", "Nederdel"], ["shoes", "Skor"], ["glass", "Glasögon"]];
type Engine = Awaited<ReturnType<typeof engine>>;
type Kit = {e: Engine; d: Awaited<ReturnType<typeof meshes>>};
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const pickOne = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const random = (): Look3 => {
  const bottom = pickOne(BOTTOMS).id, n = (k: number) => Math.floor(Math.random() * k), c = () => pickOne(COLOURS)[0];
  return clean({skin: n(SKIN.length), face: n(4), nose: n(3), eyes: n(EYEC.length), brow: n(4), freck: Math.random() < .25, lash: Math.random() < .4, hair: pickOne(HAIRS).id, hairC: n(HAIRC.length), scarfC: c(), glass: Math.random() < .3 ? pickOne(GLASSES).id : "", glassC: "black",
    top: pickOne(TOPS).id, topC: c(), bottom, botC: bottom === "jeans" ? pickOne(DENIMS)[0] : c(), shoes: pickOne(SHOES).id, shoesC: c(), h: n(3)});
};

/* the big figure */
function Stage({kit, look, cheer}: {kit: Kit | null; look: Look3; cheer: number}) {
  const box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), live = useRef<{wear(l: Look3): void; move(m: Move, s: number): void} | null>(null);
  useEffect(() => {
    if (!kit || !cv.current || !box.current) return;
    const {e, d} = kit, room = box.current, st = e.studio(cv.current, 10, 10, Math.min(2, devicePixelRatio || 1)), f = new e.Figure3(d); st.s.add(f.root);
    let yaw = 16, vel = 0, mv: Move = "idle", until = 0, t0 = performance.now(), raf = 0, w = 0, h = 0, nextBlink = 2, down: number | null = null, dirty = true; const quiet = still();
    const size = () => { const r = room.getBoundingClientRect(); w = r.width; h = r.height; st.r.setSize(w, h, false); dirty = true; };
    const ro = new ResizeObserver(size); ro.observe(room); size();
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw); if (!w || !h || document.hidden) return;
      if (quiet && !dirty) return; dirty = false;
      const t = (now - t0) / 1000; if (mv !== "idle" && t > until) mv = "idle";
      if (down === null) { yaw += vel; vel *= .93; if (Math.abs(vel) < .02) vel = 0; }
      f.pose(quiet ? "idle" : mv, quiet ? 0 : t); if (!quiet) { f.blink(t > nextBlink && t < nextBlink + .12); if (t > nextBlink + .12) nextBlink = t + 2.2 + Math.random() * 3; }
      e.frame(st, f, "body", w / h); f.root.rotation.y = yaw * Math.PI / 180; st.r.render(st.s, st.cam);
    };
    const el = cv.current;
    const pd = (v: PointerEvent) => { down = v.clientX; vel = 0; el.setPointerCapture(v.pointerId); }, pm = (v: PointerEvent) => { if (down === null) return; vel = (v.clientX - down) * .55; yaw += vel; down = v.clientX; dirty = true; }, pu = () => { down = null; };
    const key = (v: KeyboardEvent) => { if (v.key === "ArrowLeft" || v.key === "ArrowRight") { yaw += v.key === "ArrowLeft" ? -15 : 15; dirty = true; v.preventDefault(); v.stopPropagation(); } };
    el.addEventListener("pointerdown", pd); el.addEventListener("pointermove", pm); el.addEventListener("pointerup", pu); el.addEventListener("pointercancel", pu); el.addEventListener("keydown", key);
    live.current = {wear(l) { f.wear(l); dirty = true; }, move(m, s) { mv = m; t0 = performance.now(); until = s; nextBlink = s + 1; }};
    live.current.wear(look); live.current.move("wave", 1.8); raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); live.current = null; el.removeEventListener("pointerdown", pd); el.removeEventListener("pointermove", pm); el.removeEventListener("pointerup", pu); el.removeEventListener("pointercancel", pu); el.removeEventListener("keydown", key); f.dispose(); st.dispose(); };
  }, [kit]);
  useEffect(() => { live.current?.wear(look); }, [look]);
  useEffect(() => { if (cheer) live.current?.move("cheer", 1.3); }, [cheer]);
  return <div className="avstage" ref={box}><span className="avfloor" aria-hidden="true" /><canvas ref={cv} tabIndex={0} role="img" aria-label="Din figur. Dra för att vrida på den." />
    {!kit && <p className="avwait" role="status">Hämtar din figur …</p>}</div>;
}

/* one choice with a picture; the pictures are drawn one at a time so the page stays quick */
let queue: Promise<unknown> = Promise.resolve();
function Thumb({kit, look, view, name, on, pick, id}: {kit: Kit | null; look: Look3; view: View; name: string; on: boolean; pick: () => void; id: string}) {
  const [src, setSrc] = useState(""), k = JSON.stringify(look);
  useEffect(() => {
    if (!kit) return; let stop = false;
    queue = queue.then(() => new Promise<void>(ok => setTimeout(() => {
      if (!stop) try { setSrc(kit.e.booth(kit.d, look, "idle", 0, view, 176, 176).toDataURL("image/webp", .85)); } catch (e) { console.warn("avatar picture", e); }
      ok();
    })));
    return () => { stop = true; };
  }, [kit, k, view]);
  return <button className="avopt" data-o={id} aria-pressed={on} onClick={pick}><span className="avpic">{src && <img src={src} alt="" />}</span><span>{name}</span></button>;
}
const Dots = ({label, list, now, pick}: {label: string; list: {id: string | number; c: string; name: string}[]; now: string | number; pick: (id: never) => void}) =>
  <fieldset className="avset"><legend>{label}</legend><div className="avdots">{list.map(x => <button key={x.id} data-c={x.id} title={x.name} aria-label={x.name} aria-pressed={x.id === now} style={{background: x.c}} onClick={() => pick(x.id as never)} />)}</div></fieldset>;
const Words = ({label, list, now, pick}: {label: string; list: string[]; now: number; pick: (i: number) => void}) =>
  <fieldset className="avset"><legend>{label}</legend><div className="avwords">{list.map((n, i) => <button key={n} aria-pressed={i === now} onClick={() => pick(i)}>{n}</button>)}</div></fieldset>;

export function Studio({onDone}: {onDone: () => void}) {
  const [kit, setKit] = useState<Kit | null>(null), [bad, setBad] = useState(false), [look, setLook] = useState<Look3>(() => myLook() || firstLook());
  const [tab, setTab] = useState<Tab>("face"), [cheer, setCheer] = useState(0), [saving, setSaving] = useState(false), alive = useRef(true), tabs = useRef<HTMLDivElement>(null);
  const load = () => { setBad(false); Promise.all([engine(), meshes()]).then(([e, d]) => alive.current && setKit({e, d})).catch(() => alive.current && setBad(true)); };
  useEffect(() => { alive.current = true; load(); return () => { alive.current = false; }; }, []);
  const set = (p: Partial<Look3>) => setLook(l => ({...l, ...p}));
  const done = async () => {
    if (saving) return; setSaving(true); saveLook(look); setCheer(x => x + 1);
    /* the pictures for the islands and the top bar are made while the figure celebrates */
    await Promise.all([pics(look).catch(() => null), new Promise(r => setTimeout(r, still() ? 0 : 1100))]);
    if (alive.current) onDone();
  };
  const cloth = (l: [string, string][]) => l.map(([id, name]) => ({id, name, c: CLOTH[id].c}));
  const opts = (list: Opt[], view: View, f: "hair" | "top" | "bottom" | "shoes" | "glass", extra: (id: string) => Partial<Look3> = () => ({})) =>
    <div className="avopts">{list.map(o => { const p = {[f]: o.id, ...extra(o.id)} as Partial<Look3>; return <Thumb key={o.id} id={o.id} kit={kit} view={view} look={{...look, ...p}} name={o.name} on={look[f] === o.id} pick={() => set(p)} />; })}</div>;
  let panel: ReactNode;
  if (tab === "face") panel = <>
    <Dots label="Hudfärg" list={SKIN.map((s, i) => ({id: i, c: s.c, name: "Hudfärg " + (i + 1)}))} now={look.skin} pick={(skin: number) => set({skin})} />
    <fieldset className="avset"><legend>Ansiktsform</legend><div className="avopts">{FACES.map((n, i) => <Thumb key={n} id={"face" + i} kit={kit} view="face" look={{...look, face: i}} name={n} on={look.face === i} pick={() => set({face: i})} />)}</div></fieldset>
    <Dots label="Ögon" list={EYEC.map((c, i) => ({id: i, c, name: EYE_NAMES[i]}))} now={look.eyes} pick={(eyes: number) => set({eyes})} />
    <Words label="Näsa" list={NOSES} now={look.nose} pick={nose => set({nose})} /><Words label="Ögonbryn" list={BROWS} now={look.brow} pick={brow => set({brow})} />
    <Words label="Längd" list={HEIGHTS} now={look.h} pick={h => set({h})} />
    <fieldset className="avset"><legend>Detaljer</legend><div className="avwords"><button aria-pressed={!!look.freck} onClick={() => set({freck: !look.freck})}>Fräknar</button><button aria-pressed={!!look.lash} onClick={() => set({lash: !look.lash})}>Ögonfransar</button></div></fieldset></>;
  if (tab === "hair") panel = <>{look.hair === "hijab" ? <Dots label="Hijabens färg" list={cloth(COLOURS)} now={look.scarfC} pick={(scarfC: string) => set({scarfC})} /> : <Dots label="Hårfärg" list={HAIRC.map((h, i) => ({id: i, c: h.c, name: HAIR_NAMES[i]}))} now={look.hairC} pick={(hairC: number) => set({hairC})} />}{opts(HAIRS, "hair", "hair")}</>;
  if (tab === "top") panel = <><Dots label="Färg" list={cloth(COLOURS)} now={look.topC} pick={(topC: string) => set({topC})} />{opts(TOPS, "top", "top")}</>;
  if (tab === "bottom") panel = <><Dots label="Färg" list={cloth(look.bottom === "jeans" ? DENIMS : COLOURS)} now={look.botC} pick={(botC: string) => set({botC})} />
    {opts(BOTTOMS, "bottom", "bottom", id => (id === "jeans") === (look.bottom === "jeans") ? {} : {botC: id === "jeans" ? "denim" : "navy"})}</>;
  if (tab === "shoes") panel = <><Dots label="Färg" list={cloth(COLOURS)} now={look.shoesC} pick={(shoesC: string) => set({shoesC})} />{opts(SHOES, "shoes", "shoes")}</>;
  if (tab === "glass") panel = <>{look.glass && <Dots label="Färg" list={cloth(COLOURS)} now={look.glassC} pick={(glassC: string) => set({glassC})} />}{opts(GLASSES, "face", "glass")}</>;
  const arrow = (e: React.KeyboardEvent) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return; e.preventDefault(); const i = (TABS.findIndex(t => t[0] === tab) + d + TABS.length) % TABS.length; setTab(TABS[i][0]); tabs.current?.querySelectorAll("button")[i].focus(); };
  if (bad) return <section className="avstudio bad"><p>Det gick inte att hämta figuren. Kontrollera att du är uppkopplad.</p><button className="avbtn" onClick={load}>Försök igen</button><button className="avbtn plain" onClick={onDone}>Tillbaka</button></section>;
  return <section className="avstudio" aria-label="Skapa din figur">
    <Stage kit={kit} look={look} cheer={cheer} />
    <div className="avside">
      <div className="avtabs" role="tablist" aria-label="Vad vill du ändra?" ref={tabs} onKeyDown={arrow}>{TABS.map(([id, n]) => <button key={id} role="tab" data-t={id} aria-selected={tab === id} tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)}>{n}</button>)}</div>
      <div className="avpanel" role="tabpanel" key={tab}>{panel}</div>
      <div className="avend"><button className="avbtn plain" id="avrand" onClick={() => setLook(random())}>Slumpa</button><button className="avbtn plain" id="avback" onClick={onDone}>Avbryt</button><button className="avbtn" id="avdone" disabled={!kit || saving} onClick={done}>{saving ? "Sparar …" : "Spara figuren"}</button></div>
    </div>
  </section>;
}
