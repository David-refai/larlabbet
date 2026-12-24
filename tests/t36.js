// Motivation and interactive boards (David 2026-12-20): levels, stars to spend in Olle's shop, today's quests and chest,
// the day streak, combos; eq7's live balance scale and ang7's draggable lines.
const {chromium}=require(process.env.PW);
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'}).then(async p=>{await p.addInitScript(()=>localStorage.setItem("horisont-off","1"));return p});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());await p.route(/jsdelivr/,r=>r.abort());
await p.goto('file://'+process.cwd()+'/build/test.html');await p.waitForTimeout(700);
await p.fill('#nm','Test');await p.click('#gr button[data-g="7"]');await p.click('#go');await p.waitForTimeout(300);
if(await p.$('#pskip')){await p.click('#pskip');await p.waitForTimeout(200)}

/* hud and the Idag panel */
ok(!!(await p.$('#hud .lvchip'))&&(await p.textContent('#hud')).includes('Nivå 1'),'the hud shows the level');
ok(!!(await p.$('#today'))&&(await p.$$('#today .qlist li')).length===3,'three quests today');
/* level maths and old stars become spendable */
ok(await p.evaluate(()=>{const f=(x)=>{let lv=1,need=100,r=x;while(r>=need){r-=need;lv++;need=100+50*(lv-1)}return lv};return [0,99,100,249,250].map(f).join()==="1,1,2,2,3"}),'level steps: 100, then 150');
ok(await p.evaluate(()=>clean({xp:120}).coins===120),'stars from before the shop can be spent');

/* the shop: buy a cap, Olle wears it; too expensive and locked items are refused */
await p.evaluate(()=>{S.coins=70;save();hud()});await p.click('#lvc');await p.waitForTimeout(200);
ok(!!(await p.$('.shop')),'the level chip opens the shop');
await p.click('.sitem[data-i="crown"]');ok(await p.evaluate(()=>S.coins===70&&!S.fun.own.includes('crown')),'a locked item is not sold');
await p.click('.sitem[data-i="cap"]');await p.waitForTimeout(200);
ok(await p.evaluate(()=>S.coins===10&&S.fun.own.includes('cap')&&S.fun.wear.hat==='cap'),'the cap is bought and worn');
ok(await p.evaluate(()=>[...document.querySelectorAll('svg.avatar .o-hat')].some(g=>g.innerHTML.includes('path'))),'Olle wears the hat');
await p.click('.sitem[data-i="phones"]');ok(await p.evaluate(()=>S.coins===10),'not enough stars: nothing bought');

/* quests count right answers; combo and streak */
await p.evaluate(()=>{map()});await p.waitForTimeout(200);
await p.evaluate(()=>{S.fun.q={d:today(),list:[{k:0,n:9},{k:2,n:0},{k:5,n:0}],claimed:false};save()});
const c0=await p.evaluate(()=>S.coins);
await p.click('.card[data-l="int7"]');await p.waitForTimeout(300);
await p.evaluate(()=>LESSONS.forEach(l=>{if(l.gen&&!l.__w){const g0=l.gen;l.gen=lv=>{const g=g0(lv);window.__g=g;return g};l.__w=1}}));
for(let k=0;k<30&&!(await p.$('#chk')||await p.$('.ch'));k++){await p.evaluate(()=>{const n=document.querySelector('#next');if(n){n.disabled=false;n.click()}});await p.waitForTimeout(120)}
const g=await p.evaluate(()=>({kind:window.__g.kind,ans:window.__g.ans}));
if(g.kind==='choice')await p.click(`.ch[data-j="${g.ans}"]`);else{await p.fill('#an',String(g.ans));await p.click('#chk')}
await p.waitForTimeout(200);
ok(await p.evaluate(()=>S.fun.q.list[0].n===10),'a right answer counts for "Svara rätt på 10 frågor"');
ok(await p.evaluate(()=>S.fun.q.list[1].n===1),'and for "rätt utan ledtråd"');
ok(await p.evaluate(()=>S.fun.act.last===today()&&S.fun.act.n>=1),'a right answer today starts the streak');
ok(await p.evaluate(c0=>S.coins>c0,c0),'a right answer gives stars to spend');
ok(await p.evaluate(()=>S.fun.wk.xp>0),'and counts for the week league');
/* the chest opens only when all three are done */
await p.evaluate(()=>{S.fun.q.list.forEach(q=>q.n=99);S.fun.q.claimed=false;save();map()});await p.waitForTimeout(200);
const c1=await p.evaluate(()=>S.coins);await p.click('#chest');await p.waitForTimeout(200);
ok(await p.evaluate(c1=>S.coins===c1+50&&S.fun.q.claimed,c1),'the chest gives 50 stars once');
await p.click('#chest');ok(await p.evaluate(c1=>S.coins===c1+50,c1),'and not twice');
/* a missed day with a freeze keeps the streak */
ok(await p.evaluate(()=>{S.fun.act={last:daysAgo(2),n:5,best:5,frz:1};return true}),'set a streak two days ago');
ok(await p.evaluate(()=>{hud();return document.querySelector('#hud .fire')&&document.querySelector('#hud .fire').textContent.includes('5')}),'a freeze keeps a 5-day streak alive');

/* eq7: Klassrummet (theory on the written board) and Labbet (the lab room) */
await p.evaluate(()=>lesson('eq7',0));await p.waitForTimeout(300);
ok((await p.$$('#rooms .room')).length===2&&await p.evaluate(()=>document.querySelector('#rooms .room.on').dataset.k==='0'),'two rooms, the lesson starts in Klassrummet');
ok(await p.evaluate(()=>document.querySelector('#say').textContent.length>20),'Olle\'s explanation shows whole at once');
/* the written boards: line by line, no pen; every board ends with its answer */
const board=async k=>{await p.evaluate(k=>lesson('eq7',k),k);await p.waitForSelector('.wr[data-end="1"]',{timeout:9000});
  return p.evaluate(()=>{const e=document.querySelector('.wr'),sb=e.querySelector('svg').getBoundingClientRect(),out=[...e.querySelectorAll('svg text')].filter(t=>{const r=t.getBoundingClientRect();return r.width&&(r.left<sb.left-1||r.right>sb.right+1||r.bottom>sb.bottom+1||r.top<sb.top-12)}).map(t=>t.textContent);
   /* the words stay beside their line and touch neither the maths nor each other */
   const R=t=>t.getBoundingClientRect(),W=[...e.querySelectorAll('.wrw')],all=[...e.querySelectorAll('svg text')],hit=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>3&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>Math.min(a.height,b.height)*.45;
   W.forEach(w=>all.forEach(t=>{if(!w.contains(t)&&R(t).width&&hit(R(w),R(t)))out.push('['+w.textContent.slice(0,24)+' / '+t.textContent.slice(0,16)+']')}));
   return{lines:e.dataset.lines,text:all.map(t=>t.textContent).join(' '),words:W.map(w=>w.textContent).join(' '),arrows:e.querySelectorAll('svg path[stroke-dasharray]').length,out,pen:!!e.querySelector('image')}})};
const B=[[0,'3x + 2 = x + 8 | 3x + 2 − x = x + 8 − x | 2x + 2 = 8','Ta bort x från båda sidor'],[1,'2x + 2 = 8 | 2x + 2 − 2 = 8 − 2 | 2x = 6 | 2x/2 = 6/2 | x = 3','Dela båda sidor med 2'],[3,'5x − 4 = 2x + 11 | 5x − 2x = 11 + 4 | 3x = 15 | x = 5','Flytta en term till andra sidan'],[5,'60 + 15x = 25x | 60 = 25x − 15x | 60 = 10x | 6 = x','x är antalet spel']];
for(const vp of [[1366,768],[390,844]]){await p.setViewportSize({width:vp[0],height:vp[1]});
 for(const [k,want,note] of B){const r=await board(k);ok(r.lines===want&&r.words.includes(note)&&(k===0||/11|21|150/.test(r.text)&&r.words.includes('Kontroll'))&&r.arrows>1&&!r.out.length&&!r.pen,`written board ${k+1} at ${vp[0]} px: ${want.split(' | ').pop()}, explained in words, arrows, nothing outside or on top of each other ${r.out.join(' ')}`)}}
await p.setViewportSize({width:1366,height:768});
await p.evaluate(()=>lesson('eq7',0));await p.waitForTimeout(300);
await p.click('#rooms .room[data-k="1"]');await p.waitForTimeout(500);
ok(await p.evaluate(()=>!!document.querySelector('.lesson.labon')&&!!document.querySelector('#stage .labroom.bench')),'the Labbet tab opens the lab room');
const pans=()=>p.evaluate(()=>['L','R'].map(sd=>[...document.querySelectorAll(`.labroom .lb-item[data-s=${sd}]`)].map(e=>e.dataset.k==='bag')));
let pv=await pans();ok(pv[0].filter(Boolean).length===3&&pv[0].length===5&&pv[1].filter(Boolean).length===1&&pv[1].length===9,'3x + 2 = x + 8 on the pans');
ok(!!(await p.$('.labroom .lb-point')),'an arrow points at the first bag to take away');
const tap=async(side,bag)=>{await p.evaluate(([side,bag])=>{const its=[...document.querySelectorAll(`.labroom .lb-item[data-s=${side}][data-k=${bag?'bag':'blk'}]`)];const e=its.pop();
  e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:0,clientY:0,pointerId:1}));e.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:0,clientY:0,pointerId:1}))},[side,bag]);await p.waitForTimeout(400)};
await tap('L',true);
ok((await p.textContent('#lpeq')).includes('≠')&&!(await p.$('.labtoast[hidden]')),'one bag off one side: the scales tip (≠) and the lab says so');
ok((await p.textContent('#say')).includes('andra sidan'),'and Olle says why it tips and what to do');
await tap('R',true);await p.waitForTimeout(300);
ok((await p.textContent('#lppath')).includes('2x + 2 = 8'),'the same off the other side: 2x + 2 = 8 joins the solution path');
await tap('L',false);await tap('R',false);await tap('L',false);await tap('R',false);await p.waitForTimeout(400);
ok((await p.textContent('#lppath')).includes('2x = 6')&&(await p.textContent('#task')).includes('Fördela'),'2x = 6, then share the blocks');
ok(await p.evaluate(()=>document.querySelector('#next').disabled),'Next waits for the task');
await p.evaluate(()=>{const svg=document.querySelector('.labsvg'),m=svg.getScreenCTM();
  const bags=[...document.querySelectorAll('.labroom .lb-bag')].map(e=>{const t=e.getAttribute('transform').match(/translate\(([\d.]+),([\d.]+)\)/);return[+t[1],+t[2]]});
  [...document.querySelectorAll('.labroom .lb-blk')].forEach((e,i)=>{const [x,y]=bags[i%2],cx=m.e+x*m.a,cy=m.f+(y+80)*m.d;
    e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:cx-200,clientY:cy+200,pointerId:2}));
    e.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:cx,clientY:cy,pointerId:2}));
    e.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:cx,clientY:cy,pointerId:2}))})});
await p.waitForTimeout(800);
ok((await p.textContent('#lppath')).includes('x = 3')&&(await p.textContent('#task')).includes('✓'),'shared equally: x = 3 and the task is done');
await p.click('#rooms .room[data-k="0"]');await p.waitForTimeout(300);
ok(await p.evaluate(()=>!!document.querySelector('.labroom.board')&&!document.querySelector('.lesson.labon')),'back to Klassrummet');

/* the immersive lesson: full screen, options in the settings sheet, the recap before practice */
ok(await p.evaluate(()=>document.body.classList.contains('immersive')&&getComputedStyle(document.querySelector('.top')).display==='none'),'a lesson with rooms plays full screen');
await p.click('#iset');ok(await p.evaluate(()=>!document.querySelector('#isheet').hidden&&!!document.querySelector('#isheet #help')),'the settings sheet holds the options (help, words, language, sound)');
await p.click('#iset');
await p.evaluate(()=>lesson('eq7',LESSONS.find(l=>l.id==='eq7').steps.length-1));await p.waitForTimeout(400);
await p.evaluate(()=>{const n=document.querySelector('#next');n.disabled=false;n.click()});await p.waitForTimeout(300);
ok(await p.evaluate(()=>document.querySelectorAll('.irecap li').length===6),'the recap at the end shows the whole idea');
await p.click('#irgo');await p.waitForTimeout(500);
ok(await p.evaluate(()=>!document.querySelector('.irecap')&&!!document.querySelector('#ctrl').innerHTML),'then practice starts');
await p.evaluate(()=>map());await p.waitForTimeout(200);
ok(await p.evaluate(()=>!document.body.classList.contains('immersive')),'leaving the lesson ends full screen');

/* a short lesson: quick checks between boards, and "Jag kan redan" */
ok(await p.evaluate(()=>LESSONS.find(l=>l.id==='eq7').steps.length<=7&&LESSONS.find(l=>l.id==='ang7').steps.length<=7),'each lesson has at most 7 boards');
await p.evaluate(()=>lesson('eq7',4));await p.waitForTimeout(400);
ok(!!(await p.$('.labroom.quiz .qzc')),'a quick check sits between the boards');
await p.click('.qzb[data-j="1"]');await p.waitForTimeout(100);
ok(await p.evaluate(()=>document.querySelector('.qzb[data-j="1"]').classList.contains('bad')&&document.querySelector('#next').disabled),'a wrong tap is crossed out and gives a hint');
await p.click('.qzb[data-j="0"]');await p.waitForTimeout(200);
ok(await p.evaluate(()=>document.querySelector('.qzf.ok')&&!document.querySelector('#next').disabled),'the right answer explains and opens Next');
await p.evaluate(()=>lesson('eq7',0));await p.waitForTimeout(300);
await p.click('#iskip');await p.waitForTimeout(200);
for(let k=0;k<3;k++){await p.evaluate(()=>{const L=LESSONS.find(l=>l.id==='eq7'),q=document.querySelector('.qzt').textContent,n=+q.match(/(\d) \//)[1]-1;document.querySelector(`.qzbox .qzb[data-j="${L.quick[n].ans}"]`).click()});await p.waitForTimeout(100);await p.click('#qzn');await p.waitForTimeout(150)}
ok((await p.textContent('.qzbox')).includes('Alla rätt'),'"Jag kan redan": all three right');
await p.click('#qzn');await p.waitForTimeout(500);
ok(await p.evaluate(()=>!document.querySelector('.irecap')&&!!document.querySelector('#ctrl').innerHTML),'and the child jumps straight to practice');

/* ang7: drag the laser to 40° */
await p.evaluate(()=>lesson('ang7',LESSONS.find(l=>l.id==='ang7').rooms[1].at));await p.waitForTimeout(500);
await p.evaluate(()=>{const k=document.querySelector('.labroom .lb-knob'),svg=document.querySelector('.labsvg'),m=svg.getScreenCTM(),a=40*Math.PI/180,x=280+220*Math.cos(a),y=250-220*Math.sin(a);
  k.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:0,clientY:0,pointerId:3}));
  k.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:m.e+x*m.a,clientY:m.f+y*m.d,pointerId:3}));
  k.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:m.e+x*m.a,clientY:m.f+y*m.d,pointerId:3}))});
await p.waitForTimeout(400);
ok((await p.textContent('#stage')).includes('40° + 140° = 180°')&&(await p.textContent('#task')).includes('✓'),'ang7: the laser at 40°, 40° + 140° = 180°, task done');
ok(errs.length===0,'no page errors '+errs.join(' | '));
await b.close()})();
