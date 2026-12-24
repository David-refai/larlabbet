/* What lies on the island of a grade: its subjects as terraces, their chapters as parts of the road, every lesson and chapter test as a station, and the tests for the whole year on top.
   It is all read from the course registry, so a new lesson or chapter turns up by itself; here is only what each chapter looks like. */
import {L, S, LESSONS, lesson, toast, isDone, memState} from "../../../legacy/core.js";
import {chapters, lessonsOf, examsOf, examOpen, examLeft, register, chapterOf, type Exam, type Lesson} from "../../../content/courses";
import type {Terrace} from "./plan";

/* the grades that have an island of their own. More follow, one at a time */
export const ISLES = [7];
export type Stop = {key: string; kind: "lesson" | "exam"; n: number; title: string; note: string; color: string; done: boolean; stars: number; pct: number; locked: boolean; subject: string; open: () => void};
export type Sub = {id: string; name: string; short: string; icon: string; ground: string; keys: string[]; done: number; total: number; chaps: {id: string; title: string; color: string; no: number; done: number; total: number; first: string}[]};
export type Course = {subs: Sub[]; terraces: Terrace[]; stops: Record<string, Stop>; order: string[]; goals: string[]; done: number; total: number};

const SUBS = [{id: "math", name: "Matematik", short: "Matte", icon: "shapes", ground: "grass"}, {id: "swedish", name: "Svenska", short: "Svenska", icon: "book", ground: "grass2"}, {id: "fys", name: "Fysik", short: "Fysik", icon: "atom", ground: "grass3"}];
const COLORS = ["blue", "lilac", "orange", "mint", "red", "pink"];
/* the big things that stand beside a chapter's rows, first row first, and the small ones in the grass below them */
const LOOK: Record<string, {color?: string; marks: string[]; small: string[]}> = {
  "m7-tal": {marks: ["abacus", "abacus"], small: ["", "dice"]}, "m7-alg": {marks: ["scale"], small: []}, "m7-geo": {marks: ["shapes"], small: []},
  "m7-samb": {marks: ["percent"], small: []}, "m7-stat": {marks: ["stats"], small: ["dice"]},
  "swedish7-all": {color: "pink", marks: ["", "book", "tent", "stage", "goal"], small: ["", "goal", "bun"]},
  "fys7-materia": {color: "mint", marks: ["", "atom"], small: []}, "fys7-varme": {color: "red", marks: ["thermo"], small: []},
  "fys7-kraft": {color: "blue", marks: ["lever", "pend"], small: []}, "fys7-tryck": {color: "lilac", marks: ["balloon", "tank"], small: []},
};
type Prog = {stars?: number; known?: boolean; at?: number};
const P = (id: string): Prog => S.lessons[id] || {};
const LOCKED = "Gör klart lektionerna i kapitlet först. En förälder kan låsa upp provet på föräldrasidan.";

export function course(grade: number): Course {
  const stops: Course["stops"] = {}, subs: Sub[] = [], terraces: Terrace[] = [], goals: string[] = [];
  const exam = (e: Exam, color: string, subject: string, title: string) => { const open = examOpen(e), r = S.exams && S.exams[e.id], left = examLeft(e);
    stops[e.id] = {key: e.id, kind: "exam", n: 0, title, note: r ? `Bäst ${r.best} %` : open ? "Redo!" : `${left} kvar`, color, done: !!r, stars: 0, pct: 0, locked: !open, subject,
      open: () => { if (!open) { toast(LOCKED); return; } register(e); lesson(e.id); }}; };
  SUBS.forEach(s => {
    const cs = chapters(s.id, grade).filter(c => lessonsOf(c).length), exs = examsOf(s.id, grade); if (!cs.length) return;
    let n = 0; const sub: Sub = {...s, keys: [], done: 0, total: 0, chaps: []}, ter: Terrace = {id: s.id, ground: s.ground, chaps: []};
    cs.forEach((c, ci) => {
      const look = LOOK[c.id] || {marks: [], small: []}, color = look.color || COLORS[ci % COLORS.length], auto = c.id.endsWith("-all"), ls = lessonsOf(c) as Lesson[];
      ls.forEach(l => { const p = P(l.id), done = isDone(l.id), m = memState(l.id);
        stops[l.id] = {key: l.id, kind: "lesson", n: ++n, title: String(L(l.title)), note: done && (m === "due" || m === "fading") ? "Repetera" : "", color, done, stars: done ? p.stars || (p.known ? 3 : 0) : 0, pct: !done && p.at ? Math.min(99, Math.round(100 * p.at / Math.max(1, l.steps.length))) : 0, locked: false, subject: s.id, open: () => lesson(l.id, p.at && !done ? Math.min(p.at, l.steps.length - 1) : 0)}; });
      const ex = exs.find(e => e.kind === "chapter" && (e.id === "prov-" + c.id || e.id === c.exam)), keys = ls.map(l => l.id); if (ex) { exam(ex, color, s.id, auto ? "Årsprov" : "Kapitelprov"); keys.push(ex.id); }
      const d = ls.filter(l => isDone(l.id)).length; sub.done += d; sub.total += ls.length; sub.keys.push(...keys);
      sub.chaps.push({id: c.id, title: auto ? "" : c.title, color, no: ci + 1, done: d, total: ls.length, first: keys[0]});
      ter.chaps.push({id: c.id, title: auto ? "" : c.title, marks: look.marks, small: look.small, stops: keys});
    });
    const all = exs.find(e => e.kind === "subject"); if (all) { exam(all, "yellow", s.id, `Ämnesprov ${s.short}`); goals.push(all.id); }
    subs.push(sub); terraces.push(ter);
  });
  return {subs, terraces, stops, goals, order: [...subs.flatMap(s => s.keys), ...goals], done: subs.reduce((a, s) => a + s.done, 0), total: subs.reduce((a, s) => a + s.total, 0)};
}
/* the lesson to do next in a subject: the first one left after the last one opened there, else the first one left; when all are done the first test that is open */
export function nextIn(c: Course, sub: Sub, last?: string): string | undefined {
  const ks = sub.keys, left = (k: string) => { const s = c.stops[k]; return s.kind === "lesson" && !s.done; }, i = last ? ks.indexOf(last) : -1;
  if (i >= 0) { if (left(ks[i])) return ks[i]; const n = ks.slice(i).find(left); if (n) return n; }
  return ks.find(left) || ks.find(k => c.stops[k].kind === "exam" && !c.stops[k].done);
}
/* where the figure stands: in the subject the pupil was last in */
export function standing(c: Course): string | undefined {
  const last = S.hzLast && LESSONS.some((l: Lesson) => l.id === S.hzLast) ? String(S.hzLast) : "", ch = last ? chapterOf(last) : undefined;
  const mine = c.subs.find(s => s.keys.includes(last) || !!ch && s.id === ch.subject);
  for (const s of mine ? [mine, ...c.subs] : c.subs) { const k = nextIn(c, s, s === mine ? last : undefined); if (k) return k; }
  return c.goals[0] || c.order[c.order.length - 1];
}
