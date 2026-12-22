/* Olle's shop (stars buy hats, celebration effects and streak freezes) and the "Idag" panel on the lesson map:
   level, stars, day streak, today's three quests with a chest, and the week league of the children on this device. */
import {useState} from "react";
import {showReact} from "./mount";
import {Html} from "./Html";
import {T, S, OWL, map, hud, toast, kidList, shop} from "../legacy/core.js";
import {levelOf, SHOP, owns, buy, wear, hatSvg, quests, QPOOL, questDone, allDone, claim, CHEST, streak, league, FX} from "../legacy/fun";
import type {Item} from "../legacy/fun";

/* Olle wearing a hat (a preview in the shop) */
function OwlIn({hat}: {hat?: string | null}) {
  return <Html html={OWL.replace('<g class="o-hat"></g>', `<g class="o-hat" data-h="${hat || ""}">${hatSvg(hat)}</g>`)} />;
}

function Shop() {
  const [, upd] = useState(0), lv = levelOf(S.xp), f = S.fun, re = () => { hud(); upd(x => x + 1); };
  const [try_, setTry] = useState<string | null>(f.wear.hat);
  const act = (it: Item) => {
    if (it.kind !== "frz" && owns(it.id)) { wear(it); setTry(f.wear.hat); re(); return; }
    const err = buy(it); if (err) { toast(err); return; }
    if (it.kind === "hat") setTry(it.id); re();
  };
  const groups: [string, Item["kind"]][] = [["Hattar till Olle", "hat"], ["Firande när du svarar rätt", "fx"], ["Skydda din streak", "frz"]];
  return <div className="stack shop">
    <div className="lhead"><button className="btn ghost" id="back" style={{padding: "5px 16px"}} onClick={map}>{T("back")}</button><h2 style={{flex: 1}}>Olles butik</h2></div>
    <section className="shophero">
      <div className="showl"><OwlIn hat={try_} /></div>
      <div className="stack" style={{gap: 8}}>
        <div className="lvbig"><b>⭐ Nivå {lv.lv}</b><i className="lvbar big"><u style={{width: Math.round(100 * lv.into / lv.need) + "%"}} /></i>
          <span className="muted">{lv.need - lv.into} poäng kvar till nivå {lv.lv + 1}</span></div>
        <div className="row"><span className="coinbig">★ {S.coins}</span><span className="muted">stjärnor att handla för</span></div>
        <p className="muted" style={{margin: 0}}>Du får stjärnor när du svarar rätt, gör uppdrag och repeterar. Nya saker låses upp när du går upp i nivå.</p>
      </div>
    </section>
    {groups.map(([title, kind]) => <section key={kind} className="stack" style={{gap: 10}}>
      <h3 className="chhead">{title}</h3>
      <div className="shopgrid">{SHOP.filter(i => i.kind === kind).map(it => {
        const has = it.kind !== "frz" && owns(it.id), on = it.kind === "hat" ? f.wear.hat === it.id : it.kind === "fx" ? f.wear.fx === it.id : false;
        const lock = !!it.lv && lv.lv < it.lv;
        return <button key={it.id} data-i={it.id} className={"sitem" + (on ? " on" : "") + (lock ? " lock" : "")}
          onMouseEnter={() => it.kind === "hat" && setTry(it.id)} onMouseLeave={() => setTry(f.wear.hat)} onClick={() => act(it)}>
          <span className="sico">{it.kind === "hat" ? <Html html={`<svg class="hatico" viewBox="12 -32 96 64">${hatSvg(it.id)}</svg>`} /> : it.kind === "fx" ? FX[it.id].icon : "🧊"}</span>
          <b>{it.name}</b>
          <span className="sprice">{lock ? `🔒 Nivå ${it.lv}` : it.kind === "frz" ? `★ ${it.cost} · du har ${f.act.frz}` : has ? (on ? "✓ Används" : "Använd") : `★ ${it.cost}`}</span>
        </button>;
      })}
        {kind === "fx" && <button className={"sitem" + (f.wear.fx === "confetti" ? " on" : "")} data-i="confetti" onClick={() => { wear(null, "fx"); re(); }}>
          <span className="sico">🎊</span><b>Konfetti</b><span className="sprice">{f.wear.fx === "confetti" ? "✓ Används" : "Gratis"}</span></button>}
        {kind === "hat" && f.wear.hat && <button className="sitem" data-i="nohat" onClick={() => { wear(null); setTry(null); re(); }}>
          <span className="sico">🦉</span><b>Ingen hatt</b><span className="sprice">Ta av</span></button>}
      </div></section>)}
  </div>;
}
export const showShop = () => showReact(<Shop />);

/* the "Idag" panel on the lesson map */
export function Today({again}: {again: () => void}) {
  const qs = quests(), done = allDone(), claimed = S.fun.q && S.fun.q.claimed, st = streak(), lv = levelOf(S.xp);
  const lg = league(), many = kidList().length > 1, me = lg.findIndex((k: {id: string}) => k.id === S.id);
  return <section className="today" id="today">
    <div className="tcol tlv">
      <button className="tlvbtn" id="tshop" onClick={() => shop()}>
        <span className="towl"><OwlIn hat={S.fun.wear.hat} /></span>
        <span className="stack" style={{gap: 4}}><b>⭐ Nivå {lv.lv}</b><i className="lvbar"><u style={{width: Math.round(100 * lv.into / lv.need) + "%"}} /></i>
          <span className="muted">★ {S.coins} · Olles butik →</span></span></button>
      <div className={"tstreak" + (st ? "" : " zero")}><span className="flame">🔥</span><b>{st}</b><span>{st === 1 ? "dag i rad" : "dagar i rad"}</span>
        {S.fun.act.frz > 0 && <span className="frz" title="Streak-frysning">🧊×{S.fun.act.frz}</span>}</div>
    </div>
    <div className="tcol tq">
      <h3>Dagens uppdrag</h3>
      <ul className="qlist">{qs.map((q, i) => { const d = QPOOL[q.k], ok = questDone(q);
        return <li key={i} className={ok ? "ok" : ""} data-q={d.id}><span className="qi">{ok ? "✅" : d.icon}</span>
          <span className="stack" style={{gap: 3, flex: 1}}><span>{d.text(d.goal)}</span><i className="qbar"><u style={{width: Math.round(100 * Math.min(q.n, d.goal) / d.goal) + "%"}} /></i></span>
          <span className="qn">{Math.min(q.n, d.goal)}/{d.goal}</span></li>; })}</ul>
      <button className={"chest" + (done && !claimed ? " ready" : "") + (claimed ? " open" : "")} id="chest"
        onClick={() => { if (claimed) toast("Kom tillbaka i morgon för nya uppdrag!"); else if (!done) toast("Klara alla tre uppdragen för att öppna kistan."); else { claim(); hud(); again(); } }}>
        <span>{claimed ? "📭" : "🎁"}</span><b>{claimed ? "Öppnad idag" : done ? "Öppna kistan!" : `Kista: +${CHEST} ★`}</b></button>
    </div>
    <div className="tcol tleague">
      <h3>{many ? "Veckans liga" : "Din vecka"}</h3>
      {many ? <ol className="league">{lg.map((k: {id: string; name: string; xp: number}, i: number) =>
        <li key={k.id} className={k.id === S.id ? "me" : ""}><span className="lpos">{["🥇", "🥈", "🥉"][i] || i + 1}</span><span className="lname">{k.name}</span><b>{k.xp} ★</b></li>)}</ol>
        : <div className="solo"><b>{lg[0] ? lg[0].xp : 0} ★</b><span className="muted">den här veckan. Har du syskon? Lägg till dem som profiler och tävla om veckans pokal!</span></div>}
      {many && me === 0 && lg[0].xp > 0 && <span className="muted">🏆 Du leder veckan!</span>}
      <span className="muted lreset">Ny vecka börjar på måndag.</span>
    </div>
  </section>;
}
