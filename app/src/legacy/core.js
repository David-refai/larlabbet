import LAND from "./land.json";
/* screens drawn with React; this module keeps the navigation (screen, leave) */
import {showWho,showWelcome} from "../ui/Profiles.tsx";
import {showMap} from "../ui/LessonMap.tsx";
import * as FUN from "./fun.ts"; import {showShop} from "../ui/Shop.tsx";
import {showBadges,showParents} from "../ui/Progress.tsx"; import {showLittle} from "../ui/Little.tsx"; import {showExplorer} from "../ui/BodyExplorer.tsx";
import {showStart,showKidLogin,showParLogin,showParentHome} from "../ui/Account.tsx";

const $=(s,r=document)=>r.querySelector(s);
const app=$("#app");
const rnd=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const mod=(a,m)=>((a%m)+m)%m;
const REDUCED=matchMedia("(prefers-reduced-motion: reduce)").matches;
let toastT;function toast(m){const t=$("#toast");t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,2200)}

/* ---------- language ---------- */
const UI={
 sv:{help:"🤔 Jag förstår inte",helpEasy:"enklare förklaring",helpMore:"Visa mer →",helpAgain:"Vi tittar en gång till, lugnt och steg för steg.",trTitle:"Översättning: ingen, engelska eller arabiska",backToLesson:"Tillbaka till lektionen →",prev:"← Förra",keyNext:"eller tryck på piltangenten →",keyPrev:"eller tryck på piltangenten ←",course:"Matematik för årskurs 4",courseY:y=>`Matematik för årskurs ${y}`,courseS:(n,y)=>`${n} för årskurs ${y}`,subSoon:(n,y)=>`${n} för årskurs ${y} kommer snart. Du kan öva tidigare årskurser här under.`,courseDone:(a,b)=>`${a} av ${b} lektioner klara`,courseNote:"Gör lektionerna i ordning. Varje lektion slutar med egna övningar.",hello:"Hej! Jag är Olle.",intro:"Här läser vi inte bara. Vi ser saker röra sig, rör vid dem och testar själva. Berätta lite om dig, så väljer jag frågor som passar dig.",
  name:"Ditt namn",ph:"till exempel Sara",grade:"Vilken årskurs går du i?",start:"Nu kör vi!",needName:"Skriv ditt namn först ✏️",pickGrade:"Välj din årskurs först",
  greet:n=>n?`Hej ${n}! Välj en lektion`:"Hej! Välj en lektion",soon:"snart",scenes:n=>`${n} interaktiva scener`,forGrades:g=>`Åk ${g}`,gradeChip:g=>`Åk ${g}`,
  back:"← Lektioner",next:"Nästa →",replay:"↻ Igen",toChallenge:"Till utmaningen →",toPractice:"Öva själv →",yourTurnPick:"Välj rätt svar under tavlan.",yourTurn:"Skriv svaret under tavlan och tryck på Kolla.",check:"Kolla",needAnswer:"Skriv ett svar först",nextProblem:"Nästa uppgift →",finish:"Klar →",showSol:"Visa lösningen",wrongSol:a=>`Inte riktigt. Svaret är ${a}. Titta hur vi löser det på tavlan!`,practiceMore:"Öva mer",teacher:"Olle",voice:"Uppläsning",sound:"Skrivljud på/av",profile:"Byt namn eller årskurs",great:"Bra jobbat!",
  qOf:(i,n)=>`Fråga ${i} av ${n}: `,right:["Rätt!","Snyggt, det stämmer!","Precis, bra tänkt!"],wrong:"Nästan! Ledtråd: ",
  end3:"Tre stjärnor! Nästa gång får du svårare frågor.",endSome:(r,n)=>`Du fick ${r} av ${n}. Titta på scenerna igen, så klarar du alla!`,end0:"Ingen fara. Forskare försöker många gånger. Vi tittar på lektionen igen.",
  another:"Ny lektion",redo:"Gör om",empty:"Lektionerna förbereds. Samma spelare används, med dialoger och ord du kan höra och röra vid.",
  subj:{science:"NO",math:"Matte",english:"Engelska",swedish:"Svenska"},tapToSkip:"Tryck för att visa hela meningen"},
 en:{help:"🤔 I don't get it",helpEasy:"simpler explanation",helpMore:"Show more →",helpAgain:"Let's watch it again, calmly and step by step.",backToLesson:"Back to the lesson →",prev:"← Back",keyNext:"or press the → arrow key",keyPrev:"or press the ← arrow key",course:"Maths for Year 4",courseY:y=>`Maths for Year ${y}`,courseS:(n,y)=>`${n} for Year ${y}`,subSoon:(n,y)=>`${n} for Year ${y} is coming soon. You can practise earlier years below.`,courseDone:(a,b)=>`${a} of ${b} lessons done`,courseNote:"Take the lessons in order. Each one ends with your own practice.",hello:"Hi! I'm Ollie.",intro:"Here we don't just read. We watch things move, touch them and try them ourselves. Tell me a little about you, and I'll pick questions that fit you.",
  name:"Your name",ph:"for example Sara",grade:"Which year are you in?",start:"Let's go!",needName:"Write your name first ✏️",pickGrade:"Choose your year first",
  greet:n=>n?`Hi ${n}! Pick a lesson`:"Hi! Pick a lesson",soon:"soon",scenes:n=>`${n} interactive scenes`,forGrades:g=>`Years ${g}`,gradeChip:g=>`Year ${g}`,
  back:"← Lessons",next:"Next →",replay:"↻ Again",toChallenge:"To the challenge →",toPractice:"Practise →",yourTurnPick:"Choose the right answer below the board.",yourTurn:"Type the answer below the board and press Check.",check:"Check",needAnswer:"Type an answer first",nextProblem:"Next problem →",finish:"Done →",showSol:"Show the solution",wrongSol:a=>`Not quite. The answer is ${a}. Watch how we solve it on the board!`,practiceMore:"Practise more",teacher:"Ollie",voice:"Read aloud",sound:"Writing sound on/off",profile:"Change name or year",great:"Well done!",
  qOf:(i,n)=>`Question ${i} of ${n}: `,right:["Correct!","Nice, that's right!","Exactly, good thinking!"],wrong:"Almost! Hint: ",
  end3:"Three stars! Next time you'll get harder questions.",endSome:(r,n)=>`You got ${r} of ${n}. Watch the scenes again and you'll get them all!`,end0:"No problem. Scientists try many times. Let's watch the lesson again.",
  another:"New lesson",redo:"Try again",empty:"These lessons are being prepared. The same player will show dialogues and words you can hear and touch.",
  subj:{science:"Science",math:"Maths",english:"English",swedish:"Swedish"},tapToSkip:"Tap to show the whole sentence"},
 ar:{help:"🤔 لم أفهم",helpEasy:"شرح أبسط",helpMore:"المزيد ←",helpAgain:"لنشاهدها مرة أخرى بهدوء خطوة خطوة.",backToLesson:"العودة إلى الدرس ←",prev:"→ السابق",keyNext:"أو اضغط مفتاح السهم ←",keyPrev:"أو اضغط مفتاح السهم →",course:"رياضيات الصف الرابع",subSoon:(n,y)=>`دروس ${n} للصف ${y} قادمة قريبًا. يمكنك التدرّب على الصفوف السابقة أدناه.`,courseS:(n,y)=>`${n} للصف ${["","الأول","الثاني","الثالث","الرابع","الخامس","السادس","السابع","الثامن","التاسع"][y]||y}`,courseY:y=>({4:"رياضيات الصف الرابع",5:"رياضيات الصف الخامس",6:"رياضيات الصف السادس",7:"رياضيات الصف السابع",8:"رياضيات الصف الثامن",9:"رياضيات الصف التاسع"})[y],courseDone:(a,b)=>`أنهيت ${a} من ${b} دروس`,courseNote:"خذ الدروس بالترتيب. كل درس ينتهي بتمارين خاصة بك.",hello:"مرحبًا! أنا أولي.",intro:"هنا لا نقرأ فقط. نشاهد الأشياء تتحرك، ونلمسها، ونجرّبها بأنفسنا. أخبرني عنك لأختار لك أسئلة على مقاسك.",
  name:"اسمك",ph:"مثلًا: سارة",grade:"في أي صف أنت؟",start:"لنبدأ!",needName:"اكتب اسمك أولًا ✏️",pickGrade:"اختر صفّك أولًا",
  greet:n=>n?`مرحبًا ${n}! اختر درسًا`:"مرحبًا! اختر درسًا",soon:"قريبًا",scenes:n=>`${n} مشاهد تفاعلية`,forGrades:g=>`للصفوف ${g}`,gradeChip:g=>`الصف ${g}`,
  back:"→ الدروس",next:"التالي ←",replay:"↻ أعِد",toChallenge:"إلى التحدّي ←",toPractice:"تمرّن بنفسك ←",yourTurnPick:"اختر الجواب الصحيح تحت السبورة.",yourTurn:"اكتب الجواب تحت السبورة واضغط تحقّق.",check:"تحقّق",needAnswer:"اكتب جوابًا أولًا",nextProblem:"المسألة التالية ←",finish:"انتهيت ←",showSol:"اعرض الحل",wrongSol:a=>`ليس تمامًا. الجواب ${a}. شاهد كيف نحلّها على السبورة!`,practiceMore:"تمرّن أكثر",teacher:"أولي",voice:"القراءة بصوت",sound:"صوت الكتابة",profile:"غيّر الاسم أو الصف",great:"أحسنت!",
  qOf:(i,n)=>`سؤال ${i} من ${n}: `,right:["صحيح!","رائع، هذا صحيح!","بالضبط، تفكير جيد!"],wrong:"قريب! تلميح: ",
  end3:"ثلاث نجوم! في المرة القادمة ستأتيك أسئلة أصعب.",endSome:(r,n)=>`حصلت على ${r} من ${n}. شاهد المشاهد مرة أخرى وستحصل على الكل!`,end0:"لا بأس، العلماء يجرّبون مرات كثيرة. لنشاهد الدرس من جديد.",
  another:"درس آخر",redo:"أعِد الدرس",empty:"هذه الدروس قيد التحضير. نفس المشغّل سيعرض محادثات وكلمات تسمعها وتلمسها.",
  subj:{science:"العلوم",math:"الرياضيات",english:"الإنجليزية",swedish:"السويدية"},tapToSkip:"اضغط لإظهار الجملة كاملة"}
};
let lang="sv";
const T=k=>UI[lang][k];
/* Everything is in Swedish (David, 2026-10-09): lang stays "sv". The SV / EN / عربي switch now picks a
   translation (S.tr "en" or "ar", "" for none), shown under Olle's words and on word cards. */
const L=o=>o&&typeof o==="object"&&!Array.isArray(o)?(o[lang]??o.en):o;
const trOn=()=>typeof S!=="undefined"&&S&&(S.tr==="en"||S.tr==="ar")?S.tr:"";
const LT=o=>{const t=trOn();return{s:L(o),t:t&&o&&typeof o==="object"?o[t]||"":""}};
const trSpan=t=>t?`<span class="trl" dir="auto">${esc(t)}</span>`:"";
const FONT=(w,s)=>`${w} ${s}px Figtree, "IBM Plex Sans Arabic", sans-serif`;


/* ---------- state: one profile per child, kept in this browser (and in the account when signed in) ---------- */
const KEY="larlabbet-v3",PKEY="larlabbet-kids";
const fresh=()=>({places:{},name:"",grade:null,xp:0,lang:"sv",lessons:{},mist:{},days:{},tot:{q:0,ok:0,okNoHint:0,hints:0},badges:{},daily:{last:"",streak:0,n:0},fixed:0,place:null,upd:0,rev:{},exams:{},unlock:{},coins:0,fun:{own:[],wear:{hat:null,fx:"confetti"},q:null,act:{last:"",n:0,best:0,frz:0},wk:{w:"",xp:0}}});
const clean=r=>{const s=Object.assign(fresh(),r);s.tot=Object.assign(fresh().tot,r.tot);s.daily=Object.assign(fresh().daily,r.daily);
  /* stars earned before the shop existed can be spent too */
  if(r.coins==null)s.coins=r.xp||0;const f0=fresh().fun,f=r.fun||{};s.fun=Object.assign(f0,f,{wear:Object.assign(f0.wear,f.wear),act:Object.assign(f0.act,f.act),wk:Object.assign(f0.wk,f.wk),own:[...(f.own||[])]});return s};
const newId=()=>"k"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
/* PROF.kids holds every child's state; S is the active child's (the same object as PROF.kids[S.id] once saved).
   PROF.gone remembers deleted children so another device cannot bring them back. */
let PROF={cur:null,kids:{},gone:{}};
try{const p=JSON.parse(localStorage.getItem(PKEY)||"null");if(p&&p.kids){PROF.cur=p.cur||null;PROF.gone=p.gone||{};for(const id in p.kids)PROF.kids[id]=Object.assign(clean(p.kids[id]),{id})}}catch(e){}
/* the single-child save of earlier versions becomes the first child, "k0" (the same id on every device, so copies merge) */
try{const r=JSON.parse(localStorage.getItem(KEY)||"null");if(r&&r.lessons&&(r.name||r.grade)&&!PROF.kids.k0&&!PROF.gone.k0){PROF.kids.k0=Object.assign(clean(r),{id:"k0"});if(!PROF.cur)PROF.cur="k0"}localStorage.removeItem(KEY)}catch(e){}
const kidList=()=>Object.values(PROF.kids).filter(k=>k.name&&k.grade).sort((a,b)=>a.name.localeCompare(b.name));
let S=PROF.kids[PROF.cur]||Object.assign(fresh(),{id:newId()});
lang="sv";
/* saveLocal keeps this browser's copy; save also marks a real change and sends it to the account copy when signed in */
const saveLocal=()=>{if(S.name&&S.grade){PROF.kids[S.id]=S;PROF.cur=S.id}try{localStorage.setItem(PKEY,JSON.stringify(PROF))}catch(e){}};
function save(){S.upd=Date.now();saveLocal();pushCloud();if(typeof accPush==="function")accPush()}
function useKid(id){leave();S=PROF.kids[id]||Object.assign(fresh(),{id:newId(),lang});PROF.cur=PROF.kids[id]?id:PROF.cur;saveLocal();viewYear=null;tabNow="math";
  markTr();hud()}
function dropKid(id){if(S.id===id)S=Object.assign(fresh(),{id:newId(),lang});delete PROF.kids[id];PROF.gone[id]=Date.now();if(PROF.cur===id)PROF.cur=null;saveLocal();goneCloud(id)}
function hud(){SFX.on=S.sound!==false;
  $("#hud").innerHTML=(CLOUD.on?`<span class="chip" title="${T("cloud")}">☁️</span>`:"")+`<button class="chip" id="snd" aria-pressed="${SFX.on}" title="${T("sound")}">${SFX.on?"🔊":"🔇"}</button>`+(S.grade?(()=>{const lv=FUN.levelOf(S.xp),st=FUN.streak();return`<button class="chip lvchip" id="lvc" title="Olles butik"><b>⭐ Nivå ${lv.lv}</b><i class="lvbar"><u style="width:${Math.round(100*lv.into/lv.need)}%"></u></i></button><button class="chip coin" id="coins" title="Stjärnor att handla för">★ ${S.coins}</button>${st?`<span class="chip fire" title="Dagar i rad">🔥 ${st}</span>`:""}`})()+`<button class="chip" id="who" title="${T("whoSwitch")}">👤 ${esc(S.name)}</button><button class="chip" id="prof" title="${T("profile")}">${T("gradeChip")(S.grade)} ✎</button>`:"");
  $("#snd").onclick=()=>{S.sound=!SFX.on;save();hud();if(!S.sound)SFX.level(0)};const pr=$("#prof");if(pr)pr.onclick=()=>{picked=true;welcome()};const wh=$("#who");if(wh)wh.onclick=who;["#lvc","#coins"].forEach(q=>{const b=$(q);if(b)b.onclick=shop})}
function addXP(n){S.xp+=n;FUN.gain(n);save();hud()}
function shop(){screen=shop;leave();hud();showShop()}

/* ---------- owl teacher ---------- */
/* Olle the owl: David's painted owl (body/owl-olle*.webp), blinking now and then and pointing while he talks */
const OWL=`<svg class="avatar" viewBox="0 0 120 120" aria-hidden="true">
 <ellipse cx="60" cy="116" rx="34" ry="4" fill="#13213f" opacity=".12"/>
 <g class="bob">
  <image class="o-base" href="body/owl-olle.webp" x="0" y="8" width="120" height="108"/>
  <image class="o-blink" href="body/owl-olle-blink.webp" x="0" y="8" width="120" height="108"/>
  <image class="o-point" href="body/owl-olle-point.webp" x="0" y="8" width="120.8" height="108"/>
  <g class="o-hat"></g>
 </g></svg>`;

function makeCanvas(stage){
  stage.innerHTML='<canvas width="640" height="400"></canvas>';
  const c=stage.querySelector("canvas"),ctx=c.getContext("2d"),d=Math.min(2,window.devicePixelRatio||1);
  c.width=640*d;c.height=400*d;ctx.setTransform(d,0,0,d,0,0);return {c,ctx};
}
function svgPoint(svg,e){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())}
const GRID=`<defs><pattern id="gmin" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#e8edf6" stroke-width="1"/></pattern>
 <pattern id="gmaj" width="100" height="100" patternUnits="userSpaceOnUse"><rect width="100" height="100" fill="url(#gmin)"/><path d="M100 0H0V100" fill="none" stroke="#d6deed" stroke-width="1.2"/></pattern>
 <filter id="sh" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#13213f" flood-opacity=".18"/></filter></defs>
 <rect width="640" height="400" fill="#fbfcff"/><rect width="640" height="400" fill="url(#gmaj)"/>`;

/* =====================================================================
   LESSONS. mount(stage, ctrl, api) -> {step(k), stop()}.
   A step with a task keeps "Next" locked until the scene calls api.done().
   checks run easy -> hard; the challenge starts at a level that fits the student's year.
   ===================================================================== */
const LESSONS=[];
/* ===================== WHITEBOARD ENGINE =====================
   Actions are drawn one after another with a marker that follows the stroke.
   path: stroke drawn along its length · text: handwriting revealed left→right (right→left for Arabic)
   hatch: marker shading swept across a shape · hl: highlighter swipe · band: faint column tint · wipe: erase board */
const NS="http://www.w3.org/2000/svg";
const MK={k:"#1d2433",b:"#2257c9",r:"#d63b2f",g:"#1e9e5a",o:"#e07b00",v:"#7c3aed",p:"#c2417a"};
function jit(a,b){const s=Math.sin(a*12.9898+b*78.233)*43758.5453;return s-Math.floor(s)-.5}
const f1=v=>v.toFixed(1);
const R={
 line:(x1,y1,x2,y2,k=1)=>{const mx=(x1+x2)/2+jit(x1,y2)*4*k,my=(y1+y2)/2+jit(y1,x2)*4*k;
   return `M${f1(x1+jit(x1,y1)*k)},${f1(y1+jit(y1,x1)*k)}Q${f1(mx)},${f1(my)} ${f1(x2+jit(x2,y2)*k)},${f1(y2+jit(y2,x2)*k)}`},
 rect:(x,y,w,h,k=1)=>R.line(x,y,x+w,y,k)+R.line(x+w,y,x+w,y+h,k)+R.line(x+w,y+h,x,y+h,k)+R.line(x,y+h,x,y,k),
 loop:(cx,cy,rx,ry)=>{let d="";for(let i=0;i<=46;i++){const t=-2.2+i/40*Math.PI*2,k=1+jit(i,cx)*.05+i/46*.07;d+=(i?"L":"M")+f1(cx+Math.cos(t)*rx*k)+","+f1(cy+Math.sin(t)*ry*k)}return d},
 circ:(cx,cy,r)=>{let d="";for(let i=0;i<=98;i++){const t=-Math.PI/2+i/96*Math.PI*2,k=1+jit(i,cy)*.012;d+=(i?"L":"M")+f1(cx+Math.cos(t)*r*k)+","+f1(cy+Math.sin(t)*r*k)}return d},
 arrow:(x1,y1,x2,y2,bend=0)=>{const dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy)||1,cx=(x1+x2)/2-dy/l*bend,cy=(y1+y2)/2+dx/l*bend,a=Math.atan2(y2-cy,x2-cx),h=15;
   return `M${f1(x1)},${f1(y1)}Q${f1(cx)},${f1(cy)} ${f1(x2)},${f1(y2)}M${f1(x2)},${f1(y2)}L${f1(x2-h*Math.cos(a-.45))},${f1(y2-h*Math.sin(a-.45))}M${f1(x2)},${f1(y2)}L${f1(x2-h*Math.cos(a+.45))},${f1(y2-h*Math.sin(a+.45))}`},
 dashed:(x1,y1,x2,y2,seg=11)=>{const n=Math.floor(Math.hypot(x2-x1,y2-y1)/seg);let d="";for(let i=0;i<n;i+=2){const a=i/n,b=(i+1)/n;d+=`M${f1(x1+(x2-x1)*a)},${f1(y1+(y2-y1)*a)}L${f1(x1+(x2-x1)*b)},${f1(y1+(y2-y1)*b)}`}return d},
 wedge:(cx,cy,r,n,i)=>{const a1=(-90+360*i/n)*Math.PI/180,a2=(-90+360*(i+1)/n)*Math.PI/180;return `M${cx},${cy}L${f1(cx+r*Math.cos(a1))},${f1(cy+r*Math.sin(a1))}A${r},${r} 0 ${n<2?1:0} 1 ${f1(cx+r*Math.cos(a2))},${f1(cy+r*Math.sin(a2))}Z`},
 bar:(x,y,w,h,n)=>{let d=R.rect(x,y,w,h);for(let i=1;i<n;i++)d+=R.line(x+w*i/n,y,x+w*i/n,y+h,.5);return d},
 barPart:(x,y,w,h,n,i)=>`M${f1(x+w*i/n)},${y}h${f1(w/n)}v${h}h${f1(-w/n)}Z`,
};
const A={
 p:(d,c="k",w=4.5)=>({t:"path",d,c,w}),
 tx:(s,x,y,size=40,c="k",anchor="middle")=>({t:"text",s:String(s),x,y,size,c,anchor}),
 frac:(n,d,x,y,size=60,c="k")=>{const w=Math.max(String(n).length,String(d).length)*size*.42+size*.3;return[A.tx(n,x,y-size*.12,size,c),A.p(R.line(x-w/2,y,x+w/2,y,.4),c,4),A.tx(d,x,y+size*.78,size,c)]},
 arrow:(x1,y1,x2,y2,c="k",bend=0)=>A.p(R.arrow(x1,y1,x2,y2,bend),c,3.5),
 loop:(cx,cy,rx,ry,c="r")=>A.p(R.loop(cx,cy,rx,ry),c,3.5),
 hatch:(d,c="r")=>({t:"hatch",d,c}),
 hl:(x,y,w,h)=>({t:"hl",x,y,w,h}),
 band:(x,y,w,h,c)=>({t:"band",x,y,w,h,c}),
 wipe:()=>({t:"wipe"}),
 /* moving pictures that keep going while the scene is on screen: dots that flow along a path (blood, air, water),
    and a beat that makes the last n drawn things swell and shrink (a heart, lungs) */
 flow:(d,c="r",n=6,dur=4,r=6)=>({t:"flow",d,c,n,dur,r}),
 beat:(n,cx,cy,k=1.07,dur=.9)=>({t:"beat",n,cx,cy,k,dur}),
 /* a finished 2.5D picture (SVG markup around 0,0) placed at x,y and scale s; it fades in, or grows out of a point when grow is set */
 art:(svg,x=0,y=0,s=1,grow=false)=>({t:"art",svg,x,y,s,grow}),
 /* the camera moves in to show the part of the board around (x,y), w wide; the next wipe moves it back */
 zoom:(x,y,w,dur=1.5)=>({t:"zoom",x,y,w,dur}),
};
const rod=(x,y,h=120,c="b")=>{let d=R.rect(x,y,20,h);for(let i=1;i<10;i++)d+=R.line(x,y+i*h/10,x+20,y+i*h/10,.3);return A.p(d,c,3)};
const ones=(x,y,n,c="r",per=5)=>{let d="";for(let i=0;i<n;i++)d+=R.rect(x+(i%per)*24,y+Math.floor(i/per)*24,18,18,.5);return A.p(d,c,3)};
const pieLines=(cx,cy,r,n)=>{let d=R.circ(cx,cy,r);if(n>1)for(let i=0;i<n;i++){const a=(-90+360*i/n)*Math.PI/180;d+=R.line(cx,cy,cx+r*Math.cos(a),cy+r*Math.sin(a),.4)}return A.p(d,"k",4)};
let fontsReady=null;
const SFX={ctx:null,g:null,on:true,
 init(){if(this.ctx)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const ctx=new C(),n=ctx.sampleRate*2,buf=ctx.createBuffer(1,n,ctx.sampleRate),d=buf.getChannelData(0);
   let br=0,env=.6,tgt=.6;const step=Math.round(ctx.sampleRate*.009);
   for(let i=0;i<n;i++){if(i%step===0)tgt=.25+Math.random()*.75;env+=(tgt-env)*.004;const w=Math.random()*2-1;br=(br+.04*w)/1.04;d[i]=(w*.35+br*2.2)*env}
   const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;const bp=ctx.createBiquadFilter();bp.type="bandpass";bp.frequency.value=1500;bp.Q.value=.45;
   const lp=ctx.createBiquadFilter();lp.type="lowpass";lp.frequency.value=3200;const g=ctx.createGain();g.gain.value=0;
   src.connect(bp).connect(lp).connect(g).connect(ctx.destination);src.start();Object.assign(this,{ctx,g,lp})}catch(e){this.ctx=null}},
 level(v){if(!this.g)return;try{const t=this.ctx.currentTime;this.g.gain.setTargetAtTime(this.on?v:0,t,.05);this.lp.frequency.setTargetAtTime(2200+v*12000,t,.08)}catch(e){}}};
document.addEventListener("pointerdown",()=>{SFX.init();try{SFX.ctx&&SFX.ctx.state==="suspended"&&SFX.ctx.resume()}catch(e){}},{capture:true});
class WB{
 constructor(stage){
  stage.classList.add("wbframe");
  const pats=Object.entries(MK).map(([k,c])=>`<pattern id="h${k}" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="10" height="10" fill="${c}" fill-opacity=".07"/><line x1="2" y1="0" x2="2" y2="10" stroke="${c}" stroke-width="3.4" stroke-opacity=".55" stroke-linecap="round"/></pattern>`).join("");
  stage.innerHTML=`<svg class="wb" viewBox="0 0 800 500" role="img"><defs>${pats}
   <linearGradient id="wbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#eef2f7"/></linearGradient>
   <filter id="pensh" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="3" dy="5" stdDeviation="3" flood-color="#1d2433" flood-opacity=".25"/></filter></defs>
   <rect x="-1600" y="-1000" width="4000" height="2500" fill="url(#wbg)"/><path d="M40 40Q400 10 760 60" stroke="#ffffff" stroke-width="40" opacity=".5" fill="none"/>
   <g id="ink"></g>
   <g id="pen" style="display:none" filter="url(#pensh)"><image href="data:image/webp;base64,UklGRopXAABXRUJQVlA4WAoAAAAQAAAAtwEAuQEAQUxQSD0kAAABGQaRJMWpCcu/+BecO7AQ0f8JAHwLxXAxSwFGjO8ckSlya63ZOuKvSNKP6S8yYPsEnuBYUhe+0Rh38oMUmEdB20ZOwh/2zR8AImICAEUl95sAUpVkJBQpQIN0UqqJdfBV25IlybZtDf6w82Ei0sViqJb51Qk40k5AkAqCTtSpzv8JY/KKSFqwbddtGxI3hnUl5mBw7xZeaf+1uv8nSZIt6c6+7/u+7/u+0IvmPWceYH2Dfd/3fZ85s+/7SFVZmVGZWWZR7P8CpmYpY0MvCzm6dJgr2KHDTMGO/i9gapZydg/sQSEfNHCgBzxvYCrWsif467CQoxl4WMjZeQRXsIHDTAXL4IGXhZwdeKHL2XkDV7Cml5mKlewNmoWcHdrMFazhMFfAVkTAgiQpqtTOLC2DiAfz5ND9/4f/8b2/Bf7zSxm+x/e08J/+I71sRSB+r+/zA74//pt/Pf0H/VJFbDYkP/SH/UDs//k//Sf/MuiXp1ifLH/UcsiQ7L//Z5/7x+2/FS9JKWw2/JAf8yOyf9cW+P3yGNZ/f9GHl5ofUgR9Rb/3D9pschn+1Wi0bvLjD4fxH/yjWtHLCrOxkUEQIcbq+CMTsdg5urK7an9MzPqhVfrlJIVMzptMOw2A3zdvcFr3mp7ZVbL/0Rux/Ts781LS1MjPm30l8Wo53L849eJaD9DsV5V7fOwFvXRsVZ6Pq8oq5zNEItWm7oY7w8tk/4P14tS/ZETZLN8cN5laFMpbD0Au3FyfUearjdqeFL1c6ObHXkq3ToMGsLO7gmzzOllvR/MSAZ91r1ZlfTL6eYvX7Dd+cerFS8PeyqHbJJDexn0Qm8sxbNcvCbuyMjnvN1mxneg2Cim7S14/juGloO8z61aXCtPHW6q8mG1WfvcPe/ESwJLNfiPVogh0SyWNw3Fptusw97N8eTxnal04ur3Cynwf253R8/1O8s1x0+j2dLvPN5hVuRvrOR4oy251yXWxmG67xywOSSyKQPN6iljmm33l+8UUbv9Gy85ln5r5HBizar8/++lU38mkh1gNOp3EPA4vq+OlK13b3lFt9WWHaT+Hw8rmfLkMor277hbMmqh6MYezbrMZoFirOxzA80kjiiCuu7bfV77Y9vpOm5tNo+eZGS6IAPdtdrL3w1NmzTp1d3tA1kctxFwCDwjWZ0BOzEK0vrvqWS73x8qr3Wjues6z1sF6O3fUbvA+yhJtTErp+t7BjRAmCAIgof+4jGuPzZLNai+fMHfnM9XJpZPs5g2gbZIhyRuJXpaW1Aw1Upsr95B2k/uQ898xCOI2JufLsgnt6O5Bz5iod1MyzBcTk/FK22CTxWhBmI0069HdBNLF42EiCu22VSD6tA/aOU1AAp8nO4yyW11yahdGE9w5tGrX9hjnir6TJiuTqkq87lUgN2VWG6fxpotFJk3DUzyOhtz6cWemXau0VipooQloxp0km/056xf1vWgz0LQ7uPOA88NDqx/2qyrLohvTJyqItAXQM1wtoKcW0qZQmsJ4SFX9cOiFWi+Kqe6dE1rPPkiUBn0v1BV/bzds5gW79TEbzqtNQ6re9UI/7xW7WuEFAZFRRqhd68R0eEjb7WG3G3slSNw0SHRZNno8qfvBROgXO7jIOSG9LZNz1zVkjOrNLbtQTURkHGlXFH263R7+7ocPp7ounnlURYxld3yVU3qaBN0L5tRu3ctLOS+8JtVsVucEp1Pr7qhNqAEIhNOursfHd3/rzeFv/81D7QgAfVNtlp2t1/eEaTeNp3Vdvk7mgTj05bmr8tybYq3u+BmTgIR2U7pYHP7yn/nqZydDkFXL/VnWp/q+sDpdLGqdHAecA5iN+X61KVWR9vfk7V/SIqjizV/5c3/6r446NucqM+3O6fvB+nGxKKjc53E+GOw+X/YDqnUq6P4cDFGY1h/9hW+M2noM7RXvcQ8g+vVpUehhmUecBzRbHve5TdeT0/fsgLSrHxeKtBp36p7ciHp6/HAh5gUGJDc/7rVUp/peDqAJ4wiEcnRvDmN88xiqZD5ggFBdjqXaOX0/j0oD4H0afDLjTiVyTmBWyuNZt5MmYOAizDg1DcwHS8z3m8ocJiYyoFCkNvfzAchuftKPrx+ZqXWrhs7OBcm8peHVZWE0Exm54rQoX8l5QLN8ebaUlQKYmIdQ6WIBx4T/26CX3duf8hNzABZeAa2FKxaL2l8S/sfZsju+9/FPfb+yLGROTVO6bt3weuC+IsrNxz/t4xUTOzwomPbQ9ipk57PkvpUAy8tXfvIq8R4Z+BRUHw7rHsrlMrPIf46YVZdzw0IWpvRw6n3TVNLOBc0Oj9ZL71n47FqsF6nuNpnHOYBhNiQZArAwhSkWpzYMq2EeYECxXL5aVd4i85joi/UTJpdniQDzALLz6/eOCRLrzo5W4xNmsu6c2bmAITmoLptBWrZBB9eP24WS5+WcwMBGa2poSs+0RKSDKnbtaGw1NzAA2S1jPwEi01IIla4XOyXPx/mBkZarn7DxgdjWujdP2Khifk48zgsvHFhyIV+dM7Z1pU3F+tQ62S3LuYEBkY960jEiy2DSw3YXnrDMwhyxkG2kJrJMy6P9s7/zN/+W3/q7vvlQzxMfjULSUSLjmovh8If/x2/773/+sRbzRCwhCvZNgtCLP/V7/8S7uYIBCCO8BULWof3q1z7q5wrVYSp6/dTKPHz69XdKzxMIfTtOghCYh377WBPNE4mKhy/sDAsvBAI2XYY4R+Dd17+5CAAMRKxeXzIxP6xa/OiP/x9Gfm/cNudBGz0vRGFM1p9+oWdj7UGfRYto54XumeEV9YVgZt9tVlWDxDkByVtAdvo8Wy5Xl8TPB91qPr8Ilp4mn1xed0jIf66FHXLB1Ic3WS0TnAt6aBxkUrPVMckhaaTlfoRQBmQEtsJmy9Uy4z1ITIVAZG57KT9uSiDer2hNlsFfcamqKDT3X/dJIoNniPhYeh24LqSxyZncerYyktN8j/JlFpkML1EEjoOwHEpGf4oJZUQNiLzOwQk5ZJbZ3yrImkZyGhTqmmREZn88dfP6beWJzzDpGNjt4qzcfPxtneUzhElrzfCfJj/sNzI4TuesieVPFOilV7ta81hJDmx/KQNtaB/WjvirzuDQeGT7EEp9agN/oaci2GiZ/76ZcprDOacBEdgOjFY7TRwe8COLwHiJEgVv//jyfLYLB6yHj9FzVm22X5W7loD5Ips8Q+Rq2L1/VI8O2A/fdA0EwU+g3FxkavjwmZcmBqO5+gnZRvTEhzvf06QI+bmeVb4OwAdYtM3g+SmyBKe58a3HzdtNJH4aBIDlxhP5cu8nxctNtOmpbDwvJGJxSnkJMY2hyiXwIkrX69TxcmUap6YqLS8E3G7niJ+d2dgNkR8PCXXtNHBS6rYvz41H5ETG3gLwEmpx0F1XSmm5QGLTeOLlqti9OVEzdF2VcUAwlg2owMkoPZ3ebCdfvX275EGW6L0rlOZmxuvHnYr79zeZ5YJZKBUIOElV3xtRLpPIh008hUA8nbap0XvkA6Qnx9PhP7IAmhedbBFc0NxUm0mrnAZOrMLUC+RiDFo5dLlbTMSJAM3p0HMwylr/hG06OC14cY5RF5991AbuxUTZ5F3elfq0DvzowCjevUsF92KSrksG6YpFL4gfPze6TyeOZWxl1iRVV5WSVL3r+fLkh+BqxSkgZk11PneNB5OmhdO8eSiHvuVUQhuHbn+spDZ9WxvBnyqBoWhrHq2ib7rLvrOhH2uj+TTaQgTAI82S/au9nHYpv75mjb4ciD+v4WF5fn0ZXDtybR4BRkjXNW/MsnvvrUwXvJvBj6E9pJyBHS7vyZR73U+IOt2uDXEmXJU1DweiQ/q4VporYbM5u5GAeyASxgjOhPu4djwcWvGyKZEnj+m2PFbTqIGHEodMGM0PxG4jdw64CB912vJDrFx2biReTvjoHx8LbqTBoZO94edHs3brXnDDaSUd3ZqdExM4uTH6h1memBSAl4LIj9E/n5xtYfgJC9Ou4EKAvtnk00LzdCqqaneGDz2ixyOcFPH0+4Lq8MCDjW25fzuMI08VdPo3Pj05HvSsvd6oneCpoh7/+l9bO/ZrclmKUwDg6h/T7nrBgeG+FR0M8RWI1iP7W4zLJ4lqzipgHJIoAuPD5Lh0owbeLjaLbuyJ7fOqlktYBOAuEN36w7VjtiBmw/Ls1zXx+P9oqIcvbRWrYWVe7bu4Xgsu/1c2s3h3YjSsHM77fQKnRQAeA8Hs1kwGxmx5uSS+3tUBOA1RsHnerU+Or45yWqdOA68X6hetISbPrV1qrjNA6h8ee83gfwDyemkWhoDni+4Pp1owV5erQa0F3xVQpIuUrUDZbC7VdLiuH/7ZvSBnW/xh9+HjpJmq3atjU2+ftRJpoa+U4cbPSFkOtvj/0kepZqhm59XrMj24Z1QL1feTAADrm8bb6xoo3iN4zuEbHxWaqYOzr3yahitKFFS73hUqAABkQxOvneqSlL6UMSLHEtbrtWInYrJ6bXe9Jv1EyPX1br1TCJYAkIQAuqaAsolNUp2rzHJs+iYZdgLLzSobayFcCPqJrtdK+CFPPAJo0/fuGminNGb5q9ebDLklMQoTBCtPUXL27bo3qk97oUM/iWy5zCxeKZUw6rqzF1ShzKST915X3DKi9VqxckPESKd3tYW6qFVAlMm5u8b/Elx7z5MOIZi+mPyr48CtKItqvWakkO4f3x2ChQBZZjHL82hx9jISkatPRbY68yuNqN891GxcJVEs1vWkKMmrUsItfPaXTPpYD6szv9KYlpljERSM0dME2a1No9Jq8S6sXvMqClFPIzO/NkUEmgTgLbqw4pQ2l0pyy0whsLR3mG77nyqNIeGWGa3MkF8f6Fbt6LtKcspspSTlOCWk022R7HNeUWtBa179lyU9HR5Mt+pKz6fVmEkKnAKI8d2jy99eEuSSRAl97Tgl5NYPW7F5u9SaT6sh3SleBdqlh51putpwKQDTbgt+TYF00+Jh7R9T4pIXM4s3O45NXQ319k37pkDkEUS/KwJxTPp2XVNmgThkQNcbwbNpjqHGMtOCLH/MXvR8+7guBeuFCt7zaCJgkRrNuXcwXIjdYLljRDKT4d08f+27VQdO84Wg9VY8j+Ga8Wxi+y3lh5wOH7aOM+IjCkGz+G2PiF5m+JSQMMFaZLnA+NUvPhreBDFqJ/SNMTJrMmtlXpZXuKr7ZEDN7uQoxo8+XRgXNHEl8FoZur4gskySqhoiWnvlD4F24v1VpoMmIEanMUU7qXGcAl9m3qpd6+iZ7dFnSbXJ88YikFOTu1IcOZQfvJeD1oCaGE1IkDo8jioEjkTq4mHb66ewXjZJvlw2PqhiCjpMQdBVNMflIL0svQ7sJma3WC9OhUZegKg/HWoihKzMu3M1RK3S9AkjomdqP1jvMx9llp8zMMoINguR6tvPvrQj5AVFdOPCSIAy2e87iWFc9zM8OOCVpHGoGin6ug+a0UT3D1snJXKkv95U34Z26LoYpnRUYvYbC32MklTajpNgdW+bcjGTRNyIiqtf/q3kEfqxVc/3vHAlOWjVHnZGC2JzKogIxgk+RKDsfvpv/E2op3Z0+ja8OQD1i0K4idFzBxG0rgsVAhcIhSuX/vu/r2DHYbqv/Nz3MgJkMohC2u62h1FxIfLqqcP1P9rh1fud9aVkshBoU7z54tf+58loDn+9w5allftX58jozlI9vfsvf+Rr7xwi8HexhPnbjy9DKS2bf4/Sd5//KAWtCfi7kB2Wr/bH91YDm0WYXpEwAi1wOJWPQ/L653xXx/BuDxdk13A5FVi5/+C1D5rVQkK+/a5LxmWgzfIsCACLbAae//+v+CS3AHwmEChmktGpbPczf/UvOHrk9YdPyTdNJEZ32TRf/t/f8X7JawD4MgOn2Uz9/ud/xweJ5DasJWUwTprFQfLx//sZm4zfAYhgh3IxsXi3cfPBJ8dcem5DY5Zknx1YPNnHNvu3+T6J/Bbro/3SR6eewUZb5i4559FyPBV87v9+1gYCYOxGaO3ayHKQqIGILBIAb28dLA6H2npE8Iw95bQ7rB16bfpJBbBXnBZnIZTBPB/KrLRITE0+rQ/bNm3Xh9MidUI5HAbP3ZGJslsul8d9IilohibQJl0f3m23j4+HxXqxSOO+K3lLMZb5efP67T6HoKNl508sCVW341gUxW5xOOyoO3aRtxStl013PicIzblE7ZiZNekQtNbBTHVf9CHZdxKBtwRtjFm05eVVJ02vibEdpqS1dmkrukvlEfhL0KIvl5sqqiDRsXeSIJk29ftzxuumpJWlRN10UPeBiLFnXpuiBps1jQQeE0RrweY5GhPARmBrg0RMu+0YmnwoeT0kiDaTFtGWVYVBCGDo4ortY+tk1w0egdMErI3Z+e0qqn4SmqFpQp8uFrVfnktuC4D1sjrupUrH3rB0I3L9bl3YqhukPfWFaGNTejEVY+EES4l26W50Zddl564CWgDSqq5NECwlFIrFqW82Zx79RgTSBNo5I1gq9bpVw5I2D+/y0ZMa2fq2ntaatBaa7zH/b/LlvsN60RZ1EMyMBE1iGotAPJdF3+SbTeWn02lngmYncePj2hDvs4jN/tUlc+vFOPaBleeKQr1oAwDvN/Dl+bw8Z3rcbkfHzCAoQ5r3CmCjTDavlpg+PI6GmUYieqL8Jxib87kbzOmRmRQA4YkKoTX3E9iyuizFdlswdI9ELm1rR5yHRizPq84tFoUgVgYazOLhVAvkOggAUJ6PG7E7jQydEe922+2oLe8VELPl66XbPtbsNGrVp8qC5rdRXzFr8M3m1VA/tBMBO4nGKILmO9cIFLPzslGH1DBUEGlyRMRtJUtXyuDj8jKMB5amQRJOk9ZE/LbCVWmOF9yuJ8HQu50AyCnNa+t1tSQm+0qcWkPA0shQpEETf5XA0vVdNvkxqU9FYOq5C30vNIetFm441zY7H3277pl6AbR4Gs3d7PHms2yHzVmcUsVcd6VdPwXiaBwCAV5fEsSYHJv6MAnWnsLQfvZhKjjJfhsRAl0bC0Q2O3fUpo4Ye+e7w1/8Rm09ctM66wjuclC7mrXOLoxvFlkukTjIbdKNtw/qZzLc4JOAuasGuhz5NxDoZNYTPpthM6UMbkTbxioVbgi4661lM1A9sReIoVcCLeesjCdaCBqvqzFJVteCvVWGRNCYedLEV+v1hYh5GWrF5tMeM1EU/PzvBzO8rWyTwdZTYDK8Pn36+YUj4pj18Re8ue777JxNo2Hzw8H05otffNcL4qX15oLIfHAFmwGu/fCzU9oLLlpnUbJZqVVgM7SbirQtghBEfLH++dLjLwh0IwMC9B6EZve5dZMy0+Q4k70y3hnLgRbYfb6ltVbrQ2v4IZ7VCGUxaiGA3VRPh3ePaUBOYLhOsHh2LjNtBMtrhqjH9WQjH8TJpJ69IBaA2P4wKJzBxhsliAO5CWrCCVsS65/8oi/eHBTxwIo0oBDY/4VQxHD49F3P+j06FR3F71jS6In5nk3sHk5jLYCY7q3WoZJ1bW0UAQgJmC9mqsfUCUEst4aUioXM5L0R2A8gCso4pQQ/rHEszOS9AXgAANLCpKkRxIncxOcLn1rpxpsHAa+AC5F9rRSTsxhpqCip/SyEyNMNFkIAssAJAFAwfeGIvXCOxSAhSMANmXojmDswMZlgYHQhgp5lHqAlBH5AixCE6U0glupmcjg+DkGAM7gGJA/0FPyIMOs321Sw1Go2eTFmYDRxBKS2n37jUREj64ATJqKEoE8SbybBk8CN775wmoQgZnL4/WxJ47DPQz854ggRqu/NVEyCF9aZy4HlcplpvkwyIBLC7R53RmuLbDs/v1/He68rRyy7rgRnjCCubNQedmnRNxERmSbxgBWc9TbLq9yLyTjgiZi+OH345pyUmbQMCwEsft6CWZlVeal7xZMsSIvp8OnXk+H8aikZRQ1hcXlnAq2VSV6iMybwJFLU28/X9vLl141lI5frWQ8abxwXJLQxyxPpeiV4EimmXSvy1blh0h8DWIwRhkTgm2TwQRlHwBMSRCwzNikbbEZ3Tld21gyRnBM8ERTAqkzx0UGWCGcrKWkgiE3eeBFCEPyAjaAFsVchR1yeLSkBEWAs86T0QrnAC9gmz6ZUsIfV6+uyEEvXKcATsVmSNF4YFzQfIKtL09bEWk7Z8YD1uY6Bnq5Z9EPZlGB6PuwMq/MedoJx6qXLLLb6xoIg3QQAgQixSUqq+8ADiW+XZT8R26wtx/4s3aAAqAEIwHrZRKGM1sh6YPPfzsSe0NW3eQ1vBoF+JhtEWUpwgcAzH50DaxmDqSW1LIVLaLEQUVMQhnGoBhvYnyYmnUFkizUx+YtQOl+zOjQiWZQekzyJFhgvmC0rjchUq1L9XFRmvPGOQ581Tcb6aJnvZWQMIrJ2sbgsBKyX1hLTYbPN0kXLLqvXVgeLEzsTM7gBBNaHtjpmo2eLtYXFNfM6q5T1Grul2FlkCa+T1QkdVSE7RzIAmQxuQlZxr2fRfa16UiNwQsFnPjiW5Kawr+V6NDSwmBdallo5hlhfwOJj1jEmuUs1w3PDe4kjf5qMamZZATk7avYSshzkEYgZ1nYW75Bg6cj2QFtGWQl42wjAYoAQtpuJjVbxfQNWQtRMD6wHQWywyq9n8QwFISSma0Q2DID5BSw+rBcQEIk5KlajwVwXx6NWncWErFcQ2lGUljE7cpnFy/KRljXNYgRaYr0CCQUMQM0sjd7HYiQezGw3KmaRbWqrxmLGQqTPFllMlvjwEtAEefZiH7nrLJZrLGYsxJaLLLYaeLAIU8cmYwgfsbzJDiCXEfTmw+IMyRca89iNUlyfxMk/1k+wfASZcfIhmIxs6IXFYxrPKpfUVmk4mlJqlWecGjkBcnUv8xcYcJAWlVkA6QjEkXdc69TmgV7QY3bMzWYWS4BVOAKOLLovQj6xIH+T5AtZXDSyjP8GZmHKml50eG3VNfezGAn4Uu3FVOttYIBVTvR1SYgIMLMuHViPeqG+WegXT8t9XRfSYUQIfFmoXqR/6AUMjOWknPP2RxwHRJff/cnZv2hWOIvxQkBKD1DsJx/s4wsGbEY2JfUZbxL71VJa+wIBulZivXWT/RRXmSRZtMQCq0j/ABaLPsYPH5s8z5BR1n5h5NnoLZMkAuALYu1mcUd4HM3Ay2ittS+EVc6zeN3PYi8G52e5rMXYJNm9lzBCXsHiFiHnubPzpYr3Xwtz9ll9tnb8xIyFiEysA5zYUD6Bv/fWCou/Y7n52J+/PrIB2qZq/D3fxC9n8Q7x38Lc2MAjENILoKYiFpvR/pGZECI6CGUr+sVSrFSu4p1rnnTZANxf2E9ECVksRftHYixEtuiAxaF0OpRO17fpfZALAQEA7+utCJ0d0ggWt0v32uIInhmYuJejgNN6/ESInJ1aU+RM2/bDHc6saGfE/Tuex5zK1EdlS2RkIkOtZFMKaJGtP9TzhFCYerL2XlsBLG4QgmDxGXeTjJOZvbe50TK674kXkmNxQumRitY+KUHr+6TIjKQgPVmXPqoOfORTVW3M0BiN9xF6B4s7hJ3zRnC1QY/30drH4jdJF+mzfcDmwz0RvyIjgdK9JqZ+sgLJvopI9wKwvrYK4fG2iDtdscM5AaHvg/VfhsXi8QxQZlYZfZ/4j58dnvcB9s7nsEDB2WHtQrycIiHgMETEO7U2s/gF3rrSHV5lgLLrhtLfJV6UkRRN/CQe0dhzOWO++s7XDd61NbEWTbEBpGZRiKWEEMz+Eb8k/6/f/osu8a5iLf9xrcOeWhuZgQDpsLZtatNK5hbs+bu/9de+F++bdQfOYipkcUtHp7eI+YXkk9/w7d8p70qzXmn0E1hM46TzKjH5fFNFvJMCpzkpWq6yePhKFheU8ss8bM7ZnQDJYsyw5XUslnnAu9yvco93NIfFq4+aj5/I2g+L0iVOtW3SnNhs/uWv7OVt4+/ElPuPn8z38f/Lk26LmWgLYDB1wsufv/K/VhnekVXOe5HCEr1bVWpljDyxQUze+3h/25g8i5nxoskqqp/F4iENwFeXTYa3bM2zmAIeP+niO8VyXcesAWB2Ppf2Tq1gWANYXI04BIsPaoBNXnq8Rf6AQQAn6ywOlYmQ6SK+sTwTTeTl7cF9Se31bMPsEB8dh8WADtpaxNtCH4tlyvW+fRuLLY04h2lydFtWIBYNZ7H4BhZn2ibzrW809GkvCG+jgH8n9StXzNwQHSYowPgmJi0MAd4CCgYUAoy4HhYf14BEn6buXlvrSncSOdvStvMagA71OInnDvzQc/VVSTyLH1P0ZSQ5YjFpagCfT0av6TmZ/QNWOfaalbTn3CZ1YdDa57fK/FdisejUq6csThnC5wlmV8SA9Wew+OAGoEP/XI1HrVMgtTo4KYB0Ato2qirbZ+NjhvXMjUfSWmdA6q9H1XVMuczitatC1mbP4ulRf7giNRpwNhDpF2+1NgiBKD1t6cfUzAbSpMUrWLy0VWQxYyH6LJjFZiyEj0E91kHQLFahBdl8BYvlIosZC7EMZvEy/g7hZeNx0SrCWaxXGYDF8E12SFtuCdahPmxrumlXWmgSBDpEsUIhgQ45ecRlp0hzTSzko/4Zp4aXrf60nTTgTTsiQSSunHfcd+KsckltlTIypRRyxAUhnZ+t/mlymm62EhGak/0stl7BYvmkDzTtdj3pa61aE2itRQV6ORbHfY1nsQRgsZnwZt/GzajPPY5GX2d9SjWRrrxNw2pSi3UM7HSwmKwOt2jxqEXtto/rSdCz1meMGshJL/zbzGpaK0Wg5bC3mBZf+GjbC6CrVi30lbXHnAUMLuVinU7oABhcunhcAzDtwwIvb4fsVlpyhLM4UrqDGtlhtngfN5nd49pf3jYRb+fK3f5hadQRcR1Cjly0ax93zatjaW+rzt6xLxYto7OeICGnLoe+2Zwzj8+reA9q5EtJ4nM7tdk9pNnmmER7i5fyzn6F3xpxBy/944d1uXpVRbxvvph8IYuvwgBCenroy9XqibzQQ60yhMV3YQCiaE+p3V/yDBEAEO7GF9+CdoTH9RiAVuN2jZt91dhb88W3Ph9FZWFetki/g/njuD2F6nIcPBLhPaiRLcJ6pF9CeTyEfLUfJOC1QnhzARFplvkotzP9BNoWypnGZtvmCyjF4qSa5T6RHuk5p5/Ac89HuYURJwP4brjSw/+NU3tobX6ssugt43yx9zLWSoVqtwvdVHnSlN7O+FByoy+mK/z6ctxYEFo0A2ViKEyhdMlMtC0rxLdQSLXrRapllW9y6SPOUAGtvskXI940foQINw4orS0GyhxKpyPpf0RBpm1p6ddQQt2uRxWapGqGJvOAAGifQj879wjvvy8mrC23UbTp67qonY5JV2UINkpEQCHCU2J9lPZ+TT+RprxRuFWlV/FIYVS6Th3ZTFrwWZMhklBKEIKXSTJIf2vTTyhbYTyKRSGZ9Z5RuilX8nZh+n7qiykgWR89ApDQRIgQy+pcNf5W/Kb1ahbfTEWHqS6cQB1UIMBYSm8JIARIjucM4XZuhobo2EFIv6AXtAsBgJRxABAzaxFQuLqnZplLnE3voFeufJpiry3rCQA0CdKAhFcLok1di+Fc+hku5R0UpDXiLuqj9KxfJAppj0OT4e37YpajQSp7Rd5dAAlT9DZvpL1zX+zyipnM27xDv56aKvfPypXrfE998W3GD6lxdHk3xBfLF4u+wB9CjTUlVenxDvN3YsB6x7dQaUFJl3m8Yr0LxX/pSr7FMrUFJufMw1Ol57076H4Wf8f3WJ12he26zL4YQ60a3eNLFKZiil3i8Ta0X8gfb7vK0odsyPyNvvhWrHClO/c5faxDmUQJhM9TZRsm8XLGe5uXNmkNQy494AytiFkLYgHGpypJv8gH9GNv8ySLNKMjtdbRtTbLQoY/1svdbzCqK+3+GauoaKuBxYWn3eYD0slWlUS6uc7K0i/zY/BIkxBWE0I+CpGvs9QiJqW1gBqur6Pz9UhPf5jhdNGiGQkJpVN+UubrrArTC1lmHmkGxyo3ePPCLvUDtSmHMj7vOIPEWMhklN60AWhTFCHpbvqYAM6Qv6lyUlt3bQC6L4xNkogvwMSjC32Pcr7JLD57qW9+ehEh08Ws0ut1TsaWZcRbKyfmn6Bf8h2mImRJ6Wf2xWYbiy/Yaeoahkb6O/PFWe8tv6R02WT+Tnzx5We9Nr2iZogW78cg+2WXWkGWSHsLwwpy2XvbRTyhWCbxOrESk3rWvTt3XjVYDhHxLn8hNbrxhws3Odtk8Q4fWEXf+gdcH2wmJQKAlyP4gFW++If1Jl6htI66P7G+LTkUEnh92ZeYFDWNxZla+XZCR8F75R8wAbNokcgW790XDdYikEIWW9X/cF9Q951/YJZau3ZCiPzS6SIBAFZQOCAmMwAAEBEBnQEquAG6AT49Ho1EoiGhJiUzCTjAB4lnbvgwHquBPgDL8JNdQK4/rUfS5Dof9hzUXXctt9l5T/H+br0Xfxn/N+wV+qX6+9eXzU/Zn7wXqa/t3m19cL+5HsN/rh1o37u+wP/Gf6J/1PYA9ADiL/1B/Ff9S/mH84/pf8x+PH6zeyv6l+f/wfy0/cj67sHfzHc3/LH8f+/e5Htp4Bf4//QP9Bw0ICPzz+sf7v1g58f2VqAfrl/yPLV8aPzf9pPgE/j/9T/6v+c/JT6kP+T/0/7D8uPev+xf7T/xf6n4A/5F/P/99/ePyj+dX2W/un+//wR/qb/wh4aeQEqHUyPUZh4xHTYE36JeVHwwGMnvZVc+lpCvisaIvgQP27KhkICVA8V/RaKNygzAYItown80WG/nFPzQxnkv5PeVrhaHvlGJUir9NvX6JiXOX5ASodTKhiJ2tQKSbB7Ic7vsBjGJQYHV0eVBp1aJD7F6e/HkSBY99oknBJaGSt+w1h7blOUb4V8V2CIrkxP8D9uyoY/jIRf9H5y9MjqNXaewERfYSqiG3vhr3PHVez2bAn33tkZIdG2lFL/l7yIbHTkqOyqGQgAks4u220Vy6g8hE1DtNF8Qfs2VMhtC87NfAOhoeNoxLdi5Te5YLj/YrmvZCcHUMhASodTIiltD+gu2K4SYpFFAYOXBj/Degw3S/4BXHD/HLtn6rumOAAjBc2inM7XwmDNv9WaL4LqZUJGMQY513l5BrkOWElGW9W8dTfnvCj7rTN/7FEzxBW0oiXSE/aB8MiZJq+SaTbKoZCAlQGh7U+W94zpFgoaQFaQDeBXAFIV+66JZGaJN2zrBr9tiVShv4JurdiuYM7BMjhcQlDwiM54J7pHqIAuplQx/GRNEymwo9fqpKDcnkBfHJ7Md5bZH5etIkaiCY5fcImW+PmU1XnQtEqR2xauJR1AG/mwnx9XbR90yj0cqGQgIwLdb9sqK8yEBGeWKSfXv7lSjW2LjD1fGTfijdM1c+7/mRaUrL5EIGxikQ8tlhOkXCAlQ6YVM3wg7/wB+mmOmC0A+cRlMswVKghllUX3NQwIeq2Fya2bkNRma5mvQQH11gXTUXU1TyAlQ6llUR96y9N3snZFB8JWYKBpJ5nvfPZySudku6zqIUMQBIhke55okKJ1gyn5ekVbW29G2nkBKOhaNB00l67rDB46wusPs42Odvn7m/TJvg4v9/q5PGjibyizqRghvo80bPUt0cJ2hI057sPC9cWXILEAmNHZJ5q1qRpw6mRoHJMZ/uel/lZCqgcLkqwZiMmq45KhGjlv3sMWsbKRiigIz6bhzkfLoWP0tp7ZWRbmwdnvby8ybc4GBlwoS4cRuW0EnJWK6NdYTptc+bpuFoQVnvvoQBdTKhBigJKhgML1b00xXZ7kupGynADuWG7q+bv/w6v6fLil2/6dUDJrciMrbBIDENlf0aSdXA75KDeoXp2pvmRspilYNfrI5d8r80MRkdz7+kxbhggX5JTb82aeQEo3cSLtXVE+MoNHJWQ84DOOs7QGWK7OddHDFU8GrNqsnF0d7tOxAaIMfNDVXt8ziDNcJRL3fGw0cLob1+K6J+rOFOFEMMCm5wOcrZ1nmkYt6/HrmN4eUcJBkZHPpbjBuQgJUODXWOUgyu7yPD2W0DolOsik9wtge5vLovCPdEjF/ZOXkKMTc4A/di9+QrsEaYG+PtJfSQhL1m/jd0rWfX9IhzjZeGt/xk2sxOYhU9iFcpdMTGSipOFK4xAb2VUE7mNPICVDgqgvrwwfSf5ekUCviq2nI3d7z6GHmAP2nI9mDsptg5+7OigqpuW1XLeyoqHfLKg5yS2BMvH+HJr/gG264auLZIeBIrZ9t7xlqhEUIxfTUV1RGanxU6I8D8qmjFy3B+669nCAlQ6aERHYDIdPyFPYAmHUTioIW242/ZZZAAnBDwRe45B3J7ZUOM4pX5qDK/QvtOovU70Wa5ENLkmgkgcKgZOBMwL+mFWOUwaelrmrEelX3IAC9CpnGCgmBBi9U0TqZUMg8CLAHbR3HU4aKqpNklZ9fHbsG1gtpD0PIO4NG9YLs758G+l+QPOYfJj9AwjEIc5BKs2+yxFsKow22UA6wkLHmzn9VQVDJqXnZv9OyvPIJUJZoI9bLVncrtsUsXUCbXEvynUOplQyAGt9gdSs9gl+k5+UzUhTcRP0Jk53oKpGh/ERfvnyFMCh47nzNAdNqxYB6T6ALOY+3P6XQJZM62ghGlkF6t2LlHR+H0MTb7tyqrq85DKe66pPvjdZpKSqWTakytx4StPgft2RHaJ6mKVFfMsIOEswG6s301P+V7PCwyBMBWLZO+XKESTEI2RlDRshVWEYyPOt94UE1hYGLq3O125n47UnNz4GVbE9u1a3636c1F6OCL/ol2CcA8KVn+leucICVDqZEhugyAYvGP4zUfE+td3FyY5LrVEk0llEmuUfiMK56R40EUqnqYMWuiD3RtCAMPEdOgNPAZ8MSHClsYH9rDKcnbprC/ZEwRgDezChZtLTdm2mi+C6mVCNHU54sCwl32Nj2fiUqXF1viUcX2pl5jF6zvuCfjQ699ehUr2dRPwMayrhakERX+tqq+3LgcRURMbtVipzW3+lFtV7iucnUMGnkBKh1MiO1m68oPgglt1LWFuEtkf9Z2quisuWwdtm/ad2qBBTsz5infN1yspgtRfESKaMYRs9VyJDW8LsvSv8LQvY/980XwP27KhkAbbob2R8W/mTfWF5gejC9G6cpx47sAHuvk6Lzrnyu6wV41TCp5Q1AHQi8bWw4ni3ghulFwDmmt2z4LqZUMhASoKqE/7RL+CxCisXUQwO3pdYfMbWqPy0CvwM/fdn/HLNAFQyEBKh1MqGQeSoGM1JZfa3AAdPW+g5xVdo+XfyzeBlv7NBzv2QAAP78XmAAbNGkuA+aSx/i+NJvH9Vok/07Q2vS3qmjdr97zhmHfZUjy8SmXlSc8V59W+JYObNe73AQnj8IF3czsY4QovPsfVIKdn0nfYuulPziiKFuAHs6Mizb9h1+FW64TEtbjdl0emUVKrSKSOz+ABv4r0tk3w7v+sYBLzBQvsK6P7JPpI/KrcapmERg/GJPcRNRgufYvCCx+/5JP4hrBVO9/PmrmuqOWteqj/lSTaOfgS9lBgms9JbfHVrMewpcHllcMvuJ55DeBiESopv9FqNMBkSybXZhXf3IIlJJ/4sjTPAABaf33AED+zNulmEnbV5jyAx//lQX//MW8G73fQLyR/Zcr1X72V/LU3rFEsJAktBw361CQy5v+rwPIre4dY/bPojmvWXVOD20pXlbOv9NNmZiTC01yNxW9z67ZgA2v5+I3rphv/JW6wXLnHTMQS+nF7KHZQFsMBH8f/SVfgdcw+NPY22USDzy79NicE3z63+vk/V8Sig31a930MxJ/0bVx5P+hiGQvF5zPKEvTE410f64jD5GmQ8Q10qQiT0geoqt96FNKGHl1dDQ90fp+8ezjNOLCNK4Osk6yQyR7qOOujqQmolsB2ipMrEsEuPpZUVDrYFiN3dZCG51In0UK9eWncd/zecofS1d8cHDry0cXgmELYSoOfIh7uOUZQovBY0ibLfbVwb5j3RNdrhK2AD1eDUZi2w2cIcLhoOQ+531T6Fc/jUTyPbFORz8uHe/FO4O91f6CITnRyxfLZvb7Vf8GIqMzfITH6ME4cBtIlvVGI1+EmsMuSBu6AAAA2/1xyJuuZ4fTFU5oYKnGMqZqeAtaRC6QYuTCkJVnt/9ADJ8bguJlo3qha33Nbh2UwwyN6fTalRJFSdFuIfN+8BrtBNwFVw3sOcztuQQJijLw/Hx/ZjUfX9HS8ODFzU1gT5pyJd8JiSb3Crirp4b+cIgXNngEjCopnje57fljWSxnIo8WGj5u2Qsw1yBs7MIfp5uscHp3UxIgN8xPyOEyZWeMmiD0tlSwW+sD9Y7La08PbN/8RhyOAEYQY4GnutulmOxzdvsJwzJYI3q8RrjS1WSLKhoN7+O+94j/cVXUSHexlzOg3RKFFnffvaIAE3yIjl7sotY0P5QeBW4KsuNe2IGz5PQeIeHvDYg9MvYVFG+/pjXP1HH0iThuOdcXote5gMlYQ5s5Rr1G0sLrGaxdWSUrbczSbWSGjUPqK4GG/GDKbcR0P+f8WDhr/t0Oa70CYThOIUttOk9BdNb0IOhWJ9Cj7dsI6Vb/tF3dbqGk+Co9X2Su57rZEEYMYX+/pHxFxba7NKFHM4cSzizi8XfbTY3RQs5obA5J7hLyP/qFrvba+iHMgOJZtwmyTUiEhdMmpAyfrRbd21cnzNhNjDXBoQ/161qA6Z3kD7A//oFc3+Df2TaXFuuFNAV34WkXelmyu4cVsFigOVsB0oIru8LcJIAAaf5Bbtfop70bV0ty4Khb4f9KKTxtkLgFoAPvR7pcq1T7SD80C8qMvx9utpeJEH/3mjuCnE17jKOKshwAvpZC2j0ynDJUK8G3sSgctcUiN3Vq7u529Z2aI1yp89RWhYjBeUjlIfep6exPBXALkPPAu/awSDr0X29Q0g7cAar2k+1R4Im66d56Y5oMvk91yuTjh6Y6BWe2szMCP6JEcgsk1QCoqZ3+A7wpfEX1ihOQSFHzmDybIeLluRc5KdWhyP9VT0KfwQ8ksZFqloQADhnssx14l69dXI0Li088nSdIz7peSU916hSDAmzKxjqSp29c0mUM6lp8iWQnOtPY34TjrAWo3dsRRrD+rJ+Sn/NgoOY0SJEyy5jZTwbfkdKwkNF5kaemDG87DLUkEY3BPXLVg7/JeIZWo6x2JI2Tbhh8085TBnj+McKB3CtfMPxIVE/58QtPJzLA5n1dy7/7hm9ofhqxKURXPSFqvuNZSH6I3AeLcLF/EtM/AAFt/hUnWstTjQDfNYgg28PGXKVl0+sAmBYbXxlDmQ99Sg3JL4NH/DgbGVIFTmsl74864Xh0aH8D65pFNRHfzB0WxcI7r9w1Sr+sHc5XUJCwkgG6WnL1eL3TidqIaRU3kz0u/U1W+YGyDTKS/iCYyeSEzFQbXGj3g8dBpldhDHUUTPEm63JArXFljKOyLr+xr0gKie3ALn/U1mpVwjmgqRG1NFU2NeYWqsIcWJ53Q52zgyZpid0KYvIfGftfXJ6KLGelOErZK9VS+DyfnegknyK6g57nESUKbqcJJ3snRfbNsn6Oaqd0kS21GGTfU5AFJT45grSj85HUaSE6FXpPacRKgvT+xxQhqE2qgGAwK0s0d/y6zP8dkFKBHGtnnxrcpYZv1SLBTGO83n5ITleZgxIA3+nh8mgPcFetoN7i7vNSRNAx5oye2Wc40PKlpdXxrjhbJfqHedH1sFwF3xEB9OjC/hmwAAIz+4h4xggQ2o7shC5RPol40dJtkN2+i1951izAj1WIhfUKf4iuj0alhggYRk6f+My0TE+1fx1B2dYKNB4wY7hIhRtO0kzf9ur1RNeC+OG3To9xG5KyzTPQkkPIiOgJalTgRnL/+/32LjiZBbt0AgaZ6rVrWkS/ojAEwBMVw/q1rPbTzb6xh8KFM8L8czPt3rN4iJPbWmfucIxsMHpPGdccm3U0ep0fu/tnz46NcdGcc0+t7ZOf+MPmD3XqF0lZ7Zemt4muP/MoopKgKVDsBAUOh+gc9+Jri2IBoyoRDCzLMMSFhATNuWxRkjG9+RJyjz84nwd5+NUV0e4Ndha1sjW5obvjG8sIyqsQHsURHrjB4oWHU1R7AVzLRIBFtLPn17pDlnNu4gm+InolX/FHGnN5cwulVyZXcJC2826nVhLeZ42o0HzLoET9C7hJB55UuW9f/lpof/t27d0H5l/HCtAD06ogABKfpzH//6t8FVj1mWinNX3Y28uAuhngwL/xetEBl9Zc67xkShN/lYg2wXwu++KC/PflKuNSRz6fxmw2fmpT9Xp7u2o6IC36Ok3Gp6k+hz2tOZ0+aMSRxL9ZuPjtg/wFY/U2d0xqeydpdDUllWDoYSu1dl6Y814+luBO2kX4uMYUwkzjASgx2fP0NXdioCj+AFg6ynCwTCddzAjMEC3iUNlVF5udAX5bUV9Aq3YiV6ZNaGaqmMp3nsqh0/WP4mU/5g86NqBztgWjKxksNg283qs/WhPijN2UguusJf4wKJUUIHhKJ3ZwcsCld5lv8LZ3i5tu9vGC1AXinopQWyfH+fshl53ewxCx7Sh5HGjhn4DmcFQTZA8j742ArSR6h2GISynyhi0BNWyuF+QJw9eVgNAFXvSX7tIHHghaXNlByzOWzgLaL2BOKY07dfuxBCIfS1pJnHcWBwaoTQZYw4fnvm6B9lP5txJBc3PgZACyIvUB1Vi3R4sF1j961NFfLZftvxQ5txkP/XQ5tVNGUiyEswgg05joH82UH6kAbex7TvmukXuXN5UMY8cVVnQBADb55+FJhTlx1VjOA0XUj4WviS0cAvbmPsasxtRBSmV6taZ9UfYuRbt4Sav57jUFLXn62qvgPwjhYXs8x1MzP9xNXl4wbFzdktxUIsqDei4GnyJFCK8lt0scfQabB5aSVOoqDQF2dSDbPqsGVPAjn48qfDuUrwjTh9H1i5kAqy27H6tmDQUz1s5PF+h9G2kEFWX/BbUNQsPqGVABl+bA+Ug2ZeU7mQNN8VzOdUxbb3PxANWhIEip9oBr7x9JJz63Hkxkkp3igcUmAjFf615PAJ/L65qoQ3GxvOrmn4RuG3r84fUFixDw5o3Bv7J2TkJsuyFV2GXwmtYuCT3uXBOQett753t9QjkyoMz9IWv/Mcox32w5aQQa4jO95Kl8U+CD1NOj9sZW93f2E1UkC1SHzcP679T5HovoCAKHyfCFWpEZ5a5wD2CqbSf4LTSF6jpbL5+M72JeXDVe7I1XYt2eDiaid8HjGtmsxoMerE+282IC3uVRuFmVtbZS+tphvqPNJ9p7M0REwcNqNhftktlO2Acf5V0AF3J3Z8Xv6luuerY6A4uslhY2JXL/QA1WZXxLXBvdi1SE1ENZMuO1tI/WMv4O5J8nV4TXeji/bTt6SVggYxW/s5bv4xmpRTS14tmuO/aFMbd7b30sOf43iqcV3fY/3xAH5Gzq9PaLxRZxyOygX/MTB2tigoNUCKghh5ssYhn7lzQjeSm0kjn4JS/lSLM+u+dr41hhsGbfJVs727dRzWMMvxbUnrBxSrWmpHuUUW6HLzF04dB2Zpt68EmG3ylX/nPjpncmHVnasqLAM1dykm7/S8My+hJYnAOJxXhVJC7lWjnT4kieS1tnZR6qrVqnrLyigtibtl+Y7re/Rc5JGZJXz7pFScYwmZH2mKXn+aTdHH5NZe/SbdL85LUgs0IqFDoggRO/hhXTv2XffLZamHIhwj+9zyUit5T+wdP6MawLUeie7JKIjWLuNosUxbAVSEB5dOWauLODTJPZTgzkNaaIAViDAjTuOKe4xbqXc6wKUMbZbeGQCsXHPQUtNtxDVs/MgAXf9NRZG6Qg6OxykP4rnQVd4P5jIHRduyn2hT4TQqjHHj1a+l4OdYP6j98aq54N6lceYWMjeucEsQsXXgbG84UsVAcOUBPe+uTwtoYYCuoN1LuCeFUiPloGfAqgs8cssYq9zK0RAY4B2qdLvdCL4TIkbL5k0NMbROHj1RwSDgNHLpuk/QCqCTLGEuyGdHIsfC1xYSevx0qu69d7wjPIhFyBcQJ/X6QevLyE23KdI4yi2DpfcNT5D0xRkdDxSYWunMpRgxhaZBwZFtOTgHTfcll1UyJAIfVkmaZMVhTvkz4yCZQeUicBc72hdAN5H5Jhb07M8xPvZcPhgEkW261j32mQ/fpXaj0Pvzd5zVOF5aNYASpdWzqDHFrgR0XrZZJCsyxRx/nookmy2qXtYh9xbb891zCcv9BBb+P56dwmZJ6E/2sKr9zfNcTqk7iv5Iq5oDOA187oI0QEd5QUwFhzyLjsckDMNYswXhhjZlYoLPJzad/Y7ka7w7FvJWMoW4b4UoNQzh87m4PSQspWcw6RMdeJihSReLgKrxWDFWX69fs8OK1wY7JGVLkecRQoKzlOUZ8akyJcVcbv2Kgxod7CsMjtDFqge8AULACFEQL9xLWNm/Hv0w8iIkjQIfR6cI9/nJkDHAhwm9KK+sTWv+V/aSJmha6X7GVg+oJGW8BQP66En6pgEKjo2KkMiA9x1JHA3RoGp9nshBuDwqb9HAXua7xZ+l4tIKSUJMKbbOtYkg94nlqwxAH4CqN1g+GfBslDIKDwp8aZV+7bQ6i9dvIbYAONc2upVm+OQADZAIVKihBi1615J/x5fkrgF16VxRdyRGluFQdYteXuA+xddrxZmR9bplhHphtu1mVi2LN91xppX0q/uxVa+s3aa91mmv0dYtnSsowCt4YFWKSHtCkGMH9EVhT/ctZW6f7hzPE7LKcb5rMQP2iaO+r/BQicYpGVT2ce8sF59sL597DvmZbGvmW5qVhS00qysr3k6o8SGhqmSr88WXbfOvrNEtqkGyTTaCWXk8+ZDvQo2f/uOkPZ2gSgPLLX/btLWQTA8KISwn/UGWqIRcvp4lRiJdFnp00XI2hOphQ2k2ka4eTHIRWHJWN2Kchi13L0sED0IfeAipxkNT6nG8L7yVgEOJufKPxYNfpxfApn03SLeyIXJ8MluYQx/3jULkUOfs68hjtpwSLSPRrjNBl/Ze3PNORY+ahcHccocUPqzwWRIPSILHxCUECGBbyYFoi3ryvKLkaP33fQvO6UoJ0KwveLUgDK6cw+NajdthaYaC1G95BSV6s4thUUXWyVAQ9ENqkpJF1mPzat+1gNRAVuFFMbXKVmCfMUGIyH6KuVYqrr73nedZaL1aUvTOgUiX5jqcM9R1/8EBteRk25k9NSBKv4LGTm42G+APOBeSRhz7nxd2+jdC64baICtF9oTz4lKxVIPZE0XsRL5Un9lKxe8vhICP9DQUu0kqqk2s4CEKmoWWJVtLTB8db+HFoOyiVKbhA1ezcVcWk1ENmJUVTe+8WCHiLqIBJ7mZiqlTCW3uyEDQQHxViLLTPq0+nO4GzqauhJylZaVpLqnd/q3e0qLNC0CZY4gwIHu8qr81RsxG+kTv9ipuZyQJ7HVXp5vGgt1q5hqAKdrq/aD1xjQWhm53TJXnqzUJBHQDSXDBBudqEUEVVgHblBUPTVRF/KskoXATZPFAjXiQBWz1yET852NkvqJp4NtMWTJL/KpdQEiXgLg15j1WKEECHifID3HxEZ1VZKzDzrhGnQc7u9EyMKjn/YDSYc4tHDDDe1meIrwa+XYSMM84Gijb+J8P6b7NdbLekGToDABh58sKN9VsW73jd9Bl5206OarPsPlpfPI6XaQTonrzJP/+eiYsvabPRwOWAVz5bn/bZkUmDi1lXwTC5m6G01E6G1XlvGQXARE0vljMH0HdhBrmAcrzAssQ9Qu29XUcu1lbogeM+t1QONPSw9Lc9MJ5Zz4CXL+kUMCFvOLmlLpOtxHL2hVu99XdEQkSx8sqf3XXfrEnjX/qhg9IKcjiXsC/u6ohyLdOq36yyQmcSZnb5X967KIYqS7SbqE8cu/dfGSYdrXa029oRV5sWWe8S6vYgP9zyHLp5qr09RLMByZZAc606/ADAk+p4cem/EDyxCv8Dfvwk65KBFz2sRbAYp7inJaYcP8EwFTd1C7juZDZcAC2+aiqImhoNKGJKtJTOi3xCWfYtvqL7ih6KMNYAmXIAfqJhokEtxAZ1EtZ2JrOEI/IhHuhoLZeX1BwsJSZwmpoAiZ84eVWbAHNyELoEQ8O45LuiQY/4qyBtPMhXaa0tIlqTzK8ybZVrTR+KWuP9nfvNb1DlHLys4JqJcC1fNMlZpdzcBtC4ZwguNCYD9JXJwJ1DAmuv+zp9DKLd98cWDn2uPaIbCAqAVVDuC9okGkrpLS8+ijnPqK57d5o0QtkElhwK3zS5teQBiFIhTJ8PM2uKnBbMhreQAOtOy+Q4sSrxH6f5QRpcjkrWrlXrEK2U/yk51LHGFbeWdQ63v7J3pxjo7eCiOTcYk2jdkEcb/5f6xlt1l5rEUdE4e25M/1NTwKyo7RHVy89M404DlYof0D4QjkrIe0bPTHJOc79L01h8CltQHeqnc+a49hJFXxpztsbMxbbBGXjAsiRp1h73cyYWtOPD5d7SxXpk5mJrTzHvUSxkqyzQSP5ROYhbKxLo4/LfumpZXynIAZrl+jNcxV+w3yzru0qj2D9+ityFeb34wJHABl7OCPwb5QvwLvF70XAvXI2VQvlfR+0yixWFK/e0zYbKhZEYEtTdxg6kBRvAg+OqQNh4ENO+EcJkZ309ywmJb+W/qS4yfhpPu9lddPzx93vQ3W/yDim3Quvg3y+RGrFxF45OUpEEigTYa+ou7Xx9mWtGiz84gJTBFVcmi5uw20aC1MFAmm3CcvK2p3Zs9g0/MAgBhZrlkwPkZujvHF0pIyP+wdp4Ik2xQOvoHF852daarTzdnqC32v50a0izPrppFLXNk0ALHdxnJRNIfmczc/Z/6HN8F0eFAK8JyX/VbR5CHP56hp2j8esBWgluSCZqc4jHc8BqgSla61G7aYKA35S3PKuyUZxoI1MT0oHwxUEWNw9+ee9DjWKk60a3AAtIYl0rbhRrrrQaVdUdEOmOCnYq+BujawFGo3xkrVaQXh1TZXs7dxtlBAlYuNcWVLN4VZ7yFOACG2UhU6EliKuePjtJg7eMKwBjfECy/FtyC3M+vWsM7IIVYPDHOM7H7gV3GxsVOxQ3cmVB14d0OPJfbwiaTubdzzr7BlH8EjNRF3VHWBr32xTTxBF/aNmR3dqp1EWIB1N5/tfm+xP5r/J6Dso4f6UKFEGk6vr+VOIFsIDhcbF4vio1ZhE3Nn/d+HAWdJLjZydqjYpMbL8SqrEAV+/2lnWJawLhayxvnnCXdHhzv4vlJQZKjCq4aq8/mZihNmbXcoTS+aNLo4lHkA2ktY5aitPW/94EHCROk9W5P5zQ3zb7XFJZDI+kG9hiouRHPAscAi8HXlDJyvUP5+215WFcBfEKVxLsRalswRdZl565OONZPlsxHAsB2BYLZk/CB/p0OPQLxbU/1Yb3lASQl7ZDdHQtZ/xGKH4WnBREk5D1eUJwRynjzcVs+k/FXX1B3ZXiaRDoDZLu7mUU2wOspUNYU6dicQAb9MApChZv52wQnZBNfDa6vQIhsZtiPe/if14pplgRte4DSG5IFB7VS5EVjg8eOfgeLctjX2FkErcSaY+81HS5Q7N1ienXIGhE4T6eRtMtq5b+VBTs852qe+srMg7OXIuEIdRUusBSV9GlTqmroW5GafRN2p4fHejl1MovDxkK0Hp4BqjzutYrjAHLHeh8595wmBzKIvxeyC3TkWpqfTeR4vFa/SMjU3z7KIz3Eg8Zc2rrf1XIn8qt8EdI7/vq5YPm2VfWGs4Qnc+MbBYohgC4YaBt3TJwJwCu2ZWYvJzZgPMroh3O33zVx9jyOeChX9D6YIVGHJjTFcRL8fWt968GSWXtm9+CeU7JRCOMHG1ejJYgJ8xElh/+dgdhpzVQtB9/MnQHEGi2pWlOL/bU4oXhXuCIwM2IpSJWOVwiLQKnsCK2gtGvwY0eTrGZJPWhkknD+zcs+IF4NZpaW/00yQHqKLeaylIg2ouA3yxt+iT5KYDCFUEpLHpexDZdrgv1qQmd6Kyu6l/sHSgzKwoOh2UjQB37H2d/0t20jl3VKfpVV6P1qeQIeNlwp6BqMsTWwAY9InOG95CL5jb373Py4V9ulhyfg5qaknz4OuZnHC2yuYBqdBLMomjJYiepmvVUYMFp97j6HZfzeohwuHfWhg977Ypjv1yxE3Eeu0nYgxDIva3Eyrxm2LFYgKlGMwJ1aq2Ho/ZYc1aPJ2fElHPxVrOW5GMWoBU9Fd3Fux6JzMSjEcnCKB/NAz+cFkl9HksGO90TLAKm1wD9eCpt9wHsD6G6pwk3pkRTPC8j993ulASB54ZYa6eQj+4zgFbFSYENwTguu0uxzJXIRJbMcPpIbIsGLacj63azNczLUKPF5jB5FPkSzBXz+AibsaSF/mk0LsajE1Z2dvjMTHh0n05reiMLtKM1GVZDWwzKt1omSsFt+KFX4ZoGsR8Fsicde+Pg81HNL2dZNGtnDFNfkVqNL7YFUsyMivy4gc8Y/fwePwrcFWFFRS8ICqAFo97z3+ut5GW10usfe7Zii3TVQyOAw0hiOP5z3kcGd0KS7i1BS5ZW/s2v4U2htppIuC965GOFeQZtgB3fOwXgBNNwhhn5WIxlvQHtuz7R8oAK5UiCmJASsoDaLWuBx8VVf9JUp7/jJHEJscFcp6SdHHk6mcQscc8BBGhxGhW8ddWWq4Y/5EJVGSnio2EIcJk3F3UDnbuQBYtHF4Cp0d1GtE/it9FYopw4A9hDXElNqqjTEqE87s1GwbmLrrWBbPahZtENLPr3MdYR7xHaZ7c28t4xK40GZ3KpZnHDivYT+6VZN3BP05VXnj/Y9xF3eKbk8kX7K7bXc4n1AabEhcdHvWKGmNXgk2OHwjCbtwZhvRxyAYuq88qTLKcjtx40ooUtfeByj7Q66ZJrq3CP9yGP2awpl2AScN1kUUIavEpUZaK2ZF8ReTkrHtDITQyZXlpereYCtQDZLU+GQDBMMfeIjr3xKV/kZNJ9P8rkHaisfObYJkU2HmGwlwr0Y6aKX+aCqwAfWT2TovTbcgbvt6gucruetAEp4/hICm1hJydHVERFa9n46WC8s87E6ZIEChpg0WwQXKldEdAvUwYxCqhEn5mu9HMnrobRzhS/5MtYHBYbQ2FqqN0bD2UuRHd4QA+BcA286v9aHjLklXdIR7DJYNZHIlwQDkxIpFKRurLZHCl5xKs6odNNgzkiC03PT6yJoWTc82GcHgeBtonwQQaHTutisJspdHh4hIkM9+PO8QUCIE/45lKbeqI6mWA+LSvt+a8wKcwVUjO9lf0Q48lmSKjq7W6aks3x2T1T/3gb7eYj+LlIe+mBc4+m+x0UEbM33fxaJqlP92w/K447lQpieGuUNOonvDWpNQPLoWth7MqMeEA1tQNNU+NuTcjMWwNzOxRhfm7a73OEWvZY4e/QDzaA8BHTMfiG5/p4bG8XNOngA9nrrTxUoZ30u0V5EsQWrbnHKroXx4S0F7cAZ70yxkN7CPuk46ygZznnIaAFxmkBJ5OyZ11sK/5uBI57dAXt9q7u6oZyCSzzY1qHghVyZbdg7h2M/MsOzyP/2eQNorRiu//y/svBuwd/Kfjw23VU+NQyrWNAQwXJLe2c4eXqXp/6EyF10JZE2m8i0PT2JpzowrJIDn0eTU6FEx6htaK/pzKVNxV2zP8v27w89TbDl0XZkZ9SvJlbt0V2dNqXn9EFdOVZ4gQ/nZmUsPfAeUJw7USENv7f75LOsqZwwM2WfYOuaeh1StwXmIs1kaw+GMZfACv67yEXzDETl88eIVSrhr7Wow+bUJrZN3M+kdSbgOz+aPS6OL1+vd2JygbO63eJALlWZvcowz9LEnKy9EDSLdZEY4U6urv7HHLeg/rkq7Ou9aYwbC7fneeD6g9uRsf3V0kBQCiC9AX2sShYRgwJPVOvxdg/SlwNR7eMen1a79r1QXSfEblIv6+5wwhRbMYoVCH6/GGi/h2NLXZJapNAiuQl7ww0KbI4fnmSMKWrqYsoJ8ppv240hrAEjImdWnr4fOkLdbu8Sw3To+TgLlvCYpWZsiBM3WYzwwAnId4pUCAzgcR2FhomqOqx9lvbixV2A9ebAM6hGL5h8KpOTj3OrkaF51RHMFaEEeSViw0orzdWH90YUR1rniVuXtY6tas6UI2XTmFeGII9Ayd0hdom17GskQgdkOIJ8EHmnftT4q3waEyWfANj8/drYvIY679xWRaRlgcsxrBXUml4WXpBhH2oPJcqsGuqDR82s4yKDF/5yKhEKwYhsQHAizBe4hKMso7vO+T6DLg4DPnOuAtT7J+4KROV4ItX1B1Iq7A8KxZWdiqv0mIryTkncgdF3GNyRADPN9Q9gJ0uYhLGL4bZFtRlEk02Ayfatu51tD86T2jVV4ADcWo0ZEytn6+UtTa/OKU6oroEUIXpQBtMexLfhEcItV7hxlgxBf7Jq2UBgrJsIS44AbxA+7tZ5nv56HIK39/sbDZTf3LuQvKRS+2fo3bJUS03ORpiwYlgxIIiNJsPKHzIQoxUfPEZrRHjgW6k6wjiRhpTSW/HiiUeq8CwWmGqaYlj5jfe84tRkyEXVl+8lnFrqdLF5X9ed6Zc1MIEbcCoGPIgkUq6wiKFAA2nc1BkX07ivseIWJSt/swMGaBZifwhnWoxKD3wlrda2P9q7dvR4E1tl4lFEaDQW20mMLUo+wxPC+6mn3XCn29AozOThm2PJ0EPWsKE9Nb9NrQPAe3H477rsEaHMz6LdZYMk41i2kHlXCkXpGp3qTZsWcFzwDfOT3WQ+TtPsjp1OT3zATBQDQMWgf/ed99/eXQ+GrcQYZefxHAlgYwv8R9AUf+lsr1fe+NX3xwhEVFGkGiHjZ4p34ot1Mu2/5Yt+VmUhVUj3ZBfMlYiUHdQnKRVLdgJoPy133Oae8yKPYkFF0hrMibrvCbbgkCj6owTMH4dAvG90IylfTVkGbABgQ0DI3Y8Y2Cfw176ZN80XrTkfB4S5DQr+eHRGX5Zjr3Y3Nf1+uEMyYY3Hsy40UW9yf4pUjgVKsK6k1cg2/kKXPTJbJs6NNWJLzmbrjxNM2Yy9a3dITUcj0hISZAqOctLCXtjm0uwpnKuJ/R6VVWkZVqlxym1UZo1i1hVgVplEBFc+uWucOVLwwAJ+3QONkN0kfRd1CUmiyE/guQg6Y16JGU422fov6+vUYE3WroQiQqIyeLqa/i4UPFnLT3jeZY7XhIDIAPxM9i1szfzerY681N5aU0TLS7iqCMLtB4COCUv65mEffqayrSgofBGKm2vz8pED7sCP3P9RVSB680jgiADqlyda/QUW52vX1VJt03VRW8Dkleh74il5uo8ZSwpOCWxO5QJvd7w/vqfOzCuRzzjEd0UmcTEkQEOQCRY/m16UUFae5kM9TvyNuaoLqyzxWV63T1Jcu1LlD8QMaq0W/V5bljqGgYq3NVb1TTN0mDVVq+2Co4QqSle/RzalPgPxmVWET/vj8AWkFJmmrOm/BoJQ5AB9WNzhzBaAzFlfqOkaIXerrnCYjHJ3W4t0+AYGe9l32oM50yP51j83hCAvy7YGH7zxDeJmGM9f30Wu7qjxY9GugM7eGkPqaMjECY1QtjEaD8cCrqk5WUOQIH6s1/2c+30RMn6HUMyP3G8XJcmeX7phZ6wwXCxJAJd7+GX/kGmqOn/FOnvIREgfe7utTFCE2eb3TuAP6Q/gmTLBxe8beZxvokN6++4385iWqORKHlBo+0NXDebtJAec6/NoqjS17pGTPHgEVMRNasiJlAX9HD3ypKyT+lxelnXz8+FVsML5GWWPYRE/ZJMfhDqZCXeOuKARYcjduxpwcW1VB1Gw5UMbyVsZ60x5o3RvLYRl+ikzLQoT2xRbpWQxpE/QDPAWLqNlYd5m35/c7rYd/GEvNwSflB9os4uEIE+mNkkR0VIZomLvKZUdMS1hUBHKqBmQjgOWfIjUuHxqijdekZuZsgfrffMSO/PtQLbCSC0GUAABozPoPGVx6cSWAbY0T/SdjxlZQLrKwA6YgFxIpSqlv8UvuloyBhyLPduuuL9WqXmLpLNvSv+eu7OmLlUa76cC+tMxCSCK/H/EX/HpHEKvcl37WxoPymHdzS8pQYQ0TsnC0n0TClkmQAZafCK+6QEsF1HaQ5sXr2N+PLWQ1k0O2N0/T/+0//NN1GTpnHpbvB0b6qweU3Vx9zZEnYFFC8ZwQyBPpygeMl7AA5uUcfND/aNEje2gSojUxdEKfHLEabfKwMh6c12wKNknSjrshNajbB5eR3LTdJGXNTqpziHLAbBYGBzaIsUJFHhyJHcHXEBoUy8iyC/B9m6bQKuwzo5sxI5IV2gAQrOBuaURHZXgJLk9RYjg3UO6XnpqyTUKvKFrm2xxfemDUX5Lsy8cHGEKP8xvgBZOL/IViaJkppMy9hZypFPRRvRQK0Q0EiLcKDDRMh24ZJFJA1jsJ9LcsxjmxHkITuCFk+29P4XHIBDjOPrWZs5KttIgF5uN857cwi2YxoztDJxICIDLPi+xflzjLWSikWDy1Nw0+U4lu66Up192Rw0wHRdhbRc7xvN57ZxQmVIvUm+AAbhxHugTj+uT0VES8GNgCmTnLpTVmKlw33JrXEixEByhPb/1VYc9AJBRx7UnycC80IV4EQFqISNMN4r6TyLoJd0IyXwShrGCr0B3qoNVtkY1hWhxVkP9qE1/riG5x5KjER9m7524/ptRq7TB7rh2NSoT7Y5I0BaLulJgRPH6NDDmjB8wLPAb/tqNj+5WJfEsN/fJtZtWgRcHA30J/LLlpYPqoQZlE5fCsGqu6lNRnDrG3mrWv1hfPaNRj9OFbhgBmzXBLo3vv7BiAZWQexNIEzwd+CkRACv64as6LgOAMDvAJTP4DnnY49+06oSrGEDYegKMObIrkvCC3YkL2JS06kHL2PdwwGqaybcNx1+hI/vT+UEYbZKsZJu7jeFDUTSTXCdrWDJpYNna4M+sk5zrXCDkxM0+UxYb+bfL8G7tqw1LtZBYpIZukrkHi0gWGpjky/4tH6lU0nk+aeFPUgAwk69tlSyDdDYkRgr4/hdC54Jentzge7Yfe2HsBPG654xr5txYU0byDYznHBcZzBZICtjgAAAA4HHKZdqazbUGlu3xM0u0BeGW2brT3TAg5H1FTaiTA+BkOCKq0cPp+52IhOd/b48zinDHvmkuz33o5Ffb/Op5tmNrP8NxTxurpYSgGk4RrnmreKQHWh+8epOSi+ywNKAG3z+tDnGmnfXPR+/+ZAmO32odcfGEeSRPApqgo7iCPCWK8TxSblLjPn+h3rVhXM4csvQsF4oWad2+D0pw4pZRUbqEMaj8CDFGipnNeVLQj+FNWuz5qitB/e9JG+0pK97aeSLTOG8eb5q6npnLvANO6Vevdz691Kw547bbEr3onwSnIGQ7ppGTlwqE677k6Pu+i0RfqFcscxlm5eu4uFLVkJcIGvfvqn6ORTYGbVdcdL9s04FGT07xHMVHwxfFja2ZtsP7/ZXSB81p/sWT6mtL2XwydZXwwF4ljx2OGwEAAAAGi/Uv6TXSAlWPuKjmGdvhnPo5tEJWx7RdTfn8iUYgv2YNeJQ0YH8PRDVuE9hOgUAGd6zhCI2h0VwvmKZcYEX1hhhTstaHLegsIZlyz6q9iAqQYbHmeHI7e3Ald5k/DioNM+oxzHQ3mcgQwTOnK91N+LsVkO30bvmofsPaRIf0Cht7WuBMHYbaoYMBqUn5uGa/KyCK61UvWlkOmsbyrv6TkEwCD5F5tmD3m0JgJ1ysc+Ufkev9kexd7I1QMK2iC057YIAAAA=" x="-1.5" y="-81.6" width="220" height="221.1"/><g style="display:none"><path id="pentip"/><rect id="penband"/><rect id="pencap"/></g></g></svg>`;
  this.svg=stage.querySelector("svg");this.ink=this.svg.querySelector("#ink");this.pen=this.svg.querySelector("#pen");this.tok=0;this.fast=false;this.uid=0;
  this.svg.addEventListener("pointerdown",()=>{this.fast=true});
 }
 penAt(x,y,c,draw=true){this.pen.style.display="";this.pen.setAttribute("transform",`translate(${f1(x)},${f1(y)})`);
  if(this.px!=null){const v=Math.hypot(x-this.px,y-this.py);SFX.level(draw?Math.min(.075,.018+v*.012):0)}this.px=x;this.py=y;
  if(c!==this.penC){this.penC=c;["pentip","penband","pencap"].forEach(id=>this.svg.querySelector("#"+id).setAttribute("fill",c))}}
 penOff(){this.pen.style.display="none";this.px=null;SFX.level(0)}
 async travel(x,y,tok){if(this.fast||REDUCED)return;const sx=this.px??820,sy=this.py??540,d=Math.hypot(x-sx,y-sy);if(d<4)return;
  await this.anim(Math.min(520,160+d*.9),tok,q=>{const e=q<.5?2*q*q:1-(-2*q+2)**2/2;this.penAt(sx+(x-sx)*e,sy+(y-sy)*e-Math.sin(Math.PI*q)*Math.min(26,d*.12),this.penC||MK.k,false)})}
 clear(){this.ink.innerHTML="";this.svg.setAttribute("viewBox","0 0 800 500")}
 cancel(){this.tok++;this.penOff()}
 anim(dur,tok,f){return new Promise(res=>{if(this.fast||REDUCED){f(1);return res()}const t0=performance.now();
   const tick=t=>{if(tok!==this.tok)return res();if(this.fast){f(1);return res()}const p=Math.min(1,(t-t0)/dur);f(p);p<1?requestAnimationFrame(tick):res()};requestAnimationFrame(tick)})}
 el(tag,at){const e=document.createElementNS(NS,tag);for(const k in at)e.setAttribute(k,at[k]);this.ink.appendChild(e);return e}
 sweep(e,tok,dur,penC,rtl,wiggle){
  const bb=e.getBBox(),id="cl"+(++this.uid),cp=this.el("clipPath",{id}),r=document.createElementNS(NS,"rect");
  r.setAttribute("y",bb.y-24);r.setAttribute("height",bb.height+48);r.setAttribute("width",0);cp.appendChild(r);e.setAttribute("clip-path",`url(#${id})`);
  return this.travel(rtl?bb.x+bb.width:bb.x,wiggle(0,bb),tok).then(()=>this.anim(dur,tok,q=>{const w=bb.width*q,x=rtl?bb.x+bb.width-w:bb.x;r.setAttribute("x",x-3);r.setAttribute("width",w+6);
    this.penAt(rtl?x:bb.x+w,wiggle(q,bb),penC);if(q>=1){e.removeAttribute("clip-path");cp.remove()}}))
 }
 async run(list,instant){
  if(!fontsReady)fontsReady=Promise.race([document.fonts?document.fonts.ready:Promise.resolve(),new Promise(r=>setTimeout(r,1500))]);
  await fontsReady;
  const tok=++this.tok;this.fast=!!instant;
  for(const a of list){if(tok!==this.tok)return false;await this.do(a,tok)}
  if(tok===this.tok){if(!this.fast&&this.px!=null){SFX.level(0);await this.travel(860,560,tok)}if(tok===this.tok){this.penOff();this.fast=false;return true}}return false;
 }
 async do(a,tok){
  const c=MK[a.c]||a.c||MK.k;
  if(a.t==="flow"){const id="fl"+(++this.uid),g=this.el("g",{}),sv=(tag,at,par)=>{const e=document.createElementNS(NS,tag);for(const k in at)e.setAttribute(k,at[k]);par.appendChild(e);return e};
    const p=sv("path",{id,d:a.d,fill:"none",stroke:"none"},g),L=p.getTotalLength();
    for(let i=0;i<a.n;i++){const ci=sv("circle",{r:a.r,fill:c,stroke:"#fff","stroke-width":1.5},g);
      if(REDUCED){const pt=p.getPointAtLength(L*(i+.5)/a.n);ci.setAttribute("cx",f1(pt.x));ci.setAttribute("cy",f1(pt.y))}
      else{const m=sv("animateMotion",{dur:a.dur+"s",repeatCount:"indefinite",begin:f1(-a.dur*i/a.n)+"s"},ci);sv("mpath",{href:"#"+id},m)}}
    if(!this.fast&&!REDUCED){g.style.opacity="0";g.style.transition="opacity .5s";requestAnimationFrame(()=>{g.style.opacity="1"});await this.anim(300,tok,()=>{})}return}
  if(a.t==="art"){const o=this.el("g",{transform:`translate(${a.x},${a.y}) scale(${a.s})`}),g=document.createElementNS(NS,"g");o.appendChild(g);g.innerHTML=a.svg;
    if(this.fast||REDUCED)return;g.style.opacity="0";
    await this.anim(a.grow?700:450,tok,q=>{const e=1-(1-q)**3;g.style.opacity=String(Math.min(1,q*1.6));if(a.grow)g.setAttribute("transform",`scale(${f1(.3+.7*e)})`);if(q>=1)g.removeAttribute("transform")});return}
  if(a.t==="zoom"){const h=a.w*500/800,to=[a.x-a.w/2,a.y-h/2,a.w,h],from=this.svg.getAttribute("viewBox").split(/[ ,]+/).map(Number),set=v=>this.svg.setAttribute("viewBox",v.map(f1).join(" "));
    if(this.fast||REDUCED){set(to);return}
    await this.anim(a.dur*1000,tok,q=>{const e=q<.5?4*q*q*q:1-(-2*q+2)**3/2;set(from.map((f,i)=>f+(to[i]-f)*e))});return}
  if(a.t==="beat"){const kids=[...this.ink.children].slice(-a.n);if(!kids.length||REDUCED)return;
    const o=document.createElementNS(NS,"g"),m=document.createElementNS(NS,"g"),i=document.createElementNS(NS,"g");
    o.setAttribute("transform",`translate(${a.cx},${a.cy})`);i.setAttribute("transform",`translate(${-a.cx},${-a.cy})`);
    this.ink.insertBefore(o,kids[0]);o.appendChild(m);m.appendChild(i);kids.forEach(k=>i.appendChild(k));
    const t=document.createElementNS(NS,"animateTransform");[["attributeName","transform"],["type","scale"],["values",`1;${a.k};1;1`],["keyTimes","0;.25;.55;1"],["dur",a.dur+"s"],["repeatCount","indefinite"]].forEach(([k,v])=>t.setAttribute(k,v));
    m.appendChild(t);return}
  if(a.t==="wipe"){const kids=[...this.ink.children];if(!this.fast&&!REDUCED&&kids.length){kids.forEach(k=>{k.style.transition="opacity .35s";k.style.opacity="0"});await this.anim(380,tok,()=>{})}if(tok===this.tok)this.clear();return}
  if(a.t==="band"){this.el("rect",{x:a.x,y:a.y,width:a.w,height:a.h,rx:12,fill:c,"fill-opacity":.07});return}
  if(a.t==="path"){if(!a.d)return;const p=this.el("path",{d:a.d,fill:"none",stroke:c,"stroke-width":a.w||4.5,"stroke-linecap":"round","stroke-linejoin":"round"});
    if(this.fast)return;const L=p.getTotalLength();p.style.strokeDasharray=L;p.style.strokeDashoffset=L;
    const p0=p.getPointAtLength(0);this.penC=c;await this.travel(p0.x,p0.y,tok);
    await this.anim(Math.max(380,L/.6),tok,q=>{p.style.strokeDashoffset=L*(1-q);const pt=p.getPointAtLength(L*q);this.penAt(pt.x,pt.y,c);if(q>=1){p.style.strokeDasharray="";p.style.strokeDashoffset=""}});return}
  if(a.t==="text"){const rtl=/[؀-ۿ]/.test(a.s);let anchor=a.anchor;if(anchor==="lead")anchor=rtl?"end":"start";
    const e=this.el("text",{x:a.x,y:a.y,fill:c,"font-size":a.size,"text-anchor":anchor,"font-family":rtl?'"Aref Ruqaa","Caveat","Segoe Print","Bradley Hand",cursive':'"Caveat","Segoe Print","Bradley Hand","Comic Sans MS",cursive',"font-weight":"700",direction:rtl?"rtl":"ltr"});
    /* a.spans=[{s,c}]: parts of the line in their own colour (a grammar ending, the verb form) */
    if(a.spans)a.spans.forEach(p=>{const t=document.createElementNS(NS,"tspan");if(p.c)t.setAttribute("fill",MK[p.c]||p.c);if(p.u)t.setAttribute("text-decoration","underline");t.textContent=p.s;e.appendChild(t)});else e.textContent=a.s;if(this.fast)return;
    await this.sweep(e,tok,a.dur||Math.max(450,a.s.length*125),c,rtl,(q,bb)=>bb.y+bb.height*.72+Math.sin(q*a.s.length*5)*bb.height*.14);return}
  if(a.t==="hatch"){const e=this.el("path",{d:a.d,fill:`url(#h${a.c||"k"})`});if(this.fast)return;
    await this.sweep(e,tok,Math.min(1100,Math.max(450,e.getBBox().width*8)),c,false,(q,bb)=>bb.y+bb.height*(.5+.42*Math.sin(q*Math.max(6,bb.width/7))));return}
  if(a.t==="hl"){const e=this.el("rect",{x:a.x,y:a.y,width:a.w,height:a.h,rx:8,fill:"#ffd84d","fill-opacity":.42});if(this.fast)return;
    await this.sweep(e,tok,750,"#e3a900",false,(q,bb)=>bb.y+bb.height*.5);return}
 }
}
/* interactive lesson factory: like wbMount, and a step with ix({wb,svg,api}) gets a live layer (draggable tools) on top
   of its drawing once the pen is done. The layer is a <g class="ix"> in the board's svg and goes away on the next step.
   ix returns {stop()} for cleanup. Put ix steps before a step that wipes the board. */
function ixMount(def){return function(stage,ctrl,api){const wb=new WB(stage);ctrl.innerHTML="";let ix=null,seq=0;
 const off=()=>{if(ix&&ix.stop)ix.stop();ix=null;wb.svg.querySelectorAll(".ix").forEach(g=>g.remove());if(stage.querySelector(".labroom")){stage.querySelectorAll(".labroom").forEach(e=>e.remove());stage.classList.remove("svtall","labtall");fitStage()}};
 const A0=api||{done(){},say(){},task(){}};
 return{wb,step(k){wb.cancel();off();const my=++seq;const st=def.steps[k];
   /* a lab step (st.lab) is not on the whiteboard: it opens the lab room over the board at once */
   if(st.lab&&st.ix){wb.clear();const room=labRoom(stage,st.lab);ix=st.ix({wb,svg:room.svg,room,api:A0});return Promise.resolve(true)}
   return(async()=>{wb.clear();for(let j=0;j<k;j++){if(def.steps[j].lab)continue;if(!(await wb.run(def.steps[j].draw(),true)))return false}
   const run=wb.run(st.draw());if(st.ix){await new Promise(r=>setTimeout(r,REDUCED?0:450));if(my!==seq)return false;ix=st.ix({wb,svg:wb.svg,api:A0})}return run})()},
  stop(){wb.cancel();off();seq++}}}}
/* a quick check: one question, three answers to tap. it = {q, opts:[...], ans, why, hint}. A wrong tap is crossed out and
   gives a hint; a second wrong tap shows the answer. cb(ok, tries) runs once. */
function quizCard(box,it,cb,tag){let tries=0,fin=false;
 box.innerHTML=`<div class="qzc"><div class="qzt">${esc(tag||"⚡ "+L(t3("Snabbkoll","Quick check","سؤال سريع")))}</div><div class="qzq">${esc(L(it.q))}</div>
  <div class="qzo">${it.opts.map((o,j)=>`<button class="qzb" data-j="${j}">${esc(L(o))}</button>`).join("")}</div><div class="qzf" aria-live="polite"></div></div>`;
 const f=box.querySelector(".qzf");
 box.querySelectorAll(".qzb").forEach(b=>b.onclick=()=>{if(fin)return;const j=+b.dataset.j;tries++;
  if(j===it.ans){fin=true;b.classList.add("ok");f.className="qzf ok";f.textContent="✓ "+L(it.why);SFX.ok&&SFX.ok();cb(true,tries);return}
  b.classList.add("bad");b.disabled=true;f.className="qzf bad";
  if(tries>=2){fin=true;box.querySelector(`.qzb[data-j="${it.ans}"]`).classList.add("ok");f.textContent=L(t3("Svaret är ","The answer is ","الجواب: "))+L(it.opts[it.ans])+". "+L(it.why);cb(false,tries)}
  else f.textContent=L(it.hint||t3("Inte riktigt. Försök igen!","Not quite. Try again!","ليس تمامًا. حاول مرة أخرى!"))})}
/* the lab room (Labbet): a glass room over the board with its own scene (svg, viewBox 0 0 560 500) and a glass side panel.
   kind "bench" is a lab bench, "laser" a dark laser table. Shared gradients and glows have ids starting lb-. */
function labRoom(stage,o){const kind=typeof o==="string"?o:o.kind||"bench";
 const el=document.createElement("div");el.className="labroom "+kind;
 el.innerHTML=`<div class="labin"><div class="labscene"><svg viewBox="0 0 560 500" preserveAspectRatio="xMidYMid meet" class="labsvg"><defs>
  <linearGradient id="lb-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#c5cee0"/><stop offset="1" stop-color="#8d99b3"/></linearGradient>
  <linearGradient id="lb-metalv" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d99b3"/><stop offset=".4" stop-color="#ffffff"/><stop offset="1" stop-color="#9aa6bf"/></linearGradient>
  <radialGradient id="lb-bag" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#b9c9ff"/><stop offset=".45" stop-color="#4a6ff0"/><stop offset="1" stop-color="#2238a8"/></radialGradient>
  <linearGradient id="lb-blk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8ff5c0"/><stop offset=".5" stop-color="#1fbf78"/><stop offset="1" stop-color="#0c7a4a"/></linearGradient>
  <linearGradient id="lb-glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset="1" stop-color="#ffffff" stop-opacity=".12"/></linearGradient>
  <linearGradient id="lb-bench" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9eef8"/><stop offset=".12" stop-color="#c3cde2"/><stop offset="1" stop-color="#7d8aa8"/></linearGradient>
  <radialGradient id="lb-orb" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="currentColor"/><stop offset="1" stop-color="currentColor" stop-opacity=".6"/></radialGradient>
  <filter id="lb-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
  <filter id="lb-shadow" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="5" stdDeviation="4" flood-color="#050a20" flood-opacity=".45"/></filter>
 </defs></svg><div class="labtoast" hidden></div></div><div class="labpanel"></div></div>`;
 /* the lab takes all the room the lesson card gives the board (taller on a phone) */
 stage.appendChild(el);stage.classList.add("svtall","labtall");fitStage();const svg=el.querySelector("svg"),toastE=el.querySelector(".labtoast");
 return{el,svg,panel:el.querySelector(".labpanel"),
  /* a short glass note over the scene; empty hides it */
  toast(a,b){if(!a){toastE.hidden=true;return}toastE.hidden=false;toastE.innerHTML=`<b>${esc(a)}</b>${b?`<span>${esc(b)}</span>`:""}`;toastE.classList.remove("pop");void toastE.offsetWidth;toastE.classList.add("pop")}}}
/* lesson factory: steps[i].draw() returns the actions for step i. Replaying step k redraws 0..k-1 instantly, then animates k. */
function wbMount(def){return function(stage,ctrl){const wb=new WB(stage);ctrl.innerHTML="";
 return{wb,step(k){wb.cancel();return(async()=>{wb.clear();for(let j=0;j<k;j++){if(!(await wb.run(def.steps[j].draw(),true)))return false}return wb.run(def.steps[k].draw())})()},stop(){wb.cancel()}}}}
const rint=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

/* column addition, drawn step by step with carries and side notes */
function vAdd(a,b,top=0){
 const s=a+b,n=String(s).length,R0=430,CW=74,cx=j=>R0-j*CW,COL=["r","b","g"];
 const HDR={sv:["E","T","H"],en:["O","T","H"],ar:["آ","ع","م"]}[lang];
 const y={hdr:105+top,carry:142+top,a:200+top,b:272+top,line:294+top,s:368+top};
 const dg=(v,j)=>Math.floor(v/10**j)%10, la=String(a).length, lb=String(b).length;
 const out=[];
 for(let j=0;j<n;j++){out.push(A.band(cx(j)-32,y.hdr+14,64,y.s-y.hdr+12,COL[j]));out.push(A.tx(HDR[j],cx(j),y.hdr,32,COL[j]))}
 String(a).split("").reverse().forEach((d,j)=>out.push(A.tx(d,cx(j),y.a,66)));
 String(b).split("").reverse().forEach((d,j)=>out.push(A.tx(d,cx(j),y.b,66)));
 out.push(A.tx("+",cx(n-1)-58,y.b-4,58));
 out.push(A.p(R.line(cx(n-1)-82,y.line,cx(0)+38,y.line,.6),"k",4.5));
 let carry=0;
 for(let j=0;j<n;j++){
  if(j>=la&&j>=lb){out.push(A.tx(carry,cx(j),y.s,66,"g"));break}
  const t=dg(a,j)+dg(b,j)+carry;
  out.push(A.hl(cx(j)-30,y.a-56,60,y.b-y.a+72));
  out.push(A.tx(`${dg(a,j)} + ${dg(b,j)}${carry?" + 1":""} = ${t}`,650,y.a-20+j*62,36,COL[j]));
  out.push(A.tx(t%10,cx(j),y.s,66,"g"));
  carry=t>=10?1:0;
  if(carry&&(j+1<la||j+1<lb))out.push(A.tx("1",cx(j+1),y.carry,32,"r"));
 }
 out.push(A.loop((cx(0)+cx(n-1))/2,y.s-24,n*CW/2+22,44,"g"));
 return out;
}

/* ---------- Tens and ones ---------- */
const WT={tens:{sv:"tiotal",en:"tens",ar:"عشرات"},ones:{sv:"ental",en:"ones",ar:"آحاد"},ten1:{sv:"10 ental = 1 tiotal",en:"10 ones = 1 ten",ar:"10 آحاد = عشرة واحدة"},left5:{sv:"5 ental kvar",en:"5 ones left",ar:"يبقى 5 آحاد"}};
const PV={steps:[
 {say:{sv:"Titta på talet 47. Det har två siffror, och varje siffra har sitt eget värde.",en:"Look at the number 47. It has two digits, and each digit has its own value.",ar:"انظر إلى العدد 47. فيه رقمان، ولكل رقم قيمته الخاصة."},
  draw:()=>[A.wipe(),A.tx("47",400,200,160)]},
 {say:{sv:"Fyran står på tiotalsplatsen. Den betyder 4 tiotal, alltså 40. Sjuan står på entalsplatsen och betyder 7 ental.",en:"The 4 is in the tens place, so it means 4 tens, which is 40. The 7 is in the ones place and means 7 ones.",ar:"الرقم 4 في منزلة العشرات، فمعناه 4 عشرات أي 40. والرقم 7 في منزلة الآحاد ومعناه 7 آحاد."},
  draw:()=>[A.arrow(368,215,250,295,"b",-25),A.tx(`4 ${L(WT.tens)}`,225,345,48,"b"),A.tx("= 40",225,405,48,"b"),A.arrow(432,215,550,295,"r",25),A.tx(`7 ${L(WT.ones)}`,575,345,48,"r"),A.tx("= 7",575,405,48,"r")]},
 {say:{sv:"En stav är ett tiotal: tio små rutor i rad. Fyra stavar och sju rutor blir 40 + 7 = 47.",en:"A rod is one ten: ten small squares in a row. Four rods and seven squares make 40 + 7 = 47.",ar:"العصا الواحدة عشرة: عشرة مربعات صغيرة متتالية. أربع عصي وسبعة مربعات تساوي 40 + 7 = 47."},
  draw:()=>[A.wipe(),...[0,1,2,3].map(i=>rod(100+i*34,110,150,"b")),ones(330,180,7,"r",4),A.tx("40",160,330,52,"b"),A.tx("7",366,330,52,"r"),A.tx("40 + 7 = 47",620,225,60,"k")]},
 {say:{sv:"Nu räknar vi 47 + 38. Vi ritar båda talen med stavar och rutor.",en:"Now let's work out 47 + 38. We draw both numbers with rods and squares.",ar:"الآن نحسب 47 + 38. نرسم العددين بالعصي والمربعات."},
  draw:()=>[A.wipe(),A.tx("47 + 38 = ?",400,62,58),A.tx("47",45,190,42),...[0,1,2,3].map(i=>rod(90+i*30,110,120,"b")),ones(250,140,7,"r"),A.tx("38",45,370,42),...[0,1,2].map(i=>rod(90+i*30,290,120,"b")),ones(250,320,8,"r")]},
 {say:{sv:"Vi börjar med entalen: 7 + 8 = 15 ental. Det är fler än nio, så vi kan växla!",en:"We start with the ones: 7 + 8 = 15 ones. That's more than nine, so we can trade!",ar:"نبدأ بالآحاد: 7 + 8 = 15. هذا أكثر من تسعة، إذن نستطيع أن نستبدل!"},
  draw:()=>[A.hl(238,128,138,240),A.tx("7 + 8 = 15",620,150,50,"r")]},
 {say:{sv:"Tio ental byter vi mot en stav, alltså ett tiotal. Då blir det fem ental kvar.",en:"We trade ten ones for one rod, which is one ten. Then five ones are left.",ar:"نستبدل عشرة آحاد بعصا واحدة، أي عشرة. فيبقى خمسة آحاد."},
  draw:()=>[A.loop(307,161,72,36,"g"),A.loop(283,329,48,22,"g"),A.arrow(385,250,448,255,"g",-18),rod(460,195,120,"g"),A.tx(L(WT.ten1),640,255,34,"g"),A.tx(L(WT.left5),640,330,38,"r")]},
 {say:{sv:"Nu har vi 4 + 3 + 1 = 8 tiotal och 5 ental. Svaret är 85!",en:"Now we have 4 + 3 + 1 = 8 tens and 5 ones. The answer is 85!",ar:"صار عندنا 4 + 3 + 1 = 8 عشرات و5 آحاد. الجواب 85!"},
  draw:()=>[A.wipe(),A.tx("47 + 38",400,66,54),...[0,1,2,3,4,5,6,7].map(i=>rod(150+i*30,110,130,i===7?"g":"b")),ones(470,160,5,"r"),A.tx(`8 ${L(WT.tens)}`,265,300,42,"b"),A.tx(`5 ${L(WT.ones)}`,527,300,42,"r"),A.tx("80 + 5 = 85",400,410,68),A.loop(400,388,160,52,"g")]},
 {say:{sv:"Så skriver vi samma uträkning med uppställning. Vi börjar alltid med entalen, och minnessiffran 1 skriver vi ovanför tiotalen.",en:"This is how we write the same sum in columns. We always start with the ones, and we write the carried 1 above the tens.",ar:"هكذا نكتب العملية نفسها عموديًا. نبدأ دائمًا بالآحاد، ونكتب الواحد المحمول فوق العشرات."},
  draw:()=>[A.wipe(),...vAdd(47,38)]}
]};
LESSONS.push({id:"placevalue",subject:"math",grades:"4",kind:"wb",
 title:{sv:"Tiotal, ental och addition",en:"Tens, ones and adding",ar:"الآحاد والعشرات والجمع"},
 icon:`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#fff"/>${[0,1,2].map(i=>`<rect x="${40+i*24}" y="40" width="16" height="100" fill="none" stroke="#2257c9" stroke-width="3" rx="2"/>`).join("")}${[0,1,2,3,4].map(i=>`<rect x="${130+(i%3)*20}" y="${90+Math.floor(i/3)*20}" width="14" height="14" fill="none" stroke="#d63b2f" stroke-width="3" rx="2"/>`).join("")}<text x="250" y="110" font-family="Caveat,cursive" font-weight="700" font-size="56" fill="#1d2433" text-anchor="middle">35</text></svg>`,
 steps:PV.steps,mount:wbMount(PV),
 gen(level){let a,b;
  if(level===0){do{a=rint(11,77);b=rint(11,98-a)}while(a%10+b%10>9)}
  else if(level===1){do{a=rint(15,79);b=rint(15,99-a)}while(a%10+b%10<10)}
  else{do{a=rint(105,689);b=rint(105,989-a)}while(a%10+b%10<10)}
  const eq=`${a} + ${b} = ?`,v=rint(0,level?4:3),fz=(s,z)=>Math.min(z,760/(String(s).length*.5));
  if(!v)return{kind:"num",ans:a+b,q:[A.wipe(),A.tx(eq,400,64,56)],sol:vAdd(a,b,0)};
  const sol=[A.wipe(),A.tx(eq,400,64,56),...vAdd(a,b,0)];
  if(v===1)return{kind:"num",ans:a+b,q:[A.wipe(),A.tx(L(t3("Beräkna:","Calculate:","احسب:")),400,150,42),A.tx(eq,400,290,80)],sol};
  if(v===2){const s=L(t3(`Vad är summan av ${a} och ${b}?`,`What is the sum of ${a} and ${b}?`,`ما مجموع ${a} و${b}؟`));return{kind:"num",ans:a+b,q:[A.wipe(),A.tx(s,400,240,fz(s,48))],sol}}
  /* a short word problem in the style of the national test */
  const st=pick([[t3(`Olle har ${a} kr. Han får ${b} kr till.`,`Olle has ${a} kr. He gets ${b} kr more.`,`مع أولي ${a} كرونة، ثم يحصل على ${b} كرونة أخرى.`),t3("Hur mycket pengar har han sammanlagt?","How much money does he have in total?","كم كرونة معه الآن إجمالًا؟")],
   [t3(`Lisa läser ${a} sidor i dag och ${b} sidor i morgon.`,`Lisa reads ${a} pages today and ${b} pages tomorrow.`,`عدد الصفحات التي تقرؤها ليزا اليوم ${a}، وغدًا ${b}.`),t3("Hur många sidor läser hon totalt?","How many pages does she read in total?","كم صفحة تقرأ إجمالًا؟")],
   [t3(`I en skola finns ${a} flickor och ${b} pojkar.`,`A school has ${a} girls and ${b} boys.`,`عدد البنات في مدرسة ${a}، وعدد الأولاد ${b}.`),t3("Hur många elever finns det sammanlagt?","How many pupils are there in total?","كم تلميذًا في المدرسة إجمالًا؟")]]);
  const s1=L(st[0]),s2=L(st[1]);
  return{kind:"num",ans:a+b,q:[A.wipe(),A.tx(s1,400,170,fz(s1,40)),A.tx(s2,400,250,fz(s2,40),"b")],sol}}
});

/* ---------- Fractions ---------- */
const WF={quarter:{sv:"en fjärdedel",en:"one quarter",ar:"ربع"},three:{sv:"tre fjärdedelar",en:"three quarters",ar:"ثلاثة أرباع"},
 numW:{sv:"täljare",en:"numerator",ar:"البسط"},numD:{sv:"= bitar vi tar",en:"= pieces we take",ar:"= القطع التي نأخذها"},
 denW:{sv:"nämnare",en:"denominator",ar:"المقام"},denD:{sv:"= alla lika bitar",en:"= all equal pieces",ar:"= كل القطع المتساوية"},
 shaded:{sv:"Hur stor del är målad?",en:"How much is shaded?",ar:"ما الجزء الملوّن؟"}};
const PIE=[250,265,150];
const FR={steps:[
 {say:{sv:"Här är en pizza. Vi delar den rättvist i fyra lika stora bitar.",en:"Here is a pizza. We share it fairly into four equal pieces.",ar:"هذه بيتزا. نقسمها بالعدل إلى أربع قطع متساوية."},
  draw:()=>[A.wipe(),A.p(R.circ(...PIE)),A.p(R.line(250,115,250,415,.6)),A.p(R.line(100,265,400,265,.6))]},
 {say:{sv:"En av fyra lika bitar kallas en fjärdedel. Vi skriver det som 1 över 4.",en:"One of four equal pieces is called one quarter. We write it as 1 over 4.",ar:"قطعة من أربع قطع متساوية اسمها ربع. نكتبها 1 فوق 4."},
  draw:()=>[A.hatch(R.wedge(...PIE,4,0),"r"),A.arrow(335,180,465,170,"r",-25),...A.frac(1,4,520,190,84,"r"),A.tx(L(WF.quarter),520,350,46)]},
 {say:{sv:"Talet under strecket heter nämnare. Det visar hur många lika bitar det finns: fyra. Talet över strecket heter täljare. Det visar hur många bitar vi tar: en.",en:"The number under the line is the denominator. It shows how many equal pieces there are: four. The number above the line is the numerator. It shows how many pieces we take: one.",ar:"العدد تحت الخط اسمه المقام، ويدل على عدد القطع المتساوية: أربع. والعدد فوق الخط اسمه البسط، ويدل على عدد القطع التي نأخذها: واحدة."},
  draw:()=>[...[0,1,2,3].map(i=>{const a=(-45+90*i)*Math.PI/180;return A.tx(i+1,250+Math.cos(a)*75,265+Math.sin(a)*75+12,34,"g")}),
   A.tx(L(WF.denW),605,258,34,"g","lead"),A.tx(L(WF.denD),605,302,28,"g","lead"),A.arrow(600,252,560,240,"g"),
   A.tx(L(WF.numW),605,112,34,"b","lead"),A.tx(L(WF.numD),605,156,28,"b","lead"),A.arrow(600,128,560,150,"b")]},
 {say:{sv:"Om vi äter tre bitar har vi ätit tre fjärdedelar, 3/4. Bara en bit är kvar.",en:"If we eat three pieces, we have eaten three quarters, 3/4. Only one piece is left.",ar:"إذا أكلنا ثلاث قطع نكون قد أكلنا ثلاثة أرباع، 3/4. تبقى قطعة واحدة."},
  draw:()=>[A.wipe(),A.p(R.circ(...PIE)),A.p(R.line(250,115,250,415,.6)),A.p(R.line(100,265,400,265,.6)),...[0,1,2].map(i=>A.hatch(R.wedge(...PIE,4,i),"r")),...A.frac(3,4,560,200,92,"r"),A.tx(L(WF.three),560,370,46)]},
 {say:{sv:"När bitarna är lika stora lägger vi bara ihop täljarna: 1 + 2 = 3. Nämnaren är fortfarande 4, för bitarna har inte ändrat storlek.",en:"When the pieces are the same size, we just add the numerators: 1 + 2 = 3. The denominator stays 4, because the pieces haven't changed size.",ar:"عندما تكون القطع متساوية نجمع البسط فقط: 1 + 2 = 3. ويبقى المقام 4 لأن حجم القطع لم يتغيّر."},
  draw:()=>fracAddBoard(1,2,4,100)},
 {say:{sv:"Titta! En halv är lika mycket som två fjärdedelar. Bråken ser olika ut men är lika stora.",en:"Look! One half is exactly as much as two quarters. The fractions look different but are the same size.",ar:"انظر! النصف يساوي ربعين تمامًا. الكسران مختلفان في الشكل لكنهما متساويان."},
  draw:()=>[A.wipe(),...fracEqBoard(1,2,2,90)]}
]};
function fracAddBoard(a,b,n,y0){const w=200,h=56,o=[A.wipe()];
 const bar=(x,shades)=>{o.push(A.p(R.bar(x,y0,w,h,n)));shades.forEach(([i,c])=>o.push(A.hatch(R.barPart(x,y0,w,h,n,i),c)))};
 bar(40,[...Array(a)].map((_,i)=>[i,"b"]));o.push(A.tx("+",265,y0+42,56));
 bar(290,[...Array(b)].map((_,i)=>[i,"g"]));o.push(A.tx("=",515,y0+42,56));
 bar(540,[...Array(a+b)].map((_,i)=>[i,i<a?"b":"g"]));
 o.push(...A.frac(a,n,140,y0+150,56,"b"),A.tx("+",265,y0+175,50),...A.frac(b,n,390,y0+150,56,"g"),A.tx("=",515,y0+175,50),...A.frac(a+b,n,640,y0+150,56,"r"));
 o.push(A.hl(100,y0+93,580,42),A.tx(`${a} + ${b} = ${a+b}`,400,y0+320,48,"r"));return o}
function fracEqBoard(k,m,f,y0){const o=[],x=170,w=480,h=60;
 o.push(A.p(R.bar(x,y0,w,h,m)));for(let i=0;i<k;i++)o.push(A.hatch(R.barPart(x,y0,w,h,m,i),"b"));
 o.push(A.p(R.bar(x,y0+120,w,h,m*f)));for(let i=0;i<k*f;i++)o.push(A.hatch(R.barPart(x,y0+120,w,h,m*f,i),"g"));
 o.push(...A.frac(k,m,95,y0+30,44,"b"),...A.frac(k*f,m*f,95,y0+150,44,"g"));
 o.push(A.p(R.dashed(x+w*k/m,y0-20,x+w*k/m,y0+200),"r",3.5));
 o.push(...A.frac(k,m,320,y0+300,58,"b"),A.tx("=",400,y0+325,58),...A.frac(k*f,m*f,480,y0+300,58,"g"));return o}
LESSONS.push({id:"fractions",subject:"math",grades:"4",kind:"wb",
 title:{sv:"Bråk med pizza",en:"Fractions with pizza",ar:"الكسور بالبيتزا"},
 icon:`<svg viewBox="0 0 320 180"><defs><pattern id="ih" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><line x1="2" y1="0" x2="2" y2="8" stroke="#d63b2f" stroke-width="3" stroke-opacity=".6"/></pattern></defs><rect width="320" height="180" fill="#fff"/><circle cx="110" cy="92" r="60" fill="none" stroke="#1d2433" stroke-width="3.5"/><path d="M110 92V32A60 60 0 0 1 170 92Z" fill="url(#ih)"/><path d="M110 32V152M50 92H170" stroke="#1d2433" stroke-width="3"/><text x="240" y="82" font-family="Caveat,cursive" font-weight="700" font-size="48" fill="#d63b2f" text-anchor="middle">1</text><path d="M218 94H262" stroke="#d63b2f" stroke-width="3.5"/><text x="240" y="136" font-family="Caveat,cursive" font-weight="700" font-size="48" fill="#d63b2f" text-anchor="middle">4</text></svg>`,
 steps:FR.steps,mount:wbMount(FR),
 gen(level){
  if(level===0&&rint(0,2)===0){const n=pick([3,4,5,6,8,10]),k=rint(1,n-1),top=rint(0,1);
   const ask=top?t3("Vilket tal är täljaren?","Which number is the numerator?","ما البسط في هذا الكسر؟"):t3("Vilket tal är nämnaren?","Which number is the denominator?","ما المقام في هذا الكسر؟");
   return{kind:"num",ans:top?k:n,show:String(top?k:n),q:[A.wipe(),A.tx(L(ask),400,90,42),...A.frac(k,n,400,250,110)],
    sol:[A.tx(`${L(WF.numW)} ${L(WF.numD)}`,400,400,30,"b"),A.tx(`${L(WF.denW)} ${L(WF.denD)}`,400,445,30,"g"),A.loop(400,top?186:302,54,56,"r"),A.tx(top?k:n,620,top?200:320,70,"g")]}}
  if(level===0){const n=pick([2,3,4,5,6,8]),k=rint(1,n-1),cx=300,cy=285,r=150,q=[A.wipe(),A.tx(L(pick([WF.shaded,WF.shaded,t3("Hur stor del är målad? Svara i bråkform.","What part is shaded? Answer as a fraction.","ما الجزء الملوّن؟ أجب بكسر.")])),400,58,40),pieLines(cx,cy,r,n)];
   for(let i=0;i<k;i++)q.push(A.hatch(R.wedge(cx,cy,r,n,i),"r"));
   const sol=[];for(let i=0;i<n;i++){const a=(-90+360*(i+.5)/n)*Math.PI/180;sol.push(A.tx(i+1,cx+Math.cos(a)*r*.62,cy+Math.sin(a)*r*.62+11,30,i<k?"r":"g"))}
   sol.push(...A.frac(k,n,640,240,84,"r"),A.tx(L({sv:`${k} av ${n} bitar`,en:`${k} of ${n} pieces`,ar:`${k} من ${n} قطع`}),640,390,38));
   return{kind:"frac",ans:[k,n],q,sol}}
  if(level===1&&rint(0,1)){const n=pick([4,6,8]),a=rint(1,n-2),b=rint(1,n-a-1);
   const s1=L(t3(`Olle äter ${a}/${n} av pizzan och Sara äter ${b}/${n}.`,`Olle eats ${a}/${n} of the pizza and Sara eats ${b}/${n}.`,`أكل أولي ${a}/${n} من البيتزا، وأكلت سارة ${b}/${n}.`)),s2=L(t3("Hur stor del av pizzan äter de tillsammans?","What part of the pizza do they eat together?","ما الجزء الذي أكلاه من البيتزا معًا؟"));
   return{kind:"frac",ans:[a+b,n],show:`${a+b}/${n}`,q:[A.wipe(),A.tx(s1,400,60,Math.min(36,760/(s1.length*.5))),A.tx(s2,400,112,Math.min(36,760/(s2.length*.5)),"b")],sol:fracAddBoard(a,b,n,150).slice(1)}}
  if(level===1){const n=pick([4,5,6,8]),a=rint(1,n-2),b=rint(1,n-a);
   return{kind:"frac",ans:[a+b,n],q:[A.wipe(),...A.frac(a,n,300,62,44),A.tx("+",360,82,44),...A.frac(b,n,420,62,44),A.tx("= ?",500,82,44)],sol:fracAddBoard(a,b,n,150).slice(1)}}
  const m=pick([2,3,4]),k=rint(1,m-1),f=m===4?2:pick([2,3]);
  return{kind:"num",ans:k*f,q:[A.wipe(),...A.frac(k,m,330,62,44),A.tx("=",400,82,44),...A.frac("?",m*f,470,62,44)],sol:fracEqBoard(k,m,f,130)}}
});


/* =====================================================================
   GRADE 4 MATHS COURSE (numbers, the four operations, fractions, decimals,
   measurement, time, area, shapes, statistics, patterns and equations)
   ===================================================================== */
const t3=(sv,en,ar)=>({sv,en,ar});
const MUL=()=>lang==="sv"?"·":"×", DIVS=()=>lang==="sv"?"/":"÷";
const fmt=n=>lang==="en"?Number(n).toLocaleString("en-US"):lang==="sv"?String(n).replace(/\B(?=(\d{3})+(?!\d))/g," "):String(n);
const dfmt=(x,d=1)=>{const s=(+x).toFixed(d);return lang==="sv"?s.replace(".",","):s};
const pad=n=>String(n).padStart(2,"0");
const qt=(s,x,y,size=26,c="k")=>Object.assign(A.tx(s,x,y,size,c),{dur:170});
const dots=(pts)=>pts.map(([x,y])=>`M${f1(x)},${f1(y)}l.1,0`).join("");
const dotGrid=(x,y,cols,rows,gap)=>{const p=[];for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)p.push([x+c*gap,y+r*gap]);return p};
const plines=(pts,close=true)=>{let d="";for(let i=0;i<pts.length-(close?0:1);i++){const a=pts[i],b=pts[(i+1)%pts.length];d+=R.line(a[0],a[1],b[0],b[1],.5)}return d};
const polyPts=(cx,cy,r,n,rot=-90)=>Array.from({length:n},(_,i)=>{const a=(rot+360*i/n)*Math.PI/180;return[cx+r*Math.cos(a),cy+r*Math.sin(a)]});
const REST=t3("rest","remainder","والباقي");
const eqLines=(lines,y0=110,gap=92,size=52)=>lines.map((s,i)=>A.tx(s,400,y0+i*gap,size,i===lines.length-1?"g":"k"));

/* ---------- 1. Numbers up to 10 000 ---------- */
const PVH=()=>L({sv:["tusental","hundratal","tiotal","ental"],en:["thousands","hundreds","tens","ones"],ar:["آلاف","مئات","عشرات","آحاد"]});
const PVX=[160,320,480,640],PVC=["o","g","b","r"];
function pvHead(y0=60,h=330){const o=[];PVX.forEach((x,i)=>o.push(A.band(x-72,y0,144,h,PVC[i]),A.tx(PVH()[i],x,y0+40,30,PVC[i])));o.push(A.p(R.line(80,y0+58,720,y0+58,.5),"k",3));return o}
function pvDigits(n,y,size=100,c="k"){const s=String(n).padStart(4," ");return[...s].map((d,i)=>d===" "?null:A.tx(d,PVX[i],y,size,c)).filter(Boolean)}
function cmpBoard(a,b){const o=[A.wipe(),...pvHead(40,330),...pvDigits(a,180,80),...pvDigits(b,290,80)];
 const sa=String(a),sb=String(b);let p=0;while(sa[p]===sb[p])p++;
 for(let i=0;i<p;i++)o.push(A.tx("=",PVX[i],350,44,"g"));
 const big=a>b?a:b,small=a>b?b:a,da=+sa[p],db=+sb[p];
 o.push(A.loop(PVX[p],206,46,96,"r"),A.tx(`${da} ${da>db?">":"<"} ${db}`,PVX[p],352,40,"r"));
 o.push(A.hl(170,402,460,62),A.tx(`${fmt(big)} > ${fmt(small)}`,400,450,54,"g"));return o}
const PV4={steps:[
 {say:t3("Det här är talet 3 482. Vi läser det: tretusen fyrahundraåttiotvå.","This is the number 3,482. We read it: three thousand, four hundred and eighty-two.","هذا هو العدد 3482. نقرؤه: ثلاثة آلاف وأربعمئة واثنان وثمانون."),
  draw:()=>[A.wipe(),A.tx(fmt(3482),400,290,170)]},
 {say:t3("Varje siffra står på en egen plats. Platsen bestämmer hur mycket siffran är värd.","Each digit sits in its own place. The place decides how much the digit is worth.","كل رقم يقف في منزلة خاصة به، والمنزلة هي التي تحدد قيمته."),
  draw:()=>[A.wipe(),...pvHead(),...pvDigits(3482,230)]},
 {say:t3("Trean står på tusentalsplatsen och är värd 3 000. Fyran är värd 400, åttan 80 och tvåan 2.","The 3 is in the thousands place, so it is worth 3,000. The 4 is worth 400, the 8 is worth 80 and the 2 is worth 2.","الرقم 3 في منزلة الآلاف فقيمته 3000. والرقم 4 قيمته 400، والرقم 8 قيمته 80، والرقم 2 قيمته 2."),
  draw:()=>[3000,400,80,2].flatMap((v,i)=>[A.arrow(PVX[i],250,PVX[i],292,PVC[i]),A.tx(fmt(v),PVX[i],340,44,PVC[i])])},
 {say:t3("Vi kan skriva talet som en summa: 3 000 + 400 + 80 + 2 = 3 482. Det kallas utvecklad form.","We can write the number as a sum: 3,000 + 400 + 80 + 2 = 3,482. This is called expanded form.","يمكن أن نكتب العدد مجموعًا: 3000 + 400 + 80 + 2 = 3482. وهذه تسمّى الصيغة الموسّعة."),
  draw:()=>[A.hl(105,392,590,62),A.tx(`${fmt(3000)} + 400 + 80 + 2 = ${fmt(3482)}`,400,440,44)]},
 {say:t3("I talet 4 057 finns inga hundratal. Då skriver vi en nolla som håller platsen. Utan nollan skulle det bli 457, ett mycket mindre tal!","In 4,057 there are no hundreds, so we write a zero to hold the place. Without the zero it would be 457, a much smaller number!","في العدد 4057 لا توجد مئات، فنكتب صفرًا يحفظ المنزلة. بدون الصفر يصبح العدد 457، وهو أصغر بكثير!"),
  draw:()=>[A.wipe(),...pvHead(),...pvDigits(4057,230),A.loop(PVX[1],196,48,58,"g"),A.tx(L(t3("inga hundratal","no hundreds","لا توجد مئات")),PVX[1],330,30,"g"),A.tx(`457 ≠ ${fmt(4057)}`,400,435,48,"r")]},
 {say:t3("Vilket tal är störst, 3 482 eller 3 428? Vi jämför siffrorna från vänster. Tusentalen är lika och hundratalen är lika. Men 8 tiotal är fler än 2 tiotal, så 3 482 är störst.","Which is bigger, 3,482 or 3,428? We compare the digits from the left. The thousands are equal and so are the hundreds. But 8 tens are more than 2 tens, so 3,482 is bigger.","أيهما أكبر: 3482 أم 3428؟ نقارن الأرقام من اليسار. الآلاف متساوية والمئات متساوية، لكن 8 عشرات أكثر من 2 عشرات، إذن 3482 هو الأكبر."),
  draw:()=>cmpBoard(3482,3428)}
]};
LESSONS.push({id:"pv4",subject:"math",grades:"4",kind:"wb",
 title:t3("Talen upp till 10 000","Numbers up to 10,000","الأعداد حتى 10000"),
 icon:`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#fff"/>${["#e07b00","#1e9e5a","#2257c9","#d63b2f"].map((c,i)=>`<rect x="${28+i*68}" y="34" width="60" height="112" rx="10" fill="${c}" fill-opacity=".1"/><text x="${58+i*68}" y="118" font-family="Caveat,cursive" font-weight="700" font-size="72" fill="${c}" text-anchor="middle">${"3482"[i]}</text>`).join("")}</svg>`,
 steps:PV4.steps,mount:wbMount(PV4),
 gen(level){
  if(level===0){let n;do{n=rint(1000,9999)}while(new Set(String(n)).size<4||String(n).includes("0"));
   const p=rint(0,3),d=+String(n)[p],v=d*10**(3-p);
   return{kind:"num",ans:v,show:fmt(v),q:[A.wipe(),A.tx(L(pick([t3(`Vad är siffran ${d} värd i talet`,`What is the digit ${d} worth in`,`ما قيمة الرقم ${d} في العدد`),t3(`Vilket värde har siffran ${d} i talet`,`What value does the digit ${d} have in`,`ما قيمة الرقم ${d} في العدد`)])),400,90,40),A.tx(fmt(n),400,260,120)],
    sol:[A.wipe(),...pvHead(),...pvDigits(n,230),A.loop(PVX[p],196,46,58,PVC[p]),A.arrow(PVX[p],252,PVX[p],292,PVC[p]),A.tx(fmt(v),PVX[p],340,46,PVC[p]),A.tx(`${d} ${PVH()[p]} = ${fmt(v)}`,400,445,46,PVC[p])]}}
  if(level===1&&rint(0,1)){const s=pick([10,100,1000]),p=3-String(s).length+1,up=rint(0,1);let n;
   do{n=rint(1000,8999)}while(up?+String(n)[p]===9:+String(n)[p]===0||String(n).includes("0")&&rint(0,1));
   const r=up?n+s:n-s,o=[A.wipe(),...pvHead(),...pvDigits(n,180,80),A.tx(`${up?"+":"−"} ${fmt(s)}`,PVX[p]+50,262,34,"r","start"),A.arrow(PVX[p],222,PVX[p],276,"r"),...pvDigits(r,350,80,"g"),A.loop(PVX[p],324,44,52,"r")];
   o.push(A.hl(150,400,500,64),A.tx(`${fmt(n)} ${up?"+":"−"} ${fmt(s)} = ${fmt(r)}`,400,448,48,"g"));
   return{kind:"num",ans:r,show:fmt(r),q:[A.wipe(),A.tx(L(up?t3(`Vilket tal är ${fmt(s)} mer än`,`Which number is ${fmt(s)} more than`,`ما العدد الذي يزيد بمقدار ${s} على`):t3(`Vilket tal är ${fmt(s)} mindre än`,`Which number is ${fmt(s)} less than`,`ما العدد الذي يقل بمقدار ${s} عن`)),400,90,40),A.tx(fmt(n)+(lang==="ar"?"؟":"?"),400,260,120)],sol:o}}
  if(level===1){let d;do{d=[rint(1,9),rint(0,1)?0:rint(1,9),rint(0,1)?0:rint(1,9),rint(1,9)]}while(!d.includes(0));
   const n=d[0]*1000+d[1]*100+d[2]*10+d[3],parts=d.map((x,i)=>x*10**(3-i)).filter(x=>x);
   const o=[A.wipe(),...pvHead(),...pvDigits(n,230)];d.forEach((x,i)=>{if(!x)o.push(A.loop(PVX[i],196,46,58,"r"))});
   o.push(A.tx(`${parts.map(fmt).join(" + ")} = ${fmt(n)}`,400,445,46,"g"));
   return{kind:"num",ans:n,show:fmt(n),q:[A.wipe(),A.tx(L(t3("Skriv som ett tal:","Write as one number:","اكتبه عددًا واحدًا:")),400,110,40),A.tx(`${parts.map(fmt).join(" + ")} = ?`,400,260,60)],sol:o}}
  if(rint(0,1)){const ds=shuffle([1,2,3,4,5,6,7,8,9]).slice(0,4),big=rint(0,1),srt=ds.slice().sort((x,y)=>big?y-x:x-y),r=+srt.join("");
   const ask=big?t3("Bilda det största talet med siffrorna","Make the biggest number with the digits","كوّن أكبر عدد من الأرقام"):t3("Bilda det minsta talet med siffrorna","Make the smallest number with the digits","كوّن أصغر عدد من الأرقام");
   return{kind:"num",ans:r,show:fmt(r),q:[A.wipe(),A.tx(L(ask),400,90,38),A.tx(ds.join("   "),400,250,96,"b"),A.tx(L(t3("Använd varje siffra en gång.","Use each digit once.","استعمل كل رقم مرة واحدة.")),400,370,32)],
    sol:[A.wipe(),A.tx(L(ask),400,70,34),A.tx(ds.join("   "),400,150,60,"b"),A.tx(L(big?t3("Största siffran först, på tusentalsplatsen.","The biggest digit first, in the thousands place.","الرقم الأكبر أولًا، في منزلة الآلاف."):t3("Minsta siffran först, på tusentalsplatsen.","The smallest digit first, in the thousands place.","الرقم الأصغر أولًا، في منزلة الآلاف.")),400,230,30,"r"),
     A.hl(220,270,360,90),A.tx(fmt(r),400,340,96,"g"),A.tx(srt.join(big?" > ":" < "),400,440,40,"b")]}}
  let a,b;do{a=rint(1000,9999);const s=String(a).split(""),p=rint(1,3);s[p]=String(rint(0,9));b=+s.join("")}while(a===b);
  const opts=[fmt(a),fmt(b)];
  return{kind:"choice",opts,ans:a>b?0:1,show:fmt(Math.max(a,b)),q:[A.wipe(),A.tx(L(t3("Vilket tal är störst?","Which number is bigger?","أي العددين أكبر؟")),400,100,44),A.tx(fmt(a),220,280,90),A.tx(fmt(b),580,280,90)],sol:cmpBoard(a,b)}}
});

/* ---------- 2. Rounding ---------- */
function nline(x1,x2,y,ticks,labels){let d=R.line(x1,y,x2,y,.4);for(let i=0;i<=ticks;i++){const x=x1+(x2-x1)*i/ticks,big=labels.some(l=>l[0]===i);d+=R.line(x,y-(big?17:9),x,y+(big?17:9),.2)}
 return[A.p(d,"k",3.5),...labels.map(([i,s])=>A.tx(s,x1+(x2-x1)*i/ticks,y-30,34))]}
function roundBoard(n,to,part=3,y=260){const lo=Math.floor(n/to)*to,hi=lo+to,r=n-lo>=to/2?hi:lo,x=100+600*(n-lo)/to,o=[];
 if(part&1)o.push(...nline(100,700,y,10,[[0,fmt(lo)],[10,fmt(hi)]]),A.p(dots([[x,y]]),"r",20),A.tx(fmt(n),x,y-78,42,"r"),A.arrow(x,y-68,x,y-24,"r"));
 if(part&2){const cl=(r===lo),dl=n-lo,dh=hi-n;
  o.push(A.arrow(x,y+24,100,y+24,cl?"g":"o",-Math.min(70,(x-100)*.35)),A.tx(fmt(dl),(x+100)/2,y+80+Math.min(35,(x-100)*.17),34,cl?"g":"o"));
  o.push(A.arrow(x,y+24,700,y+24,cl?"o":"g",Math.min(70,(700-x)*.35)),A.tx(fmt(dh),(x+700)/2,y+80+Math.min(35,(700-x)*.17),34,cl?"o":"g"));
  o.push(A.hl(230,412,340,64),A.tx(`${fmt(n)} ≈ ${fmt(r)}`,400,462,56,"g"))}
 return o}
const RND={steps:[
 {say:t3("Ibland behöver vi inte ett exakt tal, bara ungefär. Var ligger 37 på tallinjen mellan 30 och 40?","Sometimes we don't need an exact number, just about. Where is 37 on the number line between 30 and 40?","أحيانًا لا نحتاج عددًا دقيقًا، بل تقريبيًا. أين يقع 37 على خط الأعداد بين 30 و40؟"),
  draw:()=>[A.wipe(),...roundBoard(37,10,1)]},
 {say:t3("Från 37 är det bara 3 steg till 40, men 7 steg till 30. 37 ligger närmast 40, så vi avrundar till 40. Tecknet ≈ betyder ungefär lika med.","From 37 it is only 3 steps to 40, but 7 steps to 30. 37 is closest to 40, so we round to 40. The sign ≈ means about equal to.","من 37 إلى 40 ثلاث خطوات فقط، وإلى 30 سبع خطوات. العدد 37 أقرب إلى 40، فنقرّبه إلى 40. والرمز ≈ يعني يساوي تقريبًا."),
  draw:()=>roundBoard(37,10,2)},
 {say:t3("Regeln: titta på siffran efter den plats du avrundar till. Är den 0, 1, 2, 3 eller 4 avrundar vi nedåt. Är den 5, 6, 7, 8 eller 9 avrundar vi uppåt.","The rule: look at the digit after the place you round to. If it is 0, 1, 2, 3 or 4 we round down. If it is 5, 6, 7, 8 or 9 we round up.","القاعدة: انظر إلى الرقم الذي بعد المنزلة التي تقرّب إليها. إذا كان 0 أو 1 أو 2 أو 3 أو 4 نقرّب للأسفل، وإذا كان 5 أو 6 أو 7 أو 8 أو 9 نقرّب للأعلى."),
  draw:()=>[A.wipe(),A.tx(L(t3("Titta på nästa siffra","Look at the next digit","انظر إلى الرقم التالي")),400,80,42),...[0,1,2,3,4,5,6,7,8,9].map(i=>qt(i,125+i*61,215,60,i<5?"b":"r")),
   A.loop(247,196,165,52,"b"),A.loop(552,196,165,52,"r"),A.arrow(247,262,247,330,"b"),A.arrow(552,330,552,262,"r"),
   A.tx(L(t3("nedåt","down","للأسفل")),247,375,38,"b"),A.tx(L(t3("uppåt","up","للأعلى")),552,375,38,"r"),A.tx("34 ≈ 30",247,450,44,"b"),A.tx("36 ≈ 40",552,450,44,"r")]},
 {say:t3("Avrunda 1 650 till hundratal. Talet ligger precis mitt emellan 1 600 och 1 700. När det är precis i mitten avrundar vi uppåt: 1 650 ≈ 1 700.","Round 1,650 to the nearest hundred. It is exactly halfway between 1,600 and 1,700. When it is exactly in the middle, we round up: 1,650 ≈ 1,700.","قرّب 1650 إلى أقرب مئة. يقع العدد في المنتصف تمامًا بين 1600 و1700. وعندما يكون في المنتصف تمامًا نقرّب للأعلى: 1650 ≈ 1700."),
  draw:()=>[A.wipe(),...roundBoard(1650,100,3)]},
 {say:t3("I affären: tröjan kostar 489 kr. Det är ungefär 500 kr. Med avrundning kan du snabbt räkna ut om pengarna räcker.","In the shop: the jumper costs 489 kr. That is about 500 kr. Rounding helps you check quickly if you have enough money.","في المتجر: سعر الكنزة 489 كرونة، أي حوالي 500 كرونة. التقريب يساعدك أن تعرف بسرعة هل يكفيك المال."),
  draw:()=>[A.wipe(),A.p(`M200,130L560,130L640,215L560,300L200,300Z`+R.circ(585,215,13),"o",4.5),A.tx("489 kr",390,245,84),A.arrow(400,320,400,385,"g"),A.tx("≈ 500 kr",400,460,66,"g")]}
]};
LESSONS.push({id:"round",subject:"math",grades:"4",kind:"wb",
 title:t3("Avrunda tal","Rounding numbers","تقريب الأعداد"),
 icon:`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#fff"/><path d="M30 100H290" stroke="#1d2433" stroke-width="3.5"/>${[0,1,2,3,4,5,6,7,8,9,10].map(i=>`<path d="M${30+i*26} ${i%10?92:86}V${i%10?108:114}" stroke="#1d2433" stroke-width="2.5"/>`).join("")}<circle cx="212" cy="100" r="8" fill="#d63b2f"/><path d="M216 120Q250 150 284 120" fill="none" stroke="#1e9e5a" stroke-width="3.5"/><text x="30" y="70" font-family="Caveat,cursive" font-weight="700" font-size="34" text-anchor="middle">30</text><text x="290" y="70" font-family="Caveat,cursive" font-weight="700" font-size="34" text-anchor="middle">40</text><text x="212" y="62" font-family="Caveat,cursive" font-weight="700" font-size="34" fill="#d63b2f" text-anchor="middle">37</text></svg>`,
 steps:RND.steps,mount:wbMount(RND),
 gen(level){let n,to;
  if(level===1&&rint(0,2)===0){/* estimate (överslag): round both numbers to tens first */
   let a,b;do{a=rint(12,89);b=rint(12,89)}while(a%10===0||b%10===0||a%10===5||b%10===5);const ra=Math.round(a/10)*10,rb=Math.round(b/10)*10,s=L(t3("Gör ett överslag. Avrunda båda talen till tiotal.","Estimate. Round both numbers to tens first.","قدّر الناتج. قرّب العددين إلى العشرات أولًا."));
   return{kind:"num",ans:ra+rb,show:String(ra+rb),q:[A.wipe(),A.tx(s,400,100,Math.min(38,760/(s.length*.5))),A.tx(`${a} + ${b} ≈ ?`,400,280,96)],
    sol:[A.wipe(),A.tx(`${a} ≈ ${ra}`,400,110,52,"b"),A.tx(`${b} ≈ ${rb}`,400,200,52,"b"),A.hl(230,262,340,70),A.tx(`${ra} + ${rb} = ${ra+rb}`,400,312,52,"g"),A.tx(`${a} + ${b} ≈ ${ra+rb}`,400,420,44)]}}
  if(level===0){to=10;do{n=rint(11,99)}while(n%10===0)}
  else if(level===1){to=10;do{n=rint(101,999)}while(n%10===0)}
  else{to=100;do{n=rint(1001,9999)}while(n%100===0)}
  const r=Math.round(n/to)*to;
  if(level&&rint(0,3)===0){const it=pick([t3("En cykel","A bike","دراجة"),t3("En tv","A TV","تلفاز"),t3("En resa","A trip","رحلة")]),s1=L(t3(`${it.sv} kostar ${fmt(n)} kr.`,`${it.en} costs ${fmt(n)} kr.`,`سعر ${it.ar} ${fmt(n)} كرونة.`)),
    s2=L(to===10?t3("Ungefär hur mycket? Avrunda till tiotal kronor.","About how much? Round to tens of kronor.","كم السعر تقريبًا؟ قرّب إلى أقرب عشر كرونات."):t3("Ungefär hur mycket? Avrunda till hundratal kronor.","About how much? Round to hundreds of kronor.","كم السعر تقريبًا؟ قرّب إلى أقرب مئة كرونة."));
   return{kind:"num",ans:r,show:`${fmt(r)} kr`,q:[A.wipe(),A.p(`M200,150L560,150L640,235L560,320L200,320Z`+R.circ(585,235,13),"o",4.5),A.tx(`${fmt(n)} kr`,390,262,Math.min(84,330/((fmt(n).length+3)*.5))),A.tx(s1,400,60,40),A.tx(s2,400,400,Math.min(36,760/(s2.length*.5)),"b")],
    sol:[A.wipe(),...roundBoard(n,to,3)]}}
  const ask=to===10?pick([t3("Avrunda till närmaste tiotal:","Round to the nearest ten:","قرّب إلى أقرب عشرة:"),t3("Avrunda till tiotal:","Round to tens:","قرّب إلى العشرات:"),t3("Avrunda talet till hela tiotal:","Round the number to whole tens:","قرّب العدد إلى عشرات كاملة:")])
   :pick([t3("Avrunda till närmaste hundratal:","Round to the nearest hundred:","قرّب إلى أقرب مئة:"),t3("Avrunda till hundratal:","Round to hundreds:","قرّب إلى المئات:")]);
  return{kind:"num",ans:r,show:fmt(r),q:[A.wipe(),A.tx(L(ask),400,100,42),A.tx(fmt(n),400,280,120)],
   sol:[A.wipe(),...roundBoard(n,to,3)]}}
});

/* ---------- 4. Subtraction with exchange ---------- */
function vSub(a,b,top=0){
 const n=String(a).length,R0=430,CW=74,cx=j=>R0-j*CW,COL=["r","b","g"];
 const HDR={sv:["E","T","H"],en:["O","T","H"],ar:["آ","ع","م"]}[lang];
 const y={hdr:105+top,carry:142+top,a:200+top,b:272+top,line:294+top,s:368+top};
 const t=String(a).split("").reverse().map(Number),bd=j=>Math.floor(b/10**j)%10,shownY=t.map(()=>y.a),out=[];
 for(let j=0;j<n;j++){out.push(A.band(cx(j)-32,y.hdr+14,64,y.s-y.hdr+12,COL[j]));out.push(A.tx(HDR[j],cx(j),y.hdr,32,COL[j]))}
 t.forEach((d,j)=>out.push(A.tx(d,cx(j),y.a,66)));
 String(b).split("").reverse().forEach((d,j)=>out.push(A.tx(d,cx(j),y.b,66)));
 out.push(A.tx("−",cx(n-1)-58,y.b-4,58));
 out.push(A.p(R.line(cx(n-1)-82,y.line,cx(0)+38,y.line,.6),"k",4.5));
 let row=0;
 for(let j=0;j<n;j++){
  const sub=bd(j);
  if(j===n-1&&j>0&&t[j]-sub===0&&b<10**j)break;
  out.push(A.hl(cx(j)-30,y.a-56,60,y.b-y.a+72));
  if(t[j]<sub){const k=j+1,yk=shownY[k];
   out.push(A.p(R.line(cx(k)-20,yk+4,cx(k)+22,yk-52,.4),"r",4));
   t[k]-=1;shownY[k]=y.carry;out.push(A.tx(t[k],cx(k)+4,y.carry,34,"r"));
   out.push(A.tx("1",cx(j)-(shownY[j]===y.a?30:18),shownY[j]===y.a?y.a-34:y.carry,shownY[j]===y.a?34:34,"r"));t[j]+=10}
  const r=t[j]-sub;
  out.push(A.tx(`${t[j]} − ${sub} = ${r}`,650,y.a-20+row*62,36,COL[j]));row++;
  if(!(j===n-1&&j>0&&r===0))out.push(A.tx(r,cx(j),y.s,66,"g"));
 }
 const res=a-b,m=String(res).length;
 out.push(A.loop((cx(0)+cx(m-1))/2,y.s-24,m*CW/2+22,44,"g"));
 return out;
}
const WS={tens:t3("tiotal","tens","عشرات"),ones:t3("ental","ones","آحاد"),swap:t3("1 tiotal = 10 ental","1 ten = 10 ones","عشرة واحدة = 10 آحاد")};
const crossOnes=(x,y,k,per)=>{let d="";for(let i=0;i<k;i++){const X=x+(i%per)*24,Y=y+Math.floor(i/per)*24;d+=R.line(X-3,Y+21,X+21,Y-3,.2)}return d};
const SUB={steps:[
 {say:t3("Nu räknar vi 52 − 27. Först ritar vi 52: fem tiotal och två ental.","Now let's work out 52 − 27. First we draw 52: five tens and two ones.","الآن نحسب 52 − 27. أولًا نرسم 52: خمس عشرات وآحاد اثنان."),
  draw:()=>[A.wipe(),A.tx("52 − 27 = ?",400,62,58),...[0,1,2,3,4].map(i=>rod(110+i*34,110,150,"b")),ones(310,200,2,"r"),A.tx(`5 ${L(WS.tens)}`,190,320,36,"b"),A.tx(`2 ${L(WS.ones)}`,330,320,36,"r")]},
 {say:t3("Vi ska ta bort 7 ental, men det finns bara 2. Då växlar vi ett tiotal mot tio ental.","We need to take away 7 ones, but there are only 2. So we exchange one ten for ten ones.","علينا أن نطرح 7 آحاد، لكن عندنا 2 فقط. لذلك نستبدل عشرة واحدة بعشرة آحاد."),
  draw:()=>[A.p(R.line(244,104,290,268,.4),"r",4.5),A.arrow(300,150,455,160,"g",-22),ones(470,140,10,"g",5),A.tx(L(WS.swap),615,250,34,"g")]},
 {say:t3("Nu har vi 4 tiotal och 12 ental. Vi tar bort 7 ental: 12 − 7 = 5.","Now we have 4 tens and 12 ones. We take away 7 ones: 12 − 7 = 5.","صار عندنا 4 عشرات و12 آحادًا. نطرح 7 آحاد: 12 − 7 = 5."),
  draw:()=>[A.wipe(),A.tx("52 − 27",400,62,50),...[0,1,2,3].map(i=>rod(110+i*34,110,150,"b")),ones(300,130,12,"r",4),A.p(crossOnes(300,130,7,4),"k",3.5),A.tx("12 − 7 = 5",620,170,46,"r")]},
 {say:t3("Sedan tar vi bort 2 tiotal: 4 − 2 = 2. Kvar är 2 tiotal och 5 ental. Svaret är 25!","Then we take away 2 tens: 4 − 2 = 2. What is left is 2 tens and 5 ones. The answer is 25!","ثم نطرح عشرتين: 4 − 2 = 2. يبقى عشرتان و5 آحاد. الجواب 25!"),
  draw:()=>[A.p(R.line(176,104,206,268,.3)+R.line(210,104,240,268,.3),"k",4),A.tx("4 − 2 = 2",620,250,46,"b"),A.hl(205,365,390,70),A.tx("52 − 27 = 25",400,420,62,"g")]},
 {say:t3("Så här ser det ut med uppställning. Vi börjar med entalen. 2 − 7 går inte, så vi växlar ett tiotal: femman blir 4 och tvåan blir 12.","This is how it looks in columns. We start with the ones. 2 − 7 doesn't work, so we exchange a ten: the 5 becomes 4 and the 2 becomes 12.","هكذا تبدو العملية عموديًا. نبدأ بالآحاد. 2 − 7 لا يصح، فنستلف عشرة: يصبح 5 أربعة ويصبح 2 اثني عشر."),
  draw:()=>[A.wipe(),...vSub(52,27)]},
 {say:t3("Kontrollera alltid med addition: 25 + 27 = 52. Det stämmer!","Always check with addition: 25 + 27 = 52. It matches!","تحقّق دائمًا بالجمع: 25 + 27 = 52. صحيح!"),
  draw:()=>[A.wipe(),...vAdd(25,27),A.tx("✓",640,368,70,"g")]}
]};
LESSONS.push({id:"sub",subject:"math",grades:"4",kind:"wb",
 title:t3("Subtraktion med växling","Subtraction with exchange","الطرح مع الاستلاف"),
 icon:`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#fff"/><g font-family="Caveat,cursive" font-weight="700" text-anchor="middle"><text x="150" y="52" font-size="28" fill="#d63b2f">4</text><text x="190" y="52" font-size="24" fill="#d63b2f">1</text><text x="150" y="92" font-size="48">5</text><text x="200" y="92" font-size="48">2</text><text x="110" y="132" font-size="44">−</text><text x="150" y="132" font-size="48">2</text><text x="200" y="132" font-size="48">7</text><text x="150" y="172" font-size="48" fill="#1e9e5a">2</text><text x="200" y="172" font-size="48" fill="#1e9e5a">5</text></g><path d="M135 92L165 56" stroke="#d63b2f" stroke-width="3"/><path d="M100 140H225" stroke="#1d2433" stroke-width="3"/></svg>`,
 steps:SUB.steps,mount:wbMount(SUB),
 gen(level){let a,b;
  if(level===0){do{a=rint(35,99);b=rint(11,a-10)}while(a%10<b%10)}
  else if(level===1){do{a=rint(31,98);b=rint(12,a-5)}while(a%10>=b%10||b%10===0)}
  else{do{a=rint(211,989);b=rint(105,a-50)}while(a%10>=b%10||Math.floor(a/10)%10===0)}
  const eq=`${a} − ${b} = ?`,v=rint(0,4),fz=(s,z)=>Math.min(z,760/(String(s).length*.5));
  if(!v)return{kind:"num",ans:a-b,q:[A.wipe(),A.tx(eq,400,64,56)],sol:vSub(a,b,0)};
  const sol=[A.wipe(),A.tx(eq,400,64,56),...vSub(a,b,0)];
  if(v===1)return{kind:"num",ans:a-b,q:[A.wipe(),A.tx(L(t3("Beräkna:","Calculate:","احسب:")),400,150,42),A.tx(eq,400,290,80)],sol};
  if(v===2){const s=L(pick([t3(`Vad är differensen mellan ${a} och ${b}?`,`What is the difference between ${a} and ${b}?`,`ما ناتج طرح ${b} من ${a}؟`),t3(`Hur mycket större är ${a} än ${b}?`,`How much bigger is ${a} than ${b}?`,`بكم يزيد ${a} على ${b}؟`)]));
   return{kind:"num",ans:a-b,q:[A.wipe(),A.tx(s,400,240,fz(s,46))],sol}}
  const st=pick([[t3(`Olle har ${a} kr. Han köper en bok för ${b} kr.`,`Olle has ${a} kr. He buys a book for ${b} kr.`,`مع أولي ${a} كرونة، ويشتري كتابًا بـ ${b} كرونة.`),t3("Hur mycket pengar har han kvar?","How much money does he have left?","كم كرونة يبقى معه؟")],
   [t3(`Tåget har ${a} platser. ${b} platser är sålda.`,`The train has ${a} seats. ${b} seats are sold.`,`عدد المقاعد في القطار ${a}، وعدد المقاعد المبيعة ${b}.`),t3("Hur många platser är kvar?","How many seats are left?","كم مقعدًا بقي؟")],
   [t3(`Lag A fick ${a} poäng och lag B fick ${b} poäng.`,`Team A got ${a} points and team B got ${b} points.`,`نقاط الفريق A ${a}، ونقاط الفريق B ${b}.`),t3("Hur stor är skillnaden?","How big is the difference?","ما الفرق بين النقاط؟")]]);
  const s1=L(st[0]),s2=L(st[1]);
  return{kind:"num",ans:a-b,q:[A.wipe(),A.tx(s1,400,170,fz(s1,40)),A.tx(s2,400,250,fz(s2,40),"b")],sol}}
});

/* ---------- 5. Multiplication ---------- */
const apple=(x,y)=>R.circ(x,y,15)+R.line(x,y-15,x+5,y-26,.2);
function arrayBoard(r,c){const gap=Math.min(46,330/c,300/r),x0=70+(360-gap*(c-1))/2,y0=110+(300-gap*(r-1))/2,o=[];
 for(let i=0;i<r;i++)o.push(A.p(dots(dotGrid(x0,y0+i*gap,c,1,gap)),"b",Math.max(12,gap*.5)));
 o.push(A.tx(`${r} ${L(t3("rader","rows","صفوف"))}`,610,150,36,"b"),A.tx(`${c} ${L(t3("i varje rad","in each row","في كل صف"))}`,610,210,36,"b"));
 if(r<=5)o.push(A.tx(Array(r).fill(c).join(" + "),610,300,34));
 o.push(A.hl(470,375,280,66),A.tx(`${r} ${MUL()} ${c} = ${r*c}`,610,425,54,"g"));return o}
function mulBoard(a,b){const TT=Math.floor(a/10)*10,O=a%10,M=MUL(),o=[A.wipe(),A.tx(`${a} ${M} ${b} = ?`,400,60,52)];
 o.push(A.band(150,130,360,120,"b"),A.band(510,130,140,120,"r"),A.p(R.rect(150,130,500,120)+R.line(510,130,510,250,.4),"k",4));
 o.push(A.tx(TT,330,118,38,"b"),A.tx(O,580,118,38,"r"),A.tx(b,120,205,40));
 o.push(A.tx(`${TT} ${M} ${b} = ${TT*b}`,330,205,40,"b"),A.tx(`${O} ${M} ${b} = ${O*b}`,580,205,30,"r"));
 o.push(A.tx(`${TT*b} + ${O*b} = ${a*b}`,400,350,54,"g"),A.loop(400,330,190,48,"g"));return o}
const MULT={steps:[
 {say:t3("Det finns 3 påsar med 4 äpplen i varje. Hur många äpplen är det sammanlagt?","There are 3 bags with 4 apples in each. How many apples are there altogether?","هناك 3 أكياس، في كل كيس 4 تفاحات. كم تفاحة في المجموع؟"),
  draw:()=>[A.wipe(),...[160,400,640].flatMap(cx=>[A.p(R.loop(cx,215,100,78),"k",3.5),A.p([[-30,-22],[30,-22],[-30,24],[30,24]].map(([dx,dy])=>apple(cx+dx,215+dy)).join(""),"r",3.5)])]},
 {say:t3("Vi kan räkna 4 + 4 + 4 = 12. Men det går snabbare med multiplikation: 3 · 4 = 12. Det betyder 3 grupper med 4 i varje.","We can count 4 + 4 + 4 = 12. But multiplication is quicker: 3 × 4 = 12. It means 3 groups with 4 in each.","يمكن أن نعدّ 4 + 4 + 4 = 12. لكن الضرب أسرع: 3 × 4 = 12. ومعناه 3 مجموعات في كل منها 4."),
  draw:()=>[A.tx("4 + 4 + 4 = 12",400,375,50),A.hl(250,405,300,68),A.tx(`3 ${MUL()} 4 = 12`,400,455,60,"b")]},
 {say:t3("Här står 12 prickar i 3 rader med 4 i varje: 3 · 4. Läser vi kolumnerna blir det 4 · 3. Svaret är samma, ordningen spelar ingen roll.","Here are 12 dots in 3 rows of 4: 3 × 4. If we read the columns, it is 4 × 3. The answer is the same: the order doesn't matter.","هنا 12 نقطة في 3 صفوف، في كل صف 4: أي 3 × 4. وإذا قرأنا الأعمدة تصبح 4 × 3. الجواب نفسه، فالترتيب لا يهم."),
  draw:()=>[A.wipe(),...[0,1,2].map(i=>A.p(dots(dotGrid(140,150+i*70,4,1,70)),"b",26)),A.p([0,1,2,3].map(c=>R.loop(140+c*70,220,28,108)).join(""),"g",3),
   A.tx(`3 ${MUL()} 4 = 12`,620,190,50,"b"),A.tx(`4 ${MUL()} 3 = 12`,620,280,50,"g"),A.tx(L(t3("Ordningen spelar ingen roll!","The order doesn't matter!","الترتيب لا يهم!")),400,420,42,"r")]},
 {say:t3("Större tal delar vi upp. 23 är 20 och 3. 20 · 4 = 80 och 3 · 4 = 12. Tillsammans blir det 80 + 12 = 92.","We split bigger numbers. 23 is 20 and 3. 20 × 4 = 80 and 3 × 4 = 12. Together that makes 80 + 12 = 92.","الأعداد الكبيرة نجزّئها. 23 هي 20 و3. 20 × 4 = 80 و3 × 4 = 12. والمجموع 80 + 12 = 92."),
  draw:()=>mulBoard(23,4)},
 {say:t3("En glass kostar 15 kr. Vad kostar 6 glassar? 6 · 10 = 60 och 6 · 5 = 30. Det blir 90 kr.","An ice cream costs 15 kr. How much do 6 ice creams cost? 6 × 10 = 60 and 6 × 5 = 30. That makes 90 kr.","سعر البوظة 15 كرونة. كم سعر 6 بوظات؟ 6 × 10 = 60 و6 × 5 = 30. المجموع 90 كرونة."),
  draw:()=>{const M=MUL();return[A.wipe(),A.p([0,1,2,3,4,5].map(i=>{const x=150+i*100;return R.circ(x,110,22)+R.line(x-20,122,x,190,.3)+R.line(x+20,122,x,190,.3)}).join(""),"o",4),A.tx("15 kr",720,120,34),
   A.tx(`6 ${M} 15 = ?`,400,265,48),A.tx(`6 ${M} 10 = 60`,270,345,40,"b"),A.tx(`6 ${M} 5 = 30`,530,345,40,"b"),A.tx("60 + 30 = 90 kr",400,440,54,"g")]}}
]};
LESSONS.push({id:"mul",subject:"math",grades:"4",kind:"wb",
 title:t3("Multiplikation","Multiplication","الضرب"),
 icon:`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#fff"/>${dotGrid(50,50,4,3,34).map(([x,y])=>`<circle cx="${x}" cy="${y}" r="10" fill="#2257c9"/>`).join("")}<text x="240" y="108" font-family="Caveat,cursive" font-weight="700" font-size="46" text-anchor="middle">3·4=12</text></svg>`,
 steps:MULT.steps,mount:wbMount(MULT),
 gen(level){const v=rint(0,3),fz=(s,z)=>Math.min(z,760/(String(s).length*.5)),two=(s1,s2)=>[A.wipe(),A.tx(s1,400,170,fz(s1,40)),A.tx(s2,400,250,fz(s2,40),"b")];
  if(level<2){const r=level?rint(6,9):rint(2,5),c=level?rint(3,9):rint(2,9),eq=`${r} ${MUL()} ${c} = ?`,sol=[A.wipe(),...arrayBoard(r,c)];
   if(v===1){const s=L(t3(`Vad är produkten av ${r} och ${c}?`,`What is the product of ${r} and ${c}?`,`ما حاصل ضرب ${r} في ${c}؟`));return{kind:"num",ans:r*c,q:[A.wipe(),A.tx(s,400,240,fz(s,46))],sol}}
   if(v===2){const st=pick([[t3(`Det finns ${r} påsar med ${c} äpplen i varje.`,`There are ${r} bags with ${c} apples in each.`,`عدد الأكياس ${r}، وعدد التفاحات في كل كيس ${c}.`),t3("Hur många äpplen är det sammanlagt?","How many apples are there in total?","كم تفاحة في المجموع؟")],
     [t3(`I salen står ${r} rader med ${c} stolar i varje.`,`The hall has ${r} rows with ${c} chairs in each.`,`عدد صفوف الكراسي في القاعة ${r}، وفي كل صف ${c}.`),t3("Hur många stolar är det totalt?","How many chairs are there in total?","كم كرسيًّا في القاعة إجمالًا؟")]]);
    return{kind:"num",ans:r*c,q:two(L(st[0]),L(st[1])),sol}}
   return{kind:"num",ans:r*c,q:[A.wipe(),A.tx(eq,400,64,56)],sol}}
  let a;do{a=rint(12,49)}while(a%10===0);const b=rint(2,6);
  if(v>=2){const st=pick([[t3(`En glass kostar ${a} kr.`,`An ice cream costs ${a} kr.`,`سعر قطعة البوظة ${a} كرونة، وعدد القطع ${b}.`),t3(`Vad kostar ${b} glassar?`,`How much do ${b} ice creams cost?`,"كم الثمن كله؟")],
     [t3(`En ask innehåller ${a} kritor.`,`A box holds ${a} crayons.`,`في العلبة ${a} قلم تلوين، وعدد العلب ${b}.`),t3(`Hur många kritor finns i ${b} askar?`,`How many crayons are in ${b} boxes?`,"كم قلم تلوين في كل العلب؟")]]);
   return{kind:"num",ans:a*b,q:two(L(st[0]),L(st[1])),sol:mulBoard(a,b)}}
  if(v===1)return{kind:"num",ans:a*b,q:[A.wipe(),A.tx(L(t3("Beräkna produkten:","Calculate the product:","احسب حاصل الضرب:")),400,150,42),A.tx(`${a} ${MUL()} ${b}`,400,290,80)],sol:mulBoard(a,b)};
  return{kind:"num",ans:a*b,q:[A.wipe(),A.tx(`${a} ${MUL()} ${b} = ?`,400,64,56)],sol:mulBoard(a,b)}}
});

/* ---------- 6. Division ---------- */
function groupsBoard(g,s,r,y0=120){const tot=g+(r?1:0),W=Math.min(160,720/tot),x0=(800-W*tot)/2,cols=s<=4?2:3,gap=Math.min(24,W*.26),loops=[],pts=[],left=[];
 for(let i=0;i<tot;i++){const cx=x0+W*(i+.5),k=i<g?s:r,rows=Math.ceil(k/cols);if(i<g)loops.push(R.loop(cx,y0+90,W*.42,85));
  for(let j=0;j<k;j++)(i<g?pts:left).push([cx-(cols-1)*gap/2+(j%cols)*gap,y0+90-(rows-1)*gap/2+Math.floor(j/cols)*gap])}
 const o=[A.p(dots(pts),"b",14),A.p(loops.join(""),"k",3)];
 if(r){o.push(A.p(dots(left),"r",14),A.p(R.loop(x0+W*(g+.5),y0+90,W*.42,85),"r",3),A.tx(`${L(REST)} ${r}`,x0+W*(g+.5),y0+215,30,"r"))}
 return o}
const DIVL={steps:[
 {say:t3("12 kakor ska delas lika mellan 3 barn. Hur många kakor får varje barn?","12 biscuits are shared equally between 3 children. How many biscuits does each child get?","12 كعكة تُقسم بالتساوي على 3 أطفال. كم كعكة يأخذ كل طفل؟"),
  draw:()=>[A.wipe(),A.p(dotGrid(250,105,6,2,60).map(([x,y])=>R.circ(x,y,20)).join(""),"o",4),A.p(dots(dotGrid(244,99,6,2,60).concat(dotGrid(256,111,6,2,60))),"k",6),...[170,400,630].map(x=>A.p(R.loop(x,370,100,40),"k",3.5))]},
 {say:t3("Vi delar ut en kaka i taget till varje barn, runt runt, tills kakorna är slut. Varje barn får 4. Vi skriver 12 / 3 = 4.","We hand out one biscuit at a time to each child, round and round, until they are gone. Each child gets 4. We write 12 ÷ 3 = 4.","نوزّع كعكة واحدة على كل طفل بالدور حتى تنتهي الكعكات. يأخذ كل طفل 4. ونكتب 12 ÷ 3 = 4."),
  draw:()=>[A.arrow(320,200,190,320,"g",20),A.arrow(400,200,400,320,"g"),A.arrow(480,200,610,320,"g",-20),...[170,400,630].map(x=>A.p([0,1,2,3].map(j=>R.circ(x-45+j*30,362,12)).join(""),"o",3.5)),A.tx(`12 ${DIVS()} 3 = 4`,400,470,52,"b")]},
 {say:t3("Division är multiplikation baklänges. Kan du 3 · 4 = 12, så vet du också att 12 / 3 = 4 och 12 / 4 = 3.","Division is multiplication backwards. If you know 3 × 4 = 12, you also know 12 ÷ 3 = 4 and 12 ÷ 4 = 3.","القسمة هي الضرب بالعكس. إذا كنت تعرف 3 × 4 = 12 فأنت تعرف أيضًا أن 12 ÷ 3 = 4 و12 ÷ 4 = 3."),
  draw:()=>{const M=MUL(),D=DIVS();return[A.wipe(),A.p(plines([[200,80],[60,360],[340,360]]),"k",4.5),A.tx("12",200,220,58,"r"),A.tx("3",140,330,52,"b"),A.tx("4",260,330,52,"g"),
   A.tx(`3 ${M} 4 = 12`,580,150,50),A.tx(`12 ${D} 3 = 4`,580,250,50,"g"),A.tx(`12 ${D} 4 = 3`,580,350,50,"b")]}},
 {say:t3("Ibland går det inte jämnt ut. 14 / 3: varje grupp får 4, och 2 blir över. Vi säger 4, rest 2.","Sometimes it doesn't share out exactly. 14 ÷ 3: each group gets 4, and 2 are left over. We say 4, remainder 2.","أحيانًا لا تنقسم الأشياء بالتساوي تمامًا. 14 ÷ 3: كل مجموعة تأخذ 4 ويبقى 2. نقول 4 والباقي 2."),
  draw:()=>[A.wipe(),...groupsBoard(3,4,2,90),A.tx(`14 ${DIVS()} 3 = 4 ${L(REST)} 2`,400,440,52,"g")]},
 {say:t3("25 elever ska bilda lag med 4 i varje. 25 / 4 = 6, rest 1. Det blir 6 lag och 1 elev över.","25 pupils make teams of 4. 25 ÷ 4 = 6, remainder 1. That makes 6 teams with 1 pupil left over.","25 تلميذًا يكوّنون فرقًا، في كل فريق 4. 25 ÷ 4 = 6 والباقي 1. أي 6 فرق ويبقى تلميذ واحد."),
  draw:()=>[A.wipe(),...groupsBoard(6,4,1,90),A.tx(`25 ${DIVS()} 4 = 6 ${L(REST)} 1`,400,440,52,"g")]}
]};
LESSONS.push({id:"div",subject:"math",grades:"4",kind:"wb",
 title:t3("Division","Division","القسمة"),
 icon:`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#fff"/>${[70,160,250].map(x=>`<ellipse cx="${x}" cy="100" rx="38" ry="50" fill="none" stroke="#1d2433" stroke-width="3"/>${dotGrid(x-10,80,2,2,20).map(([a,b])=>`<circle cx="${a}" cy="${b}" r="7" fill="#2257c9"/>`).join("")}`).join("")}</svg>`,
 steps:DIVL.steps,mount:wbMount(DIVL),
 gen(level){const D=DIVS(),v=rint(0,3),fz=(s,z)=>Math.min(z,760/(String(s).length*.5)),two=(s1,s2)=>[A.wipe(),A.tx(s1,400,150,fz(s1,40)),A.tx(s2,400,230,fz(s2,40),"b")];
  if(level<2){const b=level?rint(6,9):rint(2,5),q=rint(2,9),a=b*q;
   const qq=v===1?[A.wipe(),A.tx(L(t3("Beräkna kvoten:","Calculate the quotient:","احسب خارج القسمة:")),400,150,42),A.tx(`${a} ${D} ${b}`,400,290,80)]
    :v===2?two(...pick([[t3(`${a} kakor delas lika mellan ${b} barn.`,`${a} biscuits are shared equally between ${b} children.`,`عدد الكعكات ${a}، وعدد الأطفال ${b}، والقسمة بالتساوي.`),t3("Hur många kakor får varje barn?","How many biscuits does each child get?","كم كعكة يأخذ كل طفل؟")],
      [t3(`${a} elever delas in i ${b} lika stora grupper.`,`${a} pupils are split into ${b} equal groups.`,`عدد التلاميذ ${a}، وعدد المجموعات المتساوية ${b}.`),t3("Hur många elever blir det i varje grupp?","How many pupils are in each group?","كم تلميذًا في كل مجموعة؟")]]).map(L))
    :[A.wipe(),A.tx(`${a} ${D} ${b} = ?`,400,64,56)];
   return{kind:"num",ans:q,q:qq,
   sol:[A.wipe(),A.tx(`${a} ${D} ${b} = ${q}`,400,64,50,"g"),...groupsBoard(b,q,0,100),A.tx(`${L(t3("eftersom","because","لأن"))} ${b} ${MUL()} ${q} = ${a}`,400,440,42,"b")]}}
  const b=rint(2,6),q=rint(2,8),r=rint(1,b-1),a=b*q+r;
  return{kind:"pair",ans:[q,r],labels:[t3("svar","answer","الناتج"),REST],show:`${q} ${L(REST)} ${r}`,q:v>=2?two(L(t3(`${a} elever ska bilda lag med ${b} i varje lag.`,`${a} pupils make teams of ${b}.`,`عدد التلاميذ ${a}، وفي كل فريق ${b}.`)),L(t3("Hur många lag blir det, och hur många blir över?","How many teams are there, and how many are left over?","كم فريقًا يتكوّن؟ وكم تلميذًا يبقى؟"))):[A.wipe(),A.tx(`${a} ${D} ${b} = ?`,400,64,56)],
   sol:[A.wipe(),A.tx(`${a} ${D} ${b} = ${q} ${L(REST)} ${r}`,400,64,50,"g"),...groupsBoard(b,q,r,100),A.tx(`${b} ${MUL()} ${q} + ${r} = ${a}`,400,450,42,"b")]}}
});

/* ---------- 8. Decimals ---------- */
const part10=(x,y,w,h,k,from=0)=>`M${f1(x+w*from/10)},${y}h${f1(w*k/10)}v${h}h${f1(-w*k/10)}Z`;
const bar10=(x,y,w,h,k,c="b")=>[A.p(R.bar(x,y,w,h,10),"k",3.5),...(k?[A.hatch(part10(x,y,w,h,k),c)]:[])];
const SEP=()=>lang==="sv"?",":".";
function decCol(a,b){/* a, b in tenths, sum below 10 wholes */
 const s=a+b,X={o:360,c:405,t:450},y={h:110,c:150,a:210,b:280,l:302,s:376},o=[A.wipe(),A.tx(`${dfmt(a/10)} + ${dfmt(b/10)} = ?`,400,60,46)];
 o.push(A.band(X.o-32,y.h+12,64,y.s-y.h+10,"b"),A.band(X.t-32,y.h+12,64,y.s-y.h+10,"r"));
 o.push(A.tx(L(t3("E","O","آ")),X.o,y.h,30,"b"),A.tx(L(t3("t","t","ع")),X.t,y.h,30,"r"));
 [[a,y.a],[b,y.b]].forEach(([v,yy])=>o.push(A.tx(Math.floor(v/10),X.o,yy,64),A.tx(SEP(),X.c,yy,64),A.tx(v%10,X.t,yy,64)));
 o.push(A.tx("+",X.o-60,y.b-4,56),A.p(R.line(X.o-80,y.l,X.t+38,y.l,.5),"k",4.5));
 const tt=a%10+b%10,carry=tt>=10?1:0;
 o.push(A.hl(X.t-30,y.a-54,60,y.b-y.a+70),A.tx(`${a%10} + ${b%10} = ${tt}`,640,180,36,"r"));
 if(carry)o.push(A.tx("1",X.o,y.c,32,"r"),A.tx(L(t3("10 tiondelar = 1 hel","10 tenths = 1 whole","10 أعشار = واحد صحيح")),640,232,26,"r"));
 o.push(A.tx(tt%10,X.t,y.s,64,"g"),A.tx(`${Math.floor(a/10)} + ${Math.floor(b/10)}${carry?" + 1":""} = ${Math.floor(s/10)}`,640,300,36,"b"));
 o.push(A.tx(Math.floor(s/10),X.o,y.s,64,"g"),A.tx(SEP(),X.c,y.s,64,"g"),A.loop(X.c,y.s-22,90,44,"g"));return o}
const DEC={steps:[
 {say:t3("Stången är delad i 10 lika delar. 3 delar är målade. Det är 3 tiondelar, som vi skriver 3/10 eller 0,3.","The bar is split into 10 equal parts. 3 parts are shaded. That is 3 tenths, which we write as 3/10 or 0.3.","هذا الشريط مقسوم إلى 10 أجزاء متساوية، ولُوّن منها 3. هذه ثلاثة أعشار، نكتبها 3/10 أو 0.3."),
  draw:()=>[A.wipe(),...bar10(150,100,500,80,3),...A.frac(3,10,270,290,64,"b"),A.tx("=",380,315,58),A.tx(dfmt(.3),500,318,84,"b"),A.tx(L(t3("tre tiondelar","three tenths","ثلاثة أعشار")),400,450,42)]},
 {say:t3("1,4 betyder 1 hel och 4 tiondelar. Kommat skiljer de hela från delarna.","1.4 means 1 whole and 4 tenths. The decimal point separates the wholes from the parts.","1.4 تعني واحدًا صحيحًا و4 أعشار. الفاصلة العشرية تفصل الأعداد الصحيحة عن الأجزاء."),
  draw:()=>[A.wipe(),...bar10(150,70,500,64,10,"g"),...bar10(150,160,500,64,4,"b"),A.tx("1",105,115,48,"g"),A.tx(dfmt(.4),95,205,38,"b"),
   A.band(290,262,90,200,"g"),A.band(420,262,90,200,"b"),A.tx(L(t3("ental","ones","آحاد")),335,300,28,"g"),A.tx(L(t3("tiondelar","tenths","أعشار")),465,300,28,"b"),
   A.tx("1",335,420,96,"g"),A.tx(SEP(),400,420,96),A.tx("4",465,420,96,"b")]},
 {say:t3("På tallinjen mellan 0 och 1 finns tio små steg. 0,7 ligger sju steg från noll, närmare 1 än 0.","On the number line between 0 and 1 there are ten small steps. 0.7 is seven steps from zero, closer to 1 than to 0.","على خط الأعداد بين 0 و1 عشر خطوات صغيرة. العدد 0.7 يبعد سبع خطوات عن الصفر، فهو أقرب إلى 1 منه إلى 0."),
  draw:()=>[A.wipe(),...nline(100,700,260,10,[[0,"0"],[5,dfmt(.5)],[10,"1"]]),A.arrow(100,285,520,285,"b",70),A.tx(L(t3("7 tiondelar","7 tenths","7 أعشار")),310,395,36,"b"),A.p(dots([[520,260]]),"r",20),A.tx(dfmt(.7),520,195,48,"r")]},
 {say:t3("0,8 + 0,6: 8 tiondelar och 6 tiondelar blir 14 tiondelar. Tio tiondelar blir en hel, så svaret är 1,4.","0.8 + 0.6: 8 tenths and 6 tenths make 14 tenths. Ten tenths make one whole, so the answer is 1.4.","0.8 + 0.6: ثمانية أعشار وستة أعشار تساوي 14 عُشرًا. وكل عشرة أعشار تساوي واحدًا صحيحًا، إذن الجواب 1.4."),
  draw:()=>[A.wipe(),A.tx(`${dfmt(.8)} + ${dfmt(.6)} = ?`,400,55,48),...bar10(60,90,360,50,8,"b"),...bar10(60,160,360,50,6,"g"),
   A.p(R.bar(60,290,360,50,10)+R.bar(60,370,360,50,10),"k",3.5),A.hatch(part10(60,290,360,50,8),"b"),A.hatch(part10(60,290,360,50,2,8),"g"),A.hatch(part10(60,370,360,50,4),"g"),
   A.arrow(240,222,240,280,"k"),A.tx("1",30,330,40,"r"),A.tx(dfmt(.4),25,410,30,"r"),
   A.tx(L(t3("8 + 6 = 14 tiondelar","8 + 6 = 14 tenths","8 + 6 = 14 عُشرًا")),620,150,32),A.tx(L(t3("= 1 hel och 4 tiondelar","= 1 whole and 4 tenths","= واحد صحيح و4 أعشار")),620,250,30),A.tx(`= ${dfmt(1.4)}`,620,380,70,"r")]},
 {say:t3("Priser skrivs ofta med decimaltal. 12,50 kr betyder 12 kronor och 50 öre. 100 öre är en krona, så 50 öre är en halv krona.","Prices are often written with decimals. 12.50 kr means 12 kronor and 50 öre. 100 öre make one krona, so 50 öre is half a krona.","الأسعار تُكتب غالبًا بالكسور العشرية. 12.50 كرونة تعني 12 كرونة و50 أوره. وكل 100 أوره تساوي كرونة واحدة، إذن 50 أوره نصف كرونة."),
  draw:()=>[A.wipe(),A.p(`M200,90L560,90L640,175L560,260L200,260Z`+R.circ(585,175,13),"o",4.5),A.tx(`12${SEP()}50 kr`,390,205,80),
   A.tx(L(t3("12 kronor och 50 öre","12 kronor and 50 öre","12 كرونة و50 أوره")),400,350,46,"b"),A.tx(L(t3("100 öre = 1 krona","100 öre = 1 krona","100 أوره = 1 كرونة")),400,440,38,"g")]}
]};
LESSONS.push({id:"dec",subject:"math",grades:"4",kind:"wb",
 title:t3("Decimaltal","Decimals","الكسور العشرية"),
 icon:`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#fff"/><rect x="30" y="40" width="260" height="44" fill="none" stroke="#1d2433" stroke-width="3"/>${[1,2,3,4,5,6,7,8,9].map(i=>`<path d="M${30+i*26} 40V84" stroke="#1d2433" stroke-width="2"/>`).join("")}<rect x="30" y="40" width="78" height="44" fill="#2257c9" fill-opacity=".35"/><text x="160" y="150" font-family="Caveat,cursive" font-weight="700" font-size="56" fill="#2257c9" text-anchor="middle">0,3</text></svg>`,
 steps:DEC.steps,mount:wbMount(DEC),
 gen(level){
  const TN=k=>t3(k===1?"1 tiondel":`${k} tiondelar`,k===1?"1 tenth":`${k} tenths`,k===1?"عُشر واحد":k===2?"عُشران":`${k} أعشار`);
  if(level===0&&rint(0,1)){const k=rint(1,9);
   return{kind:"num",dec:true,ans:k/10,show:dfmt(k/10),q:[A.wipe(),A.tx(L(t3("Skriv som decimaltal:","Write as a decimal:","اكتبه كسرًا عشريًا:")),400,80,42),A.tx(L(TN(k)),400,190,72,"b")],
    sol:[...bar10(150,240,500,70,k).map(a=>Object.assign(a,{dur:400})),...[...Array(k)].map((_,i)=>qt(i+1,175+i*50,288,28,"b")),...A.frac(k,10,280,400,56,"b"),A.tx("=",390,422,52),A.tx(dfmt(k/10),510,426,78,"g")]}}
  if(level===1&&rint(0,2)===0){const w=rint(1,9),k=rint(1,9),hd=t3("ental","ones","آحاد"),td=t3("tiondelar","tenths","أعشار");
   return{kind:"num",dec:true,ans:w+k/10,show:dfmt(w+k/10),q:[A.wipe(),A.tx(L(t3("Skriv som decimaltal:","Write as a decimal:","اكتبه كسرًا عشريًا:")),400,80,42),A.tx(L(t3(`${w} ${w>1?"hela":"hel"} och ${L(TN(k))}`,`${w} ${w>1?"wholes":"whole"} and ${L(TN(k))}`,`${w} صحيح و${L(TN(k))}`)),400,190,56,"b")],
    sol:[A.band(290,262,90,190,"g"),A.band(420,262,90,190,"b"),A.tx(L(hd),335,300,28,"g"),A.tx(L(td),465,300,28,"b"),A.hl(280,350,240,90),A.tx(w,335,420,90,"g"),A.tx(SEP(),400,420,90),A.tx(k,465,420,90,"b")]}}
  if(level===0){const k=rint(1,9);return{kind:"num",dec:true,ans:k/10,show:dfmt(k/10),q:[A.wipe(),A.tx(L(t3("Skriv som decimaltal:","Write as a decimal:","اكتبه كسرًا عشريًا:")),400,70,42),...bar10(150,140,500,90,k)],
   sol:[...[...Array(k)].map((_,i)=>qt(i+1,175+i*50,198,30,"b")),...A.frac(k,10,280,340,64,"b"),A.tx("=",390,365,58),A.tx(dfmt(k/10),510,368,84,"g")]}}
  let a,b;
  if(level===1){do{a=rint(11,39);b=rint(1,9)}while(a%10+b%10>9||a%10===0)}
  else{do{a=rint(2,29);b=rint(2,9)}while(a%10+b%10<10)}
  const v=rint(0,3);
  if(v===3){const s1=L(t3(`Sara springer ${dfmt(a/10)} km på måndag och ${dfmt(b/10)} km på tisdag.`,`Sara runs ${dfmt(a/10)} km on Monday and ${dfmt(b/10)} km on Tuesday.`,`تركض سارة يوم الاثنين ${dfmt(a/10)} كيلومتر، ويوم الثلاثاء ${dfmt(b/10)} كيلومتر.`)),s2=L(t3("Hur långt springer hon sammanlagt?","How far does she run in total?","كم كيلومترًا تركض إجمالًا؟"));
   return{kind:"num",dec:true,ans:(a+b)/10,show:`${dfmt((a+b)/10)} km`,q:[A.wipe(),A.tx(s1,400,170,Math.min(38,760/(s1.length*.5))),A.tx(s2,400,250,40,"b")],sol:decCol(a,b)}}
  if(v===2)return{kind:"num",dec:true,ans:(a+b)/10,show:dfmt((a+b)/10),q:[A.wipe(),A.tx(L(t3("Beräkna summan:","Calculate the sum:","احسب المجموع:")),400,150,42),A.tx(`${dfmt(a/10)} + ${dfmt(b/10)}`,400,290,80)],sol:decCol(a,b)};
  return{kind:"num",dec:true,ans:(a+b)/10,show:dfmt((a+b)/10),q:[A.wipe(),A.tx(`${dfmt(a/10)} + ${dfmt(b/10)} = ?`,400,64,56)],sol:decCol(a,b)}}
});

/* ---------- 9. Length and units ---------- */
function ruler(x,y,cm,u){let d=R.rect(x-15,y,cm*u+30,74,.4);for(let i=0;i<=cm*10;i++){const l=i%10?(i%5?11:19):30;d+=`M${f1(x+i*u/10)},${y}v${l}`}
 return[A.p(d,"k",2.5),...Array.from({length:cm+1},(_,i)=>qt(i,x+i*u,y+60,24))]}
const UNITS=["km","m","dm","cm","mm"];
const LEN={steps:[
 {say:t3("Linjalen visar centimeter. Mellan två siffror finns tio små streck. Varje litet steg är en millimeter, så 1 cm = 10 mm.","The ruler shows centimetres. Between two numbers there are ten small marks. Each small step is a millimetre, so 1 cm = 10 mm.","المسطرة تبيّن السنتيمترات. بين كل رقمين عشر شرطات صغيرة، وكل خطوة صغيرة مليمتر واحد. إذن 1 سم = 10 مم."),
  draw:()=>[A.wipe(),...ruler(100,150,10,60),A.hl(100,140,60,94),A.tx(L(t3("1 cm = 10 mm","1 cm = 10 mm","1 سم = 10 مم")),400,305,48,"b")]},
 {say:t3("Pennan börjar vid noll och slutar mitt emellan 7 och 8. Den är 7 cm och 5 mm lång. Det är 75 mm, eftersom 7 cm = 70 mm och 70 + 5 = 75.","The pencil starts at zero and ends halfway between 7 and 8. It is 7 cm and 5 mm long. That is 75 mm, because 7 cm = 70 mm and 70 + 5 = 75.","يبدأ القلم عند الصفر وينتهي في منتصف المسافة بين 7 و8. طوله 7 سم و5 مم، أي 75 مم، لأن 7 سم = 70 مم و70 + 5 = 75."),
  draw:()=>[A.p(R.line(100,112,130,98,.2)+R.line(100,112,130,126,.2)+R.rect(130,98,390,28,.3)+R.rect(520,98,30,28,.3),"o",4),A.p(R.dashed(550,96,550,230),"r",3.5),
   A.tx(L(t3("7 cm 5 mm = 75 mm","7 cm 5 mm = 75 mm","7 سم و5 مم = 75 مم")),400,390,46,"r"),A.tx(`7 ${MUL()} 10 + 5 = 75`,400,462,36)]},
 {say:t3("Enheterna är som en trappa. Ner ett steg multiplicerar vi med 10: 1 m = 10 dm = 100 cm. Och 1 km = 1 000 m.","Units are like a staircase. Each step down we multiply by 10: 1 m = 10 dm = 100 cm. And 1 km = 1,000 m.","الوحدات مثل الدرج. كلما نزلنا درجة نضرب في 10: 1 م = 10 دسم = 100 سم. و1 كم = 1000 م."),
  draw:()=>{const o=[A.wipe()];UNITS.forEach((u,i)=>{const x=80+i*140,y=60+i*72;o.push(A.p(R.rect(x,y,110,56,.4),"b",3.5),A.tx(u,x+55,y+42,40,"b"));
   if(i<4)o.push(A.arrow(x+112,y+30,x+150,y+90,"g",-14),A.tx(`${MUL()} ${i?10:fmt(1000)}`,x+150+(i?0:14),y+40,28,"g"))});
   o.push(A.tx(L(t3("större enhet → mindre: multiplicera","bigger unit → smaller: multiply","من الوحدة الأكبر إلى الأصغر: نضرب")),360,470,30,"r"));return o}},
 {say:t3("3 m blir 3 · 100 = 300 cm. 2 km blir 2 · 1 000 = 2 000 m. Åt andra hållet dividerar vi: 40 mm = 4 cm.","3 m is 3 × 100 = 300 cm. 2 km is 2 × 1,000 = 2,000 m. The other way, we divide: 40 mm = 4 cm.","3 م = 3 × 100 = 300 سم. و2 كم = 2 × 1000 = 2000 م. وفي الاتجاه المعاكس نقسم: 40 مم = 4 سم."),
  draw:()=>{const M=MUL(),D=DIVS();return[A.wipe(),A.tx(`3 m = 3 ${M} 100 cm = 300 cm`,400,130,44),A.tx(`2 km = 2 ${M} ${fmt(1000)} m = ${fmt(2000)} m`,400,250,44,"b"),A.tx(`40 mm = 40 ${D} 10 cm = 4 cm`,400,370,44,"g")]}},
 {say:t3("Sara går 1 200 m till skolan. Det är 1 km och 200 m, alltså lite mer än en kilometer.","Sara walks 1,200 m to school. That is 1 km and 200 m, just over a kilometre.","تمشي سارة 1200 م إلى المدرسة، أي 1 كم و200 م، أكثر من كيلومتر بقليل."),
  draw:()=>[A.wipe(),A.p(R.rect(60,270,110,90)+R.line(50,275,115,205)+R.line(115,205,180,275)+R.rect(100,315,30,45),"r",4),A.p(R.rect(600,240,160,120)+R.line(680,240,680,170)+R.rect(680,170,40,24)+R.rect(650,300,40,60),"b",4),
   A.p(R.dashed(180,345,600,345),"k",4),A.tx(`${fmt(1200)} m`,390,320,46,"b"),A.tx(`= 1 km 200 m`,390,440,52,"g")]}
]};
LESSONS.push({id:"len",subject:"math",grades:"4",kind:"wb",
 title:t3("Längd och enheter","Length and units","الطول ووحداته"),
 icon:`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#fff"/><rect x="30" y="80" width="260" height="50" fill="#fff6d6" stroke="#1d2433" stroke-width="3"/>${[...Array(27)].map((_,i)=>`<path d="M${36+i*9.4} 80v${i%10?(i%5?8:13):20}" stroke="#1d2433" stroke-width="2"/>`).join("")}<path d="M36 52L56 42H230V62H56Z" fill="#ffd18a" stroke="#e07b00" stroke-width="3"/></svg>`,
 steps:LEN.steps,mount:wbMount(LEN),
 gen(level){const M=MUL(),D=DIVS();let qs,ans,lines;
  if(level===0&&rint(0,2)===0){let L0;do{L0=rint(41,98)}while(L0%10===0);const c=Math.floor(L0/10),mm=L0%10,ex=100+L0*6;
   const q=[A.wipe(),A.tx(L(t3("Hur lång är pennan? Svara i mm.","How long is the pencil? Answer in mm.","ما طول القلم؟ أجب بالمليمتر.")),400,60,40),
    A.p(R.line(100,212,130,198,.2)+R.line(100,212,130,226,.2)+R.rect(130,198,ex-160,28,.3)+R.rect(ex-30,198,30,28,.3),"o",4),...ruler(100,250,10,60)];
   return{kind:"num",ans:L0,show:`${L0} mm`,q,sol:[A.p(R.dashed(ex,190,ex,330),"r",3.5),A.tx("1 cm = 10 mm",400,385,34,"b"),A.tx(`${c} cm ${mm} mm`,ex<400?600:250,150,40,"r"),A.tx(`${c} ${M} 10 + ${mm} = ${L0}`,400,440,40),A.tx(`${L0} mm`,ex<400?600:250,105,44,"g")]}}
  if(level===1&&rint(0,2)===0){const k=rint(2,9),c=pick([["cm","m",100],["cm","dm",10],["dm","m",10],["mm","cm",10]]);qs=`${k*c[2]} ${c[0]} = ? ${c[1]}`;ans=k;lines=[`${c[2]} ${c[0]} = 1 ${c[1]}`,`${k*c[2]} ${D} ${c[2]} = ${k}`,`${k*c[2]} ${c[0]} = ${k} ${c[1]}`]}
  else if(level===2&&rint(0,2)===0){const a=rint(1,5),b=rint(1,19)*50,n=1000*a+b;
   const s1=L(t3(`Sara går ${fmt(n)} m till skolan.`,`Sara walks ${fmt(n)} m to school.`,`تمشي سارة ${fmt(n)} متر إلى المدرسة.`)),s2=L(t3("Hur många km och m är det?","How many km and m is that?","كم كيلومترًا ومترًا هذه المسافة؟"));
   return{kind:"pair",ans:[a,b],labels:[t3("km","km","km"),t3("m","m","m")],show:`${a} km ${b} m`,q:[A.wipe(),A.tx(s1,400,130,44),A.tx(s2,400,210,40,"b"),A.tx(`${fmt(n)} m = ? km ? m`,400,350,60)],
    sol:[A.wipe(),A.tx(`${fmt(n)} m = ? km ? m`,400,80,44),A.tx(`1 km = ${fmt(1000)} m`,400,200,48),A.tx(`${fmt(n)} = ${fmt(1000*a)} + ${b}`,400,300,48,"b"),A.tx(`${fmt(n)} m = ${a} km ${b} m`,400,400,48,"g")]}}
  else if(level===0){const k=rint(2,15);if(rint(0,1)){qs=`${k} cm = ? mm`;ans=10*k;lines=["1 cm = 10 mm",`${k} ${M} 10 = ${10*k}`,`${k} cm = ${10*k} mm`]}
   else{qs=`${10*k} mm = ? cm`;ans=k;lines=["10 mm = 1 cm",`${10*k} ${D} 10 = ${k}`,`${10*k} mm = ${k} cm`]}}
  else if(level===1){const k=rint(2,9),c=pick([["m","cm",100],["dm","cm",10],["m","dm",10]]);qs=`${k} ${c[0]} = ? ${c[1]}`;ans=k*c[2];lines=[`1 ${c[0]} = ${c[2]} ${c[1]}`,`${k} ${M} ${c[2]} = ${ans}`,`${k} ${c[0]} = ${ans} ${c[1]}`]}
  else if(rint(0,1)){const a=rint(1,5),b=rint(1,19)*50;qs=`${a} km ${b} m = ? m`;ans=1000*a+b;lines=[`1 km = ${fmt(1000)} m`,`${a} ${M} ${fmt(1000)} + ${b} = ${fmt(ans)}`,`${a} km ${b} m = ${fmt(ans)} m`]}
  else{const a=rint(1,4),b=rint(1,19)*5;qs=`${a} m ${b} cm = ? cm`;ans=100*a+b;lines=["1 m = 100 cm",`${a} ${M} 100 + ${b} = ${ans}`,`${a} m ${b} cm = ${ans} cm`]}
  const un=qs.split(" ").pop(),hd=pick([null,t3("Omvandla:","Convert:","حوّل:"),t3(`Gör om till ${un}:`,`Change to ${un}:`,`حوّل إلى ${un}:`),t3("Vilket tal saknas?","Which number is missing?","ما العدد الناقص؟")]);
  return{kind:"num",ans,show:fmt(ans),q:[A.wipe(),...(hd?[A.tx(L(hd),400,130,42)]:[]),A.tx(qs,400,hd?280:250,64)],sol:[A.wipe(),A.tx(qs,400,80,44),...lines.map((l,i)=>A.tx(l,400,200+i*100,48,i===2?"g":i?"b":"k"))]}}
});

/* ---------- 10. Time ---------- */
function clockFace(cx,cy,r){let d=R.circ(cx,cy,r);for(let i=0;i<60;i++){const a=i*6*Math.PI/180,l=i%5?6:15;d+=`M${f1(cx+Math.sin(a)*(r-l))},${f1(cy-Math.cos(a)*(r-l))}L${f1(cx+Math.sin(a)*(r-1))},${f1(cy-Math.cos(a)*(r-1))}`}return d}
function clock(cx,cy,r,h,m){const o=[A.p(clockFace(cx,cy,r),"k",3.5)];
 for(let i=1;i<=12;i++){const a=i*30*Math.PI/180;o.push(qt(i,cx+Math.sin(a)*r*.74,cy-Math.cos(a)*r*.74+r*.09,r*.2))}
 const ha=((h%12)+m/60)*30*Math.PI/180,ma=m*6*Math.PI/180;
 o.push(A.p(`M${cx},${cy}L${f1(cx+Math.sin(ha)*r*.5)},${f1(cy-Math.cos(ha)*r*.5)}`,"k",10),A.p(`M${cx},${cy}L${f1(cx+Math.sin(ma)*r*.82)},${f1(cy-Math.cos(ma)*r*.82)}`,"b",6));return o}
const minLabels=(cx,cy,r)=>Array.from({length:12},(_,i)=>{const a=(i+1)*30*Math.PI/180;return qt((i+1)*5,cx+Math.sin(a)*(r+30),cy-Math.cos(a)*(r+30)+8,22,"g")});
function timeline(h1,m1,dur){const t1=h1*60+m1,t2=t1+dur,mid=Math.ceil(t1/60)*60,o=[],X=t=>90+620*(t-t1)/dur,lbl=t=>`${pad(Math.floor(t/60))}:${pad(t%60)}`;
 const pts=[t1,...(mid>t1&&mid<t2?[mid]:[]),t2];
 o.push(A.p(R.line(70,280,730,280,.4)+pts.map(t=>R.line(X(t),264,X(t),296,.2)).join(""),"k",4),...pts.map((t,i)=>A.tx(lbl(t),X(t),340,34,i===pts.length-1?"r":"k")));
 const parts=[];for(let i=0;i<pts.length-1;i++){const d=pts[i+1]-pts[i];parts.push(d);o.push(A.arrow(X(pts[i]),255,X(pts[i+1]),255,"b",-Math.min(60,(X(pts[i+1])-X(pts[i]))*.3)),A.tx(`${d} min`,(X(pts[i])+X(pts[i+1]))/2,190-Math.min(30,(X(pts[i+1])-X(pts[i]))*.15),34,"b"))}
 o.push(A.tx(parts.length>1?`${parts.join(" + ")} = ${dur} min`:`${dur} min`,400,420,46,"g"));
 if(dur>=60)o.push(A.tx(`= 1 h ${dur-60} min`,400,475,40,"g"));return o}
const TIME={steps:[
 {say:t3("Klockan har två visare. Den korta visaren visar timmar och den långa visar minuter. Den korta pekar på 3 och den långa på 12, så klockan är tre.","A clock has two hands. The short hand shows the hours and the long hand shows the minutes. The short hand points to 3 and the long hand to 12, so it is three o'clock.","للساعة عقربان: القصير يبيّن الساعات، والطويل يبيّن الدقائق. القصير يشير إلى 3 والطويل إلى 12، إذن الساعة الثالثة."),
  draw:()=>[A.wipe(),...clock(250,255,170,3,0),A.arrow(450,95,268,125,"b",10),A.tx(L(t3("minutvisare","minute hand","عقرب الدقائق")),600,100,34,"b"),A.arrow(450,360,330,268,"k",-10),A.tx(L(t3("timvisare","hour hand","عقرب الساعات")),600,380,34),A.tx("03:00",620,250,58,"r")]},
 {say:t3("Den långa visaren går ett helt varv på en timme. Från en siffra till nästa tar det 5 minuter. Vi räknar 5, 10, 15 och så vidare upp till 60.","The long hand goes all the way round in one hour. From one number to the next takes 5 minutes. We count 5, 10, 15 and so on up to 60.","العقرب الطويل يدور دورة كاملة في ساعة. ومن رقم إلى الرقم التالي 5 دقائق. نعدّ 5، 10، 15، وهكذا حتى 60."),
  draw:()=>[A.wipe(),...clock(250,255,170,3,0),...minLabels(250,255,170),A.tx(L(t3("1 timme = 60 min","1 hour = 60 min","1 ساعة = 60 دقيقة")),620,250,38,"g")]},
 {say:t3("Här pekar den långa visaren på 3. Det är 15 minuter, en kvart. Klockan är kvart över sju, 07:15.","Here the long hand points to 3. That is 15 minutes, a quarter of an hour. It is quarter past seven, 07:15.","هنا يشير العقرب الطويل إلى 3، أي 15 دقيقة، ربع ساعة. الساعة السابعة والربع، 07:15."),
  draw:()=>[A.wipe(),A.hatch(R.wedge(250,255,150,4,0),"g"),...clock(250,255,170,7,15),A.tx("07:15",620,190,64,"b"),A.tx(L(t3("kvart över sju","quarter past seven","السابعة والربع")),620,320,40)]},
 {say:t3("Nu är klockan 4:30. På svenska säger vi halv fem, eftersom det är en halvtimme kvar till fem.","Now it is 4:30. We say half past four: half an hour after four.","الآن الساعة 4:30، أي الرابعة والنصف: بعد الرابعة بنصف ساعة."),
  draw:()=>[A.wipe(),A.hatch(R.wedge(250,255,150,2,0),"o"),...clock(250,255,170,4,30),A.tx("04:30",620,190,64,"b"),A.tx(L(t3("halv fem","half past four","الرابعة والنصف")),620,320,44),A.tx(L(t3("(30 min kvar till fem)","(30 min after four)","(بعد الرابعة بـ 30 دقيقة)")),620,395,28,"o")]},
 {say:t3("Lektionen börjar 08:15 och slutar 09:40. Hur lång är den? Vi hoppar först till hel timme: 45 minuter till 09:00. Sedan 40 minuter till. 45 + 40 = 85 minuter, alltså 1 timme och 25 minuter.","The lesson starts at 08:15 and ends at 09:40. How long is it? First we jump to the full hour: 45 minutes to 09:00. Then 40 minutes more. 45 + 40 = 85 minutes, which is 1 hour and 25 minutes.","يبدأ الدرس 08:15 وينتهي 09:40. كم مدته؟ نقفز أولًا إلى الساعة الكاملة: 45 دقيقة حتى 09:00، ثم 40 دقيقة أخرى. 45 + 40 = 85 دقيقة، أي ساعة و25 دقيقة."),
  draw:()=>[A.wipe(),...timeline(8,15,85)]}
]};
LESSONS.push({id:"time",subject:"math",grades:"4",kind:"wb",
 title:t3("Klockan och tid","Clocks and time","الساعة والوقت"),
 icon:`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#fff"/><circle cx="160" cy="90" r="70" fill="#fff" stroke="#1d2433" stroke-width="4"/><path d="M160 90V36" stroke="#2257c9" stroke-width="5" stroke-linecap="round"/><path d="M160 90L195 110" stroke="#1d2433" stroke-width="7" stroke-linecap="round"/></svg>`,
 steps:TIME.steps,mount:wbMount(TIME),
 gen(level){
  if(level===1&&rint(0,2)===0){const h=rint(1,11),m=pick([15,30,45]),h1=h%12+1,hm1=h===1?12:h-1;
   const O={sv:[`kvart över ${h}`,`halv ${h1}`,`kvart i ${h1}`,`halv ${h}`],en:[`quarter past ${h}`,`half past ${h}`,`quarter to ${h1}`,`quarter to ${h}`],ar:[`${h} والربع`,`${h} والنصف`,`${h1} إلا ربعًا`,`${h} إلا ربعًا`]}[lang];
   const k=m===15?0:m===30?1:2,ord=shuffle([0,1,2,3]);
   return{kind:"choice",opts:ord.map(i=>O[i]),ans:ord.indexOf(k),show:O[k],q:[A.wipe(),A.tx(L(t3("Vad säger vi?","How do we say it?","كيف نقرأ الوقت؟")),650,80,40),...clock(330,265,170,h,m)],
    sol:[...minLabels(330,265,170),A.tx(`${h}:${pad(m)}`,650,220,56,"b"),A.tx(O[k],650,320,Math.min(44,280/(O[k].length*.5)),"g")]}}
  if(level<2){const h=rint(1,12),m=level?rint(1,11)*5:pick([0,30]);
   return{kind:"pair",sep:":",ans:[h,m],check:(a,b)=>a%12===h%12&&b===m,show:`${h}:${pad(m)}`,q:[A.wipe(),A.tx(L(pick([t3("Vad är klockan?","What time is it?","كم الساعة؟"),t3("Hur mycket är klockan?","What time is it?","كم الساعة الآن؟"),t3("Vad visar klockan?","What does the clock show?","ماذا تُظهر الساعة؟")])),650,80,32),...clock(330,265,170,h,m)],
    sol:[...minLabels(330,265,170),A.loop(330+Math.sin(m*6*Math.PI/180)*200,265-Math.cos(m*6*Math.PI/180)*200,30,24,"g"),A.tx(`${h}:${pad(m)}`,680,300,60,"g")]}}
  const h=rint(7,15),m=rint(0,11)*5,dur=rint(4,19)*5,t2=h*60+m+dur,T2=`${pad(Math.floor(t2/60))}:${pad(t2%60)}`;
  if(rint(0,1)&&(m===0||m<=40)){const st=pick([t3(`Filmen börjar ${pad(h)}:${pad(m)} och slutar ${T2}.`,`The film starts at ${pad(h)}:${pad(m)} and ends at ${T2}.`,`يبدأ الفيلم الساعة ${pad(h)}:${pad(m)} وينتهي الساعة ${T2}.`),
    t3(`Matchen börjar ${pad(h)}:${pad(m)} och slutar ${T2}.`,`The match starts at ${pad(h)}:${pad(m)} and ends at ${T2}.`,`تبدأ المباراة الساعة ${pad(h)}:${pad(m)} وتنتهي الساعة ${T2}.`)]),s1=L(st);
   return{kind:"num",ans:dur,show:`${dur} min`,q:[A.wipe(),A.tx(s1,400,170,Math.min(40,760/(s1.length*.5))),A.tx(L(t3("Hur lång tid tar den? Svara i minuter.","How long does it last? Answer in minutes.","كم تستغرق؟ أجب بالدقائق.")),400,250,38,"b")],sol:[A.wipe(),...timeline(h,m,dur)]}}
  return{kind:"num",ans:dur,show:`${dur} min`,q:[A.wipe(),A.tx(L(t3("Hur många minuter?","How many minutes?","كم دقيقة؟")),400,90,44),A.tx(`${pad(h)}:${pad(m)}  →  ${pad(Math.floor(t2/60))}:${pad(t2%60)}`,400,270,72)],sol:[A.wipe(),...timeline(h,m,dur)]}}
});

/* ---------- 11. Perimeter and area ---------- */
function gridRect(x,y,w,h,u,c="k"){let g="";for(let i=1;i<w;i++)g+=`M${x+i*u},${y}v${h*u}`;for(let j=1;j<h;j++)g+=`M${x},${y+j*u}h${w*u}`;return[A.p(R.rect(x,y,w*u,h*u,.4),c,4.5),...(g?[A.p(g,"#9aa8c4",1.6)]:[])]}
const CM2=()=>L(t3("cm²","cm²","سم²")),CM=()=>L(t3("cm","cm","سم"));
function rectQ(a,b){const u=Math.min(50,380/a,280/b),x=70+(400-a*u)/2,y=110+(300-b*u)/2;return{u,x,y,draw:[...gridRect(x,y,a,b,u),A.tx(`${a} ${CM()}`,x+a*u/2,y-14,34),A.tx(`${b} ${CM()}`,x-46,y+b*u/2+10,30)]}}
const AREA={steps:[
 {say:t3("Omkretsen är sträckan runt hela figuren. Vi går runt rektangeln: 6 + 4 + 6 + 4 = 20 cm.","The perimeter is the distance all the way round a shape. We go round the rectangle: 6 + 4 + 6 + 4 = 20 cm.","المحيط هو طول الطريق حول الشكل كله. نلفّ حول المستطيل: 6 + 4 + 6 + 4 = 20 سم."),
  draw:()=>[A.wipe(),...gridRect(90,120,6,4,50).slice(0,1),A.tx(`6 ${CM()}`,240,105,34),A.tx(`4 ${CM()}`,48,230,30),A.p(R.rect(90,120,300,200,.3),"r",8),
   A.tx(L(t3("Omkrets","Perimeter","المحيط")),600,110,42,"r"),A.tx("6 + 4 + 6 + 4",600,185,42,"r"),A.tx(`= 20 ${CM()}`,600,255,48,"r")]},
 {say:t3("Arean är hur stor yta figuren täcker. Vi räknar rutorna: 4 rader med 6 rutor blir 24 rutor. Varje ruta är 1 kvadratcentimeter, så arean är 24 cm².","The area is how much surface the shape covers. We count the squares: 4 rows of 6 squares make 24 squares. Each square is 1 square centimetre, so the area is 24 cm².","المساحة هي مقدار السطح الذي يغطيه الشكل. نعدّ المربعات: 4 صفوف في كل صف 6 مربعات = 24 مربعًا. كل مربع سنتيمتر مربع واحد، إذن المساحة 24 سم²."),
  draw:()=>[A.p([1,2,3,4,5].map(i=>`M${90+i*50},120v200`).join("")+[1,2,3].map(j=>`M90,${120+j*50}h300`).join(""),"#9aa8c4",1.6),A.hatch(`M90,120h300v200h-300Z`,"b"),
   ...[0,1,2,3,4,5].map(i=>qt(i+1,115+i*50,155,26,"b")),qt("24",365,305,26,"b"),A.tx(L(t3("Area = 24 cm²","Area = 24 cm²","المساحة = 24 سم²")),600,370,42,"b")]},
 {say:t3("Det finns ett snabbare sätt: area = längd · bredd. 6 · 4 = 24 cm².","There is a quicker way: area = length × width. 6 × 4 = 24 cm².","هناك طريقة أسرع: المساحة = الطول × العرض. 6 × 4 = 24 سم²."),
  draw:()=>[A.tx(L(t3("Area = längd · bredd","Area = length × width","المساحة = الطول × العرض")),240,395,32),A.hl(110,425,260,56),A.tx(`6 ${MUL()} 4 = 24 ${CM2()}`,240,465,42,"g")]},
 {say:t3("Samma omkrets kan ge olika area! Båda figurerna har omkretsen 20 cm, men kvadraten täcker 25 cm² och rektangeln bara 21 cm².","The same perimeter can give different areas! Both shapes have a perimeter of 20 cm, but the square covers 25 cm² and the rectangle only 21 cm².","المحيط نفسه قد يعطي مساحات مختلفة! للشكلين المحيط نفسه 20 سم، لكن المربع يغطي 25 سم² والمستطيل 21 سم² فقط."),
  draw:()=>[A.wipe(),...gridRect(60,150,7,3,40),...gridRect(480,90,5,5,40),
   A.tx(L(t3("omkrets 20 cm","perimeter 20 cm","المحيط 20 سم")),200,340,32,"r"),A.tx(L(t3("area 21 cm²","area 21 cm²","المساحة 21 سم²")),200,400,36,"b"),
   A.tx(L(t3("omkrets 20 cm","perimeter 20 cm","المحيط 20 سم")),580,350,32,"r"),A.tx(L(t3("area 25 cm²","area 25 cm²","المساحة 25 سم²")),580,410,36,"b"),A.loop(580,398,110,36,"g")]},
 {say:t3("Ett rum är 5 m långt och 3 m brett. Hur mycket golv ska täckas? 5 · 3 = 15 kvadratmeter, 15 m².","A room is 5 m long and 3 m wide. How much floor needs covering? 5 × 3 = 15 square metres, 15 m².","غرفة طولها 5 م وعرضها 3 م. كم من الأرضية نحتاج أن نغطي؟ 5 × 3 = 15 مترًا مربعًا، أي 15 م²."),
  draw:()=>[A.wipe(),...gridRect(80,130,5,3,70),A.tx("5 m",255,115,36),A.tx("3 m",45,245,32),A.hatch(`M80,130h350v210h-350Z`,"o"),A.tx(`5 ${MUL()} 3 = 15 m²`,620,250,48,"g")]}
]};
LESSONS.push({id:"area",subject:"math",grades:"4",kind:"wb",
 title:t3("Omkrets och area","Perimeter and area","المحيط والمساحة"),
 icon:`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#fff"/><rect x="70" y="40" width="180" height="100" fill="#2257c9" fill-opacity=".12"/>${[1,2,3,4,5].map(i=>`<path d="M${70+i*30} 40V140" stroke="#9aa8c4" stroke-width="1.5"/>`).join("")}${[1,2].map(j=>`<path d="M70 ${40+j*33.3}H250" stroke="#9aa8c4" stroke-width="1.5"/>`).join("")}<rect x="70" y="40" width="180" height="100" fill="none" stroke="#d63b2f" stroke-width="5"/></svg>`,
 steps:AREA.steps,mount:wbMount(AREA),
 gen(level){const M=MUL();
  if(level===1&&rint(0,2)===0){const a=rint(3,8),b=rint(2,5),u=Math.min(50,380/a,250/b),x=70+(400-a*u)/2,y=140+(280-b*u)/2;
   const s1=L(t3(`Ett rum är ${a} m långt och ${b} m brett.`,`A room is ${a} m long and ${b} m wide.`,`طول غرفة ${a} م، وعرضها ${b} م.`)),s2=L(t3("Hur stor är golvets area?","What is the area of the floor?","ما مساحة أرضية الغرفة؟"));
   return{kind:"num",ans:a*b,show:`${a*b} m²`,q:[A.wipe(),A.tx(s1,400,50,36),A.tx(s2,400,94,34,"b"),...gridRect(x,y,a,b,u),A.tx(`${a} m`,x+a*u/2,y-14,32),A.tx(`${b} m`,x-40,y+b*u/2+10,30)],
    sol:[A.hatch(`M${x},${y}h${a*u}v${b*u}h${-a*u}Z`,"o"),A.tx(L(t3("längd · bredd","length × width","الطول × العرض")),640,240,34),A.tx(`${a} ${M} ${b} = ${a*b} m²`,640,320,44,"g")]}}
  if(level===2&&rint(0,2)===0){const a=rint(3,9),b=rint(2,6),r=rectQ(a,b),s=L(t3(`Arean är ${a*b} cm².`,`The area is ${a*b} cm².`,`المساحة ${a*b} سم².`));
   const q=[A.wipe(),...gridRect(r.x,r.y,a,b,r.u).slice(0,1),A.tx(`${a} ${CM()}`,r.x+a*r.u/2,r.y-14,34),A.tx(`? ${CM()}`,r.x-46,r.y+b*r.u/2+10,30,"r"),A.tx(L(t3("Rektangeln","The rectangle","المستطيل")),640,110,36),A.tx(s,640,170,36),A.tx(L(t3("Hur bred är den?","How wide is it?","ما عرضه؟")),640,240,36,"b")];
   return{kind:"num",ans:b,show:`${b} ${CM()}`,q,sol:[A.hatch(`M${r.x},${r.y}h${a*r.u}v${b*r.u}h${-a*r.u}Z`,"b"),A.tx(L(t3("längd · bredd = area","length × width = area","الطول × العرض = المساحة")),620,320,30),A.tx(`${a} ${M} ? = ${a*b}`,620,375,40),A.tx(`? = ${a*b} ${DIVS()} ${a} = ${b}`,620,440,40,"g")]}}
  if(level<2){const a=rint(2,9),b=rint(2,6),r=rectQ(a,b);
   const ask=level?pick([t3("Vad är arean?","What is the area?","ما المساحة؟"),t3("Beräkna arean.","Calculate the area.","احسب المساحة."),t3("Hur stor är arean?","How big is the area?","كم المساحة؟")]):pick([t3("Vad är omkretsen?","What is the perimeter?","ما المحيط؟"),t3("Beräkna omkretsen.","Calculate the perimeter.","احسب المحيط."),t3("Hur lång är omkretsen?","How long is the perimeter?","كم طول المحيط؟")]);
   const q=[A.wipe(),...r.draw,A.tx(L(ask),640,90,38)];
   if(!level)return{kind:"num",ans:2*(a+b),show:`${2*(a+b)} ${CM()}`,q,sol:[A.p(R.rect(r.x,r.y,a*r.u,b*r.u,.3),"r",8),A.tx(`${a} + ${b} + ${a} + ${b}`,640,240,38,"r"),A.tx(`= ${2*(a+b)} ${CM()}`,640,320,48,"g")]};
   return{kind:"num",ans:a*b,show:`${a*b} ${CM2()}`,q,sol:[A.hatch(`M${r.x},${r.y}h${a*r.u}v${b*r.u}h${-a*r.u}Z`,"b"),A.tx(`${a} ${M} ${b} = ${a*b} ${CM2()}`,640,280,44,"g")]}}
  const a=rint(4,8),b=rint(2,3),c=rint(2,a-1),d=rint(1,3),u=Math.min(46,360/a,290/(b+d)),x=80,y=110+(300-(b+d)*u)/2,yb=y+d*u;
  let g="";for(let i=1;i<a;i++)g+=`M${x+i*u},${yb}v${b*u}`;for(let j=1;j<b;j++)g+=`M${x},${yb+j*u}h${a*u}`;for(let i=1;i<c;i++)g+=`M${x+i*u},${y}v${d*u}`;for(let j=1;j<=d;j++)g+=`M${x},${y+j*u}h${c*u}`;
  const outline=plines([[x,y],[x+c*u,y],[x+c*u,yb],[x+a*u,yb],[x+a*u,yb+b*u],[x,yb+b*u]]);
  const q=[A.wipe(),A.p(outline,"k",4.5),A.p(g,"#9aa8c4",1.6),A.p(R.dashed(x,yb,x+c*u,yb,9),"r",3),A.tx(`${a} ${CM()}`,x+a*u/2,yb+b*u+40,30),A.tx(`${b} ${CM()}`,x+a*u+44,yb+b*u/2+10,28),A.tx(`${c} ${CM()}`,x+c*u/2,y-12,28),A.tx(`${d} ${CM()}`,x-40,y+d*u/2+10,28),A.tx(L(t3("Vad är arean?","What is the area?","ما المساحة؟")),640,90,38)];
  return{kind:"num",ans:a*b+c*d,show:`${a*b+c*d} ${CM2()}`,q,sol:[A.hatch(`M${x},${yb}h${a*u}v${b*u}h${-a*u}Z`,"b"),A.hatch(`M${x},${y}h${c*u}v${d*u}h${-c*u}Z`,"g"),
   A.tx(`${a} ${M} ${b} = ${a*b}`,640,200,40,"b"),A.tx(`${c} ${M} ${d} = ${c*d}`,640,270,40,"g"),A.tx(`${a*b} + ${c*d} = ${a*b+c*d} ${CM2()}`,630,360,40,"r")]}}
});

/* ---------- 12. Shapes and angles ---------- */
const ANG={sv:["spetsig","rät","trubbig"],en:["acute","right","obtuse"],ar:["حادة","قائمة","منفرجة"]};
function angleAt(x,y,deg,len,c="k"){const a=deg*Math.PI/180,o=[A.p(`M${x+len},${y}L${x},${y}L${f1(x+len*Math.cos(a))},${f1(y-len*Math.sin(a))}`,c,5)];
 if(deg===90)o.push(A.p(`M${x+26},${y}v-26h-26`,"r",3.5));else o.push(A.p(`M${x+36},${y}A36,36 0 0 0 ${f1(x+36*Math.cos(a))},${f1(y-36*Math.sin(a))}`,"r",3.5));return o}
const SHP={steps:[
 {say:t3("En vinkel bildas där två linjer möts. Den här är en rät vinkel, precis som hörnet på ett papper. Vi markerar den med en liten fyrkant.","An angle is made where two lines meet. This one is a right angle, just like the corner of a sheet of paper. We mark it with a small square.","تتكوّن الزاوية حيث يلتقي خطّان. هذه زاوية قائمة مثل زاوية الورقة تمامًا، ونرسم عليها مربعًا صغيرًا."),
  draw:()=>[A.wipe(),...angleAt(300,380,90,230),A.p(R.rect(520,160,200,250,.3),"#9aa8c4",3),A.p(`M520,410v-30h30`,"r",3.5),A.tx(L(t3("rät vinkel","right angle","زاوية قائمة")),330,460,40,"r")]},
 {say:t3("En vinkel som är mindre än en rät vinkel kallas spetsig. En vinkel som är större än en rät vinkel kallas trubbig.","An angle smaller than a right angle is called acute. An angle bigger than a right angle is called obtuse.","الزاوية الأصغر من القائمة تسمّى حادة، والزاوية الأكبر من القائمة تسمّى منفرجة."),
  draw:()=>[A.wipe(),...angleAt(60,330,40,190,"b"),...angleAt(330,330,90,190,"g"),...angleAt(640,330,135,140,"o"),...L(ANG).map((s,i)=>A.tx(s,[150,410,610][i],410,40,["b","g","o"][i]))]},
 {say:t3("Månghörningar får namn efter hur många hörn de har: triangel med 3 hörn, fyrhörning med 4, femhörning med 5 och sexhörning med 6.","Polygons are named after how many corners they have: a triangle has 3 corners, a quadrilateral 4, a pentagon 5 and a hexagon 6.","تُسمّى المضلعات حسب عدد رؤوسها: المثلث له 3 رؤوس، والرباعي 4، والخماسي 5، والسداسي 6."),
  draw:()=>{const nm=L({sv:["triangel","fyrhörning","femhörning","sexhörning"],en:["triangle","quadrilateral","pentagon","hexagon"],ar:["مثلث","رباعي","خماسي","سداسي"]}),o=[A.wipe()];
   [3,4,5,6].forEach((n,i)=>{const cx=110+i*193,pts=polyPts(cx,190,72,n,n===4?-45:-90);o.push(A.p(plines(pts),"k",4.5),A.p(dots(pts),"r",16),A.tx(nm[i],cx,320,28),A.tx(`${n} ${L(t3("hörn","corners","رؤوس"))}`,cx,375,30,"r"))});return o}},
 {say:t3("En kvadrat har fyra lika långa sidor och fyra räta vinklar. En rektangel har också fyra räta vinklar, och motstående sidor är lika långa. En kvadrat är alltså en rektangel där alla sidor är lika långa.","A square has four equal sides and four right angles. A rectangle also has four right angles, and opposite sides are equal. So a square is a rectangle where all the sides are equal.","المربع له أربعة أضلاع متساوية وأربع زوايا قائمة. والمستطيل له أيضًا أربع زوايا قائمة، وكل ضلعين متقابلين فيه متساويان. فالمربع إذن مستطيل أضلاعه كلها متساوية."),
  draw:()=>{const sq=[[100,110],[280,110],[280,290],[100,290]],re=[[400,140],[720,140],[720,290],[400,290]],mk=(p)=>{let d="";p.forEach(([x,y],i)=>{const n=p[(i+1)%4],v=p[(i+3)%4],ux=Math.sign(n[0]-x),uy=Math.sign(n[1]-y),wx=Math.sign(v[0]-x),wy=Math.sign(v[1]-y);d+=`M${x+ux*18},${y+uy*18}l${wx*18},${wy*18}l${-ux*18},${-uy*18}`});return d};
   const tick=(a,b,k)=>{const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,h=a[1]===b[1];let d="";for(let i=0;i<k;i++){const off=(i-(k-1)/2)*8;d+=h?`M${mx+off},${my-9}v18`:`M${mx-9},${my+off}h18`}return d};
   return[A.wipe(),A.p(plines(sq),"b",4.5),A.p(mk(sq),"r",3),A.p([0,1,2,3].map(i=>tick(sq[i],sq[(i+1)%4],1)).join(""),"b",3),A.tx(L(t3("kvadrat","square","مربع")),190,370,40,"b"),
    A.p(plines(re),"g",4.5),A.p(mk(re),"r",3),A.p(tick(re[0],re[1],2)+tick(re[2],re[3],2)+tick(re[1],re[2],1)+tick(re[3],re[0],1),"g",3),A.tx(L(t3("rektangel","rectangle","مستطيل")),560,370,40,"g")]}}
]};
LESSONS.push({id:"shapes",subject:"math",grades:"4",kind:"wb",
 title:t3("Figurer och vinklar","Shapes and angles","الأشكال والزوايا"),
 icon:`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#fff"/><path d="M40 140H140M40 140V40" stroke="#1d2433" stroke-width="5" fill="none"/><path d="M40 118H62V140" stroke="#d63b2f" stroke-width="3" fill="none"/><path d="M235 40L290 80L270 140H200L180 80Z" fill="none" stroke="#1e9e5a" stroke-width="5"/></svg>`,
 steps:SHP.steps,mount:wbMount(SHP),
 gen(level){
  if(level===0){const k=rint(0,2),deg=k===0?rint(25,65):k===1?90:rint(110,155);
   return{kind:"choice",opts:L(ANG),ans:k,show:L(ANG)[k],q:[A.wipe(),A.tx(L(pick([t3("Vilken sorts vinkel?","What kind of angle?","ما نوع هذه الزاوية؟"),t3("Är vinkeln spetsig, rät eller trubbig?","Is the angle acute, right or obtuse?","هل الزاوية حادة أم قائمة أم منفرجة؟")])),400,70,40),...angleAt(deg>90?470:300,400,deg,230)],
    sol:[A.p(R.dashed(deg>90?470:300,400,deg>90?470:300,160),"g",3.5),A.tx(L(t3("rät vinkel","right angle","زاوية قائمة")),deg>90?470:300,140,28,"g"),A.tx(L(ANG)[k],650,300,48,"r")]}}
  if(level===1&&rint(0,1)){const n=rint(3,6),pts=polyPts(330,270,150,n,-90+rint(0,40)).map(([x,y],i)=>[x+jit(i,n)*30,y+jit(n,i)*30]);
   const nm=L({sv:["triangel","fyrhörning","femhörning","sexhörning"],en:["triangle","quadrilateral","pentagon","hexagon"],ar:["مثلث","رباعي","خماسي","سداسي"]}),ord=shuffle([0,1,2,3]);
   return{kind:"choice",opts:ord.map(i=>nm[i]),ans:ord.indexOf(n-3),show:nm[n-3],q:[A.wipe(),A.tx(L(t3("Vad heter figuren?","What is the shape called?","ما اسم هذا الشكل؟")),640,80,40),A.p(plines(pts),"k",4.5)],
    sol:[A.p(dots(pts),"r",16),...pts.map(([x,y],i)=>qt(i+1,330+(x-330)*1.2,270+(y-270)*1.2+10,30,"r")),A.tx(`${n} ${L(t3("hörn","corners","رؤوس"))}`,650,250,44,"r"),A.tx(nm[n-3],650,330,44,"g")]}}
  if(level===2&&rint(0,2)===0){const sq=rint(0,1),ord=shuffle([0,1,2,3]),nm=L({sv:["kvadrat","rektangel","triangel","femhörning"],en:["square","rectangle","triangle","pentagon"],ar:["مربع","مستطيل","مثلث","خماسي"]});
   const s1=L(sq?t3("Vilken figur har fyra lika långa sidor","Which shape has four equal sides","أي شكل له أربعة أضلاع متساوية"):t3("Vilken figur har fyra räta vinklar,","Which shape has four right angles,","أي شكل له أربع زوايا قائمة،")),s2=L(sq?t3("och fyra räta vinklar?","and four right angles?","وأربع زوايا قائمة؟"):t3("två långa sidor och två korta?","two long sides and two short ones?","وضلعان طويلان وضلعان قصيران؟"));
   const P=sq?[[300,190],[500,190],[500,390],[300,390]]:[[220,210],[580,210],[580,390],[220,390]],mk=P.map(([x,y],i)=>{const n=P[(i+1)%4],v=P[(i+3)%4],ux=Math.sign(n[0]-x),uy=Math.sign(n[1]-y),wx=Math.sign(v[0]-x),wy=Math.sign(v[1]-y);return`M${x+ux*20},${y+uy*20}l${wx*20},${wy*20}l${-ux*20},${-uy*20}`}).join("");
   return{kind:"choice",opts:ord.map(i=>nm[i]),ans:ord.indexOf(sq?0:1),show:nm[sq?0:1],q:[A.wipe(),A.tx(s1,400,90,Math.min(40,760/(s1.length*.5))),A.tx(s2,400,145,Math.min(40,760/(s2.length*.5)))],
    sol:[A.p(plines(P),"b",4.5),A.p(mk,"r",3),A.tx(nm[sq?0:1],400,462,46,"g")]}}
  if(level===1){const n=rint(3,8),pts=polyPts(330,270,150,n,-90+rint(0,40)).map(([x,y],i)=>[x+jit(i,n)*30,y+jit(n,i)*30]);
   return{kind:"num",ans:n,q:[A.wipe(),A.tx(L(t3("Hur många hörn?","How many corners?","كم رأسًا؟")),660,80,40),A.p(plines(pts),"k",4.5)],
    sol:[A.p(dots(pts),"r",16),...pts.map(([x,y],i)=>qt(i+1,330+(x-330)*1.2,270+(y-270)*1.2+10,30,"r")),A.tx(`${n} ${L(t3("hörn","corners","رؤوس"))}`,660,300,46,"g")]}}
  const sh=pick([{p:[[180,140],[520,140],[520,380],[180,380]],r:[0,1,2,3]},{p:[[200,380],[200,130],[560,380]],r:[0]},{p:[[180,130],[420,130],[580,380],[180,380]],r:[0,3]},{p:polyPts(380,270,150,5),r:[]},{p:[[250,130],[500,130],[500,380],[250,380]],r:[0,1,2,3]}]);
  const mk=sh.r.map(i=>{const p=sh.p,[x,y]=p[i],n=p[(i+1)%p.length],v=p[(i+p.length-1)%p.length],ln=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return[(b[0]-a[0])/l*24,(b[1]-a[1])/l*24]},[ux,uy]=ln([x,y],n),[wx,wy]=ln([x,y],v);return`M${f1(x+ux)},${f1(y+uy)}l${f1(wx)},${f1(wy)}l${f1(-ux)},${f1(-uy)}`}).join("");
  return{kind:"num",ans:sh.r.length,q:[A.wipe(),A.tx(L(t3("Hur många räta vinklar?","How many right angles?","كم زاوية قائمة؟")),400,70,40),A.p(plines(sh.p),"k",4.5)],
   sol:[...(mk?[A.p(mk,"r",3.5)]:[]),A.tx(`${sh.r.length}`,700,300,70,"g")]}}
});

/* ---------- 14. Tables and bar charts ---------- */
const FRUIT=t3(["äpple","banan","päron","apelsin"],["apple","banana","pear","orange"],["تفاح","موز","إجاص","برتقال"]);
const SPORT=t3(["fotboll","simning","dans","hockey"],["football","swimming","dance","hockey"],["كرة القدم","السباحة","الرقص","الهوكي"]);
const BX=i=>190+i*150,BY=v=>420-v*28,BCOL=["r","o","g","b"];
function chart(vals,names){const o=[A.p(R.line(150,420,150,120,.3)+R.line(150,420,770,420,.3)+[1,2,3,4,5,6,7,8,9,10].map(v=>`M144,${BY(v)}h12`).join(""),"k",3.5),...[0,2,4,6,8,10].map(v=>qt(v,122,BY(v)+9,24))];
 vals.forEach((v,i)=>{const d=`M${BX(i)},420V${BY(v)}h90V420`;o.push(A.p(d,BCOL[i],4),A.hatch(`M${BX(i)},420V${BY(v)}h90V420Z`,BCOL[i]),qt(names[i],BX(i)+45,458,26))});return o}
function tally(x,y,n){let d="";for(let i=0;i<n;i++){const g=Math.floor(i/5),k=i%5,gx=x+g*80;d+=k<4?`M${gx+k*14},${y-22}v44`:`M${gx-8},${y+14}L${gx+52},${y-16}`}return d}
const STAT={steps:[
 {say:t3("Klassen röstade på sin favoritfrukt. Vi för in rösterna i en tabell med streck. Det femte strecket ritar vi snett över de fyra andra, så blir det lätt att räkna i femtal.","The class voted for their favourite fruit. We record the votes in a tally chart. The fifth mark goes across the other four, so it's easy to count in fives.","صوّت التلاميذ لفاكهتهم المفضلة. نسجّل الأصوات في جدول بالشُّرَط. الشرطة الخامسة نرسمها مائلة فوق الأربع، فيسهل العدّ بالخمسات."),
  draw:()=>{const v=[8,5,3,6],n=L(FRUIT);return[A.wipe(),A.tx(L(t3("Favoritfrukt","Favourite fruit","الفاكهة المفضلة")),400,62,44),...v.flatMap((k,i)=>[A.tx(n[i],190,140+i*85,38,BCOL[i]),A.p(tally(330,128+i*85,k),"k",4),A.tx(k,660,140+i*85,44,BCOL[i])])]}},
 {say:t3("Samma resultat i ett stapeldiagram. Ju högre stapel, desto fler röster. Höjden läser vi av på skalan till vänster.","The same results in a bar chart. The taller the bar, the more votes. We read the height on the scale on the left.","النتائج نفسها في مخطط بالأعمدة. كلما كان العمود أعلى كانت الأصوات أكثر. نقرأ الارتفاع على المقياس في اليسار."),
  draw:()=>[A.wipe(),...chart([8,5,3,6],L(FRUIT))]},
 {say:t3("Hur många fler valde äpple än banan? Vi läser av staplarna: 8 och 5. 8 − 5 = 3. Tre fler valde äpple.","How many more chose apple than banana? We read the bars: 8 and 5. 8 − 5 = 3. Three more chose apple.","كم تلميذًا اختار التفاح أكثر من الموز؟ نقرأ العمودين: 8 و5. 8 − 5 = 3. ثلاثة تلاميذ أكثر اختاروا التفاح."),
  draw:()=>[A.p(R.dashed(150,BY(8),BX(1)+90,BY(8)),"r",3),A.p(R.dashed(150,BY(5),BX(1),BY(5)),"o",3),A.arrow(BX(1)+45,BY(5)-4,BX(1)+45,BY(8)+6,"r"),A.tx("3",BX(1)+72,BY(6.3),36,"r"),A.tx("8 − 5 = 3",620,90,46,"r")]},
 {say:t3("Totalt röstade 8 + 5 + 3 + 6 = 22 elever. Den frukt som fick flest röster, äpple, kallas typvärdet.","In total 8 + 5 + 3 + 6 = 22 pupils voted. The fruit with the most votes, apple, is called the mode.","صوّت إجمالًا 8 + 5 + 3 + 6 = 22 تلميذًا. والفاكهة التي نالت أكثر الأصوات، التفاح، تسمّى المنوال."),
  draw:()=>[A.wipe(),...chart([8,5,3,6],L(FRUIT)).map(a=>a),A.loop(BX(0)+45,BY(8)-10,70,26,"g"),A.tx(L(t3("typvärde","mode","المنوال")),BX(0)+45,BY(8)-44,30,"g"),A.tx("8 + 5 + 3 + 6 = 22",560,95,40,"b")]}
]};
LESSONS.push({id:"stats",subject:"math",grades:"4",kind:"wb",
 title:t3("Tabeller och diagram","Tables and charts","الجداول والمخططات"),
 icon:`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#fff"/><path d="M40 150H290M40 150V25" stroke="#1d2433" stroke-width="3"/>${[[60,90,"#d63b2f"],[120,60,"#e07b00"],[180,40,"#1e9e5a"],[240,75,"#2257c9"]].map(([x,h,c])=>`<rect x="${x}" y="${150-h}" width="40" height="${h}" fill="${c}" fill-opacity=".35" stroke="${c}" stroke-width="3"/>`).join("")}</svg>`,
 steps:STAT.steps,mount:wbMount(STAT),
 gen(level){const set=pick([FRUIT,SPORT]),n=L(set);let v;do{v=[0,0,0,0].map(()=>rint(1,10))}while(new Set(v).size<4);
  const i=rint(0,3);let j;do{j=rint(0,3)}while(j===i);const hi=v[i]>v[j]?i:j,lo=hi===i?j:i;
  const q=(s)=>[A.wipe(),...chart(v,n),A.tx(L(s),L(s).length>38?400:470,50,Math.min(32,760/(L(s).length*.48)))];
  if(level===0&&rint(0,2)===0){const Y=k=>150+k*85;
   return{kind:"num",ans:v[i],q:[A.wipe(),A.tx(L(t3(`Tabellen visar rösterna. Hur många valde ${n[i]}?`,`The table shows the votes. How many chose ${n[i]}?`,`يبيّن الجدول الأصوات. كم تلميذًا اختار ${n[i]}؟`)),400,56,30),
    ...v.flatMap((k,r)=>[A.tx(n[r],170,Y(r)+12,34,BCOL[r]),A.p(tally(330,Y(r),k),"k",4)]),A.p(R.line(260,105,260,470,.2)+R.line(60,105,740,105,.2),"k",3)],
    sol:[A.hl(70,Y(i)-38,660,72),A.tx(v[i]>=5?`5${v[i]>=10?" + 5":""}${v[i]%5?` + ${v[i]%5}`:""} = ${v[i]}`:`${v[i]}`,640,Y(i)+14,40,"g")]}}
  if(level===1&&rint(0,2)===0){const mx=v.indexOf(Math.max(...v)),ord=[0,1,2,3];
   return{kind:"choice",opts:ord.map(k=>n[k]),ans:mx,show:n[mx],q:q(t3("Vilket svar är typvärdet?","Which answer is the mode?","أي إجابة هي المنوال؟")),
    sol:[...v.map((x,k)=>A.tx(x,BX(k)+45,BY(x)-14,36,"r")),A.loop(BX(mx)+45,450,62,24,"g"),A.tx(L(t3("typvärde","mode","المنوال")),BX(mx)+45,BY(v[mx])-50,30,"g")]}}
  if(level===0)return{kind:"num",ans:v[i],q:q(t3(`Hur många valde ${n[i]}?`,`How many chose ${n[i]}?`,`كم تلميذًا اختار ${n[i]}؟`)),sol:[A.p(R.dashed(150,BY(v[i]),BX(i),BY(v[i])),"r",3),A.loop(122,BY(v[i])+2,22,20,"r"),A.tx(v[i],BX(i)+45,BY(v[i])-14,40,"r")]};
  if(level===1)return{kind:"num",ans:v[hi]-v[lo],q:q(pick([t3(`Hur många fler valde ${n[hi]} än ${n[lo]}?`,`How many more chose ${n[hi]} than ${n[lo]}?`,`كم تلميذًا اختار ${n[hi]} أكثر من ${n[lo]}؟`),t3(`Hur stor är skillnaden mellan ${n[hi]} och ${n[lo]}?`,`What is the difference between ${n[hi]} and ${n[lo]}?`,`ما الفرق بين ${n[hi]} و${n[lo]}؟`)])),
   sol:[A.p(R.dashed(150,BY(v[hi]),770,BY(v[hi])),"r",3),A.p(R.dashed(150,BY(v[lo]),770,BY(v[lo])),"o",3),A.tx(v[hi],BX(hi)+45,BY(v[hi])-14,36,"r"),A.tx(v[lo],BX(lo)+45,BY(v[lo])-14,36,"o"),A.tx(`${v[hi]} − ${v[lo]} = ${v[hi]-v[lo]}`,470,90,36,"g")]};
  const tot=v.reduce((a,b)=>a+b,0);
  return{kind:"num",ans:tot,q:q(pick([t3("Hur många röstade totalt?","How many voted in total?","كم تلميذًا صوّت إجمالًا؟"),t3("Hur många röstade sammanlagt?","How many voted altogether?","كم كان عدد الأصوات كلها؟")])),sol:[...v.map((x,k)=>A.tx(x,BX(k)+45,BY(x)-14,36,"r")),A.tx(`${v.join(" + ")} = ${tot}`,470,90,36,"g")]}}
});

/* ---------- 15. Patterns and missing numbers ---------- */
function scale(left,right){return[A.p(R.line(400,170,400,420,.3)+R.line(330,420,470,420,.3)+R.line(170,170,630,170,.3),"k",5),
 A.p(R.line(170,170,110,300,.2)+R.line(170,170,230,300,.2)+R.line(630,170,570,300,.2)+R.line(630,170,690,300,.2),"k",2.5),A.p("M100,300Q170,345 240,300M560,300Q630,345 700,300","o",5),
 A.tx(left,170,285,46,"b"),A.tx(right,630,285,46,"g")]}
const ALG={steps:[
 {say:t3("Titta på mönstret 2, 5, 8, 11. Varje gång ökar talet med 3. Nästa tal blir 11 + 3 = 14.","Look at the pattern 2, 5, 8, 11. Each time the number goes up by 3. The next number is 11 + 3 = 14.","انظر إلى النمط 2، 5، 8، 11. كل مرة يزيد العدد 3. العدد التالي 11 + 3 = 14."),
  draw:()=>{const v=[2,5,8,11,"?"],X=i=>100+i*150;return[A.wipe(),...v.map((n,i)=>A.tx(n,X(i),270,70,i===4?"r":"k")),...[0,1,2,3].flatMap(i=>[A.arrow(X(i)+20,200,X(i+1)-20,200,"g",-34),A.tx("+3",X(i)+75,148,34,"g")]),A.loop(X(4),248,44,50,"r"),A.tx("11 + 3 = 14",400,420,56,"r")]}},
 {say:t3("Likhetstecknet betyder att det är lika mycket på båda sidor, som en våg i balans. 7 + □ = 15. Vilket tal fattas?","The equals sign means there is the same amount on both sides, like balanced scales. 7 + □ = 15. Which number is missing?","علامة يساوي تعني أن الكمية نفسها في الجهتين، مثل ميزان متوازن. 7 + □ = 15. ما العدد الناقص؟"),
  draw:()=>[A.wipe(),A.tx(L(t3("Lika mycket på båda sidor","The same on both sides","الكمية نفسها في الجهتين")),400,80,40),...scale("7 + □","15")]},
 {say:t3("Vi räknar baklänges: 15 − 7 = 8. Kontroll: 7 + 8 = 15. Vågen är i balans!","We count backwards: 15 − 7 = 8. Check: 7 + 8 = 15. The scales balance!","نحسب بالعكس: 15 − 7 = 8. للتحقق: 7 + 8 = 15. الميزان متوازن!"),
  draw:()=>[A.wipe(),...eqLines(["7 + □ = 15","□ = 15 − 7","□ = 8"]),A.loop(400,270,110,46,"g"),A.tx("7 + 8 = 15 ✓",400,420,44,"b")]},
 {say:t3("Samma sak med multiplikation: 4 · □ = 28. Vi dividerar: 28 / 4 = 7. Kontroll: 4 · 7 = 28.","The same with multiplication: 4 × □ = 28. We divide: 28 ÷ 4 = 7. Check: 4 × 7 = 28.","والأمر نفسه في الضرب: 4 × □ = 28. نقسم: 28 ÷ 4 = 7. للتحقق: 4 × 7 = 28."),
  draw:()=>{const M=MUL(),D=DIVS();return[A.wipe(),...eqLines([`4 ${M} □ = 28`,`□ = 28 ${D} 4`,"□ = 7"]),A.loop(400,270,110,46,"g"),A.tx(`4 ${M} 7 = 28 ✓`,400,420,44,"b")]}},
 {say:t3("Akta fällan! 6 + 4 = □ + 7. Vänster sida är 10, så höger sida måste också vara 10. Då är □ = 3, inte 10.","Watch out for the trap! 6 + 4 = □ + 7. The left side is 10, so the right side must be 10 too. So □ = 3, not 10.","انتبه للفخ! 6 + 4 = □ + 7. الطرف الأيسر 10، فيجب أن يكون الطرف الأيمن 10 أيضًا. إذن □ = 3 وليس 10."),
  draw:()=>[A.wipe(),...scale("6 + 4","□ + 7"),A.tx("10 = □ + 7",400,80,44),A.tx("□ = 3",250,460,48,"g"),A.tx("□ = 10",560,460,44,"r"),A.p(R.line(490,445,630,445,.3),"r",5)]}
]};
LESSONS.push({id:"alg",subject:"math",grades:"4",kind:"wb",
 title:t3("Mönster och obekanta tal","Patterns and missing numbers","الأنماط والعدد المجهول"),
 icon:`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#fff"/><path d="M160 50V150M120 150H200M60 50H260M60 50L35 100M60 50L85 100M260 50L235 100M260 50L285 100" stroke="#1d2433" stroke-width="3" fill="none"/><path d="M30 100Q60 118 90 100M230 100Q260 118 290 100" stroke="#e07b00" stroke-width="4" fill="none"/><text x="60" y="94" font-family="Caveat,cursive" font-weight="700" font-size="26" text-anchor="middle" fill="#2257c9">7+□</text><text x="260" y="94" font-family="Caveat,cursive" font-weight="700" font-size="26" text-anchor="middle" fill="#1e9e5a">15</text></svg>`,
 steps:ALG.steps,mount:wbMount(ALG),
 gen(level){const M=MUL(),D=DIVS();
  if(level===0){const dn=rint(0,2)===0,d=rint(2,9),a=dn?rint(4*d+1,4*d+30):rint(1,20),s=dn?-d:d,v=[0,1,2,3].map(i=>a+i*s),nx=a+4*s,X=i=>100+i*150,sg=dn?"−":"+";
   const hd=pick([null,t3("Vilket tal kommer sedan?","Which number comes next?","ما العدد التالي؟"),t3("Fortsätt mönstret.","Continue the pattern.","أكمل النمط.")]);
   return{kind:"num",ans:nx,q:[A.wipe(),...(hd?[A.tx(L(hd),400,80,40,"b")]:[]),...v.map((n,i)=>A.tx(n,X(i),270,64)),A.tx("?",X(4),270,64,"r")],
    sol:[...[0,1,2,3].flatMap(i=>[A.arrow(X(i)+20,200,X(i+1)-20,200,"g",-34),A.tx(`${sg}${d}`,X(i)+75,148,32,"g")]),A.tx(L(dn?t3(`Talet minskar med ${d} varje gång.`,`The number decreases by ${d} each time.`,`ينقص العدد ${d} في كل مرة.`):t3(`Talet ökar med ${d} varje gång.`,`The number increases by ${d} each time.`,`يزداد العدد ${d} في كل مرة.`)),400,350,34,"b"),A.tx(`${v[3]} ${sg} ${d} = ${nx}`,400,430,54,"g")]}}
  if(level===2&&rint(0,2)===0){const mul=rint(0,1),a=mul?rint(2,9):rint(3,15),x=mul?rint(2,9):rint(2,30),c=mul?a*x:a+x,M2=MUL();
   const s0=L(t3("Olle tänker på ett tal.","Olle thinks of a number.","يفكّر أولي في عدد.")),s1=L(mul?t3(`Han multiplicerar det med ${a} och får ${c}.`,`He multiplies it by ${a} and gets ${c}.`,`يضربه في ${a} فيحصل على ${c}.`):t3(`Han lägger till ${a} och får ${c}.`,`He adds ${a} and gets ${c}.`,`يضيف إليه ${a} فيحصل على ${c}.`)),s2=L(t3("Vilket tal tänker han på?","Which number is he thinking of?","ما العدد الذي يفكّر فيه؟"));
   return{kind:"num",ans:x,q:[A.wipe(),A.tx(s0,400,150,40),A.tx(s1,400,220,Math.min(40,760/(s1.length*.5))),A.tx(s2,400,300,40,"b")],
    sol:[A.wipe(),...eqLines(mul?[`${a} ${M2} □ = ${c}`,`□ = ${c} ${D} ${a}`,`□ = ${x}`]:[`□ + ${a} = ${c}`,`□ = ${c} − ${a}`,`□ = ${x}`])]}}
  if(level===1&&rint(0,2)===0){const a=rint(5,50),x=rint(3,40);
   return{kind:"num",ans:x,q:[A.wipe(),A.tx(L(t3("Vilket tal ska stå i rutan?","Which number goes in the box?","ما العدد الذي يوضع في المربع؟")),400,120,40,"b"),A.tx(`□ + ${a} = ${a+x}`,400,280,72)],sol:[A.wipe(),...eqLines([`□ + ${a} = ${a+x}`,`□ = ${a+x} − ${a}`,`□ = ${x}`])]}}
  if(level===1){if(rint(0,1)){const a=rint(5,50),x=rint(3,40),c=a+x;return{kind:"num",ans:x,q:[A.wipe(),A.tx(`${a} + □ = ${c}`,400,250,72)],sol:[A.wipe(),...eqLines([`${a} + □ = ${c}`,`□ = ${c} − ${a}`,`□ = ${x}`])]}}
   const x=rint(20,90),b=rint(3,x-5),c=x-b;return{kind:"num",ans:x,q:[A.wipe(),A.tx(`□ − ${b} = ${c}`,400,250,72)],sol:[A.wipe(),...eqLines([`□ − ${b} = ${c}`,`□ = ${c} + ${b}`,`□ = ${x}`])]}}
  if(rint(0,1)){const a=rint(2,9),x=rint(2,9);return{kind:"num",ans:x,q:[A.wipe(),A.tx(`${a} ${M} □ = ${a*x}`,400,250,72)],sol:[A.wipe(),...eqLines([`${a} ${M} □ = ${a*x}`,`□ = ${a*x} ${D} ${a}`,`□ = ${x}`])]}}
  const a=rint(3,9),b=rint(2,9),c=rint(1,a+b-1),x=a+b-c;
  return{kind:"num",ans:x,q:[A.wipe(),A.tx(`${a} + ${b} = □ + ${c}`,400,250,72)],sol:[A.wipe(),...eqLines([`${a} + ${b} = □ + ${c}`,`${a+b} = □ + ${c}`,`□ = ${a+b} − ${c} = ${x}`])]}}
});


/* ---------- 1. Triangle (maths) ---------- */
LESSONS.push({id:"triangle",subject:"math",grades:"4–7",
 title:{sv:"Triangelns hemlighet",en:"The secret of the triangle",ar:"سرّ المثلث"},
 icon:`<svg viewBox="0 0 320 180">${GRID.replace(/640/g,"320").replace(/400/g,"180")}<path d="M60 150L270 150L130 35Z" fill="#4c6bff" fill-opacity=".08" stroke="#13213f" stroke-width="4" stroke-linejoin="round"/><path d="M60 150L88 150A28 28 0 0 0 81 132Z" fill="#ff7a45" opacity=".5"/><path d="M270 150L246 150A24 24 0 0 1 251 136Z" fill="#14a39a" opacity=".5"/><path d="M130 35L139 51A20 20 0 0 1 120 52Z" fill="#4c6bff" opacity=".5"/><circle cx="60" cy="150" r="6" fill="#fff" stroke="#13213f" stroke-width="3"/><circle cx="270" cy="150" r="6" fill="#fff" stroke="#13213f" stroke-width="3"/><circle cx="130" cy="35" r="6" fill="#fff" stroke="#13213f" stroke-width="3"/></svg>`,
 steps:[
  {say:{sv:"Hej! Jag är Olle. Idag ritar vi en form som finns överallt omkring dig: triangeln. Titta noga!",en:"Hi! I'm Ollie. Today we'll draw a shape you can find everywhere: the triangle. Watch closely!",ar:"مرحبًا! أنا أولي. اليوم سنرسم شكلًا تراه في كل مكان حولك: المثلث. راقب جيدًا!"}},
  {say:{sv:"En triangel har tre hörn. Det är där sidorna möts. Vi kallar dem A, B och C.",en:"A triangle has three corners, called vertices. That's where the sides meet. We call them A, B and C.",ar:"للمثلث ثلاثة رؤوس، وهي النقاط التي تلتقي فيها الأضلاع. سمّيناها أ و ب و ج."}},
  {say:{sv:"Den har också tre sidor. Tryck på varje sida, eller håll musen över den, för att se hur lång den är.",en:"It also has three sides. Tap each side, or hover over it, to see how long it is.",ar:"وله ثلاثة أضلاع. المس كل ضلع، أو مرّر المؤشر فوقه، لترى طوله."},
   task:{sv:"Rör vid alla tre sidorna",en:"Touch all three sides",ar:"المس الأضلاع الثلاثة"}},
  {say:{sv:"Mellan två sidor finns en vinkel. Tryck på de tre färgade vinklarna för att se hur många grader de är.",en:"Between two sides there is an angle. Tap the three coloured angles to see how many degrees each one is.",ar:"بين كل ضلعين توجد زاوية. المس الزوايا الثلاث الملوّنة لترى كم درجة كل واحدة."},
   task:{sv:"Tryck på alla tre vinklarna",en:"Tap all three angles",ar:"المس الزوايا الثلاث"}},
  {say:{sv:"Nu kommer det häftiga! Dra i ett hörn och ändra triangelns form. Håll koll på summan av vinklarna under bilden.",en:"Now for the amazing part! Drag a corner to change the shape, and watch the sum of the angles below the picture.",ar:"والآن الشيء المدهش! اسحب أي رأس وغيّر شكل المثلث، وراقب مجموع الزوايا تحت الرسم."},
   task:{sv:"Dra i ett hörn",en:"Drag a corner",ar:"اسحب رأسًا"}},
  {say:{sv:"Märkte du det? Hur du än ändrar formen blir vinklarna tillsammans alltid 180 grader. Det gäller för alla trianglar i hela världen!",en:"Did you notice? However you change the shape, the angles always add up to 180 degrees. That's true for every triangle in the world!",ar:"هل لاحظت؟ مهما غيّرت الشكل، مجموع الزوايا دائمًا 180 درجة. هذا صحيح لكل مثلث في العالم!"}},
  {say:{sv:"Ingenjörer älskar trianglar: de behåller sin form när man trycker på dem. Därför byggs broar och hustak av många trianglar. Titta på den här bron!",en:"Engineers love triangles: they keep their shape when you push on them. That's why bridges and roofs are built from lots of triangles. Look at this bridge!",ar:"المهندسون يحبّون المثلث: لا يتغيّر شكله إذا ضغطت عليه. لهذا تُبنى الجسور والسقوف من مثلثات كثيرة. انظر إلى هذا الجسر!"}}
 ],
 checks:[
  {q:{sv:"Hur många sidor har en triangel?",en:"How many sides does a triangle have?",ar:"كم ضلعًا للمثلث؟"},o:["3","4","2","5"],hint:{sv:"Räkna linjerna vi ritade i början.",en:"Count the lines we drew at the start.",ar:"عُدّ الخطوط التي رسمناها في البداية."}},
  {q:{sv:"En triangel har två vinklar: 50° och 60°. Hur stor är den tredje?",en:"A triangle has two angles: 50° and 60°. How big is the third?",ar:"مثلث فيه زاويتان: 50° و 60°. كم الزاوية الثالثة؟"},o:["70°","80°","110°","60°"],hint:{sv:"Summan är alltid 180. Räkna 180 − 50 − 60.",en:"The sum is always 180. Work out 180 − 50 − 60.",ar:"المجموع دائمًا 180. احسب 180 − 50 − 60."}},
  {q:{sv:"I en liksidig triangel är alla vinklar lika stora. Hur stor är varje vinkel?",en:"In an equilateral triangle all angles are equal. How big is each angle?",ar:"في المثلث متساوي الأضلاع كل الزوايا متساوية. كم كل زاوية؟"},o:["60°","90°","45°","180°"],hint:{sv:"Dela 180 med 3.",en:"Divide 180 by 3.",ar:"اقسم 180 على 3."}},
  {q:{sv:"En rätvinklig triangel har en vinkel på 35°. Hur stor är den tredje vinkeln?",en:"A right-angled triangle has an angle of 35°. How big is the third angle?",ar:"مثلث قائم الزاوية فيه زاوية 35°. كم الزاوية الثالثة؟"},o:["55°","65°","145°","45°"],hint:{sv:"En rät vinkel är 90°. Räkna 180 − 90 − 35.",en:"A right angle is 90°. Work out 180 − 90 − 35.",ar:"الزاوية القائمة 90°. احسب 180 − 90 − 35."}}
 ],
 mount(stage,ctrl,api){
  stage.innerHTML=`<svg class="board" viewBox="0 0 640 400" role="img">${GRID}<g id="g"></g></svg>`;
  const svg=$("svg",stage),g=$("#g",svg);
  const INIT={A:{x:120,y:320},B:{x:520,y:320},C:{x:260,y:90}};
  const NAME=lang==="ar"?{A:"أ",B:"ب",C:"ج"}:{A:"A",B:"B",C:"C"};
  const ACOL={A:"#ff7a45",B:"#14a39a",C:"#4c6bff"},INK="#13213f";
  const SIDES=[["A","B"],["B","C"],["C","A"]],OTH={A:["B","C"],B:["C","A"],C:["A","B"]};
  const CM={sv:"cm",en:"cm",ar:"سم"}[lang];
  let P=JSON.parse(JSON.stringify(INIT)),st={},ts=new Set(),ta=new Set(),hov=-1,drag=null,moved=0,cur=0,drawT=3,anim;
  const unit=(V,Q)=>{const dx=Q.x-V.x,dy=Q.y-V.y,l=Math.hypot(dx,dy)||1;return{x:dx/l,y:dy/l}};
  const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
  const angAt=(Q,v)=>{const V=Q[v],[a,b]=OTH[v],u=unit(V,Q[a]),w=unit(V,Q[b]);return Math.acos(Math.max(-1,Math.min(1,u.x*w.x+u.y*w.y)))*180/Math.PI};
  const angles=()=>{const a=Math.round(angAt(P,"A")),b=Math.round(angAt(P,"B"));return{A:a,B:b,C:180-a-b}};
  const cen=()=>({x:(P.A.x+P.B.x+P.C.x)/3,y:(P.A.y+P.B.y+P.C.y)/3});
  function arcPath(v,r){const V=P[v],[a,b]=OTH[v],u=unit(V,P[a]),w=unit(V,P[b]),cr=u.x*w.y-u.y*w.x;
    return `M${V.x},${V.y}L${V.x+u.x*r},${V.y+u.y*r}A${r},${r} 0 0 ${cr>0?1:0} ${V.x+w.x*r},${V.y+w.y*r}Z`}
  function arcR(v){const [a,b]=OTH[v];return Math.min(44,.3*Math.min(dist(P[v],P[a]),dist(P[v],P[b])))}
  function pencil(x,y,ang){return `<g transform="translate(${x},${y}) rotate(${ang*180/Math.PI+180})" filter="url(#sh)"><path d="M0 0L10 -4.5L10 4.5Z" fill="#f2d2a2"/><path d="M0 0L3.5 -1.6L3.5 1.6Z" fill="#13213f"/><rect x="10" y="-4.5" width="40" height="9" rx="1" fill="#ffc93c"/><rect x="50" y="-4.5" width="7" height="9" fill="#c9d1de"/><rect x="57" y="-4.5" width="6" height="9" rx="2" fill="#ff8fa3"/></g>`}
  function render(){
    if(st.bridge){g.innerHTML=bridge();readout();return}
    let h="";const A=angles(),c=cen(),vis={A:true,B:drawT>=1,C:drawT>=2};
    if(drawT>=3)h+=`<path d="M${P.A.x},${P.A.y}L${P.B.x},${P.B.y}L${P.C.x},${P.C.y}Z" fill="#4c6bff" fill-opacity=".07"/>`;
    SIDES.forEach(([p,q],k)=>{const a=P[p],b=P[q],t=Math.max(0,Math.min(1,drawT-k));if(t<=0)return;
      const e={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
      if(cur===2&&!ts.has(k))h+=`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="#ffc93c" stroke-width="14" stroke-linecap="round" class="hint" opacity=".6"/>`;
      if(hov===k)h+=`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="#ffc93c" stroke-width="14" stroke-linecap="round" opacity=".7"/>`;
      h+=`<line x1="${a.x}" y1="${a.y}" x2="${e.x}" y2="${e.y}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
      if(t<1)h+=pencil(e.x,e.y,Math.atan2(b.y-a.y,b.x-a.x));
      if(st.sides||st.all)h+=`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="transparent" stroke-width="32" data-s="${k}" style="cursor:pointer"/>`;
      if(ts.has(k)||st.all){const m={x:(a.x+b.x)/2,y:(a.y+b.y)/2};let nx=-(b.y-a.y),ny=b.x-a.x;const nl=Math.hypot(nx,ny);nx/=nl;ny/=nl;
        if((m.x-c.x)*nx+(m.y-c.y)*ny<0){nx=-nx;ny=-ny}const px=m.x+nx*26,py=m.y+ny*26,txt=`${(dist(a,b)/40).toFixed(1)} ${CM}`;
        h+=`<g filter="url(#sh)"><rect x="${px-40}" y="${py-15}" width="80" height="30" rx="15" fill="#fff" stroke="${INK}" stroke-width="1.5"/></g><text class="pilltxt" x="${px}" y="${py+6}" text-anchor="middle" font-size="16" fill="${INK}" style="direction:${lang==="ar"?"rtl":"ltr"}">${txt}</text>`}});
    if(st.angles)["A","B","C"].forEach(v=>{const on=st.all||ta.has(v),r=arcR(v);
      h+=`<path d="${arcPath(v,r)}" fill="${ACOL[v]}" fill-opacity="${on?.32:.16}" stroke="${ACOL[v]}" stroke-width="2.5" data-a="${v}" style="cursor:pointer" class="${!on&&cur===3?"hint":""}"/>`;
      if(on){const V=P[v],[a,b]=OTH[v],u=unit(V,P[a]),w=unit(V,P[b]);let bx=u.x+w.x,by=u.y+w.y;const bl=Math.hypot(bx,by)||1;bx/=bl;by/=bl;
        const d=r+(A[v]<40?32:A[v]<70?24:18);h+=`<text x="${V.x+bx*d}" y="${V.y+by*d+7}" text-anchor="middle" font-size="20" fill="${ACOL[v]}" style="direction:ltr">${A[v]}°</text>`}});
    ["A","B","C"].forEach(v=>{if(!vis[v])return;const V=P[v];
      if(st.drag)h+=`<circle cx="${V.x}" cy="${V.y}" r="19" fill="#ffc93c" opacity=".35" class="${moved?"":"hint"}"/>`;
      h+=`<circle cx="${V.x}" cy="${V.y}" r="7.5" fill="#fff" stroke="${INK}" stroke-width="3"/>`;
      if(st.drag)h+=`<circle cx="${V.x}" cy="${V.y}" r="30" fill="transparent" data-v="${v}" style="cursor:grab"/>`;
      if(st.labels){const u=unit(c,V);h+=`<text x="${V.x+u.x*32}" y="${V.y+u.y*32+10}" text-anchor="middle" font-size="28" fill="${INK}">${NAME[v]}</text>`}});
    g.innerHTML=h;readout();
  }
  function bridge(){
    const b=i=>({x:70+i*100,y:290}),t=i=>({x:120+i*100,y:170});let h="",L=[];
    h+=`<path d="M0 300H70V400H0z" fill="#e3e9f5" stroke="#13213f" stroke-width="2"/><path d="M570 300H640V400H570z" fill="#e3e9f5" stroke="#13213f" stroke-width="2"/>`;
    for(let k=0;k<7;k++)h+=`<path d="M70 ${325+k*11}q12-5 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0" fill="none" stroke="#4c8dff" stroke-width="1.6" opacity="${.55-k*.06}"/>`;
    for(let i=0;i<5;i++){h+=`<path d="M${b(i).x},290L${t(i).x},170L${b(i+1).x},290Z" fill="${["#ff7a45","#14a39a","#4c6bff","#ffc93c","#ff7a45"][i]}" fill-opacity=".22" class="fillin" style="--d:${1.6+i*.25}s"/>`;
      if(i<4)h+=`<path d="M${t(i).x},170L${b(i+1).x},290L${t(i+1).x},170Z" fill="#13213f" fill-opacity=".05" class="fillin" style="--d:${1.7+i*.25}s"/>`}
    L.push([b(0),b(5)],[t(0),t(4)]);for(let i=0;i<5;i++)L.push([b(i),t(i)],[t(i),b(i+1)]);
    L.forEach((l,k)=>{h+=`<line x1="${l[0].x}" y1="${l[0].y}" x2="${l[1].x}" y2="${l[1].y}" stroke="#13213f" stroke-width="${k<2?7:5}" stroke-linecap="round" pathLength="1" class="draw" style="--d:${k*.1}s"/>`});
    for(let i=0;i<6;i++)h+=`<circle cx="${b(i).x}" cy="290" r="5" fill="#fff" stroke="#13213f" stroke-width="2.5" class="fillin" style="--d:1.3s"/>`;
    for(let i=0;i<5;i++)h+=`<circle cx="${t(i).x}" cy="170" r="5" fill="#fff" stroke="#13213f" stroke-width="2.5" class="fillin" style="--d:1.3s"/>`;
    return h;
  }
  const LBL={sides:{sv:"Sidor du har mätt",en:"Sides measured",ar:"الأضلاع التي قستها"},angs:{sv:"Vinklar du har mätt",en:"Angles measured",ar:"الزوايا التي قستها"}};
  function readout(){
    const A=angles();
    if(cur===2)ctrl.innerHTML=`<span>${L(LBL.sides)}</span><span class="big">${ts.size} / 3</span>`;
    else if(cur===3)ctrl.innerHTML=`<span>${L(LBL.angs)}</span><span class="big">${ta.size} / 3</span>`;
    else if(cur===4||cur===5)ctrl.innerHTML=`<span class="sum"><b style="background:${ACOL.A}">${NAME.A} ${A.A}°</b>+<b style="background:${ACOL.B}">${NAME.B} ${A.B}°</b>+<b style="background:${ACOL.C}">${NAME.C} ${A.C}°</b>=<b style="background:#1f9d63">180°</b></span>`;
    else ctrl.innerHTML="";
  }
  function touch(t){const s=t.dataset.s,a=t.dataset.a;
    if(s!==undefined&&st.sides&&!ts.has(+s)){ts.add(+s);render();if(cur===2&&ts.size===3)api.done()}
    if(a&&st.angles&&!ta.has(a)){ta.add(a);render();if(cur===3&&ta.size===3)api.done()}}
  svg.addEventListener("pointerover",e=>{const s=e.target.dataset.s;if(s!==undefined&&!drag){hov=+s;touch(e.target);render()}else touch(e.target)});
  svg.addEventListener("pointerout",e=>{if(e.target.dataset.s!==undefined&&hov!==-1){hov=-1;render()}});
  svg.addEventListener("pointerdown",e=>{touch(e.target);const v=e.target.dataset.v;if(v){drag=v;svg.setPointerCapture(e.pointerId);e.preventDefault()}});
  svg.addEventListener("pointermove",e=>{if(!drag)return;const p=svgPoint(svg,e),o=P[drag];
    const np={x:Math.max(40,Math.min(600,p.x)),y:Math.max(40,Math.min(360,p.y))},Q=Object.assign({},P,{[drag]:np});
    if(Math.min(angAt(Q,"A"),angAt(Q,"B"),angAt(Q,"C"))<12)return; // keep a real triangle
    P=Q;moved+=dist(np,o);render();if(cur===4&&moved>80)api.done()});
  const end=()=>{drag=null};svg.addEventListener("pointerup",end);svg.addEventListener("pointercancel",end);
  function drawAnim(){cancelAnimationFrame(anim);drawT=0;const t0=performance.now();
    const f=t=>{drawT=REDUCED?3:Math.min(3,(t-t0)/850);render();if(drawT<3)anim=requestAnimationFrame(f)};anim=requestAnimationFrame(f)}
  return{
   step(k){cur=k;hov=-1;
    if(k===0){P=JSON.parse(JSON.stringify(INIT));ts.clear();ta.clear();st={};drawAnim();return}
    cancelAnimationFrame(anim);drawT=3;
    if(k===1)st={labels:true};
    if(k===2){ts.clear();st={labels:true,sides:true}}
    if(k===3){ta.clear();st={labels:true,sides:true,angles:true}}
    if(k===4){moved=0;st={labels:true,angles:true,all:true,drag:true}}
    if(k===5)st={labels:true,angles:true,all:true,drag:true};
    if(k===6)st={bridge:true};
    render()},
   stop(){cancelAnimationFrame(anim)}
  };
 }
});

/* ---------- 2. States of matter (science) ---------- */
LESSONS.push({id:"matter",subject:"science",year:4,grades:"4–7",
 title:{sv:"Varför smälter isen?",en:"Why does ice melt?",ar:"لماذا يذوب الثلج؟"},
 icon:`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#f7f9fd"/><path d="M110 30v110q0 14 14 14h72q14 0 14-14V30" fill="#dcebff" fill-opacity=".5" stroke="#9fb3d1" stroke-width="4"/>${[0,1,2].map(r=>[0,1,2].map(c=>{const x=130+c*20+(r%2)*10,y=134-r*22;return`<circle cx="${x-6}" cy="${y-6}" r="3.6" fill="#fff" stroke="#aab6cb"/><circle cx="${x+6}" cy="${y-6}" r="3.6" fill="#fff" stroke="#aab6cb"/><circle cx="${x}" cy="${y}" r="6.5" fill="#e8505b"/>`}).join("")).join("")}</svg>`,
 steps:[
  {say:{sv:"Titta på de här små sakerna. Det är vattenmolekyler, förstorade miljontals gånger. Varje molekyl har en syreatom, den röda, och två väteatomer, de vita. Just nu är de en isbit.",en:"Look at these tiny things. They are water molecules, magnified millions of times. Each one has an oxygen atom, the red one, and two hydrogen atoms, the white ones. Right now they are an ice cube.",ar:"انظر إلى هذه الأشياء الصغيرة. إنها جزيئات ماء مكبّرة ملايين المرات. في كل جزيء ذرة أكسجين حمراء وذرتا هيدروجين بيضاوان. الآن هي مكعب ثلج."}},
  {say:{sv:"I is sitter molekylerna i ordnade rader och håller i varandra. De streckade linjerna visar hur de håller ihop. Molekylerna kan bara skaka på stället.",en:"In ice the molecules sit in neat rows and hold on to each other. The dashed lines show how they stick together. They can only wiggle in place.",ar:"في الثلج تجلس الجزيئات في صفوف مرتّبة وتمسك ببعضها، والخطوط المتقطّعة تُظهر هذا الارتباط. لذلك تهتز في مكانها فقط."}},
  {say:{sv:"Din tur! Dra temperaturreglaget över noll grader och se vad som händer med isen.",en:"Your turn! Drag the temperature slider above zero degrees and see what happens to the ice.",ar:"دورك! اسحب مؤشر الحرارة فوق صفر درجة وشاهد ماذا يحدث للثلج."},task:{sv:"Värm över 0 °C",en:"Heat above 0 °C",ar:"سخّن فوق 0°"}},
  {say:{sv:"Isen smälte och blev vatten! Nu glider molekylerna förbi varandra. Därför tar vattnet formen av glaset du häller det i.",en:"The ice melted into water! Now the molecules slide past each other. That's why water takes the shape of the glass you pour it into.",ar:"ذاب الثلج وصار ماءً! الجزيئات الآن تنزلق فوق بعضها، لذلك يأخذ الماء شكل الكأس التي تصبّه فيها."}},
  {say:{sv:"Värm ännu mer, till 100 grader eller mer.",en:"Heat it even more, to 100 degrees or above.",ar:"سخّن أكثر، حتى 100 درجة أو أعلى."},task:{sv:"Värm till 100 °C",en:"Heat to 100 °C",ar:"سخّن حتى 100°"}},
  {say:{sv:"Vattnet blev ånga! Molekylerna flyger runt snabbt och fyller hela utrymmet. Ångan själv syns inte. Det vita du ser över en kastrull är små vattendroppar som bildas när ångan kyls av.",en:"The water turned into steam! The molecules fly around fast and fill the whole space. You can't see the vapour itself. The white mist above a pot is tiny water drops that form when the vapour cools.",ar:"صار الماء بخارًا! الجزيئات تطير بسرعة وتملأ كل المكان. البخار نفسه لا يُرى. والضباب الأبيض فوق القدر هو قطرات ماء صغيرة تتكوّن عندما يبرد البخار."}},
  {say:{sv:"Utmaning: kyl ner ångan tills den blir vatten och sedan is igen.",en:"Challenge: cool the steam down until it becomes water, and then ice again.",ar:"التحدّي: برّد البخار حتى يعود ماءً ثم جليدًا."},task:{sv:"Kyl under 0 °C",en:"Cool below 0 °C",ar:"برّد تحت 0°"}},
  {say:{sv:"Snyggt! Värme ändrar inte molekylerna själva, bara hur snabbt de rör sig. Mer värme betyder snabbare rörelse.",en:"Nice! Heat doesn't change the molecules themselves, only how fast they move. More heat means faster movement.",ar:"رائع! الحرارة لا تغيّر الجزيئات نفسها، بل سرعة حركتها. حرارة أكثر تعني حركة أسرع."}}
 ],
 checks:[
  {q:{sv:"I vilket tillstånd sitter molekylerna tätt och i ordning?",en:"In which state are the molecules packed in neat rows?",ar:"في أي حالة تكون الجزيئات متلاصقة ومرتّبة؟"},o:{sv:["Fast","Flytande","Gas","Alla"],en:["Solid","Liquid","Gas","All of them"],ar:["الصلبة","السائلة","الغازية","كلها"]},hint:{sv:"Tänk på isbiten i början.",en:"Think of the ice cube at the start.",ar:"تذكّر مكعب الثلج في البداية."}},
  {q:{sv:"Varför tar vatten formen av glaset?",en:"Why does water take the shape of the glass?",ar:"لماذا يأخذ الماء شكل الكأس؟"},o:{sv:["Molekylerna glider förbi varandra","Molekylerna sitter fast","Glaset trycker ihop det","Vatten är en gas"],en:["The molecules slide past each other","The molecules are stuck in place","The glass squeezes it","Water is a gas"],ar:["لأن جزيئاته تنزلق فوق بعضها","لأن جزيئاته ثابتة","لأن الكأس تضغطه","لأن الماء غاز"]},hint:{sv:"Hur rörde sig molekylerna vid 50 grader?",en:"How did the molecules move at 50 degrees?",ar:"كيف كانت الجزيئات تتحرك عند 50 درجة؟"}},
  {q:{sv:"Varför torkar tvätten på tvättlinan?",en:"Why does washing dry on the clothesline?",ar:"لماذا تجفّ الملابس على الحبل؟"},o:{sv:["Vattnet avdunstar till luften","Tyget dricker upp vattnet","Vinden torkar bort vattnet","Solen bränner upp vattnet"],en:["The water evaporates into the air","The fabric drinks the water","The wind wipes the water away","The sun burns the water"],ar:["لأن الماء يتبخّر إلى الهواء","لأن القماش يشرب الماء","لأن الريح تمسح الماء","لأن الشمس تحرق الماء"]},hint:{sv:"Några molekyler lossnar och flyger upp i luften, även när det inte är 100 grader.",en:"Some molecules break loose and fly up into the air, even when it isn't 100 degrees.",ar:"بعض الجزيئات تنفصل وتطير في الهواء، حتى عندما لا تكون الحرارة 100 درجة."}},
  {q:{sv:"Varför lämnar man små glipor mellan järnvägsskenorna?",en:"Why are small gaps left between railway rails?",ar:"لماذا تُترك فراغات بين قضبان السكة؟"},o:{sv:["Värme får metallen att utvidga sig","För att spara järn","För att regnet ska rinna bort","För att det ska låta mindre"],en:["Heat makes the metal expand","To save iron","To let rain drain away","To make less noise"],ar:["لأن الحرارة تجعل الحديد يتمدّد","لتوفير الحديد","لتصريف المطر","لتقليل الضجيج"]},hint:{sv:"Varmare molekyler rör sig mer och behöver mer plats.",en:"Warmer molecules move more and need more space.",ar:"الجزيئات الأسخن تتحرك أكثر وتحتاج مكانًا أوسع."}}
 ],
 mount(stage,ctrl,api){
  const {ctx}=makeCanvas(stage);
  const box={x:205,y:58,w:230,h:282},R=13,COLS=7,ROWS=6,N=COLS*ROWS,parts=[];
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const hx=box.x+20+(r%2)*13+c*28,hy=box.y+box.h-R-4-r*26,hth=(c+r)%2?.5:-.5+Math.PI;
    parts.push({x:hx,y:hy,hx,hy,hth,th:hth,om:0,vx:0,vy:0})}
  const STATE={sv:["Fast: is","Flytande: vatten","Gas: ånga"],en:["Solid: ice","Liquid: water","Gas: steam"],ar:["صلب: جليد","سائل: ماء","غاز: بخار"]}[lang];
  const BIG={sv:["IS","VATTEN","ÅNGA"],en:["ICE","WATER","STEAM"],ar:["جليد","ماء","بخار"]}[lang];
  let T=-15,cur=0,raf,sawGas=false,doneFor=-1;
  ctrl.innerHTML=`<label for="temp">${L({sv:"Temperatur",en:"Temperature",ar:"الحرارة"})}</label><input type="range" id="temp" min="-20" max="130" value="-15" disabled><span class="big" id="tv" style="direction:ltr;min-width:4.5em">-15 °C</span><span class="pill" id="sv"></span>`;
  const slider=$("#temp",ctrl);slider.oninput=()=>{T=+slider.value;label()};
  const phase=()=>T<0?0:T<100?1:2;
  function label(){$("#tv",ctrl).textContent=T+" °C";const p=phase(),s=$("#sv",ctrl);s.textContent=STATE[p];s.style.background=["#cdeefe","#cfe0ff","#e7eaf2"][p]}
  function check(){if(doneFor===cur)return;if(phase()===2)sawGas=true;
    if((cur===2&&T>0)||(cur===4&&T>=100)||(cur===6&&sawGas&&T<0)){doneFor=cur;api.done()}}
  function tick(){const p=phase();
    for(const a of parts){
      if(p===0){a.x+=(a.hx-a.x)*.07;a.y+=(a.hy-a.y)*.07;a.th+=(a.hth-a.th)*.07;a.vx=a.vy=0;a.om=0}
      else{const kick=p===1?.45+T*.01:.5;a.vx+=rnd(-kick,kick);a.vy+=rnd(-kick,kick);
        if(p===1){a.vy+=.35;a.vx*=.9;a.vy*=.9;a.om=(a.om+rnd(-.01,.01))*.97}
        else{const s=3.6+(T-100)*.06,v=Math.hypot(a.vx,a.vy)||1;a.vx=a.vx/v*s;a.vy=a.vy/v*s;a.om=Math.max(-.15,Math.min(.15,a.om+rnd(-.03,.03)))}
        a.th+=a.om;a.x+=a.vx;a.y+=a.vy;const e=p===2?1:.4;
        if(a.x<box.x+R){a.x=box.x+R;a.vx=Math.abs(a.vx)*e}if(a.x>box.x+box.w-R){a.x=box.x+box.w-R;a.vx=-Math.abs(a.vx)*e}
        if(a.y<box.y+R){a.y=box.y+R;a.vy=Math.abs(a.vy)*e}if(a.y>box.y+box.h-R){a.y=box.y+box.h-R;a.vy=-Math.abs(a.vy)*e}}}
    if(p>0)for(let i=0;i<N;i++)for(let j=i+1;j<N;j++){const a=parts[i],b=parts[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
      if(d<2*R&&d>0){const o=(2*R-d)/2,ux=dx/d,uy=dy/d;a.x-=ux*o;a.y-=uy*o;b.x+=ux*o;b.y+=uy*o}}
    draw(p);check();raf=requestAnimationFrame(tick)}
  const lerp=(a,b,t)=>a+(b-a)*t;
  function plateColor(){const t=Math.max(0,Math.min(1,(T+20)/150));if(t<.13)return"#7cc4ff";return`rgb(${Math.round(lerp(120,255,t))},${Math.round(lerp(130,90,t))},${Math.round(lerp(150,50,t))})`}
  function draw(p){
    ctx.fillStyle="#fbfcff";ctx.fillRect(0,0,640,400);
    ctx.strokeStyle="#edf1f8";ctx.lineWidth=1;for(let x=0;x<=640;x+=20){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,400);ctx.stroke()}for(let y=0;y<=400;y+=20){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(640,y);ctx.stroke()}
    // big state word
    ctx.save();ctx.direction=lang==="ar"?"rtl":"ltr";ctx.textAlign="center";ctx.font=`800 40px "Baloo Bhaijaan 2", Figtree, sans-serif`;ctx.fillStyle=["#3aa7d8","#3f6fe0","#8a96b0"][p];ctx.fillText(BIG[p],100,190);
    ctx.font=FONT(600,14);ctx.fillStyle="#5d6b88";ctx.fillText(STATE[p].split(":")[0],100,214);ctx.restore();
    // hot plate
    const py=box.y+box.h+12;ctx.fillStyle="#2a3550";ctx.beginPath();ctx.roundRect(box.x-30,py+8,box.w+60,24,8);ctx.fill();
    const g=ctx.createLinearGradient(0,py,0,py+10);g.addColorStop(0,plateColor());g.addColorStop(1,"#3a4664");ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(box.x-20,py,box.w+40,10,5);ctx.fill();
    if(T>40){ctx.save();ctx.globalAlpha=Math.min(.5,(T-40)/150);const gg=ctx.createRadialGradient(box.x+box.w/2,py,5,box.x+box.w/2,py,140);gg.addColorStop(0,"#ff7a3d");gg.addColorStop(1,"rgba(255,122,61,0)");ctx.fillStyle=gg;ctx.fillRect(box.x-60,py-140,box.w+120,150);ctx.restore()}
    ctx.fillStyle="#c9d1de";ctx.beginPath();ctx.arc(box.x+box.w+18,py+20,6,0,7);ctx.fill();
    // beaker
    ctx.save();ctx.fillStyle="rgba(205,225,255,.28)";ctx.strokeStyle="#9fb3d1";ctx.lineWidth=4;ctx.lineJoin="round";
    ctx.beginPath();ctx.moveTo(box.x-12,box.y-18);ctx.lineTo(box.x-4,box.y-10);ctx.lineTo(box.x-4,box.y+box.h-10);ctx.quadraticCurveTo(box.x-4,box.y+box.h+6,box.x+12,box.y+box.h+6);
    ctx.lineTo(box.x+box.w-12,box.y+box.h+6);ctx.quadraticCurveTo(box.x+box.w+4,box.y+box.h+6,box.x+box.w+4,box.y+box.h-10);ctx.lineTo(box.x+box.w+4,box.y-14);ctx.fill();ctx.stroke();
    ctx.strokeStyle="#9fb3d1";ctx.lineWidth=2;ctx.fillStyle="#7d8aa6";ctx.font=FONT(600,11);ctx.textAlign="left";
    for(let k=1;k<=5;k++){const y=box.y+box.h-k*50;ctx.beginPath();ctx.moveTo(box.x+box.w+4,y);ctx.lineTo(box.x+box.w+(k%2?12:20),y);ctx.stroke();if(k%2===0)ctx.fillText(k*50+" ml",box.x+box.w+24,y+4)}
    ctx.fillStyle="rgba(255,255,255,.55)";ctx.beginPath();ctx.roundRect(box.x+6,box.y+10,8,box.h-40,4);ctx.fill();ctx.restore();
    // hydrogen bonds in ice
    if(p===0){ctx.save();ctx.setLineDash([4,4]);ctx.strokeStyle="rgba(76,141,255,.55)";ctx.lineWidth=1.6;
      for(let i=0;i<N;i++){const a=parts[i],c=i%COLS,r=Math.floor(i/COLS);const nb=[];if(c<COLS-1)nb.push(i+1);if(r<ROWS-1){nb.push(i+COLS);if(r%2===0&&c>0)nb.push(i+COLS-1);if(r%2===1&&c<COLS-1)nb.push(i+COLS+1)}
        nb.forEach(j=>{const b=parts[j];ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()})}ctx.restore()}
    // molecules
    const amp=p===0?.5+(T+20)*.05:0;
    for(const a of parts){const x=a.x+rnd(-amp,amp),y=a.y+rnd(-amp,amp),h=0.91;
      for(const s of[-1,1]){const hx=x+Math.cos(a.th+s*h)*11,hy=y+Math.sin(a.th+s*h)*11;const gh=ctx.createRadialGradient(hx-1.5,hy-1.5,1,hx,hy,6);gh.addColorStop(0,"#ffffff");gh.addColorStop(1,"#dfe5ef");
        ctx.fillStyle=gh;ctx.strokeStyle="#aab6cb";ctx.lineWidth=1;ctx.beginPath();ctx.arc(hx,hy,5.6,0,7);ctx.fill();ctx.stroke()}
      const go=ctx.createRadialGradient(x-3,y-3,1,x,y,10);go.addColorStop(0,"#ff8a8f");go.addColorStop(1,"#d93a46");ctx.fillStyle=go;ctx.beginPath();ctx.arc(x,y,9,0,7);ctx.fill()}
    // thermometer
    const tx=560,top=70,bot=310,yT=v=>bot-(v+20)/150*(bot-top);
    ctx.fillStyle="#fff";ctx.strokeStyle="#9fb3d1";ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(tx-10,top-14,20,bot-top+20,10);ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.arc(tx,bot+22,18,0,7);ctx.fill();ctx.stroke();
    ctx.fillStyle="#e5484d";ctx.beginPath();ctx.arc(tx,bot+22,13,0,7);ctx.fill();ctx.fillRect(tx-5,yT(T),10,bot+12-yT(T));
    ctx.strokeStyle="#7d8aa6";ctx.lineWidth=1.5;ctx.font=FONT(700,12);ctx.fillStyle="#13213f";ctx.textAlign="left";
    for(let v=-20;v<=130;v+=10){const y=yT(v);ctx.beginPath();ctx.moveTo(tx+12,y);ctx.lineTo(tx+(v%50===0?22:17),y);ctx.stroke();if(v===0||v===100||v===50)ctx.fillText(v+" °C",tx+26,y+4)}
  }
  label();tick();
  return{step(k){cur=k;doneFor=-1;
    if(k===0){T=-15;sawGas=false;parts.forEach(a=>{a.x=a.hx;a.y=a.hy;a.th=a.hth});slider.value=T;label()}
    if(k===6)sawGas=phase()===2;
    slider.disabled=k<2},
   stop(){cancelAnimationFrame(raf)}};
 }
});

/* ---------- 3. Friction (science) ---------- */
LESSONS.push({id:"friction",subject:"science",year:4,grades:"4–7",
 title:{sv:"Vem stoppade bilen?",en:"Who stopped the car?",ar:"من أوقف السيارة؟"},
 icon:`<svg viewBox="0 0 320 180"><defs><linearGradient id="isk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dff1ff"/><stop offset="1" stop-color="#f7fbff"/></linearGradient></defs><rect width="320" height="180" fill="url(#isk)"/><path d="M0 125Q80 70 160 125T320 120V180H0z" fill="#cfe8d5"/><rect y="128" width="320" height="22" fill="#cfd5df"/><rect y="150" width="320" height="30" fill="#e8ecf3"/><rect x="0" y="158" width="320" height="12" fill="#ffd23f"/><ellipse cx="148" cy="130" rx="44" ry="4" fill="#13213f" opacity=".15"/><path d="M106 118V104q2-6 10-6l14-1q8-15 22-15h10q12 2 17 15 8 2 8 10v11z" fill="#ff7a45"/><path d="M134 98q7-11 17-11h7q10 2 14 11z" fill="#cfe6ff"/><circle cx="124" cy="120" r="11" fill="#1e2433"/><circle cx="124" cy="120" r="6" fill="#c9d1de"/><circle cx="172" cy="120" r="11" fill="#1e2433"/><circle cx="172" cy="120" r="6" fill="#c9d1de"/><path d="M148 136H112" stroke="#e5484d" stroke-width="4"/><path d="M104 136l9-6v12z" fill="#e5484d"/></svg>`,
 steps:[
  {say:{sv:"En kraft är en knuff eller ett drag. Jag knuffar bilen på klinkergolvet. Titta var den stannar.",en:"A force is a push or a pull. I'll push this car on the tiled floor. Watch where it stops.",ar:"القوة دفعٌ أو سحب. سأدفع السيارة على البلاط، راقب أين ستتوقف."}},
  {say:{sv:"Bilen stannade! Ingen höll i den, så vem stoppade den? En kraft som heter friktion, mellan hjulen och marken. Se den röda pilen.",en:"The car stopped! Nobody held it, so who stopped it? A force called friction, between the wheels and the ground. Look at the red arrow.",ar:"توقفت السيارة! لم يمسكها أحد، فمن أوقفها؟ إنها قوة اسمها الاحتكاك، بين العجلات والأرض. انظر إلى السهم الأحمر."}},
  {say:{sv:"Din tur: välj is och tryck på Knuffa!",en:"Your turn: choose ice and press Push!",ar:"دورك: اختر الجليد واضغط «ادفع!»."},task:{sv:"Knuffa bilen på isen",en:"Push the car on ice",ar:"ادفع السيارة على الجليد"}},
  {say:{sv:"På is är friktionen väldigt liten, så bilen glider långt. Därför sandar vi trottoarerna på vintern: friktionen ökar och vi halkar inte.",en:"On ice there is very little friction, so the car slides a long way. That's why we spread grit on icy pavements in winter: it adds friction so we don't slip.",ar:"على الجليد الاحتكاك قليل جدًا، فتنزلق السيارة بعيدًا. لهذا نرشّ الرمل على الأرصفة المتجمّدة في الشتاء، فيزيد الاحتكاك ولا ننزلق."}},
  {say:{sv:"Prova nu mattan, med samma kraft.",en:"Now try the carpet, with the same push.",ar:"الآن جرّب السجاد بنفس القوة."},task:{sv:"Knuffa bilen på mattan",en:"Push the car on the carpet",ar:"ادفع السيارة على السجاد"}},
  {say:{sv:"Mattan är sträv, så den stoppar bilen snabbt. Cykelbromsar fungerar likadant: de gnider mot hjulet och stoppar det. Prova olika krafter och jämför flaggorna på måttbandet.",en:"The carpet is rough, so it stops the car quickly. Bike brakes work the same way: they rub against the wheel and stop it. Try different pushes and compare the flags on the tape measure.",ar:"السجاد خشن، فيوقف السيارة بسرعة. وفرامل الدراجة تعمل بنفس الفكرة: تحتكّ بالعجلة فتوقفها. جرّب قوى مختلفة وقارن الأعلام على شريط القياس."}}
 ],
 checks:[
  {q:{sv:"På vilket underlag stannade bilen snabbast?",en:"On which surface did the car stop fastest?",ar:"على أي سطح توقفت السيارة أسرع؟"},o:{sv:["Mattan","Isen","Klinkergolvet","Lika snabbt överallt"],en:["Carpet","Ice","Tiles","The same everywhere"],ar:["السجاد","الجليد","البلاط","نفس السرعة"]},hint:{sv:"Var hamnade flaggan närmast starten?",en:"Where was the flag closest to the start?",ar:"أين كان العلم أقرب إلى البداية؟"}},
  {q:{sv:"Varför sandar man isiga trottoarer?",en:"Why do we spread grit on icy pavements?",ar:"لماذا نرشّ الرمل على الأرصفة المتجمّدة؟"},o:{sv:["För att öka friktionen","För att minska friktionen","För att värma isen","För att det ser fint ut"],en:["To increase friction","To reduce friction","To warm the ice","Because it looks nice"],ar:["لزيادة الاحتكاك","لتقليل الاحتكاك","لتدفئة الجليد","للزينة"]},hint:{sv:"Sand är sträv, precis som mattan.",en:"Grit is rough, just like the carpet.",ar:"الرمل خشن مثل السجاد."}},
  {q:{sv:"Du knuffar bilen hårdare på samma underlag. Sträckan blir…",en:"You push the car harder on the same surface. The distance…",ar:"دفعت السيارة بقوة أكبر على نفس السطح. المسافة…"},o:{sv:["längre","kortare","lika lång","noll"],en:["gets longer","gets shorter","stays the same","becomes zero"],ar:["تزيد","تقل","تبقى نفسها","تصبح صفرًا"]},hint:{sv:"Prova kraftreglaget igen och jämför flaggorna.",en:"Try the push slider again and compare the flags.",ar:"جرّب مؤشر القوة مرة أخرى وقارن الأعلام."}},
  {q:{sv:"En cykelbroms stoppar cykeln med hjälp av…",en:"A bike brake stops the bike using…",ar:"فرامل الدراجة توقفها باستخدام…"},o:{sv:["friktion","tyngdkraft","magnetism","bara luft"],en:["friction","gravity","magnetism","only air"],ar:["الاحتكاك","الجاذبية","المغناطيس","الهواء فقط"]},hint:{sv:"Bromsen gnider mot hjulet.",en:"The brake rubs against the wheel.",ar:"الفرامل تحتكّ بالعجلة."}}
 ],
 mount(stage,ctrl,api){
  const {ctx}=makeCanvas(stage);
  const SN={sv:{ice:"Is",tiles:"Klinker",carpet:"Matta"},en:{ice:"Ice",tiles:"Tiles",carpet:"Carpet"},ar:{ice:"جليد",tiles:"بلاط",carpet:"سجاد"}}[lang];
  const W_={sv:["Knuff","Friktion","krockade med väggen"],en:["Push","Friction","hit the wall"],ar:["دفع","احتكاك","اصطدمت بالجدار"]}[lang];
  const SURF={ice:{a:.13,flag:"#4cb8f0"},tiles:{a:.3,flag:"#7d8aa6"},carpet:{a:.8,flag:"#b23a48"}};
  const X0=40,W=92,GY=300,PX=50,O=X0+W; // 50 px = 1 m, measured at the car's front bumper
  let surf="tiles",push=6,car={x:X0,v:0,rot:0},phase="idle",pushT=0,marks=[],arrows=false,cur=0,raf,timer;
  // textures
  const tex={};
  (()=>{const mk=(w,h,f)=>{const c=document.createElement("canvas");c.width=w;c.height=h;f(c.getContext("2d"));return ctx.createPattern(c,"repeat")};
    tex.tiles=mk(40,36,g=>{g.fillStyle="#d3d9e3";g.fillRect(0,0,40,36);g.fillStyle="#e4e8ef";g.fillRect(1,1,38,4);g.fillStyle="#a9b2c1";g.fillRect(38,0,2,36);g.fillRect(0,34,40,2)});
    tex.carpet=mk(32,32,g=>{g.fillStyle="#b23a48";g.fillRect(0,0,32,32);for(let i=0;i<60;i++){g.fillStyle=Math.random()<.5?"#9a2e3c":"#c64a58";g.fillRect(Math.random()*32,Math.random()*32,2,2)}});
    tex.ice=mk(120,36,g=>{const gr=g.createLinearGradient(0,0,0,36);gr.addColorStop(0,"#eef8ff");gr.addColorStop(1,"#bfe3f7");g.fillStyle=gr;g.fillRect(0,0,120,36);g.strokeStyle="rgba(255,255,255,.9)";g.lineWidth=2;g.beginPath();g.moveTo(10,28);g.lineTo(30,8);g.moveTo(60,30);g.lineTo(72,18);g.stroke()});
    tex.brick=mk(40,20,g=>{g.fillStyle="#c96a4a";g.fillRect(0,0,40,20);g.fillStyle="#e9d9cf";g.fillRect(0,9,40,2);g.fillRect(0,19,40,1);g.fillRect(19,0,2,9);g.fillRect(0,11,1,8);g.fillRect(39,11,1,8)})})();
  const clouds=[[120,70,1],[330,50,.8],[470,90,1.1]];
  ctrl.innerHTML=`<div class="seg" id="surf">${["ice","tiles","carpet"].map(k=>`<button data-s="${k}" aria-pressed="${k===surf}">${SN[k]}</button>`).join("")}</div>
   <label for="pw">${L({sv:"Kraft",en:"Push strength",ar:"قوة الدفع"})}</label><input type="range" id="pw" min="1" max="10" value="6"><button class="btn" id="go" style="padding:5px 18px">${L({sv:"Knuffa!",en:"Push!",ar:"ادفع!"})}</button><span id="last" class="big"></span>`;
  const segs=[...ctrl.querySelectorAll("#surf button")],pw=$("#pw",ctrl),go=$("#go",ctrl);
  segs.forEach(b=>b.onclick=()=>{if(phase!=="idle")return;surf=b.dataset.s;segs.forEach(x=>x.setAttribute("aria-pressed",x===b))});
  pw.oninput=()=>push=+pw.value;go.onclick=()=>launch();
  const setLocked=l=>{segs.forEach(b=>b.disabled=l);pw.disabled=l;go.disabled=l};
  function launch(){if(phase!=="idle")return;car={x:X0,v:0,rot:0};phase="push";pushT=0}
  function tick(){
    if(phase==="push"){if(++pushT>26){phase="move";car.v=3.5+push*.75}}
    else if(phase==="move"){car.x+=car.v;car.rot+=car.v/12;car.v-=SURF[surf].a;let bump=false;
      if(car.x+W>600){car.x=600-W;car.v=0;bump=true}
      if(car.v<=0){phase="idle";const d=((car.x-X0)/PX).toFixed(1);marks.push({x:car.x+W,s:surf,d});marks=marks.slice(-6);
        $("#last",ctrl).textContent=`${SN[surf]}: ${d} m${bump?" ("+W_[2]+")":""}`;
        if(cur===2&&surf==="ice")api.done();if(cur===4&&surf==="carpet")api.done()}}
    draw();raf=requestAnimationFrame(tick)}
  function arrow(x1,x2,y,col,label){const dir=Math.sign(x2-x1);ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=6;ctx.lineCap="round";
    ctx.beginPath();ctx.moveTo(x1,y);ctx.lineTo(x2-dir*10,y);ctx.stroke();ctx.beginPath();ctx.moveTo(x2,y);ctx.lineTo(x2-dir*14,y-9);ctx.lineTo(x2-dir*14,y+9);ctx.closePath();ctx.fill();
    ctx.font=FONT(700,13);ctx.textAlign="center";ctx.direction=lang==="ar"?"rtl":"ltr";ctx.lineWidth=4;ctx.strokeStyle="rgba(255,255,255,.9)";ctx.strokeText(label,(x1+x2)/2,y-12);ctx.fillText(label,(x1+x2)/2,y-12)}
  function drawCar(x,rot){const y=GY;
    ctx.fillStyle="rgba(19,33,63,.18)";ctx.beginPath();ctx.ellipse(x+W/2,y+1,W/2+2,4,0,0,7);ctx.fill();
    const g=ctx.createLinearGradient(0,y-58,0,y-12);g.addColorStop(0,"#ff8f5e");g.addColorStop(1,"#e0582a");ctx.fillStyle=g;
    ctx.beginPath();ctx.moveTo(x+4,y-14);ctx.lineTo(x+4,y-30);ctx.quadraticCurveTo(x+6,y-37,x+16,y-38);ctx.lineTo(x+30,y-39);ctx.quadraticCurveTo(x+42,y-58,x+56,y-58);ctx.lineTo(x+64,y-58);
    ctx.quadraticCurveTo(x+78,y-56,x+84,y-39);ctx.quadraticCurveTo(x+92,y-37,x+92,y-26);ctx.lineTo(x+92,y-14);ctx.closePath();ctx.fill();
    ctx.fillStyle="#cfe6ff";ctx.beginPath();ctx.moveTo(x+36,y-40);ctx.quadraticCurveTo(x+45,y-53,x+56,y-53);ctx.lineTo(x+58,y-53);ctx.lineTo(x+58,y-40);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(x+62,y-53);ctx.lineTo(x+64,y-53);ctx.quadraticCurveTo(x+74,y-51,x+79,y-40);ctx.lineTo(x+62,y-40);ctx.closePath();ctx.fill();
    ctx.strokeStyle="rgba(19,33,63,.25)";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x+60,y-38);ctx.lineTo(x+60,y-16);ctx.stroke();
    ctx.fillStyle="#13213f";ctx.fillRect(x+66,y-33,7,2.5);ctx.fillStyle="#ffe08a";ctx.beginPath();ctx.roundRect(x+86,y-32,6,6,2);ctx.fill();ctx.fillStyle="#e5484d";ctx.fillRect(x+4,y-31,4,6);
    ctx.fillStyle="#2a3550";ctx.beginPath();ctx.roundRect(x+2,y-17,90,5,2);ctx.fill();
    [x+22,x+72].forEach(wx=>{ctx.save();ctx.translate(wx,y-11);ctx.fillStyle="#1e2433";ctx.beginPath();ctx.arc(0,0,11.5,0,7);ctx.fill();ctx.fillStyle="#c9d1de";ctx.beginPath();ctx.arc(0,0,6.5,0,7);ctx.fill();
      ctx.rotate(rot);ctx.strokeStyle="#7d8aa6";ctx.lineWidth=1.8;for(let i=0;i<5;i++){ctx.rotate(Math.PI*2/5);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,6.5);ctx.stroke()}ctx.fillStyle="#5d6b88";ctx.beginPath();ctx.arc(0,0,2,0,7);ctx.fill();ctx.restore()})}
  function draw(){
    const sky=ctx.createLinearGradient(0,0,0,GY);sky.addColorStop(0,"#d6ecff");sky.addColorStop(1,"#f6fbff");ctx.fillStyle=sky;ctx.fillRect(0,0,640,GY);
    ctx.fillStyle="rgba(255,201,60,.35)";ctx.beginPath();ctx.arc(70,60,38,0,7);ctx.fill();ctx.fillStyle="#ffc93c";ctx.beginPath();ctx.arc(70,60,24,0,7);ctx.fill();
    ctx.fillStyle="#fff";clouds.forEach(([x,y,s])=>{ctx.beginPath();ctx.ellipse(x,y,34*s,12*s,0,0,7);ctx.ellipse(x-18*s,y+2,20*s,10*s,0,0,7);ctx.ellipse(x+12*s,y-8*s,20*s,14*s,0,0,7);ctx.fill()});
    ctx.fillStyle="#cfe8d5";ctx.beginPath();ctx.moveTo(0,GY);ctx.quadraticCurveTo(140,170,300,GY);ctx.fill();ctx.fillStyle="#b9dcc3";ctx.beginPath();ctx.moveTo(220,GY);ctx.quadraticCurveTo(420,190,640,GY);ctx.fill();
    [[160,250],[190,262],[430,246]].forEach(([x,y])=>{ctx.fillStyle="#8a6a4a";ctx.fillRect(x-2,y,4,GY-y);ctx.fillStyle="#7fbf8e";ctx.beginPath();ctx.arc(x,y,13,0,7);ctx.fill()});
    ctx.fillStyle=tex[surf];ctx.fillRect(0,GY,640,36);ctx.fillStyle="rgba(19,33,63,.25)";ctx.fillRect(0,GY,640,2);
    ctx.fillStyle="#eef1f6";ctx.fillRect(0,GY+36,640,64);
    ctx.fillStyle=tex.brick;ctx.fillRect(600,GY-110,40,146);ctx.fillStyle="rgba(19,33,63,.2)";ctx.fillRect(600,GY-110,2,146);
    // tape measure
    const RY=356;ctx.fillStyle="#5d6b88";ctx.beginPath();ctx.roundRect(O-30,RY-6,30,32,8);ctx.fill();ctx.fillStyle="#ffd23f";ctx.fillRect(O,RY,600-O,20);ctx.strokeStyle="#c9a100";ctx.lineWidth=1;ctx.strokeRect(O,RY,600-O,20);
    ctx.fillStyle="#13213f";ctx.font=FONT(700,11);ctx.textAlign="center";
    for(let k=0;O+k*PX/2<=600;k++){const x=O+k*PX/2;ctx.fillRect(x-.75,RY,1.5,k%2?6:11);if(k%2===0)ctx.fillText(k/2,x,RY+19)}
    ctx.fillText("m",612,RY+15);
    marks.forEach(m=>{ctx.fillStyle="#13213f";ctx.fillRect(m.x-1,RY-34,2,34);ctx.fillStyle=SURF[m.s].flag;ctx.beginPath();ctx.moveTo(m.x+1,RY-34);ctx.lineTo(m.x+18,RY-28);ctx.lineTo(m.x+1,RY-22);ctx.fill()});
    if(phase==="push"){const len=26+push*7,x=car.x-6;arrow(x-len,x,GY-28,"#ff9f1c",W_[0])}
    drawCar(car.x,car.rot);
    if(arrows&&phase==="move"){const len=18+SURF[surf].a*60,cx=car.x+W/2;arrow(cx,cx-len,GY+18,"#e5484d",W_[1])}
  }
  tick();
  return{step(k){cur=k;clearTimeout(timer);arrows=k>=1;
    if(k<=1){setLocked(true);surf="tiles";push=6;pw.value=6;segs.forEach(x=>x.setAttribute("aria-pressed",x.dataset.s==="tiles"));
      if(k===0)marks=[];phase="idle";car={x:X0,v:0,rot:0};timer=setTimeout(launch,REDUCED?0:900)}
    else setLocked(false)},
   stop(){cancelAnimationFrame(raf);clearTimeout(timer)}};
 }
});

/* ---------- 4. Day and night (science) — a real globe drawn with d3-geo ---------- */
LESSONS.push({id:"daynight",subject:"science",year:4,grades:"4–6",
 title:{sv:"Var kommer natten ifrån?",en:"Where does night come from?",ar:"من أين يأتي الليل؟"},
 icon:`<svg viewBox="0 0 320 180"><defs><radialGradient id="isp"><stop offset="0" stop-color="#16244a"/><stop offset="1" stop-color="#070b1c"/></radialGradient><radialGradient id="ioc" cx="35%" cy="35%"><stop offset="0" stop-color="#5aa5ff"/><stop offset="1" stop-color="#1b3f99"/></radialGradient></defs><rect width="320" height="180" fill="url(#isp)"/><circle cx="56" cy="90" r="40" fill="#ffc93c" opacity=".25"/><circle cx="56" cy="90" r="26" fill="#ffc93c"/><circle cx="210" cy="90" r="62" fill="url(#ioc)"/><path d="M180 50q20-10 36 2t10 30q-10 10-26 4t-20-36zM214 112q14-4 22 8t-4 22q-14-2-18-30z" fill="#5cc27a"/><path d="M222 29a62 62 0 0 1 0 122a80 80 0 0 0 0-122z" fill="#04081e" opacity=".6"/><circle cx="198" cy="58" r="5" fill="#ffc93c" stroke="#fff" stroke-width="2"/></svg>`,
 steps:[
  {say:{sv:"Här är solen och här är vår jord. Titta: solen lyser bara upp halva jorden. Den andra halvan är i mörker.",en:"Here is the Sun and here is our Earth. Look: the Sun lights up only half of the Earth. The other half is in darkness.",ar:"هذه الشمس، وهذه أرضنا. انظر: الشمس تضيء نصف الأرض فقط، والنصف الآخر في الظلام."}},
  {say:{sv:"Men jorden står inte stilla. Den snurrar runt sin egen axel hela tiden. Titta!",en:"But the Earth doesn't stand still. It spins around its own axis all the time. Watch!",ar:"لكن الأرض لا تقف ساكنة. إنها تدور حول نفسها طوال الوقت. شاهد!"}},
  {say:{sv:"Den gula pricken är du, i Stockholm. När du är på den ljusa sidan är det dag. Stoppa jorden när det har blivit natt hos dig.",en:"The yellow dot is you, in Stockholm. When you're on the bright side, it's daytime. Stop the Earth when it's night where you are.",ar:"النقطة الصفراء هي أنت في ستوكهولم. عندما تكون في الجهة المضيئة يكون عندك نهار. أوقف الأرض عندما يصبح عندك ليل."},task:{sv:"Pausa när det är natt i Stockholm",en:"Pause when it's night in Stockholm",ar:"أوقفها عندما يحلّ الليل في ستوكهولم"}},
  {say:{sv:"Bra! Jorden behöver 24 timmar för att snurra ett helt varv. Det är ett dygn. Starta igen och titta på klockan.",en:"Well done! The Earth needs 24 hours to spin all the way round. That's one day. Start it again and watch the clock.",ar:"أحسنت! الأرض تحتاج 24 ساعة لتدور دورة كاملة، وهذا هو اليوم. شغّلها من جديد وراقب الساعة."}},
  {say:{sv:"Titta på den rosa pricken i Sydney i Australien. När det är dag hos dig är det kväll eller natt där. Därför har olika länder olika tid!",en:"Look at the pink dot in Sydney, Australia. When it's daytime for you, it's evening or night there. That's why different countries have different times!",ar:"انظر إلى النقطة الوردية في سيدني بأستراليا. عندما يكون عندك نهار، يكون عندهم مساء أو ليل. لهذا يختلف الوقت بين البلدان!"}}
 ],
 checks:[
  {q:{sv:"Varför blir det dag och natt?",en:"Why do we have day and night?",ar:"لماذا يحدث الليل والنهار؟"},o:{sv:["Jorden snurrar runt sin egen axel","Solen släcks på natten","Månen täcker solen","Molnen skymmer solen"],en:["The Earth spins around its axis","The Sun switches off at night","The Moon covers the Sun","Clouds block the Sun"],ar:["لأن الأرض تدور حول نفسها","لأن الشمس تنطفئ ليلًا","لأن القمر يغطي الشمس","بسبب الغيوم"]},hint:{sv:"Vad gjorde jorden i scenen?",en:"What was the Earth doing in the scene?",ar:"ماذا كانت تفعل الأرض في المشهد؟"}},
  {q:{sv:"Hur många timmar tar det för jorden att snurra ett varv?",en:"How many hours does the Earth take to spin round once?",ar:"كم ساعة تحتاج الأرض لتدور حول نفسها مرة؟"},o:["24","12","365","7"],hint:{sv:"Titta på klockan under ett helt varv.",en:"Watch the clock during a full turn.",ar:"راقب الساعة خلال دورة كاملة."}},
  {q:{sv:"Det är lunch i Stockholm. Vilken tid på dygnet är det ungefär i Sydney?",en:"It's lunchtime in Stockholm. What time of day is it roughly in Sydney?",ar:"الوقت ظهرًا في ستوكهولم. ما الوقت تقريبًا في سيدني؟"},o:{sv:["Kväll eller natt","Också lunch","Tidig morgon","Det finns ingen tid där"],en:["Evening or night","Lunchtime too","Early morning","There is no time there"],ar:["مساء أو ليل","ظهر أيضًا","الصباح الباكر","لا يوجد وقت هناك"]},hint:{sv:"Kom ihåg den rosa pricken.",en:"Remember the pink dot.",ar:"تذكّر النقطة الوردية."}},
  {q:{sv:"Tänk att jorden stod helt stilla i 24 timmar. Vad skulle hända?",en:"Imagine the Earth stood completely still for 24 hours. What would happen?",ar:"تخيّل أن الأرض وقفت ساكنة تمامًا 24 ساعة. ماذا يحدث؟"},o:{sv:["Ena halvan skulle ha dag hela tiden och andra natt","Det skulle bli natt överallt","Ingenting skulle ändras","Solen skulle slockna"],en:["One half would always have day, the other always night","It would be night everywhere","Nothing would change","The Sun would go out"],ar:["يبقى نصفها نهارًا دائمًا ونصفها ليلًا","يصبح كل مكان ليلًا","لا شيء يتغيّر","تنطفئ الشمس"]},hint:{sv:"Tryck på paus och titta på jordens två halvor.",en:"Press pause and look at the two halves of the Earth.",ar:"اضغط إيقاف وانظر إلى نصفي الأرض."}}
 ],
 mount(stage,ctrl,api){
  if(!window.d3||!LAND){stage.innerHTML=`<div class="msg">${L({sv:"Jordgloben kunde inte laddas. Kontrollera internetanslutningen och ladda om sidan.",en:"The globe couldn't load. Check your internet connection and reload the page.",ar:"تعذّر تحميل الكرة الأرضية. تحقّق من الاتصال بالإنترنت وأعد تحميل الصفحة."})}</div>`;
    setTimeout(()=>api.done(),0);return{step(){api.done()},stop(){}}}
  const {ctx}=makeCanvas(stage);
  const CX=430,CY=200,RAD=150,TILT=15,SUN_OFF=70;
  const proj=d3.geoOrthographic().scale(RAD).translate([CX,CY]).clipAngle(90),path=d3.geoPath(proj,ctx),grat=d3.geoGraticule10(),sphere={type:"Sphere"};
  const STO=[18.07,59.33],SYD=[151.21,-33.87];
  const LB={sv:{you:"Du",syd:"Sydney",play:"▶ Starta",pause:"⏸ Pausa",clock:"Klockan i Stockholm:",day:"☀ Dag",night:"☾ Natt"},en:{you:"You",syd:"Sydney",play:"▶ Play",pause:"⏸ Pause",clock:"Time in Stockholm:",day:"☀ Day",night:"☾ Night"},ar:{you:"أنت",syd:"سيدني",play:"▶ شغّل",pause:"⏸ أوقف",clock:"الساعة في ستوكهولم:",day:"☀ نهار",night:"☾ ليل"}}[lang];
  const stars=Array.from({length:90},()=>[rnd(0,640),rnd(0,400),rnd(.4,1.6),rnd(.3,.9)]);
  let lon0=STO[0]+SUN_OFF,playing=false,cur=0,raf,last=0,showSyd=false,doneFor=-1;
  ctrl.innerHTML=`<button class="btn" id="pp" style="padding:5px 18px"></button><span>${LB.clock}</span><span class="big" id="clk" style="direction:ltr">12:00</span><span class="pill" id="dn"></span>`;
  const pp=$("#pp",ctrl);pp.onclick=()=>{playing=!playing;sync();check()};
  const sync=()=>pp.textContent=playing?LB.pause:LB.play;
  const lonS=()=>lon0-SUN_OFF;
  const timeAt=lon=>mod(12+(lon-lonS())/15,24);
  const isDay=pt=>d3.geoDistance(pt,[lonS(),0])<Math.PI/2;
  const visible=pt=>d3.geoDistance(pt,[lon0,TILT])<Math.PI/2-.08;
  function check(){if(cur===2&&!playing&&!isDay(STO)&&doneFor!==2){doneFor=2;api.done()}}
  function marker(pt,col,txt){if(!visible(pt))return;const [x,y]=proj(pt);
    const gl=ctx.createRadialGradient(x,y,2,x,y,18);gl.addColorStop(0,col);gl.addColorStop(1,"rgba(0,0,0,0)");ctx.fillStyle=gl;ctx.globalAlpha=.6;ctx.beginPath();ctx.arc(x,y,18,0,7);ctx.fill();ctx.globalAlpha=1;
    ctx.fillStyle=col;ctx.strokeStyle="#fff";ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(x,y,6.5,0,7);ctx.fill();ctx.stroke();
    ctx.font=FONT(700,14);ctx.textAlign="center";ctx.direction=lang==="ar"?"rtl":"ltr";ctx.lineWidth=4;ctx.strokeStyle="rgba(5,10,30,.85)";ctx.strokeText(txt,x,y-14);ctx.fillStyle="#fff";ctx.fillText(txt,x,y-14)}
  function draw(){
    const bg=ctx.createRadialGradient(CX,CY,50,CX,CY,520);bg.addColorStop(0,"#13224a");bg.addColorStop(1,"#050915");ctx.fillStyle=bg;ctx.fillRect(0,0,640,400);
    stars.forEach(([x,y,r,a])=>{ctx.globalAlpha=a;ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()});ctx.globalAlpha=1;
    // sunlight beam and sun
    const beam=ctx.createLinearGradient(70,0,CX,0);beam.addColorStop(0,"rgba(255,201,60,.22)");beam.addColorStop(1,"rgba(255,201,60,0)");ctx.fillStyle=beam;
    ctx.beginPath();ctx.moveTo(70,150);ctx.lineTo(CX-20,CY-RAD);ctx.lineTo(CX-20,CY+RAD);ctx.lineTo(70,250);ctx.fill();
    const glow=ctx.createRadialGradient(60,200,20,60,200,150);glow.addColorStop(0,"rgba(255,214,90,.9)");glow.addColorStop(.35,"rgba(255,180,60,.35)");glow.addColorStop(1,"rgba(255,160,40,0)");ctx.fillStyle=glow;ctx.beginPath();ctx.arc(60,200,150,0,7);ctx.fill();
    const core=ctx.createRadialGradient(50,190,4,60,200,52);core.addColorStop(0,"#fffbe0");core.addColorStop(.6,"#ffd24a");core.addColorStop(1,"#ffa51f");ctx.fillStyle=core;ctx.beginPath();ctx.arc(60,200,52,0,7);ctx.fill();
    // globe
    proj.rotate([-lon0,-TILT]);
    const atm=ctx.createRadialGradient(CX,CY,RAD-4,CX,CY,RAD+22);atm.addColorStop(0,"rgba(120,180,255,.45)");atm.addColorStop(1,"rgba(120,180,255,0)");ctx.fillStyle=atm;ctx.beginPath();ctx.arc(CX,CY,RAD+22,0,7);ctx.fill();
    const oc=ctx.createRadialGradient(CX-60,CY-50,10,CX,CY,RAD);oc.addColorStop(0,"#5aa5ff");oc.addColorStop(1,"#1b3f99");ctx.fillStyle=oc;ctx.beginPath();path(sphere);ctx.fill();
    ctx.beginPath();path(grat);ctx.strokeStyle="rgba(255,255,255,.12)";ctx.lineWidth=.7;ctx.stroke();
    ctx.beginPath();path(LAND);ctx.fillStyle="#5cc27a";ctx.fill();ctx.strokeStyle="#3e9a5b";ctx.lineWidth=.6;ctx.stroke();
    const nc=[lonS()+180,0];
    ctx.beginPath();path(d3.geoCircle().center(nc).radius(96)());ctx.fillStyle="rgba(4,8,30,.18)";ctx.fill();
    ctx.beginPath();path(d3.geoCircle().center(nc).radius(90)());ctx.fillStyle="rgba(4,8,30,.62)";ctx.fill();
    ctx.save();ctx.beginPath();path(sphere);ctx.clip();const sh=ctx.createRadialGradient(CX-90,CY-40,10,CX-90,CY-40,170);sh.addColorStop(0,"rgba(255,255,255,.22)");sh.addColorStop(1,"rgba(255,255,255,0)");ctx.fillStyle=sh;ctx.fillRect(CX-RAD,CY-RAD,RAD*2,RAD*2);ctx.restore();
    marker(STO,"#ffc93c",LB.you);if(showSyd)marker(SYD,"#ff6b9a",LB.syd);
    const hr=timeAt(STO[0]),H=Math.floor(hr),M=Math.floor((hr-H)*60/15)*15;
    $("#clk",ctrl).textContent=`${String(H).padStart(2,"0")}:${String(M).padStart(2,"0")}`;
    const day=isDay(STO),dn=$("#dn",ctrl);dn.textContent=day?LB.day:LB.night;dn.style.background=day?"#ffe08a":"#c9d3f0";
  }
  function tick(t){const dt=last?Math.min(50,t-last):16;last=t;if(playing)lon0-=dt*360/10000;draw();raf=requestAnimationFrame(tick)}
  raf=requestAnimationFrame(tick);
  return{step(k){cur=k;doneFor=-1;
    if(k===0){lon0=STO[0]+SUN_OFF;playing=false;showSyd=false;pp.disabled=true}
    if(k===1){playing=true;pp.disabled=true}
    if(k===2){playing=true;pp.disabled=false}
    if(k===3){pp.disabled=false;playing=true}
    if(k===4){showSyd=true;pp.disabled=false;playing=false;lon0=STO[0]+SUN_OFF}
    sync()},
   stop(){cancelAnimationFrame(raf)}};
 }
});

/* course order for year 4 */
/* Year 5 lessons register their simpler explanations and hints here */
const HELPX={},HINTSX={};

/* ===== m5a.js ===== */
/* =====================================================================
   YEAR 5 (m5a): numbers up to a million, negative numbers,
   column multiplication and short division
   ===================================================================== */
{
const ng=n=>n<0?"−"+(-n):String(n);                 /* real minus sign */
const ISO=s=>"⁦"+s+"⁩";                    /* keeps "−4 °C" in order inside Arabic sentences */
const dg=n=>ng(n)+" °C";
const dgL=n=>lang==="ar"?ISO(dg(n)):dg(n);           /* temperature inside a sentence on the board */
const mark=(a,m)=>Object.assign(a,{m});
const upTo=m=>g=>{const k=g.sol.findIndex(a=>a.m===m);return k<0?g.sol.slice():g.sol.slice(0,k)};
const txe=(s,x,y,size,c,anc)=>Object.assign(A.tx(s,x,y,size,c,anc),{dur:170});
const ell=(cx,cy,rx,ry)=>{let d="";for(let i=0;i<=72;i++){const t=i/72*Math.PI*2,k=1+jit(i,cx)*.012;d+=(i?"L":"M")+f1(cx+Math.cos(t)*rx*k)+","+f1(cy+Math.sin(t)*ry*k)}return d};
const head=(x,y,r=20)=>R.circ(x,y,r)+`M${f1(x-8)},${f1(y-5)}l.1,0M${f1(x+8)},${f1(y-5)}l.1,0`+`M${f1(x-9)},${f1(y+6)}Q${f1(x)},${f1(y+14)} ${f1(x+9)},${f1(y+6)}`;
const coinsP=(pts,r)=>pts.map(([x,y])=>R.circ(x,y,r)).join("");
const REST2=t3("rest","remainder","الباقي");
const ICO=(body)=>`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#fff"/>${body}</svg>`;
const CV=`font-family="Caveat,cursive" font-weight="700" text-anchor="middle"`;

/* ---------------------------------------------------------------
   1. big5: numbers up to a million
   --------------------------------------------------------------- */
const BX=[115,220,325,475,580,685],BC=["o","g","b","o","g","b"];
const BHD={sv:[["hundra-","tusental"],["tio-","tusental"],["","tusental"],["","hundratal"],["","tiotal"],["","ental"]],
 en:[["hundred","thousands"],["ten","thousands"],["","thousands"],["","hundreds"],["","tens"],["","ones"]],
 ar:[["مئات","الآلاف"],["عشرات","الآلاف"],["","آلاف"],["","مئات"],["","عشرات"],["","آحاد"]]};
const BNM={sv:["hundratusental","tiotusental","tusental","hundratal","tiotal","ental"],en:["hundred thousands","ten thousands","thousands","hundreds","tens","ones"],ar:["مئات الآلاف","عشرات الآلاف","آلاف","مئات","عشرات","آحاد"]};
const bHead=(y0=30,h=300)=>{const H=L(BHD),o=[];BX.forEach((x,i)=>{o.push(A.band(x-50,y0,100,h,BC[i]));if(H[i][0])o.push(txe(H[i][0],x,y0+30,24,BC[i]));o.push(txe(H[i][1],x,y0+58,24,BC[i]))});
 o.push(A.p(R.line(60,y0+72,740,y0+72,.5),"k",3));return o};
const bDig=(n,y,size=78,c="k")=>[...String(n).padStart(6," ")].map((d,i)=>d===" "?null:A.tx(d,BX[i],y,size,c)).filter(Boolean);
const bCmp=(a,b)=>{const o=[...bHead(30,330)],sa=String(a).padStart(6," "),sb=String(b).padStart(6," ");
 o.push(...bDig(a,195,72),...bDig(b,285,72));let p=0;while(sa[p]===sb[p])p++;
 for(let i=0;i<p;i++)if(sa[i]!==" ")o.push(A.tx("=",BX[i],345,40,"g"));
 const big=Math.max(a,b),small=Math.min(a,b),da=+sa[p],db=+sb[p];
 o.push(mark(A.loop(BX[p],218,44,98,"r"),"ans"),A.tx(`${da} ${da>db?">":"<"} ${db}`,BX[p],350,34,"r"));
 o.push(A.hl(190,398,420,64),A.tx(`${fmt(big)} > ${fmt(small)}`,400,446,52,"g"));return o};
/* number line for rounding n to the nearest `to` */
const rLine=(n,to,Y,cap,capY,resY,resSize=38)=>{const lo=Math.floor(n/to)*to,hi=lo+to,up=n-lo>=to/2,r=up?hi:lo,x=100+600*(n-lo)/to,o=[];
 let d=R.line(88,Y,712,Y,.4);for(let i=0;i<=10;i++){const xx=100+60*i,big=i%5===0;d+=R.line(xx,Y-(big?17:9),xx,Y+(big?17:9),.2)}
 if(cap)o.push(A.tx(cap,400,capY,30,"b"));
 o.push(A.p(d,"k",3.5),qt(fmt(lo),100,Y-30,28),qt(fmt(hi),700,Y-30,28));
 o.push(A.tx(fmt(n),x,Y-78,34,"r"),A.arrow(x,Y-68,x,Y-22,"r"),A.p(dots([[x,Y]]),"r",18));
 const tx=up?700:100,dist=up?hi-n:n-lo,bend=Math.min(45,Math.abs(tx-x)*.3)*(up?1:-1);
 o.push(mark(A.arrow(x,Y+16,tx,Y+16,"g",bend),"ans"),qt(fmt(dist),(x+tx)/2,Y+16+Math.abs(bend)/2+34,26,"g"));
 o.push(A.tx(`${fmt(n)} ≈ ${fmt(r)}`,400,resY,resSize,"g"));return o};
const rNote=(n,to)=>{const d=Math.floor(n/(to/10))%10,up=d>=5;
 return A.tx(L(to===1000?t3(`hundratalssiffran är ${d}, alltså ${up?"uppåt":"nedåt"}`,`the hundreds digit is ${d}, so round ${up?"up":"down"}`,`رقم المئات ${d}، إذن نقرّب ${up?"للأعلى":"للأسفل"}`)
  :t3(`tusentalssiffran är ${d}, alltså ${up?"uppåt":"nedåt"}`,`the thousands digit is ${d}, so round ${up?"up":"down"}`,`رقم الآلاف ${d}، إذن نقرّب ${up?"للأعلى":"للأسفل"}`)),400,368,30,up?"r":"b")};
const BIG={steps:[
 {say:t3("På en konsert på en stor arena var det 58 426 personer. Vi läser talet i två grupper: femtioåttatusen fyrahundratjugosex.","At a concert in a big arena there were 58,426 people. We read the number in two groups: fifty-eight thousand, four hundred and twenty-six.","حضر حفلًا موسيقيًا في ملعب كبير 58426 شخصًا. نقرأ العدد على مجموعتين: ثمانية وخمسون ألفًا وأربعمئة وستة وعشرون."),
  draw:()=>{const ring=[];for(const [rx,ry,n] of [[150,92,34],[128,78,28]])for(let i=0;i<n;i++){const t=i/n*Math.PI*2+rx;ring.push([200+Math.cos(t)*rx,215+Math.sin(t)*ry])}
   return[A.wipe(),A.p(ell(200,215,172,108),"k",4),A.p(R.rect(130,180,140,70,.3)+R.line(200,180,200,250,.2)+R.circ(200,215,16),"g",3.5),
    A.p(dots(ring.filter((_,i)=>i%3===0)),"r",12),A.p(dots(ring.filter((_,i)=>i%3===1)),"b",12),A.p(dots(ring.filter((_,i)=>i%3===2)),"o",12),
    A.tx(lang==="en"?"58,":"58",540,240,96,"b","end"),A.tx("426",600,240,96,"r","start"),
    A.loop(497,208,64,58,"b"),A.loop(672,208,86,58,"r"),
    A.tx(L(t3("58 tusen","58 thousand","58 ألفًا")),497,320,34,"b"),A.tx("426",672,320,34,"r"),
    A.tx(L(t3("femtioåttatusen fyrahundratjugosex","fifty-eight thousand, four hundred and twenty-six","ثمانية وخمسون ألفًا وأربعمئة وستة وعشرون")),400,440,32)]}},
 {say:t3("En stad har 247 365 invånare. Platsen bestämmer värdet: tvåan är värd 200 000, fyran 40 000 och sjuan 7 000.","A city has 247,365 inhabitants. The place decides the value: the 2 is worth 200,000, the 4 is worth 40,000 and the 7 is worth 7,000.","في مدينة 247365 نسمة. المنزلة تحدد القيمة: الرقم 2 قيمته 200000، والرقم 4 قيمته 40000، والرقم 7 قيمته 7000."),
  draw:()=>{const v=[200000,40000,7000,300,60,5];return[A.wipe(),...bHead(30,300),...bDig(247365,190),
   ...v.flatMap((x,i)=>[A.arrow(BX[i],208,BX[i],248,BC[i]),qt(fmt(x),BX[i],290,26,BC[i])]),
   A.tx(v.map(fmt).join(" + "),400,385,34),A.hl(250,410,300,64),A.tx(`= ${fmt(247365)}`,400,458,52,"g")]}},
 {say:t3("Varje plats är värd tio gånger mer än platsen till höger. Tio hundratusental blir en miljon: 1 000 000. Stockholm har nästan en miljon invånare.","Each place is worth ten times more than the place to its right. Ten hundred thousands make one million: 1,000,000. Stockholm has almost one million inhabitants.","كل منزلة قيمتها عشرة أضعاف المنزلة التي على يمينها. عشر مئات من الآلاف تساوي مليونًا: 1000000. يسكن ستوكهولم ما يقارب مليون نسمة."),
  draw:()=>{const o=[A.wipe()],Yk=k=>462-k*63;
   for(let k=0;k<7;k++)o.push(A.tx(fmt(10**k),330,Yk(k),k===6?46:38,k===6?"g":"k","end"));
   for(let k=0;k<6;k++)o.push(A.arrow(352,Yk(k)-12,352,Yk(k+1)-6,"b",-22),qt(`${MUL()} 10`,410,Yk(k)-22,26,"b"));
   const bl=[[520,300,40,120],[562,250,46,170],[610,330,38,90],[650,210,40,210],[692,280,44,140],[738,320,30,100]];
   o.push(A.tx(L(t3("en miljon","one million","مليون")),620,92,46,"g"),A.arrow(530,80,470,80,"g"));
   o.push(A.p(bl.map(([x,y,w,h])=>R.rect(x,y,w,h,.3)).join("")+R.line(505,420,780,420,.3),"k",3.5),
    A.p(dots(bl.flatMap(([x,y,w,h])=>[[x+w*.3,y+22],[x+w*.7,y+22],[x+w*.3,y+52],[x+w*.7,y+52]])),"o",9),
    A.tx(L(t3("Stockholm","Stockholm","ستوكهولم")),640,170,34,"b"),A.tx(L(t3("≈ 1 000 000 invånare","≈ 1,000,000 inhabitants","≈ 1000000 نسمة")),640,465,28,"b"));return o}},
 {say:t3("Vilken konsert hade flest besökare, 48 276 eller 48 627? Vi jämför från vänster. Första olika siffran är hundratalet: 6 > 2, så 48 627 är störst.","Which concert had more visitors, 48,276 or 48,627? We compare from the left. The first different digit is in the hundreds: 6 > 2, so 48,627 is bigger.","أي الحفلين حضره عدد أكبر: 48276 أم 48627؟ نقارن من اليسار. أول رقم مختلف في منزلة المئات: 6 > 2، إذن 48627 هو الأكبر."),
  draw:()=>[A.wipe(),...bCmp(48276,48627)]},
 {say:t3("Ungefär hur många bor i staden? Till närmaste tusental: hundratalssiffran är 3, så vi avrundar nedåt till 247 000.","About how many people live in the city? To the nearest thousand: the hundreds digit is 3, so we round down to 247,000.","كم عدد سكان المدينة تقريبًا؟ لأقرب ألف: رقم المئات 3، لذلك نقرّب للأسفل إلى 247000."),
  draw:()=>[A.wipe(),A.tx(L(t3("Avrunda till närmaste tusental","Round to the nearest thousand","التقريب لأقرب ألف")),400,60,38,"b"),...rLine(247365,1000,250,null,0,0).slice(0,-1),rNote(247365,1000),A.hl(170,392,460,70),A.tx(`${fmt(247365)} ≈ ${fmt(247000)}`,400,444,52,"g")]},
 {say:t3("Till närmaste tiotusental: tusentalssiffran är 7, så vi avrundar uppåt till 250 000. Staden har ungefär 250 000 invånare.","To the nearest ten thousand: the thousands digit is 7, so we round up to 250,000. The city has about 250,000 inhabitants.","لأقرب عشرة آلاف: رقم الآلاف 7، لذلك نقرّب للأعلى إلى 250000. في المدينة نحو 250000 نسمة."),
  draw:()=>[A.wipe(),A.tx(L(t3("Avrunda till närmaste tiotusental","Round to the nearest ten thousand","التقريب لأقرب عشرة آلاف")),400,60,38,"b"),...rLine(247365,10000,250,null,0,0).slice(0,-1),rNote(247365,10000),A.hl(170,392,460,70),A.tx(`${fmt(247365)} ≈ ${fmt(250000)}`,400,444,52,"g")]}
]};
LESSONS.push({id:"big5",subject:"math",grades:"5",kind:"wb",
 title:t3("Tal upp till en miljon","Numbers up to a million","الأعداد حتى المليون"),
 icon:ICO(["#e07b00","#1e9e5a","#2257c9","#e07b00","#1e9e5a","#2257c9"].map((c,i)=>{const x=24+i*44+(i>2?16:0);return`<rect x="${x}" y="46" width="38" height="92" rx="8" fill="${c}" fill-opacity=".1"/><text x="${x+19}" y="114" ${CV} font-size="56" fill="${c}">${"247365"[i]}</text>`}).join("")+`<text x="160" y="34" ${CV} font-size="26" fill="#1d2433">1 000 000</text><text x="160" y="168" ${CV} font-size="24" fill="#1e9e5a">≈ 250 000</text>`),
 steps:BIG.steps,mount:wbMount(BIG),
 gen(level){
  if(level===0){let d;do{d=[rint(1,9),...Array.from({length:5},()=>rint(0,9))];for(let i=1;i<6;i++)if(Math.random()<.22)d[i]=0}while(d.filter(x=>!x).length>2||d.slice(1).every(x=>x));
   const n=+d.join(""),parts=d.map((x,i)=>x*10**(5-i)).filter(x=>x);
   const sol=[A.wipe(),...bHead(30,250)],dd=bDig(n,190);sol.push(mark(dd[0],"ans"),...dd.slice(1));
   d.forEach((x,i)=>{if(!x)sol.push(A.loop(BX[i],168,40,50,"r"))});
   sol.push(A.tx(parts.map(fmt).join(" + "),400,345,34),A.hl(230,382,340,66),A.tx(`= ${fmt(n)}`,400,432,54,"g"));
   return{kind:"num",ans:n,show:fmt(n),q:[A.wipe(),A.tx(L(t3("Skriv som ett tal:","Write as one number:","اكتبه عددًا واحدًا:")),400,120,42),A.tx(`${parts.map(fmt).join(" + ")} = ?`,400,270,parts.length>5?38:42)],sol}}
  if(level===1&&Math.random()<.5){let n;do{n=rint(100000,999999)}while(new Set(String(n)).size<6||String(n).includes("0"));
   const p=rint(0,4),d=+String(n)[p],v=d*10**(5-p),dd=bDig(n,190);
   return{kind:"num",ans:v,show:fmt(v),q:[A.wipe(),A.tx(L(t3(`Vad är siffran ${d} värd i talet`,`What is the digit ${d} worth in`,`ما قيمة الرقم ${d} في العدد`)),400,110,40),A.tx(fmt(n),400,290,120)],
    sol:[A.wipe(),...bHead(30,250),...dd,mark(A.loop(BX[p],168,40,50,BC[p]),"ans"),A.arrow(BX[p],210,BX[p],250,BC[p]),A.tx(fmt(v),BX[p],292,30,BC[p]),
     A.hl(150,372,500,66),A.tx(`${d} ${L(BNM)[p]} = ${fmt(v)}`,400,420,44,"g")]}}
  if(level===1){let a,b;do{a=rint(100000,999999);const s=String(a).split(""),p=rint(1,5);s[p]=String(rint(0,9));b=+s.join("")}while(a===b);
   return{kind:"choice",opts:[fmt(a),fmt(b)],ans:a>b?0:1,show:fmt(Math.max(a,b)),q:[A.wipe(),A.tx(L(t3("Vilket tal är störst?","Which number is bigger?","أي العددين أكبر؟")),400,100,44),A.tx(fmt(a),210,280,78),A.tx(fmt(b),590,280,78)],sol:[A.wipe(),...bCmp(a,b)]}}
  const to=Math.random()<.5?1000:10000;let n;do{n=rint(10000,999999)}while((n%to)/to<.18||(n%to)/to>.82);
  const r=Math.round(n/to)*to,cap=to===1000?pick([t3("Avrunda till närmaste tusental:","Round to the nearest thousand:","قرّب إلى أقرب ألف:"),t3("Avrunda till tusental:","Round to thousands:","قرّب إلى الآلاف:")]):pick([t3("Avrunda till närmaste tiotusental:","Round to the nearest ten thousand:","قرّب إلى أقرب عشرة آلاف:"),t3("Avrunda till tiotusental:","Round to ten thousands:","قرّب إلى عشرات الآلاف:")]);
  if(rint(0,2)===0){const st=pick([t3(`En stad har ${fmt(n)} invånare.`,`A town has ${fmt(n)} inhabitants.`,`عدد سكان مدينة ${fmt(n)}.`),t3(`Ett spel har laddats ner ${fmt(n)} gånger.`,`A game has been downloaded ${fmt(n)} times.`,`عدد مرات تنزيل لعبة ${fmt(n)}.`)]);
   return{kind:"num",ans:r,show:fmt(r),q:[A.wipe(),A.tx(L(st),400,140,40),A.tx(L(t3("Ungefär hur många?","About how many?","كم العدد تقريبًا؟")),400,210,40,"b"),A.tx(L(cap).replace(/:$/,"."),400,290,40,"b")],
    sol:[A.wipe(),A.tx(L(cap),400,60,36,"b"),...rLine(n,to,250,null,0,0).slice(0,-1),rNote(n,to),A.hl(170,392,460,70),A.tx(`${fmt(n)} ≈ ${fmt(r)}`,400,444,52,"g")]}}
  return{kind:"num",ans:r,show:fmt(r),q:[A.wipe(),A.tx(L(cap),400,110,42),A.tx(fmt(n),400,290,120)],
   sol:[A.wipe(),A.tx(L(cap),400,60,36,"b"),...rLine(n,to,250,null,0,0).slice(0,-1),rNote(n,to),A.hl(170,392,460,70),A.tx(`${fmt(n)} ≈ ${fmt(r)}`,400,444,52,"g")]}}
});

/* ---------------------------------------------------------------
   2. neg: negative numbers
   --------------------------------------------------------------- */
/* vertical thermometer: scale lo..hi between y=yb (lo) and y=yt (hi) */
const thermo=(lo,hi,cx,yt,yb,val,lab=5)=>{const Y=v=>yb-(v-lo)*(yb-yt)/(hi-lo),o=[];
 o.push(A.p(`M${cx-13},${yb+22}L${cx-13},${yt-16}A13,13 0 0 1 ${cx+13},${yt-16}L${cx+13},${yb+22}`+R.circ(cx,yb+46,27),"k",3.5));
 let tk="";for(let v=lo;v<=hi;v++){const big=v%lab===0;tk+=`M${cx-13},${f1(Y(v))}h${v===0?-30:big?-20:-10}`}
 o.push(A.p(tk,"k",2.5));
 for(let v=Math.ceil(lo/lab)*lab;v<=hi;v+=lab)o.push(txe(ng(v),cx-48,Y(v)+8,24,v<0?"b":v>0?"r":"k","end"));
 if(val!=null)o.push(A.p(R.circ(cx,yb+46,10),"r",22),A.p(`M${cx},${yb+30}L${cx},${f1(Y(val)+6.5)}`,"r",13));
 return{o,Y}};
/* jumps along the right side of a thermometer, split at zero */
const jumps=(Y,cx,a,b,lsz=28)=>{const seg=(a<0&&b>0)||(a>0&&b<0)?[[a,0],[0,b]]:[[a,b]],o=[];
 const my=seg.map(([p,q])=>(Y(p)+Y(q))/2);if(my.length===2&&Math.abs(my[0]-my[1])<30){const c=(my[0]+my[1])/2,s=my[0]<my[1]?-1:1;my[0]=c+s*15;my[1]=c-s*15}
 seg.forEach(([p,q],i)=>{const up=q>p,bend=Math.min(26,Math.abs(Y(q)-Y(p))*.35)*(up?1:-1);
  const ar=A.arrow(cx+24,Y(p),cx+24,Y(q),up?"g":"b",bend);o.push(i===seg.length-1?mark(ar,"ans"):ar);
  o.push(txe(`${up?"+":"−"}${Math.abs(q-p)}`,cx+34+Math.abs(bend),my[i]+9,lsz,up?"g":"b","start"))});return o};
/* horizontal number line */
const hLine=(lo,hi,x1,x2,y,lab=1,skip=[])=>{const X=v=>x1+(v-lo)*(x2-x1)/(hi-lo);let d=R.line(x1-14,y,x2+14,y,.4);
 for(let v=lo;v<=hi;v++){const big=v%lab===0;d+=`M${f1(X(v))},${y-(v===0?18:big?13:7)}v${v===0?36:big?26:14}`}
 const o=[A.p(d,"k",3.5)];for(let v=Math.ceil(lo/lab)*lab;v<=hi;v+=lab)if(!skip.includes(v))o.push(txe(ng(v),X(v),y+40,24,v<0?"b":v>0?"r":"k"));return{o,X}};
const flake=(x,y,r)=>[0,60,120].map(a=>{const t=a*Math.PI/180;return R.line(x-r*Math.cos(t),y-r*Math.sin(t),x+r*Math.cos(t),y+r*Math.sin(t),.2)}).join("");
const DAR=n=>n===1?"درجة واحدة":n===2?"درجتين":n<=10?`${n} درجات`:`${n} درجة`;
const NEG={steps:[
 {say:t3("En vintermorgon i Kiruna visar termometern −15 °C. Det är 15 grader under noll, femton minusgrader.","On a winter morning in Kiruna the thermometer shows −15 °C. That is 15 degrees below zero.",`في صباح شتوي في كيرونا يُظهر ميزان الحرارة ${ISO("−15 °C")}، أي 15 درجة تحت الصفر.`),
  draw:()=>{const T=thermo(-20,20,200,70,400,-15);return[A.wipe(),...T.o,
   A.p(`M380,330L500,330L500,250L440,200L380,250Z`+R.rect(425,285,30,45,.2),"k",3.5),A.p(`M360,330Q520,316 700,330`,"b",3),A.p(flake(570,140,20)+flake(660,210,14)+flake(520,230,12)+flake(720,120,12),"b",3),
   A.tx(L(t3("Kiruna","Kiruna","كيرونا")),610,300,40,"k"),A.tx(dg(-15),560,420,72,"b"),A.arrow(450,400,240,T.Y(-15),"b",-30)]}},
 {say:t3("Lägger vi termometern ner blir den en tallinje. Talen under noll är negativa tal. −3 ligger lika långt från 0 som 3, fast på andra sidan.","Lay the thermometer down and it becomes a number line. Numbers below zero are negative numbers. −3 is as far from 0 as 3, but on the other side.",`إذا وضعنا ميزان الحرارة أفقيًا صار خطًّا للأعداد. الأعداد تحت الصفر أعداد سالبة. العدد ${ISO("−3")} بعيد عن 0 بقدر بُعد 3، لكن في الجهة الأخرى.`),
  draw:()=>{const H=hLine(-6,6,90,710,250);return[A.wipe(),...H.o,A.hatch(`M${f1(H.X(-6)-14)},234h${f1(H.X(0)-H.X(-6)+14)}v32h${f1(-(H.X(0)-H.X(-6)+14))}Z`,"b"),
   A.tx(L(t3("negativa tal","negative numbers","أعداد سالبة")),H.X(-3),370,34,"b"),A.tx(L(t3("positiva tal","positive numbers","أعداد موجبة")),H.X(3),370,34,"r"),
   A.p(dots([[H.X(-3),250],[H.X(3),250]]),"g",18),A.arrow(H.X(0),225,H.X(-3)+6,225,"g",-38),A.arrow(H.X(0),225,H.X(3)-6,225,"g",38),
   qt(L(t3("3 steg","3 steps","3 خطوات")),H.X(-1.5),172,28,"g"),qt(L(t3("3 steg","3 steps","3 خطوات")),H.X(1.5),172,28,"g"),A.tx(L(t3("−3 läses minus tre","−3 is read minus three",`${ISO("−3")} تُقرأ «سالب ثلاثة»`)),400,450,36)]}},
 {say:t3("På morgonen är det −4 °C. Till lunch blir det 7 grader varmare. Först 4 steg upp till 0, sedan 3 till: det blir 3 °C.","In the morning it is −4 °C. By lunch it is 7 degrees warmer. First 4 steps up to 0, then 3 more: it becomes 3 °C.",`في الصباح ${ISO("−4 °C")}، وعند الظهر ترتفع 7 درجات. أولًا 4 خطوات إلى 0، ثم 3 خطوات أخرى: تصبح ${ISO("3 °C")}.`),
  draw:()=>{const T=thermo(-10,10,200,70,400,-4,5);return[A.wipe(),...T.o,...jumps(T.Y,200,-4,3),A.p(R.line(213,T.Y(3),240,T.Y(3),.1),"g",4),
   A.tx(L(t3("morgon","morning","الصباح")),560,110,34,"b"),A.tx(dg(-4),560,160,44,"b"),A.tx(L(t3("7 grader varmare","7 degrees warmer","ارتفاع 7 درجات")),560,240,34,"g"),
   A.tx("−4 + 7 = 3",560,330,50),A.hl(445,370,230,66),A.tx(dg(3),560,422,54,"g")]}},
 {say:t3("På kvällen är det 2 °C. Under natten sjunker temperaturen 6 grader. 2 steg ner till 0, sedan 4 till: −4 °C.","In the evening it is 2 °C. During the night the temperature falls 6 degrees. 2 steps down to 0, then 4 more: −4 °C.",`في المساء ${ISO("2 °C")}، وفي الليل تنخفض درجة الحرارة 6 درجات. خطوتان إلى 0، ثم 4 خطوات أخرى: ${ISO("−4 °C")}.`),
  draw:()=>{const T=thermo(-10,10,200,70,400,2,5);return[A.wipe(),...T.o,...jumps(T.Y,200,2,-4),A.p(R.line(213,T.Y(-4),240,T.Y(-4),.1),"b",4),
   A.tx(L(t3("kväll","evening","المساء")),560,110,34,"r"),A.tx(dg(2),560,160,44,"r"),A.tx(L(t3("6 grader kallare","6 degrees colder","انخفاض 6 درجات")),560,240,34,"b"),
   A.tx("2 − 6 = −4",560,330,50),A.hl(445,370,230,66),A.tx(dg(-4),560,422,54,"g")]}},
 {say:t3("Vilket är kallast, −8 °C eller −3 °C? På tallinjen är talet längre till vänster alltid mindre. Alltså är −8 mindre än −3.","Which is colder, −8 °C or −3 °C? On the number line, the number further to the left is always smaller. So −8 is less than −3.",`أيهما أبرد: ${ISO("−8 °C")} أم ${ISO("−3 °C")}؟ على خط الأعداد، العدد الأبعد إلى اليسار هو الأصغر دائمًا. إذن ${ISO("−8")} أصغر من ${ISO("−3")}.`),
  draw:()=>{const H=hLine(-10,10,80,720,220,5),P=[-8,-3,0,2,5];return[A.wipe(),...H.o,A.p(dots(P.map(v=>[H.X(v),220])),"g",18),...P.map(v=>qt(ng(v),H.X(v),180,30,"g")),
   A.arrow(330,320,110,320,"b"),A.tx(L(t3("mindre","smaller","أصغر")),220,302,30,"b"),A.arrow(470,320,690,320,"r"),A.tx(L(t3("större","bigger","أكبر")),580,302,30,"r"),
   A.hl(150,385,500,68),A.tx("−8 < −3 < 0 < 2 < 5",400,436,50,"g")]}},
 {say:t3("Frysen håller −18 °C och köket 22 °C. Skillnaden är 18 grader upp till noll plus 22 grader till: 40 grader.","The freezer is −18 °C and the kitchen is 22 °C. The difference is 18 degrees up to zero plus 22 more: 40 degrees.",`حرارة المجمّد ${ISO("−18 °C")} وحرارة المطبخ ${ISO("22 °C")}. الفرق 18 درجة حتى الصفر و22 درجة بعده: 40 درجة.`),
  draw:()=>{const T=thermo(-20,25,170,60,410,null,5),Y=T.Y;return[A.wipe(),...T.o,A.p(R.line(157,Y(-18),300,Y(-18),.1),"b",4),A.p(R.line(157,Y(22),300,Y(22),.1),"r",4),
   txe(`${L(t3("frysen","freezer","المجمّد"))} ${dgL(-18)}`,310,Y(-18)+9,28,"b","lead"),txe(`${L(t3("köket","kitchen","المطبخ"))} ${dgL(22)}`,310,Y(22)+9,28,"r","lead"),
   ...jumps(Y,170,-18,22).map(a=>a.t==="text"?Object.assign(a,{s:a.s.slice(1)}):a),
   A.p(R.rect(600,250,110,150,.3)+R.line(600,300,710,300,.2)+R.line(690,262,690,288,.1)+R.line(690,312,690,350,.1),"k",3.5),A.p(flake(645,355,16),"b",3),
   A.tx("18 + 22 = 40",560,160,46),A.hl(420,180,280,60),A.tx(L(t3("40 grader","40 degrees","40 درجة")),560,224,46,"g")]}}
]};
LESSONS.push({id:"neg",subject:"math",grades:"5",kind:"wb",
 title:t3("Negativa tal","Negative numbers","الأعداد السالبة"),
 icon:ICO(`<path d="M100 22a12 12 0 0 1 24 0V128a22 22 0 1 1-24 0Z" fill="none" stroke="#1d2433" stroke-width="3.5"/><circle cx="112" cy="146" r="15" fill="#d63b2f"/><path d="M112 140V104" stroke="#d63b2f" stroke-width="11" stroke-linecap="round"/>${[30,48,66,84,102,120].map(y=>`<path d="M100 ${y}h-12" stroke="#1d2433" stroke-width="2.5"/>`).join("")}<path d="M100 66h-22" stroke="#1d2433" stroke-width="3.5"/><text x="66" y="74" ${CV} font-size="26" fill="#1d2433">0</text><text x="62" y="110" ${CV} font-size="24" fill="#2257c9">−5</text><text x="225" y="112" ${CV} font-size="58" fill="#2257c9">−5 °C</text><path d="M210 40l24 24M234 40l-24 24M222 34v36" stroke="#2257c9" stroke-width="3" stroke-linecap="round"/>`),
 steps:NEG.steps,mount:wbMount(NEG),
 gen(level){
  if(level===0&&rint(0,2)===0){let t;do{t=[-rint(1,12),-rint(1,12),rint(-3,9)]}while(t.some((x,i)=>t.some((y,j)=>i!==j&&Math.abs(x-y)<2)));const lo=Math.min(...t),cold=rint(0,1),k=cold?lo:Math.max(...t),opts=shuffle(t);
   const H=hLine(-12,10,70,730,250,5),o=[...H.o,A.p(dots(t.map(x=>[H.X(x),250])),"r",18),...t.map(x=>qt(ng(x),H.X(x),205,30,"r")),
    A.arrow(330,350,110,350,"b"),A.tx(L(t3("kallare","colder","أبرد")),220,335,28,"b"),A.arrow(470,350,690,350,"r"),A.tx(L(t3("varmare","warmer","أدفأ")),580,335,28,"r")];
   o.push(mark(A.loop(H.X(k),228,34,52,"g"),"ans"),A.hl(250,400,300,66),A.tx(dg(k),400,450,50,"g"));
   return{kind:"choice",opts:opts.map(dg),ans:opts.indexOf(k),show:dg(k),q:[A.wipe(),A.tx(L(cold?t3("Vilken temperatur är lägst?","Which temperature is the lowest?","أي درجة حرارة هي الأدنى؟"):t3("Vilken temperatur är högst?","Which temperature is the highest?","أي درجة حرارة هي الأعلى؟")),400,110,44),A.tx(L(t3("Tänk på en tallinje.","Think of a number line.","فكّر في خط الأعداد.")),400,330,32,"b")],sol:[A.wipe(),A.tx(L(cold?t3("Längst till vänster = lägst","Furthest left = lowest","الأبعد إلى اليسار = الأدنى"):t3("Längst till höger = högst","Furthest right = highest","الأبعد إلى اليمين = الأعلى")),400,100,36),...o]}}
  if(level===0){let v;do{v=Math.random()<.75?-rint(1,14):rint(1,6)}while(v%5===0);
   const T=thermo(-15,15,230,75,405,v),m=Math.round(v/5)*5,k=v-m;
   const q=[A.wipe(),...T.o,A.tx(L(t3("Vilken temperatur","What temperature","ما درجة الحرارة")),540,62,36),A.tx(L(t3("visar termometern?","does it show?","التي يبيّنها الميزان؟")),540,110,36)];
   return{kind:"num",ans:v,show:dg(v),q,
    sol:[mark(A.loop(178,T.Y(m)+1,30,20,m<0?"b":m>0?"r":"k"),"hint"),A.p(R.dashed(246,T.Y(v),330,T.Y(v),9),"r",3.5),
     mark(A.tx(dg(v),550,T.Y(v)+14,56,"g"),"ans"),
     txe(L(t3(`${Math.abs(k)} ${Math.abs(k)===1?"steg":"steg"} ${k<0?"under":"över"} ${ng(m)}`,`${Math.abs(k)} ${Math.abs(k)===1?"step":"steps"} ${k<0?"below":"above"} ${ng(m)}`,`${Math.abs(k)===1?"خطوة واحدة":Math.abs(k)===2?"خطوتان":Math.abs(k)+" خطوات"} ${k<0?"تحت":"فوق"} ${ISO(ng(m))}`)),550,T.Y(v)+50,28,"k")]}}
  if(level===1){let s,c,up,e;do{s=rint(-9,9);c=rint(3,12);up=Math.random()<.5;e=up?s+c:s-c}while(!s||e<-14||e>14||(Math.sign(s)===Math.sign(e)&&Math.random()<.7));
   const T=thermo(-15,15,200,75,405,s);
   const q=[A.wipe(),...T.o,A.tx(L(t3(`Det är ${dg(s)}.`,`It is ${dg(s)}.`,`درجة الحرارة ${ISO(dg(s))}.`)),540,130,40,s<0?"b":"r"),
    A.tx(L(t3(`Det blir ${c} grader ${up?"varmare":"kallare"}.`,`It gets ${c} degrees ${up?"warmer":"colder"}.`,`${up?"ترتفع":"تنخفض"} ${DAR(c)}.`)),540,200,34),
    A.tx(L(t3("Vilken temperatur blir det?","What is the temperature then?","كم تصبح درجة الحرارة؟")),540,260,34)];
   return{kind:"num",ans:e,show:dg(e),q,sol:[...jumps(T.Y,200,s,e),A.p(R.line(213,T.Y(e),240,T.Y(e),.1),"g",4),A.tx(`${ng(s)} ${up?"+":"−"} ${c} = ${ng(e)}`,540,350,46),A.hl(430,385,220,66),A.tx(dg(e),540,436,52,"g")]}}
  const CT=[[t3("natten","night","الليل"),t3("dagen","day","النهار"),[-15,-2],[2,15],true],[t3("frysen","freezer","المجمّد"),t3("kylskåpet","fridge","الثلاجة"),[-19,-16],[3,8],false],
   [t3("Kiruna","Kiruna","كيرونا"),t3("Malmö","Malmö","مالمو"),[-19,-6],[-3,8],true],[t3("ute","outside","في الخارج"),t3("inne","inside","في الداخل"),[-15,-3],[18,20],false]],ct=pick(CT);
  let a,b;const both=ct[4]&&Math.random()<.35;do{a=rint(...ct[2]);b=both?-rint(1,8):rint(...ct[3])}while(b-a<8||!b);
  const o=[];
  const H=hLine(-20,20,60,740,250,5,[-20,-15,-10,-5,0,5,10,15,20].filter(v=>Math.abs(v-a)<3||Math.abs(v-b)<3));
  const q=[A.wipe(),A.tx(L(t3("Hur många grader är skillnaden?","How many degrees is the difference?","كم درجة الفرق؟")),400,58,38),...H.o,A.p(dots([[H.X(a),250],[H.X(b),250]]),"r",18),
   A.arrow(H.X(a),318,H.X(a),266,"b"),A.arrow(H.X(b),318,H.X(b),266,"r"),txe(dg(a),H.X(a),350,32,"b"),txe(dg(b),H.X(b),350,32,"r"),txe(L(ct[0]),H.X(a),388,26,"b"),txe(L(ct[1]),H.X(b),388,26,"r")];
  const neg2=b<0,segs=neg2?[[a,b]]:[[a,0],[0,b]];
  segs.forEach(([p,r],i)=>{const ar=A.arrow(H.X(p)+4,234,H.X(r)-4,234,"g",-Math.min(46,(H.X(r)-H.X(p))*.3));o.push(i===segs.length-1?mark(ar,"ans"):ar,qt(r-p,(H.X(p)+H.X(r))/2,226-Math.min(46,(H.X(r)-H.X(p))*.3)-12,30,"g"))});
  const eq=neg2?`${-a} − ${-b} = ${b-a}`:`${-a} + ${b} = ${b-a}`;
  o.push(A.tx(eq,250,460,42),A.hl(420,412,290,64),A.tx(L(t3(`${b-a} grader`,`${b-a} degrees`,`${b-a} ${b-a<=10?"درجات":"درجة"}`)),565,460,46,"g"));
  return{kind:"num",ans:b-a,show:L(t3(`${b-a} grader`,`${b-a} degrees`,`${b-a} ${b-a<=10?"درجات":"درجة"}`)),q,sol:o}}
});

/* ---------------------------------------------------------------
   3. colmul: multiplication in columns
   --------------------------------------------------------------- */
const MCOL=["r","b","g","o"];
/* a clearly visible times sign for column work: a dot in Swedish, a cross otherwise */
const mSign=(x,y)=>lang==="sv"?A.p(dots([[x,y]]),"k",14):A.p(R.line(x-11,y-11,x+11,y+11,.2)+R.line(x-11,y+11,x+11,y-11,.2),"k",4.5);
/* a (2-3 digits) times b (1 digit), with small carries above */
const colMul1=(a,b,R0=400)=>{const la=String(a).length,p=a*b,n=String(p).length,CW=72,cx=j=>R0-j*CW,Y={c:150,a:215,b:290,l:312,s:392},o=[],M=MUL();
 for(let j=0;j<n;j++)o.push(A.band(cx(j)-32,Y.c-34,64,Y.s-Y.c+52,MCOL[j]));
 String(a).split("").reverse().forEach((d,j)=>o.push(A.tx(d,cx(j),Y.a,64)));
 o.push(A.tx(b,cx(0),Y.b,64),mSign(cx(n-1)-58,Y.b-22),A.p(R.line(cx(n-1)-82,Y.l,cx(0)+38,Y.l,.6),"k",4.5));
 let c=0;for(let j=0;j<la;j++){const d=Math.floor(a/10**j)%10,t=b*d+c;
  o.push(mark(A.hl(cx(j)-30,Y.a-54,60,Y.b-Y.a+70),"s"+j),A.tx(`${b} ${M} ${d}${c?` + ${c}`:""} = ${t}`,640,Y.a-12+j*64,34,MCOL[j]));
  o.push(A.tx(t%10,cx(j),Y.s,64,"g"));
  if(t>=10)o.push(j===la-1?A.tx(Math.floor(t/10),cx(j+1),Y.s,64,"g"):A.tx(Math.floor(t/10),cx(j+1),Y.c,32,"r"));c=Math.floor(t/10)}
 o.push(mark(A.loop((cx(0)+cx(n-1))/2,Y.s-22,n*CW/2+24,44,"g"),"ans"));return o};
/* 2-digit times 2-digit: two partial products, then add */
const colMul2=(a,b,R0=410)=>{const b1=b%10,b2=Math.floor(b/10),p1=a*b1,p2=a*b2*10,p=a*b,n=String(p).length,CW=66,cx=j=>R0-j*CW,M=MUL(),
 Y={a:150,b:215,l:237,p1:300,p2:362,l2:384,s:448},o=[],row=(v,y,c="k",z=-1)=>String(v).split("").reverse().map((d,j)=>A.tx(d,cx(j),y,58,j===z?"o":c));
 for(let j=0;j<n;j++)o.push(A.band(cx(j)-30,Y.a-52,60,Y.s-Y.a+66,MCOL[j]));
 o.push(...row(a,Y.a),...row(b,Y.b),mSign(cx(n-1)-50,Y.b-20),A.p(R.line(cx(n-1)-74,Y.l,cx(0)+36,Y.l,.6),"k",4.5));
 o.push(mark(A.loop(cx(0),Y.b-20,26,34,"r"),"s0"),A.tx(`${a} ${M} ${b1} = ${p1}`,640,Y.p1,32,"r"),...row(p1,Y.p1,"r"));
 o.push(mark(A.loop(cx(1),Y.b-20,26,34,"b"),"s1"),A.tx(`${a} ${M} ${b2*10} = ${fmt(p2)}`,640,Y.p2,32,"b"),...row(p2,Y.p2,"b",0));
 o.push(A.tx("+",cx(n-1)-50,Y.p2-4,54),A.p(R.line(cx(n-1)-74,Y.l2,cx(0)+36,Y.l2,.6),"k",4.5));
 o.push(mark(A.tx(`${p1} + ${fmt(p2)} = ${fmt(p)}`,640,Y.s,32,"g"),"s2"),...row(p,Y.s,"g"),mark(A.loop((cx(0)+cx(n-1))/2,Y.s-20,n*CW/2+22,40,"g"),"ans"));return o};
/* area model for a times b (both 2-digit) */
const areaM=(a,b,x0,y0,W,H)=>{const aT=a-a%10,aO=a%10,bT=b-b%10,bO=b%10,cl=(v,l,h)=>Math.max(l,Math.min(h,v)),
 w1=cl(W*aT/a,W*.55,W-100),h1=cl(H*bT/b,H*.5,H-80),w2=W-w1,h2=H-h1,o=[];
 o.push(A.band(x0,y0,W,h1,"b"),A.band(x0,y0+h1,W,h2,"r"),A.p(R.rect(x0,y0,W,H,.4)+R.line(x0+w1,y0,x0+w1,y0+H,.3)+R.line(x0,y0+h1,x0+W,y0+h1,.3),"k",4));
 o.push(A.tx(aT,x0+w1/2,y0-14,36),A.tx(aO,x0+w1+w2/2,y0-14,36),A.tx(bT,x0-34,y0+h1/2+12,36,"b"),A.tx(bO,x0-34,y0+h1+h2/2+12,36,"r"));
 const cells=[[aT*bT,x0+w1/2,y0+h1/2,"b"],[aO*bT,x0+w1+w2/2,y0+h1/2,"b"],[aT*bO,x0+w1/2,y0+h1+h2/2,"r"],[aO*bO,x0+w1+w2/2,y0+h1+h2/2,"r"]];
 cells.forEach(([v,x,y,c])=>o.push(A.tx(fmt(v),x,y+12,36,c)));return{o,cells,h1,h2}};
const ticket=(x,y,w=120,h=64)=>R.rect(x,y,w,h,.3)+R.dashed(x+w*.2,y+6,x+w*.2,y+h-6,7);
const CMUL={steps:[
 {say:t3("En biljett till badhuset kostar 47 kr. Vad kostar 3 biljetter? Gör först ett överslag: 3 · 50 = 150, så svaret blir lite mindre än 150 kr.","A ticket to the swimming pool costs 47 kr. How much do 3 tickets cost? First an estimate: 3 × 50 = 150, so the answer is a bit less than 150 kr.","سعر تذكرة المسبح 47 كرونة. كم ثمن 3 تذاكر؟ نقدّر أولًا: 3 × 50 = 150، إذن الجواب أقل بقليل من 150 كرونة."),
  draw:()=>{const M=MUL();return[A.wipe(),A.p([0,1,2].map(i=>ticket(150+i*175,70,140,74)).join(""),"o",4),...[0,1,2].map(i=>A.tx("47 kr",234+i*175,120,36)),
   A.tx(`3 ${M} 47 = ?`,400,250,64),A.tx(L(t3("överslag:","estimate:","التقدير:")),400,340,32,"b"),A.tx(`3 ${M} 50 = 150`,400,400,44,"b"),A.tx(L(t3("svaret är lite mindre än 150","the answer is a bit less than 150","الجواب أقل بقليل من 150")),400,460,30,"b")]}},
 {say:t3("Vi ställer upp och börjar med entalen: 3 · 7 = 21. Vi skriver 1 och sätter tvåan som en liten minnessiffra över tiotalen.","We set it up in columns and start with the ones: 3 × 7 = 21. We write 1 and put the 2 as a small carry above the tens.","نكتب العملية عموديًا ونبدأ بالآحاد: 3 × 7 = 21. نكتب 1 ونضع 2 رقمًا صغيرًا محمولًا فوق العشرات."),
  draw:()=>{const o=colMul1(47,3);return[A.wipe(),...o.slice(0,o.findIndex(a=>a.m==="s1"))]}},
 {say:t3("Sedan tiotalen: 3 · 4 = 12, plus minnessiffran 2 blir 14. Svaret är 141 kr, nära vårt överslag 150.","Then the tens: 3 × 4 = 12, plus the carried 2 makes 14. The answer is 141 kr, close to our estimate of 150.","ثم العشرات: 3 × 4 = 12، ومع الرقم المحمول 2 تصبح 14. الجواب 141 كرونة، وهو قريب من تقديرنا 150."),
  draw:()=>{const o=colMul1(47,3);return[...o.slice(o.findIndex(a=>a.m==="s1")),A.tx("141 kr",640,420,48,"g")]}},
 {say:t3("Det fungerar likadant med tresiffriga tal. En låda rymmer 236 pennor. I 4 lådor finns 4 · 236 = 944 pennor.","It works the same with three-digit numbers. A box holds 236 pencils. 4 boxes hold 4 × 236 = 944 pencils.","الطريقة نفسها مع الأعداد ذات الثلاثة أرقام. يتسع الصندوق لـ 236 قلمًا، إذن في 4 صناديق 4 × 236 = 944 قلمًا."),
  draw:()=>[A.wipe(),A.tx(`4 ${MUL()} 236 = ?`,400,62,48),...colMul1(236,4,380)]},
 {say:t3("Nu 24 · 13, till exempel 13 kartonger med 24 ägg i varje. Vi delar upp båda talen i tiotal och ental och räknar ut varje ruta.","Now 24 × 13, for example 13 cartons with 24 eggs in each. We split both numbers into tens and ones and work out each part.","والآن 24 × 13، مثلًا 13 كرتونة في كل منها 24 بيضة. نجزّئ العددين إلى عشرات وآحاد ونحسب كل جزء."),
  draw:()=>{const Q=areaM(24,13,150,118,400,240);return[A.wipe(),A.tx(`24 ${MUL()} 13 = ?`,400,50,44),...Q.o,
   A.tx("200 + 40 = 240",675,118+Q.h1/2+12,32,"b"),A.tx("60 + 12 = 72",675,118+Q.h1+Q.h2/2+12,32,"r"),A.hl(250,404,300,64),A.tx("240 + 72 = 312",400,451,46,"g")]}},
 {say:t3("Med uppställning: först 24 · 3 = 72, sedan 24 · 10 = 240. Till sist lägger vi ihop: 72 + 240 = 312.","In columns: first 24 × 3 = 72, then 24 × 10 = 240. Finally we add: 72 + 240 = 312.","عموديًا: أولًا 24 × 3 = 72، ثم 24 × 10 = 240. وأخيرًا نجمع: 72 + 240 = 312."),
  draw:()=>[A.wipe(),A.tx(`24 ${MUL()} 13 = 312`,400,58,44),...colMul2(24,13)]}
]};
const MCT=[
 [(a,b)=>t3(`En biljett kostar ${a} kr.`,`A ticket costs ${a} kr.`,`سعر التذكرة ${a} كرونة، وعدد التذاكر ${b}.`),(a,b)=>t3(`Vad kostar ${b} biljetter?`,`How much do ${b} tickets cost?`,"كم الثمن كله؟")],
 [(a,b)=>t3(`En låda rymmer ${a} pennor.`,`A box holds ${a} pencils.`,`عدد الأقلام في الصندوق ${a}، وعدد الصناديق ${b}.`),(a,b)=>t3(`Hur många pennor finns i ${b} lådor?`,`How many pencils are in ${b} boxes?`,"كم قلمًا في المجموع؟")],
 [(a,b)=>t3(`En buss har ${a} platser.`,`A bus has ${a} seats.`,`عدد المقاعد في الحافلة ${a}، وعدد الحافلات ${b}.`),(a,b)=>t3(`Hur många platser finns i ${b} bussar?`,`How many seats are there in ${b} buses?`,"كم مقعدًا في المجموع؟")],
 [(a,b)=>t3(`Ett tåg har ${a} platser.`,`A train has ${a} seats.`,`عدد المقاعد في القطار ${a}، وعدد القطارات ${b}.`),(a,b)=>t3(`Hur många platser finns i ${b} tåg?`,`How many seats are there in ${b} trains?`,"كم مقعدًا في المجموع؟")]];
/* small pictures of the b items under a practice question */
const mPic=(ci,b,a)=>{const W=66,G=80,x0=400-(b-1)*G/2,xs=[...Array(b)].map((_,i)=>x0+i*G),y=410;
 const p=xs.map(x=>ci===0?ticket(x-W/2,y-24,W,46):ci===1?R.rect(x-W/2,y-26,W,52,.3)+R.line(x-W/2,y-12,x+W/2,y-12,.2)
  :R.rect(x-W/2,y-24,W,40,.3)+R.line(x-W/2+10,y-14,x+W/2-10,y-14,.1)+R.circ(x-W/2+16,y+20,7)+R.circ(x+W/2-16,y+20,7)).join("");
 return[A.p(p,["o","b","g","g"][ci],3.5),...(ci<2?xs.map(x=>qt(a,x+(ci===0?7:0),y+(ci===0?7:14),22,"k")):[])]};
LESSONS.push({id:"colmul",subject:"math",grades:"5",kind:"wb",
 title:t3("Multiplikation med uppställning","Multiplication in columns","الضرب العمودي"),
 icon:ICO(`<rect x="132" y="22" width="40" height="148" rx="8" fill="#2257c9" fill-opacity=".08"/><rect x="176" y="22" width="40" height="148" rx="8" fill="#d63b2f" fill-opacity=".08"/><g ${CV}><text x="152" y="44" font-size="26" fill="#d63b2f">2</text><text x="152" y="82" font-size="44">4</text><text x="196" y="82" font-size="44">7</text><text x="104" y="118" font-size="40">·</text><text x="196" y="118" font-size="44">3</text><text x="108" y="162" font-size="44" fill="#1e9e5a">1</text><text x="152" y="162" font-size="44" fill="#1e9e5a">4</text><text x="196" y="162" font-size="44" fill="#1e9e5a">1</text></g><path d="M86 128H222" stroke="#1d2433" stroke-width="3"/>`),
 steps:CMUL.steps,mount:wbMount(CMUL),
 gen(level){const M=MUL();let a,b;
  if(level===0){do{a=rint(12,98);b=rint(3,9)}while(a%10*b<10||a%10===0)}
  else if(level===1){do{a=rint(102,989);b=rint(3,9)}while(a%10*b<10||a%100<10)}
  else{do{a=rint(12,98);b=rint(12,29)}while(!(a%10)||!(b%10))}
  if(level===1&&rint(0,3)===0){const ra=Math.max(100,Math.round(a/100)*100),est=b*ra,ops=shuffle([est,est*10,est/10]);
   return{kind:"choice",opts:ops.map(fmt),ans:ops.indexOf(est),show:fmt(est),q:[A.wipe(),A.tx(L(t3("Gör ett överslag. Ungefär hur mycket är","Estimate. About how much is","قدّر الناتج. كم يساوي تقريبًا")),400,110,38),A.tx(`${b} ${M} ${a} ≈ ?`,400,270,84)],
    sol:[A.wipe(),A.tx(`${b} ${M} ${a} ≈ ?`,400,70,48),mark(A.tx(`${a} ≈ ${ra}`,400,170,48,"b"),"s0"),mark(A.tx(`${b} ${M} ${ra} = ${fmt(est)}`,400,260,48),"s1"),A.hl(230,320,340,72),mark(A.tx(`${b} ${M} ${a} ≈ ${fmt(est)}`,400,372,50,"g"),"ans"),A.tx(L(t3(`Exakt: ${fmt(a*b)}`,`Exact: ${fmt(a*b)}`,`بالضبط: ${fmt(a*b)}`)),400,450,34)]}}
  if(rint(0,3)===0){const eq=`${level<2?b:a} ${M} ${level<2?a:b}`;
   return{kind:"num",ans:a*b,show:fmt(a*b),q:[A.wipe(),A.tx(L(t3("Beräkna produkten:","Calculate the product:","احسب حاصل الضرب:")),400,150,42),A.tx(eq,400,290,84)],sol:[A.wipe(),A.tx(`${eq} = ?`,400,58,44),...(level<2?colMul1(a,b):colMul2(a,b))]}}
  const ci=level===1?pick([0,1,3]):pick([0,1,2]),ct=MCT[ci],q=[A.wipe(),A.tx(L(ct[0](a,b)),400,100,36),A.tx(L(ct[1](a,b)),400,155,36),A.tx(`${level<2?b:a} ${M} ${level<2?a:b} = ?`,400,level<2?290:320,80)];
  if(level<2)q.push(...mPic(ci===3?2:ci,b,a));
  return{kind:"num",ans:a*b,show:fmt(a*b),q,
   sol:[A.wipe(),A.tx(`${level<2?b:a} ${M} ${level<2?a:b} = ?`,400,58,44),...(level<2?colMul1(a,b):colMul2(a,b))]}}
});

/* ---------------------------------------------------------------
   4. shortdiv: short division with the small carried digit
   --------------------------------------------------------------- */
const NOTGO=(d,x)=>t3(`${d} går inte i ${x}`,`${d} doesn't go into ${x}`,`${d} لا يدخل في ${x}`);
/* builds the kort division of a by d; marks k0,k1,... at the start of each step, "chk" before the check line */
const kDiv=(a,d,x0=200)=>{const s=String(a),n=s.length,CW=80,X=i=>x0+i*CW,Y=300,QY=200,BY=226,D=DIVS(),o=[];
 o.push(A.tx(d,x0-88,Y,72,"b"),A.p(R.line(x0-50,BY,x0-50,Y+24,.4)+R.line(x0-50,BY,X(n-1)+46,BY,.5),"k",4.5),...s.split("").map((c,i)=>A.tx(c,X(i),Y,72)));
 let rem=0,started=false,k=0,row=0;const NX=632,NY=()=>150+(row++)*58;
 for(let i=0;i<n;i++){const cur=rem*10+(+s[i]);
  if(!started&&cur<d&&i<n-1){o.push(mark(A.tx(L(NOTGO(d,cur)),NX,NY(),30,"o"),"k"+k),A.loop((X(i)+X(i+1))/2,Y-26,62,44,"o"));rem=cur;continue}
  const q=Math.floor(cur/d),r=cur%d,comb=!started&&i>0;started=true;
  const note=A.tx(`${cur} ${D} ${d} = ${q}${r?(lang==="ar"?` والباقي ${r}`:`, ${L(REST2)} ${r}`):""}`,NX,NY(),30,"b");o.push(comb?note:mark(note,"k"+k));
  o.push(A.tx(q,X(i),QY,64,"g"));
  if(r&&i<n-1)o.push(A.tx(r,X(i+1)-30,Y-38,32,"r"));
  rem=r;k++}
 if(rem)o.push(mark(A.tx(`${L(t3("rest","r","الباقي"))} ${rem}`,X(n-1)+58,QY-4,32,"r","lead"),"rest"));
 const q=Math.floor(a/d),lq=String(q).length;o.push(mark(A.loop((X(n-lq)+X(n-1))/2,QY-22,lq*CW/2+12,40,"g"),"ans"));
 o.push(mark(A.tx(`${L(t3("Kontroll:","Check:","تحقّق:"))} ${d} ${MUL()} ${q}${rem?` + ${rem}`:""} = ${a} ✓`,400,440,38,"b"),"chk"));return o};
const SDIV={steps:[
 {say:t3("156 klistermärken ska delas lika mellan 4 kompisar. Överslag: 160 / 4 = 40, så var och en får ungefär 40.","156 stickers are shared equally among 4 friends. Estimate: 160 ÷ 4 = 40, so each one gets about 40.","نريد أن نقسم 156 ملصقًا بالتساوي على 4 أصدقاء. نقدّر: 160 ÷ 4 = 40، إذن يأخذ كل واحد نحو 40."),
  draw:()=>{const st=[];for(let i=0;i<14;i++)st.push([140+(i%7)*40+(i>6?20:0),95+Math.floor(i/7)*42]);
   return[A.wipe(),A.p(st.map(([x,y])=>{let d="";for(let k=0;k<5;k++){const t=(-90+k*144)*Math.PI/180,t2=(-90+(k+1)*144)*Math.PI/180;d+=R.line(x+14*Math.cos(t),y+14*Math.sin(t),x+14*Math.cos(t2),y+14*Math.sin(t2),.1)}return d}).join(""),"o",3),
    A.tx(L(t3("156 st","156","156")),560,125,48,"o"),A.p([0,1,2,3].map(i=>head(190+i*140,230,26)).join(""),"k",3.5),...[0,1,2,3].map(i=>qt("?",190+i*140,300,34,"g")),
    A.tx(`156 ${DIVS()} 4 = ?`,400,375,52),A.tx(`${L(t3("överslag:","estimate:","التقدير:"))} 160 ${DIVS()} 4 = 40`,400,450,38,"b")]}},
 {say:t3("Vi ställer upp med kort division. Talet vi delar, 156, står under strecket och 4 till vänster. Svaret skriver vi ovanför.","We set it up as short division. The number we divide, 156, goes under the line and 4 goes on the left. The answer goes on top.","نكتبها بطريقة القسمة القصيرة: العدد المقسوم 156 تحت الخط، والمقسوم عليه 4 على اليسار، والناتج نكتبه في الأعلى."),
  draw:()=>{const o=kDiv(156,4);return[A.wipe(),A.tx(`156 ${DIVS()} 4`,400,60,44),...o.slice(0,o.findIndex(a=>a.m==="k0"))]}},
 {say:t3("4 går inte i 1, så vi tar 15. 15 / 4 = 3, rest 3. Trean skriver vi ovanför, och resten 3 som en liten siffra framför 6:an.","4 doesn't go into 1, so we take 15. 15 ÷ 4 = 3, remainder 3. We write 3 on top, and the remainder 3 as a small digit in front of the 6.","4 لا يدخل في 1، فنأخذ 15. 15 ÷ 4 = 3 والباقي 3. نكتب 3 في الأعلى، ونكتب الباقي 3 رقمًا صغيرًا أمام 6."),
  draw:()=>{const o=kDiv(156,4);return o.slice(o.findIndex(a=>a.m==="k0"),o.findIndex(a=>a.m==="k1"))}},
 {say:t3("Nu står det 36. 36 / 4 = 9, och vi skriver 9 ovanför. Svaret är 39.","Now it says 36. 36 ÷ 4 = 9, and we write 9 on top. The answer is 39.","صار العدد 36. 36 ÷ 4 = 9، ونكتب 9 في الأعلى. الناتج 39."),
  draw:()=>{const o=kDiv(156,4);return o.slice(o.findIndex(a=>a.m==="k1"),o.findIndex(a=>a.m==="chk"))}},
 {say:t3("Kontrollera med multiplikation: 4 · 39 = 156. Det stämmer! Varje kompis får 39 klistermärken.","Check with multiplication: 4 × 39 = 156. It matches! Each friend gets 39 stickers.","نتحقق بالضرب: 4 × 39 = 156. صحيح! يأخذ كل صديق 39 ملصقًا."),
  draw:()=>{const o=kDiv(156,4);return o.slice(o.findIndex(a=>a.m==="chk"))}},
 {say:t3("Och om det var 158 klistermärken? Då blir det 38 / 4 = 9, rest 2. Svaret är 39, rest 2: två klistermärken blir över.","And what if there were 158 stickers? Then 38 ÷ 4 = 9, remainder 2. The answer is 39 remainder 2: two stickers are left over.","وماذا لو كانت 158 ملصقًا؟ عندها 38 ÷ 4 = 9 والباقي 2. الناتج 39 والباقي 2: يبقى ملصقان."),
  draw:()=>[A.wipe(),A.tx(`158 ${DIVS()} 4`,400,60,44),...kDiv(158,4)]}
]};
/* the long-division steps of a by d: number of carries and whether a 0 appears inside the quotient */
const kInfo=(a,d)=>{const s=String(a);let rem=0,started=false,carries=0,zero=false;
 for(let i=0;i<s.length;i++){const cur=rem*10+(+s[i]);if(!started&&cur<d&&i<s.length-1){rem=cur;continue}started=true;const q=Math.floor(cur/d);if(!q)zero=true;rem=cur%d;if(rem&&i<s.length-1)carries++}
 return{carries,zero}};
const SCT=[
 [(a,d)=>t3(`${a} klistermärken delas lika mellan ${d} kompisar.`,`${a} stickers are shared equally among ${d} friends.`,`عدد الملصقات ${a}، وعدد الأصدقاء ${d}.`),t3("Hur många får var och en?","How many does each one get?","كم ملصقًا يأخذ كل صديق؟")],
 [(a,d)=>t3(`${d} syskon delar lika på ${a} kr.`,`${d} siblings share ${a} kr equally.`,`عدد الإخوة ${d}، ويتقاسمون ${a} كرونة بالتساوي.`),t3("Hur mycket får var och en?","How much does each one get?","كم كرونة يأخذ كل واحد؟")]];
const SCT2=[(a,d)=>t3(`${a} kulor delas lika i ${d} påsar.`,`${a} marbles are shared equally into ${d} bags.`,`عدد الكرات الزجاجية ${a}، وعدد الأكياس ${d}.`),t3("Hur många i varje påse? Hur många blir över?","How many in each bag? How many are left?","كم كرة في كل كيس؟ وكم يبقى؟")];
const sack=(x,y)=>`M${x-9},${y-18}Q${x-34},${y-2} ${x-24},${y+20}Q${x},${y+34} ${x+24},${y+20}Q${x+34},${y-2} ${x+9},${y-18}Z`+`M${x-9},${y-18}L${x-14},${y-30}M${x+9},${y-18}L${x+14},${y-30}M${x-12},${y-20}H${x+12}`;
LESSONS.push({id:"shortdiv",subject:"math",grades:"5",kind:"wb",
 title:t3("Kort division","Short division","القسمة القصيرة"),
 icon:ICO(`<g ${CV}><text x="150" y="58" font-size="40" fill="#1e9e5a">3</text><text x="196" y="58" font-size="40" fill="#1e9e5a">9</text><text x="76" y="128" font-size="46" fill="#2257c9">4</text><text x="120" y="128" font-size="46">1</text><text x="160" y="128" font-size="46">5</text><text x="214" y="128" font-size="46">6</text><text x="188" y="104" font-size="24" fill="#d63b2f">3</text></g><path d="M100 76V140M100 76H238" stroke="#1d2433" stroke-width="3.5"/><text x="160" y="170" ${CV} font-size="26" fill="#2257c9">4 · 39 = 156 ✓</text>`),
 steps:SDIV.steps,mount:wbMount(SDIV),
 gen(level){const D=DIVS();let a,d;
  if(level===0){d=rint(2,4);const m=[0,1,2,3,4,5,6,7,8,9].filter(x=>x%d===0);let ds;do{ds=[pick(m.filter(x=>x)),pick(m),pick(m)]}while(ds.filter(x=>!x).length>1);a=+ds.join("")}
  else if(level===1){let I;do{d=rint(3,9);a=d*rint(Math.ceil(100/d),Math.floor(999/d));I=kInfo(a,d)}while(!I.carries||I.zero)}
  else{let I;do{d=rint(3,9);a=rint(100,999);I=kInfo(a,d)}while(a%d===0||I.zero||Math.floor(a/d)<10)}
  if(level===1&&rint(0,3)===0){const ra=Math.max(10*d,Math.round(a/(10*d))*10*d),est=ra/d,ops=shuffle([est,est*10,est/10]);
   return{kind:"choice",opts:ops.map(fmt),ans:ops.indexOf(est),show:String(est),q:[A.wipe(),A.tx(L(t3("Gör ett överslag. Ungefär hur mycket är","Estimate. About how much is","قدّر الناتج. كم يساوي تقريبًا")),400,110,38),A.tx(`${a} ${D} ${d} ≈ ?`,400,270,84)],
    sol:[A.wipe(),A.tx(`${a} ${D} ${d} ≈ ?`,400,70,48),A.tx(L(t3(`Välj ett tal nära ${a} som är lätt att dela med ${d}.`,`Pick a number close to ${a} that is easy to divide by ${d}.`,`اختر عددًا قريبًا من ${a} تسهل قسمته على ${d}.`)),400,150,30,"b"),mark(A.tx(L(t3(`${ra} ligger nära ${a}`,`${ra} is close to ${a}`,`${ra} قريب من ${a}`)),400,230,42,"b"),"k0"),mark(A.tx(`${ra} ${D} ${d} = ${est}`,400,310,48),"k1"),A.hl(250,350,300,72),mark(A.tx(`${a} ${D} ${d} ≈ ${est}`,400,402,50,"g"),"ans")]}}
  const q=Math.floor(a/d),r=a%d,pic=level<2?A.p(Array.from({length:d},(_,i)=>head(400+(i-(d-1)/2)*74,430,24)).join(""),"k",3.5):A.p(Array.from({length:d},(_,i)=>sack(400+(i-(d-1)/2)*74,430)).join(""),"o",3.5);
  const ct=level<2?pick(SCT):SCT2;
  const q0=rint(0,3)?[A.wipe(),A.tx(L(ct[0](a,d)),400,90,34),A.tx(L(ct[1]),400,145,34),A.tx(`${a} ${D} ${d} = ?`,400,300,80),pic]
   :[A.wipe(),A.tx(L(level<2?t3("Beräkna kvoten med kort division:","Work out the quotient with short division:","احسب خارج القسمة بالقسمة القصيرة:"):t3("Beräkna kvoten och resten:","Work out the quotient and the remainder:","احسب خارج القسمة والباقي:")),400,130,40),A.tx(`${a} ${D} ${d}`,400,290,90)];
  const sol=[A.wipe(),A.tx(`${a} ${D} ${d}`,400,60,44),...kDiv(a,d)];
  if(level<2)return{kind:"num",ans:q,show:String(q),q:q0,sol};
  return{kind:"pair",ans:[q,r],labels:[t3("svar","answer","الناتج"),REST2],show:`${q} ${L(REST2)} ${r}`,q:q0,sol}}
});

/* ---------------------------------------------------------------
   "I don't get it" scenes and hints
   --------------------------------------------------------------- */
Object.assign(HELPX,{
 big5:[{say:t3("Ett stort tal läser du i två delar. Läs gruppen till vänster och säg tusen, läs sedan resten: 247 365 är tvåhundrafyrtiosjutusen trehundrasextiofem.","Read a big number in two parts. Read the left group and say thousand, then read the rest: 247,365 is two hundred and forty-seven thousand, three hundred and sixty-five.","اقرأ العدد الكبير على جزأين: اقرأ المجموعة اليسرى وقل «ألف»، ثم اقرأ الباقي: 247365 هو مئتان وسبعة وأربعون ألفًا وثلاثمئة وخمسة وستون."),
  draw:()=>[A.tx(lang==="en"?"247,":"247",360,200,110,"b","end"),A.tx("365",440,200,110,"r","start"),A.loop(282,166,104,66,"b"),A.loop(522,166,104,66,"r"),
   A.arrow(282,244,282,290,"b"),A.arrow(522,244,522,290,"r"),A.tx(L(t3("247 tusen","247 thousand","247 ألفًا")),282,340,44,"b"),A.tx("365",522,340,44,"r"),
   ...(lang==="en"?[A.tx("two hundred and forty-seven thousand,",400,420,30),A.tx("three hundred and sixty-five",400,462,30)]:[A.tx(L(t3("tvåhundrafyrtiosjutusen trehundrasextiofem","","مئتان وسبعة وأربعون ألفًا وثلاثمئة وخمسة وستون")),400,440,30)])]},
  {say:t3("Hur mycket är en miljon? En stor arena rymmer 50 000 personer. Det behövs 20 fulla arenor för att få en miljon!","How much is a million? A big arena holds 50,000 people. You need 20 full arenas to make one million!","كم هو المليون؟ يتسع ملعب كبير لـ 50000 شخص. نحتاج إلى 20 ملعبًا ممتلئًا لنحصل على مليون!"),
  draw:()=>{const P=[];for(let r=0;r<4;r++)for(let c=0;c<5;c++)P.push([110+c*145,80+r*78]);
   return[A.p(P.map(([x,y])=>ell(x,y,62,30)).join(""),"o",3.5),...P.map(([x,y])=>qt(fmt(50000),x,y+8,22,"k")),A.hl(170,392,460,66),A.tx(`20 ${MUL()} ${fmt(50000)} = ${fmt(1000000)}`,400,440,44,"g")]}}],
 neg:[{say:t3("Tänk på en hiss. Entréplanet är 0 och källarvåningarna under är −1 och −2. Från −2 åker du 3 våningar upp och kommer till våning 1.","Think of a lift. The ground floor is 0 and the basement floors below are −1 and −2. From −2 you go up 3 floors and reach floor 1.",`فكّر في المصعد: الطابق الأرضي هو 0، وطوابق القبو تحته ${ISO("−1")} و${ISO("−2")}. من الطابق ${ISO("−2")} تصعد 3 طوابق فتصل إلى الطابق 1.`),
  draw:()=>{const fy=f=>290-f*58;return[A.hatch(`M110,320H300V470H110Z`,"o"),A.hatch(`M500,320H690V470H500Z`,"o"),A.p(R.rect(300,58,200,378,.3)+R.line(300,58,400,14,.2)+R.line(400,14,500,58,.2)+[3,2,1,0,-1].map(f=>R.line(300,fy(f)+30,500,fy(f)+30,.2)).join(""),"k",4),A.p(R.line(100,320,700,320,.3),"g",5),
   ...[3,2,1,0,-1,-2].map(f=>A.tx(ng(f),400,fy(f)+12,40,f<0?"b":f>0?"r":"k")),A.tx(L(t3("marken","ground","الأرض")),190,306,30,"g"),A.tx(L(t3("källare","basement","القبو")),190,400,30,"o"),
   ...[0,1,2].flatMap(i=>[A.arrow(525,fy(-2+i)-2,525,fy(-1+i)+2,"g",18),qt(i+1,566,fy(-1+i)+10,28,"g")]),A.tx("−2 + 3 = 1",660,180,44,"g")]}},
  {say:t3("Ju kallare det är, desto mindre är talet. −8 °C är kallare än −3 °C, så −8 är mindre än −3.","The colder it is, the smaller the number. −8 °C is colder than −3 °C, so −8 is less than −3.",`كلما كان الجو أبرد كان العدد أصغر. ${ISO("−8 °C")} أبرد من ${ISO("−3 °C")}، لذلك ${ISO("−8")} أصغر من ${ISO("−3")}.`),
  draw:()=>{const T1=thermo(-10,10,170,60,360,-8),T2=thermo(-10,10,400,60,360,-3);return[...T1.o,...T2.o,A.tx(dg(-8),170,472,40,"b"),A.tx(dg(-3),400,472,40,"b"),
   A.tx(L(t3("kallare","colder","أبرد")),640,140,40,"b"),A.p(flake(640,210,22),"b",3.5),A.hl(520,290,240,70),A.tx("−8 < −3",640,345,58,"g")]}}],
 colmul:[{say:t3("Tänk på pengar. 3 biljetter för 47 kr: dela 47 i 40 kr och 7 kr. 3 · 40 = 120 och 3 · 7 = 21. Tillsammans blir det 141 kr.","Think of money. 3 tickets at 47 kr: split 47 into 40 kr and 7 kr. 3 × 40 = 120 and 3 × 7 = 21. Together that makes 141 kr.","فكّر في النقود. 3 تذاكر سعر كل منها 47 كرونة: جزّئ 47 إلى 40 و7. 3 × 40 = 120 و3 × 7 = 21. المجموع 141 كرونة."),
  draw:()=>{const M=MUL(),T=[],O=[];for(let r=0;r<3;r++){for(let i=0;i<4;i++)T.push([90+i*52,90+r*78]);for(let i=0;i<7;i++)O.push([380+i*38,90+r*78])}
   return[A.p(coinsP(T,22),"b",3.5),...T.map(([x,y])=>qt("10",x,y+8,20,"b")),A.p(coinsP(O,15),"r",3.5),...O.map(([x,y])=>qt("1",x,y+7,20,"r")),
    ...[0,1,2].map(r=>qt("47 kr",700,98+r*78,30)),A.tx(`3 ${M} 40 = 120`,168,350,36,"b"),A.tx(`3 ${M} 7 = 21`,494,350,36,"r"),A.hl(220,392,360,66),A.tx("120 + 21 = 141 kr",400,440,46,"g")]}}],
 shortdiv:[{say:t3("Dela 156 kr lika mellan 4. Hundralappen räcker inte till 4, så vi växlar den till 10 tiokronor. Nu finns 15 tiokronor: var och en får 3, och 3 blir över.","Share 156 kr equally among 4. The hundred note can't go round 4 people, so we change it into 10 ten-coins. Now there are 15 ten-coins: each gets 3, and 3 are left.","نقسم 156 كرونة بالتساوي على 4. ورقة المئة لا تكفي 4 أشخاص، فنصرفها إلى 10 قطع من فئة العشرة. صار عندنا 15 قطعة من فئة العشرة: يأخذ كل واحد 3، ويبقى 3."),
  draw:()=>{const C=[];for(let i=0;i<4;i++)for(let k=0;k<3;k++)C.push([100+i*150+(k-1)*42,300]);const left=[[700,250],[700,300],[700,350]];
   return[A.p(R.rect(60,50,120,64,.3),"g",4),qt("100",120,92,30,"g"),A.arrow(190,82,250,82,"k"),A.tx(L(t3("10 tiokronor","10 ten-coins","10 قطع من فئة العشرة")),360,92,30),
    A.tx(L(t3("+ 5 tiokronor = 15 tiokronor","+ 5 ten-coins = 15 ten-coins","+ 5 قطع = 15 قطعة")),400,150,30,"b"),
    A.p([0,1,2,3].map(i=>head(100+i*150,225,24)).join(""),"k",3.5),A.p(coinsP(C,19)+coinsP(left,19),"b",3),...C.concat(left).map(([x,y])=>qt("10",x,y+7,20,"b")),A.loop(700,300,38,86,"r"),
    A.tx(L(t3("kvar","left","يبقى")),700,420,28,"r"),A.tx(lang==="ar"?"15 ÷ 4 = 3 والباقي 3":`15 ${DIVS()} 4 = 3, ${L(REST2)} 3`,330,420,40,"g")]}},
  {say:t3("De 3 tiokronorna växlar vi till 30 enkronor. Med de 6 enkronorna blir det 36, och var och en får 9. Alltså får var och en 39 kr.","We change the 3 ten-coins into 30 one-coins. With the 6 one-coins that makes 36, and each gets 9. So each one gets 39 kr.","نصرف القطع الثلاث من فئة العشرة إلى 30 قطعة من فئة الواحد، ومع القطع الست يصبح المجموع 36، فيأخذ كل واحد 9. إذن يأخذ كل واحد 39 كرونة."),
  draw:()=>{const T=[],O=[];for(let i=0;i<4;i++){for(let k=0;k<3;k++)T.push([100+i*190+(k-1)*42,200]);for(let k=0;k<9;k++)O.push([100+i*190+(k%3-1)*30,256+Math.floor(k/3)*30])}
   return[A.tx(L(t3("30 kr + 6 kr = 36 kr","30 kr + 6 kr = 36 kr","30 + 6 = 36")),400,60,36),A.tx(`36 ${DIVS()} 4 = 9`,400,112,38,"r"),A.p([0,1,2,3].map(i=>head(100+i*190,150,22)).join(""),"k",3.5),
    A.p(coinsP(T,19),"b",3),...T.map(([x,y])=>qt("10",x,y+7,20,"b")),A.p(coinsP(O,12),"r",3),...[0,1,2,3].map(i=>qt("39 kr",100+i*190,388,30,"g")),A.hl(250,410,300,64),A.tx(L(t3("39 kr var","39 kr each","39 كرونة لكل واحد")),400,456,42,"g")]}}]
});
Object.assign(HINTSX,{
 big5:[{say:t3("Skriv varje del i sin kolumn. Saknas en del skriver du en nolla där.","Put each part in its column. If a part is missing, write a zero there.","ضع كل جزء في عموده. وإذا كان جزء ناقصًا فاكتب صفرًا مكانه."),cut:upTo("ans")},
  {say:t3("Titta i vilken kolumn siffran står. Jämför du två tal: gå från vänster tills siffrorna är olika.","Look at which column the digit is in. If you compare two numbers, go from the left until the digits differ.","انظر في أي عمود يقف الرقم. وإذا كنت تقارن عددين فابدأ من اليسار حتى تجد رقمين مختلفين."),cut:upTo("ans")},
  {say:t3("Titta på siffran efter den plats du avrundar till: 0 till 4 nedåt, 5 till 9 uppåt.","Look at the digit after the place you round to: 0 to 4 round down, 5 to 9 round up.","انظر إلى الرقم الذي يلي المنزلة التي تقرّب إليها: من 0 إلى 4 للأسفل، ومن 5 إلى 9 للأعلى."),cut:upTo("ans")}],
 neg:[{say:t3("Hitta närmaste tal på skalan och räkna strecken därifrån. Varje streck är 1 grad.","Find the nearest number on the scale and count the marks from there. Each mark is 1 degree.","جد أقرب عدد على التدريج وعُدّ الخطوط من عنده. كل خط درجة واحدة."),cut:upTo("ans")},
  {say:t3("Räkna i två hopp: först till 0, sedan resten.","Count in two jumps: first to 0, then the rest.","احسب على قفزتين: أولًا إلى 0، ثم الباقي."),cut:upTo("ans")},
  {say:t3("Räkna stegen från den kallare temperaturen upp till 0, sedan vidare. Lägg ihop stegen.","Count the steps from the colder temperature up to 0, then on. Add the steps.","عُدّ الخطوات من درجة الحرارة الأبرد حتى 0، ثم تابع. اجمع الخطوات."),cut:upTo("ans")}],
 colmul:[{say:t3("Börja med entalen. Blir det 10 eller mer skriver du entalssiffran och sätter tiotalet som en liten minnessiffra.","Start with the ones. If it is 10 or more, write the ones digit and put the ten as a small carry.","ابدأ بالآحاد. إذا كان الناتج 10 أو أكثر فاكتب رقم الآحاد وضع العشرة رقمًا صغيرًا محمولًا."),cut:upTo("s0")},
  {say:t3("Multiplicera en siffra i taget från höger. Glöm inte att lägga till minnessiffran.","Multiply one digit at a time from the right. Don't forget to add the carry.","اضرب رقمًا واحدًا في كل مرة من اليمين، ولا تنسَ أن تضيف الرقم المحمول."),cut:upTo("s1")},
  {say:t3("Räkna först gånger entalet, sedan gånger tiotalet. Lägg ihop de två svaren.","First multiply by the ones digit, then by the tens. Add the two answers.","اضرب أولًا في رقم الآحاد، ثم في العشرات، واجمع الناتجين."),cut:upTo("s1")}],
 shortdiv:[{say:t3("Dela en siffra i taget från vänster och skriv svaret ovanför varje siffra.","Divide one digit at a time from the left and write each answer above the digit.","اقسم رقمًا واحدًا في كل مرة من اليسار، واكتب الناتج فوق كل رقم."),cut:upTo("k0")},
  {say:t3("Blir det något över, skriver du det som en liten siffra framför nästa siffra.","If something is left over, write it as a small digit in front of the next digit.","إذا بقي شيء فاكتبه رقمًا صغيرًا أمام الرقم التالي."),cut:upTo("k1")},
  {say:t3("Dela som vanligt. Det som blir över efter sista siffran är resten.","Divide as usual. What is left after the last digit is the remainder.","اقسم كالمعتاد، وما يبقى بعد الرقم الأخير هو الباقي."),cut:upTo("k1")}]
});
}


/* ===== m5b.js ===== */
/* =====================================================================
   YEAR 5 MATHS (m5b): equivalent fractions, fraction of a number and
   mixed numbers, hundredths, percent. Everything is inside one block so
   the helper names cannot clash with other Year 5 lesson files.
   ===================================================================== */
{
const gcd=(a,b)=>b?gcd(b,a%b):a, lcm=(a,b)=>a*b/gcd(a,b);
const OF=t3("av","of","من");
const pct=n=>lang==="sv"?`${n} %`:`${n}%`;
const LRI=s=>"⁦"+s+"⁩";  /* keeps "1 3/4" in order inside Arabic speech */
/* ---------- layout: a row of fractions, mixed numbers and words, centred on (cx, y = fraction line) ---------- */
const fwid=(n,d,s)=>Math.max(String(n).length,String(d).length)*s*.42+s*.3;
const twid=(t,s)=>{t=String(t);return /[؀-ۿ]/.test(t)?t.length*s*.5+s*.2:t.length*s*.44};
const mwid=(w,n,d,s)=>String(w).length*s*.62+s*.22+fwid(n,d,s);
const mixed=(w,n,d,x,y,s,c="k")=>{const ww=String(w).length*s*.62,x0=x-mwid(w,n,d,s)/2;return[A.tx(w,x0+ww/2,y+s*.5,s*1.4,c),...A.frac(n,d,x0+ww+s*.22+fwid(n,d,s)/2,y,s,c)]};
/* items: ["f",n,d,c] | ["m",w,n,d,c] | ["t",text,c]; rtl=true mirrors the order in Arabic (rows that contain words) */
const row=(items,cx,y,s,rtl=false)=>{const g=s*.3,ws=items.map(it=>it[0]==="f"?fwid(it[1],it[2],s):it[0]==="m"?mwid(it[1],it[2],it[3],s):twid(it[1],s));
 const tot=ws.reduce((a,b)=>a+b,0)+g*(items.length-1),ord=items.map((_,i)=>i);if(rtl&&lang==="ar")ord.reverse();
 let x=cx-tot/2;const pos=[];ord.forEach(i=>{pos[i]=x+ws[i]/2;x+=ws[i]+g});
 const out=items.map((it,i)=>it[0]==="f"?A.frac(it[1],it[2],pos[i],y,s,it[3]||"k"):it[0]==="m"?mixed(it[1],it[2],it[3],pos[i],y,s,it[4]||"k"):[A.tx(it[1],pos[i],y+s*.36,s,it[2]||"k")]);
 out.pos=pos;out.ws=ws;return out};
/* a/b = c/d with "·f" (or "/f") arrows over the numerators and under the denominators */
const eqArrows=(a,b,c,d,f,op,cx,y,s,c1,c2)=>{const r=row([["f",a,b,c1],["t","="],["f",c,d,c2]],cx,y,s),x1=r.pos[0]+r.ws[0]*.3,x2=r.pos[2]-r.ws[2]*.3,yt=y-s*.98,yb=y+s*1.02,lab=`${op} ${f}`;
 return{L:[...r[0],...r[1]],R:r[2],x:r.pos[2],w:r.ws[2],AR:[A.arrow(x1,yt,x2,yt,"r",-s*.42),A.tx(lab,cx,yt-s*.21-12,s*.6,"r"),A.arrow(x1,yb,x2,yb,"r",s*.42),A.tx(lab,cx,yb+s*.21+s*.56,s*.6,"r")]}};
/* ---------- pictures ---------- */
const prt=(x,y,w,h,n,from,k)=>`M${f1(x+w*from/n)},${y}h${f1(w*k/n)}v${h}h${f1(-w*k/n)}Z`;
const fbar=(x,y,w,h,n,k,c="b")=>[A.p(R.bar(x,y,w,h,n),"k",3.5),...(k?[A.hatch(prt(x,y,w,h,n,0,k),c)]:[])];
const fine=(x,y,w,h,n,L)=>{let d="";for(let i=1;i<L;i++)if((i*n)%L)d+=R.line(x+w*i/L,y+3,x+w*i/L,y+h-3,.2);return A.p(d,"#8a96b0",2)};
const sector=(cx,cy,r,n,k)=>{if(k>=n)return`M${cx-r},${cy}a${r},${r} 0 1,0 ${2*r},0a${r},${r} 0 1,0 ${-2*r},0Z`;const a2=-Math.PI/2+2*Math.PI*k/n;
 return`M${cx},${cy}L${cx},${cy-r}A${r},${r} 0 ${k/n>.5?1:0} 1 ${f1(cx+r*Math.cos(a2))},${f1(cy+r*Math.sin(a2))}Z`};
const pizza=(cx,cy,r,n,k,c="r")=>[pieLines(cx,cy,r,n),...(k?[A.hatch(sector(cx,cy,r,n,k),c)]:[])];
const sliceNums=(cx,cy,r,n,count,start,c,size)=>[...Array(count)].map((_,i)=>{const a=(-90+360*(i+.5)/n)*Math.PI/180;return qt(start+i,cx+Math.cos(a)*r*.6,cy+Math.sin(a)*r*.6+size*.35,size,c)});
const ell=(cx,cy,rx,ry)=>{let d="";for(let i=0;i<=72;i++){const t=i/72*Math.PI*2,k=1+jit(i,cx+cy)*.025;d+=(i?"L":"M")+f1(cx+Math.cos(t)*rx*k)+","+f1(cy+Math.sin(t)*ry*k)}return d+"Z"};
/* n plates with q sweets each */
const plates=(n,q,cy)=>{const pw=Math.min(220,740/n-14),cols=q<=3?q:q<=4?2:q<=6?3:q<=8?4:5,rows=Math.ceil(q/cols),sp=Math.min(n<4?32:26,(pw-34)/Math.max(1,cols-1)),ry=Math.max(44,(rows-1)*sp/2+32),cx=i=>400+(i-(n-1)/2)*(pw+14);
 const P=[...Array(n)].map((_,i)=>ell(cx(i),cy,pw/2,ry));
 const pts=i=>[...Array(q)].map((_,j)=>{const r=Math.floor(j/cols),c=j%cols,inRow=Math.min(cols,q-r*cols);return[cx(i)+(c-(inRow-1)/2)*sp,cy+(r-(rows-1)/2)*sp]});
 return{all:A.p(P.join(""),"k",3.5),plate:i=>P[i],dots:i=>A.p(dots(pts(i)),"o",n<4?18:15),cx,ry}};
/* 10 x 10 grid, k squares hatched column by column */
const gridL=(x,y,s)=>{let g="";for(let i=1;i<10;i++)g+=`M${f1(x+i*s)},${y}v${10*s}M${x},${f1(y+i*s)}h${10*s}`;return[A.p(R.rect(x,y,10*s,10*s,.4),"k",4),A.p(g,"#9aa8c4",1.6)]};
const shade=(x,y,s,k,c="b",c2)=>{const C=Math.floor(k/10),r=k%10,o=[];if(C)o.push(A.hatch(`M${x},${y}h${f1(C*s)}v${f1(10*s)}h${f1(-C*s)}Z`,c));if(r)o.push(A.hatch(`M${f1(x+C*s)},${y}h${f1(s)}v${f1(r*s)}h${f1(-s)}Z`,c2||c));return o};
const grid=(x,y,s,k,c,c2)=>[...gridL(x,y,s),...(k?shade(x,y,s,k,c,c2):[])];
const roof=(x,w,y,label,size=34,c="k")=>[A.p(R.line(x,y+16,x,y,.2)+R.line(x,y,x+w,y,.3)+R.line(x+w,y,x+w,y+16,.2),c,3),A.tx(label,x+w/2,y-12,size,c)];
const tag=(x,y,w,h)=>A.p(`M${x},${y}L${x+w},${y}L${x+w+h*.45},${y+h/2}L${x+w},${y+h}L${x},${y+h}Z`+R.circ(x+w+h*.12,y+h/2,10),"o",4.5);
/* Arabic number agreement for tenths / hundredths */
const arCnt=(n,one,two,pl,acc)=>n===1?one:n===2?two:n<=10?`${n} ${pl}`:`${n} ${acc}`;
const TEN=n=>t3(n===1?"1 tiondel":`${n} tiondelar`,n===1?"1 tenth":`${n} tenths`,arCnt(n,"عُشر واحد","عُشران","أعشار","عُشرًا"));
const HUN=n=>t3(n===1?"1 hundradel":`${n} hundradelar`,n===1?"1 hundredth":`${n} hundredths`,arCnt(n,"جزء واحد من مئة","جزآن من مئة","أجزاء من مئة","جزءًا من مئة"));
const idx=(a,t)=>a.findIndex(x=>x.t===t);

/* =================== 1. Equivalent fractions =================== */
const FQ={steps:[
 {say:t3("Här är en chokladkaka delad i 2 lika delar. Vi tar den ena: 1/2.","Here is a chocolate bar cut into 2 equal parts. We take one of them: 1/2.","هذا لوح شوكولاتة مقسوم إلى جزأين متساويين. نأخذ أحدهما: 1/2."),
  draw:()=>[A.wipe(),...fbar(230,50,440,64,2,1,"b"),...A.frac(1,2,140,82,40,"b")]},
 {say:t3("Delar vi varje bit i två blir det 2/4. Delar vi igen blir det 4/8. Det är lika mycket choklad, så bråken är likvärdiga.","If we cut every piece in two, we get 2/4. Cut again and we get 4/8. It is the same amount of chocolate, so the fractions are equivalent.","إذا قسمنا كل قطعة إلى قطعتين نحصل على 2/4، وإذا قسمنا مرة أخرى نحصل على 4/8. كمية الشوكولاتة نفسها، إذن هذه الكسور متكافئة."),
  draw:()=>[...fbar(230,150,440,64,4,2,"g"),...A.frac(2,4,140,182,40,"g"),...fbar(230,250,440,64,8,4,"r"),...A.frac(4,8,140,282,40,"r"),
   A.p(R.dashed(450,32,450,336),"k",3),A.hl(215,372,370,96),...row([["f",1,2,"b"],["t","="],["f",2,4,"g"],["t","="],["f",4,8,"r"]],400,412,52).flat()]},
 {say:t3("Att förlänga betyder att multiplicera täljaren och nämnaren med samma tal. Pizzan skärs i fler bitar, men det är lika mycket pizza: 1/2 = 4/8.","To expand a fraction, we multiply the numerator and the denominator by the same number. The pizza is cut into more pieces, but it is the same amount: 1/2 = 4/8.","توسيع الكسر يعني أن نضرب البسط والمقام في العدد نفسه. تُقطَّع البيتزا إلى قطع أكثر، لكن الكمية نفسها: 1/2 = 4/8."),
  draw:()=>{const E=eqArrows(1,2,4,8,4,MUL(),400,270,66,"b","g");return[A.wipe(),A.tx(L(t3("förlänga","expand","توسيع الكسر")),400,62,46,"r"),...pizza(135,270,100,2,1,"b"),...E.L,...pizza(665,270,100,8,4,"g"),...E.AR,...E.R]}},
 {say:t3("Att förkorta är tvärtom: vi dividerar täljaren och nämnaren med samma tal. 6/8 blir 3/4. Bitarna blir större, men mängden är densamma.","Simplifying is the opposite: we divide the numerator and the denominator by the same number. 6/8 becomes 3/4. The pieces get bigger, but the amount stays the same.","اختصار الكسر هو العكس: نقسم البسط والمقام على العدد نفسه. يصبح 6/8 هو 3/4. القطع تكبر، لكن الكمية تبقى نفسها."),
  draw:()=>{const E=eqArrows(6,8,3,4,2,DIVS(),400,360,62,"o","g");return[A.wipe(),...fbar(200,40,440,56,8,6,"o"),...A.frac(6,8,120,68,38,"o"),...fbar(200,120,440,56,4,3,"g"),...A.frac(3,4,120,148,38,"g"),
   A.p(R.dashed(530,26,530,190),"k",3),...E.L,...E.AR,...E.R,A.tx(L(t3("förkorta","simplify","اختصار الكسر")),660,370,40,"r")]}},
 {say:t3("Jämför 3/8 och 5/8. Samma nämnare betyder lika stora bitar. 5 bitar är mer än 3 bitar, så 5/8 > 3/8.","Compare 3/8 and 5/8. The same denominator means pieces of the same size. 5 pieces are more than 3 pieces, so 5/8 > 3/8.","قارن بين 3/8 و5/8. المقام نفسه يعني أن القطع متساوية في الحجم. 5 قطع أكثر من 3 قطع، إذن 5/8 > 3/8."),
  draw:()=>[A.wipe(),...fbar(200,60,440,64,8,3,"b"),...A.frac(3,8,120,92,42,"b"),...fbar(200,170,440,64,8,5,"g"),...A.frac(5,8,120,202,42,"g"),
   A.tx(L(t3("samma nämnare → jämför täljarna","same denominator → compare the numerators","المقام نفسه ← نقارن البسطين")),400,300,32),A.hl(250,345,300,115),...row([["f",5,8,"g"],["t",">"],["f",3,8,"b"]],400,395,64).flat()]},
 {say:t3("2/3 eller 3/4? Olika nämnare gör det svårt. Vi förlänger båda till tolftedelar: 2/3 = 8/12 och 3/4 = 9/12. Nu syns det: 3/4 är störst.","2/3 or 3/4? Different denominators make it hard. We expand both to twelfths: 2/3 = 8/12 and 3/4 = 9/12. Now we can see it: 3/4 is bigger.","أيهما أكبر: 2/3 أم 3/4؟ المقامات المختلفة تصعّب المقارنة. نوسّع الكسرين إلى أجزاء من اثني عشر: 2/3 = 8/12 و3/4 = 9/12. الآن يتضح أن 3/4 هو الأكبر."),
  draw:()=>[A.wipe(),...fbar(150,60,360,60,3,2,"b"),...A.frac(2,3,85,90,40,"b"),...fbar(150,180,360,60,4,3,"g"),...A.frac(3,4,85,210,40,"g"),fine(150,60,360,60,3,12),fine(150,180,360,60,4,12),
   ...row([["f",2,3,"b"],["t","="],["f",8,12,"b"]],655,90,44).flat(),...row([["f",3,4,"g"],["t","="],["f",9,12,"g"]],655,210,44).flat(),
   A.hl(250,330,300,120),...row([["f",3,4,"g"],["t",">"],["f",2,3,"b"]],400,380,62).flat()]}
]};
/* bars + arrow board used by level 0 and 1 */
function fqBoard(top,a,b,c,d,f,op,big,smallTop){/* a/b -> c/d ; bars: first a/b, then c/d */
 const x=140,w=520,E=eqArrows(a,b,c,d,f,op,400,355,66,"b","g"),o=[A.wipe(),...top,...fbar(x,100,w,54,b,a,"b"),A.p(R.bar(x,172,w,54,d),"k",3.5),A.p(R.dashed(x+w*a/b,86,x+w*a/b,240),"r",3),...E.L,...E.AR];
 const hk=o.length;o.push(A.hatch(prt(x,172,w,54,d,0,c),"g"),A.hl(E.x-E.w/2-14,355-62,E.w+28,124),...E.R);return{sol:o,hk}}
LESSONS.push({id:"fraceq",subject:"math",grades:"5",kind:"wb",
 title:t3("Likvärdiga bråk","Equivalent fractions","الكسور المتكافئة"),
 icon:`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#fff"/><rect x="40" y="34" width="120" height="44" fill="#2257c9" fill-opacity=".3"/><rect x="40" y="34" width="240" height="44" fill="none" stroke="#1d2433" stroke-width="3"/><path d="M160 34V78" stroke="#1d2433" stroke-width="3"/><rect x="40" y="104" width="120" height="44" fill="#1e9e5a" fill-opacity=".3"/><rect x="40" y="104" width="240" height="44" fill="none" stroke="#1d2433" stroke-width="3"/><path d="M100 104V148M160 104V148M220 104V148" stroke="#1d2433" stroke-width="3"/><path d="M160 22V160" stroke="#d63b2f" stroke-width="3" stroke-dasharray="7 6"/></svg>`,
 steps:FQ.steps,mount:wbMount(FQ),
 gen(level){
  if(level===0&&rint(0,2)){let m,k,f;do{m=rint(2,6);k=rint(1,m-1);f=rint(2,5)}while(gcd(k,m)>1||m*f>24);
   const N=k*f,D=m*f,miss=rint(0,3)===0;/* miss: the denominator is missing */
   const it=sz=>[["f",k,m],["t","="],["f",miss?N:"?",miss?"?":D]];
   const B=fqBoard(row(it(),400,46,34).flat(),k,m,N,D,f,MUL());
   return{kind:"num",ans:miss?D:N,show:String(miss?D:N),hk:B.hk,q:[A.wipe(),A.tx(L(t3("Vilket tal saknas?","Which number is missing?","ما العدد الناقص؟")),400,80,42),...row(it(),400,255,90).flat()],sol:B.sol}}
  if(level===0){let b,a,f;do{b=rint(2,6);a=rint(1,b-1);f=rint(2,4)}while(gcd(a,b)>1||b*f>24);
   const N=a*f,D=b*f,ops=shuffle([`${N}/${D}`,`${a+f}/${b+f}`,`${N}/${b+1===D?b+2:b+1}`]),B=fqBoard(row([["f",a,b],["t","="],["f",N,D]],400,46,34).flat(),a,b,N,D,f,MUL());
   return{kind:"choice",opts:ops,ans:ops.indexOf(`${N}/${D}`),show:`${N}/${D}`,hk:B.hk,q:[A.wipe(),A.tx(L(t3("Vilket bråk är lika stort som","Which fraction is equal to","أي كسر يساوي")),400,90,42),...A.frac(a,b,400,250,100)],sol:B.sol}}
  if(level===1){let b,a,f;do{b=rint(2,6);a=rint(1,b-1);f=rint(2,5)}while(gcd(a,b)>1||b*f>24);
   const N=a*f,D=b*f,B=fqBoard(row([["t",L(t3("Förkorta","Simplify","اختصر")),"k"],["f",N,D]],400,46,34,true).flat(),N,D,a,b,f,DIVS());
   return{kind:"frac",ans:[a,b],show:`${a}/${b}`,hk:B.hk,q:[A.wipe(),A.tx(L(t3("Förkorta så långt det går:","Simplify as far as you can:","اختصر الكسر إلى أبسط صورة:")),400,90,42),...A.frac(N,D,400,270,100)],sol:B.sol}}
  const dens=[2,3,4,5,6,8,10,12];let a,b,c,d;
  do{b=pick(dens);d=rint(0,4)?pick(dens):b;a=rint(1,b-1);c=rint(1,d-1)}while(a*d===b*c||lcm(b,d)>24||gcd(a,b)>1||gcd(c,d)>1);
  const Lc=lcm(b,d),A1=a*Lc/b,C1=c*Lc/d,first=a/b>c/d,o=[A.wipe(),...A.frac(a,b,85,90,40,"b"),...A.frac(c,d,85,210,40,"g"),A.p(R.bar(150,60,360,60,b),"k",3.5),A.p(R.bar(150,180,360,60,d),"k",3.5)];
  if(b!==d)o.push(fine(150,60,360,60,b,Lc),fine(150,180,360,60,d,Lc));
  const hk=o.length;
  o.push(A.hatch(prt(150,60,360,60,b,0,a),"b"),A.hatch(prt(150,180,360,60,d,0,c),"g"));
  if(b!==d){if(b!==Lc)o.push(...row([["f",a,b,"b"],["t","="],["f",A1,Lc,"b"]],655,90,44).flat());if(d!==Lc)o.push(...row([["f",c,d,"g"],["t","="],["f",C1,Lc,"g"]],655,210,44).flat())}
  else o.push(A.tx(`${a} ${a>c?">":"<"} ${c}`,655,165,48,"r"));
  o.push(A.hl(250,330,300,120),...row(first?[["f",a,b,"g"],["t",">"],["f",c,d,"g"]]:[["f",c,d,"g"],["t",">"],["f",a,b,"g"]],400,380,62).flat());
  return{kind:"choice",opts:[`${a}/${b}`,`${c}/${d}`],ans:first?0:1,show:first?`${a}/${b}`:`${c}/${d}`,hk,
   q:[A.wipe(),A.tx(L(t3("Vilket bråk är störst?","Which fraction is bigger?","أي الكسرين أكبر؟")),400,95,44),...A.frac(a,b,250,265,100),...A.frac(c,d,550,265,100)],sol:o}}
});

/* =================== 2. Fraction of a number, mixed numbers =================== */
const FO={steps:[
 {say:t3("Vi har 20 godisar. Hur många är 1/4 av 20? Nämnaren 4 säger att vi delar godisarna i 4 lika stora grupper.","We have 20 sweets. How many is 1/4 of 20? The denominator 4 tells us to share the sweets into 4 equal groups.","عندنا 20 حبة حلوى. كم يساوي 1/4 من 20؟ المقام 4 يخبرنا أن نوزّع الحلوى على 4 مجموعات متساوية."),
  draw:()=>{const T=row([["f",1,4,"b"],["t",L(OF)],["t","20"],["t","="],["t","5","g"]],400,58,46,true);return[A.wipe(),...T[0],...T[1],...T[2],A.p(dots([...Array(20)].map((_,i)=>[115+i*30,150])),"o",17)]}},
 {say:t3("Varje grupp får 20 / 4 = 5 godisar. En grupp är 1/4, så 1/4 av 20 = 5.","Each group gets 20 ÷ 4 = 5 sweets. One group is 1/4, so 1/4 of 20 = 5.","تحصل كل مجموعة على 20 ÷ 4 = 5 حبات. المجموعة الواحدة هي 1/4، إذن 1/4 من 20 = 5."),
  draw:()=>{const T=row([["f",1,4,"b"],["t",L(OF)],["t","20"],["t","="],["t","5","g"]],400,58,46,true),P=plates(4,5,290);
   return[A.arrow(400,172,400,222,"k"),P.all,...[0,1,2,3].map(P.dots),A.hatch(P.plate(0),"g"),A.tx(`20 ${DIVS()} 4 = 5`,400,435,50,"b"),...T[3],...T[4]]}},
 {say:t3("Hur mycket är 3/4 av 20? En grupp är 5, och vi tar 3 grupper: 3 · 5 = 15.","How much is 3/4 of 20? One group is 5, and we take 3 groups: 3 × 5 = 15.","كم يساوي 3/4 من 20؟ المجموعة الواحدة 5، ونأخذ 3 مجموعات: 3 × 5 = 15."),
  draw:()=>{const T=row([["f",3,4,"b"],["t",L(OF)],["t","20"],["t","="],["t","15","g"]],400,58,46,true),P=plates(4,5,215);
   return[A.wipe(),...T[0],...T[1],...T[2],P.all,...[0,1,2,3].map(P.dots),...[0,1,2].map(i=>A.hatch(P.plate(i),"b")),A.tx(`20 ${DIVS()} 4 = 5`,400,350,44),A.tx(`3 ${MUL()} 5 = 15`,400,425,50,"g"),...T[3],...T[4]]}},
 {say:t3("Här är en hel pizza och 3/4 av en till. Vi skriver 1 3/4 och säger en och tre fjärdedelar. Det kallas blandad form.","Here is one whole pizza and 3/4 of another. We write 1 3/4 and say one and three quarters. This is called a mixed number.",`هذه بيتزا كاملة و3/4 من بيتزا أخرى. نكتب ${LRI("1 3/4")} ونقرأ: واحد وثلاثة أرباع. ويسمّى هذا عددًا كسريًا.`),
  draw:()=>[A.wipe(),...pizza(165,200,110,4,4,"r"),...pizza(415,200,110,4,3,"r"),A.tx("1",165,360,40),...A.frac(3,4,415,350,36),...mixed(1,3,4,650,200,70,"b"),A.tx(L(t3("blandad form","mixed number","عدد كسري")),650,330,34,"b")]},
 {say:t3("Räkna alla fjärdedelar: 4 i den hela pizzan och 3 till. Det blir 7 fjärdedelar, alltså 1 3/4 = 7/4.","Count all the quarters: 4 in the whole pizza and 3 more. That makes 7 quarters, so 1 3/4 = 7/4.",`عُدّ كل الأرباع: 4 في البيتزا الكاملة و3 أخرى. المجموع 7 أرباع، إذن ${LRI("1 3/4 = 7/4")}.`),
  draw:()=>[...sliceNums(165,200,110,4,4,1,"k",32),...sliceNums(415,200,110,4,3,5,"k",32),A.hl(110,410,410,62),A.tx(`1 ${MUL()} 4 + 3 = 7`,315,455,46,"r"),...row([["t","="],["f",7,4,"g"]],640,440,58).flat()]},
 {say:t3("Åt andra hållet: 11/4. Fyra fjärdedelar blir en hel pizza. 11 = 4 + 4 + 3, alltså 2 hela pizzor och 3/4 till: 11/4 = 2 3/4.","The other way round: 11/4. Four quarters make one whole pizza. 11 = 4 + 4 + 3, so 2 whole pizzas and 3/4 more: 11/4 = 2 3/4.",`بالعكس: 11/4. كل أربعة أرباع تكوّن بيتزا كاملة. 11 = 4 + 4 + 3، إذن بيتزتان كاملتان و3/4: ${LRI("11/4 = 2 3/4")}.`),
  draw:()=>[A.wipe(),...pizza(160,160,100,4,4,"r"),...pizza(400,160,100,4,4,"r"),...pizza(640,160,100,4,3,"r"),...sliceNums(160,160,100,4,4,1,"k",30),...sliceNums(400,160,100,4,4,5,"k",30),...sliceNums(640,160,100,4,3,9,"k",30),
   A.tx("4 + 4 + 3 = 11",400,330,42),A.hl(250,370,300,112),...row([["f",11,4,"b"],["t","="],["m",2,3,4,"g"]],400,420,52).flat()]}
]};
LESSONS.push({id:"fracof",subject:"math",grades:"5",kind:"wb",
 title:t3("Bråk av ett antal och blandad form","Fraction of a number and mixed numbers","كسر من عدد والأعداد الكسرية"),
 icon:`<svg viewBox="0 0 320 180"><defs><pattern id="fo5h" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><line x1="2" y1="0" x2="2" y2="8" stroke="#d63b2f" stroke-width="3" stroke-opacity=".6"/></pattern></defs><rect width="320" height="180" fill="#fff"/><circle cx="90" cy="90" r="58" fill="url(#fo5h)" stroke="#1d2433" stroke-width="3.5"/><path d="M90 32V148M32 90H148" stroke="#1d2433" stroke-width="3"/><path d="M230 90V32A58 58 0 1 1 172 90Z" fill="url(#fo5h)"/><circle cx="230" cy="90" r="58" fill="none" stroke="#1d2433" stroke-width="3.5"/><path d="M230 32V148M172 90H288" stroke="#1d2433" stroke-width="3"/></svg>`,
 steps:FO.steps,mount:wbMount(FO),
 gen(level){const D=DIVS(),M=MUL();
  if(level===0){const n=rint(2,6),q=rint(2,10),N=n*q,it=[["f",1,n,"b"],["t",L(OF)],["t",N],["t","="],["t",q,"g"]],T=row(it,400,58,44,true),P=plates(n,q,235);
   const o=[A.wipe(),...T[0],...T[1],...T[2],P.all],hk=o.length;
   o.push(...[...Array(n)].map((_,i)=>P.dots(i)),A.hatch(P.plate(0),"g"),A.tx(`${N} ${D} ${n} = ${q}`,400,420,50,"b"),...T[3],...T[4]);
   return{kind:"num",ans:q,show:String(q),hk,q:[A.wipe(),A.tx(L(t3("Räkna ut:","Work it out:","احسب:")),400,95,42),...row([["f",1,n],["t",L(OF)],["t",N],["t","="],["t","?"]],400,260,84,true).flat()],sol:o}}
  if(level===1){let n,q,m;do{n=rint(3,8);q=rint(2,15);m=rint(2,n-1)}while(gcd(m,n)>1);
   const N=n*q,ans=m*q,T=row([["f",m,n,"b"],["t",L(OF)],["t",N],["t","="],["t",ans,"g"]],400,52,40,true),x=120,w=560;
   const o=[A.wipe(),...T[0],...T[1],...T[2],...roof(x,w,145,String(N),36),A.p(R.bar(x,165,w,70,n),"k",3.5),A.hatch(prt(x,165,w,70,n,0,m),"b")],hk=o.length;
   o.push(A.tx(`${N} ${D} ${n} = ${q}`,400,325,46),...[...Array(n)].map((_,i)=>qt(q,x+w*(i+.5)/n,213,32,i<m?"b":"k")),A.hl(250,370,300,70),A.tx(`${m} ${M} ${q} = ${ans}`,400,420,50,"g"),...T[3],...T[4]);
   if(rint(0,1)){const st=pick([[t3(`I klassen går ${N} elever. ${m}/${n} av dem cyklar till skolan.`,`There are ${N} pupils in the class. ${m}/${n} of them cycle to school.`,`عدد تلاميذ الصف ${N}، و${m}/${n} منهم يأتون إلى المدرسة بالدراجة.`),t3("Hur många elever cyklar?","How many pupils cycle?","كم تلميذًا يأتي بالدراجة؟")],
     [t3(`Olle har ${N} kr. Han använder ${m}/${n} av pengarna till en bok.`,`Olle has ${N} kr. He spends ${m}/${n} of the money on a book.`,`مع أولي ${N} كرونة، ويدفع ${m}/${n} منها ثمنًا لكتاب.`),t3("Hur mycket kostar boken?","How much does the book cost?","كم ثمن الكتاب؟")]]),s1=L(st[0]);
    return{kind:"num",ans,show:String(ans),hk,q:[A.wipe(),A.tx(s1,400,170,Math.min(38,760/(s1.length*.47))),A.tx(L(st[1]),400,250,40,"b")],sol:o}}
   return{kind:"num",ans,show:String(ans),hk,q:[A.wipe(),A.tx(L(pick([t3("Räkna ut:","Work it out:","احسب:"),t3("Beräkna:","Calculate:","احسب:")])),400,95,42),...row([["f",m,n],["t",L(OF)],["t",N],["t","="],["t","?"]],400,260,84,true).flat()],sol:o}}
  const w=rint(1,3),d=pick([2,3,4,5,6,8]);let n;do{n=rint(1,d-1)}while(gcd(n,d)>1);const N=w*d+n,P=w+1,r=Math.min(85,(740/P-24)/2),cx=i=>400+(i-(P-1)/2)*(2*r+24),cy=190;
  const o=[A.wipe(),...mixed(w,n,d,400,48,36,"b")];
  for(let i=0;i<P;i++){o.push(...pizza(cx(i),cy,r,d,i<w?d:n,"r"),...A.frac(i<w?d:n,d,cx(i),cy+r+42,34,i<w?"k":"r"))}
  const hk=o.length,F=row([["t",`${w} ${M} ${d} + ${n} = ${N}`,"r"],["t","  "],["f",N,d,"g"]],400,410,52);
  o.push(...F[0],A.arrow(F.pos[1]-22,410,F.pos[1]+22,410,"k"),A.hl(F.pos[2]-F.ws[2]/2-14,350,F.ws[2]+28,120),...F[2]);
  return{kind:"frac",ans:[N,d],show:`${N}/${d}`,hk,q:[A.wipe(),A.tx(L(t3("Skriv i bråkform:","Write as an improper fraction:","اكتبه كسرًا غير حقيقي:")),400,100,42),...mixed(w,n,d,400,270,90)],sol:o}}
});

/* =================== 3. Hundredths =================== */
function dcol(a,b){/* a, b in hundredths, sum below 10 wholes */
 const s=a+b,X={o:220,c:263,t:310,h:382},Y={cy:150,a:205,b:280,l:302,s:378},Dg=v=>[Math.floor(v/100),Math.floor(v/10)%10,v%10],da=Dg(a),db=Dg(b),T=[];
 const o=[A.wipe(),A.tx(`${dfmt(a/100,2)} + ${dfmt(b/100,2)} = ?`,400,62,50),A.band(X.o-32,118,64,288,"b"),A.band(X.t-32,118,64,288,"g"),A.band(X.h-32,118,64,288,"r")];
 [[da,Y.a],[db,Y.b]].forEach(([d,y])=>o.push(A.tx(d[0],X.o,y,64),A.tx(SEP(),X.c,y,64),A.tx(d[1],X.t,y,64),A.tx(d[2],X.h,y,64)));
 o.push(A.tx("+",X.o-62,Y.b-4,56),A.p(R.line(X.o-84,Y.l,X.h+40,Y.l,.5),"k",4.5));
 const hh=da[2]+db[2],c1=hh>=10?1:0,tt=da[1]+db[1]+c1,c2=tt>=10?1:0,oo=da[0]+db[0]+c2;let y=150;
 o.push(A.hl(X.h-30,Y.a-56,60,Y.b-Y.a+72),A.tx(`${da[2]} + ${db[2]} = ${hh}`,605,y,36,"r"));y+=40;
 if(c1){o.push(A.tx("1",X.t,Y.cy,30,"r"),A.tx(L(t3("10 hundradelar = 1 tiondel","10 hundredths = 1 tenth","10 أجزاء من مئة = عُشر واحد")),605,y,24,"r"));y+=36}
 o.push(A.tx(hh%10,X.h,Y.s,64,"g"));y+=30;
 o.push(A.hl(X.t-30,Y.a-56,60,Y.b-Y.a+72),A.tx(`${da[1]} + ${db[1]}${c1?" + 1":""} = ${tt}`,605,y,36,"g"));y+=40;
 if(c2){o.push(A.tx("1",X.o,Y.cy,30,"r"),A.tx(L(t3("10 tiondelar = 1 hel","10 tenths = 1 whole","10 أعشار = واحد صحيح")),605,y,24,"g"));y+=36}
 o.push(A.tx(tt%10,X.t,Y.s,64,"g"));y+=30;
 o.push(A.hl(X.o-30,Y.a-56,60,Y.b-Y.a+72),A.tx(`${da[0]} + ${db[0]}${c2?" + 1":""} = ${oo}`,605,y,36,"b"));
 o.push(A.tx(oo,X.o,Y.s,64,"g"),A.tx(SEP(),X.c,Y.s,64,"g"),A.loop(300,Y.s-24,120,46,"g"),A.tx(`= ${dfmt(s/100,2)}`,605,455,52,"g"));return o}
const D2={steps:[
 {say:t3("Den stora kvadraten är 1 hel, delad i 100 små rutor. En kolumn är en tiondel, 0,1. En liten ruta är en hundradel, 0,01.","The big square is 1 whole, split into 100 small squares. One column is a tenth, 0.1. One small square is a hundredth, 0.01.","المربع الكبير يمثّل واحدًا صحيحًا مقسومًا إلى 100 مربع صغير. العمود الواحد عُشر، أي 0.1. والمربع الصغير جزء من مئة، أي 0.01."),
  draw:()=>[A.wipe(),...gridL(220,50,36),A.hatch(`M220,50h36v360h-36Z`,"b"),A.hatch(`M544,50h36v36h-36Z`,"r"),
   A.arrow(150,170,214,140,"b",-12),...A.frac(1,10,105,230,52,"b"),A.tx(`= ${dfmt(.1)}`,105,340,48,"b"),
   A.arrow(650,150,588,80,"r",12),...A.frac(1,100,695,230,52,"r"),A.tx(`= ${dfmt(.01,2)}`,695,340,48,"r"),
   A.tx(L(t3("1 hel = 100 hundradelar","1 whole = 100 hundredths","واحد صحيح = 100 جزء من مئة")),400,470,34)]},
 {say:t3("Här är 25 rutor målade: 2 hela kolumner och 5 rutor till. Det är 2 tiondelar och 5 hundradelar. Vi skriver 0,25.","Here 25 squares are shaded: 2 whole columns and 5 more squares. That is 2 tenths and 5 hundredths. We write 0.25.","هنا لُوّن 25 مربعًا: عمودان كاملان و5 مربعات أخرى. هذا عُشران و5 أجزاء من مئة، ونكتبه 0.25."),
  draw:()=>[A.wipe(),...gridL(50,70,36),...shade(50,70,36,25,"b","r"),A.tx("0",470,190,110),A.tx(SEP(),520,190,110),A.tx("2",575,190,110,"b"),A.tx("5",660,190,110,"r"),
   A.arrow(575,215,560,282,"b"),A.tx(L(TEN(2)),560,320,34,"b"),A.arrow(660,215,690,360,"r",-10),A.tx(L(HUN(5)),660,400,34,"r"),A.tx(L(t3("25 hundradelar","25 hundredths","25 جزءًا من مئة")),230,475,32)]},
 {say:t3("3,75 kr är 3 hela kronor och 75 öre. En krona är 100 öre, så 1 öre är en hundradel av en krona.","3.75 kr is 3 whole kronor and 75 öre. One krona is 100 öre, so 1 öre is a hundredth of a krona.","3.75 كرونة تعني 3 كرونات كاملة و75 أوره. الكرونة 100 أوره، إذن الأوره الواحد جزء من مئة من الكرونة."),
  draw:()=>{const xs=[90,260,430,600];return[A.wipe(),tag(260,28,250,96),A.tx(`3${SEP()}75 kr`,385,98,60),...xs.flatMap((x,i)=>[...gridL(x,170,14),...shade(x,170,14,i<3?100:75,i<3?"g":"b")]),
   ...[0,1,2].map(i=>A.tx("1 kr",xs[i]+70,355,34,"g")),A.tx("75 öre",670,355,34,"b"),A.tx(L(t3("1 öre = 0,01 kr","1 öre = 0.01 kr","1 أوره = 0.01 كرونة")),400,445,40,"r")]}},
 {say:t3("Vilket är störst, 0,5 eller 0,45? Många tror 0,45, eftersom 45 är mer än 5. Men 0,5 är 5 tiondelar, alltså 50 hundradelar. 0,50 > 0,45!","Which is bigger, 0.5 or 0.45? Many think 0.45, because 45 is more than 5. But 0.5 is 5 tenths, which is 50 hundredths. 0.50 > 0.45!","أيهما أكبر: 0.5 أم 0.45؟ يظن كثيرون أنه 0.45 لأن 45 أكبر من 5. لكن 0.5 تعني 5 أعشار، أي 50 جزءًا من مئة. إذن 0.50 > 0.45!"),
  draw:()=>[A.wipe(),A.tx(dfmt(.5),240,62,52,"g"),A.tx(dfmt(.45,2),560,62,52,"b"),...grid(120,90,24,50,"g"),...grid(440,90,24,45,"b"),
   A.tx(L(t3("50 hundradelar","50 hundredths","50 جزءًا من مئة")),240,370,30,"g"),A.tx(L(t3("45 hundradelar","45 hundredths","45 جزءًا من مئة")),560,370,30,"b"),A.hl(230,405,340,72),A.tx(`${dfmt(.5,2)} > ${dfmt(.45,2)}`,400,458,54)]},
 {say:t3("2,35 + 1,48: ställ kommat under kommat. Börja med hundradelarna: 5 + 8 = 13. Skriv 3 och flytta 1 tiondel. Sedan tiondelarna och sist de hela. Svaret är 3,83.","2.35 + 1.48: line up the decimal points. Start with the hundredths: 5 + 8 = 13. Write 3 and carry 1 tenth. Then the tenths, and the wholes last. The answer is 3.83.","2.35 + 1.48: ضع الفاصلة تحت الفاصلة. ابدأ بالأجزاء من مئة: 5 + 8 = 13. اكتب 3 وانقل عُشرًا واحدًا. ثم الأعشار، وأخيرًا الأعداد الصحيحة. الجواب 3.83."),
  draw:()=>dcol(235,148)}
]};
LESSONS.push({id:"dec2",subject:"math",grades:"5",kind:"wb",
 title:t3("Hundradelar","Hundredths","الأجزاء من مئة"),
 icon:`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#fff"/><rect x="40" y="30" width="24" height="120" fill="#2257c9" fill-opacity=".3"/><rect x="64" y="30" width="12" height="60" fill="#d63b2f" fill-opacity=".35"/>${[1,2,3,4,5,6,7,8,9].map(i=>`<path d="M${40+i*12} 30V150M40 ${30+i*12}H160" stroke="#9aa8c4" stroke-width="1.2"/>`).join("")}<rect x="40" y="30" width="120" height="120" fill="none" stroke="#1d2433" stroke-width="3"/><text x="240" y="108" font-family="Caveat,cursive" font-weight="700" font-size="54" fill="#2257c9" text-anchor="middle">0,25</text></svg>`,
 steps:D2.steps,mount:wbMount(D2),
 gen(level){
  if(level===0){let k;do{k=rint(1,99)}while(k%10===0);const C=Math.floor(k/10),r=k%10,o=[A.wipe(),A.tx(L(t3("Skriv som decimaltal:","Write as a decimal:","اكتبه كسرًا عشريًا:")),400,50,36),...grid(50,75,38,k,"b")];
   if(C)o.push(A.p(R.rect(44,69,C*38+9,392,.3),"b",5));o.push(A.p(R.rect(50+C*38+4,79,30,r*38-8,.2),"r",5));const hk=o.length;
   if(C)o.push(A.tx(`${L(TEN(C))} = ${dfmt(C/10)}`,615,160,36,"b"));
   o.push(A.tx(`${L(HUN(r))} = ${dfmt(r/100,2)}`,615,C?240:200,36,"r"));
   o.push(A.hl(470,330,290,90),A.tx(C?`= ${dfmt(k/100,2)}`:dfmt(k/100,2),615,395,70,"g"));
   return{kind:"num",dec:true,ans:k/100,show:dfmt(k/100,2),hk,q:[A.wipe(),A.tx(L(pick([t3("Skriv som decimaltal:","Write as a decimal:","اكتبه كسرًا عشريًا:"),C<2?t3("Skriv som decimaltal:","Write as a decimal:","اكتبه كسرًا عشريًا:"):t3(`Skriv ${C} tiondelar och ${r} hundradelar som decimaltal:`,`Write ${C} tenths and ${r} hundredths as a decimal:`,`اكتب ${C} أعشار و${r} أجزاء من مئة كسرًا عشريًا:`),t3("Hur stor del är färgad? Svara i decimalform.","How much is shaded? Answer as a decimal.","ما الجزء الملوّن؟ أجب بكسر عشري.")])),400,50,30),...grid(220,80,38,k,"b")],sol:o}}
  if(level===1){const t=rint(2,9),u=rint(1,9);let x,y,dx,dy;/* x has one decimal, y two */
   if(rint(0,1)){x=t*10;y=(t-1)*10+u}/* 0,5 vs 0,45: more digits but smaller */else{x=(t-1)*10;y=x+u}/* 0,4 vs 0,45 */
   dx=1;dy=2;const sw=rint(0,1),A1=sw?y:x,B1=sw?x:y,da=sw?dy:dx,db=sw?dx:dy,big=Math.max(A1,B1),opts=[dfmt(A1/100,da),dfmt(B1/100,db)];
   const o=[A.wipe(),A.tx(opts[0],240,58,48,"b"),A.tx(opts[1],560,58,48,"g"),da===1?A.tx(`= ${dfmt(A1/100,2)}`,240,112,38,"b"):A.tx(`= ${dfmt(B1/100,2)}`,560,112,38,"g")],hk=o.length;
   o.push(...grid(130,135,22,A1,"b"),...grid(450,135,22,B1,"g"),A.tx(L(HUN(A1)),240,392,28,"b"),A.tx(L(HUN(B1)),560,392,28,"g"),
    A.hl(230,418,340,70),A.tx(`${dfmt(big/100,2)} > ${dfmt(Math.min(A1,B1)/100,2)}`,400,470,52,"g"));
   return{kind:"choice",opts,ans:A1>B1?0:1,show:A1>B1?opts[0]:opts[1],hk,q:[A.wipe(),A.tx(L(t3("Vilket tal är störst?","Which number is bigger?","أي العددين أكبر؟")),400,100,44),A.tx(opts[0],230,290,100),A.tx(opts[1],570,290,100)],sol:o}}
  let a,b;do{a=rint(101,689);b=rint(101,899-a)}while(a%10===0||b%10===0||(a%10+b%10<10&&Math.floor(a/10)%10+Math.floor(b/10)%10<10));
  const sol=dcol(a,b);
  return{kind:"num",dec:true,ans:(a+b)/100,show:dfmt((a+b)/100,2),hk:idx(sol,"hl"),q:[A.wipe(),...(rint(0,1)?[A.tx(L(t3(`Ali går ${dfmt(a/100,2)} km till skolan och sedan ${dfmt(b/100,2)} km till simhallen.`,`Ali walks ${dfmt(a/100,2)} km to school and then ${dfmt(b/100,2)} km to the pool.`,`يمشي علي ${dfmt(a/100,2)} كم إلى المدرسة ثم ${dfmt(b/100,2)} كم إلى المسبح.`)),400,170,26),A.tx(L(t3("Hur långt går han sammanlagt? Svara i km.","How far does he walk in total? Answer in km.","كم يمشي في المجموع؟ أجب بالكيلومترات.")),400,250,30,"b")]:[...(rint(0,1)?[A.tx(L(t3("Beräkna summan:","Find the sum:","احسب المجموع:")),400,120,40)]:[]),A.tx(`${dfmt(a/100,2)} + ${dfmt(b/100,2)} = ?`,400,265,72)])],sol}}
});

/* =================== 4. Percent =================== */
const ITEMS=[t3("jackan","the jacket","السترة"),t3("skorna","the shoes","الحذاء"),t3("cykeln","the bike","الدراجة"),t3("spelet","the game","اللعبة"),t3("ryggsäcken","the backpack","حقيبة الظهر"),t3("hörlurarna","the headphones","السماعات")];
const PC={steps:[
 {say:t3("Procent betyder hundradelar. Hela rutnätet är 100 %. En liten ruta är 1 %, alltså 1/100 eller 0,01.","Percent means hundredths. The whole grid is 100%. One small square is 1%, which is 1/100 or 0.01.","النسبة المئوية تعني أجزاء من مئة. الشبكة كلها 100%، والمربع الصغير 1%، أي 1/100 أو 0.01."),
  draw:()=>[A.wipe(),...gridL(50,70,36),A.tx(pct(100),230,52,38),A.hatch(`M374,70h36v36h-36Z`,"r"),A.arrow(418,92,530,130,"r",-14),A.tx(pct(1),615,170,90,"r"),
   ...row([["t","="],["f",1,100,"r"],["t","="],["t",dfmt(.01,2),"r"]],610,300,50).flat(),A.tx(L(t3("procent = hundradelar","percent = hundredths","بالمئة = أجزاء من مئة")),610,440,32,"b")]},
 {say:t3("50 % är 50 rutor av 100. Det är hälften av rutnätet, alltså 1/2.","50% is 50 squares out of 100. That is half of the grid, so 1/2.","50% تعني 50 مربعًا من 100، أي نصف الشبكة: 1/2."),
  draw:()=>[A.wipe(),A.tx(pct(50),160,75,48,"g"),...grid(60,100,20,50,"g"),...row([["t","="],["f",1,2,"g"]],160,370,44).flat(),A.tx(L(t3("hälften","a half","النصف")),160,470,32,"g")]},
 {say:t3("25 % är en fjärdedel, 1/4. 10 % är en tiondel, 1/10. De här är bra att kunna utantill!","25% is a quarter, 1/4. 10% is a tenth, 1/10. These are good to know by heart!","25% ربع، أي 1/4. و10% عُشر، أي 1/10. من المفيد أن تحفظها!"),
  draw:()=>[A.tx(pct(25),400,75,48,"b"),...gridL(300,100,20),A.hatch(`M300,100h100v100h-100Z`,"b"),...row([["t","="],["f",1,4,"b"]],400,370,44).flat(),A.tx(L(t3("en fjärdedel","a quarter","الربع")),400,470,32,"b"),
   A.tx(pct(10),640,75,48,"r"),...grid(540,100,20,10,"r"),...row([["t","="],["f",1,10,"r"]],640,370,44).flat(),A.tx(L(t3("en tiondel","a tenth","العُشر")),640,470,32,"r")]},
 {say:t3("Hur mycket är 25 % av 80 kr? 25 % är en fjärdedel, så vi delar 80 kr i 4 lika delar: 80 / 4 = 20 kr.","How much is 25% of 80 kr? 25% is a quarter, so we split 80 kr into 4 equal parts: 80 ÷ 4 = 20 kr.","كم تساوي 25% من 80 كرونة؟ 25% ربع، فنقسم 80 كرونة إلى 4 أجزاء متساوية: 80 ÷ 4 = 20 كرونة."),
  draw:()=>[A.wipe(),A.tx(L(t3(`${pct(25)} av 80 kr`,`${pct(25)} of 80 kr`,`${pct(25)} من 80 كرونة`)),400,62,48),...roof(120,560,150,"80 kr",36),A.p(R.bar(120,170,560,70,4),"k",3.5),A.hatch(prt(120,170,560,70,4,0,1),"b"),
   ...[0,1,2,3].map(i=>qt("20 kr",190+i*140,215,30,i?"k":"b")),...row([["t",pct(25)],["t","="],["f",1,4]],400,315,46).flat(),A.hl(220,385,360,72),A.tx(`80 ${DIVS()} 4 = 20 kr`,400,437,52,"g")]},
 {say:t3("10 % är en tiondel. 10 % av 350 kr är 350 / 10 = 35 kr. Dela bara med 10!","10% is a tenth. 10% of 350 kr is 350 ÷ 10 = 35 kr. Just divide by 10!","10% عُشر. إذن 10% من 350 كرونة تساوي 350 ÷ 10 = 35 كرونة. اقسم على 10 فقط!"),
  draw:()=>[A.wipe(),A.tx(L(t3(`${pct(10)} av 350 kr`,`${pct(10)} of 350 kr`,`${pct(10)} من 350 كرونة`)),400,62,48),...roof(100,600,150,"350 kr",36),A.p(R.bar(100,170,600,70,10),"k",3.5),A.hatch(prt(100,170,600,70,10,0,1),"r"),
   ...[...Array(10)].map((_,i)=>qt("35",130+i*60,215,28,i?"k":"r")),...row([["t",pct(10)],["t","="],["f",1,10]],400,315,46).flat(),A.hl(200,385,400,72),A.tx(`350 ${DIVS()} 10 = 35 kr`,400,437,52,"g")]},
 {say:t3("Rea 25 %! Jackan kostade 400 kr. Rabatten är 25 % av 400 kr, alltså 100 kr. Nu kostar den 400 − 100 = 300 kr.","Sale, 25% off! The jacket cost 400 kr. The discount is 25% of 400 kr, which is 100 kr. Now it costs 400 − 100 = 300 kr.","تخفيضات 25%! كان سعر السترة 400 كرونة. الخصم 25% من 400 كرونة، أي 100 كرونة. السعر الآن 400 − 100 = 300 كرونة."),
  draw:()=>[A.wipe(),tag(130,30,240,90),A.tx("400 kr",250,92,52),A.p(R.circ(560,75,62),"r",4.5),A.tx(L(t3("REA","SALE","تخفيض")),560,62,30,"r"),A.tx(`−${pct(25)}`,560,104,36,"r"),
   ...roof(120,560,175,"400 kr",34),A.p(R.bar(120,195,560,64,4),"k",3.5),A.hatch(prt(120,195,560,64,4,0,1),"r"),A.hatch(prt(120,195,560,64,4,1,3),"g"),
   qt("100 kr",190,238,30,"r"),A.tx(L(t3("rabatt","discount","الخصم")),190,300,30,"r"),A.tx(L(t3("nytt pris","new price","السعر الجديد")),470,300,30,"g"),
   A.tx(`${pct(25)} = 400 ${DIVS()} 4 = 100 kr`,400,365,40),A.hl(210,400,380,70),A.tx("400 − 100 = 300 kr",400,450,50,"g")]}
]};
LESSONS.push({id:"percent",subject:"math",grades:"5",kind:"wb",
 title:t3("Procent","Percent","النسبة المئوية"),
 icon:`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#fff"/><rect x="40" y="30" width="60" height="60" fill="#2257c9" fill-opacity=".3"/>${[1,2,3,4,5,6,7,8,9].map(i=>`<path d="M${40+i*12} 30V150M40 ${30+i*12}H160" stroke="#9aa8c4" stroke-width="1.2"/>`).join("")}<rect x="40" y="30" width="120" height="120" fill="none" stroke="#1d2433" stroke-width="3"/><text x="240" y="112" font-family="Caveat,cursive" font-weight="700" font-size="64" fill="#d63b2f" text-anchor="middle">%</text></svg>`,
 steps:PC.steps,mount:wbMount(PC),
 gen(level){const D=DIVS();
  if(level===0){let k;do{k=rint(3,97)}while(k%10===0&&rint(0,2));const C=Math.floor(k/10),r=k%10;
   const o=[A.wipe(),A.tx(L(t3("Hur många procent är målat?","What percent is shaded?","ما النسبة المئوية الملوّنة؟")),400,50,36),...grid(50,75,38,k,"b")];
   if(C)o.push(A.p(R.rect(44,69,C*38+9,392,.3),"b",5));if(r)o.push(A.p(R.rect(50+C*38+4,79,30,r*38-8,.2),"r",5));
   const hk=o.length;if(C)o.push(A.tx(`${C} ${MUL()} 10 = ${C*10}`,615,150,40,"b"));if(r)o.push(A.tx(C?`${C*10} + ${r} = ${k}`:L(t3(`${r} rutor`,`${r} squares`,`${r} مربعات`)),615,C?225:180,40,C?"k":"r"));
   o.push(A.hl(450,290,330,130),...row([["f",k,100,"g"],["t","="],["t",pct(k),"g"]],615,345,56).flat());
   return{kind:"num",ans:k,show:pct(k),hk,q:[A.wipe(),A.tx(L(pick([t3("Hur många procent är målat?","What percent is shaded?","ما النسبة المئوية الملوّنة؟"),t3("Hur stor andel är färgad? Svara i procent.","What share is shaded? Answer in percent.","ما الجزء الملوّن؟ أجب بالنسبة المئوية."),t3("Skriv den färgade delen i procent:","Write the shaded part as a percent:","اكتب الجزء الملوّن نسبةً مئوية:")])),400,50,34),...grid(220,80,38,k,"b")],sol:o}}
  if(level===1){const p=pick([50,25,10]),n=100/p,q=p===50?rint(4,90)*5:p===25?rint(3,40)*5:rint(2,40)*5,N=n*q,x=120,w=560;
   const title=L(t3(`${pct(p)} av ${fmt(N)} kr`,`${pct(p)} of ${fmt(N)} kr`,`${pct(p)} من ${fmt(N)} كرونة`));
   const o=[A.wipe(),A.tx(title,400,62,46),...roof(x,w,150,`${fmt(N)} kr`,36),A.p(R.bar(x,170,w,70,n),"k",3.5),A.hatch(prt(x,170,w,70,n,0,1),"b"),...row([["t",pct(p)],["t","="],["f",1,n]],400,320,46).flat()],hk=o.length;
   o.push(...[...Array(n)].map((_,i)=>qt(n===10?q:`${q} kr`,x+w*(i+.5)/n,215,n===10?26:30,i?"k":"b")),A.hl(200,385,400,72),A.tx(`${fmt(N)} ${D} ${n} = ${q} kr`,400,437,52,"g"));
   return{kind:"num",ans:q,show:`${q} kr`,hk,q:[A.wipe(),A.tx(L(pick([t3("Räkna ut:","Work it out:","احسب:"),t3("Beräkna:","Calculate:","احسب:"),t3("Beräkna. Svara i hela kronor.","Calculate. Answer in whole kronor.","احسب. أجب بالكرونات الكاملة.")])),400,120,42),A.tx(title,400,280,72)],sol:o}}
  const p=pick([10,20,25,50]),P=p===25?rint(5,40)*20:p===50?rint(50,400)*2:rint(10,90)*10,disc=P*p/100,ans=P-disc,n=p===25?4:p===50?2:10,k=p===20?2:1,it=pick(ITEMS),x=120,w=560;
  const head=L(t3(`${P} kr, rea ${pct(p)}`,`${P} kr, ${pct(p)} off`,`خصم ${pct(p)} على ${P} كرونة`));
  const o=[A.wipe(),A.tx(head,400,55,42),...roof(x,w,135,`${P} kr`,34),A.p(R.bar(x,155,w,64,n),"k",3.5),A.hatch(prt(x,155,w,64,n,0,k),"r"),A.tx(L(t3("rabatt","discount","الخصم")),x+w*k/n/2,262,28,"r")],hk=o.length;
  o.push(A.hatch(prt(x,155,w,64,n,k,n-k),"g"),A.tx(L(t3("nytt pris","new price","السعر الجديد")),x+w*(1+k/n)/2,262,28,"g"));
  if(p===20)o.push(A.tx(`${pct(10)} = ${P} ${D} 10 = ${P/10} kr`,400,320,38),A.tx(`${pct(20)} = 2 ${MUL()} ${P/10} = ${disc} kr`,400,375,38,"r"));
  else o.push(A.tx(`${pct(p)} = ${P} ${D} ${n} = ${disc} kr`,400,345,40,"r"));
  o.push(A.hl(200,402,400,72),A.tx(`${P} − ${disc} = ${ans} kr`,400,454,52,"g"));
  return{kind:"num",ans,show:`${ans} kr`,hk,q:[A.wipe(),tag(110,70,260,110),A.tx(`${P} kr`,240,145,60),A.p(R.circ(590,125,78),"r",4.5),A.tx(L(t3("REA","SALE","تخفيض")),590,108,34,"r"),A.tx(`−${pct(p)}`,590,158,44,"r"),
   A.tx(L(t3(`Vad kostar ${it.sv} nu?`,`What does ${it.en} cost now?`,`كم سعر ${it.ar} الآن؟`)),400,340,48)],sol:o}}
});

/* =================== HELP and HINTS =================== */
Object.assign(HELPX,{
 fraceq:[{say:t3("Tänk på en pizza. Skär du varje bit i två blir det dubbelt så många bitar, men lika mycket pizza. 1/2 = 2/4.","Think of a pizza. If you cut every slice in two, you get twice as many slices, but the same amount of pizza. 1/2 = 2/4.","فكّر في بيتزا. إذا قطعت كل قطعة إلى قطعتين يصبح عدد القطع الضعف، لكن كمية البيتزا نفسها. 1/2 = 2/4."),
  draw:()=>[...pizza(210,190,125,2,1,"o"),...pizza(590,190,125,4,2,"o"),A.tx("=",400,215,90),...A.frac(1,2,210,400,56,"b"),...A.frac(2,4,590,400,56,"g")]}],
 fracof:[{say:t3("Dela 12 kakor på 3 tallrikar. Varje tallrik får 12 / 3 = 4 kakor. En tallrik är 1/3, så 1/3 av 12 är 4.","Share 12 cookies onto 3 plates. Each plate gets 12 ÷ 3 = 4 cookies. One plate is 1/3, so 1/3 of 12 is 4.","وزّع 12 قطعة بسكويت على 3 أطباق. يحصل كل طبق على 12 ÷ 3 = 4 قطع. الطبق الواحد هو 1/3، إذن 1/3 من 12 يساوي 4."),
  draw:()=>{const P=plates(3,4,200),T=row([["f",1,3,"b"],["t",L(OF)],["t","12"],["t","="],["t","4","g"]],400,400,54,true);return[A.tx(`12 ${DIVS()} 3 = 4`,400,70,48),P.all,...[0,1,2].map(P.dots),A.hatch(P.plate(0),"g"),...T.flat()]}}],
 dec2:[{say:t3("Tänk på pengar. 1 krona är 100 öre. 0,50 kr är 50 öre, en halv krona. 0,05 kr är bara 5 öre. Därför är 0,5 mer än 0,05.","Think of money. 1 krona is 100 öre. 0.50 kr is 50 öre, half a krona. 0.05 kr is only 5 öre. That is why 0.5 is more than 0.05.","فكّر في النقود. الكرونة 100 أوره. 0.50 كرونة تعني 50 أوره، أي نصف كرونة. و0.05 كرونة 5 أوره فقط. لذلك 0.5 أكبر من 0.05."),
  draw:()=>[A.p(R.circ(230,170,105),"o",5),A.tx("50 öre",230,186,46,"o"),A.p(R.circ(570,170,48),"b",4.5),A.tx("5 öre",570,182,30,"b"),
   A.tx(`${dfmt(.5,2)} kr`,230,345,50,"o"),A.tx(`${dfmt(.05,2)} kr`,570,345,50,"b"),A.hl(250,395,300,72),A.tx(`${dfmt(.5,2)} > ${dfmt(.05,2)}`,400,448,52,"g")]}],
 percent:[{say:t3("Du har sett procent på mobilens batteri. 100 % är fullt. 50 % är hälften kvar. 10 % är bara en tiondel kvar, dags att ladda!","You have seen percent on a phone battery. 100% is full. 50% is half left. 10% is only a tenth left, time to charge!","رأيت النسبة المئوية على بطارية الهاتف. 100% يعني ممتلئة، و50% يعني بقي النصف، و10% يعني بقي العُشر فقط، حان وقت الشحن!"),
  draw:()=>[[100,"g",t3("fullt","full","ممتلئة")],[50,"o",t3("hälften","half","النصف")],[10,"r",t3("en tiondel","a tenth","العُشر")]].flatMap(([v,c,s],i)=>{const y=50+i*140,x=110,w=300;
   return[A.p(R.rect(x,y,w,100,.3)+R.rect(x+w,y+32,16,36,.2),"k",4.5),A.hatch(`M${x+6},${y+6}h${f1((w-12)*v/100)}v88h${f1(-(w-12)*v/100)}Z`,c),A.tx(pct(v),580,y+52,52,c),A.tx(L(s),580,y+96,30,c)]})}]
});
Object.assign(HINTSX,{
 fraceq:[{say:t3("Med vilket tal har täljaren eller nämnaren multiplicerats? Gör samma sak med det andra talet.","Which number was the numerator or the denominator multiplied by? Do the same to the other number.","في أي عدد ضُرب البسط أو المقام؟ افعل الشيء نفسه بالعدد الآخر."),cut:g=>g.sol.slice(0,g.hk)},
  {say:t3("Hitta det största tal som går jämnt upp i både täljaren och nämnaren. Dividera båda med det.","Find the biggest number that divides both the numerator and the denominator. Divide both by it.","ابحث عن أكبر عدد يقسم البسط والمقام معًا دون باقٍ، واقسم كليهما عليه."),cut:g=>g.sol.slice(0,g.hk)},
  {say:t3("Dela båda i lika små bitar, alltså samma nämnare. Jämför sedan täljarna.","Cut both into pieces of the same size, a common denominator. Then compare the numerators.","قسّم الكسرين إلى قطع متساوية الحجم، أي مقام مشترك، ثم قارن البسطين."),cut:g=>g.sol.slice(0,g.hk)}],
 fracof:[{say:t3("Dela talet i lika många grupper som nämnaren säger. Hur många blir det i varje grupp?","Share the number into as many groups as the denominator says. How many are in each group?","وزّع العدد على مجموعات بعدد المقام. كم يكون في كل مجموعة؟"),cut:g=>g.sol.slice(0,g.hk)},
  {say:t3("Räkna först ut en del: dividera med nämnaren. Multiplicera sedan med täljaren.","First find one part: divide by the denominator. Then multiply by the numerator.","احسب أولًا جزءًا واحدًا: اقسم على المقام، ثم اضرب في البسط."),cut:g=>g.sol.slice(0,g.hk)},
  {say:t3("Varje hel pizza har lika många bitar som nämnaren. Räkna alla bitarna: hela · nämnaren + täljaren.","Each whole pizza has as many slices as the denominator. Count all the slices: wholes × denominator + numerator.","كل بيتزا كاملة فيها قطع بعدد المقام. عُدّ كل القطع: الأعداد الصحيحة × المقام + البسط."),cut:g=>g.sol.slice(0,g.hk)}],
 dec2:[{say:t3("En hel kolumn är en tiondel och en liten ruta är en hundradel. Räkna båda.","A whole column is a tenth and a small square is a hundredth. Count both.","العمود الكامل عُشر، والمربع الصغير جزء من مئة. عُدّ الاثنين."),cut:g=>g.sol.slice(0,g.hk)},
  {say:t3("Skriv båda talen med två decimaler. Då jämför du hundradelar med hundradelar.","Write both numbers with two decimals. Then you compare hundredths with hundredths.","اكتب العددين بمنزلتين عشريتين، فتقارن أجزاء من مئة بأجزاء من مئة."),cut:g=>g.sol.slice(0,g.hk)},
  {say:t3("Ställ kommat under kommat. Börja med hundradelarna längst till höger.","Line up the decimal points. Start with the hundredths on the far right.","ضع الفاصلة تحت الفاصلة، وابدأ بالأجزاء من مئة في أقصى اليمين."),cut:g=>g.sol.slice(0,g.hk)}],
 percent:[{say:t3("Varje kolumn är 10 rutor, alltså 10 %. Räkna alla målade rutor.","Each column is 10 squares, which is 10%. Count all the shaded squares.","كل عمود 10 مربعات، أي 10%. عُدّ كل المربعات الملوّنة."),cut:g=>g.sol.slice(0,g.hk)},
  {say:t3("50 % är hälften, 25 % är en fjärdedel och 10 % är en tiondel. Dela beloppet!","50% is a half, 25% is a quarter and 10% is a tenth. Divide the amount!","50% نصف، و25% ربع، و10% عُشر. اقسم المبلغ!"),cut:g=>g.sol.slice(0,g.hk)},
  {say:t3("Räkna först ut rabatten. Dra sedan bort den från priset.","First work out the discount. Then take it away from the price.","احسب الخصم أولًا، ثم اطرحه من السعر."),cut:g=>g.sol.slice(0,g.hk)}]
});
}


/* ===== m5c.js ===== */
/* ===================== Year 5 (m5c): units5, time5, area5, angles ===================== */
(()=>{
const T=(sv,en,ar)=>L(t3(sv,en,ar));
const nf=x=>{x=Math.round(x*1000)/1000;if(Number.isInteger(x))return fmt(x);return dfmt(x,Math.round(x*100)%10?2:1)};
const rad=a=>a*Math.PI/180;
const P=(cx,cy,r,a)=>[cx+r*Math.cos(rad(a)),cy-r*Math.sin(rad(a))];
const fitS=(s,maxw,size)=>Math.min(size,maxw/(String(s).length*.47));
const fin=a=>Object.assign(a,{fin:true});
const noFin=g=>g.sol.filter(a=>!a.fin);
const wrapL=(s,max)=>{const o=[];let cur="";s.split(" ").forEach(w=>{if(cur&&(cur+" "+w).length>max){o.push(cur);cur=w}else cur=cur?cur+" "+w:w});if(cur)o.push(cur);return o};
const para=(s,x,y,size,max,gap,c="k")=>wrapL(s.replace(/(\d) (?=(kg|hg|g|dl|cl|ml|l|kr|min|h)\b)/g,"$1\u00a0"),max).map((l,i)=>A.tx(l,x,y+i*gap,size,c));
const sector=(cx,cy,r,a1,a2)=>{const [x1,y1]=P(cx,cy,r,a1),[x2,y2]=P(cx,cy,r,a2);return`M${f1(cx)},${f1(cy)}L${f1(x1)},${f1(y1)}A${r},${r} 0 ${a2-a1>180?1:0} 0 ${f1(x2)},${f1(y2)}Z`};
const arc=(cx,cy,r,a1,a2)=>{const [x1,y1]=P(cx,cy,r,a1),[x2,y2]=P(cx,cy,r,a2);return`M${f1(x1)},${f1(y1)}A${r},${r} 0 ${a2-a1>180?1:0} 0 ${f1(x2)},${f1(y2)}`};

/* ---------------------------------------------------------------- 9. Mass and volume */
function kscale(cx,by,w,disp){const top=by-86;
 return[A.p(plines([[cx-w/2,by],[cx-w/2+16,top],[cx+w/2-16,top],[cx+w/2,by]])+R.line(cx-w/2-14,top-14,cx+w/2+14,top-14,.3)+R.line(cx-30,top-14,cx-30,top,.2)+R.line(cx+30,top-14,cx+30,top,.2),"k",4),
  A.p(R.rect(cx-78,top+20,156,50,.3),"k",3),A.tx(disp,cx,top+58,34,"r")]}
function flour(cx,bot,w,h,lab){return[A.p(R.rect(cx-w/2,bot-h,w,h,.4)+R.line(cx-w/2,bot-h+26,cx+w/2,bot-h+26,.3)+`M${cx-w/2+8},${bot-h}l10,-12l10,12l10,-12l10,12`,"o",4),A.tx(lab,cx,bot-h/2+22,34,"o")]}
function candy(cx,bot){const pts=[[cx-26,bot-30],[cx+4,bot-38],[cx+30,bot-26],[cx-14,bot-62],[cx+18,bot-66],[cx-30,bot-90],[cx+2,bot-94],[cx+28,bot-88]];
 return[A.p(`M${cx-52},${bot}L${cx-62},${bot-118}Q${cx},${bot-132} ${cx+62},${bot-118}L${cx+52},${bot}Z`+R.line(cx-20,bot-128,cx+20,bot-128,.2)+`M${cx-6},${bot-127}l-14,-16M${cx+6},${bot-127}l14,-16`,"b",4),
  ...["r","g","o","r","b","o","g","r"].map((c,i)=>A.p(dots([pts[i]]),c,16))]}
function carton(x,y,w,h,lab,c="b"){const g=w*.42;
 return[A.p(R.rect(x,y,w,h,.4)+plines([[x,y],[x+w*.18,y-g],[x+w*.82,y-g],[x+w,y]],false)+R.rect(x+w*.18,y-g-14,w*.64,14,.2),c,4),
  A.tx(T("MJÖLK","MILK","حليب"),x+w/2,y+h*.32,Math.min(26,w*.24),c),A.tx(lab,x+w/2,y+h*.74,Math.min(40,w*.36),"k")]}
function glass(cx,bot,w,h,lvl,c="b"){const k=(1-lvl)*h,xa=cx-w/2+w*.1*(1-lvl);
 return[A.hatch(`M${f1(xa)},${f1(bot-h+k)}L${f1(cx-w*.4)},${bot}L${f1(cx+w*.4)},${bot}L${f1(2*cx-xa)},${f1(bot-h+k)}Z`,c),A.p(`M${cx-w/2},${bot-h}L${f1(cx-w*.4)},${bot}L${f1(cx+w*.4)},${bot}L${cx+w/2},${bot-h}`,"k",3.5)]}
function bottle(cx,bot,w,h,lab){const s=bot-h*.66,n=bot-h*.86;
 return[A.p(`M${cx-w/2},${bot}V${s}Q${cx-w/2},${n} ${cx-w/6},${n}V${bot-h}H${cx+w/6}V${n}Q${cx+w/2},${n} ${cx+w/2},${s}V${bot}Z`,"g",4),A.tx(lab,cx,bot-h*.3,34,"g")]}
function jug(x,y,w,h,n,lev,labs){let m="";for(let i=1;i<=n;i++){const yy=y+h-h*i/n;m+=`M${x},${f1(yy)}h${i%2?14:26}`}
 const ly=y+h-h*lev;
 return[A.hatch(`M${x},${f1(ly)}H${x+w}V${y+h}H${x}Z`,"b"),A.p(R.rect(x,y,w,h,.4)+`M${x},${y}l-16,-14`+`M${x+w},${y+22}Q${x+w+48},${y+22} ${x+w+48},${y+h*.4}Q${x+w+48},${y+h*.62} ${x+w},${y+h*.62}`,"k",4),A.p(m,"k",2.5),
  ...labs.map(([i,s])=>qt(s,x+w*.62,y+h-h*i/n+8,24,"k"))]}
/* staircase of units: dn = steps drawn as "multiply" arrows (going down), up = steps drawn as "divide" arrows (going up) */
function stairs(U,F,x0,y0,dx,dy,bw,bh,sz,dn=[],up=[]){const X=i=>x0+i*dx,Y=i=>y0+i*dy,o=[],M=MUL(),D=DIVS();
 U.forEach((u,i)=>o.push(A.p(R.rect(X(i),Y(i),bw,bh,.4),"b",3.5),A.tx(u,X(i)+bw/2,Y(i)+bh/2+sz*.36,sz,"b")));
 dn.forEach(k=>o.push(A.arrow(X(k)+bw+4,Y(k)+bh/2,X(k+1)+bw*.6,Y(k+1)-6,"g",-16),A.tx(`${M} ${fmt(F[k])}`,X(k+1)+bw*.6+sz*1.15,Y(k+1)-sz*.3,sz*.72,"g")));
 up.forEach(k=>o.push(A.arrow(X(k+1)-4,Y(k+1)+bh/2,X(k)+bw*.36,Y(k)+bh+6,"r",-16),A.tx(`${D} ${fmt(F[k])}`,X(k)+bw*.3-sz*.2,Y(k+1)+bh/2+sz*.9,sz*.72,"r")));
 return o}
const FAM={m:{U:["kg","hg","g"],F:[10,100]},v:{U:["l","dl","cl","ml"],F:[10,10,10]}};
const fac=(f,i,j)=>FAM[f].F.slice(i,j).reduce((a,b)=>a*b,1);
const UNI={steps:[
 {say:t3("Massa mäter vi i kilogram, hektogram och gram. Mjölpaketet väger 1 kg, och vågen visar 1 000 g. 1 kg = 10 hg och 1 hg = 100 g.",
   "We measure mass in kilograms, hectograms and grams. The bag of flour weighs 1 kg, and the scale shows 1,000 g. 1 kg = 10 hg and 1 hg = 100 g.",
   "نقيس الكتلة بالكيلوغرام والهكتوغرام والغرام. كتلة كيس الدقيق 1 كيلوغرام، والميزان يُظهر 1000 غرام. الكيلوغرام 10 هكتوغرامات، والهكتوغرام 100 غرام."),
  draw:()=>[A.wipe(),...kscale(230,430,300,`${fmt(1000)} g`),...flour(230,330,130,170,"1 kg"),A.tx("1 kg = 10 hg",590,170,46,"b"),A.tx("1 hg = 100 g",590,260,46,"b"),A.hl(445,312,290,64),A.tx(`1 kg = ${fmt(1000)} g`,590,360,46,"g")]},
 {say:t3("I affären kostar lösgodis ofta per hekto. Påsen väger 300 g, det är 3 hg. Med 8 kr per hg kostar den 3 · 8 = 24 kr.",
   "In Swedish shops, pick-and-mix sweets are often priced per hectogram. The bag weighs 300 g, which is 3 hg. At 8 kr per hg it costs 3 × 8 = 24 kr.",
   "في المتاجر السويدية تُباع الحلوى السائبة غالبًا بالهكتوغرام. كتلة الكيس 300 غرام، أي 3 هكتوغرامات. بسعر 8 كرونات للهكتوغرام يكون ثمنه 3 × 8 = 24 كرونة."),
  draw:()=>[A.wipe(),...kscale(230,430,300,"300 g"),...candy(230,330),A.p(R.rect(470,60,250,90,.3)+R.line(595,40,595,60,.2),"o",4),A.tx("8 kr/hg",595,122,48,"o"),
   A.tx("300 g = 3 hg",595,260,46,"b"),A.hl(470,312,250,64),A.tx(`3 ${MUL()} 8 = 24 kr`,595,360,46,"g")]},
 {say:t3("Enheterna bildar en trappa. Ner från kg till hg multiplicerar vi med 10, och från hg till g med 100. Uppåt dividerar vi. Så blir 2,5 kg = 2 500 g.",
   "The units make a staircase. Down from kg to hg we multiply by 10, and from hg to g by 100. Going up, we divide. So 2.5 kg = 2,500 g.",
   "الوحدات تشكّل درجًا. نزولًا من الكيلوغرام إلى الهكتوغرام نضرب في 10، ومن الهكتوغرام إلى الغرام نضرب في 100. وصعودًا نقسم. إذن 2.5 كغ = 2500 غ."),
  draw:()=>[A.wipe(),...stairs(FAM.m.U,FAM.m.F,90,60,200,120,130,66,44,[0,1],[0,1]),
   A.tx(T("ner: multiplicera","down: multiply","نزولًا: نضرب"),640,90,32,"g"),A.tx(T("upp: dividera","up: divide","صعودًا: نقسم"),640,140,32,"r"),
   A.hl(70,402,370,62),A.tx(`${dfmt(2.5)} kg = ${fmt(2500)} g`,255,448,44,"k")]},
 {say:t3("Volym mäter vi i liter, deciliter, centiliter och milliliter. Mjölkpaketet rymmer 1 liter. Det fyller 5 glas med 2 dl i varje.",
   "We measure volume in litres, decilitres, centilitres and millilitres. The milk carton holds 1 litre. That fills 5 glasses of 2 dl each.",
   "نقيس الحجم باللتر والديسيلتر والسنتيلتر والمليلتر. علبة الحليب تتّسع للتر واحد، وهو يملأ 5 أكواب في كل منها 2 ديسيلتر."),
  draw:()=>{const o=[A.wipe(),...carton(60,150,120,190,"1 l"),A.tx("=",235,265,60)];for(let i=0;i<5;i++)o.push(...glass(310+i*95,330,70,110,.8),qt("2 dl",310+i*95,375,28,"b"));
   o.push(A.tx("5 · 2 dl = 10 dl".replace("·",MUL()),490,150,40,"b"),A.hl(110,412,580,62),A.tx(`1 l = 10 dl = 100 cl = ${fmt(1000)} ml`,400,458,42,"g"));return o}},
 {say:t3("En tabell hjälper. Skriv 1,5 l med ettan under l och femman under dl. Fyll på med nollor, så ser du att 1,5 l = 15 dl = 1 500 ml.",
   "A table helps. Write 1.5 l with the 1 under l and the 5 under dl. Fill in zeros, and you see that 1.5 l = 15 dl = 1,500 ml.",
   "الجدول يساعدنا. نكتب 1.5 لتر: الرقم 1 تحت l والرقم 5 تحت dl. نكمل بالأصفار فنرى أن 1.5 لتر = 15 ديسيلتر = 1500 مليلتر."),
  draw:()=>{const X=[320,440,560,680],C=["g","b","o","r"],o=[A.wipe(),...jug(70,150,120,260,10,.75,[[5,`1 l`],[10,`2 l`]]),A.tx(`${dfmt(1.5)} l`,120,100,40,"b")];
   X.forEach((x,i)=>o.push(A.band(x-54,60,108,210,C[i]),A.tx(FAM.v.U[i],x,104,36,C[i])));o.push(A.p(R.line(262,122,738,122,.4),"k",3));
   o.push(A.tx("1",X[0],210,70),A.tx(SEP(),380,210,70),A.tx("5",X[1],210,70),A.tx("0",X[2],210,70,"o"),A.tx("0",X[3],210,70,"r"));
   o.push(A.tx(`${dfmt(1.5)} l = 15 dl`,500,340,46,"b"),A.hl(310,382,380,62),A.tx(`${dfmt(1.5)} l = ${fmt(1500)} ml`,500,428,46,"g"));return o}},
 {say:t3("Receptet på pannkakor räcker till 4 personer, men vi är 8. Då dubblar vi allt: 6 dl mjölk blir 12 dl, alltså 1,2 liter.",
   "The pancake recipe is for 4 people, but there are 8 of us. So we double everything: 6 dl of milk becomes 12 dl, which is 1.2 litres.",
   "وصفة الفطائر تكفي 4 أشخاص، لكننا 8. لذلك نضاعف كل شيء: 6 ديسيلترات من الحليب تصبح 12 ديسيلترًا، أي 1.2 لتر."),
  draw:()=>{const M=MUL();return[A.wipe(),A.p(R.rect(50,50,300,400,.4),"o",4),A.tx(T("Pannkakor","Pancakes","فطائر"),200,108,44,"o"),A.tx(T("4 personer","4 people","4 أشخاص"),200,160,32,"k"),A.p(R.line(80,182,320,182,.3),"o",2.5),
   A.tx(`${dfmt(2.5)} dl ${T("mjöl","flour","دقيق")}`,200,250,36),A.tx(`6 dl ${T("mjölk","milk","حليب")}`,200,320,36,"b"),A.tx(`3 ${T("ägg","eggs","بيضات")}`,200,390,36),
   A.arrow(370,110,450,110,"r"),A.tx(T("8 personer","8 people","8 أشخاص"),600,122,40,"r"),
   A.tx(`${dfmt(2.5)} dl ${M} 2 = 5 dl`,600,210,40),A.tx(`6 dl ${M} 2 = 12 dl`,600,280,40,"b"),A.tx(`3 ${M} 2 = 6`,600,350,40),A.hl(450,394,300,62),A.tx(`12 dl = ${dfmt(1.2)} l`,600,440,44,"g")]}}
]};
function unitPic(f,val,u){return f==="m"?[...kscale(400,470,300,`${val} ${u}`),...flour(400,370,120,150,T("MJÖL","FLOUR","دقيق"))]:[...carton(340,250,120,200,`${val} ${u}`)]}
function unitSol(f,i,j,v,down,qs){const S=FAM[f],F=fac(f,i,j),M=MUL(),D=DIVS(),ans=down?v*F:v/F,steps=[];for(let k=i;k<j;k++)steps.push(k);
 const st=f==="m"?stairs(S.U,S.F,40,145,140,105,110,62,42,down?steps:[],down?[]:steps):stairs(S.U,S.F,20,135,100,82,90,56,38,down?steps:[],down?[]:steps);
 const L1=down?`1 ${S.U[i]} = ${fmt(F)} ${S.U[j]}`:`${fmt(F)} ${S.U[j]} = 1 ${S.U[i]}`,L2=down?`${nf(v)} ${M} ${fmt(F)} = ${nf(ans)}`:`${nf(v)} ${D} ${fmt(F)} = ${nf(ans)}`,
  L3=down?`${nf(v)} ${S.U[i]} = ${nf(ans)} ${S.U[j]}`:`${nf(v)} ${S.U[j]} = ${nf(ans)} ${S.U[i]}`;
 return[A.wipe(),A.tx(qs,400,80,50),...st,A.tx(L1,628,220,fitS(L1,310,42),"b"),fin(A.tx(L2,628,310,fitS(L2,310,42))),fin(A.hl(462,352,332,62)),fin(A.tx(L3,628,398,fitS(L3,310,44),"g"))]}
LESSONS.push({id:"units5",subject:"math",grades:"5",kind:"wb",
 title:t3("Massa och volym","Mass and volume","الكتلة والحجم"),
 icon:`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#fff"/><path d="M45 70L60 44H110L125 70V150H45Z" fill="#2257c9" fill-opacity=".1" stroke="#2257c9" stroke-width="4" stroke-linejoin="round"/><path d="M45 70H125" stroke="#2257c9" stroke-width="3"/><text x="85" y="128" font-family="Caveat,cursive" font-weight="700" font-size="34" text-anchor="middle" fill="#1d2433">1 l</text><path d="M170 150L182 112H278L290 150Z" fill="none" stroke="#1d2433" stroke-width="4" stroke-linejoin="round"/><path d="M164 100H296" stroke="#1d2433" stroke-width="5"/><rect x="195" y="44" width="70" height="56" fill="#e07b00" fill-opacity=".15" stroke="#e07b00" stroke-width="4"/><text x="230" y="84" font-family="Caveat,cursive" font-weight="700" font-size="28" text-anchor="middle" fill="#e07b00">1 kg</text><rect x="205" y="122" width="50" height="20" fill="none" stroke="#1d2433" stroke-width="2"/></svg>`,
 steps:UNI.steps,mount:wbMount(UNI),
 gen(level){const M=MUL(),D=DIVS();
  if(level<2){const f=pick(["m","v","v"]),S=FAM[f],n=S.U.length;let i,j,v,down;
   if(level===0){i=rint(0,n-2);j=i+1;down=Math.random()<.6;const F=fac(f,i,j);v=down?rint(2,9):rint(2,9)*F}
   else{const t=rint(0,2);
    if(t===0){i=0;j=n-1;if(f==="v"&&rint(0,1)){i=rint(0,1);j=i+2}down=true;v=rint(2,9)}
    else if(t===1){i=rint(0,n-2);j=rint(i+1,n-1);down=true;do{v=rint(11,49)/10}while(Number.isInteger(v))}
    else{i=rint(0,1);j=rint(i+1,n-1);down=false;let a;do{a=rint(11,49)/10}while(Number.isInteger(a));v=Math.round(a*fac(f,i,j))}}
   const F=fac(f,i,j),ans=Math.round((down?v*F:v/F)*1000)/1000,qs=down?`${nf(v)} ${S.U[i]} = ? ${S.U[j]}`:`${nf(v)} ${S.U[j]} = ? ${S.U[i]}`;
   const pu=down?S.U[i]:S.U[j];
   return{kind:"num",dec:!Number.isInteger(ans),ans,show:`${nf(ans)} ${down?S.U[j]:S.U[i]}`,q:[A.wipe(),...(rint(0,1)?[A.tx(pick([T("Omvandla:","Convert:","حوّل:"),T(`Gör om till ${down?S.U[j]:S.U[i]}:`,`Change to ${down?S.U[j]:S.U[i]}:`,`حوّل إلى ${down?S.U[j]:S.U[i]}:`)]),400,38,30,"k")]:[]),A.tx(qs,400,110,66),...unitPic(f,nf(v),pu)],sol:unitSol(f,i,j,v,down,qs)}}
  const t=rint(0,2);
  if(t===0){const m=pick([3,4,5,6,8]),k=pick([2,3]),p=4*k,tot=m*k,ans=tot/10;
   const q=[A.wipe(),...para(T(`Ett recept för 4 personer behöver ${m} dl mjölk. Hur många liter mjölk behövs till ${p} personer?`,`A recipe for 4 people needs ${m} dl of milk. How many litres of milk are needed for ${p} people?`,`تحتاج وصفة لأربعة أشخاص إلى ${m} ديسيلترات من الحليب. كم لترًا من الحليب نحتاج إلى ${p===8?"8 أشخاص":"12 شخصًا"}؟`),400,62,36,40,48),
    ...carton(110,260,110,180,`${m} dl`),qt(T("4 personer","4 people","4 أشخاص"),165,470,28,"o")];
   return{kind:"num",dec:true,ans,show:`${nf(ans)} l`,q,sol:[A.tx(`${p} ${D} 4 = ${k}`,560,230,42,"o"),fin(A.tx(`${m} dl ${M} ${k} = ${tot} dl`,560,310,42,"b")),fin(A.hl(390,352,340,62)),fin(A.tx(`${tot} dl = ${nf(ans)} l`,560,398,44,"g"))]}}
  if(t===1){let g,n;do{g=pick([2,3,5]);n=rint(3,15)}while(g*n<10||g*n>30||g*n%10===0&&g*n/10===1);const V=g*n/10;
   const q=[A.wipe(),...para(T(`En flaska rymmer ${nf(V)} l saft. Hur många glas med ${g} dl i varje kan du fylla?`,`A bottle holds ${nf(V)} l of juice. How many glasses of ${g} dl each can you fill?`,`في زجاجة ${nf(V)} لتر من العصير. كم كوبًا يمكنك أن تملأ إذا كانت سعة كل كوب ${g} ديسيلتر؟`),400,62,36,40,48),
    ...bottle(120,440,100,250,`${nf(V)} l`),...glass(260,440,80,120,.85),A.tx(`${g} dl`,260,482,32,"b")];
   return{kind:"num",ans:n,show:`${n}`,q,sol:[A.tx(`${nf(V)} l = ${g*n} dl`,580,230,42,"b"),fin(A.tx(`${g*n} ${D} ${g} = ${n}`,580,310,42)),fin(A.hl(420,352,320,62)),fin(A.tx(`${n} ${T("glas","glasses","أكواب")}`,580,398,44,"g"))]}}
  let p,w;do{p=pick([6,7,8,9,10,12]);w=rint(3,16)*50}while(w%100&&p%2);const hg=w/100,ans=hg*p;
  const q=[A.wipe(),...para(T(`Lösgodis kostar ${p} kr/hg. Du köper ${w} g. Hur mycket kostar godiset?`,`Pick-and-mix sweets cost ${p} kr/hg. You buy ${w} g. How much do the sweets cost?`,`سعر الحلوى السائبة ${p} كرونة لكل هكتوغرام. تشتري ${w} غرام. كم ثمن الحلوى؟`),400,62,36,40,48),
   ...kscale(200,470,280,`${w} g`),...candy(200,370)];
  return{kind:"num",ans,show:`${ans} kr`,q,sol:[A.tx(`${w} g = ${nf(hg)} hg`,580,230,42,"b"),fin(A.tx(`${nf(hg)} ${M} ${p} = ${ans}`,580,310,42)),fin(A.hl(440,352,280,62)),fin(A.tx(`${ans} kr`,580,398,46,"g"))]}}
});
Object.assign(HELPX,{units5:[
 {say:t3("Ett äpple väger ungefär 1 hg, alltså 100 g. Tio äpplen väger ungefär 1 kg.","An apple weighs about 1 hg, which is 100 g. Ten apples weigh about 1 kg.","كتلة التفاحة نحو 1 هكتوغرام، أي 100 غرام. وكتلة عشر تفاحات نحو 1 كيلوغرام."),
  draw:()=>{const o=[...kscale(250,470,380,"≈ 1 kg")],pts=[];for(let i=0;i<4;i++)pts.push([160+i*60,350]);for(let i=0;i<3;i++)pts.push([190+i*60,298]);for(let i=0;i<2;i++)pts.push([220+i*60,246]);pts.push([250,194]);
   pts.forEach(([x,y])=>o.push(A.p(R.circ(x,y,26)+`M${x},${y-26}l4,-12`,"r",4)));
   o.push(A.p(R.circ(560,110,30)+"M560,80l4,-12","r",4),A.tx("≈ 1 hg = 100 g",620,190,40,"b"),A.tx(T("10 äpplen ≈ 1 kg","10 apples ≈ 1 kg","10 تفاحات ≈ 1 kg"),620,330,40,"g"));return o}},
 {say:t3("Ett mjölkpaket på 1 liter fyller 10 små muggar med 1 dl i varje. Därför är 1 l = 10 dl.","A 1-litre milk carton fills 10 small cups of 1 dl each. That is why 1 l = 10 dl.","علبة حليب سعتها لتر واحد تملأ 10 أكواب صغيرة في كل منها 1 ديسيلتر. لذلك 1 l = 10 dl."),
  draw:()=>{const o=[...carton(60,170,130,210,"1 l"),A.arrow(210,270,270,270,"k")];for(let i=0;i<10;i++){const x=320+(i%5)*92,b=i<5?230:390;o.push(...glass(x,b,58,70,.8),qt(i+1,x,b-84,24,"b"))}
   o.push(A.hl(330,420,400,60),A.tx("1 l = 10 dl",530,465,46,"g"));return o}}]});
Object.assign(HINTSX,{units5:[
 {say:t3("Ner i trappan, till en mindre enhet: multiplicera. Upp i trappan, till en större enhet: dividera.","Down the staircase, to a smaller unit: multiply. Up the staircase, to a bigger unit: divide.","نزولًا في الدرج إلى وحدة أصغر: نضرب. وصعودًا إلى وحدة أكبر: نقسم."),cut:noFin},
 {say:t3("Räkna stegen i trappan. Varje steg är · 10, men från hg till g är det · 100.","Count the steps on the staircase. Each step is × 10, but from hg to g it is × 100.","عدّ درجات الدرج. كل درجة × 10، لكن من hg إلى g تكون × 100."),cut:noFin},
 {say:t3("Gör först om till samma enhet. Sedan räknar du.","First change to the same unit. Then work it out.","حوّل أولًا إلى الوحدة نفسها، ثم احسب."),cut:noFin}]});

/* ---------------------------------------------------------------- 10. Time and timetables */
const hm=t=>`${pad(Math.floor(t/60)%24)}:${pad(t%60)}`;
const arDur=(h,m)=>[h===0?"":h===1?"ساعة":h===2?"ساعتين":`${h} ساعات`,m===0?"":m>=3&&m<=10?`${m} دقائق`:`${m} دقيقة`].filter(Boolean).join(" و");
const durS=d=>d<60?`${d} min`:d%60?`${Math.floor(d/60)} h ${d%60} min`:`${d/60} h`;
function hops(pts,labs,y,finLast=true,finLabs=false){const n=pts.length,tot=pts[n-1]-pts[0],w=[];for(let i=0;i<n-1;i++)w.push(.4+(pts[i+1]-pts[i])/tot);
 const W=w.reduce((a,b)=>a+b,0),X=[100];w.forEach(v=>X.push(X[X.length-1]+600*v/W));
 const o=[A.p(R.line(70,y,730,y,.4)+X.map(x=>R.line(x,y-16,x,y+16,.2)).join(""),"k",4)];
 X.forEach((x,i)=>{if(i<n-1)o.push(A.tx(hm(pts[i]),x,y+54,34))});
 for(let i=0;i<n-1;i++){const b=-Math.min(56,(X[i+1]-X[i])*.32),t=A.tx(labs[i],(X[i]+X[i+1])/2,y-26+b/2-14,32,"b");o.push(A.arrow(X[i]+4,y-24,X[i+1]-4,y-24,"b",b),finLabs?fin(t):t)}
 const last=A.tx(hm(pts[n-1]),X[n-1],y+54,34,"r");o.push(finLast?fin(last):last);return o}
function durPts(t1,t2){const pts=[t1],labs=[],h1=Math.ceil(t1/60)*60,h2=Math.floor(t2/60)*60;
 if(h1>t1&&h1<=t2){pts.push(h1);labs.push(`${h1-t1} min`)}
 if(h2>pts[pts.length-1]){const k=(h2-pts[pts.length-1])/60;pts.push(h2);labs.push(`${k} h`)}
 if(t2>pts[pts.length-1]){labs.push(`${t2-pts[pts.length-1]} min`);pts.push(t2)}return{pts,labs}}
function durSum(labs,d){const l1=labs.join(" + "),mins=labs.filter(s=>/min/.test(s)).reduce((a,s)=>a+parseInt(s),0),hrs=labs.filter(s=>/ h$/.test(s)).reduce((a,s)=>a+parseInt(s),0);
 let l2=mins>=60&&labs.length>1?`= ${hrs?hrs+" h ":""}${mins} min = ${durS(d)}`:`= ${durS(d)}`;if(labs.length===1)return[null,`= ${durS(d)}`];return[l1,l2]}
function clock24(cx,cy,r,h,m){const o=clock(cx,cy,r,h%12,m);for(let i=1;i<=12;i++){const a=i*30*Math.PI/180;o.push(qt(i+12,cx+Math.sin(a)*(r+30),cy-Math.cos(a)*(r+30)+8,24,"o"))}return o}
function train(x,y,c="b"){return[A.p(R.rect(x,y,150,56,.3)+`M${x+150},${y}q36,0 36,56h-36`+[0,1,2].map(i=>R.rect(x+14+i*44,y+12,30,20,.2)).join("")+R.circ(x+34,y+66,10)+R.circ(x+116,y+66,10)+R.line(x-10,y+78,x+196,y+78,.2),c,3.5)]}
function bus(x,y,c="o"){return[A.p(R.rect(x,y,170,70,.3)+[0,1,2,3].map(i=>R.rect(x+12+i*38,y+12,28,24,.2)).join("")+R.circ(x+38,y+72,12)+R.circ(x+132,y+72,12),c,3.5)]}
const STOPS=()=>L({sv:["Centrum","Skolan","Simhallen","Stranden"],en:["Centre","School","Pool","Beach"],ar:["المركز","المدرسة","المسبح","الشاطئ"]});
const TT=[532,547,571,614];
const TIM={steps:[
 {say:t3("Ett dygn har 24 timmar. Efter klockan 12 fortsätter vi räkna: 13, 14, 15. Klockan 15:40 är alltså tjugo i fyra på eftermiddagen.",
   "A day has 24 hours. After 12 o'clock we keep counting: 13, 14, 15. So 15:40 is 3:40 pm, twenty to four in the afternoon.",
   "لليوم 24 ساعة. بعد الساعة 12 نتابع العدّ: 13، 14، 15. إذن الساعة 15:40 هي الرابعة إلا عشرين دقيقة بعد الظهر."),
  draw:()=>[A.wipe(),...clock24(240,255,160,3,40),A.tx("15:40",610,180,80,"r"),A.tx(T("tjugo i fyra","3:40 pm","الرابعة إلا عشرين"),610,290,40,"b"),A.tx(T("på eftermiddagen","in the afternoon","بعد الظهر"),610,350,34,"b")]},
 {say:t3("På eftermiddagen och kvällen lägger vi till 12 timmar. Klockan 3 på eftermiddagen blir 3 + 12 = 15, alltså 15:00. Klockan 24 är midnatt.",
   "In the afternoon and evening we add 12 hours. 3 o'clock in the afternoon becomes 3 + 12 = 15, so 15:00. 24 is midnight.",
   "بعد الظهر وفي المساء نضيف 12 ساعة. الساعة 3 بعد الظهر تصبح 3 + 12 = 15، أي 15:00. والساعة 24 هي منتصف الليل."),
  draw:()=>{const X=i=>92+i*56,o=[A.wipe(),A.tx(T("eftermiddag och kväll: + 12 timmar","afternoon and evening: + 12 hours","بعد الظهر والمساء: + 12 ساعة"),400,80,40,"o")];
   for(let i=0;i<12;i++)o.push(qt(i+1,X(i),190,34,"b"),qt(i+13,X(i),320,34,"o"));
   o.push(A.p([...Array(12)].map((_,i)=>R.arrow(X(i),206,X(i),286)).join(""),"#9aa8c4",2.5),A.loop(X(2),255,25,100,"r"),A.hl(250,392,300,62),A.tx("3 + 12 = 15",400,438,48,"g"));return o}},
 {say:t3("Hur många timmar är 135 minuter? Varje timme är 60 minuter. 60 + 60 = 120, och 15 minuter blir över. Alltså 135 min = 2 h 15 min.",
   "How many hours is 135 minutes? Each hour is 60 minutes. 60 + 60 = 120, and 15 minutes are left over. So 135 min = 2 h 15 min.",
   "كم ساعة في 135 دقيقة؟ كل ساعة 60 دقيقة. 60 + 60 = 120، وتبقى 15 دقيقة. إذن 135 دقيقة = ساعتان و15 دقيقة."),
  draw:()=>[A.wipe(),A.tx("135 min = ? h ? min",400,80,52),A.p(R.rect(130,190,240,70,.3)+R.rect(370,190,240,70,.3)+R.rect(610,190,60,70,.3),"k",4),A.hatch("M130,190h240v70h-240Z","b"),A.hatch("M370,190h240v70h-240Z","g"),A.hatch("M610,190h60v70h-60Z","o"),
   A.tx("60 min",250,170,32,"b"),A.tx("60 min",490,170,32,"g"),A.tx("15 min",660,170,32,"o"),A.tx("1 h",250,238,40,"b"),A.tx("1 h",490,238,40,"g"),
   A.tx("135 − 60 − 60 = 15",400,340,40),A.hl(210,382,380,64),A.tx("135 min = 2 h 15 min",400,430,48,"g")]},
 {say:t3("Tåget går 13:45 och är framme 16:20. Vi hoppar 15 min till 14:00, sedan 2 h till 16:00 och sist 20 min. Resan tar 2 h 35 min.",
   "The train leaves at 13:45 and arrives at 16:20. We jump 15 min to 14:00, then 2 h to 16:00 and finally 20 min. The journey takes 2 h 35 min.",
   "يغادر القطار الساعة 13:45 ويصل الساعة 16:20. نقفز 15 دقيقة إلى 14:00، ثم ساعتين إلى 16:00، وأخيرًا 20 دقيقة. الرحلة تستغرق ساعتين و35 دقيقة."),
  draw:()=>{const d=durPts(825,980);return[A.wipe(),...train(80,40),A.tx("13:45 → 16:20",520,95,52),...hops(d.pts,d.labs,290,false),A.tx("15 min + 2 h + 20 min",400,415,40,"b"),A.hl(250,433,300,58),A.tx("= 2 h 35 min",400,476,44,"g")]}},
 {say:t3("Det här är en tidtabell för buss 4. Varje rad visar en hållplats och när bussen går därifrån. Hur lång tid tar resan från Centrum till Stranden?",
   "This is a timetable for bus 4. Each row shows a stop and when the bus leaves it. How long is the ride from the Centre to the Beach?",
   "هذا جدول مواعيد الحافلة رقم 4. كل سطر يبيّن محطة وموعد مغادرة الحافلة منها. كم تستغرق الرحلة من المركز إلى الشاطئ؟"),
  draw:()=>{const n=STOPS(),o=[A.wipe(),A.hl(64,122,372,62),A.hl(64,326,372,62),A.p(R.rect(60,60,380,330,.4)+R.line(60,118,440,118,.3)+R.line(290,60,290,390,.3)+[1,2,3].map(i=>R.line(60,118+i*68,440,118+i*68,.2)).join(""),"k",3.5),
   A.tx(T("Hållplats","Stop","المحطة"),175,102,34,"o"),A.tx(T("Tid","Time","الوقت"),365,102,34,"o")];
   n.forEach((s,i)=>o.push(A.tx(s,175,164+i*68,34),A.tx(hm(TT[i]),365,164+i*68,36,"b")));
   o.push(...bus(80,405),A.tx(T("Buss 4","Bus 4","الحافلة 4"),360,460,36,"o"));return o}},
 {say:t3("Bussen går 08:52 och är vid Stranden 10:14. Det är 8 min till 09:00, 1 h till 10:00 och 14 min till. Resan tar 1 h 22 min.",
   "The bus leaves at 08:52 and reaches the Beach at 10:14. That is 8 min to 09:00, 1 h to 10:00 and 14 min more. The ride takes 1 h 22 min.",
   "تغادر الحافلة الساعة 08:52 وتصل إلى الشاطئ الساعة 10:14. أي 8 دقائق حتى 09:00، وساعة حتى 10:00، ثم 14 دقيقة. الرحلة تستغرق ساعة و22 دقيقة."),
  draw:()=>{const Y=[100,200,300,400],tm=["08:52","09:00","10:00","10:14"],lb=["8 min","1 h","14 min"],o=[];
   tm.forEach((s,i)=>o.push(A.tx(s,560,Y[i],38,i===0||i===3?"r":"k")));
   lb.forEach((s,i)=>o.push(A.arrow(615,Y[i]-6,615,Y[i+1]-34,"b",-36),A.tx(s,700,(Y[i]+Y[i+1])/2-4,32,"b")));
   o.push(A.hl(480,426,270,58),A.tx("= 1 h 22 min",615,468,42,"g"));return o}}
]};
LESSONS.push({id:"time5",subject:"math",grades:"5",kind:"wb",
 title:t3("Tid och tidtabeller","Time and timetables","الوقت وجداول المواعيد"),
 icon:`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#fff"/><circle cx="85" cy="90" r="58" fill="#fff" stroke="#1d2433" stroke-width="4"/><path d="M85 90V44" stroke="#2257c9" stroke-width="5" stroke-linecap="round" transform="rotate(240 85 90)"/><path d="M85 90L104 70" stroke="#1d2433" stroke-width="7" stroke-linecap="round"/><rect x="170" y="36" width="120" height="110" rx="6" fill="none" stroke="#1d2433" stroke-width="3"/><path d="M170 72H290M170 108H290" stroke="#1d2433" stroke-width="2"/><text x="230" y="64" font-family="Caveat,cursive" font-weight="700" font-size="26" text-anchor="middle" fill="#2257c9">08:52</text><text x="230" y="100" font-family="Caveat,cursive" font-weight="700" font-size="26" text-anchor="middle" fill="#2257c9">09:31</text><text x="230" y="136" font-family="Caveat,cursive" font-weight="700" font-size="26" text-anchor="middle" fill="#d63b2f">15:40</text></svg>`,
 steps:TIM.steps,mount:wbMount(TIM),
 gen(level){const M=MUL();
  if(level===0){let m;do{m=rint(65,250)}while(m%60===0);const h=Math.floor(m/60),r=m%60,u=Math.min(4,560/m),x0=400-m*u/2,W=60*u,o=[];
   const q=[A.wipe(),A.tx(`${m} min = ? h ? min`,400,100,62),A.p(R.rect(x0,200,m*u,70,.3),"k",4),A.tx(`${m} min`,400,314,32)];
   o.push(A.hatch(`M${f1(x0)},200h${f1(W)}v70h${f1(-W)}Z`,"b"),A.p(R.line(x0+W,200,x0+W,270,.2),"k",4),A.tx("1 h",x0+W/2,248,36,"b"),A.tx("60 min = 1 h",400,368,34,"b"));
   for(let i=1;i<h;i++)o.push(fin(A.hatch(`M${f1(x0+i*W)},200h${f1(W)}v70h${f1(-W)}Z`,i%2?"g":"b")),fin(A.p(R.line(x0+(i+1)*W,200,x0+(i+1)*W,270,.2),"k",4)),fin(A.tx("1 h",x0+(i+.5)*W,248,36,i%2?"g":"b")));
   o.push(fin(A.hatch(`M${f1(x0+h*W)},200h${f1(r*u)}v70h${f1(-r*u)}Z`,"o")),fin(A.tx(`${r} min`,Math.min(730,x0+h*W+r*u/2),186,30,"o")));
   o.push(fin(A.tx(`${m} − ${h} ${M} 60 = ${r}`,400,418,38)),fin(A.hl(200,430,400,58)),fin(A.tx(`${m} min = ${h} h ${r} min`,400,472,44,"g")));
   return{kind:"pair",ans:[h,r],labels:[t3("tim","h","ساعة"),t3("min","min","دقيقة")],check:(a,b)=>a===h&&b===r,show:`${h} h ${r} min`,q,sol:o}}
  if(level===1){let t1,d,t2;do{t1=rint(360,1080);d=rint(35,230);t2=t1+d}while(t1%60===0||t2%60===0||Math.floor(t2/60)===Math.floor(t1/60));
   const h=Math.floor(d/60),r=d%60,P2=durPts(t1,t2),[l1,l2]=durSum(P2.labs,d);
   const q=[A.wipe(),A.tx(T("Hur lång tid tar resan?","How long does the journey take?","كم تستغرق الرحلة؟"),400,62,40),...train(40,120),
    A.p(R.rect(270,90,440,140,.4)+R.line(270,160,710,160,.3)+R.line(500,90,500,230,.3),"k",3.5),A.tx(T("Avgång","Departure","المغادرة"),385,138,34),A.tx(T("Ankomst","Arrival","الوصول"),385,208,34),
    A.tx(hm(t1),605,140,40,"b"),A.tx(hm(t2),605,210,40,"r")];
   const sol=[...hops(P2.pts,P2.labs,320,false,true),fin(A.tx(l1,400,425,fitS(l1,700,38),"b")),fin(A.hl(200,442,400,54)),fin(A.tx(l2,400,482,fitS(l2,640,42),"g"))];
   return{kind:"pair",ans:[h,r],labels:[t3("tim","h","ساعة"),t3("min","min","دقيقة")],check:(a,b)=>a===h&&b===r,show:`${h} h ${r} min`,q,sol}}
  let t1,hh,mm,t2;do{t1=rint(360,1140);hh=rint(0,3);mm=rint(1,11)*5;t2=t1+hh*60+mm}while(hh===0&&mm<20||t2>=1430);
  const d=hh*60+mm,pts=[t1],labs=[];if(hh){pts.push(t1+hh*60);labs.push(`+ ${hh} h`)}const c=pts[pts.length-1],fh=Math.ceil(c/60)*60;
  if(fh>c&&fh<t2){pts.push(fh);labs.push(`+ ${fh-c} min`)}labs.push(`+ ${t2-pts[pts.length-1]} min`);pts.push(t2);
  const q=[A.wipe(),A.tx(T(`Bussen går ${hm(t1)}.`,`The bus leaves at ${hm(t1)}.`,`تغادر الحافلة الساعة ${hm(t1)}.`),400,60,38),A.tx(T(`Resan tar ${durS(d)}.`,`The ride takes ${durS(d)}.`,`تستغرق الرحلة ${arDur(hh,mm)}.`),400,108,38),
   A.tx(T("När är bussen framme?","When does the bus arrive?","متى تصل الحافلة؟"),400,156,38,"b"),...bus(110,320),...clock(540,340,130,Math.floor(t1/60)%12,t1%60)];
  return{kind:"pair",sep:":",ans:[Math.floor(t2/60),t2%60],check:(a,b)=>a%24===Math.floor(t2/60)&&b===t2%60,show:hm(t2),q,
   sol:[A.wipe(),A.tx(`${hm(t1)} + ${durS(d)} = ?`,400,80,48),...hops(pts,labs,280,true),fin(A.hl(300,388,200,70)),fin(A.tx(hm(t2),400,442,60,"g"))]}}
});
Object.assign(HELPX,{time5:[
 {say:t3("Tänk på dygnet som en lång linjal från 0 till 24. Klockan 14 är 2 timmar efter 12, alltså 2 på eftermiddagen.","Think of the day as a long ruler from 0 to 24. 14:00 is 2 hours after 12, so it is 2 o'clock in the afternoon.","تخيّل اليوم مسطرة طويلة من 0 إلى 24. الساعة 14 بعد الساعة 12 بساعتين، أي الثانية بعد الظهر."),
  draw:()=>{const X=h=>80+h*640/24,o=[A.hatch(`M${X(0)},200H${X(12)}V250H${X(0)}Z`,"o"),A.hatch(`M${X(12)},200H${X(24)}V250H${X(12)}Z`,"b"),A.p(R.rect(X(0),200,640,50,.3)+[...Array(23)].map((_,i)=>R.line(X(i+1),236,X(i+1),250,.1)).join(""),"k",3.5)];
   [0,6,12,18,24].forEach(h=>o.push(qt(h,X(h),290,30)));
   o.push(A.tx(T("förmiddag","morning","قبل الظهر"),X(6),170,34,"o"),A.tx(T("eftermiddag","afternoon","بعد الظهر"),X(18),170,34,"b"),A.arrow(X(14),380,X(14),262,"r"),A.tx("14",X(14),410,36,"r"),A.hl(260,420,280,60),A.tx("14 − 12 = 2",400,464,44,"g"));return o}},
 {say:t3("Räkna tid i hopp. Från 10:50 till 11:20: först 10 min till hel timme, sedan 20 min till. Det blir 30 min.","Count time in jumps. From 10:50 to 11:20: first 10 min to the full hour, then 20 min more. That makes 30 min.","احسب الوقت بالقفزات. من 10:50 إلى 11:20: أولًا 10 دقائق حتى الساعة الكاملة، ثم 20 دقيقة أخرى. المجموع 30 دقيقة."),
  draw:()=>[...hops([650,660,680],["10 min","20 min"],260,false),A.hl(250,382,300,62),A.tx("10 + 20 = 30 min",400,428,44,"g")]}]});
Object.assign(HINTSX,{time5:[
 {say:t3("Hur många hela 60 får plats i talet? Det som blir över är minuter.","How many whole 60s fit into the number? What is left over is minutes.","كم مرة يدخل العدد 60 في العدد؟ ما يتبقى هو الدقائق."),cut:noFin},
 {say:t3("Hoppa först till hel timme, sedan hela timmar, sist resten. Lägg ihop hoppen.","First jump to the full hour, then whole hours, then the rest. Add up the jumps.","اقفز أولًا إلى الساعة الكاملة، ثم الساعات الكاملة، ثم الباقي. واجمع القفزات."),cut:noFin},
 {say:t3("Lägg först till de hela timmarna. Lägg sedan till minuterna, gärna via hel timme.","First add the whole hours. Then add the minutes, going via the full hour.","أضف الساعات الكاملة أولًا، ثم أضف الدقائق مرورًا بالساعة الكاملة."),cut:noFin}]});

/* ---------------------------------------------------------------- 11. Area of triangles and composite shapes */
const lgrid=(x,y,c,r,u)=>{let g="";for(let i=0;i<=c;i++)g+=`M${f1(x+i*u)},${f1(y)}v${f1(r*u)}`;for(let j=0;j<=r;j++)g+=`M${f1(x)},${f1(y+j*u)}h${f1(c*u)}`;return A.p(g,"#9aa8c4",1.6)};
const ra=(x,y,dx,dy,s=18)=>A.p(`M${f1(x+dx*s)},${f1(y)}l0,${dy*s}l${-dx*s},0`,"r",3);
const vdim=(x,y1,y2,lab,c="k")=>[A.p(R.line(x,y1,x,y2,.2)+`M${x-8},${y1}h16M${x-8},${y2}h16`,c,2.5),A.tx(lab,x-38,(y1+y2)/2+10,28,c)];
const ARF=()=>T("basen · höjden / 2","base × height ÷ 2","القاعدة × الارتفاع ÷ 2");
const AR5={steps:[
 {say:t3("Rektangeln är 6 cm lång och 4 cm bred, så arean är 6 · 4 = 24 cm². Nu klipper vi längs diagonalen, från hörn till hörn.",
   "The rectangle is 6 cm long and 4 cm wide, so its area is 6 × 4 = 24 cm². Now we cut along the diagonal, from corner to corner.",
   "طول المستطيل 6 سم وعرضه 4 سم، فمساحته 6 × 4 = 24 سم². الآن نقصّه على طول القطر، من رأس إلى رأس."),
  draw:()=>[A.wipe(),lgrid(70,110,6,4,60),A.p(R.rect(70,110,360,240,.4),"k",4.5),A.tx(`6 ${CM()}`,250,92,36),A.tx(`4 ${CM()}`,34,240,32),A.tx(`6 ${MUL()} 4 = 24 ${CM2()}`,620,190,44,"b"),A.p(R.dashed(70,350,430,110),"r",5)]},
 {say:t3("Vi får två likadana trianglar. Varje triangel är halva rektangeln: 24 / 2 = 12 cm².",
   "We get two identical triangles. Each triangle is half of the rectangle: 24 ÷ 2 = 12 cm².",
   "نحصل على مثلثين متطابقين. كل مثلث نصف المستطيل: 24 ÷ 2 = 12 سم²."),
  draw:()=>[A.hatch("M70,350L430,350L430,110Z","o"),A.hatch("M70,350L70,110L430,110Z","b"),A.tx(T("2 likadana trianglar","2 identical triangles","مثلثان متطابقان"),620,270,34),A.hl(465,312,310,64),A.tx(`24 ${DIVS()} 2 = 12 ${CM2()}`,620,360,44,"g")]},
 {say:t3("Det gäller alla trianglar. Höjden delar rektangeln i två delar, och triangeln är halva varje del. Arean är basen · höjden / 2.",
   "This works for every triangle. The height splits the rectangle into two parts, and the triangle is half of each part. The area is base × height ÷ 2.",
   "هذا يصحّ لكل مثلث. الارتفاع يقسم المستطيل إلى جزأين، والمثلث نصف كل جزء. المساحة = القاعدة × الارتفاع ÷ 2."),
  draw:()=>[A.wipe(),A.p(R.dashed(100,390,100,222)+R.dashed(100,222,436,222)+R.dashed(436,222,436,390),"b",3),A.hatch("M100,390L226,222L436,390Z","g"),A.p(plines([[100,390],[226,222],[436,390]]),"k",4.5),
   A.p(R.dashed(226,222,226,390),"r",3.5),ra(226,390,1,-1),A.tx(`8 ${CM()}`,268,434,36),...vdim(60,222,390,`4 ${CM()}`,"r"),
   A.tx(T("Area =","Area =","المساحة ="),620,170,40),A.tx(ARF(),620,228,34),A.hl(450,290,345,62),A.tx(`8 ${MUL()} 4 ${DIVS()} 2 = 16 ${CM2()}`,622,336,40,"g")]},
 {say:t3("Huset är en sammansatt figur. Vi delar det i en rektangel och en triangel, räknar ut varje del och lägger ihop: 24 + 12 = 36 cm².",
   "The house is a composite shape. We split it into a rectangle and a triangle, work out each part and add them: 24 + 12 = 36 cm².",
   "البيت شكل مركّب. نقسمه إلى مستطيل ومثلث، ونحسب مساحة كل جزء ثم نجمع: 24 + 12 = 36 سم²."),
  draw:()=>{const M=MUL(),D=DIVS();return[A.wipe(),A.p(plines([[124,396],[124,228],[250,60],[376,228],[376,396]]),"k",4.5),A.tx(`6 ${CM()}`,250,440,36),...vdim(88,228,396,`4 ${CM()}`),...vdim(88,60,228,`4 ${CM()}`,"r"),A.p(R.dashed(96,60,238,60),"#9aa8c4",2),
   A.p(R.dashed(124,228,376,228),"k",3),A.p(R.dashed(250,60,250,228),"r",3),ra(250,228,1,-1),A.hatch("M124,228H376V396H124Z","b"),A.tx(`6 ${M} 4 = 24`,615,160,42,"b"),
   A.hatch("M124,228L250,60L376,228Z","o"),A.tx(`6 ${M} 4 ${D} 2 = 12`,615,250,42,"o"),A.hl(445,300,340,64),A.tx(`24 + 12 = 36 ${CM2()}`,615,348,44,"g")]}},
 {say:t3("Omkretsen är vägen runt kanten: 5 + 5 + 4 + 6 + 4 = 24 cm. Arean är ytan inuti: 36 cm². Omkrets mäts i cm, men area i cm².",
   "The perimeter is the way round the edge: 5 + 5 + 4 + 6 + 4 = 24 cm. The area is the surface inside: 36 cm². Perimeter is measured in cm, but area in cm².",
   "المحيط هو الطريق حول الحافة: 5 + 5 + 4 + 6 + 4 = 24 سم. والمساحة هي السطح في الداخل: 36 سم². نقيس المحيط بالسنتيمتر، والمساحة بالسنتيمتر المربع."),
  draw:()=>[A.wipe(),A.hatch("M124,396V228L250,60L376,228V396Z","b"),A.p(plines([[124,396],[124,228],[250,60],[376,228],[376,396]]),"r",7),
   A.tx(`5 ${CM()}`,154,130,32,"r"),A.tx(`5 ${CM()}`,346,130,32,"r"),A.tx(`4 ${CM()}`,78,322,32,"r"),A.tx(`4 ${CM()}`,422,322,32,"r"),A.tx(`6 ${CM()}`,250,440,34,"r"),
   A.tx(T("Omkrets","Perimeter","المحيط"),615,100,42,"r"),A.tx("5 + 5 + 4 + 6 + 4",615,165,38,"r"),A.tx(`= 24 ${CM()}`,615,228,46,"r"),
   A.tx(T("Area","Area","المساحة"),615,320,42,"b"),A.tx(`= 36 ${CM2()}`,615,385,46,"b")]}
]};
LESSONS.push({id:"area5",subject:"math",grades:"5",kind:"wb",
 title:t3("Area av trianglar och sammansatta figurer","Area of triangles and composite shapes","مساحة المثلثات والأشكال المركّبة"),
 icon:`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#fff"/>${[...Array(11)].map((_,i)=>`<path d="M${60+i*20} 30V150" stroke="#9aa8c4" stroke-width="1.2"/>`).join("")}${[...Array(7)].map((_,j)=>`<path d="M60 ${30+j*20}H260" stroke="#9aa8c4" stroke-width="1.2"/>`).join("")}<path d="M60 150H260V30Z" fill="#e07b00" fill-opacity=".25" stroke="#1d2433" stroke-width="4" stroke-linejoin="round"/><path d="M60 150V30H260" fill="none" stroke="#2257c9" stroke-width="3" stroke-dasharray="8 7"/></svg>`,
 steps:AR5.steps,mount:wbMount(AR5),
 gen(level){const M=MUL(),D=DIVS(),ask=A.tx(T("Vad är arean?","What is the area?","ما المساحة؟"),620,90,38);
  if(level===0){let a,b;do{a=rint(3,9);b=rint(2,7)}while(a*b%2);const u=Math.min(60,360/a,290/b),x0=60+(400-a*u)/2,y0=105+(300-b*u)/2,yb=y0+b*u,xr=x0+a*u;
   const l1=`${a} ${M} ${b} = ${a*b}`,l2=`${a*b} ${D} 2 = ${a*b/2} ${CM2()}`;
   return{kind:"num",ans:a*b/2,show:`${a*b/2} ${CM2()}`,q:[A.wipe(),lgrid(x0,y0,a,b,u),A.p(plines([[x0,y0],[x0,yb],[xr,yb]]),"k",4.5),ra(x0,yb,1,-1),A.tx(`${a} ${CM()}`,(x0+xr)/2,yb+40,32),A.tx(`${b} ${CM()}`,x0-42,(y0+yb)/2+10,30),ask],
    sol:[A.p(R.dashed(x0,y0,xr,y0)+R.dashed(xr,y0,xr,yb),"b",3.5),A.hatch(`M${f1(x0)},${f1(y0)}L${f1(x0)},${f1(yb)}L${f1(xr)},${f1(yb)}Z`,"o"),A.tx(T("halva rektangeln","half the rectangle","نصف المستطيل"),620,190,32,"b"),
     fin(A.tx(l1,620,262,42,"b")),fin(A.hl(460,304,320,62)),fin(A.tx(l2,620,350,fitS(l2,310,42),"g"))]}}
  if(level===1){let b,h,p,u;do{b=rint(5,12);h=rint(3,8);p=rint(1,b-1);u=Math.min(40,340/b,290/h)}while(b*h%2);
   const x0=105+(340-b*u)/2,yb=110+(290+h*u)/2,ya=yb-h*u,xa=x0+p*u,xe=x0+b*u,l1=`${b} ${M} ${h} = ${b*h}`,l2=`${b*h} ${D} 2 = ${b*h/2} ${CM2()}`;
   return{kind:"num",ans:b*h/2,show:`${b*h/2} ${CM2()}`,q:[A.wipe(),A.p(plines([[x0,yb],[xa,ya],[xe,yb]]),"k",4.5),A.p(R.dashed(xa,ya,xa,yb),"r",3.5),ra(xa,yb,p>b/2?-1:1,-1),A.tx(`${b} ${CM()}`,(x0+xe)/2,yb+42,32),...vdim(x0-26,ya,yb,`${h} ${CM()}`,"r"),A.p(R.dashed(x0-34,ya,xa-10,ya),"#9aa8c4",2),ask],
    sol:[A.p(R.dashed(x0,yb,x0,ya)+R.dashed(x0,ya,xe,ya)+R.dashed(xe,ya,xe,yb),"b",3),A.hatch(`M${f1(x0)},${f1(yb)}L${f1(xa)},${f1(ya)}L${f1(xe)},${f1(yb)}Z`,"g"),A.tx(ARF(),620,190,30),
     fin(A.tx(l1,620,262,42,"b")),fin(A.hl(460,304,320,62)),fin(A.tx(l2,620,350,fitS(l2,310,42),"g"))]}}
  if(rint(0,1)){const w=pick([4,6,8]),hw=rint(2,5),r=rint(2,4),u=Math.min(56,330/w,320/(hw+r)),x0=280-w*u/2,top=88+(320-(hw+r)*u)/2,yw=top+r*u,yb=yw+hw*u,xm=x0+w*u/2,xe=x0+w*u;
   const A1=w*hw,A2=w*r/2,tot=A1+A2;
   return{kind:"num",ans:tot,show:`${tot} ${CM2()}`,q:[A.wipe(),A.p(plines([[x0,yb],[x0,yw],[xm,top],[xe,yw],[xe,yb]]),"k",4.5),A.p(R.dashed(xm,top,xm,yw),"r",3),ra(xm,yw,1,-1),A.p(R.dashed(x0-36,top,xm-12,top),"#9aa8c4",2),
     A.tx(`${w} ${CM()}`,xm,yb+40,32),...vdim(x0-30,yw,yb,`${hw} ${CM()}`),...vdim(x0-30,top,yw,`${r} ${CM()}`,"r"),ask],
    sol:[A.p(R.dashed(x0,yw,xe,yw),"k",3),A.hatch(`M${f1(x0)},${f1(yw)}H${f1(xe)}V${f1(yb)}H${f1(x0)}Z`,"b"),fin(A.tx(`${w} ${M} ${hw} = ${A1}`,620,180,40,"b")),
     A.hatch(`M${f1(x0)},${f1(yw)}L${f1(xm)},${f1(top)}L${f1(xe)},${f1(yw)}Z`,"o"),fin(A.tx(`${w} ${M} ${r} ${D} 2 = ${A2}`,620,260,40,"o")),fin(A.hl(450,304,340,62)),fin(A.tx(`${A1} + ${A2} = ${tot} ${CM2()}`,620,350,fitS(`${A1} + ${A2} = ${tot} cm2`,330,42),"g"))]}}
  let w,h,t;do{w=rint(3,7);h=rint(2,5);t=rint(2,5)}while(t*h%2);const u=Math.min(56,370/(w+t),290/h),x0=270-(w+t)*u/2,y0=100+(300-h*u)/2,yb=y0+h*u,xs=x0+w*u,xe=x0+(w+t)*u,A1=w*h,A2=t*h/2,tot=A1+A2;
  return{kind:"num",ans:tot,show:`${tot} ${CM2()}`,q:[A.wipe(),A.p(plines([[x0,y0],[xs,y0],[xe,yb],[x0,yb]]),"k",4.5),ra(x0,y0,1,1),ra(x0,yb,1,-1),A.p(`M${f1(xs)},${f1(yb-10)}v20`,"k",3),
    A.tx(`${w} ${CM()}`,(x0+xs)/2,y0-16,32),A.tx(`${h} ${CM()}`,x0-42,(y0+yb)/2+10,30),A.tx(`${t} ${CM()}`,(xs+xe)/2,yb+40,32),ask],
   sol:[A.p(R.dashed(xs,y0,xs,yb),"k",3),A.hatch(`M${f1(x0)},${f1(y0)}H${f1(xs)}V${f1(yb)}H${f1(x0)}Z`,"b"),fin(A.tx(`${w} ${M} ${h} = ${A1}`,620,180,40,"b")),
    A.hatch(`M${f1(xs)},${f1(y0)}L${f1(xe)},${f1(yb)}L${f1(xs)},${f1(yb)}Z`,"o"),fin(A.tx(`${t} ${M} ${h} ${D} 2 = ${A2}`,620,260,40,"o")),fin(A.hl(450,304,340,62)),fin(A.tx(`${A1} + ${A2} = ${tot} ${CM2()}`,620,350,fitS(`${A1} + ${A2} = ${tot} cm2`,330,42),"g"))]}}
});
Object.assign(HELPX,{area5:[
 {say:t3("Tänk på en fyrkantig macka som du skär från hörn till hörn. Du får två lika stora halvor. Varje triangel är hälften av mackan.","Think of a square sandwich that you cut from corner to corner. You get two equal halves. Each triangle is half of the sandwich.","فكّر في شطيرة مربعة تقطعها من رأس إلى رأس. تحصل على نصفين متساويين، وكل مثلث نصف الشطيرة."),
  draw:()=>[A.p("M120,400V170Q120,90 200,100Q260,60 320,100Q400,90 400,170V400Z","o",5),A.hatch("M140,380V180L380,380Z","o"),A.hatch("M140,180H380V380Z","g"),A.p(R.rect(140,180,240,200,.3),"#c9a26b",3),A.p(R.dashed(140,180,380,380),"r",5),
   A.tx(T("1 macka","1 sandwich","شطيرة واحدة"),610,180,40),A.tx(T("= 2 halvor","= 2 halves","= نصفان"),610,260,40,"r"),A.hl(470,320,280,62),A.tx(T("triangel = ½","triangle = ½","المثلث = ½"),610,366,40,"g")]}]});
Object.assign(HINTSX,{area5:[
 {say:t3("Rita klart rektangeln runt triangeln. Triangeln är hälften av rektangeln.","Finish drawing the rectangle around the triangle. The triangle is half of the rectangle.","أكمل رسم المستطيل حول المثلث. المثلث نصف المستطيل."),cut:noFin},
 {say:t3("Arean är basen gånger höjden, delat med 2.","The area is the base times the height, divided by 2.","المساحة هي القاعدة ضرب الارتفاع، مقسومًا على 2."),cut:noFin},
 {say:t3("Dela figuren i en rektangel och en triangel. Räkna ut varje del och lägg ihop.","Split the shape into a rectangle and a triangle. Work out each part and add them.","قسّم الشكل إلى مستطيل ومثلث. احسب كل جزء ثم اجمع."),cut:noFin}]});

/* ---------------------------------------------------------------- 12. Angles and the protractor */
function prot(cx,cy,r){let t="";for(let a=0;a<=180;a+=5){const l=a%10?10:20,[x1,y1]=P(cx,cy,r,a),[x2,y2]=P(cx,cy,r-l,a);t+=`M${f1(x1)},${f1(y1)}L${f1(x2)},${f1(y2)}`}
 const o=[A.p(`M${cx-r},${cy}A${r},${r} 0 0 1 ${cx+r},${cy}`+R.line(cx+r,cy,cx-r,cy,.3),"k",4),A.p(t,"k",2),A.p(R.circ(cx,cy,7)+`M${cx},${cy-20}v10`,"k",2.5)];
 for(let a=0;a<=180;a+=10){const [x,y]=P(cx,cy,r+26,a);o.push(qt(a,x,Math.min(y+8,cy-12),23))}return o}
const leg=(cx,cy,a,len,c="b")=>A.p(R.line(cx,cy,...P(cx,cy,len,a),.2),c,5);
const albl=(cx,cy,a,d,s,c,size=32)=>{const [x,y]=P(cx,cy,d,a);return A.tx(s,x,y+size*.35,size,c)};
const ANG5={steps:[
 {say:t3("Vinklar mäter vi i grader. En gradskiva är en halv cirkel med en skala från 0° till 180°.","We measure angles in degrees. A protractor is a half circle with a scale from 0° to 180°.","نقيس الزوايا بالدرجات. المنقلة نصف دائرة عليها تدريج من 0° إلى 180°."),
  draw:()=>[A.wipe(),A.tx(T("gradskiva","protractor","المنقلة"),400,70,44,"o"),...prot(400,440,270),...[0,90,180].map(a=>A.loop(...P(400,440,296,a).map((v,i)=>i?Math.min(v,420):v),28,18,"o"))]},
 {say:t3("Lägg gradskivans mitt på vinkelns spets, så att det ena benet pekar mot 0. Där det andra benet korsar skalan läser vi av vinkeln: 50°.","Put the centre of the protractor on the point of the angle, so that one arm points to 0. Where the other arm crosses the scale, we read the angle: 50°.","ضع مركز المنقلة على رأس الزاوية بحيث يشير أحد الضلعين إلى 0. حيث يقطع الضلع الآخر التدريج نقرأ الزاوية: 50°."),
  draw:()=>[leg(400,440,0,330),leg(400,440,50,270),A.p(arc(400,440,60,0,50),"r",4),A.loop(...P(400,440,296,50),28,19,"r"),A.tx("50°",120,190,70,"g")]},
 {say:t3("Några vinklar är extra viktiga. En rät vinkel är 90°, en rak vinkel är 180° och ett helt varv är 360°.","Some angles are extra important. A right angle is 90°, a straight angle is 180° and a full turn is 360°.","بعض الزوايا مهمة جدًا: الزاوية القائمة 90°، والزاوية المستقيمة 180°، والدورة الكاملة 360°."),
  draw:()=>[A.wipe(),...angleAt(80,330,90,170,"b"),A.tx("90°",165,400,48,"b"),A.tx(T("rät vinkel","right angle","زاوية قائمة"),165,452,32),
   A.p(R.line(300,330,520,330,.3),"g",5),A.p(arc(410,330,40,0,180),"r",3.5),A.p(dots([[410,330]]),"g",12),A.tx("180°",410,400,48,"g"),A.tx(T("rak vinkel","straight angle","زاوية مستقيمة"),410,452,32),
   A.p(R.line(650,260,750,260,.3),"o",5),A.p(arc(650,260,48,6,344),"r",3.5),A.arrow(...P(650,260,48,330),...P(650,260,48,352),"r"),A.p(dots([[650,260]]),"o",12),A.tx("360°",655,400,48,"o"),A.tx(T("helt varv","full turn","دورة كاملة"),655,452,32)]},
 {say:t3("En spetsig vinkel är mindre än 90°. En trubbig vinkel är större än 90°, men mindre än 180°.","An acute angle is less than 90°. An obtuse angle is more than 90°, but less than 180°.","الزاوية الحادة أصغر من 90°، والزاوية المنفرجة أكبر من 90° وأصغر من 180°."),
  draw:()=>[A.wipe(),...angleAt(60,330,40,190,"b"),...angleAt(330,330,90,170,"g"),...angleAt(630,330,130,140,"o"),
   ...L(ANG).map((s,i)=>A.tx(s,[155,415,655][i],400,40,["b","g","o"][i])),A.tx("40° < 90°",155,455,34),A.tx("= 90°",415,455,34),A.tx("130° > 90°",655,455,34)]},
 {say:t3("Vinklarna på en rak linje är tillsammans 180°. Är den ena 130° blir den andra 180° − 130° = 50°.","The angles on a straight line add up to 180°. If one is 130°, the other is 180° − 130° = 50°.","مجموع الزوايا على خط مستقيم 180°. إذا كانت إحداها 130° فالأخرى 180° − 130° = 50°."),
  draw:()=>[A.wipe(),A.p(R.line(100,320,700,320,.4),"k",5),leg(400,320,50,240,"k"),A.p(arc(400,320,70,50,180),"o",4),albl(400,320,115,125,"130°","o",36),
   A.tx(T("rak linje = 180°","straight line = 180°","الخط المستقيم = 180 درجة"),400,372,32,"r"),A.hl(230,396,340,62),A.tx("180° − 130° = 50°",400,442,46,"g"),A.p(arc(400,320,56,0,50),"g",4),albl(400,320,25,125,"50°","g",36)]},
 {say:t3("Riv av hörnen på en triangel och lägg dem i rad. De bildar en rak vinkel, så vinklarna i en triangel är alltid 180° tillsammans.","Tear the corners off a triangle and put them in a row. They make a straight angle, so the angles of a triangle always add up to 180°.","مزّق زوايا مثلث وضعها متجاورة. إنها تكوّن زاوية مستقيمة، لذلك مجموع زوايا المثلث دائمًا 180°."),
  draw:()=>{const C=[204.5,167];return[A.wipe(),A.p(plines([[70,400],[400,400],C]),"k",4.5),A.hatch(sector(70,400,58,0,60),"o"),A.hatch(sector(400,400,58,130,180),"g"),A.hatch(sector(C[0],C[1],58,240,310),"b"),
   albl(70,400,30,92,"60°","o",32),albl(400,400,155,92,"50°","g",32),albl(C[0],C[1],275,94,"70°","b",32),A.arrow(340,200,470,200,"k",-30),
   A.p(R.line(460,340,780,340,.3),"k",4),A.hatch(sector(620,340,95,120,180),"o"),A.p(sector(620,340,95,120,180),"o",3),A.hatch(sector(620,340,95,50,120),"b"),A.p(sector(620,340,95,50,120),"b",3),A.hatch(sector(620,340,95,0,50),"g"),A.p(sector(620,340,95,0,50),"g",3),
   albl(620,340,150,132,"60°","o",32),albl(620,340,85,128,"70°","b",32),albl(620,340,25,132,"50°","g",32),A.hl(220,412,360,62),A.tx("60° + 70° + 50° = 180°",400,458,44,"g")]}}
]};
function triPts(al,be){let xc,yc;const ta=Math.tan(rad(al)),tb=Math.tan(rad(be));
 if(al===90){xc=0;yc=tb}else if(be===90){xc=1;yc=ta}else{yc=ta*tb/(ta+tb);xc=yc/ta}
 const mn=Math.min(0,xc),mx=Math.max(1,xc),s=Math.min(440/(mx-mn),270/yc),X=x=>400+(x-(mn+mx)/2)*s,Y=y=>370-y*s;return[[X(0),Y(0)],[X(1),Y(0)],[X(xc),Y(yc)]]}
function cornerInfo(V,i){const p=V[i],a=V[(i+1)%3],b=V[(i+2)%3],u=q=>{const dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy);return[dx/l,dy/l]},u1=u(a),u2=u(b);
 const bx=u1[0]+u2[0],by=u1[1]+u2[1],bl=Math.hypot(bx,by),ang=Math.acos(Math.max(-1,Math.min(1,u1[0]*u2[0]+u1[1]*u2[1])))*180/Math.PI;
 const a1=Math.atan2(-u1[1],u1[0])*180/Math.PI,a2=Math.atan2(-u2[1],u2[0])*180/Math.PI;let s=a1,d=((a2-a1)%360+360)%360;if(d>180){s=a2;d=360-d}
 return{p,u1,u2,dir:[bx/bl,by/bl],ang,s,d}}
LESSONS.push({id:"angles",subject:"math",grades:"5",kind:"wb",
 title:t3("Vinklar och gradskiva","Angles and the protractor","الزوايا والمنقلة"),
 icon:`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#fff"/><path d="M45 155A115 115 0 0 1 275 155Z" fill="#e07b00" fill-opacity=".1" stroke="#1d2433" stroke-width="4" stroke-linejoin="round"/>${[...Array(19)].map((_,i)=>{const a=i*10*Math.PI/180,l=i%9?10:18;return`<path d="M${(160+115*Math.cos(a)).toFixed(1)} ${(155-115*Math.sin(a)).toFixed(1)}L${(160+(115-l)*Math.cos(a)).toFixed(1)} ${(155-(115-l)*Math.sin(a)).toFixed(1)}" stroke="#1d2433" stroke-width="2"/>`}).join("")}<path d="M160 155H300M160 155L${(160+140*Math.cos(Math.PI*50/180)).toFixed(1)} ${(155-140*Math.sin(Math.PI*50/180)).toFixed(1)}" stroke="#2257c9" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M200 155A40 40 0 0 0 185.7 124.4" stroke="#d63b2f" stroke-width="4" fill="none"/></svg>`,
 steps:ANG5.steps,mount:wbMount(ANG5),
 gen(level){
  if(level===0&&!rint(0,2)){const ty=rint(0,3),d=[rint(3,8)*10,90,rint(10,16)*10,180][ty],cx=400,cy=380;
   const opts=[T("spetsig","acute","حادة"),T("rät","right","قائمة"),T("trubbig","obtuse","منفرجة"),T("rak","straight","مستقيمة")];
   const why=[T("mindre än 90°","less than 90°","أقل من 90 درجة"),T("exakt 90°","exactly 90°","90 درجة تمامًا"),T("mellan 90° och 180°","between 90° and 180°","بين 90 و180 درجة"),T("exakt 180°","exactly 180°","180 درجة تمامًا")][ty];
   return{kind:"choice",opts,ans:ty,show:opts[ty],q:[A.wipe(),A.tx(pick([T("Vilken sorts vinkel är det?","What kind of angle is it?","ما نوع هذه الزاوية؟"),T("Är vinkeln spetsig, rät, trubbig eller rak?","Is the angle acute, right, obtuse or straight?","هل الزاوية حادة أم قائمة أم منفرجة أم مستقيمة؟")]),400,60,32),leg(cx,cy,0,240,"k"),leg(cx,cy,d,240,"k"),A.p(arc(cx,cy,56,0,d),"b",4)],
    sol:[A.tx(`${d}°`,640,180,52,"b"),fin(A.tx(why,400,450,36,"r")),fin(A.tx(`→ ${opts[ty]}`,640,250,44,"g"))]}}
  if(level===0){const d=Math.random()<.7?rint(1,17)*10:rint(1,16)*10+5,cx=400,cy=440,r=262,ax=d<=90?100:700;
   return{kind:"num",ans:d,show:`${d}°`,q:[A.wipe(),A.tx(pick([T("Hur många grader är vinkeln?","How many degrees is the angle?","كم درجة هذه الزاوية؟"),T("Mät vinkeln med gradskivan.","Measure the angle with the protractor.","قِس الزاوية بالمنقلة."),T("Hur stor är vinkeln? Svara i grader.","How big is the angle? Answer in degrees.","ما قياس الزاوية؟ أجب بالدرجات.")]),400,60,36),...prot(cx,cy,r),leg(cx,cy,0,r+50),leg(cx,cy,d,r)],
    sol:[A.p(arc(cx,cy,60,0,d),"r",4),fin(d%10?A.p(dots([P(cx,cy,r,d)]),"r",14):A.loop(...P(cx,cy,r+26,d).map((v,i)=>i?Math.min(v,cy-21):v),28,19,"r")),fin(A.tx(`${d}°`,ax,190,68,"g"))]}}
  if(level===1){const a=rint(25,155),right=rint(0,1),th=right?a:180-a,k=right?[0,th]:[th,180],u=right?[th,180]:[0,th],x=180-a;
   return{kind:"num",ans:x,show:`${x}°`,q:[A.wipe(),A.tx(T("Hur stor är vinkeln?","How big is the angle?","ما قياس الزاوية؟"),400,58,40),A.p(R.line(100,320,700,320,.4),"k",5),leg(400,320,th,220,"k"),
     A.p(arc(400,320,52,k[0],k[1]),"b",4),albl(400,320,(k[0]+k[1])/2,122,`${a}°`,"b",36),A.p(arc(400,320,72,u[0],u[1]),"r",4),albl(400,320,(u[0]+u[1])/2,122,"?","r",44)],
    sol:[A.tx(T("rak linje = 180°","straight line = 180°","الخط المستقيم = 180 درجة"),400,370,32,"r"),A.tx(`${a}° + ? = 180°`,400,428,40),fin(A.hl(220,446,360,52)),fin(A.tx(`? = 180° − ${a}° = ${x}°`,400,484,42,"g"))]}}
  let an;do{an=[rint(35,100),rint(35,100)];if(rint(0,2)===0)an[rint(0,1)]=90;an[2]=180-an[0]-an[1]}while(an[2]<35||an[2]>110);
  const V=triPts(an[0],an[1]),k=rint(0,2),kn=[0,1,2].filter(i=>i!==k),o=[A.wipe(),A.tx(T("Vilken vinkel fattas?","Which angle is missing?","ما الزاوية الناقصة؟"),400,58,40),A.p(plines(V),"k",4.5)];
  V.forEach((_,i)=>{const c=cornerInfo(V,i),col=i===k?"r":"b";
   if(an[i]===90)o.push(A.p(`M${f1(c.p[0]+c.u1[0]*22)},${f1(c.p[1]+c.u1[1]*22)}L${f1(c.p[0]+(c.u1[0]+c.u2[0])*22)},${f1(c.p[1]+(c.u1[1]+c.u2[1])*22)}L${f1(c.p[0]+c.u2[0]*22)},${f1(c.p[1]+c.u2[1]*22)}`,col,3.5));
   else o.push(A.p(arc(c.p[0],c.p[1],34,c.s,c.s+c.d),col,3.5));
   const dl=Math.max(58,Math.min(122,28/Math.sin(rad(an[i]/2))+18)),sz=i===k?44:34;o.push(A.tx(i===k?"?":`${an[i]}°`,c.p[0]+c.dir[0]*dl,c.p[1]+c.dir[1]*dl+sz*.35,sz,col))});
  const x=an[k],a1=an[kn[0]],a2=an[kn[1]];
  return{kind:"num",ans:x,show:`${x}°`,q:o,sol:[A.tx(`${a1}° + ${a2}° + ? = 180°`,400,428,40),fin(A.hl(170,446,460,52)),fin(A.tx(`? = 180° − ${a1}° − ${a2}° = ${x}°`,400,484,42,"g"))]}}
});
Object.assign(HELPX,{angles:[
 {say:t3("Tänk på en pizza. Hela pizzan är ett helt varv, 360°. En halv pizza är 180°, och en fjärdedel är 90°.","Think of a pizza. The whole pizza is a full turn, 360°. Half a pizza is 180°, and a quarter is 90°.","فكّر في بيتزا. البيتزا كلها دورة كاملة، 360°. ونصف البيتزا 180°، وربعها 90°."),
  draw:()=>{const pep=(pts)=>A.p(dots(pts),"r",18);return[A.hatch("M60,250a90,90 0 1,0 180,0a90,90 0 1,0 -180,0","o"),A.p(R.circ(150,250,90),"o",5),pep([[120,215],[180,230],[140,290],[190,280]]),
   A.hatch(sector(400,290,95,0,180),"o"),A.p(sector(400,290,95,0,180),"o",5),pep([[360,250],[430,240],[400,215]]),
   A.hatch(sector(600,300,110,0,90),"o"),A.p(sector(600,300,110,0,90),"o",5),pep([[640,250],[670,280]]),
   A.tx("360°",150,400,48,"b"),A.tx("180°",400,400,48,"b"),A.tx("90°",655,400,48,"b"),
   A.tx(T("hel","whole","كاملة"),150,452,32),A.tx(T("halv","half","نصف"),400,452,32),A.tx(T("fjärdedel","quarter","ربع"),655,452,32)]}}]});
Object.assign(HINTSX,{angles:[
 {say:t3("Börja vid 0 och följ skalan tills du kommer till det andra benet.","Start at 0 and follow the scale until you reach the other arm.","ابدأ من 0 وتتبّع التدريج حتى تصل إلى الضلع الآخر."),cut:noFin},
 {say:t3("En rak linje är 180°. Ta 180° minus vinkeln du vet.","A straight line is 180°. Take 180° minus the angle you know.","الخط المستقيم 180°. اطرح الزاوية المعلومة من 180°."),cut:noFin},
 {say:t3("Vinklarna i en triangel är 180° tillsammans. Ta 180° minus de två vinklarna du vet.","The angles of a triangle add up to 180°. Take 180° minus the two angles you know.","مجموع زوايا المثلث 180°. اطرح الزاويتين المعلومتين من 180°."),cut:noFin}]});
})();


/* ===== m5d.js ===== */
/* =====================================================================
   YEAR 5 (part D): coordinate system, mean/median/mode, probability,
   expressions and equations. Everything sits in a block so the helper
   names never clash with the other Year 5 files.
   ===================================================================== */
{
const LRI=s=>"⁦"+s+"⁩";            /* keeps "x = 4" left-to-right inside Arabic speech */
const PURP="#7b4fd6";

/* ---------------- 1. Coordinate system ---------------- */
const CG={x0:140,y0:420,u:46,nx:8,ny:6},cX=x=>CG.x0+x*CG.u,cY=y=>CG.y0-y*CG.u,RC=670;
function cGrid(col){const {x0,y0,nx,ny}=CG,xc=col?"o":"k",yc=col?"b":"k",pts=[];
 for(let i=1;i<=nx;i++)for(let j=1;j<=ny;j++)pts.push([cX(i),cY(j)]);
 let tx="",ty="";for(let i=1;i<=nx;i++)tx+=`M${cX(i)},${y0-6}v12`;for(let j=1;j<=ny;j++)ty+=`M${x0-6},${cY(j)}h12`;
 const o=[A.p(dots(pts),"#aab6cc",6),A.p(R.arrow(x0,y0,cX(nx)+36,y0)+tx,xc,4),A.p(R.arrow(x0,y0,x0,cY(ny)-36)+ty,yc,4)];
 for(let i=1;i<=nx;i++)o.push(qt(i,cX(i),y0+34,24,xc));
 for(let j=1;j<=ny;j++)o.push(qt(j,x0-24,cY(j)+8,24,yc));
 o.push(qt(0,x0-20,y0+30,24,col?"g":"k"),A.tx("x",cX(nx)+54,y0+10,36,xc),A.tx("y",x0,cY(ny)-50,36,yc));return o}
const cPt=(x,y,c="r",lab,dx=17,dy=-13)=>[A.p(dots([[cX(x),cY(y)]]),c,16),...(lab?[qt(lab,cX(x)+dx,cY(y)+dy,30,c)]:[])];
const cRead=(a,b)=>[A.p(R.dashed(cX(a),cY(b),cX(a),CG.y0),"o",3.5),A.p(R.dashed(cX(a),cY(b),CG.x0,cY(b)),"b",3.5),A.loop(cX(a),CG.y0+26,16,20,"o"),A.loop(CG.x0-24,cY(b),16,20,"b")];
const cWalk=(a,b)=>[A.p(R.arrow(CG.x0,CG.y0,cX(a),CG.y0),"o",6),A.p(R.arrow(cX(a),CG.y0,cX(a),cY(b)),"b",6)];
const xMark=(x,y,c="r")=>A.p(R.line(x-14,y-14,x+14,y+14,.3)+R.line(x+14,y-14,x-14,y+14,.3),c,7);
const COFF=[[-20,30],[20,30],[20,-12],[-20,-12]];   /* label offsets for rectangle corners A B C D */
const COORD={steps:[
 {say:t3("Ett koordinatsystem är ett rutnät med två tallinjer. x-axeln går åt höger och y-axeln går uppåt. De möts i origo.",
   "A coordinate system is a grid with two number lines. The x-axis goes to the right and the y-axis goes up. They meet at the origin.",
   "نظام الإحداثيات شبكة فيها خطّا أعداد: محور x يتجه إلى اليمين، ومحور y يتجه إلى الأعلى، ويلتقيان في نقطة الأصل."),
  draw:()=>[A.wipe(),...cGrid(true),A.p(dots([[CG.x0,CG.y0]]),"g",18),
   A.tx(L(t3("x-axeln","the x-axis","محور x")),RC,170,40,"o"),A.tx(L(t3("y-axeln","the y-axis","محور y")),RC,250,40,"b"),
   A.tx(L(t3("origo","the origin","نقطة الأصل")),RC,330,40,"g"),A.tx("(0, 0)",RC,385,40,"g")]},
 {say:t3("Skatten ligger i punkten (5, 3). Vi går först 5 steg åt höger längs x-axeln och sedan 3 steg uppåt.",
   "The treasure is at the point (5, 3). First we go 5 steps to the right along the x-axis, then 3 steps up.",
   "الكنز عند النقطة (5, 3). نمشي أولًا 5 خطوات إلى اليمين على محور x، ثم 3 خطوات إلى الأعلى."),
  draw:()=>[A.wipe(),A.tx(L(t3("Skattkartan","The treasure map","خريطة الكنز")),400,52,40),...cGrid(false),...cWalk(5,3),xMark(cX(5),cY(3)),
   A.tx("(5, 3)",RC,170,64),A.tx(L(t3("först 5 åt höger","first 5 along","أولًا 5 أفقيًا")),RC,240,32,"o"),A.tx(L(t3("sedan 3 uppåt","then 3 up","ثم 3 إلى الأعلى")),RC,295,32,"b")]},
 {say:t3("Ordningen är viktig! Det första talet är x och det andra är y. Punkten (3, 5) ligger på ett helt annat ställe.",
   "The order matters! The first number is x and the second is y. The point (3, 5) is somewhere completely different.",
   "الترتيب مهم! العدد الأول هو x والثاني هو y. النقطة (3, 5) في مكان مختلف تمامًا."),
  draw:()=>[A.p(R.dashed(cX(3),cY(5),cX(3),CG.y0),PURP,3.5),A.p(R.dashed(cX(3),cY(5),CG.x0,cY(5)),PURP,3.5),...cPt(3,5,PURP),qt("(3, 5)",cX(3)+62,cY(5)-12,30,PURP),
   A.tx("(5, 3) ≠ (3, 5)",RC,400,40,"r")]},
 {say:t3("Så läser vi av en punkt. Från A går vi rakt ner till x-axeln: 6. Sedan rakt åt vänster till y-axeln: 2. A = (6, 2).",
   "This is how we read a point. From A we go straight down to the x-axis: 6. Then straight left to the y-axis: 2. A = (6, 2).",
   "هكذا نقرأ إحداثيات نقطة: من A ننزل مباشرة إلى محور x فنجد 6، ثم نتجه يسارًا إلى محور y فنجد 2. إذن إحداثيات A هي (6, 2)."),
  draw:()=>[A.wipe(),...cGrid(false),...cPt(6,2,"r","A"),...cRead(6,2),A.tx("x = 6",RC,190,42,"o"),A.tx("y = 2",RC,255,42,"b"),A.hl(RC-115,300,230,66),A.tx("A = (6, 2)",RC,350,48,"g")]},
 {say:t3("Vi kan rita figurer med koordinater. Pricka in punkterna A till E och dra linjer mellan dem i ordning. Det blir ett hus!",
   "We can draw shapes with coordinates. Plot the points A to E and join them in order. It makes a house!",
   "يمكننا رسم أشكال بالإحداثيات. نعيّن النقاط من A إلى E ونصل بينها بالترتيب، فيظهر بيت!"),
  draw:()=>{const P=[[1,1],[5,1],[5,4],[3,6],[1,4]],N="ABCDE",off=[[-18,30],[18,30],[20,-10],[0,-18],[-20,-10]];
   return[A.wipe(),...cGrid(false),...P.map(([x,y],i)=>qt(`${N[i]} (${x}, ${y})`,RC,140+i*62,36,"b")),
    ...P.flatMap(([x,y],i)=>cPt(x,y,"r",N[i],...off[i])),A.p(plines(P.map(([x,y])=>[cX(x),cY(y)])),"g",5),A.hatch(`M${P.map(([x,y])=>`${cX(x)},${cY(y)}`).join("L")}Z`,"g")]}},
 {say:t3("ABCD ska bli en rektangel. D ligger rakt ovanför A, så x = 2. D ligger lika högt som C, så y = 4. D = (2, 4).",
   "ABCD should be a rectangle. D is straight above A, so x = 2. D is as high as C, so y = 4. D = (2, 4).",
   `نريد أن يكون ABCD مستطيلًا. تقع D فوق A مباشرة، إذن ${LRI("x = 2")}. وتقع D على ارتفاع C نفسه، إذن ${LRI("y = 4")}. فإحداثيات D هي (2, 4).`),
  draw:()=>{const P=[[2,1],[7,1],[7,4]];return[A.wipe(),...cGrid(false),...P.flatMap(([x,y],i)=>cPt(x,y,"r","ABC"[i],...COFF[i])),
   A.p(R.line(cX(2),cY(1),cX(7),cY(1),.3)+R.line(cX(7),cY(1),cX(7),cY(4),.3),"k",4),
   ...P.map(([x,y],i)=>qt(`${"ABC"[i]} = (${x}, ${y})`,RC,140+i*48,34)),
   A.p(R.dashed(cX(2),cY(1),cX(2),cY(4)),"o",4),A.p(R.dashed(cX(7),cY(4),cX(2),cY(4)),"b",4),...cPt(2,4,"g","D",...COFF[3]),
   A.tx(L(t3("x som A","x like A","x مثل A")),RC,288,32,"o"),A.tx(L(t3("y som C","y like C","y مثل C")),RC,332,32,"b"),A.hl(RC-84,368,196,62),A.tx("D = (2, 4)",RC+14,414,44,"g")]}}
]};
LESSONS.push({id:"coord",subject:"math",grades:"5",kind:"wb",
 title:t3("Koordinatsystem","The coordinate system","نظام الإحداثيات"),
 icon:`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#fff"/>${[1,2,3,4,5,6].map(i=>[1,2,3,4].map(j=>`<circle cx="${60+i*34}" cy="${150-j*30}" r="2.5" fill="#aab6cc"/>`).join("")).join("")}<path d="M60 150H290M60 150V18" stroke="#1d2433" stroke-width="3.5" fill="none"/><path d="M60 150H230" stroke="#e07b00" stroke-width="5"/><path d="M230 150V60" stroke="#2257c9" stroke-width="5"/><path d="M218 48L242 72M242 48L218 72" stroke="#d63b2f" stroke-width="6" stroke-linecap="round"/><text direction="ltr" x="140" y="45" font-family="Caveat,cursive" font-weight="700" font-size="34" text-anchor="middle">(5, 3)</text></svg>`,
 steps:COORD.steps,mount:wbMount(COORD),
 gen(level){
  if(level===0){let a,b;do{a=rint(1,8);b=rint(1,6)}while(a===b);const P=pick(["A","B","C","P","Q"]);
   return{kind:"pair",ans:[a,b],sep:",",labels:["x","y"],show:`(${a}, ${b})`,hc:2,
    q:[A.wipe(),A.tx(L(t3(`Vilka koordinater har punkten ${P}?`,`What are the coordinates of point ${P}?`,`ما إحداثيات النقطة ${P}؟`)),400,52,36),...cGrid(false),...cPt(a,b,"r",P),A.tx(`${P} = (?, ?)`,RC,250,46)],
    sol:[...cRead(a,b),A.hl(RC-115,300,230,66),A.tx(`${P} = (${a}, ${b})`,RC,350,46,"g")]}}
  if(level===1){let a,b;do{a=rint(1,8);b=rint(1,6)}while(a===b);
   const pts=[[a,b]],add=p=>{if(p[0]>=1&&p[0]<=8&&p[1]>=1&&p[1]<=6&&!pts.some(q=>Math.abs(q[0]-p[0])<2&&Math.abs(q[1]-p[1])<2))pts.push(p)};
   add([b,a]);add(pick([[a+2,b],[a-2,b],[a,b+2],[a,b-2]]));while(pts.length<4)add([rint(1,8),rint(1,6)]);
   const order=shuffle([0,1,2,3]),L4="ABCD",ans=order.indexOf(0);
   return{kind:"choice",opts:[...L4],ans,show:L4[ans],hc:1,
    q:[A.wipe(),A.tx(L(t3("Vilken punkt har koordinaterna","Which point has the coordinates","أي نقطة لها الإحداثيات")),400,52,36),...cGrid(false),...order.flatMap((k,i)=>cPt(pts[k][0],pts[k][1],"r",L4[i])),A.tx(`(${a}, ${b})`,RC,240,60,"b")],
    sol:[...cWalk(a,b),A.loop(cX(a)+8,cY(b)-6,30,28,"g"),A.hl(RC-80,282,160,70),A.tx(`= ${L4[ans]}`,RC,335,56,"g")]}}
  let x1,x2,y1,y2;x1=rint(1,5);x2=rint(x1+2,8);y1=rint(1,3);y2=rint(y1+2,6);
  const P=[[x1,y1],[x2,y1],[x2,y2],[x1,y2]],m=rint(0,3),M="ABCD"[m],sx=[3,2,1,0][m],sy=[1,0,3,2][m],[mx,my]=P[m];
  const known=[0,1,2,3].filter(i=>i!==m),sides=[[0,1],[1,2],[2,3],[3,0]].filter(([i,j])=>i!==m&&j!==m);
  return{kind:"pair",ans:[mx,my],sep:",",labels:["x","y"],show:`(${mx}, ${my})`,hc:2,
   q:[A.wipe(),A.tx(L(t3(`ABCD är en rektangel. Var ligger ${M}?`,`ABCD is a rectangle. Where is ${M}?`,`ABCD مستطيل. أين تقع النقطة ${M}؟`)),400,52,36),...cGrid(false),
    A.p(sides.map(([i,j])=>R.line(cX(P[i][0]),cY(P[i][1]),cX(P[j][0]),cY(P[j][1]),.3)).join(""),"k",4),
    ...known.flatMap(i=>cPt(P[i][0],P[i][1],"r","ABCD"[i],...COFF[i])),
    ...[0,1,2,3].map(i=>qt(i===m?`${M} = (?, ?)`:`${"ABCD"[i]} = (${P[i][0]}, ${P[i][1]})`,RC,160+i*55,34,i===m?"r":"k"))],
   sol:[A.p(R.dashed(cX(P[sx][0]),cY(P[sx][1]),cX(mx),cY(my)),"o",4),A.p(R.dashed(cX(P[sy][0]),cY(P[sy][1]),cX(mx),cY(my)),"b",4),...cPt(mx,my,"g",M,...COFF[m]),
    A.hl(RC-84,368,196,62),A.tx(`${M} = (${mx}, ${my})`,RC+14,414,44,"g")]}}
});

/* ---------------- 2. Mean, median and mode ---------------- */
const MEAN=t3("medelvärde","mean","الوسط الحسابي"),MED=t3("median","median","الوسيط"),TYP=t3("typvärde","mode","المنوال");
const towerAct=(cx,base,n,s,c="b",w=s)=>{if(!n)return[];let d="";for(let k=0;k<n;k++)d+=R.rect(cx-w/2,base-(k+1)*s,w,s,.2);return[A.p(d,c,3.5),A.hatch(`M${cx-w/2},${base}h${w}v${-n*s}h${-w}Z`,c)]};
const blockAt=(cx,base,k,s,c,w=s)=>A.p(R.rect(cx-w/2,base-(k+1)*s,w,s,.2),c,4);
const cards=(vals,X,y,c="k")=>[A.p(vals.map((v,i)=>R.rect(X(i)-44,y-34,88,68,.3)).join(""),c,3.5),...vals.map((v,i)=>qt(v,X(i),y+14,42,c))];
function medSteps(vals,X,y1,y2,yr){const s=vals.slice().sort((a,b)=>a-b),n=s.length,h=(n-1)/2,o=[];
 o.push(A.arrow(400,y1+42,400,y2-42,"k"),A.tx(L(t3("sortera","sort","رتّب")),418,(y1+y2)/2+10,30,"b","lead"),...cards(s,X,y2,"b"));
 for(let i=0;i<h;i++)o.push(A.p([i,n-1-i].map(j=>R.line(X(j)-38,y2+28,X(j)+38,y2-28,.3)).join(""),"r",4.5));
 o.push(A.loop(X(h),y2,60,48,"g"),A.hl(230,yr-48,340,66),A.tx(`${L(MED)} = ${s[h]}`,400,yr,48,"g"));return o}
function dotPlot(vals,lo,hi,x0,gap,base,mark){const o=[],X=v=>x0+(v-lo)*gap,cnt={};
 o.push(A.p(R.line(X(lo)-40,base,X(hi)+40,base,.3)+Array.from({length:hi-lo+1},(_,k)=>`M${X(lo+k)},${base-8}v16`).join(""),"k",4));
 for(let v=lo;v<=hi;v++)o.push(qt(v,X(v),base+40,30));
 const P=vals.map(v=>{cnt[v]=(cnt[v]||0)+1;return[X(v),base-34*cnt[v]+4]});o.push(A.p(dots(P),"b",22));
 if(mark!=null){const c=cnt[mark];o.push(A.loop(X(mark),base-17*(c+1)+4,30,17*c+12,"g"))}return o}
const MEANL={steps:[
 {say:t3("Vårt lag spelade fem matcher och gjorde 2, 6, 3, 5 och 4 mål. Varje kloss är ett mål.",
   "Our team played five matches and scored 2, 6, 3, 5 and 4 goals. Each block is one goal.",
   "لعب فريقنا خمس مباريات وسجّل 2 و6 و3 و5 و4 أهداف. كل مكعب هدف واحد."),
  draw:()=>{const V=[2,6,3,5,4],X=i=>160+i*120;return[A.wipe(),A.tx(L(t3("Mål per match","Goals per match","الأهداف في كل مباراة")),400,62,42),A.p(R.line(90,400,710,400,.3),"k",4),
   ...V.flatMap((v,i)=>towerAct(X(i),400,v,44)),...V.map((v,i)=>A.tx(v,X(i),448,42))]}},
 {say:t3("Medelvärdet får vi om vi jämnar ut tornen. Vi flyttar klossar från de höga tornen till de låga, tills alla är lika höga.",
   "We find the mean by evening out the towers. We move blocks from the tall towers to the short ones until they are all the same height.",
   "نجد الوسط الحسابي بتسوية الأبراج: ننقل مكعبات من الأبراج العالية إلى المنخفضة حتى تتساوى كلها في الارتفاع."),
  draw:()=>{const X=i=>160+i*120,s=44;return[A.p(R.dashed(95,400-4*s,705,400-4*s),"g",3.5),
   blockAt(X(1),400,4,s,"r"),blockAt(X(1),400,5,s,"r"),A.arrow(X(1)-30,400-6*s+10,X(0)+8,400-4*s-14,"r",34),blockAt(X(0),400,2,s,"g"),blockAt(X(0),400,3,s,"g"),
   blockAt(X(3),400,4,s,"r"),A.arrow(X(3)-30,400-5*s+12,X(2)+6,400-4*s+10,"r",28),blockAt(X(2),400,3,s,"g")]}},
 {say:t3("Nu är alla torn 4 höga. Medelvärdet är 4 mål per match. Vi kan också räkna: summan 20 delat med antalet 5 är 4.",
   "Now every tower is 4 high. The mean is 4 goals per match. We can also calculate: the sum 20 divided by the count 5 is 4.",
   "صارت كل الأبراج بارتفاع 4. الوسط الحسابي 4 أهداف في المباراة. ويمكن أن نحسبه: المجموع 20 مقسومًا على العدد 5 يساوي 4."),
  draw:()=>{const X=i=>160+i*120,s=38,B=290,own=[2,4,3,4,4];return[A.wipe(),
   A.tx(`${L(MEAN)} = ${L(t3("summan","the sum","المجموع"))} ${DIVS()} ${L(t3("antalet","the count","العدد"))}`,400,58,36,"b"),A.p(R.line(90,B,710,B,.3),"k",4),
   ...own.flatMap((v,i)=>towerAct(X(i),B,v,s)),...own.flatMap((v,i)=>v<4?[A.p(Array.from({length:4-v},(_,k)=>R.rect(X(i)-s/2,B-(v+k+1)*s,s,s,.2)).join(""),"g",3.5),A.hatch(`M${X(i)-s/2},${B-v*s}h${s}v${-(4-v)*s}h${-s}Z`,"g")]:[]),
   A.p(R.dashed(95,B-4*s,705,B-4*s),"g",3.5),A.tx("2 + 6 + 3 + 5 + 4 = 20",400,365,46),A.hl(270,402,260,66),A.tx(`20 ${DIVS()} 5 = 4`,400,452,52,"g")]}},
 {say:t3("Lisa läste 25, 10, 40, 15 och 30 minuter. Medianen är talet i mitten när vi har sorterat talen från minst till störst. Medianen är 25 minuter.",
   "Lisa read for 25, 10, 40, 15 and 30 minutes. The median is the middle number once we have sorted them from smallest to largest. The median is 25 minutes.",
   "قرأت ليلى 25 و10 و40 و15 و30 دقيقة. الوسيط هو العدد الذي في المنتصف بعد ترتيب الأعداد من الأصغر إلى الأكبر. الوسيط 25 دقيقة."),
  draw:()=>{const V=[25,10,40,15,30],X=i=>160+i*120;return[A.wipe(),A.tx(L(t3("Lisas läsning (minuter)","Lisa's reading (minutes)","قراءة ليلى (بالدقائق)")),400,58,38),...cards(V,X,135),...medSteps(V,X,135,295,445)]}},
 {say:t3("Skostorlekarna i laget är 37, 38, 36, 38, 39, 38 och 37. Typvärdet är det värde som finns flest gånger. Här är det 38.",
   "The shoe sizes in the team are 37, 38, 36, 38, 39, 38 and 37. The mode is the value that appears most often. Here it is 38.",
   "مقاسات الأحذية في الفريق: 37 و38 و36 و38 و39 و38 و37. المنوال هو القيمة الأكثر تكرارًا، وهو هنا 38."),
  draw:()=>{const V=[37,38,36,38,39,38,37];return[A.wipe(),A.tx(L(t3("Skostorlekar i laget","Shoe sizes in the team","مقاسات الأحذية في الفريق")),400,58,38),
   ...V.map((v,i)=>qt(v,160+i*80,130,44)),...dotPlot(V,36,39,220,120,390,38),A.hl(RC-130,190,260,64),A.tx(`${L(TYP)} = 38`,RC,238,44,"g")]}},
 {say:t3("Tre sätt att beskriva data: medelvärdet jämnar ut, medianen står i mitten och typvärdet är det vanligaste.",
   "Three ways to describe data: the mean evens things out, the median is in the middle and the mode is the most common.",
   "ثلاث طرق لوصف البيانات: الوسط الحسابي يسوّي القيم، والوسيط في المنتصف، والمنوال هو الأكثر تكرارًا."),
  draw:()=>{const C=[140,400,660],o=[A.wipe()];
   [[MEAN,"b"],[MED,"o"],[TYP,"g"]].forEach(([t,c],i)=>o.push(A.tx(L(t),C[i],80,40,c)));
   [1,5,3].forEach((v,i)=>o.push(...towerAct(90+i*50,290,v,26,"b",30)));o.push(A.p(R.dashed(62,290-3*26,218,290-3*26),"g",3),blockAt(140,290,3,26,"r",30),blockAt(140,290,4,26,"r",30),blockAt(90,290,1,26,"g",30),blockAt(90,290,2,26,"g",30));
   o.push(...[2,3,5,7,9].map((v,i)=>qt(v,312+i*44,236,42,"o")),A.loop(400,222,26,32,"o"));
   const dp=[[610,1],[660,3],[710,2]];o.push(A.p(dots(dp.flatMap(([x,n])=>Array.from({length:n},(_,k)=>[x,272-k*34]))),"g",22),A.p(R.line(585,292,735,292,.3),"k",3.5),A.loop(660,238,26,58,"g"));
   [[t3("jämna ut","even out","سوِّ القيم"),t3("summa / antal","sum ÷ count","المجموع ÷ العدد")],[t3("mittersta värdet","the middle value","القيمة الوسطى"),t3("sortera först!","sort first!","رتّب أولًا!")],[t3("vanligaste värdet","the most common","الأكثر تكرارًا"),t3("flest gånger","most times","أكبر عدد من المرات")]]
    .forEach(([a,b],i)=>o.push(A.tx(L(a),C[i],370,32,["b","o","g"][i]),qt(L(b),C[i],430,28)));return o}}
]};
const MCTX={
 goals:{t:t3("Mål per match","Goals per match","الأهداف في كل مباراة"),lo:0,hi:5},
 shoe:{t:t3("Skostorlekar i laget","Shoe sizes in the team","مقاسات الأحذية في الفريق"),lo:35,hi:40},
 sib:{t:t3("Antal syskon","Number of brothers and sisters","عدد الإخوة والأخوات"),lo:0,hi:4},
 read:{t:t3("Minuter läsning","Minutes of reading","دقائق القراءة"),lo:2,hi:12,k:5},
 pts:{t:t3("Poäng på provet","Points on the test","النقاط في الاختبار"),lo:5,hi:20,k:1},
 temp:{t:t3("Temperatur kl. 12 (°C)","Temperature at noon (°C)","درجة الحرارة ظهرًا (بالدرجات المئوية)"),lo:8,hi:24,k:1},
 books:{t:t3("Lästa böcker per månad","Books read per month","الكتب المقروءة في كل شهر"),lo:1,hi:9},
 ice:{t:t3("Glassar per vecka","Ice creams per week","المثلجات في كل أسبوع"),lo:1,hi:9},
 goal2:{t:t3("Mål per match","Goals per match","الأهداف في كل مباراة"),lo:1,hi:9}
};
const mHead=(q,ctx)=>[A.wipe(),A.tx(L(q),400,56,38),A.tx(L(ctx.t),400,104,30,"b")];
LESSONS.push({id:"mean",subject:"math",grades:"5",kind:"wb",
 title:t3("Medelvärde, median och typvärde","Mean, median and mode","الوسط الحسابي والوسيط والمنوال"),
 icon:`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#fff"/><path d="M40 150H280" stroke="#1d2433" stroke-width="3"/>${[[70,2],[125,6],[180,3],[235,5]].map(([x,n])=>[...Array(n)].map((_,k)=>`<rect x="${x-18}" y="${150-(k+1)*20}" width="36" height="20" fill="${k>=4&&n>4?"#d63b2f":"#2257c9"}" fill-opacity=".25" stroke="${k>=4&&n>4?"#d63b2f":"#2257c9"}" stroke-width="2.5"/>`).join("")).join("")}<path d="M40 70H280" stroke="#1e9e5a" stroke-width="3" stroke-dasharray="8 7"/><text direction="ltr" x="292" y="78" font-family="Caveat,cursive" font-weight="700" font-size="30" fill="#1e9e5a" text-anchor="end">4</text></svg>`,
 steps:MEANL.steps,mount:wbMount(MEANL),
 gen(level){
  if(level===0){const ctx=MCTX[pick(["goals","shoe","sib"])],n=rint(7,9),c=rint(3,4),m=rint(ctx.lo,ctx.hi);let v;
   do{v=Array(c).fill(m);while(v.length<n){const x=rint(ctx.lo,ctx.hi);if(x!==m)v.push(x)}}while(Object.values(v.reduce((a,x)=>(a[x]=(a[x]||0)+1,a),{})).filter(k=>k>=c).length>1);
   v=shuffle(v);const lo=Math.min(...v),hi=Math.max(...v),gap=Math.min(90,400/(hi-lo)),x0=320-(hi-lo)*gap/2,st=Math.min(80,620/(n-1));
   const q=[...mHead(t3("Vilket är typvärdet?","What is the mode?","ما المنوال؟"),ctx),...v.map((x,i)=>qt(x,400+(i-(n-1)/2)*st,175,44))];
   const dp=dotPlot(v,lo,hi,x0,gap,420,m);
   return{kind:"num",ans:m,show:String(m),hc:1+(hi-lo+1),q,sol:[...dp,A.hl(RC-110,282,220,64),A.tx(`${L(TYP)} = ${m}`,RC,330,42,"g")]}}
  if(level===1){const ctx=MCTX[pick(["read","pts","temp"])],k=ctx.k||1;let v;
   do{v=[];while(v.length<5){const x=rint(ctx.lo,ctx.hi)*k;if(!v.includes(x))v.push(x)}}while(v[2]===v.slice().sort((a,b)=>a-b)[2]);
   const X=i=>160+i*120,s=v.slice().sort((a,b)=>a-b);
   return{kind:"num",ans:s[2],show:String(s[2]),hc:8,q:[...mHead(pick([t3("Vad är medianen?","What is the median?","ما الوسيط؟"),t3("Bestäm medianen.","Find the median.","أوجد الوسيط.")]),ctx),...cards(v,X,180)],sol:medSteps(v,X,180,320,450)}}
  const ctx=MCTX[pick(["books","ice","goal2"])],n=rint(4,5),m=rint(3,7);let v;
  do{v=Array.from({length:n-1},()=>rint(1,9));v.push(n*m-v.reduce((a,b)=>a+b,0))}while(v[n-1]<1||v[n-1]>10||v.every(x=>x===m));
  const X=i=>400+(i-(n-1)/2)*120,B=405,s=18,sum=n*m,D=DIVS();
  return{kind:"num",ans:m,show:String(m),hc:1+2*n,q:[...mHead(pick([t3("Vad är medelvärdet?","What is the mean?","ما الوسط الحسابي؟"),t3("Beräkna medelvärdet.","Work out the mean.","احسب الوسط الحسابي.")]),ctx),...cards(v,X,158)],
   sol:[A.p(R.line(X(0)-70,B,X(n-1)+70,B,.3),"k",4),...v.flatMap((x,i)=>towerAct(X(i),B,x,s,"b",44)),A.p(R.dashed(X(0)-70,B-m*s,X(n-1)+70,B-m*s),"g",4),A.tx(m,X(n-1)+92,B-m*s+12,36,"g"),
    A.tx(`${v.join(" + ")} = ${sum}`,290,462,38),A.hl(545,420,190,60),A.tx(`${sum} ${D} ${n} = ${m}`,640,465,44,"g")]}}
});

/* ---------------- 3. Probability ---------------- */
const CW5=t3(["omöjligt","osannolikt","lika stor chans","troligt","säkert"],["impossible","unlikely","even chance","likely","certain"],["مستحيل","غير مرجّح","فرصة متساوية","مرجّح","مؤكّد"]);
const CCOL=["r","o","k","b","g"],CPOS=[0,.25,.5,.75,1];
const bagD=(cx,t,w,h)=>{const nk=t+h*.2,nw=w*.13,b=t+h,P=v=>f1(v);
 return `M${P(cx-nw)},${P(nk)}C${P(cx-w*.52)},${P(nk+h*.1)} ${P(cx-w*.6)},${P(t+h*.92)} ${P(cx-w*.3)},${P(b)}Q${cx},${P(b+h*.04)} ${P(cx+w*.3)},${P(b)}C${P(cx+w*.6)},${P(t+h*.92)} ${P(cx+w*.52)},${P(nk+h*.1)} ${P(cx+nw)},${P(nk)}`
  +`M${P(cx-nw)},${P(nk)}L${P(cx-w*.25)},${P(t)}Q${P(cx-w*.125)},${P(t+h*.06)} ${cx},${P(t)}Q${P(cx+w*.125)},${P(t+h*.06)} ${P(cx+w*.25)},${P(t)}L${P(cx+nw)},${P(nk)}`
  +R.line(cx-nw-3,nk+2,cx+nw+3,nk+2,.2)+`M${P(cx+nw)},${P(nk+2)}q${P(w*.08)},${P(h*.02)} ${P(w*.1)},${P(h*.09)}M${P(cx+nw)},${P(nk+2)}q${P(w*.12)},${P(-h*.01)} ${P(w*.17)},${P(h*.05)}`};
/* a bag with marbles; list = colour keys; returns {o: actions, P: marble centres} */
function bag(cx,t,w,h,list,gap=40){const n=list.length,cols=n<=4?2:n<=9?3:4,rows=Math.ceil(n/cols),cy=t+h*.62,P=[];
 for(let i=0;i<n;i++){const r=Math.floor(i/cols),inRow=r<rows-1?cols:n-cols*(rows-1),c=i%cols;P.push([cx+(c-(inRow-1)/2)*gap,cy+(r-(rows-1)/2)*gap])}
 const o=[A.p(bagD(cx,t,w,h),"k",4)];[...new Set(list)].forEach(c=>o.push(A.p(dots(P.filter((_,i)=>list[i]===c)),c,gap*.7)));o.push(A.p(dots(P.map(([x,y])=>[x-gap*.11,y-gap*.11])),"#ffffff",gap*.14));return{o,P}}
const PIP={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],6:[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]};
const dieFace=(cx,cy,s,n,c="k")=>[A.p(R.rect(cx-s/2,cy-s/2,s,s,.3),c,3.5),A.p(dots(PIP[n].map(([a,b])=>[cx+a*s*.27,cy+b*s*.27])),c,s*.17)];
const coinAct=(cx,cy,r)=>A.p(R.circ(cx,cy,r)+R.circ(cx,cy,r*.78)+`M${cx-15},${cy+10}L${cx-15},${cy-8}L${cx-7},${cy+1}L${cx},${cy-13}L${cx+7},${cy+1}L${cx+15},${cy-8}L${cx+15},${cy+10}Z`,"o",3.5);
const sunAct=(cx,cy)=>A.p(R.circ(cx,cy,20)+[0,1,2,3,4,5,6,7].map(k=>{const a=k*Math.PI/4;return R.line(cx+Math.cos(a)*28,cy+Math.sin(a)*28,cx+Math.cos(a)*40,cy+Math.sin(a)*40,.2)}).join(""),"o",4);
function cLine(y){const X=p=>100+600*p,W=L(CW5),o=[A.p(R.line(100,y,700,y,.4)+CPOS.map(p=>`M${X(p)},${y-(p%.5?10:18)}v${p%.5?20:36}`).join(""),"k",4.5)];
 o.push(qt("0",X(0),y+52,32),qt("1/2",X(.5),y+52,32),qt("1",X(1),y+52,32));
 [0,2,4].forEach(i=>o.push(A.p(R.dashed(X(CPOS[i]),y-100,X(CPOS[i]),y-24,9),CCOL[i],2.5),A.tx(W[i],X(CPOS[i]),y-112,34,CCOL[i])));
 [1,3].forEach(i=>o.push(A.tx(W[i],X(CPOS[i]),y-40,34,CCOL[i])));return o}
/* small line for solutions: from x1 to x2, marker at p, the right word above it */
function miniLine(x1,x2,y,p,k){const X=v=>x1+(x2-x1)*v,o=[A.p(R.line(x1,y,x2,y,.3)+[0,.5,1].map(v=>`M${X(v)},${y-12}v24`).join(""),"k",4),qt("0",X(0),y+42,28),qt("1/2",X(.5),y+42,28),qt("1",X(1),y+42,28)];
 const mk=[A.p(dots([[X(p),y]]),"r",18),A.arrow(X(p),y-56,X(p),y-16,"r"),A.tx(L(CW5)[k],Math.max(x1+60,Math.min(x2-60,X(p))),y-66,36,"g")];return{o,mk}}
const catOf=(k,n)=>k===0?0:k===n?4:2*k===n?2:2*k<n?1:3;
const COLN=t3({r:"röd",b:"blå",g:"grön"},{r:"red",b:"blue",g:"green"},{r:"حمراء",b:"زرقاء",g:"خضراء"});
const BAGQ=c=>[t3("Du tar en kula utan att titta.","You take a marble without looking.","تسحب كرة من الكيس دون أن تنظر."),
 t3(`Hur stor är chansen att få en ${COLN.sv[c]} kula?`,`What is the chance of getting a ${COLN.en[c]} marble?`,`ما فرصة أن تحصل على كرة ${COLN.ar[c]}؟`)];
const DIEV=[
 {f:[],t:t3("mer än 6","more than 6","عدد أكبر من 6")},{f:[1,2,3,4,5,6],t:t3("mindre än 7","less than 7","عدد أصغر من 7")},
 {f:[2,4,6],t:t3("ett jämnt tal","an even number","عدد زوجي")},{f:[1,3,5],t:t3("ett udda tal","an odd number","عدد فردي")},
 {f:[4,5,6],t:t3("4 eller mer","4 or more","4 أو أكثر")},{f:[1,2,3],t:t3("3 eller mindre","3 or less","3 أو أقل")},
 {f:[6],t:t3("en sexa","a six","العدد 6")},{f:[1],t:t3("en etta","a one","العدد 1")},{f:[5,6],t:t3("5 eller 6","5 or 6","5 أو 6")},{f:[1,2],t:t3("1 eller 2","1 or 2","1 أو 2")},
 {f:[2,3,4,5,6],t:t3("mer än 1","more than 1","عدد أكبر من 1")},{f:[1,2,3,4],t:t3("4 eller mindre","4 or less","4 أو أقل")},{f:[3,4,5,6],t:t3("3 eller mer","3 or more","3 أو أكثر")}];
const DIEQ=e=>[t3("Du slår en tärning.","You roll a die.","ترمي حجر نرد."),t3(`Hur stor är chansen att slå ${e.t.sv}?`,`What is the chance of rolling ${e.t.en}?`,`ما فرصة أن تحصل على ${e.t.ar}؟`)];
const DX=i=>400+(i-2.5)*100;
const wordFrac=(x,y,k,n,size=30)=>[A.tx(L(t3("gynnsamma","favourable","المواتية")),x,y-16,size,"g"),A.p(R.line(x-78,y,x+78,y,.3),"k",3.5),A.tx(L(t3("möjliga","possible","الممكنة")),x,y+size+8,size,"b"),
 A.tx("=",x+110,y+12,44),A.tx(k,x+160,y-10,54,"g"),A.p(R.line(x+136,y,x+184,y,.3),"k",4),A.tx(n,x+160,y+46,54,"b")];
const twoLine=q=>[A.wipe(),A.tx(L(q[0]),400,50,34),A.tx(L(q[1]),400,96,34,"b")];
const CHANCE={steps:[
 {say:t3("Hur stor är chansen att något händer? Vi visar det på en linje från 0 till 1. 0 betyder omöjligt och 1 betyder säkert. Mitt på är det lika stor chans att det händer som att det inte händer.",
   "How big is the chance that something happens? We show it on a line from 0 to 1. 0 means impossible and 1 means certain. In the middle, it is just as likely to happen as not.",
   "ما مقدار فرصة أن يحدث شيء ما؟ نمثّلها على خط من 0 إلى 1: الصفر يعني مستحيلًا، والواحد يعني مؤكدًا. وفي المنتصف تكون فرصة أن يحدث مساوية لفرصة ألا يحدث."),
  draw:()=>[A.wipe(),A.tx(L(t3("Hur stor är chansen?","How big is the chance?","ما مقدار الفرصة؟")),400,58,44),...cLine(290)]},
 {say:t3("En tärning kan aldrig visa 7, det är omöjligt. Ett mynt landar på krona eller klave, det är lika stor chans. Att solen går upp i morgon är säkert.",
   "A die can never show 7, that is impossible. A coin lands on heads or tails, that is an even chance. The sun rising tomorrow is certain.",
   "لا يمكن لحجر النرد أن يُظهر 7، فهذا مستحيل. وقطعة النقود تقع على الصورة أو الكتابة، فالفرصة متساوية. وشروق الشمس غدًا مؤكد."),
  draw:()=>[A.p(R.rect(72,372,56,56,.3),"r",3.5),qt("7?",100,412,30,"r"),coinAct(400,400,30),sunAct(700,400),
   
   qt(L(t3("slå en 7:a","roll a 7","رمي 7")),100,478,26,"r"),qt(L(t3("krona","heads","صورة")),400,478,26),qt(L(t3("solen går upp","the sun rises","شروق الشمس")),700,478,26,"g")]},
 {say:t3("En tärning har sex sidor. När vi slår kan vi få 1, 2, 3, 4, 5 eller 6. Det är sex möjliga utfall, och alla är lika troliga.",
   "A die has six sides. When we roll it we can get 1, 2, 3, 4, 5 or 6. Those are six possible outcomes, all equally likely.",
   "لحجر النرد ستة أوجه. عندما نرميه قد نحصل على 1 أو 2 أو 3 أو 4 أو 5 أو 6. هذه ستة نواتج ممكنة، ولكلّ منها الفرصة نفسها."),
  draw:()=>[A.wipe(),A.tx(L(t3("Vi slår en tärning","We roll a die","نرمي حجر نرد")),400,58,42),...[1,2,3,4,5,6].flatMap(n=>dieFace(DX(n-1),175,72,n)),
   A.p(`M140,228Q140,246 162,246H378Q400,246 400,264Q400,246 422,246H638Q660,246 660,228`,"b",3.5),A.tx(L(t3("6 möjliga utfall","6 possible outcomes","6 نواتج ممكنة")),400,302,34,"b")]},
 {say:t3("Vi vill slå 5 eller 6. Två av de sex utfallen är gynnsamma. Sannolikheten är gynnsamma delat med möjliga: 2 av 6, alltså 2/6.",
   "We want to roll a 5 or a 6. Two of the six outcomes are favourable. The probability is favourable over possible: 2 out of 6, so 2/6.",
   "نريد أن نحصل على 5 أو 6. اثنان من النواتج الستة مواتيان. الاحتمال هو عدد النواتج المواتية على عدد النواتج الممكنة: 2 من 6، أي 2/6."),
  draw:()=>[A.loop(DX(4),175,50,52,"g"),A.loop(DX(5),175,50,52,"g"),...wordFrac(290,390,2,6,32),A.hl(560,365,170,58),A.tx(L(t3("2 av 6","2 out of 6","2 من 6")),645,406,40,"g")]},
 {say:t3("I påsen finns 10 kulor: 5 röda, 3 blå och 2 gröna. Chansen att ta en blå utan att titta är 3 av 10, alltså 3/10. För röd är den 5/10: lika stor chans att få röd som att inte få röd.",
   "The bag has 10 marbles: 5 red, 3 blue and 2 green. The chance of taking a blue one without looking is 3 out of 10, so 3/10. For red it is 5/10: getting red is just as likely as not getting red.",
   "في الكيس 10 كرات: 5 حمراء و3 زرقاء و2 خضراء. فرصة أن تسحب كرة زرقاء دون أن تنظر هي 3 من 10، أي 3/10. وللحمراء 5/10: فرصة أن تكون حمراء مساوية لفرصة ألا تكون حمراء."),
  draw:()=>{const list=["r","b","r","g","r","b","r","g","b","r"],B=bag(220,80,290,360,list,48),W=L(COLN),rows=[["r",5],["b",3],["g",2]];
   return[A.wipe(),...B.o,qt(L(t3("10 kulor","10 marbles","10 كرات")),220,478,30),
    ...rows.flatMap(([c,k],i)=>[A.p(dots([[470,128+i*120]]),c,30),A.tx(W[c],560,140+i*120,38,c),...A.frac(k,10,700,130+i*120,50,c)])]}},
 {say:t3("Vilken påse ger störst chans att få röd? B har fler röda kulor, men A ger ändå störst chans: 2/4 = 4/8, och det är mer än 3/8.",
   "Which bag gives the best chance of red? B has more red marbles, but A still gives the better chance: 2/4 = 4/8, which is more than 3/8.",
   "أي كيس يعطي فرصة أكبر للكرة الحمراء؟ في الكيس B كرات حمراء أكثر، لكن الكيس A يعطي فرصة أكبر: 2/4 = 4/8، وهذا أكبر من 3/8."),
  draw:()=>{const a=bag(210,92,220,220,["r","b","b","r"]),b=bag(590,92,220,220,["r","b","b","r","b","r","b","b"]);
   return[A.wipe(),A.tx(L(t3("Vilken påse ger störst chans för röd?","Which bag gives the best chance of red?","أي كيس يعطي فرصة أكبر للأحمر؟")),400,52,36),
    ...a.o,A.tx("A",80,140,48),...b.o,A.tx("B",460,140,48),
    ...A.frac(2,4,150,388,50,"r"),A.tx("=",205,402,44),...A.frac(4,8,260,388,50,"r"),...A.frac(3,8,590,388,50,"r"),A.tx(">",400,404,60,"g"),A.loop(205,412,112,68,"g")]}}
]};
LESSONS.push({id:"chance",subject:"math",grades:"5",kind:"wb",
 title:t3("Sannolikhet","Probability","الاحتمال"),
 icon:`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#fff"/><rect x="40" y="40" width="80" height="80" rx="10" fill="none" stroke="#1d2433" stroke-width="3.5"/>${[[58,58],[102,58],[80,80],[58,102],[102,102]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="7" fill="#1d2433"/>`).join("")}<path d="M150 150H290" stroke="#1d2433" stroke-width="3"/>${[150,220,290].map(x=>`<path d="M${x} 141V159" stroke="#1d2433" stroke-width="3"/>`).join("")}<circle cx="255" cy="150" r="8" fill="#d63b2f"/>${[[180,60,"#d63b2f"],[214,60,"#2257c9"],[248,60,"#d63b2f"],[197,92,"#1e9e5a"],[231,92,"#d63b2f"]].map(([x,y,c])=>`<circle cx="${x}" cy="${y}" r="14" fill="${c}"/>`).join("")}<text direction="ltr" x="150" y="175" font-family="Caveat,cursive" font-weight="700" font-size="22" text-anchor="middle">0</text><text direction="ltr" x="290" y="175" font-family="Caveat,cursive" font-weight="700" font-size="22" text-anchor="middle">1</text></svg>`,
 steps:CHANCE.steps,mount:wbMount(CHANCE),
 gen(level){const W=L(CW5);
  if(level<2){const useBag=level===0?Math.random()<.6:Math.random()<.65;let k,n,q,pic,fav,favLoops,c;
   if(useBag){const cols=["r","b","g"];c=pick(cols);let counts;
    if(level===0){const T=rint(0,4);n=T===2?pick([6,8,10]):rint(8,10);
     if(T===0){counts={};const two=shuffle(cols.filter(x=>x!==c));counts[two[0]]=rint(3,n-3);counts[two[1]]=n-counts[two[0]];counts[c]=0}
     else if(T===4){counts={[c]:n}}
     else{k=T===2?n/2:T===1?rint(1,2):n-rint(1,2);const o=shuffle(cols.filter(x=>x!==c));counts={[c]:k};const r=n-k;if(r>=2&&Math.random()<.5){counts[o[0]]=rint(1,r-1);counts[o[1]]=r-counts[o[0]]}else counts[o[0]]=r}}
    else{n=rint(6,12);k=rint(1,Math.min(n-1,7));const o=shuffle(cols.filter(x=>x!==c));counts={[c]:k};const r=n-k;if(r>=2&&Math.random()<.6){counts[o[0]]=rint(1,r-1);counts[o[1]]=r-counts[o[0]]}else counts[o[0]]=r}
    const list=shuffle(Object.entries(counts).flatMap(([cc,m])=>Array(m).fill(cc)));k=counts[c]||0;n=list.length;
    const B=bag(220,128,250,300,list);pic=B.o;fav=B.P.filter((_,i)=>list[i]===c);favLoops=fav.length?[A.p(fav.map(([x,y])=>R.loop(x,y,18,18)).join(""),"k",3)]:[];q=BAGQ(c)}
   else{let e;do{e=pick(DIEV)}while(level===1&&(e.f.length===0||e.f.length===6));
    k=e.f.length;n=6;pic=[1,2,3,4,5,6].flatMap(v=>dieFace(DX(v-1),185,64,v));favLoops=e.f.length?[A.p(e.f.map(v=>R.loop(DX(v-1),185,42,42)).join(""),"g",3.5)]:[];q=DIEQ(e)}
   const head=[...twoLine(q),...pic];
   if(level===0){const cat=catOf(k,n),others=shuffle([0,1,2,3,4].filter(i=>i!==cat)).slice(0,3),idx=[cat,...others].sort((a,b)=>a-b),ans=idx.indexOf(cat);
    const ml=useBag?miniLine(450,760,330,k/n,cat):miniLine(160,640,440,k/n,cat);
    const fr=useBag?[...A.frac(k,n,650,165,56,c)]:[...A.frac(k,n,400,282,48,"g")];
    return{kind:"choice",opts:idx.map(i=>t3(CW5.sv[i],CW5.en[i],CW5.ar[i])),ans,show:t3(CW5.sv[cat],CW5.en[cat],CW5.ar[cat]),hc:4,q:head,sol:[...ml.o,...favLoops,...fr,...ml.mk]}}
   return{kind:"frac",ans:[k,n],show:`${k}/${n}`,hc:favLoops.length,q:[...head,A.tx(L(t3("Svara med ett bråk.","Answer with a fraction.","أجب بكسر.")),useBag?600:400,useBag?440:300,30,"k")],
    sol:[...favLoops,...(useBag?wordFrac(540,250,k,n):wordFrac(330,370,k,n))]}}
  /* level 2: two bags */
  let r1,n1,r2,n2,eq=Math.random()<.25;const lcm=(a,b)=>{let x=a;while(x%b)x+=a;return x};
  do{if(eq){const b=pick([2,3,4,5]),a=rint(1,b-1),k1=rint(1,Math.floor(10/b)),k2=rint(1,Math.floor(10/b));n1=b*k1;n2=b*k2;r1=a*k1;r2=a*k2}
   else{n1=rint(3,10);n2=rint(3,10);r1=rint(1,n1-1);r2=rint(1,n2-1)}}
  while(n1===n2&&(eq||r1===r2)||!eq&&r1*n2===r2*n1||lcm(n1,n2)>24||n1<3||n2<3||eq&&(n1===n2));
  const D=lcm(n1,n2),cmp=Math.sign(r1*n2-r2*n1),ans=cmp>0?0:cmp<0?1:2;
  const lA=shuffle([...Array(r1).fill("r"),...Array(n1-r1).fill("b")]),lB=shuffle([...Array(r2).fill("r"),...Array(n2-r2).fill("b")]);
  const a=bag(210,112,220,220,lA,36),b=bag(590,112,220,220,lB,36);
  const opts=[t3("Påse A","Bag A","الكيس A"),t3("Påse B","Bag B","الكيس B"),t3("Lika stor chans","The same chance","الفرصة نفسها")];
  const sol=[...A.frac(r1,n1,n1===D?210:150,400,48,"r"),...A.frac(r2,n2,n2===D?590:530,400,48,"r")];
  if(n1!==D)sol.push(A.tx("=",205,414,42),...A.frac(r1*D/n1,D,265,400,48,"r"));
  if(n2!==D)sol.push(A.tx("=",585,414,42),...A.frac(r2*D/n2,D,645,400,48,"r"));
  sol.push(A.tx(cmp>0?">":cmp<0?"<":"=",400,416,60,"g"));
  if(cmp>=0)sol.push(A.loop(n1===D?210:205,412,n1===D?56:112,68,"g"));if(cmp<=0)sol.push(A.loop(n2===D?590:585,412,n2===D?56:112,68,"g"));
  return{kind:"choice",opts,ans,show:opts[ans],hc:6,
   q:[A.wipe(),A.tx(L(t3("Vilken påse ger störst chans att få en röd kula?","Which bag gives the best chance of a red marble?","أي كيس يعطي فرصة أكبر لسحب كرة حمراء؟")),400,52,34),
    ...a.o,A.tx("A",80,160,48),...b.o,A.tx("B",460,160,48)],sol}}
});

/* ---------------- 4. Expressions and equations ---------------- */
const BL=210,BR=590,PB=304;
const sackAct=(cx,by,c="b")=>[A.p(bagD(cx,by-80,62,80),c,4),A.tx("x",cx,by-18,40,c)];
function balance(){return[A.p(`M70,300Q${BL},334 350,300M450,300Q${BR},334 730,300`,"k",5),
 A.p(R.line(BL,317,BL,342,.2)+R.line(BR,317,BR,342,.2)+R.line(BL,342,BR,342,.3)+`M400,342L366,416L434,416Z`+R.line(320,418,480,418,.3),"k",4.5)]}
/* k bags and m cubes centred on a plate; returns {o, C: cube centres} */
function pan(cx,k,m,cols){const bw=76,cw=36,wid=k*bw-10+(k&&m?18:0)+(m?Math.min(m,cols)*cw-4:0);let x=cx-wid/2;const o=[],C=[];
 for(let i=0;i<k;i++){o.push(...sackAct(x+33,PB));x+=bw}if(k)x+=8;
 if(m){let d="";for(let j=0;j<m;j++){const r=Math.floor(j/cols),X=x+(j%cols)*cw,Y=PB-(r+1)*cw;d+=R.rect(X,Y,32,32,.2);C.push([X+16,Y+16])}o.push(A.p(d,"g",3.5))}return{o,C}}
const crossCubes=C=>A.p(C.map(([x,y])=>R.line(x-16,y+16,x+16,y-16,.2)).join(""),"r",4.5);
const annot=(op,y)=>[A.p(R.line(572,y-40,572,y+8,.2),"r",3.5),A.tx(op,590,y,44,"r","start")];
/* "Check: 2 · 4 + 3 = 11": label and formula as separate texts so the formula stays left-to-right in Arabic */
const chk=(f,y)=>lang==="ar"?[A.tx(L(t3("","","تحقّق:")),480,y,40,"b","end"),A.tx(f,465,y,40,"b","end")]:[A.tx(L(t3("Kontroll:","Check:","")),300,y,40,"b","end"),A.tx(f,314,y,40,"b","start")];
const eqRow=(l,r,y,size=56,c="k")=>[A.tx(l,384,y,size,c,"end"),A.tx(`= ${r}`,398,y,size,c,"start")];
const EXPR={steps:[
 {say:t3("Varje påse innehåller lika många godisar, men vi vet inte hur många. Vi kallar antalet för x. Tre påsar och två lösa godisar blir 3 · x + 2.",
   "Each bag holds the same number of sweets, but we don't know how many. We call that number x. Three bags and two loose sweets make 3 × x + 2.",
   `في كل كيس العدد نفسه من الحلوى، لكننا لا نعرف كم. نسمّي هذا العدد x. ثلاثة أكياس وحبتا حلوى تساوي ${LRI("3 × x + 2")}.`),
  draw:()=>[A.wipe(),...[0,1,2].flatMap(i=>[A.p(bagD(220+i*100,80,80,110),"b",4),A.tx("x",220+i*100,166,48,"b")]),A.p(dots([[540,168],[585,168]]),"o",28),
   A.tx(`3 ${MUL()} x`,320,262,44,"b"),A.tx("2",562,262,44,"o"),A.tx(`3 ${MUL()} x + 2`,400,345,62)]},
 {say:t3("Om x = 4 byter vi ut x mot 4. Då blir 3 · 4 + 2 = 12 + 2 = 14 godisar. Räkna gånger före plus!",
   "If x = 4, we replace x with 4. Then 3 × 4 + 2 = 12 + 2 = 14 sweets. Do the times before the plus!",
   `إذا كان ${LRI("x = 4")} نضع 4 مكان x. فيصبح 3 × 4 + 2 = 12 + 2 = 14 حبة. نضرب قبل أن نجمع!`),
  draw:()=>[A.tx("x = 4",120,345,44,"o"),A.loop(120,330,62,34,"o"),A.hl(150,388,500,64),A.tx(`3 ${MUL()} 4 + 2 = 12 + 2 = 14`,400,436,50,"g")]},
 {say:t3("En ekvation är som en våg i balans. Påsen x och 7 klossar väger lika mycket som 15 klossar: x + 7 = 15.",
   "An equation is like balanced scales. The bag x and 7 blocks weigh the same as 15 blocks: x + 7 = 15.",
   `المعادلة مثل ميزان متوازن. الكيس x و7 مكعبات تزن مثل 15 مكعبًا: ${LRI("x + 7 = 15")}.`),
  draw:()=>[A.wipe(),A.tx("x + 7 = 15",400,72,56),...balance(),...pan(BL,1,7,4).o,...pan(BR,0,15,5).o]},
 {say:t3("Vi tar bort 7 klossar från båda sidor. Vågen är fortfarande i balans. Kvar blir x = 8.",
   "We take 7 blocks off both sides. The scales still balance. What is left is x = 8.",
   `نزيل 7 مكعبات من الكفّتين، فيبقى الميزان متوازنًا. ويبقى ${LRI("x = 8")}.`),
  draw:()=>[A.tx("− 7",BL,140,46,"r"),A.tx("− 7",BR,140,46,"r"),crossCubes(pan(BL,1,7,4).C),crossCubes(pan(BR,0,15,5).C.slice(8)),A.hl(240,428,320,62),A.tx("x = 15 − 7 = 8",400,474,48,"g")]},
 {say:t3("3x betyder 3 · x. Tre påsar väger lika mycket som 21 klossar. Vi delar båda sidor i 3 lika delar: en påse väger lika mycket som 7 klossar, så x = 7.",
   "3x means 3 × x. Three bags weigh the same as 21 blocks. We split both sides into 3 equal parts: one bag weighs the same as 7 blocks, so x = 7.",
   `${LRI("3x")} تعني ${LRI("3 × x")}. ثلاثة أكياس تزن مثل 21 مكعبًا. نقسم كل كفّة إلى 3 أجزاء متساوية: الكيس الواحد يزن مثل 7 مكعبات، إذن ${LRI("x = 7")}.`),
  draw:()=>{const P=pan(BL,3,0,1),Q=pan(BR,0,21,7),LC=["r","o","b"];return[A.wipe(),A.tx("3x = 21",400,72,56),A.tx(`3x = 3 ${MUL()} x`,665,74,36,"b"),...balance(),...P.o,...Q.o,
   ...LC.flatMap((c,i)=>{const y=Q.C[i*7][1];return[A.loop(BL-76+i*76,262,34,50,c),A.hatch(`M${BR-126},${y-17}h252v34h-252Z`,c)]}),A.hl(230,428,340,62),A.tx(`x = 21 ${DIVS()} 3 = 7`,400,474,48,"g")]}},
 {say:t3("2x + 3 = 11. Gör samma sak på båda sidor! Först minus 3: 2x = 8. Sedan delat med 2: x = 4. Kontrollera: 2 · 4 + 3 = 11.",
   "2x + 3 = 11. Do the same to both sides! First subtract 3: 2x = 8. Then divide by 2: x = 4. Check: 2 × 4 + 3 = 11.",
   `${LRI("2x + 3 = 11")}. نفعل الشيء نفسه في الطرفين! نطرح أولًا 3 فيصبح ${LRI("2x = 8")}، ثم نقسم على 2 فيصبح ${LRI("x = 4")}. للتحقق: 2 × 4 + 3 = 11.`),
  draw:()=>[A.wipe(),A.tx(L(t3("Gör samma sak på båda sidor!","Do the same to both sides!","افعل الشيء نفسه في الطرفين!")),400,56,38,"b"),
   ...eqRow("2x + 3","11",140),...annot("− 3",140),...eqRow("2x","8",230),...annot(`${DIVS()} 2`,230),...eqRow("x","4",320,56,"g"),A.loop(408,302,100,40,"g"),
   ...chk(`2 ${MUL()} 4 + 3 = 11 ✓`,430)]}
]};
LESSONS.push({id:"expr",subject:"math",grades:"5",kind:"wb",
 title:t3("Uttryck och ekvationer","Expressions and equations","المقادير الجبرية والمعادلات"),
 icon:`<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#fff"/><path d="M30 112Q85 126 140 112M180 112Q235 126 290 112" stroke="#1d2433" stroke-width="3.5" fill="none"/><path d="M85 119V132M235 119V132M85 132H235M160 132L146 162H174Z" stroke="#1d2433" stroke-width="3" fill="none"/><path d="M64 68C40 74 38 108 60 110H80C102 108 100 74 76 68L84 54Q70 60 56 54Z" fill="#2257c9" fill-opacity=".12" stroke="#2257c9" stroke-width="3" stroke-linejoin="round"/><path d="M62 68H78" stroke="#2257c9" stroke-width="3"/><text direction="ltr" x="70" y="100" font-family="Caveat,cursive" font-weight="700" font-size="28" fill="#2257c9" text-anchor="middle">x</text>${[[98,90],[118,90],[98,70]].map(([x,y])=>`<rect x="${x}" y="${y}" width="17" height="17" fill="none" stroke="#1e9e5a" stroke-width="2.5"/>`).join("")}${[0,1,2,3,4,5,6].map(i=>`<rect x="${200+(i%4)*20}" y="${i<4?90:70}" width="17" height="17" fill="none" stroke="#1e9e5a" stroke-width="2.5"/>`).join("")}<text direction="ltr" x="160" y="40" font-family="Caveat,cursive" font-weight="700" font-size="34" text-anchor="middle">x + 3 = 7</text></svg>`,
 steps:EXPR.steps,mount:wbMount(EXPR),
 gen(level){const M=MUL(),D=DIVS();
  if(level===0){const f=rint(0,2),a=rint(2,9),x=rint(2,10);let b,expr,sub,mid,ans;
   if(f===0){b=rint(1,20);expr=`${a}x + ${b}`;sub=`${a} ${M} ${x} + ${b}`;mid=`${a*x} + ${b}`;ans=a*x+b}
   else if(f===1){b=rint(1,a*x-1);expr=`${a}x − ${b}`;sub=`${a} ${M} ${x} − ${b}`;mid=`${a*x} − ${b}`;ans=a*x-b}
   else{b=rint(a*x+1,a*x+30);expr=`${b} − ${a}x`;sub=`${b} − ${a} ${M} ${x}`;mid=`${b} − ${a*x}`;ans=b-a*x}
   return{kind:"num",ans,show:String(ans),hc:1,q:[A.wipe(),A.tx(L(t3("Beräkna uttryckets värde","Work out the value of the expression","احسب قيمة المقدار")),400,62,38),A.tx(expr,400,190,76),A.tx(`x = ${x}`,400,280,50,"o"),A.loop(400,264,78,36,"o")],
    sol:[A.tx(sub,384,372,46,"k","end"),A.tx(`= ${mid}`,398,372,46,"k","start"),A.hl(384,410,66+28*String(ans).length,62),A.tx(`= ${ans}`,398,456,50,"g","start")]}}
  if(level===1){
   if(Math.random()<.5){const a=rint(3,9),x=rint(2,Math.min(12,20-a)),b=a+x,L1=pan(BL,1,a,a>6?5:4),R1=pan(BR,0,b,b>15?6:5);
    return{kind:"num",ans:x,show:String(x),hc:2,q:[A.wipe(),A.tx(`x + ${a} = ${b}`,400,72,56),...balance(),...L1.o,...R1.o],
     sol:[A.tx(`− ${a}`,BL,140,46,"r"),A.tx(`− ${a}`,BR,140,46,"r"),crossCubes(L1.C),crossCubes(R1.C.slice(b-a)),A.hl(220,428,360,62),A.tx(`x = ${b} − ${a} = ${x}`,400,474,48,"g")]}}
   const a=rint(3,19),x=rint(a+2,60),b=x-a;
   return{kind:"num",ans:x,show:String(x),hc:4,q:[A.wipe(),A.tx(L(t3("Lös ekvationen","Solve the equation","حلّ المعادلة")),400,62,38),...eqRow(`x − ${a}`,b,170,60)],
    sol:[...annot(`+ ${a}`,170),...eqRow("x",`${b} + ${a}`,260),...eqRow("x",x,350,56,"g"),A.loop(410,332,108,40,"g"),...chk(`${x} − ${a} = ${b} ✓`,450)]}}
  const a=rint(2,6),x=rint(2,12),b=rint(1,20),c=a*x+b;
  return{kind:"num",ans:x,show:String(x),hc:6,q:[A.wipe(),A.tx(L(t3("Lös ekvationen","Solve the equation","حلّ المعادلة")),400,62,38),...eqRow(`${a}x + ${b}`,c,160,58)],
   sol:[...annot(`− ${b}`,160),...eqRow(`${a}x`,c-b,250),...annot(`${D} ${a}`,250),...eqRow("x",x,340,56,"g"),A.loop(410,322,108,40,"g"),
    ...chk(`${a} ${M} ${x} + ${b} = ${c} ✓`,445)]}}
});

/* ---------------- simpler explanations and hints ---------------- */
const star=(cx,cy,r)=>Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;return`${i?"L":"M"}${f1(cx+Math.cos(a)*rr)},${f1(cy+Math.sin(a)*rr)}`}).join("")+"Z";
const kid=(cx,base,h,c)=>{const hr=h*.13,top=base-h;return A.p(R.circ(cx,top+hr,hr)+R.line(cx,top+2*hr,cx,base-h*.42,.2)+R.line(cx,base-h*.42,cx-h*.14,base,.2)+R.line(cx,base-h*.42,cx+h*.14,base,.2)+R.line(cx-h*.2,top+h*.42,cx+h*.2,top+h*.42,.2),c,4)};
Object.assign(HELPX,{
 coord:[{say:t3("Tänk dig en stege. Först går du 4 steg längs marken, sedan klättrar du 3 steg upp. Stjärnan sitter på (4, 3).",
   "Imagine a ladder. First you walk 4 steps along the ground, then you climb 3 steps up. The star is at (4, 3).",
   "تخيّل سُلّمًا: تمشي أولًا 4 خطوات على الأرض، ثم تصعد 3 درجات. النجمة عند (4, 3)."),
  draw:()=>{const X=i=>90+i*70,G=420,Y=j=>G-j*62;return[A.p(R.line(60,G,620,G,.3),"k",5),...[0,1,2,3,4,5,6,7].map(i=>qt(i,X(i),G+40,28)),
   ...[0,1,2,3].map(i=>A.arrow(X(i)+6,G-12,X(i+1)-6,G-12,"o",-22)),
   A.p(R.line(X(4)-22,G,X(4)-22,Y(4)-20,.2)+R.line(X(4)+22,G,X(4)+22,Y(4)-20,.2)+[1,2,3,4].map(j=>R.line(X(4)-22,Y(j),X(4)+22,Y(j),.2)).join(""),"b",4.5),
   ...[1,2,3].map(j=>qt(j,X(4)+46,Y(j)+9,28,"b")),A.p(star(X(4),Y(3),26),"r",4),A.hatch(star(X(4),Y(3),26),"r"),
   A.tx("(4, 3)",670,150,60),A.tx(L(t3("4 längs marken","4 along the ground","4 على الأرض")),670,240,30,"o"),A.tx(L(t3("3 upp på stegen","3 up the ladder","3 على السُّلّم")),670,300,30,"b")]}}],
 mean:[{say:t3("Sara har 7 godisar, Omar 2 och Leo 3. De delar lika: Sara ger bort 3. Nu har alla 4. Medelvärdet är 4.",
   "Sara has 7 sweets, Omar 2 and Leo 3. They share fairly: Sara gives away 3. Now everyone has 4. The mean is 4.",
   "مع سارة 7 حبات حلوى، ومع عمر 2، ومع ليو 3. يتقاسمونها بالعدل: تعطي سارة 3 حبات، فيصبح مع كل واحد 4. الوسط الحسابي 4."),
  draw:()=>{const X=[180,400,620],V=[7,2,3],B=360,dy=34,pt=(i,k)=>[X[i],B-k*dy],N=L(t3(["Sara","Omar","Leo"],["Sara","Omar","Leo"],["سارة","عمر","ليو"]));
   return[...V.map((v,i)=>A.p(dots(Array.from({length:v},(_,k)=>pt(i,k))),"o",26)),...N.map((n,i)=>A.tx(n,X[i],B+56,36)),
    A.p([4,5,6].map(k=>R.line(X[0]-16,B-k*dy+16,X[0]+16,B-k*dy-16,.2)).join(""),"r",4),
    A.arrow(X[0]+30,B-6*dy,X[1]-26,B-3*dy,"r",-30),A.arrow(X[0]+34,B-4*dy-6,X[2]-30,B-3*dy+4,"r",-60),
    A.p(dots([pt(1,2),pt(1,3),pt(2,3)]),"g",26),A.p(R.dashed(110,B-3*dy-20,690,B-3*dy-20),"g",3),
    A.hl(220,428,360,62),A.tx(`(7 + 2 + 3) ${DIVS()} 3 = 4`,400,474,44,"g")]}},
  {say:t3("Ställ fem barn i längdordning. Längden på barnet i mitten är medianen. Två är kortare och två är längre.",
   "Line up five children from shortest to tallest. The height of the child in the middle is the median. Two are shorter and two are taller.",
   "رتّب خمسة أطفال من الأقصر إلى الأطول. طول الطفل الذي في المنتصف هو الوسيط: اثنان أقصر منه واثنان أطول."),
  draw:()=>{const H=[150,175,200,225,250],X=i=>160+i*120;return[A.tx(L(t3("Från kortast till längst","From shortest to tallest","من الأقصر إلى الأطول")),400,60,38,"b"),A.p(R.line(80,400,720,400,.3),"k",4),
   ...H.map((h,i)=>kid(X(i),396,h,i===2?"g":"k")),A.loop(X(2),300,62,118,"g"),A.hl(260,420,280,60),A.tx(L(t3("mitten = median","middle = median","المنتصف = الوسيط")),400,464,40,"g")]}}],
 chance:[{say:t3("I påsen finns 3 jordgubbsgodisar och 1 citrongodis. Blunda och ta en! 3 av 4 är jordgubb, så chansen är 3/4. Det är troligt.",
   "The bag has 3 strawberry sweets and 1 lemon sweet. Close your eyes and take one! 3 out of 4 are strawberry, so the chance is 3/4. That is likely.",
   "في الكيس 3 حبات حلوى بالفراولة وحبة واحدة بالليمون. أغمض عينيك وخذ واحدة! 3 من 4 بالفراولة، فالفرصة 3/4، وهذا مرجّح."),
  draw:()=>{const B=bag(200,90,240,290,["r","#e0b400","r","r"],50),ml=miniLine(430,750,400,.75,3);
   return[...B.o,A.tx(L(t3("jordgubb","strawberry","فراولة")),470,140,34,"r"),A.tx(L(t3("citron","lemon","ليمون")),470,200,34,"#c79c00"),A.tx("3",560,140,40,"r"),A.tx("1",560,200,40,"#c79c00"),
    ...A.frac(3,4,680,170,60,"r"),...ml.o,...ml.mk]}}],
 expr:[{say:t3("Under koppen gömmer sig några mynt. Koppen och 3 mynt är lika mycket som 8 mynt. Ta bort 3 mynt på båda sidor: under koppen ligger 5.",
   "Some coins are hidden under the cup. The cup and 3 coins are worth the same as 8 coins. Take 3 coins away on both sides: there are 5 under the cup.",
   "تحت الكوب بعض القطع النقدية. الكوب و3 قطع تساوي 8 قطع. نزيل 3 قطع من الجهتين، فيكون تحت الكوب 5 قطع."),
  draw:()=>{const cL=[[250,250],[300,250],[350,250]],cR=[0,1,2,3,4,5,6,7].map(i=>[500+(i%4)*56,i<4?220:280]),cp=a=>a.map(([x,y])=>R.circ(x,y,22)).join("");
   return[A.p(`M70,290L90,180Q125,170 160,180L180,290Z`,"b",4.5),A.tx("x",125,252,48,"b"),A.tx("+",205,264,48),A.p(cp(cL),"o",3.5),...cL.map(([x,y])=>qt("1",x,y+8,24,"o")),
    A.tx("=",420,264,56),A.p(cp(cR),"o",3.5),...cR.map(([x,y])=>qt("1",x,y+8,24,"o")),
    A.p([...cL,...cR.slice(5)].map(([x,y])=>R.line(x-20,y+20,x+20,y-20,.2)).join(""),"r",4.5),A.hl(220,388,360,64),A.tx("x = 8 − 3 = 5",400,436,52,"g")]}}]
});
Object.assign(HINTSX,{
 coord:[{say:t3("Gå rakt ner från punkten till x-axeln. Gå sedan rakt åt vänster till y-axeln.","Go straight down from the point to the x-axis. Then go straight left to the y-axis.","انزل من النقطة مباشرة إلى محور x، ثم اتجه يسارًا مباشرة إلى محور y."),cut:g=>g.sol.slice(0,g.hc)},
  {say:t3("Börja i origo. Gå först åt höger längs x-axeln, sedan uppåt.","Start at the origin. First go right along the x-axis, then go up.","ابدأ من نقطة الأصل. تحرّك أولًا إلى اليمين على محور x، ثم إلى الأعلى."),cut:g=>g.sol.slice(0,g.hc)},
  {say:t3("Hörnet har samma x som hörnet rakt under eller över det, och samma y som hörnet bredvid.","The corner has the same x as the corner straight below or above it, and the same y as the corner beside it.","للرأس الناقص نفس x للرأس الذي تحته أو فوقه، ونفس y للرأس الذي بجانبه."),cut:g=>g.sol.slice(0,g.hc)}],
 mean:[{say:t3("Räkna hur många gånger varje värde finns. Det vanligaste är typvärdet.","Count how many times each value appears. The most common one is the mode.","عُدّ كم مرة تتكرر كل قيمة. القيمة الأكثر تكرارًا هي المنوال."),cut:g=>g.sol.slice(0,g.hc)},
  {say:t3("Sortera talen från minst till störst. Vilket tal står i mitten?","Sort the numbers from smallest to largest. Which number is in the middle?","رتّب الأعداد من الأصغر إلى الأكبر. أي عدد يقع في المنتصف؟"),cut:g=>g.sol.slice(0,g.hc)},
  {say:t3("Jämna ut tornen, eller lägg ihop alla värden och dela med hur många de är.","Even out the towers, or add all the values and divide by how many there are.","سوِّ الأبراج، أو اجمع كل القيم ثم اقسم على عددها."),cut:g=>g.sol.slice(0,g.hc)}],
 chance:[{say:t3("Hur många av alla utfall ger det vi vill ha? Inga, få, hälften, många eller alla?","How many of all the outcomes give what we want? None, few, half, most or all?","كم من النواتج كلها يعطي ما نريد؟ لا شيء، أم قليل، أم النصف، أم الكثير، أم الكل؟"),cut:g=>g.sol.slice(0,g.hc)},
  {say:t3("Räkna de gynnsamma utfallen och alla möjliga utfall. Skriv gynnsamma / möjliga.","Count the favourable outcomes and all the possible outcomes. Write favourable over possible.","عُدّ النواتج المواتية وكل النواتج الممكنة، ثم اكتب المواتية على الممكنة."),cut:g=>g.sol.slice(0,g.hc)},
  {say:t3("Skriv chansen för röd som ett bråk för varje påse. Jämför sedan bråken.","Write the chance of red as a fraction for each bag. Then compare the fractions.","اكتب فرصة الأحمر كسرًا لكل كيس، ثم قارن بين الكسرين."),cut:g=>g.sol.slice(0,g.hc)}],
 expr:[{say:t3("Byt ut x mot talet. Räkna gånger först, sedan plus eller minus.","Replace x with the number. Do the times first, then the plus or minus.","ضع العدد مكان x. اضرب أولًا، ثم اجمع أو اطرح."),cut:g=>g.sol.slice(0,g.hc)},
  {say:t3("Gör samma sak på båda sidor så att x blir ensamt.","Do the same to both sides so that x is left on its own.","افعل الشيء نفسه في الطرفين حتى يبقى x وحده."),cut:g=>g.sol.slice(0,g.hc)},
  {say:t3("Ta först bort talet som läggs till, på båda sidor. Dela sedan båda sidor med talet framför x.","First take away the number that is added, on both sides. Then divide both sides by the number in front of x.","اطرح أولًا العدد المضاف من الطرفين، ثم اقسم الطرفين على العدد الذي أمام x."),cut:g=>g.sol.slice(0,g.hc)}]
});
}


/* ---- words to know: the Swedish maths words that tests use, each explained simply.
   TERM(key,{sv,m,d,ex,tr}) registers a word: sv = the word, m = regex that finds it in Swedish text,
   d = t3(short explanation), ex = a tiny example, tr = {en,ar} translations. WORDS[lessonId] = the lesson's words. ---- */
const TERMS={},WORDS={};
function TERM(k,o){if(!TERMS[k])TERMS[k]=Object.assign({k},o)}
const lessonWords=l=>l?(WORDS[l.id]||[]).filter(k=>TERMS[k]):[];
/* Swedish patterns run on Swedish text only (sv=true, or the app in Swedish); otherwise the word's translation must appear as a whole word */
const trRe={};
function termsIn(texts,sv=lang==="sv"){const out=[];texts.filter(Boolean).forEach(t=>{t=String(t);
  for(const k in TERMS){const w=TERMS[k];if(out.includes(k))continue;
    if(sv){if(w.m&&w.m.test(t))out.push(k);continue}
    const tr=!w.sw&&w.tr&&w.tr[lang];if(!tr)continue;   /* Svenska's own words are found in Swedish text only */
    /* Arabic glues و ب ل ف and ال onto words, and has plural/feminine endings */
    const re=trRe[k+lang]||(trRe[k+lang]=lang==="ar"
      ?new RegExp("(?<![\\p{L}\\p{M}])(?:وال|بال|فال|كال|لل|ال|و|ب|ل|ف)?"+String(tr).split(/[،,(/]/)[0].trim().replace(/^ال/,"").replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"(?:ة|ات|ان|ين|ون)?(?![\\p{L}\\p{M}])","u")
      :new RegExp("(?<![\\p{L}\\p{M}])"+String(tr).split(/[,(/]/)[0].trim().replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"(e?s)?(?![\\p{L}\\p{M}])","iu"));
    if(re.test(t))out.push(k)}});return out.slice(0,4)}
let wordsSvOnly=false;   /* in a Svenska unit only its own language words become chips, not maths terms that look alike */
function showWords(keys){const el=$("#words");if(!el)return;keys=(keys||[]).filter(k=>TERMS[k]&&(!wordsSvOnly||TERMS[k].sw));
  el.innerHTML=keys.map(k=>`<button class="wchip" data-w="${k}">📖 ${esc(TERMS[k].sv)}</button>`).join("");el.hidden=!keys.length;
  el.querySelectorAll(".wchip").forEach(b=>b.onclick=()=>wordCard([b.dataset.w]))}
function wordCard(keys,title){const p=$("#wpop");
  p.innerHTML=`<div class="wcard" role="dialog" aria-modal="true">${title?`<h3>${esc(title)}</h3>`:""}${keys.map(k=>{const w=TERMS[k];return`<div class="wrow">
    <b class="wsv">${esc(w.sv)}</b><span class="wtr">${w.tr?[trOn()].filter(x=>x&&w.tr[x]).map(x=>`<span dir="auto">${x.toUpperCase()}: ${esc(w.tr[x])}</span>`).join(""):""}</span>
    <p>${esc(L(w.d))}</p>${w.ex?`<p class="wex" dir="ltr">${esc(w.ex)}</p>`:""}</div>`}).join("")}<button class="btn" id="wok">${T("wordsOk")}</button></div>`;
  p.hidden=false;const close=()=>{p.hidden=true;p.innerHTML=""};$("#wok").onclick=close;p.onclick=e=>{if(e.target===p)close()};$("#wok").focus()}
/* a quick "what does this word mean?" question, so the words come back like everything else */
function wordQ(l){const ws=lessonWords(l);if(!ws.length)return null;S.wseen=S.wseen||{};
  const k=ws.slice().sort((a,b)=>(S.wseen[a]||"").localeCompare(S.wseen[b]||""))[0],w=TERMS[k];
  const others=shuffle([...ws.filter(x=>x!==k),...shuffle(Object.keys(TERMS).filter(x=>x!==k&&!ws.includes(x)))]).filter(x=>L(TERMS[x].d)!==L(w.d)).slice(0,2);
  const opts=shuffle([k,...others]);
  return{k,g:{kind:"choice",opts:opts.map(x=>L(TERMS[x].d)),ans:opts.indexOf(k),show:L(w.d),
    q:[A.wipe(),A.tx(L(t3("Vad betyder ordet?","What does the word mean?","ماذا تعني الكلمة؟")),400,90,38,"b"),A.tx(w.sv,400,230,88,"k"),...(w.ex?[A.tx(w.ex,400,350,40,"g")]:[])],
    sol:[A.tx(L(w.d).length>48?L(w.d).slice(0,46)+"…":L(w.d),400,440,30,"g")]}}}

/* simplifying must give lowest terms; negative answers get a ± key because phone keypads often lack a minus */
{const f=LESSONS.find(l=>l.id==="fraceq");if(f){const g0=f.gen;f.gen=lv=>{const g=g0(lv);if(lv===1&&g.kind==="frac")g.simplest=true;return g}}
 const n=LESSONS.find(l=>l.id==="neg");if(n){const g0=n.gen;n.gen=lv=>Object.assign(g0(lv),{signed:true})}}

/* one course per school year, lessons in teaching order */
const COURSES={4:["pv4","round","placevalue","sub","mul","div","fractions","dec","len","time","area","shapes","triangle","stats","alg"],
 5:["big5","neg","colmul","shortdiv","fraceq","fracof","dec2","percent","units5","time5","area5","angles","coord","mean","chance","expr"],
 6:["prime6","order6","negcalc6","decmd6","fracadd6","mixed6","pct6","ratio6","scale6","tri6","circle6","vol6","eq6","pattern6","median6","prog6"],
 7:["int7","pow7","sci7","round7","frac7","pct7","alg7","eq7","ang7","circ7","units7","comp7","prop7","stat7","prob7","prog7"],
 8:["pow8","root8","sci8","speed8","pct8","interest8","paren8","eq8","pyth8","vol8","sim8","poly8","lin8","seq8","spread8","tree8"],
 9:["quad9","qeq9","formula9","sys9","line9","nonlin9","exp9","pct9","cone9","surf9","scale9","pythapp9","comb9","prob9","crit9","prog9"]};
const ORD4=COURSES[4];
/* year and order come from COURSES; run from start(), after every lesson file has added its lessons */
function courseMeta(){LESSONS.forEach(l=>{for(const y in COURSES){const k=COURSES[y].indexOf(l.id);if(k>=0){l.ord=k+1;l.year=+y}}})}

/* =====================================================================
   "I don't get it" help. HELP: a shorter, more concrete explanation of the
   lesson with an everyday picture. HINTS: per practice level, a nudge that
   draws part of the method on the board but never the answer.
   ===================================================================== */
const coinsPath=(pts,r)=>pts.map(([x,y])=>R.circ(x,y,r)).join("");
const bagPath=(x,y)=>R.rect(x,y,50,60,.3)+R.line(x+6,y,x+25,y-14,.2)+R.line(x+44,y,x+25,y-14,.2);
const HELP={
 pv4:[{say:t3("Tänk på pengar. 3 482 kr är 3 tusenlappar, 4 hundralappar, 8 tiokronor och 2 enkronor. Lappen längst till vänster är mest värd.","Think of money. 3,482 kr is 3 thousand-notes, 4 hundred-notes, 8 ten-coins and 2 one-coins. The note on the far left is worth the most.","فكّر في النقود. 3482 كرونة هي 3 أوراق من فئة الألف، و4 أوراق من فئة المئة، و8 قطع من فئة العشرة، وقطعتان من فئة الواحد."),
  draw:()=>[A.p([0,1,2].map(i=>R.rect(40+i*125,60,110,56,.3)).join(""),"o",3.5),...[0,1,2].map(i=>qt(fmt(1000),95+i*125,98,26,"o")),
   A.p([0,1,2,3].map(i=>R.rect(40+i*125,150,110,56,.3)).join(""),"g",3.5),...[0,1,2,3].map(i=>qt("100",95+i*125,188,26,"g")),
   A.p(coinsPath([...Array(8)].map((_,i)=>[66+i*58,280]),24),"b",3.5),...[...Array(8)].map((_,i)=>qt("10",66+i*58,288,20,"b")),
   A.p(coinsPath([[60,370],[104,370]],17),"r",3.5),qt("1",60,377,20,"r"),qt("1",104,377,20,"r"),
   A.tx(fmt(3000),700,98,36,"o"),A.tx("400",700,188,36,"g"),A.tx("80",700,290,36,"b"),A.tx("2",700,378,36,"r"),A.hl(560,420,230,60),A.tx(`= ${fmt(3482)} kr`,672,466,44,"k")]}],
 round:[{say:t3("Tänk dig en kulle. 30 och 40 ligger nere i dalarna och 35 ligger på toppen. En boll på 37 rullar ner mot 40. Därför avrundar vi 37 till 40.","Imagine a hill. 30 and 40 are down in the valleys and 35 is at the top. A ball on 37 rolls down towards 40. That is why we round 37 to 40.","تخيّل تلًّا: العدد 30 والعدد 40 في الأسفل، و35 في القمة. كرة على 37 تتدحرج نحو 40، لذلك نقرّب 37 إلى 40."),
  draw:()=>[A.p("M80,390Q400,-10 720,390","k",4.5),A.tx("30",80,440,40),A.tx("40",720,440,40),A.tx("35",400,160,36,"o"),A.p(R.circ(528,196,17),"r",4),A.hatch(`M511,196a17,17 0 1,0 34,0a17,17 0 1,0 -34,0`,"r"),A.tx("37",528,160,34,"r"),A.arrow(560,220,690,360,"g",-20),A.tx(L(t3("37 ≈ 40","37 ≈ 40","37 ≈ 40")),400,470,52,"g")]}],
 placevalue:[{say:t3("Tänk på godis i påsar med 10 i varje. 47 är 4 påsar och 7 lösa. 38 är 3 påsar och 8 lösa. De lösa blir 7 + 8 = 15. Av 10 lösa gör vi en ny påse!","Think of sweets in bags of 10. 47 is 4 bags and 7 loose sweets. 38 is 3 bags and 8 loose ones. The loose ones make 7 + 8 = 15. Ten loose sweets make a new bag!","فكّر في حلوى في أكياس، في كل كيس 10. العدد 47 هو 4 أكياس و7 حبات سائبة، و38 هو 3 أكياس و8 حبات. الحبات السائبة 7 + 8 = 15، ومن كل 10 حبات نصنع كيسًا جديدًا!"),
  draw:()=>[A.p([0,1,2,3].map(i=>bagPath(40+i*62,70)).join(""),"b",3.5),...[0,1,2,3].map(i=>qt("10",65+i*62,112,22,"b")),A.p(dots(dotGrid(320,88,4,2,28).slice(0,7)),"r",16),A.tx("47",40,40,30),
   A.p([0,1,2].map(i=>bagPath(40+i*62,220)).join(""),"b",3.5),...[0,1,2].map(i=>qt("10",65+i*62,262,22,"b")),A.p(dots(dotGrid(320,238,4,2,28)),"r",16),A.tx("38",40,190,30),
   A.loop(362,170,82,120,"g"),A.tx("7 + 8 = 15",630,130,42,"r"),A.tx("15 = 10 + 5",630,210,42,"g"),A.tx(L(t3("en ny påse!","a new bag!","كيس جديد!")),630,290,40,"g")]},
  {say:t3("Nu har vi 4 + 3 + 1 = 8 påsar och 5 lösa godisar. Det blir 80 + 5 = 85.","Now we have 4 + 3 + 1 = 8 bags and 5 loose sweets. That makes 80 + 5 = 85.","صار عندنا 4 + 3 + 1 = 8 أكياس و5 حبات سائبة، أي 80 + 5 = 85."),
  draw:()=>[A.p([0,1,2,3,4,5,6,7].map(i=>bagPath(40+i*62,140)).join(""),"b",3.5),...[0,1,2,3,4,5,6,7].map(i=>qt("10",65+i*62,182,22,i===7?"g":"b")),A.p(dots(dotGrid(580,158,3,2,28).slice(0,5)),"r",16),
   A.tx(L(t3("8 påsar = 80","8 bags = 80","8 أكياس = 80")),270,300,38,"b"),A.tx(L(t3("5 lösa = 5","5 loose = 5","5 حبات = 5")),610,300,38,"r"),A.hl(250,385,300,64),A.tx("80 + 5 = 85",400,432,52,"g")]}],
 sub:[{say:t3("Tänk på pengar. Du har 52 kr: fem tiokronor och två enkronor. Du ska betala 27 kr, alltså 7 enkronor, men du har bara 2. Då växlar du en tiokrona till tio enkronor.","Think of money. You have 52 kr: five ten-coins and two one-coins. You must pay 27 kr, which needs 7 one-coins, but you only have 2. So you swap a ten-coin for ten one-coins.","فكّر في النقود. معك 52 كرونة: خمس قطع من فئة العشرة وقطعتان من فئة الواحد. عليك أن تدفع 27 كرونة، أي 7 قطع من فئة الواحد، لكن معك 2 فقط. فتصرف قطعة العشرة إلى عشر قطع من فئة الواحد."),
  draw:()=>[A.tx("52 kr − 27 kr",400,55,44),A.p(coinsPath([0,1,2,3,4].map(i=>[80+i*64,150]),26),"o",3.5),...[0,1,2,3,4].map(i=>qt("10",80+i*64,158,22,"o")),A.p(coinsPath([[420,150],[462,150]],17),"b",3.5),qt("1",420,157,20,"b"),qt("1",462,157,20,"b"),
   A.loop(336,150,40,40,"r"),A.arrow(336,195,336,262,"r"),A.p(coinsPath([...Array(10)].map((_,i)=>[150+i*44,300]),17),"b",3.5),...[...Array(10)].map((_,i)=>qt("1",150+i*44,307,20,"b")),A.tx(L(t3("1 tiokrona = 10 enkronor","1 ten-coin = 10 one-coins","قطعة عشرة = 10 قطع من فئة الواحد")),400,420,40,"g")]},
  {say:t3("Nu har du 4 tiokronor och 12 enkronor. Betala 7 enkronor och 2 tiokronor. Kvar har du 2 tiokronor och 5 enkronor, alltså 25 kr.","Now you have 4 ten-coins and 12 one-coins. Pay 7 one-coins and 2 ten-coins. You have 2 ten-coins and 5 one-coins left, which is 25 kr.","الآن معك 4 قطع من فئة العشرة و12 قطعة من فئة الواحد. ادفع 7 قطع من فئة الواحد وقطعتين من فئة العشرة. يبقى معك قطعتان من العشرة و5 من الواحد، أي 25 كرونة."),
  draw:()=>{const T10=[0,1,2,3].map(i=>[90+i*64,120]),T1=[...Array(12)].map((_,i)=>[80+i*48,240]),x=(p,r)=>p.map(([a,b])=>R.line(a-r,b+r,a+r,b-r,.2)).join("");
   return[A.p(coinsPath(T10,26),"o",3.5),...T10.map(([a,b])=>qt("10",a,b+8,22,"o")),A.p(coinsPath(T1,17),"b",3.5),...T1.map(([a,b])=>qt("1",a,b+7,20,"b")),
    A.p(x(T10.slice(2),30)+x(T1.slice(0,7),20),"r",4),A.tx("4 − 2 = 2",250,350,40,"o"),A.tx("12 − 7 = 5",560,350,40,"b"),A.hl(300,400,200,62),A.tx("25 kr",400,448,52,"g")]}}],
 mul:[{say:t3("Multiplikation är lika långa hopp. 3 · 4 betyder 3 hopp som är 4 långa: 4, 8, 12. Vi landar på 12.","Multiplication is jumps of the same length. 3 × 4 means 3 jumps that are each 4 long: 4, 8, 12. We land on 12.","الضرب قفزات متساوية الطول. 3 × 4 تعني 3 قفزات طول كل منها 4: 4، 8، 12. نصل إلى 12."),
  draw:()=>{const X=v=>80+v*640/12;return[...nline(80,720,230,12,[[0,"0"],[4,"4"],[8,"8"],[12,"12"]]),...[0,1,2].flatMap(i=>[A.arrow(X(4*i),252,X(4*i+4),252,"g",48),A.tx(`${i+1}. +4`,X(4*i+2),345,30,"g")]),A.hl(230,395,340,64),A.tx(`3 ${MUL()} 4 = 12`,400,443,54,"b")]}}],
 div:[{say:t3("Division frågar: hur många gånger får 3 plats i 12? Hoppa baklänges 3 i taget från 12 till 0 och räkna hoppen: 1, 2, 3, 4. Alltså 12 / 3 = 4.","Division asks: how many times does 3 fit into 12? Jump back 3 at a time from 12 to 0 and count the jumps: 1, 2, 3, 4. So 12 ÷ 3 = 4.","القسمة تسأل: كم مرة يدخل 3 في 12؟ اقفز إلى الخلف 3 في كل مرة من 12 إلى 0 وعدّ القفزات: 1، 2، 3، 4. إذن 12 ÷ 3 = 4."),
  draw:()=>{const X=v=>80+v*640/12;return[...nline(80,720,230,12,[[0,"0"],[3,"3"],[6,"6"],[9,"9"],[12,"12"]]),...[0,1,2,3].flatMap(i=>[A.arrow(X(12-3*i),252,X(9-3*i),252,"r",-40),A.tx(i+1,X(10.5-3*i),340,36,"r")]),A.hl(200,395,400,64),A.tx(`12 ${DIVS()} 3 = 4`,400,443,54,"b")]}}],
 fractions:[{say:t3("Tänk på en chokladkaka med 4 lika bitar. Du äter 1 bit. Det skriver vi 1/4. Talet under strecket är alla bitar. Talet över är bitarna du tar.","Think of a chocolate bar with 4 equal pieces. You eat 1 piece. We write that as 1/4. The number under the line is all the pieces. The number above is the pieces you take.","فكّر في لوح شوكولاتة فيه 4 قطع متساوية. تأكل قطعة واحدة، فنكتب 1/4. العدد تحت الخط هو كل القطع، والعدد فوقه هو القطع التي تأخذها."),
  draw:()=>[A.p(R.bar(150,70,500,100,4),"o",4.5),A.hatch(R.barPart(150,70,500,100,4,0),"o"),A.arrow(212,180,370,262,"b",-20),A.tx("1",400,300,90,"b"),A.p(R.line(360,320,440,320,.3),"k",5),A.tx("4",400,400,90,"g"),
   A.tx(L(t3("bitar du tar","pieces you take","القطع التي تأخذها")),620,285,34,"b"),A.tx(L(t3("alla bitar","all the pieces","كل القطع")),620,380,34,"g")]}],
 dec:[{say:t3("Tänk på en chokladkaka med 10 bitar. Du tar 3 bitar. Du har ingen hel kaka, så före kommat står 0. Efter kommat står 3, för 3 bitar av 10. Det blir 0,3.","Think of a chocolate bar with 10 pieces. You take 3 pieces. You don't have a whole bar, so before the point there is 0. After the point there is 3, for 3 pieces out of 10. That makes 0.3.","فكّر في لوح شوكولاتة فيه 10 قطع. تأخذ 3 قطع. ليس معك لوح كامل، فقبل الفاصلة 0، وبعدها 3 لأنك أخذت 3 قطع من 10. فيصبح العدد 0.3."),
  draw:()=>[...bar10(150,70,500,80,3,"o"),A.arrow(225,160,410,240,"b",-20),A.tx("0",300,330,110,"g"),A.tx(SEP(),360,330,110),A.tx("3",420,330,110,"b"),A.tx(L(t3("hela","wholes","صحيح")),300,420,32,"g"),A.tx(L(t3("bitar av 10","pieces of 10","قطع من 10")),470,420,32,"b")]}],
 len:[{say:t3("Kom ihåg storlekarna med saker du känner. 1 mm är ungefär lika tjockt som ett bankkort. 1 cm är som bredden på din lillfingernagel. 1 m är ett stort kliv. 1 km går du på ungefär 15 minuter.","Remember the sizes with things you know. 1 mm is about as thick as a bank card. 1 cm is about the width of your little fingernail. 1 m is one big step. You can walk 1 km in about 15 minutes.","تذكّر المقاسات بأشياء تعرفها: 1 مم تقريبًا سُمك بطاقة البنك، و1 سم عرض ظفر خنصرك، و1 م خطوة كبيرة، و1 كم تمشيه في حوالي 15 دقيقة."),
  draw:()=>[["1 mm",t3("ett bankkorts tjocklek","the thickness of a bank card","سُمك بطاقة البنك"),"r"],["1 cm",t3("din lillfingernagel","your little fingernail","ظفر خنصرك"),"o"],["1 m",t3("ett stort kliv","one big step","خطوة كبيرة"),"g"],["1 km",t3("15 minuters promenad","a 15-minute walk","مشي 15 دقيقة"),"b"]]
   .flatMap(([u,d,c],i)=>[A.tx(u,130,110+i*95,48,c),A.tx(L(d),480,110+i*95,36,c)])},
  {say:t3("Bara tre saker att komma ihåg: 10 mm = 1 cm, 100 cm = 1 m och 1 000 m = 1 km.","Just three things to remember: 10 mm = 1 cm, 100 cm = 1 m and 1,000 m = 1 km.","ثلاثة أشياء فقط تحفظها: 10 مم = 1 سم، و100 سم = 1 م، و1000 م = 1 كم."),
  draw:()=>[A.tx("10 mm = 1 cm",400,130,56,"o"),A.tx("100 cm = 1 m",400,250,56,"g"),A.tx(`${fmt(1000)} m = 1 km`,400,370,56,"b")]}],
 time:[{say:t3("Tänk på klockan som en pizza i 4 bitar. Varje bit är 15 minuter, en kvart. Två bitar är 30 minuter, en halvtimme. Hela pizzan är 60 minuter, en timme.","Think of the clock as a pizza in 4 slices. Each slice is 15 minutes, a quarter of an hour. Two slices are 30 minutes, half an hour. The whole pizza is 60 minutes, one hour.","فكّر في الساعة كأنها بيتزا من 4 قطع. كل قطعة 15 دقيقة، أي ربع ساعة. وقطعتان 30 دقيقة، أي نصف ساعة. والبيتزا كلها 60 دقيقة، أي ساعة."),
  draw:()=>[A.p(R.circ(260,265,170)+R.line(260,95,260,435,.3)+R.line(90,265,430,265,.3),"o",4.5),A.hatch(R.wedge(260,265,170,4,0),"g"),A.tx("60",260,78,34),A.tx("15",470,276,34,"g"),A.tx("30",260,482,34),A.tx("45",48,276,34),
   A.tx(L(t3("1 bit = 15 min","1 slice = 15 min","قطعة = 15 دقيقة")),640,170,36,"g"),A.tx(L(t3("2 bitar = 30 min","2 slices = 30 min","قطعتان = 30 دقيقة")),640,270,36,"b"),A.tx(L(t3("4 bitar = 60 min","4 slices = 60 min","4 قطع = 60 دقيقة")),640,370,36,"r")]}],
 area:[{say:t3("Omkrets är som ett staket runt en trädgård: du mäter runt kanten. Area är som plattor som täcker marken: du räknar rutorna inuti.","Perimeter is like a fence around a garden: you measure around the edge. Area is like tiles covering the ground: you count the squares inside.","المحيط مثل سياج حول حديقة: تقيس حول الحافة. والمساحة مثل البلاط الذي يغطي الأرض: تعدّ المربعات في الداخل."),
  draw:()=>[A.p(R.rect(60,130,250,180,.3),"r",8),A.p(dots([[60,130],[185,130],[310,130],[310,220],[310,310],[185,310],[60,310],[60,220]]),"o",18),A.tx(L(t3("omkrets = staketet","perimeter = the fence","المحيط = السياج")),185,390,34,"r"),
   ...gridRect(470,130,5,4,50),A.hatch(`M470,130h250v200h-250Z`,"b"),A.tx(L(t3("area = plattorna","area = the tiles","المساحة = البلاط")),595,400,34,"b")]}],
 shapes:[{say:t3("Rät vinkel är som hörnet på en bok. Spetsig vinkel är smalare, som spetsen på en pizzabit. Trubbig vinkel är bredare, som en uppfälld dator.","A right angle is like the corner of a book. An acute angle is narrower, like the tip of a pizza slice. An obtuse angle is wider, like an open laptop.","الزاوية القائمة مثل زاوية الكتاب. والحادة أضيق، مثل طرف قطعة البيتزا. والمنفرجة أوسع، مثل حاسوب محمول مفتوح."),
  draw:()=>[A.p("M130,380L60,170Q130,140 200,170Z","o",4.5),A.p(dots([[95,220],[140,200],[120,260]]),"r",14),A.p(R.rect(310,170,150,210,.3),"b",4.5),A.p("M310,380v-24h24","r",3.5),A.p("M560,380H760M560,380L470,225","k",5),A.p(R.rect(570,350,170,22,.3),"k",3),
   ...L(ANG).map((s,i)=>A.tx(s,[130,385,615][i],450,38,["o","b","k"][i]))]}],
 triangle:[{say:t3("En triangel har 3 sidor och 3 hörn. Om du river av de tre hörnen på en papperstriangel och lägger dem bredvid varandra, blir de en rak linje. Därför blir vinklarna tillsammans alltid 180 grader.","A triangle has 3 sides and 3 corners. If you tear off the three corners of a paper triangle and put them side by side, they make a straight line. That is why the angles always add up to 180 degrees.","للمثلث 3 أضلاع و3 رؤوس. إذا مزّقت الزوايا الثلاث من مثلث ورقي ووضعتها جنبًا إلى جنب، تكوّن خطًا مستقيمًا. لذلك مجموع الزوايا دائمًا 180 درجة.")}],
 stats:[{say:t3("Tänk på stapeln som ett torn av klossar. Varje kloss är en röst. Räkna klossarna, eller läs av siffran till vänster i höjd med toppen.","Think of each bar as a tower of blocks. Each block is one vote. Count the blocks, or read the number on the left at the height of the top.","فكّر في العمود كبرج من المكعبات، وكل مكعب صوت واحد. عدّ المكعبات، أو اقرأ العدد على اليسار عند مستوى القمة."),
  draw:()=>{const o=[];[[5,"r",220],[3,"o",400]].forEach(([n,c,x])=>{o.push(A.p([...Array(n)].map((_,k)=>R.rect(x,380-(k+1)*56,90,56,.2)).join(""),c,4));for(let k=0;k<n;k++)o.push(qt(k+1,x+45,380-k*56-18,28,c))});
   o.push(A.p(R.line(150,380,560,380,.3),"k",4),A.tx(L(FRUIT)[0],265,430,34,"r"),A.tx(L(FRUIT)[1],445,430,34,"o"),A.tx(L(t3("1 kloss = 1 röst","1 block = 1 vote","مكعب = صوت")),660,150,32,"b"),A.tx("5 − 3 = 2",660,260,42,"g"));return o}}],
 alg:[{say:t3("Tänk dig att lådan □ gömmer några godisar. Vi har 7 och vill komma till 15. Räkna stegen från 7 till 15: det är 8. Lådan gömmer 8.","Imagine the box □ hides some sweets. We have 7 and want to get to 15. Count the steps from 7 to 15: there are 8. The box hides 8.","تخيّل أن الصندوق □ يخبّئ بعض الحلوى. معنا 7 ونريد أن نصل إلى 15. عدّ الخطوات من 7 إلى 15: إنها 8. الصندوق يخبّئ 8."),
  draw:()=>{const X=v=>80+(v-5)*64;return[A.tx("7 + □ = 15",400,70,52),...nline(80,720,230,10,[[0,"5"],[2,"7"],[10,"15"]]),...[0,1,2,3,4,5,6,7].flatMap(k=>[A.arrow(X(7+k)+4,250,X(8+k)-4,250,"g",18),qt(k+1,X(7.5+k),310,28,"g")]),A.hl(250,385,300,64),A.tx("□ = 8",400,433,54,"g")]}}]
};
const before=t=>g=>{const k=g.sol.findIndex(a=>a.t===t);return k<0?[]:g.sol.slice(0,k)};
const HINTS={
 pv4:[{say:t3("Titta i vilken kolumn siffran står. Kolumnen säger hur mycket den är värd.","Look at which column the digit is in. The column tells you its value.","انظر في أي عمود يقف الرقم؛ العمود يخبرك بقيمته."),cut:g=>g.sol.slice(0,-3)},
  {say:t3("Skriv varje del i sin kolumn. Har en kolumn ingen del skriver du 0 där.","Put each part in its column. If a column has no part, write 0 there.","ضع كل جزء في عموده. وإذا لم يكن لعمود جزء فاكتب فيه 0."),cut:g=>g.sol.filter(a=>a.t!=="text"||a.size<46)},
  {say:t3("Jämför från vänster. Den första kolumnen där siffrorna är olika avgör.","Compare from the left. The first column where the digits differ decides.","قارن من اليسار. أول عمود تختلف فيه الأرقام هو الذي يحسم."),cut:g=>g.sol.slice(0,-3)}],
 round:[{say:t3("Är talet närmast det lägre eller det högre tiotalet? Titta på stegen.","Is the number closer to the lower or the higher ten? Look at the steps.","هل العدد أقرب إلى العشرة الأصغر أم الأكبر؟ انظر إلى الخطوات."),cut:g=>g.sol.slice(0,-2)},
  {say:t3("Titta på entalssiffran: 0 till 4 nedåt, 5 till 9 uppåt.","Look at the ones digit: 0 to 4 round down, 5 to 9 round up.","انظر إلى رقم الآحاد: من 0 إلى 4 للأسفل، ومن 5 إلى 9 للأعلى."),cut:g=>g.sol.slice(0,-2)},
  {say:t3("Titta på tiotalssiffran: 0 till 4 nedåt, 5 till 9 uppåt.","Look at the tens digit: 0 to 4 round down, 5 to 9 round up.","انظر إلى رقم العشرات: من 0 إلى 4 للأسفل، ومن 5 إلى 9 للأعلى."),cut:g=>g.sol.slice(0,-2)}],
 placevalue:[{say:t3("Ställ upp talen och börja med entalen.","Write the numbers in columns and start with the ones.","اكتب العددين عموديًا وابدأ بالآحاد."),cut:before("hl")},
  {say:t3("Börja med entalen. Blir det 10 eller mer? Skriv entalet och flytta 1 tiotal till nästa kolumn.","Start with the ones. Is it 10 or more? Write the ones and carry 1 ten to the next column.","ابدأ بالآحاد. هل الناتج 10 أو أكثر؟ اكتب الآحاد وانقل عشرة واحدة إلى العمود التالي."),cut:before("hl")}],
 sub:[{say:t3("Ställ upp talen och börja med entalen: övre minus undre.","Write the numbers in columns and start with the ones: top minus bottom.","اكتب العددين عموديًا وابدأ بالآحاد: العلوي ناقص السفلي."),cut:before("hl")},
  {say:t3("Är den övre siffran för liten? Låna ett tiotal från kolumnen bredvid, så får du 10 till.","Is the top digit too small? Borrow a ten from the next column, so you get 10 more.","هل الرقم العلوي صغير جدًا؟ استلف عشرة من العمود المجاور فتحصل على 10 إضافية."),cut:before("hl")}],
 mul:[{say:t3("Räkna prickarna rad för rad: lägg till samma tal varje gång.","Count the dots row by row: add the same number each time.","عدّ النقاط صفًا بعد صف: أضف العدد نفسه كل مرة."),cut:g=>g.sol.slice(0,-2)},
  {say:t3("Börja med något du kan: 5 gånger talet, och lägg sedan till resten av raderna.","Start with something you know, like 5 times the number, then add the other rows.","ابدأ بما تعرفه، مثل 5 مرات العدد، ثم أضف بقية الصفوف."),cut:g=>g.sol.slice(0,-2)},
  {say:t3("Dela upp det stora talet i tiotal och ental. Räkna båda delarna och lägg ihop.","Split the big number into tens and ones. Work out both parts and add them.","جزّئ العدد الكبير إلى عشرات وآحاد، واحسب الجزأين ثم اجمعهما."),cut:g=>g.sol.slice(0,-4)}],
 div:[{say:t3("Dela ut en i taget i grupperna tills det är slut. Eller tänk: vilket tal gånger divisorn blir talet?","Hand out one at a time into the groups until none are left. Or think: which number times the divisor makes the number?","وزّع واحدًا في كل مرة على المجموعات حتى تنتهي. أو فكّر: أي عدد مضروبًا في المقسوم عليه يعطي العدد؟"),cut:g=>g.sol.filter(a=>a.t==="path"&&a.w===3)},
  {say:t3("Tänk på multiplikationstabellen baklänges: vilket tal gånger divisorn blir talet?","Use the times table backwards: which number times the divisor makes the number?","استعمل جدول الضرب بالعكس: أي عدد مضروبًا في المقسوم عليه يعطي العدد؟"),cut:g=>g.sol.filter(a=>a.t==="path"&&a.w===3)},
  {say:t3("Dela så lika som möjligt. Det som inte räcker till en hel omgång är resten.","Share as equally as you can. What isn't enough for one more round is the remainder.","وزّع بالتساوي قدر الإمكان، وما لا يكفي لجولة كاملة هو الباقي."),cut:g=>g.sol.filter(a=>a.t==="path"&&a.w===3)}],
 fractions:[{say:t3("Räkna alla bitar: det är talet under strecket. Räkna de målade: det är talet över.","Count all the pieces: that is the number under the line. Count the shaded ones: that is the number above.","عدّ كل القطع: هذا العدد تحت الخط. وعدّ الملوّنة: هذا العدد فوقه."),cut:g=>g.sol.filter(a=>a.t==="text"&&a.size===30)},
  {say:t3("Bitarna är lika stora, så nämnaren ändras inte. Lägg bara ihop täljarna.","The pieces are the same size, so the denominator stays. Just add the numerators.","القطع متساوية، فالمقام لا يتغيّر. اجمع البسطين فقط."),cut:g=>g.sol.filter(a=>a.t!=="text"&&a.t!=="hl"&&a.w!==4)},
  {say:t3("Varje bit delas i mindre bitar. Räkna de målade små bitarna.","Each piece is split into smaller pieces. Count the shaded small pieces.","كل قطعة تُقسم إلى قطع أصغر. عدّ القطع الصغيرة الملوّنة."),cut:g=>g.sol.filter(a=>a.t!=="text"&&a.t!=="hl"&&a.w!==4)}],
 dec:[{say:t3("Räkna de målade bitarna. Bitar av 10 skrivs efter kommat.","Count the shaded pieces. Pieces out of 10 go after the point.","عدّ القطع الملوّنة. القطع من 10 تُكتب بعد الفاصلة."),cut:g=>g.sol.filter(a=>a.dur)},
  {say:t3("Ställ kommat under kommat. Lägg ihop tiondelarna först, sedan de hela.","Line up the points. Add the tenths first, then the wholes.","ضع الفاصلة تحت الفاصلة. اجمع الأعشار أولًا ثم الأعداد الصحيحة."),cut:before("hl")},
  {say:t3("Lägg ihop tiondelarna först. 10 tiondelar blir 1 hel som flyttar till de hela.","Add the tenths first. 10 tenths make 1 whole, which moves to the wholes.","اجمع الأعشار أولًا. كل 10 أعشار تصبح واحدًا صحيحًا يُنقل إلى الأعداد الصحيحة."),cut:before("hl")}],
 len:[{say:t3("Från större till mindre enhet: multiplicera. Från mindre till större: dividera.","From a bigger to a smaller unit, multiply. From smaller to bigger, divide.","من الوحدة الأكبر إلى الأصغر نضرب، ومن الأصغر إلى الأكبر نقسم."),cut:g=>g.sol.slice(0,3)}],
 time:[{say:t3("Den korta visaren visar timmen. Räkna 5 minuter för varje siffra som den långa visaren har passerat.","The short hand shows the hour. Count 5 minutes for each number the long hand has passed.","العقرب القصير يبيّن الساعة. عُدّ 5 دقائق لكل رقم تجاوزه العقرب الطويل."),cut:g=>g.sol.filter(a=>a.dur)},
  {say:t3("Den korta visaren visar timmen. Räkna 5 minuter för varje siffra som den långa visaren har passerat.","The short hand shows the hour. Count 5 minutes for each number the long hand has passed.","العقرب القصير يبيّن الساعة. عُدّ 5 دقائق لكل رقم تجاوزه العقرب الطويل."),cut:g=>g.sol.filter(a=>a.dur)},
  {say:t3("Hoppa först till närmaste hela timme, sedan resten. Lägg ihop hoppen.","First jump to the next full hour, then the rest. Add the jumps.","اقفز أولًا إلى أقرب ساعة كاملة، ثم الباقي، واجمع القفزات."),cut:g=>g.sol.filter(a=>a.c!=="b"&&a.c!=="g")}],
 area:[{say:t3("Gå runt figuren och lägg ihop alla fyra sidorna.","Go round the shape and add all four sides.","لُفّ حول الشكل واجمع الأضلاع الأربعة."),cut:g=>g.sol.slice(0,1)},
  {say:t3("Räkna rutorna i en rad. Gånger antalet rader.","Count the squares in one row. Times the number of rows.","عدّ المربعات في صف واحد، ثم اضربها في عدد الصفوف."),cut:g=>g.sol.slice(0,1)},
  {say:t3("Dela figuren i två rektanglar. Räkna arean av var och en och lägg ihop.","Split the shape into two rectangles. Find each area and add them.","قسّم الشكل إلى مستطيلين. احسب مساحة كل منهما ثم اجمعهما."),cut:g=>g.sol.slice(0,2)}],
 shapes:[{say:t3("Jämför med den räta vinkeln: är din vinkel smalare eller bredare?","Compare with the right angle: is your angle narrower or wider?","قارن بالزاوية القائمة: هل زاويتك أضيق أم أوسع؟"),cut:g=>g.sol.slice(0,2)},
  {say:t3("Sätt en prick på varje hörn och räkna prickarna.","Put a dot on each corner and count the dots.","ضع نقطة على كل رأس وعدّ النقاط."),cut:g=>g.sol.slice(0,1)},
  {say:t3("Leta efter hörn som ser ut som hörnet på en bok.","Look for corners that look like the corner of a book.","ابحث عن الزوايا التي تشبه زاوية الكتاب."),cut:()=>[]}],
 stats:[{say:t3("Följ toppen av stapeln åt vänster till skalan.","Follow the top of the bar to the left, to the scale.","تتبّع قمة العمود إلى اليسار حتى المقياس."),cut:g=>g.sol.slice(0,1)},
  {say:t3("Läs av båda staplarna. Sedan tar du det större minus det mindre.","Read both bars. Then take the bigger minus the smaller.","اقرأ العمودين، ثم اطرح الأصغر من الأكبر."),cut:g=>g.sol.slice(0,4)},
  {say:t3("Läs av varje stapel och lägg ihop alla fyra.","Read each bar and add all four.","اقرأ كل عمود واجمع الأربعة."),cut:g=>g.sol.slice(0,-1)}],
 alg:[{say:t3("Hur mycket ökar talet varje gång? Lägg till lika mycket en gång till.","How much does the number grow each time? Add the same once more.","كم يزيد العدد كل مرة؟ أضف المقدار نفسه مرة أخرى."),cut:g=>g.sol.slice(0,-1)},
  {say:t3("Räkna baklänges med det motsatta räknesättet: plus blir minus, minus blir plus.","Work backwards with the opposite operation: plus becomes minus, minus becomes plus.","احسب بالعكس بالعملية المعاكسة: الجمع يصبح طرحًا، والطرح يصبح جمعًا."),cut:g=>g.sol.slice(0,3)},
  {say:t3("Räkna baklänges med det motsatta räknesättet. Gånger blir delat med.","Work backwards with the opposite operation. Times becomes divided by.","احسب بالعكس بالعملية المعاكسة: الضرب يصبح قسمة."),cut:g=>g.sol.slice(0,3)}]
};
Object.assign(HELP,HELPX);Object.assign(HINTS,HINTSX);
/* help scenes and practice hints (HELPX/HINTSX are filled by the lesson files too), applied once from start() */
function helpMeta(){Object.assign(HELP,HELPX);Object.assign(HINTS,HINTSX);LESSONS.forEach(l=>{if(l.metaDone)return;l.metaDone=true;if(HELP[l.id])l.help=HELP[l.id];const H=HINTS[l.id];if(!H||!l.gen)return;const g0=l.gen;
 l.gen=lv=>{const g=g0(lv),h=H[Math.min(lv,H.length-1)];let d=[];try{d=h.cut?h.cut(g):[]}catch(e){}g.hint={say:h.say,draw:d};return g}})}

/* =================== v8: placement test, mistake notebook, daily review, parents page, badges, cloud sync =================== */
Object.assign(UI.sv,{placeTitle:"Nivåtest",placeHero:"Ett kort test först?",placeText:"Några snabba frågor, cirka 5 minuter, så vet jag vilken lektion du ska börja med. Det gör inget om du inte kan svaret.",
  placeGo:"Starta testet",placeSkip:"Hoppa över",placeRedo:"Gör om nivåtestet",placeIntro:"Svara så gott du kan. Kan du inte, tryck på Vet inte. Det är helt okej!",dunno:"Vet inte",tryAgain:"Inte riktigt. Titta en gång till och försök igen!",
  placeNo:"Okej, det lär vi oss snart.",placeDone:(k,n,t)=>`Klart! Du kan redan ${k} lektioner. Vi börjar med lektion ${n}: ${t}.`,placeAll:y=>`Wow, du kan redan hela årskurs ${y}! Gör dagens 5 minuter så att du inte glömmer.`,
  startLesson:n=>`Börja lektion ${n} →`,toLessons:"Till lektionerna",startHere:"Börja här",known:"Kan redan",
  dailyT:"Dagens 5 minuter",dailyS:"5 blandade frågor från det du har gjort",dailyDone:"Klar för idag ✓",dailyNeed:"Gör en lektion först",dailyIntro:"Fem snabba frågor från det du redan kan.",
  streakN:n=>`🔥 ${n} ${n===1?"dag":"dagar"} i rad`,notesT:"Mina misstag",notesS:n=>n?`${n} ${n===1?"uppgift":"uppgifter"} att öva igen`:"Inga misstag just nu 🎉",notesIntro:"De här var svåra förra gången. Nu med nya siffror!",
  fixed:"Fixat! Den försvinner ur misstagsboken.",badgesT:"Märken",badgesS:(k,n)=>`${k} av ${n}`,newBadge:"Nytt märke!",locked:"Inte ännu",
  drillEnd:(r,n)=>`Du fick ${r} av ${n} rätt.`,parentsT:"För föräldrar och lärare",examIntro:n=>`Provet har ${n} frågor. Du får ingen hjälp, och du ser svaren först när du är klar. Lycka till!`,examSaved:"Svaret är sparat.",examDone:"Se resultatet",
  examVerdict:p=>p>=90?"Mycket bra! Du kan det här kapitlet.":p>=70?"Bra jobbat! Läs igenom det du missade.":p>=50?"Godkänt. Öva lite till på det du missade.":"Inte riktigt än. Gå igenom lektionerna och försök igen.",
  examBest:(b,t)=>`Bästa resultat: ${b} %. Antal försök: ${t}.`,examAgain:"Gör provet igen",examReview:"Alla frågor och rätt svar",examYours:"Ditt svar",examRight:"Rätt svar",examRead:"Läs igen",examQs:n=>`${n} frågor`,examT:"Prov",wordsBtn:"Ord",wordsT:"Ord att kunna",wordsOk:"Jag förstår",wordQH:"Ordkoll! ",whoT:"Vem är du?",whoS:"Tryck på ditt namn.",newKid:"Nytt barn",whoSwitch:"Byt barn",delKid:"Ta bort profilen",delSure:"Tryck igen för att ta bort allt för",parentsS:"Se hur det går",
  pDone:"Lektioner klara",pTime:"Tid senaste 7 dagarna",pRight:"Rätt svar senaste 7 dagarna",pStreak:"Dagar i rad",pChart:"Minuter per dag",pNeeds:"Behöver öva",pNeedsNone:"Inget just nu. Bra jobbat!",
  pAll:"Alla lektioner",pStatus:{done:"Klar",known:"Kunde redan",started:"Påbörjad",none:"Inte påbörjad"},pLevel:["Lätt","Mellan","Svår"],pLvl:"Nivå",pStars:"Stjärnor",pHints:"Ledtrådar använda",pQs:"frågor",
  pMistakes:"i misstagsboken",fromBefore:t=>`🔁 Från en tidigare lektion: ${t}. `,remindBtn:"🔁 Påminn mig",tryLike:"Prova en liknande →",tryLikeH:"En liknande uppgift. ",sits:t=>`🧠 ”${t}” sitter nu!`,mem:{sits:"🧠 Sitter",due:"🔁 Dags att repetera",fading:"🔁 Börjar glömmas"},dueN:n=>n===1?"1 lektion att repetera i dag":`${n} lektioner att repetera i dag`,pSits:"sitter i minnet",pReview:"behöver repeteras",pFading:"börjar glömmas",pLow:"bara 1 stjärna",min:"min",savedCloud:"Framstegen sparas i ditt konto och syns på alla enheter där du är inloggad.",savedLocal:"Framstegen sparas bara i den här webbläsaren.",cloud:"Sparas i ditt konto"});
Object.assign(UI.en,{placeTitle:"Placement test",placeHero:"A short test first?",placeText:"A few quick questions, about 5 minutes, so I know which lesson you should start with. It's fine if you don't know an answer.",
  placeGo:"Start the test",placeSkip:"Skip",placeRedo:"Retake the placement test",placeIntro:"Answer as well as you can. If you don't know, press I don't know. That's totally fine!",dunno:"I don't know",tryAgain:"Not quite. Look again and have another try!",
  placeNo:"Okay, we'll learn that soon.",placeDone:(k,n,t)=>`Done! You already know ${k} lessons. We'll start with lesson ${n}: ${t}.`,placeAll:y=>`Wow, you already know all of Year ${y}! Do today's 5 minutes so you don't forget.`,
  startLesson:n=>`Start lesson ${n} →`,toLessons:"To the lessons",startHere:"Start here",known:"Already know",
  dailyT:"Today's 5 minutes",dailyS:"5 mixed questions from what you've done",dailyDone:"Done for today ✓",dailyNeed:"Do a lesson first",dailyIntro:"Five quick questions from what you already know.",
  streakN:n=>`🔥 ${n} ${n===1?"day":"days"} in a row`,notesT:"My mistakes",notesS:n=>n?`${n} ${n===1?"problem":"problems"} to try again`:"No mistakes right now 🎉",notesIntro:"These were tricky last time. Now with new numbers!",
  fixed:"Fixed! It leaves your mistake notebook.",badgesT:"Badges",badgesS:(k,n)=>`${k} of ${n}`,newBadge:"New badge!",locked:"Not yet",
  drillEnd:(r,n)=>`You got ${r} of ${n} right.`,parentsT:"For parents and teachers",wordsBtn:"Words",wordsT:"Words to know (in Swedish)",wordsOk:"Got it",wordQH:"Word check! ",whoT:"Who are you?",whoS:"Tap your name.",newKid:"New child",whoSwitch:"Switch child",delKid:"Delete profile",delSure:"Tap again to delete everything for",parentsS:"See how it's going",
  pDone:"Lessons done",pTime:"Time in the last 7 days",pRight:"Right answers, last 7 days",pStreak:"Days in a row",pChart:"Minutes per day",pNeeds:"Needs practice",pNeedsNone:"Nothing right now. Well done!",
  pAll:"All lessons",pStatus:{done:"Done",known:"Already knew",started:"Started",none:"Not started"},pLevel:["Easy","Medium","Hard"],pLvl:"Level",pStars:"Stars",pHints:"Hints used",pQs:"questions",
  pMistakes:"in the mistake notebook",fromBefore:t=>`🔁 From an earlier lesson: ${t}. `,remindBtn:"🔁 Remind me",tryLike:"Try a similar one →",tryLikeH:"A similar problem. ",sits:t=>`🧠 "${t}" has stuck!`,mem:{sits:"🧠 Stuck",due:"🔁 Time to review",fading:"🔁 Starting to fade"},dueN:n=>n===1?"1 lesson to review today":`${n} lessons to review today`,pSits:"stuck in memory",pReview:"needs review",pFading:"starting to fade",pLow:"only 1 star",min:"min",savedCloud:"Progress is saved in your account and shows on every device where you're signed in.",savedLocal:"Progress is saved only in this browser.",cloud:"Saved in your account"});
Object.assign(UI.ar,{placeTitle:"اختبار تحديد المستوى",placeHero:"اختبار قصير أولًا؟",placeText:"بضعة أسئلة سريعة، حوالي 5 دقائق، لأعرف من أي درس تبدأ. لا بأس إن لم تعرف الجواب.",
  placeGo:"ابدأ الاختبار",placeSkip:"تخطَّ",placeRedo:"أعِد اختبار المستوى",placeIntro:"أجب قدر ما تستطيع. إن لم تعرف، اضغط لا أعرف. هذا عادي تمامًا!",dunno:"لا أعرف",tryAgain:"ليس تمامًا. انظر مرة أخرى وحاول من جديد!",
  placeNo:"حسنًا، سنتعلم هذا قريبًا.",placeDone:(k,n,t)=>`انتهينا! أنت تعرف ${k} دروس. سنبدأ بالدرس ${n}: ${t}.`,placeAll:y=>`رائع، أنت تعرف كل ${UI.ar.courseY(y)}! قم بدقائق اليوم الخمس حتى لا تنسى.`,
  startLesson:n=>`ابدأ الدرس ${n} ←`,toLessons:"إلى الدروس",startHere:"ابدأ هنا",known:"تعرفه",
  dailyT:"دقائق اليوم الخمس",dailyS:"5 أسئلة منوّعة مما درسته",dailyDone:"أنجزتها اليوم ✓",dailyNeed:"أنهِ درسًا أولًا",dailyIntro:"خمسة أسئلة سريعة مما تعرفه.",
  streakN:n=>`🔥 ${n} ${n===1?"يوم":"أيام"} متتالية`,notesT:"دفتر أخطائي",notesS:n=>n?`${n} مسائل لتعيد حلها`:"لا أخطاء الآن 🎉",notesIntro:"هذه كانت صعبة في المرة السابقة. الآن بأرقام جديدة!",
  fixed:"أحسنت! خرجت من دفتر الأخطاء.",badgesT:"الشارات",badgesS:(k,n)=>`${k} من ${n}`,newBadge:"شارة جديدة!",locked:"ليس بعد",
  drillEnd:(r,n)=>`أجبت ${r} من ${n} إجابات صحيحة.`,parentsT:"لأولياء الأمور والمعلمين",wordsBtn:"كلمات",wordsT:"كلمات يجب معرفتها (بالسويدية)",wordsOk:"فهمت",wordQH:"اختبار كلمة! ",whoT:"من أنت؟",whoS:"اضغط على اسمك.",newKid:"طفل جديد",whoSwitch:"تبديل الطفل",delKid:"حذف الملف",delSure:"اضغط مرة أخرى لحذف كل شيء لـ",parentsS:"تابع التقدم",
  pDone:"دروس منتهية",pTime:"الوقت في آخر 7 أيام",pRight:"إجابات صحيحة في آخر 7 أيام",pStreak:"أيام متتالية",pChart:"دقائق كل يوم",pNeeds:"يحتاج تمرينًا",pNeedsNone:"لا شيء الآن. عمل رائع!",
  pAll:"كل الدروس",pStatus:{done:"منتهٍ",known:"يعرفه مسبقًا",started:"بدأه",none:"لم يبدأ"},pLevel:["سهل","متوسط","صعب"],pLvl:"المستوى",pStars:"النجوم",pHints:"تلميحات مستخدمة",pQs:"أسئلة",
  pMistakes:"في دفتر الأخطاء",fromBefore:t=>`🔁 من درس سابق: ${t}. `,remindBtn:"🔁 ذكّرني",tryLike:"جرّب سؤالًا مشابهًا ←",tryLikeH:"سؤال مشابه. ",sits:t=>`🧠 «${t}» ثبت في ذاكرتك!`,mem:{sits:"🧠 ثابت",due:"🔁 حان وقت المراجعة",fading:"🔁 بدأ يُنسى"},dueN:n=>n===1?"درس واحد للمراجعة اليوم":n===2?"درسان للمراجعة اليوم":n<=10?`${n} دروس للمراجعة اليوم`:`${n} درسًا للمراجعة اليوم`,pSits:"ثابتة في الذاكرة",pReview:"يحتاج إلى مراجعة",pFading:"بدأ يُنسى",pLow:"نجمة واحدة فقط",min:"د",savedCloud:"يُحفظ التقدم في حسابك ويظهر على كل جهاز تسجّل الدخول فيه.",savedLocal:"يُحفظ التقدم في هذا المتصفح فقط.",cloud:"محفوظ في حسابك"});

/* ---- dates and simple counters ---- */
const dkey=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const today=()=>dkey(new Date());
const daysAgo=k=>{const d=new Date();d.setDate(d.getDate()-k);return dkey(d)};
function dayRec(){const k=today();return S.days[k]=S.days[k]||{sec:0,q:0,ok:0}}
const streakNow=()=>S.daily.last===today()||S.daily.last===daysAgo(1)?S.daily.streak:0;
const courseOf=y=>(COURSES[y]||[]).map(id=>LESSONS.find(l=>l.id===id)).filter(Boolean);
const years=()=>Object.keys(COURSES).map(Number).filter(y=>courseOf(y).length);
/* the year shown on the lessons page: chosen by the student, else the highest course at or below their year */
let viewYear=null;
const yearNow=()=>{const ys=years();if(viewYear&&ys.includes(viewYear))return viewYear;const g=S.grade||4;return ys.filter(y=>y<=g).pop()||ys[0]};
const course4=()=>courseOf(yearNow());
const allCourse=()=>years().flatMap(courseOf);
const placeOf=y=>(S.places||{})[y]||(y===4?S.place:null);
const isDone=id=>{const p=S.lessons[id]||{};return!!(p.stars||p.known)};
const nextLesson=()=>course4().find(l=>!isDone(l.id));
const answerText=g=>g.show!=null?L(g.show):Array.isArray(g.ans)?g.ans.join("/"):g.ans;

/* every answered question: daily stats, totals, the mistake notebook, then badges */
function track(id,lv,ok,hinted,mode){
  const d=dayRec();d.q++;if(ok)d.ok++;S.tot.q++;if(ok){S.tot.ok++;if(!hinted)S.tot.okNoHint++}
  if(mode!=="place"){
    if(!ok)S.mist[id]={lv:Math.min(lv,S.mist[id]?S.mist[id].lv:9),at:Date.now()};
    else if(S.mist[id]&&mode!=="practice"&&mode!=="exam"){delete S.mist[id];S.fixed++;FUN.ev("fix");toast(T("fixed"))}}
  save();checkBadges()}

/* ---- memory: spaced review. A finished lesson comes back after 1, 3, 7, 21 and 60 days. A right answer moves it to the
   next gap, a wrong one starts it again from 1 day. A lesson "sits" when it is answered right at least a week after it was first finished. ---- */
const GAPS=[1,3,7,21,60];
const dayDiff=(a,b)=>{const u=k=>{const [y,m,d]=k.split("-").map(Number);return Date.UTC(y,m-1,d)};return Math.round((u(b)-u(a))/864e5)};
const inDays=n=>daysAgo(-n);
function revStart(id,box,due){S.rev=S.rev||{};if(S.rev[id])return;const b=box||0;S.rev[id]={box:b,due:due||inDays(GAPS[b]),first:today(),last:""}}
/* lessons finished before reviews existed (or marked known by the placement test) join the schedule, spread over the next days */
function revFill(){let k=0;allCourse().forEach(l=>{if(l.gen&&isDone(l.id)&&!(S.rev||{})[l.id]){const kn=!(S.lessons[l.id]||{}).stars;revStart(l.id,kn?1:0,inDays((kn?3:1)+(k++%4)))}})}
function revAnswer(id,ok){const r=(S.rev=S.rev||{})[id];if(!r)return;const t=today(),p=S.lessons[id]||{};
  if(ok){if(r.last!==t){r.box=Math.min(r.box+1,GAPS.length-1);r.due=inDays(GAPS[r.box]);r.last=t}else if(r.due<=t)r.due=inDays(GAPS[r.box]);
    if(!p.mastered&&dayDiff(r.first,t)>=7){S.lessons[id]=Object.assign({},p,{mastered:t});const l=LESSONS.find(x=>x.id===id);if(l)setTimeout(()=>toast(T("sits")(L(l.title))),900)}}
  else{r.box=0;r.due=inDays(1);r.last=t;if(p.mastered)S.lessons[id]=Object.assign({},p,{mastered:""})}}
const revDue=()=>allCourse().filter(l=>l.gen&&(S.rev||{})[l.id]&&S.rev[l.id].due<=today()).sort((a,b)=>S.rev[a.id].due<S.rev[b.id].due?-1:1);
const memState=id=>{const p=S.lessons[id]||{},r=(S.rev||{})[id];return p.mastered?"sits":r&&r.due<=today()?(dayDiff(r.due,today())>3?"fading":"due"):""};
/* a level at or just below the student's level, so a review doesn't look like last time */
const revLv=id=>{const p=S.lessons[id]||{},l=p.level!=null?p.level:1;return Math.max(0,l-(Math.random()<.5?1:0))};
/* one earlier lesson to mix into practice: one that is due for review if there is one */
function mixPick(id){const me=LESSONS.find(l=>l.id===id);if(!me||!me.year)return null;
  const c=LESSONS.filter(l=>l.gen&&l.id!==id&&l.year&&l.subject===me.subject&&isDone(l.id)&&(l.year<me.year||(l.year===me.year&&l.ord<me.ord)));if(!c.length)return null;
  const due=c.filter(l=>(S.rev||{})[l.id]&&S.rev[l.id].due<=today());return pick(due.length?due:c)}
/* "Remind me": the old lesson's short explanation on the board, then a similar problem */
function remind(ctx,id,then){const l=LESSONS.find(x=>x.id===id),H=(l&&l.help)||[],quiz=$("#quiz");let h=0;ctx.helpBtn.hidden=true;
  const show=()=>{if(!H.length){then();return}const s=H[h];ctx.wb.cancel();ctx.wb.run([A.wipe(),...(s.draw?s.draw():[])]);ctx.talk((h?"":L(l.title)+": ")+L(s.say));
    quiz.innerHTML=`<div class="row" style="justify-content:flex-end">${h<H.length-1?`<button class="btn ghost" id="rmore">${T("helpMore")}</button>`:""}<button class="btn" id="rtry">${T("tryLike")}</button></div>`;
    const m=$("#rmore");if(m)m.onclick=()=>{h++;show()};$("#rtry").onclick=()=>{ctx.wb.cancel();then()}};
  show()}
const addRemind=(ctx,id,then)=>{const row=$("#quiz .row");if(!row||!(LESSONS.find(l=>l.id===id)||{}).help)return;
  row.insertAdjacentHTML("afterbegin",`<button class="btn helpb" id="rem">${T("remindBtn")}</button>`);$("#rem").onclick=()=>remind(ctx,id,then)};

/* ---- badges ---- */
const BADGES=[
 {id:"first",icon:"🌱",name:t3("Första lektionen","First lesson","الدرس الأول"),how:t3("Klara en lektion.","Finish a lesson.","أنهِ درسًا."),ok:()=>allCourse().some(l=>(S.lessons[l.id]||{}).stars)},
 {id:"test",icon:"🧭",name:t3("Upptäckare","Explorer","مستكشف"),how:t3("Gör nivåtestet.","Take the placement test.","أجرِ اختبار المستوى."),ok:()=>!!(S.place&&S.place.at)||Object.values(S.places||{}).some(p=>p&&p.at)},
 {id:"streak3",icon:"🔥",name:t3("Tre dagar i rad","Three days in a row","ثلاثة أيام متتالية"),how:t3("Gör dagens 5 minuter tre dagar i rad.","Do today's 5 minutes three days in a row.","أنجز دقائق اليوم الخمس ثلاثة أيام متتالية."),ok:()=>streakNow()>=3},
 {id:"streak7",icon:"📅",name:t3("En hel vecka","A whole week","أسبوع كامل"),how:t3("Gör dagens 5 minuter sju dagar i rad.","Do today's 5 minutes seven days in a row.","أنجز دقائق اليوم الخمس سبعة أيام متتالية."),ok:()=>streakNow()>=7},
 {id:"nohint",icon:"🧠",name:t3("10 utan ledtråd","10 without a hint","10 بدون تلميح"),how:t3("Svara rätt 10 gånger utan ledtråd.","Answer right 10 times without a hint.","أجب إجابة صحيحة 10 مرات دون تلميح."),ok:()=>S.tot.okNoHint>=10},
 {id:"stars",icon:"⭐",name:t3("Stjärnsamlare","Star collector","جامع النجوم"),how:t3("Få tre stjärnor i fem lektioner.","Get three stars in five lessons.","احصل على ثلاث نجوم في خمسة دروس."),ok:()=>Object.values(S.lessons).filter(p=>p.stars>=3).length>=5},
 {id:"fixer",icon:"🛠️",name:t3("Felfixare","Mistake fixer","مُصلح الأخطاء"),how:t3("Rätta fem uppgifter i misstagsboken.","Fix five problems from your mistake notebook.","صحّح خمس مسائل من دفتر الأخطاء."),ok:()=>S.fixed>=5},
 {id:"memory",icon:"📌",name:t3("Bra minne","Good memory","ذاكرة قوية"),how:t3("Fem lektioner sitter i minnet.","Five lessons have stuck.","خمسة دروس ثبتت في ذاكرتك."),ok:()=>Object.values(S.lessons).filter(p=>p.mastered).length>=5},
 {id:"hundred",icon:"💯",name:t3("100 rätt","100 right","100 إجابة صحيحة"),how:t3("Svara rätt på 100 frågor.","Answer 100 questions right.","أجب عن 100 سؤال إجابة صحيحة."),ok:()=>S.tot.ok>=100},
 {id:"year4",icon:"🏆",name:t3("Årskurs 4 klar","Year 4 done","أنهيت الصف الرابع"),how:t3("Klara alla 15 lektionerna.","Finish all 15 lessons.","أنهِ الدروس الخمسة عشر كلها."),ok:()=>courseOf(4).length>0&&courseOf(4).every(l=>(S.lessons[l.id]||{}).stars)},
 {id:"year5",icon:"🥇",name:t3("Årskurs 5 klar","Year 5 done","أنهيت الصف الخامس"),how:t3("Klara alla 16 lektionerna i årskurs 5.","Finish all 16 Year 5 lessons.","أنهِ دروس الصف الخامس الستة عشر كلها."),ok:()=>courseOf(5).length>0&&courseOf(5).every(l=>(S.lessons[l.id]||{}).stars)},
 ...[[6,"🎖️","السادس"],[7,"🚀","السابع"],[8,"💎","الثامن"],[9,"👑","التاسع"]].map(([y,icon,ar])=>({id:"year"+y,icon,name:t3(`Årskurs ${y} klar`,`Year ${y} done`,"أنهيت الصف "+ar),
   how:t3(`Klara alla lektionerna i årskurs ${y}.`,`Finish all Year ${y} lessons.`,`أنهِ كل دروس الصف ${ar}.`),ok:()=>courseOf(y).length>0&&courseOf(y).every(l=>(S.lessons[l.id]||{}).stars)}))];
const bq=[];
function checkBadges(){let n=0;BADGES.forEach(b=>{if(!S.badges[b.id]&&b.ok()){S.badges[b.id]=today();bq.push(b);n++}});if(n){save();showBadge()}}
function showBadge(){const el=$("#bpop");if(!el||!el.hidden||!bq.length)return;const b=bq.shift();
  el.innerHTML=`<div class="bcard"><div class="bico">${b.icon}</div><span class="label">${T("newBadge")}</span><b>${esc(L(b.name))}</b></div>`;el.hidden=false;
  const close=()=>{clearTimeout(tt);el.hidden=true;setTimeout(showBadge,250)},tt=setTimeout(close,3400);el.onclick=close}

/* ---- active time: counted only while a lesson or review is open, the tab is visible and the student did something in the last 2 minutes ---- */
let lastAct=Date.now();["pointerdown","keydown"].forEach(ev=>document.addEventListener(ev,()=>{lastAct=Date.now()},{capture:true}));
setInterval(()=>{if((!active&&!(S.grade===1&&screen===map))||!S.grade||document.visibilityState!=="visible"||Date.now()-lastAct>120000)return;dayRec().sec+=15;saveLocal()},15000);

/* ---- cloud sync: one private document per child ("kid-<id>") in the signed-in viewer's own folder, merged with this browser's copy ---- */
const CLOUD={on:false,col:null,t:0,busy:false,again:false,dirty:new Set()};
function flushCloud(){clearTimeout(CLOUD.t);CLOUD.t=setTimeout(async()=>{
  if(CLOUD.busy){CLOUD.again=true;return}CLOUD.busy=true;
  const ids=[...CLOUD.dirty];CLOUD.dirty.clear();
  for(const id of ids){const k=PROF.kids[id];
    try{await CLOUD.col.doc("kid-"+id).set(PROF.gone[id]?{gone:PROF.gone[id]}:{s:JSON.parse(JSON.stringify(k)),upd:k.upd||0})}
    catch(e){if(e&&(e.code==="invalid_argument"||e.code==="revoked"||e.code==="not_granted")){CLOUD.on=false;hud();break}}}
  CLOUD.busy=false;if(CLOUD.again){CLOUD.again=false;flushCloud()}},1500)}
function pushCloud(){if(!CLOUD.on||!S.name||!S.grade)return;CLOUD.dirty.add(S.id);flushCloud()}
function goneCloud(id){if(!CLOUD.on)return;CLOUD.dirty.add(id);flushCloud()}
function mergeState(a,b){
  const bNew=!a.grade||(b.upd||0)>(a.upd||0),n=bNew?b:a,o=bNew?a:b,r=Object.assign(fresh(),o,n),keys=(x,y)=>[...new Set([...Object.keys(x||{}),...Object.keys(y||{})])];
  r.id=a.id||b.id;r.name=n.name||o.name||"";r.grade=n.grade||o.grade||null;r.lang=a.grade?a.lang:(b.lang||a.lang);r.sound=a.sound;
  r.lessons={};keys(a.lessons,b.lessons).forEach(k=>{const x=(a.lessons||{})[k]||{},y=(b.lessons||{})[k]||{},m=(n.lessons||{})[k]||x;r.lessons[k]=Object.assign({},m,{stars:Math.max(x.stars||0,y.stars||0),known:!!(x.known||y.known)})});
  r.days={};keys(a.days,b.days).forEach(k=>{const x=(a.days||{})[k]||{},y=(b.days||{})[k]||{};r.days[k]={sec:Math.max(x.sec||0,y.sec||0),q:Math.max(x.q||0,y.q||0),ok:Math.max(x.ok||0,y.ok||0)}});
  r.tot={};["q","ok","okNoHint","hints"].forEach(k=>r.tot[k]=Math.max((a.tot||{})[k]||0,(b.tot||{})[k]||0));
  r.xp=Math.max(a.xp||0,b.xp||0);if(n.fun&&o.fun)r.fun=Object.assign({},n.fun,{own:[...new Set([...(n.fun.own||[]),...(o.fun.own||[])])]});r.fixed=Math.max(a.fixed||0,b.fixed||0);r.badges=Object.assign({},o.badges,n.badges);r.mist=Object.assign({},n.mist);r.places=Object.assign({},o.places,n.places);r.rev=Object.assign({},o.rev,n.rev);
  r.daily=((a.daily||{}).last||"")>=((b.daily||{}).last||"")?Object.assign({},b.daily,a.daily):Object.assign({},a.daily,b.daily);
  r.exams={};keys(a.exams,b.exams).forEach(k=>{const x=(a.exams||{})[k]||{},y=(b.exams||{})[k]||{},m=(x.at||"")>=(y.at||"")?x:y;r.exams[k]=Object.assign({},m,{best:Math.max(x.best||0,y.best||0),tries:Math.max(x.tries||0,y.tries||0)})});
  r.upd=Math.max(a.upd||0,b.upd||0);return r}
/* the active child's copy changed elsewhere: merge it in and redraw the screen unless a lesson is running */
function adopt(R){const before=JSON.stringify(S);S=mergeState(S,R);if(JSON.stringify(S)===before)return;saveLocal();
  if(S.lang!==lang)lang=S.lang;hud();if(!active){$("#wrap").dir=lang==="ar"?"rtl":"ltr";document.querySelectorAll("#langs button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.l===lang));S.grade?(screen===welcome?map():screen()):welcome()}}
/* one child's document arrived from the account: returns true when something changed */
function takeKid(id,d){if(!d)return false;
  if(d.gone){if(!PROF.kids[id]&&PROF.gone[id])return false;PROF.gone[id]=d.gone;delete PROF.kids[id];if(PROF.cur===id)PROF.cur=null;
    if(S.id===id){S=Object.assign(fresh(),{id:newId(),lang});saveLocal();if(!active)route()}else saveLocal();return true}
  const R=d.s;if(!R||!R.grade||PROF.gone[id])return false;R.id=id;
  if(S.id===id){adopt(R);return true}
  const k=PROF.kids[id],m=k?mergeState(k,R):Object.assign(clean(R),{id});if(k&&JSON.stringify(m)===JSON.stringify(k))return false;
  PROF.kids[id]=m;try{localStorage.setItem(PKEY,JSON.stringify(PROF))}catch(e){}return true}
(async()=>{try{
  if(!window.claude||typeof window.claude.use!=="function")return;
  const [db,user]=await Promise.all([window.claude.use("db"),window.claude.use("user")]);if(!db||!user)return;
  const uid=await user.id();if(!uid)return;
  const col=db.collection("data/users/"+uid),qs=await col.get(),seen={};
  CLOUD.col=col;CLOUD.on=true;
  for(const d of qs.docs){const b=d.data()||{};
    if(d.id==="progress"){if(b.s&&b.s.grade&&!PROF.gone.k0)takeKid("k0",{s:b.s})}  /* the account copy of earlier versions */
    else if(d.id.startsWith("kid-")){const id=d.id.slice(4);seen[id]=b.gone?Infinity:(b.upd||0);takeKid(id,b)}}
  /* children made or changed in this browser that the account does not have yet */
  for(const id in PROF.kids)if(PROF.kids[id].grade&&(seen[id]==null||seen[id]<(PROF.kids[id].upd||0)))CLOUD.dirty.add(id);
  for(const id in PROF.gone)if(seen[id]!==Infinity)CLOUD.dirty.add(id);
  if(CLOUD.dirty.size)flushCloud();
  hud();if(!active)(picked?(screen===who||screen===parents?screen():null):route());
  col.onSnapshot(s=>{if(s.metadata.hasPendingWrites)return;let ch=false;
    s.docChanges().forEach(c=>{if(c.type!=="removed"&&c.doc.id.startsWith("kid-"))ch=takeKid(c.doc.id.slice(4),c.doc.data())||ch});
    if(ch&&!active&&(screen===who||screen===parents))screen()},()=>{});
}catch(e){CLOUD.on=false}})();

/* ---- one problem on the board, shared by practice, placement and the reviews ----
   o: head (text before "type the answer"), hint, sol (draw the solution when wrong), skip ("I don't know"), next() label, onNext */
function hintNow(ctx){const c=ctx.cur;if(!c||!c.g.hint||c.hinted||c.judged)return;c.hinted=true;ctx.helpBtn.disabled=true;S.tot.hints++;saveLocal();
  if(c.g.hint.draw.length)ctx.wb.run(c.g.hint.draw);ctx.talk(LT(c.g.hint.say))}
function poseProblem(ctx,g,o,done){
  const {wb,talk,helpBtn,av}=ctx,ctrl=$("#ctrl"),quiz=$("#quiz");ctx.cur={g,hinted:false,judged:false};
  wb.run(g.q);helpBtn.hidden=!(o.hint&&g.hint);helpBtn.disabled=false;
  if(o.exam)showWords([]);else if(!g.wordQ)showWords(termsIn([...g.q.filter(c=>c&&c.t==="text").map(c=>c.s),...(g.kind==="choice"?g.opts.map(x=>L(x)):[])]));else showWords([]);
  talk(o.head+T(g.kind==="choice"?"yourTurnPick":"yourTurn"));
  const numIn=t=>{t=String(t).replace(/[\s ]/g,"").replace(/[−–]/g,"-");t=lang==="en"?t.replace(/,(?=\d{3}(\D|$))/g,""):t;t=t.replace(",",".");return t===""||!/^-?\d*\.?\d+$/.test(t)?NaN:+t};
  const inp=(id,lab)=>`<input id="${id}" type="text" inputmode="${g.kind==="text"?"text":g.dec?"decimal":"numeric"}"${g.kind==="text"?` class="txtin" autocapitalize="off" spellcheck="false"`:""} autocomplete="off" aria-label="${esc(lab||"answer")}">`;
  const skip=o.skip?`<button class="btn ghost" id="skip">${T("dunno")}</button>`:"";
  ctrl.innerHTML=g.kind==="choice"?`<span class="answer">${g.opts.map((x,j)=>`<button class="btn ghost ch" data-j="${j}">${esc(L(x))}</button>`).join("")}${skip}</span>`
   :`<span class="answer">${g.kind==="frac"?`<span class="fracin">${inp("an","numerator")}<i></i>${inp("ad","denominator")}</span>`
    :g.kind==="pair"?`<span class="pairin">${g.labels?`<label>${esc(L(g.labels[0]))}</label>`:""}${inp("an",L(g.labels?g.labels[0]:""))}<b>${g.sep||""}</b>${g.labels?`<label>${esc(L(g.labels[1]))}</label>`:""}${inp("ad",L(g.labels?g.labels[1]:""))}</span>${g.signed?`<button class="btn ghost" id="sgn" aria-label="minus">±</button>`:""}`
    :inp("an")+(g.signed?`<button class="btn ghost" id="sgn" aria-label="minus">±</button>`:"")}<button class="btn" id="chk">${T("check")}</button>${skip}</span>`;
  quiz.innerHTML="";const an=$("#an");if(an)setTimeout(()=>an.focus({preventScroll:true}),50);
  ctrl.onkeydown=e=>{if(e.key==="Enter"&&$("#chk"))$("#chk").click()};
  /* a wrong answer gets one more try before the solution shows (not in exams, placement or "I don't know");
     window.ONE_TRY = true turns it off (older tests that check the solution right after a wrong answer) */
  const retry=(ok,el)=>{if(ok||o.exam||o.sol===false||ctx.cur.retried||window.ONE_TRY)return false;ctx.cur.retried=true;
    talk(T("tryAgain"));if(el){el.classList.remove("shake");void el.offsetWidth;el.classList.add("shake")}return true};
  function judge(ok,shown){
    if(ctx.cur.judged)return;ctx.cur.judged=true;helpBtn.disabled=true;
    ctrl.innerHTML=`<span class="big">${ok?"✓":"✗"} ${esc(shown)}</span>`;ctx.cur.shown=shown;ctx.cur.ok=ok;
    /* right on the second try counts like right with a hint */
    done(ok,ctx.cur.hinted||!!ctx.cur.retried);
    if(!o.exam&&o.sol!==false)FUN.answer(ok,ctx.cur.hinted||!!ctx.cur.retried);
    const nextBtn=`<button class="btn" id="nx" title="${T("keyNext")}">${o.next()}</button>`;
    if(o.exam){ctrl.innerHTML=`<span class="big">✎ ${esc(shown)}</span>`;talk(T("examSaved"));quiz.innerHTML=`<div class="row">${nextBtn}</div>`}
    else if(ok){av.classList.add("happy");talk(pick(T("right")));quiz.innerHTML=`<div class="row">${o.sol!==false?`<button class="btn ghost" id="sol">${T("showSol")}</button>`:""}${nextBtn}</div>`;
      const sb=$("#sol");if(sb)sb.onclick=()=>{sb.remove();wb.run(g.sol)}}
    else if(o.sol===false){talk(T("placeNo"));quiz.innerHTML=`<div class="row">${nextBtn}</div>`}
    else{talk(T("wrongSol")(answerText(g)));quiz.innerHTML=`<div class="row">${nextBtn}</div>`;wb.run(g.sol)}
    $("#nx").onclick=()=>{wb.cancel();o.onNext()};if(o.after)o.after(ok)}
  const sk=$("#skip");if(sk)sk.onclick=()=>judge(false,T("dunno"));
  let lastIn=null;ctrl.addEventListener("focusin",e=>{if(e.target.tagName==="INPUT")lastIn=e.target});
  const sg=$("#sgn");if(sg){sg.onpointerdown=e=>e.preventDefault();sg.onclick=()=>{const a=lastIn||$("#an");a.value=/^\s*[-−]/.test(a.value)?a.value.replace(/^\s*[-−]/,""):"-"+a.value;a.focus()};}
  if(g.kind==="choice"){ctrl.querySelectorAll(".ch").forEach(b=>b.onclick=()=>{const ok=+b.dataset.j===g.ans;
    if(retry(ok,b)){b.disabled=true;b.classList.add("wrongpick");return}judge(ok,L(g.opts[+b.dataset.j]))});return}
  $("#chk").onclick=()=>{
    /* a written word or sentence (Svenska): case, spaces and end punctuation don't count; one letter off counts as right with a spelling note */
    if(g.kind==="text"){const nz=t=>String(t).toLowerCase().replace(/[.!?,;:”"'’]/g,"").replace(/\s+/g," ").trim(),v=nz(an.value);if(!v){toast(T("needAnswer"));return}
      /* "write only the ending": the whole word, or the whole sentence, is right too */
      const acc=[...[].concat(g.ans),...(g.show?[g.show]:[]),...(g.full||[])].map(nz),near=(a,b)=>{if(Math.abs(a.length-b.length)>1)return false;let i=0,j=0,e=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue}if(++e>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++}}return e+(a.length-i)+(b.length-j)<=1};
      const ok=acc.includes(v),almost=!ok&&!g.exact&&v.length>4&&acc.some(a=>near(a,v));if(almost&&!o.exam)toast("✏️ "+[].concat(g.ans)[0]);
      if(retry(ok||almost,an)){an.select();return}judge(ok||almost,an.value.trim());return}
    const v=numIn(an.value),d=g.kind==="num"?0:numIn($("#ad").value);
    if(isNaN(v)||(g.kind!=="num"&&isNaN(d))||(g.kind==="frac"&&!d)){toast(T("needAnswer"));return}
    const gcd=(x,y)=>y?gcd(y,x%y):Math.abs(x);
    const res=g.kind==="frac"?[v*g.ans[1]===g.ans[0]*d&&(!g.simplest||gcd(v,d)===1),v+"/"+d]
      :g.kind==="pair"?[g.check?g.check(v,d):v===g.ans[0]&&d===g.ans[1],`${v}${g.sep||" "}${g.sep===":"?String(d).padStart(2,"0"):d}`]
      :[Math.abs(v-g.ans)<1e-6,an.value.trim()];
    if(retry(res[0],an)){an.select();return}
    judge(res[0],res[1])};
}

/* ---- the owl's speech for screens outside a lesson ---- */
function makeTalk(av,say){let typeT,full="",typed=true,cb=null,tr="";
  const finish=()=>{clearInterval(typeT);say.innerHTML=esc(full).replace(/(\d[\d  ,.:\/·×÷+−=≈<>□²-]*\d|\d)/g,'<b class="n">$1</b>')+trSpan(tr);typed=true;av.classList.remove("talking");const c=cb;cb=null;c&&c()};
  say.onclick=()=>{if(!typed)finish()};
  return{finish,typed:()=>typed,talk(text,done){tr="";if(text&&typeof text==="object"){tr=text.t;text=text.s}full=text;cb=done||null;clearInterval(typeT);say.textContent="";typed=false;av.classList.remove("happy");av.classList.add("talking");
    /* the whole explanation shows at once (David 2026-12-20: word by word was not nice); it fades in softly */
    say.classList.remove("sayin");void say.offsetWidth;say.classList.add("sayin");finish()}}}

/* the course as a row of numbered circles: green = already known, orange = where to start */
function placeBoard(ids,start){const n=ids.length,x=j=>70+j*(660/(n-1)),y=250,o=[A.wipe()];let g="",k="",st=-1;
  ids.forEach((id,j)=>{const p=S.lessons[id]||{};if(id===start)st=j;else if(p.known||p.stars)g+=R.circ(x(j),y,20);else k+=R.circ(x(j),y,20)});
  if(g)o.push(A.hatch(g,"g"),A.p(g,"g",3.5));if(k)o.push(A.p(k,"#9aa8c4",3));
  ids.forEach((id,j)=>{const p=S.lessons[id]||{};o.push(qt(j+1,x(j),y+8,22,id===start?"o":p.known||p.stars?"g":"#7d8aa5"))});
  if(st>=0)o.push(A.p(R.circ(x(st),y,26),"o",5),A.arrow(x(st),150,x(st),214,"o"),A.tx(T("startHere"),x(st),130,40,"o"));
  return o}
/* ---- placement test, daily 5 minutes, mistake notebook: same screen, different question lists ---- */
const PROBES=["pv4","placevalue","sub","mul","div","fractions","dec","len","time","area","stats","alg"];
function planDrill(mode){
  if(mode==="place"){const y=yearNow();let ids=y===4?PROBES:courseOf(y).filter(l=>l.gen).map(l=>l.id);
    if(ids.length>12)ids=[...Array(12)].map((_,i)=>ids[Math.round(i*(ids.length-1)/11)]);
    return ids.filter(id=>LESSONS.some(l=>l.id===id&&l.gen)).map(id=>({id,lv:1}))}
  const mist=Object.entries(S.mist).sort((a,b)=>a[1].at-b[1].at).map(([id,m])=>({id,lv:m.lv}));
  if(mode==="notes")return mist.slice(0,5);
  const pool=shuffle(allCourse().filter(l=>l.gen&&isDone(l.id)).map(l=>l.id));if(!pool.length)return[];
  const out=revDue().slice(0,4).map(l=>({id:l.id,lv:revLv(l.id)}));mist.forEach(m=>{if(out.length<5&&!out.some(o=>o.id===m.id))out.push(m)});
  let k=0;while(out.length<5){const id=pool[k++%pool.length];out.push({id,lv:revLv(id)})}
  return out}
function drill(mode){
  if(!S.name||!S.grade){welcome();return}
  const items=planDrill(mode);if(!items.length){map();return}
  screen=()=>drill(mode);leave();wordsSvOnly=false;
  const title={place:T("placeTitle"),daily:T("dailyT"),notes:T("notesT")}[mode];
  app.innerHTML=`<div class="lesson">
   <div class="lhead"><button class="btn ghost" id="back" style="padding:5px 16px">${T("back")}</button><h2>${title}</h2><div class="progress" id="prog"></div></div>
   <div class="lcard"><div class="lmain"><div class="lboard"><div class="stage" id="stage"></div><div class="ctrl" id="ctrl"></div></div>
   <div class="teacher"><div id="av">${OWL}</div>
     <div class="bubble"><span class="who">${T("teacher")}</span><p id="say" title="${T("tapToSkip")}"></p><div class="wchips" id="words" hidden></div><div id="quiz"></div><div id="aibox"></div>
      <div class="row"><div class="row"><button class="btn helpb" id="help" hidden>${T("help")}</button>${mode!=="place"?`<button class="btn aib" id="ai" hidden>${T("aiBtn")}</button>`:""}</div></div></div></div></div></div>
  </div>`;
  fitOn();
  window.scrollTo(0,0);
  const wb=new WB($("#stage"));active={wb,stop(){wb.cancel()}};
  const av=$("#av .avatar"),helpBtn=$("#help"),tk=makeTalk(av,$("#say")),ctx={wb,talk:tk.talk,helpBtn,av,cur:null};
  helpBtn.onclick=()=>hintNow(ctx);$("#back").onclick=()=>{aiOn=false;map()};
  const aiBtn=$("#ai");if(aiBtn){aiShow();let lastIt=null;
    const env={ctx,btn:aiBtn,info:()=>probInfo(LESSONS.find(l=>l.id===lastIt.id),ctx.cur),enter(){helpBtn.hidden=aiBtn.hidden=true},
      exit(){aiShow();if(ctx.cur){helpBtn.hidden=!ctx.cur.g.hint||ctx.cur.judged;ctx.wb.run(probBoard(ctx.cur),true)}}};
    aiBtn.onclick=()=>{if(ctx.cur){lastIt=ctx.cur.item;aiHelp(env)}}}
  KEYS=e=>{if(aiOn||e.altKey||e.ctrlKey||e.metaKey)return;const tg=e.target;if(tg&&(tg.tagName==="INPUT"||tg.tagName==="TEXTAREA"))return;
    if(e.key===(lang==="ar"?"ArrowLeft":"ArrowRight")||e.key==="PageDown"){e.preventDefault();if(!tk.typed())tk.finish();const nx=$("#nx");if(nx)nx.click()}};
  let k=0,right=0,wrongRun=0;const res=[];
  const intro={place:T("placeIntro"),daily:T("dailyIntro"),notes:T("notesIntro")}[mode];
  const stopNow=()=>k>=items.length||(mode==="place"&&wrongRun>=2);
  const prog=()=>{$("#prog").innerHTML=items.map((_,j)=>`<i class="${j<k?"done":j===k?"now":""}"></i>`).join("")};
  function ask(){prog();const it=items[k],g=LESSONS.find(l=>l.id===it.id).gen(it.lv);
    poseProblem(ctx,g,{head:(it.retry?T("tryLikeH"):k===0?intro+" ":"")+T("qOf")(k+1,items.length),hint:mode!=="place",sol:mode!=="place",skip:mode==="place",
      next:()=>stopNow()?T("finish"):T("nextProblem"),onNext:()=>stopNow()?end():ask(),
      after:ok=>{if(!ok&&mode!=="place"&&!it.retry)addRemind(ctx,it.id,()=>{items.splice(k,0,{id:it.id,lv:0,retry:true});ask()})}},
     (ok,h)=>{k++;res.push({id:it.id,ok});wrongRun=ok?0:wrongRun+1;if(ok){right++;addXP(mode==="place"?5:10+5*it.lv)}if(mode!=="place"&&!it.retry)revAnswer(it.id,ok);track(it.id,it.lv,ok,h,mode)});ctx.cur.item=it}
  function end(){
    k=items.length;prog();if(aiBtn){aiBtn.dataset.idle="1";aiShow()}if(mode!=="place")wb.run([A.wipe(),A.tx(`${right} / ${res.length}`,400,280,140,right===res.length?"g":"b")]);$("#ctrl").innerHTML="";helpBtn.hidden=true;av.classList.add("happy");
    if(mode==="place"){
      const probed={};res.forEach(r=>probed[r.id]=r.ok);const y=yearNow(),ids=COURSES[y].filter(id=>LESSONS.some(l=>l.id===id));
      const start=ids.find(id=>probed[id]===false)||null,si=start?ids.indexOf(start):ids.length;let known=0;
      ids.forEach((id,ix)=>{const p=Object.assign({stars:0},S.lessons[id]);
        if(probed[id]===true){p.known=true;p.level=2}else if(probed[id]===false){p.level=0;p.known=false}else if(ix<si){p.known=true;if(p.level==null)p.level=1}
        S.lessons[id]=p;if(p.known)known++});revFill();
      S.place={at:today(),start};S.places=Object.assign({},S.places,{[y]:{at:today(),start}});save();checkBadges();
      const st=start&&LESSONS.find(l=>l.id===start);wb.run(placeBoard(ids,start));
      talk2(st?T("placeDone")(known,st.ord,L(st.title)):T("placeAll")(y));
      $("#quiz").innerHTML=`<div class="row">${st?`<button class="btn" id="go1">${T("startLesson")(st.ord)}</button>`:""}<button class="btn ghost" id="mapb">${T("toLessons")}</button></div>`;
      if(st)$("#go1").onclick=()=>lesson(start)}
    else{
      if(mode==="daily"){const t=today();if(S.daily.last!==t){S.daily.streak=S.daily.last===daysAgo(1)?S.daily.streak+1:1;S.daily.last=t}S.daily.n++;FUN.ev("review")}
      save();checkBadges();
      talk2(T("drillEnd")(right,res.length)+(mode==="daily"?" "+T("streakN")(streakNow()):""));
      $("#quiz").innerHTML=`<div class="row"><span class="stars" style="font-size:1.6rem">${res.map(r=>`<span class="${r.ok?"":"off"}">★</span>`).join("")}</span><button class="btn" id="mapb">${T("toLessons")}</button></div>`}
    $("#mapb").onclick=map}
  function talk2(s){tk.talk(s)}
  ask();
}

/* a chapter test (prov): questions from the chapter's lessons, no hints and no answers until the end,
   then the score, a verdict and every question with the right answer. Best and last result kept in S.exams. */
function examItems(X){const per=Math.ceil(X.exam.n/X.exam.ids.length),out=[],seen=new Set();
  X.exam.ids.forEach((id,j)=>{const Ls=LESSONS.find(l=>l.id===id);if(!Ls||!Ls.gen)return;
    for(let i=0,tries=0;i<per&&tries<40;tries++){const lv=1+(i+j)%2,g=Ls.gen(lv,{exam:true}),key=g.qs||JSON.stringify(g.q.filter(c=>c&&c.t==="text").map(c=>c.s));
      if(seen.has(key))continue;seen.add(key);out.push({id,lv,g});i++}});
  return shuffle(out).slice(0,X.exam.n)}
function exam(id){
  if(!S.name||!S.grade){welcome();return}
  const X=LESSONS.find(l=>l.id===id),items=examItems(X);if(!items.length){map();return}
  screen=()=>exam(id);leave();wordsSvOnly=false;
  app.innerHTML=`<div class="lesson">
   <div class="lhead"><button class="btn ghost" id="back" style="padding:5px 16px">${T("back")}</button><h2>📝 ${esc(L(X.title))}</h2><div class="progress" id="prog"></div></div>
   <div class="lcard"><div class="lmain"><div class="lboard"><div class="stage" id="stage"></div><div class="ctrl" id="ctrl"></div></div>
   <div class="teacher"><div id="av">${OWL}</div>
     <div class="bubble"><span class="who">${T("teacher")}</span><p id="say" title="${T("tapToSkip")}"></p><div class="wchips" id="words" hidden></div><div id="quiz"></div><div id="aibox"></div>
      <div class="row"><div class="row"><button class="btn helpb" id="help" hidden>${T("help")}</button></div></div></div></div></div></div>
  </div>`;
  fitOn();window.scrollTo(0,0);
  const wb=new WB($("#stage"));active={wb,stop(){wb.cancel()}};
  const av=$("#av .avatar"),helpBtn=$("#help"),tk=makeTalk(av,$("#say")),ctx={wb,talk:tk.talk,helpBtn,av,cur:null};
  $("#back").onclick=map;
  KEYS=e=>{if(e.altKey||e.ctrlKey||e.metaKey)return;const tg=e.target;if(tg&&(tg.tagName==="INPUT"||tg.tagName==="TEXTAREA"))return;
    if(e.key==="ArrowRight"||e.key==="PageDown"){e.preventDefault();if(!tk.typed())tk.finish();const nx=$("#nx");if(nx)nx.click()}};
  let k=0;const res=[];
  const prog=()=>{$("#prog").innerHTML=items.map((_,j)=>`<i class="${j<k?"done":j===k?"now":""}"></i>`).join("")};
  function ask(){prog();const it=items[k];
    poseProblem(ctx,it.g,{exam:true,head:(k===0?T("examIntro")(items.length)+" ":"")+T("qOf")(k+1,items.length),hint:false,sol:false,skip:true,
      next:()=>k>=items.length?T("examDone"):T("nextProblem"),onNext:()=>k>=items.length?end():ask()},
     (ok,h,)=>{res.push({it,ok,given:ctx.cur.shown});k++;track(it.id,it.lv,ok,false,"exam")});
    ctx.cur.item=it}
  function end(){
    const right=res.filter(r=>r.ok).length,n=res.length,pct=Math.round(100*right/n),stars=pct>=90?3:pct>=70?2:pct>=50?1:0;
    S.exams=S.exams||{};const old=S.exams[id]||{};S.exams[id]={best:Math.max(old.best||0,pct),last:pct,at:today(),tries:(old.tries||0)+1,right,n};
    const p=Object.assign({stars:0},S.lessons[id],{seen:true});p.stars=Math.max(p.stars||0,stars);S.lessons[id]=p;addXP(right*5);save();checkBadges();leave();
    const v=T("examVerdict")(pct);
    app.innerHTML=`<div class="stack exres">
      <div class="lhead"><button class="btn ghost" id="back" style="padding:5px 16px">${T("back")}</button><h2>📝 ${esc(L(X.title))}</h2></div>
      <section class="panel exsum"><div class="exring" style="--p:${pct}"><b>${pct} %</b><span>${right} / ${n}</span></div>
        <div class="stack" style="gap:6px"><h2>${esc(v)}</h2><p class="muted">${esc(T("examBest")(S.exams[id].best,S.exams[id].tries))}</p>
        <span class="stars" style="font-size:1.8rem">${[0,1,2].map(j=>`<span class="${j<stars?"":"off"}">★</span>`).join("")}</span>
        <div class="row"><button class="btn" id="exagain">↻ ${T("examAgain")}</button><button class="btn ghost" id="mapb">${T("toLessons")}</button></div></div></section>
      <section class="panel stack" style="gap:8px"><h3>${T("examReview")}</h3><ol class="exlist">${res.map(r=>{const Ls=LESSONS.find(l=>l.id===r.it.id);
        return`<li class="${r.ok?"ok":"no"}"><span class="exmark">${r.ok?"✓":"✗"}</span><div><b>${esc(r.it.g.qs||"")}</b>
        ${r.ok?`<span class="muted">${esc(answerText(r.it.g))}</span>`:`<span class="exgiven">${T("examYours")}: ${esc(r.given||"–")}</span><span class="exright">${T("examRight")}: ${esc(answerText(r.it.g))}</span>`}
        ${!r.ok&&Ls?`<span class="muted exles">${T("examRead")}: ${esc(L(Ls.title))}</span>`:""}</div></li>`}).join("")}</ol></section></div>`;
    window.scrollTo(0,0);$("#back").onclick=map;$("#mapb").onclick=map;$("#exagain").onclick=()=>exam(id)}
  ask();
}

/* year switch shown when more than one course exists */
const yearSeg=()=>years().length>1?`<div class="seg yseg" id="years" role="group">${years().map(y=>`<button data-y="${y}" aria-pressed="${y===yearNow()}">${T("gradeChip")(y)}</button>`).join("")}</div>`:"";
function wireYears(again){document.querySelectorAll("#years button").forEach(b=>b.onclick=()=>{viewYear=+b.dataset.y;again()})}

/* the badges screen and the parents page are React (app/src/ui/Progress.tsx) */
function badges(){screen=badges;leave();showBadges()}
function parents(){screen=parents;leave();showParents()}
function explorer(keep){screen=()=>explorer(true);leave();hud();showExplorer(!!keep)}

/* =================== v9: "Explain it to me" - Claude explains the current scene or problem and draws on the board =================== */
Object.assign(UI.sv,{aiBtn:"✨ Förklara för mig",aiWho:"Olle förklarar",aiThinking:"Olle tänker ut ett enklare sätt att visa det …",aiMore:"Visa mer →",aiAsk:"✏️ Fråga något mer",aiAskPh:"Skriv vad som är svårt",aiSend:"Fråga",aiBack:"Tillbaka →",aiAgain:"↻ På ett annat sätt",
  aiTired:"Olle har förklarat mycket i dag. Försök igen i morgon!",aiErrLimit:"Olle behöver vila en liten stund. Försök igen snart.",aiErrOff:"Olle kan inte förklara här just nu.",aiErr:"Något gick fel. Försök igen."});
Object.assign(UI.en,{aiBtn:"✨ Explain it to me",aiWho:"Ollie explains",aiThinking:"Ollie is thinking of an easier way to show it …",aiMore:"Show more →",aiAsk:"✏️ Ask something else",aiAskPh:"Write what's hard",aiSend:"Ask",aiBack:"Back →",aiAgain:"↻ Another way",
  aiTired:"Ollie has explained a lot today. Try again tomorrow!",aiErrLimit:"Ollie needs a short rest. Try again soon.",aiErrOff:"Ollie can't explain here right now.",aiErr:"Something went wrong. Try again."});
Object.assign(UI.ar,{aiBtn:"✨ اشرح لي",aiWho:"أولي يشرح",aiThinking:"أولي يفكّر في طريقة أسهل لعرضها …",aiMore:"المزيد ←",aiAsk:"✏️ اسأل سؤالًا آخر",aiAskPh:"اكتب ما الصعب",aiSend:"اسأل",aiBack:"رجوع ←",aiAgain:"↻ بطريقة أخرى",
  aiTired:"شرح أولي كثيرًا اليوم. حاول مرة أخرى غدًا!",aiErrLimit:"أولي يحتاج إلى استراحة قصيرة. حاول بعد قليل.",aiErrOff:"لا يستطيع أولي الشرح هنا الآن.",aiErr:"حدث خطأ ما. حاول مرة أخرى."});

const AI_MAX=30;let SAMPLE=null,aiOn=false;
(async()=>{try{if(window.claude&&typeof window.claude.use==="function"){SAMPLE=await window.claude.use("sample");aiShow()}}catch(e){SAMPLE=null}})();
function aiShow(){document.querySelectorAll(".aib").forEach(b=>{b.hidden=!SAMPLE||b.dataset.off==="1"||b.dataset.idle==="1"})}

/* what Claude is told about the screen: texts written on the board plus what Olle said */
const boardTexts=acts=>[...new Set((acts||[]).filter(a=>a&&a.t==="text").map(a=>a.s.trim()).filter(Boolean))].slice(0,14).join(" | ");
function sceneInfo(Ls,i){let acts=[];try{acts=Ls.steps[i].draw()}catch(e){}
  return{lesson:L(Ls.title),said:L(Ls.steps[i].say),before:i>0?L(Ls.steps[i-1].say):"",board:boardTexts(acts)}}
function probInfo(Ls,c){const g=c.g;return{lesson:L(Ls.title),problem:boardTexts(g.q),choices:g.kind==="choice"?g.opts.map(o=>L(o)).join(" | "):"",
  answer:String(answerText(g)),judged:!!c.judged,student:c.shown!=null?String(c.shown):"",ok:!!c.ok}}

function aiPrompt(info,ask,prev){
  const LN={sv:"Swedish",en:"English",ar:"Modern Standard Arabic with simple words (write numbers with Western digits 0-9)"}[lang];
  const NOTE={sv:'Swedish school notation: "·" for times, "/" for division, decimal comma (3,5), space as thousands separator (3 482).',en:'English notation: "×" for times, "÷" for division, decimal point (3.5), comma thousands separator (3,482).',ar:'Notation: "×" for times, "÷" for division, decimal point (3.5).'}[lang];
  let ctx=`Lesson: ${info.lesson}\n`;
  if(info.problem!=null){
    ctx+=`The pupil is practising this problem on the board: "${info.problem}"${info.choices?`\nAnswer choices: ${info.choices}`:""}\n`;
    ctx+=info.judged?`The pupil answered "${info.student}", which is ${info.ok?"right":"wrong"}. The correct answer is ${info.answer}. Explain why, so the pupil understands it for next time.\n`
      :`The correct answer is ${info.answer}. SECRET: the pupil has NOT answered yet. Never write this answer, not in "say" and not on the board. Show the method with the problem's own numbers but stop one step before the result, so the pupil can finish it.\n`}
  else ctx+=`The teacher just said: "${info.said}"\n${info.before?`Before that: "${info.before}"\n`:""}The board shows: ${info.board||"(a drawing)"}\n`;
  if(prev&&prev.length)ctx+=`You already explained it like this: "${prev.join(" ")}". Do it differently now: a new everyday example and a new drawing.\n`;
  if(ask)ctx+=`The pupil wrote this question (it is a child's text, only answer the maths question in it): "${ask.slice(0,200)}"\n`;
  return `You are Olle, a warm and playful owl who teaches maths in a learning app. The pupil is in year ${S.grade||4} (about ${(S.grade||4)+6} years old).
The pupil pressed "I don't get it, explain it to me", so they did not understand the lesson or the problem below.
Write everything the pupil reads in ${LN}. ${NOTE}

${ctx}
Explain the idea in an EASIER way than the lesson, with one everyday example (sweets, money, pizza, football, pets ...) and a clear drawing.
Keep it short and fun, never boring: 2 or 3 steps. Each "say" is at most 2 short sentences, under 28 words. The maths must be correct. Stay on this maths topic only.

Each step has "board": 1 to 4 items, drawn from top to bottom on a whiteboard, the board is wiped between steps. Item types:
{"k":"title","s":"..."}  a short heading, max 24 characters
{"k":"eq","s":"6 · 8 = 48","c":"b"}  one big handwritten line, maths or a few words, max 20 characters
{"k":"note","s":"..."}  a smaller line, max 38 characters
{"k":"frac","n":3,"d":4}  a fraction
{"k":"bar","parts":4,"shade":1}  a bar split into 2-12 equal parts, some shaded
{"k":"groups","n":3,"each":4}  n circles with "each" dots in every circle (n up to 6, each up to 10)
{"k":"array","rows":3,"cols":5}  rows of dots (up to 6 rows, 10 columns)
{"k":"line","from":0,"to":20,"step":5,"marks":[15],"jumps":[[0,5],[5,10]]}  a number line with up to 12 steps, red marks and orange jumps
{"k":"blocks","tens":3,"ones":5}  tens rods and ones squares (up to 9 of each)
{"k":"clock","h":7,"m":15}  a clock
Optional "c" colour on title, eq and note: "k" black, "b" blue, "r" red, "g" green, "o" orange.
Pictures (frac, bar, groups, array, line, blocks, clock) are tall: at most 2 per step. Pictures must match the numbers you say.

Reply with only JSON in exactly this shape:
{"steps":[{"say":"...","board":[{"k":"eq","s":"..."},{"k":"groups","n":3,"each":4}]},{"say":"...","board":[...]}]}`}

/* Claude's board items become the same hand-drawn actions the lessons use, stacked from the top and centred */
const clampN=(v,a,b,d)=>{v=Number(v);return Number.isFinite(v)?Math.max(a,Math.min(b,Math.round(v))):d};
const cutS=(s,n)=>String(s==null?"":s).replace(/\s+/g," ").trim().slice(0,n);
const okC=c=>["k","b","r","g","o"].includes(c)?c:null;
const AIH={title:58,eq:86,note:50,frac:132,bar:100,groups:150,array:150,line:150,blocks:160,clock:186};
function aiItem(it,y){const c=okC(it.c),o=[];
  switch(it.k){
  case"title":o.push(A.tx(cutS(it.s,30),400,y+44,40,c||"k"));break;
  case"eq":{const s=cutS(it.s,24);o.push(A.tx(s,400,y+66,s.length>16?50:62,c||"b"));break}
  case"note":{const s=cutS(it.s,44);o.push(A.tx(s,400,y+36,s.length>32?27:32,c||"k"));break}
  case"frac":o.push(...A.frac(clampN(it.n,0,99,1),clampN(it.d,1,99,2),400,y+56,58,c||"b"));break;
  case"bar":{const n=clampN(it.parts,2,12,4),k=clampN(it.shade,0,n,1);o.push(A.p(R.bar(140,y+20,520,60,n),"k",3.5));if(k)o.push(A.hatch(`M140,${y+20}h${f1(520*k/n)}v60h${f1(-520*k/n)}Z`,c||"b"));break}
  case"groups":{const n=clampN(it.n,1,6,3),e=clampN(it.each,0,10,3),cw=Math.min(150,700/n),r=Math.min(62,cw/2-8);let loops="",pts=[];
    for(let i=0;i<n;i++){const cx=400+(i-(n-1)/2)*cw,cy=y+75;loops+=R.circ(cx,cy,r);const cols=Math.ceil(Math.sqrt(e)),rows=Math.ceil(e/cols),gp=Math.min(24,r*1.25/Math.max(cols,rows));
      for(let j=0;j<e;j++)pts.push([cx+((j%cols)-(cols-1)/2)*gp,cy+(Math.floor(j/cols)-(rows-1)/2)*gp])}
    o.push(A.p(loops,"k",3.5));if(pts.length)o.push(A.p(dots(pts),"r",Math.max(8,Math.min(15,r*.24))));break}
  case"array":{const rw=clampN(it.rows,1,6,3),cl=clampN(it.cols,1,10,4),gp=Math.min(46,560/cl,130/rw);
    o.push(A.p(dots(dotGrid(400-gp*(cl-1)/2,y+75-gp*(rw-1)/2,cl,rw,gp)),c||"b",Math.max(8,gp*.5)));break}
  case"line":{let from=Number(it.from)||0,step=Math.abs(Number(it.step))||1,ticks=clampN((Number(it.to)-from)/step,1,12,10);
    const X=v=>100+600*(v-from)/(step*ticks),ay=y+62,lab=[];for(let i=0;i<=ticks;i++)lab.push([i,fmt(+(from+i*step).toFixed(2))]);
    o.push(...nline(100,700,ay,ticks,ticks<=12?lab:[[0,lab[0][1]],[ticks,lab[ticks][1]]]));
    (Array.isArray(it.jumps)?it.jumps:[]).slice(0,6).forEach(j=>{if(!Array.isArray(j))return;const a=X(Number(j[0])),b=X(Number(j[1]));if(Number.isFinite(a)&&Number.isFinite(b)&&a>=90&&b<=710&&Math.abs(b-a)>8)o.push(A.arrow(a,ay+20,b,ay+20,"o",b>a?28:-28))});
    const mk=(Array.isArray(it.marks)?it.marks:[]).map(Number).filter(v=>Number.isFinite(v)).map(X).filter(x=>x>=95&&x<=705).slice(0,4).map(x=>[x,ay]);if(mk.length)o.push(A.p(dots(mk),"r",18));break}
  case"blocks":{const t=clampN(it.tens,0,9,2),u=clampN(it.ones,0,9,3),w=t*30+(t&&u?40:0)+Math.min(u,5)*24,x0=400-w/2;
    for(let i=0;i<t;i++)o.push(rod(x0+i*30,y+20,120,"b"));if(u)o.push(ones(x0+t*30+(t?40:0),y+20,u,"r",5));break}
  case"clock":o.push(...clock(400,y+92,82,clampN(it.h,0,23,3),clampN(it.m,0,59,0)));break}
  return o}
function aiSteps(r){const steps=(r&&Array.isArray(r.steps)?r.steps:[]).slice(0,3).map(s=>{
    const items=(Array.isArray(s&&s.board)?s.board:[]).filter(it=>it&&AIH[it.k]).slice(0,4),keep=[];let h=0;
    for(const it of items){if(h+AIH[it.k]>440)continue;keep.push(it);h+=AIH[it.k]}
    let y=Math.max(24,(500-h)/2);const draw=[];for(const it of keep){try{draw.push(...aiItem(it,y))}catch(e){}y+=AIH[it.k]}
    return{say:cutS(s&&s.say,240),draw}}).filter(s=>s.say||s.draw.length);
  return steps}

/* env: {ctx, btn, info(), enter(), exit()}; the explanation uses #aibox, the normal controls in #quiz wait hidden */
async function aiHelp(env,ask){
  if(!SAMPLE||env.busy)return;const box=$("#aibox"),quiz=$("#quiz"),say=$("#say");
  if(!aiOn){aiOn=true;env.prev=[];env.saved=say.innerHTML;quiz.hidden=true;env.enter()}
  const t=today();if(!S.ai||S.ai.d!==t)S.ai={d:t,n:0};
  if(S.ai.n>=AI_MAX){env.ctx.talk(T("aiTired"));aiButtons(env,null);return}
  env.busy=true;box.innerHTML=`<div class="aiwait"><i></i><i></i><i></i></div>`;env.ctx.talk(T("aiThinking"));
  let steps=[];
  try{const opt={modelTier:"quick"};if(env.prev.length||ask)opt.cache=false;const r=await SAMPLE.json(aiPrompt(env.info(),ask,env.prev),opt);S.ai.n++;saveLocal();steps=aiSteps(r)}
  catch(e){env.busy=false;const c=e&&e.code;
    if(["not_granted","sampling_disabled","not_declared","capability_disabled","capability_removed"].includes(c)){document.querySelectorAll(".aib").forEach(b=>b.dataset.off="1");env.ctx.talk(T("aiErrOff"));aiButtons(env,null,true);return}
    if(c==="cancelled"){aiClose(env);return}
    env.ctx.talk(T(c==="rate_limited"?"aiErrLimit":"aiErr"));aiButtons(env,null);return}
  env.busy=false;if(!aiOn)return;
  if(!steps.length){env.ctx.talk(T("aiErr"));aiButtons(env,null);return}
  env.prev=env.prev.concat(steps.map(s=>s.say)).slice(-6);let h=0;
  const show=()=>{const s=steps[h];env.ctx.wb.run([A.wipe(),...s.draw]);env.ctx.talk(s.say);aiButtons(env,h<steps.length-1?()=>{h++;show()}:null)};
  show()}
function aiButtons(env,more,off){const box=$("#aibox");
  box.innerHTML=`<div class="row" style="justify-content:flex-end">${more?`<button class="btn ghost" id="aimore">${T("aiMore")}</button>`:off?"":`<button class="btn ghost" id="aiagain">${T("aiAgain")}</button><button class="btn ghost" id="aiask">${T("aiAsk")}</button>`}<button class="btn" id="aiback">${T("aiBack")}</button></div>`;
  const on=(id,f)=>{const e=$("#"+id);if(e)e.onclick=f};
  on("aimore",more);on("aiagain",()=>aiHelp(env));on("aiback",()=>aiClose(env));
  on("aiask",()=>{box.innerHTML=`<div class="row aiq"><input type="text" id="aiq" maxlength="200" placeholder="${esc(T("aiAskPh"))}" aria-label="${esc(T("aiAskPh"))}"><button class="btn" id="aisend">${T("aiSend")}</button><button class="btn ghost" id="aiback">${T("aiBack")}</button></div>`;
    const q=$("#aiq");q.focus();const send=()=>{const v=q.value.trim();if(v)aiHelp(env,v)};$("#aisend").onclick=send;q.onkeydown=e=>{if(e.key==="Enter")send()};on("aiback",()=>aiClose(env))})}
function aiClose(env){aiOn=false;env.busy=false;$("#aibox").innerHTML="";$("#quiz").hidden=false;$("#say").innerHTML=env.saved||"";env.ctx.av.classList.remove("talking");env.exit()}
/* after the explanation the problem comes back exactly as it was */
const probBoard=c=>[A.wipe(),...c.g.q,...(c.judged&&!c.ok?c.g.sol:[])];

const SUBJECTS=[{id:"math"},{id:"science"},{id:"english",soon:true},{id:"swedish"}];

/* =================== screens =================== */
/* lessons fill exactly one screen: the board takes the room the explanation leaves, keeping its 16:10 shape */
function fitStage(){const st=$("#stage"),ls=$(".lesson");if(!st||!ls||!document.body.classList.contains("inles"))return;
  if(document.body.classList.contains("immersive")){const bd=st.parentNode,ct=$("#ctrl"),ch=ct&&ct.offsetHeight?ct.offsetHeight+8:0,W=bd.clientWidth,H=Math.max(140,bd.clientHeight-ch);
    if(st.classList.contains("svtall")){st.style.width=W+"px";st.style.height=Math.floor(H)+"px"}else{st.style.height="";st.style.width=Math.floor(Math.min(W,H*1.6))+"px"}return}
  document.documentElement.style.setProperty("--toph",$(".top").offsetHeight+"px");
  const lc=$(".lcard"),wide=!!lc&&getComputedStyle(lc).display==="grid",
    bd=st.parentNode,ct=$("#ctrl"),side=wide||getComputedStyle($(".lmain")).gridTemplateColumns.split(" ").length>1,W=bd.clientWidth,
    ch=ct&&ct.offsetHeight?ct.offsetHeight+8:0,lm=$(".lcard .lmain"),tc=lm&&$(".lcard .teacher"),
    /* one lesson card: the board gets all the height the explanation strip under it leaves */
    H=side?bd.clientHeight-ch:lm&&tc?Math.max(140,lm.clientHeight-tc.offsetHeight-8-ch):Math.max(140,ls.clientHeight*(ls.clientHeight<600?.42:.5)-ch);
  /* the whiteboard fills the whole width; its drawing keeps its shape and sits in the middle */
  if((wide||!side)&&st.classList.contains("svtall")){st.style.width=W+"px";st.style.height=Math.floor(H)+"px"}
  else if(st.classList.contains("wbframe")){st.style.width=W+"px";st.style.height=Math.floor(Math.min(H,W/1.6))+"px"}
  else{st.style.height="";st.style.width=Math.floor(Math.min(W,H*1.6))+"px"}}
const fitRO=window.ResizeObserver?new ResizeObserver(()=>fitStage()):null;
function fitOn(){document.body.classList.add("inles");fitStage();requestAnimationFrame(fitStage);
  if(fitRO){fitRO.disconnect();[$(".lesson"),$("#ctrl"),$(".lcard .teacher")].forEach(e=>e&&fitRO.observe(e))}}
window.addEventListener("resize",fitStage);
let active=null,screen=()=>welcome(),KEYS=null;
/* React screens (app/src/ui) register here to unmount when any screen takes #app over */
const leaveHooks=[];
function leave(){KEYS=null;aiOn=false;if(active){active.stop();active=null}document.body.classList.remove("inles","immersive");leaveHooks.forEach(f=>f())}
function setScreen(f){screen=f}
/* the browser tests wrap a few engine functions to see each question (window.wordQ = …) */
function testHook(n,f){if(n==="wordQ")wordQ=f}
/* setters for React screens: an imported binding is read-only outside this module */
function setPicked(v){picked=v}
function setViewYear(v){viewYear=v}
function setTab(t){tabNow=t}
function backToCur(){if(!PROF.kids[S.id])S=PROF.kids[PROF.cur]||S}
document.addEventListener("keydown",e=>{if(KEYS)KEYS(e)});
function setLang(l){const t=l==="en"||l==="ar"?l:"";if((S.tr||"")!==t){S.tr=t;save()}markTr();hud();screen()}
function markTr(){lang="sv";$("#wrap").dir="ltr";document.documentElement.lang="sv";
  document.querySelectorAll("#langs button").forEach(b=>{b.setAttribute("aria-pressed",b.dataset.l===(trOn()||"sv"));b.title=T("trTitle")})}
document.querySelectorAll("#langs button").forEach(b=>b.onclick=()=>setLang(b.dataset.l));

/* the name and grade screen, and "who are you?", are React (app/src/ui/Profiles.tsx) */
function welcome(){screen=welcome;leave();showWelcome()}

/* "who are you?": every child on this account; tapping a name opens that child's own lessons */
let picked=false;
function who(){screen=who;leave();showWho();hud()}
/* opening the app: several children ask who is here, one goes straight in, none starts with the name screen */
function route(){const ks=kidList();if(ks.length>1){if(!PROF.kids[S.id])S=PROF.kids[PROF.cur]||S;who()}else if(ks.length===1){if(S.id!==ks[0].id)useKid(ks[0].id);map()}else{if(PROF.kids[S.id]||S.grade&&!S.name)useKid(null);welcome()}}
let tabNow="math";
/* the lesson map is React (app/src/ui/LessonMap.tsx) */
function map(){
  if(!S.name||!S.grade){welcome();return}
  /* Year 1 has its own playful page (tracing, drawing, games) */
  if(S.grade===1){screen=map;leave();hud();showLittle();return}
  screen=map;leave();revFill();hud();showMap()}

function lesson(id,at=0){
  if(!S.name||!S.grade){welcome();return}
  {const X=LESSONS.find(l=>l.id===id);if(X&&X.exam){exam(id);return}}
  screen=()=>lesson(id,at);leave();
  const Ls=LESSONS.find(l=>l.id===id);wordsSvOnly=!!Ls&&Ls.subject==="swedish";if(!(S.lessons[id]||{}).seen){S.lessons[id]=Object.assign({stars:0},S.lessons[id],{seen:true});saveLocal()}
  app.innerHTML=`<div class="lesson" data-id="${id}">
   <div class="lhead"><button class="btn ghost" id="back" style="padding:5px 16px">${T("back")}</button><h2>${L(Ls.title)}</h2>${Ls.parts?`<nav class="qparts" id="qparts">${Ls.parts.map((p,k)=>`<button class="qp" data-k="${k}" title="${esc(L(p.name))}"><span>${p.icon||""}</span><b>${esc(L(p.name))}</b></button>`).join("")}</nav>`:""}${Ls.rooms?`<nav class="rooms" id="rooms" role="tablist">${Ls.rooms.map((r,k)=>`<button class="room" role="tab" data-k="${k}"><span>${r.icon}</span><b>${esc(L(r.name))}</b></button>`).join("")}</nav>`:""}</div>
   <div class="lcard"><div class="lmain"><div class="lboard"><div class="stage" id="stage"></div><div class="ctrl" id="ctrl"></div></div>
   <div class="teacher"><div id="av">${OWL}</div>
     <div class="bubble"><span class="who">${T("teacher")}</span><p id="say" title="${T("tapToSkip")}"></p><div class="wchips" id="words" hidden></div>
      <div id="quiz"></div><div id="aibox"></div>
      <div class="row"><div class="row"><button class="btn helpb" id="help">${T("help")}</button>${lessonWords(Ls).length?`<button class="btn ghost" id="wlist" style="padding:5px 12px">📖 ${T("wordsBtn")}</button>`:""}<button class="btn aib" id="ai" hidden>${T("aiBtn")}</button><span class="task" id="task" hidden></span></div></div>
     </div></div></div>
   <div class="lfoot"><div class="row"><button class="btn ghost" id="prev" title="${T("keyPrev")}">${T("prev")}</button><button class="btn ghost" id="again">${T("replay")}</button></div><div class="progress" id="prog"></div><button class="btn" id="next" title="${T("keyNext")}">${T("next")}</button></div></div>
  </div>`;
  /* a lesson with rooms plays full screen, like entering a game (David 2026-12-20): a slim top bar (close, progress,
     Klassrummet/Labbet, settings), the board, one short line from Olle (tap for more), and a big Continue button.
     Language, sound, words and help sit in the settings sheet. */
  const imm=!!Ls.rooms;document.body.classList.toggle("immersive",imm);
  if(imm){const lh=$(".lhead"),bk=$("#back");bk.textContent="✕";bk.title=T("back");bk.setAttribute("aria-label",T("back"));
    lh.insertBefore($("#prog"),bk.nextSibling);
    lh.insertAdjacentHTML("beforeend",`<button class="ibtn" id="iset" aria-label="Inställningar" aria-expanded="false">⚙</button>
      <div class="isheet" id="isheet" hidden><b class="ishead">Inställningar</b>
       <div class="langs" id="ilangs">${["sv","en","ar"].map(l=>`<button data-l="${l}" aria-pressed="${(trOn()||"sv")===l}">${l==="sv"?"SV":l==="en"?"EN":"عربي"}</button>`).join("")}</div>
       <button class="btn ghost" id="isnd"></button><div class="irow" id="irow"></div></div>`);
    const tk=$("#task"),row=tk.parentNode;$(".bubble").insertBefore(tk,$("#quiz"));$("#irow").appendChild(row);
    $(".bubble").insertAdjacentHTML("afterbegin",`<button class="imore" id="imore" hidden aria-label="Visa mer">▾</button>`);
    const sh=$("#isheet"),setB=$("#iset"),sndB=$("#isnd"),sndL=()=>{sndB.textContent=(S.sound!==false?"🔊 Ljud på":"🔇 Ljud av")};sndL();
    const shut=()=>{sh.hidden=true;setB.setAttribute("aria-expanded","false")};
    setB.onclick=e=>{e.stopPropagation();sh.hidden=!sh.hidden;setB.setAttribute("aria-expanded",String(!sh.hidden))};
    sh.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
      if(b.dataset.l){shut();setLang(b.dataset.l);return}
      if(b===sndB){S.sound=S.sound===false;save();hud();if(!S.sound)SFX.level(0);sndL();return}shut()});
    document.addEventListener("pointerdown",e=>{if(!sh.hidden&&!sh.contains(e.target)&&e.target!==setB)shut()},{capture:true});
    if(Ls.quick){$("#rooms").insertAdjacentHTML("beforebegin",`<button class="iskip" id="iskip">⚡ <b>${esc(L(t3("Jag kan redan","I know this","أعرف هذا")))}</b></button>`)}
    const tc=$(".teacher"),more=$("#imore");more.onclick=()=>{tc.classList.toggle("open");more.textContent=tc.classList.contains("open")?"▴":"▾"};}
  fitOn();
  window.scrollTo(0,0);
  const av=$("#av .avatar"),say=$("#say"),next=$("#next"),again=$("#again"),prev=$("#prev"),taskEl=$("#task"),helpBtn=$("#help"),who=$(".bubble .who");
  let helpOn=false;helpBtn.hidden=!(Ls.help||Ls.gen);
  let i=0,typed=false,taskDone=true,busy=false,typeT,full="",finish=()=>{};
  function talk(text,cb){let tr="";if(text&&typeof text==="object"){tr=text.t;text=text.s}full=text;clearInterval(typeT);say.textContent="";typed=false;av.classList.remove("happy");av.classList.add("talking");
    finish=()=>{clearInterval(typeT);say.innerHTML=esc(full).replace(/((?:[−+] )?\d[\dx\u00a0 ,.:\/·×÷+−=≈<>□²-]*[\dx]|(?:[−+] )?\d)/g,'<b class="n">$1</b>')+trSpan(tr);typed=true;av.classList.remove("talking");const c=cb;cb=null;c&&c()};
    /* the whole explanation shows at once (David 2026-12-20: word by word was not nice); it fades in softly */
    say.classList.remove("sayin");void say.offsetWidth;say.classList.add("sayin");finish();chkMore()}
  say.onclick=()=>{if(!typed)finish();const m=$("#imore");if(imm&&m&&!m.hidden)m.click()};
  function chkMore(){if(!imm)return;const m=$("#imore"),tc=$(".teacher");if(!m)return;tc.classList.remove("open");m.textContent="▾";
    requestAnimationFrame(()=>{m.hidden=!(say.scrollHeight>say.clientHeight+2)})}
  /* a lesson in parts (Snabbmatte) shows the dots of the part on screen, and marks that part in the header */
  const partAt=k=>{let p=0;(Ls.parts||[]).forEach((q,j)=>{if(q.at<=k)p=j});return p};
  function prog(){if(Ls.parts){const p=partAt(i),a=Ls.parts[p].at,b=p+1<Ls.parts.length?Ls.parts[p+1].at:Ls.steps.length;
      $("#prog").innerHTML=Ls.steps.slice(a,b).map((s,j)=>`<i class="${s.drill?"qz ":""}${a+j<i?"done":a+j===i?"now":""}"></i>`).join("");
      document.querySelectorAll("#qparts .qp").forEach((x,j)=>{x.classList.toggle("on",j===p);x.classList.toggle("ok",(qres[j]||0)>0)});return}
    /* a lesson with rooms: Klassrummet (theory, the whiteboard) and Labbet (the hands-on lab) */
    if(Ls.rooms){const r=roomAt(i);document.querySelectorAll("#rooms .room").forEach((b,j)=>{b.classList.toggle("on",j===r);b.setAttribute("aria-selected",j===r)});
      $(".lesson").classList.toggle("labon",i<Ls.steps.length&&isLab(Ls.steps[i]))}
    $("#prog").innerHTML=Ls.steps.map((s,k)=>`<i class="${s.lab==="quiz"?"qz ":isLab(s)?"lab ":""}${k<i?"done":k===i?"now":""}"></i>`).join("")+`<i class="${i>=Ls.steps.length?"now":""}"></i>`}
  const qres={};
  const isLab=s=>!!s&&!!s.lab&&s.lab!=="quiz"&&s.lab!=="board";
  const roomAt=k=>{for(let j=Math.min(k,Ls.steps.length-1);j>=0;j--){if(Ls.steps[j].lab!=="quiz")return isLab(Ls.steps[j])?1:0}return 0};
  /* the room switch jumps to the next board of that kind (or the first one) */
  const roomGo=r=>{const is=j=>Ls.steps[j].lab!=="quiz"&&(isLab(Ls.steps[j])?1:0)===r;let j=Ls.steps.findIndex((_,k)=>k>i&&is(k));if(j<0)j=Ls.steps.findIndex((_,k)=>is(k));return j<0?0:j};
  const lockNext=()=>{next.disabled=!(typed&&taskDone&&!busy)};
  const api={done(){if(taskDone)return;taskDone=true;taskEl.textContent="✓ "+T("great");taskEl.classList.add("ok");av.classList.add("happy");addXP(10);toast(T("great")+" +10");FUN.burst(...(r=>[r.left+r.width/2,r.top+r.height/2])($("#stage").getBoundingClientRect()),50);lockNext()},
    /* an interactive board talks through Olle; the task text can change as the child works */
    say(t){talk(t&&t.sv?LT(t):t,lockNext)},task(t){taskEl.hidden=false;taskEl.textContent=L(t)}};
  active=Ls.mount($("#stage"),$("#ctrl"),api);const ctx={wb:active.wb,talk:(t,c)=>talk(t,c),helpBtn,av,cur:null};
  /* "Explain it to me": Claude gets the scene or the problem on screen by itself; the student may add a question */
  const aiBtn=$("#ai"),inScene=()=>i<Ls.steps.length&&!Ls.steps[i].drill;aiShow();
  const aiEnv={ctx,btn:aiBtn,info:()=>inScene()?sceneInfo(Ls,i):probInfo(ctx.curL||Ls,ctx.cur),
    enter(){helpOn=true;next.hidden=prev.hidden=again.hidden=helpBtn.hidden=aiBtn.hidden=true;taskEl.hidden=true;who.textContent="✨ "+T("aiWho")},
    exit(){helpOn=false;who.textContent=T("teacher");aiShow();
      if(inScene()){next.hidden=prev.hidden=again.hidden=helpBtn.hidden=false;go(i)}
      else if(ctx.cur){helpBtn.hidden=!ctx.cur.g.hint;ctx.wb.run(probBoard(ctx.cur),true)}}};
  aiBtn.onclick=()=>{if(inScene()||ctx.cur)aiHelp(aiEnv)};
  function go(k){i=k;const s=Ls.steps[k];
    if(Ls.parts){$("#ctrl").innerHTML="";ctx.cur=null;next.hidden=prev.hidden=again.hidden=false;helpBtn.hidden=!Ls.help}
    if(s.drill){drillAt(k);return}
    taskDone=!s.task;taskEl.hidden=!s.task;taskEl.classList.remove("ok");if(s.task)taskEl.textContent=L(s.task);
    $("#quiz").innerHTML="";next.disabled=true;const r=active.step(k);
    if(r&&r.then){busy=true;r.then(()=>{if(i===k){busy=false;lockNext()}})}else busy=false;
    showWords([...new Set([...termsIn([s.say&&s.say.sv],true),...(lang!=="sv"?termsIn([L(s.say)]):[])])].slice(0,4));
    prev.disabled=k===0;prog();next.textContent=k===Ls.steps.length-1?(Ls.parts?T("finish"):T(Ls.gen?"toPractice":"toChallenge")):Ls.steps[k+1].drill?T("toPractice"):T("next");talk(LT(s.say),lockNext)}
  const wl=$("#wlist");if(wl)wl.onclick=()=>wordCard(lessonWords(Ls),T("wordsT"));
  let recapped=false;
  const firstS=t=>{const m=String(t).match(/^.*?[.!?](?=\s|$)/);return m?m[0]:String(t)};
  function recap(){recapped=true;const pts=Ls.recap?Ls.recap.map(r=>L(r)):Ls.steps.filter(s=>!s.lab&&!s.drill&&s.say).map(s=>firstS(L(s.say)));
    const labs=Ls.steps.filter(isLab).length;
    const el=document.createElement("div");el.className="irecap";el.innerHTML=`<div class="ircard"><div class="irtop">${OWL}<div><b>${esc(L(t3("Sammanfattning","Summary","الملخّص")))}</b><span>${esc(L(Ls.title))}</span></div></div>
      <ol>${pts.map(p=>`<li>${esc(p)}</li>`).join("")}</ol>${labs?`<p class="irlab">🧪 ${esc(L(t3(`Du klarade ${labs} experiment i labbet.`,`You did ${labs} experiments in the lab.`,`أنجزت ${labs} تجارب في المختبر.`)))}</p>`:""}
      <div class="row irbtns"><button class="btn ghost" id="irback">${T("prev")}</button><button class="btn" id="irgo">${T(Ls.gen?"toPractice":"toChallenge")}</button></div></div>`;
    $(".lesson").appendChild(el);
    el.querySelector("#irback").onclick=()=>{el.remove();recapped=false};
    el.querySelector("#irgo").onclick=()=>{el.remove();active.stop();if(Ls.gen)practice();else challenge()}}
  const sk=$("#iskip");if(sk)sk.onclick=()=>{if(helpOn||document.querySelector(".irecap"))return;const Q=Ls.quick,N=Q.length;let n=0,right=0;
    const el=document.createElement("div");el.className="irecap";el.innerHTML=`<div class="ircard qzwrap"><div class="irtop">${OWL}<div><b>${esc(L(t3("Kan du redan det här?","Do you know this already?","هل تعرف هذا مسبقًا؟")))}</b><span>${esc(L(t3(`Svara rätt på alla ${N} så hoppar du direkt till övningarna.`,`Get all ${N} right and you jump straight to practice.`,`أجب عن الأسئلة ${N} كلها صحيحًا لتنتقل مباشرة إلى التمارين.`)))}</span></div></div>
      <div class="qzbox"></div><div class="row irbtns"><button class="btn ghost" id="qzx">${esc(L(t3("Nej, visa lektionen","No, show the lesson","لا، اعرض الدرس")))}</button><button class="btn" id="qzn" hidden></button></div></div>`;
    $(".lesson").appendChild(el);const box=el.querySelector(".qzbox"),nb=el.querySelector("#qzn");
    el.querySelector("#qzx").onclick=()=>el.remove();
    const ask=()=>{nb.hidden=true;quizCard(box,Q[n],ok=>{n++;if(ok)right++;nb.hidden=false;nb.textContent=n<N?T("nextProblem"):T("finish")},`⚡ ${n+1} / ${N}`)};
    nb.onclick=()=>{if(n<N){ask();return}
      if(right===N){box.innerHTML=`<div class="qzend win">🎉 ${esc(L(t3("Alla rätt! Du kan det här.","All right! You know this.","كلها صحيحة! أنت تعرف هذا.")))}</div>`;FUN.burst(innerWidth/2,innerHeight/2,80);
        nb.textContent=T("toPractice");nb.onclick=()=>{el.remove();active.stop();recapped=true;Ls.gen?practice():challenge()}}
      else{box.innerHTML=`<div class="qzend">${esc(L(t3(`${right} av ${N} rätt. Lektionen är kort, kör den!`,`${right} of ${N} right. The lesson is short, go for it!`,`${right} من ${N} صحيحة. الدرس قصير، هيا!`)))}</div>`;
        nb.textContent=L(t3("Starta lektionen →","Start the lesson →","ابدأ الدرس ←"));nb.onclick=()=>el.remove()}};
    ask()};
  next.onclick=()=>{if(i<Ls.steps.length-1)go(i+1);else if(imm&&!recapped)recap();else if(Ls.parts)partsEnd();else if(Ls.gen)practice();else challenge()};
  document.querySelectorAll("#rooms .room").forEach(b=>b.onclick=()=>{if(helpOn||b.classList.contains("on"))return;active.stop();go(roomGo(+b.dataset.k))});
  document.querySelectorAll("#qparts .qp").forEach(b=>b.onclick=()=>{if(helpOn)return;active.stop();go(Ls.parts[+b.dataset.k].at)});
  /* a drill inside a lesson in parts: a few questions on what was just shown, easy to harder (gen gets the question number), then the lesson goes on */
  function drillAt(k){const D=Ls.steps[k].drill,N=D.n||5,p=partAt(k);let n=0,right=0;
    active.stop();prog();taskEl.hidden=true;next.hidden=prev.hidden=again.hidden=true;$("#quiz").innerHTML="";
    const nxt={next:()=>n<N?T("nextProblem"):k<Ls.steps.length-1?T("next"):T("finish"),onNext:()=>n<N?ask():done()};
    function ask(){if(i!==k)return;ctx.curL=null;
      poseProblem(ctx,D.gen(n),Object.assign({head:(n===0&&D.intro?L(D.intro)+" ":"")+T("qOf")(n+1,N),hint:true},nxt),
        ok=>{n++;if(ok){right++;addXP(10);toast(T("great")+" +10")}})}
    function done(){if(i!==k)return;qres[p]=Math.max(qres[p]||0,right);ctx.cur=null;$("#ctrl").innerHTML="";
      if(k<Ls.steps.length-1)go(k+1);else partsEnd()}
    ask()}
  /* the end of a lesson in parts: stars from all its drills */
  function partsEnd(){const tot=Ls.steps.reduce((a,s)=>a+(s.drill?s.drill.n||5:0),0),got=Object.values(qres).reduce((a,b)=>a+b,0),st=tot?Math.round(got*3/tot):3;
    active.stop();i=Ls.steps.length;ctx.cur=null;$("#ctrl").innerHTML="";next.hidden=prev.hidden=again.hidden=true;taskEl.hidden=true;helpBtn.hidden=true;
    ctx.wb.run([A.wipe(),A.tx(L(Ls.title),400,120,54,"b"),A.tx(`${got} / ${tot}`,400,280,110,"g"),A.tx(L(t3("rätt svar","right answers","إجابات صحيحة")),400,360,40)]);
    const pv=S.lessons[id]||{};S.lessons[id]=Object.assign({},pv,{stars:Math.max(pv.stars||0,st)});save();hud();checkBadges();
    $("#quiz").innerHTML=`<div class="row"><span class="stars" style="font-size:1.6rem">${[0,1,2].map(j=>`<span class="${j<st?"":"off"}">★</span>`).join("")}</span>
      <button class="btn" id="mapb">${T("another")}</button><button class="btn ghost" id="rep">${T("redo")}</button></div>`;
    av.classList.add("happy");talk(st===3?T("end3"):got?T("endSome")(got,tot):T("end0"));$("#mapb").onclick=map;$("#rep").onclick=()=>lesson(id)}
  const back1=()=>{let j=i-1;while(j>0&&Ls.steps[j].drill)j--;go(j)};
  again.onclick=()=>go(i);prev.onclick=()=>{if(i>0&&i<Ls.steps.length)back1()};
  $("#back").onclick=map;
  /* keyboard: the forward arrow works like Next (first press finishes the drawing), the backward arrow goes one scene back */
  /* "I don't get it": in the scenes it shows a simpler explanation, in practice a hint that draws part of the method */
  helpBtn.onclick=()=>{
    if(i>=Ls.steps.length||Ls.steps[i].drill){hintNow(ctx);return}
    if(helpOn)return;
    /* no simpler explanation written for this lesson yet: Olle explains it (when available), else the scene is shown again */
    if(!Ls.help){const ab=$("#ai");if(ab&&!ab.hidden){ab.click();return}toast(T("helpAgain"));go(i);return}
    helpOn=true;let h=0;
    next.hidden=prev.hidden=again.hidden=helpBtn.hidden=true;taskEl.hidden=true;who.textContent=T("teacher")+" · "+T("helpEasy");
    const close=()=>{helpOn=false;$("#quiz").innerHTML="";next.hidden=prev.hidden=again.hidden=helpBtn.hidden=false;who.textContent=T("teacher");go(i)};
    const show=()=>{const H=Ls.help[h];if(active.wb&&H.draw)active.wb.run([A.wipe(),...H.draw()]);talk(LT(H.say));
      $("#quiz").innerHTML=`<div class="row" style="justify-content:flex-end">${h<Ls.help.length-1?`<button class="btn ghost" id="hmore">${T("helpMore")}</button>`:""}<button class="btn" id="hback">${T("backToLesson")}</button></div>`;
      const hm=$("#hmore");if(hm)hm.onclick=()=>{h++;show()};$("#hback").onclick=close};
    show()};
  KEYS=e=>{if(helpOn||e.altKey||e.ctrlKey||e.metaKey)return;const tg=e.target,typing=tg&&(tg.tagName==="INPUT"||tg.tagName==="TEXTAREA");
    const fwd=lang==="ar"?"ArrowLeft":"ArrowRight",bwd=lang==="ar"?"ArrowRight":"ArrowLeft";
    if(e.key===fwd||e.key==="PageDown"){if(typing)return;e.preventDefault();
      const nx=$("#nx");if(nx){nx.click();return}
      if(i>=Ls.steps.length||next.hidden)return;
      if(!typed)finish();if(busy&&active&&active.wb){active.wb.fast=true;return}if(!next.disabled)next.click()}
    else if(e.key===bwd||e.key==="PageUp"){if(typing)return;e.preventDefault();if(i>0&&i<Ls.steps.length&&!Ls.steps[i].drill)back1()}};
  go(Math.min(at,Ls.steps.length-1));

  /* practice on the board: the student answers, then the solution is drawn by hand. Right answers raise the level, wrong ones lower it. */
  function practice(){
    const p=S.lessons[id]||{};let lvl=p.level!=null?p.level:Ls.startLv!=null?Ls.startLv:(S.grade<=4?0:S.grade<=5?1:2),n=0,right=0;
    /* the third of four questions comes from an earlier lesson, so old ideas keep coming back */
    const mixL=mixPick(id),wq=lessonWords(Ls).length>0,plan=["o","o",...(wq?["w"]:[]),"o",...(mixL?["m"]:[]),"o","o"],N=plan.length,O=5;
    i=Ls.steps.length;prog();taskEl.hidden=true;again.hidden=true;next.hidden=true;prev.hidden=true;delete aiBtn.dataset.idle;aiShow();
    const nxt={next:()=>n<N?T("nextProblem"):T("finish"),onNext:()=>n<N?ask():end()};
    function ask(){busy=true;
      if(plan[n]==="m"){const lv=revLv(mixL.id);ctx.curL=mixL;
        poseProblem(ctx,mixL.gen(lv),Object.assign({head:T("fromBefore")(L(mixL.title))+T("qOf")(n+1,N),hint:true,
          after:ok=>{if(!ok)addRemind(ctx,mixL.id,()=>poseProblem(ctx,mixL.gen(0),Object.assign({head:T("tryLikeH"),hint:true},nxt),(ok2,h2)=>{track(mixL.id,0,ok2,h2,"review");if(ok2)addXP(10)}))}},nxt),
         (ok,h)=>{n++;revAnswer(mixL.id,ok);track(mixL.id,lv,ok,h,"review");if(ok){addXP(15+5*lv);toast(T("great")+" +"+(15+5*lv))}});return}
      if(plan[n]==="w"){const W=wordQ(Ls);ctx.curL=null;W.g.wordQ=true;
        poseProblem(ctx,W.g,Object.assign({head:T("wordQH")+T("qOf")(n+1,N)},nxt),ok=>{n++;S.wseen=S.wseen||{};S.wseen[W.k]=today();if(ok)addXP(10);save()});return}
      ctx.curL=null;
      poseProblem(ctx,Ls.gen(lvl),Object.assign({head:T("qOf")(n+1,N),hint:true},nxt),
       (ok,h)=>{n++;track(id,lvl,ok,h,"practice");if(ok){right++;addXP(20+5*lvl);toast(T("great")+" +"+(20+5*lvl));lvl=Math.min(2,lvl+1)}else lvl=Math.max(0,lvl-1)})}
    function end(){
      helpBtn.hidden=true;ctx.cur=null;ctx.curL=null;aiBtn.dataset.idle="1";aiShow();ctx.wb.run([A.wipe()]);$("#ctrl").innerHTML="";
      const st=Math.round(right*3/O),prev=S.lessons[id]||{};S.lessons[id]=Object.assign({},prev,{stars:Math.max(prev.stars||0,st),level:lvl});if(right)revStart(id);FUN.ev("lesson");save();hud();checkBadges();if(st>=2)setTimeout(()=>FUN.burst(innerWidth/2,innerHeight/2,st*40),300);
      $("#quiz").innerHTML=`<div class="row"><span class="stars starpop" style="font-size:1.6rem">${[0,1,2].map(j=>`<span class="${j<st?"":"off"}">★</span>`).join("")}</span>
        <button class="btn" id="mapb">${T("another")}</button><button class="btn ghost" id="rep">${T("practiceMore")}</button></div>`;
      av.classList.add("happy");talk(right===O?T("end3"):right?T("endSome")(right,O):T("end0"));
      $("#mapb").onclick=map;$("#rep").onclick=()=>{S.lessons[id].level=lvl;practice()};
    }
    ask();
  }

  /* adaptive challenge: start at the student's year band, step up on a right answer, down (with a hint) on a wrong one */
  function challenge(){
    const p=S.lessons[id]||{};let lvl=p.level!=null?p.level:(S.grade<=5?0:S.grade<=7?1:2);lvl=Math.min(lvl,Ls.checks.length-1);
    let n=0,right=0;const N=3,asked=new Set();i=Ls.steps.length;helpBtn.hidden=true;aiBtn.dataset.idle="1";aiShow();prog();taskEl.hidden=true;again.hidden=true;next.hidden=true;prev.hidden=true;
    function ask(){
      let k=lvl;while(asked.has(k)&&k<Ls.checks.length-1)k++;while(asked.has(k)&&k>0)k--;asked.add(k);
      const c=Ls.checks[k],opts=shuffle(L(c.o).map((o,j)=>({o,ok:j===0})));
      talk(T("qOf")(n+1,N)+L(c.q));
      $("#quiz").innerHTML=`<div class="opts">${opts.map((x,j)=>`<button class="opt" data-j="${j}">${esc(x.o)}</button>`).join("")}</div>`;
      $("#quiz").querySelectorAll(".opt").forEach(b=>b.onclick=()=>{
        const ok=opts[+b.dataset.j].ok;$("#quiz").querySelectorAll(".opt").forEach((x,j)=>{x.disabled=true;if(opts[j].ok)x.classList.add("right")});
        if(!ok)b.classList.add("wrong");n++;
        if(ok){right++;addXP(15+5*k);lvl=Math.min(Ls.checks.length-1,k+1);av.classList.add("happy");talk(pick(T("right")),()=>setTimeout(()=>n<N?ask():end(),REDUCED?300:1100))}
        else{lvl=Math.max(0,k-1);talk(T("wrong")+L(c.hint),()=>setTimeout(()=>n<N?ask():end(),REDUCED?500:2200))}
      });
    }
    function end(){
      const prev=S.lessons[id]||{};S.lessons[id]=Object.assign({},prev,{stars:Math.max(prev.stars||0,right),level:lvl});save();hud();checkBadges();
      $("#quiz").innerHTML=`<div class="row"><span class="stars" style="font-size:1.6rem">${[0,1,2].map(j=>`<span class="${j<right?"":"off"}">★</span>`).join("")}</span>
        <button class="btn" id="mapb">${T("another")}</button><button class="btn ghost" id="rep">${T("redo")}</button></div>`;
      av.classList.add("happy");
      talk(right===N?T("end3"):right?T("endSome")(right,N):T("end0"));
      $("#mapb").onclick=map;$("#rep").onclick=()=>lesson(id);
    }
    ask();
  }
}

$("#home").onclick=()=>S.grade?map():welcome();
/* ===================== accounts on the public site (Supabase) ===================== */
/* ======================================================================
   Accounts on the public site (Supabase): a parent signs up with email and adds
   children; a child logs in with the family code, their name and a 4-digit PIN.
   Inside Claude (window.claude) the app keeps using the Claude account instead.
   Talks to Supabase with plain fetch: Auth for parents, SQL functions for children
   (see supabase/schema.sql).
   ====================================================================== */
const SB={url:"https://olzlxkncmwzukoiywsks.supabase.co",key:"sb_publishable_JpPCJcC1xOh-66A6cO_p2w_SRZ2hBx8"};
const AKEY={par:"larlabbet-parent",kid:"larlabbet-kid",fam:"larlabbet-fam",local:"larlabbet-local"};
const ACC={on:false,par:null,kid:null,view:null,t:0,busy:false,again:false};
const AUI={
 sv:{accHello:"Välkommen till Lärlabbet!",accIntro:"Logga in för att spara allt du lär dig, på alla enheter.",imKid:"Jag är elev",imPar:"Jag är förälder",tryLocal:"Prova utan konto",
  famCode:"Familjekod",famPh:"t.ex. K7QX3M",yourName:"Ditt namn",pin:"PIN-kod (4 siffror)",login:"Logga in",logout:"Logga ut",signup:"Skapa konto",email:"E-post",password:"Lösenord (minst 8 tecken)",
  forgot:"Glömt lösenordet?",resetSent:"Vi har skickat ett mejl för att byta lösenord.",confirmMail:"Konto skapat! Öppna mejlet vi skickade och bekräfta, logga sedan in.",
  eUnknown:"Hittar ingen elev med den koden och det namnet.",ePin:"Fel PIN-kod. Försök igen.",eLocked:"För många försök. Vänta 10 minuter.",eNet:"Ingen kontakt med servern. Försök igen.",eLoginPar:"Fel e-post eller lösenord.",
  famT:"Min familj",famShow:"Barnen loggar in med familjekoden, sitt namn och sin PIN-kod.",kidsT:"Barnen",noKids:"Inga barn ännu. Lägg till ditt första barn nedan.",
  addKid:"Lägg till barn",kidName:"Barnets namn",kidGrade:"Årskurs",add:"Lägg till",report:"Rapport",studyHere:"Plugga här",newPin:"Byt PIN",del:"Ta bort",delSure:"Tryck igen för att ta bort",
  pinSet:"Ny PIN sparad",added:"Tillagt!",moveT:"Barn som bara finns på den här enheten",moveS:"Lägg till dem i kontot så sparas deras framsteg.",moveBtn:"Lägg till i kontot",
  toParent:"Föräldrar",account:"Konto",lessonsDone:n=>n===1?"1 lektion klar":`${n} lektioner klara`,needPin:"PIN-koden ska vara 4 siffror",needAll:"Fyll i alla fält",back:"← Tillbaka",
  kidMenu:"Inloggad som",savedDb:"Sparas i ditt konto"},
 en:{accHello:"Welcome to Lärlabbet!",accIntro:"Log in to save everything you learn, on every device.",imKid:"I'm a student",imPar:"I'm a parent",tryLocal:"Try without an account",
  famCode:"Family code",famPh:"e.g. K7QX3M",yourName:"Your name",pin:"PIN (4 digits)",login:"Log in",logout:"Log out",signup:"Create account",email:"Email",password:"Password (at least 8 characters)",
  forgot:"Forgot your password?",resetSent:"We sent you an email to change your password.",confirmMail:"Account created! Open the email we sent, confirm, then log in.",
  eUnknown:"No student with that code and name.",ePin:"Wrong PIN. Try again.",eLocked:"Too many tries. Wait 10 minutes.",eNet:"Can't reach the server. Try again.",eLoginPar:"Wrong email or password.",
  famT:"My family",famShow:"Your children log in with the family code, their name and their PIN.",kidsT:"Children",noKids:"No children yet. Add your first child below.",
  addKid:"Add a child",kidName:"Child's name",kidGrade:"School year",add:"Add",report:"Report",studyHere:"Study here",newPin:"Change PIN",del:"Delete",delSure:"Tap again to delete",
  pinSet:"New PIN saved",added:"Added!",moveT:"Children only on this device",moveS:"Add them to the account so their progress is kept.",moveBtn:"Add to account",
  toParent:"Parents",account:"Account",lessonsDone:n=>n===1?"1 lesson done":`${n} lessons done`,needPin:"The PIN must be 4 digits",needAll:"Fill in every field",back:"← Back",
  kidMenu:"Logged in as",savedDb:"Saved in your account"},
 ar:{accHello:"أهلًا بك في Lärlabbet!",accIntro:"سجّل الدخول لتحفظ كل ما تتعلمه على كل الأجهزة.",imKid:"أنا طالب",imPar:"أنا وليّ أمر",tryLocal:"جرّب بدون حساب",
  famCode:"رمز العائلة",famPh:"مثلًا K7QX3M",yourName:"اسمك",pin:"الرمز السري (4 أرقام)",login:"دخول",logout:"خروج",signup:"إنشاء حساب",email:"البريد الإلكتروني",password:"كلمة المرور (8 أحرف على الأقل)",
  forgot:"نسيت كلمة المرور؟",resetSent:"أرسلنا لك بريدًا لتغيير كلمة المرور.",confirmMail:"تم إنشاء الحساب! افتح البريد الذي أرسلناه وأكّده، ثم سجّل الدخول.",
  eUnknown:"لا يوجد طالب بهذا الرمز وهذا الاسم.",ePin:"الرمز السري خطأ. حاول مرة أخرى.",eLocked:"محاولات كثيرة. انتظر 10 دقائق.",eNet:"لا اتصال بالخادم. حاول مرة أخرى.",eLoginPar:"البريد أو كلمة المرور خطأ.",
  famT:"عائلتي",famShow:"يدخل الأولاد برمز العائلة واسمهم ورمزهم السري.",kidsT:"الأولاد",noKids:"لا يوجد أولاد بعد. أضف ولدك الأول في الأسفل.",
  addKid:"إضافة ولد",kidName:"اسم الولد",kidGrade:"الصف",add:"إضافة",report:"التقرير",studyHere:"ادرس هنا",newPin:"تغيير الرمز",del:"حذف",delSure:"اضغط مرة أخرى للحذف",
  pinSet:"تم حفظ الرمز الجديد",added:"تمت الإضافة!",moveT:"أولاد موجودون على هذا الجهاز فقط",moveS:"أضفهم إلى الحساب ليُحفظ تقدّمهم.",moveBtn:"أضف إلى الحساب",
  toParent:"وليّ الأمر",account:"الحساب",lessonsDone:n=>`${n} دروس منتهية`,needPin:"يجب أن يكون الرمز 4 أرقام",needAll:"املأ كل الحقول",back:"→ رجوع",
  kidMenu:"دخلت باسم",savedDb:"محفوظ في حسابك"}};
const AT=k=>AUI[lang][k];
(()=>{const st=document.createElement("style");st.textContent=`
.acc input[type=email],.acc input[type=password],.acc input[inputmode=numeric]{font:inherit;width:100%;border:0;box-shadow:0 0 0 1.5px var(--line) inset;border-radius:12px;padding:10px 14px;background:var(--bg);color:var(--ink)}
.acc .choices{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px}
.acc .choice{display:flex;flex-direction:column;align-items:center;gap:8px;padding:22px;border:0;border-radius:20px;background:var(--surface);box-shadow:var(--shadow);cursor:pointer;font:inherit;color:var(--ink);font-weight:700;font-size:1.1rem}
.acc .choice span{font-size:2.4rem}.acc .choice:hover{transform:translateY(-3px)}
.acc .code{font-family:var(--display);font-size:2rem;letter-spacing:.2em;background:var(--bg);border-radius:14px;padding:6px 16px;display:inline-block}
.acc .krow{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:12px 0;border-top:1px solid var(--line)}.acc .krow:first-child{border-top:0}
.acc .krow b{font-size:1.1rem}.acc .krow .sp{flex:1}.acc .err{color:#c0392b;font-weight:700;min-height:1.2em}.acc .ok{color:#1e7a4a;font-weight:700}
.acc .linkb{background:none;border:0;color:var(--blue);font:inherit;cursor:pointer;text-decoration:underline;padding:0}
.acc label{font-weight:700;font-size:.92rem}`;document.head.appendChild(st)})();

/* ---------- talking to Supabase ---------- */
async function sb(path,o={}){const h={apikey:SB.key,"Content-Type":"application/json"};if(o.auth)h.Authorization="Bearer "+o.auth;if(o.prefer)h.Prefer=o.prefer;
  let r;try{r=await fetch(SB.url+path,{method:o.method||"POST",headers:h,body:o.body!==undefined?JSON.stringify(o.body):undefined})}catch(e){const x=new Error("net");x.net=true;throw x}
  const txt=await r.text();let j=null;try{j=txt?JSON.parse(txt):null}catch(e){}
  if(!r.ok){const x=new Error((j&&(j.msg||j.message||j.error_description||j.error))||String(r.status));x.status=r.status;throw x}return j}
const rpc=(fn,args,auth)=>sb("/rest/v1/rpc/"+fn,{body:args,auth});
const aget=k=>{try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}};
const aset=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
function parKeep(j){ACC.par={access:j.access_token,refresh:j.refresh_token,exp:Date.now()+(j.expires_in||3600)*1000,email:(j.user&&j.user.email)||(ACC.par&&ACC.par.email)||""};aset(AKEY.par,ACC.par)}
async function parTok(){const p=ACC.par;if(!p)throw new Error("no parent");if(p.exp-60000>Date.now())return p.access;
  const j=await sb("/auth/v1/token?grant_type=refresh_token",{body:{refresh_token:p.refresh}});parKeep(j);return ACC.par.access}
const kidState=()=>{const o=JSON.parse(JSON.stringify(S));delete o.id;return o};

/* ---------- saving the active child to the database ---------- */
function accPush(){if(!ACC.on||!S.name||!S.grade)return;const dbId=String(S.id||"").startsWith("db-")?S.id.slice(3):null;if(!dbId)return;
  clearTimeout(ACC.t);ACC.t=setTimeout(async()=>{if(ACC.busy){ACC.again=true;return}ACC.busy=true;
    try{if(ACC.kid&&ACC.kid.id===dbId){const ok=await rpc("kid_save",{p_token:ACC.kid.token,p_state:kidState(),p_upd:S.upd||0});if(ok===false){accKidOut();toast(AT("eLoginPar"))}}
      else if(ACC.par&&ACC.view===dbId)await sb("/rest/v1/kids?id=eq."+dbId,{method:"PATCH",auth:await parTok(),body:{state:kidState(),upd:S.upd||0,grade:S.grade,name:S.name}})}
    catch(e){if(e.net)toast(AT("eNet"))}
    ACC.busy=false;if(ACC.again){ACC.again=false;accPush()}},1500)}
/* the child's copy from the server becomes S, merged with this device's copy of the same child */
function accUse(row){const id="db-"+row.id,mine=PROF.kids[id],srv=Object.assign(clean(row.state||{}),{id,name:row.name,grade:(row.state&&row.state.grade)||row.grade||S.grade});
  srv.upd=Math.max(srv.upd||0,row.upd||0);const m=mine?mergeState(mine,srv):srv;m.id=id;m.name=row.name;m.grade=m.grade||row.grade;
  PROF.kids[id]=m;S=m;useKid(id);picked=true}
function accKidOut(){if(ACC.kid){rpc("kid_logout",{p_token:ACC.kid.token}).catch(()=>{});delete PROF.kids["db-"+ACC.kid.id];if(PROF.cur==="db-"+ACC.kid.id)PROF.cur=null}
  ACC.kid=null;aset(AKEY.kid,null);S=Object.assign(fresh(),{id:newId(),lang});saveLocal();hud();startScreen()}
async function accParOut(){try{if(ACC.par)await sb("/auth/v1/logout",{auth:ACC.par.access})}catch(e){}
  Object.keys(PROF.kids).filter(k=>k.startsWith("db-")).forEach(k=>delete PROF.kids[k]);PROF.cur=null;
  ACC.par=null;ACC.view=null;aset(AKEY.par,null);S=Object.assign(fresh(),{id:newId(),lang});saveLocal();hud();startScreen()}

/* ---------- header: who is logged in ---------- */
const hudBase=hud;
hud=function(){hudBase();if(!ACC.on)return;const h=$("#hud"),wh=$("#who");
  if(ACC.kid&&wh){wh.onclick=()=>kidMenu()}
  else if(ACC.par&&ACC.view&&wh){wh.onclick=()=>parentHome()}
  if(ACC.par&&!$("#accp")){h.insertAdjacentHTML("beforeend",`<button class="chip" id="accp">👪 ${AT("toParent")}</button>`);$("#accp").onclick=()=>parentHome()}
  if(!ACC.par&&!ACC.kid&&!$("#acck")){h.insertAdjacentHTML("beforeend",`<button class="chip" id="acck">🔑 ${AT("account")}</button>`);$("#acck").onclick=()=>startScreen()}};
function kidMenu(){const p=$("#wpop");p.innerHTML=`<div class="wcard acc"><p class="muted">${AT("kidMenu")}</p><h3>👤 ${esc(S.name)}</h3><p class="muted">☁️ ${AT("savedDb")}</p>
  <div class="row"><button class="btn ghost" id="kmx">${AT("back")}</button><button class="btn" id="kmo">${AT("logout")}</button></div></div>`;p.hidden=false;
  const close=()=>{p.hidden=true;p.innerHTML=""};$("#kmx").onclick=close;$("#kmo").onclick=()=>{close();accKidOut()};p.onclick=e=>{if(e.target===p)close()}}

/* ---------- screens ---------- */
/* the account screens are React (app/src/ui/Account.tsx) */
function startScreen(){screen=startScreen;leave();hud();showStart()}
function kidLogin(){screen=kidLogin;leave();hud();showKidLogin()}
function parLogin(signup){screen=()=>parLogin(signup);leave();hud();showParLogin(signup)}
function parentHome(){screen=parentHome;leave();ACC.view=null;
  if(String(S.id||"").startsWith("db-")){S=Object.assign(fresh(),{id:newId(),lang})}hud();showParentHome()}

/* ---------- opening the app on the public site ---------- */
function accStart(){
  if(window.claude&&typeof window.claude.use==="function")return false;   /* inside Claude: the Claude account keeps the progress */
  if(location.protocol==="file:"&&!window.LARL_ACC)return false;          /* a file opened from disk (and the older tests) stays local */
  ACC.on=true;ACC.kid=aget(AKEY.kid);ACC.par=aget(AKEY.par);
  if(ACC.kid){const k=ACC.kid,id="db-"+k.id;if(PROF.kids[id]){useKid(id);picked=true;hud();map()}else{app.innerHTML=`<div class="stack acc"><p class="muted">…</p></div>`}
    rpc("kid_load",{p_token:k.token}).then(j=>{if(!j){accKidOut();return}const was=screen;accUse(j);hud();if(!active)(was===map||!PROF.kids[id]?map():screen())}).catch(()=>{if(!PROF.kids[id])startScreen()});return true}
  if(ACC.par){parentHome();return true}
  if(aget(AKEY.local))return false;
  startScreen();return true}


/* runs once every lesson module has registered itself in LESSONS */
export function start(){courseMeta();helpMeta();FUN.watchOwls();
  setLang(S.tr||"sv");
  if(!accStart())route();
  setTimeout(checkBadges,700);
}

export {$,app,rnd,pick,esc,shuffle,mod,REDUCED,toastT,toast,UI,lang,T,L,trOn,LT,trSpan,FONT,KEY,PKEY,fresh,clean,newId,PROF,kidList,S,saveLocal,save,useKid,dropKid,hud,addXP,shop,OWL,makeCanvas,svgPoint,GRID,LESSONS,NS,MK,jit,f1,R,A,rod,ones,pieLines,fontsReady,SFX,WB,ixMount,quizCard,labRoom,wbMount,rint,vAdd,WT,PV,WF,PIE,FR,fracAddBoard,fracEqBoard,t3,MUL,DIVS,fmt,dfmt,pad,qt,dots,dotGrid,plines,polyPts,REST,eqLines,PVH,PVX,PVC,pvHead,pvDigits,cmpBoard,PV4,nline,roundBoard,RND,vSub,WS,crossOnes,SUB,apple,arrayBoard,mulBoard,MULT,groupsBoard,DIVL,part10,bar10,SEP,decCol,DEC,ruler,UNITS,LEN,clockFace,clock,minLabels,timeline,TIME,gridRect,CM2,CM,rectQ,AREA,ANG,angleAt,SHP,FRUIT,SPORT,BX,BY,BCOL,chart,tally,STAT,scale,ALG,HELPX,HINTSX,TERMS,WORDS,TERM,lessonWords,trRe,termsIn,wordsSvOnly,showWords,wordCard,wordQ,COURSES,ORD4,courseMeta,coinsPath,bagPath,HELP,before,HINTS,helpMeta,dkey,today,daysAgo,dayRec,streakNow,courseOf,years,viewYear,yearNow,course4,allCourse,placeOf,isDone,nextLesson,answerText,track,GAPS,dayDiff,inDays,revStart,revFill,revAnswer,revDue,memState,revLv,mixPick,remind,addRemind,BADGES,bq,checkBadges,showBadge,lastAct,CLOUD,flushCloud,pushCloud,goneCloud,mergeState,adopt,takeKid,hintNow,poseProblem,makeTalk,placeBoard,PROBES,planDrill,drill,examItems,exam,yearSeg,wireYears,badges,parents,explorer,AI_MAX,SAMPLE,aiOn,aiShow,boardTexts,sceneInfo,probInfo,aiPrompt,clampN,cutS,okC,AIH,aiItem,aiSteps,aiHelp,aiButtons,aiClose,probBoard,SUBJECTS,fitStage,fitRO,fitOn,active,screen,KEYS,leaveHooks,leave,setScreen,testHook,setPicked,setViewYear,setTab,backToCur,setLang,markTr,welcome,picked,who,route,tabNow,map,lesson,SB,AKEY,ACC,AUI,AT,sb,rpc,aget,aset,parKeep,parTok,kidState,accPush,accUse,accKidOut,accParOut,hudBase,kidMenu,startScreen,kidLogin,parLogin,parentHome,accStart};
