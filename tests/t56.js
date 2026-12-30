// eq7 as an interactive lesson (David 2026-12-30): the pupil solves on the written board. A made-up pupil plays every board on a
// laptop, a tablet and two phones, with wrong tries on the way: the board must end with the right solution, "Nästa" must stay
// locked until then, and nothing may fall outside the board, lie on top of other words or push the board out of its place.
const {chromium}=require(process.env.PW);
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const VP={laptop:[1366,768],tablet:[1024,768],phone:[390,844],'low phone':[390,664]};
/* c = a move, t = terms to tap, d = the drag, k = typed, b = cards, f = the line with the mistake; ! marks a wrong try */
const PLAY=[
 [0,['c!− 2','c!− 3x','c− x','t!l1','t r0 r2','k!2','k2x'],'3x + 2 = x + 8 | 3x + 2 − x = x + 8 − x | 2x + 2 = 8','Ta bort x från båda sidor'],
 [1,['c!+ 2','c!/ 2','c− 2','t l1 l2','k!10','k6','c!· 2','c/ 2','k3','k!9','k11'],'2x + 2 = 8 | 2x + 2 − 2 = 8 − 2 | 2x = 6 | 2x/2 = 6/2 | x = 3','Kontroll: sätt in x = 3'],
 [3,['d','c!− 4','c+ 4','k3x','k15','k5'],'5x − 4 = 2x + 11 | 5x − 2x = 11 + 4 | 3x = 15 | x = 5','Flytta en term till andra sidan'],
 [4,['f!0','f!3','f1','c!− 7','c+ 5','k12','k3'],'6x − 5 = 2x + 7 | 6x − 2x = 7 + 5 | 4x = 12 | x = 3','byter sida och blir + 5'],
 [5,['b!60x 15x 25x','b60','c!− 60','c− 15x','k10x','k6','k150'],'60 + 15x = 25x | 60 = 25x − 15x | 60 = 10x | 6 = x','Samma pris betyder A = B'],
 [6,['c!− 4x','c− x','c+ 3','c/ 3','k4'],'4x − 3 = x + 9 | 3x − 3 = 9 | 3x = 12 | x = 4','Dela båda sidor med 3']];
/* the same equation, other good ways */
const WAYS=[[['c+ 3','c− x','c/ 3','k4'],'4x − 3 = x + 9 | 4x = x + 12 | 3x = 12 | x = 4'],[['c− x','c/ 3','c+ 1','k4'],'4x − 3 = x + 9 | 3x − 3 = 9 | x − 1 = 3 | x = 4'],[['c− 9','c− x','c+ 12','c/ 3','k4'],'4x − 3 = x + 9 | 4x − 12 = x | 3x − 12 = 0 | 3x = 12 | x = 4']];
const KIND={c:'choose',t:'tap',d:'drag',k:'type',b:'build',f:'find'};
const errs=[];
const open=async(b,vp)=>{const p=await b.newPage({viewport:{width:vp[0],height:vp[1]},reducedMotion:'reduce'});p.on('pageerror',e=>errs.push(e.message));
 await p.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());await p.route(/jsdelivr/,r=>r.abort());
 await p.goto('file://'+process.cwd()+'/build/test.html');await p.waitForTimeout(500);
 await p.fill('#nm','Test');await p.click('#gr button[data-g="7"]');await p.click('#go');await p.waitForTimeout(250);if(await p.$('#pskip'))await p.click('#pskip');return p};
/* what is wrong with the picture right now */
const look=p=>p.evaluate(()=>{const e=document.querySelector('.wr'),sb=e.getBoundingClientRect(),R=t=>t.getBoundingClientRect(),bad=[];
 const all=[...e.querySelectorAll('svg text')].filter(t=>t.textContent&&R(t).width);
 all.forEach(t=>{const r=R(t);if(r.left<sb.left-1||r.right>sb.right+1||r.bottom>sb.bottom+1||r.top<sb.top-10)bad.push('outside: '+t.textContent)});
 e.querySelectorAll('.wrslot rect,.wrhit').forEach(t=>{const r=R(t);if(r.left<sb.left-2||r.right>sb.right+2)bad.push('box outside')});
 const hit=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>3&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>Math.min(a.height,b.height)*.45;
 e.querySelectorAll('.wrw').forEach(w=>all.forEach(t=>{if(!w.contains(t)&&hit(R(w),R(t)))bad.push('['+w.textContent.slice(0,24)+' / '+t.textContent.slice(0,16)+']')}));
 const s=document.querySelector('#say');if(s.scrollHeight>s.clientHeight+3)bad.push('Olle is cut: '+s.textContent.slice(0,30));
 const f=document.querySelector('.lfoot').getBoundingClientRect(),h=document.querySelector('.lhead').getBoundingClientRect(),t=document.querySelector('.teacher').getBoundingClientRect();
 if(f.bottom>innerHeight+1)bad.push('the buttons are below the screen');if(t.bottom>f.top+1||sb.bottom>t.top+1||h.bottom>sb.top+1)bad.push('parts lie on top of each other');
 if(document.elementFromPoint(h.left+20,h.top+20)!==document.querySelector('#back'))bad.push('the close button is covered');
 document.querySelectorAll('#ask button').forEach(b=>{const r=R(b);if(r.right>innerWidth+1||r.bottom>innerHeight+1||r.height<36)bad.push('button '+b.textContent)});
 return{bad,top:Math.round(sb.top),h:Math.round(sb.height)}});
async function play(p,k,steps,probe){const bad=[],sizes=new Set;let locked=true;
 await p.evaluate(k=>lesson('eq7',k),k);
 for(const a of steps){const no=a[1]==='!',v=a.slice(no?2:1).trim();
  try{await p.waitForSelector(`.wr[data-ask="${KIND[a[0]]}"]`,{timeout:6000})}catch(e){bad.push(`stuck before ${a} (${await p.evaluate(()=>document.querySelector('.wr').dataset.ask)})`);break}
  const chk=async()=>{if(!probe)return;const r=await look(p);bad.push(...r.bad.map(x=>a+': '+x));sizes.add(r.top+'/'+r.h)};
  if(await p.evaluate(()=>!document.querySelector('#next').disabled))locked=false;await chk();
  const say0=await p.textContent('#say');
  if(a[0]==='c'){await p.click(`#ask .askc:text-is("${v}")`);if(no){await p.waitForTimeout(60);await chk();const r=await p.$('#ask .askb');if(r){if(!(await p.$('.wrtry')))bad.push(a+': no trial line');await r.click()}}}
  else if(a[0]==='t')for(const q of v.split(' '))await p.click(`.wrhit[data-k="${q}"]`);
  else if(a[0]==='d'){const bb=await(await p.$('.wrhit.grab')).boundingBox(),x=bb.x+bb.width/2,y=bb.y+bb.height/2,eq=await p.evaluate(()=>{const s=document.querySelector('.wrs'),v=s.viewBox.baseVal,m=s.getScreenCTM();return m.e+m.a*(v.width>=1000?282:v.width*.473)});
   /* let go too early: it goes back */await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+20,y+20,{steps:3});await p.mouse.up();if(await p.evaluate(()=>document.querySelector('.wr').dataset.ask)!=='drag')bad.push('a short drag counts');
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(eq-40,y+40,{steps:6});await p.mouse.up()}
  else if(a[0]==='k'){for(const c of v)await p.click(`#ask .askk[data-k="${c}"]`);await p.click('#ask .askk[data-k="✓"]')}
  else if(a[0]==='b'){for(const c of v.split(' '))await p.click(`#ask .askc:text-is("${c}")`);if(no)await p.waitForTimeout(80)}
  else if(a[0]==='f')await(await p.$$('.wrhit'))[+v].click();
  if(no&&a[0]!=='c'){await p.waitForTimeout(40);await chk();if(await p.textContent('#say')===say0)bad.push(a+': no help after a wrong try')}}
 try{await p.waitForSelector('.wr[data-end="1"]',{timeout:6000})}catch(e){bad.push('never ends')}
 if(probe){const r=await look(p);bad.push(...r.bad.map(x=>'end: '+x));sizes.add(r.top+'/'+r.h)}
 return{bad,locked,sizes:[...sizes],...await p.evaluate(()=>({lines:document.querySelector('.wr').dataset.lines,words:[...document.querySelectorAll('.wrw')].map(w=>w.textContent).join(' '),next:!document.querySelector('#next').disabled}))}}
(async()=>{const b=await chromium.launch();
 await Promise.all(Object.entries(VP).map(async([name,vp])=>{const p=await open(b,vp);
  for(const [k,steps,want,word] of PLAY){const r=await play(p,k,steps,true);
   ok(r.lines===want&&r.words.includes(word)&&!r.bad.length&&r.sizes.length===1,`${name}, board ${k+1}: solved by the pupil, explained in words, the board keeps its place ${r.lines===want?'':r.lines} ${[...new Set(r.bad)].join('; ')} ${r.sizes.length>1?r.sizes.join(' '):''}`);
   ok(r.locked&&r.next,`${name}, board ${k+1}: "Nästa" opens only when the board is solved`)}
  await p.close()}));
 const p=await open(b,VP.laptop);
 for(const [steps,want] of WAYS){const r=await play(p,6,steps,true);ok(r.lines===want&&!r.bad.length,`another good way is taken: ${steps.slice(0,-1).map(s=>s.slice(1)).join(', ')} ${r.lines===want?'':r.lines} ${r.bad.join('; ')}`)}
 /* back to a board that is done: open. The recap counts the turns */
 await play(p,5,PLAY[4][1]);await p.click('#next');await p.waitForSelector('.wr[data-ask="choose"]');await p.click('#prev');await p.waitForTimeout(200);
 ok(await p.evaluate(()=>!document.querySelector('#next').disabled),'a board that is done stays open when the pupil goes back');
 await p.evaluate(()=>{const n=document.querySelector('.lfoot');n.classList.remove('asking')});await p.click('#next');
 for(const a of ['+ 3','− x','/ 3']){await p.waitForSelector('.wr[data-ask="choose"]');await p.click(`#ask .askc:text-is("${a}")`)}
 await p.waitForSelector('.wr[data-ask="type"]');
 /* the keyboard works too */
 await p.keyboard.press('4');await p.keyboard.press('Enter');await p.waitForSelector('.wr[data-end="1"]');ok(await p.evaluate(()=>!document.querySelector('#next').disabled),'typed on the keyboard');
 await p.click('#next');await p.waitForSelector('.irecap');ok(/Du löste \d+ av \d+ steg rätt på första försöket/.test(await p.textContent('.irecap')),'the recap says how many steps were right at the first try');
 /* two wrong answers: there is a way on */
 await p.evaluate(()=>lesson('eq7',0));await p.waitForSelector('.wr[data-ask="choose"]');await p.click('#ask .askc:text-is("− x")');await p.waitForSelector('.wr[data-ask="tap"]');await p.click('.wrhit[data-k="r0"]');await p.click('.wrhit[data-k="r2"]');await p.waitForSelector('.wr[data-ask="type"]');
 for(let i=0;i<2;i++){await p.keyboard.press('5');await p.keyboard.press('Enter')}
 ok(!!(await p.$('.asks1')),'after two wrong answers the answer can be shown');
 /* a turned phone keeps the turns already taken */
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(500);ok(await p.evaluate(()=>document.querySelector('.wr').dataset.ask)==='type'&&(await p.$$('.wrw')).length===2,'a turned screen draws the board again and keeps what is done');
 await p.waitForSelector('.wr[data-ask="type"]');await p.keyboard.press('2');await p.keyboard.press('x');await p.keyboard.press('Enter');await p.waitForSelector('.wr[data-end="1"]');ok(true,'and the pupil goes on from there');
 /* the other two languages have every text */
 await p.setViewportSize({width:1366,height:768});
 ok(await p.evaluate(()=>LESSONS.find(l=>l.id==='eq7').steps.every(s=>s.say&&s.say.sv&&s.say.en&&s.say.ar)),'every step has its texts');
 ok(errs.length===0,'no page errors '+errs.join(' | '));await b.close()})();
