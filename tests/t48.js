// The figure's pieces (body/avatar/, tools/avatar/pack.py): every choice fetches all it needs by itself, a piece nobody wears is not
// fetched, and a change of clothes with one that is already here happens at once. Runs on build/body and the code in app/src/avatar.
const {chromium}=require(process.env.PW);const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const dir=path.join(process.cwd(),'build/body/avatar'),kb=f=>fs.statSync(path.join(dir,f+'.bin')).size/1024;
const code=`import {unpack,need,Figure3} from '../app/src/avatar/figure';import * as L from '../app/src/avatar/look';
export const WAITING=L.WAITING;
const get=async f=>{(window as any).asked.push(f);const r=await fetch('/'+f+'.bin');if(!r.ok)throw new Error(f+' '+r.status);return r.arrayBuffer()};
/* one figure for each choice, with nothing fetched before */
export async function every(){const w=window as any;w.asked=[];const first=await get('index'),out:any[]=[];
  const looks:[string,any][]=[...['','girl','boy'].map(k=>['the first figure '+k,L.asKind(L.READY[L.firstFor(k)[0]],k)] as [string,any]),['start',{}],...(['TOPS','BOTTOMS','SHOES','DRESSES','BAGS','HAIRS','HATS','COVERS','GLASSES','RINGS'] as const).flatMap((k,i)=>(L[k] as any[]).filter(o=>o.id&&!(k==='HAIRS'&&o.id==='hijab')).map(o=>[o.id,{[['top','bottom','shoes','dress','bag','hair','hat','cover','glass','rings'][i]]:o.id}] as [string,any])),
    ['phones',{phones:'over'}],...L.BEARD_IDS.map((b,i)=>['beard '+b,{beard:i}] as [string,any]).slice(2),...L.HAIRS.filter(h=>h.id&&h.id!=='hijab').map(h=>[h.id+' under a cap',{hair:h.id,hat:'cap'}] as [string,any]),
    /* what only some faces have is fetched with them (pack.py, owners) */
    ...([['eye',L.EYES],['nose',L.NOSES],['lips',L.LIPS],['mouth',L.MOUTHS],['face',L.FACES],['chin',L.CHINS],['bone',L.BONES],['jaw',L.JAWS]] as [string,string[]][]).flatMap(([k,l])=>l.slice(1).map((_,i)=>[k+' '+(i+1),{[k]:i+1}] as [string,any])),['dimples',{dimple:true}]];
  for(const [n,p] of looks){w.asked=[];const d=await unpack(first,get),l={...L.START,...p};let e='';try{await need(d,l);const f=new Figure3(d);f.wear(l);const on=Object.keys((f as any).mesh),again=need(d,l);if(again)e='something is still missing';const f0=Object.keys(p)[0],v=p[f0];
      /* very short hair is only painted on the skin */
      const own=(x:string)=>x.endsWith('-'+(f0==='cover'&&L.COVER_PIECE[v]||v))||x.endsWith('-'+v+'-hat');if(typeof v==='string'&&!on.some(own)&&(f0!=='hair'||Object.keys(d.h.meshes).some(own)))e='not on: '+on.join();f.dispose()}catch(q){e=String((q as Error).message)}out.push([n,e,w.asked.length,w.asked.join()])}
  return out}`;
(async()=>{const {build}=await import('vite');fs.writeFileSync('build/t48.ts',code);
const r=await build({root:process.cwd(),configFile:false,logLevel:'error',build:{write:false,minify:false,target:'es2022',lib:{entry:path.resolve('build/t48.ts'),formats:['iife'],name:'P'}}});fs.unlinkSync('build/t48.ts');
const js=(Array.isArray(r)?r[0]:r).output[0].code,srv=http.createServer((q,s)=>{const f=path.join(dir,path.basename(q.url.split('?')[0]));if(q.url==='/'||!fs.existsSync(f)){s.writeHead(q.url==='/'?200:404,{'content-type':'text/html'});s.end('<body></body>');return}s.writeHead(200);fs.createReadStream(f).pipe(s)});
await new Promise(q=>srv.listen(0,'127.0.0.1',q));const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']}),p=await b.newPage();
await p.goto(`http://127.0.0.1:${srv.address().port}/`);await p.addScriptTag({content:js});
const all=await p.evaluate(()=>P.every()),bad=all.filter(q=>q[1]);ok(!bad.length,`every one of ${all.length} looks has all its pieces `+bad.map(q=>q[0]+': '+q[1]).slice(0,6).join('; '));
const files=fs.readdirSync(dir).filter(f=>/\.bin$/.test(f)).map(f=>f.replace('.bin','')),used=new Set(all.flatMap(q=>q[3].split(',')));used.add('index');for(const f of await p.evaluate(()=>P.WAITING))used.add(f); /* made, but not shown yet */ const never=files.filter(f=>!used.has(f));ok(!never.length,'every file belongs to a choice '+never.join());
/* the packs of the builds for claude.ai (tools/avatar/packs.mjs): no file lies in two of them, all are there, none waits for a yes, all pictures of the cards are in one, and nothing else comes along with the first figure */
const packs=JSON.parse(require('child_process').execFileSync('node',['tools/avatar/packs.mjs','build'],{encoding:'utf8',stdio:['ignore','pipe','ignore']})),lists=Object.values(packs),inside=lists.flat(),name=f=>path.basename(f,'.bin'),wait=await p.evaluate(()=>P.WAITING),sheets=fs.readdirSync(path.join(dir,'cards')).filter(f=>/-\d+\.webp$/.test(f)).map(f=>'body/avatar/cards/'+f);
const wrong=[...inside.filter((f,i)=>inside.indexOf(f)!==i||!fs.existsSync('build/'+f)||wait.includes(name(f))),...sheets.filter(f=>!inside.includes(f))];ok(!wrong.length&&lists.every(l=>l.length>1)&&Object.keys(packs).every(k=>/^(fig|cards)-/.test(k)),`${inside.length} of the ${files.length+sheets.length} files lie in ${lists.length} packs `+wrong.slice(0,6).join());
const firsts=all.slice(0,3).map(q=>q[3].split(',')),alone=new Set(firsts.flat()),mixed=lists.filter(l=>l.some(f=>name(f)==='index'||alone.has(name(f)))).flat().map(name).filter(f=>f!=='index'&&!alone.has(f));ok(!mixed.length,'nothing else comes along with the first figure '+mixed.join());
const most=firsts.map(l=>Math.round(l.reduce((a,f)=>a+kb(f),kb('index'))));ok(Math.max(...most)<1800,`the first figure is ${most.join(', a girl ').replace(/, a girl (\d+)$/,' and a boy $1')} KB, of ${Math.round(files.reduce((a,f)=>a+kb(f),0))} KB in ${files.length} files`);
await b.close();srv.close()})();
