// Plays every level headless in Chromium: the intended solution must win, a wrong order must lose.
// Run: node pinfall/test/levels.test.cjs
const {chromium}=require('playwright');const path=require('path');
const P=(at,pin)=>({at,pin}),R=(at,rope)=>({at,rope}),V=(at,lever)=>({at,lever});
const CASES=[
 [0,'win',[P(1,0)]],
 [1,'win',[P(1,0),P(300,1)]],[1,'lose',[P(1,1)]],
 [2,'win',[P(1,0),P(300,1)]],[2,'lose',[P(1,1)]],
 [3,'win',[P(1,0),P(200,1)]],
 [4,'win',[R(1,0),P(150,0)]],[4,'lose',[P(1,0)]],
 [5,'win',[P(1,1),P(250,2),P(500,0)]],[5,'lose',[P(1,2),P(250,1),P(500,0)]],[5,'lose',[P(1,1),P(250,0)]],
 [6,'win',[P(1,0),P(120,1),P(450,2)]],[6,'lose',[P(1,1),P(200,0),P(450,2)]],
 [7,'win',[P(1,2),P(60,0),P(120,1),P(900,3)]],[7,'lose',[P(1,0),P(200,3)]],
 [8,'win',[P(1,0),P(150,1),R(160,0),P(400,2)]],[8,'lose',[P(1,1),P(150,0)]],
 [9,'win',[R(1,0),P(30,1),P(350,0)]],[9,'lose',[R(1,0),P(30,0)]],
 [10,'win',[P(1,1),P(30,2),P(400,0)]],[10,'lose',[P(1,2),P(30,0)]],
 [11,'win',[R(1,0),P(10,2),P(200,1),P(420,3),P(520,0)]],[11,'lose',[R(1,0),P(10,1),P(200,2),P(420,3),P(520,0)]],[11,'lose',[P(10,2),P(200,1),P(420,3),P(520,0)]],
 // levers from level 13
 [12,'win',[V(1,0),V(120,0),P(200,0)]],[12,'lose',[V(1,0),P(200,0)]],[12,'lose',[P(1,0)]],
 [13,'win',[P(200,0),P(300,1),V(600,0)]],[13,'lose',[V(1,0)]],[13,'lose',[P(1,1),P(300,0),V(600,0)]],
 [14,'win',[V(70,1),V(100,1),V(200,1),V(230,1),V(300,0)]],[14,'lose',[V(70,1),V(100,1),V(300,0)]],[14,'lose',[V(1,1),V(40,1),V(41,0)]],
 [15,'win',[P(1,3),P(20,2),P(300,1),P(450,0)]],[15,'lose',[P(1,0)]],
 [16,'win',[V(1,0),V(90,0),P(600,0)]],[16,'win',[V(1,0),V(130,0),P(600,0)]],[16,'lose',[V(1,0),P(600,0)]],[16,'lose',[P(1,0)]],
 [17,'win',[P(1,0),P(30,1),P(300,2),V(550,0)]],[17,'lose',[P(1,1),P(200,0),P(300,2),V(550,0)]],
 [18,'win',[V(45,1),V(80,1),V(120,2),V(200,2),V(300,0)]],[18,'lose',[V(45,1),V(80,1),V(120,2),V(300,0)]],[18,'lose',[V(120,2),V(200,2),V(300,0)]],
];
(async()=>{const b=await chromium.launch();const p=await b.newPage();let errs=0,bad=0;
 p.on('pageerror',e=>{errs++;console.log('page error:',e.message)});
 await p.goto('file://'+path.resolve(__dirname,'../index.html'));
 const n=await p.evaluate(()=>PF.LEVELS.length);
 const covered=new Set(CASES.filter(c=>c[1]==='win').map(c=>c[0]));
 for(let i=0;i<n;i++)if(!covered.has(i)){bad++;console.log('level',i+1,'has no winning test')}
 for(const[lv,want,acts]of CASES)for(const seed of[1,2,3,4]){
   const r=await p.evaluate(([lv,a,s])=>PF.simulate(lv,a,2400,s),[lv,acts,seed]);
   const ok=r.status===want;if(!ok)bad++;
   if(!ok||seed===1)console.log(ok?'ok  ':'FAIL','level',lv+1,'expect',want,'seed',seed,'->',r.status,r.why||'',r.of?`coins ${r.coins}/${r.of}`:'');
 }
 await b.close();console.log(bad||errs?`${bad} failures, ${errs} errors`:'all passed');process.exit(bad||errs?1:0)})();
