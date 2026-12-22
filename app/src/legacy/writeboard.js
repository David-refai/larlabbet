import {L,REDUCED,t3} from "./core.js";
/* =====================================================================
   The written board (David 2026-12-22): an equation solved line by line on the whiteboard, as in a grade 7 notebook.
   No pen and no toys: each line is written out, the terms move down to the next line, arrows show where a term goes,
   and what is done is noted beside the line ("| − x"). Every line and note stays, so the whole solution can be read at the end.
   Like terms share a colour: x blue, numbers dark, what we add ourselves red.

   writeBoard({say, gaps, head, run}) makes a lesson step. gaps: the room under each line (1 = normal), so n gaps = n + 1 lines.
   head: lines of text over the equation (a word problem). run(B) is an async script using:
     B.eq(left,right)          writes the first line; a side is a list of terms such as ["3x","+ 2"]
     B.next(left,right)        the next line. Each term says where it comes from in the line above:
                                 "+ 2<l1"      moves down from the left side's term 1
                                 "2x<l0,l2"    two terms run together along arrows and become 2x
                                 "− x!"        something new, written in red (it comes from the note)
                                 "− 2x~r0"     waits for B.hop("l1"): the term crosses the "=" along an arrow and changes sign
                                 "2x/2<l0"     a fraction; the denominator is new
     B.hop(ref), B.border()    see above; the border is the dashed line through the "="
     B.strike(a,b)             crosses out two terms that make 0; B.shorten(ref) crosses out the same factor in a fraction
     B.ring(...refs)           a circle around terms, gone after the next line
     B.note("− x")             the move, beside the current line
     B.words(t3)               the step in words, beside the current line; it stays there
     B.check(t3,a,b)           the answer put into both sides; B.example(t3) a sentence at the bottom (def.foot keeps room for it)
     B.say(t3)                 Olle says it, and the board waits while it is read (a tap on the board goes on at once)
     B.win(), B.wait(ms)
   ===================================================================== */
const NSV="http://www.w3.org/2000/svg",HAND='"Caveat","Segoe Print","Bradley Hand",cursive',TEXT='"Figtree","IBM Plex Sans Arabic",sans-serif';
const INK="#1d2433",BLUE="#2257c9",RED="#d63b2f",GREEN="#17804a",ORANGE="#e07b00",MUTE="#55617d";
const ease=k=>k<.5?4*k*k*k:1-(-2*k+2)**3/2;
const parse=s=>{const m=/^(.*?)(?:([<~])([lr\d,]+)|(!))?$/.exec(s);return{s:m[1],src:m[3]?m[3].split(","):[],hop:m[2]==="~",neu:!!m[4]}};

function engine(box,api,def){
 box.className="labin wr";
 box.innerHTML=`<svg class="wrs" direction="ltr"></svg><button class="wragain" aria-label="${L(t3("Visa igen","Show again","أعد العرض"))}">↻</button>`;
 const svg=box.querySelector("svg");let dead=false,skip=null,uid=0;
 const narrow=box.clientWidth<box.clientHeight*1.15,ar=(box.clientHeight||430)/(box.clientWidth||1000);
 const W=narrow?440:1000,H=Math.max(narrow?600:410,Math.min(narrow?800:620,W*ar)),EQ=narrow?208:282;
 svg.setAttribute("viewBox",`0 0 ${W} ${H.toFixed(0)}`);
 const el=(n,a,p=svg)=>{const e=document.createElementNS(NSV,n);for(const k in a)e.setAttribute(k,a[k]);p.appendChild(e);return e};
 const back=el("g",{}),ink=el("g",{}),over=el("g",{});
 const chk=()=>{if(dead)throw new Error("stopped")},ms=n=>REDUCED?0:n;
 const wait=async n=>{await new Promise(r=>setTimeout(r,ms(n)));chk()};
 const read=async n=>{await new Promise(r=>{const id=setTimeout(r,ms(n));skip=()=>{clearTimeout(id);r()}});skip=null;chk()};
 svg.addEventListener("click",()=>{if(skip)skip()});
 const tween=async(d,f)=>{await new Promise(r=>{if(!ms(d)){f(1);r();return}const t0=performance.now(),tick=n=>{if(dead){r();return}const k=Math.max(0,Math.min(1,(n-t0)/d));f(k);k<1?requestAnimationFrame(tick):r()};requestAnimationFrame(tick)});chk()};
 /* ---- layout: line heights from the room there is ---- */
 const headH=def.head?(narrow?def.head.length*30+14:54):0,footH=narrow?106:def.foot?44:0,sum=def.gaps.reduce((a,b)=>a+b,0);
 const F0=narrow?50:70,P=Math.min(narrow?112:100,(H-headH-F0*1.1-footH-(narrow?26:36))/sum),F1=Math.min(F0,P*.88),Y=[headH+F1*1.1];let F=F1;def.gaps.forEach(g=>Y.push(Y[Y.length-1]+g*P));
 /* ---- terms ---- */
 function term(o,first){let s=o.s;if(first)s=s.replace(/^\+ /,"");else if(!/^[+−]/.test(s))s="+ "+s;
  const g=el("g",{},ink),col=o.neu?RED:/x/.test(s)?BLUE:INK,t={g,s,col,x:0,y:0,w:0,o};
  const put=(str,x,y,fs,fill)=>{const e=el("text",{x,y,"font-size":fs,style:`font-family:${HAND};font-weight:700`,fill},g);e.textContent=str;return e.getComputedTextLength()};
  const m=/^([+−]) ?(.*)$/.exec(s);let x=0,b=s;if(m){x=put(m[1],0,0,F,col)+F*.17;b=m[2]}
  t.bx=x;
  if(b.includes("/")){const [n,d]=b.split("/"),fs=F*.78,pr=el("g",{},g);const wn=put(n,0,-999,fs,col),wd=put(d,0,-999,fs,RED),w=Math.max(wn,wd)+F*.24;while(g.lastChild!==pr)g.removeChild(g.lastChild);
   t.num=el("g",{},g);put(n,x+(w-wn)/2,-F*.42,fs,col);t.num.appendChild(g.lastChild);t.den=el("g",{},g);el("path",{d:`M${x},${-F*.25}H${x+w}`,stroke:RED,"stroke-width":F*.06,"stroke-linecap":"round"},t.den);put(d,x+(w-wd)/2,F*.42,fs,RED);t.den.appendChild(g.lastChild);
   t.f={n:[x+(w-wn)/2,wn,n],d:[x+(w-wd)/2,wd]};x+=w}
  else x+=put(b,x,0,F,col);
  t.w=x;return t}
 const at=(t,x,y)=>{t.g.setAttribute("transform",`translate(${x.toFixed(2)},${y.toFixed(2)})`)},home=t=>at(t,t.x,t.y),mid=t=>t.x+(t.bx+t.w)/2;
 const vis=(t,o)=>t.g.setAttribute("opacity",o);
 function row(l,r,y){const ln={l:l.map((s,i)=>term(parse(s),!i)),r:r.map((s,i)=>term(parse(s),!i)),y},G=F*.27,E=F*.42;let x=EQ-E;
  [...ln.l].reverse().forEach(t=>{x-=t.w;t.x=x;x-=G});x=EQ+E;ln.r.forEach(t=>{t.x=x;x+=t.w+G});
  ln.eq={g:el("text",{x:0,y:0,"text-anchor":"middle","font-size":F,style:`font-family:${HAND};font-weight:700`,fill:INK},ink),x:EQ,w:F*.4};ln.eq.g.textContent="=";
  [...ln.l,ln.eq,...ln.r].forEach(t=>{t.y=y;home(t);vis(t,0)});ln.end=x;return ln}
 const lines=[];const cur=()=>lines[lines.length-1],ref=(k,ln=cur())=>ln[k[0]][+k.slice(1)];
 /* text appears from left to right, as if written */
 async function reveal(g,x,w,d,h=F,rtl=false){g.setAttribute("opacity",1);if(!ms(d))return;const id="wrc"+(++uid)+Math.random().toString(36).slice(2,6),c=el("clipPath",{id},back),r=el("rect",{x:x-6,y:-h*1.3,width:0,height:h*2.2},c);g.setAttribute("clip-path",`url(#${id})`);
  await tween(d,k=>{const q=(w+12)*k;r.setAttribute("width",q);if(rtl)r.setAttribute("x",x+w+6-q)});g.removeAttribute("clip-path");c.remove()}
 const write=t=>reveal(t.g,0,t.w||F,90+(t.w||F)*2.6);
 /* ---- arrows: the tip runs ahead of what it carries ---- */
 function arrow(x1,y1,x2,y2,col=ORANGE){const dy=(y2-y1)*.62,p=el("path",{d:`M${x1},${y1}C${x1},${y1+dy} ${x2},${y2-dy} ${x2},${y2}`,fill:"none",stroke:col,"stroke-width":F*.062,"stroke-linecap":"round"},over),n=p.getTotalLength();
  const h=el("path",{d:`M${-F*.19},${-F*.15}L0,0L${-F*.19},${F*.15}`,fill:"none",stroke:col,"stroke-width":F*.062,"stroke-linecap":"round","stroke-linejoin":"round"},over);
  const pt=k=>p.getPointAtLength(n*k),draw=k=>{const a=pt(k),b=pt(Math.max(0,k-.04));p.setAttribute("stroke-dasharray",`${n*k} ${n*1.1}`);h.setAttribute("transform",`translate(${a.x},${a.y}) rotate(${k<.02?90:Math.atan2(a.y-b.y,a.x-b.x)*57.2958})`)};draw(0);
  return{draw,pt,dim(){[p,h].forEach(e=>e.setAttribute("opacity",.38))}}}
 const top=t=>t.y-F*(t.f?1.02:.72),bot=t=>t.y+F*(t.f?.56:.2);
 /* on a phone the words are under the line, and the arrow starts below them */
 const from=(t,ln)=>Math.max(bot(t)+2,ln.wb||0);
 const ghost=t=>{const c={g:t.g.cloneNode(true),w:t.w,bx:t.bx};c.g.setAttribute("opacity",1);over.appendChild(c.g);return c};
 let rings=[];const clearRings=()=>{const a=rings;rings=[];if(a.length)tween(300,k=>a.forEach(e=>e.setAttribute("opacity",1-k))).then(()=>a.forEach(e=>e.remove()),()=>{})};
 const slash=(x1,y1,x2,y2,w=.075)=>{const p=el("path",{d:`M${x1},${y1}L${x2},${y2}`,stroke:RED,"stroke-width":F*w,"stroke-linecap":"round",fill:"none"},over),n=Math.hypot(x2-x1,y2-y1);p.setAttribute("stroke-dasharray",`0 ${n*2}`);return k=>p.setAttribute("stroke-dasharray",`${n*k} ${n*2}`)};
 const label=(s,x,y,fs,{fill=MUTE,font=TEXT,weight=600,anchor="start"}={})=>{const g=el("g",{transform:`translate(${x},${y})`,opacity:0},ink),e=el("text",{x:0,y:0,"font-size":fs,style:`font-family:${font};font-weight:${weight}`,fill,"text-anchor":anchor},g);if(/[؀-ۿ]/.test(s)){e.setAttribute("direction","rtl");e.setAttribute("text-anchor",anchor==="start"?"end":anchor==="end"?"start":anchor)}e.textContent=s;const w=e.getComputedTextLength();return{g,w,x0:anchor==="start"?0:anchor==="end"?-w:-w/2,fs,rtl:/[؀-ۿ]/.test(s)}};
 /* prose with the maths in it kept together and bold. wrap: rows of words that fit in max; prose: one row as text */
 const MATH=/((?:[−+] )?(?:\d+x?|x(?![a-zåäö]))(?: [−+·×÷=\/] (?:\d+x?|x(?![a-zåäö])))*)/;
 const fill=(e,row,lead)=>row.forEach((c,i)=>{if(i)e.appendChild(document.createTextNode(" "));c.forEach(([w,m])=>{const q=el("tspan",m?{style:"font-weight:700",fill:/x/.test(w)?BLUE:INK}:lead&&!i?{style:"font-weight:700",fill:lead}:{},e);q.textContent=w})});
 function wrap(str,fs,max){const cs=[[]];str.split(MATH).forEach((p,i)=>{if(i%2)cs[cs.length-1].push([p,1]);else p.split(" ").forEach((w,j)=>{if(j)cs.push([]);if(w)cs[cs.length-1].push([w,0])})});
  const wide=row=>{const e=el("text",{"font-size":fs,style:`font-family:${TEXT};font-weight:500`,opacity:0});fill(e,row);const w=e.getComputedTextLength();e.remove();return w},rs=[[]];
  cs.filter(c=>c.length).forEach(c=>{const r=rs[rs.length-1];if(r.length&&wide([...r,c])>max)rs.push([c]);else r.push(c)});return rs}
 function prose(row,x,y,fs,lead){const g=el("g",{class:"wrw",transform:`translate(${x},${y})`,opacity:0},ink),e=el("text",{"font-size":fs,style:`font-family:${TEXT};font-weight:500`,fill:"#33405f"},g);fill(e,row,lead);return{g,w:e.getComputedTextLength(),x0:0,fs}}
 const show=b=>reveal(b.g,b.x0,b.w,120+b.w*1.7,b.fs,b.rtl);
 const B={wait,
  async say(t){chk();if(api.say)api.say(t);await read(Math.min(6500,1300+L(t).length*46))},
  async begin(){if(document.fonts&&document.fonts.load)await Promise.race([document.fonts.load(`700 40px Caveat`,"3x + 2 = 8").catch(()=>{}),new Promise(r=>setTimeout(r,1500))]);chk();
   /* without the handwriting font another one steps in; if it is wider, everything is written smaller */
   const m=el("text",{"font-size":100,style:`font-family:${HAND};font-weight:700`,opacity:0});m.textContent="3x+2−x=8";F=F1*Math.min(1,345/(m.getComputedTextLength()||345));m.remove();
   if(def.head){const hs=def.head.map((h,i)=>{const s=L(h);return label(s,narrow?14:i?W*.56:40,narrow?26+i*30:36,narrow?19:23,{fill:INK})});for(const h of hs)await show(h)}},
  async eq(l,r){const ln=row(l,r,Y[0]);lines.push(ln);for(const t of [...ln.l,ln.eq,...ln.r])await write(t)},
  async next(l,r){clearRings();const a=cur(),b=row(l,r,Y[lines.length]);lines.push(b);const all=[...b.l,...b.r];
   /* what does not change moves straight down */
   const down=all.filter(t=>t.o.src.length===1&&!t.o.hop).map(t=>({t,f:ref(t.o.src[0],a)}));
   down.push({t:b.eq,f:a.eq});down.forEach(d=>{if(d.t.den)d.t.den.setAttribute("opacity",0);d.dx=d.t===b.eq?0:(d.t.f?d.t.f.n[0]:d.t.bx)-d.f.bx});
   await tween(720,k=>{const e=ease(k);down.forEach(({t,f,dx})=>{vis(t,1);at(t,f.x-dx+(t.x-f.x+dx)*e,f.y+(t.y-f.y)*e-(t.num?0:0))})});
   /* the new red terms come from the note beside the line above */
   const neu=all.filter(t=>t.o.neu);if(neu.length){const n=a.note;await tween(780,k=>{const e=ease(k);neu.forEach(t=>{vis(t,1);const x0=n?n.x:t.x,y0=n?n.y:t.y-40;at(t,x0+(t.x-x0)*e,y0+(t.y-y0)*e)})})}
   const den=all.filter(t=>t.den);if(den.length)await tween(420,k=>den.forEach(t=>t.den.setAttribute("opacity",k)));
   /* terms that belong together run along arrows and become one */
   for(const t of all.filter(t=>t.o.src.length>1)){const fs=t.o.src.map(s=>ref(s,a)),as=fs.map((f,i)=>arrow(mid(f),from(f,a),mid(t)+(i-(fs.length-1)/2)*F*.46,top(t)-F*.08)),gs=fs.map(ghost);
    await tween(900,k=>{const e=ease(k);as.forEach((q,i)=>{q.draw(Math.min(1,e*1.12));const p=q.pt(e);gs[i].g.setAttribute("transform",`translate(${p.x-(gs[i].bx+gs[i].w)/2},${p.y+F*.25+e*F*.4}) `);gs[i].g.setAttribute("opacity",e<.75?.9:(1-e)*3.6)})});
    gs.forEach(g=>g.g.remove());await write(t);as.forEach(q=>q.dim())}},
  /* a term crosses the "=" and changes sign on the way */
  async hop(k){const t=ref(k),a=lines[lines.length-2],f=ref(t.o.src[0],a),q=arrow(mid(f),from(f,a),mid(t),top(t)-F*.08,RED),g=ghost(f),h=ghost(t);h.g.setAttribute("opacity",0);h.g.querySelectorAll("text").forEach(e=>e.setAttribute("fill",RED));
   const side=Math.sign(mid(f)-EQ);
   await tween(1500,k2=>{const e=ease(k2);q.draw(Math.min(1,e*1.1));const p=q.pt(e),over2=Math.sign(p.x-EQ)!==side;[g,h].forEach(c=>c.g.setAttribute("transform",`translate(${p.x-(c.bx+c.w)/2},${p.y+F*.25+e*F*.55})`));g.g.setAttribute("opacity",over2?0:1);h.g.setAttribute("opacity",over2?1:0)});
   g.g.remove();h.g.remove();t.g.querySelectorAll("text").forEach(e=>e.setAttribute("fill",RED));vis(t,1);vis(f,.35);q.dim()},
  async border(){const y2=Y[Math.min(lines.length,Y.length-1)]+F*.3,p=el("path",{d:`M${EQ},${Y[0]-F*.95}V${Y[0]-F*.55}M${EQ},${Math.max(Y[0]+F*.02,cur().wb||0)}V${y2-F*.85}`,stroke:"#9aa8c4","stroke-width":2,"stroke-dasharray":"7 7",fill:"none",opacity:0},back);await tween(400,k=>p.setAttribute("opacity",k))},
  async strike(...ks){const ts=ks.map(k=>ref(k)),d=ts.map(t=>slash(t.x-F*.04,t.y+F*.08,t.x+t.w+F*.06,t.y-F*.58));for(const f of d)await tween(320,f);ts.forEach(t=>vis(t,.45))},
  async shorten(k){const t=ref(k),n=t.f.n,c=/^\d+/.exec(n[2])[0].length/n[2].length,fs=F*.78,y=t.y;
   for(const f of [slash(t.x+n[0]-fs*.08,y-F*.36,t.x+n[0]+n[1]*c+fs*.04,y-F*.42-fs*.56,.05),slash(t.x+t.f.d[0]-fs*.08,y+F*.48,t.x+t.f.d[0]+t.f.d[1]+fs*.08,y+F*.42-fs*.56,.05)])await tween(300,f)},
  async ring(...ks){const es=ks.map(k=>{const t=ref(k),x=t.x+t.bx,w=t.w-t.bx,cx=x+w/2,cy=t.y-F*.24,rx=w/2+F*.24,ry=F*.52,p=el("path",{d:`M${cx+rx*.5},${cy-ry*.98}C${cx-rx*.7},${cy-ry*1.35} ${cx-rx*1.25},${cy-ry*.2} ${cx-rx*.95},${cy+ry*.4}C${cx-rx*.55},${cy+ry*1.25} ${cx+rx*.75},${cy+ry*1.2} ${cx+rx},${cy+ry*.2}C${cx+rx*1.1},${cy-ry*.55} ${cx+rx*.5},${cy-ry*1.1} ${cx-rx*.1},${cy-ry*1.02}`,fill:"none",stroke:ORANGE,"stroke-width":F*.06,"stroke-linecap":"round"},over),n=p.getTotalLength();p.setAttribute("stroke-dasharray",`0 ${n}`);rings.push(p);return[p,n]});
   await tween(650,k=>es.forEach(([p,n])=>p.setAttribute("stroke-dasharray",`${n*k} ${n}`)))},
  async note(s){const y=cur().y,x=narrow?W-10:556;const l=label(s,narrow?x:x+16,y,F*.86,{fill:RED,font:HAND,weight:700,anchor:narrow?"end":"start"}),lx=narrow?x-l.w-12:x;el("path",{d:`M${lx},${y-F*.62}V${y+F*.16}`,stroke:"#b7c1d6","stroke-width":2.5,"stroke-linecap":"round"},ink);cur().note={x:narrow?x-l.w:x+16,y};await show(l)},
  /* the step in words: beside the line on a wide screen, under it on a phone */
  async words(t){const ln=cur();if(!narrow){const fs=20.5,dy=26,rs=wrap(L(t),fs,W-660-12),y0=ln.y-F*.22+fs*.35-(rs.length-1)*dy/2;for(let i=0;i<rs.length;i++)await show(prose(rs[i],660,y0+i*dy,fs));return}
   const fs=17,dy=21,rs=wrap(L(t),fs,W-26),y0=ln.y+F*([...ln.l,...ln.r].some(q=>q.f)?1.02:.68);for(let i=0;i<rs.length;i++)await show(prose(rs[i],14,y0+i*dy,fs));ln.wb=y0+(rs.length-1)*dy+8},
  /* the answer put into both sides, beside the last line (at the bottom on a phone) */
  async check(t,a,b){const x=narrow?14:556,y=narrow?H-footH+22:cur().y-F*.52,items=[a,b+"  ✓"];await show(prose(wrap(L(t),narrow?17:20.5,900)[0],x,y,narrow?17:20.5,GREEN));let q=x;
   for(let i=0;i<2;i++){const l=label(items[i],q,narrow?y+34+i*34:y+38,narrow?32:31,{fill:INK,font:HAND,weight:700});await show(l);if(!narrow)q+=l.w+30;await wait(300)}},
  /* one sentence at the bottom of the board */
  async example(t){const fs=narrow?17:21,rs=wrap(L(t),fs,W-(narrow?26:120)),y0=narrow?H-footH+26:H-22-(rs.length-1)*26;for(let i=0;i<rs.length;i++)await show(prose(rs[i],narrow?14:40,y0+i*(narrow?23:26),fs,i?null:GREEN))},
  async win(){const ln=cur(),a=ln.l[0],b=ln.r[ln.r.length-1],p=el("rect",{x:a.x-F*.3,y:ln.y-F*.76,width:b.x+b.w-a.x+F*.6,height:F*1.08,rx:F*.2,fill:"rgba(30,158,90,.10)",stroke:GREEN,"stroke-width":F*.055,opacity:0},back);
   [...ln.l,...ln.r].forEach(t=>t.g.querySelectorAll("text").forEach(e=>e.setAttribute("fill",GREEN)));await tween(450,k=>p.setAttribute("opacity",k))}};
 let ro=null;if(window.ResizeObserver){ro=new ResizeObserver(()=>{const w=box.clientWidth,h=box.clientHeight;if(!dead&&w&&h&&(w<h*1.15)!==narrow&&def.replay)def.replay()});ro.observe(box)}
 return{B,text:()=>lines.map(ln=>[ln.l,ln.r].map(s=>s.map(t=>t.s).join(" ")).join(" = ")),stop(){dead=true;if(ro)ro.disconnect();if(skip)skip()},again:box.querySelector(".wragain")}}

/* a lesson step on the written board. The pupil can go on at any time; ↻ writes it again. */
export const writeBoard=def=>({lab:"board",say:def.say,draw:()=>[],ix:({room,api})=>{const box=room.el.querySelector(".labin");let E=null;
 const play=()=>{if(E)E.stop();delete box.dataset.end;const me=E=engine(box,api,{...def,replay:()=>{api.say(def.say);play()}});me.again.onclick=()=>{api.say(def.say);play()};
  (async()=>{await me.B.begin();await def.run(me.B)})().then(()=>{box.dataset.lines=me.text().join(" | ");box.dataset.end="1"},e=>{if(e.message!=="stopped")throw e})};
 play();return{stop(){E.stop()}}}});
