// Kitchen Loop: the 3D level map. A chain of islands in the sea, three levels per island, from level 1 at the front
// to the trophy far away. Loaded only when the level map opens; the game falls back to its 2D map if this fails.
import * as THREE from './three.module.min.js';

const PER = 3, SP = 5.6;                 // levels per island, distance between islands along the chain
const TOP = 1.56;                        // height of an island's top surface

// one look per area of the game
const STYLES = {
  diner:     { from: 1,  name: 'The Diner',        top: '#6fcf45', lips: ['#5cbc38', '#79d64e'], cliff: ['#9a7048', '#d6b48a'], props: ['palm', 'bush', 'lolly', 'flower', 'rock', 'palm'] },
  challenge: { from: 15, name: 'Challenge Lane',   top: '#78d050', lips: ['#62bc3e', '#86d85a'], cliff: ['#6f5c9e', '#b9a4e0'], props: ['pine', 'mushroom', 'bush', 'flower', 'pine', 'rock'] },
  double:    { from: 30, name: 'Double Trouble',   top: '#70c84c', lips: ['#5ab43a', '#80d058'], cliff: ['#523e86', '#9a84cf'], props: ['pine', 'mushroom', 'pine', 'bush', 'rock'] },
  boost:     { from: 41, name: 'Booster Bay',      top: '#7cd651', lips: ['#66c23e', '#8ade5e'], cliff: ['#b8955a', '#ead6a6'], props: ['palm', 'palm', 'bush', 'rock', 'flower'] },
  truck:     { from: 45, name: 'Food Truck Park',  top: '#6fcf45', lips: ['#5cbc38', '#79d64e'], cliff: ['#7e5e3c', '#c09a6a'], props: ['tree', 'bush', 'palm', 'flower', 'tree'] },
  birds:     { from: 55, name: 'Bird Park',        top: '#7ad650', lips: ['#64c03e', '#88dc5c'], cliff: ['#8e867c', '#d6d0c4'], props: ['tree', 'bush', 'flower', 'rock', 'tree'] },
  ice:       { from: 61, name: 'Ice Cream Corner', top: '#ffc4da', lips: ['#ffaac6', '#ffd9e6'], cliff: ['#b8792e', '#f2c27a'], waffle: true, props: ['cone', 'lolly', 'cupcake', 'cane', 'cone'] },
  mix:       { from: 75, name: 'The Grand Mix',    top: '#fff0c4', lips: ['#ffe08a', '#fff7dc'], cliff: ['#e8607f', '#fff4dc', '#9fd8ff'], cake: true, props: ['candle', 'cupcake', 'balloon', 'lolly', 'cupcake'] },
};
const ORDER = ['diner', 'challenge', 'double', 'boost', 'truck', 'birds', 'ice', 'mix'];
const styleOf = n => { let s = STYLES.diner; for (const k of ORDER) if (n >= STYLES[k].from) s = STYLES[k]; return s; };
// landmarks by island
const LANDMARK = { 0: 'diner', 5: 'clock', 10: 'windmills', 13: 'lighthouse', 15: 'truck', 17: 'picnic', 19: 'fountain', 21: 'bigcone', 23: 'waffle', 25: 'cake', 28: 'balloons', 30: 'cake' };

// ---------- small helpers ----------
const C = c => new THREE.Color(c);
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, metalness: 0, flatShading: true, ...o });
const hash = n => { const v = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); };
const noise = (a, b) => Math.sin(a * 1.7 + b * .6) * .5 + Math.sin(a * 3.1 - b * 1.3) * .3 + Math.sin(a * 5.3 + b * 2.1) * .2;
function shadowy(o) { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; }
function radiusAt(a, seed, r) { return r * (1 + .10 * Math.sin(3 * a + seed) + .06 * Math.sin(5 * a + seed * 2) + .035 * Math.sin(9 * a + seed * 3)); }
function lumpy(rTop, rBot, h, seed, rough, segs = 64, hs = 6) {
  const g = new THREE.CylinderGeometry(1, 1, h, segs, hs, false), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), len = Math.hypot(x, z); if (len < 1e-6) continue;
    const a = Math.atan2(z, x), u = (y + h / 2) / h, r = radiusAt(a, seed, rBot + (rTop - rBot) * u) * (1 + rough * noise(a * 3, y * 4));
    p.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r);
  }
  g.computeVertexNormals(); return g;
}
// merge every mesh of a group into one vertex-coloured mesh, so a whole island's scenery is a single draw call
function bake(group) {
  group.updateMatrixWorld(true);
  const pos = [], nor = [], col = [];
  group.traverse(o => {
    if (!o.isMesh) return;
    const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()); g.applyMatrix4(o.matrixWorld);
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal, vc = g.attributes.color, mc = o.material.color;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i));
      if (vc) col.push(vc.getX(i) * mc.r, vc.getY(i) * mc.g, vc.getZ(i) * mc.b); else col.push(mc.r, mc.g, mc.b);
    }
    g.dispose();
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, flatShading: true, side: THREE.DoubleSide }));
  m.castShadow = m.receiveShadow = true; return m;
}
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// ---------- scenery pieces (built into a group, later baked) ----------
function palm(rnd, lean = 1, h = 1.4) {
  const g = new THREE.Group(), pts = [];
  for (let i = 0; i <= 6; i++) { const u = i / 6; pts.push(new THREE.Vector3(lean * .35 * u * u, u * h, 0)); }
  const curve = new THREE.CatmullRomCurve3(pts); g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 10, .06, 6), mat('#a8743e')));
  for (let i = 1; i < 6; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.065, .014, 4, 8), mat('#7a4e22')); r.position.copy(curve.getPoint(i / 6)); r.rotation.x = Math.PI / 2; g.add(r); }
  const tip = curve.getPoint(1), leaf = new THREE.Shape();
  leaf.moveTo(0, 0); leaf.quadraticCurveTo(.25, .12, .75, 0); leaf.quadraticCurveTo(.25, -.04, 0, 0);
  for (let k = 0; k < 8; k++) {
    const lg = new THREE.ShapeGeometry(leaf, 5), p = lg.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, -x * x * .55); }
    lg.computeVertexNormals();
    const m = new THREE.Mesh(lg, mat(k % 2 ? '#3fa82c' : '#58c23a')), pivot = new THREE.Group();
    pivot.position.copy(tip); pivot.rotation.y = k / 8 * Math.PI * 2 + rnd() * .3; m.rotation.set(-Math.PI / 2 + .35, 0, 0); pivot.add(m); g.add(pivot);
  }
  for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(.06, 0), mat('#6b4520')); c.position.set(tip.x + Math.cos(k * 2.1) * .07, tip.y - .06, Math.sin(k * 2.1) * .07); g.add(c); }
  return g;
}
function pine(rnd, s = 1) {
  const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.CylinderGeometry(.05, .07, .3, 6), mat('#6b4520')); t.position.y = .15; g.add(t);
  for (const [y, r, h] of [[.35, .34, .5], [.62, .27, .44], [.86, .19, .38]]) { const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), mat(rnd() < .5 ? '#2f8a3a' : '#3a9a44')); c.position.y = y; g.add(c); }
  g.scale.setScalar(s * (1 + rnd() * .3)); return g;
}
function tree(rnd, s = 1) {
  const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.CylinderGeometry(.05, .07, .45, 6), mat('#7a4e22')); t.position.y = .22; g.add(t);
  for (const [x, y, z, r] of [[0, .62, 0, .3], [-.18, .5, .08, .22], [.18, .52, -.06, .22], [.05, .78, .05, .2]]) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat(rnd() < .5 ? '#4fb83a' : '#62c844')); b.position.set(x, y, z); g.add(b); }
  g.scale.setScalar(s * (1 + rnd() * .25)); return g;
}
function bush(rnd, s = 1, c1 = '#4fb83a', c2 = '#66cc44') {
  const g = new THREE.Group();
  for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.16 * s * (.8 + rnd() * .4), 1), mat(k % 2 ? c1 : c2)); b.position.set((rnd() - .5) * .25 * s, .1 * s + rnd() * .08, (rnd() - .5) * .25 * s); g.add(b); }
  return g;
}
function rock(rnd, s = 1) {
  const g = new THREE.IcosahedronGeometry(.22 * s, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 + rnd() * .3), p.getY(i) * (.6 + rnd() * .3), p.getZ(i) * (1 + rnd() * .3));
  g.computeVertexNormals(); return new THREE.Mesh(g, mat('#9c948a'));
}
function flower(c) {
  const g = new THREE.Group(), st = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .12, 4), mat('#3f8a2c')); st.position.y = .06; g.add(st);
  const h = new THREE.Mesh(new THREE.IcosahedronGeometry(.035, 0), mat(c)); h.position.y = .13; g.add(h); return g;
}
function mushroom(rnd) {
  const g = new THREE.Group(), st = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, .16, 8), mat('#fff4dc')); st.position.y = .08; g.add(st);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(.14, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(rnd() < .6 ? '#e8454f' : '#8c55c4')); cap.position.y = .15; g.add(cap);
  for (let k = 0; k < 4; k++) { const d = new THREE.Mesh(new THREE.IcosahedronGeometry(.022, 0), mat('#ffffff')); const a = k * 1.6; d.position.set(Math.cos(a) * .08, .24, Math.sin(a) * .08); g.add(d); }
  g.scale.setScalar(1 + rnd() * .5); return g;
}
function lolly(rnd) {
  const g = new THREE.Group(), st = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .5, 6), mat('#ffffff')); st.position.y = .25; g.add(st);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .05, 18), mat(['#ff6b9a', '#ffd23a', '#7cd6ff', '#9be27a'][Math.floor(rnd() * 4)], { flatShading: false })); disc.rotation.x = Math.PI / 2; disc.position.y = .6; g.add(disc);
  const sw = new THREE.Mesh(new THREE.TorusGeometry(.09, .018, 6, 18), mat('#ffffff')); sw.position.set(0, .6, .03); g.add(sw); return g;
}
function cane() {
  const g = new THREE.Group(), pts = [];
  for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(u < .7 ? new THREE.Vector3(0, u / .7 * .55, 0) : new THREE.Vector3(.1 - Math.cos((u - .7) / .3 * Math.PI) * .1, .55 + Math.sin((u - .7) / .3 * Math.PI) * .1, 0)); }
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .035, 6), cols = [], p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const red = Math.floor(i / 7 / 2) % 2; const c = red ? C('#e8454f') : C('#ffffff'); cols.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.add(new THREE.Mesh(geo, mat('#ffffff', { vertexColors: true }))); return g;
}
function cone(rnd, s = 1) {
  const g = new THREE.Group(), w = new THREE.Mesh(new THREE.ConeGeometry(.14, .42, 10), mat('#e0a856')); w.rotation.x = Math.PI; w.position.y = .21; g.add(w);
  const c = [['#ffb3c7', '#b9f0d5', '#fff4dc'][Math.floor(rnd() * 3)], ['#ffd1de', '#9fd8ff', '#c8a2ff'][Math.floor(rnd() * 3)]];
  const a = new THREE.Mesh(new THREE.IcosahedronGeometry(.16, 1), mat(c[0])); a.position.y = .48; g.add(a);
  const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.13, 1), mat(c[1])); b.position.y = .66; g.add(b);
  const ch = new THREE.Mesh(new THREE.IcosahedronGeometry(.04, 1), mat('#e5303f')); ch.position.y = .8; g.add(ch);
  g.scale.setScalar(s); return g;
}
function cupcake(rnd) {
  const g = new THREE.Group(), l = new THREE.Mesh(new THREE.CylinderGeometry(.16, .12, .18, 12), mat('#f2c27a')); l.position.y = .09; g.add(l);
  const top = new THREE.Mesh(new THREE.IcosahedronGeometry(.17, 1), mat(['#ffd1de', '#fff4dc', '#c8a2ff', '#b9f0d5'][Math.floor(rnd() * 4)])); top.position.y = .26; top.scale.y = .75; g.add(top);
  const ch = new THREE.Mesh(new THREE.IcosahedronGeometry(.045, 1), mat('#e5303f')); ch.position.y = .4; g.add(ch); return g;
}
function candle(rnd) {
  const g = new THREE.Group(), c = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .5, 10), mat(['#ff9fbf', '#9fd8ff', '#ffd23a'][Math.floor(rnd() * 3)], { flatShading: false })); c.position.y = .25; g.add(c);
  const f = new THREE.Mesh(new THREE.ConeGeometry(.04, .12, 8), mat('#ffb020')); f.position.y = .58; g.add(f); return g;
}
function balloon(rnd) {
  const g = new THREE.Group(), s = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, .7, 3), mat('#5a3215')); s.position.y = .35; g.add(s);
  const b = new THREE.Mesh(new THREE.SphereGeometry(.16, 14, 10), mat(['#ff6b62', '#ffd23a', '#7cd6ff', '#c98bff'][Math.floor(rnd() * 4)], { flatShading: false })); b.position.y = .8; b.scale.y = 1.2; g.add(b); return g;
}
const PROP = { palm: r => palm(r, r() < .5 ? 1 : -1, 1.2 + r() * .4), pine, tree, bush: r => bush(r, 1.1), rock: r => rock(r, 1), mushroom, lolly, cane, cone, cupcake, candle, balloon,
  flower: r => flower(['#ff7a6b', '#ffd23a', '#ffffff', '#c98bff'][Math.floor(r() * 4)]) };

// ---------- landmarks (some have moving parts, kept separate from the baked scenery) ----------
function stripedBox(w, h, d, n, c1, c2) { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(w / n, h, d), mat(i % 2 ? c2 : c1)); b.position.x = -w / 2 + w / n * (i + .5); g.add(b); } return g; }
function signTex(text, bg, fg, glow) {
  return canvasTex(256, 64, q => { q.fillStyle = bg; q.fillRect(0, 0, 256, 64); q.font = '700 40px Fredoka,ui-rounded,system-ui,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; if (glow) { q.shadowColor = glow; q.shadowBlur = 12; } q.fillStyle = fg; q.fillText(text, 128, 34); });
}
function landmark(kind) {
  const g = new THREE.Group(), anim = [];
  if (kind === 'diner') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, .5, .6), mat('#fff4dc')); body.position.y = .25; g.add(body);
    const aw = stripedBox(1.16, .1, .2, 8, '#e8454f', '#ffffff'); aw.position.set(0, .52, .36); aw.rotation.x = .4; g.add(aw);
    for (const x of [-.36, -.12, .2, .42]) { const w = new THREE.Mesh(new THREE.BoxGeometry(.16, .16, .02), mat('#7fd0f2', { metalness: .3, roughness: .2 })); w.position.set(x, .3, .31); g.add(w); }
    const door = new THREE.Mesh(new THREE.BoxGeometry(.16, .3, .02), mat('#c96a3a')); door.position.set(.04, .15, .31); g.add(door);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(.7, .2, .05), new THREE.MeshStandardMaterial({ map: signTex('DINER', '#2b1d33', '#ff9fcf', '#ff5fa8'), emissive: '#ff5fa8', emissiveIntensity: .25 })); sign.position.set(0, .7, .1); g.add(sign);
    const shake = new THREE.Group(); const cup = new THREE.Mesh(new THREE.CylinderGeometry(.12, .08, .3, 12), mat('#ffa8bd')); cup.position.y = .15; shake.add(cup);
    const cream = new THREE.Mesh(new THREE.IcosahedronGeometry(.13, 1), mat('#fff8ef')); cream.position.y = .34; shake.add(cream);
    const cherry = new THREE.Mesh(new THREE.IcosahedronGeometry(.04, 1), mat('#d91f3a')); cherry.position.y = .47; shake.add(cherry); shake.position.set(.42, .5, -.05); g.add(shake);
  } else if (kind === 'clock') {
    const t = new THREE.Mesh(new THREE.BoxGeometry(.42, 1.3, .42), mat('#f6d9a4')); t.position.y = .65; g.add(t);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(.36, .5, 4), mat('#8c55c4')); roof.position.y = 1.55; roof.rotation.y = Math.PI / 4; g.add(roof);
    const face = new THREE.Mesh(new THREE.CircleGeometry(.15, 24), mat('#ffffff', { flatShading: false })); face.position.set(0, 1.05, .215); g.add(face);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(.02, .12, .01), mat('#3b2418')); hand.geometry.translate(0, .05, 0); hand.position.set(0, 1.05, .225); g.add(hand); anim.push(t2 => hand.rotation.z = -t2);
  } else if (kind === 'windmills') {
    for (const x of [-.4, .4]) {
      const w = new THREE.Group(); const tw = new THREE.Mesh(new THREE.CylinderGeometry(.14, .22, .9, 8), mat('#fff4dc')); tw.position.y = .45; w.add(tw);
      const r = new THREE.Mesh(new THREE.ConeGeometry(.2, .25, 8), mat('#e8454f')); r.position.y = 1.02; w.add(r);
      const hub = new THREE.Group(); hub.position.set(0, .85, .2); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.08, .55, .02), mat(k % 2 ? '#ffc928' : '#ffffff')); b.geometry.translate(0, .3, 0); b.rotation.z = k * Math.PI / 2; hub.add(b); }
      w.add(hub); w.position.x = x; g.add(w); anim.push(t2 => hub.rotation.z = t2 * 1.2 + x);
    }
  } else if (kind === 'lighthouse') {
    for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(.2 - i * .025, .22 - i * .025, .32, 16), mat(i % 2 ? '#ffffff' : '#e8454f', { flatShading: false })); s.position.y = .16 + i * .32; g.add(s); }
    const gal = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, .05, 16), mat('#3b4a5a')); gal.position.y = 1.32; g.add(gal);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .2, 12), new THREE.MeshStandardMaterial({ color: '#fff6b0', emissive: '#ffe27a', emissiveIntensity: 1.2 })); lamp.position.y = 1.45; g.add(lamp);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(.17, .22, 16), mat('#3b4a5a')); roof.position.y = 1.66; g.add(roof); anim.push(t2 => lamp.material.emissiveIntensity = .9 + .5 * Math.sin(t2 * 2));
  } else if (kind === 'truck') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.0, .5, .5), mat('#e8454f')); body.position.y = .38; g.add(body);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(.3, .36, .48), mat('#c62832')); cab.position.set(.62, .31, 0); g.add(cab);
    const win = new THREE.Mesh(new THREE.BoxGeometry(.55, .22, .02), mat('#e8edf2')); win.position.set(-.08, .42, .26); g.add(win);
    const aw = stripedBox(.6, .06, .14, 6, '#ffc928', '#ffffff'); aw.position.set(-.08, .58, .3); aw.rotation.x = .5; g.add(aw);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(.6, .14, .04), new THREE.MeshStandardMaterial({ map: signTex('HOT DOGS', '#ffd23a', '#b8232f') })); sign.position.set(-.08, .72, .05); g.add(sign);
    for (const [x, z] of [[-.3, .26], [.45, .26], [-.3, -.26], [.45, -.26]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .08, 14), mat('#3b3b44')); w.rotation.x = Math.PI / 2; w.position.set(x, .12, z); g.add(w); }
  } else if (kind === 'picnic') {
    const top = stripedBox(.7, .04, .4, 7, '#e8454f', '#ffffff'); top.position.y = .32; g.add(top);
    for (const x of [-.28, .28]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.04, .32, .36), mat('#8a5a2b')); l.position.set(x, .16, 0); g.add(l); }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .9, 6), mat('#8a5a2b')); pole.position.y = .45; g.add(pole);
    const um = new THREE.Mesh(new THREE.ConeGeometry(.5, .22, 12), mat('#ff7a6b')); um.position.y = .95; g.add(um);
  } else if (kind === 'fountain') {
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(.5, .55, .16, 24), mat('#c9d2dc', { flatShading: false })); b1.position.y = .08; g.add(b1);
    const w1 = new THREE.Mesh(new THREE.CylinderGeometry(.44, .44, .02, 24), mat('#7fd0f2', { flatShading: false })); w1.position.y = .16; g.add(w1);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, .5, 10), mat('#e6ebf1')); col.position.y = .4; g.add(col);
    const b2 = new THREE.Mesh(new THREE.CylinderGeometry(.22, .14, .08, 18), mat('#c9d2dc')); b2.position.y = .66; g.add(b2);
    const drops = []; for (let k = 0; k < 10; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(.03, 6, 4), mat('#bfeeff', { flatShading: false })); g.add(d); drops.push(d); }
    anim.push(t2 => drops.forEach((d, k) => { const q = (t2 * .8 + k / 10) % 1, a = k * .628; d.position.set(Math.cos(a) * q * .35, .7 + Math.sin(q * Math.PI) * .3 - q * .5, Math.sin(a) * q * .35); }));
  } else if (kind === 'bigcone') {
    const c = cone(() => .3, 2.4); g.add(c); const c2 = cone(() => .7, 1.6); c2.position.set(.6, 0, -.3); g.add(c2);
  } else if (kind === 'waffle') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(.7, .5, .6), mat('#f2c27a')); body.position.y = .25; g.add(body);
    const roof = new THREE.Mesh(new THREE.SphereGeometry(.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#ffb3c7')); roof.position.y = .5; roof.scale.set(1, .7, .9); g.add(roof);
    const ch = new THREE.Mesh(new THREE.IcosahedronGeometry(.07, 1), mat('#e5303f')); ch.position.y = .88; g.add(ch);
    const door = new THREE.Mesh(new THREE.BoxGeometry(.16, .28, .02), mat('#8a5a2b')); door.position.set(0, .14, .31); g.add(door);
  } else if (kind === 'cake') {
    for (const [r, h, y, c] of [[.6, .34, .17, '#ffd1de'], [.44, .3, .5, '#fff4dc'], [.28, .26, .78, '#c7e6ff']]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28), mat(c, { flatShading: false })); t.position.y = y; g.add(t);
      const icing = new THREE.Mesh(new THREE.TorusGeometry(r, .035, 6, 28), mat('#ffffff', { flatShading: false })); icing.rotation.x = Math.PI / 2; icing.position.y = y + h / 2; g.add(icing); }
    const flames = []; for (const x of [-.12, 0, .12]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .2, 8), mat('#ffd23a')); c.position.set(x, 1.0, 0); g.add(c); const f = new THREE.Mesh(new THREE.ConeGeometry(.03, .08, 8), new THREE.MeshStandardMaterial({ color: '#ffb020', emissive: '#ff8a00', emissiveIntensity: 1 })); f.position.set(x, 1.15, 0); g.add(f); flames.push(f); }
    anim.push(t2 => flames.forEach((f, k) => f.scale.y = 1 + .25 * Math.sin(t2 * 9 + k * 2)));
  } else if (kind === 'balloons') {
    const bs = []; for (let k = 0; k < 4; k++) { const b = balloon(() => k / 4); b.position.set((k - 1.5) * .25, .2 + (k % 2) * .2, (k % 2) * .15); g.add(b); bs.push(b); }
    anim.push(t2 => bs.forEach((b, k) => b.position.y = .2 + (k % 2) * .2 + Math.sin(t2 * 1.4 + k) * .06));
  } else if (kind === 'trophy') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(.5, .16, .5), mat('#8a5a2b')); base.position.y = .08; g.add(base);
    const gold = new THREE.MeshStandardMaterial({ color: '#ffcf40', metalness: .7, roughness: .25 });
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(.06, .1, .3, 12), gold); stem.position.y = .31; g.add(stem);
    const cup = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(.05, 0), new THREE.Vector2(.3, .1), new THREE.Vector2(.36, .5), new THREE.Vector2(.34, .52)], 24), gold); cup.position.y = .45; g.add(cup);
    for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(.14, .03, 8, 16, Math.PI), gold); h.position.set(s * .36, .75, 0); h.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(h); }
    anim.push(t2 => g.rotation.y = t2 * .6);
  }
  shadowy(g); return { g, anim };
}

// ---------- level coins ----------
function numberTex(text, fg, ring) {
  return canvasTex(128, 128, q => { q.fillStyle = ring; q.beginPath(); q.arc(64, 64, 62, 0, 7); q.fill(); q.fillStyle = fg; q.beginPath(); q.arc(64, 64, 52, 0, 7); q.fill();
    q.font = '700 ' + (String(text).length > 2 ? 46 : 62) + 'px Fredoka,ui-rounded,system-ui,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineWidth = 10; q.strokeStyle = 'rgba(60,30,5,.85)'; q.strokeText(String(text), 64, 68); q.fillStyle = '#fff'; q.fillText(String(text), 64, 68); });
}
const starShape = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .045 : .1; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return s; })();
function coin(n, state, stars) {
  const g = new THREE.Group(), col = { done: ['#f5b52a', '#c9780c'], current: ['#5fd03a', '#2f8a20'], locked: ['#bdb7ae', '#7a746b'] }[state];
  const side = new THREE.Mesh(new THREE.CylinderGeometry(.26, .26, .1, 36), new THREE.MeshStandardMaterial({ color: col[1], roughness: .35, metalness: .4 })); side.position.y = .05; g.add(side);
  const tex = numberTex(state === 'locked' ? '🔒' : n, col[0], col[1]);
  const face = new THREE.Mesh(new THREE.CircleGeometry(.26, 36).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, roughness: .3, metalness: .25 })); face.position.y = .101; g.add(face);
  if (state === 'done') for (let k = 0; k < 3; k++) { const st = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape, { depth: .025, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: k < stars ? '#ffd23a' : '#d9cdb8', roughness: .4, metalness: k < stars ? .3 : 0 })); st.position.set(-.2 + k * .2, .32 + (k === 1 ? .06 : 0), 0); g.add(st); }
  if (state === 'current') { const glow = new THREE.Mesh(new THREE.RingGeometry(.3, .42, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff7a0', transparent: true, opacity: .6 })); glow.position.y = .02; g.add(glow); g.userData.glow = glow; }
  shadowy(g); g.scale.setScalar(1.3); g.userData.n = n; g.userData.state = state; return g;
}
function chef() {
  const g = new THREE.Group(), white = mat('#ffffff', { flatShading: false }), skin = mat('#fbcba5', { flatShading: false });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.11, .12, 4, 10), white); body.position.y = .2; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.1, 16, 12), skin); head.position.y = .42; g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(.104, 16, 12, 0, Math.PI * 2, 0, Math.PI * .45), mat('#7a4327', { flatShading: false })); hair.position.y = .43; g.add(hair);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .05, 16), mat('#4b86c9', { flatShading: false })); band.position.y = .51; g.add(band);
  for (const [x, r] of [[0, .085], [-.06, .065], [.06, .065]]) { const p = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), white); p.position.set(x, .6, 0); g.add(p); }
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.014, 8, 6), mat('#3a1d10')); e.position.set(s * .035, .43, .09); g.add(e); }
  shadowy(g); g.scale.setScalar(1.3); return g;
}

// ---------- the map ----------
export function create(api) {
  // api: { reached(), best(), level(), top() } read live from the game
  const canvas = document.createElement('canvas');
  Object.assign(canvas.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', zIndex: '0', display: 'none', touchAction: 'none' });
  document.body.insertBefore(canvas, document.body.firstChild);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#3cb6e3'); scene.fog = new THREE.Fog('#5cc6ea', 20, 40);
  const camera = new THREE.PerspectiveCamera(42, 1, .1, 80);
  scene.add(new THREE.HemisphereLight('#dff6ff', '#4a7a3a', 1.1));
  const sun = new THREE.DirectionalLight('#fff2d6', 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 12, bottom: -12, near: 1, far: 50 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; scene.add(sun, sun.target);

  // sea that travels with the camera
  const seaGeo = new THREE.PlaneGeometry(70, 70, 70, 70); seaGeo.rotateX(-Math.PI / 2); const seaBase = seaGeo.attributes.position.array.slice();
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({ color: '#2fb3e0', roughness: .25, metalness: .05, flatShading: true, transparent: true, opacity: .96 })); sea.receiveShadow = true; scene.add(sea);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(70, 70).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#1b6e9a' })); floor.position.y = -1.6; scene.add(floor);
  const clouds = []; for (let i = 0; i < 4; i++) { const c = new THREE.Group(); for (let k = 0; k < 5; k++) { const p = new THREE.Mesh(new THREE.SphereGeometry(.35 + hash(i * 9 + k) * .3, 12, 10), new THREE.MeshStandardMaterial({ color: '#fff', transparent: true, opacity: .92, roughness: 1 })); p.position.set(k * .45 - .9, hash(k + i) * .2, hash(k * 3 + i) * .3); c.add(p); } c.userData.dx = hash(i * 5) * 12 - 6; c.userData.dz = i * 9; c.scale.setScalar(.8); scene.add(c); clouds.push(c); }

  // where things are
  const isleOf = n => Math.floor((n - 1) / PER);
  const isleX = k => (k % 2 ? -.55 : .55);
  const isleZ = k => -k * SP;
  const isleR = k => 2.15 + hash(k * 7) * .2;
  const flip = k => (k % 2 ? -1 : 1);
  const NODE = [[-.95, .85], [.95, .1], [-.15, -.85]];
  const nodePos = n => { const k = isleOf(n), j = (n - 1) % PER, f = flip(k); return [isleX(k) + NODE[j][0] * f, isleZ(k) + NODE[j][1]]; };

  const built = new Map(); let coins = [], anims = [], chefObj = null;
  function seeded(k) { let s = (k * 7919 + 13) % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  function buildIsland(k) {
    const n0 = k * PER + 1, S = styleOf(n0), R = isleR(k), seed = k * 1.7 + .4, rnd = seeded(k), g = new THREE.Group(); g.position.set(isleX(k), 0, isleZ(k));
    const local = { coins: [], anims: [] };
    // shallows, beach, cliff, top
    const sh = new THREE.Mesh(lumpy(R * 1.32, R * 1.4, .12, seed, 0), new THREE.MeshStandardMaterial({ color: '#7fe0f0', transparent: true, opacity: .55, roughness: .3 })); sh.position.y = -.03; g.add(sh);
    const beach = new THREE.Mesh(lumpy(R * 1.12, R * 1.24, .22, seed, .02), mat('#f3dca0')); beach.position.y = .02; beach.receiveShadow = true; g.add(beach);
    const cg = lumpy(R * .98, R * 1.06, 1.25, seed, S.waffle || S.cake ? .015 : .045, 72, 10), cp = cg.attributes.position, cols = [];
    for (let i = 0; i < cp.count; i++) {
      const y = cp.getY(i), x = cp.getX(i), z = cp.getZ(i); let c;
      if (S.cake) { const b = Math.floor((y + .62) / 1.25 * 4.999); c = C(S.cliff[b % 3]); }
      else if (S.waffle) { const a = Math.atan2(z, x), grid = (Math.abs(Math.sin(a * 22)) < .25 || Math.abs(Math.sin(y * 16)) < .25); c = C(S.cliff[1]).lerp(C(S.cliff[0]), grid ? .8 : .1); }
      else { const band = Math.sin(y * 9 + noise(x, z) * 2) * .5 + .5; c = C(S.cliff[0]).lerp(C(S.cliff[1]), band * .55); }
      cols.push(c.r, c.g, c.b);
    }
    cg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const cliff = new THREE.Mesh(cg, mat('#ffffff', { vertexColors: true })); cliff.position.y = .75; shadowy(cliff); g.add(cliff);
    const top = new THREE.Mesh(lumpy(R * 1.02, R * 1.0, .18, seed, .015), mat(S.top)); top.position.y = TOP - .1; shadowy(top); g.add(top);
    // scenery, baked into one mesh: hanging turf or frosting drips, the path, plants
    const deco = new THREE.Group();
    for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2, r = radiusAt(a, seed, R); const lip = new THREE.Mesh(S.cake || S.waffle ? new THREE.CapsuleGeometry(.07, .12 + rnd() * .2, 3, 6) : new THREE.ConeGeometry(.09 + rnd() * .05, .22 + rnd() * .18, 5), mat(S.lips[i % 2]));
      lip.position.set(Math.cos(a) * r, TOP - .24, Math.sin(a) * r); if (!(S.cake || S.waffle)) lip.rotation.x = Math.PI; deco.add(lip); }
    const pts = []; for (let j = 0; j < PER; j++) { const [x, z] = nodePos(n0 + j); pts.push(new THREE.Vector3(x - isleX(k), TOP + .005, z - isleZ(k))); }
    // the path runs on to the bridges at both ends of the island
    const edge = (tx, tz) => { const a = Math.atan2(tz, tx), r = radiusAt(a, seed, R) * .97; return new THREE.Vector3(Math.cos(a) * r, TOP + .005, Math.sin(a) * r); };
    const prevE = k > 0 ? edge(isleX(k - 1) - isleX(k), isleZ(k - 1) - isleZ(k)) : null, nextE = edge(isleX(k + 1) - isleX(k), isleZ(k + 1) - isleZ(k));
    const pathPts = [...(prevE ? [prevE] : []), ...pts, nextE];
    const curve = new THREE.CatmullRomCurve3(pathPts);
    for (let i = 0; i <= 56; i++) { const q = curve.getPoint(i / 56); const s2 = new THREE.Mesh(new THREE.CylinderGeometry(.11, .12, .03, 7), mat(i % 2 ? '#f1dcae' : '#e6cc98')); s2.position.copy(q); deco.add(s2); }
    // plants in free spots, away from the path and coins
    const spots = [];
    const lm = LANDMARK[k] || (n0 <= 100 && n0 + PER > 100 ? 'trophy' : null), lmPos = lm ? [-flip(k) * 1.1, .35] : null;
    for (let tries = 0; tries < 80 && spots.length < 12; tries++) {
      const a = rnd() * Math.PI * 2, r = (.35 + rnd() * .55) * R * .92, x = Math.cos(a) * r, z = Math.sin(a) * r;
      let ok = true; for (let i = 0; i <= 30; i++) { const q = curve.getPoint(i / 30); if (Math.hypot(q.x - x, q.z - z) < .42) { ok = false; break; } }
      if (ok && lmPos && Math.hypot(x - lmPos[0], z - lmPos[1]) < .9) ok = false;
      for (const s2 of spots) if (Math.hypot(s2[0] - x, s2[1] - z) < .45) ok = false;
      if (ok) spots.push([x, z]);
    }
    spots.forEach(([x, z], i) => { const kind = S.props[i % S.props.length], p = PROP[kind](rnd); p.position.set(x, TOP, z); p.rotation.y = rnd() * 6; deco.add(p); });
    for (let i = 0; i < 10; i++) { const a = rnd() * 6.28, r = rnd() * R * .85, x = Math.cos(a) * r, z = Math.sin(a) * r; let ok = true; for (let q = 0; q <= 20; q++) { const c = curve.getPoint(q / 20); if (Math.hypot(c.x - x, c.z - z) < .3) ok = false; } if (ok) { const f = PROP.flower(rnd); f.position.set(x, TOP, z); deco.add(f); } }
    g.add(bake(deco)); deco.traverse(o => o.geometry && o.geometry.dispose());
    // a landmark with its moving parts
    if (lm) { const L = landmark(lm); L.g.position.set(lmPos[0], TOP, lmPos[1]); L.g.rotation.y = flip(k) * .35; g.add(L.g); local.anims.push(...L.anim); }
    // a signpost where an area begins
    const zoneStart = ORDER.map(z => STYLES[z]).find(s2 => s2.from >= n0 && s2.from < n0 + PER);
    if (zoneStart) { const sg = new THREE.Group(); const post = new THREE.Mesh(new THREE.CylinderGeometry(.04, .05, .7, 6), mat('#6b3f1c')); post.position.y = .35; sg.add(post);
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.1, .26, .05), new THREE.MeshStandardMaterial({ map: canvasTex(512, 120, q => { q.fillStyle = '#fff4dc'; q.fillRect(0, 0, 512, 120); q.strokeStyle = '#5a2e1c'; q.lineWidth = 10; q.strokeRect(5, 5, 502, 110); q.font = '700 58px Fredoka,ui-rounded,system-ui,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#3b2418'; q.fillText(zoneStart.name, 256, 64); }) }));
      board.position.y = .68; sg.add(board); sg.position.set(flip(k) * 1.15, TOP, .95); sg.rotation.y = -flip(k) * .25; shadowy(sg); g.add(sg); }
    // rope bridge to the next island
    {
      const a = edge(isleX(k + 1) - isleX(k), isleZ(k + 1) - isleZ(k)); const bx = isleX(k + 1) - isleX(k), bz = isleZ(k + 1) - isleZ(k), Rn = isleR(k + 1), sn = (k + 1) * 1.7 + .4;
      const an = Math.atan2(-bz, -bx), b = new THREE.Vector3(bx + Math.cos(an) * radiusAt(an, sn, Rn) * .97, TOP + .005, bz + Math.sin(an) * radiusAt(an, sn, Rn) * .97);
      const br = new THREE.Group(), n = 14, ang = Math.atan2(b.x - a.x, b.z - a.z);
      for (let i = 0; i <= n; i++) { const u = i / n, p = a.clone().lerp(b, u); p.y -= Math.sin(u * Math.PI) * .22; const pl = new THREE.Mesh(new THREE.BoxGeometry(.44, .04, .1), mat(i % 2 ? '#c9905a' : '#b47a46')); pl.position.copy(p); pl.rotation.y = ang; br.add(pl); }
      for (const s2 of [-.21, .21]) { const rp = []; for (let i = 0; i <= 14; i++) { const u = i / 14, p = a.clone().lerp(b, u); p.y += .2 - Math.sin(u * Math.PI) * .24; p.x += Math.cos(ang) * s2; p.z -= Math.sin(ang) * s2; rp.push(p); }
        br.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp), 18, .014, 5), mat('#5a3215')));
        for (const p of [a, b]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(.03, .035, .3, 6), mat('#6b3f1c')); post.position.set(p.x + Math.cos(ang) * s2, p.y + .1, p.z - Math.sin(ang) * s2); br.add(post); } }
      g.add(bake(br)); br.traverse(o => o.geometry && o.geometry.dispose());
    }
    // waterfalls off some islands
    if (k % 3 === 1) { const a = flip(k) > 0 ? .6 : 2.5, r = radiusAt(a, seed, R) * 1.07, fall = new THREE.Mesh(new THREE.PlaneGeometry(.38, 1.45), new THREE.MeshStandardMaterial({ map: fallTex, transparent: true, opacity: .92, roughness: .2 }));
      fall.position.set(Math.cos(a) * r, .75, Math.sin(a) * r); fall.lookAt(Math.cos(a) * 9 + g.position.x, .75, Math.sin(a) * 9 + g.position.z); fall.rotation.set(0, Math.atan2(Math.cos(a), Math.sin(a)), 0); g.add(fall); }
    // coins (with the chef beside the current level)
    const reached = api.reached(), best = api.best();
    for (let j = 0; j < PER; j++) { const n = n0 + j; if (n > api.top()) break; const [x, z] = nodePos(n), st = n < reached ? 'done' : n === reached ? 'current' : 'locked';
      const c = coin(n, st, best[n] || 0); c.position.set(x - isleX(k), TOP, z - isleZ(k)); g.add(c); local.coins.push(c);
      if (st === 'current') { const ch = chef(); ch.position.set(c.position.x + .42 * flip(k), TOP, c.position.z + .15); ch.rotation.y = -.5 * flip(k); g.add(ch); local.chef = ch; } }
    scene.add(g); return { g, ...local, key: reached + ':' + JSON.stringify(best) };
  }
  function dropIsland(k) { const I = built.get(k); if (!I) return; scene.remove(I.g); I.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); built.delete(k); }

  const fallTex = canvasTex(32, 128, q => { const gr = q.createLinearGradient(0, 0, 32, 0); gr.addColorStop(0, '#e8fbff'); gr.addColorStop(1, '#7fd0f2'); q.fillStyle = gr; q.fillRect(0, 0, 32, 128); q.strokeStyle = 'rgba(255,255,255,.9)'; q.lineWidth = 3; for (let i = 0; i < 10; i++) { const x = hash(i) * 32, y = hash(i * 3) * 128; q.beginPath(); q.moveTo(x, y); q.lineTo(x, y + 18); q.stroke(); } });
  fallTex.wrapS = fallTex.wrapT = THREE.RepeatWrapping;

  // scrolling along the chain: s is the distance travelled from the first island
  const lastIsle = () => isleOf(api.top());
  let s = 0, vel = 0; const maxS = () => lastIsle() * SP;
  const clampS = v => Math.max(-1.5, Math.min(maxS() + 1, v));
  function focus(n) { s = clampS(isleOf(n) * SP + 1.4); vel = 0; }
  function target() { const k = Math.max(0, Math.min(lastIsle(), Math.floor(s / SP))), u = Math.max(0, Math.min(1, s / SP - k)); const xx = isleX(k) + (isleX(k + 1) - isleX(k)) * (u * u * (3 - 2 * u)); return new THREE.Vector3(xx * .6, .9, -s); }
  function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < .7 ? 44 : 36; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();

  let t0 = performance.now(), shownKey = '';
  function render() {
    const t = (performance.now() - t0) / 1000;
    if (Math.abs(vel) > .01) { s = clampS(s + vel / 60); vel *= .93; }
    const tg = target(), dist = 16.5, pitch = .95, sway = Math.sin(t * .25) * .06;
    camera.position.set(tg.x + Math.sin(sway) * dist * Math.cos(pitch), tg.y + Math.sin(pitch) * dist, tg.z + Math.cos(sway) * dist * Math.cos(pitch)); camera.lookAt(tg);
    sun.position.set(tg.x - 8, 14, tg.z + 6); sun.target.position.copy(tg);
    // build islands near the camera, drop far ones, rebuild if progress changed
    const key = api.reached() + ':' + JSON.stringify(api.best()); if (key !== shownKey) { for (const k of [...built.keys()]) dropIsland(k); shownKey = key; }
    const kc = Math.round(s / SP);
    // build at most one island per frame, nearest first, so scrolling never stutters
    const want = []; for (let k = Math.max(0, kc - 1); k <= Math.min(lastIsle(), kc + 3); k++) if (!built.has(k)) want.push(k);
    want.sort((p, q) => Math.abs(p - s / SP) - Math.abs(q - s / SP)); if (want.length) built.set(want[0], buildIsland(want[0]));
    for (const k of [...built.keys()]) if (k < kc - 3 || k > kc + 5) dropIsland(k);
    // animation
    sea.position.set(Math.round(tg.x / 2) * 2, 0, Math.round(tg.z / 2) * 2); floor.position.x = sea.position.x; floor.position.z = sea.position.z;
    const p = seaGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = seaBase[i * 3] + sea.position.x, z = seaBase[i * 3 + 2] + sea.position.z; p.setY(i, Math.sin(x * .9 + t * 1.2) * .04 + Math.sin(z * 1.3 + t * .9) * .035); } p.needsUpdate = true; seaGeo.computeVertexNormals();
    fallTex.offset.y = -t * 1.2;
    for (const I of built.values()) {
      for (const f of I.anims) f(t);
      for (const c of I.coins) { if (c.userData.state === 'current') { c.position.y = TOP + .06 + Math.sin(t * 3) * .05; const gl = c.userData.glow; gl.material.opacity = .4 + .25 * Math.sin(t * 4); gl.scale.setScalar(1 + .08 * Math.sin(t * 4)); } }
      if (I.chef) I.chef.position.y = TOP + Math.abs(Math.sin(t * 3)) * .06;
    }
    clouds.forEach((c, i) => { c.position.set(((c.userData.dx + t * .2 * (1 + i * .3)) % 16) - 8, 6.5 + i * .3, tg.z - 6 - ((c.userData.dz + s * .3) % 30)); });
    renderer.render(scene, camera);
  }
  const ray = new THREE.Raycaster();
  function pick(clientX, clientY) {
    ray.setFromCamera(new THREE.Vector2(clientX / innerWidth * 2 - 1, -(clientY / innerHeight) * 2 + 1), camera);
    const all = []; for (const I of built.values()) all.push(...I.coins);
    const hit = ray.intersectObjects(all, true)[0];
    if (hit) { let o = hit.object; while (o && !o.userData.n) o = o.parent; if (o) return o.userData.n; }
    // a near miss still counts: the coin whose centre is closest on screen, within about a fingertip
    let bestN = 0, bestD = 46; const v = new THREE.Vector3();
    for (const c of all) { c.getWorldPosition(v); v.project(camera); const sx = (v.x + 1) / 2 * innerWidth, sy = (1 - v.y) / 2 * innerHeight, d = Math.hypot(sx - clientX, sy - clientY); if (d < bestD) { bestD = d; bestN = c.userData.n; } }
    return bestN;
  }
  return {
    show(n) { canvas.style.display = 'block'; resize(); focus(n); },
    hide() { canvas.style.display = 'none'; },
    render, pick,
    drag(dyPixels) { s = clampS(s + dyPixels * .028); },
    fling(vPixelsPerSec) { vel = vPixelsPerSec * .028; },
    stop() { vel = 0; },
    scrollBy(d) { s = clampS(s + d * .01); },
  };
}
