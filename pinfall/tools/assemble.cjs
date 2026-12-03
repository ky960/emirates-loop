// Writes the final level list into index.html and the stored solutions into test/solutions.json.
// Usage: node pinfall/tools/assemble.cjs <plan.json>
// plan.json: [{name, hint, L (level object) , actions}] in play order.
const fs=require('fs'),path=require('path');
const plan=JSON.parse(fs.readFileSync(process.argv[2]));
const T={3:'WATER',4:'LAVA',5:'COIN'};
const arr=a=>'['+a.map(x=>Array.isArray(x)?arr(x):x).join(',')+']';
const q=s=>"'"+String(s).replace(/\\/g,'\\\\').replace(/'/g,"\\'")+"'";
function ser(L){const o=[];o.push(`name:${q(L.name)},hint:${q(L.hint||'')}`);
  const lines=['{'+o.join(',')+','];
  const body=[];
  if(L.walls?.length)body.push('walls:'+arr(L.walls));
  if(L.fluids?.length)body.push('fluids:['+L.fluids.map(f=>`{t:${T[f.t]},r:${arr(f.r)}}`).join(',')+']');
  if(L.pins?.length)body.push('pins:['+L.pins.map(p=>`{r:${arr(p.r)},d:'${p.d}'}`).join(',')+']');
  if(L.gates?.length)body.push('gates:['+L.gates.map(g=>`{r:${arr(g.r)},d:'${g.d}',lever:${g.lever}${g.open?',open:true':''}}`).join(',')+']');
  if(L.levers?.length)body.push('levers:'+arr(L.levers));
  if(L.boulders?.length)body.push('boulders:['+L.boulders.map(b=>`{x:${b.x},y:${b.y},r:${b.r}${b.rope?',rope:'+arr(b.rope):''}}`).join(',')+']');
  body.push('hero:'+arr(L.hero),'chest:'+arr(L.chest));
  if(L.foes?.length)body.push('foes:'+arr(L.foes));
  return lines[0]+'\n '+body.join(',\n ')+'},'}
const file=path.resolve(__dirname,'../index.html');let src=fs.readFileSync(file,'utf8');
const a=src.indexOf('const LEVELS=['),b=src.indexOf('\n];',a);
src=src.slice(0,a)+'const LEVELS=[\n'+plan.map((p,i)=>`// ${i+1}\n`+ser({...p.L,name:p.name,hint:p.hint})).join('\n')+src.slice(b);
fs.writeFileSync(file,src);
fs.writeFileSync(path.resolve(__dirname,'../test/solutions.json'),JSON.stringify(plan.map(p=>({name:p.name,actions:p.actions})),null,0).replace(/\},\{"name"/g,'},\n{"name"'));
console.log('wrote',plan.length,'levels');
