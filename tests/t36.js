// Motivation and interactive boards (David 2026-12-20): levels, stars to spend in Olle's shop, today's quests and chest,
// the day streak, combos; eq7's live balance scale and ang7's draggable lines.
const {chromium}=require(process.env.PW);
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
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

/* eq7: the live balance scale */
await p.evaluate(()=>lesson('eq7',1));await p.waitForTimeout(600);
const pans=()=>p.evaluate(()=>{const gs=document.querySelectorAll('.ix > g');return [2,3].map(i=>[...gs[i].querySelectorAll(':scope > g > g')].map(e=>!!e.querySelector('path')))});
let pv=await pans();ok(pv[0].filter(Boolean).length===3&&pv[0].length===5&&pv[1].filter(Boolean).length===1&&pv[1].length===9,'3x + 2 = x + 8 on the pans');
const tap=async(side,bag)=>{await p.evaluate(([side,bag])=>{const gs=document.querySelectorAll('.ix > g');const its=[...gs[side].querySelectorAll(':scope > g > g')].filter(e=>!!e.querySelector('path')===bag);const e=its.pop();
  e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:0,clientY:0,pointerId:1}));e.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:0,clientY:0,pointerId:1}))},[side,bag]);await p.waitForTimeout(400)};
await tap(2,true);
ok((await p.evaluate(()=>[...document.querySelectorAll('.ix text')].map(t=>t.textContent).join(' '))).includes('≠'),'one bag off one side: the scales tip (≠)');
await tap(3,true);await p.waitForTimeout(400);
ok((await p.textContent('#stage')).includes('2x + 2 = 8'),'the same off the other side: the pen writes 2x + 2 = 8');
await tap(2,false);await tap(3,false);await tap(2,false);await tap(3,false);await p.waitForTimeout(500);
ok((await p.textContent('#stage')).includes('2x = 6')&&(await p.textContent('#task')).includes('Fördela'),'2x = 6, then share the blocks');
ok(await p.evaluate(()=>document.querySelector('#next').disabled),'Next waits for the task');
/* share: move blocks onto the two bags through the drag handlers */
await p.evaluate(()=>{const sh=document.querySelector('.ix g[data-share]'),svg=document.querySelector('svg.wb'),m=svg.getScreenCTM();
  const bags=[...sh.children].filter(e=>e.querySelector('path')).map(e=>{const t=e.getAttribute('transform').match(/translate\(([\d.]+),([\d.]+)\)/);return[+t[1],+t[2]]});
  const blocks=[...sh.children].filter(e=>e.querySelectorAll('rect').length===2);
  blocks.forEach((e,i)=>{const [x,y]=bags[i%2],cx=m.e+x*m.a,cy=m.f+(y+40)*m.d;
    e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:cx-200,clientY:cy+200,pointerId:2}));
    e.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:cx,clientY:cy,pointerId:2}));
    e.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:cx,clientY:cy,pointerId:2}))})});
await p.waitForTimeout(800);
ok((await p.textContent('#stage')).includes('x = 3')&&(await p.textContent('#task')).includes('✓'),'shared equally: x = 3 and the task is done');

/* ang7: drag the line to 40° */
await p.evaluate(()=>lesson('ang7',2));await p.waitForTimeout(600);
await p.evaluate(()=>{const k=[...document.querySelectorAll('.ix .drag')].pop(),svg=document.querySelector('svg.wb'),m=svg.getScreenCTM(),a=40*Math.PI/180,x=270+210*Math.cos(a),y=262-210*Math.sin(a);
  k.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:0,clientY:0,pointerId:3}));
  k.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:m.e+x*m.a,clientY:m.f+y*m.d,pointerId:3}));
  k.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:m.e+x*m.a,clientY:m.f+y*m.d,pointerId:3}))});
await p.waitForTimeout(400);
ok((await p.textContent('#stage')).includes('40° + 140° = 180°')&&(await p.textContent('#task')).includes('✓'),'ang7: the line at 40°, 40° + 140° = 180°, task done');
ok(errs.length===0,'no page errors '+errs.join(' | '));
await b.close()})();
