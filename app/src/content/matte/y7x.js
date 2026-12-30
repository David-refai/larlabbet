import {DIVS,L,LESSONS,MUL,REDUCED,esc,ixMount,quizCard,svgPoint,t3} from "../../legacy/core.js";
import {writeBoard} from "../../legacy/writeboard.js";
/* ===== y7x.js ===== */
/* =====================================================================
   YEAR 7, the lab (Labbet, 2026-12): each lesson has two rooms.
   - Klassrummet: the theory. In eq7 the pupil solves on the written board (legacy/writeboard.js), ang7 is on the whiteboard.
   - Labbet: hands-on experiments in a glass lab room (core labRoom), not on the whiteboard.
     The scene is an svg (viewBox 0 0 560 500) with glossy tools to drag; the glass panel at
     the side shows the live equation or the angle facts and the solution path.
   eq7: a balance scale on a lab bench. Drag or tap bags (x) and blocks off the pans; the beam
        tips when the sides differ, and every balanced step joins the solution path with its
        move. Then share the blocks between the bags: x = 3.
   ang7: a laser table. Turn the laser lines; adjacent angles always make 180°, corresponding
        angles stay equal, a triangle's angles always add to 180°.
   ===================================================================== */
{
const NSV="http://www.w3.org/2000/svg";
const mk=(tag,at,par)=>{const e=document.createElementNS(NSV,tag);for(const k in at)e.setAttribute(k,at[k]);if(par)par.appendChild(e);return e};
const FONT="Baloo Bhaijaan 2,Figtree,system-ui,sans-serif";
const txt=(par,s,x,y,size,fill="#fff",anc="middle",extra={})=>{const e=mk("text",Object.assign({x,y,"font-size":size,fill,"text-anchor":anc,"font-family":FONT,"font-weight":800},extra),par);e.textContent=s;return e};
/* drag with pointer capture; returns false from start() to refuse. A tap (no real move) calls tap(). */
function draggable(svg,el,{start,move,end,tap}){let on=false,p0=null,moved=false;
 el.classList.add("drag");
 el.addEventListener("pointerdown",e=>{if(start&&start(e)===false)return;on=true;moved=false;p0=svgPoint(svg,e);try{el.setPointerCapture(e.pointerId)}catch(x){}el.classList.add("hot");e.preventDefault();e.stopPropagation()});
 el.addEventListener("pointermove",e=>{if(!on)return;const p=svgPoint(svg,e);if(Math.hypot(p.x-p0.x,p.y-p0.y)>6)moved=true;if(moved&&move)move(p,p0)});
 const fin=e=>{if(!on)return;on=false;el.classList.remove("hot");const p=svgPoint(svg,e);if(!moved&&tap)tap(p);else if(end)end(p,p0)};
 el.addEventListener("pointerup",fin);el.addEventListener("pointercancel",fin)}
const T3=(sv,en,ar)=>t3(sv,en,ar);
const TT=(sv,en,ar)=>L(t3(sv,en,ar));
const g0=svg=>mk("g",{class:"ix"},svg);
/* a quick check between boards: learning by doing. it = {q, opts, ans, why, hint} */
const Q=(q,opts,ans,why,hint)=>({q,opts,ans,why,hint});
const check=(it,say)=>({lab:"quiz",say:say||T3("Snabbkoll! Tryck på rätt svar.","Quick check! Tap the right answer.","سؤال سريع! اضغط على الجواب الصحيح."),
 task:T3("Svara rätt","Answer right","أجب صحيحًا"),draw:()=>[],
 ix:({room,api})=>{const box=room.el.querySelector(".labin");box.innerHTML="";box.classList.add("qzin");
  quizCard(box,it,ok=>{api.say(ok?T3("Rätt! Snyggt tänkt.","Right! Nice thinking.","صحيح! تفكير جميل."):T3("Nu vet du hur. Titta på förklaringen.","Now you know how. Read the explanation.","الآن عرفت الطريقة. اقرأ الشرح."));api.done()});return{stop(){}}}});
/* two boards in one: the second board's drawing (on top of the first unless it wipes), both explanations */
const join=(a,b)=>({say:{sv:a.say.sv+" "+b.say.sv,en:a.say.en+" "+b.say.en,ar:a.say.ar+" "+b.say.ar},
 draw:()=>{const d=b.draw();return d[0]&&d[0].t==="wipe"?d:[...a.draw(),...d]}});

/* ------------------------------------------------------------------ eq7: the balance scale on the bench */
const PX=280,PY=196,ARM=178,HANG=112,BENCH=432;
const bagD="M-9,-46C-30,-38 -28,-3 -9,0H9C28,-3 30,-38 9,-46Z";
const term=(b,n)=>{const p=[];if(b)p.push(b===1?"x":b+"x");if(n)p.push(String(n));return p.length?p.join(" + "):"0"};
const eqS=s=>`${term(s.bL,s.nL)} = ${term(s.bR,s.nR)}`;
/* items on a pan: bags first, then blocks, in rows of the pan's width (local x around the pan centre, y up from the pan) */
function layout(b,n){const o=[];let x=-78,y=0,rowH=0;const put=(w,h,kind)=>{if(x+w>80){x=-78;y-=rowH+4;rowH=0}o.push({kind,x:x+w/2,y});x+=w+4;rowH=Math.max(rowH,h)};
 for(let i=0;i<b;i++)put(36,48,"bag");for(let i=0;i<n;i++)put(26,26,"blk");return o}
const bagArt=(e,big)=>{const s=big||1;const g=mk("g",{transform:`scale(${s})`},e);
 mk("path",{d:bagD,fill:"url(#lb-bag)",stroke:"#1a2d8a","stroke-width":1.5},g);
 mk("path",{d:"M-11,-46Q0,-52 11,-46",stroke:"#ffd166","stroke-width":4,"stroke-linecap":"round",fill:"none"},g);
 mk("ellipse",{cx:-9,cy:-30,rx:5,ry:9,fill:"#fff","fill-opacity":.45},g);
 txt(g,"x",2,-10,25,"#fff");return g};
const blkArt=(e,y0=-26)=>{mk("rect",{x:-13,y:y0,width:26,height:26,rx:6,fill:"url(#lb-blk)",stroke:"#0b6b40","stroke-width":1.2},e);
 mk("rect",{x:-9,y:y0+3,width:13,height:5,rx:2.5,fill:"#fff","fill-opacity":.5},e)};
function scaleBoard({svg,room,api},start,w=3,nr=1){const wt=(b,n)=>b*w+n;
 const g=g0(svg),S0=Object.assign({},start);let s=Object.assign({},start),ang=0,vel=0,raf=0,dead=false,phase=1,lines=[eqS(s)],busy=false;
 const goalTip=()=>Math.max(-12,Math.min(12,(wt(s.bR,s.nR)-wt(s.bL,s.nL))*2.2));
 /* the bench, the lamp light and the stand */
 mk("ellipse",{cx:PX,cy:120,rx:260,ry:150,fill:"#8fb4ff","fill-opacity":.10,filter:"url(#lb-glow)"},g);
 /* the bench runs past the scene's edges, under the glass panel too */
 mk("rect",{x:-1500,y:BENCH,width:3560,height:1200,fill:"#7d8aa8"},g);mk("rect",{x:-1500,y:BENCH,width:3560,height:90,fill:"url(#lb-bench)"},g);
 mk("rect",{x:-1500,y:BENCH,width:3560,height:3,fill:"#fff","fill-opacity":.8},g);
 const stand=mk("g",{},g);
 mk("ellipse",{cx:PX,cy:BENCH+4,rx:92,ry:12,fill:"#050a20","fill-opacity":.35},stand);
 mk("path",{d:`M${PX-74},${BENCH}Q${PX-70},${BENCH-18} ${PX-40},${BENCH-20}H${PX+40}Q${PX+70},${BENCH-18} ${PX+74},${BENCH}Z`,fill:"url(#lb-metal)",stroke:"#6d7a96","stroke-width":1},stand);
 mk("rect",{x:PX-8,y:PY,width:16,height:BENCH-PY-18,rx:6,fill:"url(#lb-metalv)",stroke:"#6d7a96","stroke-width":1},stand);
 /* the read-out on the stand: balanced or tipping */
 const disp=mk("g",{},stand);mk("rect",{x:PX-62,y:300,width:124,height:46,rx:14,fill:"#0b1233","fill-opacity":.85,stroke:"#ffffff","stroke-opacity":.35},disp);
 const dispT=txt(disp,"",PX,331,22,"#6dffb0");
 const beam=mk("g",{},g),panL=mk("g",{},g),panR=mk("g",{},g);
 mk("rect",{x:PX-ARM-12,y:PY-7,width:2*ARM+24,height:14,rx:7,fill:"url(#lb-metal)",stroke:"#6d7a96","stroke-width":1,filter:"url(#lb-shadow)"},beam);
 const needle=mk("path",{d:`M${PX},${PY-14}L${PX-7},${PY-44}H${PX+7}Z`,fill:"#6dffb0"},beam);
 mk("circle",{cx:PX,cy:PY,r:13,fill:"url(#lb-metal)",stroke:"#6d7a96","stroke-width":1.5},beam);mk("circle",{cx:PX,cy:PY,r:4,fill:"#4a5672"},beam);
 const panShape=par=>{mk("path",{d:`M-74,-${HANG}L-88,-4M74,-${HANG}L88,-4M0,-${HANG}V-${HANG-6}`,stroke:"#dbe4ff","stroke-opacity":.75,"stroke-width":1.6},par);
  mk("circle",{cx:0,cy:-HANG,r:5,fill:"url(#lb-metal)"},par);
  mk("path",{d:"M-96,0Q0,34 96,0Z",fill:"url(#lb-glass)",stroke:"#ffffff","stroke-opacity":.85,"stroke-width":2,filter:"url(#lb-shadow)"},par);
  mk("ellipse",{cx:0,cy:0,rx:96,ry:6,fill:"#ffffff","fill-opacity":.22,stroke:"#ffffff","stroke-opacity":.6,"stroke-width":1.2},par)};
 panShape(panL);panShape(panR);
 const itemsL=mk("g",{},panL),itemsR=mk("g",{},panR);
 /* the glass panel: the live equation, the solution path and Start again */
 const P=room.panel;
 P.innerHTML=`<div class="lp-tag">🧪 ${esc(TT("Experiment","Experiment","تجربة"))} ${nr}</div>
  <div class="lp-eq" id="lpeq"></div>
  <div class="lp-label">${esc(TT("Lösningen steg för steg","The solution step by step","الحل خطوة بخطوة"))}</div>
  <ol class="lp-path" id="lppath"></ol>
  <button class="lp-reset" id="lpreset">↺ ${esc(TT("Börja om","Start again","ابدأ من جديد"))}</button>`;
 const eqE=P.querySelector("#lpeq"),pathE=P.querySelector("#lppath");
 const addLine=(line,move,fin)=>{const li=document.createElement("li");li.className=fin?"fin":"";li.innerHTML=`<span class="e">${esc(line)}</span>${move?`<span class="m">${esc(move)}</span>`:""}`;pathE.appendChild(li);pathE.scrollTop=pathE.scrollHeight;return li};
 const resetPath=()=>{pathE.innerHTML="";addLine(eqS(S0),"")};
 const ends=()=>{const r=ang*Math.PI/180,c=Math.cos(r),si=Math.sin(r);return[[PX-ARM*c,PY-ARM*si],[PX+ARM*c,PY+ARM*si]]};
 function place(){const [l,r]=ends();beam.setAttribute("transform",`rotate(${ang.toFixed(2)} ${PX} ${PY})`);
  panL.setAttribute("transform",`translate(${l[0].toFixed(1)},${(l[1]+HANG).toFixed(1)})`);panR.setAttribute("transform",`translate(${r[0].toFixed(1)},${(r[1]+HANG).toFixed(1)})`)}
 function anim(){const t=goalTip();vel+=(t-ang)*.07;vel*=.83;ang+=vel;place();if(Math.abs(t-ang)>.02||Math.abs(vel)>.02)raf=requestAnimationFrame(anim);else{ang=t;place();raf=0}}
 const kick=()=>{if(REDUCED){ang=goalTip();place();return}if(!raf)raf=requestAnimationFrame(anim)};
 function item(par,it,side){const e=mk("g",{transform:`translate(${it.x},${it.y-2})`,class:"lb-item","data-k":it.kind,"data-s":side},par);
  if(it.kind==="bag")bagArt(e);else blkArt(e);
  mk("rect",{x:-20,y:it.kind==="bag"?-52:-32,width:40,height:it.kind==="bag"?56:38,fill:"transparent"},e);
  draggable(svg,e,{start:()=>{if(phase!==1||busy||dead)return false;e.parentNode.appendChild(e)},
   move:(p,p0)=>{e.setAttribute("transform",`translate(${it.x+(p.x-p0.x)},${it.y-2+(p.y-p0.y)})`)},
   end:(p,p0)=>{const far=Math.hypot(p.x-p0.x,p.y-p0.y)>70;if(far)take(side,it.kind,e);else e.setAttribute("transform",`translate(${it.x},${it.y-2})`)},
   tap:()=>take(side,it.kind,e)});
  return e}
 function draw(){itemsL.innerHTML="";itemsR.innerHTML="";layout(s.bL,s.nL).forEach(it=>item(itemsL,it,"L"));layout(s.bR,s.nR).forEach(it=>item(itemsR,it,"R"));
  const bal=wt(s.bL,s.nL)===wt(s.bR,s.nR);eqE.textContent=bal?eqS(s):eqS(s).replace("=","≠");eqE.classList.toggle("bad",!bal);
  needle.setAttribute("fill",bal?"#6dffb0":"#ff6b81");dispT.setAttribute("fill",bal?"#6dffb0":"#ff6b81");
  dispT.textContent=bal?"⚖ "+TT("I balans","Balanced","متوازن"):"⚠ "+TT("Tippar","Tipping","يميل")}
 let last=Object.assign({},s);
 /* the coach: says what to do next and why, and an arrow points at one piece that does it */
 const point=(side,kind)=>{g.querySelectorAll(".lb-point").forEach(e=>e.remove());if(!side)return;const e=[...g.querySelectorAll(`.lb-item[data-s=${side}][data-k=${kind}]`)].pop();
  if(e)mk("path",{class:"lb-point",d:kind==="bag"?"M0,-104V-66M-11,-78L0,-65L11,-78":"M0,-84V-46M-11,-58L0,-45L11,-58",fill:"none",stroke:"#ffd166","stroke-width":6,"stroke-linecap":"round","stroke-linejoin":"round","pointer-events":"none"},e)};
 function coach(start){const few=s.bR<=s.bL?"R":"L",main=s.bL?"L":"R";
  if(s.bL&&s.bR){point(few,"bag");
   api.say(start?T3("Vi vill veta vad ett x väger. Då får x bara finnas på en sida. Ta bort x-påsen till höger och se vad som händer.","We want to know what one x weighs. Then x may be on one side only. Take away the x bag on the right and see what happens.","نريد أن نعرف كم يزن x واحد، لذلك يجب أن يكون x في طرف واحد فقط. احذف كيس x من اليمين وانظر ماذا يحدث.")
    :T3("Jämnt igen! Det finns fortfarande x på båda sidor. Fortsätt med den sida som har minst x.","Level again! There is still x on both sides. Go on with the side that has fewer x.","عاد التوازن! ما زال x في الطرفين. تابع مع الطرف الذي فيه x أقل."));return}
  const n=main==="L"?s.nL:s.nR;point(main,"blk");
  api.say(T3(`Jämnt igen, för vi tog bort lika mycket från båda sidor. Nu är x bara på en sida. Ta bort klossarna som ligger bredvid x (${n} st), en i taget på varje sida.`,`Level again, because we took the same off both sides. Now x is on one side only. Take away the blocks next to x (${n}), one at a time on each side.`,`عاد التوازن لأننا حذفنا الشيء نفسه من الطرفين. الآن x في طرف واحد فقط. احذف المكعبات التي بجانب x (${n})، واحدًا من كل طرف في كل مرة.`))}
 async function take(side,kind,e){if(phase!==1||busy||dead)return;
  e.style.transition="transform .25s, opacity .25s";e.style.opacity="0";
  if(kind==="bag")s[side==="L"?"bL":"bR"]--;else s[side==="L"?"nL":"nR"]--;
  await new Promise(r=>setTimeout(r,REDUCED?0:180));draw();kick();
  const bal=wt(s.bL,s.nL)===wt(s.bR,s.nR);
  if(!s.bL&&!s.bR){dead=true;room.toast("");api.say(T3("Oj, nu finns det inget x kvar att räkna ut! Tryck på Börja om.","Oops, there is no x left to find! Press Start again.","لم يبقَ x! اضغط «ابدأ من جديد»."));return}
  if(!bal){const o=side==="L"?"R":"L",x=kind==="bag";room.toast(TT("Vågen tippar!","The scales tip!","الميزان يميل!"),TT("Ta bort samma sak på andra sidan.","Take the same off the other side.","أزل الشيء نفسه من الكفّة الأخرى."));point(o,kind);
   api.say(x?T3("Den ena sidan blev ett x lättare. Ta bort ett x på andra sidan också: alla x väger lika mycket, så då blir det jämnt.","One side is one x lighter. Take one x off the other side too: every x weighs the same, so it becomes level.","صار أحد الطرفين أخفّ بمقدار x. احذف x واحدًا من الطرف الآخر أيضًا: كل x له الوزن نفسه، فيعود التوازن.")
    :T3("Den ena sidan blev 1 lättare. Ta bort 1 kloss på andra sidan också.","One side is 1 lighter. Take 1 block off the other side too.","صار أحد الطرفين أخفّ بمقدار 1. احذف مكعبًا واحدًا من الطرف الآخر أيضًا."));return}
  room.toast("");
  /* balanced again: the step joins the path with the move that got us here */
  const db=last.bL-s.bL,dn=last.nL-s.nL,mv=[db?`− ${db===1?"x":db+"x"}`:"",dn?`− ${dn}`:""].filter(Boolean).join(" ");last=Object.assign({},s);lines.push(eqS(s));
  addLine(eqS(s),mv);
  const onlyL=s.bL>0&&!s.nL&&!s.bR,onlyR=s.bR>0&&!s.nR&&!s.bL;
  if(onlyL||onlyR){const k=onlyL?s.bL:s.bR,m=onlyL?s.nR:s.nL;
   if(k===1){done(m);return}
   api.say(T3(`Bra! ${k}x = ${m}. Hur mycket väger ett x? Dela ut klossarna lika till påsarna.`,`Good! ${k}x = ${m}. How much does one x weigh? Share the blocks equally between the bags.`,`أحسنت! ${k}x = ${m}. كم يزن x واحد؟ وزّع المكعبات بالتساوي على الأكياس.`));
   api.task(T3("Fördela klossarna lika","Share the blocks equally","وزّع المكعبات بالتساوي"));share(k,m)}
  else coach()}
 /* phase 2: share m blocks between k bags */
 function share(k,m){phase=2;const sh=mk("g",{"data-share":"1"},g);beam.style.opacity=panL.style.opacity=panR.style.opacity=".05";stand.style.opacity=".12";eqE.textContent=`${k}x = ${m}`;
  const BX=i=>PX+(i-(k-1)/2)*Math.min(150,440/k),groups=[...Array(k)].map(()=>[]);
  for(let i=0;i<k;i++){const e=mk("g",{transform:`translate(${BX(i)},150)`,class:"lb-bag"},sh);
   mk("rect",{x:-56,y:22,width:112,height:150,rx:18,fill:"#ffffff","fill-opacity":.08,stroke:"#ffffff","stroke-opacity":.45,"stroke-width":1.5,"stroke-dasharray":"7 6"},e);bagArt(e,1.5)}
  const pile=[...Array(m)].map((_,j)=>({j,g:-1}));
  const posOf=b=>{if(b.g<0){const idx=pile.filter(q=>q.g<0).indexOf(b);return[PX-((Math.min(m,12)-1)/2)*34+(idx%12)*34,BENCH+30-Math.floor(idx/12)*32]}
   const idx=groups[b.g].indexOf(b);return[BX(b.g)+(idx%2?17:-17),200+Math.floor(idx/2)*32]};
  const els=pile.map(b=>{const e=mk("g",{class:"lb-blk"},sh);blkArt(e,-13);mk("rect",{x:-18,y:-18,width:36,height:36,fill:"transparent"},e);b.e=e;
   draggable(svg,e,{start:()=>{if(phase!==2)return false;sh.appendChild(e);e.style.transition="none"},move:p=>e.setAttribute("transform",`translate(${p.x},${p.y})`),
    end:p=>{let best=-1,bd=1e9;for(let i=0;i<k;i++){const d=Math.abs(p.x-BX(i))+Math.max(0,140-p.y)*.5;if(d<bd&&p.y<BENCH){bd=d;best=i}}
     if(b.g>=0)groups[b.g].splice(groups[b.g].indexOf(b),1);b.g=bd<90?best:-1;if(b.g>=0)groups[b.g].push(b);lay();check()}});return e});
  function lay(){els.forEach(e=>e.style.transition="transform .2s");pile.forEach(b=>{const [x,y]=posOf(b);b.e.setAttribute("transform",`translate(${x},${y})`)})}
  function check(){const left=pile.filter(b=>b.g<0).length,c=groups.map(q=>q.length);
   if(left)return;if(c.every(n=>n===c[0])){phase=3;done(c[0],k)}else api.say(T3("Påsarna har inte lika många. Flytta en kloss.","The bags don't have the same number. Move a block.","الأكياس ليس فيها العدد نفسه. انقل مكعبًا."))}
  lay()}
 function done(x,k){room.toast("");lines.push(`x = ${x}`);addLine(`x = ${x}`,k>1?`${DIVS()} ${k}`:"",true);eqE.textContent=`x = ${x}`;eqE.classList.add("win");
  api.say(T3(`Klart! x = ${x}. Varje påse väger lika mycket som ${x} klossar. Titta på lösningen: samma sak på båda sidor hela tiden.`,`Done! x = ${x}. Each bag weighs the same as ${x} blocks. Look at the solution: the same thing on both sides every time.`,`انتهينا! x = ${x}. كل كيس يزن مثل ${x} مكعبات. انظر إلى الحل: الشيء نفسه في الطرفين في كل مرة.`));api.done()}
 /* start again */
 P.querySelector("#lpreset").onclick=()=>{if(busy)return;s=Object.assign({},S0);last=Object.assign({},s);dead=false;phase=1;lines=[eqS(s)];
  [...g.children].filter(c=>c.dataset&&c.dataset.share).forEach(c=>c.remove());eqE.classList.remove("win");
  stand.style.opacity=beam.style.opacity=panL.style.opacity=panR.style.opacity="";
  resetPath();room.toast("");draw();kick();coach(true);api.task(T3("Få x ensamt på ena sidan","Get x alone on one side","اجعل x وحده في طرف"))};
 resetPath();draw();ang=goalTip();place();point(s.bR<=s.bL?"R":"L","bag");
 return{stop(){cancelAnimationFrame(raf);dead=true}}}

const eq=LESSONS.find(l=>l.id==="eq7");
if(eq){const S1={bL:4,nL:1,bR:2,nR:7};
 const play={lab:"bench",say:T3("Varför måste vi göra samma sak på båda sidor? Prova på vågen: 4x + 1 = 2x + 7. Ta bort en x-påse till höger och se vad som händer.",
   "Why must we do the same thing on both sides? Try it on the scales: 4x + 1 = 2x + 7. Take away an x bag on the right and see what happens.",
   "لماذا يجب أن نفعل الشيء نفسه في الطرفين؟ جرّب على الميزان: 4x + 1 = 2x + 7. احذف كيس x من اليمين وانظر ماذا يحدث."),
  task:T3("Få x ensamt på ena sidan","Get x alone on one side","اجعل x وحده في طرف"),
  draw:()=>[],ix:ctx=>scaleBoard(ctx,S1,3,1)};
 /* The theory (David 2026-12-30: more interactive, and his daughter's wish that it can't be clicked through). On the written board
    the pupil solves the equation: picks the move, taps the terms that make 0, drags a term over the "=", types the sums, builds
    an equation from a story, finds a mistake and at last solves one with moves of their own. The board writes and moves, the
    words beside each line say why. A move that doesn't help is written out too, so the pupil sees what it leads to. */
 const putIn=n=>T3(`Kontroll: sätt in x = ${n} på båda sidor.`,`Check: put x = ${n} into both sides.`,`التحقق: نعوّض x = ${n} في الطرفين.`);
 const both=T3("Det går att börja så, men x finns kvar på båda sidor. Hur får vi x på bara en sida?","You can start that way, but x is still on both sides. How do we get x on one side only?","يمكن البدء هكذا، لكن x ما زال في الطرفين. كيف نجعل x في طرف واحد فقط؟");
 const minusX=T3("Det går, men då blir det minus framför x. Börja med den sida som har minst x.","It works, but then there is a minus in front of x. Start with the side that has fewer x.","هذا ممكن، لكن يصير أمام x إشارة ناقص. ابدأ بالطرف الذي فيه x أقل.");
 /* the answer "2" for 2x: the number is right, the x is missing */
 const withX=(n,h)=>v=>v===String(n)?T3(`Rätt antal, men det är x vi räknar. Skriv ${n}x.`,`The right number, but we are counting x. Write ${n}x.`,`العدد صحيح، لكننا نعدّ x. اكتب ${n}x.`):h;
 const b1=writeBoard({turns:true,gaps:[1.15,1.35],say:T3("Här finns x på båda sidor av likhetstecknet. Du löser ekvationen, ett steg i taget.","Here x is on both sides of the equals sign. You solve the equation, one step at a time.","هنا x موجود في طرفي علامة المساواة. أنت من يحل المعادلة، خطوة بعد خطوة."),
  run:async B=>{await B.eq(["3x","+ 2"],["x","+ 8"]);await B.ring("l0","r0");
   await B.choose(T3("x finns på båda sidor. Vi vill ha x på bara en sida. Vad gör vi på båda sidor?","x is on both sides. We want x on one side only. What do we do to both sides?","x موجود في الطرفين، ونريده في طرف واحد فقط. ماذا نفعل في الطرفين؟"),
    [{t:"− 2",l:["3x"],r:["x","+ 6"],why:both},{t:"− x",ok:1},{t:"− 3x",l:["2"],r:["− 2x","+ 8"],why:minusX}]);
   await B.note("− x");await B.words(T3("Ta bort x från båda sidor. De är fortfarande lika.","Take x away from both sides. They are still equal.","نحذف x من الطرفين، فيبقيان متساويين."));
   await B.next(["3x<l0","+ 2<l1","− x!"],["x<r0","+ 8<r1","− x!"]);
   const L0=T3("Det där är vänster sida. Titta till höger om likhetstecknet.","That is the left side. Look to the right of the equals sign.","هذا هو الطرف الأيسر. انظر إلى يمين علامة المساواة.");
   await B.tap(T3("Titta på höger sida. Vilka två termer blir 0 tillsammans?","Look at the right side. Which two terms make 0 together?","انظر إلى الطرف الأيمن. أي حدّين مجموعهما 0؟"),["r0","r2"],
    {why:{l0:L0,l1:L0,l2:L0},hint:T3("8 är ett tal och kan inte ta ut ett x. Leta efter två termer med x.","8 is a number and can't cancel an x. Look for two terms with x.","8 عدد ولا يلغي x. ابحث عن حدّين فيهما x.")});
   await B.strike("r0","r2");await B.words(T3("Höger: x − x = 0, så vi kan stryka båda.","Right: x − x = 0, so we can cross out both.","اليمين: x − x = 0، لذلك نشطبهما."));
   await B.next(["2x?<l0,l2","+ 2<l1"],["8<r1"],{l0:{q:T3("Räkna ihop x-termerna på vänster sida. Vad blir 3x − x?","Add up the x on the left side. What is 3x − x?","اجمع حدود x في الطرف الأيسر. كم 3x − x؟"),
    hint:withX(2,T3("Du har tre x och tar bort ett x. Hur många x är kvar?","You have three x and take one x away. How many x are left?","لديك ثلاثة x وحذفت x واحدًا. كم x بقي؟"))}});
   await B.words(T3("Vänster: 3x − x = 2x. Nu finns x bara på en sida.","Left: 3x − x = 2x. Now x is on one side only.","اليسار: 3x − x = 2x. الآن x في طرف واحد فقط."));
   B.tell(T3("Bra! Nu finns x bara till vänster: 2x + 2 = 8. Nästa steg är att få x ensamt.","Good! Now x is only on the left: 2x + 2 = 8. The next step is to get x alone.","أحسنت! الآن x في اليسار فقط: 2x + 2 = 8. الخطوة التالية أن يبقى x وحده."))}});
 const b2=writeBoard({turns:true,tail:true,gaps:[1.15,1.35,1.2,1.2],say:T3("Nu ska x bli ensamt på vänster sida.","Now x has to stand alone on the left side.","الآن نريد x وحده في الطرف الأيسر."),
  run:async B=>{const D=DIVS();await B.eq(["2x","+ 2"],["8"]);
   await B.choose(T3("Nu ska x bli ensamt. Vad gör vi först på båda sidor?","Now x has to stand alone. What do we do to both sides first?","نريد x وحده. ماذا نفعل أولًا في الطرفين؟"),
    [{t:"+ 2",l:["2x","+ 4"],r:["10"],why:T3("Rätt räknat, men nu står det + 4 i stället för + 2. Vad är motsatsen till + 2?","Worked out right, but now it says + 4 instead of + 2. What is the opposite of + 2?","الحساب صحيح، لكن صار + 4 بدل + 2. ما عكس + 2؟")},{t:"− 2",ok:1},
     {t:D+" 2",l:["x","+ 1"],r:["4"],why:T3("Det går också, om alla termer delas med 2. Här blir det enklare att först ta bort + 2.","That works too, if every term is divided by 2. Here it is easier to take away + 2 first.","هذا ممكن أيضًا إذا قسمنا كل الحدود على 2. لكن الأسهل هنا أن نحذف + 2 أولًا.")}]);
   await B.note("− 2");await B.words(T3("Motsatsen till + 2 är − 2. Gör det på båda sidor.","The opposite of + 2 is − 2. Do it on both sides.","عكس + 2 هو − 2. نفعل ذلك في الطرفين."));
   await B.next(["2x<l0","+ 2<l1","− 2!"],["8<r0","− 2!"]);
   const R0=T3("8 och − 2 blir inte 0. Titta på vänster sida.","8 and − 2 don't make 0. Look at the left side.","8 و− 2 لا يساويان 0. انظر إلى الطرف الأيسر.");
   await B.tap(T3("Vilka två termer blir 0 tillsammans nu?","Which two terms make 0 together now?","أي حدّين مجموعهما 0 الآن؟"),["l1","l2"],{why:{r0:R0,r1:R0},hint:T3("2x är två x, inte talet 2. Leta efter två tal som tar ut varandra.","2x is two x, not the number 2. Look for two numbers that cancel out.","2x تعني اثنين من x وليس العدد 2. ابحث عن عددين يلغي أحدهما الآخر.")});
   await B.strike("l1","l2");await B.words(T3("Vänster: 2 − 2 = 0, så vi kan stryka båda.","Left: 2 − 2 = 0, so we can cross out both.","اليسار: 2 − 2 = 0، لذلك نشطبهما."));
   await B.next(["2x<l0"],["6?<r0,r1"],{r0:{q:T3("Räkna ut höger sida. Vad blir 8 − 2?","Work out the right side. What is 8 − 2?","احسب الطرف الأيمن. كم 8 − 2؟"),hint:T3("Vänster sida minskade med 2. Då ska höger sida också minska med 2.","The left side went down by 2. So the right side must go down by 2 as well.","نقص الطرف الأيسر 2، فيجب أن ينقص الطرف الأيمن 2 أيضًا.")}});
   await B.choose(T3("2x betyder 2 gånger x. Hur får vi x ensamt?","2x means 2 times x. How do we get x alone?","2x تعني 2 ضرب x. كيف يبقى x وحده؟"),
    [{t:"− 2",l:["2x","− 2"],r:["4"],why:T3("2x betyder 2 gånger x, inte 2 plus x. Vad är motsatsen till gånger 2?","2x means 2 times x, not 2 plus x. What is the opposite of times 2?","2x تعني 2 ضرب x وليس 2 زائد x. ما عكس الضرب في 2؟")},
     {t:MUL()+" 2",l:["4x"],r:["12"],why:T3("Rätt räknat, men nu blev det 4x. Vad är motsatsen till gånger 2?","Worked out right, but now it is 4x. What is the opposite of times 2?","الحساب صحيح، لكنه صار 4x. ما عكس الضرب في 2؟")},{t:D+" 2",ok:1}]);
   await B.note(D+" 2");await B.words(T3("Motsatsen till gånger 2 är att dela med 2.","The opposite of times 2 is dividing by 2.","عكس الضرب في 2 هو القسمة على 2."));
   await B.next(["2x/2<l0"],["6/2<r0"]);await B.shorten("l0");await B.words(T3("2 / 2 = 1, så kvar är bara x.","2 ÷ 2 = 1, so only x is left.","2 ÷ 2 = 1، فيبقى x فقط."));
   await B.next(["x<l0"],["3?<r0"],{r0:{q:T3("Vad blir 6 / 2?","What is 6 ÷ 2?","كم 6 ÷ 2؟"),hint:T3("Dela 6 i två lika stora delar.","Split 6 into two equal parts.","اقسم 6 إلى جزأين متساويين.")}});await B.win();
   await B.type(putIn(3),"3 "+MUL()+" 3 + 2","11",{q:T3(`Stämmer det? Byt ut x mot 3 i den första ekvationen, 3x + 2 = x + 8. Vad blir 3 ${MUL()} 3 + 2?`,`Is it right? Swap x for 3 in the first equation, 3x + 2 = x + 8. What is 3 ${MUL()} 3 + 2?`,`هل الحل صحيح؟ ضع 3 مكان x في المعادلة الأولى 3x + 2 = x + 8. كم 3 ${MUL()} 3 + 2؟`),
     hint:T3("Gånger före plus: 3 gånger 3 är 9. Lägg sedan till 2.","Times before plus: 3 times 3 is 9. Then add 2.","الضرب قبل الجمع: 3 ضرب 3 يساوي 9، ثم أضف 2.")});await B.type(null,"3 + 8","11",{ok:1});
   B.tell(T3("Båda sidor blir 11, så x = 3 är rätt.","Both sides become 11, so x = 3 is right.","الطرفان يساويان 11، إذن x = 3 صحيح."))}});
 const b3=writeBoard({turns:true,tail:true,gaps:[1.6,1.55,1.1],say:T3("Ett snabbare sätt att skriva samma sak: flytta termen till andra sidan och byt tecken.","A quicker way to write the same thing: move the term to the other side and change its sign.","طريقة أسرع لكتابة الشيء نفسه: ننقل الحد إلى الطرف الآخر ونغيّر إشارته."),
  run:async B=>{const D=DIVS();await B.eq(["5x","− 4"],["2x","+ 11"]);await B.words(T3("Flytta en term till andra sidan: +\u00a0blir\u00a0−, −\u00a0blir\u00a0+.","Move a term to the other side: + becomes −, − becomes +.","ننقل الحد إلى الطرف الآخر: + تصبح −، و− تصبح +."));await B.border();await B.next(["5x<l0","− 2x~r0"],["11<r1","+ 4~l1"]);
   await B.drag("l1",T3("Vi samlar x till vänster. Dra 2x över likhetstecknet och se vad som händer med tecknet.","We collect x on the left. Drag 2x over the equals sign and see what happens to its sign.","نجمع x في اليسار. اسحب 2x عبر علامة المساواة ولاحظ ماذا يحدث لإشارته."));
   await B.choose(T3("Det blev − 2x, för vi tar bort 2x från båda sidor. Nu ska − 4 flyttas till höger sida. Vad blir termen då?","It became − 2x, because we take 2x away from both sides. Now − 4 goes to the right. What does it become?","صار − 2x لأننا نحذف 2x من الطرفين. الآن ننقل − 4 إلى اليمين. ماذا يصبح؟"),
    [{t:"− 4",why:T3("Vi vill få bort − 4 på vänster sida, och − 4 + 4 = 0. Vad lägger vi då till på höger sida?","We want − 4 gone from the left, and − 4 + 4 = 0. So what do we add on the right side?","نريد حذف − 4 من اليسار، و− 4 + 4 = 0. فماذا نضيف إلى الطرف الأيمن؟")},{t:"+ 4",ok:1}]);
   await B.hop("r1");await B.words(T3("− 4 + 4 = 0 till vänster, så höger sida får + 4.","− 4 + 4 = 0 on the left, so the right side gets + 4.","− 4 + 4 = 0 في اليسار، فيأخذ الطرف الأيمن + 4."));
   await B.next(["3x?<l0,l1"],["15?<r0,r1"],{l0:{q:T3("Räkna ihop vänster sida. Vad blir 5x − 2x?","Add up the left side. What is 5x − 2x?","احسب الطرف الأيسر. كم 5x − 2x؟"),hint:withX(3,T3("Fem x minus två x. Hur många x är kvar?","Five x minus two x. How many x are left?","خمسة x ناقص اثنين x. كم x بقي؟"))},
     r0:{q:T3("Och höger sida: vad blir 11 + 4?","And the right side: what is 11 + 4?","والطرف الأيمن: كم 11 + 4؟"),hint:T3("11 plus 4. Räkna uppåt från 11.","11 plus 4. Count up from 11.","11 زائد 4. عُدّ صعودًا من 11.")}});
   await B.note(D+" 3");await B.words(T3("3x betyder 3 gånger x. Dela båda sidor med 3.","3x means 3 times x. Divide both sides by 3.","3x تعني 3 ضرب x. نقسم الطرفين على 3."));
   await B.next(["x<l0"],["5?<r0"],{r0:{q:T3("Dela båda sidor med 3. Vad är x?","Divide both sides by 3. What is x?","اقسم الطرفين على 3. كم x؟"),hint:T3("Vilket tal gånger 3 är 15?","Which number times 3 is 15?","أي عدد ضرب 3 يساوي 15؟")}});await B.win();
   await B.type(putIn(5),"5 "+MUL()+" 5 − 4","21");await B.type(null,"2 "+MUL()+" 5 + 11","21",{ok:1});
   B.tell(T3("x = 5. Båda sidor blir 21, så svaret stämmer.","x = 5. Both sides become 21, so the answer is right.","x = 5. الطرفان يساويان 21، إذن الجواب صحيح."))}});
 /* find the mistake: the most common one, a term that changes side but not sign */
 const b5=writeBoard({turns:true,gaps:[1.15,1.15,1.15],head:[T3("Elias har löst en ekvation. Ett steg är fel.","Elias has solved an equation. One step is wrong.","حلّ Elias معادلة، وفي حله خطوة خاطئة.")],say:T3("Elias har löst en ekvation, men ett steg är fel. Läs rad för rad.","Elias has solved an equation, but one step is wrong. Read it line by line.","حلّ Elias معادلة، لكن فيها خطوة خاطئة. اقرأ سطرًا سطرًا."),
  run:async B=>{const D=DIVS();await B.eq(["6x","− 5"],["2x","+ 7"]);await B.eq(["6x","− 2x"],["7","− 5"]);await B.eq(["4x"],["2"]);await B.eq(["x"],["0,5"]);
   await B.find(T3("Ett steg är fel. Jämför varje rad med raden ovanför och tryck på raden där felet uppstår.","One step is wrong. Compare each line with the one above and tap the line where the mistake comes in.","هناك خطوة خاطئة. قارن كل سطر بالسطر الذي فوقه واضغط على السطر الذي ظهر فيه الخطأ."),1,
    [T3("Det är själva uppgiften, så den raden är rätt.","That is the problem itself, so that line is right.","هذه هي المسألة نفسها، فالسطر صحيح."),null,T3("6x − 2x är 4x, och 7 − 5 är 2. Raden är rätt räknad från raden ovanför. Leta högre upp.","6x − 2x is 4x, and 7 − 5 is 2. The line follows from the one above. Look higher up.","6x − 2x يساوي 4x، و7 − 5 يساوي 2. السطر محسوب صحيحًا من السطر السابق. ابحث أعلى."),
     T3(`2 ${D} 4 är 0,5. Raden är rätt räknad från raden ovanför. Leta högre upp.`,`2 ${D} 4 is 0.5. The line follows from the one above. Look higher up.`,`2 ${D} 4 يساوي 0,5. السطر محسوب صحيحًا من السطر السابق. ابحث أعلى.`)]);
   await B.erase(2);await B.ring("r1");
   await B.choose(T3("Rätt rad! 2x bytte tecken, men − 5 gjorde inte det. Vad ska stå i stället för − 5?","The right line! 2x changed its sign, but − 5 did not. What should stand instead of − 5?","السطر الصحيح! 2x غيّر إشارته لكن − 5 لم يغيّرها. ماذا يجب أن يُكتب بدل − 5؟"),
    [{t:"− 7",why:T3("7 stod redan till höger och ska inte ändras. Det är − 5 som har bytt sida.","7 was already on the right and should not change. It is − 5 that has changed side.","7 كان في اليمين أصلًا ولا يتغيّر. الذي انتقل هو − 5.")},{t:"+ 5",ok:1},{t:"0",why:T3("Till vänster blir det 0, för − 5 + 5 = 0. Men + 5 måste också in på höger sida.","On the left it becomes 0, because − 5 + 5 = 0. But + 5 must go in on the right side too.","في اليسار يصبح 0 لأن − 5 + 5 = 0، لكن يجب أن نضيف + 5 إلى الطرف الأيمن أيضًا.")}]);
   await B.erase(1);await B.next(["6x<l0","− 2x<r0"],["7<r1","+ 5~l1"]);await B.hop("r1");await B.words(T3("− 5 byter sida och blir + 5.","− 5 changes side and becomes + 5.","ينتقل − 5 ويصبح + 5."));
   await B.next(["4x<l0,l1"],["12?<r0,r1"],{r0:{q:T3("Räkna klart åt Elias. Vad blir 7 + 5?","Finish it for Elias. What is 7 + 5?","أكمل الحل. كم 7 + 5؟"),hint:T3("Nu är det plus: 7 plus 5.","Now it is plus: 7 plus 5.","الآن جمع: 7 زائد 5.")}});
   await B.note(D+" 4");await B.next(["x<l0"],["3?<r0"],{r0:{q:T3("Dela båda sidor med 4. Vad är x?","Divide both sides by 4. What is x?","اقسم الطرفين على 4. كم x؟"),hint:T3("Vilket tal gånger 4 är 12?","Which number times 4 is 12?","أي عدد ضرب 4 يساوي 12؟")}});await B.win();
   B.tell(T3(`x = 3. Kontroll: 6 ${MUL()} 3 − 5 = 13 och 2 ${MUL()} 3 + 7 = 13. Nu stämmer det.`,`x = 3. Check: 6 ${MUL()} 3 − 5 = 13 and 2 ${MUL()} 3 + 7 = 13. Now it is right.`,`x = 3. التحقق: 6 ${MUL()} 3 − 5 = 13 و2 ${MUL()} 3 + 7 = 13. الآن الحل صحيح.`))}});
 const b4=writeBoard({turns:true,tail:true,gaps:[1.5,1.5,1.1],head:[T3("Spelhall A: 60 kr inträde + 15 kr per spel","Arcade A: 60 kr entry + 15 kr per game","صالة A: 60 كرونة دخول + 15 كرونة لكل لعبة"),T3("Spelhall B: 25 kr per spel","Arcade B: 25 kr per game","صالة B: 25 كرونة لكل لعبة")],
  say:T3("Efter hur många spel kostar hallarna lika mycket?","After how many games do the arcades cost the same?","بعد كم لعبة تتساوى التكلفة في الصالتين؟"),
  run:async B=>{const D=DIVS();
   await B.build({q:T3("Efter hur många spel kostar hallarna lika mycket? Kalla antalet spel för x och bygg ekvationen.","After how many games do the arcades cost the same? Call the number of games x and build the equation.","بعد كم لعبة تتساوى التكلفة؟ سمِّ عدد الألعاب x وكوّن المعادلة."),
    names:[T3("hall A","arcade A","الصالة A"),T3("hall B","arcade B","الصالة B")],l:2,r:1,cards:["15","15x","25","25x","60","60x"],
    ok:v=>{const at=f=>v.map((c,i)=>f(c,i)?i:-1).filter(i=>i>=0);if(v.includes("60x"))return{at:at(c=>c==="60x"),tip:["60"],why:T3("60 kr betalar man bara en gång, oavsett hur många spel man spelar. Ska det stå x efter 60?","You pay 60 kr only once, however many games it is. Should there be an x after 60?","تُدفع 60 كرونة مرة واحدة مهما كان عدد الألعاب. هل نكتب x بعد 60؟")};
     if(v.includes("15")||v.includes("25"))return{at:at(c=>c==="15"||c==="25"),tip:["15x","25x"],why:T3("Priset per spel betalar man för varje spel. Hur skriver man det för x spel?","You pay the price per game for every game. How do you write that for x games?","سعر اللعبة يُدفع عن كل لعبة. كيف نكتبه لعدد x من الألعاب؟")};
     const bad=at((c,i)=>i<2?c==="25x":c!=="25x");return bad.length?{at:bad,tip:["60","15x"],why:T3("Till vänster ska det stå vad hall A kostar, till höger vad hall B kostar.","On the left goes what arcade A costs, on the right what arcade B costs.","في اليسار تكلفة الصالة A، وفي اليمين تكلفة الصالة B.")}:null}});
   await B.eq(["60","+ 15x"],["25x"]);await B.words(T3("x är antalet spel. Samma pris betyder A = B.","x is the number of games. The same price means A = B.","x هو عدد الألعاب. السعر نفسه يعني A = B."));
   await B.choose(T3("Rätt ekvation! x finns på båda sidor. Vad gör vi på båda sidor?","The right equation! x is on both sides. What do we do to both sides?","معادلة صحيحة! x موجود في الطرفين. ماذا نفعل في الطرفين؟"),
    [{t:"− 60",l:["15x"],r:["25x","− 60"],why:both},{t:"− 25x",l:["60","− 10x"],r:["0"],why:minusX},{t:"− 15x",ok:1}]);
   await B.border();await B.next(["60<l0"],["25x<r0","− 15x~l1"]);await B.hop("r1");await B.words(T3("+ 15x byter sida och blir − 15x.","+ 15x changes side and becomes − 15x.","ينتقل + 15x ويصبح − 15x."));
   await B.next(["60<l0"],["10x?<r0,r1"],{r0:{q:T3("Räkna ihop höger sida. Vad blir 25x − 15x?","Add up the right side. What is 25x − 15x?","احسب الطرف الأيمن. كم 25x − 15x؟"),hint:withX(10,T3("25 x minus 15 x. Hur många x är kvar?","25 x minus 15 x. How many x are left?","25 من x ناقص 15 من x. كم x بقي؟"))}});
   await B.note(D+" 10");await B.words(T3("10x betyder 10 gånger x. Dela båda sidor med 10.","10x means 10 times x. Divide both sides by 10.","10x تعني 10 ضرب x. نقسم الطرفين على 10."));
   await B.next(["6?<l0"],["x<r0"],{l0:{q:T3("Dela båda sidor med 10. Hur många spel blir det?","Divide both sides by 10. How many games is it?","اقسم الطرفين على 10. كم لعبة؟"),hint:T3("Vilket tal gånger 10 är 60?","Which number times 10 is 60?","أي عدد ضرب 10 يساوي 60؟")}});await B.win();
   await B.type(putIn(6),"60 + 15 "+MUL()+" 6","150",{q:T3(`Kontrollera: vad kostar 6 spel i hall A? Räkna 60 + 15 ${MUL()} 6.`,`Check: what do 6 games cost in arcade A? Work out 60 + 15 ${MUL()} 6.`,`تحقّق: كم تكلّف 6 ألعاب في الصالة A؟ احسب 60 + 15 ${MUL()} 6.`),hint:T3("Gånger före plus: 15 gånger 6 är 90. Lägg sedan till 60.","Times before plus: 15 times 6 is 90. Then add 60.","الضرب قبل الجمع: 15 ضرب 6 يساوي 90، ثم أضف 60.")});await B.type(null,"25 "+MUL()+" 6","150",{ok:1});
   B.tell(T3("Efter 6 spel kostar båda hallarna 150 kr. Spelar man fler än 6 spel är hall A billigare.","After 6 games both arcades cost 150 kr. If you play more than 6 games, arcade A is cheaper.","بعد 6 ألعاب تكلّف كل صالة 150 كرونة. ومن يلعب أكثر من 6 ألعاب فالصالة A أرخص له."))}});
 /* on their own: every sensible move is there, and the board works out whatever is chosen */
 const b6=writeBoard({turns:true,tail:true,gaps:[1.2,1.2,1.2,1.2],say:T3("Nu löser du en hel ekvation själv.","Now you solve a whole equation on your own.","الآن تحل معادلة كاملة وحدك."),
  ask:T3("Din tur! Du väljer stegen och tavlan räknar. Vad gör du först på båda sidor?","Your turn! You choose the steps and the board works them out. What do you do to both sides first?","دورك! أنت تختار الخطوات والسبورة تحسب. ماذا تفعل أولًا في الطرفين؟"),
  run:async B=>{await B.free({a:4,b:-3,c:1,d:9});await B.win();await B.type(putIn(4),"4 "+MUL()+" 4 − 3","13");await B.type(null,"4 + 9","13",{ok:1});
   B.tell(T3("Du löste ekvationen själv: x = 4. Båda sidor blir 13.","You solved the equation yourself: x = 4. Both sides become 13.","حللت المعادلة بنفسك: x = 4. الطرفان يساويان 13."))}});
 eq.steps=[b1,b2,play,b3,b5,b4,b6];
 eq.rooms=[{icon:"🏫",name:T3("Klassrummet","Classroom","الصف"),at:0},{icon:"🧪",name:T3("Labbet","The lab","المختبر"),at:2}];
 eq.quick=[Q(T3("Lös 5x + 2 = 3x + 10.","Solve 5x + 2 = 3x + 10.","حلّ 5x + 2 = 3x + 10."),[T3("x = 6","x = 6","x = 6"),T3("x = 4","x = 4","x = 4"),T3("x = 2","x = 2","x = 2")],1,T3("2x + 2 = 10, 2x = 8, x = 4.","2x + 2 = 10, 2x = 8, x = 4.","2x + 2 = 10، 2x = 8، x = 4.")),
  Q(T3("Lös 7x = 2x + 25.","Solve 7x = 2x + 25.","حلّ 7x = 2x + 25."),[T3("x = 5","x = 5","x = 5"),T3("x = 25","x = 25","x = 25"),T3("x = 3","x = 3","x = 3")],0,T3("5x = 25, x = 5.","5x = 25, x = 5.","5x = 25، x = 5.")),
  Q(T3("Lös 3x − 4 = x + 6.","Solve 3x − 4 = x + 6.","حلّ 3x − 4 = x + 6."),[T3("x = 1","x = 1","x = 1"),T3("x = 10","x = 10","x = 10"),T3("x = 5","x = 5","x = 5")],2,T3("2x − 4 = 6, 2x = 10, x = 5.","2x − 4 = 6, 2x = 10, x = 5.","2x − 4 = 6، 2x = 10، x = 5."))];
 /* the recap at the end of the lesson: the whole idea in a few lines */
 eq.recap=[T3("Likhetstecknet betyder att båda sidor är värda lika mycket.","The equals sign means that both sides are worth the same.","علامة المساواة تعني أن الطرفين متساويان في القيمة."),
  T3("Gör alltid samma sak på båda sidor, då är de fortfarande lika.","Always do the same thing to both sides, and they are still equal.","افعل دائمًا الشيء نفسه في الطرفين، فيبقيان متساويين."),
  T3("Samla x på ena sidan och talen på den andra.","Collect x on one side and the numbers on the other.","اجمع x في طرف والأعداد في الطرف الآخر."),
  T3("En term som flyttas över likhetstecknet byter tecken: 2x blir − 2x.","A term that crosses the equals sign changes its sign: 2x becomes − 2x.","الحد الذي ينتقل عبر علامة المساواة تتغير إشارته: 2x يصبح − 2x."),
  T3("Dela till sist: 2x = 6 ger x = 3.","Divide at the end: 2x = 6 gives x = 3.","اقسم في النهاية: 2x = 6 يعطي x = 3."),
  T3("Kontrollera genom att sätta in värdet på x på båda sidor: de ska bli lika stora.","Check by putting x into both sides: they must be equal.","تحقّق بالتعويض عن x في الطرفين: يجب أن يتساويا.")];
 eq.mount=ixMount({steps:eq.steps});}

/* ------------------------------------------------------------------ ang7: the laser table */
const rad=a=>a*Math.PI/180,deg=a=>a*180/Math.PI;
const Pt=(cx,cy,r,a)=>[cx+r*Math.cos(rad(a)),cy-r*Math.sin(rad(a))];
const arcD=(cx,cy,r,a1,a2)=>{const [x1,y1]=Pt(cx,cy,r,a1),[x2,y2]=Pt(cx,cy,r,a2);return`M${x1.toFixed(1)},${y1.toFixed(1)}A${r},${r} 0 ${a2-a1>180?1:0} 0 ${x2.toFixed(1)},${y2.toFixed(1)}`};
const LZ={c:"#5ee7ff",p:"#ff7bd5",a:"#ffc857",g:"#6dffb0",w:"#e8eeff"};
/* a laser beam: a soft glow under a bright core */
const beamL=(par,x1,y1,x2,y2,c="w",w=4)=>{const d=`M${x1.toFixed(1)},${y1.toFixed(1)}L${x2.toFixed(1)},${y2.toFixed(1)}`;
 mk("path",{d,stroke:LZ[c],"stroke-width":w*3.2,"stroke-opacity":.35,"stroke-linecap":"round",fill:"none",filter:"url(#lb-glow)"},par);
 return mk("path",{d,stroke:LZ[c],"stroke-width":w,"stroke-linecap":"round",fill:"none"},par)};
/* an angle: a glowing sector and its value in a white pill */
function angMark(par,cx,cy,a1,a2,c,lab,r=44){const e=mk("g",{},par);
 if(Math.abs(a2-a1-90)<.5){const s=r*.6,p1=Pt(cx,cy,s,a1),p2=Pt(cx,cy,s*Math.SQRT2,(a1+a2)/2),p3=Pt(cx,cy,s,a2);mk("path",{d:`M${p1.join(",")}L${p2.join(",")}L${p3.join(",")}`,fill:"none",stroke:LZ[c],"stroke-width":3},e)}
 else mk("path",{d:arcD(cx,cy,r,a1,a2),fill:"none",stroke:LZ[c],"stroke-width":3},e);
 mk("path",{d:`M${cx},${cy}L${Pt(cx,cy,r,a1).join(",")}A${r},${r} 0 0 0 ${Pt(cx,cy,r,a2).join(",")}Z`,fill:LZ[c],"fill-opacity":.22},e);
 const h=(a2-a1)/2,dl=Math.min(112,Math.max(66,30/Math.sin(rad(Math.max(8,Math.min(80,h))))+30)),[x,y]=Pt(cx,cy,dl,(a1+a2)/2);
 const w=lab.length*13+18;mk("rect",{x:x-w/2,y:y-17,width:w,height:34,rx:17,fill:"#ffffff","fill-opacity":.94,stroke:LZ[c],"stroke-width":2.5},e);
 txt(e,lab,x,y+9,24,"#13213f");return e}
/* a glowing handle to drag; .at(x,y) moves it (made once, so a drag in progress keeps its pointer) */
const knob=(par,c="c")=>{const e=mk("g",{class:"lb-knob"},par);mk("circle",{r:32,fill:"transparent"},e);
 mk("circle",{r:24,fill:"none",stroke:LZ[c],"stroke-width":2,class:"lb-pulse"},e);
 mk("circle",{r:15,fill:LZ[c],"fill-opacity":.35,filter:"url(#lb-glow)"},e);mk("circle",{r:11,fill:LZ[c],stroke:"#fff","stroke-width":3},e);
 e.at=(x,y)=>e.setAttribute("transform",`translate(${x.toFixed(1)},${y.toFixed(1)})`);return e};
/* the glass panel's cards: a coloured fact line and a big value */
const card=(c,label,...big)=>`<div class="lp-card" style="--c:${LZ[c]}"><span>${esc(label)}</span>${big.map(b=>`<b>${esc(b)}</b>`).join("")}</div>`;
const goalCard=(goal,won)=>`<div class="lp-goal${won?" win":""}">${won?"✓":"🎯"} ${esc(goal)}</div>`;
const tagH=nr=>`<div class="lp-tag">🔦 ${esc(TT("Laserlabb","Laser lab","مختبر الليزر"))} ${nr}</div>`;

/* 1. two crossing lasers: drag the knob, the four angles follow */
function crossBoard({svg,room,api},goal){const g=g0(svg),C=[280,250],Lg=220;let t=50,won=false;
 const art=mk("g",{},g);let kn;
 function draw(){art.innerHTML="";
  beamL(art,C[0]-Lg,C[1],C[0]+Lg,C[1],"w");const a=Pt(...C,Lg,t),b=Pt(...C,Lg,t+180);beamL(art,b[0],b[1],a[0],a[1],"c");
  const v=Math.round(t),u=180-v;
  angMark(art,...C,0,t,"a",v+"°");angMark(art,...C,t,180,"p",u+"°");angMark(art,...C,180,180+t,"a",v+"°",38);angMark(art,...C,180+t,360,"p",u+"°",38);
  mk("circle",{cx:C[0],cy:C[1],r:5,fill:"#fff"},art);
  room.panel.innerHTML=tagH(1)+card("a",TT("Sidovinklar","Adjacent angles","زاويتان متجاورتان"),`${v}° + ${u}° = 180°`)+
   card("p",TT("Vertikalvinklar","Vertical angles","زاويتان متقابلتان بالرأس"),`${v}° = ${v}°`,`${u}° = ${u}°`)+goalCard(TT(`Mål: ${goal}°`,`Goal: ${goal}°`,`الهدف: ${goal}°`),won);
  kn.at(...a)}
 kn=knob(g);
 draggable(svg,kn,{move:p=>{let a=deg(Math.atan2(C[1]-p.y,p.x-C[0]));if(a<0)a+=180;t=Math.max(12,Math.min(168,a));draw();
   if(!won&&Math.round(t)===goal){won=true;draw();api.say(T3(`Precis ${goal}°! Titta: sidovinkeln blir ${180-goal}°, och vinklarna mitt emot är lika stora.`,`Exactly ${goal}°! Look: the adjacent angle is ${180-goal}°, and the opposite angles are equal.`,`بالضبط ${goal}°! انظر: الزاوية المجاورة ${180-goal}°، والزاويتان المتقابلتان متساويتان.`));api.done()}}});
 draw();return{stop(){}}}

/* 2. two parallel rails and a laser across them: the angles at both crossings stay equal */
function parBoard({svg,room,api},goal){const g=g0(svg),yU=160,yD=340,xc=280;let t=60,won=false,kn;const art=mk("g",{},g);
 function draw(){art.innerHTML="";const dx=(yD-yU)/Math.tan(rad(t)),U=[xc+dx/2,yU],D=[xc-dx/2,yD];
  [yU,yD].forEach(y=>{mk("rect",{x:30,y:y-5,width:500,height:10,rx:5,fill:"url(#lb-metal)"},art)});
  const cx=t<90?54:470;[yU,yD].forEach(y=>mk("path",{d:`M${cx},${y-12}l12,12l-12,12M${cx+14},${y-12}l12,12l-12,12`,stroke:LZ.g,"stroke-width":3,fill:"none"},art));
  const e1=Pt(D[0],D[1],90,t+180),e2=Pt(U[0],U[1],90,t);beamL(art,e1[0],e1[1],e2[0],e2[1],"c");
  const v=Math.round(t);angMark(art,...U,0,t,"a",v+"°",40);angMark(art,...D,0,t,"a",v+"°",40);
  /* the alternate angle below the top rail, with the Z */
  angMark(art,...U,180,180+t,"g",v+"°",32);
  mk("path",{d:`M${U[0]-120},${yU}L${U[0]},${yU}L${D[0]},${yD}L${D[0]+120},${yD}`,stroke:LZ.g,"stroke-width":8,"stroke-opacity":.35,fill:"none","stroke-linejoin":"round",filter:"url(#lb-glow)"},art);
  room.panel.innerHTML=tagH(2)+card("a",TT("Likbelägna vinklar","Corresponding angles","زاويتان متناظرتان"),`${v}° = ${v}°`)+
   card("g",TT("Alternatvinklar (Z)","Alternate angles (Z)","زاويتان متبادلتان (Z)"),`${v}° = ${v}°`)+
   `<p class="lp-note">${esc(TT("Vrid lasern som korsar rälsen.","Turn the laser that crosses the rails.","أدِر الليزر الذي يقطع القضبان."))}</p>`+goalCard(TT(`Mål: ${goal}°`,`Goal: ${goal}°`,`الهدف: ${goal}°`),won);
  kn.at(...e2)}
 kn=knob(g);
 draggable(svg,kn,{move:p=>{const M=[xc,(yU+yD)/2];let a=deg(Math.atan2(M[1]-p.y,p.x-M[0]));if(a<0)a+=180;t=Math.max(25,Math.min(155,a));draw();
   if(!won&&Math.round(t)===goal){won=true;draw();api.say(T3(`${goal}° på båda ställena! Hur du än vrider lasern är de likbelägna vinklarna lika stora, för rälsen är parallell.`,`${goal}° in both places! However you turn the laser, corresponding angles are equal, because the rails are parallel.`,`${goal}° في الموضعين! مهما أدرت الليزر تبقى الزاويتان المتناظرتان متساويتين لأن القضبان متوازية.`));api.done()}}});
 draw();return{stop(){}}}

/* 3. a glass prism: drag its top corner, the three angles change, the sum never does */
function triBoard({svg,room,api}){const g=g0(svg),A0=[70,420],B0=[490,420];let C=[290,170],won=false,kn;const art=mk("g",{},g);
 const angAt=(p,q,r)=>{const a1=deg(Math.atan2(-(q[1]-p[1]),q[0]-p[0])),a2=deg(Math.atan2(-(r[1]-p[1]),r[0]-p[0]));let s=Math.min(a1,a2),e=Math.max(a1,a2);if(e-s>180){const k=s;s=e;e=k+360}return[s,e]};
 function draw(){art.innerHTML="";
  mk("path",{d:`M${A0}L${B0}L${C}Z`,fill:"url(#lb-glass)","fill-opacity":.6,stroke:"none"},art);
  beamL(art,...A0,...B0,"w",3.5);beamL(art,...B0,...C,"w",3.5);beamL(art,...C,...A0,"w",3.5);
  const sa=angAt(A0,B0,C),sb=angAt(B0,A0,C),sc=angAt(C,A0,B0);let a=Math.round(sa[1]-sa[0]),b=Math.round(sb[1]-sb[0]),c=180-a-b;
  angMark(art,...A0,sa[0],sa[1],"a",a+"°",40);angMark(art,...B0,sb[0],sb[1],"p",b+"°",40);angMark(art,...C,sc[0],sc[1],"g",c+"°",36);
  room.panel.innerHTML=tagH(3)+card("w",TT("Vinkelsumman","The angle sum","مجموع الزوايا"),`${a}° + ${b}° + ${c}°`)+
   `<div class="lp-sum">= 180°<small>${esc(TT("alltid!","always!","دائمًا!"))}</small></div>`+goalCard(TT("Mål: 90°","Goal: 90°","الهدف: 90°"),won);
  kn.at(...C);return[a,b,c]}
 kn=knob(g,"g");
 draggable(svg,kn,{move:p=>{C=[Math.max(40,Math.min(520,p.x)),Math.max(60,Math.min(370,p.y))];const abc=draw();
   if(!won&&abc.includes(90)){won=true;draw();api.say(T3("En rätvinklig triangel! De två andra vinklarna blir tillsammans 90°, och summan är fortfarande 180°.","A right-angled triangle! The other two angles add up to 90°, and the sum is still 180°.","مثلث قائم الزاوية! مجموع الزاويتين الأخريين 90°، والمجموع ما زال 180°."));api.done()}}});
 draw();return{stop(){}}}

const ang=LESSONS.find(l=>l.id==="ang7");
if(ang){const th=ang.steps;
 const s1={lab:"laser",say:T3("Välkommen till laserlabbet! Dra den lysande punkten och vrid lasern. Sidovinklarna blir alltid 180° tillsammans. Kan du göra vinkeln exakt 40°?","Welcome to the laser lab! Drag the glowing dot and turn the laser. Adjacent angles always make 180° together. Can you make the angle exactly 40°?","أهلًا بك في مختبر الليزر! اسحب النقطة المضيئة وأدِر الليزر. مجموع الزاويتين المتجاورتين دائمًا 180°. هل تستطيع أن تجعل الزاوية 40° بالضبط؟"),
  task:T3("Gör vinkeln 40°","Make the angle 40°","اجعل الزاوية 40°"),draw:()=>[],ix:c=>crossBoard(c,40)};
 const s2={lab:"laser",say:T3("Vrid lasern som korsar rälsen. Titta på de två gula vinklarna. Gör dem 115°.","Turn the laser that crosses the rails. Watch the two yellow angles. Make them 115°.","أدِر الليزر الذي يقطع القضبان. راقب الزاويتين الصفراوين واجعلهما 115°."),
  task:T3("Gör vinkeln 115°","Make the angle 115°","اجعل الزاوية 115°"),draw:()=>[],ix:c=>parBoard(c,115)};
 const s3={lab:"laser",say:T3("Dra prismans topp vart du vill. Vinklarna ändras, men summan är alltid 180°. Gör en triangel med en rät vinkel.","Drag the top of the prism anywhere. The angles change, but the sum is always 180°. Make a triangle with a right angle.","اسحب رأس المنشور إلى أي مكان. تتغيّر الزوايا لكن مجموعها دائمًا 180°. اصنع مثلثًا فيه زاوية قائمة."),
  task:T3("Gör en rät vinkel","Make a right angle","اصنع زاوية قائمة"),draw:()=>[],ix:c=>triBoard(c)};
 /* a short lesson: two ideas per board, each followed by its lab, and one quick check at the end */
 const c3=check(Q(T3("I en triangel är två vinklar 70° och 65°. Hur stor är den tredje vinkeln?","In a triangle two angles are 70° and 65°. How big is the third angle?","في مثلث زاويتان 70° و65°. كم الزاوية الثالثة؟"),
   [T3("55°","55°","55°"),T3("45°","45°","45°"),T3("35°","35°","35°")],1,
   T3("Alla tre blir 180°: 180° − 70° − 65° = 45°.","All three make 180°: 180° − 70° − 65° = 45°.","الزوايا الثلاث مجموعها 180°: 180° − 70° − 65° = 45°."),
   T3("Vinkelsumman i en triangel är 180°.","The angle sum of a triangle is 180°.","مجموع زوايا المثلث 180°.")));
 ang.steps=[join(th[0],th[1]),s1,join(th[2],th[3]),s2,th[4],s3,c3];
 ang.rooms=[{icon:"🏫",name:T3("Klassrummet","Classroom","الصف"),at:0},{icon:"🧪",name:T3("Labbet","The lab","المختبر"),at:1}];
 ang.quick=[Q(T3("Två sidovinklar: den ena är 120°. Hur stor är den andra?","Two adjacent angles: one is 120°. How big is the other?","زاويتان متجاورتان: إحداهما 120°. كم الأخرى؟"),[T3("60°","60°","60°"),T3("120°","120°","120°"),T3("240°","240°","240°")],0,T3("Sidovinklar blir 180°: 180° − 120° = 60°.","Adjacent angles make 180°: 180° − 120° = 60°.","المتجاورتان مجموعهما 180°: 180° − 120° = 60°.")),
  Q(T3("Två vinklar ligger mitt emot varandra i ett kryss. Den ena är 35°. Den andra?","Two angles are opposite each other in a cross. One is 35°. The other?","زاويتان متقابلتان بالرأس. إحداهما 35°. كم الأخرى؟"),[T3("145°","145°","145°"),T3("55°","55°","55°"),T3("35°","35°","35°")],2,T3("Vertikalvinklar är lika stora.","Vertical angles are equal.","الزاويتان المتقابلتان بالرأس متساويتان.")),
  Q(T3("En triangel har vinklarna 90° och 40°. Den tredje?","A triangle has angles of 90° and 40°. The third?","مثلث فيه زاويتان 90° و40°. كم الثالثة؟"),[T3("50°","50°","50°"),T3("40°","40°","40°"),T3("90°","90°","90°")],0,T3("180° − 90° − 40° = 50°.","180° − 90° − 40° = 50°.","180° − 90° − 40° = 50°."))];
 ang.recap=[T3("Sidovinklar ligger bredvid varandra på en rak linje och blir tillsammans 180°.","Adjacent angles sit side by side on a straight line and add up to 180°.","الزاويتان المتجاورتان على مستقيم واحد مجموعهما 180°."),
  T3("Vertikalvinklar ligger mitt emot varandra och är alltid lika stora.","Vertical angles are opposite each other and always equal.","الزاويتان المتقابلتان بالرأس متساويتان دائمًا."),
  T3("När en linje korsar två parallella linjer är likbelägna vinklar lika stora.","When a line crosses two parallel lines, corresponding angles are equal.","عندما يقطع مستقيم مستقيمين متوازيين تكون الزوايا المتناظرة متساوية."),
  T3("Alternatvinklar bildar ett Z och är också lika stora.","Alternate angles make a Z and are equal too.","الزوايا المتبادلة تشكّل حرف Z وهي متساوية أيضًا."),
  T3("Vinkelsumman i en triangel är alltid 180°.","The angles of a triangle always add up to 180°.","مجموع زوايا المثلث دائمًا 180°."),
  T3("Kombinera reglerna steg för steg för att hitta en okänd vinkel.","Combine the rules step by step to find an unknown angle.","اجمع القواعد خطوة خطوة لتجد زاوية مجهولة.")];
 ang.mount=ixMount({steps:ang.steps});}
}
