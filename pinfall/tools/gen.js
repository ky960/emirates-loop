// Level generator for Pinfall (development tool, not loaded by the game).
// Builds a level as a row of parts on a stone floor, left to right:
// the explorer and their barrier, two or three hazard parts, then the chest.
// Candidates are scored by PF.solve in the page; tools/build-levels.cjs keeps the good ones.
(function(){
const W=90;
function rng(seed){let a=seed|0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const LAVA=4,WATER=3,COIN=5;

// every part gets the floor height F and its left edge x, adds to the level and returns its width
const PARTS={
  // a scorpion under a rock hanging from a rope
  rope(L,x,F){L.foes.push([x+5,F]);L.boulders.push({x:x+5,y:F-48,r:5,rope:[x+5,6]});return 11},
  // a scorpion under a small vat of lava (a thin puddle cools on its own)
  lavaDrop(L,x,F,r){const d=r()<.5?'L':'R';L.walls.push([x,F-90,3,26],[x+15,F-90,3,26]);L.fluids.push({t:LAVA,r:[x+3,F-78,12,12]});
    L.pins.push({r:[x,F-64,18,2],d});L.foes.push([x+9,F]);return 18},
  // a scorpion on a trapdoor pin over a lava pit, with water above to make a crust afterwards
  pinPit(L,x,F,r){L.pits.push([x+2,14]);L.fluids.push({t:LAVA,r:[x+2,F+3,14,146-F-3]});
    L.pins.push({r:[x,F,18,2],d:r()<.5?'L':'R'});L.foes.push([x+9,F]);
    L.walls.push([x-1,F-80,3,30],[x+16,F-80,3,30]);L.fluids.push({t:WATER,r:[x+2,F-64,14,14]});L.pins.push({r:[x-1,F-50,20,2],d:r()<.5?'L':'R'});return 18},
  // a scorpion on a lever trapdoor over a lava pit; the gate slides into the floor to its right
  leverPit(L,x,F){const lv=L.levers.length+(L.lv0||0);L.pits.push([x,14]);L.fluids.push({t:LAVA,r:[x,F+3,14,146-F-3]});
    L.gates.push({r:[x,F,14,2],d:'R',lever:lv});L.levers.push([x+7,F-22]);L.foes.push([x+7,F]);L.solid.push([x+14,15]);return 30},
  // a lava pit with water above it, no scorpion: make a bridge
  bridge(L,x,F,r){L.pits.push([x+2,14]);L.fluids.push({t:LAVA,r:[x+2,F+1,14,146-F-1]});
    L.walls.push([x-1,F-80,3,30],[x+16,F-80,3,30]);L.fluids.push({t:WATER,r:[x+2,F-64,14,14]});L.pins.push({r:[x-1,F-50,20,2],d:r()<.5?'L':'R'});return 18},
  // a portcullis that drops on whatever stands under it, worked by a lever (starts open)
  portcullis(L,x,F){const lv=L.levers.length+(L.lv0||0);L.walls.push([x,F-50,10,26]);L.gates.push({r:[x,F-24,10,24],d:'U',lever:lv,open:true});L.levers.push([x+5,F-58]);return 10},
  // gold to pick up on the way (lava melts it)
  coins(L,x,F,r){L.walls.push([x,F-96,3,24],[x+12,F-96,3,24]);L.fluids.push({t:COIN,r:[x+3,F-92,9,20]});L.pins.push({r:[x,F-72,15,2],d:r()<.5?'L':'R'});return 15},
};
// what holds the explorer back at the start
const STARTS={
  pin(L,F){L.pins.push({r:[16,F-44,2,44],d:'U'});return 19},
  bars(L,F){const lv=L.levers.length+(L.lv0||0);L.walls.push([15,F-50,5,26]);L.gates.push({r:[16,F-24,3,24],d:'U',lever:lv});L.levers.push([8,F-30]);return 20},
  both(L,F){L.pins.push({r:[14,F-44,2,44],d:'U'});const lv=L.levers.length+(L.lv0||0);L.walls.push([17,F-50,5,26]);L.gates.push({r:[18,F-24,3,24],d:'U',lever:lv});L.levers.push([9,F-56]);return 22},
};
function build(seed){
  const r=rng(seed),F=[120,124,128][r()*3|0];
  const L={name:'',hint:'',walls:[],fluids:[],pins:[],gates:[],levers:[],foes:[],boulders:[],pits:[],solid:[],hero:[9,F],chest:[81,F]};
  const startKey=['pin','bars','both'][r()*3|0];let x=STARTS[startKey](L,F)+1;
  const keys=Object.keys(PARTS),used=[];
  const n=2+(r()<.45?1:0);
  for(let i=0;i<n;i++){
    const k=keys[r()*keys.length|0];
    if(k==='coins'&&used.includes('coins'))continue;
    const room=75-x;if(room<12)break;
    const probe={walls:[],fluids:[],pins:[],gates:[],levers:[],foes:[],boulders:[],pits:[],solid:[],lv0:L.levers.length};
    const w=PARTS[k](probe,x,F,r);if(w>room)continue;
    for(const key in probe)if(key!=='lv0')L[key].push(...probe[key]);used.push(k);x+=w+2;
  }
  if(!used.some(k=>k!=='coins'))return null;
  // the floor: a slab from wall to wall with gaps for the pits
  const gaps=L.pits.sort((a,b)=>a[0]-b[0]);let fx=4;
  for(const[gx,gw]of gaps){if(gx>fx)L.walls.push([fx,F,gx-fx,146-F]);fx=gx+gw}
  if(fx<86)L.walls.push([fx,F,86-fx,146-F]);
  delete L.pits;delete L.solid;
  L.parts=[startKey,...used];L.seed=seed;
  if(r()<.5)return mirror(L);
  return L;
}
function mirror(L){const r=q=>[W-q[0]-q[2],q[1],q[2],q[3]],c=q=>[W-q[0],q[1]],F={L:'R',R:'L',U:'U',D:'D'};
  return{...L,walls:L.walls.map(r),fluids:L.fluids.map(f=>({...f,r:r(f.r)})),pins:L.pins.map(p=>({...p,r:r(p.r),d:F[p.d]})),
    gates:L.gates.map(g=>({...g,r:r(g.r),d:F[g.d]})),levers:L.levers.map(c),hero:c(L.hero),chest:c(L.chest),foes:L.foes.map(c),
    boulders:L.boulders.map(b=>({...b,x:W-b.x,rope:b.rope?[W-b.rope[0],b.rope[1]]:undefined})),mirrored:true}}
window.PFGEN={build,mirror};
})();
