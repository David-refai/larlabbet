// Nobody ever looks undressed (2026-12-24: the first girl's peach dress had the colour of her skin): the ready figures, 40 000 chance figures of girls and boys
// on every skin colour, and every colour somebody can pick by hand. app/src/avatar/apart.ts and chance.ts, without a browser: node tests/t55.js
const path=require('path');const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{const {build}=await import('vite');
const load=async f=>{const r=await build({root:process.cwd(),configFile:false,logLevel:'error',build:{write:false,minify:false,target:'es2022',lib:{entry:path.resolve('app/src/avatar/'+f),formats:['iife'],name:'P'}}});return new Function((Array.isArray(r)?r[0]:r).output[0].code+';return P')()};
const L=await load('look.ts'),{near,apart,distance}=await load('apart.ts'),{random}=await load('chance.ts'),{CLOTH,SKIN,READY,START,asKind,clean}=L;
/* the cloth that is seen: a dress covers the top and the bottom */
const worn=l=>[...(l.dress?[['dress',l.dressC]]:[[l.top,l.topC],[l.bottom,l.botC]]),...(l.cover?[['cover',l.coverC]]:[])],bad=l=>worn(l).filter(([,c])=>near(c,l.skin)).map(([p,c])=>`${p} ${c} on skin ${l.skin}`);
const wrong=[START,...READY,...['girl','boy'].flatMap(k=>READY.map(l=>asKind(l,k)))].flatMap(bad);ok(!wrong.length,`the ${READY.length} ready figures, as they are, as girls and as boys, wear nothing near the colour of their skin `+wrong.slice(0,3).join('; '));
const drawn=new Set(),off=[];for(const k of ['girl','boy',''])for(let i=0;i<40000/3;i++){const l=random(k);drawn.add(k+l.skin);off.push(...bad(l))}ok(!off.length&&drawn.size===3*SKIN.length,'and neither do 40 000 chance figures, girls, boys and either, on every skin colour '+[...new Set(off)].slice(0,3).join('; '));
/* what is picked by hand is dyed a little, and only then */
const names=Object.keys(CLOTH),moved=[],left=[];for(let s=0;s<SKIN.length;s++)for(const n of names){const c=CLOTH[n].c,w=apart(c,s);if(near(n,s)?distance(w,s)<10:w!==c)left.push(`${n} on skin ${s}: ${c} ${w}`);else if(w!==c)moved.push([n,s])}
ok(!left.length&&moved.length>10&&moved.length<names.length,`${names.length} colours on ${SKIN.length} skin colours: ${moved.length} would be taken for skin and are dyed until they are clear of it, the others stay as they are `+left.slice(0,3).join('; '));
ok(['blush'].every(c=>near(c,0)&&near(c,1))&&near('cocoa',7)&&near('cognac',5)&&near('camel',3)&&!['white','sand','oat','ecru','cream'].some(c=>SKIN.some((_,s)=>near(c,s))),'peach on fair skin and brown on brown skin count as near, but white, sand and cream never do');
ok(['#2b2d38','#55565f'].every(c=>SKIN.every((_,s)=>distance(c,s)>10)),'tights are clear of every skin colour');
})();
