/* "Övningar & Prov" for grades 7-9 (Horisont mockup): free practice, timed tests with a question map,
   the skill and mistake analysis per chapter, the level test and the latest test results. */
import {useState} from "react";
import {S, freeDrill, drill, toast, map} from "../../../legacy/core.js";
import {examOpen, examLeft, type Exam} from "../../../content/courses";
import {Ix} from "./parts";
import {openExam} from "./exam";
import {openLevelTest, levelOf} from "./level";
import {practSubjects, chaptersP, chapterSkills, chapterIds, freeItems, mistakes, examsP, minutesFor, tone, titleOf, yearOfP} from "./data";
import "./prov.css";

const LV = [["0", "Lätt"], ["1", "Medel"], ["2", "Svår"]];
let fSubj = "math", fChap = "", fLv = "1", fN = "10", eSubj = "math", eId = "", aSubj = "math";

const Sel = ({id, label, value, set, opts}: {id: string; label: string; value: string; set: (v: string) => void; opts: [string, string][]}) =>
  <label className="pxsel"><span className="sr">{label}</span><select id={id} aria-label={label} value={value} onChange={e => set(e.target.value)}>
    {opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select><Ix n="chevD" s={12} /></label>;

export function ProvPage() {
  const [, upd] = useState(0), re = () => upd(x => x + 1);
  const subs = practSubjects(), sOpts = subs.map(s => [s.id, s.name] as [string, string]);
  if (!subs.some(s => s.id === fSubj) && subs[0]) fSubj = subs[0].id;
  if (!subs.some(s => s.id === aSubj) && subs[0]) aSubj = subs[0].id;

  /* free practice */
  const fcs = chaptersP(fSubj), fc = fcs.find(c => c.id === fChap);
  const startFree = () => {
    const ids = fc ? chapterIds(fc) : fcs.flatMap(chapterIds), items = freeItems(ids, +fLv, +fN);
    if (!items.length) { toast("Det finns inga övningar här ännu."); return; }
    freeDrill(items, "Fri övning · " + (fc ? fc.title : (subs.find(s => s.id === fSubj) || {name: ""}).name), "Öva i din egen takt. Ledtrådar finns om du kör fast.");
  };

  /* tests: the chapter tests and the whole-year test of the chosen subject */
  const exs = examsP(eSubj), ex = exs.find(e => e.id === eId) || exs.find(examOpen) || exs[0];
  const startExam = (e?: Exam) => { if (!e) return; if (!examOpen(e)) { const n = examLeft(e); toast(`Provet öppnas när kapitlets lektioner är klara (${n} kvar). En förälder kan låsa upp det på föräldrasidan.`); return; } openExam(e); };
  const exName = (e: Exam) => (e.kind === "subject" ? "Ämnesprov" : "Kapitelprov") + ": " + e.title + " · " + minutesFor(e.n) + " min" + (examOpen(e) ? "" : " (låst)");

  /* skill and mistakes */
  const sk = chapterSkills(aSubj), ms = mistakes(), msHere = ms.filter(m => m.chapter && m.chapter.subject === aSubj);
  const weakest = sk.filter(x => x.pct != null).sort((a, b) => a.pct! - b.pct!)[0];
  const areas = [...new Set(msHere.map(m => m.chapter!.title.toLowerCase()))];
  const lvl = levelOf(), recent = Object.entries(S.exams || {}).filter(([, v]: [string, any]) => v && v.at).sort((a: any, b: any) => (b[1].at > a[1].at ? 1 : -1)).slice(0, 4);
  const exTitle = (id: string) => { for (const s of subs) { const e = examsP(s.id).find(x => x.id === id); if (e) return (e.kind === "subject" ? "Ämnesprov: " : "Kapitelprov: ") + e.title; } return titleOf(id); };

  return <div className="hzpage pxprov">
    <div className="pxtop">
      <section className="pxcard pxhero" id="pxfree">
        <span className="pxdeco" aria-hidden="true"><Ix n="target" s={78} /></span>
        <h2>Fri övning</h2>
        <p className="pxsub">Träna i egen takt med steg-för-steg-ledtrådar.</p>
        <div className="pxchips">
          <Sel id="pxfs" label="Ämne" value={fSubj} set={v => { fSubj = v; fChap = ""; re(); }} opts={sOpts} />
          <Sel id="pxfc" label="Område" value={fChap} set={v => { fChap = v; re(); }} opts={[["", "Alla områden"], ...fcs.map(c => [c.id, c.id.endsWith("-all") ? "Hela årskursen" : c.title] as [string, string])]} />
          <Sel id="pxfl" label="Nivå" value={fLv} set={v => { fLv = v; re(); }} opts={LV.map(([v, t]) => [v, "Nivå: " + t] as [string, string])} />
          <Sel id="pxfn" label="Antal frågor" value={fN} set={v => { fN = v; re(); }} opts={["5", "10", "15"].map(n => [n, n + " frågor"] as [string, string])} />
        </div>
        <button className="pxbtn" id="pxfgo" onClick={startFree}>Starta övning<Ix n="play" s={14} /></button>
      </section>
      <section className="pxcard pxhero" id="pxsim">
        <span className="pxdeco" aria-hidden="true"><Ix n="clock" s={78} /></span>
        <h2>Simulerade prov</h2>
        <p className="pxsub">Tidsbegränsade prov med frågekarta och bedömning.</p>
        {exs.length ? <div className="pxchips">
          <Sel id="pxes" label="Ämne" value={eSubj} set={v => { eSubj = v; eId = ""; re(); }} opts={sOpts.filter(([id]) => examsP(id).length)} />
          <Sel id="pxex" label="Prov" value={ex ? ex.id : ""} set={v => { eId = v; re(); }} opts={exs.map(e => [e.id, exName(e)] as [string, string])} />
          {ex && <span className="pxinfo">{ex.n} frågor{S.exams && S.exams[ex.id] ? ` · bäst ${S.exams[ex.id].best} %` : ""}</span>}
        </div> : <p className="pxsub">Inga prov finns för din årskurs ännu.</p>}
        <button className="pxbtn" id="pxego" disabled={!ex} onClick={() => startExam(ex)}>{ex && !examOpen(ex) ? <><Ix n="lock" s={15} />Låst</> : <>Starta prov<Ix n="right" s={16} /></>}</button>
      </section>
    </div>

    <section className="pxcard pxana" id="pxana">
      <div className="pxanah"><h2>Färdighets- och felanalys</h2>
        {subs.length > 1 && <div className="pxseg" role="group" aria-label="Ämne">{subs.map(s => <button key={s.id} aria-pressed={aSubj === s.id} onClick={() => { aSubj = s.id; re(); }}>{s.name}</button>)}</div>}
        <span className="pxpill">Lektioner, prov och misstag · Åk {yearOfP(aSubj)}</span></div>
      <div className="pxanab">
        <div className="pxskills">{sk.map(x => <div key={x.c.id} className="pxskill" data-c={x.c.id}>
          <div className="pxskt"><b>{x.c.id.endsWith("-all") ? "Hela årskursen" : x.c.title}</b>
            {x.pct == null ? <span className="pxnone">Inte påbörjat</span> : <span className={"pxpct " + tone(x.pct)}>{x.pct}%{tone(x.pct) === "low" ? " · Behöver repetition" : ""}</span>}</div>
          <i className={"pxsbar " + (x.pct == null ? "none" : tone(x.pct))}><u style={{width: (x.pct || 0) + "%"}} /></i></div>)}</div>
        <div className="pxrec">
          <h3><Ix n="spark" s={18} />Rekommenderad träning</h3>
          {msHere.length ? <p>{msHere.length === 1 ? "1 fel" : msHere.length + " fel"} att öva på{areas.length ? " inom " + areas.slice(0, 2).join(" och ") : ""}: {msHere.slice(0, 3).map(m => m.title).join(", ")}{msHere.length > 3 ? " …" : ""}.</p>
            : weakest && weakest.pct! < 80 ? <p>Inga sparade fel just nu. Svagast är <b>{weakest.c.title.toLowerCase()}</b> ({weakest.pct}%).</p>
            : <p>Inga sparade fel just nu. Bra jobbat!</p>}
          {msHere.length ? <button className="pxbtn wide" id="pxmist" onClick={() => drill("notes")}>Skapa övning från mina fel</button>
            : weakest && weakest.pct! < 80 ? <button className="pxbtn wide" id="pxweak" onClick={() => freeDrill(freeItems(chapterIds(weakest.c), 1, 8), "Övning · " + weakest.c.title, "Åtta frågor på det som är svårast just nu.")}>Öva på {weakest.c.title.toLowerCase()}</button>
            : <button className="pxbtn wide" id="pxdaily" onClick={() => drill("daily")}>Dagens 5 minuter</button>}
        </div>
      </div>
    </section>

    <div className="pxtop">
      <section className="pxcard pxsmall" id="pxlvl">
        <span className="pxico"><Ix n="compass" s={26} /></span>
        <div><h3>Nivåtest i matte</h3>
          <p className="pxsub">{lvl ? `Senast gjort ${lvl.at}. Gör om det när du vill, så uppdateras din studieplan.` : "Ett kort test utan betyg, cirka 6 minuter. Sedan vet vi var du ska börja."}</p></div>
        <button className="pxghost" id="pxlgo" onClick={openLevelTest}>{lvl ? "Gör om" : "Starta nivåtest"}</button>
      </section>
      <section className="pxcard pxsmall pxrecent">
        <span className="pxico"><Ix n="trophy" s={26} /></span>
        <div><h3>Dina senaste prov</h3>
          {recent.length ? <ul>{recent.map(([id, v]: [string, any]) => <li key={id}><span>{exTitle(id)}</span><b className={tone(v.last)}>{v.last} %</b></li>)}</ul>
            : <p className="pxsub">Inga prov gjorda ännu.</p>}</div>
      </section>
    </div>
  </div>;
}
export {openExam, openLevelTest, map};
