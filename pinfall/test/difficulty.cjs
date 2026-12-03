// Brute-force difficulty check: tries every order of every subset of a level's moves
// (pins, ropes, and up to three flips of each lever (two with 3+ levers)), one move every GAP ticks, and counts the wins.
// A hard level has few winning orders and no short ones.  Run: node pinfall/test/difficulty.cjs [level numbers]
const {chromium}=require('playwright');const path=require('path');
const GAP=+process.env.GAP||100,TAIL=+process.env.TAIL||1000;
(async()=>{const b=await chromium.launch();const p=await b.newPage();
 p.on('pageerror',e=>console.log('page error:',e.message));
 await p.goto('file://'+path.resolve(__dirname,'../index.html'));
 const n=await p.evaluate(()=>PF.LEVELS.length);
 const want=process.argv.slice(2).map(Number).filter(Boolean);
 for(let lv=0;lv<n;lv++){if(want.length&&!want.includes(lv+1))continue;
  const r=await p.evaluate(([lv,GAP,TAIL])=>{
   const L=PF.LEVELS[lv],tok=[];
   (L.pins||[]).forEach((_,i)=>tok.push({pin:i}));(L.boulders||[]).forEach((q,i)=>{if(q.rope)tok.push({rope:i})});
   const flips=(L.levers||[]).length<=2?3:2;(L.levers||[]).forEach((_,i)=>{for(let f=0;f<flips;f++)tok.push({lever:i})});
   const seen=new Set();let wins=0,total=0,shortest=99,example=null;
   const key=s=>s.map(t=>t.pin!=null?'p'+t.pin:t.rope!=null?'r'+t.rope:'l'+t.lever).join(' ');
   const used=new Array(tok.length).fill(false),seq=[];
   function go(){
     if(seq.length){const k=key(seq);if(!seen.has(k)){seen.add(k);total++;
       const acts=seq.map((t,i)=>({...t,at:1+i*GAP}));const res=PF.simulate(lv,acts,1+seq.length*GAP+TAIL,7);
       if(res.status==='win'){wins++;if(seq.length<shortest){shortest=seq.length;example=k}}}}
     for(let i=0;i<tok.length;i++){if(used[i])continue;used[i]=true;seq.push(tok[i]);go();seq.pop();used[i]=false}
   }
   go();return{name:L.name,moves:tok.length,total,wins,shortest,example};
  },[lv,GAP,TAIL]);
  console.log(`${String(lv+1).padStart(2)} ${r.name.padEnd(24)} moves ${r.moves}  winning orders ${r.wins}/${r.total} (${(100*r.wins/r.total).toFixed(1)}%)  shortest ${r.shortest<99?r.shortest+': '+r.example:'none'}`);
 }
 await b.close()})();
