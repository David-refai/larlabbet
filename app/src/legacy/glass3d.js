import {L,REDUCED,t3} from "./core.js";
/* =====================================================================
   Glass algebra (David 2026-12-22): an equation as thick 3D glass tiles, no pen.
   The tiles themselves show the algebra: 3x splits into x x x, a red −x tile flies in along an arrow
   and takes an x with it, what is left joins up again, and dividing deals the tiles out in equal rows.
   A sign belongs to its term, so + 2 is one tile. The "=" never moves; each side grows out from it.
   The tiles stand on a glass seesaw, which shows WHY both sides get the same move: take something off one side
   only and it tips. Everything is laid out in real pixels (U px per unit), never scaled up, so it is sharp on 4K.

   glassBoard({say, run}) makes a lesson step. run(G) is an async script using:
     G.show(left,right)              the first line; a side is a list of terms such as ["3x","+ 2"]
     G.split(side,i,parts)           term i of a side ("l"/"r") becomes several tiles
     G.cancel({label,l,r})           the tile lands on both sides; l/r is the index of the term it takes away, null
                                     when it stays there as a new term. Leave a side out and only the other one gets it.
     G.tip(d)                        the seesaw: -1 left side down, 1 right side down, 0 level
     G.join(side,i,n,text)           n tiles from i become one tile
     G.set(side,i,text)              the tile flips over and shows a new text
     G.share(n,l,r)                  both sides are dealt out in n equal rows, and one row is kept
     G.flip()                        the two sides change place
     G.line()                        the equation as it is now joins the solution path; G.move("− x") notes what is done next
     G.say(t3)                       Olle says it, and the board waits while it is read (a tap on the board goes on at once)
     G.wait(ms), G.win()
   ===================================================================== */
const EASE="cubic-bezier(.3,.9,.3,1)",BACK="cubic-bezier(.2,1.5,.4,1)";
const plain=ts=>ts.map((t,i)=>i?t.s:t.s.replace(/^\+ /,"")).join(" ")||"0";
const kindOf=s=>/x/.test(s)?"x":"n";
/* the first term of a side is written without its plus */
const lead=(s,i)=>i===0?s.replace(/^\+ /,""):/^[+−]/.test(s)?s:"+ "+s;

function engine(box,api,cards){
 box.className="labin g3";
 box.innerHTML=`<i class="g3o a"></i><i class="g3o b"></i><i class="g3o c"></i>${cards?`<div class="g3cards">${cards.map(c=>`<div><b>${L(c[0])}</b><span>${L(c[1])}</span></div>`).join("")}</div>`:""}
  <div class="g3hist" dir="ltr"></div><div class="g3view" dir="ltr"><div class="g3fit"><div class="g3plane"><div class="g3stand">${[0,1,2,3,4,5].map(i=>`<i style="--i:${i}"></i>`).join("")}</div><div class="g3beam"><div class="g3bar"><i class="t"></i><i></i></div><svg class="g3arr" viewBox="-500 -300 1000 600"><defs>
   <marker id="g3ah" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0L10,5L0,10L3,5Z" fill="#ffb14d"/></marker></defs></svg></div></div></div></div>
  <button class="g3again" aria-label="${L(t3("Visa igen","Show again","أعد العرض"))}">↻</button>`;
 const view=box.querySelector(".g3view"),fit=box.querySelector(".g3fit"),plane=box.querySelector(".g3beam"),arr=box.querySelector(".g3arr"),hist=box.querySelector(".g3hist");
 let dead=false,narrow=false,half=420,U=1,skip=null;const all=new Set();const side={l:[],r:[]};let eq=null;
 const chk=()=>{if(dead)throw new Error("stopped")};
 const ms=n=>REDUCED?0:n;
 const wait=async n=>{await new Promise(r=>setTimeout(r,ms(n)));chk()};
 /* reading time: a tap on the board goes on at once */
 const read=async n=>{await new Promise(r=>{const id=setTimeout(r,ms(n));skip=()=>{clearTimeout(id);r()}});skip=null;chk()};
 view.addEventListener("click",()=>{if(skip)skip()});
 /* one unit is U real pixels, so tiles are drawn at their true size */
 function size(){const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;narrow=w<h*1.15;half=narrow?232:430;box.classList.toggle("tall",narrow);
  U=Math.min(w/(narrow?540:1000),h/(narrow?600:345));fit.style.setProperty("--u",U.toFixed(4)+"px");fit.style.setProperty("--half",half);
  all.forEach(t=>t.e.style.transform=css(t));if(eq)lay(0)}
 const ro=window.ResizeObserver?new ResizeObserver(size):null;if(ro)ro.observe(view);
 /* ---- tiles ---- */
 const css=t=>`translate(-50%,-50%) translate3d(${(t.x*U).toFixed(1)}px,${(t.y*U).toFixed(1)}px,${(t.z*U).toFixed(1)}px) rotateX(${t.rx}deg) rotateY(${t.ry}deg) scale(${t.sc.toFixed(3)})`;
 function tile(s,kind){const e=document.createElement("div");e.className="g3t "+(kind||kindOf(s));
  e.innerHTML='<div class="g3c">'+(kind==="eq"?"":[8,7,6,5,4,3,2,1].map(i=>`<i style="--i:${i}"></i>`).join("")+'<i class="f"></i>')+"<b></b></div>";const c=e.firstChild;c.style.animationDelay=-(all.size*1.7%9)+"s";c.lastChild.textContent=s;plane.appendChild(e);const t={s,e,x:0,y:0,z:0,rx:0,ry:0,sc:1,o:1};all.add(t);e.style.transform=css(t);return t}
 const text=(t,s)=>{t.s=s;t.e.firstChild.lastChild.textContent=s};
 /* move a tile to new values; mid adds a point on the way, so it can fly in an arc */
 function to(t,p,dur=500,{ease=EASE,delay=0,mid}={}){const from={transform:css(t),opacity:t.o},fr=[from];
  if(mid)fr.push({transform:css(Object.assign({},t,{x:(t.x+(p.x??t.x))/2,y:(t.y+(p.y??t.y))/2},mid)),opacity:1});
  Object.assign(t,p);const end={transform:css(t),opacity:t.o};t.e.style.transform=end.transform;t.e.style.opacity=t.o;
  if(!ms(dur))return Promise.resolve();
  return t.e.animate([...fr,end],{duration:dur,delay,easing:ease,fill:"backwards"}).finished.catch(()=>{})}
 const drop=t=>{all.delete(t);t.e.remove()};
 /* where every tile of a side belongs: out from the "=", smaller when they need more room. On a phone each side is a tower. */
 function spots(k){const ts=side[k],G=14,cols=[];ts.forEach(t=>{if(narrow&&cols.length)cols[0].push(t);else cols.push([t])});
  const w=c=>Math.max(...c.map(t=>t.e.offsetWidth/U)),tot=cols.reduce((a,c)=>a+w(c)+G,0),sc=Math.min(1,(half-58)/tot),out=new Map();
  let x=k==="l"?-58-tot*sc+G*sc:58;
  cols.forEach(c=>{const cw=w(c)*sc;c.forEach((t,j)=>out.set(t,{x:x+cw/2,y:40*(1-sc)-(c.length-1-j)*92*sc,z:0,rx:0,ry:0,sc}));x+=cw+G*sc});return out}
 const lay=(dur=520,o)=>Promise.all(["l","r"].flatMap(k=>[...spots(k)].map(([t,p])=>to(t,p,dur,o))));
 const lead0=()=>["l","r"].forEach(k=>side[k].forEach((t,i)=>{const n=lead(t.s,i);if(n!==t.s&&!t.loose)text(t,n)}));
 /* ---- effects ---- */
 function shatter(x,y){if(REDUCED)return;for(let i=0;i<16;i++){const e=document.createElement("i");e.className="g3s";e.style.background=i%2?"rgba(255,120,140,.85)":"rgba(170,200,255,.9)";plane.appendChild(e);
   const a=i/16*6.283+Math.random()*.4,d=70+Math.random()*90,p=(q,s,z,r)=>`translate3d(${(x+Math.cos(a)*q)*U}px,${(y+Math.sin(a)*q)*U}px,${z*U}px) rotate3d(1,1,.4,${r}deg) scale(${s})`;
   e.animate([{transform:p(0,1.2,20,0),opacity:1},{transform:p(d,.9,90,260),opacity:.9,offset:.55},{transform:p(d*1.25,.2,40,480),opacity:0}],{duration:850,easing:"ease-out"}).finished.catch(()=>{}).then(()=>e.remove())}}
 function arrow(x1,y1,x2,y2,bend=0){const p=document.createElementNS("http://www.w3.org/2000/svg","path");p.setAttribute("d",`M${x1},${y1}Q${(x1+x2)/2+bend},${(y1+y2)/2} ${x2},${y2}`);p.setAttribute("class","g3a");p.setAttribute("marker-end","url(#g3ah)");arr.appendChild(p);
  const n=p.getTotalLength();p.style.strokeDasharray=n;if(ms(1))p.animate([{strokeDashoffset:n},{strokeDashoffset:0}],{duration:450,easing:"ease-out"});return p}
 const G={side,wait,
  async say(t){chk();if(api.say)api.say(t);await read(Math.min(5200,1100+L(t).length*42))},
  tip(d){plane.style.transform=`rotateZ(${d*(narrow?6:8)}deg)`;text(eq,d?"≠":"=");eq.e.classList.toggle("bad",!!d)},
  async show(l,r){size();eq=tile("=","eq");side.l=l.map((s,i)=>tile(lead(s,i)));side.r=r.map((s,i)=>tile(lead(s,i)));if(document.fonts)await document.fonts.ready;chk();size();
   const ts=[...side.l,eq,...side.r];["l","r"].forEach(k=>spots(k).forEach((p,t)=>{const q=Object.assign({},p);Object.assign(t,q,{y:-230,z:220,rx:-80,o:0})}));Object.assign(eq,{z:200,o:0});
   const goal=new Map([...spots("l"),...spots("r"),[eq,{x:0,y:0,z:0}]]);
   await Promise.all(ts.map((t,i)=>to(t,Object.assign({},goal.get(t),{o:1}),750,{ease:BACK,delay:ms(i*130)})));chk()},
  async split(k,i,parts){const t=side[k][i],n=parts.map((s,j)=>{const q=tile(i+j?lead(s,1):s);Object.assign(q,{x:t.x,y:t.y,sc:t.sc});if(s==="x"&&parts.length>1){text(q,"x");q.loose=true}q.e.style.transform=css(q);return q});
   drop(t);side[k].splice(i,1,...n);await lay(650,{ease:BACK});chk()},
  /* the same tile on both sides. l, r: the term it cancels, or null when it just stays on that side as a new term */
  async cancel(o){const label=o.label,hit=["l","r"].filter(k=>k in o).map(k=>[k,o[k]]).map(([k,i])=>({k,t:i==null?null:side[k][i],q:tile(label,/^\+/.test(label)?"plus":"op")}));
   const add=hit.filter(h=>!h.t);add.forEach(h=>{side[h.k].push(h.q)});
   const goal=new Map([...spots("l"),...spots("r")]);if(add.length)lay(400);
   hit.forEach(h=>{const g=h.t?h.t:goal.get(h.q);h.y0=narrow?Math.min(...side[h.k].filter(t=>t!==h.q).map(t=>goal.get(t).y))-125:g.y-178;Object.assign(h.q,{x:g.x,y:h.y0,z:120,sc:narrow?.7:.95,o:0,rx:-40});h.q.e.style.transform=css(h.q);h.g={x:g.x,y:g.y}});
   await Promise.all(hit.map(h=>to(h.q,{o:1,z:40,rx:0},450,{ease:BACK})));chk();
   const ps=hit.map(h=>arrow(h.g.x,h.y0+46,h.g.x,h.g.y-58));hit.forEach(h=>h.t&&h.t.e.classList.add("hot"));await wait(900);
   ps.forEach(p=>p.remove());
   await Promise.all(hit.map(h=>h.t?to(h.q,{y:h.t.y,z:46},420,{ease:"cubic-bezier(.6,0,.9,.5)"}):to(h.q,goal.get(h.q),420)));chk();
   hit.forEach(h=>{if(h.t){shatter(h.t.x,h.t.y);drop(h.t);drop(h.q);side[h.k].splice(side[h.k].indexOf(h.t),1)}});
   await wait(420);lead0();await lay(560,{ease:BACK});chk()},
  async join(k,i,n,s){const ts=side[k].slice(i,i+n),cx=ts.reduce((a,t)=>a+t.x,0)/n;await Promise.all(ts.map(t=>to(t,{x:cx,y:0,z:30},420,{ease:"ease-in"})));chk();
   const q=tile(lead(s,i));Object.assign(q,{x:cx,sc:ts[0].sc*1.25});q.e.style.transform=css(q);ts.forEach(drop);side[k].splice(i,n,q);q.e.classList.add("new");await lay(420,{ease:BACK});chk()},
  async set(k,i,s){const t=side[k][i];await to(t,{rx:90},220,{ease:"ease-in"});chk();text(t,s);t.e.className="g3t "+kindOf(s)+" new";t.rx=-90;await to(t,{rx:0},320,{ease:BACK});await lay(300);chk()},
  /* dividing: n equal rows, one row at a time lights up, and one is kept */
  async share(n,l,r){const mk1=(k,s)=>{const t=side[k][0],a=[...Array(n)].map(()=>{const q=tile(s);Object.assign(q,{x:t.x,y:0,sc:t.sc});q.e.style.transform=css(q);return q});drop(t);side[k]=[];return a};
   const A=mk1("l",l),B=mk1("r",r),gap=92,sc=n>2?.8:.95,y=j=>40*(1-sc)-(n-1-j)*gap*sc*1.12;
   await Promise.all([...A.map((t,j)=>to(t,{x:-58-t.e.offsetWidth/U*sc/2,y:y(j),sc},700,{ease:BACK,delay:ms(j*110)})),...B.map((t,j)=>to(t,{x:58+t.e.offsetWidth/U*sc/2,y:y(j),sc},700,{ease:BACK,delay:ms(j*110)}))]);chk();
   for(let j=0;j<n;j++){[A[j],B[j]].forEach(t=>t.e.classList.add("hot"));to(A[j],{z:40},180);to(B[j],{z:40},180);await wait(330);if(j<n-1){to(A[j],{z:0},180);to(B[j],{z:0},180);[A[j],B[j]].forEach(t=>t.e.classList.remove("hot"))}}
   await wait(450);await Promise.all([...A.slice(0,-1),...B.slice(0,-1)].map(t=>to(t,{o:0,z:-160,sc:.4},480,{ease:"ease-in"})));chk();
   [...A.slice(0,-1),...B.slice(0,-1)].forEach(drop);side.l=A.slice(-1);side.r=B.slice(-1);[side.l[0],side.r[0]].forEach(t=>t.e.classList.remove("hot"));await lay(600,{ease:BACK});chk()},
  async flip(){const a=side.l,b=side.r;side.l=b;side.r=a;const s=new Map([...spots("l"),...spots("r")]);
   await Promise.all([...s].map(([t,p])=>to(t,p,900,{mid:a.includes(t)?{y:-120,z:90}:{y:110,z:-40}})));chk()},
  move(m){hist.lastChild.lastChild.textContent=m},
  line(){const d=document.createElement("div");d.innerHTML='<span class="a"></span><i>=</i><span class="b"></span><em></em>';d.children[0].textContent=plain(side.l);d.children[2].textContent=plain(side.r);
   hist.appendChild(d);if(ms(1))d.animate([{opacity:0,transform:"translateY(40px) scale(1.3)"},{opacity:1,transform:"none"}],{duration:500,easing:EASE})},
  win(){[...side.l,...side.r].forEach(t=>t.e.classList.add("win"));hist.lastChild&&hist.lastChild.classList.add("win");[...side.l,...side.r].forEach(t=>to(t,{sc:t.sc*1.15,y:-6},500,{ease:BACK}))}};
 return{G,stop(){dead=true;if(ro)ro.disconnect()},again:box.querySelector(".g3again")}}

/* a lesson step on the glass stage. The child can go on at any time; ↻ plays it again. */
export const glassBoard=({say,run,cards})=>({lab:"glass",say,draw:()=>[],ix:({room,api})=>{const box=room.el.querySelector(".labin");let E=null;
 const play=()=>{if(E)E.stop();E=engine(box,api,cards);const me=E;me.again.onclick=()=>{api.say(say);play()};run(me.G).then(()=>{box.dataset.end="1"},e=>{if(e.message!=="stopped")throw e});delete box.dataset.end};
 play();return{stop(){E.stop()}}}});
