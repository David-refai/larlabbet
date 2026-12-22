// Övningar & Prov for grades 7-9 (Horisont mockups 2026-12-22): free practice, the exam screen with question map,
// flag and timer, the skill and mistake analysis, and the adaptive level test (Nivåtest). SHOTS=dir saves screenshots.
const {chromium}=require(process.env.PW);
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const SH=process.env.SHOTS;
(async()=>{const b=await chromium.launch();
const mk=async(w,h,dark)=>{const p=await b.newPage({viewport:{width:w,height:h},reducedMotion:'reduce',colorScheme:dark?'dark':'light'});p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());await p.route(/jsdelivr/,r=>r.abort());
  await p.goto('file://'+process.cwd()+'/build/test.html');await p.waitForTimeout(600);return p};
const join=async(p,g)=>{await p.fill('#nm','Lukas');await p.click(`#gr button[data-g="${g}"]`);await p.click('#go');await p.waitForTimeout(400)};
const shot=async(p,n)=>{if(SH)await p.screenshot({path:`${SH}/${n}.png`})};
/* answers the question on screen: the first option, or "1" in every box */
const fill=async p=>{if(await p.$('.pxopt')){await p.click('.pxopt');return}for(const i of await p.$$('.pxin'))await i.fill('1')};
const fits=p=>p.evaluate(()=>{const c=document.querySelector('.pxqcard').getBoundingClientRect();return c.bottom<=innerHeight+1});

const p=await mk(1366,768);await join(p,7);
/* a little history: two lessons done, one mistake */
await p.evaluate(()=>{S.lessons.int7={stars:3,level:2};S.lessons.pow7={stars:1,level:0};S.mist.pow7={lv:1,at:Date.now()};save()});
await p.click('.hznav button[data-v="prov"]');await p.waitForTimeout(400);
ok((await p.textContent('.hznav button[data-v="prov"]')).includes('Övningar & Prov'),'the bar says Övningar & Prov');
ok(!!(await p.$('#pxfree'))&&!!(await p.$('#pxsim'))&&!!(await p.$('#pxana')),'the page: free practice, tests, analysis');
ok((await p.$$('.pxskill')).length===5,'one skill bar per grade 7 maths chapter');
const tal=await p.textContent('.pxskill[data-c="m7-tal"]');
ok(/\d+%/.test(tal),'the chapter with finished lessons has a skill ('+tal.trim()+')');
ok((await p.textContent('.pxskill[data-c="m7-geo"]')).includes('Inte påbörjat'),'an untouched chapter says so');
ok((await p.textContent('.pxrec')).includes('1 fel')&&!!(await p.$('#pxmist')),'the recommendation counts the saved mistake');
await shot(p,'prov-laptop');

/* free practice runs on the drill screen */
await p.selectOption('#pxfc','m7-tal');await p.selectOption('#pxfn','5');await p.click('#pxfgo');await p.waitForTimeout(700);
ok((await p.textContent('.lhead h2')).includes('Fri övning')&&(await p.$$('#prog i')).length===5,'Fri övning: five questions on the drill screen');
await p.click('#back');await p.waitForTimeout(400);
ok(!!(await p.$('.pxprov')),'back to Övningar & Prov');

/* a locked test says why; unlocked it starts */
await p.selectOption('#pxex','prov-m7-tal');
ok((await p.textContent('#pxego')).includes('Låst'),'a test whose lessons are not done is locked');
await p.evaluate(()=>{S.unlock={'prov-m7-tal':1};save()});
await p.click('.hznav button[data-v="lessons"]');await p.click('.hznav button[data-v="prov"]');await p.waitForTimeout(300);
await p.selectOption('#pxex','prov-m7-tal');await p.click('#pxego');await p.waitForTimeout(400);
ok(!!(await p.$('.pxintro'))&&!(await p.isVisible('#hzbar')),'the test opens with an intro; the focused bar replaces the menu');
await p.click('#pxstart');await p.waitForTimeout(500);
const n=(await p.$$('.pxq')).length;
ok(n>=8,'the question map has a button per question ('+n+')');
ok(/\d+:\d\d/.test(await p.textContent('#pxtimer')),'the timer counts down');
ok(!!(await p.$('.pxstage svg'))&&await fits(p),'the question is on the board and fits the laptop screen');
await shot(p,'exam-laptop');
await fill(p);await p.click('#pxnext');await p.waitForTimeout(250);
await p.click('#pxflag');
ok(await p.evaluate(()=>document.querySelector('.pxq[data-q="1"]').classList.contains('ok')&&document.querySelector('.pxq[data-q="2"]').classList.contains('flag')),'answered and flagged questions show on the map');
await p.click('.pxq[data-q="4"]');await p.waitForTimeout(250);
ok((await p.textContent('.pxqh b')).includes('Fråga 4'),'the map jumps to a question');
await fill(p);await p.click('#pxprev');await p.waitForTimeout(200);
ok((await p.textContent('.pxqh b')).includes('Fråga 3'),'Föregående goes back');
await shot(p,'exam-map');
await p.click('#pxsubmit');await p.waitForTimeout(200);
ok((await p.textContent('.pxconfirm')).includes('obesvarade'),'handing in with open questions asks first');
await p.click('#pxsure');await p.waitForTimeout(500);
ok(!!(await p.$('.pxring'))&&await p.evaluate(()=>!!S.exams['prov-m7-tal']&&!!S.exams['prov-m7-tal'].per),'the result is saved, with right/asked per lesson');
ok(await p.evaluate(()=>document.querySelectorAll('.pxq.ok,.pxq.no').length)===n,'every question on the map is marked right or wrong');
ok(!!(await p.$('.pxreview'))&&(await p.textContent('.pxreview')).includes('Ditt svar'),'a question shows the answer given and the solution');
await shot(p,'exam-result');
await p.click('#pxback');await p.waitForTimeout(400);
ok(!!(await p.$('.pxprov'))&&(await p.textContent('.pxrecent')).includes('%'),'the latest tests list the result');

/* the timer hands the test in */
await p.selectOption('#pxex','prov-m7-tal');await p.click('#pxego');await p.click('#pxstart');await p.waitForTimeout(200);
await p.evaluate(()=>{const t=Date.now;window._now=t;Date.now=()=>t.call(Date)+99*60000});await p.waitForTimeout(1300);
ok(!!(await p.$('.pxring')),'when the time is up the test is handed in');
await p.evaluate(()=>{Date.now=window._now});
await p.click('#pxback');await p.waitForTimeout(300);

/* Nivåtest: self rating, 12 questions in three parts, a plan without years */
await p.click('#pxlgo');await p.waitForTimeout(300);
ok(!!(await p.$('.pxrate'))&&(await p.$$('.pxsteps li')).length===5,'Nivåtest step 1: the self rating, five steps');
ok(await p.isDisabled('#pxnext'),'Nästa steg waits for a choice');
await shot(p,'level-rate');
await p.click('.pxrt[data-r="C"]');await p.click('#pxnext');await p.waitForTimeout(300);
ok(!!(await p.$('.pxstage svg'))&&await fits(p),'a question on the board, fitting the screen');
await shot(p,'level-question');
for(let i=0;i<12;i++){if(i%3===0)await p.click('#pxskip');else{await fill(p);if(await p.isDisabled('#pxnext'))await p.click('#pxskip');else await p.click('#pxnext')}await p.waitForTimeout(120)}
const lv=await p.evaluate(()=>S.level&&S.level.math);
ok(lv&&typeof lv.est==='number'&&lv.hist.length===12&&lv.self==='C','the level is kept for the parents (est '+(lv&&lv.est)+')');
const plan=await p.textContent('.pxlevel');
ok(plan.includes('studieplan')&&!/(Årskurs|åk) ?[4-9]/i.test(plan),'the plan never names an earlier year');
ok(await p.evaluate(()=>S.places[7]&&S.places[7].by==='nivatest'),'Hem no longer offers the test');
await shot(p,'level-plan');
ok(p.errs.length===0,'no errors '+p.errs.join(' | '));

/* dark mode on the computer must not make text pale */
const d=await mk(1366,768,true);await join(d,8);
await d.click('.hznav button[data-v="prov"]');await d.waitForTimeout(300);
const col=await d.evaluate(()=>getComputedStyle(document.querySelector('.pxskt b')).color);
ok(col==='rgb(23, 34, 59)','dark mode: text stays dark ('+col+')');
await shot(d,'prov-dark');

/* phone */
const m=await mk(390,844);await join(m,9);
await m.click('.hznav button[data-v="prov"]');await m.waitForTimeout(300);
ok(await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'phone: nothing wider than the screen');
await shot(m,'prov-phone');
await m.evaluate(()=>{S.unlock={'prov-m9-alg':1};save()});await m.click('.hznav button[data-v="home"]');await m.click('.hznav button[data-v="prov"]');
await m.selectOption('#pxex','prov-m9-alg');await m.click('#pxego');await m.click('#pxstart');await m.waitForTimeout(400);
ok(await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'phone exam: nothing wider than the screen');
await shot(m,'exam-phone');
ok(m.errs.length===0&&d.errs.length===0,'no errors '+[...m.errs,...d.errs].join(' | '));
await b.close()})();
