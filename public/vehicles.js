// Véhicules : stats + modèles 3D.
// Taxi, 4x4, GT, pick-up et monster truck : modèles « Car Kit » de Kenney (CC0, kenney.nl),
// embarqués en local (public/models/) et convertis en couleurs par sommet au chargement
// pour partager le style low-poly du décor et permettre la teinte couleur-joueur.
// Benskin, bus et buggy : modèles procéduraux détaillés.
// Si les GLB ne sont pas encore chargés (ou indisponibles), on retombe sur les formes procédurales.
import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { pilotHead } from './pilots.js';

// vmax / accel / turn / mass / grass (pénalité hors piste : 1 = normale, plus bas = moins pénalisé)
export const VEHICLES = [
  { id: 'taxi',    name: 'Taxi jaune',     desc: 'Le roi de Yaoundé. Équilibré, fiable.',          vmax: 1.00, accel: 1.00, turn: 1.00, mass: 1.00, grass: 1.0, r: 13, len: 26 },
  { id: 'benskin', name: 'Benskin',        desc: 'Moto-taxi. Nerveuse, se faufile, mais légère.',   vmax: 0.96, accel: 1.35, turn: 1.35, mass: 0.45, grass: 1.1, r: 9,  len: 20 },
  { id: 'bus',     name: 'Bus de voyage',  desc: 'Lent au départ, mais pousse tout le monde.',      vmax: 0.92, accel: 0.70, turn: 0.72, mass: 2.30, grass: 1.0, r: 17, len: 40 },
  { id: 'v8',      name: '4x4 Prestige',   desc: 'Lourd, stable, passe partout.',                   vmax: 1.00, accel: 0.90, turn: 0.85, mass: 1.60, grass: 0.55, r: 14, len: 28 },
  { id: 'buggy',   name: 'Buggy',          desc: 'Agile, adore le sable et l\'herbe.',              vmax: 1.00, accel: 1.12, turn: 1.12, mass: 0.80, grass: 0.45, r: 12, len: 24 },
  { id: 'gt',      name: 'Sportive GT',    desc: 'La plus rapide… sur l\'asphalte uniquement.',      vmax: 1.16, accel: 1.00, turn: 0.92, mass: 0.95, grass: 1.6, r: 13, len: 27 },
  { id: 'pickup',  name: 'Pick-up',        desc: 'Solide et polyvalent.',                           vmax: 0.98, accel: 0.92, turn: 0.90, mass: 1.40, grass: 0.75, r: 14, len: 30 },
  { id: 'monster', name: 'Monster Truck',  desc: 'Écrase tout, se moque de la piste.',              vmax: 0.90, accel: 0.82, turn: 0.78, mass: 1.95, grass: 0.30, r: 15, len: 28 },
];

// ---------- aides procédurales ----------
const mat = (c, extra = {}) => new THREE.MeshLambertMaterial({ color: c, ...extra });
const box = (w, h, d, m, x = 0, y = 0, z = 0) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z); b.castShadow = true; return b;
};
const cyl = (r, h, m, x = 0, y = 0, z = 0, seg = 10) => {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m);
  c.position.set(x, y, z); c.castShadow = true; return c;
};
// tube orienté : cylindre couché le long de X puis tourné
const tube = (r, len, m, x, y, z, rotY = 0, rotZ = 0) => {
  const c = cyl(r, len, m, x, y, z, 7);
  c.rotation.set(0, rotY, Math.PI / 2 + rotZ);
  return c;
};

// Axes : X = avant du véhicule, Y = haut, Z = côté
function wheel(r, w, x, z, dark) {
  const g = new THREE.Group();          // braquage (rotation.y)
  const s = new THREE.Group();          // roulement (rotation.z)
  const t = cyl(r, w, dark, 0, 0, 0, 12); t.rotation.x = Math.PI / 2; s.add(t);
  const rim = cyl(r * 0.55, w + 0.4, mat(0xcccccc), 0, 0, 0, 6); rim.rotation.x = Math.PI / 2; s.add(rim);
  g.add(s);
  g.position.set(x, r, z);
  g.userData.spin = s; g.userData.r = r; g.userData.front = x > 0;
  return g;
}

// ================= MODÈLES KENNEY (CC0) =================
// carrosserie légèrement brillante (reflet du soleil) : contraste voulu avec le décor mat
const vcMat = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x4a4436, shininess: 48 });
const TINT = { taxi: false, v8: true, gt: true, pickup: true, monster: true };   // le taxi garde son jaune iconique
const TPL = {};
let tplReady = false, readyCbs = [];
export const onVehiclesReady = cb => { if (tplReady) cb(); else readyCbs.push(cb); };

const sampCache = new WeakMap();
function texSampler(img) {
  if (sampCache.has(img)) return sampCache.get(img);
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
  const c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(img, 0, 0);
  const data = c.getImageData(0, 0, cv.width, cv.height).data;
  const fn = (u, v) => {
    const x = Math.min(cv.width - 1, Math.max(0, Math.floor(u * cv.width)));
    const y = Math.min(cv.height - 1, Math.max(0, Math.floor(v * cv.height)));
    const i = (y * cv.width + x) * 4;
    return [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255];
  };
  sampCache.set(img, fn);
  return fn;
}

// géométrie GLB -> géométrie transformée + couleurs par sommet échantillonnées dans la palette
function toVertexColors(geo, M, sample) {
  const g = geo.clone();
  g.applyMatrix4(M);
  const uv = g.attributes.uv, n = g.attributes.position.count;
  const colors = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const s = sample(uv.getX(i), uv.getY(i));
    c.setRGB(s[0], s[1], s[2], THREE.SRGBColorSpace);
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.deleteAttribute('uv');
  return g;
}

// repère la couleur de la carrosserie (la « peinture ») pour pouvoir la remplacer.
// On prend la couleur couvrant la plus grande SURFACE : compter les sommets favoriserait
// à tort les petits détails denses (pare-chocs, calandres).
function paintMask(g) {
  const col = g.attributes.color, pos = g.attributes.position, idx = g.index, n = col.count;
  const key = i => (Math.round(col.getX(i) * 50) << 12) | (Math.round(col.getY(i) * 50) << 6) | Math.round(col.getZ(i) * 50);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  const area = new Map(), tris = (idx ? idx.count : n) / 3;
  for (let t = 0; t < tris; t++) {
    const a = idx ? idx.getX(t * 3) : t * 3, b = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, c = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
    A.fromBufferAttribute(pos, a); B.fromBufferAttribute(pos, b); C.fromBufferAttribute(pos, c);
    const ar = B.sub(A).cross(C.sub(A)).length() / 2;
    const k = key(a);
    area.set(k, (area.get(k) || 0) + ar);
  }
  // score = surface × saturation × luminosité : écarte vitres (ternes) et châssis (sombre),
  // qui couvrent de grandes surfaces mais ne sont pas la peinture
  let best = 0, bs = 0;
  for (const [k, v] of area) {
    const r = (k >> 12) / 50, gg = ((k >> 6) & 63) / 50, b = (k & 63) / 50;
    const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
    const sat = mx > 0 ? (mx - mn) / mx : 0;
    const score = v * (0.08 + sat) * Math.sqrt(mx);
    if (score > bs) { bs = score; best = k; }
  }
  const pr = (best >> 12) / 50, pg = ((best >> 6) & 63) / 50, pb = (best & 63) / 50;
  // la carrosserie est en deux tons : on retient toutes les nuances de la même teinte,
  // avec leur facteur de luminosité, pour préserver le modelé au moment de la recoloration
  const hueOf = (r, g, b) => {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    if (!d) return 0;
    let h = mx === r ? (g - b) / d : mx === g ? 2 + (b - r) / d : 4 + (r - g) / d;
    return ((h / 6) % 1 + 1) % 1;
  };
  const hp = hueOf(pr, pg, pb), vp = Math.max(pr, pg, pb) || 1;
  const mi = [], mf = [];
  for (let i = 0; i < n; i++) {
    const r = col.getX(i), g = col.getY(i), b = col.getZ(i);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    const sat = mx > 0 ? (mx - mn) / mx : 0;
    let dh = Math.abs(hueOf(r, g, b) - hp); dh = Math.min(dh, 1 - dh);
    if (sat > 0.25 && mx > 0.1 && dh < 0.06) { mi.push(i); mf.push(mx / vp); }
  }
  return { idx: mi, f: mf };
}

// Les voitures Kenney regardent vers +Z ; notre convention est X = avant.
function bakeCar(gltf, len) {
  let body = null; const wheelMeshes = [];
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o => { if (o.isMesh) { if (o.name === 'body') body = o; else if (o.name.startsWith('wheel')) wheelMeshes.push(o); } });
  const sample = texSampler(body.material.map.image);
  body.geometry.computeBoundingBox();
  const bb = body.geometry.boundingBox, s = len / (bb.max.z - bb.min.z);
  const M = new THREE.Matrix4().makeScale(s, s, s).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2));
  const bodyGeo = toVertexColors(body.geometry, new THREE.Matrix4().multiplyMatrices(M, body.matrixWorld), sample);
  bodyGeo.computeBoundingBox();
  const wheels = wheelMeshes.map(w => {
    const p = w.getWorldPosition(new THREE.Vector3()).applyMatrix4(M);
    const Mw = w.matrixWorld.clone().setPosition(0, 0, 0);
    const geo = toVertexColors(w.geometry, new THREE.Matrix4().multiplyMatrices(M, Mw), sample);
    geo.computeBoundingBox();
    const r = (geo.boundingBox.max.y - geo.boundingBox.min.y) / 2;
    return { geo, x: p.x, y: p.y, z: p.z, r, front: w.name.includes('front') };
  });
  return { bodyGeo, mask: paintMask(bodyGeo), wheels, roofY: bodyGeo.boundingBox.max.y };
}

// Monster truck : caisse de pick-up surélevée sur des roues de tracteur géantes
function bakeMonster(truckGltf, wheelGltf) {
  const base = bakeCar(truckGltf, 28);
  let wm = null; wheelGltf.scene.traverse(o => { if (o.isMesh && !wm) wm = o; });
  const sample = texSampler(wm.material.map.image);
  const rBig = 6.5, sw = rBig / 0.44;
  const Mw = new THREE.Matrix4().makeScale(sw, sw, sw).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2));
  const wgeo = toVertexColors(wm.geometry, Mw, sample);
  const lift = 5.5;
  const bodyGeo = base.bodyGeo.clone(); bodyGeo.translate(0, lift, 0); bodyGeo.computeBoundingBox();
  const wheels = base.wheels.map(w => ({ geo: wgeo, x: w.x * 1.05, y: rBig, z: Math.sign(w.z) * (Math.abs(w.z) + 2), r: rBig, front: w.front }));
  return { bodyGeo, mask: base.mask, wheels, roofY: bodyGeo.boundingBox.max.y };
}

// ================= MODÈLES TURBO 237 (Blender, faits pour le projet) =================
// public/models/vehicles/<id>.glb : un objet « body » + des roues « wheel_fl/fr/rl/rr » (moto : wheel_f/r)
// dont l'origine est le centre de roue. Avant = +X. Le matériau « paint » prend la couleur du joueur.
function bakePremium(gltf, len) {
  gltf.scene.updateMatrixWorld(true);
  const wheelNodes = [], inWheel = new Set();
  gltf.scene.traverse(o => { if (/^wheel_(fl|fr|rl|rr|f|r)$/.test(o.name)) { wheelNodes.push(o); o.traverse(c => inWheel.add(c)); } });
  let headNode = null; gltf.scene.traverse(o => { if (o.name === 'pilot_head') { headNode = o; o.traverse(c => inWheel.add(c)); } });   // tête du pilote : remplaçable
  const bodyMeshes = []; gltf.scene.traverse(o => { if (o.isMesh && !inWheel.has(o)) bodyMeshes.push(o); });
  if (!bodyMeshes.length || wheelNodes.length < 2) throw new Error('structure inattendue');
  // fusion : positions + normales + couleur du matériau par sommet ; renvoie aussi les sommets « paint »
  const merge = (meshes, matOf) => {
    const pos = [], nor = [], col = [], paint = [];
    for (const m of meshes) {
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      g.applyMatrix4(matOf(m)); if (!g.attributes.normal) g.computeVertexNormals();
      const P = g.attributes.position, Nn = g.attributes.normal, c = m.material.color, isPaint = m.material.name === 'paint';
      for (let i = 0; i < P.count; i++) {
        if (isPaint) paint.push(pos.length / 3);
        pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(Nn.getX(i), Nn.getY(i), Nn.getZ(i)); col.push(c.r, c.g, c.b);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeBoundingBox();
    return { g, paint };
  };
  const box = new THREE.Box3(); for (const m of bodyMeshes) box.expandByObject(m);
  const sc = len / (box.max.x - box.min.x), S = new THREE.Matrix4().makeScale(sc, sc, sc);
  const body = merge(bodyMeshes, m => new THREE.Matrix4().multiplyMatrices(S, m.matrixWorld));
  const roofY = body.g.boundingBox.max.y, C = body.g.attributes.color, Y = body.g.attributes.position;
  // léger assombrissement vers le bas de caisse : assoit le véhicule sur la piste
  const shade = i => 0.74 + 0.26 * Math.min(1, Math.max(0, Y.getY(i) / (roofY * 0.45)));
  const isPaint = new Uint8Array(C.count); for (const i of body.paint) isPaint[i] = 1;
  const f = body.paint.map(shade);
  for (let i = 0; i < C.count; i++) if (!isPaint[i]) { const k = shade(i); C.setXYZ(i, C.getX(i) * k, C.getY(i) * k, C.getZ(i) * k); }
  const wheels = wheelNodes.map(n => {
    const c = n.getWorldPosition(new THREE.Vector3()).multiplyScalar(sc), ms = []; n.traverse(o => { if (o.isMesh) ms.push(o); });
    const inv = new THREE.Matrix4().makeTranslation(-c.x / sc, -c.y / sc, -c.z / sc);
    const w = merge(ms, m => new THREE.Matrix4().multiplyMatrices(S, new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)));
    const bb = w.g.boundingBox, r = (bb.max.y - bb.min.y) / 2;
    return { geo: w.g, paint: w.paint, x: c.x, y: c.y, z: c.z, r, front: /^wheel_f/.test(n.name) };
  });
  let head = null;
  if (headNode) {
    const c = headNode.getWorldPosition(new THREE.Vector3()), ms = []; headNode.traverse(o => { if (o.isMesh) ms.push(o); });
    const inv = new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z);
    const h = merge(ms, m => new THREE.Matrix4().multiplyMatrices(S, new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)));
    head = { geo: h.g, paint: h.paint, x: c.x * sc, y: c.y * sc, z: c.z * sc, sc };
  }
  return { premium: true, bodyGeo: body.g, mask: { idx: body.paint, f }, wheels, roofY, head };
}

(function loadModels() {
  if (typeof document === 'undefined') return;
  const loader = new GLTFLoader();
  const get = url => new Promise((res, rej) => loader.load(url, res, undefined, rej));
  const names = ['taxi', 'suv-luxury', 'race', 'truck', 'wheel-tractor-dark-back'];
  const kenney = Promise.all(names.map(n => get('models/' + n + '.glb').then(g => [n, g])))
    .then(entries => {
      const glb = Object.fromEntries(entries);
      TPL.taxi = bakeCar(glb['taxi'], 26);
      TPL.v8 = bakeCar(glb['suv-luxury'], 28);
      TPL.gt = bakeCar(glb['race'], 27);
      TPL.pickup = bakeCar(glb['truck'], 30);
      TPL.monster = bakeMonster(glb['truck'], glb['wheel-tractor-dark-back']);
    })
    .catch(e => console.warn('Modèles CC0 indisponibles — formes procédurales utilisées.', e));
  // les modèles du projet remplacent les précédents quand ils existent (sinon on garde l'ancien, sans erreur)
  const PREM = {};
  const premium = Promise.all(VEHICLES.map(v => get('models/vehicles/' + v.id + '.glb').then(g => { PREM[v.id] = bakePremium(g, v.len); }).catch(() => {})));
  Promise.all([kenney, premium]).then(() => { Object.assign(TPL, PREM); tplReady = true; readyCbs.forEach(cb => cb()); readyCbs = []; });
})();

function buildFromTemplate(tpl, v, colorHex, pilot) {
  const g = new THREE.Group();
  let geo = tpl.bodyGeo;
  if ((tpl.premium || TINT[v.id]) && tpl.mask.idx.length) {
    geo = geo.clone();
    const col = new THREE.Color(colorHex), a = geo.attributes.color;
    for (let j = 0; j < tpl.mask.idx.length; j++) {
      const i = tpl.mask.idx[j], f = tpl.mask.f[j];
      a.setXYZ(i, Math.min(1, col.r * f), Math.min(1, col.g * f), Math.min(1, col.b * f));
    }
  }
  const bm = new THREE.Mesh(geo, vcMat); bm.castShadow = true; g.add(bm);
  const wheels = [];
  for (const w of tpl.wheels) {
    const grp = new THREE.Group(), s = new THREE.Group();
    let wg = w.geo;
    if (w.paint && w.paint.length) {                       // enjoliveurs à la couleur du joueur
      wg = wg.clone(); const wc = new THREE.Color(colorHex), wa = wg.attributes.color;
      for (const i of w.paint) wa.setXYZ(i, wc.r, wc.g, wc.b);
    }
    const m = new THREE.Mesh(wg, vcMat); m.castShadow = true; s.add(m);
    grp.add(s); grp.position.set(w.x, w.y, w.z);
    grp.userData.spin = s; grp.userData.r = w.r; grp.userData.front = w.front;
    g.add(grp); wheels.push(grp);
  }
  if (tpl.head) {                                          // benskin, buggy : on voit le pilote choisi
    const h = tpl.head; let hm = pilotHead(pilot | 0, colorHex);
    if (hm) hm.scale.setScalar(h.sc);
    else {                                                 // modèle de pilote absent : tête casquée d'origine
      let hg = h.geo;
      if (h.paint.length) { hg = hg.clone(); const hc = new THREE.Color(colorHex), ha = hg.attributes.color; for (const i of h.paint) ha.setXYZ(i, hc.r, hc.g, hc.b); }
      hm = new THREE.Mesh(hg, vcMat); hm.castShadow = true;
    }
    hm.position.set(h.x, h.y, h.z); g.add(hm);
  }
  if (v.id === 'taxi' && !tpl.premium) g.add(box(6.5, 2, 3.5, mat(colorHex), -1, tpl.roofY + 1, 0));   // enseigne de toit couleur joueur
  g.userData.wheels = wheels;
  g.userData.stats = v;
  return g;
}

// ================= MODÈLES PROCÉDURAUX =================

// Benskin : moto-taxi avec pilote, gilet couleur joueur, casque jaune, colis sur le porte-bagages
function buildBenskin(g, body, W) {
  const dark = mat(0x222222), chrome = mat(0xd8d8d8), skin = mat(0x8d5524), black = mat(0x111111);
  // roues + garde-boue
  W(3.5, 2, 7, 0); W(3.5, 2, -6, 0);
  const fender = box(5.5, 1, 2.6, body, 7, 11.3, 0); fender.rotation.z = -0.12; g.add(fender);
  g.add(box(5, 1, 2.6, dark, -6.5, 10.6, 0));
  // cadre et réservoir
  const frame = box(13, 1.6, 1.6, dark, 0.5, 7.5, 0); frame.rotation.z = 0.1; g.add(frame);
  g.add(box(5, 3, 3.4, body, 2.5, 9.3, 0));                       // réservoir
  g.add(box(4.8, 0.8, 3.6, chrome, 2.5, 10.9, 0));
  const pipe = tube(0.7, 10, chrome, -1, 5.6, 1.9, 0, 0.1); g.add(pipe);  // échappement
  g.add(cyl(1.1, 2.4, chrome, -6.2, 5.8, 1.9, 8));
  // fourche, guidon, phare, rétros
  for (const z of [-1, 1]) { const f = box(0.9, 7.5, 0.9, chrome, 6.6, 8.2, z * 1.2); f.rotation.z = -0.35; g.add(f); }
  g.add(box(1.4, 1.2, 8.5, dark, 7.9, 12.3, 0));                  // guidon
  for (const z of [-4, 4]) { g.add(box(0.5, 2, 0.5, chrome, 7.9, 13.3, z)); g.add(box(1.2, 1.4, 0.4, glassM(), 7.7, 14.4, z)); }
  g.add(box(1.4, 2, 2, mat(0xfff3c4, { emissive: 0x887722 }), 8.6, 10.6, 0));  // phare
  // selle + porte-bagages + colis sanglé
  g.add(box(6.5, 1.4, 3.6, black, -2.5, 10.3, 0));
  g.add(box(3.6, 0.6, 3.2, chrome, -6.6, 10.2, 0));
  g.add(box(3.4, 2.6, 3, mat(0xc68642), -6.6, 11.8, 0));
  g.add(box(3.6, 0.4, 0.6, mat(0x2255aa), -6.6, 12, 0));
  // pilote : jambes, torse (gilet couleur joueur), bras, tête casquée
  for (const z of [-1.6, 1.6]) { const leg = box(1.6, 5, 1.6, dark, 0.5, 8.3, z); leg.rotation.z = 0.5; g.add(leg); }
  const torso = box(3.4, 6, 3.8, body, -1.6, 14, 0); torso.rotation.z = 0.22; g.add(torso);
  g.add(box(3.5, 2.5, 4, mat(0xdddddd), -1.2, 12.1, 0));          // chemise sous le gilet
  for (const z of [-2.1, 2.1]) { const arm = box(6.5, 1.3, 1.3, body, 2.6, 13.6, z); arm.rotation.z = -0.35; g.add(arm); }
  g.add(box(2.6, 2.6, 2.6, skin, -0.9, 17.6, 0));                 // tête
  g.add(box(3.2, 2.2, 3.2, mat(0xf7c600), -0.9, 18.9, 0));        // casque jaune
  g.add(box(0.6, 1.2, 2.6, mat(0x223344), 0.6, 18, 0));           // visière
}

// Bus de voyage : caisse haute, rangée de vitres à montants, galerie chargée, échelle arrière
function buildBus(g, body, W) {
  const dark = mat(0x222222), chrome = mat(0xd8d8d8), white = mat(0xf2f2f2), glass = glassM();
  W(4, 3, 13, 8); W(4, 3, 13, -8); W(4, 3, -12, 8); W(4, 3, -12, -8);
  g.add(box(40, 13, 16, body, 0, 11.5, 0));                       // caisse
  g.add(box(40.2, 3.6, 16.2, white, 0, 5.8, 0));                  // bande basse
  g.add(box(40.2, 0.9, 16.3, mat(0xf7c600), 0, 8, 0));            // liseré jaune
  g.add(box(39, 1.6, 15, white, 0, 18.6, 0));                     // toit
  // vitres latérales avec montants
  g.add(box(31, 4.6, 16.4, glass, -2.5, 14.6, 0));
  for (const x of [-14.5, -8.5, -2.5, 3.5, 9.5]) g.add(box(0.9, 4.8, 16.5, body, x, 14.6, 0));
  g.add(box(1, 7.5, 13.5, glass, 20.2, 13.4, 0));                 // pare-brise
  g.add(box(1, 5, 13.5, glass, -20.2, 14.6, 0));                  // vitre arrière
  // face avant : calandre, phares, pare-chocs, rétros
  g.add(box(1, 3.4, 12, dark, 20.3, 8.2, 0));
  for (const z of [-5.6, 5.6]) g.add(box(1, 1.6, 2.4, mat(0xfff3c4, { emissive: 0x887722 }), 20.4, 6.3, z));
  g.add(box(1.6, 2, 16.4, chrome, 20.2, 4, 0));
  for (const z of [-8.8, 8.8]) { g.add(box(0.6, 3, 0.6, dark, 19, 16.5, z)); g.add(box(1.4, 2.2, 0.8, dark, 19.6, 18, z)); }
  g.add(box(8, 1.8, 14, white, 16, 19.8, 0));                     // panneau de destination
  // galerie de toit chargée (sacs, bidon, régime de bananes)
  for (const z of [-6.5, 6.5]) g.add(box(24, 0.8, 0.8, dark, -4, 19.8, z));
  for (const x of [-15, -4, 7]) g.add(box(1, 1.6, 13.5, dark, x, 19.8, 0));
  g.add(box(8, 3.4, 11, mat(0xb23a1e), -13, 21.8, 0));
  g.add(box(7, 3, 10, mat(0x3da35d), -4.5, 21.6, 0));
  g.add(box(5, 2.6, 8, mat(0xffd54a), 3.5, 21.4, 0));
  g.add(cyl(1.6, 3.4, mat(0x1f6fb2), 7.5, 21.6, 3));
  // échelle arrière
  for (const z of [-1.2, 1.2]) g.add(box(0.6, 12, 0.6, chrome, -20.4, 12, z));
  for (const y of [8, 11, 14, 17]) g.add(box(0.5, 0.5, 3, chrome, -20.4, y, 0));
}

// Buggy : châssis plat, arceau tubulaire, moteur apparent, roue de secours
function buildBuggy(g, body, W) {
  const dark = mat(0x222222), chrome = mat(0xd8d8d8), black = mat(0x111111);
  W(3.6, 2.8, 8, 7.6); W(3.6, 2.8, 8, -7.6); W(4.8, 4, -7.5, 8); W(4.8, 4, -7.5, -8);
  g.add(box(19, 3.4, 11, body, 1, 6.6, 0));                       // châssis
  const nose = box(6, 2.8, 8.5, body, 10.5, 6.2, 0); nose.rotation.z = -0.18; g.add(nose);
  g.add(box(5, 0.8, 7, black, 11, 7.9, 0));                       // capot avant
  for (const z of [-4.4, 4.4]) { const fl = box(6.5, 0.9, 3.4, body, -7.5, 11.2, z ? z * 2.05 : 0); g.add(fl); } // garde-boue arrière
  // arceau cage (tubes)
  for (const z of [-4.6, 4.6]) {
    g.add(tube(0.7, 9.5, chrome, 4.5, 11.5, z, 0, 0.35));
    g.add(tube(0.7, 9, chrome, -7.5, 11.8, z, 0, -0.3));
    g.add(tube(0.7, 10.5, chrome, -1.6, 15.7, z, 0, 0.08));
  }
  for (const x of [2.2, -5.8]) g.add(box(0.9, 0.9, 9.8, chrome, x, 15.4, 0));
  // siège baquet + volant
  g.add(box(3.4, 5.5, 4.4, mat(0xc1121f), -3.5, 10.4, 0));
  g.add(box(1.6, 3.5, 4.6, mat(0xc1121f), -4.6, 13.6, 0));
  const sw = cyl(1.7, 0.6, dark, 2.2, 11, 0, 10); sw.rotation.z = 1.1; g.add(sw);
  // moteur arrière : bloc, filtre, échappements relevés
  g.add(box(5, 4, 7.5, dark, -9.5, 9.5, 0));
  g.add(cyl(1.5, 2.5, chrome, -9.5, 12.6, 2.4, 8));
  for (const z of [-1.8, 1.8]) { const ex = cyl(0.8, 5.5, chrome, -11.8, 12, z, 7); ex.rotation.x = 0.5; ex.rotation.z = 0.7; g.add(ex); }
  // roue de secours inclinée sur le capot
  const spare = cyl(2.8, 2, dark, 11.5, 8.7, 0, 12); spare.rotation.x = Math.PI / 2; spare.rotation.z = 0.3; g.add(spare);
}

let glassShared = null;
const glassM = () => glassShared || (glassShared = mat(0x9fd8ff));

// anciennes silhouettes simples : secours si les modèles CC0 ne sont pas disponibles
function buildFallback(g, v, body, W) {
  const dark = mat(0x222222), glass = glassM(), chrome = mat(0xdddddd), black = mat(0x111111);
  switch (v.id) {
    case 'taxi': {
      const yellow = mat(0xf7c600);
      g.add(box(26, 6, 14, yellow, 0, 6, 0));
      g.add(box(14, 6, 12, yellow, -1, 12, 0));
      g.add(box(13, 4.5, 12.4, glass, -1, 12, 0));
      g.add(box(8, 2, 5, body, -1, 16, 0));
      g.add(box(26.2, 1.2, 1.5, body, 0, 8, 7.3)); g.add(box(26.2, 1.2, 1.5, body, 0, 8, -7.3));
      g.add(box(1, 2, 10, chrome, 13.2, 4, 0));
      W(3.2, 2.4, 8, 7); W(3.2, 2.4, 8, -7); W(3.2, 2.4, -8, 7); W(3.2, 2.4, -8, -7);
      break;
    }
    case 'v8': {
      g.add(box(28, 9, 15, body, 0, 8.5, 0));
      g.add(box(18, 7, 14, body, -3, 15, 0));
      g.add(box(17, 5, 14.4, mat(0x1c1c1c), -3, 15.5, 0));
      g.add(box(1.5, 5, 12, chrome, 14.2, 7, 0));
      g.add(box(16, 1.5, 1.5, chrome, -2, 19.3, 5)); g.add(box(16, 1.5, 1.5, chrome, -2, 19.3, -5));
      W(4.2, 3, 9, 8); W(4.2, 3, 9, -8); W(4.2, 3, -9, 8); W(4.2, 3, -9, -8);
      break;
    }
    case 'gt': {
      g.add(box(27, 4.5, 14, body, 0, 5.5, 0));
      g.add(box(14, 4, 11, body, -3, 9.5, 0));
      g.add(box(12, 3, 11.4, glass, -3, 9.8, 0));
      g.add(box(2, 1, 14, dark, -13, 10, 0));
      W(3.2, 2.8, 8.5, 7.2); W(3.2, 2.8, 8.5, -7.2); W(3.4, 3.2, -8.5, 7.2); W(3.4, 3.2, -8.5, -7.2);
      break;
    }
    case 'pickup': {
      g.add(box(30, 7, 14, body, 0, 7.5, 0));
      g.add(box(11, 7, 13, body, 4, 14, 0));
      g.add(box(10, 5, 13.4, glass, 4, 14.5, 0));
      g.add(box(13, 3, 12, dark, -8, 12, 0));
      W(4, 3, 10, 7.8); W(4, 3, 10, -7.8); W(4, 3, -9, 7.8); W(4, 3, -9, -7.8);
      break;
    }
    case 'monster': {
      g.add(box(26, 8, 14, body, 0, 16, 0));
      g.add(box(14, 6, 12, body, -2, 23, 0));
      g.add(box(13, 4, 12.4, glass, -2, 23.5, 0));
      g.add(box(26, 2, 14, black, 0, 11.5, 0));
      W(7, 5, 9, 9); W(7, 5, 9, -9); W(7, 5, -9, 9); W(7, 5, -9, -9);
      break;
    }
  }
}

export function buildVehicle(type, colorHex, pilot = 0) {
  const v = VEHICLES[type] || VEHICLES[0];
  const tpl = TPL[v.id];
  if (tpl) return buildFromTemplate(tpl, v, colorHex, pilot);

  const g = new THREE.Group();
  const body = mat(new THREE.Color(colorHex));
  const dark = mat(0x222222);
  const wheels = [];
  const W = (r, w, x, z) => { const wh = wheel(r, w, x, z, dark); g.add(wh); wheels.push(wh); };

  if (v.id === 'benskin') buildBenskin(g, body, W);
  else if (v.id === 'bus') buildBus(g, body, W);
  else if (v.id === 'buggy') buildBuggy(g, body, W);
  else buildFallback(g, v, body, W);

  g.userData.wheels = wheels;
  g.userData.stats = v;
  return g;
}
