// The pupil's own figure in 3D (David 2026-12-22): the design page from Min figur and Min profil, the saved look, the pictures of it
// in the bar and on the islands, and that it walks there. Olle stays the default. Served over http, because the meshes are fetched.
// SHOTS=<folder> also saves screenshots.
const {chromium}=require(process.env.PW);const http=require('http'),fs=require('fs'),path=require('path');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const root=path.join(process.cwd(),'build'),types={'.html':'text/html','.webp':'image/webp','.js':'text/javascript'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${srv.address().port}/test.html`;
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const shot=async(p,n)=>{if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,n+'.png')})};
const mk=async(w,h,g,o={})=>{const c=await b.newContext({viewport:{width:w,height:h},reducedMotion:o.motion?'no-preference':'reduce',deviceScaleFactor:process.env.SHOTS?2:1});const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.route(/fonts\.(googleapis|gstatic)|jsdelivr/,r=>r.abort());if(o.init)await p.addInitScript(o.init);
  await p.goto(url);await p.click('text=Prova utan konto');await p.fill('#nm','Elias');await p.click(`#gr button[data-g="${g}"]`);await p.click('#go');await p.waitForTimeout(400);if(g>3&&g<7)await p.evaluate(()=>{S.hzLesView={view:'list'};saveLocal()});return p}; // grades 4-6: the path, not the grade's own island (t51.js)
const look=p=>p.evaluate(()=>{const P=JSON.parse(localStorage.getItem('larlabbet-kids'));return P.kids[P.cur].hz||{}});
const ready=p=>p.waitForFunction(()=>document.querySelector('.avstage canvas')&&!document.querySelector('.avwait'),{timeout:60000});
/* the share of the canvas that the figure covers */
const drawn=p=>p.evaluate(()=>{const c=document.querySelector('.avstage canvas'),k=document.createElement('canvas');k.width=60;k.height=80;const g=k.getContext('2d');g.drawImage(c,0,0,60,80);const d=g.getImageData(0,0,60,80).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>128)n++;return n/4800});
const sum=p=>p.evaluate(()=>document.querySelector('.avstage canvas').toDataURL('image/webp',.5));
const seen=()=>{const a=document.querySelector('.avpanel').getBoundingClientRect();return [...document.querySelectorAll('.avpanel .avopt')].filter(e=>{const r=e.getBoundingClientRect();return r.bottom>a.top&&r.top<a.bottom})};
/* every card that can be seen has its picture. A ready-made one is a part of a sheet: what tells them apart is how the sheet lies in the card */
const cards=async p=>{await p.waitForFunction(`(${seen})().every(e=>{const i=e.querySelector('.avpic img');return i&&i.naturalWidth})`,undefined,{timeout:50000});return p.$$eval('.avpic img',e=>e.map(x=>x.src+x.style.left+x.style.top))};
/* the same, once the figure has come to rest: two looks after each other are alike */
const atRest=async p=>{let a=await sum(p);for(let i=0;i<20;i++){await p.waitForTimeout(250);const b=await sum(p);if(a===b)break;a=b}return a};

const kid=async()=>{const p=await mk(1366,768,5);
  await p.click('.knav button[data-v="lessons"]');ok(await p.isVisible('.kisle.now .kfig.full img[src*="owl-olle"]'),'Olle is the figure before one is made');
  await p.click('#hzkme');ok(await p.isVisible('#avopen')&&!(await p.$('.kfiglist [data-a="fig3d"]')),'Min figur offers "Skapa figur"');
  await p.click('#avopen');await ready(p);await p.waitForTimeout(500);ok(!(await p.$('.avask')),'no question girl or boy in grades 2-6');
  const share=await drawn(p);ok(share>.05&&share<.6,'the figure is drawn in 3D ('+share.toFixed(2)+')');
  ok((await p.$$eval('.avtabs button',e=>e.map(x=>x.textContent).join('|')))==='Förslag|Ansikte|Hår|Kropp|Kläder|Tillbehör|Selfie','seven tabs in Swedish');
  ok(new Set(await cards(p)).size===12,'twelve different figures to start from');
  const s0=await sum(p);await p.focus('.avstage canvas');for(let i=0;i<4;i++)await p.keyboard.press('ArrowRight');await p.waitForTimeout(400);ok(s0!==await sum(p),'the figure turns');
  await p.click('.avopt[data-o="ready6"]');ok(await p.getAttribute('.avopt[data-o="ready6"]','aria-pressed')==='true','a ready figure can be chosen');
  await p.click('[data-t="face"]');ok(!(await p.$('[data-p="beard"]')),'no beard in grades 2-6');await p.click('[data-p="mouth"]');await p.click('.avopt[data-o="mouth1"]');
  await p.click('[data-t="hair"]');await p.click('.avopt[data-o="curly"]');await p.click('[data-c="0"]');
  await p.click('[data-t="wear"]');await p.click('[data-p="top"]');await p.click('.avopt[data-o="stripe"]');await p.click('[data-c="red"]');
  await p.click('[data-p="bottom"]');await p.click('.avopt[data-o="shorts"]');await p.click('[data-c="navy"]');
  ok(!(await look(p)).fig,'nothing is saved before Spara');await shot(p,'design-dator');
  await p.click('#avdone');await p.waitForSelector('.avstudio',{state:'detached',timeout:60000});
  const l=await look(p);ok(l.avatar==='fig3d'&&l.fig.hair==='curly'&&l.fig.top==='stripe'&&l.fig.topC==='red'&&l.fig.bottom==='shorts'&&l.fig.botC==='navy'&&l.fig.mouth===1&&l.fig.skin===6&&!('kind' in l.fig),'the look is saved with the profile, without girl or boy');
  ok(await p.getAttribute('.kfiglist [data-a="fig3d"]','aria-pressed')==='true'&&await p.isVisible('#hzkme img[src^="data:image/webp"]'),'it is the chosen figure and stands in the bar');await shot(p,'min-figur');
  await p.click('.knav button[data-v="lessons"]');await p.waitForTimeout(400);
  ok(await p.isVisible('.kisle.now .kfig.person img[src^="data:image/webp"]'),'it stands on the current island');await shot(p,'oar-dator');
  await p.reload();await p.waitForTimeout(500);await p.click('.knav button[data-v="lessons"]');await p.waitForTimeout(400);
  ok(await p.isVisible('.kisle.now .kfig.person img[src^="data:image/webp"]'),'and after a reload');
  await p.click('#hzkme');await p.click('.kfiglist [data-a="owl-olle"]');await p.click('#hzkgoisl');await p.waitForTimeout(300);ok(await p.isVisible('.kisle.now .kfig img[src*="owl-olle"]'),'Olle can be chosen again');
  ok(!p.errs.length,'no page errors '+p.errs.join(';'))};

/* an old or broken look must not stop the page */
const old=async()=>{const p=await mk(1366,768,5);
  await p.evaluate(()=>{const P=JSON.parse(localStorage.getItem('larlabbet-kids'));P.kids[P.cur].hz={avatar:'owl-olle',fig:{hair:'x',skin:99,topC:'constructor'}};localStorage.setItem('larlabbet-kids',JSON.stringify(P));});await p.reload();await p.click('#hzkme');await p.click('#avopen');await ready(p);await p.waitForTimeout(400);
  ok(await drawn(p)>.05,'an unknown look falls back to the start look');await p.click('#avback');ok(await p.isVisible('.kfiglist'),'Avbryt goes back');
  ok(!p.errs.length,'no page errors (old look) '+p.errs.join(';'))};

const walk=async()=>{const p=await mk(1366,768,5,{motion:true});
  await p.click('#hzkme');await p.click('#avopen');await ready(p);await p.click('#avdone',{timeout:120000});/* the figure on the design page is alive here, and a busy machine draws it slowly */await p.waitForSelector('.avstudio',{state:'detached',timeout:60000});
  await p.click('.knav button[data-v="lessons"]');await p.waitForSelector('.kfig.hops .kmoves',{state:'attached',timeout:180000});ok(true,'the sheet of moving pictures is drawn in the background');
  /* the first three lessons are done and it stood on the first island: it walks right along the top row, then left on the lower one */
  await p.evaluate(()=>{const k=[...document.querySelectorAll('.kisle')].map(e=>e.dataset.k);const P=JSON.parse(localStorage.getItem('larlabbet-kids')),K=P.kids[P.cur];K.lessons={};k.slice(0,3).forEach(id=>K.lessons[id]={stars:3,seen:true});K.hzkFig={[k[0]]:k[0]};localStorage.setItem('larlabbet-kids',JSON.stringify(P))});await p.reload();await p.waitForTimeout(500);
  const trip=()=>p.evaluate(()=>new Promise(r=>{document.querySelector('.knav button[data-v="lessons"]').click();const t0=Date.now(),t=setInterval(()=>{const f=document.querySelector('.kfig.walking');if(!f){if(Date.now()-t0>4000){clearInterval(t);r(null)}return}clearInterval(t);
    const a=document.querySelector('.kscene').getAnimations({subtree:true}).filter(x=>!(x instanceof CSSAnimation)),s=f.querySelector('.kmoves'),size=getComputedStyle(s).backgroundSize.split(' ').map(v=>parseFloat(v)/100),of=e=>a.find(x=>x.effect.target===e),ms=of(s).effect.getTiming().duration;a.forEach(x=>{x.pause();x.currentTime=ms*.45});
    const cells=of(s).effect.getKeyframes().map(k=>{const [x,y]=k.backgroundPosition.split(' ').map(parseFloat);return Math.round(x/100*(size[0]-1))+size[0]*Math.round(y/100*(size[1]-1))});
    const way=of(f).effect.getKeyframes().map(k=>[k.offset*ms,...k.transform.match(/-?[\d.]+(?:e-?\d+)?/g).map(Number)]);
    r({cells,way,shown:getComputedStyle(s).display,still:getComputedStyle(f.querySelector('.kfigimg')).visibility})},20)}));
  const w=await trip();ok(w&&w.shown==='block'&&w.still==='hidden','between islands the pictures that move are shown');
  /* the sheet: 22 pictures of the jump (0 = standing), then 53 for each side: 16 of a round, 12 of the turn, 11 of the start, 14 of the stop */
  const kind=c=>c<22?'stand':['right','left'][Math.floor((c-22)/53)]+' '+(c=>c<16?'run':c<28?'turn':c<39?'start':'stop')((c-22)%53),parts=w.cells.map(kind).filter((k,i,a)=>k!==a[i-1]);
  ok(parts[0]==='stand'&&parts[1]==='right start'&&/ stop$/.test(parts[parts.length-2])&&parts[parts.length-1]==='stand','it stands, starts, runs, brakes and stands: '+parts.join(', '));
  ok(parts.includes('right run')&&w.cells.every((c,i)=>!/run/.test(kind(c))||!/run/.test(kind(w.cells[i-1]??0))||(c-w.cells[i-1]+16)%16===1),'the run goes on picture by picture');
  const v=w.way.slice(1).map((q,i)=>Math.hypot(q[1]-w.way[i][1],q[2]-w.way[i][2])/(q[0]-w.way[i][0])),top=Math.max(...v);
  ok(v[0]===0&&v[v.length-1]<top*.12&&v.every((x,i)=>!i||Math.abs(x-v[i-1])<top*.25),'its speed grows and falls softly, no jerk ('+(top*1000).toFixed(0)+' px/s at most)');await shot(p,'gar');
  await p.evaluate(()=>document.querySelector('.kscene').getAnimations({subtree:true}).filter(x=>!(x instanceof CSSAnimation)).forEach(x=>x.finish()));await p.waitForTimeout(200);
  ok(!(await p.$('.kfig.walking'))&&await p.evaluate(()=>getComputedStyle(document.querySelector('.kmoves')).backgroundPositionX==='0%'),'and it stands still when it has arrived');ok(!p.errs.length,'no page errors (walk) '+p.errs.join(';'))};

const older=async()=>{const p=await mk(1366,768,8);await p.click('#hzme, .hzme, [title="Min profil"]');await p.waitForTimeout(300);
  await p.click('#avopen');await ready(p);await p.click('#avskip');await p.click('.avopt[data-o="ready3"]');await p.click('[data-t="face"]');await p.click('[data-p="beard"]');await p.click('.avopt[data-o="beard1"]');await p.waitForTimeout(500);await shot(p,'design-ak8');await p.click('#avdone');await p.waitForSelector('.avstudio',{state:'detached',timeout:60000});
  ok((await look(p)).fig.beard===1,'grade 8: a light beard can be chosen');ok(await p.isVisible('.hzav.fig img[src^="data:image/webp"]'),'grade 8: the figure\'s portrait is the profile picture');await shot(p,'profil-ak8');ok(!p.errs.length,'no page errors (grade 8) '+p.errs.join(';'))};

/* girl or boy: the first question in grades 7-9, asked once. A figure from before the question keeps its body if it is skipped, and in grades 2-6 the answer does not show */
const kind=async()=>{const p=await mk(1366,768,8),open=async()=>{await p.click('#hzme, .hzme, [title="Min profil"]');await p.waitForTimeout(300);await p.click('#avopen');await ready(p)},save=async()=>{await p.click('#avdone');await p.waitForSelector('.avstudio',{state:'detached',timeout:60000});return (await look(p)).fig},now=()=>p.$$eval('.avwords',e=>[...e[0].querySelectorAll('[aria-pressed=true]')].map(x=>x.textContent).join());
  await open();ok(await p.isVisible('.avask')&&!(await p.$('.avtabs'))&&(await p.$$eval('.avask .avopt',e=>e.map(x=>x.textContent).join('|')))==='Tjej|Kille','grade 8: girl or boy is the first question');
  ok(new Set(await cards(p)).size===2,'with a picture of each');await shot(p,'fraga-ak8');const s0=await sum(p);
  await p.click('.avopt[data-o="boy"]');for(let i=0;i<20&&s0===await sum(p);i++)await p.waitForTimeout(250);ok(s0!==await sum(p)&&!(await p.$('.avask'))&&(await p.$$eval('.avopt',e=>e.slice(0,2).map(x=>x.dataset.o).join()))==='ready1,ready3','the answer changes the figure, and the suggestions that suit it come first');
  /* David 2026-12-24: he had chosen the girl and saw no girls' clothes, only the boys' */
  const wear=async()=>{await p.click('[data-t="wear"]');await p.waitForTimeout(200);return p.evaluate(()=>({on:document.querySelector('.avchips [aria-pressed=true]').dataset.p,row:[...document.querySelectorAll('.avchips button')].map(x=>x.dataset.p).join(),n:document.querySelectorAll('.avpanel .avopt').length}))},his=await wear();
  ok(his.on==='top'&&/^coat,top.*skirt,dress$/.test(his.row),'the clothes open on his jumpers, and dresses and skirts lie last: '+his.row);
  await p.click('#avrand');await p.click('[data-t="body"]');ok(await now()==='Kille','a figure by chance keeps the answer');await shot(p,'kropp-ak8');
  await p.click('.avopt[data-o="body4"]');const a=await save();ok(a.kind==='boy'&&a.body===4,'boy is saved with the figure');ok(!['long','wavy','pony','braids','bun','bob','wavyfringe','shoulder','spacebuns','sidebraid','updo','layers','curly'].includes(a.hair)&&!['blouse','cropknit','softcardi','collarknit','peplum','bowblouse','shorthood','cropdenim','princess','tweed','teddy','puffbelt','biker'].includes(a.top)&&a.glass!=='cat'&&!a.lash&&!a.rings,'and by chance he looks like one: '+a.hair);
  await open();ok(!(await p.$('.avask')),'the question is asked only once');await p.click('[data-t="body"]');const s1=await sum(p);await p.click('.avwords button:text-is("Tjej")');await p.waitForTimeout(400);ok(s1!==await sum(p)&&await now()==='Tjej','it can be changed under Kropp');
  const her=await wear();ok(her.on==='dress'&&/^dress,skirt,top/.test(her.row)&&her.n>20,`for a girl the clothes open on ${her.n-1} dresses, and skirts are next`);
  await p.click('[data-p="top"]');const t1=await p.$eval('.avpanel .avopt',e=>e.dataset.o);await p.click('[data-p="bag"]');const t2=await p.$$eval('.avpanel .avopt',e=>e[1].dataset.o);ok(t1==='cropknit'&&t2==='quilt','and in the other lists what is hers lies first: '+t1+', '+t2);ok((await save()).kind==='girl','girl is saved');
  /* a figure made before the question was there */
  await p.evaluate(()=>{const P=JSON.parse(localStorage.getItem('larlabbet-kids'));delete P.kids[P.cur].hz.fig.kind;localStorage.setItem('larlabbet-kids',JSON.stringify(P))});await p.reload();await p.waitForTimeout(500);const old=(await look(p)).fig;await open();ok(await p.isVisible('.avask'),'a figure from before the question is asked once');
  await p.click('#avskip');await p.click('[data-t="body"]');ok(await now()==='','skipping leaves the figure as it was');const b=await save();ok(b.kind===''&&JSON.stringify({...b,kind:undefined})===JSON.stringify(old),'and everything else in it is the same');await open();ok(!(await p.$('.avask')),'and it is not asked again');await p.click('#avback');
  /* a girl designed before the question (David 2026-12-24: a girl stood on both cards): Kille shows and gives a boy, and under Kropp she comes back as she was, also on another day. t49 tests every choice */
  const own={skin:2,face:4,hair:'updo',hairC:2,brow:1,freck:true,glass:'cat',glassC:'plum',top:'blouse',topC:'sky',bottom:'skirt',botC:'navy',shoesC:'red',lash:true,lashK:2,gloss:true,h:2,body:3},same=['skin','face','hairC','freck','topC','shoesC','h','body'];
  const both=async fig=>{await p.evaluate(f=>{const P=JSON.parse(localStorage.getItem('larlabbet-kids'));P.kids[P.cur].hz={fig:f,avatar:'fig3d'};localStorage.setItem('larlabbet-kids',JSON.stringify(P))},fig);await p.reload();await p.waitForTimeout(500);await open();await p.waitForFunction(()=>document.querySelectorAll('.avask .avpic img').length===2,{timeout:50000});return p.$$eval('.avask .avpic img',e=>e.map(x=>x.src))},under=async n=>{await open();await p.click('[data-t="body"]');await p.click(`.avwords button:text-is("${n}")`);return save()};
  const c1=await both(own);await shot(p,'fraga-egen-figur');await p.click('.avopt[data-o="boy"]');await p.waitForTimeout(400);await shot(p,'fraga-egen-figur-kille');const boy=await save();
  ok(boy.kind==='boy'&&[boy.hair,boy.brow,boy.glass,boy.top,boy.bottom,boy.lash,boy.gloss].join()==='quiff,3,square,shirt,jeans,false,false','the answer Kille makes a boy of a girl designed before: hair, brows, lashes, glasses and clothes');ok(same.every(k=>boy[k]===own[k]),'and it is the same pupil: skin, face, freckles, colours, height and build');
  const girl=await under('Tjej');ok(girl.kind==='girl'&&Object.keys(own).every(k=>girl[k]===own[k]),'changed back under Kropp after it was saved, she is exactly as before '+Object.keys(own).filter(k=>girl[k]!==own[k]).join());ok(JSON.stringify(await under('Kille'))===JSON.stringify(boy),'and so is he');
  const c2=await both({...boy,kind:undefined});ok(c1[0]!==c1[1]&&c1[1]===c2[1],'the figure looks like its card');
  await p.click('#avback');ok(!p.errs.length,'no page errors (girl or boy) '+p.errs.join(';'))};

/* glasses, headphones and earrings: chosen in the wardrobe, each with its colour, and saved */
const specs=async()=>{const p=await mk(1366,768,5);await p.click('#hzkme');await p.click('#avopen');await ready(p);await p.click('[data-t="gear"]');
  await p.click('[data-p="glass"]');ok(await p.$$eval('.avopt',e=>e.length)===9,'eight pairs of glasses and none');const s0=await sum(p);await p.click('.avopt[data-o="aviator"]');await p.waitForTimeout(500);ok(s0!==await sum(p),'the glasses are put on');
  ok(await p.getAttribute('[data-c="gold"]','aria-pressed')==='true'&&!(await p.$('[data-c="tortoise"]')),'a metal frame starts in gold and has metal colours');
  if(process.env.SHOTS)await p.waitForTimeout(5000);await shot(p,'design-glasogon');
  await p.click('.avopt[data-o="cat"]');await p.click('[data-c="red"]');await p.click('[data-p="phones"]');await p.click('.avopt[data-o="over"]');await p.click('[data-c="white"]');await p.click('[data-p="rings"]');await p.click('.avopt[data-o="set"]');await p.click('[data-c="gold"]');
  await p.click('[data-p="hat"]');await p.click('.avopt[data-o="cowboy"]');await p.waitForTimeout(300);if(process.env.SHOTS)await p.waitForTimeout(5000);await shot(p,'design-horlurar');
  const hair=async id=>{await p.click('[data-t="hair"]');await p.click(`.avopt[data-o="${id}"]`);await p.click('[data-t="gear"]');await p.click('[data-p="rings"]');await p.waitForTimeout(300);return !!(await p.$('.avnote'))&&!!(await p.$('.avopt[data-o="hoop"]'))};
  ok(await hair('long')&&!(await hair('short')),'long hair over the ears hides the earrings, and says so');
  await p.click('[data-p="cover"]');await p.click('.avopt[data-o="hijab"]');await p.click('[data-p="rings"]');ok(await p.isVisible('.avnote'),'no earrings when the ears are covered');
  await p.click('#avdone');await p.waitForSelector('.avstudio',{state:'detached',timeout:60000});const l=(await look(p)).fig;ok(l.glass==='cat'&&l.glassC==='red'&&l.phones==='over'&&l.phonesC==='white'&&l.rings==='set'&&l.ringsC==='gold','glasses, headphones and earrings are saved');
  ok(!p.errs.length,'no page errors (glasses) '+p.errs.join(';'))};

/* head coverings: worn over the hairstyle, which is kept; a cloth takes the hat's place, and the hijab that used to be a hairstyle becomes one */
const covers=async()=>{const p=await mk(1366,768,8);await p.click('#hzme, .hzme, [title="Min profil"]');await p.waitForTimeout(300);await p.click('#avopen');await ready(p);await p.click('#avskip');
  await p.click('[data-t="hair"]');ok(!(await p.$('.avopt[data-o="hijab"]')),'the hijab is no hairstyle any more');await p.click('.avopt[data-o="wavy"]');await p.click('[data-t="gear"]');await p.click('[data-p="cover"]');
  ok(await p.$$eval('.avopt',e=>e.length)===9,'eight head coverings and none');const s0=await sum(p);await p.click('.avopt[data-o="shemagh"]');await p.waitForTimeout(500);ok(s0!==await sum(p),'the shemagh is put on');
  ok(await p.getAttribute('[data-c="red"]','aria-pressed')==='true','it starts in red');if(process.env.SHOTS)await p.waitForTimeout(6000);await shot(p,'design-huvudbonad');
  await p.click('.avopt[data-o="turban"]');await p.click('[data-p="rings"]');ok(!(await p.$('.avnote'))&&!!(await p.$('.avopt[data-o="hoop"]')),'earrings can be worn with the turban');
  await p.click('[data-p="hat"]');ok(await p.isVisible('.avnote')&&!(await p.$('.avopt[data-o="cap"]')),'no hat over a head covering');await p.click('[data-t="hair"]');ok(await p.isVisible('.avnote')&&await p.getAttribute('.avopt[data-o="wavy"]','aria-pressed')==='true','the hairstyle is kept under it');
  await p.click('[data-t="gear"]');await p.click('[data-p="cover"]');await p.click('.avopt[data-o="drape"]');await p.click('[data-c="wine"]');await p.click('[data-t="face"]');await p.click('[data-p="beard"]');ok(await p.isVisible('.avnote'),'a beard is not shown under a hijab');
  await p.click('#avdone');await p.waitForSelector('.avstudio',{state:'detached',timeout:60000});const l=(await look(p)).fig;ok(l.cover==='drape'&&l.coverC==='wine'&&l.hair==='wavy','the head covering is saved, with the hair under it');
  await p.evaluate(()=>{const P=JSON.parse(localStorage.getItem('larlabbet-kids')),h=P.kids[P.cur].hz;h.fig={...h.fig,hair:'hijab',scarfC:'pink'};delete h.fig.cover;delete h.fig.coverC;localStorage.setItem('larlabbet-kids',JSON.stringify(P))});await p.reload();await p.waitForTimeout(500);
  await p.click('#hzme, .hzme, [title="Min profil"]');await p.waitForTimeout(300);await p.click('#avopen');await ready(p);await p.click('#avdone');await p.waitForSelector('.avstudio',{state:'detached',timeout:60000});const o=(await look(p)).fig;ok(o.cover==='hijab'&&o.coverC==='pink'&&o.hair==='long','a figure saved with the old hijab still wears one, in its colour');
  ok(!p.errs.length,'no page errors (head coverings) '+p.errs.join(';'))};

const phone=async()=>{const p=await mk(390,844,4);await p.click('#hzkme');await p.click('#avopen');await ready(p);await p.click('[data-t="hair"]');await p.waitForTimeout(400);
  ok(await p.evaluate(()=>{const r=q=>document.querySelector(q).getBoundingClientRect();return document.documentElement.scrollWidth<=390&&r('#avdone').right<=390&&r('.avstage').height>=200}),'phone: figure and choices fit the width');
  ok(await p.evaluate(()=>[...document.querySelectorAll('.avend button,.avtabs button')].every(b=>b.getBoundingClientRect().height>=44)),'phone: buttons are easy to tap');
  if(process.env.SHOTS)await p.waitForTimeout(6000);await shot(p,'design-mobil');ok(!p.errs.length,'no page errors (phone) '+p.errs.join(';'));
  /* as low as the bars of a phone's browser leave it: the design page fills the screen */
  const q=await mk(390,664,5);await q.click('#hzkme');await q.click('#avopen');await ready(q);await q.click('[data-t="wear"]');await q.waitForTimeout(400);
  ok(await q.evaluate(()=>{const r=e=>e.getBoundingClientRect(),s=r(document.querySelector('.avpanel')),d=r(document.querySelector('#avdone')),on=document.elementFromPoint(d.left+d.width/2,d.bottom-4);return [...document.querySelectorAll('.avopt .avname')].some(n=>r(n).bottom<=s.bottom)&&!!on&&on.id==='avdone'}),'low phone: a whole row of clothes shows and nothing lies over the buttons');
  await q.click('#avback');await q.waitForTimeout(300);ok(await q.isVisible('#hzkbar')&&await q.evaluate(()=>getComputedStyle(document.body).overflowY!=='hidden'),'low phone: the app is back after Avbryt');ok(!q.errs.length,'no page errors (low phone) '+q.errs.join(';'))};

/* every piece is a file of its own. Only what is shown is fetched; without a connection the figure keeps what it has on and says so, and the choice comes when it can */
const parts=async()=>{const p=await mk(1366,768,5),got=[],files=fs.readdirSync(path.join(root,'body/avatar')).filter(f=>/\.bin$/.test(f)).length;p.on('request',r=>{const m=/body\/avatar\/(.+)\.bin\?\w+$/.exec(r.url());if(m)got.push(m[1])});
  await p.click('#hzkme');await p.click('#avopen');await ready(p);await cards(p);
  ok(got[0]==='index'&&got.includes('skin')&&got.length<10&&new Set(got).size===got.length,`only what the figure has on is fetched: ${got.length} of ${files} files, each once`);
  /* clothes, bags and shoes have ready-made pictures (cards.ts). A new piece is drawn on the page until tools/avatar/cards.mjs has been run, so that is only said here */
  let n=got.length,all=0;const plain=[];await p.click('[data-t="wear"]');for(const part of await p.$$eval('.avchips button',e=>e.map(x=>x.dataset.p))){await p.click(`[data-p="${part}"]`);await cards(p);const c=await p.$$eval('.avpanel .avopt',e=>e.map(x=>[x.dataset.o,x.getAttribute('aria-pressed')==='true'||!!x.querySelector('.sheet')]));all+=c.length;plain.push(...c.filter(x=>!x[1]).map(x=>x[0]))}
  if(plain.length)console.log('NOTE drawn on the page until tools/avatar/cards.mjs has been run: '+plain.join());ok(all>100&&(plain.length||got.slice(n).every(f=>f==='hair-crop')),`the whole wardrobe, ${all} choices, opens without fetching a piece `+got.slice(n).join());
  await p.click('[data-p="coat"]');n=got.length;await p.click('.avopt[data-o="puffer"]');await p.waitForFunction(()=>!document.querySelector('.avopt[data-o="puffer"] .sheet'),undefined,{timeout:50000});ok(got.slice(n).join()==='top-puffer','the piece that is put on is fetched then, and its card is drawn in the pupil\'s colour: '+got.slice(n).join());
  await p.click('[data-t="hair"]');await cards(p);const few=await p.$$eval('.avopt',e=>[e.length,e.filter(x=>x.querySelector('img')).length,!!e[e.length-1].querySelector('img')]);await p.$eval('.avpanel',e=>{e.scrollTop=e.scrollHeight});await cards(p);ok(few[1]<few[0]&&!few[2]&&await p.$$eval('.avopt',e=>!!e[e.length-1].querySelector('img')),`of ${few[0]} hairstyles only the ${few[1]} nearest are drawn, the others when they come into view`);
  await p.click('[data-t="gear"]');await p.click('[data-p="glass"]');await p.waitForTimeout(300);await p.route(/body\/avatar\/cover-/,r=>r.abort());await p.click('[data-p="cover"]');const s0=await atRest(p);await p.click('.avopt[data-o="hijab"]');await p.waitForSelector('.avload:has-text("uppkopplad")');
  ok(s0===await sum(p),'without a connection the figure keeps what it has on, and the page says so');await shot(p,'utan-natet');
  await p.unroute(/body\/avatar\/cover-/);await p.waitForSelector('.avload',{state:'detached'});await p.waitForTimeout(300);ok(s0!==await sum(p),'and with one again it is put on by itself');await cards(p);ok(true,'and all the small pictures come');ok(!p.errs.length,'no page errors (pieces) '+p.errs.join(';'))};

/* where 3D does not work the page is not offered, and the other figures still are */
const flat=async()=>{const p=await mk(1366,768,5,{init:()=>{HTMLCanvasElement.prototype.getContext=(o=>function(t,...a){return /webgl/.test(t)?null:o.call(this,t,...a)})(HTMLCanvasElement.prototype.getContext)}});
  await p.click('#hzkme');ok(!(await p.$('#avopen'))&&await p.$$eval('.kfiglist button',e=>e.length)===22,'without WebGL: no design page, 22 ready figures');ok(!p.errs.length,'no page errors (no WebGL) '+p.errs.join(';'))};
const all={kid,old,walk,older,kind,specs,covers,phone,parts,flat},only=(process.env.ONLY||'').split(',').filter(Boolean);
for(const k of only.length?only:Object.keys(all))await all[k]().catch(e=>ok(false,k+': '+e.message.split('\n')[0]));
await b.close();srv.close()})();
