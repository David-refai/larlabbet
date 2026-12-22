import {DIVS,L,LESSONS,REDUCED,esc,ixMount,quizCard,svgPoint,t3} from "../../legacy/core.js";
import {glassBoard} from "../../legacy/glass3d.js";
/* ===== y7x.js ===== */
/* =====================================================================
   YEAR 7, the lab (Labbet, 2026-12): each lesson has two rooms.
   - Klassrummet: the theory. eq7 plays on the glass stage (legacy/glass3d.js), ang7 on the whiteboard.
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
if(eq){const S1={bL:3,nL:2,bR:1,nR:8};
 const play={lab:"bench",say:T3("Nu gör du det själv! Vi vill veta vad ett x väger, och då får x bara finnas på en sida. Ta bort x-påsen till höger och se vad som händer.",
   "Now you do it! We want to know what one x weighs, and then x may be on one side only. Take away the x bag on the right and see what happens.",
   "الآن دورك! نريد أن نعرف كم يزن x واحد، لذلك يجب أن يكون x في طرف واحد فقط. احذف كيس x من اليمين وانظر ماذا يحدث."),
  task:T3("Få x ensamt på ena sidan","Get x alone on one side","اجعل x وحده في طرف"),
  draw:()=>[],ix:ctx=>scaleBoard(ctx,S1,3,1)};
 /* a short lesson (David 2026-12-20: too many small steps): the idea, the lab, then each new idea with a quick check right after it */
 const c1=check(Q(T3("Lös 4x − 3 = x + 9.","Solve 4x − 3 = x + 9.","حلّ 4x − 3 = x + 9."),[T3("x = 4","x = 4","x = 4"),T3("x = 2","x = 2","x = 2"),T3("x = 6","x = 6","x = 6")],0,
   T3("Dra bort x: 3x − 3 = 9. Lägg till 3: 3x = 12. Dela med 3: x = 4.","Subtract x: 3x − 3 = 9. Add 3: 3x = 12. Divide by 3: x = 4.","اطرح x: 3x − 3 = 9. أضف 3: 3x = 12. اقسم على 3: x = 4."),
   T3("Börja med att dra bort x från båda sidor.","Start by subtracting x from both sides.","ابدأ بطرح x من الطرفين.")));
 const c2=check(Q(T3("Gym A: 200 kr i avgift + 50 kr per gång. Gym B: 90 kr per gång. Vilken ekvation visar när de kostar lika?","Gym A: a 200 kr fee + 50 kr per visit. Gym B: 90 kr per visit. Which equation shows when they cost the same?","النادي A: رسوم 200 كرونة و50 كرونة لكل زيارة. النادي B: 90 كرونة لكل زيارة. أي معادلة تبيّن متى تتساوى التكلفة؟"),
   [T3("200x + 50 = 90","200x + 50 = 90","200x + 50 = 90"),T3("200 + 50x = 90x","200 + 50x = 90x","200 + 50x = 90x"),T3("250x = 90x","250x = 90x","250x = 90x")],1,
   T3("Avgiften betalas en gång, 50 kr för varje gång x. Lös den: 200 = 40x, x = 5 gånger.","The fee is paid once, 50 kr for each visit x. Solve it: 200 = 40x, x = 5 visits.","الرسوم تُدفع مرة واحدة، و50 كرونة لكل زيارة x. الحل: 200 = 40x، إذن x = 5 زيارات."),
   T3("Vad betalar man bara en gång, och vad betalar man för varje gång?","What do you pay only once, and what for every visit?","ما الذي يُدفع مرة واحدة، وما الذي يُدفع لكل زيارة؟")));
 /* the theory on the glass stage (David 2026-12-22): the pupil sees the x tiles cancel, join and be shared out; no pen */
 const b1=glassBoard({say:T3("En ekvation är som en våg: båda sidor väger lika mycket.","An equation is like a balance: both sides weigh the same.","المعادلة مثل الميزان: الطرفان لهما الوزن نفسه."),
  run:async G=>{await G.show(["3x","+ 2"],["x","+ 8"]);G.line();await G.wait(1600);
   await G.say(T3("x är ett hemligt tal. Vi vill ha x på bara en sida, så att vi kan räkna ut det.","x is a secret number. We want x on one side only, so that we can work it out.","x عدد مخفي. نريد x في طرف واحد فقط حتى نستطيع حسابه."));
   await G.split("l",0,["x","x","x"]);await G.say(T3("3x är tre x: x + x + x.","3x is three x: x + x + x.","3x هي ثلاثة x: x + x + x."));
   await G.say(T3("Vad händer om vi tar bort x bara till höger?","What happens if we take x off the right side only?","ماذا يحدث إذا حذفنا x من اليمين فقط؟"));await G.cancel({label:"− x",r:0});G.tip(-1);
   await G.say(T3("Det tippar! Höger sida blev ett x lättare, så sidorna är inte lika längre.","It tips! The right side is one x lighter, so the sides are not equal any more.","مال الميزان! صار الطرف الأيمن أخفّ بمقدار x، فلم يعد الطرفان متساويين."));
   G.move("− x");await G.say(T3("Ta bort ett x till vänster också. Alla x väger lika mycket.","Take one x off the left side too. Every x weighs the same.","احذف x واحدًا من اليسار أيضًا. كل x له الوزن نفسه."));await G.cancel({label:"− x",l:2});G.tip(0);
   await G.say(T3("Jämnt igen! Därför gör vi alltid samma sak på båda sidor.","Level again! That is why we always do the same thing to both sides.","عاد التوازن! لهذا نفعل دائمًا الشيء نفسه في الطرفين."));
   await G.join("l",0,2,"2x");G.line();await G.say(T3("Två x är kvar till vänster och inget x till höger: 2x + 2 = 8.","Two x are left on the left side and no x on the right: 2x + 2 = 8.","بقي اثنان من x في اليسار ولا يوجد x في اليمين: 2x + 2 = 8."))}});
 const b2=glassBoard({say:T3("x är inte ensamt än: talet 2 står bredvid 2x.","x is not alone yet: the number 2 stands next to 2x.","x ليس وحده بعد: العدد 2 يقف بجانب 2x."),
  run:async G=>{await G.show(["2x","+ 2"],["8"]);G.line();await G.wait(1500);
   await G.split("r",0,["6","2"]);await G.say(T3("8 är samma sak som 6 + 2. Då ser vi vad som kan tas bort.","8 is the same as 6 + 2. Now we see what can be taken away.","8 هي نفسها 6 + 2. الآن نرى ما يمكن حذفه."));
   G.move("− 2");await G.say(T3("Ta bort 2 från båda sidor, så är det fortfarande jämnt.","Take 2 off both sides, and it stays level.","احذف 2 من الطرفين فيبقى التوازن."));await G.cancel({label:"− 2",l:1,r:1});G.line();
   G.move(DIVS()+" 2");await G.say(T3("Två x väger 6. Hur mycket väger ett x? Dela båda sidor i två lika delar.","Two x weigh 6. How much does one x weigh? Share both sides into two equal parts.","اثنان من x يزنان 6. كم يزن x واحد؟ قسّم الطرفين إلى جزأين متساويين."));await G.share(2,"x","3");G.line();G.win();
   await G.say(T3("x = 3. Kontroll: 3 · 3 + 2 = 11 och 3 + 8 = 11. Det stämmer!","x = 3. Check: 3 · 3 + 2 = 11 and 3 + 8 = 11. It works!","x = 3. للتحقق: 3 · 3 + 2 = 11 و 3 + 8 = 11. صحيح!"))}});
 const b3=glassBoard({say:T3("Samma sätt med större tal, och nu med ett minus.","The same way with bigger numbers, and now with a minus.","الطريقة نفسها بأعداد أكبر، ومع إشارة ناقص."),
  run:async G=>{await G.show(["5x","− 4"],["2x","+ 11"]);G.line();await G.wait(1200);
   await G.split("l",0,["3x","2x"]);await G.say(T3("Höger sida har minst x: 2x. Dela 5x i 3x + 2x, så hittar vi 2x på båda sidor.","The right side has fewer x: 2x. Split 5x into 3x + 2x, and we find 2x on both sides.","الطرف الأيمن فيه x أقل: 2x. نقسم 5x إلى 3x + 2x فنجد 2x في الطرفين."));
   G.move("− 2x");await G.cancel({label:"− 2x",l:1,r:0});G.line();
   G.move("+ 4");await G.say(T3("Hur blir vi av med − 4? Vi lägger till 4, för − 4 + 4 = 0. Och samma sak till höger.","How do we get rid of − 4? We add 4, because − 4 + 4 = 0. And the same on the right.","كيف نتخلّص من − 4؟ نضيف 4 لأن − 4 + 4 = 0. ونفعل الشيء نفسه في اليمين."));await G.cancel({label:"+ 4",l:1,r:null});await G.wait(500);await G.join("r",0,2,"15");G.line();
   G.move(DIVS()+" 3");await G.say(T3("Tre x väger 15. Dela båda sidor i tre lika delar.","Three x weigh 15. Share both sides into three equal parts.","ثلاثة x تزن 15. قسّم الطرفين إلى ثلاثة أجزاء متساوية."));await G.share(3,"x","5");G.line();G.win();
   await G.say(T3("x = 5. Kontroll: 5 · 5 − 4 = 21 och 2 · 5 + 11 = 21.","x = 5. Check: 5 · 5 − 4 = 21 and 2 · 5 + 11 = 21.","x = 5. للتحقق: 5 · 5 − 4 = 21 و 2 · 5 + 11 = 21."))}});
 const b4=glassBoard({say:T3("Efter hur många spel x kostar hallarna lika mycket?","After how many games x do the arcades cost the same?","بعد كم لعبة x تتساوى تكلفة الصالتين؟"),
  cards:[[T3("Spelhall A","Arcade A","صالة A"),T3("60 kr inträde + 15 kr per spel","60 kr entry + 15 kr per game","60 كرونة دخول + 15 كرونة لكل لعبة")],[T3("Spelhall B","Arcade B","صالة B"),T3("25 kr per spel","25 kr per game","25 كرونة لكل لعبة")]],
  run:async G=>{await G.show(["60","15x"],["25x"]);G.line();await G.wait(2200);
   await G.split("r",0,["10x","15x"]);await G.say(T3("Vänster sida har minst x: 15x. Dela 25x i 10x + 15x och ta bort 15x från båda sidor.","The left side has fewer x: 15x. Split 25x into 10x + 15x and take 15x off both sides.","الطرف الأيسر فيه x أقل: 15x. نقسم 25x إلى 10x + 15x ونحذف 15x من الطرفين."));
   G.move("− 15x");await G.cancel({label:"− 15x",l:1,r:1});G.line();
   G.move(DIVS()+" 10");await G.say(T3("Tio x är 60. Dela båda sidor med 10.","Ten x are 60. Divide both sides by 10.","عشرة x تساوي 60. اقسم الطرفين على 10."));await Promise.all([G.set("l",0,"6"),G.set("r",0,"x")]);await G.wait(500);await G.flip();G.line();G.win();
   await G.say(T3("x = 6. Efter 6 spel kostar båda hallarna 150 kr.","x = 6. After 6 games both arcades cost 150 kr.","x = 6. بعد 6 ألعاب تكلّف الصالتان 150 كرونة."))}});
 eq.steps=[b1,b2,play,b3,c1,b4,c2];
 eq.rooms=[{icon:"🏫",name:T3("Klassrummet","Classroom","الصف"),at:0},{icon:"🧪",name:T3("Labbet","The lab","المختبر"),at:2}];
 eq.quick=[Q(T3("Lös 5x + 2 = 3x + 10.","Solve 5x + 2 = 3x + 10.","حلّ 5x + 2 = 3x + 10."),[T3("x = 6","x = 6","x = 6"),T3("x = 4","x = 4","x = 4"),T3("x = 2","x = 2","x = 2")],1,T3("2x + 2 = 10, 2x = 8, x = 4.","2x + 2 = 10, 2x = 8, x = 4.","2x + 2 = 10، 2x = 8، x = 4.")),
  Q(T3("Lös 7x = 2x + 25.","Solve 7x = 2x + 25.","حلّ 7x = 2x + 25."),[T3("x = 5","x = 5","x = 5"),T3("x = 25","x = 25","x = 25"),T3("x = 3","x = 3","x = 3")],0,T3("5x = 25, x = 5.","5x = 25, x = 5.","5x = 25، x = 5.")),
  Q(T3("Lös 3x − 4 = x + 6.","Solve 3x − 4 = x + 6.","حلّ 3x − 4 = x + 6."),[T3("x = 1","x = 1","x = 1"),T3("x = 10","x = 10","x = 10"),T3("x = 5","x = 5","x = 5")],2,T3("2x − 4 = 6, 2x = 10, x = 5.","2x − 4 = 6, 2x = 10, x = 5.","2x − 4 = 6، 2x = 10، x = 5."))];
 /* the recap at the end of the lesson: the whole idea in a few lines */
 eq.recap=[T3("En ekvation är som en våg: båda sidor väger lika mycket.","An equation is like a balance: both sides weigh the same.","المعادلة مثل الميزان: الطرفان يزنان الشيء نفسه."),
  T3("Gör alltid samma sak på båda sidor, då är vågen kvar i balans.","Always do the same thing to both sides, and the balance stays level.","افعل دائمًا الشيء نفسه في الطرفين، فيبقى الميزان متوازنًا."),
  T3("Samla x på ena sidan: ta bort det minsta antalet x från båda sidor.","Collect x on one side: take the smaller number of x off both sides.","اجمع x في طرف واحد: أزل العدد الأصغر من x من الطرفين."),
  T3("Ta sedan bort talen, så att x står ensamt med sina tal.","Then take away the numbers, so x stands alone with its numbers.","ثم أزل الأعداد حتى يبقى x وحده."),
  T3("Dela till sist: 2x = 6 ger x = 3.","Divide at the end: 2x = 6 gives x = 3.","اقسم في النهاية: 2x = 6 يعطي x = 3."),
  T3("Kontrollera genom att sätta in x i båda sidor: de ska bli lika.","Check by putting x into both sides: they must be equal.","تحقّق بالتعويض عن x في الطرفين: يجب أن يتساويا.")];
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
