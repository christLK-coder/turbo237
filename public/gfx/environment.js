// TURBO 237 — environnement 3D d'un circuit : ciel, lumière, terrain, piste, décor.
// Aucune physique ici : tout le décor solide est posé AU-DELÀ de la barrière invisible existante
// (demi-largeur + 100), que l'on matérialise par de vraies barrières.
import * as THREE from '../vendor/three.module.js';
import { simplify, Kit, Decals, instances, instMatrix, rng, noise2, clamp, lerp, canvasTex, asphaltTex, grassTex, dirtTex, sandTex } from './kit.js';
import * as PR from './props.js';
import { decorModel } from './decor.js';

const FENCE = 60;                  // doit rester égal à la constante physique de game.js
const BARRIER = FENCE + 16;        // position visuelle de la barrière (limite + demi-largeur d'un véhicule)
const TAU = Math.PI * 2;

// ---------- Thèmes ----------
// zones : [fraction de tour jusqu'à laquelle la zone s'applique, nom]
const THEMES = {
  0: { // Mvog-Ada Speedway — quartier populaire de Yaoundé, fin d'après-midi dorée
    ponds: 1,
    zones: [[0.055, 'stade'], [0.21, 'quartier'], [0.335, 'carrefour'], [0.47, 'marche'], [0.64, 'vert'], [0.79, 'residentiel'], [0.945, 'quartier'], [1.01, 'stade']],
    // soleil bas et doré, ombres longues bleutées (lumière du ciel), horizon pêche, brume chaude
    sky: { top: 0x1f6fd8, mid: 0x7cc6f4, hor: 0xffe3b4 }, sunCol: 0xffdca8, sunInt: 3.2, sunDir: [0.58, 0.5, 0.42],
    hemi: [0xbfd9ff, 0xc99560, 1.5], fog: [520, 4300], exposure: 1.0, cloud: 0xa9a29c, sand: true,
    laterite: 0xd4592a, earth: 0xc79a6c
  },
  1: { // Ovale du Mfoundi — centre-ville en plein midi : lumière franche, immeubles partout
    add: { build: { stade: ['floodlight', 'floodlight'], carrefour: ['direction'] } },
    zones: [[0.06, 'stade'], [0.3, 'carrefour'], [0.52, 'quartier'], [0.7, 'marche'], [0.94, 'quartier'], [1.01, 'stade']],
    sky: { top: 0x1c6fe0, mid: 0x6fbcf5, hor: 0xe6f2f6 }, sunCol: 0xfff4dc, sunInt: 3.3, sunDir: [0.3, 0.85, 0.25],
    hemi: [0xcfe6ff, 0xb39a78, 1.45], fog: [600, 4600], exposure: 1.0, cloud: 0xb9c2c9, sand: true, relief: 0.5,
    laterite: 0xc9562a, earth: 0xc9a27a
  },
  2: { // Serpent du Mont Fébé — montagne au petit matin : brume fraîche, reliefs marqués, peu de constructions
    ponds: 2,
    add: { build: { vert: ['boulder', 'boulder', 'boulder'] }, front: { vert: ['boulder', 'rock'] }, masts: 4 },
    zones: [[0.05, 'stade'], [0.2, 'residentiel'], [0.62, 'vert'], [0.74, 'residentiel'], [0.95, 'vert'], [1.01, 'stade']],
    sky: { top: 0x3f86d6, mid: 0xa5d3ee, hor: 0xf3e6da }, sunCol: 0xffe9cf, sunInt: 2.9, sunDir: [-0.5, 0.45, 0.5],
    hemi: [0xcfe4ff, 0x8fa07a, 1.4], fog: [340, 3300], exposure: 1.0, cloud: 0xc3c9cf, relief: 1.7,
    laterite: 0xb9502a, earth: 0xb08a66
  },
  3: { // Corniche de Kribi — bord de mer : sable clair, cocotiers, océan turquoise
    add: { build: { plage: ['fishHut', 'fishHut', 'fishHut'] }, front: { plage: ['pirogue', 'pirogue', 'pirogue', 'pirogue'] }, boats: 9, birds: 0xf4f2ec },
    zones: [[0.05, 'stade'], [0.42, 'plage'], [0.55, 'marche'], [0.7, 'plage'], [0.84, 'residentiel'], [0.95, 'plage'], [1.01, 'stade']],
    sky: { top: 0x1877e6, mid: 0x74caf7, hor: 0xdff5f2 }, sunCol: 0xfff1d0, sunInt: 3.4, sunDir: [0.4, 0.7, -0.45],
    hemi: [0xcdeeff, 0xd9c08a, 1.55], fog: [650, 5200], exposure: 1.0, cloud: 0xc4cdd2, sand: true, relief: 0.35,
    ground: 'sand', sea: { dir: [0, -1], col: 0x19a7c4 }, laterite: 0xe2c592, earth: 0xe6d2a6
  },
  4: { // Forêt de Mbalmayo — jungle : lumière verte tamisée, grands fromagers, brume proche
    ponds: 4,
    add: { build: { jungle: ['hut', 'hut', 'logPile'] }, front: { jungle: ['logPile', 'logPile'] } },
    zones: [[0.04, 'stade'], [0.97, 'jungle'], [1.01, 'stade']],
    sky: { top: 0x2f7fb8, mid: 0x8fc9c4, hor: 0xd6ead0 }, sunCol: 0xf4f7c8, sunInt: 2.7, sunDir: [0.35, 0.8, -0.3],
    hemi: [0xc6ecd2, 0x5f7a4a, 1.45], fog: [260, 2600], exposure: 1.0, cloud: 0xb4c4bc, relief: 1.25,
    laterite: 0xb5492a, earth: 0x9a7a55
  },
  5: { // Bastos by Night — la ville la nuit : clair de lune bleuté, lampadaires allumés, étoiles
    add: { build: { stade: ['floodlight', 'floodlight'] }, front: { quartier: ['neon', 'neon', 'neon', 'neon'], carrefour: ['neon', 'neon', 'neon'] } },
    zones: [[0.06, 'stade'], [0.28, 'quartier'], [0.42, 'carrefour'], [0.6, 'residentiel'], [0.8, 'quartier'], [0.94, 'carrefour'], [1.01, 'stade']],
    sky: { top: 0x060b26, mid: 0x15255c, hor: 0x39407c }, sunCol: 0xa9c0ff, sunInt: 1.7, sunDir: [-0.4, 0.7, 0.35],
    hemi: [0x6c86d8, 0x3a3358, 1.5], fog: [420, 3600], exposure: 1.0, cloud: 0x1c2450, night: true, relief: 0.7,
    laterite: 0x8a4a3a, earth: 0x8a7868
  },
  6: { // Échangeur de Mvan — périphérie de Yaoundé en fin de matinée : pont routier, quartiers et verdure
    ponds: 2,
    add: { build: { vert: ['container', 'container', 'direction'], quartier: ['container'] }, front: { vert: ['direction'] } },
    zones: [[0.06, 'stade'], [0.2, 'quartier'], [0.34, 'vert'], [0.5, 'residentiel'], [0.62, 'marche'], [0.8, 'vert'], [0.94, 'quartier'], [1.01, 'stade']],
    sky: { top: 0x2274dc, mid: 0x80c6f3, hor: 0xf1ecd6 }, sunCol: 0xfff0d2, sunInt: 3.1, sunDir: [0.5, 0.7, 0.3],
    hemi: [0xcbe4ff, 0xb39a70, 1.45], fog: [560, 4500], exposure: 1.0, cloud: 0xb4bcc2, sand: true, relief: 0.8,
    laterite: 0xcc562a, earth: 0xc49a70
  },
  def: {
    zones: [[0.05, 'stade'], [0.95, 'vert'], [1.01, 'stade']],
    sky: { top: 0x2a78d2, mid: 0x86c5f2, hor: 0xeef0e0 }, sunCol: 0xfff6e0, sunInt: 2.5, sunDir: [0.45, 0.75, 0.3],
    hemi: [0xd5ebff, 0x8f7a55, 1.2], fog: [380, 4300], exposure: 1.0, cloud: 0x9fb0c2, laterite: 0xc0562a, earth: 0xb08a66
  }
};
const URBAN = { stade: 1, quartier: 1, carrefour: 1, marche: 1, residentiel: 0.8, vert: 0, plage: 0.25, jungle: 0 };

// ---------- Atlas des enseignes et panneaux (créé une fois) ----------
const SHOPS = [
  ['ALIMENTATION', 'LA PAIX', '#1e8a4c', '#fff'], ['CALL BOX', 'crédit · transfert', '#f7c600', '#111'], ['COIFFURE', 'chez Tantine', '#c2185b', '#fff'], ['QUINCAILLERIE', 'du carrefour', '#1f6fb2', '#fff'],
  ['POISSON BRAISÉ', 'bar · grillades', '#b23a1e', '#ffe9a8'], ['PRESSING', 'moderne', '#0f9aa8', '#fff'], ['BOULANGERIE', 'pain chaud', '#e0a100', '#3a1d00'], ['CYBER CAFÉ', 'photocopie · saisie', '#3b3f8f', '#fff'],
  ['PIÈCES AUTO', 'toutes marques', '#222', '#ffb703'], ['COUTURE', 'élégance 237', '#7b2cbf', '#fff'], ['BAR LE TURBO', 'ambiance garantie', '#c1121f', '#ffd23f'], ['BEIGNETS', 'haricots · bouillie', '#e85d04', '#fff'],
  ['MÉCANO EXPRESS', 'vidange · pneus', '#2b2d42', '#8ac926'], ['POULET DG', 'restaurant', '#386641', '#f2e8cf'], ['237 OIL', 'boutique', '#d62828', '#fff'], ['PROVISIONS', 'gros · détail', '#f4f1de', '#c1121f']
];
let ATLAS = null;
const CELL = {};
function atlas(aniso) {
  if (ATLAS) return ATLAS;
  const S = 2, W = 1024;
  const reg = (name, x, y, w, h) => { CELL[name] = [x / W, 1 - (y + h) / W, (x + w) / W, 1 - y / W]; return [x, y, w, h]; };
  ATLAS = canvasTex(W * S, W * S, c => {
    c.scale(S, S); c.textAlign = 'center'; c.textBaseline = 'middle';
    const F = 'Impact, "Arial Black", "Segoe UI", sans-serif';
    const fit = (txt, x, y, maxW, size, font = F, style = 'italic ') => { c.font = `${style}900 ${size}px ${font}`; const m = c.measureText(txt).width; if (m > maxW) c.font = `${style}900 ${size * maxW / m}px ${font}`; c.fillText(txt, x, y); };
    const checker = (x, y, w, h, n) => { const s = h / 2; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#111' : '#fff'; c.fillRect(x + i * s, y + j * s, s, s); } };
    // bannière du portique
    { const [x, y, w, h] = reg('banner', 0, 0, 1024, 128);
      c.fillStyle = '#0c0c0e'; c.fillRect(x, y, w, h);
      c.fillStyle = '#ffb703'; c.fillRect(x, y + h - 10, w, 10);
      checker(x, y, 128, 118, 4); checker(x + w - 118, y, 128, 118, 4);
      c.fillStyle = '#c1121f'; fit('TURBO 237', x + w / 2 + 4, y + 62, 700, 104); c.fillStyle = '#ffb703'; fit('TURBO 237', x + w / 2, y + 58, 700, 104); }
    // panneaux publicitaires (marques fictives)
    const bills = [
      ['#0c0c0e', '#ffb703', 'TURBO 237', 'GRAND PRIX DE YAOUNDÉ', '#fff'], ['#f48c06', '#fff', 'ANANAS FRAIS', 'le jus 100 % Kamer', '#3a2200'],
      ['#0b5ed7', '#fff', 'MVOG-ADA', 'SPEEDWAY · BIENVENUE', '#ffd23f'], ['#d62828', '#ffd23f', '237 OIL', 'le plein d\'énergie', '#fff']
    ];
    bills.forEach((b, i) => {
      const [x, y, w, h] = reg('bill' + i, (i % 2) * 512, 128 + (i >> 1) * 256, 512, 256);
      c.fillStyle = b[0]; c.fillRect(x, y, w, h);
      c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.globalAlpha = 0.18; c.fillStyle = b[1];
      for (let k = -2; k < 8; k++) { c.beginPath(); c.moveTo(x + k * 90, y + h); c.lineTo(x + k * 90 + 40, y + h); c.lineTo(x + k * 90 + 200, y); c.lineTo(x + k * 90 + 160, y); c.fill(); }
      c.restore();
      c.fillStyle = 'rgba(0,0,0,.35)'; fit(b[2], x + w / 2 + 5, y + 105, w - 50, 120); c.fillStyle = b[1]; fit(b[2], x + w / 2, y + 100, w - 50, 120);
      c.fillStyle = b[4]; fit(b[3], x + w / 2, y + 196, w - 70, 44, F, '');
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 6; c.strokeRect(x + 8, y + 8, w - 16, h - 16);
    });
    // enseignes peintes des boutiques
    SHOPS.forEach((s, i) => {
      const [x, y, w, h] = reg('shop' + i, (i % 4) * 256, 640 + (i >> 2) * 64, 256, 64);
      c.fillStyle = s[2]; c.fillRect(x, y, w, h); c.strokeStyle = s[3]; c.lineWidth = 3; c.strokeRect(x + 3, y + 3, w - 6, h - 6);
      c.fillStyle = s[3]; fit(s[0], x + w / 2, y + 25, w - 24, 34); c.globalAlpha = 0.9; fit(s[1], x + w / 2, y + 50, w - 40, 15, '"Segoe UI", sans-serif', ''); c.globalAlpha = 1;
    });
    // panneaux carrés
    const sq = (name, i, draw) => { const [x, y, w] = reg(name, i * 128, 896, 128, 128); c.save(); c.translate(x, y); draw(w); c.restore(); };
    for (const [i, n] of [[0, '150'], [1, '100'], [2, '50']]) sq('b' + n, i, w => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, w); c.strokeStyle = '#d62828'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, w - 10); c.fillStyle = '#111'; fit(n, w / 2, w / 2 + 4, w - 30, 64, F, ''); });
    sq('chev', 3, w => { c.fillStyle = '#111'; c.fillRect(0, 0, w, w); c.fillStyle = '#ffb703'; for (const o of [10, 62]) { c.beginPath(); c.moveTo(o, 12); c.lineTo(o + 26, 12); c.lineTo(o + 56, 64); c.lineTo(o + 26, 116); c.lineTo(o, 116); c.lineTo(o + 30, 64); c.fill(); } });
    sq('oil', 4, w => { c.fillStyle = '#d62828'; c.fillRect(0, 0, w, w); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(w / 2, 46, 30, 0, 7); c.fill(); c.fillStyle = '#d62828'; fit('237', w / 2, 48, 50, 34); c.fillStyle = '#fff'; fit('OIL', w / 2, 100, 90, 38); });
    sq('warn', 5, w => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, w); c.fillStyle = '#d62828'; c.beginPath(); c.moveTo(w / 2, 8); c.lineTo(w - 8, w - 12); c.lineTo(8, w - 12); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(w / 2, 32); c.lineTo(w - 30, w - 24); c.lineTo(30, w - 24); c.fill(); c.fillStyle = '#111'; fit('!', w / 2, 82, 30, 54, F, ''); });
  }, { aniso });
  return ATLAS;
}

// tribunes et portique : modèles posés par game.js, emplacements partagés ici pour que le décor les évite
export const STAND_OFF = BARRIER + 8;                                   // bord avant des tribunes, au-delà de la barrière
export const STAND_SPOTS = N => [[N - 9, 1], [9, -1]];                   // [indice de piste, côté]
export const GATE_SCALE = half => (half + BARRIER + 6) / 92;            // piliers juste derrière les barrières

export function buildEnvironment({ scene, track: T, trackId, Q, renderer }) {
  const TH = THEMES[trackId] || THEMES.def, N = T.N, half = T.w / 2, B = T.bounds;
  const cx = (B.minX + B.maxX) / 2, cz = (B.minY + B.maxY) / 2, ext = Math.max(B.maxX - B.minX, B.maxY - B.minY);
  const R = rng(4242 + trackId * 97 + N);
  const pick = a => a[Math.floor(R() * a.length) % a.length];
  const aniso = Math.min(Q.aniso, renderer.capabilities.getMaxAnisotropy());
  const uTime = { value: 0 };

  // ---------- Matériaux partagés ----------
  const mSolid = new THREE.MeshLambertMaterial({ vertexColors: true });
  const mVeg = new THREE.MeshLambertMaterial({ vertexColors: true });
  if (Q.wind) mVeg.onBeforeCompile = sh => {       // balancement des feuillages (calculé sur le GPU)
    sh.uniforms.uTime = uTime;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float wph = instanceMatrix[3].x * 0.031 + instanceMatrix[3].z * 0.017;
      #else
        float wph = 0.0;
      #endif
      float wam = transformed.y * 0.012 + transformed.y * transformed.y * 0.0003;
      transformed.x += sin(uTime * 1.5 + wph) * wam;
      transformed.z += cos(uTime * 1.15 + wph * 1.3) * wam * 0.6;`);
  };
  const layer = (m, k) => { m.polygonOffset = true; m.polygonOffsetFactor = -k; m.polygonOffsetUnits = -k * 2; return m; };

  // ---------- Ciel, brouillard, lumières ----------
  const sunDir = new THREE.Vector3(...TH.sunDir).normalize();
  const hor = new THREE.Color(TH.sky.hor);
  scene.background = hor.clone();
  scene.fog = new THREE.Fog(hor.clone(), TH.fog[0], TH.fog[1]);
  renderer.toneMappingExposure = TH.exposure;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(4600, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(TH.sky.top) }, mid: { value: new THREE.Color(TH.sky.mid) }, hor: { value: hor }, sunCol: { value: new THREE.Color(TH.sunCol) }, sunDir: { value: sunDir } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 top, mid, hor, sunCol, sunDir; varying vec3 vDir;
      void main(){ vec3 d = normalize(vDir); float h = max(d.y, 0.0);
        vec3 c = mix(hor, mid, smoothstep(0.0, 0.2, h)); c = mix(c, top, smoothstep(0.12, 0.7, h));
        float s = max(dot(d, sunDir), 0.0); c += sunCol * (pow(s, 420.0) * 3.0 + pow(s, 24.0) * 0.28 + pow(s, 5.0) * 0.12);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
  scene.add(new THREE.HemisphereLight(TH.hemi[0], TH.hemi[1], TH.hemi[2]));
  const sun = new THREE.DirectionalLight(TH.sunCol, TH.sunInt);
  if (Q.shadow) {
    sun.castShadow = true; sun.shadow.mapSize.set(Q.shadow, Q.shadow);
    const s = sun.shadow.camera; s.left = s.bottom = -300; s.right = s.top = 300; s.near = 50; s.far = 1400;
    sun.shadow.bias = -0.0025; sun.shadow.normalBias = 1.4;
  }
  scene.add(sun, sun.target);

  // ---------- Outils de piste ----------
  // relief : hauteur de piste (partagée par toute la géométrie générée via P)
  const Hh = T.height || new Float32Array(N);
  const P = (f, lat, y = 0) => {
    const i0 = Math.floor(f), t = f - i0, a = ((i0 % N) + N) % N, b = (a + 1) % N, pa = T.pts[a], pb = T.pts[b], da = T.dir[a], db = T.dir[b];
    return [pa[0] + (pb[0] - pa[0]) * t - (da[1] + (db[1] - da[1]) * t) * lat, y + Hh[a] + (Hh[b] - Hh[a]) * t, pa[1] + (pb[1] - pa[1]) * t + (da[0] + (db[0] - da[0]) * t) * lat];
  };
  // hauteur du sol à (x,z) : suit la piste près d'elle, s'aplanit au loin
  // Relief autour de la piste : le sol suit la piste près d'elle, puis un TALUS s'élève derrière les barrières
  // (tout de suite en campagne, après les façades en ville) et rejoint des collines proches. Purement visuel.
  const sstep = t => t * t * (3 - 2 * t);
  const RELIEF = TH.relief ?? 1;
  let seaS = null;                                         // distance signée au rivage (> 0 = vers le large)
  if (TH.sea) {
    const [sx, sz] = TH.sea.dir; let off = -1e9; for (const q of T.pts) off = Math.max(off, q[0] * sx + q[1] * sz);
    off += half + BARRIER + 60; seaS = (x, z) => x * sx + z * sz - off;
  }
  const X = T.cross, lowAt = (x, z) => {                  // distance au passage inférieur près du croisement + sa hauteur
    let bd = 1e9, bi = X.il; for (let k = -45; k <= 45; k++) { const i = ((X.il + k) % N + N) % N, q = T.pts[i], d = (q[0] - x) ** 2 + (q[1] - z) ** 2; if (d < bd) { bd = d; bi = i; } }
    return [Math.sqrt(bd), T.height[bi]];
  };
  const inCross = (x, z, m) => X && Math.hypot(x - X.x, z - X.y) < half + FENCE + m;
  const seaDip = (x, z, h) => { if (!seaS) return h; const k = sstep(clamp(seaS(x, z) / 170, 0, 1)); return h * (1 - k) - 15 * k; };
  const ponds = [];                                        // mares : [x, z, rayon, hauteur du bord]
  const groundAt = (x, z, nr) => {
    const d = nr.d, u = urban[nr.i];
    // hauteur de la piste interpolée le long du segment (sans cela le sol fait des marches dans les pentes et perce les bas-côtés)
    const tp = T.pts[nr.i], td = T.dir[nr.i], ft = clamp(((x - tp[0]) * td[0] + (z - tp[1]) * td[1]) / (T.L / N), -1, 1), i2 = (nr.i + (ft < 0 ? N - 1 : 1)) % N;
    // le sol passe 1,5 sous le niveau de la route sur toute l'emprise des bas-côtés : les bandes posées dessus ne sont jamais percées
    const base = (Hh[nr.i] + (Hh[i2] - Hh[nr.i]) * Math.abs(ft)) * clamp(1 - (d - (half + 160)) / 520, 0, 1) - 1.5 * clamp(1 - (d - (half + lerp(110, 240, u))) / 80, 0, 1);
    const rise = sstep(clamp((d - (half + lerp(BARRIER + 12, BARRIER + 190, u))) / 240, 0, 1)) * (1 - sstep(clamp((d - 860) / 230, 0, 1)));
    const n = noise2(x / 480 + 3.1, z / 480 + 7.7) * 0.62 + noise2(x / 190 + 11, z / 190 + 2) * 0.38;
    let h = base + rise * Math.max(0, n * 1.7 - 0.38) * lerp(125, 70, u) * RELIEF;
    for (const pd of ponds) { const dd = Math.hypot(x - pd[0], z - pd[1]); if (dd < pd[2] * 1.5) h = lerp(h, pd[3] - 8, 1 - sstep(clamp((dd - pd[2] * 0.5) / pd[2], 0, 1))); }   // cuvette d'une mare
    if (X && Math.hypot(x - X.x, z - X.y) < 700) { const [dl, hl] = lowAt(x, z); h = lerp(h, hl, 1 - sstep(clamp((dl - (half + FENCE + 26)) / 90, 0, 1))); }
    if (T.cut) {                                             // couloir du raccourci : sol aplani à sa hauteur
      const ct = T.cutAt(x, z, d);
      if (ct) { const tr = Hh[nr.i], tgt = tr + (ct.h - tr) * ct.k; h = lerp(h, tgt - 3, (1 - sstep(clamp((Math.abs(ct.l) - (T.cut.w + 26)) / 60, 0, 1))) * sstep(clamp(Math.min(ct.t, 1 - ct.t) * T.cut.len / 30, 0, 1))); }
    }
    return seaDip(x, z, h);
  };
  const groundH = (x, z) => groundAt(x, z, T.nearest(x, z));
  const wrap = i => ((i % N) + N) % N;
  const zoneAt = i => { const f = wrap(i) / N; for (const z of TH.zones) if (f < z[0]) return z[1]; return 'vert'; };
  const blur = (src, k) => { const o = new Float32Array(N); for (let i = 0; i < N; i++) { let s = 0; for (let j = -k; j <= k; j++) s += src[wrap(i + j)]; o[i] = s / (2 * k + 1); } return o; };
  const curv = new Float32Array(N);
  for (let i = 0; i < N; i++) { const a = T.dir[wrap(i - 4)], b = T.dir[wrap(i + 4)]; curv[i] = Math.asin(clamp(a[0] * b[1] - a[1] * b[0], -1, 1)) / 80; }
  const corner = blur(Float32Array.from(curv, c => clamp(Math.abs(c) / 0.0042, 0, 1)), 6);
  const urban = blur(Float32Array.from({ length: N }, (_, i) => URBAN[zoneAt(i)] ?? 0), 16);
  const runs = [];                                  // virages : {s, e, sg} (sg > 0 : virage à droite)
  { let run = null; for (let i = 0; i < N; i++) { const on = Math.abs(curv[i]) > 0.0018; if (on && !run) run = { s: i, sg: Math.sign(curv[i]) }; if (!on && run) { run.e = i; runs.push(run); run = null; } } if (run) { run.e = N - 1; runs.push(run); } }

  if (TH.ponds) {                                          // emplacements : à l'écart de la piste, sur un sol à peu près plat
    const Rp = rng(977 + trackId * 31), found = [];
    for (let k = 0; k < 600 && found.length < TH.ponds; k++) {
      const x = B.minX - 250 + Rp() * (B.maxX - B.minX + 500), z = B.minY - 250 + Rp() * (B.maxY - B.minY + 500), r = 105 + Rp() * 55, nr = T.nearest(x, z);
      if (nr.d < half + BARRIER + r + 70 || nr.d > 640) continue;
      if (seaS && seaS(x, z) > -300) continue; if (inCross(x, z, 420)) continue; if (T.cut && T.cutAt(x, z, 999)) continue;
      if (found.some(q => Math.hypot(q[0] - x, q[1] - z) < 500)) continue;
      const h = groundAt(x, z, nr), hs = [[r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => groundH(x + a, z + b));
      if (Math.max(...hs) - Math.min(...hs) > 26) continue;
      found.push([x, z, r, Math.min(h, ...hs)]);
    }
    ponds.push(...found);
  }

  let seaAnim = null;
  // ---------- Terrain ----------
  // grille à pas variable : fine autour du circuit (suit le relief sans déborder sur la route), large au loin
  {
    const M = 1120, far = ext / 2 + 4500, cell = Q.cell || 40;
    const axis = (lo, hi, c) => {
      // anneaux larges au loin, seulement AU-DELÀ de la grille fine (sinon le maillage se replie et recouvre la route)
      const a = [], L0 = lo - M - 240, L1 = hi + M + 240;
      for (const d of [far, 2600, 1500]) { if (c - d < L0 - 200) a.push(c - d); if (c + d > L1 + 200) a.push(c + d); }
      a.push(L0, L1);
      const n = Math.ceil((hi - lo + 2 * M) / cell); for (let i = 0; i <= n; i++) a.push(lo - M + (hi - lo + 2 * M) * i / n);
      a.sort((p, q) => p - q);
      return a.filter((v, i) => !i || v - a[i - 1] > 1e-3);
    };
    const xs = axis(B.minX, B.maxX, cx), zs = axis(B.minY, B.maxY, cz), nx = xs.length, nz = zs.length;
    const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), idx = [];
    // la texture porte la couleur ; les sommets ne font que la nuancer (frais / neutre / doré)
    const SANDY = TH.ground === 'sand';
    const c = new THREE.Color(), cA = SANDY ? new THREE.Color(0.9, 0.9, 0.88) : new THREE.Color(0.8, 0.93, 0.9), cB = SANDY ? new THREE.Color(1.03, 1.02, 0.98) : new THREE.Color(1.04, 1.04, 1.0), cC = SANDY ? new THREE.Color(1.1, 1.05, 0.9) : new THREE.Color(1.22, 1.14, 0.74);
    const cEarth = SANDY ? new THREE.Color(0.86, 0.74, 0.6) : new THREE.Color(1.95, 0.74, 0.5), cRock = SANDY ? new THREE.Color(0.8, 0.76, 0.7) : new THREE.Color(1.45, 0.82, 1.05);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = xs[i], z = zs[j], k = j * nx + i;
      let y = seaDip(x, z, 0);
      if (x > B.minX - M && x < B.maxX + M && z > B.minY - M && z < B.maxY + M) {
        const nr = T.nearest(x, z);
        y = groundAt(x, z, nr) - 0.9 * clamp(1 - (nr.d - half) / 40, 0, 1);   // léger retrait sous la route
      }
      pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; uv[k * 2] = x / 130; uv[k * 2 + 1] = z / 130;
      const n1 = noise2(x / 300, z / 300), n2 = noise2(x / 110 + 9, z / 110 + 4);
      c.copy(cA).lerp(cB, clamp(n1 * 1.5 - 0.1, 0, 1)).lerp(cC, clamp(n2 * 2.2 - 1.15 + y / 260, 0, 1) * 0.85);
      const e = clamp(noise2(x / 190 + 40, z / 190 + 13) * 2.7 - 1.62, 0, 1) * clamp(noise2(x / 60 + 5, z / 60 + 8) * 1.6, 0.4, 1);     // plaques de terre nue
      c.lerp(cEarth, e * 0.7);
      for (const pd of ponds) { const dd = Math.hypot(x - pd[0], z - pd[1]); if (dd < pd[2] * 1.5) c.lerp(cEarth, 0.8 * (1 - sstep(clamp((dd - pd[2] * 0.8) / (pd[2] * 0.6), 0, 1)))); }   // berge boueuse
      if (y < -1) c.multiplyScalar(lerp(1, 0.62, clamp(-y / 9, 0, 1)));          // sable mouillé puis fond marin
      c.toArray(col, k * 3);
    }
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + nx; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    { const nrm = g.attributes.normal.array;                                     // pentes raides : roche / terre apparente
      for (let k = 0; k < nx * nz; k++) { const st = clamp((0.94 - nrm[k * 3 + 1]) / 0.16, 0, 1) * 0.75; if (st > 0) { c.fromArray(col, k * 3).lerp(cRock, st).toArray(col, k * 3); } } }
    scene.userData.ponds = ponds;
    for (const pd of ponds) {                                                    // surface de l'eau
      const w = new THREE.Mesh(new THREE.CircleGeometry(pd[2] * 1.3, 28), new THREE.MeshLambertMaterial({ color: TH.night ? 0x1c3a66 : 0x3fa3c4, transparent: true, opacity: 0.84, depthWrite: false }));
      w.rotation.x = -Math.PI / 2; w.position.set(pd[0], pd[3] - 3, pd[1]); w.renderOrder = 0.5; scene.add(w);
    }
    const ground = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: SANDY ? sandTex(aniso, Q.tex) : grassTex(aniso, Q.tex), vertexColors: true }));
    ground.receiveShadow = true; scene.add(ground);
    if (TH.sea) {                                          // océan : grand plan translucide + frange d'écume au rivage
      const [sx, sz] = TH.sea.dir, ang = Math.atan2(sz, sx), W = far * 2.4;
      const mk = (w, d0, col, op, y) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, W), new THREE.MeshLambertMaterial({ color: col, transparent: op < 1, opacity: op, depthWrite: op >= 1 }));
        m.rotation.set(-Math.PI / 2, 0, -ang); const mid = d0 + w / 2;
        const o = seaS(0, 0); m.position.set(sx * (mid - o), y, sz * (mid - o)); m.renderOrder = 0.5; scene.add(m); return m;
      };
      const water = mk(far * 1.2, 30, TH.sea.col, 0.86, -3.2), foam = mk(26, 46, 0xffffff, 0.5, -3.1), foam2 = mk(12, 120, 0xffffff, 0.28, -3.05);
      water.material.onBeforeCompile = sh => {             // houle stylisée : bandes claires qui avancent vers la plage, reflets
        sh.uniforms.uTime = uTime;
        sh.vertexShader = 'varying vec3 vWp;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = 'uniform float uTime;\nvarying vec3 vWp;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          float sd = dot(vWp.xz, vec2(${sx.toFixed(3)}, ${sz.toFixed(3)})), sp = dot(vWp.xz, vec2(${(-sz).toFixed(3)}, ${sx.toFixed(3)}));
          float wv = sin(sd * 0.045 + uTime * 0.9 + sin(sp * 0.011 + uTime * 0.2) * 2.2);
          float wv2 = sin(sd * 0.11 + sp * 0.03 + uTime * 1.3);
          diffuseColor.rgb += vec3(0.16, 0.2, 0.18) * smoothstep(0.82, 1.0, wv) + vec3(0.05, 0.07, 0.07) * wv2;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.55, 0.72, 0.95), smoothstep(200.0, 1400.0, sd - ${(-seaS(0, 0)).toFixed(1)}));`);
      };
      const f0 = foam.position.clone(), f2 = foam2.position.clone();
      seaAnim = t => { const a = Math.sin(t * 0.8) * 7, b = Math.sin(t * 0.8 + 1.7) * 9; foam.position.set(f0.x + sx * a, f0.y, f0.z + sz * a); foam2.position.set(f2.x + sx * b, f2.y, f2.z + sz * b); foam.material.opacity = 0.42 + Math.sin(t * 0.8 + 0.6) * 0.14; };
    }
  }

  // ruban continu à sommets partagés : fn(i, c) -> [latéral, r, g, b, alpha]
  // Côté intérieur d'un virage serré, un bord trop éloigné dépasse le centre du virage : les bandes se replient
  // et se chevauchent (« textures qui débordent »). inMax[i] = écart maximal autorisé côté intérieur (signé).
  const inMax = new Float32Array(N), inFull = new Float32Array(N);   // inFull : jusqu'au centre du virage (le bitume comble l'intérieur d'une épingle)
  for (let i = 0; i < N; i++) {
    let k = 0;
    for (let j = -7; j <= 7; j++) { const a = T.dir[wrap(i + j - 2)], b = T.dir[wrap(i + j + 2)], cr = a[0] * b[1] - a[1] * b[0]; if (Math.abs(cr) > Math.abs(k)) k = cr; }
    const kk = Math.asin(clamp(k, -1, 1)) / (4 * T.L / N);              // courbure signée (rad / unité), la plus forte autour de i
    const R = 1 / Math.max(Math.abs(kk), 1e-5);                          // en épingle : on garde un anneau étroit, le terrain comble le centre
    inMax[i] = Math.abs(kk) < 1e-5 ? 0 : Math.sign(kk) * Math.min(0.82 * R, Math.max(0.55 * R, half + 16));
    inFull[i] = Math.abs(kk) < 1e-5 ? 0 : Math.sign(kk) * 0.985 * R;
  }
  const inClamp = (i, lat) => { const m = inMax[i]; return m && lat * m > 0 && Math.abs(lat) > Math.abs(m) ? m : lat; };
  const fullClamp = (i, lat) => { const m = inFull[i]; return m && lat * m > 0 && Math.abs(lat) > Math.abs(m) ? m : lat; };
  const tight = (i, s) => inFull[i] && Math.sign(inFull[i]) === s && Math.abs(inFull[i]) < half + 11;      // intérieur d'épingle : pas de marquage (il se replierait)
  function ribbon(C, fn, mat, tile, y, cl = inClamp) {
    const pos = [], col = [], uv = [], idx = [], vr = Math.max(1, Math.round(T.L / tile));
    for (let r = 0; r <= N; r++) for (let c = 0; c < C; c++) {
      const o = fn(r % N, c), q = P(r, cl(r % N, o[0]), y);
      pos.push(q[0], q[1], q[2]); col.push(o[1], o[2], o[3], o[4] ?? 1); uv.push(o[0] / tile, r / N * vr);
    }
    for (let r = 0; r < N; r++) for (let c = 0; c < C - 1; c++) { const a = r * C + c, b = a + C; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const nr = new Float32Array(pos.length); for (let i = 1; i < nr.length; i += 3) nr[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nr, 3));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m;
  }

  // accotements : latérite rouge en campagne, terre battue claire en ville, fondu irrégulier vers l'herbe
  {
    const lat = new THREE.Color(TH.laterite), ear = new THREE.Color(TH.earth), c = new THREE.Color();
    const mat = layer(new THREE.MeshLambertMaterial({ map: dirtTex(aniso, Q.tex), vertexColors: true, transparent: true, depthWrite: false }), 1);
    for (const s of [-1, 1]) ribbon(5, (i, kc) => {
      const k = s > 0 ? kc : 4 - kc, u = urban[i], wide = lerp(56, 150, u) * (0.5 + noise2(i * 0.045, s * 5.3) * 0.95) + (noise2(i * 0.21, s * 7) - 0.5) * 22;
      const onB = X && Math.abs(((i - X.iu + N * 1.5) % N) - N / 2) < 34;
      const l = [half - 3, half + 26, half + wide * 0.62, half + wide * 0.86, half + wide][k] * (onB ? 0 : 1) + (onB ? [half - 3, half + 16, half + 30, half + 44, half + FENCE][k] : 0);
      const n = noise2(i * 0.08 + k, s * 3.1);
      c.copy(lat).lerp(ear, clamp(u * 0.85 + (k > 1 ? 0.1 : 0), 0, 1)).multiplyScalar(1.0 + n * 0.3);
      return [s * l, c.r, c.g, c.b, [1, 1, 0.95, 0.6, 0][k]];
    }, mat, 120, 0.05).renderOrder = 1;
  }

  // bacs à sable : dégagements à l'extérieur des virages (purement visuel, aucune physique)
  if (TH.sand) {
    const mask = blur(Float32Array.from({ length: N }, (_, i) => corner[i] > 0.35 ? 1 : 0), 5);
    const mat = layer(new THREE.MeshLambertMaterial({ map: sandTex(aniso, Q.tex), vertexColors: true, transparent: true, depthWrite: false }), 1.5);
    for (const s of [-1, 1]) ribbon(5, (i, kc) => {
      const k = s > 0 ? kc : 4 - kc, on = (X && Math.abs(((i - X.iu + N * 1.5) % N) - N / 2) < 40) ? 0 : Math.sign(curv[i]) === -s ? clamp(mask[i] * 1.6 - 0.3, 0, 1) : 0;
      const l = [half + 5, half + 13, half + BARRIER * 0.5, half + BARRIER - 20 + (noise2(i * 0.11, s * 3) - 0.5) * 8, half + BARRIER - 10][k];
      const v = 0.94 + noise2(i * 0.07 + k * 0.7, s * 9.1) * 0.14;
      return [s * l, v, v, v * 0.98, [0, 1, 1, 1, 0][k] * on];
    }, mat, 96, 0.07).renderOrder = 1.5;
  }

  // asphalte : texture + teinte par sommet (gomme sur la trajectoire, poussière sur les bords)
  {
    const mat = layer(new THREE.MeshLambertMaterial({ map: asphaltTex(aniso, Q.tex), vertexColors: true }), 2);
    const C = 9;
    ribbon(C, (i, k) => {
      const u = k / (C - 1) * 2 - 1, sg = Math.sign(curv[i]) || 1;
      let v = 1.02 + (noise2(i * 0.06, u * 2.2) - 0.5) * 0.16;
      v -= 0.3 * corner[i] * Math.exp(-((u - sg * 0.42) ** 2) / 0.07);                        // gomme à la corde
      const gi = N - i; if (gi < 44) v -= 0.16 * Math.exp(-((Math.abs(u) - 0.44) ** 2) / 0.02) * (1 - gi / 44 * 0.5);   // traces de départ
      const dust = clamp((Math.abs(u) - 0.82) / 0.18, 0, 1) * 0.22;
      return [u * half, v + dust * 0.9, v + dust * 0.55, v * 1.03 + dust * 0.25];
    }, mat, 84, 0.1, fullClamp).renderOrder = 2;
  }

  // marquages, vibreurs, ligne de départ, grille : un seul maillage
  {
    const k = new Kit(0), Y = 0.16, WHITE = 0xf4f1e6, RED = 0xe02a2a;
    const seg = (f0, f1, l0, l1, col, y0 = Y, y1 = Y) => k.quad(P(f0, l0, y0), P(f0, l1, y1), P(f1, l1, y1), P(f1, l0, y0), col);
    for (let i = 0; i < N; i++) {
      for (const s of [-1, 1]) {
        if (tight(i, s) || tight(wrap(i + 1), s)) continue;
        const a = s > 0 ? half - 8.5 : -(half - 6), b = a + 2.5;
        seg(i, i + 1, a, b, WHITE);                                                               // lignes de rive
        if (corner[i] > 0.3) {                                                                   // vibreurs profilés dans les virages
          const col = (i >> 1) % 2 ? RED : 0xf4f2ec, l = [half - 2, half + 3.5, half + 10];
          if (s > 0) { seg(i, i + 1, l[0], l[1], col, 0.14, 0.95); seg(i, i + 1, l[1], l[2], col, 0.95, 0.12); }
          else { seg(i, i + 1, -l[1], -l[0], col, 0.95, 0.14); seg(i, i + 1, -l[2], -l[1], col, 0.12, 0.95); }
        } else seg(i, i + 1, s > 0 ? half - 1 : -(half + 4), s > 0 ? half + 4 : -(half - 1), 0x9d988d, 0.14, 0.14);  // caniveau béton
      }
      if (i % 6 < 3 && i > 3 && i < N - 46) seg(i, i + 1, -1.4, 1.4, WHITE);                      // axe en pointillés
    }
    // damier de la ligne de départ / arrivée (centré sur le point 0, comme la détection des tours)
    const n = 16, cw = T.w / n;
    for (let r = 0; r < 2; r++) for (let j = 0; j < n; j++) seg(-1 + r, r, -half + j * cw, -half + (j + 1) * cw, (r + j) % 2 ? 0x101012 : 0xf6f6f6, 0.2, 0.2);
    // emplacements de grille (mêmes positions que le placement des voitures)
    for (let s = 0; s < 8; s++) {
      const row = s >> 1, side = s % 2 ? 1 : -1, f = N - 4 - row * 5, l = side * T.w * 0.22;
      seg(f + 1.55, f + 1.8, l - 11, l + 11, WHITE, 0.18, 0.18);
      seg(f + 0.4, f + 1.55, l - 11, l - 9.4, WHITE, 0.18, 0.18); seg(f + 0.4, f + 1.55, l + 9.4, l + 11, WHITE, 0.18, 0.18);
      seg(f + 1.8, f + 2.0, l - 3, l + 3, 0xffb703, 0.18, 0.18);
    }
    const m = new THREE.Mesh(k.build(), layer(new THREE.MeshLambertMaterial({ vertexColors: true }), 4));
    m.receiveShadow = true; m.renderOrder = 3; scene.add(m);
  }

  // tremplins : rampe noire et jaune (même profil que la physique : T.rampH)
  if (T.ramps && T.ramps.length) {
    const k = new Kit(0), YEL = 0xffb703, BLK = 0x1b1b1e, SEG = 8, STR = 8;
    for (const r of T.ramps) {
      const hAt = t => r.lip * Math.pow(t, 1.5), f = t => r.i0 + t * r.n;
      for (let a = 0; a < SEG; a++) {
        const t0 = a / SEG, t1 = (a + 1) / SEG, h0 = hAt(t0) + 0.25, h1 = hAt(t1) + 0.25;
        for (let b = 0; b < STR; b++) {                                   // dessus : chevrons en damier décalé
          const l0 = -r.lat + b * 2 * r.lat / STR, l1 = l0 + 2 * r.lat / STR, col = (a + (b < STR / 2 ? b : STR - 1 - b)) % 2 ? YEL : BLK;
          k.quad(P(f(t0), l0, h0), P(f(t0), l1, h0), P(f(t1), l1, h1), P(f(t1), l0, h1), col);
        }
        for (const sd of [-1, 1]) {                                        // flancs
          const A = P(f(t0), sd * r.lat, 0), B = P(f(t1), sd * r.lat, 0), C = P(f(t1), sd * r.lat, h1), D = P(f(t0), sd * r.lat, h0);
          if (sd > 0) k.quad(A, B, C, D, 0x3a3a40); else k.quad(B, A, D, C, 0x3a3a40);
        }
      }
      for (let b = 0; b < STR; b++) {                                      // face arrière sous la lèvre
        const l0 = -r.lat + b * 2 * r.lat / STR, l1 = l0 + 2 * r.lat / STR, hl = hAt(1) + 0.25;
        k.quad(P(f(1), l1, 0), P(f(1), l0, 0), P(f(1), l0, hl), P(f(1), l1, hl), b % 2 ? YEL : BLK);
      }
      for (const sd of [-1, 1]) k.quad(P(f(0) - 0.25, sd * r.lat - 1.5, 0.3), P(f(0) - 0.25, sd * r.lat + 1.5, 0.3), P(f(1), sd * r.lat + 1.5, r.lip + 1.6), P(f(1), sd * r.lat - 1.5, r.lip + 1.6), 0xf4f2ec);   // liserés blancs
    }
    const m = new THREE.Mesh(k.build(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    m.castShadow = !!Q.shadow; m.receiveShadow = true; scene.add(m);
  }

  // pont : tablier large (toute la zone roulable), parapets rayés, poutres et piles
  if (X) {
    const k = new Kit(0), DW = half + FENCE + 5, CON = 0xa9a39a, BEAM = 0x7d7a76, YEL = 0xffb703, BLK = 0x1b1b1e, SPAN = 30;
    for (let i = X.iu - SPAN; i < X.iu + SPAN; i++) {
      k.quad(P(i, -DW, -0.35), P(i, DW, -0.35), P(i + 1, DW, -0.35), P(i + 1, -DW, -0.35), CON);                       // tablier
      k.quad(P(i, -DW, -7), P(i + 1, -DW, -7), P(i + 1, DW, -7), P(i, DW, -7), BEAM);                                 // sous-face
      for (const sd of [-1, 1]) {
        k.quad(P(i, sd * DW, -7), P(i + 1, sd * DW, -7), P(i + 1, sd * DW, 0), P(i, sd * DW, 0), BEAM);               // rive
        k.quad(P(i, sd * DW, 0), P(i + 1, sd * DW, 0), P(i + 1, sd * DW, 9), P(i, sd * DW, 9), (i >> 1) % 2 ? YEL : BLK);   // parapet
        k.quad(P(i, sd * (DW + 2.5), 0), P(i + 1, sd * (DW + 2.5), 0), P(i + 1, sd * (DW + 2.5), 9), P(i, sd * (DW + 2.5), 9), 0x3a3a40);
        k.quad(P(i, sd * DW, 9), P(i + 1, sd * DW, 9), P(i + 1, sd * (DW + 2.5), 9), P(i, sd * (DW + 2.5), 9), 0xf4f2ec);
      }
    }
    for (const al of [-1, 1]) for (const sd of [-1, 0, 1]) {                                                           // piles de part et d'autre de la route du bas
      const f = X.iu + al * (half + FENCE + 16) / 10, q = P(f, sd * (DW - 12)), hgt = q[1] - X.low - 7;
      k.box(13, hgt, 13, CON, q[0], X.low + hgt / 2, q[2], { ry: 0 });
    }
    const m = new THREE.Mesh(k.build(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    m.castShadow = !!Q.shadow; m.receiveShadow = true; scene.add(m);
  }

  // raccourci : chemin de latérite, murets rayés, flèches à l'entrée
  if (T.cut) {
    const C = T.cut, k = new Kit(0), n = Math.ceil(C.len / 12), W = C.w, LAT = TH.laterite || 0xc8612f, YEL = 0xffb703, BLK = 0x1b1b1e;
    const pt = (t, l, up = 0) => { const x = C.ax + C.ux * C.len * t + C.uy * l, z = C.ay + C.uy * C.len * t - C.ux * l, nr = T.nearest(x, z), ct = T.cutAt(x, z, nr.d), tr = Hh[nr.i]; const o = [x, (ct ? tr + (ct.h - tr) * ct.k : tr) + up, z]; o.d = nr.d; return o; };
    for (let j = 1; j < n - 1; j++) {
      const t0 = j / n, t1 = (j + 1) / n, a = pt(t0, -W, 0.45), b = pt(t0, W, 0.45), c = pt(t1, W, 0.45), d = pt(t1, -W, 0.45), m = pt((t0 + t1) / 2, 0);
      if (m.d < half - 6) continue;                                              // sur le bitume : rien à dessiner
      k.quad(a, d, c, b, j % 2 ? LAT : 0xb9552a);
      for (const sd of [-1, 1]) {
        const q0 = pt(t0, sd * (W + 3)), q1 = pt(t1, sd * (W + 3)); if (Math.min(q0.d, q1.d) < half + BARRIER - 4) continue;   // murets seulement hors de la zone roulable de la piste
        const col = (j >> 1) % 2 ? YEL : BLK;
        k.quad([q0[0], q0[1], q0[2]], [q1[0], q1[1], q1[2]], [q1[0], q1[1] + 9, q1[2]], [q0[0], q0[1] + 9, q0[2]], col);
        const r0 = pt(t0, sd * (W + 7)), r1 = pt(t1, sd * (W + 7));
        k.quad([q0[0], q0[1] + 9, q0[2]], [q1[0], q1[1] + 9, q1[2]], [r1[0], r1[1] + 9, r1[2]], [r0[0], r0[1] + 9, r0[2]], 0xf4f2ec);
        k.quad([r0[0], r0[1], r0[2]], [r1[0], r1[1], r1[2]], [r1[0], r1[1] + 9, r1[2]], [r0[0], r0[1] + 9, r0[2]], col);
      }
    }
    const m = new THREE.Mesh(k.build(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    m.name = 'raccourci'; m.receiveShadow = true; scene.add(m);
  }

  // tunnels : galerie couverte au-dessus de la piste (décor seul : la route reste sur un seul niveau, aucune physique en plus).
  // Les parois sont au-delà de la zone roulable (half + FENCE), le plafond bien au-dessus de la caméra.
  if (T.tunnels && T.tunnels.length) {
    const kn = new Kit(0), k = new Kit(0), WALL = 0x8d8f99, ROOF = 0x6f717b, OUT = 0x7a7468, YEL = 0xffb703, BLK = 0x1b1b1e, LIGHT = 0xfff2c0;
    const lw = half + FENCE + 7, H1 = 40, H2 = 62, cw = lw - 34;            // paroi, haut de paroi, plafond, largeur du plafond plat
    for (const [f0, f1] of T.tunnels) {
      const i0 = Math.round(f0 * N), i1 = Math.round(f1 * N);
      for (let i = i0; i < i1; i++) {
        for (const sd of [-1, 1]) {
          k.quad(P(i, sd * lw, 0), P(i + 1, sd * lw, 0), P(i + 1, sd * lw, H1), P(i, sd * lw, H1), (i >> 2) % 2 ? WALL : 0x858791);   // paroi
          k.quad(P(i, sd * lw, H1), P(i + 1, sd * lw, H1), P(i + 1, sd * cw, H2), P(i, sd * cw, H2), ROOF);                          // pan coupé
          k.quad(P(i, sd * lw, 4), P(i + 1, sd * lw, 4), P(i + 1, sd * lw, 7), P(i, sd * lw, 7), YEL);                                // liseré jaune
          k.quad(P(i, sd * (lw + 6), 0), P(i + 1, sd * (lw + 6), 0), P(i + 1, sd * (cw + 4), H2 + 8), P(i, sd * (cw + 4), H2 + 8), OUT); // talus extérieur
        }
        k.quad(P(i, -cw, H2), P(i + 1, -cw, H2), P(i + 1, cw, H2), P(i, cw, H2), ROOF);                                              // plafond
        k.quad(P(i, -cw - 4, H2 + 8), P(i + 1, -cw - 4, H2 + 8), P(i + 1, cw + 4, H2 + 8), P(i, cw + 4, H2 + 8), OUT);               // dessus
        if (i % 6 === 2) for (const l of [-0.45, 0.45]) kn.quad(P(i, l * cw - 5, H2 - 0.6), P(i + 2.5, l * cw - 5, H2 - 0.6), P(i + 2.5, l * cw + 5, H2 - 0.6), P(i, l * cw + 5, H2 - 0.6), LIGHT);   // néons
      }
      for (const [ie, dir] of [[i0, -1], [i1, 1]]) {                           // portails : fronton rayé noir et jaune
        const j = ie + dir * 0.3, NS = 14;
        for (let b = 0; b < NS; b++) { const l0 = -lw - 6 + b * (2 * lw + 12) / NS, l1 = l0 + (2 * lw + 12) / NS; k.quad(P(j, l0, H2 - 6), P(j, l1, H2 - 6), P(j, l1, H2 + 10), P(j, l0, H2 + 10), b % 2 ? YEL : BLK); }
        for (const sd of [-1, 1]) k.quad(P(j, sd * lw, 0), P(j, sd * (lw + 8), 0), P(j, sd * (lw + 8), H2 - 6), P(j, sd * lw, H2 - 6), BLK);
      }
    }
    const m = new THREE.Mesh(k.build(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x34363f }));   // un peu de lumière propre : intérieur lisible
    m.castShadow = !!Q.shadow; m.receiveShadow = false; scene.add(m);
    scene.add(new THREE.Mesh(kn.build(), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));                          // néons allumés
  }

  // ---------- Décor instancié ----------
  const CAT = {
    palm: [1, 2, 3].map(s => () => PR.palm(s)), coco: [4, 5].map(s => () => PR.coco(s)), banana: [6, 7].map(s => () => PR.banana(s)),
    mango: [8, 9].map(s => () => PR.mango(s)), flamboyant: [10, 11].map(s => () => PR.flamboyant(s)), fromager: [12, 13].map(s => () => PR.fromager(s)),
    bush: [14, 15, 16, 17].map(s => () => PR.bush(s)), rock: [18, 19].map(s => () => PR.rock(s)), tuft: [20, 21].map(s => () => PR.tuft(s)),
    boutique: [22, 23, 24, 25].map(s => () => PR.boutique(s)), house: [26, 27, 28].map(s => () => PR.house(s)),
    imm3: [() => PR.immeuble(30, 3), () => PR.immeuble(31, 3), () => PR.immeuble(32, 2, true)], imm4: [() => PR.immeuble(33, 4), () => PR.immeuble(34, 5), () => PR.immeuble(35, 4, true)],
    station: [PR.station], stall: [36, 37, 38].map(s => () => PR.stall(s)), parasol: [39, 40, 41].map(s => () => PR.parasol(s)),
    person: [42, 43, 44].map(s => () => PR.person(s)), vendor: [45, 46].map(s => () => PR.person(s, true)), grandstand: [PR.grandstand],
    lamp: [PR.lamp], pole: [47, 48].map(s => () => PR.utilityPole(s)), billboard: [PR.billboard], signBoard: [PR.signBoard], chevron: [PR.chevron], flag: [PR.flag],
    wall: [PR.wall], jersey: [PR.jersey], rail: [PR.rail], tyres: [PR.tyres],
    taxi: [PR.taxiParked], car: [PR.carParked], minibus: [49, 50].map(s => () => PR.minibus(s)), moto: [() => PR.motoParked(51), () => PR.motoParked(52, true)], cart: [53, 54].map(s => () => PR.handcart(s)),
    hill: [55, 56, 57].map(s => () => PR.hill(s)), cloud: [58, 59, 60].map(s => () => PR.cloud(s)),
    pirogue: [61, 62, 63].map(s => () => PR.pirogue(s)), fishHut: [64, 65].map(s => () => PR.fishHut(s)), logPile: [66, 67].map(s => () => PR.logPile(s)), hut: [68, 69, 70].map(s => () => PR.hut(s)),
    neon: [71, 72, 73].map(s => () => PR.neon(s)), mast: [PR.mast], boulder: [74, 75, 76].map(s => () => PR.boulder(s)), floodlight: [PR.floodlight],
    container: [77, 78, 79].map(s => () => PR.container(s)), direction: [PR.direction],
    fan: [0x8d5a3b, 0x6f4328, 0xa9714b].map(c => () => PR.fan(c))
  };
  // décor modélisé dans Blender : remplace le procédural dès que le GLB est chargé (sinon repli procédural)
  const GLB = { boutique: ['boutique'], house: ['maison'], stall: ['etal'], moto: ['benskin'], palm: ['palmier'], imm3: ['immeuble'], imm4: ['immeuble_chantier', 'immeuble'],
    taxi: ['taxi'], minibus: ['minibus'], person: ['personnage_a', 'personnage_b'], vendor: ['personnage_b'], mango: ['manguier'],
    station: ['station'], car: ['voiture'], banana: ['bananier'], flamboyant: ['flamboyant'], fromager: ['fromager'], coco: ['cocotier'], cart: ['charrette'],
    lamp: ['lampadaire'], pole: ['poteau'], billboard: ['panneau'], parasol: ['parasol'] };
  for (const key in GLB) { const ok = GLB[key].filter(n => decorModel(n)); if (ok.length) CAT[key] = ok.map(n => () => decorModel(n)); }
  CAT.callbox = decorModel('callbox') ? [() => decorModel('callbox')] : CAT.parasol;
  const VEG = new Set(['palm', 'coco', 'banana', 'mango', 'flamboyant', 'fromager', 'bush', 'tuft']);
  const NOSHADOW = new Set(['tuft', 'hill', 'cloud', 'person', 'vendor', 'signBoard', 'chevron', 'flag', 'fan']);
  const built = new Map(), lists = new Map();
  const getModel = (key, v) => { const id = key + '#' + v; if (!built.has(id)) built.set(id, CAT[key][v]()); return built.get(id); };
  const decals = new Decals(), M4 = new THREE.Matrix4();
  let shopN = Math.floor(R() * 16), billN = 0;

  // occupation du sol
  const GRID = 170, occ = new Map();
  const cellKey = (x, z) => Math.floor(x / GRID) + ':' + Math.floor(z / GRID);
  // Chaque objet posé réserve son EMPREINTE réelle : un cercle pour la végétation, un rectangle orienté (calculé sur
  // la géométrie du modèle) pour tout le reste. Rien ne peut donc traverser une barrière ni s'encastrer dans un voisin.
  const LIMIT = half + BARRIER + 4.5;                       // aucun objet solide en deçà (face arrière des barrières)
  const fpCache = new Map();
  const footprint = (id, mdl) => {                          // [x0, x1, z0, z1] : emprise complète, puis emprise basse (y < 16)
    if (!fpCache.has(id)) {
      const A = [1e9, -1e9, 1e9, -1e9], Lo = [1e9, -1e9, 1e9, -1e9];
      for (const g of [mdl.fixed, mdl.tint]) if (g) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); for (const F of y < 16 ? [A, Lo] : [A]) { if (x < F[0]) F[0] = x; if (x > F[1]) F[1] = x; if (z < F[2]) F[2] = z; if (z > F[3]) F[3] = z; } } }
      fpCache.set(id, [A, Lo[0] > Lo[1] ? A : Lo]);
    }
    return fpCache.get(id);
  };
  const obb = (F, x, z, ry, SX, SZ, k = 1) => {
    const c = Math.cos(ry), sn = Math.sin(ry), lx = (F[0] + F[1]) / 2 * SX, lz = (F[2] + F[3]) / 2 * SZ, hx = Math.max(0.5, (F[1] - F[0]) / 2 * SX * k), hz = Math.max(0.5, (F[3] - F[2]) / 2 * SZ * k);
    return { x: x + lx * c + lz * sn, z: z - lx * sn + lz * c, hx, hz, c, s: sn, r: Math.hypot(hx, hz) };
  };
  const overlap = (a, b) => {
    const dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz >= (a.r + b.r) ** 2) return false;
    if (a.hx === undefined && b.hx === undefined) return true;
    if (a.hx === undefined || b.hx === undefined) {         // cercle contre rectangle
      const B = a.hx === undefined ? b : a, C = a.hx === undefined ? a : b, ex = C.x - B.x, ez = C.z - B.z;
      const u = ex * B.c - ez * B.s, v = ex * B.s + ez * B.c, qx = u - clamp(u, -B.hx, B.hx), qz = v - clamp(v, -B.hz, B.hz);
      return qx * qx + qz * qz < C.r * C.r;
    }
    for (const [p, q] of [[a, b], [b, a]]) for (const [ax, az] of [[p.c, -p.s], [p.s, p.c]]) {   // axes séparateurs
      const d = Math.abs((q.x - p.x) * ax + (q.z - p.z) * az), ext = (ax === p.c && az === -p.s ? p.hx : p.hz);
      const proj = Math.abs(q.hx * (q.c * ax - q.s * az)) + Math.abs(q.hz * (q.s * ax + q.c * az));
      if (d > ext + proj) return false;
    }
    return true;
  };
  const occHit = e => {
    const gx = Math.floor(e.x / GRID), gz = Math.floor(e.z / GRID);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = occ.get((gx + a) + ':' + (gz + b)); if (l) for (const o of l) if (overlap(e, o)) return true; }
    return false;
  };
  const occAdd = e => { const ck = cellKey(e.x, e.z); if (!occ.has(ck)) occ.set(ck, []); occ.get(ck).push(e); };
  const free = (x, z, r, minTrack) => T.nearest(x, z).d >= minTrack && !occHit({ x, z, r });
  // distance minimale à la piste du pourtour d'un rectangle
  const edgeDist = e => {
    let m = 1e9; const nx = Math.max(1, Math.ceil(e.hx / 7)), nz = Math.max(1, Math.ceil(e.hz / 7));
    const at = (u, v) => { const d = T.nearest(e.x + u * e.c + v * e.s, e.z - u * e.s + v * e.c).d; if (d < m) m = d; };
    for (let i = -nx; i <= nx; i++) { at(e.hx * i / nx, -e.hz); at(e.hx * i / nx, e.hz); }
    for (let j = -nz + 1; j < nz; j++) { at(-e.hx, e.hz * j / nz); at(e.hx, e.hz * j / nz); }
    return m;
  };
  // zone réservée (tribunes, piliers du portique) : repère local d'un objet posé en (x, z) avec la rotation Three ry
  const reserve = (x, z, ry, x0, x1, z0, z1) => occAdd(obb([x0, x1, z0, z1], x, z, ry, 1, 1));
  // pose un modèle ; ang = direction (repère du jeu) vers laquelle regarde sa façade
  const lamps = [], glows = [], smokes = [], anims = [];
  function place(key, x, z, ang, o = {}) {
    if (key !== 'hill') for (const pd of ponds) if (Math.hypot(x - pd[0], z - pd[1]) < pd[2] * 1.12) return null;      // pas de décor dans l'eau
    if (key !== 'hill' && inCross(x, z, 150)) return null;      // rien dans l'emprise du pont
    if (T.cut && key !== 'hill') { const ct = T.cutAt(x, z, 999); if (ct && Math.abs(ct.l) < T.cut.w + 30) return null; }   // ni dans le raccourci
    if (seaS && seaS(x, z) > (key === 'hill' ? -400 : -14)) return null;
    const v = o.v ?? Math.floor(R() * (Q.tier === 'low' ? Math.min(2, CAT[key].length) : CAT[key].length)), mdl = getModel(key, v), s = o.s || 1, r = (o.r ?? mdl.rad ?? 6) * s;
    const id = key + '#' + v, round = (VEG.has(key) && key !== 'bush') || key === 'tuft' || key === 'hill' || o.r != null;
    let ent = { x, z, r };
    if (round) { if (!o.force && !free(x, z, r, o.minTrack ?? half + BARRIER + 4 + Math.min(r, 20))) return null; }
    else if (!o.force) {
      const [F, Lo] = footprint(id, mdl), SX = s * (o.sx || 1), SZ = s * (o.sz || 1);
      for (let pass = 0; ; pass++) {                           // trop près de la piste : on recule l'objet une fois, sinon on renonce
        const nr = T.nearest(x, z); if (nr.d < (o.minTrack ?? 0)) return null;
        const dm = edgeDist(obb(Lo, x, z, -ang, SX, SZ));
        if (dm >= LIMIT) break;
        if (pass || LIMIT - dm > 34) return null;
        const tp = T.pts[nr.i], k = (LIMIT - dm + 1.5) / Math.max(nr.d, 1); x += (x - tp[0]) * k; z += (z - tp[1]) * k;
      }
      ent = obb(F, x, z, -ang, SX, SZ, 0.94);
      if (occHit(ent)) return null;
      if (seaS && seaS(x, z) > -14) return null;
    }
    let gy = groundH(x, z);
    if (r > 12 && !VEG.has(key) && !o.ghost) { const q = r * 0.55; gy = Math.min(gy, groundH(x + q, z + q), groundH(x - q, z + q), groundH(x + q, z - q), groundH(x - q, z - q)); }
    const it = { x, z, y: gy, ry: -ang, s, sx: o.sx, sy: o.sy, sz: o.sz, color: o.color, shade: o.shade };
    if (key === 'lamp') lamps.push([x, gy, z, ang]);
    if (key === 'neon') glows.push([x, gy + (mdl.glow || 40), z, o.color || 0xffffff, 70]);
    if (key === 'floodlight') glows.push([x + Math.cos(ang) * 4, gy + 88, z + Math.sin(ang) * 4, 0xfff3c4, 130]);
    if (key === 'stall' && smokes.length < 10 && R() < 0.35) smokes.push([x, gy + 13, z]);
    if (!lists.has(id)) lists.set(id, []); lists.get(id).push(it);
    if (!o.ghost) occAdd(ent);
    if (mdl.signs) {
      instMatrix(it, M4);
      mdl.signs.forEach((sg, n) => {
        let cell = sg.cell === 'bill' ? 'bill' + (o.bill ?? (billN++ % 4)) : sg.cell || (o.cells ? o.cells[n % o.cells.length] : 'shop' + (shopN++ % 16));
        let uv = CELL[cell]; if (o.flip) uv = [uv[2], uv[1], uv[0], uv[3]];
        decals.add(M4, uv, sg.x, sg.y, sg.z, sg.w, sg.h, sg.yaw || 0);
      });
    }
    return it;
  }
  const faceTrack = (i, side) => { const d = T.dir[wrap(i)]; return Math.atan2(-side * d[0], side * d[1]); };
  const along = (i, back) => { const d = T.dir[wrap(i)]; return Math.atan2(d[1], d[0]) + (back ? Math.PI : 0); };
  const wallCol = () => pick(PR.PAL.wall), cloth = () => pick(PR.PAL.cloth);
  atlas(aniso);

  for (const [i, sd] of STAND_SPOTS(N)) {
    const p = T.pts[i], d = T.dir[i], Ls = half + STAND_OFF;
    reserve(p[0] - d[1] * sd * Ls, p[1] + d[0] * sd * Ls, Math.atan2(sd * d[1], -sd * d[0]), -70, 70, -48, 6);
  }
  { const p = T.pts[0], d = T.dir[0], gs = GATE_SCALE(half), ry = Math.atan2(d[0], d[1]) + Math.PI;
    for (const sd of [-1, 1]) reserve(p[0], p[1], ry, sd * 96 * gs - 12 * gs, sd * 96 * gs + 12 * gs, -14 * gs, 14 * gs); }

  // --- barrières : matérialisent la limite physique existante ---
  {
    const off = half + BARRIER, FLAG = [0x1b1b1e, 0xffb703, 0xf4f2ec];
    for (const s of [-1, 1]) for (let i = 0; i < N; i += 2) {
      const a = P(i, s * off), b = P(i + 2, s * off), mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2, len = Math.hypot(b[0] - a[0], b[2] - a[2]);
      if (len < 5 || T.nearest(mx, mz).d < off - 5) continue;
      const ang = Math.atan2(b[2] - a[2], b[0] - a[0]), z = zoneAt(i), sx = len / 20 + 0.02, n = i >> 1;
      const outside = corner[wrap(i + 1)] > 0.45 && Math.sign(curv[wrap(i + 1)]) === -s;
      if (z === 'vert' && !outside) place('rail', mx, mz, ang + (s > 0 ? Math.PI : 0), { force: true, ghost: true, sx });
      else place('jersey', mx, mz, ang, { force: true, ghost: true, sx, color: z === 'stade' ? FLAG[(n / 2 | 0) % 3] : (outside ? (n % 2 ? 0xd62828 : 0xf4f2ec) : (n % 4 === 0 ? 0xffb703 : 0xffffff)) });
      if (outside) { const q = P(i + 1, s * (off - 6)); place('tyres', q[0], q[2], ang, { force: true, ghost: true, sx, color: n % 2 ? 0xd62828 : 0xf4f2ec }); }
    }
  }

  // --- éléments uniques ---
  const rowOff = { front: half + BARRIER + 11, mid: half + BARRIER + 30, build: half + BARRIER + 40, back: half + BARRIER + 112 };
  // tribunes : remplacées par le modèle Blender public/models/grandstand.glb (posé dans game.js, zone de départ)
  if (TH.zones.some(z => z[1] === 'carrefour')) {
    const z0 = TH.zones.findIndex(z => z[1] === 'carrefour'), f = (TH.zones[z0 - 1][0] + TH.zones[z0][0]) / 2;
    for (const d of [0, 6, -6, 12, -12, 18, -18]) { let ok = false; for (const s of [-1, 1]) { const i = Math.round(f * N) + d, q = P(i, s * (half + BARRIER + 46)); if (place('station', q[0], q[2], faceTrack(i, s), { color: 0xd62828, minTrack: half + BARRIER + 40 })) { ok = true; break; } } if (ok) break; }
  }
  // panneaux de freinage et balises de virage
  for (const run of runs) {
    const out = -run.sg, len = run.e - run.s;
    if (len > 12) [['b150', 17], ['b100', 11], ['b50', 5]].forEach(([cell, d]) => { const i = run.s - d, q = P(i, out * (half + BARRIER + 9)); place('signBoard', q[0], q[2], along(i, true) + out * 0.35, { cells: [cell], minTrack: half + BARRIER + 5 }); });
    for (let i = run.s + 2; i < run.e + 4; i += 5) { const q = P(i, out * (half + BARRIER + 10)); place('chevron', q[0], q[2], faceTrack(i, out) - out * 0.5, { cells: ['chev'], flip: run.sg < 0, minTrack: half + BARRIER + 5 }); }
  }

  // --- rangées le long de la piste ---
  function row(side, off, fn) {
    let wait = R() * 30, prev = null;
    for (let i = 0; i < N; i++) {
      const q = P(i, side * off);
      if (prev) wait -= Math.hypot(q[0] - prev[0], q[2] - prev[2]); prev = q;
      if (wait > 0) continue;
      const sp = fn(i, zoneAt(i)); if (!sp) { wait = 14; continue; }
      const mdlAng = sp.ang === 'along' ? along(i, R() < 0.5) : sp.ang === 'rand' ? R() * TAU : faceTrack(i, side) + (sp.jit || 0) * (R() - 0.5);
      const it = place(sp.key, q[0], q[2], mdlAng, { minTrack: off - 7, ...sp });
      wait = it ? sp.gap : 12;
    }
  }
  const D = Q.density;
  const BUILD = {
    quartier: ['boutique', 'boutique', 'imm3', 'house', 'imm4', 'boutique', 'imm3'], carrefour: ['boutique', 'imm3', 'imm4', 'boutique'],
    marche: ['boutique', 'house', 'boutique', 'mango'], residentiel: ['house', 'house', 'mango', 'house', 'banana'], stade: ['billboard', 'imm3', 'billboard'],
    vert: ['palm', 'coco', 'banana', 'fromager', 'mango', 'flamboyant', 'palm'],
    plage: ['coco', 'coco', 'palm', 'coco', 'house', 'coco', 'palm'], jungle: ['fromager', 'fromager', 'banana', 'palm', 'mango', 'fromager', 'flamboyant', 'banana']
  };
  const FRONT = {
    quartier: ['person', 'vendor', 'callbox', 'parasol', 'moto', 'taxi', 'car', 'cart', 'pole', 'bush', 'person', 'vendor', 'minibus'],
    carrefour: ['taxi', 'taxi', 'moto', 'moto', 'minibus', 'person', 'vendor', 'callbox', 'taxi'],
    marche: ['stall', 'stall', 'parasol', 'vendor', 'person', 'cart', 'stall', 'parasol'],
    residentiel: ['wall'], stade: ['flag'], vert: ['bush', 'rock', 'banana', 'bush', 'bush'],
    plage: ['parasol', 'parasol', 'person', 'vendor', 'stall', 'cart', 'parasol', 'bush', 'person'], jungle: ['bush', 'banana', 'rock', 'bush', 'banana', 'bush']
  };
  if (TH.add) for (const [L, src] of [[BUILD, TH.add.build], [FRONT, TH.add.front]]) for (const z in (src || {})) L[z] = L[z].concat(src[z]);
  const NEON = [0xff3df2, 0x2ee6ff, 0xffb703, 0xb48cff, 0xffffff, 0xff7a3d];
  const spec = (key, z) => {
    if (VEG.has(key) || key === 'rock') return { key, ang: 'rand', s: 0.8 + R() * 0.5, gap: (key === 'bush' || key === 'rock' ? 26 + R() * 40 : 44 + R() * 50) / D, shade: vegShade() };
    switch (key) {
      case 'boutique': case 'house': return { key, color: wallCol(), gap: 56 + R() * (z === 'residentiel' ? 40 : 8), jit: 0.1 };
      case 'imm3': case 'imm4': return { key, color: wallCol(), gap: 82 + R() * 10 };
      case 'billboard': return { key, gap: 120, jit: 0.3 };
      case 'pirogue': return { key, ang: 'rand', gap: 40 + R() * 40, color: pick([0x1d8cf8, 0xffb703, 0xf4f2ec, 0x2ec4b6, 0xfb8500, 0xe63946]) };
      case 'fishHut': return { key, gap: 70 + R() * 50, color: pick([0xd9b27c, 0xc9a56a, 0xe6cfa0, 0xbfe0d2, 0xf4b6a6]), jit: 0.5 };
      case 'hut': return { key, gap: 60 + R() * 50, color: pick([0xc98a5a, 0xb8774a, 0xd9a273, 0xa86b42]), ang: 'rand' };
      case 'logPile': return { key, ang: 'along', gap: 70 + R() * 60 };
      case 'neon': return { key, gap: 60 + R() * 50, color: pick(NEON), jit: 0.4 };
      case 'boulder': return { key, ang: 'rand', gap: 60 + R() * 70, s: 0.8 + R() * 0.7 };
      case 'floodlight': return { key, gap: 150 };
      case 'container': return { key, ang: 'along', gap: 64 + R() * 30, color: pick([0x1f6fb2, 0xc0562b, 0x2a8a8a, 0xd9d2c0, 0x8a3f2c, 0x3f4a5a]) };
      case 'direction': return { key, gap: 260, jit: 0.2 };
      case 'taxi': return { key, ang: 'along', gap: 34 + R() * 10 };
      case 'car': case 'minibus': return { key, ang: 'along', gap: 40 + R() * 16, color: pick([0xffffff, 0xc0c4c8, 0x1f6fb2, 0x8a1c1c, 0x2b2b30, 0x1e8a4c, 0xd9d2c0]) };
      case 'moto': return { key, ang: 'along', gap: 16 + R() * 14, color: cloth() };
      case 'cart': return { key, ang: 'rand', gap: 26 + R() * 20 };
      case 'person': case 'vendor': return { key, ang: 'rand', gap: 14 + R() * 26, color: cloth(), s: 1.05 };
      case 'stall': return { key, gap: 26 + R() * 8, color: pick([0xffffff, 0x4a90d9, 0xe6b422, 0x5fb36a, 0xe07a5f]), jit: 0.3 };
      case 'parasol': return { key, gap: 24 + R() * 14, color: pick([0xe63946, 0xffb703, 0x1d8cf8, 0x2ec4b6, 0xffffff, 0xf15bb5]), ang: 'rand' };
      case 'callbox': return { key, gap: 30 + R() * 14, cells: ['shop1'], color: 0xffb703, jit: 0.3 };
      case 'wall': return { key, ang: 'along', gap: R() < 0.12 ? 44 : 19.4, color: pick([0xe9dcc4, 0xe9dcc4, 0xd9c7a8, 0xcfd8dc]), r: 4 };
      case 'flag': return { key, gap: 46, color: [0xffb703, 0x1b1b1e][flagN++ % 2], ang: 'along' };
      default: return { key, gap: 60 + R() * 60 };
    }
  };
  let flagN = 0;
  const vegShade = () => { const c = new THREE.Color().setHSL(0.22 + R() * 0.12, 0.25, 0.8 + R() * 0.2); return c.getHex(); };
  const SHIRT = [0xffb703, 0xf4f2ec, 0x1d8cf8, 0xe63946, 0x2ec4b6, 0xf15bb5, 0xfb8500, 0x8ac926, 0x9b5de5, 0x1b1b1e, 0xffd23f, 0x3a86ff];
  for (const s of [-1, 1]) {
    // supporters massés derrière les barrières, par groupes (départ, quartiers animés, extérieur des virages)
    row(s, half + BARRIER + 9.5, (i, z) => (z === 'stade' || ((URBAN[z] || z === 'plage') && noise2(i * 0.06 + 31, s * 3.7 + trackId) > (z === 'marche' || z === 'carrefour' ? 0.52 : 0.6))) ? { key: 'fan', gap: 8.5 + R() * 5, color: pick(SHIRT), jit: 0.7, s: 2.45 + R() * 0.3 } : null);
    row(s, half + BARRIER + 10, (i, z) => URBAN[z] && z !== 'stade' ? { key: R() < 0.7 ? 'lamp' : 'pole', gap: 150 + R() * 30 } : null);        // éclairage public
    row(s, rowOff.build, (i, z) => spec(pick(BUILD[z]), z));                                                                              // façades
    row(s, rowOff.front, (i, z) => R() < D || z === 'residentiel' || z === 'stade' ? spec(pick(FRONT[z]), z) : null);                        // vie de rue
    row(s, rowOff.mid, (i, z) => z === 'marche' ? spec(pick(['stall', 'parasol', 'person', 'vendor']), z) : z === 'residentiel' ? spec(pick(['banana', 'bush', 'person', 'bush']), z) : z === 'carrefour' ? spec(pick(['moto', 'person', 'cart']), z) : null);
    if (Q.tier !== 'low') row(s, rowOff.back, (i, z) => spec(pick(URBAN[z] ? (z === 'residentiel' || z === 'marche' ? ['house', 'mango', 'palm', 'house', 'coco', 'flamboyant'] : ['imm4', 'imm3', 'mango', 'imm4', 'palm', 'house']) : BUILD.vert), z));
  }

  // --- végétation dispersée (au-delà des rangées et au centre du circuit) ---
  {
    const OUT = ['palm', 'palm', 'palm', 'coco', 'banana', 'banana', 'mango', 'fromager', 'flamboyant', 'bush', 'bush', 'bush', 'rock'];
    const CITY = ['mango', 'palm', 'coco', 'bush', 'flamboyant', 'banana', 'house', 'house', 'boutique'];
    const tries = Q.scatter;
    for (let k = 0; k < tries; k++) {
      const x = B.minX - 520 + R() * (B.maxX - B.minX + 1040), z = B.minY - 520 + R() * (B.maxY - B.minY + 1040), nr = T.nearest(x, z);
      if (nr.d < half + BARRIER + 12) continue;
      const zn = zoneAt(nr.i), far = nr.d > half + 420, city = URBAN[zn] && !far;
      if (city && R() < 0.35) continue;
      const key = pick(city ? CITY : OUT), sp = spec(key, zn);
      const tp = T.pts[nr.i];
      place(key, x, z, VEG.has(key) || key === 'rock' ? R() * TAU : Math.atan2(tp[1] - z, tp[0] - x), { ...sp, s: (sp.s || 1) * (far && VEG.has(key) ? 1.15 : 1), minTrack: half + BARRIER + 10 });
    }
    for (let k = 0; k < Q.tufts; k++) {                 // touffes d'herbe jusque dans les dégagements (aucune collision)
      const i = Math.floor(R() * N), s = R() < 0.5 ? -1 : 1, off = half + 14 + R() * R() * 260, q = P(i, s * off);
      if (T.nearest(q[0], q[2]).d < half + 12) continue;
      place('tuft', q[0], q[2], R() * TAU, { force: true, ghost: true, s: 0.45 + R() * 0.55, shade: vegShade() });
    }
  }

  // --- éléments propres au circuit, hors rangées ---
  if (TH.add && TH.add.masts) for (let k = 0, n = 0; k < 400 && n < TH.add.masts; k++) {          // pylônes relais sur les hauteurs
    const x = B.minX - 300 + R() * (B.maxX - B.minX + 600), z = B.minY - 300 + R() * (B.maxY - B.minY + 600), d = T.nearest(x, z).d;
    if (d > 260 && d < 700 && groundH(x, z) > 40 && place('mast', x, z, R() * TAU, { minTrack: 240 })) n++;
  }
  const flatMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  if (TH.add && TH.add.boats && seaS) {                                                          // pirogues à voile au large, qui tanguent
    const [sx, sz] = TH.sea.dir, off = -seaS(0, 0), u0 = cx * -sz + cz * sx, boats = [];
    for (let k = 0; k < TH.add.boats; k++) {
      const mdl = PR.sailBoat(80 + k), d = 150 + R() * 620, u = u0 + (R() - 0.5) * ext * 1.5, g = new THREE.Group();
      g.add(new THREE.Mesh(mdl.fixed, flatMat));
      if (mdl.tint) g.add(new THREE.Mesh(mdl.tint, new THREE.MeshLambertMaterial({ vertexColors: true, color: pick([0x1d8cf8, 0xffb703, 0xf4f2ec, 0xfb8500, 0x2ec4b6]) })));
      g.position.set(sx * (off + d) - sz * u, -3.4, sz * (off + d) + sx * u); g.rotation.y = R() * TAU; g.scale.setScalar(1.3 + R() * 0.5);
      g.userData = { ph: R() * TAU, vx: (R() - 0.5) * 7, vz: (R() - 0.5) * 7 }; scene.add(g); boats.push(g);
    }
    anims.push(t => { for (const g of boats) { const u = g.userData; g.position.y = -3.4 + Math.sin(t * 0.9 + u.ph) * 0.8; g.rotation.z = Math.sin(t * 0.7 + u.ph) * 0.06; g.rotation.x = Math.cos(t * 0.8 + u.ph) * 0.04; } });
  }
  if (!TH.night) {                                                                               // oiseaux : vols qui tournent au-dessus du circuit
    const nb = Q.tier === 'low' ? 9 : 21, pos = new Float32Array(nb * 18), bs = [];
    const fl = [0, 1, 2].map(() => { const i = Math.floor(R() * N), q = T.pts[i]; return [q[0] + (R() - 0.5) * 500, q[1] + (R() - 0.5) * 500]; });
    for (let k = 0; k < nb; k++) bs.push({ c: fl[k % 3], r: 150 + R() * 190, ph: R() * TAU, y: 170 + R() * 130, sp: (0.14 + R() * 0.08) * (k % 3 === 1 ? -1 : 1), fp: R() * TAU, sz: 0.8 + R() * 0.5 });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: (TH.add && TH.add.birds) || 0x2b2f36, side: THREE.DoubleSide })); m.frustumCulled = false; scene.add(m);
    anims.push(t => {
      for (let k = 0; k < nb; k++) {
        const b = bs[k], a = b.ph + t * b.sp, ca = Math.cos(a), sa = Math.sin(a), sg = Math.sign(b.sp), x = b.c[0] + ca * b.r, z = b.c[1] + sa * b.r, y = b.y + Math.sin(t * 0.5 + b.ph) * 12;
        const fx = -sa * sg, fz = ca * sg, w = 11 * b.sz, flap = Math.sin(t * 7 + b.fp) * 5 * b.sz, o = k * 18;
        const nx = x + fx * 6 * b.sz, nz = z + fz * 6 * b.sz, tx = x - fx * 4 * b.sz, tz = z - fz * 4 * b.sz;
        pos.set([nx, y, nz, tx, y, tz, x - fz * w, y + flap, z + fx * w, nx, y, nz, x + fz * w, y + flap, z - fx * w, tx, y, tz], o);
      }
      g.attributes.position.needsUpdate = true;
    });
  }
  if (smokes.length && Q.tier !== 'low') {                                                       // fumée des grillades au marché
    const PER = 6, n = smokes.length * PER, pos = new Float32Array(n * 3), col = new Float32Array(n * 4);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4));
    const puff = canvasTex(64, 64, c => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.5, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); });
    const m = new THREE.Points(g, new THREE.PointsMaterial({ map: puff, size: 26, vertexColors: true, transparent: true, depthWrite: false })); m.frustumCulled = false; scene.add(m);
    anims.push(t => {
      for (let k = 0; k < n; k++) {
        const sm = smokes[(k / PER) | 0], age = (t * 0.22 + (k % PER) / PER + ((k / PER) | 0) * 0.37) % 1;
        pos[k * 3] = sm[0] + Math.sin(age * 5 + k) * 4 * age + age * 9; pos[k * 3 + 1] = sm[1] + age * 46; pos[k * 3 + 2] = sm[2] + Math.cos(age * 4 + k * 2) * 4 * age;
        col[k * 4] = col[k * 4 + 1] = col[k * 4 + 2] = 0.86; col[k * 4 + 3] = Math.sin(age * Math.PI) * 0.5;
      }
      g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
    });
  }
  if (seaAnim) anims.push(seaAnim);
  if (Q.tier !== 'low') {                                                                        // confettis au-dessus de la ligne de départ
    const n = 150, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), P0 = T.pts[0], D0 = T.dir[0], h0 = Hh[0], cs = [], c = new THREE.Color();
    const PAL = [0xffb703, 0xffffff, 0xffd23f, 0x1d8cf8, 0xf15bb5, 0x2ec4b6, 0xfb8500];
    for (let k = 0; k < n; k++) { cs.push([(R() - 0.5) * 2 * (half + 70), (R() - 0.5) * 260, R() * 95, 13 + R() * 12, R() * TAU]); c.set(PAL[k % PAL.length]).toArray(col, k * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.4, vertexColors: true, transparent: true, opacity: 0.95 })); m.frustumCulled = false; scene.add(m);
    anims.push(t => {
      for (let k = 0; k < n; k++) {
        const q = cs[k], y = 100 - ((q[2] + t * q[3]) % 66), l = q[0] + Math.sin(t * 1.3 + q[4]) * 6, a = q[1] + Math.cos(t * 0.9 + q[4]) * 5;
        pos[k * 3] = P0[0] + D0[0] * a - D0[1] * l; pos[k * 3 + 1] = h0 + y; pos[k * 3 + 2] = P0[1] + D0[1] * a + D0[0] * l;
      }
      g.attributes.position.needsUpdate = true;
    });
  }
  if (glows.length) {                                                                            // halos colorés : néons, projecteurs
    const dot = canvasTex(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
    for (const size of [70, 130]) {
      const L = glows.filter(q => q[4] === size); if (!L.length) continue;
      const gp = [], gc = [], c = new THREE.Color(); for (const q of L) { gp.push(q[0], q[1], q[2]); c.set(q[3]); gc.push(c.r, c.g, c.b); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3));
      const m = new THREE.Points(g, new THREE.PointsMaterial({ map: dot, size: TH.night ? size : size * 0.4, vertexColors: true, transparent: true, opacity: TH.night ? 1 : 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      m.frustumCulled = false; scene.add(m);
    }
  }

  // --- nuit : halos des lampadaires et étoiles ---
  if (TH.night) {
    const dot = canvasTex(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,236,170,1)'); g.addColorStop(0.25, 'rgba(255,214,120,.55)'); g.addColorStop(1, 'rgba(255,200,90,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
    let lh = 30; try { const g = getModel('lamp', 0).fixed; g.computeBoundingBox(); lh = g.boundingBox.max.y * 0.95; } catch {}
    const lp = []; for (const [x, y, z, ang] of lamps) lp.push(x + Math.cos(ang) * 5, y + lh, z + Math.sin(ang) * 5);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    const halo = new THREE.Points(lg, new THREE.PointsMaterial({ map: dot, size: 46, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    halo.frustumCulled = false; scene.add(halo);
    const sp = []; for (let k = 0; k < 500; k++) { const a = R() * TAU, e = 0.08 + R() * 1.4, r = 4800; sp.push(cx + Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, cz + Math.sin(a) * Math.cos(e) * r); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xdfe8ff, size: 2.2, sizeAttenuation: false, fog: false, depthWrite: false }));
    stars.frustumCulled = false; scene.add(stars);
  }

  // --- lointains : collines de Yaoundé, silhouette du centre-ville, nuages ---
  {
    const n = 30;
    for (let k = 0; k < n; k++) {
      const a = k / n * TAU + R() * 0.15, near = k % 2 === 0, rad = ext / 2 + (near ? 1250 : 2000) + R() * 350, w = (near ? 520 : 900) + R() * 380;
      place('hill', cx + Math.cos(a) * rad, cz + Math.sin(a) * rad, R() * TAU, { force: true, ghost: true, sx: w, sz: w * (0.7 + R() * 0.5), sy: (near ? 200 : 380) + R() * 190, shade: near ? 0xffffff : 0xb9d3e6 });
    }
    const tk = new Kit(0.3);
    for (const a0 of [0.9, 3.6]) for (let k = 0; k < 9; k++) {
      const a = a0 + (k - 4) * 0.045, rad = ext / 2 + 1000 + R() * 160, w = 50 + R() * 60, h = 130 + R() * 300 * (k % 3 === 1 ? 1 : 0.5);
      const tx = cx + Math.cos(a) * rad, tz = cz + Math.sin(a) * rad, ry = R() * 3, tc = pick([0xc9d6df, 0xb7c4cf, 0xd9dfe4, 0xa9bccb, 0xe3d9c6]);
      if (seaS && seaS(tx, tz) > -400) continue;
      tk.box(w, h, w, tc, tx, h / 2, tz, { ry, top: 0xe8eef2 });
      for (let y = 22; y < h - 8; y += 20) tk.box(w + 1.5, 7, w + 1.5, 0x5f7890, tx, y, tz, { ry, ao: 0 });      // bandeaux vitrés
      if (h > 200) { tk.box(w * 0.6, 30, w * 0.6, tc, tx, h + 15, tz, { ry }); tk.cyl(1.2, 1.2, 46, 0xd0d6da, tx, h + 52, tz, 4); }
    }
    scene.add(new THREE.Mesh(tk.build(), new THREE.MeshLambertMaterial({ vertexColors: true })));
  }
  const cloudGroup = new THREE.Group(); cloudGroup.position.set(cx, 0, cz); scene.add(cloudGroup);
  {
    const mCloud = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, emissive: TH.cloud });
    const items = [[], [], []];
    for (let k = 0; k < Q.clouds; k++) { const a = R() * TAU, rad = 2300 + R() * 1700, s = 300 + R() * 340; items[k % 3].push({ x: Math.cos(a) * rad, y: 700 + R() * 550, z: Math.sin(a) * rad, ry: R() * TAU, s, sy: 0.5 }); }
    items.forEach((l, v) => { if (l.length) { const im = instances(getModel('cloud', v).fixed, mCloud, l, { cast: false, receive: false }); im.frustumCulled = false; cloudGroup.add(im); } });
  }

  // portique de départ : remplacé par le modèle Blender gate.glb (posé dans game.js)

  // --- création des maillages instanciés ---
  const CH = 950;
  // distance d'affichage par lot : les petits objets disparaissent tôt, les bâtiments plus tard, les grands repères jamais
  const SMALL = new Set(['person', 'vendor', 'stall', 'parasol', 'cart', 'moto', 'callbox', 'tuft', 'bush', 'rock', 'flag', 'wall', 'banana', 'pole', 'lamp', 'tyres', 'car', 'taxi', 'minibus', 'pirogue', 'logPile', 'neon', 'fan']);
  const KEEP = new Set(['hill', 'imm3', 'imm4', 'billboard', 'station', 'mast', 'floodlight']);
  // Grain de matière sur les murs, la tôle, le béton, le bois : texture CC0 projetée selon 3 axes (pas besoin d'UV),
  // qui ne fait que moduler la couleur peinte. Désactivé en qualité basse.
  const triMat = (name, scale, amt) => {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true });
    const tex = new THREE.TextureLoader().load('textures/' + name + '_512.jpg'); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
    m.onBeforeCompile = sh => {
      sh.uniforms.uDet = { value: tex };
      sh.vertexShader = 'varying vec3 vWp;\nvarying vec3 vWn;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      #ifdef USE_INSTANCING
        mat4 wm = modelMatrix * instanceMatrix;
      #else
        mat4 wm = modelMatrix;
      #endif
      vWp = (wm * vec4(transformed, 1.0)).xyz; vWn = normalize(mat3(wm) * objectNormal);`);
      sh.fragmentShader = 'uniform sampler2D uDet;\nvarying vec3 vWp;\nvarying vec3 vWn;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 bw = abs(vWn); bw /= (bw.x + bw.y + bw.z);
      vec3 dt = texture2D(uDet, vWp.zy * ${scale.toFixed(4)}).rgb * bw.x + texture2D(uDet, vWp.xz * ${scale.toFixed(4)}).rgb * bw.y + texture2D(uDet, vWp.xy * ${scale.toFixed(4)}).rgb * bw.z;
      float avg = dot(textureLod(uDet, vec2(0.5), 9.0).rgb, vec3(0.3333)) + 0.001;
      diffuseColor.rgb *= mix(1.0, clamp(dot(dt, vec3(0.3333)) / avg, 0.55, 1.5), ${amt.toFixed(2)});`);
    };
    m.customProgramCacheKey = () => 'tri' + name + scale + amt;
    return m;
  };
  const TINTMAT = {}, FIXMAT = {};
  if (Q.tier !== 'low') {
    const plaster = triMat('plaster', 0.021, 0.75), tin = triMat('tin', 0.03, 0.8), concrete = triMat('concrete', 0.03, 0.8), wood = triMat('wood', 0.035, 0.8);
    for (const k of ['boutique', 'house', 'imm3', 'imm4', 'fishHut', 'hut', 'wall']) TINTMAT[k] = plaster;
    TINTMAT.container = tin; TINTMAT.jersey = concrete; FIXMAT.logPile = wood;
  }
  const mFlag = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });     // étoffe des drapeaux : ondule au vent
  mFlag.onBeforeCompile = sh => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float fph = instanceMatrix[3].x * 0.05 + instanceMatrix[3].z * 0.03;
      #else
        float fph = 0.0;
      #endif
      float fz = max(0.0, -position.z - 0.4);
      transformed.x += sin(uTime * 6.0 - fz * 0.6 + fph) * fz * 0.11;
      transformed.y += sin(uTime * 4.3 - fz * 0.4 + fph) * fz * 0.035 - fz * fz * 0.006;`);
  };
  TINTMAT.flag = mFlag;
  // personnages : les supporters sautent et agitent les bras, les passants se balancent doucement (tout sur le GPU)
  const alive = (m, fan) => { m.onBeforeCompile = sh => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float cr = fract(sin(instanceMatrix[3].x * 12.9898 + instanceMatrix[3].z * 78.233) * 43758.5453);
      #else
        float cr = 0.0;
      #endif
      ${fan ? `float mood = smoothstep(0.3, 0.7, sin(uTime * 0.37 + cr * 6.283) * 0.5 + 0.5);
      float hop = pow(abs(sin(uTime * (4.2 + cr * 2.4) + cr * 6.283)), 2.0) * mood;
      float arm = smoothstep(1.3, 1.7, abs(position.z)) * max(0.0, position.y - 3.4);
      transformed.z += (sin(uTime * (7.0 + cr * 3.0) + cr * 20.0) * 0.32 * (0.25 + mood) - sign(position.z) * 0.5 * (1.0 - mood)) * arm;
      transformed.y += hop * 0.8 - arm * 0.45 * (1.0 - mood);
      transformed.x += sin(uTime * 2.3 + cr * 9.0) * 0.024 * position.y;` : `float hgt = max(0.0, position.y);
      transformed.z += sin(uTime * 1.7 + cr * 6.283) * 0.03 * hgt;
      transformed.x += sin(uTime * 1.1 + cr * 11.0) * 0.018 * hgt;
      transformed.y += sin(uTime * 3.4 + cr * 6.283) * 0.012 * hgt;`}`);
  }; m.customProgramCacheKey = () => fan ? 'fan' : 'ppl'; return m; };
  const mFan = alive(new THREE.MeshLambertMaterial({ vertexColors: true }), true), mPpl = alive(new THREE.MeshLambertMaterial({ vertexColors: true }), false);
  TINTMAT.fan = FIXMAT.fan = mFan;
  for (const k of ['person', 'vendor']) TINTMAT[k] = FIXMAT[k] = mPpl;
  const lodK = Q.tier === 'low' ? 0.6 : Q.tier === 'medium' ? 0.8 : 1, lods = [];
  for (const [id, all] of lists) {
    const [key, v] = id.split('#'), mdl = getModel(key, +v), veg = VEG.has(key), cast = !!Q.shadow && !NOSHADOW.has(key) && !(Q.tier !== 'high' && SMALL.has(key));
    const far = key === 'hill', chunks = new Map();
    if (far || all.length < 20) chunks.set('', all);
    else for (const it of all) { const ck = Math.floor(it.x / CH) + ':' + Math.floor(it.z / CH); if (!chunks.has(ck)) chunks.set(ck, []); chunks.get(ck).push(it); }
    for (const items of chunks.values()) {
      const ms = [];
      if (mdl.fixed) ms.push(instances(mdl.fixed, veg ? mVeg : (FIXMAT[key] || mSolid), items.map(it => ({ ...it, color: it.shade })), { cast, receive: !far, tint: items.some(it => it.shade != null) }));
      if (mdl.tint) ms.push(instances(mdl.tint, TINTMAT[key] || mSolid, items, { cast, receive: true, tint: true }));
      for (const m of ms) { m.name = key; scene.add(m); }
      if (!far) {
        let mx = 0, mz = 0; for (const it of items) { mx += it.x; mz += it.z; } mx /= items.length; mz /= items.length;
        let rad = 0; for (const it of items) rad = Math.max(rad, Math.hypot(it.x - mx, it.z - mz));
        if (rad < 1100) {
          // version allégée affichée au-delà d'une certaine distance (les ombres ne portent pas si loin)
          const lm = [], lf = mdl.fixed && simplify(mdl.fixed), lt = mdl.tint && simplify(mdl.tint);
          if (lf || lt) {
            if (mdl.fixed) lm.push(instances(lf || mdl.fixed, veg ? mVeg : (FIXMAT[key] || mSolid), items.map(it => ({ ...it, color: it.shade })), { cast: false, receive: false, tint: items.some(it => it.shade != null) }));
            if (mdl.tint) lm.push(instances(lt || mdl.tint, TINTMAT[key] || mSolid, items, { cast: false, receive: false, tint: true }));
            for (const m of lm) { m.visible = false; scene.add(m); }
          }
          lods.push({ ms, lm, x: mx, z: mz, n: 620 * lodK + rad, d: KEEP.has(key) ? Infinity : (SMALL.has(key) ? 1300 : 2500) * lodK + rad });
        }
      }
    }
  }
  const dm = decals.build(layer(new THREE.MeshLambertMaterial({ map: ATLAS }), 3)); if (dm) scene.add(dm);

  // ---------- Mise à jour par image ----------
  const info = { instances: [...lists.values()].reduce((a, l) => a + l.length, 0), models: built.size };
  return {
    sun, info,
    update(dt, camera, fx, fz) {
      uTime.value += dt;
      for (const f of anims) f(uTime.value);
      sky.position.copy(camera.position);
      cloudGroup.rotation.y += dt * 0.004;
      sun.position.set(fx + sunDir.x * 700, sunDir.y * 700, fz + sunDir.z * 700); sun.target.position.set(fx, 0, fz);
      for (const l of lods) {
        const dd = Math.hypot(l.x - fx, l.z - fz), lodOn = l.lm.length > 0 && dd > l.n, v = dd < l.d && !lodOn, v2 = dd < l.d && lodOn;
        if (l.ms[0].visible !== v) for (const m of l.ms) m.visible = v;
        if (l.lm.length && l.lm[0].visible !== v2) for (const m of l.lm) m.visible = v2;
      }
    }
  };
}
