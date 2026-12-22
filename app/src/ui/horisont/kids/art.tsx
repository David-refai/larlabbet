/* Drawings for the playful Horisont look (grades 2-6): soft 3D-style pictures made in SVG, so they stay sharp on any screen
   and cost no download. Clouds, hot-air balloons, the subject pictures, the island tiles of the lesson path, medals and a trophy. */
import {useId} from "react";

/* a unique id prefix per drawing, so gradients of two drawings on one page never clash */
const useP = () => "k" + useId().replace(/[^a-zA-Z0-9]/g, "");

export function Cloud({w = 180, className}: {w?: number; className?: string}) {
  const p = useP();
  return <svg className={className} width={w} height={w * 0.56} viewBox="0 0 180 100" aria-hidden="true">
    <defs>
      <radialGradient id={p + "c"} cx=".45" cy=".3" r=".8"><stop offset="0" stopColor="#fff" /><stop offset=".6" stopColor="#fdf8f6" /><stop offset="1" stopColor="#efe4e4" /></radialGradient>
      <filter id={p + "s"} x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#9a8fb8" floodOpacity=".18" /></filter>
    </defs>
    <g filter={`url(#${p}s)`} fill={`url(#${p}c)`}>
      <circle cx="58" cy="58" r="30" /><circle cx="92" cy="44" r="36" /><circle cx="128" cy="60" r="26" />
      <rect x="30" y="58" width="124" height="30" rx="15" />
    </g>
  </svg>;
}

export function Balloon({w = 64, hue = "peach", className}: {w?: number; hue?: "peach" | "sky"; className?: string}) {
  const p = useP(), a = hue === "peach" ? ["#ffd9c2", "#f6a98a"] : ["#d9ecff", "#9fc6ee"], b = hue === "peach" ? "#fff4ea" : "#f2f8ff";
  return <svg className={className} width={w} height={w * 1.45} viewBox="0 0 64 93" aria-hidden="true">
    <defs>
      <radialGradient id={p + "g"} cx=".35" cy=".3" r=".8"><stop offset="0" stopColor={b} /><stop offset=".55" stopColor={a[0]} /><stop offset="1" stopColor={a[1]} /></radialGradient>
      <clipPath id={p + "k"}><path d="M32 2C15 2 4 15 4 30c0 16 14 27 22 38h12c8-11 22-22 22-38C60 15 49 2 32 2z" /></clipPath>
    </defs>
    <path d="M32 2C15 2 4 15 4 30c0 16 14 27 22 38h12c8-11 22-22 22-38C60 15 49 2 32 2z" fill={`url(#${p}g)`} />
    <g clipPath={`url(#${p}k)`} fill={b} opacity=".75"><path d="M24 0c-6 20-6 50 2 70h5C24 50 24 20 30 0z" /><path d="M40 0c6 20 6 50-2 70h-5c7-20 7-50 1-70z" /></g>
    <path d="M27 68l2 12M37 68l-2 12" stroke="#b08a6a" strokeWidth="1.2" />
    <rect x="26" y="79" width="12" height="10" rx="2.5" fill="#c9915f" /><rect x="26" y="79" width="12" height="3" rx="1.5" fill="#a87447" />
  </svg>;
}

export function Sparkle({s = 18, c = "#ffc94a", className}: {s?: number; c?: string; className?: string}) {
  return <svg className={className} width={s} height={s} viewBox="0 0 20 20" aria-hidden="true"><path d="M10 0c.8 5.6 3.4 8.2 10 10-6.6 1.8-9.2 4.4-10 10-.8-5.6-3.4-8.2-10-10 6.6-1.8 9.2-4.4 10-10z" fill={c} /></svg>;
}

/* a star, filled or empty (stars earned in a lesson) */
export function Star({s = 26, on = true}: {s?: number; on?: boolean}) {
  const p = useP();
  return <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true" className={"kstar" + (on ? "" : " off")}>
    <defs><linearGradient id={p} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={on ? "#ffe27a" : "#eef1f7"} /><stop offset="1" stopColor={on ? "#f5a623" : "#d5dbe7"} /></linearGradient></defs>
    <path d="M12 2.2l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.1l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9z" fill={`url(#${p})`} stroke={on ? "#e2931a" : "#c6cdda"} strokeWidth="1" strokeLinejoin="round" />
    {on && <path d="M9 7.5l1.6-3" stroke="#fff6cf" strokeWidth="1.6" strokeLinecap="round" opacity=".9" />}
  </svg>;
}

/* ---------- one isometric cube, used for the maths blocks ---------- */
function Cube({x, y, s, top, left, right, n, ink}: {x: number; y: number; s: number; top: string; left: string; right: string; n: string; ink: string}) {
  const a = s * 0.866, b = s * 0.5;
  return <g strokeLinejoin="round" strokeWidth="3">
    <path d={`M${x} ${y - b}L${x + a} ${y}L${x} ${y + b}L${x - a} ${y}z`} fill={top} stroke={top} />
    <path d={`M${x - a} ${y}L${x} ${y + b}L${x} ${y + b + s}L${x - a} ${y + s}z`} fill={left} stroke={left} />
    <path d={`M${x} ${y + b}L${x + a} ${y}L${x + a} ${y + s}L${x} ${y + b + s}z`} fill={right} stroke={right} />
    <text transform={`matrix(.866 .5 0 1 ${x - a} ${y})`} x={s / 2} y={s * 0.78} textAnchor="middle" fontSize={s * 0.72} fontWeight="800" fill={ink} fontFamily="Nunito,Inter,system-ui,sans-serif">{n}</text>
  </g>;
}

/* ---------- the subject pictures ---------- */
export function SubjArt({id, s = 108}: {id: string; s?: number}) {
  const p = useP();
  const svg = (body: React.ReactNode, defs?: React.ReactNode) =>
    <svg className="ksubart" width={s} height={s * 0.8} viewBox="0 0 130 104" aria-hidden="true"><defs>{defs}
      <filter id={p + "sh"} x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#3b2c6b" floodOpacity=".16" /></filter></defs>
      <g filter={`url(#${p}sh)`}>{body}</g></svg>;
  if (id === "math") return svg(<>
    <g transform="rotate(-24 104 50)"><rect x="96" y="6" width="14" height="80" rx="3" fill="#ffcf5c" /><rect x="96" y="6" width="4" height="80" rx="2" fill="#ffe399" />
      {[14, 24, 34, 44, 54, 64, 74].map((y, i) => <path key={y} d={`M110 ${y}h${i % 2 ? -4 : -7}`} stroke="#b9862a" strokeWidth="1.6" strokeLinecap="round" />)}</g>
    <Cube x={56} y={20} s={30} top="#ff8f8f" left="#f25f5f" right="#d84444" n="1" ink="#fff" />
    <Cube x={36} y={56} s={30} top="#ffd36b" left="#f7b733" right="#dd9a1d" n="2" ink="#fff" />
    <Cube x={78} y={58} s={30} top="#7fe0b4" left="#3fc28a" right="#2ba374" n="3" ink="#fff" />
    <text x="12" y="30" fontSize="22" fontWeight="900" fill="#ff7a7a" fontFamily="Nunito,Inter,sans-serif">+</text>
  </>);
  if (id === "swedish") return svg(<>
    <path d="M10 78c18-8 36-8 54 2V30c-18-10-36-10-54-2z" fill={`url(#${p}l)`} />
    <path d="M118 78c-18-8-36-8-54 2V30c18-10 36-10 54-2z" fill={`url(#${p}r)`} />
    <path d="M6 82c20-8 38-8 58 2 20-10 38-10 58-2v6c-20-8-38-8-58 2-20-10-38-10-58-2z" fill="#8d6be8" />
    <path d="M64 30v54" stroke="#d9cdf7" strokeWidth="2" />
    <text x="37" y="62" textAnchor="middle" fontSize="30" fontWeight="900" fill="#6c8cf5" fontFamily="Nunito,Inter,sans-serif">A</text>
    <text x="91" y="64" textAnchor="middle" fontSize="30" fontWeight="900" fill="#f39a3d" fontFamily="Nunito,Inter,sans-serif">Ö</text>
    <circle cx="91" cy="18" r="3" fill="#ff7a7a" /><circle cx="100" cy="14" r="2.4" fill="#ffc94a" />
  </>, <>
    <linearGradient id={p + "l"} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f6f1ff" /><stop offset="1" stopColor="#ffffff" /></linearGradient>
    <linearGradient id={p + "r"} x1="1" y1="0" x2="0" y2="0"><stop offset="0" stopColor="#f3edff" /><stop offset="1" stopColor="#ffffff" /></linearGradient></>);
  if (id === "no") return svg(<>
    <ellipse cx="88" cy="36" rx="26" ry="9" fill="none" stroke="#7aa7ff" strokeWidth="2.4" transform="rotate(30 88 36)" />
    <ellipse cx="88" cy="36" rx="26" ry="9" fill="none" stroke="#a98bff" strokeWidth="2.4" transform="rotate(-30 88 36)" />
    <circle cx="88" cy="36" r="5" fill="#ff8fb1" />
    <path d="M42 10h22M47 10v26L24 80a8 8 0 0 0 7 12h44a8 8 0 0 0 7-12L59 36V10" fill="#ffffff" fillOpacity=".7" stroke="#c9d6f2" strokeWidth="3" strokeLinejoin="round" />
    <path d="M33 62h40l9 18a8 8 0 0 1-7 12H31a8 8 0 0 1-7-12z" fill={`url(#${p}f)`} />
    <circle cx="44" cy="74" r="4" fill="#fff" opacity=".6" /><circle cx="58" cy="68" r="2.6" fill="#fff" opacity=".6" /><circle cx="52" cy="52" r="3" fill="#ff9fd0" /><circle cx="60" cy="42" r="2.2" fill="#b39bff" />
    <path d="M34 66c10 3 28 3 38 0" stroke="#fff" strokeOpacity=".45" strokeWidth="2" fill="none" />
  </>, <linearGradient id={p + "f"} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff9fd0" /><stop offset=".5" stopColor="#b48cff" /><stop offset="1" stopColor="#6f8dff" /></linearGradient>);
  /* English: two speech bubbles */
  return svg(<>
    <path d="M14 18h64a12 12 0 0 1 12 12v24a12 12 0 0 1-12 12H40l-14 12v-12H14A12 12 0 0 1 2 54V30a12 12 0 0 1 12-12z" fill={`url(#${p}b)`} />
    <text x="46" y="51" textAnchor="middle" fontSize="22" fontWeight="900" fill="#fff" fontFamily="Nunito,Inter,sans-serif">Hi!</text>
    <path d="M60 52h52a12 12 0 0 1 12 12v14a12 12 0 0 1-12 12h-4v10l-12-10H60a12 12 0 0 1-12-12V64a12 12 0 0 1 12-12z" fill="#fff" stroke="#ffd36b" strokeWidth="3" />
    <text x="86" y="78" textAnchor="middle" fontSize="18" fontWeight="900" fill="#f39a3d" fontFamily="Nunito,Inter,sans-serif">ABC</text>
  </>, <linearGradient id={p + "b"} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7fc4ff" /><stop offset="1" stopColor="#5b7cfa" /></linearGradient>);
}

/* ---------- an island tile of the lesson path ---------- */
const TILE: Record<string, [string, string, string, string]> = {
  /* top light, top dark, left side, right side */
  done: ["#9ff0c4", "#5fd49a", "#3eb97e", "#2f9e69"],
  now: ["#9fc8ff", "#5a8ef5", "#3f72de", "#2f5cc4"],
  todo: ["#ffffff", "#eef2fa", "#dfe5f1", "#cfd7e7"],
  exam: ["#fff3cf", "#ffe08a", "#f2c45a", "#dcaa3e"],
};
export function Tile({kind = "todo", w = 132}: {kind?: keyof typeof TILE; w?: number}) {
  const p = useP(), [t1, t2, l, r] = TILE[kind], a = 60, b = 30, t = 16, cx = 66, cy = 34;
  return <svg className="ktile" width={w} height={w * 0.68} viewBox="0 0 132 90" aria-hidden="true">
    <defs><linearGradient id={p} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={t1} /><stop offset="1" stopColor={t2} /></linearGradient>
      <filter id={p + "s"} x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#2b3a6b" floodOpacity=".18" /></filter></defs>
    <g filter={`url(#${p}s)`} strokeLinejoin="round" strokeWidth="10">
      <path d={`M${cx - a} ${cy}L${cx} ${cy + b}L${cx} ${cy + b + t}L${cx - a} ${cy + t}z`} fill={l} stroke={l} />
      <path d={`M${cx} ${cy + b}L${cx + a} ${cy}L${cx + a} ${cy + t}L${cx} ${cy + b + t}z`} fill={r} stroke={r} />
      <path d={`M${cx} ${cy - b}L${cx + a} ${cy}L${cx} ${cy + b}L${cx - a} ${cy}z`} fill={`url(#${p})`} stroke={t1} />
    </g>
    <path d={`M${cx - 40} ${cy - 4}L${cx} ${cy - 24}`} stroke="#fff" strokeOpacity=".7" strokeWidth="4" strokeLinecap="round" />
  </svg>;
}

export function Check({s = 34}: {s?: number}) {
  return <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true" className="kcheck"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export function Lock({s = 40}: {s?: number}) {
  const p = useP();
  return <svg width={s} height={s} viewBox="0 0 40 40" aria-hidden="true" className="klock">
    <defs><linearGradient id={p} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd86b" /><stop offset="1" stopColor="#f0a828" /></linearGradient></defs>
    <path d="M12 18v-5a8 8 0 0 1 16 0v5" fill="none" stroke="#c9cfdb" strokeWidth="4.5" strokeLinecap="round" />
    <rect x="7" y="17" width="26" height="20" rx="6" fill={`url(#${p})`} /><circle cx="20" cy="26" r="3" fill="#9a6412" /><rect x="18.8" y="27" width="2.4" height="5" rx="1.2" fill="#9a6412" />
  </svg>;
}

export function Trophy({s = 64}: {s?: number}) {
  const p = useP();
  return <svg width={s} height={s} viewBox="0 0 64 64" aria-hidden="true" className="ktrophy">
    <defs><linearGradient id={p} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe58a" /><stop offset=".5" stopColor="#ffc93c" /><stop offset="1" stopColor="#e39a12" /></linearGradient></defs>
    <path d="M18 10h28v14a14 14 0 0 1-28 0z" fill={`url(#${p})`} />
    <path d="M18 14H9a8 8 0 0 0 10 12M46 14h9a8 8 0 0 1-10 12" fill="none" stroke="#f0b12b" strokeWidth="4" strokeLinecap="round" />
    <rect x="28" y="36" width="8" height="10" fill="#e9a91d" /><rect x="20" y="46" width="24" height="10" rx="3" fill="#a8693a" /><rect x="24" y="49" width="16" height="4" rx="1.5" fill="#ffd36b" />
    <path d="M32 15l2 4.2 4.6.6-3.3 3.2.8 4.6L32 25.4l-4.1 2.2.8-4.6-3.3-3.2 4.6-.6z" fill="#fff6cf" />
    <path d="M22 14c0 6 1 10 4 13" stroke="#fff" strokeOpacity=".6" strokeWidth="2.5" strokeLinecap="round" fill="none" />
  </svg>;
}

/* a medal for the chapter rewards; dim until it is earned */
export function Medal({kind, on, s = 54}: {kind: "bronze" | "silver" | "gold"; on: boolean; s?: number}) {
  const p = useP(), c = {bronze: ["#ffd2a8", "#e08a4a"], silver: ["#f4f7fb", "#a9b6c9"], gold: ["#ffe58a", "#f0a820"]}[kind];
  return <svg width={s} height={s} viewBox="0 0 54 54" aria-hidden="true" className={"kmedal" + (on ? "" : " off")}>
    <defs><radialGradient id={p} cx=".35" cy=".3" r=".8"><stop offset="0" stopColor={c[0]} /><stop offset="1" stopColor={c[1]} /></radialGradient></defs>
    <path d="M17 30l-6 20 8-4 5 6 4-18zM37 30l6 20-8-4-5 6-4-18z" fill={kind === "gold" ? "#5b7cfa" : kind === "silver" ? "#e86a6a" : "#3fc28a"} />
    <circle cx="27" cy="23" r="17" fill={`url(#${p})`} stroke="#fff" strokeWidth="2.5" />
    <path d="M27 13l3 6.2 6.8.9-5 4.7 1.3 6.8L27 28.4l-6.1 3.2 1.3-6.8-5-4.7 6.8-.9z" fill="#fff" fillOpacity=".85" />
  </svg>;
}

/* ---------- pictures for Övningar & Prov ---------- */
export function Target({s = 76}: {s?: number}) {
  return <svg width={s} height={s} viewBox="0 0 76 76" aria-hidden="true" className="kart">
    <path d="M22 70l8-22M54 70l-8-22" stroke="#b98a5c" strokeWidth="4" strokeLinecap="round" />
    <circle cx="38" cy="34" r="28" fill="#ff6b6b" /><circle cx="38" cy="34" r="21" fill="#fff" /><circle cx="38" cy="34" r="14" fill="#ff6b6b" /><circle cx="38" cy="34" r="7" fill="#fff" />
    <path d="M38 34L68 10" stroke="#5b7cfa" strokeWidth="3.4" strokeLinecap="round" /><path d="M62 8l8-2-2 8-5 1z" fill="#5b7cfa" /><path d="M66 8l-8 8M70 11l-8 7" stroke="#8fb0ff" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M18 22a24 24 0 0 1 10-10" stroke="#fff" strokeOpacity=".6" strokeWidth="3" strokeLinecap="round" fill="none" />
  </svg>;
}
export function Bulb({s = 76}: {s?: number}) {
  const p = useP();
  return <svg width={s} height={s} viewBox="0 0 76 76" aria-hidden="true" className="kart">
    <defs><radialGradient id={p} cx=".4" cy=".35" r=".7"><stop offset="0" stopColor="#fffbe0" /><stop offset=".6" stopColor="#ffe066" /><stop offset="1" stopColor="#ffb92e" /></radialGradient></defs>
    {[[38, 2, 38, 9], [10, 14, 15, 19], [66, 14, 61, 19], [3, 38, 10, 38], [73, 38, 66, 38]].map(([a, b, c, d], i) => <path key={i} d={`M${a} ${b}L${c} ${d}`} stroke="#ffc94a" strokeWidth="3.4" strokeLinecap="round" />)}
    <path d="M38 14a20 20 0 0 0-12 36c2 2 3 5 3 8h18c0-3 1-6 3-8a20 20 0 0 0-12-36z" fill={`url(#${p})`} />
    <rect x="29" y="58" width="18" height="6" rx="2" fill="#b8c2d6" /><rect x="30" y="64" width="16" height="5" rx="2" fill="#9aa6bd" /><path d="M34 70h8" stroke="#7d899f" strokeWidth="3" strokeLinecap="round" />
    <path d="M30 26a12 12 0 0 1 6-5" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
  </svg>;
}
export function Watch({s = 76}: {s?: number}) {
  const p = useP();
  return <svg width={s} height={s} viewBox="0 0 76 76" aria-hidden="true" className="kart">
    <defs><linearGradient id={p} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffd36b" /><stop offset="1" stopColor="#f39a3d" /></linearGradient></defs>
    <rect x="32" y="4" width="12" height="8" rx="3" fill="#f39a3d" /><path d="M60 16l5 5" stroke="#f39a3d" strokeWidth="5" strokeLinecap="round" />
    <circle cx="38" cy="42" r="30" fill={`url(#${p})`} /><circle cx="38" cy="42" r="23" fill="#fff" />
    <path d="M38 42V24A18 18 0 0 1 53 32z" fill="#ff8f8f" opacity=".85" />
    {[0, 1, 2, 3].map(i => <path key={i} d="M38 21v4" stroke="#9aa6bd" strokeWidth="2.4" strokeLinecap="round" transform={`rotate(${i * 90} 38 42)`} />)}
    <path d="M38 42l9-9" stroke="#2c3550" strokeWidth="3" strokeLinecap="round" /><circle cx="38" cy="42" r="3" fill="#2c3550" />
  </svg>;
}
export function Pad({s = 76}: {s?: number}) {
  return <svg width={s} height={s} viewBox="0 0 76 76" aria-hidden="true" className="kart">
    <rect x="12" y="10" width="44" height="58" rx="6" fill="#fff" stroke="#d6dcea" strokeWidth="2" />
    {[18, 26, 34, 42].map(x => <circle key={x} cx={x + 2} cy="10" r="3" fill="none" stroke="#9aa6bd" strokeWidth="2" />)}
    {[24, 33, 42, 51].map((y, i) => <path key={y} d={`M20 ${y}h${i === 3 ? 16 : 28}`} stroke="#c8d0e2" strokeWidth="3" strokeLinecap="round" />)}
    <g transform="rotate(38 56 46)"><rect x="50" y="18" width="10" height="46" rx="2" fill="#ffc94a" /><rect x="50" y="18" width="10" height="7" rx="2" fill="#ff8f8f" /><path d="M50 64l5 9 5-9z" fill="#f4d7b0" /><path d="M53.6 70.5l1.4 2.5 1.4-2.5z" fill="#2c3550" /></g>
  </svg>;
}

/* ---------- a floating island of the lesson path: a thick slab on a rock, with clouds hugging it (220 x 170, slab centre at 110,58) ---------- */
const ISLE: Record<string, [string, string, string, string]> = {
  /* top light, top dark, side, side shade */
  done: ["#e9fbf1", "#bfeed3", "#9edcbb", "#86cfa8"],
  now: ["#eef0ff", "#c3cbff", "#a3adf6", "#8e98ec"],
  todo: ["#ffffff", "#eef1f8", "#dfe3ee", "#cfd5e3"],
  exam: ["#fffaf0", "#f4ecdc", "#e6dcc8", "#d8ccb6"],
};
export function Island({kind = "todo", w = 200}: {kind?: keyof typeof ISLE; w?: number}) {
  const p = useP(), [t1, t2, s1, s2] = ISLE[kind], cx = 110, cy = 58, a = 94, b = 36, t = 20;
  const puff = (x: number, y: number, r: number) => <circle cx={x} cy={y} r={r} fill={`url(#${p}c)`} />;
  return <svg className="kisland" width={w} height={w * 170 / 220} viewBox="0 0 220 170" aria-hidden="true">
    <defs>
      <linearGradient id={p + "t"} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={t1} /><stop offset="1" stopColor={t2} /></linearGradient>
      <linearGradient id={p + "r"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f2d9c4" /><stop offset=".55" stopColor="#dcb596" /><stop offset="1" stopColor="#c39675" /></linearGradient>
      <radialGradient id={p + "c"} cx=".4" cy=".3" r=".75"><stop offset="0" stopColor="#fff" /><stop offset=".7" stopColor="#fbf5f6" /><stop offset="1" stopColor="#eadfe6" /></radialGradient>
      <filter id={p + "s"} x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#5a4a7a" floodOpacity=".16" /></filter>
    </defs>
    <g filter={`url(#${p}s)`}>
      {/* the rock under the island */}
      <path d={`M${cx - a + 4} ${cy + t + 2}C${cx - 84} ${cy + 52} ${cx - 52} ${cy + 80} ${cx - 16} ${cy + 104}Q${cx} ${cy + 116} ${cx + 14} ${cy + 102}C${cx + 46} ${cy + 80} ${cx + 78} ${cy + 50} ${cx + a - 4} ${cy + t + 2}z`} fill={`url(#${p}r)`} />
      <path d={`M${cx - 76} ${cy + 34}C${cx - 64} ${cy + 56} ${cx - 44} ${cy + 74} ${cx - 22} ${cy + 88}C${cx - 30} ${cy + 64} ${cx - 34} ${cy + 46} ${cx - 30} ${cy + 36}z`} fill="#f8e7d8" opacity=".75" />
      <path d={`M${cx + 20} ${cy + 92}C${cx + 44} ${cy + 74} ${cx + 66} ${cy + 54} ${cx + 76} ${cy + 36}C${cx + 56} ${cy + 46} ${cx + 36} ${cy + 64} ${cx + 20} ${cy + 92}z`} fill="#b48766" opacity=".35" />
      <path d={`M${cx - 4} ${cy + 108}C${cx - 2} ${cy + 90} ${cx + 2} ${cy + 74} ${cx + 8} ${cy + 60}`} stroke="#b08262" strokeOpacity=".35" strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* the slab */}
      <g strokeLinejoin="round" strokeWidth="14">
        <path d={`M${cx - a} ${cy}L${cx} ${cy + b}L${cx} ${cy + b + t}L${cx - a} ${cy + t}z`} fill={s1} stroke={s1} />
        <path d={`M${cx} ${cy + b}L${cx + a} ${cy}L${cx + a} ${cy + t}L${cx} ${cy + b + t}z`} fill={s2} stroke={s2} />
        <path d={`M${cx} ${cy - b}L${cx + a} ${cy}L${cx} ${cy + b}L${cx - a} ${cy}z`} fill={`url(#${p}t)`} stroke={t1} />
      </g>
      <path d={`M${cx - 64} ${cy - 4}L${cx - 4} ${cy - 30}`} stroke="#fff" strokeOpacity=".8" strokeWidth="5" strokeLinecap="round" />
      {/* clouds hugging it */}
      <g>{puff(22, 84, 20)}{puff(44, 96, 17)}{puff(8, 100, 12)}{puff(188, 92, 18)}{puff(206, 104, 13)}{puff(168, 104, 14)}</g>
    </g>
  </svg>;
}

/* the graduation cap Olle wears on the path (drawn, so it sits on any picture of him) */
export function Cap({w = 70}: {w?: number}) {
  return <svg className="kcap" width={w} height={w * 0.7} viewBox="0 0 100 70" aria-hidden="true">
    <path d="M28 30v18c0 6 10 11 22 11s22-5 22-11V30" fill="#2b2f45" />
    <path d="M50 6 96 24 50 42 4 24z" fill="#3a3f5c" /><path d="M50 6 96 24 50 30 4 24z" fill="#4a5070" />
    <path d="M50 24 82 30v20" stroke="#f5b82e" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    <path d="M78 50l4 14 4-14z" fill="#f5b82e" /><circle cx="50" cy="24" r="3.2" fill="#f5b82e" />
  </svg>;
}
