/* The design page: the figure in 3D (drag to turn it) beside the choices, each shown as a small picture: hair, hats and the parts of the face on the pupil's own figure, clothes and the figures to start from as ready-made pictures (cards.ts).
   Used by Min figur (grades 2-6) and Min profil (grades 7-9, who are first asked girl or boy and can also choose a light beard). All clothes here are free. */
import {useEffect, useMemo, useRef, useState, type ReactNode} from "react";
import "./studio.css";
import {asked, engine, firstLook, meshes, myLook, myTurn, pics, saveLook} from "./index";
import {CONTOURS, FRECKS, LASHES, LASH_ORDER, MAKEUP_OLDER, MOLES, MOLE_COLOURS, MOLE_SIZES, ROUGES, SHADOWS, STICKS, lashBand} from "./look";
import {BAGS, BAG_START, BOT_START, SHOE_START, SHOE_COLOURS, SETS, SMART, BEARDS, BEARD_ORDER, BONES, JAWS, JEANS, BODIES, BODY_NAMES, BODY_ORDER, BOTTOMS, BOTTOM_COLOURS, BRANDABLE, BROWS, BROW_ORDER, CHINS, CLOTH, COATS, COAT_COLOURS, COLOURS, COVERS, COVER_COLOURS, COVER_START, DENIMS, DRESSES, DRESS_COLOURS, DRESS_START, EYEC, EYES, EYE_NAMES, FACES, FRAME, FRAME_COLOURS, GLASSES, GLASS_START, HAIRC, HAIRS, HATS, HAT_COLOURS, HAT_START, HAIR_NAMES, HEIGHTS, KINDS, LIPS, MOUTHS, NOSES, PHONES, PHONE_COLOURS, READY, RINGS, SHOES, SKIN, SKIRTS, SWEATERS, TIED, TOPS, TOP_START, TRACK_BOTTOMS, TRACK_TOPS, TROUSERS, WIRES, WIRE_COLOURS, asKind, clean, covered, firstFor, inOrder, noRings, seems, suits, turn, underChin, type Look3, type Opt, type Turn} from "./look";
import type {View} from "./figure";
import {framed, readyMade, type Ready} from "./cards";
import {BRANDS} from "./brands";
import {SelfiePick} from "./SelfiePick";
import {pic} from "../packs";

type Tab = "ready" | "face" | "hair" | "body" | "wear" | "gear" | "selfie";
type Part = "shape" | "eyes" | "brow" | "nose" | "mouth" | "beard" | "makeup" | "coat" | "top" | "bottom" | "skirt" | "dress" | "sport" | "bag" | "shoes" | "glass" | "phones" | "rings" | "hat" | "cover";
const TABS: [Tab, string, string][] = [
  ["ready", "Förslag", "M11 3.5l1.9 5 5 1.9-5 1.9-1.9 5-1.9-5-5-1.9 5-1.9zM18.5 15l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9z"],
  ["face", "Ansikte", "M12 3a9 9 0 100 18 9 9 0 000-18zM9 10h.01M15 10h.01M8.4 14.4c1 1.3 2.2 1.9 3.6 1.9s2.6-.6 3.6-1.9"],
  ["hair", "Hår", "M5 21v-9a7 7 0 0114 0v9M8.5 21v-8.2c2.6-.3 4.6-1.5 5.8-3.6.8 1.9 1 3 1.2 4.2V21"],
  ["body", "Kropp", "M12 2.8a2.6 2.6 0 110 5.2 2.6 2.6 0 010-5.2zM8.6 21v-6.4L6.4 11.8A1.6 1.6 0 017.8 9.4h8.4a1.6 1.6 0 011.4 2.4l-2.2 2.8V21M12 15v6"],
  ["wear", "Kläder", "M8.6 4L4 6.4l1.5 4.5 2-.7V20h9v-9.8l2 .7L20 6.4 15.4 4c-.6 1.4-1.9 2.2-3.4 2.2S9.2 5.4 8.6 4z"],
  ["gear", "Tillbehör", "M3 14.5a4 4 0 008 0 4 4 0 00-8 0zM13 14.5a4 4 0 008 0 4 4 0 00-8 0zM11 14c.6-.5 1.4-.5 2 0M3.4 12.6L5.5 6h2.5M20.6 12.6L18.5 6H16"],
  /* the profile selfie (SelfiePick.tsx) */
  ["selfie", "Selfie", "M4 8.5A2.5 2.5 0 016.5 6h1.6l1.2-1.8h5.4L15.9 6h1.6A2.5 2.5 0 0120 8.5v8a2.5 2.5 0 01-2.5 2.5h-11A2.5 2.5 0 014 16.5zM12 9.2a3.4 3.4 0 100 6.8 3.4 3.4 0 000-6.8z"]];
const PARTS: Partial<Record<Tab, [Part, string][]>> = {
  face: [["shape", "Form"], ["eyes", "Ögon"], ["brow", "Bryn"], ["nose", "Näsa"], ["mouth", "Mun"], ["beard", "Skägg"], ["makeup", "Smink"]],
  /* the clothes in sections (David 2026-12-23), each showing one or two lists of look.ts; glasses, hats, head cloths, headphones and earrings have a tab of their own */
  wear: [["coat", "Jackor"], ["top", "Tröjor"], ["bottom", "Byxor"], ["skirt", "Kjolar"], ["dress", "Klänningar"], ["sport", "Träning"], ["bag", "Väskor"], ["shoes", "Skor"]],
  gear: [["glass", "Glasögon"], ["hat", "Hatt"], ["cover", "Huvudbonad"], ["phones", "Hörlurar"], ["rings", "Örhängen"]]};
/* the sections of the clothes for a girl and for a boy. The tab opens on her dresses and on his jumpers (OPENS). In grades 2-6 nobody is asked, and what the figure looks like decides (seems in look.ts) */
const WEAR: Record<string, Part[]> = {girl: ["dress", "skirt", "top", "coat", "bottom", "shoes", "bag", "sport"], boy: ["coat", "top", "bottom", "sport", "bag", "shoes", "skirt", "dress"]}, OPENS: Record<string, Part> = {girl: "dress", boy: "top"};
type Kit = {e: Awaited<ReturnType<typeof engine>>; d: Awaited<ReturnType<typeof meshes>>};
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const same = (a: Look3, b: Look3) => JSON.stringify(clean(a)) === JSON.stringify(clean(b));

/* a chance look, but one that goes together: natural hair most of the time, and one colour at a time against calm trousers */
const oneOf = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)], chance = (p: number) => Math.random() < p, upTo = (k: number) => Math.floor(Math.random() * k);
/* now and then glasses, headphones or earrings, in the colour they have from the start */
function specs(kind: string): Partial<Look3> { const glass = chance(.3) ? oneOf(GLASSES.filter(g => suits("glass", g.id, kind))).id : ""; return {glass, glassC: GLASS_START[glass], phones: chance(.12) ? "over" : "", phonesC: oneOf(PHONE_COLOURS)[0], rings: chance(.2) ? oneOf(RINGS).id : "", ringsC: oneOf(["gold", "silver"])}; }
/* the first shoes in white, black or the colour of the top, the others mostly in their own */
function shod(kind: string, topC: string): Partial<Look3> { const shoes = oneOf(SHOES.filter(o => suits("shoes", o.id, kind))).id; return {shoes, shoesC: SHOE_START[shoes] && chance(.7) ? SHOE_START[shoes] : oneOf(["white", "white", "black", topC])}; }
/* by chance a girl gets lashes and only what suits a girl, and a boy only what suits a boy (HIS and HERS in look.ts). By hand everybody can choose everything */
function random(kind: string): Look3 {
  const fits = (f: "hair" | "top" | "bottom", l: Opt[]) => oneOf(l.filter(o => suits(f, o.id, kind))).id, boy = kind === "boy", skin = upTo(SKIN.length), bottom = fits("bottom", BOTTOMS), topC = oneOf(COLOURS)[0], lash = kind === "girl" || !boy && chance(.5), hair = fits("hair", HAIRS.filter(h => h.id !== "hijab"));
  /* a girl often gets a dress */
  const dress = kind === "girl" && chance(.4) ? oneOf(DRESSES.filter(o => o.id)).id : "";
  return clean({kind, dress, dressC: DRESS_START[dress], skin, face: upTo(FACES.length), chin: chance(.3) ? upTo(CHINS.length) : 0, bone: chance(.3) ? upTo(BONES.length) : 0, jaw: chance(.3) ? upTo(JAWS.length) : 0, dimple: chance(.2), nose: upTo(NOSES.length), eye: upTo(EYES.length), eyes: skin > 4 ? oneOf([0, 1, 1, 2]) : upTo(EYEC.length), mouth: upTo(MOUTHS.length), lips: upTo(LIPS.length), brow: oneOf(BROW_ORDER.filter(i => suits("brow", i, kind))), body: upTo(BODIES), h: upTo(HEIGHTS.length),
    freck: skin < 4 && chance(.3), freckK: upTo(FRECKS.length), mole: chance(.2) ? 1 << upTo(MOLES.length) : 0, moleS: chance(.5), moleZ: upTo(MOLE_SIZES.length), moleC: upTo(MOLE_COLOURS.length), lash, gloss: lash && chance(.6), hair, hairC: chance(.1) ? 8 + upTo(2) : oneOf(skin > 3 ? [0, 0, 1, 1, 2] : [0, 1, 1, 2, 2, 3, 4, 5, 6]), scarfC: oneOf(["teal", "sand", "pink", "navy", "purple", "white", "yellow"]), ...specs(kind), ...(boy ? {rings: ""} : {}),
    top: fits("top", TOPS), topC, bottom, botC: JEANS.includes(bottom) ? oneOf(["denim", "denimD", "denimL", "black"]) : oneOf(["navy", "black", "grey", "sand", "denimD"].filter(c => c !== topC)), ...shod(kind, topC)});
}

/* ---------- the big figure ---------- */
type Focus = "body" | "face" | "hair" | "shoes";
/* what the camera looks at: height, how much is seen from top to bottom, and how much has to fit across. The tallest figure reaches 2.05 when it jumps for joy */
const FOCUS: Record<Focus, [number, number, number]> = {body: [.975, 2.16, 1.04], face: [1.47, .76, .60], hair: [1.47, .94, .66], shoes: [.34, .96, .80]};
const AGAIN = 4000; // milliseconds
/* the cards of what the figure wears, waiting for a picture of it: the look they mean, and what to do with the picture */
let shots: {look: Look3; view: View; done: (picture: string) => void}[] = [];
const CARD = [224, 224], TALL = [204, 289]; // points
function Stage({kit, look, cheer, focus, ears, fail}: {kit: Kit | null; look: Look3; cheer: number; focus: Focus; ears(hidden: boolean): void; fail(): void}) {
  const [up, setUp] = useState(false), [wait, setWait] = useState(""), box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), live = useRef<{wear(l: Look3, react?: boolean): void; move(m: "hello" | "cheer"): void; look(f: Focus): void} | null>(null);
  useEffect(() => {
    if (!kit || !cv.current || !box.current) return;
    const {e, d} = kit, room = box.current; let quiet = still(), ratio = Math.min(2, devicePixelRatio || 1);
    const st = e.studio(cv.current, 10, 10, ratio), f = new e.Figure3(d), step = e.podium(); st.s.add(f.root, step); let on: Look3 | null = null, seen = 0;
    let yaw = 14, vel = 0, last = 0, raf = 0, w = 0, h = 0, down: number | null = null, dirty = true, aim: Focus = focus, y = 0, see = 0, slow = 0, life = new e.Life(0), ready = false, changed = 0, vt = 0, prev = 0;
    /* vt: the figure's own clock in seconds. It goes on by at most 50 ms a picture, so a moment when the page is busy (small pictures, a new piece) slows a move down instead of making it jump (David 2026-12-23) */
    /* where the viewer is, seen from the figure (radians, as the moves want it) */
    const you = () => -(((yaw % 360) + 540) % 360 - 180) * Math.PI / 180;
    const size = () => { const r = room.getBoundingClientRect(); w = r.width; h = r.height; st.r.setSize(w, h, false); dirty = true; };
    const ro = new ResizeObserver(size); ro.observe(room); size();
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw); if (!w || !h || document.hidden) return;
      /* first the pupil sees the new clothes, and a moment later their card gets its picture */
      const mine = seen && now - seen > 250 ? shots.filter(s => s.look === on) : []; if (mine.length) { shots = shots.filter(s => !mine.includes(s)); for (const s of mine) s.done(e.snap(st, f, s.view, step, ...(tallCard(s.view) ? TALL : CARD) as [number, number])); dirty = true; }
      const [gy0, gs0, across] = FOCUS[aim], [gy, k] = aim === "body" || aim === "shoes" ? [gy0, 1] : f.place(gy0), gs = Math.max(gs0 * k, across / (w / h)), gone = see && Math.abs(see - gs) + Math.abs(y - gy) > .004;
      /* a figure that only breathes needs half the pictures, and none at all while the small pictures are being drawn */
      const dt = now - last, calm = !dirty && !gone, alive = !quiet && life.busy(vt);
      /* the blink and the gestures go on while the small pictures are drawn, but the figure that only breathes waits for them */
      if (quiet ? calm : down === null && !vel && calm && !alive && (waiting > 0 || dt < 30)) { if (!quiet && !ready && !waiting && vt - changed > .5) { ready = f.readyFace(); last = 0; /* that took a while: not a sign of a slow device */ } return; }
      /* a device that can't keep up gets a coarser picture instead of a jerky one, and if that doesn't help a figure that only moves when something is changed */
      if (!quiet && last && !waiting) { slow = slow * .9 + Math.min(dt, 400) * .1; if (slow > 52 && ratio > .75) { ratio = Math.max(.75, ratio * .75); st.r.setPixelRatio(ratio); st.r.setSize(w, h, false); slow = 0; } else if (slow > 120) quiet = true; }
      last = now; dirty = false; vt += (prev ? Math.min(now - prev, 50) : 16) / 1000; prev = now;
      if (down === null) { yaw += vel; vel *= .93; if (Math.abs(vel) < .02) vel = 0; }
      const g = !see || quiet ? 1 : 1 - Math.exp(-Math.min(dt, 60) * .0075); y += (gy - y) * g; see = see ? see + (gs - see) * g : gs;
      /* the moves are in moves/: life.ts chooses blinks and gestures (looking at the pupil, holding out a hand, nodding) */
      const now3 = quiet ? null : life.frame(vt, you(), !waiting); f.pose("idle", quiet ? 0 : vt, now3?.layers, you());
      e.aim(st, f, y, see, yaw, w / h); if (now3) f.live(st.cam.position, now3.lid, ...now3.eye); else f.face(null); st.r.render(st.s, st.cam); seen ||= now;
    };
    const el = cv.current;
    const pd = (v: PointerEvent) => { down = v.clientX; vel = 0; el.setPointerCapture(v.pointerId); }, pm = (v: PointerEvent) => { if (down === null) return; vel = (v.clientX - down) * .55; yaw += vel; down = v.clientX; dirty = true; }, pu = () => { down = null; };
    const key = (v: KeyboardEvent) => { if (v.key === "ArrowLeft" || v.key === "ArrowRight") { yaw += v.key === "ArrowLeft" ? -15 : 15; dirty = true; v.preventDefault(); v.stopPropagation(); } };
    el.addEventListener("pointerdown", pd); el.addEventListener("pointermove", pm); el.addEventListener("pointerup", pu); el.addEventListener("pointercancel", pu); el.addEventListener("keydown", key);
    /* a look is put on when all its pieces are here; until then the figure keeps what it has on. Without a connection it tries again now and then */
    let off = false, dressed = false, next = look;
    const wear = async (l: Look3, react = false, again = false) => {
      next = l; const more = e.need(d, l), late = () => off || next !== l;
      if (more) try { if (!again) setWait("Hämtar …"); await more; } catch { if (late()) return; if (!dressed) return fail(); setWait("Det gick inte att hämta valet. Kontrollera att du är uppkopplad."); setTimeout(() => late() || wear(l, react, true), AGAIN); return; }
      if (late()) return; setWait(""); f.wear(l); on = l; seen = 0; ears(f.earless); ready = false; changed = vt; if (react && !quiet) life.react(vt); dirty = true; if (!dressed) { dressed = true; show(); }
    };
    live.current = {wear, move(m) { if (!quiet) { if (m === "hello") life.hello(vt); else life.start(m, vt); } dirty = true; }, look(q) { aim = q; dirty = true; if (Math.abs(yaw % 360) > 60) yaw = 14; }};
    /* the graphics card gets its programs ready in the background, so the page never stops */
    const show = () => e.warm(st).then(() => { if (off) return; setUp(true); live.current?.move("hello"); raf = requestAnimationFrame(draw); });
    wear(look);
    return () => { off = true; cancelAnimationFrame(raf); ro.disconnect(); live.current = null; el.removeEventListener("pointerdown", pd); el.removeEventListener("pointermove", pm); el.removeEventListener("pointerup", pu); el.removeEventListener("pointercancel", pu); el.removeEventListener("keydown", key); f.dispose(); st.dispose(); };
  }, [kit]);
  useEffect(() => { live.current?.wear(look, true); }, [look]);
  useEffect(() => { live.current?.look(focus); }, [focus]);
  useEffect(() => { if (cheer) live.current?.move("cheer"); }, [cheer]);
  return <div className="avstage" ref={box}><canvas ref={cv} tabIndex={0} role="img" aria-label="Din figur. Dra för att vrida på den." />
    {!up ? <p className="avwait" role="status"><img src="body/fig-start.webp" alt="" />Hämtar din figur …</p> : wait && <p className="avload" role="status">{wait}</p>}</div>;
}

/* ---------- the choices ---------- */
/* what a small picture needs: a close-up shows the face without glasses and hair in the way, and skips what is outside it */
const BARE = {glass: "", phones: "", rings: ""}, PIECE = {...BARE, hat: "", hair: "crop", h: 1}, NEAR = {...BARE, bag: "", cover: "", hair: "crop", bottom: "", shoes: "", h: 1, body: 0, kind: ""};
function forView(l: Look3, v: View): Look3 {
  if (l.selfie) l = {...l, selfie: ""}; /* the picked selfie changes no card */
  if (v === "eye" || v === "brow" || v === "nose") return {...l, ...NEAR, top: "", dress: ""};
  if (v === "mouth" || v === "chin" || v === "beard") return {...l, ...NEAR};
  if (v === "shape") return {...l, ...BARE, bottom: "", shoes: "", h: 1};
  if (v === "rings") return {...l, ...BARE, rings: l.rings, hair: "crop", hat: "", bottom: "", shoes: "", h: 1};
  if (v === "phones" || v === "cover") return {...l, bottom: "", shoes: "", h: 1};
  if (v === "hair") return {...l, phones: "", cover: "", bottom: "", shoes: "", h: 1};
  if (v === "glass") return {...l, phones: "", bottom: "", shoes: "", h: 1};
  if (v === "hat") return {...l, ...BARE, cover: "", bottom: "", shoes: "", h: 1};
  if (v === "top" || v === "coat") return {...l, ...PIECE, dress: "", bag: ""};
  if (v === "dress") return {...l, ...PIECE, bag: ""};
  if (v === "back" || v === "hand" || v === "right") return {...l, ...PIECE};
  if (v === "bottom") return {...l, dress: "", bag: "", h: 1};
  return v === "body" ? l : {...l, h: 1};
}
/* a long name may be broken before its last word: Manchester-byxor */
const breaks = (n: string) => n.replace(/(\p{L}{4,})(byxor|tröja|jacka|kavaj|klänning|shorts|ryggsäck)/gu, "$1\u00AD$2");
/* A card that has a ready-made picture (`ready`) shows it at once, and nothing is fetched. The card of a piece one wears (`worn`: the look the big figure has on) gets a picture of the big figure instead, in the pupil's own colours.
   Other cards are drawn when they can be seen or soon will be: one at a time as their pieces come, so the page stays quick. They are kept while the page is in use */
const drawn = new Map<string, string>(); let queue: Promise<unknown> = Promise.resolve(), waiting = 0;
const tallCard = (v: View) => v === "body" || v === "kind" || v === "dress";
function useNear(card: React.RefObject<HTMLElement | null>) {
  const [near, setNear] = useState(false);
  useEffect(() => { const o = new IntersectionObserver(e => setNear(e[e.length - 1].isIntersecting), {root: card.current!.closest(".avpanel"), rootMargin: "120px 0px"}); o.observe(card.current!); return () => o.disconnect(); }, []);
  return near;
}
/* the address of a ready-made picture: known at once, or a moment later in a build where the pictures lie together in packs (packs.ts) */
function useAddress(path: string, lost: () => void) {
  const now = path && pic(path), [later, setLater] = useState("");
  useEffect(() => { if (typeof now === "string") return; let on = true; now.then(u => { if (on) setLater(u); }, () => { if (on) lost(); }); return () => { on = false; }; }, [path]);
  return typeof now === "string" ? now : later;
}
function Thumb({kit, look, view, name, on, pick, id, big = false, ready = null, worn}: {kit: Kit | null; look: Look3; view: View; name: string; on?: boolean; pick: () => void; id: string; big?: boolean; ready?: Ready | null; worn?: Look3}) {
  const l = forView(look, view), k = view + +big + JSON.stringify(l), [src, setSrc] = useState(() => drawn.get(k) || ""), [lost, setLost] = useState(false), card = useRef<HTMLButtonElement>(null), near = useNear(card);
  const tall = tallCard(view), x = big ? 2 : 1, made = lost ? null : ready, has = !!made, go = near || has || !!worn, sheet = useAddress(made ? made.src : "", () => setLost(true));
  useEffect(() => {
    if (worn) { const s = {look: worn, view, done: setSrc}; shots.push(s); return () => { shots = shots.filter(q => q !== s); }; }
    if (has) { setSrc(""); return; }
    const have = drawn.get(k); if (have) { setSrc(have); return; }
    if (!kit || !go) return; let stop = false; const draw = () => { if (stop) return; waiting++; queue = queue.then(async () => {
      try {
        if (!stop) await kit.e.warmBooth(kit.d, l); await new Promise(ok => setTimeout(ok));
        if (!stop) { const u = kit.e.booth(kit.d, l, "idle", 0, view, (tall ? 168 : 184) * x, (tall ? 238 : 184) * x).toDataURL("image/webp", .86); drawn.set(k, u); if (drawn.size > 150) drawn.delete(drawn.keys().next().value!); setSrc(u); }
      } catch (e) { console.warn("avatar picture", e); }
      waiting--;
    }); };
    const get = () => { if (stop) return; const more = kit.e.need(kit.d, l); if (more) more.then(draw, () => setTimeout(get, AGAIN)); else draw(); }; get();
    return () => { stop = true; };
  }, [kit, k, go, has, worn]);
  const named = big || view !== "body";
  return <button ref={card} className={"avopt" + (tall ? " tall" : "") + (named ? "" : " bare")} data-o={id} aria-pressed={on} aria-label={name} onClick={pick}><span className="avpic">{src ? <img src={src} alt="" /> : made && sheet && <img className="sheet" src={sheet} style={made.style} alt="" onError={() => setLost(true)} />}</span>{named && <span className="avname">{breaks(name)}</span>}</button>;
}
function Dots({label, list, now, pick}: {label: string; list: {id: string | number; c: string; name: string}[]; now: string | number; pick: (id: never) => void}) {
  /* on a phone the colours are one row that is pushed sideways, so that the choices below them are seen too. The chosen colour is always in view */
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => { const e = row.current!, b = e.querySelector<HTMLElement>("[aria-pressed=true]"); if (!b) return; const x = b.offsetLeft - e.offsetLeft, w = e.clientWidth; if (x < e.scrollLeft || x + b.offsetWidth > e.scrollLeft + w) e.scrollLeft = x - (w - b.offsetWidth) / 2; }, [now, list.length]);
  return <fieldset className="avset"><legend>{label}</legend><div className="avdots" ref={row}>{list.map(x => <button key={x.id} data-c={x.id} title={x.name} aria-label={x.name} aria-pressed={x.id === now} style={{background: x.c}} onClick={() => pick(x.id as never)} />)}</div></fieldset>;
}
const Words = ({label, list, now, pick}: {label: string; list: string[]; now: number; pick: (i: number) => void}) =>
  <fieldset className="avset"><legend>{label}</legend><div className="avwords">{list.map((n, i) => <button key={n} aria-pressed={i === now} onClick={() => pick(i)}>{n}</button>)}</div></fieldset>;
const cloth = (l: [string, string][]) => l.map(([id, name]) => ({id, name, c: (FRAME[id] || CLOTH[id]).c}));

export function Studio({onDone, older = false}: {onDone: () => void; older?: boolean}) {
  const [kit, setKit] = useState<Kit | null>(null), [bad, setBad] = useState(false), [picked, setLook] = useState<Look3>(() => myLook() || firstLook());
  /* up to grade 6 everybody has the same body. In grades 7-9 the first question is girl or boy, once; a figure that was there before stays as it is if the question is skipped */
  const look = useMemo(() => older ? picked : {...picked, kind: ""}, [picked, older]), [fresh] = useState(() => !myLook()), [answered, setAnswered] = useState(asked), ask = older && !answered;
  const [tab, setTab] = useState<Tab>(() => myLook() ? "face" : "ready"), [at, setAt] = useState<Partial<Record<string, Part>>>({}), [cheer, setCheer] = useState(0), [earless, setEarless] = useState(false), [saving, setSaving] = useState(false), alive = useRef(true), tabs = useRef<HTMLDivElement>(null);
  const load = () => { setBad(false); Promise.all([engine(), meshes()]).then(async ([e, d]) => { await e.need(d, look); if (alive.current) setKit({e, d}); }).catch(() => alive.current && setBad(true)); };
  useEffect(() => { alive.current = true; load(); return () => { alive.current = false; }; }, []);
  /* girl or boy, for the order of the clothes. It stays the same while a tab is open, so that nothing changes place under the finger */
  const who = useMemo(() => look.kind || seems(look), [tab, look.kind]), here = tab === "wear" ? tab + who : tab;
  const set = (p: Partial<Look3>) => setLook(l => ({...l, ...p})), [back] = useState<{turn: Turn | null}>(() => ({turn: myTurn()})), whole = (l: Look3, t: Turn | null = null) => { back.turn = t; setLook(l); setCheer(x => x + 1); };
  const done = async () => {
    if (saving) return; setSaving(true); saveLook(older ? look : {...look, kind: undefined}, older ? back.turn : null); setTab("ready"); setCheer(x => x + 1);
    /* the pictures for the islands and the top bar are made while the figure celebrates */
    await Promise.all([pics(look).catch(() => null), new Promise(r => setTimeout(r, still() ? 0 : 1100))]);
    if (alive.current) onDone();
  };
  const answer = () => { setAnswered(true); requestAnimationFrame(() => tabs.current?.querySelector<HTMLElement>("[aria-selected=true]")?.focus()); };
  /* choices that are saved as a number (the shape of something) and as a word (hair and clothes) */
  const shapes = (label: string, list: string[], f: "face" | "chin" | "bone" | "jaw" | "eye" | "brow" | "nose" | "mouth" | "lips" | "beard" | "body", view: View, order = list.map((_, i) => i)) =>
    <fieldset className="avset"><legend>{label}</legend><div className="avopts">{order.map(i => [list[i], i] as const).map(([n, i]) => <Thumb key={n} id={f + i} kit={kit} view={view} look={{...look, [f]: i}} name={n} on={look[f] === i} pick={() => set({[f]: i})} />)}</div></fieldset>;
  const kinds = (label: string, list: Opt[], view: View, f: "hair" | "glass" | "phones" | "rings" | "hat" | "brand" | "cover", extra: (id: string) => Partial<Look3> = () => ({})) =>
    <fieldset className="avset"><legend>{label}</legend><div className="avopts">{list.map(o => { const p = {[f]: o.id, ...extra(o.id)} as Partial<Look3>; return <Thumb key={o.id} id={o.id} kit={kit} view={view} look={{...look, ...p}} name={o.name} on={look[f] === o.id} pick={() => set(p)} />; })}</div></fieldset>;
  /* clothes, bags and shoes: each card is a ready-made picture, in the colour the piece is put on in and with the pupil's skin (`sheet` in cards.ts) */
  const wares = (label: string, sheet: string, list: Opt[], f: "top" | "bottom" | "dress" | "bag" | "shoes", extra: (id: string) => Partial<Look3>) =>
    <fieldset className="avset"><legend>{label}</legend><div className="avopts">{inOrder(f, list, who).map(o => { const p = {[f]: o.id, ...extra(o.id)} as Partial<Look3>, on = look[f] === o.id && !(look.dress && (f === "top" || f === "bottom")); return <Thumb key={o.id} id={o.id} kit={kit} view={framed(f, o.id)} look={{...look, ...p}} ready={readyMade(sheet, o.id, look.skin)} worn={on ? look : undefined} name={o.name} on={on} pick={() => set(p)} />; })}</div></fieldset>;
  /* a sport set: one tap puts on its top and bottom in their colours and takes off a dress (SETS in look.ts) */
  const sets = () => <fieldset className="avset"><legend>Set</legend><div className="avopts">{SETS.map(o => { const p: Partial<Look3> = {top: o.top, bottom: o.bottom, topC: o.topC, botC: o.botC, dress: ""}, on = !look.dress && look.top === o.top && look.bottom === o.bottom; return <Thumb key={o.id} id={"set-" + o.id} kit={kit} view="dress" look={{...look, ...p}} ready={readyMade("sets", o.id, look.skin)} worn={on ? look : undefined} name={o.name} on={on} pick={() => set(p)} />; })}</div></fieldset>;
  const flip = (label: string, f: "gloss" | "dimple" | "moleS") => <button className="avflip" role="switch" aria-checked={!!look[f]} onClick={() => set({[f]: !look[f]})}><span>{label}</span><i aria-hidden="true" /></button>;
  /* the colour a piece had when it was put on can always be chosen again, also when it is not one of the usual ones */
  const own: Partial<Record<string, string>> = {topC: TOP_START[look.top], botC: BOT_START[look.bottom], dressC: DRESS_START[look.dress], bagC: BAG_START[look.bag], shoesC: SHOE_START[look.shoes]};
  const colour = (label: string, f: "topC" | "botC" | "dressC" | "bagC" | "shoesC" | "glassC" | "phonesC" | "ringsC" | "scarfC" | "hatC" | "coverC", list = COLOURS) => { const c = own[f]; return <Dots label={label} list={cloth(c && !list.some(x => x[0] === c) ? [[c, "Originalfärg"], ...list] : list)} now={look[f]} pick={(c: string) => set({[f]: c})} />; };
  /* freckles, beauty marks and lashes for everybody; blush, contour, eyeshadow and lipstick from grade 7 (MAKEUP_OLDER in look.ts) */
  const paints = older || !MAKEUP_OLDER, few = (label: string, names: string[], now: number, p: (i: number) => Partial<Look3>, view: View, order = names.map((_, i) => i)) =>
    <fieldset className="avset"><legend>{label}</legend><div className="avopts">{order.map(i => <Thumb key={i} id={label + i} kit={kit} view={view} look={{...look, ...p(i)}} name={names[i]} on={now === i} pick={() => set(p(i))} />)}</div></fieldset>;
  const skin = <Dots label="Hudfärg" list={SKIN.map((s, i) => ({id: i, c: s.c, name: "Hudfärg " + (i + 1)}))} now={look.skin} pick={(q: number) => set({skin: q})} />;
  const all = PARTS[tab] || [], parts = (tab === "wear" ? WEAR[who].map(p => all.find(q => q[0] === p)!) : all).filter(([p]) => p !== "beard" || older).map(([p, n]): [Part, string] => p === "makeup" && !paints ? [p, "Fräknar och fransar"] : [p, n]), part = parts.length ? parts.find(([p]) => p === at[here])?.[0] || (tab === "wear" ? OPENS[who] : parts[0][0]) : null;
  /* everything is put on in the colour its card shows (TOP_START and the others in look.ts), and a top or a bottom takes off the dress */
  const clothes = (id: string): Partial<Look3> => ({dress: "", ...(id === look.top ? {} : {topC: TOP_START[id] || look.topC})}), pants = (id: string): Partial<Look3> => ({dress: "", ...(id === look.bottom ? {} : {botC: BOT_START[id] || (JEANS.includes(id) ? "denim" : "navy")})});
  const show: Record<Part, () => ReactNode> = {
    shape: () => <>{skin}{shapes("Ansiktsform", FACES, "face", "shape")}{shapes("Haka", CHINS, "chin", "chin")}{shapes("Kindben", BONES, "bone", "shape")}{shapes("Käklinje", JAWS, "jaw", "chin")}{flip("Gropar i kinderna", "dimple")}</>,
    eyes: () => <><Dots label="Ögonfärg" list={EYEC.map((c, i) => ({id: i, c, name: EYE_NAMES[i]}))} now={look.eyes} pick={(eyes: number) => set({eyes})} />{shapes("Ögonform", EYES, "eye", "eye")}</>,
    makeup: () => <>{few("Fräknar", ["Inga", ...FRECKS], look.freck ? look.freckK + 1 : 0, i => ({freck: i > 0, freckK: Math.max(0, i - 1)}), "nose")}
      {/* beauty marks: each place is switched on and off by itself, and its picture shows that one alone */}
      <fieldset className="avset"><legend>Skönhetsfläckar</legend><div className="avopts">{["Inga", ...MOLES].map((n, i) => <Thumb key={n} id={"mole" + i} kit={kit} view={[0, 2, 3, 4].includes(i) ? "nose" : "mouth"} look={{...look, mole: i && 1 << i - 1, moleS: false}} name={n} on={i ? !!(look.mole >> i - 1 & 1) : !look.mole} pick={() => setLook(l => ({...l, mole: i && l.mole ^ 1 << i - 1}))} />)}</div></fieldset>
      {!!look.mole && <><Words label="Fläckarnas storlek" list={MOLE_SIZES} now={look.moleZ} pick={moleZ => set({moleZ})} />
        <Dots label="Fläckarnas färg" list={MOLE_COLOURS.map((x, i) => ({id: i, ...x}))} now={look.moleC} pick={(moleC: number) => set({moleC})} />{flip("Fläckar på andra sidan", "moleS")}</>}
      {few("Ögonfransar", LASHES, look.lashK, i => ({lashK: i, lash: lashBand(i)}), "eye", LASH_ORDER)}
      {paints && <>{few("Rouge", ROUGES.map(x => x.name), look.rouge, rouge => ({rouge}), "nose")}{few("Kontur och lyster", CONTOURS, look.contour, contour => ({contour}), "nose")}
        {few("Ögonskugga", SHADOWS.map(x => x.name), look.shadow, shadow => ({shadow}), "eye")}{few("Läppstift", STICKS.map(x => x.name), look.stick, stick => ({stick}), "mouth")}</>}</>,
    brow: () => shapes("Ögonbryn", BROWS, "brow", "brow", BROW_ORDER), nose: () => shapes("Näsa", NOSES, "nose", "nose"),
    mouth: () => <>{shapes("Läppar", LIPS, "lips", "mouth")}{shapes("Uttryck", MOUTHS, "mouth", "mouth")}{flip("Läppglans", "gloss")}</>, beard: () => <>{underChin(look) && <p className="avnote">Skägg syns inte under en hijab.</p>}{shapes("Skägg och mustasch", BEARDS, "beard", "beard", BEARD_ORDER)}</>,
    coat: () => <>{colour("Färg", "topC", COAT_COLOURS)}{wares("Jackor och kappor", "coats", COATS, "top", clothes)}</>,
    top: () => <>{colour("Färg", "topC")}{wares("Tröjor och toppar", "sweaters", SWEATERS, "top", clothes)}{wares("Skjortor och kavajer", "smart", SMART, "top", clothes)}</>,
    bottom: () => <>{colour("Färg", "botC", JEANS.includes(look.bottom) ? DENIMS : BOTTOM_COLOURS)}{wares("Byxor och jeans", "trousers", TROUSERS, "bottom", pants)}</>,
    skirt: () => <>{colour("Färg", "botC", JEANS.includes(look.bottom) ? DENIMS : BOTTOM_COLOURS)}{wares("Kjolar", "skirts", SKIRTS, "bottom", pants)}</>,
    dress: () => <>{look.dress && colour("Färg", "dressC", DRESS_COLOURS)}{wares("Klänningar", "dresses", DRESSES, "dress", id => id && id !== look.dress ? {dressC: DRESS_START[id] || look.dressC} : {})}</>,
    sport: () => SETS.length + TRACK_TOPS.length + TRACK_BOTTOMS.length ? <>{SETS.length > 0 && sets()}{colour("Färg", "topC")}{TRACK_TOPS.length > 0 && wares("Tröjor", "tracktops", TRACK_TOPS, "top", clothes)}{TRACK_BOTTOMS.length > 0 && wares("Byxor", "trackbottoms", TRACK_BOTTOMS, "bottom", pants)}</> : <p className="avnote">Träningskläder kommer snart.</p>,
    bag: () => BAGS.length > 1 ? <>{look.bag && colour("Färg", "bagC")}{wares("Väskor", "bags", BAGS, "bag", id => id && id !== look.bag ? {bagC: BAG_START[id] || look.bagC} : {})}</> : <p className="avnote">Väskor kommer snart.</p>,
    shoes: () => <>{colour("Färg", "shoesC", SHOE_COLOURS)}{wares("Skor", "shoes", SHOES, "shoes", id => id === look.shoes ? {} : {shoesC: SHOE_START[id] || look.shoesC})}</>,
    glass: () => <>{look.glass && colour("Färg", "glassC", WIRES.includes(look.glass) ? WIRE_COLOURS : FRAME_COLOURS)}{kinds("Glasögon", GLASSES, "glass", "glass", id => id && id !== look.glass ? {glassC: GLASS_START[id]} : {})}</>,
    phones: () => <>{look.phones && colour("Färg", "phonesC", PHONE_COLOURS)}{kinds("Hörlurar", PHONES, "phones", "phones")}</>,
    rings: () => noRings(look) ? <p className="avnote">Örhängen syns inte när öronen är täckta.</p> : <>{earless && <p className="avnote">Örhängen syns inte när håret ligger över öronen.</p>}{look.rings && colour("Färg", "ringsC", WIRE_COLOURS)}{kinds("Örhängen", RINGS, "rings", "rings")}</>,
    /* a hat; the sporty ones can also carry a brand mark (brands.ts). Not over a head cloth */
    hat: () => covered(look) ? <p className="avnote">Med huvudbonad blir det ingen hatt. Ta av den under Huvudbonad om du vill ha hatt.</p> : <>{look.hat && colour("Färg", "hatC", HAT_COLOURS)}{kinds("Hatt", HATS, "hat", "hat", id => id && id !== look.hat ? {hatC: HAT_START[id] || look.hatC, brand: BRANDABLE.includes(id) ? look.brand : ""} : {})}
      {BRANDABLE.includes(look.hat) && kinds("Märke", [{id: "", name: "Inget"}, ...BRANDS.map(b => ({id: b.id, name: b.name}))], "hat", "brand")}</>,
    /* a head cloth: hijabs, turban, ghutra and shemagh. Each starts in its own colour */
    cover: () => <>{look.cover && colour("Färg", "coverC", COVER_COLOURS)}{kinds("Huvudbonad", COVERS, "cover", "cover", id => id && id !== look.cover ? {coverC: COVER_START[id] || look.coverC} : {})}</>};
  const panel = part ? show[part]() : tab === "ready" ? <fieldset className="avset"><legend>Börja med en figur och ändra sedan vad du vill</legend><div className="avopts big">{firstFor(look.kind).map(i => { const l = asKind(READY[i], look.kind); return <Thumb key={i} id={"ready" + i} kit={kit} view="body" look={l} ready={readyMade("ready" + (look.kind && "-" + look.kind), String(i))} name={"Förslag " + (i + 1)} on={same(l, look)} pick={() => whole(l)} />; })}</div></fieldset>
    : tab === "selfie" ? <SelfiePick kit={kit} look={look} pick={selfie => set({selfie})} />
    : tab === "hair" ? <>{covered(look) && <p className="avnote">Håret syns inte under huvudbonaden, men det finns kvar.</p>}{<Dots label="Hårfärg" list={HAIRC.map((q, i) => ({id: i, c: q.c, name: HAIR_NAMES[i]}))} now={look.hairC} pick={(hairC: number) => set({hairC})} />}{TIED.includes(look.hair) && colour("Hårsnodd", "scarfC")}{kinds("Frisyr", HAIRS.filter(h => h.id !== "hijab"), "hair", "hair")}</>
    : <>{older && <Words label="Tjej eller kille" list={KINDS.map(k => k.name)} now={KINDS.findIndex(k => k.id === look.kind)} pick={i => { const [l, t] = turn(look, KINDS[i].id, back.turn); back.turn = t; setLook(l); }} />}{skin}<Words label="Längd" list={HEIGHTS} now={look.h} pick={h => set({h})} /><fieldset className="avset"><legend>Kroppsform</legend><div className="avopts">{BODY_ORDER.map(i => <Thumb key={i} id={"body" + i} kit={kit} view="build" look={{...look, body: i}} name={BODY_NAMES[i]} on={look.body === i} pick={() => set({body: i})} />)}</div></fieldset></>;
  const focus: Focus = tab === "face" || tab === "selfie" || part === "glass" || part === "rings" ? "face" : part === "hat" || part === "cover" || part === "phones" ? "hair" : tab === "hair" ? "hair" : part === "shoes" ? "shoes" : "body";
  const arrow = (e: React.KeyboardEvent) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return; e.preventDefault(); const i = (TABS.findIndex(t => t[0] === tab) + d + TABS.length) % TABS.length; setTab(TABS[i][0]); tabs.current?.querySelectorAll("button")[i].focus(); };
  if (bad) return <section className="avstudio bad"><p>Det gick inte att hämta figuren. Kontrollera att du är uppkopplad.</p><button className="avbtn" onClick={load}>Försök igen</button><button className="avbtn plain" onClick={onDone}>Tillbaka</button></section>;
  const stage = <Stage kit={kit} look={look} cheer={cheer} focus={ask ? "body" : focus} ears={setEarless} fail={() => setBad(true)} />;
  /* two pictures: a girl and a boy to start from, or the pupil's own figure as each of them. The figure becomes what the picture shows */
  if (ask) return <section className="avstudio" aria-label="Skapa din figur">
    {stage}
    <div className="avside">
      <div className="avpanel avask"><h2>Ska din figur vara tjej eller kille?</h2>
        <div className="avtwo">{KINDS.map(k => { const [l, t] = fresh ? [asKind(READY[firstFor(k.id)[0]], k.id), null] : turn(look, k.id, null); return <Thumb key={k.id} id={k.id} kit={kit} view="kind" big look={l} ready={fresh ? readyMade("kind", k.id) : null} name={k.name} pick={() => { whole(l, t); answer(); }} />; })}</div>
        <p>Du kan ändra det senare under Kropp.</p></div>
      <div className="avend"><button className="avbtn plain" id="avback" onClick={onDone}>Avbryt</button><button className="avbtn plain" id="avskip" onClick={answer}>Hoppa över</button></div>
    </div>
  </section>;
  return <section className="avstudio" aria-label="Skapa din figur">
    {stage}
    <div className="avside">
      <div className="avtabs" role="tablist" aria-label="Vad vill du ändra?" ref={tabs} onKeyDown={arrow}>{TABS.map(([id, n, d]) => <button key={id} role="tab" data-t={id} aria-selected={tab === id} tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg><span>{n}</span></button>)}</div>
      {part && <div className="avchips" role="group" aria-label={TABS.find(t => t[0] === tab)![1]}>{parts.map(([id, n]) => <button key={id} data-p={id} aria-pressed={part === id} onClick={() => setAt(a => ({...a, [here]: id}))}>{n}</button>)}</div>}
      <div className="avpanel" role="tabpanel" key={tab + part}>{panel}</div>
      <div className="avend"><button className="avbtn plain" id="avrand" onClick={() => whole(random(look.kind))}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3.2c1.6 0 2.7.8 3.6 2.2l2.4 3.6c.9 1.4 2 2.2 3.6 2.2H20M17 12l3 3-3 3M4 17h3.2c1.2 0 2.1-.4 2.9-1.2M13.9 8.2C14.7 7.4 15.6 7 16.8 7H20M17 4l3 3-3 3" /></svg>Slumpa</button><button className="avbtn plain" id="avback" onClick={onDone}>Avbryt</button><button className="avbtn" id="avdone" disabled={!kit || saving} onClick={done}>{saving ? "Sparar …" : "Spara figuren"}</button></div>
    </div>
  </section>;
}
