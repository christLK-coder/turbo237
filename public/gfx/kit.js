// TURBO 237 — boîte à outils graphique : construction de modèles low-poly fusionnés,
// instanciation, textures procédurales, qualité adaptative.
// Principe : chaque modèle = UNE géométrie (couleurs par sommet, ombrage plat, faux AO),
// affichée en InstancedMesh → très peu d'appels de rendu, aucun fichier externe à charger.
import * as THREE from '../vendor/three.module.js';

export const rng = seed => { let s = (seed >>> 0) % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;

// bruit de valeur 2D lissé (variation de couleur du terrain, etc.)
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(h2(xi, yi), h2(xi + 1, yi), u), lerp(h2(xi, yi + 1), h2(xi + 1, yi + 1), u), v);
}

// ---------- Qualité adaptative ----------
export function detectQuality() {
  const forced = new URLSearchParams(location.search).get('q') || localStorage.getItem('t237_quality');
  const touch = matchMedia('(pointer: coarse)').matches;
  const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
  // téléphone : décor léger par défaut (seuls les appareils puissants passent en moyen) mais image nette — la
  // définition s'ajuste ensuite toute seule à la puissance de l'appareil (adaptQuality)
  let tier = touch ? ((mem >= 6 && cores >= 8) ? 'medium' : 'low') : (cores <= 2 ? 'medium' : 'high');
  if (['low', 'medium', 'high'].includes(forced)) tier = forced;
  const Q = {
    low:    { tier, dpr: 1,    shadow: 0,    density: 0.55, wind: false, aa: false, aniso: 2, clouds: 6,  tufts: 0, scatter: 520, tex: 256, cell: 56 },
    medium: { tier, dpr: 1.5,  shadow: 1024, density: 0.8,  wind: true,  aa: false, aniso: 4, clouds: 10, tufts: 500, scatter: 1300, tex: 512, cell: 40 },
    high:   { tier, dpr: 2,    shadow: 2048, density: 1,    wind: true,  aa: true,  aniso: 8, clouds: 14, tufts: 1400, scatter: 2600, tex: 1024, cell: 30 }
  }[tier];
  if (touch && tier === 'low') Q.dpr = 1.5;
  Q.dpr = Math.min(devicePixelRatio || 1, Q.dpr);
  return Q;
}

// ---------- Constructeur de géométrie fusionnée ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3();
const _c1 = new THREE.Color(), _c2 = new THREE.Color();

export class Kit {
  constructor(ao = 0.22) { this.pos = []; this.nrm = []; this.col = []; this.ao = ao; }

  // triangle brut (couleurs linéaires THREE.Color ou hex)
  tri(a, b, c, ca, cb = ca, cc = ca) {
    _a.fromArray(a); _b.fromArray(b); _c.fromArray(c);
    _n.subVectors(_b, _a).cross(_p.subVectors(_c, _a)).normalize();
    this.pos.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) this.nrm.push(_n.x, _n.y, _n.z);
    for (const k of [ca, cb, cc]) { _c1.set(k); this.col.push(_c1.r, _c1.g, _c1.b); }
  }
  quad(a, b, c, d, ca, cb = ca) { this.tri(a, b, c, ca, ca, cb); this.tri(a, c, d, ca, cb, cb); }

  // ajoute une géométrie THREE transformée ; o : rx ry rz sx sy sz, ao (assombrissement du bas), top (couleur du haut)
  put(geo, color, x = 0, y = 0, z = 0, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const p = g.attributes.position.array;
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); _q.setFromEuler(_e);
    _m.compose(_p.set(x, y, z), _q, _s.set(o.sx || 1, o.sy || 1, o.sz || 1));
    let y0 = Infinity, y1 = -Infinity;
    for (let i = 1; i < p.length; i += 3) { if (p[i] < y0) y0 = p[i]; if (p[i] > y1) y1 = p[i]; }
    const yh = (y1 - y0) || 1, ao = o.ao ?? this.ao;
    _c1.set(color); _c2.set(o.top ?? color);
    const V = [_a, _b, _c];
    for (let i = 0; i < p.length; i += 9) {
      for (let k = 0; k < 3; k++) {
        const ly = p[i + k * 3 + 1], f = (ly - y0) / yh, sh = 1 - ao * (1 - f);
        this.col.push(lerp(_c1.r, _c2.r, f) * sh, lerp(_c1.g, _c2.g, f) * sh, lerp(_c1.b, _c2.b, f) * sh);
        V[k].set(p[i + k * 3], ly, p[i + k * 3 + 2]).applyMatrix4(_m);
        this.pos.push(V[k].x, V[k].y, V[k].z);
      }
      _n.subVectors(_b, _a).cross(_p.subVectors(_c, _a)).normalize();
      for (let k = 0; k < 3; k++) this.nrm.push(_n.x, _n.y, _n.z);
    }
    if (g !== geo) g.dispose();
    geo.dispose();
    return this;
  }
  box(w, h, d, c, x, y, z, o) { return this.put(new THREE.BoxGeometry(w, h, d), c, x, y, z, o); }
  cyl(rt, rb, h, c, x, y, z, seg = 8, o) { return this.put(new THREE.CylinderGeometry(rt, rb, h, seg), c, x, y, z, o); }
  cone(r, h, c, x, y, z, seg = 7, o) { return this.put(new THREE.ConeGeometry(r, h, seg), c, x, y, z, o); }
  // roue couchée (axe Z)
  wheel(r, w, x, z, tyre = 0x18181a, hub = 0xb9bcc2) {
    this.cyl(r, r, w, tyre, x, r, z, 10, { rx: Math.PI / 2, ao: 0.1 });
    return this.cyl(r * 0.55, r * 0.55, w + 0.3, hub, x, r, z, 6, { rx: Math.PI / 2, ao: 0 });
  }
  // masse organique : icosaèdre déformé (feuillages, rochers, sacs…)
  blob(r, c, x, y, z, o = {}) {
    const g = new THREE.IcosahedronGeometry(r, o.detail ?? 1), p = g.attributes.position.array, j = o.jit ?? 0.22, sd = o.seed || 0;
    for (let i = 0; i < p.length; i += 3) {
      const q = Math.sin(Math.round(p[i] * 50) * 12.9898 + Math.round(p[i + 1] * 50) * 78.233 + Math.round(p[i + 2] * 50) * 37.719 + sd) * 43758.5453;
      const f = 1 + ((q - Math.floor(q)) - 0.5) * 2 * j;
      p[i] *= f; p[i + 1] *= f; p[i + 2] *= f;
    }
    return this.put(g, c, x, y, z, { ao: 0.35, ...o });
  }
  // toit à deux pentes (faîtage le long de Z), w = largeur en X, h = hauteur, d = longueur en Z
  gable(w, h, d, c, x, y, z, o = {}) {
    const k = new Kit(0), a = w / 2, e = d / 2;
    const A = [-a, 0, e], B = [a, 0, e], C = [0, h, e], D = [-a, 0, -e], E = [a, 0, -e], F = [0, h, -e];
    k.tri(A, B, C, c); k.tri(E, D, F, c); k.quad(B, E, F, C, c); k.quad(D, A, C, F, c); k.quad(A, D, E, B, c);
    return this.put(k.build(), c, x, y, z, { ao: 0.12, ...o });
  }
  // palme : ruban en V qui retombe (double face)
  frond(c, tip, x, y, z, yaw, len, width, lift, droop) {
    const dx = Math.cos(yaw), dz = Math.sin(yaw), px = -dz, pz = dx, W = [0.3, 1, 0.75, 0.06], n = 3;
    let prev = null;
    for (let j = 0; j <= n; j++) {
      const t = j / n, d = len * t, yy = y + len * (lift * t - droop * t * t), w = width * W[j] / 2;
      const cx = x + dx * d, cz = z + dz * d;
      const cur = { l: [cx + px * w, yy - w * 0.35, cz + pz * w], s: [cx, yy, cz], r: [cx - px * w, yy - w * 0.35, cz - pz * w], t };
      if (prev) {
        _c1.set(c).lerp(_c2.set(tip), prev.t); const ca = _c1.getHex(); _c1.set(c).lerp(_c2.set(tip), t); const cb = _c1.getHex();
        this.quad(prev.l, prev.s, cur.s, cur.l, ca, cb); this.quad(prev.s, prev.r, cur.r, cur.s, ca, cb);
        this.quad(prev.s, prev.l, cur.l, cur.s, ca, cb); this.quad(prev.r, prev.s, cur.s, cur.r, ca, cb);
      }
      prev = cur;
    }
    return this;
  }
  get empty() { return !this.pos.length; }
  build() {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    return g;
  }
}
// THREE.Color.getHex renvoie du sRGB : cohérent avec Color.set(hex) utilisé partout dans le kit.

// modèle = partie fixe + partie « teintable » (couleur par instance) + points d'ancrage (enseignes…)
export function model(fn) {
  const k = new Kit(), t = new Kit();
  const extra = fn(k, t) || {};
  return { fixed: k.build(), tint: t.build(), ...extra };
}

// ---------- Instanciation ----------
const _im = new THREE.Matrix4(), _iq = new THREE.Quaternion(), _ip = new THREE.Vector3(), _is = new THREE.Vector3(), _ic = new THREE.Color(), _Y = new THREE.Vector3(0, 1, 0);
export function instMatrix(it, out = new THREE.Matrix4()) {
  _iq.setFromAxisAngle(_Y, it.ry || 0);
  const s = it.s || 1;
  return out.compose(_ip.set(it.x, it.y || 0, it.z), _iq, _is.set(s * (it.sx || 1), s * (it.sy || 1), s * (it.sz || 1)));
}
// items : [{x, z, y?, ry?, s?, sx?, sy?, sz?, color?}]
export function instances(geo, mat, items, { cast = true, receive = true, tint = false } = {}) {
  const im = new THREE.InstancedMesh(geo, mat, items.length);
  items.forEach((it, i) => {
    im.setMatrixAt(i, instMatrix(it, _im));
    // couleur d'instance TOUJOURS présente : une même matière servant tantôt avec, tantôt sans, obligeait le moteur à
    // re-préparer son programme à chaque objet dessiné (coût processeur énorme sur téléphone)
    im.setColorAt(i, _ic.set(tint ? (it.color ?? 0xffffff) : 0xffffff));
  });
  im.castShadow = cast; im.receiveShadow = receive;
  im.matrixAutoUpdate = false;                       // décor fixe : sa matrice n'est pas recalculée à chaque image
  im.instanceMatrix.needsUpdate = true;
  im.computeBoundingSphere();
  return im;
}

// ---------- Version allégée d'un modèle (pour l'affichage lointain) ----------
// Regroupe les sommets par cases d'une grille 3D et supprime les triangles écrasés. Renvoie null si le gain est faible.
const _lodCache = new WeakMap();
export function simplify(geo, div = 9) {
  if (_lodCache.has(geo)) return _lodCache.get(geo);
  let out = null;
  const P = geo.attributes.position, C = geo.attributes.color, I = geo.index, nT = (I ? I.count : P.count) / 3;
  if (C && nT > 160) {
    geo.computeBoundingBox(); const bb = geo.boundingBox, cell = Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z) / div || 1;
    const ids = new Map(), acc = [], vid = new Int32Array(P.count);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = Math.round(x / cell) + ':' + Math.round(y / cell) + ':' + Math.round(z / cell);
      let id = ids.get(k); if (id === undefined) { id = acc.length; ids.set(k, id); acc.push([0, 0, 0, 0, 0, 0, 0]); }
      const a = acc[id]; a[0] += x; a[1] += y; a[2] += z; a[3] += C.getX(i); a[4] += C.getY(i); a[5] += C.getZ(i); a[6]++; vid[i] = id;
    }
    const pos = [], col = [];
    for (let t = 0; t < nT; t++) {
      const a = vid[I ? I.getX(t * 3) : t * 3], b = vid[I ? I.getX(t * 3 + 1) : t * 3 + 1], c = vid[I ? I.getX(t * 3 + 2) : t * 3 + 2];
      if (a === b || b === c || a === c) continue;
      for (const v of [a, b, c]) { const q = acc[v], n = q[6]; pos.push(q[0] / n, q[1] / n, q[2] / n); col.push(q[3] / n, q[4] / n, q[5] / n); }
    }
    if (pos.length / 9 < nT * 0.6 && pos.length) {
      out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      out.computeVertexNormals(); out.userData.ratio = pos.length / 9 / nT;
    }
  }
  _lodCache.set(geo, out); return out;
}

// ---------- Lot de décalcomanies (enseignes, panneaux) : un seul maillage, un atlas ----------
export class Decals {
  constructor() { this.pos = []; this.uv = []; this.nrm = []; }
  // quad vertical centré en (x,y,z) local, normale +X tournée de yaw, transformé par la matrice monde M
  add(M, uv, x, y, z, w, h, yaw = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw), hw = w / 2, hh = h / 2;
    // dans le repère local : la « droite » du spectateur placé devant est -Z
    const L = [x + s * hw, z + c * hw], R = [x - s * hw, z - c * hw];
    const P = [[L[0], y - hh, L[1]], [R[0], y - hh, R[1]], [R[0], y + hh, R[1]], [L[0], y + hh, L[1]]];
    const U = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]];
    _n.set(c, 0, -s).transformDirection(M);
    for (const i of [0, 1, 2, 0, 2, 3]) {
      _a.fromArray(P[i]).applyMatrix4(M); this.pos.push(_a.x, _a.y, _a.z);
      this.uv.push(U[i][0], U[i][1]); this.nrm.push(_n.x, _n.y, _n.z);
    }
  }
  build(mat) {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
  }
}

// ---------- Textures procédurales ----------
export function canvasTex(w, h, draw, { repeat = false, aniso = 4, nearest = false } = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (nearest) t.magFilter = THREE.NearestFilter;
  return t;
}

// ---------- Textures « peintes » (style arcade stylisé, jamais photo-réaliste) ----------
// Principe : aplats francs + touches de pinceau larges (ellipses orientées, bords nets) + quelques
// motifs dessinés (fissures, cailloux, brins). Aucun bruit pixel. Tout est raccordable (tuilable).
// Les dessins sont exprimés dans un repère 512×512 ; `res` (256/512/1024) ne change que la finesse.
function paintTex(res, aniso, draw, detail) {
  const tex = canvasTex(res, res, c => {
    const k = res / 512, W = 512;
    c.scale(k, k); c.lineCap = 'round'; c.lineJoin = 'round';
    // répète le tracé de l'autre côté quand il dépasse un bord → raccord parfait
    const wrap = (x, y, rad, fn) => {
      const xs = x < rad ? [0, W] : x > W - rad ? [0, -W] : [0], ys = y < rad ? [0, W] : y > W - rad ? [0, -W] : [0];
      for (const ox of xs) for (const oy of ys) fn(x + ox, y + oy);
    };
    // touche de pinceau : ellipse orientée à bord net
    const dab = (x, y, rx, ry, rot, style) => wrap(x, y, Math.max(rx, ry) + 2, (X, Y) => { c.fillStyle = style; c.beginPath(); c.ellipse(X, Y, rx, ry, rot, 0, 7); c.fill(); });
    // lavis : grande tache douce (variation de ton)
    const wash = (x, y, rad, rgb, a) => wrap(x, y, rad, (X, Y) => {
      const g = c.createRadialGradient(X, Y, 0, X, Y, rad); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
      c.fillStyle = g; c.fillRect(X - rad, Y - rad, rad * 2, rad * 2);
    });
    // trait libre (liste de points), raccordé
    const stroke = (pts, style, lw) => {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      const xs = [0], ys = [0]; if (x0 < lw) xs.push(W); if (x1 > W - lw) xs.push(-W); if (y0 < lw) ys.push(W); if (y1 > W - lw) ys.push(-W);
      c.strokeStyle = style; c.lineWidth = lw;
      for (const ox of xs) for (const oy of ys) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0] + ox, p[1] + oy) : c.moveTo(p[0] + ox, p[1] + oy)); c.stroke(); }
    };
    draw({ c, W, dab, wash, stroke, wrap });
  }, { repeat: true, aniso });
  if (detail) addDetail(tex, detail, res);
  return tex;
}

// Matière : fond une vraie texture CC0 (public/textures/, voir docs/ASSET_LICENSES.md) dans la peinture, en
// lumière douce. On garde le dessin peint lisible, la photo n'apporte que le grain de la matière.
// Chargement local et asynchrone : si l'image manque, la texture peinte seule reste affichée.
function addDetail(tex, [name, alpha, mode = 'soft-light'], res) {
  const im = new Image();
  im.onload = () => {
    const cv = tex.image, c = cv.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = alpha; c.globalCompositeOperation = mode;
    c.drawImage(im, 0, 0, cv.width, cv.height);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    tex.needsUpdate = true;
  };
  im.src = 'textures/' + name + (res <= 512 ? '_512' : '') + '.jpg';
}

// asphalte : gris bleuté clair et calme (la route doit rester LISIBLE), longues touches dans le sens
// de la marche, quelques rustines et fissures discrètes — le détail ne doit jamais concurrencer les marquages
export function asphaltTex(aniso, res = 512) {
  return paintTex(res, aniso, ({ c, W, dab, wash, stroke }) => {
    const r = rng(7);
    c.fillStyle = '#7d7f95'; c.fillRect(0, 0, W, W);
    for (let i = 0; i < 24; i++) wash(r() * W, r() * W, 70 + r() * 110, r() < 0.5 ? '150,148,172' : '98,100,126', 0.16 + r() * 0.13);
    for (let i = 0; i < 170; i++) {             // coups de pinceau allongés (sens de roulement = vertical)
      const l = r(), col = l < 0.4 ? '102,104,130' : l < 0.75 ? '140,140,162' : '160,158,178';
      dab(r() * W, r() * W, 4 + r() * 10, 24 + r() * 60, (r() - 0.5) * 0.2, `rgba(${col},${0.11 + r() * 0.12})`);
    }
    for (let i = 0; i < 50; i++) dab(r() * W, r() * W, 5 + r() * 12, 4 + r() * 9, r() * 3, `rgba(${r() < 0.5 ? '100,102,128' : '150,148,170'},${0.08 + r() * 0.08})`);
    for (let i = 0; i < 2; i++) {               // rustines de goudron : à peine plus sombres, liseré clair
      const x = 60 + r() * (W - 120), y = 60 + r() * (W - 120), w = 30 + r() * 26, h = 22 + r() * 22, rot = (r() - 0.5) * 0.5;
      dab(x + 1.5, y + 2, w / 2 + 2, h / 2 + 2, rot, 'rgba(170,168,186,0.3)'); dab(x, y, w / 2, h / 2, rot, 'rgba(96,98,124,0.6)');
    }
    for (let i = 0; i < 3; i++) {               // fissures fines : trait doux + liseré clair décalé
      let x = r() * W, y = r() * W; const pts = [[x, y]];
      for (let k = 0; k < 4 + r() * 3; k++) { x += (r() - 0.5) * 30; y += 10 + r() * 18; pts.push([x, y]); }
      stroke(pts.map(q => [q[0] + 1.2, q[1] + 0.8]), 'rgba(176,174,192,0.35)', 1.4); stroke(pts, 'rgba(84,86,110,0.5)', 1.5);
    }
    for (let i = 0; i < 40; i++) {              // gravillons minuscules, clairsemés
      const x = r() * W, y = r() * W, q = 0.9 + r() * 1.1;
      dab(x + 0.7, y + 0.8, q, q * 0.8, 0, 'rgba(84,86,110,0.4)'); dab(x, y, q, q * 0.8, 0, 'rgba(184,182,196,0.6)');
    }
  }, ['asphalt', 0.28]);
}

// herbe : aplats de verts francs, touffes de brins en éventail, petites fleurs
export function grassTex(aniso, res = 512) {
  return paintTex(res, aniso, ({ c, W, dab, wash, wrap }) => {
    const r = rng(21);
    c.fillStyle = '#58a63c'; c.fillRect(0, 0, W, W);
    for (let i = 0; i < 22; i++) wash(r() * W, r() * W, 60 + r() * 100, r() < 0.5 ? '120,190,70' : '48,140,62', 0.2 + r() * 0.16);
    for (let i = 0; i < 130; i++) {             // grandes touches (herbe couchée)
      const l = r(), col = l < 0.35 ? '62,150,58' : l < 0.7 ? '110,184,66' : '150,204,80';
      dab(r() * W, r() * W, 12 + r() * 28, 6 + r() * 12, -0.5 + (r() - 0.5) * 0.7, `rgba(${col},${0.2 + r() * 0.2})`);
    }
    const blade = (x, y, ang, len, w, style) => wrap(x, y, len + 4, (X, Y) => {    // brin effilé courbe
      const dx = Math.sin(ang), dy = -Math.cos(ang), px = -dy, py = dx;
      c.fillStyle = style; c.beginPath(); c.moveTo(X - px * w, Y - py * w);
      c.quadraticCurveTo(X + dx * len * 0.5 - px * w * 0.6, Y + dy * len * 0.5 - py * w * 0.6, X + dx * len + px * w * 1.4, Y + dy * len + py * w * 1.4);
      c.quadraticCurveTo(X + dx * len * 0.5 + px * w * 1.2, Y + dy * len * 0.5 + py * w * 1.2, X + px * w, Y + py * w); c.fill();
    });
    for (let i = 0; i < 170; i++) {             // touffes : ombre au pied, brins sombres puis clairs
      const x = r() * W, y = r() * W, n = 3 + (r() * 3 | 0), s = 0.8 + r() * 0.8;
      dab(x + 1, y + 2, 9 * s, 4 * s, 0, 'rgba(38,112,52,0.4)');
      for (let k = 0; k < n; k++) { const a = (k - (n - 1) / 2) * 0.42 + (r() - 0.5) * 0.25; blade(x + (k - n / 2) * 2.2, y, a, (11 + r() * 9) * s, 1.9 * s, k % 2 ? '#3f9a44' : '#2f8a48'); }
      for (let k = 0; k < n - 1; k++) { const a = (k - (n - 2) / 2) * 0.5 + (r() - 0.5) * 0.3; blade(x + (k - n / 2) * 2.4 + 1, y - 1, a, (8 + r() * 8) * s, 1.5 * s, r() < 0.5 ? '#a8dc58' : '#c6e86a'); }
    }
    for (let i = 0; i < 26; i++) {              // fleurs : pastille claire à cœur jaune
      const x = r() * W, y = r() * W, col = r() < 0.6 ? '#fff6dc' : '#ffe14d';
      dab(x + 0.8, y + 1.2, 3, 2.6, 0, 'rgba(38,112,52,0.45)'); dab(x, y, 2.8, 2.8, 0, col); dab(x, y, 1.1, 1.1, 0, '#ffb703');
    }
  }, ['grass', 0.45]);
}

// terre battue / latérite : texture claire (teintée ensuite par la couleur des sommets),
// touches chaudes/violacées, ornières dans le sens de la piste, cailloux dessinés
export function dirtTex(aniso, res = 512) {
  return paintTex(res, aniso, ({ c, W, dab, wash, stroke }) => {
    const r = rng(33);
    c.fillStyle = '#dccfc4'; c.fillRect(0, 0, W, W);
    for (let i = 0; i < 22; i++) wash(r() * W, r() * W, 60 + r() * 110, r() < 0.5 ? '255,238,206' : '176,140,150', 0.2 + r() * 0.16);
    for (let i = 0; i < 150; i++) {
      const l = r(), col = l < 0.35 ? '184,150,150' : l < 0.7 ? '246,226,196' : '255,246,224';
      dab(r() * W, r() * W, 8 + r() * 22, 5 + r() * 11, (r() - 0.5) * 0.9 + 1.57, `rgba(${col},${0.16 + r() * 0.18})`);
    }
    for (let i = 0; i < 7; i++) {               // ornières : rubans sinueux sombres + lèvre claire (raccord vertical)
      const x0 = r() * W, amp = 5 + r() * 9, ph = r() * 7, pts = [];
      for (let y = -8; y <= W + 8; y += 16) pts.push([x0 + Math.sin(y / W * Math.PI * 2 + ph) * amp, y]);
      const lw = 5 + r() * 6;
      stroke(pts.map(p => [p[0] + lw * 0.6, p[1]]), 'rgba(255,244,222,0.28)', lw * 0.6); stroke(pts, 'rgba(150,112,118,0.3)', lw);
    }
    for (let i = 0; i < 60; i++) {              // cailloux : ombre portée, corps, éclat
      const x = r() * W, y = r() * W, s = 2.4 + r() * 5, rot = r() * 3;
      dab(x + s * 0.35, y + s * 0.45, s * 1.05, s * 0.8, rot, 'rgba(120,84,96,0.55)');
      dab(x, y, s, s * 0.76, rot, r() < 0.5 ? '#efe2d4' : '#d6c2bc'); dab(x - s * 0.25, y - s * 0.22, s * 0.45, s * 0.3, rot, 'rgba(255,255,250,0.85)');
    }
    for (let i = 0; i < 12; i++) {              // craquelures courtes
      let x = r() * W, y = r() * W; const pts = [[x, y]]; for (let k = 0; k < 3; k++) { x += (r() - 0.5) * 30; y += (r() - 0.5) * 30; pts.push([x, y]); }
      stroke(pts, 'rgba(140,100,106,0.4)', 1.6);
    }
  }, ['laterite', 0.4]);
}

// sable (bacs de dégagement, plages) : crème dorée, rides de vent dessinées, coquillages/cailloux rares
export function sandTex(aniso, res = 512) {
  return paintTex(res, aniso, ({ c, W, dab, wash, stroke }) => {
    const r = rng(57);
    c.fillStyle = '#efd28f'; c.fillRect(0, 0, W, W);
    for (let i = 0; i < 20; i++) wash(r() * W, r() * W, 70 + r() * 100, r() < 0.5 ? '255,236,170' : '222,176,110', 0.22 + r() * 0.16);
    for (let i = 0; i < 110; i++) dab(r() * W, r() * W, 14 + r() * 30, 5 + r() * 9, 0.25 + (r() - 0.5) * 0.3, `rgba(${r() < 0.5 ? '255,240,186' : '226,186,120'},${0.16 + r() * 0.16})`);
    for (let i = 0; i < 16; i++) {              // rides de vent : ondulations horizontales (raccord horizontal)
      const y0 = (i + r() * 0.6) * W / 16, amp = 3 + r() * 5, ph = r() * 7, pts = [];
      for (let x = -8; x <= W + 8; x += 16) pts.push([x, y0 + Math.sin(x / W * Math.PI * 4 + ph) * amp]);
      stroke(pts.map(p => [p[0], p[1] + 3]), 'rgba(255,246,206,0.5)', 2.6); stroke(pts, 'rgba(198,150,92,0.42)', 2.6);
    }
    for (let i = 0; i < 18; i++) { const x = r() * W, y = r() * W, s = 2 + r() * 3; dab(x + 1, y + 1.4, s, s * 0.8, 0, 'rgba(170,120,80,0.5)'); dab(x, y, s, s * 0.75, r() * 3, r() < 0.5 ? '#fff4dc' : '#d9b48a'); }
  }, ['sand', 0.45]);
}
