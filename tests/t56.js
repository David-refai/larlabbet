// Lessons read aloud: a story page with a recording has a listen button that plays, stops and stops when the page turns, and three speeds (slow is a reading of its own); every recording is there and can be decoded
const {chromium}=require(process.env.PW);const fs=require('fs');
const D='build/voice';fs.mkdirSync(D,{recursive:true});
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const units=[...fs.readFileSync('app/src/svenska/story-voice.ts','utf8').matchAll(/"(sv\w+)"/g)].map(m=>m[1]);
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
for(const [w,h,tag,lg] of [[1280,720,'laptop','sv'],[390,844,'phone','sv'],[390,844,'phone-ar','ar']]){
 const p=await b.newPage({viewport:{width:w,height:h},reducedMotion:'reduce'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{window.ONE_TRY=true;localStorage.setItem("horisont-off","1");const A=window.Audio;window.__a=[];window.Audio=function(u){const a=new A(u);a.muted=true;window.__a.push(a);return a}});
 await p.route(/fonts\.|jsdelivr/,r=>r.abort());
 for(const id of units){
  await p.goto('file://'+process.cwd()+'/build/test.html');await p.waitForTimeout(500);
  await p.evaluate(()=>{const k=Object.keys(localStorage).filter(x=>x!=='horisont-off');k.forEach(x=>localStorage.removeItem(x))});await p.reload();await p.waitForTimeout(500);
  const Y=await p.evaluate(id=>LESSONS.find(l=>l.id===id).year,id);
  await p.click(`#langs button[data-l="${lg}"]`);await p.fill('#nm','Test');await p.click(`#gr button[data-g="${Y}"]`);await p.click('#go');await p.waitForTimeout(300);
  await p.click('.tab[data-t="swedish"]');await p.waitForTimeout(300);await p.click(`.card[data-l="${id}"]`);await p.waitForTimeout(500);
  const n=await p.evaluate(id=>SVU[id].story.length,id);
  for(let i=0;i<n;i++){
   const B=p.locator('.svpage>.svtext>.svread>.svsnd');ok(await B.count()===1,`${tag} ${id} page ${i+1} has one listen button`);
   await B.scrollIntoViewIfNeeded();await p.screenshot({path:`${D}/${tag}-${id}-${i+1}.png`});
   const hit=await B.evaluate(e=>{const T=e.closest('.svtext'),r=e.parentNode.getBoundingClientRect(),n=T.querySelector('.svnum').getBoundingClientRect(),z=[e,...e.parentNode.querySelectorAll('[data-rate]')].map(x=>x.getBoundingClientRect());return{h:Math.min(...z.map(x=>x.height)),over:!(r.right<n.left||r.left>n.right||r.bottom<n.top||r.top>n.bottom),scroll:T.scrollHeight-T.clientHeight}});
   ok(hit.h>=44&&!hit.over,`${tag} ${id} page ${i+1} buttons are ${Math.round(hit.h)} px high, clear of the page number (scroll ${hit.scroll})`);
   await B.click();await p.waitForTimeout(500);
   const a=await p.evaluate(()=>{const a=window.__a.at(-1);return{t:a.currentTime,d:a.duration,p:a.paused,e:a.error&&a.error.message}});
   ok(a.t>0&&!a.p&&a.d>4,`${tag} ${id} page ${i+1} plays (${a.d.toFixed(1)} s) ${a.e||''}`);
   const at=async v=>{await p.click(`.svread [data-rate="${v}"]`);await p.waitForTimeout(500);return p.evaluate(()=>{const a=window.__a.at(-1);return{u:a.src.split('/').pop(),r:a.playbackRate,d:a.duration,p:a.paused,t:a.currentTime,on:document.querySelectorAll('.svread [aria-pressed=true][data-rate]').length,s:S.readRate}})};
   const sl=await at(.85);ok(sl.u===`${id}-${i+1}-slow.mp3`&&sl.r===1&&!sl.p&&sl.t>0&&sl.d>a.d*1.08&&sl.d<a.d*1.3&&sl.on===1&&sl.s===.85,`${tag} ${id} page ${i+1} slow is its own reading (${sl.d.toFixed(1)} s, ${(sl.d/a.d).toFixed(2)} times)`);
   const fa=await at(1.25);ok(fa.u===`${id}-${i+1}.mp3`&&fa.r===1.25&&!fa.p&&fa.t>0&&fa.on===1&&fa.s===1.25,`${tag} ${id} page ${i+1} fast plays at 1.25`);await at(1);
   if(i===0){await B.click();ok(await p.evaluate(()=>window.__a.at(-1).paused),`${tag} pressing again stops it`);await B.click();await p.waitForTimeout(200)}
   await p.evaluate(()=>{const n=document.querySelector('#next');n.disabled=false;n.click()});await p.waitForTimeout(400);
   ok(await p.evaluate(()=>window.__a.every(a=>a.paused)),`${tag} ${id} turning page ${i+1} stops the voice`)}
  ok(await p.locator('.svsnd').count()===0,`${tag} ${id} no listen button after the story`)}
 ok(!errs.length,tag+' no errors '+errs.join('|'));await p.close()}
await b.close()})();
