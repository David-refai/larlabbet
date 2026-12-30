// The arms go round the body and what is worn, not through it (app/src/avatar/moves/clear.ts; David 2026-12-23: everything that is worn goes with the movement, and a movement flows): no hand in the belly or the hem in any
// movement, on a slim and a wide build and in a dress; the way round is as soft as the recording; the figure that stands is as before. And a head cloth stays on top of the jumper when an arm is lifted (moves/shoulders.ts).
// Uses the figure's files in app/public/body/avatar, or another one: FIG=/tmp/my.bin node tests/t56.js
const {chromium}=require(process.env.PW),fs=require('fs'),path=require('path');const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{const {build}=await import('vite'),{whole}=await import('../tools/avatar/whole.mjs');
const r=await build({root:process.cwd(),configFile:false,logLevel:'error',build:{write:false,minify:false,target:'es2022',lib:{entry:path.resolve('tools/avatar/around-view.ts'),formats:['iife'],name:'P'}}});
const bin=(process.env.FIG?fs.readFileSync(process.env.FIG):whole('app/public/body/avatar')).toString('base64'),b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage();p.on('pageerror',e=>ok(false,'no error in the page: '+e.message));
await p.setContent('<body></body>');await p.addScriptTag({content:(Array.isArray(r)?r[0]:r).output[0].code});
const LOOKS=[{kind:'boy',top:'hoodie'},{kind:'boy',top:'hoodie',body:7},{kind:'girl',top:'tee',body:4},{kind:'girl',dress:'tee'},{kind:'girl',top:'coat',bottom:'tiered',body:6}],who=x=>LOOKS[x.look].top||LOOKS[x.look].dress+' dress',mm=v=>Math.round(v*1000)+' mm';
const {rows,idle}=await p.evaluate(([b,l])=>P.run(b,l,12),[bin,LOOKS]),say=(l,f)=>l.length?': '+l.slice(0,6).map(x=>who(x)+' '+x.look+' '+x.mv+' '+f(x)).join(', '):'';
const wide=rows.find(x=>x.look===1&&x.mv==='ponder');ok(wide&&wide.was>.1,'the test sees a hand in the belly: '+mm(wide.was)+' on the wide build without clear.ts');
const deep=rows.filter(x=>x.deep>.008);ok(rows.length>=100&&!deep.length,'no hand inside the body or the clothes in '+rows.length/LOOKS.length+' movements on '+LOOKS.length+' figures'+say(deep,x=>mm(x.deep)));
const jerk=rows.filter(x=>x.jerk>x.jerkWas*1.4+5);ok(!jerk.length,'the way round is as soft as the recording'+say(jerk,x=>x.jerkWas.toFixed(0)+' -> '+x.jerk.toFixed(0)+' m/s2'));
const far=rows.filter(x=>x.look<1&&/^(wave|cheer|point|thumb|wow)/.test(x.mv)&&x.moved>.03);ok(!far.length,'an arm in the air is left as it is'+say(far,x=>mm(x.moved)));
ok(idle<1e-6,'the figure that stands is as before: '+mm(idle));
const cloth=await p.evaluate(b=>P.covered(b,['classic','hijab','drape','sport','wrap'].map(cover=>({kind:'girl',top:'hoodie',cover})),[['cheer',.9],['wave',1],['idea',2.9]]),bin),bad=cloth.filter(x=>x.through>x.on*.02);
ok(cloth.every(x=>x.on>300)&&!bad.length,'a head cloth stays on top of the jumper under a lifted arm'+(bad.length?': '+bad.map(x=>x.cover+' '+x.mv+' '+x.through+' of '+x.on).join(', '):''));
await b.close()})();
