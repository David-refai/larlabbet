import {DIVS,L,REDUCED,esc,svgPoint,t3} from "./core.js";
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

   The pupil's turn (David 2026-12-30: more interactive, and not possible to click through). These wait for the pupil; Olle asks
   the question, the answer is given on the board itself or with the buttons under it (#ask, in the place of "Nästa"):
     B.choose(q, opts)         which move? opts = [{t:"− x",ok:1},{t:"− 2",why:t3,l:["3x"],r:["x","+ 6"]}]. A move that doesn't help is
                               written out as a faded trial line, so the pupil sees what it leads to, and is then taken back
     B.tap(q, refs, o)         tap terms in the current line, e.g. the two that make 0. o = {why:{l1:t3}, hint}
     "6?<r0,r1" in B.next      the pupil works out this term and types it; B.next(l,r,{r0:{q,hint}}) holds the question
     B.drag(ref, q)            drag the term over the "=" (or tap it): it changes sign on the way. Same terms as B.hop
     B.type(t3, a, ans, o)     a sum such as "3 · 3 + 2" beside the last line that the pupil works out
     B.build({...})            make the equation from cards; B.find(q, n, why) tap the line with the mistake
     B.erase(n)                the lines from n on are wiped; B.free({a,b,c,d}) the pupil solves ax + b = cx + d with any moves
   def.turns: true locks "Nästa" until run() is through. After two wrong tries there is always a way on ("Visa svaret").
   ===================================================================== */
const NSV="http://www.w3.org/2000/svg",HAND='"Caveat","Segoe Print","Bradley Hand",cursive',TEXT='"Figtree","IBM Plex Sans Arabic",sans-serif';
const INK="#1d2433",BLUE="#2257c9",RED="#d63b2f",GREEN="#17804a",ORANGE="#e07b00",MUTE="#55617d";
const ease=k=>k<.5?4*k*k*k:1-(-2*k+2)**3/2;
const parse=s=>{const m=/^(.*?)(\?)?(?:([<~])([lr\d,]+)|(!))?$/.exec(s);return{s:m[1],ask:!!m[2],src:m[4]?m[4].split(","):[],hop:m[3]==="~",neu:!!m[5]}};
const T3=(sv,en,ar)=>t3(sv,en,ar);
/* the terms of ax + b; "0" when nothing is left */
const side=(a,b)=>{const o=[];if(a)o.push((a<0?"− ":"")+(Math.abs(a)===1?"":Math.abs(a))+"x");if(b||!a)o.push((o.length?(b<0?"− ":"+ "):b<0?"− ":"")+Math.abs(b));return o};

function engine(box,api,def){
 box.className="labin wr";
 box.innerHTML=`<svg class="wrs" direction="ltr"></svg><button class="wragain" aria-label="${L(t3("Visa igen","Show again","أعد العرض"))}">↻</button>`;
 const svg=box.querySelector("svg");let dead=false,skip=null,uid=0,done=0,left=def.keep||0,pend=null;
 const narrow=box.clientWidth<box.clientHeight*1.15,ar=(box.clientHeight||430)/(box.clientWidth||1000);
 const need=def.turns?Math.min(600,Math.max(430,(def.head?def.head.length*30+14:0)+def.gaps.reduce((a,b)=>a+b,0)*86+(def.foot||def.tail?106:0)+90)):600;
 /* a low phone screen: the board gets wider in its own units instead of narrower on the screen, and the words grow with it */
 const H=Math.max(narrow?need:410,Math.min(narrow?800:620,(narrow?440:1000)*ar)),W=narrow?Math.min(def.turns?560:440,Math.max(440,H/ar)):1000,EQ=narrow?Math.round(W*.473):282,WS=narrow?W/440:1;
 svg.setAttribute("viewBox",`0 0 ${W} ${H.toFixed(0)}`);
 const el=(n,a,p=svg)=>{const e=document.createElementNS(NSV,n);for(const k in a)e.setAttribute(k,a[k]);p.appendChild(e);return e};
 const back=el("g",{}),ink=el("g",{}),over=el("g",{});
 const chk=()=>{if(dead)throw new Error("stopped")},ms=n=>REDUCED||left>0?0:n;
 const wait=async n=>{await new Promise(r=>setTimeout(r,ms(n)));chk()};
 const read=async n=>{await new Promise(r=>{const id=setTimeout(r,ms(n));skip=()=>{clearTimeout(id);r()}});skip=null;chk()};
 svg.addEventListener("click",()=>{if(skip)skip()});
 const tween=async(d,f)=>{await new Promise(r=>{if(!ms(d)){f(1);r();return}const t0=performance.now(),tick=n=>{if(dead){r();return}const k=Math.max(0,Math.min(1,(n-t0)/d));f(k);k<1?requestAnimationFrame(tick):r()};requestAnimationFrame(tick)});chk()};
 /* ---- layout: line heights from the room there is ---- */
 const headH=def.head?(narrow?def.head.length*30+14:54):0,footH=narrow?(def.turns&&!def.foot&&!def.tail?16:106):def.foot?44:0,sum=def.gaps.reduce((a,b)=>a+b,0);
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
 function arrow(x1,y1,x2,y2,col=ORANGE,one=false){if(one&&y2-y1<F*.5)col="none";const dy=(y2-y1)*.62,p=el("path",{d:`M${x1},${y1}C${x1},${y1+dy} ${x2},${y2-dy} ${x2},${y2}`,fill:"none",stroke:col,"stroke-width":F*.062,"stroke-linecap":"round"},over),n=p.getTotalLength();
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
 /* a move such as "− 15x" has 82 units before the words begin */
 const noteF=s=>{const t=label(s,0,0,F*.86,{font:HAND,weight:700});t.g.remove();return F*.86*(narrow?1:Math.min(1,82/t.w))};
 /* prose with the maths in it kept together and bold. wrap: rows of words that fit in max; prose: one row as text */
 const MATH=/((?:[−+] )?(?:\d+x?|x(?![a-zåäö]))(?: [−+·×÷=\/] (?:\d+x?|x(?![a-zåäö])))*)/;
 const fill=(e,row,lead)=>row.forEach((c,i)=>{if(i)e.appendChild(document.createTextNode(" "));c.forEach(([w,m])=>{const q=el("tspan",m?{style:"font-weight:700",fill:/x/.test(w)?BLUE:INK}:lead&&!i?{style:"font-weight:700",fill:lead}:{},e);q.textContent=w})});
 function wrap(str,fs,max){const cs=[[]];str.split(MATH).forEach((p,i)=>{if(i%2)cs[cs.length-1].push([p,1]);else p.split(" ").forEach((w,j)=>{if(j)cs.push([]);if(w)cs[cs.length-1].push([w,0])})});
  const wide=row=>{const e=el("text",{"font-size":fs,style:`font-family:${TEXT};font-weight:500`,opacity:0});fill(e,row);const w=e.getComputedTextLength();e.remove();return w},rs=[[]];
  cs.filter(c=>c.length).forEach(c=>{const r=rs[rs.length-1];if(r.length&&wide([...r,c])>max)rs.push([c]);else r.push(c)});return rs}
 function prose(row,x,y,fs,lead){const g=el("g",{class:"wrw",transform:`translate(${x},${y})`,opacity:0},ink),e=el("text",{"font-size":fs,style:`font-family:${TEXT};font-weight:500`,fill:"#33405f"},g);fill(e,row,lead);return{g,w:e.getComputedTextLength(),x0:0,fs}}
 const show=b=>reveal(b.g,b.x0,b.w,120+b.w*1.7,b.fs,b.rtl);
 const B={wait,
  /* tell: Olle says it, and the board goes on at once */
  tell(t){if(!dead&&api.say)api.say(t)},
  async say(t){chk();if(api.say)api.say(t);await read(Math.min(6500,1300+L(t).length*46))},
  async begin(){if(document.fonts&&document.fonts.load)await Promise.race([document.fonts.load(`700 40px Caveat`,"3x + 2 = 8").catch(()=>{}),new Promise(r=>setTimeout(r,1500))]);chk();
   /* without the handwriting font another one steps in; if it is wider, everything is written smaller */
   const m=el("text",{"font-size":100,style:`font-family:${HAND};font-weight:700`,opacity:0});m.textContent="3x+2−x=8";F=F1*Math.min(1,345/(m.getComputedTextLength()||345));m.remove();
   if(def.head){const hs=def.head.map((h,i)=>{const s=L(h);return label(s,narrow?14:i?W*.56:40,narrow?26+i*30:36,narrow?19:23,{fill:INK})});for(const h of hs)await show(h)}},
  async eq(l,r){const ln=row(l,r,Y[lines.length]);lines.push(ln);for(const t of [...ln.l,ln.eq,...ln.r])await write(t)},
  async next(l,r,asks={}){clearRings();const a=cur(),b=row(l,r,Y[lines.length]);lines.push(b);const all=[...b.l,...b.r];
   /* what does not change moves straight down */
   const down=all.filter(t=>t.o.src.length===1&&!t.o.hop&&!t.o.ask).map(t=>({t,f:ref(t.o.src[0],a)}));
   down.push({t:b.eq,f:a.eq});down.forEach(d=>{if(d.t.den)d.t.den.setAttribute("opacity",0);d.dx=d.t===b.eq?0:(d.t.f?d.t.f.n[0]:d.t.bx)-d.f.bx});
   await tween(720,k=>{const e=ease(k);down.forEach(({t,f,dx})=>{vis(t,1);at(t,f.x-dx+(t.x-f.x+dx)*e,f.y+(t.y-f.y)*e-(t.num?0:0))})});
   /* the new red terms come from the note beside the line above */
   const neu=all.filter(t=>t.o.neu);if(neu.length){const n=a.note;await tween(780,k=>{const e=ease(k);neu.forEach(t=>{vis(t,1);const x0=n?n.x:t.x,y0=n?n.y:t.y-40;at(t,x0+(t.x-x0)*e,y0+(t.y-y0)*e)})})}
   const den=all.filter(t=>t.den);if(den.length)await tween(420,k=>den.forEach(t=>t.den.setAttribute("opacity",k)));
   /* terms that belong together run along arrows and become one */
   for(const t of all.filter(t=>t.o.src.length>1||t.o.ask&&t.o.src.length)){const fs=t.o.src.map(s=>ref(s,a)),as=fs.map((f,i)=>arrow(mid(f),from(f,a),mid(t)+(i-(fs.length-1)/2)*F*.46,top(t)-F*.08,ORANGE,fs.length<2)),gs=fs.map(ghost);
    await tween(900,k=>{const e=ease(k);as.forEach((q,i)=>{q.draw(Math.min(1,e*1.12));const p=q.pt(e);gs[i].g.setAttribute("transform",`translate(${p.x-(gs[i].bx+gs[i].w)/2},${p.y+F*.25+e*F*.4}) `);gs[i].g.setAttribute("opacity",e<.75?.9:(1-e)*3.6)})});
    gs.forEach(g=>g.g.remove());
    if(t.o.ask){const k=(b.l.includes(t)?"l"+b.l.indexOf(t):"r"+b.r.indexOf(t)),q=asks[k]||{},s=t.s.replace(/^[+−] /,"");if(t.bx){t.g.setAttribute("opacity",1);[...t.g.querySelectorAll("text")].slice(1).forEach(e=>e.setAttribute("opacity",0))}
     await slot(t.x+t.bx,t.y,F,s,q,k[0]==="l"?t.x+t.w:0);t.g.querySelectorAll("text").forEach(e=>e.removeAttribute("opacity"));vis(t,1)}
    else await write(t);as.forEach(q=>q.dim())}},
  /* a term crosses the "=" and changes sign on the way */
  async hop(k,p0){const t=ref(k),a=lines[lines.length-2],f=ref(t.o.src[0],a),q=arrow(mid(f),from(f,a),mid(t),top(t)-F*.08,RED),g=ghost(f),h=ghost(t);h.g.setAttribute("opacity",0);h.g.querySelectorAll("text").forEach(e=>e.setAttribute("fill",RED));
   const side=Math.sign(mid(f)-EQ);
   /* dropped by the pupil: only the last bit is left, and the arrow shows the way it went */
   if(p0){g.g.remove();h.g.setAttribute("opacity",1);const x1=mid(t),y1=t.y-F*.25;await tween(360,k2=>{const e=ease(k2);q.draw(e);h.g.setAttribute("transform",`translate(${p0.x+(x1-p0.x)*e-(h.bx+h.w)/2},${p0.y+(y1-p0.y)*e+F*.25})`)})}
   else await tween(1500,k2=>{const e=ease(k2);q.draw(Math.min(1,e*1.1));const p=q.pt(e),over2=Math.sign(p.x-EQ)!==side;[g,h].forEach(c=>c.g.setAttribute("transform",`translate(${p.x-(c.bx+c.w)/2},${p.y+F*.25+e*F*.55})`));g.g.setAttribute("opacity",over2?0:1);h.g.setAttribute("opacity",over2?1:0)});
   g.g.remove();h.g.remove();t.g.querySelectorAll("text").forEach(e=>e.setAttribute("fill",RED));vis(t,1);vis(f,.35);q.dim()},
  async border(){const y2=Y[Math.min(lines.length,Y.length-1)]+F*.3,p=el("path",{d:`M${EQ},${Y[0]-F*.95}V${Y[0]-F*.55}M${EQ},${Math.max(Y[0]+F*.02,cur().wb||0)}V${y2-F*.85}`,stroke:"#9aa8c4","stroke-width":2,"stroke-dasharray":"7 7",fill:"none",opacity:0},back);await tween(400,k=>p.setAttribute("opacity",k))},
  async strike(...ks){const ts=ks.map(k=>ref(k)),d=ts.map(t=>slash(t.x-F*.04,t.y+F*.08,t.x+t.w+F*.06,t.y-F*.58));for(const f of d)await tween(320,f);ts.forEach(t=>vis(t,.45))},
  async shorten(k){const t=ref(k),n=t.f.n,c=/^\d+/.exec(n[2])[0].length/n[2].length,fs=F*.78,y=t.y;
   for(const f of [slash(t.x+n[0]-fs*.08,y-F*.36,t.x+n[0]+n[1]*c+fs*.04,y-F*.42-fs*.56,.05),slash(t.x+t.f.d[0]-fs*.08,y+F*.48,t.x+t.f.d[0]+t.f.d[1]+fs*.08,y+F*.42-fs*.56,.05)])await tween(300,f)},
  async ring(...ks){const es=ks.map(k=>{const t=ref(k),x=t.x+t.bx,w=t.w-t.bx,cx=x+w/2+(/0$/.test(k)?F*.07:0),cy=t.y-F*.24,rx=w/2+F*.13,ry=F*.52,p=el("path",{d:`M${cx+rx*.5},${cy-ry*.98}C${cx-rx*.7},${cy-ry*1.35} ${cx-rx*1.25},${cy-ry*.2} ${cx-rx*.95},${cy+ry*.4}C${cx-rx*.55},${cy+ry*1.25} ${cx+rx*.75},${cy+ry*1.2} ${cx+rx},${cy+ry*.2}C${cx+rx*1.1},${cy-ry*.55} ${cx+rx*.5},${cy-ry*1.1} ${cx-rx*.1},${cy-ry*1.02}`,fill:"none",stroke:ORANGE,"stroke-width":F*.06,"stroke-linecap":"round"},over),n=p.getTotalLength();p.setAttribute("stroke-dasharray",`0 ${n}`);rings.push(p);return[p,n]});
   await tween(650,k=>es.forEach(([p,n])=>p.setAttribute("stroke-dasharray",`${n*k} ${n}`)))},
  async note(s){const y=cur().y,x=narrow?W-10:556;const l=label(s,narrow?x:x+16,y,noteF(s),{fill:RED,font:HAND,weight:700,anchor:narrow?"end":"start"}),lx=narrow?x-l.w-12:x;el("path",{d:`M${lx},${y-F*.62}V${y+F*.16}`,stroke:"#b7c1d6","stroke-width":2.5,"stroke-linecap":"round"},ink);cur().note={x:narrow?x-l.w:x+16,y};await show(l)},
  /* the step in words: beside the line on a wide screen, under it on a phone */
  async words(t){const ln=cur();if(!narrow){const fs=20.5,dy=26,rs=wrap(L(t),fs,W-660-12),y0=ln.y-F*.22+fs*.35-(rs.length-1)*dy/2;for(let i=0;i<rs.length;i++)await show(prose(rs[i],660,y0+i*dy,fs));return}
   const fs=17*Math.min(1.2,WS),dy=fs*1.24,rs=wrap(L(t),fs,W-26),y0=ln.y+F*([...ln.l,...ln.r].some(q=>q.f)?1.02:.68);for(let i=0;i<rs.length;i++)await show(prose(rs[i],14,y0+i*dy,fs));ln.wb=y0+(rs.length-1)*dy+8},
  /* the answer put into both sides, beside the last line (at the bottom on a phone) */
  async check(t,a,b){const x=narrow?14:556,y=narrow?H-footH+22:cur().y-F*.52,items=[a,b+"  ✓"];await show(prose(wrap(L(t),narrow?17:20.5,900)[0],x,y,narrow?17:20.5,GREEN));let q=x;
   for(let i=0;i<2;i++){const l=label(items[i],q,narrow?y+34+i*34:y+38,narrow?32:31,{fill:INK,font:HAND,weight:700});await show(l);if(!narrow)q+=l.w+30;await wait(300)}},
  /* one sentence at the bottom of the board */
  async example(t){const fs=narrow?17:21,rs=wrap(L(t),fs,W-(narrow?26:120)),y0=narrow?H-footH+26:H-22-(rs.length-1)*26;for(let i=0;i<rs.length;i++)await show(prose(rs[i],narrow?14:40,y0+i*(narrow?23:26),fs,i?null:GREEN))},
  async win(){const ln=cur(),a=ln.l[0],b=ln.r[ln.r.length-1],p=el("rect",{x:a.x-F*.3,y:ln.y-F*.76,width:b.x+b.w-a.x+F*.6,height:F*1.08,rx:F*.2,fill:"rgba(30,158,90,.10)",stroke:GREEN,"stroke-width":F*.055,opacity:0},back);
   [...ln.l,...ln.r].forEach(t=>t.g.querySelectorAll("text").forEach(e=>e.setAttribute("fill",GREEN)));await tween(450,k=>p.setAttribute("opacity",k))}};
 /* ---- the pupil's turn ---- */
 const foot=()=>document.getElementById("ask");
 const shut=()=>{const f=foot();if(f){f.innerHTML="";f.hidden=true;f.onclick=null;f.parentNode.classList.remove("asking")}delete box.dataset.ask;over.querySelectorAll(".wrhit").forEach(e=>e.remove())};
 const panel=(html,cls)=>{const f=foot();if(!f)return document.createElement("div");f.innerHTML=html;f.className="asks "+cls;f.hidden=false;f.parentNode.classList.add("asking");return f};
 const hintP=t=>panel(`<span class="askh">${esc(L(t))}</span>`,"note");
 /* kind, question, open(ok, no). ok(v) ends the turn, no(t3) counts a wrong try and lets Olle say why. A turn already
    taken before the board was drawn again (a turned phone) is passed at once. */
 async function turn(kind,q,open){chk();if(left>0){left--;done++;return undefined}let miss=0;if(q&&api.say)api.say(q);box.dataset.ask=kind;
  const v=await new Promise(res=>{pend=res;open(res,t=>{miss++;if(t&&api.say)api.say(t);return miss})});pend=null;chk();shut();done++;if(api.mark)api.mark(miss===0);return v}
 const shake=e=>{e.classList.remove("wrno");void e.getBoundingClientRect();e.classList.add("wrno")};
 const hit=(x,y,w,h,name)=>el("rect",{class:"wrhit",x,y,width:w,height:h,rx:F*.2,tabindex:0,role:"button","aria-label":name},over);
 const press=(e,f)=>{e.addEventListener("click",ev=>{ev.stopPropagation();f(ev)});e.addEventListener("keydown",ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();f(ev)}})};
 const terms=ln=>[...ln.l.map((t,i)=>["l"+i,t]),...ln.r.map((t,i)=>["r"+i,t])];
 const box1=t=>[t.x-F*.13,t.y-F*(t.f?1.05:.84),t.w+F*.26,F*(t.f?1.7:1.14)];
 /* an empty box that the pupil fills in with the keys under the board (or the keyboard) */
 async function slot(x,y,fs,ans,{q,hint}={},end=0){const w=Math.max(ans.length,2)*fs*.42+fs*.24,x0=end?Math.min(x-fs*.04,end+fs*.14-w):x-fs*.04,g=el("g",{class:"wrslot"},over),r=el("rect",{x:x0,y:y-fs*.8,width:w,height:fs*1.08,rx:fs*.18},g),t=el("text",{x:x0+fs*.12,y,"font-size":fs,style:`font-family:${HAND};font-weight:700`},g);
  await turn("type",q,(ok,no)=>{let v="",n=0;const put=()=>{t.textContent=v;g.classList.toggle("has",!!v)};
   const keys=["1","2","3","4","5","x","⌫","6","7","8","9","0","−","✓"],f=panel(keys.map(k=>`<button class="askk${k==="✓"?" go":k==="⌫"?" del":""}" data-k="${k}" aria-label="${k==="⌫"?"Sudda":k==="✓"?"Klar":k}">${k}</button>`).join(""),"keys");
   const key=k=>{if(k==="⌫")v=v.slice(0,-1);else if(k==="✓"){if(!v)return;const a=v.replace(/^1x$/,"x").replace(/^− ?/,"− ");if(a===ans){ok();return}
      n=no(typeof hint==="function"?hint(v,n+1):Array.isArray(hint)?hint[Math.min(n,hint.length-1)]:hint);shake(g);v="";
      if(n>=2&&!f.querySelector(".asks1")){f.insertAdjacentHTML("beforeend",`<button class="asks1">${esc(L(T3("Visa svaret","Show the answer","أظهر الجواب")))}</button>`);f.querySelector(".asks1").onclick=e=>{e.stopPropagation();v=ans;put();setTimeout(ok,ms(500))}}}
     else if(v.length<5)v+=k;put()};
   f.onclick=e=>{const b=e.target.closest(".askk");if(b)key(b.dataset.k)};
   keyIn=e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key==="Enter"?"✓":e.key==="Backspace"?"⌫":e.key==="-"?"−":e.key.toLowerCase();if(keys.includes(k)&&!(k==="✓"&&e.target.closest&&e.target.closest("button"))){e.preventDefault();e.stopPropagation();key(k)}};
   document.addEventListener("keydown",keyIn,true)});
  offKeys();g.remove()}
 let keyIn=null;const offKeys=()=>{if(keyIn)document.removeEventListener("keydown",keyIn,true);keyIn=null};
 /* what a move leads to, faded, in the place of the next line. Returns the way to take it away */
 async function trial(note,l,r){const n0=ink.childNodes.length,ln=l?row(l,r,Y[Math.min(lines.length,Y.length-1)]):null,y=cur().y;
  label(note,narrow?W-10:572,y,noteF(note),{fill:ORANGE,font:HAND,weight:700,anchor:narrow?"end":"start"});
  const g=el("g",{class:"wrtry",opacity:0},ink);[...ink.childNodes].slice(n0).forEach(e=>{if(e!==g){e.setAttribute("opacity",1);g.appendChild(e)}});
  await tween(380,k=>g.setAttribute("opacity",k*.62));return()=>g.remove()}
 Object.assign(B,{
  /* returns the move that was taken: more than one can be right (B.free) */
  async choose(q,opts){if(left>0){left--;done++;const i=kept[picks++];return opts[i]&&opts[i].ok?opts[i]:opts.find(o=>o.ok)}
   const txt=typeof opts[0].t!=="string";const i=await turn("choose",q,(ok,no)=>{const gone=new Set;let busy=false;
    const show=()=>{const f=panel(opts.map((o,i)=>`<button class="askc" data-i="${i}"${gone.has(i)?" disabled":""}>${esc(L(o.t))}</button>`).join(""),"chips"+(txt?" txt":""));
     f.onclick=async e=>{const b=e.target.closest(".askc");if(!b||busy)return;const i=+b.dataset.i,o=opts[i];if(o.ok){ok(i);return}
      gone.add(i);no(o.why);if(!o.l){shake(b);b.disabled=true;return}
      busy=true;let off;try{off=await trial(o.t,o.l,o.r)}catch(x){return}
      const p=panel(`<button class="askb">↩ ${esc(L(T3("Sudda och välj igen","Rub it out and choose again","امسح واختر من جديد")))}</button>`,"chips");
      p.onclick=e2=>{if(!e2.target.closest(".askb"))return;off();busy=false;if(api.say)api.say(q);show()}}};show()});
   kept[picks++]=i;return opts[i]},
  async tap(q,want,{why={},hint}={}){const ln=cur(),all=terms(ln);await turn("tap",q,(ok,no)=>{const got=new Set;hintP(T3("Tryck direkt på tavlan","Tap right on the board","اضغط على السبورة مباشرة"));
    const rs=all.map(([k,t])=>{const r=hit(...box1(t),t.s);r.dataset.k=k;press(r,()=>{if(got.has(k))return;if(want.includes(k)){got.add(k);r.classList.add("on");if(got.size===want.length)ok()}
      else{shake(r);if(no(why[k]||hint)>=2)rs.forEach(([k2,r2])=>{if(want.includes(k2))r2.classList.add("tip")})}});return[k,r]})})},
  /* the pupil pulls the term over the "="; a tap sends it over by itself */
  async drag(k,q){const t=ref(k),a=lines[lines.length-2],f=ref(t.o.src[0],a),sd=Math.sign(mid(f)-EQ);
   const p0=await turn("drag",q,(ok,no)=>{hintP(T3("Dra termen över likhetstecknet","Drag the term over the equals sign","اسحب الحد عبر علامة المساواة"));
    const r=hit(...box1(f),f.s);r.classList.add("grab");let on=null;
    const mv=p=>{const o2=Math.sign(p.x-EQ)!==sd;[on.g,on.h].forEach(c=>c.g.setAttribute("transform",`translate(${p.x-(c.bx+c.w)/2},${p.y+F*.25})`));on.g.g.setAttribute("opacity",o2?0:1);on.h.g.setAttribute("opacity",o2?1:0);on.o=o2;on.p=p};
    r.addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();try{r.setPointerCapture(e.pointerId)}catch(x){}const g=ghost(f),h=ghost(t);h.g.querySelectorAll("text").forEach(e=>e.setAttribute("fill",RED));on={g,h,s:svgPoint(svg,e),far:false};mv(on.s);vis(f,.25)});
    r.addEventListener("pointermove",e=>{if(!on)return;const p=svgPoint(svg,e);if(Math.hypot(p.x-on.s.x,p.y-on.s.y)>8)on.far=true;mv(p)});
    const end=()=>{if(!on)return;const d=on;on=null;d.g.g.remove();d.h.g.remove();vis(f,1);if(!d.far)ok(null);else if(d.o)ok(d.p);else if(api.say)api.say(T3("Dra längre, förbi likhetstecknet.","Drag it further, past the equals sign.","اسحب أبعد، إلى ما بعد علامة المساواة."))};
    r.addEventListener("pointerup",end);r.addEventListener("pointercancel",end);r.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();ok(null)}})});
   await B.hop(k,p0||null)},
  /* "3 · 3 + 2 = [ ]" that the pupil works out; the second side is written by the board */
  async type(t,a,ans,o={}){const i=typed++,x=narrow?14:556,y0=narrow?H-footH+22:cur().y-F*.52,fs=narrow?32:31;if(!i)await show(prose(wrap(L(t),narrow?17:20.5,900)[0],x,y0,narrow?17:20.5,GREEN));
   const X=narrow?x:typeX||x,y=narrow?y0+34+i*34:y0+38,l=label(a+" = ",X,y,fs,{fill:INK,font:HAND,weight:700});await show(l);const xa=X+l.w+fs*.3;
   if(o.q)await slot(xa,y,fs,ans,o);const v=label(ans+(o.ok?"  ✓":""),xa,y,fs,{fill:o.ok?GREEN:INK,font:HAND,weight:700});await show(v);typeX=xa+v.w+30},
  /* the equation made from cards. l and r: how many places on each side; cards: the terms; ok(vals) = nothing when right, or
     {at:[places to empty], why:t3} */
  async build({q,names,l,r,cards,ok:judge}){const y=Y[0],n0=l+r,gp=F*.72,bw=Math.min(F*1.8,(W-(narrow?30:80)-(n0-1)*gp)/n0),ps=[];let x=narrow?(W-n0*bw-(n0-1)*gp)/2:40;const g=el("g",{},over),plus=(x,s="+")=>{const e=el("text",{x,y,"text-anchor":"middle","font-size":F,style:`font-family:${HAND};font-weight:700`,fill:INK},g);e.textContent=s};
   for(let i=0;i<l+r;i++){ps.push(x);x+=bw;if(i<n0-1)plus(x+gp/2,i===l-1?"=":"+");x+=gp}
   names.forEach((n,i)=>{const c=i?(ps[l]+ps[l+r-1]+bw)/2:(ps[0]+ps[l-1]+bw)/2,e=el("text",{x:c,y:y+F*.72,"text-anchor":"middle","font-size":narrow?16:19,style:`font-family:${TEXT};font-weight:600`,fill:MUTE},g);e.textContent=L(n)});
   await turn("build",q,(ok,no)=>{const v=ps.map(()=>null);let at=0;
    const bs=ps.map((px,i)=>{const s=el("g",{class:"wrslot"},g);el("rect",{x:px,y:y-F*.82,width:bw,height:F*1.1,rx:F*.18},s);const t=el("text",{x:px+bw/2,y,"text-anchor":"middle","font-size":F*.92,style:`font-family:${HAND};font-weight:700`},s);
      const h=hit(px,y-F*.82,bw,F*1.1,"");h.classList.add("bare");press(h,()=>{v[i]=null;at=i;draw()});return{s,t}});
    const draw=()=>{bs.forEach((b,i)=>{b.t.textContent=v[i]===null?"":cards[v[i]];b.s.classList.toggle("has",v[i]!==null);b.s.classList.toggle("now",i===at)});
      const f=panel(cards.map((c,i)=>`<button class="askc" data-i="${i}"${v.includes(i)?" disabled":""}>${esc(c)}</button>`).join(""),"chips cards");
      f.onclick=e=>{const b=e.target.closest(".askc");if(!b||v[at]!==null)return;v[at]=+b.dataset.i;at=v.indexOf(null);draw();if(at<0){const bad=judge(v.map(i=>cards[i]));if(!bad){ok();return}
        const n=no(bad.why);bad.at.forEach(i=>shake(bs[i].s));setTimeout(()=>{if(dead)return;bad.at.forEach(i=>v[i]=null);at=v.indexOf(null);draw();
         if(n>=2&&bad.tip)bad.tip.forEach(c=>{const e=foot().querySelector(`[data-i="${cards.indexOf(c)}"]`);if(e)e.classList.add("tip")})},ms(700))}}};draw()});g.remove()},
  /* a finished solution with one mistake: tap the line where it comes in */
  async find(q,n,why={}){await turn("find",q,(ok,no)=>{hintP(T3("Tryck på raden på tavlan","Tap the line on the board","اضغط على السطر في السبورة"));
    const rs=lines.map((ln,i)=>{const x0=ln.l[0].x-F*.35,r=hit(x0,ln.y-F*.9,ln.end-x0+F*.1,F*1.2,"rad "+(i+1));press(r,()=>{if(i===n){ok();return}shake(r);if(no(why[i])>=2)rs[n].classList.add("tip")});return r})})},
  async erase(n){const gone=lines.splice(n);await tween(420,k=>gone.forEach(ln=>[...ln.l,ln.eq,...ln.r].forEach(t=>vis(t,1-k))));gone.forEach(ln=>[...ln.l,ln.eq,...ln.r].forEach(t=>t.g.remove()));over.querySelectorAll("path").forEach(p=>p.remove());rings=[];cur().note=null},
  /* the pupil's own solution: any move, worked out by the board. A move that makes it simpler stays; one that doesn't is shown and taken back */
  async free({a,b,c,d}){await B.eq(side(a,b),side(c,d));const D=DIVS();let n=0;
   /* how far it is to "x = a number": x on both sides, numbers on both sides, a number beside x, more than one x */
   const cost=(a,b,c,d)=>a&&c?4+(b&&d?1:0):((a?b:d)?2:0)+(Math.abs(a||c)===1?0:1);
   const text=m=>m.k==="/"?D+" "+m.v:(m.v<0?"− ":"+ ")+(m.k==="x"?(Math.abs(m.v)===1?"":Math.abs(m.v))+"x":Math.abs(m.v));
   const doIt=({k,v})=>k==="/"?[a/v,b/v,c/v,d/v]:k==="x"?[a+v,b,c+v,d]:[a,b+v,c,d+v];
   while(cost(a,b,c,d)){const all=[],add=(k,v)=>{if(v&&!all.some(m=>m.k===k&&m.v===v))all.push({k,v})},now=cost(a,b,c,d);
    if(a)add("x",-a);if(c)add("x",-c);if(b){add("n",-b);add("n",b)}if(d)add("n",-d);[a,c].forEach(k=>{if(Math.abs(k)>1)add("/",Math.abs(k))});
    const opts=all.map(m=>{const [a2,b2,c2,d2]=doIt(m),t=text(m),whole=[a2,b2,c2,d2].every(Number.isInteger),neg=(!a2||!c2)&&(a2||c2)<0;
      if(whole&&!neg&&cost(a2,b2,c2,d2)<now)return{t,ok:1,m};
      return{t,l:whole?side(a2,b2):null,r:whole?side(c2,d2):null,why:!whole?T3("Då får vi bråk. Det går, men det blir krångligare. Prova något annat först.","Then we get fractions. It works, but gets messy. Try something else first.","سينتج كسور. ممكن لكنه معقّد. جرّب شيئًا آخر أولًا.")
        :neg?T3("Rätt räknat, men nu är det minus framför x. Börja hellre med den sida som har minst x.","Worked out right, but now there is a minus in front of x. Rather start with the side that has fewer x.","الحساب صحيح، لكن صار أمام x إشارة ناقص. الأفضل أن تبدأ بالطرف الذي فيه x أقل.")
        :a2&&c2?T3("Rätt räknat, men ekvationen blev inte enklare. Vad ska bort för att x bara ska finnas på en sida?","Worked out right, but the equation got no simpler. What must go so that x is on one side only?","الحساب صحيح لكن المعادلة لم تصبح أبسط. ما الذي نحذفه ليبقى x في طرف واحد فقط؟")
        :T3("Rätt räknat, men x står fortfarande inte ensamt. Vilket tal ska bort från den sida där x står?","Worked out right, but x still doesn't stand alone. Which number must go from the side where x is?","الحساب صحيح، لكن x ما زال ليس وحده. أي عدد يجب حذفه من الطرف الذي فيه x؟")}}).sort((p,q)=>p.t.localeCompare(q.t));
    const o=await B.choose(n?T3("Bra! Vad gör du nu på båda sidor?","Good! What do you do to both sides now?","جيد! ماذا تفعل الآن في الطرفين؟"):def.ask,opts),m=o.m,h=[a,b,c,d];n++;
    await B.note(o.t);
    await B.words(m.k==="/"?T3(`Dela båda sidor med ${m.v}.`,`Divide both sides by ${m.v}.`,`نقسم الطرفين على ${m.v}.`):m.v<0?T3(`Ta bort ${text(m).slice(2)} från båda sidor.`,`Take ${text(m).slice(2)} away from both sides.`,`نحذف ${text(m).slice(2)} من الطرفين.`):T3(`Lägg till ${text(m).slice(2)} på båda sidor.`,`Add ${text(m).slice(2)} to both sides.`,`نضيف ${text(m).slice(2)} إلى الطرفين.`));
    [a,b,c,d]=doIt(m);
    const from1=(a0,b0,a1,b1,s)=>{const old=side(a0,b0);return side(a1,b1).map(q=>q+"<"+s+Math.max(0,old.findIndex(z=>/x/.test(z)===/x/.test(q))))};
    const l=from1(h[0],h[1],a,b,"l"),r=from1(h[2],h[3],c,d,"r"),asks={};
    /* the last sum is the pupil's */
    if(!cost(a,b,c,d)&&m.k!=="x"){const was=a?h[3]:h[1],sum=`${was<0?"− "+-was:was} ${text(m)}`,q=a?r:l;q[0]=q[0].replace("<","?<");
     asks[a?"r0":"l0"]={q:T3(`Nu blir x ensamt. Räkna ut talet på andra sidan: ${sum}.`,`Now x stands alone. Work out the number on the other side: ${sum}.`,`الآن يبقى x وحده. احسب العدد في الطرف الآخر: ${sum}.`),hint:T3(`Gör samma sak med talet på andra sidan: ${sum}.`,`Do the same to the number on the other side: ${sum}.`,`افعل الشيء نفسه بالعدد في الطرف الآخر: ${sum}.`)}}
    await B.next(l,r,asks)}
   return a?d:b}
 });
 let typed=0,typeX=0,picks=0;const kept=(def.kept||[]).slice();
 let ro=null;if(window.ResizeObserver){ro=new ResizeObserver(()=>{const w=box.clientWidth,h=box.clientHeight;if(!dead&&w&&h&&(w<h*1.15)!==narrow&&def.replay)def.replay()});ro.observe(box)}
 return{B,text:()=>lines.map(ln=>[ln.l,ln.r].map(s=>s.map(t=>t.s).join(" ")).join(" = ")),stop(){dead=true;if(ro)ro.disconnect();if(skip)skip();offKeys();shut();if(pend)pend()},turns:()=>({keep:done,kept}),again:box.querySelector(".wragain")}}

/* a lesson step on the written board. ↻ writes it again. Without the pupil's turns "Nästa" is open all the time; with
   def.turns it opens when the board is done. A phone that is turned gets a new layout and keeps the turns already taken. */
export const writeBoard=def=>({lab:"board",lock:!!def.turns,say:def.say,draw:()=>[],ix:({room,api})=>{const box=room.el.querySelector(".labin");let E=null;
 const play=(st={})=>{if(E)E.stop();delete box.dataset.end;const me=E=engine(box,api,{...def,...st,replay:()=>{if(!def.turns)api.say(def.say);play(def.turns?me.turns():{})}});me.again.onclick=()=>{api.say(def.say);play()};
  (async()=>{await me.B.begin();await def.run(me.B)})().then(()=>{box.dataset.lines=me.text().join(" | ");box.dataset.end="1";if(def.turns)api.done()},e=>{if(e.message!=="stopped")throw e})};
 play();return{stop(){E.stop()}}}});
