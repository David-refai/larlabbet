/* Motivation: levels, stars to spend in Olle's shop, celebrations, combos, today's quests,
   the day streak with a freeze, and the week league (the children on this device).
   Every reward is tied to real practice: right answers, reviews and fixed mistakes.
   The state lives in S.fun and S.coins (see fresh() in core.js). Nothing here runs at load time,
   so the import cycle with core.js is safe. */
import {S, save, toast, today, daysAgo, kidList, REDUCED} from "./core.js";

/* ---------- levels ---------- */
/* level 1 -> 2 needs 100 xp, then 50 more for every level */
export function levelOf(xp: number) {
  let lv = 1, need = 100, rest = xp;
  while (rest >= need) { rest -= need; lv++; need = 100 + 50 * (lv - 1); }
  return {lv, into: rest, need};
}

/* ---------- the week (Monday first) ---------- */
export function weekKey(d = new Date()) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()), day = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - day);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
}
const F = () => S.fun;

/* ---------- sound: a soft two-note chime (no buzz), only with sound on ---------- */
let AC: AudioContext | null = null;
function chime(notes: number[], vol = .06) {
  if (S.sound === false || REDUCED) return;
  try {
    const C = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
    if (!C) return; AC = AC || new C(); const t0 = AC.currentTime;
    notes.forEach((f, i) => {
      const o = AC!.createOscillator(), g = AC!.createGain(), t = t0 + i * .09;
      o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .02);
      g.gain.exponentialRampToValueAtTime(.0001, t + .5); o.connect(g).connect(AC!.destination); o.start(t); o.stop(t + .55);
    });
  } catch { /* no audio */ }
}

/* ---------- confetti, stars, hearts or fireworks from a point on screen ---------- */
export const FX: Record<string, {name: string; cost: number; icon: string}> = {
  confetti: {name: "Konfetti", cost: 0, icon: "🎊"},
  stars: {name: "Stjärnregn", cost: 80, icon: "✨"},
  hearts: {name: "Hjärtan", cost: 80, icon: "💖"},
  fireworks: {name: "Fyrverkeri", cost: 200, icon: "🎆"},
};
const COLS = ["#ff7a45", "#2257c9", "#1e9e5a", "#ffc93c", "#e0457b", "#7b5cff"];
let cv: HTMLCanvasElement | null = null, parts: {x: number; y: number; vx: number; vy: number; r: number; c: string; s: string; a: number; va: number; life: number}[] = [], raf = 0;
export function burst(x?: number, y?: number, n = 40, kind?: string) {
  if (REDUCED) return;
  kind = kind || (F() && F().wear && F().wear.fx) || "confetti";
  if (!cv) {
    cv = document.createElement("canvas"); cv.className = "fxcanvas"; cv.setAttribute("aria-hidden", "true"); document.body.appendChild(cv);
  }
  const W = innerWidth, H = innerHeight, d = Math.min(2, devicePixelRatio || 1);
  if (cv.width !== W * d) { cv.width = W * d; cv.height = H * d; }
  x = x ?? W / 2; y = y ?? H / 2;
  const fw = kind === "fireworks";
  for (let i = 0; i < n; i++) {
    const a = fw ? Math.PI * 2 * i / n : -Math.PI / 2 + (Math.random() - .5) * 2.2, v = fw ? 5 + Math.random() * 2 : 4 + Math.random() * 7;
    parts.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 4 + Math.random() * 5, c: COLS[i % COLS.length],
      s: kind === "stars" ? "★" : kind === "hearts" ? "♥" : fw ? "o" : "r", a: Math.random() * 6, va: (Math.random() - .5) * .3, life: 1});
  }
  if (!raf) raf = requestAnimationFrame(tick);
}
function tick() {
  const c = cv!.getContext("2d")!, d = cv!.width / innerWidth;
  c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter(p => p.life > 0 && p.y < innerHeight + 40);
  for (const p of parts) {
    p.x += p.vx; p.y += p.vy; p.vy += p.s === "o" ? .08 : .22; p.vx *= .985; p.a += p.va; p.life -= .009;
    c.save(); c.globalAlpha = Math.min(1, p.life * 2); c.translate(p.x, p.y); c.rotate(p.a); c.fillStyle = p.c;
    if (p.s === "r") c.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
    else if (p.s === "o") { c.beginPath(); c.arc(0, 0, p.r * .6, 0, 7); c.fill(); }
    else { c.font = `${p.r * 4}px sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(p.s, 0, 0); }
    c.restore();
  }
  raf = parts.length ? requestAnimationFrame(tick) : 0;
  if (!raf) c.clearRect(0, 0, innerWidth, innerHeight);
}
const at = (el: Element | null) => { if (!el) return [innerWidth / 2, innerHeight / 2]; const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

/* a big message in the middle of the screen (level up, chest opened, quest done) */
export function pop(icon: string, title: string, sub = "", ms = 2600) {
  const o = document.createElement("div"); o.className = "funpop"; o.setAttribute("role", "status");
  o.innerHTML = `<div class="fp-in"><div class="fp-ic">${icon}</div><b>${title}</b>${sub ? `<span>${sub}</span>` : ""}</div>`;
  document.body.appendChild(o); requestAnimationFrame(() => o.classList.add("on"));
  const end = () => { o.classList.remove("on"); setTimeout(() => o.remove(), 350); };
  o.onclick = end; setTimeout(end, ms);
}
/* a short flying "+10 ★" label from an element */
function fly(el: Element | null, text: string) {
  if (REDUCED) return; const [x, y] = at(el), f = document.createElement("div");
  f.className = "funfly"; f.textContent = text; f.style.left = x + "px"; f.style.top = y + "px";
  document.body.appendChild(f); setTimeout(() => f.remove(), 1100);
}

/* ---------- quests: three a day, picked from the pool by the date, the same all day ---------- */
type QDef = {id: string; goal: number; icon: string; text: (n: number) => string};
export const QPOOL: QDef[] = [
  {id: "right", goal: 10, icon: "✅", text: n => `Svara rätt på ${n} frågor`},
  {id: "right", goal: 20, icon: "✅", text: n => `Svara rätt på ${n} frågor`},
  {id: "nohint", goal: 5, icon: "🧠", text: n => `${n} rätt utan ledtråd`},
  {id: "combo", goal: 4, icon: "🔥", text: n => `${n} rätt i rad`},
  {id: "combo", goal: 6, icon: "🔥", text: n => `${n} rätt i rad`},
  {id: "lesson", goal: 1, icon: "📚", text: () => "Gör klart en lektion"},
  {id: "review", goal: 1, icon: "☀️", text: () => "Gör dagens 5 minuter"},
  {id: "fix", goal: 2, icon: "📒", text: n => `Rätta ${n} gamla misstag`},
];
export type Quest = {k: number; n: number};
const seed = (s: string) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export function quests(): Quest[] {
  const f = F(), d = today();
  if (!f.q || f.q.d !== d) {
    let r = seed(d + (S.id || "")); const pool = QPOOL.map((_, k) => k).filter(k => QPOOL[k].id !== "fix" || Object.keys(S.mist || {}).length >= 2);
    const pick: number[] = [];
    while (pick.length < 3 && pool.length) {
      r = Math.imul(r ^ (r >>> 15), 2246822507) >>> 0; const k = pool.splice(r % pool.length, 1)[0];
      if (!pick.some(p => QPOOL[p].id === QPOOL[k].id)) pick.push(k);
    }
    f.q = {d, list: pick.map(k => ({k, n: 0})), claimed: false};
  }
  return f.q.list;
}
export const questDone = (q: Quest) => q.n >= QPOOL[q.k].goal;
export const allDone = () => quests().every(questDone);
function bump(id: string, n = 1, set = false) {
  let hit = false;
  for (const q of quests()) {
    const def = QPOOL[q.k]; if (def.id !== id || questDone(q)) continue;
    q.n = set ? Math.max(q.n, n) : q.n + n; hit = true;
    if (questDone(q)) { q.n = def.goal; chime([660, 880]); pop(def.icon, "Uppdrag klart!", def.text(def.goal)); burst(innerWidth / 2, innerHeight / 3, 50); }
  }
  return hit;
}
export const CHEST = 50;
export function claim() {
  const f = F(); if (!allDone() || f.q.claimed) return false;
  f.q.claimed = true; S.coins += CHEST; save(); chime([523, 659, 784, 1046], .07);
  burst(innerWidth / 2, innerHeight / 2, 90); pop("🎁", `+${CHEST} ★`, "Kistan är öppnad. Bra jobbat idag!", 3000);
  return true;
}

/* ---------- the day streak: any day with a right answer counts; a freeze saves one missed day ---------- */
export function streak() {
  const a = F().act; if (a.last === today() || a.last === daysAgo(1)) return a.n;
  if (a.frz > 0 && a.last === daysAgo(2)) return a.n;
  return 0;
}
function touchDay() {
  const a = F().act, t = today(); if (a.last === t) return;
  if (a.last === daysAgo(1)) a.n++;
  else if (a.frz > 0 && a.last === daysAgo(2)) { a.frz--; a.n++; toast("🧊 Din frysning räddade streaken!"); }
  else a.n = 1;
  a.last = t; a.best = Math.max(a.best || 0, a.n);
  if (a.n > 1) setTimeout(() => { pop("🔥", `${a.n} dagar i rad!`, "Kom tillbaka i morgon också."); chime([523, 784]); }, 500);
}

/* ---------- the hooks the engine calls ---------- */
let combo = 0;
export const comboNow = () => combo;
/* every judged answer outside exams and the placement test */
export function answer(ok: boolean, helped: boolean) {
  if (!S.fun) return;
  if (!ok) { combo = 0; save(); return; }
  touchDay(); combo++;
  const btn = document.querySelector("#ctrl .big") || document.querySelector("#ctrl");
  const [x, y] = at(btn); burst(x, y, combo >= 5 ? 45 : 22); chime(combo >= 3 ? [660, 880, 1100].slice(0, Math.min(3, combo - 1)) : [660, 880], .05);
  bump("right"); if (!helped) bump("nohint"); bump("combo", combo, true);
  if (combo === 3 || combo === 5 || combo === 10 || (combo > 10 && combo % 5 === 0)) {
    const bonus = combo >= 5 ? 5 : 0; if (bonus) { S.coins += bonus; S.xp += bonus; }
    showCombo(combo, bonus);
  }
  save();
}
function showCombo(n: number, bonus: number) {
  const b = document.createElement("div"); b.className = "combo"; b.innerHTML = `🔥 <b>${n}</b> i rad!${bonus ? ` <i>+${bonus} ★</i>` : ""}`;
  document.body.appendChild(b); requestAnimationFrame(() => b.classList.add("on")); setTimeout(() => { b.classList.remove("on"); setTimeout(() => b.remove(), 400); }, 1500);
}
export function ev(kind: "lesson" | "review" | "fix") { if (!S.fun) return; touchDay(); bump(kind); save(); }

/* addXP goes through here: stars to spend, the week league, and a level-up party */
export function gain(n: number) {
  if (!S.fun) return; const before = levelOf(S.xp - n).lv, f = F(), w = weekKey();
  S.coins += n; if (f.wk.w !== w) f.wk = {w, xp: 0}; f.wk.xp += n;
  fly(document.querySelector("#hud .lvchip"), `+${n} ★`);
  const now = levelOf(S.xp).lv;
  if (now > before) setTimeout(() => { chime([523, 659, 784, 1046], .07); burst(innerWidth / 2, innerHeight / 2.4, 100); pop("⭐", `Nivå ${now}!`, "Du har gått upp en nivå. Titta i Olles butik.", 3200); }, 700);
}

/* ---------- the week league: the children on this device, by stars this week ---------- */
export function league() {
  const w = weekKey();
  return kidList().map((k: {id: string; name: string; fun?: {wk?: {w: string; xp: number}}}) => ({id: k.id, name: k.name, xp: k.fun && k.fun.wk && k.fun.wk.w === w ? k.fun.wk.xp : 0}))
    .sort((a: {xp: number}, b: {xp: number}) => b.xp - a.xp);
}

/* ---------- Olle's shop ---------- */
export type Item = {id: string; kind: "hat" | "fx" | "frz"; name: string; cost: number; lv?: number; svg?: string};
/* hats sit on Olle's head, in the owl picture's 120 x 120 box (head top near y 12, between the ears) */
const HAT: Record<string, string> = {
  cap: `<path d="M38 20Q40 0 60 0Q80 0 82 20Z" fill="#2257c9"/><path d="M76 18Q98 16 102 23Q90 24 78 22Z" fill="#163e94"/><circle cx="60" cy="1" r="3" fill="#ffc93c"/>`,
  party: `<path d="M48 20L60 -18L72 20Z" fill="#e0457b"/><path d="M52 8L68 8M50 14L70 14M56 -4L64 -4" stroke="#ffc93c" stroke-width="3"/><circle cx="60" cy="-19" r="5" fill="#ffc93c"/>`,
  crown: `<path d="M40 20L38 -4L50 8L60 -10L70 8L82 -4L80 20Z" fill="#ffc93c" stroke="#d69a00" stroke-width="2" stroke-linejoin="round"/><circle cx="60" cy="10" r="3.5" fill="#e0457b"/><circle cx="48" cy="13" r="2.5" fill="#2257c9"/><circle cx="72" cy="13" r="2.5" fill="#1e9e5a"/>`,
  wizard: `<path d="M36 20Q60 26 84 20L66 -26Q62 -30 60 -22Z" fill="#5b3fc4"/><path d="M30 20Q60 30 90 20" stroke="#3e2a8f" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M56 2l2 5 5 0-4 3 2 5-5-3-4 3 2-5-4-3 5 0z" fill="#ffc93c"/>`,
  grad: `<path d="M44 12H76V22H44Z" fill="#1d2433"/><path d="M30 10L60 0L90 10L60 20Z" fill="#1d2433"/><path d="M84 12V26" stroke="#ffc93c" stroke-width="2.5"/><circle cx="84" cy="27" r="3" fill="#ffc93c"/>`,
  phones: `<path d="M24 46Q22 6 60 6Q98 6 96 46" stroke="#e0457b" stroke-width="6" fill="none" stroke-linecap="round"/><rect x="16" y="38" width="14" height="22" rx="6" fill="#e0457b"/><rect x="90" y="38" width="14" height="22" rx="6" fill="#e0457b"/>`,
  viking: `<path d="M38 20Q38 0 60 0Q82 0 82 20Z" fill="#9aa8c4" stroke="#6b7894" stroke-width="2"/><path d="M40 12Q22 6 24 -14Q30 4 42 6Z" fill="#fff3d6" stroke="#c9b38a" stroke-width="1.5"/><path d="M80 12Q98 6 96 -14Q90 4 78 6Z" fill="#fff3d6" stroke="#c9b38a" stroke-width="1.5"/>`,
};
export const SHOP: Item[] = [
  {id: "party", kind: "hat", name: "Partyhatt", cost: 40},
  {id: "cap", kind: "hat", name: "Keps", cost: 60},
  {id: "phones", kind: "hat", name: "Hörlurar", cost: 90},
  {id: "grad", kind: "hat", name: "Studentmössa", cost: 120, lv: 3},
  {id: "viking", kind: "hat", name: "Vikingahjälm", cost: 150, lv: 4},
  {id: "wizard", kind: "hat", name: "Trollkarlshatt", cost: 180, lv: 5},
  {id: "crown", kind: "hat", name: "Krona", cost: 300, lv: 7},
  {id: "stars", kind: "fx", name: FX.stars.name, cost: FX.stars.cost},
  {id: "hearts", kind: "fx", name: FX.hearts.name, cost: FX.hearts.cost, lv: 2},
  {id: "fireworks", kind: "fx", name: FX.fireworks.name, cost: FX.fireworks.cost, lv: 4},
  {id: "frz", kind: "frz", name: "Streak-frysning", cost: 100},
];
export const hatSvg = (id?: string | null) => id && HAT[id] ? HAT[id] : "";
export const owns = (id: string) => F().own.includes(id);
export function buy(it: Item): string | null {
  const f = F(); if (it.lv && levelOf(S.xp).lv < it.lv) return `Låses upp på nivå ${it.lv}.`;
  if (it.kind !== "frz" && owns(it.id)) return null;
  if (it.kind === "frz" && f.act.frz >= 2) return "Du kan ha högst 2 frysningar.";
  if (S.coins < it.cost) return `Du behöver ${it.cost - S.coins} ★ till.`;
  S.coins -= it.cost;
  if (it.kind === "frz") f.act.frz++; else { f.own.push(it.id); wear(it); }
  save(); chime([660, 880, 1100]); burst(innerWidth / 2, innerHeight / 2, 60, it.kind === "fx" ? it.id : undefined);
  return null;
}
export function wear(it: Item | null, kind: "hat" | "fx" = "hat") {
  const f = F(); if (!it) { if (kind === "hat") f.wear.hat = null; else f.wear.fx = "confetti"; save(); dress(); return; }
  if (it.kind === "hat") f.wear.hat = f.wear.hat === it.id ? null : it.id; else if (it.kind === "fx") f.wear.fx = it.id;
  save(); dress();
}
/* puts the hat on every Olle on the page; a watcher keeps new owls dressed */
export function dress() {
  const h = S.fun ? hatSvg(S.fun.wear.hat) : "";
  document.querySelectorAll("svg.avatar .o-hat").forEach(g => { if (g.getAttribute("data-h") !== (S.fun && S.fun.wear.hat || "")) { g.innerHTML = h; g.setAttribute("data-h", S.fun && S.fun.wear.hat || ""); } });
}
let watching = false;
export function watchOwls() {
  if (watching) return; watching = true;
  new MutationObserver(() => dress()).observe(document.body, {childList: true, subtree: true});
}
