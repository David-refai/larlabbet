/* Data for Övningar & Prov (Horisont, grades 7-9): skill per chapter, the mistakes to practise, free practice lists,
   and checking an answer the same way the drill screen does (core.js poseProblem). Nothing new is stored here
   except S.exams[id].per (right/asked per lesson, written by the exam screen) and S.level (the level test). */
import {S, L, LESSONS, isDone, memState, today, answerText} from "../../../legacy/core.js";
import {chapters, lessonsOf, moreOf, yearFor, examsOf, type Chapter, type Exam, type Lesson} from "../../../content/courses";

export type Gen = {kind?: string; q: unknown[]; sol?: unknown[]; ans: unknown; opts?: unknown[]; show?: unknown; full?: string[];
  qs?: string; dec?: boolean; signed?: boolean; labels?: unknown[]; sep?: string; simplest?: boolean; exact?: boolean;
  check?: (a: number, b: number) => boolean; hint?: unknown};
export type Answer = {j?: number; a?: string; d?: string};

export const byId = (id: string) => LESSONS.find((l: Lesson) => l.id === id) as (Lesson & {gen?: (lv: number, o?: object) => Gen}) | undefined;
export const titleOf = (id: string) => { const l = byId(id); return l ? String(L(l.title)) : id; };
const gens = (ids: string[]) => ids.filter(id => { const l = byId(id); return !!(l && l.gen); });

/* subjects that have questions to practise in the pupil's year */
export const PSUBJ = [{id: "math", name: "Matematik"}, {id: "fys", name: "Fysik"}, {id: "swedish", name: "Svenska"}, {id: "bio", name: "Biologi"}, {id: "kemi", name: "Kemi"}];
export const yearOfP = (s: string) => yearFor(s) || S.grade;
export const chaptersP = (s: string): Chapter[] => { const y = yearOfP(s); return y ? chapters(s, y).filter(c => gens([...c.lessons, ...(c.more || [])]).length) : []; };
export const practSubjects = () => PSUBJ.filter(s => chaptersP(s.id).length);

/* ---------- skill per lesson and chapter ----------
   Built from what the app already keeps: stars and level of each lesson, "known" from the level test, the last
   chapter tests (right/asked per lesson), the mistake notebook and the spaced review. null = nothing to go on yet. */
export function lessonSkill(id: string): number | null {
  const p = (S.lessons || {})[id] || {}, ex: number[] = [];
  Object.values(S.exams || {}).forEach((e: any) => { const r = e && e.per && e.per[id]; if (r && r[1]) ex.push(r[0] / r[1]); });
  let v: number | null = null;
  if (p.known && !p.stars) v = 85;
  if (p.stars) v = [0, 58, 76, 92][Math.min(3, p.stars)] + (p.level === 2 ? 4 : p.level === 0 ? -6 : 0);
  if (ex.length) { const e = 100 * ex.reduce((a, b) => a + b, 0) / ex.length; v = v == null ? e : Math.round(.5 * v + .5 * e); }
  if (v == null) return S.mist && S.mist[id] ? 35 : null;
  if (S.mist && S.mist[id]) v -= 18;
  const m = memState(id); if (m === "fading") v -= 12; else if (m === "due") v -= 5;
  return Math.max(5, Math.min(100, Math.round(v)));
}
export type ChapSkill = {c: Chapter; pct: number | null; seen: number; total: number; mist: number};
export function chapterSkills(s: string): ChapSkill[] {
  return chaptersP(s).map(c => {
    const ids = gens([...c.lessons, ...(c.more || [])]), v = ids.map(lessonSkill).filter((x): x is number => x != null);
    return {c, pct: v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null, seen: v.length, total: ids.length,
      mist: ids.filter(id => S.mist && S.mist[id]).length};
  });
}
export const tone = (p: number) => p >= 80 ? "ok" : p >= 60 ? "mid" : "low";

/* ---------- mistakes ---------- */
export function mistakes() {
  const out: {id: string; title: string; chapter?: Chapter}[] = [];
  Object.keys(S.mist || {}).forEach(k => { const id = k.split(":")[0], l = byId(id); if (!l || !l.gen || out.some(o => o.id === id)) return;
    const c = PSUBJ.flatMap(s => chaptersP(s.id)).find(c => c.lessons.includes(id) || (c.more || []).includes(id));
    out.push({id, title: String(L(l.title)), chapter: c}); });
  return out;
}

/* ---------- free practice: n questions spread over the lessons, finished ones first ---------- */
export function freeItems(ids: string[], lv: number, n: number) {
  const pool = gens(ids), done = pool.filter(isDone), base = done.length >= 2 ? done : pool;
  const out: {id: string; lv: number}[] = [];
  for (let i = 0; i < n && base.length; i++) out.push({id: base[i % base.length], lv});
  return out.sort(() => Math.random() - .5);
}
export const chapterIds = (c: Chapter) => [...lessonsOf(c), ...moreOf(c)].map(l => l.id);

/* ---------- tests the pupil can take now ---------- */
export function examsP(s: string): Exam[] { const y = yearOfP(s); return y ? examsOf(s, y) : []; }
export const minutesFor = (n: number) => Math.max(10, Math.round(n * 1.5 / 5) * 5);

/* ---------- checking an answer (same rules as core.js poseProblem) ---------- */
const numIn = (t: string) => { t = String(t).replace(/[\s\u00a0]/g, "").replace(/[−–]/g, "-").replace(",", "."); return t === "" || !/^-?\d*\.?\d+$/.test(t) ? NaN : +t; };
const gcd = (x: number, y: number): number => y ? gcd(y, x % y) : Math.abs(x);
export const kindOf = (g: Gen) => g.kind || "num";
/* null = not answered (empty or not a number) */
export function judge(g: Gen, a: Answer | undefined): {ok: boolean; shown: string} | null {
  if (!a) return null;
  const k = kindOf(g);
  if (k === "choice") return a.j == null ? null : {ok: a.j === g.ans, shown: String(L((g.opts || [])[a.j]))};
  if (k === "text") {
    const nz = (t: unknown) => String(t).toLowerCase().replace(/[.!?,;:”"'’]/g, "").replace(/\s+/g, " ").trim(), v = nz(a.a || "");
    if (!v) return null;
    const acc = [...([] as unknown[]).concat(g.ans), ...(g.show ? [g.show] : []), ...(g.full || [])].map(nz);
    const near = (x: string, y: string) => { if (Math.abs(x.length - y.length) > 1) return false; let i = 0, j = 0, e = 0;
      while (i < x.length && j < y.length) { if (x[i] === y[j]) { i++; j++; continue; } if (++e > 1) return false; if (x.length > y.length) i++; else if (y.length > x.length) j++; else { i++; j++; } }
      return e + (x.length - i) + (y.length - j) <= 1; };
    return {ok: acc.includes(v) || (!g.exact && v.length > 4 && acc.some(x => near(x, v))), shown: (a.a || "").trim()};
  }
  const v = numIn(a.a || ""), d = k === "num" ? 0 : numIn(a.d || "");
  if (isNaN(v) || (k !== "num" && isNaN(d)) || (k === "frac" && !d)) return null;
  const ans = g.ans as any;
  if (k === "frac") return {ok: v * ans[1] === ans[0] * d && (!g.simplest || gcd(v, d) === 1), shown: v + "/" + d};
  if (k === "pair") return {ok: g.check ? g.check(v, d) : v === ans[0] && d === ans[1], shown: `${v}${g.sep || " "}${g.sep === ":" ? String(d).padStart(2, "0") : d}`};
  return {ok: Math.abs(v - ans) < 1e-6, shown: (a.a || "").trim()};
}
export const rightText = (g: Gen) => String(answerText(g));
export {today};
