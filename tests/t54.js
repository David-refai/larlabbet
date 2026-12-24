// The profile selfie (David 2026-12-24): the tab Selfie on the design page shows thirty round pictures of the pupil's own figure, a tap picks one,
// and after "Spara figuren" it is the pupil's picture in the app. SHOTS=<folder> also saves screenshots.
const {chromium}=require(process.env.PW);const http=require('http'),fs=require('fs'),path=require('path');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const root=path.join(process.cwd(),'build'),types={'.html':'text/html','.webp':'image/webp','.js':'text/javascript'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${srv.address().port}/test.html`;
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const shot=async(p,n)=>{if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,n+'.png')})};
const mk=async(w,h,g)=>{const c=await b.newContext({viewport:{width:w,height:h},reducedMotion:'reduce',deviceScaleFactor:process.env.SHOTS?2:1});const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.route(/fonts\.(googleapis|gstatic)|jsdelivr/,r=>r.abort());await p.goto(url);await p.click('text=Prova utan konto');await p.fill('#nm','Elias');await p.click(`#gr button[data-g="${g}"]`);await p.click('#go');await p.waitForTimeout(400);return p};
const saved=p=>p.evaluate(()=>{const P=JSON.parse(localStorage.getItem('larlabbet-kids'));return (P.kids[P.cur].hz||{}).fig||{}});
const portrait=p=>p.evaluate(()=>{const P=JSON.parse(localStorage.getItem('horisont-figpics')||'[]');return P.length?P[0].p.face:''});
const ready=p=>p.waitForFunction(()=>document.querySelector('.avstage canvas')&&!document.querySelector('.avwait'),undefined,{timeout:60000});
const all=p=>p.waitForFunction(()=>{const i=[...document.querySelectorAll('.avselfies img')];return i.length===30&&i.every(x=>x.naturalWidth)},undefined,{timeout:240000});
const open=async(p,me)=>{await p.click(me);await p.waitForTimeout(300);await p.click('#avopen');await ready(p)};
const save=async p=>{await p.click('#avdone');await p.waitForSelector('.avstudio',{state:'detached',timeout:90000});await p.waitForFunction(()=>(JSON.parse(localStorage.getItem('horisont-figpics')||'[]')[0]||{}).k,undefined,{timeout:90000});await p.waitForTimeout(500)};
const run=async(name,w,h,g,me,kind)=>{const p=await mk(w,h,g);
  await open(p,me);if(kind){await p.click(`.avask [data-o="${kind}"]`);await p.waitForTimeout(400)}else{await p.click('[data-t="ready"]');await p.waitForTimeout(300);const c=await p.$$('.avpanel .avopt');await c[0].click();await p.waitForTimeout(500)}
  await save(p);const before=await portrait(p);ok(before.startsWith('data:image/webp'),name+': a figure without a selfie has its plain portrait');
  await open(p,me);await p.click('[data-t="selfie"]');ok((await p.$$('.avselfies button')).length===30,name+': thirty selfies to pick from');
  const t=Date.now();await all(p);console.log(name+': all thirty drawn after '+((Date.now()-t)/1000).toFixed(1)+' s');
  ok(new Set(await p.$$eval('.avselfies img',e=>e.map(x=>x.src))).size===30,name+': thirty different pictures');
  ok(await p.$eval('.avselfies [data-s="heart"]',e=>e.getAttribute('aria-label')==='Ett hjärta till dig'),name+': each has its Swedish name for a screen reader');
  await shot(p,name+'-1');
  await p.click('.avselfies [data-s="heart"]');ok(await p.$eval('.avselfies [data-s="heart"]',e=>e.getAttribute('aria-pressed')==='true'),name+': a tap picks it');await shot(p,name+'-2');
  await save(p);ok((await saved(p)).selfie==='heart',name+': saved with the figure');
  const after=await portrait(p);ok(after.startsWith('data:image/webp')&&after!==before,name+': the portrait in the app is the selfie now');
  ok(await p.evaluate(a=>[...document.querySelectorAll('img')].some(i=>i.src===a),after),name+': and the page shows it');await shot(p,name+'-3');
  await open(p,me);await p.click('[data-t="selfie"]');await p.waitForSelector('.avselfies [data-s="heart"][aria-pressed="true"]',{timeout:20000});
  await p.click('.avselfies [data-s="heart"]');ok(!(await p.$('.avselfies [aria-pressed="true"]')),name+': a second tap takes it away');
  ok(!p.errs.length,name+': no errors on the page'+(p.errs.length?' ('+p.errs[0]+')':''));await p.context().close()};
await run('laptop-8-girl',1366,768,8,'#hzme, .hzme, [title="Min profil"]','girl');
await run('phone-5',390,844,5,'#hzkme');
await run('phone-8-boy',390,844,8,'#hzme, .hzme, [title="Min profil"]','boy');
await b.close();srv.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
