/* Shared parts of the Horisont exam and level-test screens: the whiteboard for one question, the answer box,
   the focused top bar (it replaces the Horisont bar while a test runs), and a few extra line icons. */
import {useEffect, useRef, type ReactNode} from "react";
import {WB, L, S} from "../../../legacy/core.js";
import {kindOf, type Answer, type Gen} from "./data";

/* extra line icons in the same style as ../icons.tsx (24 px grid, 1.8 px stroke) */
const P: Record<string, string> = {
  flag: "M5.5 21V4M5.5 4.5h11l-2.5 4 2.5 4h-11",
  clock: "M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4.5l3 1.5M9.5 2.5h5M12 2.5V5",
  x: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 9l6 6M15 9l-6 6",
  doc: "M6 3h8l4 4v14H6zM14 3v4h4M9 14l2 2 4-4",
  left: "M19 12H5M11 6l-6 6 6 6",
  right: "M5 12h14M13 6l6 6-6 6",
  spark: "M12 3c.6 4.4 2.6 6.4 7 7-4.4.6-6.4 2.6-7 7-.6-4.4-2.6-6.4-7-7 4.4-.6 6.4-2.6 7-7zM19 16.5c.2 1.4.8 2 2.2 2.2-1.4.2-2 .8-2.2 2.2-.2-1.4-.8-2-2.2-2.2 1.4-.2 2-.8 2.2-2.2z",
  target: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 12.5a.5.5 0 1 0 0-1",
  check: "M5 12.5l4.5 4.5L19 7.5",
  play: "M8 5.5v13l10.5-6.5z",
  compass: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2 5-5 2 2-5z",
  bars: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  repeat: "M4 11V9a3 3 0 0 1 3-3h12l-3-3M20 13v2a3 3 0 0 1-3 3H5l3 3",
  book: "M2.5 5.5c3-1.5 6.5-1.5 9.5.5v14c-3-2-6.5-2-9.5-.5zM21.5 5.5c-3-1.5-6.5-1.5-9.5.5v14c3-2 6.5-2 9.5-.5z",
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  chevD: "M6 9l6 6 6-6",
  trophy: "M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8.5 20.5h7M9.5 17h5v3.5h-5z",
};
export function Ix({n, s = 18, className}: {n: string; s?: number; className?: string}) {
  const fill = n === "play";
  return <svg className={"hzi" + (className ? " " + className : "")} width={s} height={s} viewBox="0 0 24 24" aria-hidden="true"
    fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth={fill ? 1.2 : 1.8} strokeLinecap="round" strokeLinejoin="round"><path d={P[n] || ""} /></svg>;
}

/* the board for one question; `extra` (the solution) is drawn after it */
export function Board({q, extra, label}: {q: unknown[]; extra?: unknown[]; label?: string}) {
  const ref = useRef<HTMLDivElement>(null), wb = useRef<any>(null);
  useEffect(() => {
    if (!ref.current) return;
    if (!wb.current) wb.current = new WB(ref.current);
    wb.current.cancel(); wb.current.run(extra ? [...q, ...extra] : q, true);
  }, [q, extra]);
  useEffect(() => () => { if (wb.current) wb.current.cancel(); }, []);
  return <div className="stage pxstage" ref={ref} role="img" aria-label={label || "Fråga"} />;
}

/* the answer: four options in a grid, or boxes to write in, depending on the question */
export function AnswerBox({g, a, set, onEnter, locked}: {g: Gen; a: Answer | undefined; set: (a: Answer) => void; onEnter?: () => void; locked?: boolean}) {
  const k = kindOf(g), v = a || {};
  const key = (e: React.KeyboardEvent) => { if (e.key === "Enter" && onEnter) { e.preventDefault(); onEnter(); } };
  const inp = (f: "a" | "d", lab: string, cls = "") => <input className={"pxin " + cls} type="text" aria-label={lab} disabled={locked}
    inputMode={k === "text" ? "text" : g.dec ? "decimal" : "numeric"} autoComplete="off" spellCheck={false} autoCapitalize="off"
    value={v[f] || ""} onChange={e => set({...v, [f]: e.target.value})} onKeyDown={key} />;
  const sign = g.signed && <button type="button" className="pxsgn" aria-label="Byt tecken" disabled={locked}
    onClick={() => { const t = v.a || ""; set({...v, a: /^\s*[-−]/.test(t) ? t.replace(/^\s*[-−]/, "") : "-" + t}); }}>±</button>;
  if (k === "choice") return <div className="pxopts" role="radiogroup" aria-label="Svarsalternativ">
    {(g.opts || []).map((o, j) => <button key={j} type="button" role="radio" aria-checked={v.j === j} disabled={locked}
      className={"pxopt" + (v.j === j ? " on" : "")} onClick={() => set({j})}>
      <span className="pxl">{"ABCDEF"[j]}</span><span className="pxot">{String(L(o))}</span><span className="pxrad" /></button>)}</div>;
  if (k === "frac") return <div className="pxwrite"><span className="pxfrac">{inp("a", "Täljare")}<i />{inp("d", "Nämnare")}</span>{sign}</div>;
  if (k === "pair") return <div className="pxwrite pxpair">
    {g.labels && <label>{String(L(g.labels[0]))}</label>}{inp("a", g.labels ? String(L(g.labels[0])) : "Första")}
    <b>{g.sep || ""}</b>{g.labels && <label>{String(L(g.labels[1]))}</label>}{inp("d", g.labels ? String(L(g.labels[1])) : "Andra")}{sign}</div>;
  return <div className="pxwrite"><span className="pxlab">Ditt svar</span>{inp("a", "Ditt svar", k === "text" ? "wide" : "")}{sign}</div>;
}

/* the Horisont mark (as in ../icons.tsx, with its own gradient id: the menu bar's copy is hidden while a test runs) */
function Logo({s = 30}: {s?: number}) {
  return <svg width={s} height={s} viewBox="0 0 32 32" aria-hidden="true" className="hzlogo">
    <defs><linearGradient id="pxlg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7cc6ff" /><stop offset=".55" stopColor="#5b7cfa" /><stop offset="1" stopColor="#9b7cf6" /></linearGradient></defs>
    <path d="M16 2.5c.9 6.2 3.3 8.6 9.5 9.5-6.2.9-8.6 3.3-9.5 9.5-.9-6.2-3.3-8.6-9.5-9.5 6.2-.9 8.6-3.3 9.5-9.5z" fill="url(#pxlg)" />
    <path d="M4 22.5c3.5 4.2 20.5 4.2 24 0" fill="none" stroke="#6fd3c1" strokeWidth="2" strokeLinecap="round" />
    <circle cx="25.5" cy="5.5" r="1.6" fill="#ffc46b" /></svg>;
}

/* the top bar while a test runs: logo, what the test is, something in the middle, actions on the right */
export function FocusBar({title, tag, mid, right}: {title: string; tag?: string; mid?: ReactNode; right?: ReactNode}) {
  useEffect(() => { document.body.classList.add("hzfocus"); return () => document.body.classList.remove("hzfocus"); }, []);
  const name = String(S.name || "?");
  return <header className="pxbar">
    <span className="pxbrand"><Logo /><b>Horisont</b></span>
    <span className="pxtitle"><b>{title}</b>{tag && <span className="pxtag">{tag}</span>}</span>
    <span className="pxmid">{mid}</span>
    <span className="pxright">{right}<span className="pxme" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span></span>
  </header>;
}
