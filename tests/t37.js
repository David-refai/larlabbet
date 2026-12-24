// Horisont (David's mockups 2026-12-22): grades 7-9 get the glass look: the top bar, Hem, Lektioner by chapter,
// and the frame around a lesson (breadcrumb, progress, key words). Grades 1-6 and the immersive lessons keep their look.
const {chromium}=require(process.env.PW);
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();
const mk=async(w,h)=>{const p=await b.newPage({viewport:{width:w,height:h},reducedMotion:'reduce'});p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());await p.route(/jsdelivr/,r=>r.abort());
  await p.goto('file://'+process.cwd()+'/build/test.html');await p.waitForTimeout(600);return p};
const join=async(p,g)=>{await p.fill('#nm','Lukas');await p.click(`#gr button[data-g="${g}"]`);await p.click('#go');await p.waitForTimeout(400)};
const p=await mk(1366,768);await join(p,7);

/* Hem */
ok(await p.evaluate(()=>document.body.classList.contains('hz')),'grade 7 turns Horisont on');
ok((await p.textContent('#hzbar')).includes('Horisont')&&(await p.textContent('#hzbar')).includes('Åk 7'),'the bar shows the name and the grade');
ok((await p.textContent('.hzwelcome h1')).includes('Lukas'),'Hem greets the child');
const subs=await p.$$eval('.hzsubj',x=>x.map(e=>e.dataset.s).join());
ok(subs==='math,swedish,fys,english','my subjects: the ones with grade 7 content, and English ('+subs+')');
ok((await p.$$('#hzgoal li')).length===3,"today's goal lists the three quests");
ok(!!(await p.$('#hzplace')),'a new child is offered the placement test');

/* the lesson frame */
await p.click('#hzgo');await p.waitForTimeout(900);
ok(await p.evaluate(()=>document.querySelector('.lesson').dataset.id==='int7'),'Starta lektion opens the first lesson of the year');
const cr=await p.textContent('.hzcrumbs');
ok(cr.includes('Matematik')&&cr.includes('Kapitel 1: Tal och räkning')&&cr.includes('negativa tal'),'the breadcrumb: subject, chapter, lesson');
ok(await p.isVisible('.hzlside')&&(await p.$$('.hzkw li')).length>0,'the side panel shows progress and key words');
ok(await p.evaluate(()=>{const r=document.querySelector('.lesson').getBoundingClientRect();return r.bottom<=innerHeight+1}),'the lesson still fits the laptop screen');
await p.waitForFunction(()=>!document.querySelector('#next').disabled,null,{timeout:15000}).catch(()=>{});
await p.click('#next');await p.waitForTimeout(500);
ok(await p.evaluate(()=>S.lessons.int7.at===1&&S.hzLast==='int7'),'the step is saved as the child goes');
ok((await p.textContent('#hzlpct'))!=='0%','the progress in the panel moves');
await p.click('#back');await p.waitForTimeout(400);
ok((await p.textContent('#hzgo')).includes('Fortsätt'),'back on Hem: Fortsätt lektion');
await p.click('#hzgo');await p.waitForTimeout(700);
ok(await p.evaluate(()=>[...document.querySelectorAll('#prog i')].findIndex(i=>i.classList.contains('now'))===1),'Fortsätt goes on from the saved step');
await p.click('.hzcrumbs button');await p.waitForTimeout(400);
ok(!!(await p.$('.isl.in')),'the subject in the breadcrumb opens Lektioner: in grade 7 its island (t51.js)');
await p.click('#islist2');await p.waitForTimeout(400);
ok(!!(await p.$('.hzlessons')),'Lista: the lessons as a list');

/* Lektioner */
ok((await p.$$('.hzlist .hzrow[data-l]')).length===5&&!!(await p.$('.hzrow.exam.locked')),'chapter 1: five lessons and a locked chapter test');
ok(!!(await p.$('.hzrow.now[data-l="int7"]'))&&(await p.textContent('.hzrow.now')).includes('Fortsätt'),'the started lesson shows Fortsätt');
await p.click('.hzchap[data-c="m7-geo"]');await p.waitForTimeout(200);
ok((await p.textContent('.hzlh h2')).includes('Geometri')&&(await p.$$('.hzlist .hzrow[data-l]')).length===4,'a chapter in the side list opens it');
await p.fill('#hzq','omkrets');await p.waitForTimeout(200);
ok(await p.$$eval('.hzlist .hzrow[data-l]',x=>x.map(e=>e.dataset.l).join())==='circ7','search finds a lesson by its name');
await p.fill('#hzq','');await p.click('#hzrep');await p.waitForTimeout(200);
ok((await p.textContent('.hzlist')).includes('Inget att repetera'),'Behöver repetition: nothing yet');
await p.click('#hzrep');await p.selectOption('#hzsubj','swedish');await p.waitForTimeout(200);
ok((await p.$$('.hzlist .hzrow[data-l]')).length===12,'Svenska: the twelve units of grade 7');
await p.selectOption('#hzsubj','math');await p.selectOption('#hzyear','8');await p.waitForTimeout(200);
ok((await p.textContent('.hzlh h2')).includes('Potenser och rötter'),'another year: its first chapter');
await p.selectOption('#hzyear','7');

/* the older pages under the bar */
await p.click('.hznav button[data-v="prov"]');await p.waitForTimeout(300);
ok(!!(await p.$('.excard'))&&!!(await p.$('#hzbar .hzbar')),'Prov opens the tests, under the bar');
await p.click('.hznav button[data-v="home"]');await p.waitForTimeout(300);
await p.click('.hzsubj[data-s="english"]');await p.waitForTimeout(300);
ok(!!(await p.$('.qtopic')),'Engelska opens the grammar');
await p.click('.hznav button[data-v="lessons"]');await p.waitForTimeout(300);
ok(!!(await p.$('.hzlessons')),'Lektioner comes back from there');

/* an immersive lesson keeps its own full-screen look */
await p.evaluate(()=>lesson('eq7'));await p.waitForTimeout(800);
ok(!(await p.$('.hzcrumbs'))&&await p.evaluate(()=>document.body.classList.contains('immersive')),'eq7 plays full screen, without the frame');
await p.evaluate(()=>map());await p.waitForTimeout(300);

/* Min profil: picture, colour and theme, kept with the child */
await p.click('#hzme');await p.waitForTimeout(300);
ok(!!(await p.$('.hzprof'))&&(await p.textContent('.hzme-card h1')).includes('Lukas'),'the picture in the bar opens Min profil');
await p.click('.hzpick[data-a="av-sara"]');await p.click('.hzacc[data-c="teal"]');await p.click('.hztheme[data-t="woods"]');await p.waitForTimeout(200);
ok(await p.evaluate(()=>S.hz.avatar==='av-sara'&&S.hz.accent==='teal'&&S.hz.theme==='woods'),'the choices are saved with the child');
ok(await p.evaluate(()=>document.body.style.getPropertyValue('--hz-blue')==='#12988e'&&document.body.dataset.hzt==='woods'&&document.querySelectorAll('#hzart img').length===2),'colour, background and pictures change at once');
ok(await p.evaluate(()=>document.querySelector('#hzbar .hzav img').getAttribute('src').includes('av-sara')),'the bar shows the new picture');
await p.click('.hztheme[data-t="clean"]');await p.waitForTimeout(100);
ok(!(await p.$('#hzart')),'a calm theme has no pictures');

/* off and on again; other grades */
await p.click('.hznav button[data-v="home"]');await p.waitForTimeout(200);
await p.click('#hzoff');await p.waitForTimeout(300);
ok(!(await p.evaluate(()=>document.body.classList.contains('hz')))&&!!(await p.$('#mode'))&&!(await p.isVisible('#hzbar')),'Gamla vyn: the old lesson page');
await p.click('#hzon');await p.waitForTimeout(300);
ok(await p.evaluate(()=>document.body.classList.contains('hz'))&&!!(await p.$('.hzhomep')),'and back to Horisont');
ok(p.errs.length===0,'no errors '+p.errs.join(' | '));

const q=await mk(1366,768);await join(q,5);
ok(!(await q.evaluate(()=>document.body.classList.contains('hz')))&&await q.evaluate(()=>document.body.classList.contains('hzk')),'grade 5 gets the playful look (body.hzk), not the grade 7-9 one');
const d=await b.newPage({viewport:{width:1366,height:768},colorScheme:'dark'});await d.route(/fonts|jsdelivr/,r=>r.abort());await d.goto('file://'+process.cwd()+'/build/test.html');await d.waitForTimeout(600);await join(d,7);
ok(await d.evaluate(()=>getComputedStyle(document.querySelector('.hzwelcome h1')).color==='rgb(23, 34, 59)'&&getComputedStyle(document.body).getPropertyValue('--ink').trim()==='#17223b'),'a computer in dark mode still gets dark text');

/* phone */
const m=await mk(390,844);await join(m,8);
ok(await m.evaluate(()=>{const r=document.querySelector('.hznav').getBoundingClientRect();return r.bottom>800&&r.top>700}),'on a phone the menu sits at the bottom');
ok(await m.evaluate(()=>document.documentElement.scrollWidth<=390),'nothing is wider than the phone');
await m.click('.hznav button[data-v="lessons"]');await m.waitForTimeout(300);
ok(await m.evaluate(()=>document.documentElement.scrollWidth<=390),'Lektioner fits the phone');
ok(m.errs.length===0&&q.errs.length===0,'no errors on the other pages');
await b.close()})();
