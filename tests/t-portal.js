// Föräldraportal (Horisont look): real numbers only, tabs, switching child, the older controls, light in dark mode, phone.
const {chromium}=require(process.env.PW);const fs=require('fs');
const fmap=Object.fromEntries(fs.readFileSync('tests/fonts/fontmap.txt','utf8').trim().split('\n').map(l=>l.split(' ')));
const D='build/portal';fs.mkdirSync(D,{recursive:true});
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();
for(const [w,h,tag,scheme] of [[1440,900,'laptop','light'],[1440,900,'dark','dark'],[390,844,'phone','light']]){
 const p=await b.newPage({viewport:{width:w,height:h},colorScheme:scheme,reducedMotion:'reduce'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/jsdelivr.*d3/,r=>r.fulfill({body:fs.readFileSync('tests/vendor/d3.min.js','utf8'),contentType:'application/javascript'}));
 await p.route(/fonts\.googleapis/,r=>r.fulfill({body:fs.readFileSync('tests/fonts/fonts.css','utf8'),contentType:'text/css'}));
 await p.route(/fonts\.gstatic/,r=>{const f=fmap[r.request().url()];f?r.fulfill({body:fs.readFileSync(f),contentType:'font/woff2'}):r.abort()});
 await p.goto('file://'+process.cwd()+'/build/test.html');await p.waitForTimeout(500);
 await p.fill('#nm','Elin');await p.click('#gr button[data-g="5"]');await p.click('#go');await p.waitForTimeout(300);
 await p.evaluate(()=>who());await p.waitForTimeout(200);await p.click('#knew');await p.fill('#nm','Lukas');await p.click('#gr button[data-g="8"]');await p.click('#go');await p.waitForTimeout(300);
 /* a week of work for Lukas: 7 days of time, some lessons, one test */
 await p.evaluate(()=>{
  const ls=LESSONS.filter(l=>l.subject==='math'&&l.year===8).slice(0,6);
  ls.forEach((l,i)=>S.lessons[l.id]={stars:[3,2,3,1,2,3][i],seen:true,level:1,mastered:i<2?"2026-12-01":""});
  S.rev=Object.assign({},S.rev,{[ls[2].id]:{due:daysAgo(5),lv:1}});
  [30,0,45,20,60,40,15].forEach((m,j)=>S.days[daysAgo(6-j)]={sec:m*60,q:10,ok:8});
  [20,20,20,20,20,20,20].forEach((m,j)=>S.days[daysAgo(13-j)]={sec:m*60,q:5,ok:4});
  const low=LESSONS.filter(l=>l.subject==='math'&&l.year===6).slice(0,2).map(l=>l.id);
  S.level={math:{est:7.4,self:'C',at:daysAgo(1),warm:low,start:ls[3].id,n:12,right:8,hist:[]}};
  S.exams={[ls[0].id]:{best:90,last:80,at:daysAgo(2),tries:2,right:12,n:15}};save()});
 await p.evaluate(()=>parents());await p.waitForTimeout(300);
 ok(!!(await p.$('#pportal'))&&await p.evaluate(()=>document.body.classList.contains('hzpar')),tag+' the portal opens with body.hzpar');
 ok(!(await p.isVisible('#hzbar-in')),tag+' the pupil bar is hidden');
 const t=await p.$eval('#pp-time .pp-sv',e=>e.textContent);ok(t==='3 t 30 min',tag+' study time this week = '+t);
 const tr=await p.$eval('#pp-time .pp-ss',e=>e.textContent);ok(/\+50 %/.test(tr),tag+' trend vs the week before: '+tr);
 const ex=await p.$eval('#pp-exam .pp-sv',e=>e.textContent);ok(ex==='80 %',tag+' test average from the last tries: '+ex);
 const right=await p.$eval('#pp-streak .pp-ss',e=>e.textContent);ok(/80 % rätt/.test(right),tag+' right answers this week: '+right);
 const subs=await p.$$eval('#pp-subj .pp-sr',e=>e.map(x=>x.dataset.s));ok(subs.includes('math')&&subs.includes('swedish')&&!subs.includes('kemi'),tag+' grade 8 subjects only: '+subs);
 const lvt=await p.$eval('#pp-level',e=>e.innerText);ok(/Åk 7,4/.test(lvt)&&/under sin årskurs/.test(lvt)&&/8 av 12/.test(lvt)&&(await p.$$('#pp-level li')).length===2,tag+' level test: real level, warm-up steps');
 ok((await p.$$('#pp-needs li')).length>=2,tag+' needs practice lists review and the 1-star lesson');
 /* no invented parts of the mockup */
 const txt=await p.$eval('#pportal',e=>e.innerText);ok(!/Abonnemang|Meddelanden|Skriv till lärare|\bSO\b|skärmgräns|PDF/i.test(txt),tag+' no subscription, teacher, SO, screen limit or PDF');
 /* text stays dark in the dark system mode */
 const col=await p.$eval('#pp-subj h2',e=>getComputedStyle(e).color);const lum=col.match(/\d+/g).slice(0,3).reduce((a,v)=>a+ +v,0);ok(lum<200,tag+' heading colour is dark: '+col);
 await p.screenshot({path:`${D}/${tag}-over.png`,fullPage:true});
 await p.click('#pptab-lessons');await p.waitForTimeout(200);ok((await p.$$('#pp-ltab tr[data-l]')).length>=6,tag+' lessons tab lists the lessons');
 await p.click('#pptab-prov');await p.waitForTimeout(200);ok(!!(await p.$('#pexams'))&&!!(await p.$('#padmin')),tag+' Prov tab: results and unlocking');
 await p.screenshot({path:`${D}/${tag}-prov.png`,fullPage:true});
 await p.click('#pptab-over');await p.click('#pkids button:not([aria-pressed=true])');await p.waitForTimeout(300);
 ok(await p.$eval('#pportal h1',e=>e.textContent)==='Elin',tag+' switching to Elin');
 ok(/Inget nivåtest/.test(await p.$eval('#pp-level',e=>e.textContent)),tag+' no level test yet says so');
 ok(/Ingen studietid/.test(await p.$eval('#pp-week',e=>e.textContent)),tag+' an empty week says so instead of an empty chart');
 await p.click('#back');await p.waitForTimeout(300);ok(!(await p.evaluate(()=>document.body.classList.contains('hzpar'))),tag+' leaving the portal removes body.hzpar');
 await p.evaluate(()=>parents());await p.waitForTimeout(200);await p.click('#pp-oldview');await p.waitForTimeout(300);
 ok(!(await p.$('#pportal'))&&!!(await p.$('.ptable')),tag+' "Gamla vyn" shows the older page');
 await p.evaluate(()=>localStorage.removeItem('horisont-off'));
 ok(!errs.length,tag+' no page errors '+errs.join(' | '));await p.close();
}
await b.close()})();
