// The live walk on a climbing island (app/src/avatar/journey.ts, footing.ts, walker.ts, the road from app/src/ui/horisont/isle/plan.ts): the figure that the pupil designed looks where it goes, on every way of
// island 7 and in both directions, never jumps, never slides on its feet, steps up on the raised stations and beside them, and stands in the end exactly as in the still picture. Runs on build/ and the code in app/src.
const {chromium}=require(process.env.PW);const http=require('http'),fs=require('fs'),path=require('path');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};const root=path.join(process.cwd(),'build');
const code=`import {unpack,need} from '../app/src/avatar/figure';import {START,clean} from '../app/src/avatar/look';import {ABOVE,journey} from '../app/src/avatar/journey';import {footing} from '../app/src/avatar/footing';import {ready,paint,shootHigh} from '../app/src/avatar/walker';import {ACROSS,COLS,shots} from '../app/src/avatar/trip';import {plan,between} from '../app/src/ui/horisont/isle/plan';import {Vector3} from 'three';
/* island 7: as many stations in each chapter as it has. The numbers of Isle.tsx: px for a unit, the height of the figure in units, how high a station is and how far from its middle to its edge (m) */
const N=[[6,4,5,3,3],[13],[6,6,9,7]],isle=N.map((c,i)=>({id:'t'+i,ground:['grass','grass2','grass3'][i],chaps:c.map((n,j)=>({id:'c'+i+j,title:'x',marks:[],small:[],stops:Array.from({length:n},(_,k)=>'s'+i+j+'-'+k)}))}));
const plans=[false,true].map(phone=>plan(isle,['g1','g2'],phone));
export const keys=plans[0].spots.map(s=>s.key);
const roadOf=(phone:boolean,a:string,b:string)=>{const p=plans[+phone],u=phone?34.5:57,metre=(phone?1.8:1.95)*u/2.06,px=(q:any)=>({x:q.x*u,y:(p.top-q.u)*u}),{road,spots}=between(p,a,b);return {metre,high:.28*u/metre,road:road.map(q=>({...px(q),up:q.up*u})),stops:spots.map(s=>({...px(s),wide:.8*u/metre}))}};
const wrap=(d:number)=>d-360*Math.round(d/360),FLAT=Math.sin(ABOVE*Math.PI/180);
/* one way, 60 pictures a second: how it begins and ends, which way it is turned, how far it moves and turns from one picture to the next */
export function way(phone:boolean,a:string,b:string,size=.93,stride=1){
  const o=roadOf(phone,a,b),j=journey({...o,size,stride}),n=Math.ceil(j.secs*60),r=o.road,z=r[r.length-1],A=j.at(0),Z=j.at(j.secs),out={a,b,secs:j.secs,ends:Math.max(Math.hypot(A.x-r[0].x,A.y-r[0].y),Math.hypot(Z.x-z.x,Z.y-z.y)),stands:Math.max(Math.abs(wrap(A.yaw-16)),Math.abs(wrap(Z.yaw-16)),A.w,Z.w),back:0,fast:0,turn:0,shake:0,moving:0,aside:0,behind:0,wrong:0,sides:0,nan:0};
  let was=A,v0=0;for(let i=1;i<=n;i++){const q=j.at(Math.min(j.secs,i/60)),v=Math.hypot(q.on[0]-was.on[0],q.on[1]-was.on[1])*60,off=Math.abs(wrap(q.yaw-q.to)),dx=q.x-was.x,l=Math.hypot(dx,q.y-was.y);for(const x of [q.x,q.y,q.yaw,q.head,q.nod,q.lean,q.t,q.w,q.k,q.high])if(!Number.isFinite(x))out.nan++;
    out.back=Math.max(out.back,was.d-q.d);out.fast=Math.max(out.fast,v);out.turn=Math.max(out.turn,Math.abs(q.yaw-was.yaw));if(i<n)out.shake=Math.max(out.shake,Math.abs(v-v0));v0=v;
    if(v>.5&&i/60<j.secs-1.1){out.moving++;if(off>45)out.aside++}if(off>90&&v>.7)out.behind++;
    const yaw=wrap(q.yaw);if(l>.3){out.sides++;if(Math.abs(dx)>.5*l&&dx*yaw<0&&Math.abs(yaw)>20&&Math.abs(yaw)<160)out.wrong++}was=q}
  return out}
let d:any;const get=async(f:string)=>{const r=await fetch('/body/avatar/'+f+'.bin');if(!r.ok)throw new Error(f+' '+r.status);return r.arrayBuffer()};
/* one figure on some ways, 60 pictures a second. low = how far a sole goes under the ground (m); slip = how far a foot that is down slides while the figure is under way, turns = the same while the body turns at the beginning and at the end; edge = how many times a foot stands on the edge of a station; air = how long both soles are off the ground at a time (s);
   up = how high it stands at both ends; take = how much of the picture changes when the still one takes over, there and back (parts of the figure) */
export async function feet(p:any,legs:[boolean,string,string][]){
  d||=await unpack(await get('index'),get);const l=clean({...START,...p}),m=await ready(d,l),{size,stride}=m.f.gait,S=Math.sin(38*Math.PI/180),v=new Vector3(),out={p,size,stride,low:0,slip:0,turns:0,edge:0,air:0,top:0,up:[] as number[],take:[] as number[],nan:0,at:{} as any},most=(k:'low'|'slip'|'turns'|'air',x:number,at:string)=>{if(x>out[k]){out[k]=x;out.at[k]=at}};
  const row=new Image();row.src=await shootHigh(d,l,shots(ACROSS).slice(0,1));await row.decode();const render=m.st.r.render.bind(m.st.r);
  for(const [phone,a,b] of legs){
    const o=roadOf(phone,a,b),j=journey({...o,size,stride}),on=footing(m.f,j),n=Math.ceil(j.secs*60),tr:Record<string,any[]>={L:[],R:[]};out.top=j.top;m.st.r.setPixelRatio(2);m.st.r.setSize(Math.round(2.3*o.metre),Math.round(2.7*o.metre),false);
    m.st.r.render=(()=>{}) as any;for(let i=0;i<=n;i++){const t=Math.min(j.secs,i/60),now=j.at(t),g=on(t,now.yaw);paint(m,now,o.metre,g);m.f.root.updateMatrixWorld(true);if(!i||i===n)out.up.push(g.base+g.below.body-0);
      for(const q of ['L','R'] as const){const M=m.f.bones['foot'+q].matrixWorld,heel=v.set(0,-.10,-.064).applyMatrix4(M).clone(),ball=v.set(0,-.10,.10).applyMatrix4(M).clone(),h=Math.min(heel.y,ball.y)-g.below[q],toe=v.set(0,-.09,.18).applyMatrix4(M).y-g.below[q];if(!Number.isFinite(h))out.nan++;
        most('low',-h,a+' '+b+' '+t.toFixed(2)+' s');tr[q].push({t,h,off:Math.min(h,toe),x:now.on[0]+ball.x,z:now.on[1]+ball.z,ball:ball.y-g.below[q],way:now.w>.99&&t>.75&&t<j.secs-1.1,along:now.d+ball.x*Math.sin(now.to*Math.PI/180)+ball.z*Math.cos(now.to*Math.PI/180)})}}
    let up=0;for(let i=0;i<=n;i++){up=Math.min(tr.L[i].off,tr.R[i].off)>.03*size?up+1/60:0;most('air',up,a+' '+b+' '+(i/60).toFixed(2)+' s')}
    for(const q of ['L','R']){let c:any[]=[];const flush=()=>{if(c.length>4){const k=c.slice(2,-2),far=Math.max(...k.map(p=>p.x))-Math.min(...k.map(p=>p.x))+Math.max(...k.map(p=>p.z))-Math.min(...k.map(p=>p.z)),e=k[k.length>>1];most(k.every(p=>p.way)?'slip':'turns',far,a+' '+b+' '+e.t.toFixed(2)+' s '+q);if(e.way&&j.tops.some(([s,z])=>Math.abs(e.along-s)<.045*size||(e.along-z>.01&&e.along-z<.12*size)))out.edge++}c=[]};for(const p of tr[q])if(p.h<.012*size)c.push(p);else flush();flush()}
    m.st.r.render=render;
    /* the first and the last moment beside the picture that stands there before and after */
    for(const t of [0,j.secs]){const now=j.at(t),g=on(t,now.yaw);paint(m,now,o.metre,g);const K=160,draw=(f:(c:CanvasRenderingContext2D)=>void)=>{const c=document.createElement('canvas');c.width=1.39*K;c.height=2.22*K;const x=c.getContext('2d',{willReadFrequently:true})!;x.imageSmoothingQuality='high';f(x);return x.getImageData(0,0,c.width,c.height).data};
      const lift=0,A=draw(x=>x.drawImage(m.el,(1.39-2.3)/2*K,(2.22-.20-(2.7-.55)-lift)*K,2.3*K,2.7*K)),B=draw(x=>x.drawImage(row,0,0,162,259,0,0,1.39*K,2.22*K));let un=0,all=0;for(let i=0;i<A.length;i+=4){const full=B[i+3]>128;if(full)all++;if(Math.max(...[0,1,2].map(k=>Math.abs(A[i+k]*A[i+3]-B[i+k]*B[i+3])/255),Math.abs(A[i+3]-B[i+3]))>64)un++}out.take.push(un/all)}
  }
  return out}
`;
(async()=>{const {build}=await import('vite');fs.writeFileSync('build/t52.ts',code);
const r=await build({root:process.cwd(),configFile:false,logLevel:'error',build:{write:false,minify:false,target:'es2022',lib:{entry:path.resolve('build/t52.ts'),formats:['iife'],name:'P'}}});fs.unlinkSync('build/t52.ts');
const js=(Array.isArray(r)?r[0]:r).output[0].code,type={'.html':'text/html','.webp':'image/webp','.js':'text/javascript'},srv=http.createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(q.url==='/empty'){s.writeHead(200,{'content-type':'text/html'});s.end('<body></body>');return}
  if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);s.end();return}s.writeHead(200,{'content-type':type[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(s)});
await new Promise(q=>srv.listen(0,'127.0.0.1',q));const at=`http://127.0.0.1:${srv.address().port}/`,b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']}),errs=[];
const p=await b.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(at+'empty');await p.addScriptTag({content:js});
/* the ways: from every station to the next one and back, on a computer and a phone, and some long ones */
const say=l=>l.slice(0,3).map(q=>`${q.a} ${q.b}`).join('; ');
for(const phone of [false,true]){const W=await p.evaluate(([phone])=>{const K=P.keys,o=[];K.slice(1).forEach((k,i)=>{o.push(P.way(phone,K[i],k),P.way(phone,k,K[i]))});for(const [a,b] of [[0,5],[5,0],[6,12],[25,19],[40,46]])o.push(P.way(phone,K[a],K[b]));for(const i of [0,2,20])o.push(P.way(phone,K[i],K[i+1],.93,.45));return o},[phone]),n=phone?'phone':'computer',big=k=>Math.max(...W.map(q=>q[k])),sum=k=>W.reduce((a,q)=>a+q[k],0);
  ok(!sum('nan')&&W.length===134,`${n}: ${W.length} ways of island 7`);
  let x=W.filter(q=>q.ends>.02||q.stands>.01);ok(!x.length,`${n}: each begins and ends standing in the middle of its stations ${say(x)}`);
  ok(!sum('aside')&&!sum('behind'),`${n}: the figure faces the way it goes until it turns to the pupil with its last step (more than 45 degrees from it on ${sum('aside')} of ${sum('moving')} pictures), and never goes with its back first`);
  ok(sum('wrong')/sum('sides')<.025,`${n}: on the screen it never looks to the left while it goes to the right (${sum('wrong')} of ${sum('sides')} pictures, all in a turn)`);
  x=W.filter(q=>q.back>1e-9||q.fast>5||q.turn>11||q.shake>1.4);ok(!x.length,`${n}: no jump from one picture to the next (at most ${(big('fast')/.6).toFixed(1)} cm in a sixtieth of a second and ${big('turn').toFixed(1)} degrees) ${say(x)}`);
  x=W.slice(0,126);ok(Math.max(...x.map(q=>q.secs))<15,`${n}: from one station to the next it takes ${Math.min(...x.map(q=>q.secs)).toFixed(1)} s, and up a ramp ${Math.max(...x.map(q=>q.secs)).toFixed(1)} s`)}
/* the feet */
const K=await p.evaluate(()=>P.keys),legs=[[false,K[0],K[1]],[false,K[1],K[0]],[false,K[2],K[3]],[true,K[20],K[21]],[false,K[6],K[9]],[true,K[36],K[32]]],cm=v=>(v*100).toFixed(1)+' cm',looks=[[{},legs],[{kind:'girl',hair:'long',bottom:'maxi'},legs.slice(0,3)],[{kind:'girl',body:7,h:2,bottom:'skirt',shoes:'high'},legs.slice(1,4)],[{body:4,h:0,bottom:'shorts'},legs.slice(0,2)]],F=[];
for(const [l,g] of looks)F.push(await p.evaluate(([l,g])=>P.feet(l,g),[l,g]));if(process.env.SAY)for(const q of F)console.log(JSON.stringify(q));const name=q=>JSON.stringify(q.p).replace(/["{}]/g,'')||'the start figure',big=k=>Math.max(...F.map(q=>q[k])),bad=(t,k)=>F.filter(t).map(q=>`${name(q)}: ${q.at[k]||''}`).join('; ');
ok(!F.some(q=>q.nan)&&big('low')<.02,`no foot goes under the ground (at most ${cm(big('low'))}) `+bad(q=>q.low>=.02,'low'));
ok(big('slip')<.03,`a foot that is down stays where it is (it slides at most ${cm(big('slip'))}) `+bad(q=>q.slip>=.03,'slip'));
ok(big('turns')<.25,`also while the body turns, before the first step and after the last one, a foot goes no farther than ${cm(big('turns'))} `+bad(q=>q.turns>=.25,'turns'));
ok(big('air')<.2,`it runs on the ground and never through the air: both feet are off it for at most ${big('air').toFixed(2)} s `+bad(q=>q.air>=.2,'air'));
ok(!big('edge'),'no foot stands on the edge of a station '+F.filter(q=>q.edge).map(name));
ok(F.every(q=>q.up.every(u=>u>.24&&u<.29)),'it stands on top of its station at the beginning and at the end');
ok(F.every(q=>q.take.every(u=>u<.05)),`the still picture takes over without a trace (${(100*Math.max(...F.flatMap(q=>q.take))).toFixed(1)} % of the picture is unlike)`);
/* in the page: a pupil of grade 7 with a figure of their own finishes lessons */
const c=await b.newContext({viewport:{width:1366,height:768},reducedMotion:'no-preference'}),open=async more=>{const q=await c.newPage();q.on('pageerror',e=>errs.push(e.message));await q.route(/fonts\.(googleapis|gstatic)|jsdelivr/,r=>r.abort());await q.goto(at+'test.html'+more);await q.waitForTimeout(400);return q};
let q=await open('');await q.fill('#nm','Lukas').catch(async()=>{await q.click('text=Prova utan konto');await q.fill('#nm','Lukas')});await q.click('#gr button[data-g="7"]');await q.click('#go');await q.waitForTimeout(300);
await q.evaluate(()=>{S.hz=Object.assign({},S.hz,{fig:{},avatar:'fig3d'});S.hzLesView={view:'in',at:'int7'};S.badges={first:'2026-12-01'};save()});await q.reload();await q.waitForTimeout(300);
await q.click('.hznav button[data-v="lessons"]');await q.waitForSelector('.isl.in .ifig.above .kmoves',{state:'attached',timeout:120000});
/* what is seen from one picture to the next while it goes: where the moving figure stands (from the middle of the two stations), if the still one is away, how far the page goes along */
const goes=(q,a,b)=>q.evaluate(([a,b])=>new Promise(done=>{
  S.lessons[a]={stars:3};S.hzLast=a;save();map();const o={live:0,both:0,off:[],moved:0,gone:false,y:0},t0=performance.now(),mid=k=>{const r=document.querySelector(`.ist[data-l="${k}"] .ipl`).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]};let A=null,y0=scrollY,last=null,ended=0;
  const look=()=>{const e=document.querySelector('.figwalk'),f=document.querySelector('.isl.in .ifig');if(e){const r=e.getBoundingClientRect(),x=[r.left+r.width/2,r.bottom-r.height*.55/2.7];if(!o.live++){const m=mid(a);o.off.push(Math.hypot(x[0]-m[0],x[1]-m[1]));A=x}if(getComputedStyle(f).visibility!=='hidden')o.both++;const m=mid(b);last=Math.hypot(x[0]-m[0],x[1]-m[1]);o.moved=Math.max(o.moved,Math.abs(x[0]-A[0]))}
    else if(o.live||performance.now()-t0>25000){if(!ended){ended=performance.now();if(last!==null)o.off.push(last)}if(performance.now()-ended>900){const r=f.getBoundingClientRect(),m=mid(b);o.gone=getComputedStyle(f).visibility==='visible'&&getComputedStyle(f).opacity==='1';o.at=S.hzLesView.at;o.y=scrollY-y0;o.still=Math.abs(r.left+r.width/2-m[0]);return done(o)}}
    requestAnimationFrame(look)};look()}),[a,b]);
await goes(q,'int7','pow7');/* the first time everything is fetched and made ready, which can take longer here than a pupil has to wait */
let g=await goes(q,'pow7','sci7');if(!g.live)g=await goes(q,'sci7','round7');if(process.env.SAY)console.log(JSON.stringify(g));
ok(g.live>5&&g.moved>80&&g.off.length===2&&g.off.every(d=>d<12),`in the page the figure goes from the middle of its station to the middle of the next one (${g.live} pictures here, ${g.off.map(d=>d.toFixed(1)).join(' and ')} px from the middle)`);
ok(g.both<4&&g.gone&&g.still<8,'one figure at a time: the still one is away while the other goes, and stands at the next station afterwards');
await q.close();q=await open('?no3d');await q.click('.hznav button[data-v="lessons"]');await q.waitForSelector('.isl.in .ifig.above .kmoves',{state:'attached',timeout:20000});const now=await q.evaluate(()=>S.hzLesView.at);g=await q.evaluate(()=>[...document.querySelectorAll('.ist')].map(e=>e.dataset.l));const next=g[g.indexOf(now)+1];
await q.evaluate(a=>{S.lessons[a]={stars:3};S.hzLast=a;save();map()},now);await q.waitForTimeout(1600);
ok(await q.evaluate(k=>{const f=document.querySelector('.isl.in .ifig'),r=f.getBoundingClientRect(),m=document.querySelector(`.ist[data-l="${k}"] .ipl`).getBoundingClientRect();return !document.querySelector('.figwalk')&&S.hzLesView.at===k&&getComputedStyle(f).opacity==='1'&&Math.abs(r.left+r.width/2-m.left-m.width/2)<8},next),`without 3D it is at the next station all the same (${next})`);
ok(!errs.length,'no errors '+errs.join(' | '));
await b.close();srv.close()})();
