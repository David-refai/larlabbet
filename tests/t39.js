// Horisont, the playful look for grades 2-6 (David's mockups 2026-12-22): the bar, Hem with Olle and the subject cards,
// Lektioner as a path of islands, Övningar & Prov, and the frame around a lesson. Year 1 keeps Lilla labbet, grades 7-9 keep the glass look.
const {chromium}=require(process.env.PW);
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();
const mk=async(w,h,scheme='light')=>{const p=await b.newPage({viewport:{width:w,height:h},reducedMotion:'reduce',colorScheme:scheme});p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());await p.route(/jsdelivr/,r=>r.abort());
  await p.goto('file://'+process.cwd()+'/build/test.html');await p.waitForTimeout(600);return p};
const join=async(p,g)=>{await p.fill('#nm','Elias');await p.click(`#gr button[data-g="${g}"]`);await p.click('#go');await p.waitForTimeout(400);if(g>3)await p.evaluate(()=>{S.hzLesView={view:'list'};saveLocal()})}; // the path is the list now; the grade's own island (t51.js) comes first otherwise
const cls=(p,c)=>p.evaluate(c=>document.body.classList.contains(c),c);

const p=await mk(1366,768);await join(p,5);
/* Hem */
ok(await cls(p,'hzk')&&!(await cls(p,'hz')),'grade 5: body.hzk on, body.hz off');
ok(await p.isVisible('#hzkbar .kbar')&&!(await p.isVisible('.top')),'the playful bar replaces the old top bar');
ok((await p.$$eval('.knav button',b=>b.map(x=>x.textContent).join('|')))==='Hem|Lektioner|Övningar & Prov|Föräldrar','nav: Hem, Lektioner, Övningar & Prov, Föräldrar');
ok(/Välkommen.*Elias/.test(await p.textContent('.kwelcome h1')),'welcome names the child');
ok(await p.isVisible('.kwelcome .kowl'),'Olle is on Hem');
ok((await p.$$eval('.ksubj',b=>b.map(x=>x.dataset.s).join()))==='math,swedish,no,english','subject cards: Matematik, Svenska, NO, Engelska');
ok(await p.evaluate(()=>{const i=document.querySelector('.kgoal .kprog');return !!i&&i.getBoundingClientRect().height>=10}),'today\'s goal bar is visible');
ok(await p.evaluate(()=>getComputedStyle(document.querySelector('.kwelcome h1')).color)==='rgb(27, 35, 64)','headline is dark ink');

/* Lektioner: the island path */
await p.click('.knav button[data-v="lessons"]');await p.waitForTimeout(300);
const isl=await p.$$eval('.kisle',e=>e.map(x=>x.className));
ok(isl.length>=2&&isl.length<=7,'a path of 2-7 islands ('+isl.length+')');
ok(isl.filter(c=>/\bnow\b/.test(c)).length===1&&await p.isVisible('.kisle.now .kfig.full img[src*="owl-olle"]')&&await p.isVisible('#hzkstart'),'Olle stands on the one island to do next, with a start button');
ok(await p.isVisible('#hzkover')&&/Kapitelframsteg/.test(await p.textContent('#hzkover')),'chapter progress beside the path');
ok(await p.evaluate(()=>{const r=[...document.querySelectorAll('.kgc')].map(e=>e.getBoundingClientRect());return r.every((a,i)=>r.every((c,j)=>i===j||a.right<=c.left||c.right<=a.left||a.bottom<=c.top||c.bottom<=a.top))}),'lesson cards on the islands do not overlap');
const parts=await p.$$eval('#hzkchap option',o=>o.length);ok(parts>=3,'a year without chapters is cut into parts ('+parts+')');
await p.click('.ksubtabs button[data-s="bio"]');await p.waitForTimeout(200);
ok(await p.isVisible('.kisle.exam .kgc'),'Biologi chapter ends with the chapter test (trophy island)');
await p.click('.ksubtabs button[data-s="math"]');await p.waitForTimeout(200);

/* a lesson in the frame */
await p.click('#hzkstart');await p.waitForTimeout(900);
ok(await p.isVisible('.lesson .kcrumbs')&&/Matematik/.test(await p.textContent('.kcrumbs')),'breadcrumb over the lesson');
ok(await p.isVisible('.klside')&&/Sammanfattning/.test(await p.textContent('.klside')),'summary panel beside the board');
ok(await p.evaluate(()=>{const s=document.querySelector('#stage').getBoundingClientRect(),n=document.querySelector('#next').getBoundingClientRect();return s.width>300&&n.bottom<=innerHeight}),'board is large and Nästa is on screen');
await p.click('#next');await p.waitForTimeout(300);
ok(/Steg 2/.test(await p.textContent('#hzklstep')),'summary follows the steps');
await p.click('#hzkback');await p.waitForTimeout(300);
ok(await p.isVisible('.kscene'),'Tillbaka till stigen goes back to the path');

/* Övningar & Prov */
await p.click('.knav button[data-v="practice"]');await p.waitForTimeout(300);
ok((await p.$$('.kpcard')).length===2&&await p.isVisible('.kanal'),'practice page: free practice, tests, and what to practise');
ok((await p.$$('.kexrow')).length>=2,'chapter tests listed');
await p.click('.kpcard .kbtn.ghost');await p.waitForTimeout(300);
ok(await p.isVisible('#hzkbar .kbar')&&(await p.$$('.qtopic')).length>0,'Snabbmatte opens under the playful bar');
ok(p.errs.length===0,'no errors '+p.errs.join(' | '));

/* Gamla vyn turns it off */
await p.click('#hzkhome');await p.waitForTimeout(300);await p.click('#hzkoff');await p.waitForTimeout(300);
ok(!(await cls(p,'hzk'))&&await p.isVisible('#hzon'),'Gamla vyn: old look with a button back');
await p.click('#hzon');await p.waitForTimeout(300);ok(await cls(p,'hzk'),'and back on');

/* dark mode on the computer: text stays dark */
const d=await mk(1366,768,'dark');await join(d,4);
ok(await d.evaluate(()=>getComputedStyle(document.querySelector('.ksubj b')).color)==='rgb(27, 35, 64)','dark mode: subject names stay dark');

/* other grades */
const g8=await mk(1366,768);await join(g8,8);ok(await cls(g8,'hz')&&!(await cls(g8,'hzk')),'grade 8 keeps the glass look');
const g1=await mk(1366,768);await join(g1,1);ok(!(await cls(g1,'hzk')),'grade 1 keeps Lilla labbet');

/* the pupil's own picture stands on the path instead of Olle, and its place is remembered so it can walk on */
{const q=await mk(1344,756);await join(q,5);
await q.click('#hzkme');await q.waitForTimeout(300);
ok(await q.$$eval('.kfiglist button',e=>e.length)===22&&await q.getAttribute('.kfiglist [data-a="owl-olle"]','aria-pressed')==='true','Min figur: 22 figures, Olle chosen from the start');
await q.click('.kfiglist [data-a="av-amir"]');await q.click('#hzkgoisl');await q.waitForTimeout(500);
ok(await q.isVisible('.kisle.now .kfig.full.person img[src*="fig-amir"]'),'the chosen story character stands on the current island with the whole body');
await q.evaluate(()=>{const P=JSON.parse(localStorage.getItem('larlabbet-kids'));P.kids[P.cur].hz={avatar:'nat-fox'};localStorage.setItem('larlabbet-kids',JSON.stringify(P))});await q.reload();await q.waitForTimeout(1200);
await q.click('.knav button[data-v="lessons"]');await q.waitForTimeout(500);
ok(await q.isVisible('.kisle.now .kfig.full img[src*="nat-fox"]'),'a chosen animal stands there as a whole figure');
ok(await q.evaluate(()=>{const P=JSON.parse(localStorage.getItem('larlabbet-kids'));const f=P.kids[P.cur].hzkFig;return !!f&&Object.keys(f).length>0}),'the figure\'s place on the path is remembered');
ok(q.errs.length===0,'figure: no errors '+q.errs.join(' | '));}

/* after a finished lesson the figure starts at the island it stood on and walks along the road */
{const c=await b.newContext({viewport:{width:1344,height:756},reducedMotion:'no-preference'}),q=await c.newPage();
await q.route(/fonts\.(googleapis|gstatic)|jsdelivr/,r=>r.abort());await q.goto(p.url());await q.waitForTimeout(500);await join(q,4);
await q.click('.knav button[data-v="lessons"]');await q.waitForTimeout(500);
await q.evaluate(()=>{const P=JSON.parse(localStorage.getItem('larlabbet-kids')),k=P.kids[P.cur],id=document.querySelector('.kisle.now').dataset.k;k.lessons=Object.assign(k.lessons||{},{[id]:{stars:3,seen:true}});localStorage.setItem('larlabbet-kids',JSON.stringify(P))});await q.reload();await q.waitForTimeout(1200);
const d=await q.evaluate(()=>new Promise(r=>{document.querySelector('.knav button[data-v="lessons"]').click();const t=setInterval(()=>{const f=document.querySelector('.kfig'),a=f&&f.getAnimations().find(x=>!(x instanceof CSSAnimation));if(!a)return;clearInterval(t);a.pause();a.currentTime=0;
 setTimeout(()=>{const g=f.getBoundingClientRect(),i=document.querySelector('.kisle.done').getBoundingClientRect();r([Math.round(g.left+g.width/2-i.left),Math.round(g.bottom-i.top)])},400)},10);setTimeout(()=>{clearInterval(t);r(null)},3000)}));
ok(!!d&&Math.abs(d[0])<=12&&d[1]>=-12&&d[1]<=30,'the figure walks from the finished island, on the road ('+d+')');await c.close();}

/* a tap on a touch screen: the island bounces, then the lesson opens. The islands never stand still, so tap by position */
{const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'no-preference'}),q=await c.newPage();
await q.route(/fonts\.(googleapis|gstatic)|jsdelivr/,r=>r.abort());await q.goto(p.url());await q.waitForTimeout(500);await join(q,4);
await q.click('.knav button[data-v="lessons"]');await q.waitForTimeout(700);
const at=await q.evaluate(()=>{const k=document.querySelector('.kisle.here .kgc');k.scrollIntoView({block:'center',behavior:'instant'});const i=document.querySelector('.kisle.here .kisimg');window.__s=[1,1];const f=()=>{if(!i.isConnected)return;const v=parseFloat(getComputedStyle(i).scale)||1;__s=[Math.min(__s[0],v),Math.max(__s[1],v)];requestAnimationFrame(f)};f();const r=k.getBoundingClientRect();return [r.left+r.width/2,r.top+20]});
await q.touchscreen.tap(at[0],at[1]);await q.waitForTimeout(900);
const sc=await q.evaluate(()=>__s);ok(sc[0]<.96&&sc[1]>1&&await q.isVisible('.lesson'),'phone: a tap makes the island bounce, then the lesson opens ('+sc.map(x=>x.toFixed(2))+')');await c.close();}

/* phone */
const m=await mk(390,844);await join(m,5);
ok(await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'phone Hem: no sideways scroll');
ok(await m.isVisible('.knav')&&await m.evaluate(()=>getComputedStyle(document.querySelector('.knav')).position)==='fixed','phone: menu at the bottom');
await m.click('.knav button[data-v="lessons"]');await m.waitForTimeout(300);
ok(await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'phone path: no sideways scroll');
await m.evaluate(()=>{const P=JSON.parse(localStorage.getItem('larlabbet-kids')),k=P.kids[P.cur];k.lessons=Object.assign(k.lessons||{},{[document.querySelector('.kisle').dataset.k]:{stars:3,seen:true}});k.hz={avatar:'nat-moose'};localStorage.setItem('larlabbet-kids',JSON.stringify(P))});await m.reload();await m.waitForTimeout(1200);
await m.click('.knav button[data-v="lessons"]');await m.waitForTimeout(500);
ok(await m.evaluate(()=>{const f=document.querySelector('.kisle.here.flip .kfigimg');if(!f)return false;const r=f.getBoundingClientRect();return r.left>=0&&r.right<=390&&innerWidth===390&&document.documentElement.scrollWidth<=390&&r.top>=0&&r.bottom<=innerHeight}),'phone: the figure on a right-hand island is on screen');
ok(m.errs.length===0,'phone: no errors '+m.errs.join(' | '));
await b.close()})();
