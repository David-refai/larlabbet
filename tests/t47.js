// Makeup on the pupil's figure (David 2026-12-23): freckles and lashes for everybody under Ansikte, blush, contour, eyeshadow and
// lipstick from grade 7 only. The start look has no makeup, an old saved look loads as it was, and the choices are saved.
// PW=… node tests/t47.js (after bash build.sh). SHOTS=<folder> also saves screenshots.
const {chromium}=require(process.env.PW);const http=require('http'),fs=require('fs'),path=require('path');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const root=path.join(process.cwd(),'build'),types={'.html':'text/html','.webp':'image/webp','.js':'text/javascript','.bin':'application/octet-stream'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${srv.address().port}/test.html`;
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const shot=async(p,n)=>{if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,n+'.png')})};
const mk=async g=>{const c=await b.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce',deviceScaleFactor:process.env.SHOTS?2:1});const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.route(/fonts\.(googleapis|gstatic)|jsdelivr/,r=>r.abort());await p.goto(url);await p.click('text=Prova utan konto');await p.fill('#nm','Elias');await p.click(`#gr button[data-g="${g}"]`);await p.click('#go');await p.waitForTimeout(400);return p};
const look=p=>p.evaluate(()=>{const P=JSON.parse(localStorage.getItem('larlabbet-kids'));return P.kids[P.cur].hz||{}});
const ready=p=>p.waitForFunction(()=>document.querySelector('.avstage canvas')&&!document.querySelector('.avwait'),{timeout:60000});
const legends=p=>p.$$eval('.avpanel legend',e=>e.map(x=>x.textContent).join('|'));
const save=async p=>{await p.click('#avdone');await p.waitForSelector('.avstudio',{state:'detached',timeout:60000});return (await look(p)).fig};
const named=(p,legend,n)=>p.click(`fieldset:has(> legend:text-is("${legend}")) .avopt:has-text("${n}")`);
const pick=(p,legend,i)=>p.click(`fieldset:has(> legend:text-is("${legend}")) .avopt >> nth=${i}`);

const young=async()=>{const p=await mk(5);await p.click('#hzkme');await p.click('#avopen');await ready(p);await p.click('[data-t="face"]');
  ok(await p.textContent('[data-p="makeup"]')==='Fräknar och fransar','grade 5: the part is called Fräknar och fransar');await p.click('[data-p="makeup"]');
  ok(await legends(p)==='Fräknar|Skönhetsfläckar|Ögonfransar','grade 5: only freckles, beauty marks and lashes, no makeup');
  await pick(p,'Fräknar',3);await pick(p,'Skönhetsfläckar',1);await pick(p,'Skönhetsfläckar',3);await pick(p,'Skönhetsfläckar',2);await pick(p,'Skönhetsfläckar',2);await p.click('text=Fläckar på andra sidan');await p.click('.avwords button:text-is("Stora")');await p.click('[title="Mattsvart"]');await named(p,'Ögonfransar','Långa');await p.waitForTimeout(300);await shot(p,'smink-ak5');const f=await save(p);
  ok(f.freck===true&&f.freckK===2&&f.lashK===2&&f.lash===true&&!f.rouge&&!f.stick,'grade 5: freckles and lashes are saved '+JSON.stringify({freck:f.freck,freckK:f.freckK,lashK:f.lashK}));
  ok(f.moleZ===2&&f.moleC===1,'grade 5: big, matt black beauty marks are saved');
  ok(f.mole===5&&f.moleS===true,'grade 5: two beauty marks at once, a third switched on and off again, on the other side '+JSON.stringify({mole:f.mole,moleS:f.moleS}));
  ok(!p.errs.length,'no page errors (grade 5) '+p.errs.join(';'))};

const older=async()=>{const p=await mk(8);await p.click('#hzme, .hzme, [title="Min profil"]');await p.waitForTimeout(300);await p.click('#avopen');await ready(p);await p.click('#avskip');
  await p.click('[data-t="face"]');ok(await p.textContent('[data-p="makeup"]')==='Smink','grade 8: the part is called Smink');await p.click('[data-p="makeup"]');
  ok(await legends(p)==='Fräknar|Skönhetsfläckar|Ögonfransar|Rouge|Kontur och lyster|Ögonskugga|Läppstift','grade 8: freckles, lashes, blush, contour, eyeshadow and lipstick');
  ok(await p.$$eval('.avpanel fieldset',e=>e.filter(f=>f.querySelector('legend').textContent!=='Ögonfransar').every(f=>f.querySelector('.avopt').getAttribute('aria-pressed')==='true')),'grade 8: no makeup from the start');
  await pick(p,'Rouge',2);await pick(p,'Kontur och lyster',4);await pick(p,'Ögonskugga',3);await pick(p,'Läppstift',1);await named(p,'Ögonfransar','Lätta');
  /* the pictures that can be seen are drawn */
  await p.waitForFunction(()=>{const a=document.querySelector('.avpanel').getBoundingClientRect();return [...document.querySelectorAll('.avpanel .avpic')].every(x=>{const r=x.getBoundingClientRect();return r.bottom<a.top||r.top>a.bottom||x.querySelector('img')})},undefined,{timeout:90000});await shot(p,'smink-ak8');
  const f=await save(p);ok(f.rouge===2&&f.contour===4&&f.shadow===3&&f.stick===1&&f.lashK===5&&f.lash===false,'grade 8: the makeup is saved '+JSON.stringify({rouge:f.rouge,contour:f.contour,shadow:f.shadow,stick:f.stick,lashK:f.lashK,lash:f.lash}));
  ok(!p.errs.length,'no page errors (grade 8) '+p.errs.join(';'))};

/* a look saved before the makeup: lashes on stay the natural ones, everything else none */
const saved=async()=>{const p=await mk(8);
  await p.evaluate(()=>{const P=JSON.parse(localStorage.getItem('larlabbet-kids'));P.kids[P.cur].hz={avatar:'fig3d',fig:{skin:3,hair:'long',lash:true,gloss:true,freck:true}};localStorage.setItem('larlabbet-kids',JSON.stringify(P));});
  await p.reload();await p.click('#hzme, .hzme, [title="Min profil"]');await p.waitForTimeout(300);await p.click('#avopen');await ready(p);await p.click('#avskip');
  const f=await save(p);ok(f.lash===true&&f.lashK===1&&f.freck===true&&f.freckK===0&&f.rouge===0&&f.contour===0&&f.shadow===0&&f.stick===0&&f.mole===0&&f.moleZ===1&&f.moleC===0&&f.gloss===true,'an old look keeps its lashes, freckles and gloss, and gets no makeup');
  ok(!p.errs.length,'no page errors (old look) '+p.errs.join(';'))};

const only=(process.env.ONLY||'young,older,saved').split(',');
for(const [n,f] of Object.entries({young,older,saved}))if(only.includes(n))await f();
await b.close();srv.close()})();
