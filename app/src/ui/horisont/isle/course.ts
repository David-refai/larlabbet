/* What lies on the island of a grade: its subjects as terraces, their chapters as parts of the road, every lesson and chapter test as a station, and the tests for the whole year on top.
   It is all read from the course registry, so a new lesson or chapter turns up by itself; here is only what each chapter looks like. */
import {L, S, LESSONS, lesson, toast, isDone, memState} from "../../../legacy/core.js";
import {chapters, lessonsOf, examsOf, examOpen, examLeft, register, chapterOf, type Exam, type Lesson} from "../../../content/courses";
import type {Marks, Terrace} from "./plan";

/* the grades that have an island of their own, and where in the picture of it from outside the figure stands (parts of its width and height) */
export const GATES: Record<number, [number, number]> = {4: [.41, .715], 5: [.475, .685], 6: [.315, .65], 7: [.46, .685], 8: [.42, .7], 9: [.345, .655]};
export type Stop = {key: string; kind: "lesson" | "exam"; n: number; title: string; note: string; color: string; done: boolean; stars: number; pct: number; locked: boolean; subject: string; open: () => void};
export type Sub = {id: string; name: string; short: string; icon: string; of: string[]; keys: string[]; done: number; total: number; chaps: {id: string; title: string; color: string; no: number; done: number; total: number; first: string}[]};
export type Course = {subs: Sub[]; terraces: Terrace[]; stops: Record<string, Stop>; order: string[]; goals: string[]; done: number; total: number};

/* the subjects from the bottom up. In grades 4-6 the pupils call biology and physics NO. Each island has a ground of its own for each terrace (GROUNDS, from the bottom) */
const SUBS = [{id: "math", of: ["math"], name: "Matematik", short: "Matte", icon: "shapes"}, {id: "swedish", of: ["swedish"], name: "Svenska", short: "Svenska", icon: "book"},
  {id: "bio", of: ["bio", "fys", "kemi"], name: "NO", short: "NO", icon: "globe", upTo: 6}, {id: "fys", of: ["fys"], name: "Fysik", short: "Fysik", icon: "atom", from: 7}];
const GROUNDS = ["grass", "grass2", "grass3"];
const COLORS = ["blue", "lilac", "orange", "mint", "red", "pink"];
/* the big things that stand beside a chapter's rows, first row first, and the small ones in the grass below them. On the newer islands: by the number of the lesson in the chapter.
   parts: a year without chapters is cut into parts with a name and a colour each, [how many lessons, name, colour]. also: chapters of a single lesson that share one part of the road, under the name in `title` */
type Look = {color?: string; marks?: Marks; small?: string[]; parts?: [number, string, string][]; title?: string; also?: string[]};
const LOOK: Record<string, Look> = {
  "m7-tal": {marks: ["abacus", "abacus"], small: ["", "dice"]}, "m7-alg": {marks: ["scale"]}, "m7-geo": {marks: ["shapes"]}, "m7-samb": {marks: ["percent"]}, "m7-stat": {marks: ["stats"], small: ["dice"]},
  "swedish7-all": {color: "pink", marks: ["", "book", "tent", "stage", "goal"], small: ["", "goal", "bun"]},
  "fys7-materia": {color: "mint", marks: ["", "atom"]}, "fys7-varme": {color: "red", marks: ["thermo"]}, "fys7-kraft": {color: "blue", marks: ["lever", "pend"]}, "fys7-tryck": {color: "lilac", marks: ["balloon", "tank"]},
  "m8-tal": {marks: {3: "powers"}}, "m8-samb": {marks: {1: "speed", 3: "coins", 4: "graph"}}, "m8-alg": {marks: {3: "dots"}}, "m8-geo": {marks: {1: "pyth", 2: "solids", 3: "similar"}}, "m8-stat": {marks: {1: "boxplot", 2: "treed"}},
  "swedish8-all": {color: "orange", marks: {2: "bus", 4: "mirror", 5: "vet", 7: "phone", 8: "fyr", 11: "talk"}},
  "m9-alg": {marks: {1: "square", 2: "hoop", 4: "cross"}}, "m9-fun": {marks: {3: "growth", 4: "sale"}}, "m9-geo": {marks: {1: "round3", 2: "net", 4: "ladder"}}, "m9-stat": {marks: {1: "lockc", 2: "urn", 3: "lens", 4: "laptop"}},
  "swedish9-all": {color: "blue", marks: {2: "bigclock", 3: "train", 7: "earth", 10: "robot", 11: "post", 12: "podium"}},
  "m4-tal": {marks: {1: "blocks10", 2: "rounding"}}, "m4-rakna": {marks: {3: "eggs"}}, "m4-brak": {marks: {1: "pizza"}}, "m4-mat": {marks: {1: "ruler", 2: "cuckoo", 3: "field"}}, "m4-geo": {marks: {1: "tangram"}}, "m4-stat": {marks: {1: "applebars"}},
  "sv4-ord": {marks: {1: "school", 2: "dog", 4: "camp"}}, "sv4-men": {marks: {2: "seesaw", 3: "snowman"}}, "sv4-sma": {marks: {1: "key", 3: "cake"}},
  "bio4-kropp": {color: "red", marks: {2: "bones", 3: "heart", 5: "bun", 6: "brain"}}, "bio4-natur": {color: "orange", marks: {2: "photosyn", 5: "butterfly", 6: "bins"}}, "fys4-kraft": {color: "blue", title: "Kraft, rymd och ämnen", also: ["fys4-rymd", "kemi4-amnen"], marks: {1: "toycar", 2: "orbit", 3: "ice"}},
  "math5-all": {parts: [[4, "Tal och räknesätt", "blue"], [4, "Bråk och procent", "orange"], [4, "Mått och geometri", "mint"], [4, "Samband och ekvationer", "red"]], marks: {1: "million", 2: "minus", 6: "juice", 8: "battery", 9: "kitchen", 11: "boat", 12: "protractor", 13: "treasure", 15: "wheel", 16: "scale"}},
  "swedish5-all": {color: "yellow", marks: {2: "wolf", 3: "pumpkin", 5: "planet", 6: "storm", 7: "pig", 10: "viking", 11: "podium", 12: "tent"}},
  "math6-all": {parts: [[4, "Tal och räknesätt", "blue"], [4, "Bråk och procent", "red"], [4, "Skala, area och volym", "mint"], [4, "Ekvationer och mönster", "lilac"]], marks: {1: "primes", 2: "ops", 5: "fracbars", 8: "market", 9: "plan6", 11: "bike", 12: "crate", 13: "scale", 16: "arm"}},
  "swedish6-all": {color: "blue", marks: {1: "hammer", 2: "tram", 3: "birdhouse", 6: "pancakes", 7: "idun", 10: "rabbit", 11: "violin", 12: "post"}},
};
/* how many lines a name takes under a station on a phone, where a line has room for about 16 letters */
const rowsIn = (t: string) => t.split(" ").reduce(([n, w], x) => w && w + 1 + x.length > 16 ? [n + 1, x.length] : [n, w ? w + 1 + x.length : x.length], [1, 0])[0];
type Prog = {stars?: number; known?: boolean; at?: number};
const P = (id: string): Prog => S.lessons[id] || {};
const LOCKED = "Gör klart lektionerna i kapitlet först. En förälder kan låsa upp provet på föräldrasidan.";

export function course(grade: number): Course {
  const stops: Course["stops"] = {}, subs: Sub[] = [], terraces: Terrace[] = [], goals: string[] = [];
  const exam = (e: Exam, color: string, subject: string, title: string) => { const open = examOpen(e), r = S.exams && S.exams[e.id], left = examLeft(e);
    stops[e.id] = {key: e.id, kind: "exam", n: 0, title, note: r ? `Bäst ${r.best} %` : open ? "Redo!" : `${left} kvar`, color, done: !!r, stars: 0, pct: 0, locked: !open, subject,
      open: () => { if (!open) { toast(LOCKED); return; } register(e); lesson(e.id); }}; };
  SUBS.filter(s => grade >= (s.from || 0) && grade <= (s.upTo || 9)).forEach(s => {
    /* a year without chapters of its own gets one that ends in -all. In subjects without lessons for the grade that one holds other subjects' lessons, so it only counts where it is known */
    const cs = s.of.flatMap(o => chapters(o, grade)).filter(c => lessonsOf(c).length && (!c.id.endsWith("-all") || LOOK[c.id])), more = cs.flatMap(c => LOOK[c.id]?.also || []), exs = s.of.flatMap(o => examsOf(o, grade)); if (!cs.length) return;
    let n = 0, no = 0; const sub: Sub = {...s, keys: [], done: 0, total: 0, chaps: []}, ter: Terrace = {id: s.id, ground: GROUNDS[subs.length], chaps: []};
    cs.filter(c => !more.includes(c.id)).forEach((c, ci) => {
      const look = LOOK[c.id] || {}, auto = c.id.endsWith("-all"), all = [c, ...cs.filter(x => look.also?.includes(x.id))].flatMap(lessonsOf) as Lesson[], ex = exs.find(e => e.kind === "chapter" && (e.id === "prov-" + c.id || e.id === c.exam));
      const parts = look.parts || [[all.length, look.title || (auto ? "" : c.title), look.color || COLORS[ci % COLORS.length]]] as [number, string, string][];
      parts.forEach(([many, title, color], pi) => {
      const at = parts.slice(0, pi).reduce((a, q) => a + q[0], 0), last = pi === parts.length - 1, ls = all.slice(at, last ? undefined : at + many), id = pi ? `${c.id}#${pi}` : c.id;
      ls.forEach(l => { const p = P(l.id), done = isDone(l.id), m = memState(l.id);
        stops[l.id] = {key: l.id, kind: "lesson", n: ++n, title: String(L(l.title)), note: done && (m === "due" || m === "fading") ? "Repetera" : "", color, done, stars: done ? p.stars || (p.known ? 3 : 0) : 0, pct: !done && p.at ? Math.min(99, Math.round(100 * p.at / Math.max(1, l.steps.length))) : 0, locked: false, subject: s.id, open: () => lesson(l.id, p.at && !done ? Math.min(p.at, l.steps.length - 1) : 0)}; });
      const keys = ls.map(l => l.id); if (ex && last) { exam(ex, color, s.id, auto ? "Årsprov" : "Kapitelprov"); keys.push(ex.id); }
      const d = ls.filter(l => isDone(l.id)).length; sub.done += d; sub.total += ls.length; sub.keys.push(...keys);
      const marks = look.marks || [], here = Array.isArray(marks) || !at ? marks : Object.fromEntries(Object.entries(marks).map(([k, v]) => [+k - at, v]));
      sub.chaps.push({id, title, color, no: ++no, done: d, total: ls.length, first: keys[0]});
      ter.chaps.push({id, title, marks: here, small: look.small || [], stops: keys, long: ls.filter(l => rowsIn(String(L(l.title))) > 2).map(l => l.id)});
      });
    });
    exs.filter(e => e.kind === "subject").forEach(e => { exam(e, "yellow", s.id, `Ämnesprov ${s.short}`); goals.push(e.id); });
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
  const was = S.grade <= 6 ? S.hzkLast : S.hzLast, last = was && LESSONS.some((l: Lesson) => l.id === was) ? String(was) : "", ch = last ? chapterOf(last) : undefined;
  const mine = c.subs.find(s => s.keys.includes(last) || !!ch && s.id === ch.subject);
  for (const s of mine ? [mine, ...c.subs] : c.subs) { const k = nextIn(c, s, s === mine ? last : undefined); if (k) return k; }
  return c.goals[0] || c.order[c.order.length - 1];
}
