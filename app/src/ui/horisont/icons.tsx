/* Line icons for the Horisont look (grades 7-9): 24 px grid, 1.8 px stroke, round ends, drawn in currentColor. */
const P: Record<string, string> = {
  home: "M3 10.5 12 3l9 7.5M5.5 9v11h13V9M10 20v-6h4v6",
  book: "M2.5 5.5c3-1.5 6.5-1.5 9.5.5v14c-3-2-6.5-2-9.5-.5zM21.5 5.5c-3-1.5-6.5-1.5-9.5.5v14c3-2 6.5-2 9.5-.5z",
  trophy: "M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8.5 20.5h7M9.5 17h5v3.5h-5z",
  chat: "M4 5h16v10H9l-5 4zM8 9h8M8 12h5",
  star: "M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z",
  flame: "M12 21c-3.9 0-6.5-2.7-6.5-6.3 0-3.2 2.3-5.4 3.8-7.2.5 1.6 1.3 2.6 2.4 3.1C11.4 7.6 12.6 5 15 3c.3 3 3.5 5.4 3.5 11.2 0 3.9-2.6 6.8-6.5 6.8z",
  play: "M8 5.5v13l10.5-6.5z",
  check: "M5 12.5l4.5 4.5L19 7.5",
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 20 20",
  repeat: "M4 11V9a3 3 0 0 1 3-3h12l-3-3M20 13v2a3 3 0 0 1-3 3H5l3 3",
  file: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6",
  chevR: "M9 5l7 7-7 7",
  chevD: "M6 9l6 6 6-6",
  back: "M15 5l-7 7 7 7",
  cube: "M12 3 4 7.5v9L12 21l8-4.5v-9zM4 7.5 12 12l8-4.5M12 12v9",
  shapes: "M3.5 9.5 9 6.5l5.5 3v6L9 18.5l-5.5-3zM3.5 9.5 9 12.5l5.5-3M9 12.5v6M16.5 4.5l4 7h-8z",
  atom: "M12 13.2a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4zM12 21c2.2 0 4-4 4-9s-1.8-9-4-9-4 4-4 9 1.8 9 4 9zM4.2 16.5c1.1 1.9 5.5 1.5 9.8-1s6.9-6 5.8-8-5.5-1.5-9.8 1-6.9 6-5.8 8z",
  flask: "M9.5 3h5M10.5 3v6L5 19a1.5 1.5 0 0 0 1.3 2h11.4A1.5 1.5 0 0 0 19 19l-5.5-10V3M7.5 14.5h9",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.5 3.7 5.5 3.7 9s-1.2 6.5-3.7 9c-2.5-2.5-3.7-5.5-3.7-9S9.5 5.5 12 3z",
  letters: "M3.5 18 7.5 6l4 12M5 14h5M14 8.5h4a2 2 0 0 1 0 4h-4zM14 12.5h4.5a2.75 2.75 0 0 1 0 5.5H14zM14 8.5V18",
  target: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 12.5a.5.5 0 1 0 0-1",
  bolt: "M13 3 5 13.5h6L10 21l8-10.5h-6z",
  medal: "M12 21a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM8.5 10.5 6 3h4l2 4.5L14 3h4l-2.5 7.5",
  notebook: "M6 3h12v18H6zM9 3v18M12 8h3.5M12 11.5h3.5",
  sun: "M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4",
  users: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.5-3.5 3-5.5 6.5-5.5s6 2 6.5 5.5M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.8c2 .7 3.2 2.5 3.5 5.2",
  compass: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2 5-5 2 2-5z",
  body: "M12 6.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM5 9l7 1.5L19 9M12 10.5V15l-3 6.5M12 15l3 6.5",
  bulb: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z",
  layers: "M12 3 2.5 8 12 13l9.5-5zM2.5 12.5 12 17.5l9.5-5M2.5 16.5 12 21.5l9.5-5",
  sound: "M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11",
  mute: "M4 9.5h3.5L12 5.5v13l-4.5-4H4zM16 9.5l5 5M21 9.5l-5 5",
};
export function Ic({n, s = 20, className}: {n: keyof typeof P | string; s?: number; className?: string}) {
  const fill = n === "play";
  return <svg className={"hzi" + (className ? " " + className : "")} width={s} height={s} viewBox="0 0 24 24" aria-hidden="true"
    fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth={fill ? 1.2 : 1.8} strokeLinecap="round" strokeLinejoin="round"><path d={P[n] || ""} /></svg>;
}
/* the Horisont mark: a four-pointed star over a horizon ring, in the brand gradient */
export function Logo({s = 30}: {s?: number}) {
  return <svg width={s} height={s} viewBox="0 0 32 32" aria-hidden="true" className="hzlogo">
    <defs><linearGradient id="hzg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7cc6ff" /><stop offset=".55" stopColor="#5b7cfa" /><stop offset="1" stopColor="#9b7cf6" /></linearGradient></defs>
    <path d="M16 2.5c.9 6.2 3.3 8.6 9.5 9.5-6.2.9-8.6 3.3-9.5 9.5-.9-6.2-3.3-8.6-9.5-9.5 6.2-.9 8.6-3.3 9.5-9.5z" fill="url(#hzg)" />
    <path d="M4 22.5c3.5 4.2 20.5 4.2 24 0" fill="none" stroke="#6fd3c1" strokeWidth="2" strokeLinecap="round" />
    <circle cx="25.5" cy="5.5" r="1.6" fill="#ffc46b" /></svg>;
}
