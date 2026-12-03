// Plays every level headless in Chromium: the intended solution must win, a wrong order must lose
// ('play' means any result but a win, e.g. the explorer left stranded).
// Run: node pinfall/test/levels.test.cjs
const {chromium}=require('playwright');const path=require('path');
const P=(at,pin)=>({at,pin}),R=(at,rope)=>({at,rope}),V=(at,lever)=>({at,lever});
const CASES=[
 ['Pull the pin','win',[P(1,0)]],
 ['Hot stuff','win',[P(1,0),P(300,1)]],['Hot stuff','lose',[P(1,1)]],
 ['Cool it','win',[P(1,0),P(300,1)]],['Cool it','lose',[P(1,1)]],
 ['Drop the rock','win',[R(1,0),P(150,0)]],['Drop the rock','lose',[P(1,0)]],
 ['First fire, then water','win',[P(1,1),P(250,2),P(500,0)]],['First fire, then water','lose',[P(1,2),P(250,1),P(500,0)]],['First fire, then water','lose',[P(1,1),P(250,0)]],
 ['Trapdoor','win',[P(1,0),P(120,1),P(450,2)]],['Trapdoor','lose',[P(1,1),P(200,0),P(450,2)]],
 ['Rock on a pin','win',[P(1,2),P(60,0),P(120,1),P(900,3)]],['Rock on a pin','lose',[P(1,0),P(200,3)]],
 ['Make a roof','win',[P(1,0),P(150,1),R(160,0),P(400,2)]],['Make a roof','lose',[P(1,1),P(150,0)]],
 ['Two floors','win',[R(1,0),P(30,1),P(350,0)]],['Two floors','lose',[R(1,0),P(30,0)]],
 ['Stone bridge','win',[P(1,1),P(30,2),P(400,0)]],['Stone bridge','lose',[P(1,2),P(30,0)]],
 ['The vault','win',[R(1,0),P(10,2),P(200,1),P(420,3),P(520,0)]],['The vault','lose',[R(1,0),P(10,1),P(200,2),P(420,3),P(520,0)]],['The vault','lose',[P(10,2),P(200,1),P(420,3),P(520,0)]],
 // levers from level 13
 ['Flip the switch','win',[V(1,0),V(120,0),P(200,0)]],['Flip the switch','lose',[V(1,0),P(200,0)]],['Flip the switch','lose',[P(1,0)]],
 ['Bait','win',[P(200,0),P(300,1),V(600,0)]],['Bait','lose',[V(1,0)]],['Bait','lose',[P(1,1),P(300,0),V(600,0)]],
 ['Portcullis','win',[V(70,1),V(100,1),V(200,1),V(230,1),V(300,0)]],['Portcullis','lose',[V(70,1),V(100,1),V(300,0)]],['Portcullis','lose',[V(1,1),V(40,1),V(41,0)]],
 ['Melted gold','win',[P(1,3),P(20,2),P(300,1),P(450,0)]],['Melted gold','lose',[P(1,0)]],
 ['Measured pour','win',[V(1,0),V(90,0),P(600,0)]],['Measured pour','win',[V(1,0),V(130,0),P(600,0)]],['Measured pour','lose',[V(1,0),P(600,0)]],['Measured pour','lose',[P(1,0)]],
 ['Trap, then bait','win',[P(1,0),P(30,1),P(300,2),V(550,0)]],['Trap, then bait','lose',[P(1,1),P(200,0),P(300,2),V(550,0)]],
 ['Three levers','win',[V(45,1),V(80,1),V(120,2),V(200,2),V(300,0)]],['Three levers','lose',[V(45,1),V(80,1),V(120,2),V(300,0)]],['Three levers','lose',[V(120,2),V(200,2),V(300,0)]],
 // blocking pins and catch gates
 ['Catch the water','win',[V(1,0),P(60,1),P(120,2),V(300,0),V(500,0),P(560,0)]],['Catch the water','play',[P(1,1),P(60,2),P(300,0)]],
 ['Catch the water','play',[V(1,0),P(60,1),V(120,0),P(200,2),V(500,0),P(560,0)]],
 ['Bait and switch','win',[V(1,1),P(40,1),P(200,0),V(330,1),V(600,0)]],['Bait and switch','lose',[P(1,1),P(200,0),V(600,0)]],
 ['Bait and switch','lose',[V(1,1),P(40,1),V(100,1),P(200,0),V(600,0)]],
];
// the solver's shortest solution for every level (written by tools/assemble.cjs)
for(const{name,actions}of require('./solutions.json'))if(actions)CASES.push([name,'win',actions]);
(async()=>{const b=await chromium.launch();const p=await b.newPage();let errs=0,bad=0;
 p.on('pageerror',e=>{errs++;console.log('page error:',e.message)});
 await p.goto('file://'+path.resolve(__dirname,'../index.html'));
 const names=await p.evaluate(()=>PF.LEVELS.map(l=>l.name)),n=names.length;
 for(const c of CASES)if(!names.includes(c[0])){bad++;console.log('no level named',c[0])}
 const covered=new Set(CASES.filter(c=>c[1]==='win').map(c=>c[0]));
 for(const nm of names)if(!covered.has(nm)){bad++;console.log(nm,'has no winning test')}
 for(const[lv,want,acts]of CASES)for(const seed of[1,2,3,4]){
   const r=await p.evaluate(([nm,a,s])=>PF.simulate(PF.LEVELS.findIndex(l=>l.name===nm),a,2400,s),[lv,acts,seed]);
   const ok=want==='play'?r.status!=='win':r.status===want;if(!ok)bad++;
   if(!ok||seed===1)console.log(ok?'ok  ':'FAIL',lv,'expect',want,'seed',seed,'->',r.status,r.why||'',r.of?`coins ${r.coins}/${r.of}`:'');
 }
 await b.close();console.log(bad||errs?`${bad} failures, ${errs} errors`:'all passed');process.exit(bad||errs?1:0)})();
