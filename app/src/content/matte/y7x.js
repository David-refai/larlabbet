import {A,DIVS,L,LESSONS,MK,R,REDUCED,ixMount,svgPoint,t3} from "../../legacy/core.js";
/* ===== y7x.js ===== */
/* =====================================================================
   YEAR 7, interactive boards (2026-12): tools the pupil drags and moves on the whiteboard,
   and a solution path the pen writes while the pupil works.
   - eq7: a live balance scale. Drag bags (x) and blocks off the pans; the beam tips when the
     sides are not equal, and every balanced step is written as an equation line with its move.
     Then share the blocks out between the bags: x = 3.
   - ang7: drag the lines. Adjacent angles always add to 180°, corresponding angles stay equal,
     and a triangle's angles always add to 180°, whatever shape you drag it into.
   The steps replace or join the lessons' existing scenes (ixMount in core.js).
   ===================================================================== */
{
const NSV="http://www.w3.org/2000/svg";
const mk=(tag,at,par)=>{const e=document.createElementNS(NSV,tag);for(const k in at)e.setAttribute(k,at[k]);if(par)par.appendChild(e);return e};
const txt=(par,s,x,y,size,c="k",anc="middle",extra={})=>{const e=mk("text",Object.assign({x,y,"font-size":size,fill:MK[c]||c,"text-anchor":anc},extra),par);e.textContent=s;return e};
/* the live layer sits under the pen, over the ink */
const layer=svg=>{const g=mk("g",{class:"ix"});svg.insertBefore(g,svg.querySelector("#pen"));return g};
/* drag with pointer capture; returns false from start() to refuse. A tap (no real move) calls tap(). */
function draggable(svg,el,{start,move,end,tap}){let on=false,p0=null,moved=false;
 el.classList.add("drag");
 el.addEventListener("pointerdown",e=>{if(start&&start(e)===false)return;on=true;moved=false;p0=svgPoint(svg,e);try{el.setPointerCapture(e.pointerId)}catch(x){}el.classList.add("hot");e.preventDefault();e.stopPropagation()});
 el.addEventListener("pointermove",e=>{if(!on)return;const p=svgPoint(svg,e);if(Math.hypot(p.x-p0.x,p.y-p0.y)>6)moved=true;if(moved&&move)move(p,p0)});
 const fin=e=>{if(!on)return;on=false;el.classList.remove("hot");const p=svgPoint(svg,e);if(!moved&&tap)tap(p);else if(end)end(p,p0)};
 el.addEventListener("pointerup",fin);el.addEventListener("pointercancel",fin)}
const tw=(s,size)=>String(s).length*size*.44;
const T3=(sv,en,ar)=>t3(sv,en,ar);

/* ------------------------------------------------------------------ eq7: the balance scale */
const PX=290,PY=228,ARM=196;          /* pivot and half beam */
const bagD="M-8,-44C-27,-36 -25,-3 -8,0H8C25,-3 27,-36 8,-44Z";
const term=(b,n)=>{const p=[];if(b)p.push(b===1?"x":b+"x");if(n)p.push(String(n));return p.length?p.join(" + "):"0"};
const eqS=s=>`${term(s.bL,s.nL)} = ${term(s.bR,s.nR)}`;
/* items on a pan: bags first, then blocks, in rows of the pan's width (local x around the pan centre, y up from the pan) */
function layout(b,n){const o=[];let x=-78,y=0,rowH=0;const put=(w,h,kind)=>{if(x+w>80){x=-78;y-=rowH+4;rowH=0}o.push({kind,x:x+w/2,y});x+=w+4;rowH=Math.max(rowH,h)};
 for(let i=0;i<b;i++)put(36,46,"bag");for(let i=0;i<n;i++)put(26,26,"blk");return o}
function scaleBoard({svg,wb,api},start,w=3){const wt=(b,n)=>b*w+n;
 const g=layer(svg),S0=Object.assign({},start);let s=Object.assign({},start),ang=0,vel=0,raf=0,dead=false,phase=1,lines=[eqS(s)],busy=false;
 const goalTip=()=>Math.max(-13,Math.min(13,(wt(s.bR,s.nR)-wt(s.bL,s.nL))*2.2));
 /* the fixed parts: the stand and the base */
 const stand=mk("g",{},g);
 mk("path",{d:R.line(PX,PY+6,PX,430,.3)+R.line(PX-70,440,PX+70,440,.3)+`M${PX-26},440L${PX},${PY+30}L${PX+26},440`,fill:"none",stroke:MK.k,"stroke-width":4.5,"stroke-linecap":"round","stroke-linejoin":"round"},stand);
 const beam=mk("g",{},g),panL=mk("g",{},g),panR=mk("g",{},g);
 mk("path",{d:R.line(PX-ARM-8,PY,PX+ARM+8,PY,.4),stroke:MK.k,"stroke-width":6,"stroke-linecap":"round",fill:"none"},beam);
 mk("circle",{cx:PX,cy:PY,r:9,fill:"#fff",stroke:MK.k,"stroke-width":4},beam);
 const needle=mk("path",{d:`M${PX},${PY-8}V${PY-46}`,stroke:MK.r,"stroke-width":4,"stroke-linecap":"round"},beam);
 const panShape=par=>{mk("path",{d:"M-70,-112L-86,0M70,-112L86,0",stroke:"#9aa8c4","stroke-width":2.5},par);
  mk("path",{d:"M-92,0Q0,34 92,0Z",fill:"#eef2f7",stroke:MK.k,"stroke-width":4,"stroke-linejoin":"round"},par);mk("circle",{cx:0,cy:-112,r:4,fill:MK.k},par)};
 panShape(panL);panShape(panR);
 const itemsL=mk("g",{},panL),itemsR=mk("g",{},panR);
 const eqT=txt(g,"",PX,64,44,"k");
 const hint=txt(g,"",PX,108,30,"r"),hint2=txt(g,"",PX,140,22,"r");
 const setHint=(a,b="")=>{hint.textContent=a;hint2.textContent=b};
 /* the solution path: the pen writes each balanced step on the right */
 const PATHX=672;
 const GAP=48,rowY=()=>118+(lines.length-1)*GAP;
 const write=async(line,move)=>{busy=true;if(lines.length>8){wb.clear();await wb.run([...firstDraw(null,lines[lines.length-2])],true);lines=[lines[lines.length-2],line]}const y=rowY(),o=[];
  if(move)o.push(A.tx(move,792,y-26,26,"r","end"));o.push(A.tx(line,PATHX,y,34,"k"));await wb.run(o);busy=false};
 const ends=()=>{const r=ang*Math.PI/180,c=Math.cos(r),si=Math.sin(r);return[[PX-ARM*c,PY-ARM*si],[PX+ARM*c,PY+ARM*si]]};
 function place(){const [l,r]=ends();beam.setAttribute("transform",`rotate(${ang.toFixed(2)} ${PX} ${PY})`);
  panL.setAttribute("transform",`translate(${l[0].toFixed(1)},${(l[1]+112).toFixed(1)})`);panR.setAttribute("transform",`translate(${r[0].toFixed(1)},${(r[1]+112).toFixed(1)})`)}
 function anim(){const t=goalTip();vel+=(t-ang)*.07;vel*=.83;ang+=vel;place();if(Math.abs(t-ang)>.02||Math.abs(vel)>.02)raf=requestAnimationFrame(anim);else{ang=t;place();raf=0}}
 const kick=()=>{if(REDUCED){ang=goalTip();place();return}if(!raf)raf=requestAnimationFrame(anim)};
 function item(par,it,side){const e=mk("g",{transform:`translate(${it.x},${it.y-2})`},par);
  if(it.kind==="bag"){mk("path",{d:bagD,fill:"rgba(34,87,201,.14)",stroke:MK.b,"stroke-width":3.5,"stroke-linejoin":"round"},e);mk("path",{d:"M-9,-44L9,-44",stroke:MK.b,"stroke-width":3.5,"stroke-linecap":"round"},e);txt(e,"x",0,-12,26,"b")}
  else mk("rect",{x:-13,y:-26,width:26,height:26,rx:3,fill:"rgba(30,158,90,.14)",stroke:MK.g,"stroke-width":3},e);
  mk("rect",{x:-20,y:it.kind==="bag"?-50:-32,width:40,height:it.kind==="bag"?54:38,fill:"transparent"},e);
  draggable(svg,e,{start:()=>{if(phase!==1||busy||dead)return false;e.parentNode.appendChild(e)},
   move:(p,p0)=>{e.setAttribute("transform",`translate(${it.x+(p.x-p0.x)},${it.y-2+(p.y-p0.y)})`)},
   end:(p,p0)=>{const far=Math.hypot(p.x-p0.x,p.y-p0.y)>70;if(far)take(side,it.kind,e);else e.setAttribute("transform",`translate(${it.x},${it.y-2})`)},
   tap:()=>take(side,it.kind,e)});
  return e}
 function draw(){itemsL.innerHTML="";itemsR.innerHTML="";layout(s.bL,s.nL).forEach(it=>item(itemsL,it,"L"));layout(s.bR,s.nR).forEach(it=>item(itemsR,it,"R"));
  const bal=wt(s.bL,s.nL)===wt(s.bR,s.nR);eqT.textContent=bal?eqS(s):eqS(s).replace("=","≠");eqT.setAttribute("fill",bal?MK.k:MK.r);
  needle.setAttribute("stroke",bal?MK.g:MK.r)}
 let last=Object.assign({},s);
 async function take(side,kind,e){if(phase!==1||busy||dead)return;
  e.style.transition="transform .25s, opacity .25s";e.style.opacity="0";
  if(kind==="bag")s[side==="L"?"bL":"bR"]--;else s[side==="L"?"nL":"nR"]--;
  await new Promise(r=>setTimeout(r,REDUCED?0:180));draw();kick();
  const bal=wt(s.bL,s.nL)===wt(s.bR,s.nR);
  if(!s.bL&&!s.bR){dead=true;setHint("");api.say(T3("Oj, nu finns det inget x kvar att räkna ut! Tryck på Börja om.","Oops, there is no x left to find! Press Start again.","لم يبقَ x! اضغط «ابدأ من جديد»."));return}
  if(!bal){setHint(L(T3("Vågen tippar!","The scales tip!","الميزان يميل!")),L(T3("Ta bort samma sak på andra sidan.","Take the same off the other side.","أزل الشيء نفسه من الكفّة الأخرى.")));return}
  setHint("");
  /* balanced again: write the step and the move that got us here */
  const db=last.bL-s.bL,dn=last.nL-s.nL,mv=[db?`− ${db===1?"x":db+"x"}`:"",dn?`− ${dn}`:""].filter(Boolean).join(" ");last=Object.assign({},s);lines.push(eqS(s));
  await write(eqS(s),mv);
  const onlyL=s.bL>0&&!s.nL&&!s.bR,onlyR=s.bR>0&&!s.nR&&!s.bL;
  if(onlyL||onlyR){const k=onlyL?s.bL:s.bR,m=onlyL?s.nR:s.nL;
   if(k===1){done(m);return}
   api.say(T3(`Bra! ${k}x = ${m}. Nu delar vi upp klossarna: dra dem till påsarna så att varje påse får lika många.`,`Good! ${k}x = ${m}. Now share out the blocks: drag them to the bags so each bag gets the same number.`,`أحسنت! ${k}x = ${m}. الآن وزّع المكعبات: اسحبها إلى الأكياس بحيث يأخذ كل كيس العدد نفسه.`));
   api.task(T3("Fördela klossarna lika","Share the blocks equally","وزّع المكعبات بالتساوي"));share(k,m)}
  else api.say(T3("Vågen väger lika igen. Pennan skriver steget. Fortsätt tills x står ensamt på ena sidan.","The scales balance again. The pen writes the step. Go on until x is alone on one side.","الميزان متوازن من جديد، والقلم يكتب الخطوة. تابع حتى يبقى x وحده في طرف."))}
 /* phase 2: share m blocks between k bags */
 function share(k,m){phase=2;const sh=mk("g",{"data-share":"1"},g);stand.style.opacity=beam.style.opacity=panL.style.opacity=panR.style.opacity=".12";eqT.textContent=`${k}x = ${m}`;
  const BX=i=>PX+(i-(k-1)/2)*Math.min(130,440/k),groups=[...Array(k)].map(()=>[]);
  for(let i=0;i<k;i++){const e=mk("g",{transform:`translate(${BX(i)},190)`},sh);mk("path",{d:bagD,fill:"rgba(34,87,201,.14)",stroke:MK.b,"stroke-width":3.5},e);txt(e,"x",0,-12,26,"b");mk("path",{d:`M-40,14H40`,stroke:"#9aa8c4","stroke-width":2,"stroke-dasharray":"6 6"},e)}
  const pile=[...Array(m)].map((_,j)=>({j,g:-1}));
  const posOf=b=>{if(b.g<0){const idx=pile.filter(q=>q.g<0).indexOf(b);return[PX-((Math.min(m,10)-1)/2)*32+(idx%10)*32,420-Math.floor(idx/10)*32]}
   const idx=groups[b.g].indexOf(b);return[BX(b.g)+(idx%2?16:-16),236+Math.floor(idx/2)*32]};
  const els=pile.map(b=>{const e=mk("g",{},sh);mk("rect",{x:-13,y:-13,width:26,height:26,rx:3,fill:"rgba(30,158,90,.16)",stroke:MK.g,"stroke-width":3},e);mk("rect",{x:-18,y:-18,width:36,height:36,fill:"transparent"},e);b.e=e;
   draggable(svg,e,{start:()=>{if(phase!==2)return false;sh.appendChild(e)},move:p=>e.setAttribute("transform",`translate(${p.x},${p.y})`),
    end:p=>{let best=-1,bd=1e9;for(let i=0;i<k;i++){const d=Math.abs(p.x-BX(i))+Math.max(0,140-p.y)*.5;if(d<bd&&p.y<380){bd=d;best=i}}
     if(b.g>=0)groups[b.g].splice(groups[b.g].indexOf(b),1);b.g=bd<90?best:-1;if(b.g>=0)groups[b.g].push(b);lay();check()}});return e});
  function lay(){els.forEach(e=>e.style.transition="transform .2s");pile.forEach(b=>{const [x,y]=posOf(b);b.e.setAttribute("transform",`translate(${x},${y})`)})}
  function check(){const left=pile.filter(b=>b.g<0).length,c=groups.map(q=>q.length);
   if(left)return;if(c.every(n=>n===c[0])){phase=3;done(c[0],k)}else api.say(T3("Påsarna har inte lika många. Flytta en kloss.","The bags don't have the same number. Move a block.","الأكياس ليس فيها العدد نفسه. انقل مكعبًا."))}
  lay()}
 async function done(x,k){setHint("");lines.push(`x = ${x}`);await write(`x = ${x}`,k>1?`${DIVS()} ${k}`:"");
  const y=rowY();await wb.run([A.hl(PATHX-70,y-40,140,54)]);
  api.say(T3(`Klart! x = ${x}. Varje påse väger lika mycket som ${x} klossar. Titta på stegen till höger: samma sak på båda sidor hela tiden.`,`Done! x = ${x}. Each bag weighs the same as ${x} blocks. Look at the steps on the right: the same thing on both sides every time.`,`انتهينا! x = ${x}. كل كيس يزن مثل ${x} مكعبات. انظر إلى الخطوات على اليمين: الشيء نفسه في الطرفين في كل مرة.`));api.done()}
 /* start again */
 const rb=mk("g",{class:"ixbtn",transform:"translate(20,470)"},g);mk("rect",{x:0,y:-24,width:132,height:36,rx:10,fill:"#fff",stroke:MK.k,"stroke-width":2.5},rb);txt(rb,"↺ "+L(T3("Börja om","Start again","ابدأ من جديد")),66,2,24,"k");
 rb.addEventListener("click",()=>{if(busy)return;s=Object.assign({},S0);last=Object.assign({},s);dead=false;phase=1;lines=[eqS(s)];
  [...g.children].filter(c=>c.dataset&&c.dataset.share).forEach(c=>c.remove());
  stand.style.opacity=beam.style.opacity=panL.style.opacity=panR.style.opacity="";
  wb.cancel();wb.clear();wb.run(firstDraw(S0),true);setHint("");draw();kick();api.task(T3("Få x ensamt på ena sidan","Get x alone on one side","اجعل x وحده في طرف"))});
 draw();ang=goalTip();place();
 return{stop(){cancelAnimationFrame(raf);dead=true}}}
const firstDraw=(s,line)=>[A.tx(TT0("Lösningen steg för steg","The solution step by step","الحل خطوة بخطوة"),672,62,24,"b"),A.p(R.line(548,80,796,80,.3),"b",2.5),A.tx(line||eqS(s),672,118,34,"k")];
const TT0=(sv,en,ar)=>L(t3(sv,en,ar));

const eq=LESSONS.find(l=>l.id==="eq7");
if(eq){const S1={bL:3,nL:2,bR:1,nR:8};
 const play={say:T3("Nu är det din tur med vågen. Dra bort en påse eller en kloss, eller tryck på den. Vågen tippar om sidorna inte väger lika, och pennan skriver varje steg till höger.",
   "Now it's your turn with the scales. Drag a bag or a block away, or tap it. The scales tip if the sides don't weigh the same, and the pen writes every step on the right.",
   "الآن دورك مع الميزان. اسحب كيسًا أو مكعبًا بعيدًا، أو اضغط عليه. يميل الميزان إذا لم يتساوَ الطرفان، والقلم يكتب كل خطوة على اليمين."),
  task:T3("Få x ensamt på ena sidan","Get x alone on one side","اجعل x وحده في طرف"),
  draw:()=>[A.wipe(),...firstDraw(S1)],ix:ctx=>scaleBoard(ctx,S1)};
 const play2={say:T3("En till: 4x + 1 = 2x + 9. Vad väger en påse den här gången? Tänk på att ta bort lika mycket från båda sidor.",
   "One more: 4x + 1 = 2x + 9. What does one bag weigh this time? Remember to take the same off both sides.",
   "واحدة أخرى: 4x + 1 = 2x + 9. كم يزن الكيس هذه المرة؟ تذكّر أن تزيل الشيء نفسه من الطرفين."),
  task:T3("Lös 4x + 1 = 2x + 9","Solve 4x + 1 = 2x + 9","حلّ 4x + 1 = 2x + 9"),
  /* x = 4 here: a bag weighs as much as 4 blocks */
  draw:()=>[A.wipe(),...firstDraw({bL:4,nL:1,bR:2,nR:9})],ix:ctx=>scaleBoard(ctx,{bL:4,nL:1,bR:2,nR:9},4)};
 eq.steps=[eq.steps[0],play,play2,...eq.steps.slice(3)];eq.mount=ixMount({steps:eq.steps});}

/* ------------------------------------------------------------------ ang7: drag the lines */
const rad=a=>a*Math.PI/180,deg=a=>a*180/Math.PI;
const P=(cx,cy,r,a)=>[cx+r*Math.cos(rad(a)),cy-r*Math.sin(rad(a))];
const arcD=(cx,cy,r,a1,a2)=>{const [x1,y1]=P(cx,cy,r,a1),[x2,y2]=P(cx,cy,r,a2);return`M${x1.toFixed(1)},${y1.toFixed(1)}A${r},${r} 0 ${a2-a1>180?1:0} 0 ${x2.toFixed(1)},${y2.toFixed(1)}`};
function angMark(par,cx,cy,a1,a2,c,lab,r=40){const e=mk("g",{},par);
 if(Math.abs(a2-a1-90)<.5){const s=r*.6,p1=P(cx,cy,s,a1),p2=P(cx,cy,s*Math.SQRT2,(a1+a2)/2),p3=P(cx,cy,s,a2);mk("path",{d:`M${p1[0].toFixed(1)},${p1[1].toFixed(1)}L${p2[0].toFixed(1)},${p2[1].toFixed(1)}L${p3[0].toFixed(1)},${p3[1].toFixed(1)}`,fill:"none",stroke:MK[c],"stroke-width":3.5},e)}
 else mk("path",{d:arcD(cx,cy,r,a1,a2),fill:"none",stroke:MK[c],"stroke-width":3.5},e);
 mk("path",{d:`M${cx},${cy}L${P(cx,cy,r,a1).join(",")}A${r},${r} 0 0 0 ${P(cx,cy,r,a2).join(",")}Z`,fill:MK[c],"fill-opacity":.1},e);
 const h=(a2-a1)/2,dl=Math.min(110,Math.max(62,30/Math.sin(rad(Math.max(8,Math.min(80,h))))+26)),[x,y]=P(cx,cy,dl,(a1+a2)/2);txt(e,lab,x,y+11,32,c);return e}
/* a round handle; .at(x,y) moves it (it is made once, so a drag in progress keeps its pointer) */
const knob=(par,c="b")=>{const e=mk("g",{},par);mk("circle",{r:30,fill:"transparent"},e);mk("circle",{r:16,fill:MK[c],"fill-opacity":.18,class:"glow"},e);mk("circle",{r:9,fill:MK[c],stroke:"#fff","stroke-width":3},e);
 e.at=(x,y)=>e.setAttribute("transform",`translate(${x.toFixed(1)},${y.toFixed(1)})`);return e};
const line=(par,x1,y1,x2,y2,c="k",w=4.5)=>mk("path",{d:`M${x1.toFixed(1)},${y1.toFixed(1)}L${x2.toFixed(1)},${y2.toFixed(1)}`,stroke:MK[c]||c,"stroke-width":w,"stroke-linecap":"round",fill:"none"},par);

/* 1. two crossing lines: drag the knob, the four angles follow */
function crossBoard({svg,api},goal){const g=layer(svg),C=[270,262],Lg=210;let t=50,won=false;
 const art=mk("g",{},g),side=mk("g",{},g);let kn;
 function draw(){art.innerHTML="";side.innerHTML="";
  line(art,C[0]-Lg,C[1],C[0]+Lg,C[1]);const a=P(...C,Lg,t),b=P(...C,Lg,t+180);line(art,b[0],b[1],a[0],a[1]);
  const v=Math.round(t),u=180-v;
  angMark(art,...C,0,t,"o",v+"°");angMark(art,...C,t,180,"b",u+"°");angMark(art,...C,180,180+t,"o",v+"°",34);angMark(art,...C,180+t,360,"b",u+"°",34);
  txt(side,L(T3("sidovinklar","adjacent angles","زاويتان متجاورتان")),640,110,34,"k");
  txt(side,`${v}° + ${u}° = 180°`,640,160,36,"g");
  txt(side,L(T3("vertikalvinklar","vertical angles","زاويتان متقابلتان بالرأس")),640,250,34,"k");
  txt(side,`${v}° = ${v}°`,640,300,36,"o");txt(side,`${u}° = ${u}°`,640,345,36,"b");
  txt(side,L(T3(`Mål: ${goal}°`,`Goal: ${goal}°`,`الهدف: ${goal}°`)),640,440,32,won?"g":"r");
  kn.at(...a)}
 kn=knob(g);
 draggable(svg,kn,{move:p=>{let a=deg(Math.atan2(C[1]-p.y,p.x-C[0]));if(a<0)a+=180;t=Math.max(12,Math.min(168,a));draw();
   if(!won&&Math.round(t)===goal){won=true;draw();api.say(T3(`Precis ${goal}°! Titta: sidovinkeln blir ${180-goal}°, och vinklarna mitt emot är lika stora.`,`Exactly ${goal}°! Look: the adjacent angle is ${180-goal}°, and the opposite angles are equal.`,`بالضبط ${goal}°! انظر: الزاوية المجاورة ${180-goal}°، والزاويتان المتقابلتان متساويتان.`));api.done()}}});
 draw();return{stop(){}}}

/* 2. parallel lines and a transversal: drag it, the angle at the top crossing and the bottom crossing stay equal */
function parBoard({svg,api},goal){const g=layer(svg),yU=165,yD=345,xc=265;let t=60,won=false,kn;const art=mk("g",{},g),side=mk("g",{},g);
 function draw(){art.innerHTML="";side.innerHTML="";const dx=(yD-yU)/Math.tan(rad(t)),U=[xc+dx/2,yU],D=[xc-dx/2,yD];
  line(art,40,yU,490,yU);line(art,40,yD,490,yD);
  const cx=t<90?62:440;mk("path",{d:`M${cx},${yU-10}l12,10l-12,10M${cx+14},${yU-10}l12,10l-12,10M${cx},${yD-10}l12,10l-12,10M${cx+14},${yD-10}l12,10l-12,10`,stroke:MK.k,"stroke-width":3,fill:"none"},art);
  const e1=P(D[0],D[1],90,t+180),e2=P(U[0],U[1],90,t);line(art,e1[0],e1[1],e2[0],e2[1]);
  const v=Math.round(t);angMark(art,...U,0,t,"o",v+"°",36);angMark(art,...D,0,t,"o",v+"°",36);
  /* the alternate angle below the top line, with the Z */
  angMark(art,...U,180,180+t,"g",v+"°",30);
  mk("path",{d:`M${U[0]-120},${yU}L${U[0]},${yU}L${D[0]},${yD}L${D[0]+120},${yD}`,stroke:MK.g,"stroke-width":7,"stroke-opacity":.28,fill:"none","stroke-linejoin":"round"},art);
  txt(side,L(T3("likbelägna vinklar","corresponding angles","زاويتان متناظرتان")),645,110,32,"o");txt(side,`${v}° = ${v}°`,645,155,38,"o");
  txt(side,L(T3("alternatvinklar (Z)","alternate angles (Z)","زاويتان متبادلتان (Z)")),645,230,32,"g");txt(side,`${v}° = ${v}°`,645,275,38,"g");
  txt(side,L(T3("Vrid den sneda linjen.","Turn the slanted line.","أدِر المستقيم المائل.")),645,360,28,"k");
  txt(side,L(T3(`Mål: ${goal}°`,`Goal: ${goal}°`,`الهدف: ${goal}°`)),645,430,32,won?"g":"r");
  kn.at(...e2)}
 kn=knob(g);
 draggable(svg,kn,{move:p=>{const M=[xc,(yU+yD)/2];let a=deg(Math.atan2(M[1]-p.y,p.x-M[0]));if(a<0)a+=180;t=Math.max(25,Math.min(155,a));draw();
   if(!won&&Math.round(t)===goal){won=true;draw();api.say(T3(`${goal}° på båda ställena! Hur du än vrider linjen är de likbelägna vinklarna lika stora, för linjerna är parallella.`,`${goal}° in both places! However you turn the line, corresponding angles are equal, because the lines are parallel.`,`${goal}° في الموضعين! مهما أدرت المستقيم تبقى الزاويتان المتناظرتان متساويتين لأن المستقيمين متوازيان.`));api.done()}}});
 draw();return{stop(){}}}

/* 3. a triangle with a corner to drag: the three angles change, the sum never does */
function triBoard({svg,api}){const g=layer(svg),A0=[90,410],B0=[470,410];let C=[300,170],won=false,kn;const art=mk("g",{},g),side=mk("g",{},g);
 const angAt=(p,q,r)=>{const a1=deg(Math.atan2(-(q[1]-p[1]),q[0]-p[0])),a2=deg(Math.atan2(-(r[1]-p[1]),r[0]-p[0]));let s=Math.min(a1,a2),e=Math.max(a1,a2);if(e-s>180){const k=s;s=e;e=k+360}return[s,e]};
 function draw(){art.innerHTML="";side.innerHTML="";mk("path",{d:`M${A0}L${B0}L${C}Z`,fill:"rgba(34,87,201,.05)",stroke:MK.k,"stroke-width":4.5,"stroke-linejoin":"round"},art);
  const sa=angAt(A0,B0,C),sb=angAt(B0,A0,C),sc=angAt(C,A0,B0);let a=Math.round(sa[1]-sa[0]),b=Math.round(sb[1]-sb[0]),c=180-a-b;
  angMark(art,...A0,sa[0],sa[1],"o",a+"°",38);angMark(art,...B0,sb[0],sb[1],"b",b+"°",38);angMark(art,...C,sc[0],sc[1],"g",c+"°",34);
  txt(side,`${a}° + ${b}° + ${c}°`,655,150,36,"k");mk("rect",{x:560,y:178,width:190,height:62,rx:10,fill:"#ffd84d","fill-opacity":.42},side);txt(side,"= 180°",655,222,44,"g");
  txt(side,L(T3("alltid!","always!","دائمًا!")),655,280,32,"r");
  txt(side,L(T3("Gör en rät vinkel (90°).","Make a right angle (90°).","اصنع زاوية قائمة (90°).")),655,400,27,won?"g":"k");
  kn.at(...C);return[a,b,c]}
 kn=knob(g,"g");
 draggable(svg,kn,{move:p=>{C=[Math.max(50,Math.min(510,p.x)),Math.max(80,Math.min(370,p.y))];const abc=draw();
   if(!won&&abc.includes(90)){won=true;draw();api.say(T3("En rätvinklig triangel! De två andra vinklarna blir tillsammans 90°, och summan är fortfarande 180°.","A right-angled triangle! The other two angles add up to 90°, and the sum is still 180°.","مثلث قائم الزاوية! مجموع الزاويتين الأخريين 90°، والمجموع ما زال 180°."));api.done()}}});
 draw();return{stop(){}}}

const ang=LESSONS.find(l=>l.id==="ang7");
if(ang){const st=ang.steps;
 const s1={say:T3("Dra den blå punkten och vrid linjen. Sidovinklarna blir alltid 180° tillsammans. Kan du göra vinkeln exakt 40°?","Drag the blue dot and turn the line. Adjacent angles always make 180° together. Can you make the angle exactly 40°?","اسحب النقطة الزرقاء وأدِر المستقيم. مجموع الزاويتين المتجاورتين دائمًا 180°. هل تستطيع أن تجعل الزاوية 40° بالضبط؟"),
  task:T3("Gör vinkeln 40°","Make the angle 40°","اجعل الزاوية 40°"),draw:()=>[A.wipe()],ix:c=>crossBoard(c,40)};
 const s2={say:T3("Vrid den sneda linjen som korsar rälsen. Titta på de två orange vinklarna. Gör dem 115°.","Turn the slanted line that crosses the rails. Watch the two orange angles. Make them 115°.","أدِر المستقيم المائل الذي يقطع القضبان. راقب الزاويتين البرتقاليتين واجعلهما 115°."),
  task:T3("Gör vinkeln 115°","Make the angle 115°","اجعل الزاوية 115°"),draw:()=>[A.wipe()],ix:c=>parBoard(c,115)};
 const s3={say:T3("Dra triangelns topp vart du vill. Vinklarna ändras, men summan är alltid 180°. Gör en triangel med en rät vinkel.","Drag the top of the triangle anywhere. The angles change, but the sum is always 180°. Make a triangle with a right angle.","اسحب رأس المثلث إلى أي مكان. تتغيّر الزوايا لكن مجموعها دائمًا 180°. اصنع مثلثًا فيه زاوية قائمة."),
  task:T3("Gör en rät vinkel","Make a right angle","اصنع زاوية قائمة"),draw:()=>[A.wipe()],ix:c=>triBoard(c)};
 /* after vertical angles (1), after alternate angles (3), after the triangle proof (4) */
 ang.steps=[st[0],st[1],s1,st[2],st[3],s2,st[4],s3,...st.slice(5)];ang.mount=ixMount({steps:ang.steps});}
}
