// Generates candidate levels with tools/gen.js and scores each with the in-game solver.
// Usage: node pinfall/tools/build-levels.cjs <firstSeed> <count> <out.json>
// Several copies can run side by side on different seed ranges.
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const [first,count,out]=[+process.argv[2],+process.argv[3],process.argv[4]];
const GAPS=[150,70,300];
(async()=>{const b=await chromium.launch();const p=await b.newPage();
 p.on('pageerror',e=>console.log('page error:',e.message));
 await p.goto('file://'+path.resolve(__dirname,'../index.html'));
 await p.addScriptTag({path:path.resolve(__dirname,'gen.js')});
 const res=[];
 for(let seed=first;seed<first+count;seed++){
   const r=await p.evaluate(([seed,GAPS])=>{
     const L=PFGEN.build(seed);if(!L)return null;
     PF.LEVELS.push(L);const n=PF.LEVELS.length-1;let best=null;
     for(const gap of GAPS){const s=PF.solve(n,{gap,maxNodes:900,flips:2});if(s.shortest&&(!best||s.p>best.p))best=s;if(gap===150&&!s.shortest&&s.nodes>300)break}
     PF.LEVELS.pop();return{L,best};
   },[seed,GAPS]);
   if(r&&!r.best)console.log(seed,r.L.parts.join('+'),'unsolved');
   if(r&&r.best){res.push({seed,parts:r.L.parts,p:r.best.p,shortest:r.best.shortest,solution:r.best.solution,gap:r.best.gap,actions:r.best.actions,L:r.L});
     console.log(seed,r.L.parts.join('+'),'p='+r.best.p.toFixed(4),'shortest',r.best.shortest,r.best.solution,'gap',r.best.gap)}
   fs.writeFileSync(out,JSON.stringify(res));
 }
 await b.close()})();
