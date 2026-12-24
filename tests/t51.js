// The island of grade 7 (David 2026-12-24): Lektioner shows the island from outside, a tap goes in, and inside the road climbs from the gate
// at the bottom to the school on top. Every lesson and test is a station; the pupil's figure stands at the next one. The list is still there.
const {chromium}=require(process.env.PW);
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch();
const mk=async(w,h,motion)=>{const p=await b.newPage({viewport:{width:w,height:h},reducedMotion:motion?'no-preference':'reduce'});p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.route(/fonts\.(googleapis|gstatic)|jsdelivr/,r=>r.abort());
  await p.goto('file://'+process.cwd()+'/build/test.html');await p.waitForTimeout(600);return p};
const join=async(p,g)=>{await p.fill('#nm','Lukas');await p.click(`#gr button[data-g="${g}"]`);await p.click('#go');await p.waitForTimeout(400)};
const menu=async(p,v)=>{await p.click(`.hznav button[data-v="${v}"]`);await p.waitForTimeout(300)};
/* where the figure's feet are, and the station it belongs to */
const feet=p=>p.evaluate(()=>{const f=document.querySelector('.isl.in .ifig').getBoundingClientRect(),x=f.left+f.width/2,y=f.bottom;let k='',d=1e9;document.querySelectorAll('.ist').forEach(s=>{const r=s.querySelector('.ipl').getBoundingClientRect(),e=Math.hypot(r.left+r.width/2-x,r.top+r.height/2-y);if(e<d){d=e;k=s.dataset.l}});return{k,d}});
/* two boxes that lie on each other */
const clash=(p,sel)=>p.evaluate(sel=>{const B=[...document.querySelectorAll(sel)].map(e=>({t:e.textContent,r:e.getBoundingClientRect()})),out=[];B.forEach((a,i)=>B.slice(i+1).forEach(b=>{if(a.r.left<b.r.right-2&&b.r.left<a.r.right-2&&a.r.top<b.r.bottom-2&&b.r.top<a.r.bottom-2)out.push(a.t+' / '+b.t)}));return out},sel);
const whole=async(p,w,what)=>{
  const s=await p.evaluate(()=>{const S=[...document.querySelectorAll('.ist')].map(e=>{const r=e.querySelector('.ipl').getBoundingClientRect(),l=e.querySelector('.ilb>span'),q=l.getBoundingClientRect();return{k:e.dataset.l,x:r.left+r.width/2,y:r.top+r.height/2+scrollY,l:Math.min(r.left,q.left),r:Math.max(r.right,q.right),w:Math.max(r.width,e.getBoundingClientRect().width),h:e.getBoundingClientRect().height,f:parseFloat(getComputedStyle(l).fontSize)}});
    const G=[...document.querySelectorAll('.igr')].map(e=>({n:e.getAttribute('src'),t:e.offsetTop,b:e.offsetTop+e.offsetHeight}));return{S,G,sw:document.documentElement.scrollWidth}});
  ok(s.sw<=w,`${what}: nothing is wider than the screen (${s.sw})`);
  ok(s.S.every(q=>q.l>=0&&q.r<=w),`${what}: every station and its name is on the screen`);
  ok(s.S.every(q=>q.w>=44&&q.h>=44&&q.f>=11),`${what}: the stations are big enough to tap and to read`);
  const ys=s.S.map(q=>q.y);ok(ys[0]>=Math.max(...ys)-20&&ys.slice(1).every((y,i)=>y<=ys[i]+30),`${what}: from station to station the road only goes up`);
  let end=0;const gap=s.G.sort((a,b)=>a.t-b.t).some((g,i)=>{const o=i&&g.t>end+1;end=Math.max(end,g.b);return o});ok(!gap,`${what}: the pieces of ground have no gap between them (${s.G.length})`);
  ok(!(await clash(p,'.isl .ist')).length,`${what}: no station lies on another`);
  const c=await clash(p,'.isl .ilb,.isl .isign,.isl .isubp,.isl .iplate');ok(!c.length,`${what}: no name lies on another ${c.slice(0,4).join('; ')}`);
  const over=await p.evaluate(()=>{const B=e=>e.getBoundingClientRect(),hit=(a,b)=>a.left<b.right-3&&b.left<a.right-3&&a.top<b.bottom-3&&b.top<a.bottom-3,out=[];
    document.querySelectorAll('.isign').forEach(s=>document.querySelectorAll('.ist').forEach(t=>{const i=t.querySelector('.ino,.istar');if(i&&hit(B(s),B(i)))out.push(s.textContent+' / '+t.dataset.l)}));return out});
  ok(!over.length,`${what}: no sign of a chapter covers the number of a station ${over.slice(0,4).join('; ')}`);
};
const p=await mk(1366,768);await join(p,7);

/* outside */
await menu(p,'lessons');
ok(!!(await p.$('.isl.out'))&&(await p.textContent('.isoh h1'))==='Årskurs 7','Lektioner in grade 7 shows the island from outside');
ok((await p.textContent('.isos')).includes('0/16')&&(await p.textContent('.isos')).includes('0/12'),'below it: how far the child is in each subject');
await p.click('#isin');await p.waitForTimeout(400);
ok(!!(await p.$('.isl.in')),'a tap on the island goes in');

/* inside: everything the registry has */
const keys=await p.$$eval('.ist.is-lesson',x=>x.map(e=>e.dataset.l));
ok(keys.length===52&&new Set(keys).size===52,`every base lesson of the three subjects is a station (${keys.length})`);
ok((await p.$$('.ist.is-exam')).length===12,'and every test: ten for the chapters and the Svenska year, two for whole subjects');
ok((await p.$$eval('.isubp b',x=>x.map(e=>e.textContent).join()))==='Matematik,Svenska,Fysik','a terrace for each subject, with its sign');
ok((await p.$$('.isign')).length===9,'a sign for each chapter of maths and Fysik');
await whole(p,1366,'computer');
let f=await feet(p);ok(f.k==='int7'&&f.d<26,`a new child's figure stands at the first lesson (${f.k}, ${Math.round(f.d)} px from the middle)`);
ok(await p.evaluate(()=>{const r=document.querySelector('.isl.in .ifig').getBoundingClientRect();return r.top>80&&r.bottom<innerHeight-60}),'and the page opens where it stands');
ok((await p.textContent('.isnow')).includes('negativa tal')&&(await p.textContent('#isgo')).includes('Starta'),'below: the next lesson, with a button');

/* tests keep their lock, lessons are open */
await p.click('.ist[data-l="prov-m7-tal"]');await p.waitForTimeout(300);
ok(!!(await p.$('.isl.in'))&&(await p.textContent('body')).includes('Gör klart lektionerna i kapitlet först'),'a locked test says why and does not open');
await p.click('.ist[data-l="circ7"]');await p.waitForTimeout(900);
ok(await p.evaluate(()=>document.querySelector('.lesson')?.dataset.id==='circ7'),'a lesson further on opens with a tap');
await p.click('#back');await p.waitForTimeout(500);
ok(!!(await p.$('.isl.in')),'and back leads to the island');

/* the figure moves on */
await p.evaluate(()=>{S.lessons.int7={stars:3};S.hzLast='int7';save();map()});await p.waitForTimeout(500);
f=await feet(p);ok(f.k==='pow7'&&f.d<26&&!!(await p.$('.ist.done[data-l="int7"]')),`after int7 it stands at the next lesson (${f.k}), and int7 has its star`);
await p.evaluate(()=>{S.lessons.sv7a={stars:3};S.hzLast='sv7a';save();map()});await p.waitForTimeout(500);
f=await feet(p);ok(f.k==='sv7b',`after a Svenska lesson it stands on the Svenska terrace (${f.k})`);

await p.evaluate(()=>{['pow7','sci7'].forEach(k=>S.lessons[k]={stars:3});S.hzLast='sci7';save();map()});await p.waitForTimeout(500);
ok(await p.evaluate(()=>{const f=document.querySelector('.isl.in .kfigimg').getBoundingClientRect();return[...document.querySelectorAll('.isign')].every(e=>{const r=e.getBoundingClientRect();return r.right<f.left+4||r.left>f.right-4||r.bottom<f.top||r.top>f.bottom})}),'the figure does not stand in front of the sign of a chapter');

/* the way to a subject, the list, English */
await p.click('.ischap[data-c="fys7-tryck"]');await p.waitForTimeout(500);
ok(await p.evaluate(()=>{const c=[...document.querySelectorAll('.isign')].find(e=>e.textContent.includes('Tryck')).getBoundingClientRect();return c.top>0&&c.bottom<innerHeight}),'a chapter in the panel moves the page there');
await menu(p,'home');await p.click('.hzsubj[data-s="fys"]');await p.waitForTimeout(500);
ok(await p.evaluate(()=>{const r=document.querySelector('.ist[data-l="f7m1"]')?.getBoundingClientRect();return !!r&&r.top>0&&r.bottom<innerHeight}),'Fysik on Hem leads to its terrace');
await p.click('#islist2');await p.waitForTimeout(400);
ok(!!(await p.$('.hzlessons'))&&await p.evaluate(()=>S.hzLesView.view==='list'),'Lista shows the list, and it is remembered');
await menu(p,'home');await menu(p,'lessons');ok(!!(await p.$('.hzlessons')),'the list stays until the child changes it');
await p.click('#hzisle');await p.waitForTimeout(400);ok(!!(await p.$('.isl.in')),'Ön leads back');
await p.click('#isgram');await p.waitForTimeout(400);ok(!!(await p.$('.qtopic')),'the English booth at the gate opens the grammar');
await menu(p,'lessons');await p.click('#isout2');await p.waitForTimeout(300);ok(!!(await p.$('.isl.out')),'Öarna leads out');
ok(await p.evaluate(async()=>{const I=[...document.images];I.forEach(i=>i.loading='eager');await Promise.all(I.map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r})));return I.every(i=>i.naturalWidth>0)}),'every picture outside is there');
await p.click('#isenter');await p.waitForTimeout(300);
const gone=await p.evaluate(async()=>{const I=[...document.images];I.forEach(i=>i.loading='eager');await Promise.all(I.map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r})));return I.filter(i=>!i.naturalWidth).map(i=>i.src.slice(-30))});
ok(!gone.length,'every picture inside is there '+gone.join());
ok(p.errs.length===0,'no errors '+p.errs.join(' | '));

/* phone */
const m=await mk(390,844);await join(m,7);await menu(m,'lessons');
ok(await m.evaluate(()=>{const r=document.querySelector('#isenter').getBoundingClientRect(),n=document.querySelector('.hznav').getBoundingClientRect();return r.bottom<n.top}),'phone: the island and its button fit over the menu');
await m.click('#isenter');await m.waitForTimeout(400);await whole(m,390,'phone');
f=await feet(m);ok(f.k==='int7'&&f.d<20,`phone: the figure stands at the first lesson (${Math.round(f.d)} px)`);
await m.click('#islist');await m.waitForTimeout(300);ok(!!(await m.$('.hzlessons')),'phone: Lista');

/* with motion: the figure walks to the next station and stops there */
const w=await mk(1366,768,true);await join(w,7);await menu(w,'lessons');await w.click('#isenter');await w.waitForTimeout(150);
ok(await w.evaluate(()=>!!document.querySelector('.isl.out.going')&&document.querySelectorAll('.imist img').length>3),'with motion: the camera flies towards the island through clouds');
await w.waitForTimeout(1560);
ok(await w.evaluate(()=>{const r=document.querySelector('.ist.now .ipl').getBoundingClientRect(),y=(r.top+r.bottom)/2/innerHeight,s=getComputedStyle(document.querySelector('.iscene'));return !!document.querySelector('.isl.in:not(.coming)')&&!document.querySelector('.imist')&&y>.4&&y<.7&&s.transform==='none'&&getComputedStyle(document.querySelector('.isl.in')).opacity==='1'}),'with motion: it comes down at the station of the pupil');
await w.evaluate(()=>{S.lessons.int7={stars:3};S.hzLast='int7';save();map()});await w.waitForTimeout(250);
const on=await w.evaluate(()=>document.querySelector('.isl.in .ifig').getAnimations().length);await w.waitForTimeout(3800);f=await feet(w);
ok(on>0&&f.k==='pow7'&&f.d<26&&await w.evaluate(()=>S.hzLesView.at==='pow7'),`with motion: it goes to the next station and stays (${f.k})`);
await w.click('#isout2');await w.waitForTimeout(150);const back=await w.evaluate(()=>!!document.querySelector('.isl.in.going')&&!!document.querySelector('.imist'));await w.waitForTimeout(2000);
ok(back&&await w.evaluate(()=>!!document.querySelector('.isl.out:not(.coming)')&&!document.querySelector('.imist')&&scrollY<2&&document.documentElement.scrollWidth<=innerWidth),'with motion: out again the same way');
ok(m.errs.length===0&&w.errs.length===0,'no errors on the other pages');

/* the figure faces the way it goes: on every way from one station to the next, both ways, no picture that goes clearly to one side looks to the other (David 2026-12-24) */
const {build}=await import('vite'),fs=require('fs'),path=require('path'),H=n=>JSON.stringify(path.resolve('app/src/'+n));
fs.writeFileSync('build/t51.ts',`export {plan,between,leaning} from ${H('ui/horisont/isle/plan.ts')};export {trip,shots,ACROSS,DOWN} from ${H('avatar/trip.ts')};`);
const r=await build({root:process.cwd(),configFile:false,logLevel:'error',build:{write:false,minify:false,target:'es2022',lib:{entry:path.resolve('build/t51.ts'),formats:['iife'],name:'P'}}}),P=new Function((Array.isArray(r)?r[0]:r).output[0].code+';return P')();
const T=['grass','grass2','grass3'].map((ground,i)=>({id:'t'+i,ground,chaps:[5,4,3,6].map((n,j)=>({id:`c${i}${j}`,title:'x',marks:[],small:[],stops:Array.from({length:n},(_,k)=>`s${i}${j}${k}`)}))}));
for(const phone of [false,true]){const u=phone?34.5:57,q=P.plan(T,['g1','g2'],phone),S=P.shots(phone?P.DOWN:P.ACROSS);let wrong=0,all=0;
  const go=(a,b)=>{const t=P.trip(P.leaning(P.between(q,a,b).map(v=>({x:v.x*u,y:(q.top-v.u)*u}))),1.95*u/2.06);for(let k=1;k<t.length-1;k++){const dx=t[k+1].x-t[k].x,l=Math.hypot(dx,t[k+1].y-t[k].y),yaw=S[t[k].cell].yaw;if(l<.3)continue;all++;if(Math.abs(dx)>.5*l&&dx*yaw<0&&Math.abs(yaw)>20)wrong++}};
  q.spots.slice(1).forEach((s,i)=>{go(q.spots[i].key,s.key);go(s.key,q.spots[i].key)});ok(all>1000&&wrong/all<.03,`${phone?'phone':'computer'}: the figure looks where it runs (${wrong} of ${all} pictures are in the middle of a turn)`)}

/* every grade with an island has its own: outside, gate, building and ground, a station for each lesson and test, and nothing that is missing */
for(const g of [8]){const e=await mk(1366,768);const lost=[];e.on('requestfailed',r=>/body\/isle/.test(r.url())&&lost.push(r.url()));await join(e,g);await menu(e,'lessons');ok(await e.evaluate(g=>document.body.classList.contains('isle-'+g)&&new RegExp('isle'+g+'/out').test(document.querySelector('.isoi .isle').src),g),`grade ${g}: its own island from outside`);
  await e.click('#isenter');await e.waitForTimeout(300);
  const r=await e.evaluate(async g=>{const im=[...document.querySelectorAll('.iscene img')];im.forEach(i=>{i.loading='eager'});await Promise.all(im.map(i=>i.decode().catch(()=>0)));const own=im.filter(i=>i.src.includes('/isle'+g+'/'));return{own:own.length,all:im.length,dead:im.filter(i=>!i.naturalWidth).map(i=>i.src.slice(-30)),n:document.querySelectorAll('.ist.is-lesson').length,want:+document.querySelector('.ispan')?.innerText.match(/av (\d+)/g).map(x=>+x.slice(3)).reduce((a,b)=>a+b,0),wide:document.documentElement.scrollWidth-innerWidth}},g);
  ok(r.own>20&&!r.dead.length&&!lost.length,`grade ${g}: ground and landmarks of its own (${r.own} of ${r.all} pictures) ${r.dead.join(' ')}`);ok(r.n>10&&r.n===r.want&&r.wide<=0,`grade ${g}: a station for each of its ${r.want} lessons`);ok(!e.errs.length,`grade ${g}: no errors`);await e.close()}
/* no name and no sign lies over a station or a landmark (settle.ts): by the measures of the things themselves, without their shadows */
const Z=JSON.parse(fs.readFileSync('app/src/ui/horisont/isle/pieces.json','utf8')).isles;
for(const [w,h] of [[390,844],[1440,900]])for(const g of [7,8]){const e=await mk(w,h);await join(e,g);await menu(e,'lessons');await e.click('#isenter');await e.waitForTimeout(500);
  const bad=await e.evaluate(({own,all})=>{const u=parseFloat(document.querySelector('.isl').style.getPropertyValue('--u')),out=[],box=e=>e.getBoundingClientRect(),n=i=>i.src.split('/').pop().slice(0,-5);
    const pics=[...document.querySelectorAll('.iscene img.isp')].filter(i=>!/^(bush|fl-|rock|tree|ducks|gate|booth)/.test(n(i))).map(i=>{const q=box(i),k=n(i),a=own.sprites[k]||all.sprites[k],s=own.solid[k]||all.solid[k],f=q.width/a[2],x=q.left+a[0]*f,y=q.top+a[1]*f;return{k,i,l:x+s[0]*f,t:y-s[1]*f,r:x+s[2]*f,b:y-s[3]*f}});
    document.querySelectorAll('.ilb>span,.ilb>em,.isign').forEach(l=>{const q=box(l),st=l.closest('.ist');pics.forEach(p=>{if(st&&st.contains(p.i))return;const x=Math.min(q.right,p.r)-Math.max(q.left,p.l),y=Math.min(q.bottom,p.b)-Math.max(q.top,p.t);if(x>3&&y>5)out.push(l.textContent.trim().slice(0,20)+' over '+p.k+' '+Math.round(x)+'x'+Math.round(y))})});return out},{own:Z[g],all:Z[7]});
  ok(bad.length===0,`grade ${g}, ${w} px: no name or sign lies over a station or a landmark ${bad.join(', ')}`);await e.close()}
/* a pupil's picture theme does not float in the island's sky */
const e=await mk(1366,768);await join(e,7);await e.evaluate(()=>{S.hz=Object.assign({},S.hz,{theme:'woods'});save();map()});await menu(e,'lessons');ok(await e.evaluate(()=>!document.getElementById('hzart')||getComputedStyle(document.getElementById('hzart')).display==='none'),'no theme pictures over the island');
await b.close()})();
