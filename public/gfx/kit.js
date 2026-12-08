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
  let tier = touch ? ((mem <= 3 || cores <= 4) ? 'low' : 'medium') : (cores <= 2 ? 'medium' : 'high');
  if (['low', 'medium', 'high'].includes(forced)) tier = forced;
  const Q = {
    low:    { tier, dpr: 1,    shadow: 0,    density: 0.55, wind: false, aa: false, aniso: 2, clouds: 6,  tufts: 0, scatter: 520 },
    medium: { tier, dpr: 1.5,  shadow: 1024, density: 0.8,  wind: true,  aa: false, aniso: 4, clouds: 10, tufts: 500, scatter: 1300 },
    high:   { tier, dpr: 2,    shadow: 2048, density: 1,    wind: true,  aa: true,  aniso: 8, clouds: 14, tufts: 1400, scatter: 2600 }
  }[tier];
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
    if (tint) im.setColorAt(i, _ic.set(it.color ?? 0xffffff));
  });
  im.castShadow = cast; im.receiveShadow = receive;
  im.instanceMatrix.needsUpdate = true;
  im.computeBoundingSphere();
  return im;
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

export function asphaltTex(aniso) {
  return canvasTex(512, 512, (c, w, h) => {
    const r = rng(7);
    c.fillStyle = '#5b5b62'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) {           // granulats
      const v = 66 + r() * 70 | 0; c.fillStyle = `rgba(${v},${v},${v + 6},${0.2 + r() * 0.4})`;
      c.fillRect(r() * w, r() * h, 1 + r() * 1.6, 1 + r() * 1.6);
    }
    for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(205,205,212,${0.12 + r() * 0.22})`; c.fillRect(r() * w, r() * h, 1.5, 1.5); }
    for (let i = 0; i < 26; i++) {              // traînées d'usure dans le sens de la marche (raccord vertical parfait)
      const x = r() * w; c.fillStyle = `rgba(${r() < 0.6 ? '20,20,24' : '150,150,155'},${0.04 + r() * 0.07})`; c.fillRect(x, 0, 3 + r() * 16, h);
    }
    c.lineCap = 'round';
    for (let i = 0; i < 2; i++) {               // fissures
      let x = 40 + r() * (w - 80), y = 40 + r() * (h - 80);
      c.strokeStyle = 'rgba(18,18,20,.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y);
      for (let k = 0; k < 7; k++) { x += (r() - 0.5) * 36; y += (r() - 0.3) * 30; c.lineTo(clamp(x, 6, w - 6), clamp(y, 6, h - 6)); }
      c.stroke();
    }
  }, { repeat: true, aniso });
}

export function grassTex(aniso) {
  return canvasTex(256, 256, (c, w, h) => {
    const r = rng(21);
    c.fillStyle = '#c9d3b4'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const x = r() * w, y = r() * h, rad = 6 + r() * 22, a = 0.05 + r() * 0.09;
      c.fillStyle = r() < 0.5 ? `rgba(255,255,220,${a})` : `rgba(40,70,20,${a})`;
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { c.beginPath(); c.arc(x + ox, y + oy, rad, 0, 7); c.fill(); }
    }
    for (let i = 0; i < 2600; i++) {            // brins
      const x = r() * w, y = r() * h, l = 2 + r() * 4;
      c.strokeStyle = r() < 0.5 ? `rgba(60,95,30,${0.25 + r() * 0.3})` : `rgba(245,255,200,${0.2 + r() * 0.3})`;
      c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 2, y - l); c.stroke();
    }
  }, { repeat: true, aniso });
}

// terre battue / latérite : texture claire, teintée ensuite par la couleur des sommets
export function dirtTex(aniso) {
  return canvasTex(256, 256, (c, w, h) => {
    const r = rng(33);
    c.fillStyle = '#d9d2cc'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 200; i++) {
      const x = r() * w, y = r() * h, rad = 5 + r() * 20, a = 0.05 + r() * 0.08;
      c.fillStyle = r() < 0.5 ? `rgba(255,250,240,${a})` : `rgba(90,60,40,${a})`;
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { c.beginPath(); c.arc(x + ox, y + oy, rad, 0, 7); c.fill(); }
    }
    for (let i = 0; i < 5000; i++) { const v = r() < 0.5 ? 255 : 70; c.fillStyle = `rgba(${v},${v * 0.9 | 0},${v * 0.8 | 0},${0.1 + r() * 0.25})`; c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
    for (let i = 0; i < 16; i++) { c.fillStyle = `rgba(60,40,30,${0.03 + r() * 0.05})`; c.fillRect(r() * w, 0, 4 + r() * 10, h); } // ornières
  }, { repeat: true, aniso });
}
