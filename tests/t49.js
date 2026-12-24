// Girl or boy in grades 7-9 (David 2026-12-24: a girl stood on both cards of the question): the pupil's figure as the other kind, and back
// again with everything as it was. HIS, HERS, asKind and turn in app/src/avatar/look.ts, without a browser: node tests/t49.js
const path=require('path');const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{const {build}=await import('vite');
const r=await build({root:process.cwd(),configFile:false,logLevel:'error',build:{write:false,minify:false,target:'es2022',lib:{entry:path.resolve('app/src/avatar/look.ts'),formats:['iife'],name:'P'}}});
const L=new Function((Array.isArray(r)?r[0]:r).output[0].code+';return P')(),{HIS,HERS,suits,seems,asKind,turn,clean,START,READY}=L,other={girl:'boy',boy:'girl'};
/* every value a part can have, also the trousers that are held back for now: a figure saved in them keeps them on */
const ids=l=>l.map(o=>o.id),nums=l=>l.map((_,i)=>i),VALUES={hair:ids(L.HAIRS).filter(h=>h!=='hijab'),cover:ids(L.COVERS),brow:nums(L.BROWS),beard:nums(L.BEARDS),glass:ids(L.GLASSES),glassC:[...L.FRAME_COLOURS,...L.WIRE_COLOURS].map(c=>c[0]),rings:ids(L.RINGS),
  top:ids(L.TOPS),bottom:[...ids(L.BOTTOMS),...L.WAITING.filter(w=>w.startsWith('bot-')).map(w=>w.slice(4))],dress:ids(L.DRESSES),bag:ids(L.BAGS),lashK:nums(L.LASHES),gloss:[false,true],rouge:nums(L.ROUGES),contour:nums(L.CONTOURS),shadow:nums(L.SHADOWS),stick:nums(L.STICKS),shoes:ids(L.SHOES)};
const bad=[];for(const [kind,t] of [['boy',HIS],['girl',HERS]])for(const [f,m] of Object.entries(t))for(const [a,b] of Object.entries(m)){if(!(VALUES[f]||[]).some(v=>String(v)===a))bad.push(`${f} ${a} is not a choice`);if(!VALUES[f].includes(b)&&b!=='')bad.push(`${f} ${b} is not a choice`);if(!suits(f,b,kind))bad.push(`${f} ${b} does not suit a ${kind}`)}
ok(!bad.length,'every piece in the tables exists, and what takes its place suits '+bad.slice(0,4).join('; '));
/* the same figure with one thing changed, for a girl's and a boy's figure and every choice there is */
const diff=(a,b)=>Object.keys(a).filter(k=>a[k]!==b[k]),MAY=new Set([...Object.keys(HIS),...Object.keys(HERS),'kind','lash','botC']),looks=[READY[0],READY[1],{...START}].flatMap(b=>[b,...Object.entries(VALUES).flatMap(([f,l])=>l.map(v=>clean({...b,[f]:v})))]);
const wrong=[],moved=new Set();for(const l of looks)for(const k of ['girl','boy']){const n=asKind(l,k),say=()=>JSON.stringify(Object.fromEntries(diff(START,l).map(f=>[f,l[f]])));if(seems(n)!==k||n.kind!==k)wrong.push(k+' '+say());if(seems(l)===k&&diff(l,n).some(f=>f!=='kind'))wrong.push('changed although it is a '+k+' '+say());if(diff(n,clean(n)).length)wrong.push('not a clean look '+say());diff(l,n).forEach(f=>MAY.has(f)||moved.add(f))}
ok(!wrong.length,`${looks.length} figures look like a girl and like a boy, and one that does already only gets the body `+wrong.slice(0,3).join('; '));ok(!moved.size,'face, skin, build, height and shoes stay '+[...moved].join());
for(const k of ['girl','boy']){const l=READY.map(x=>asKind(x,k));ok(l.every(x=>seems(x)===k)&&new Set(l.map(x=>JSON.stringify(x))).size===READY.length,`the ready figures are ${l.length} different ones for a ${k}`)}
/* there and back: chance looks with a number that always gives the same ones */
let seed=7;const rnd=n=>(seed=(seed*48271)%2147483647)%n,pick=l=>l[rnd(l.length)],chanceLook=()=>clean({...Object.fromEntries(Object.entries(VALUES).map(([f,l])=>[f,rnd(3)?START[f]:pick(l)])),skin:rnd(8),face:rnd(10),body:rnd(8),h:rnd(3),topC:pick(L.COLOURS)[0],botC:pick(L.DENIMS)[0]});
let lost=0,kept=0,unfit=0;for(let i=0;i<3000;i++){const l=chanceLook(),from=seems(l),to=other[from],[a,t]=turn(l,to,null),[b,u]=turn(a,from,t),[c]=turn(b,to,u);if(diff({...l,kind:from},b).length||diff(a,c).length)lost++;
  /* something picked by hand in between stays if it suits both, and otherwise the old one comes back */
  const f=pick(Object.keys(VALUES)),v=pick(VALUES[f]),[d]=turn(clean({...a,[f]:v}),from,t);if(v===a[f])continue;if(suits(f,v,from)?d[f]!==v:d[f]!==l[f])kept++;if(!suits(f,d[f],from)&&d[f]!==l[f])unfit++}
ok(!lost,'3000 chance figures come back exactly as they were, both ways '+(lost||''));ok(!kept&&!unfit,'what is picked in between stays if it suits, otherwise the pupil\'s old choice comes back '+(kept+unfit||''));
const dressed=(l,k)=>{const n=asKind(clean(l),k);return n.bottom+' '+n.botC},girl={hair:'long',lash:true};
ok(dressed({...girl,bottom:'leggings',botC:'moss'},'boy')==='jog moss'&&dressed({...girl,bottom:'flare',botC:'denimL'},'boy')==='straight denimL'&&dressed({...girl,bottom:'maxi',botC:'rose'},'boy')==='jeans denim'&&dressed({...girl,bottom:'maxi',botC:'black'},'boy')==='jeans black','trousers keep their colour, and a skirt becomes jeans in a colour jeans have');
ok(['leggings','palazzo','flare','flarepant','leopard'].every(b=>seems(clean({hair:'short',bottom:b}))==='boy')&&seems(clean({hair:'short',bottom:'pleat'}))==='girl','a figure with short hair is a boy in any trousers, and a girl in a skirt');
const own=clean({hair:'updo',brow:1,glass:'cat',glassC:'plum',topC:'white',bottom:'jog',botC:'navy'}),boy=asKind(own,'boy');ok(boy.hair==='quiff'&&boy.brow===3&&boy.glass==='square'&&boy.glassC==='ink'&&boy.topC==='white'&&boy.botC==='navy','the figure David tried: a boy with short hair, straight brows and other glasses in the same clothes');
})();
