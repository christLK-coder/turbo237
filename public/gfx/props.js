// TURBO 237 — bibliothèque de modèles de décor (procéduraux, low-poly, couleurs par sommet).
// Repère local : +X = façade / avant, Y = haut, Z = largeur. Échelle : une voiture ≈ 26 de long, une personne ≈ 12 de haut.
import { model, rng } from './kit.js';

const PI = Math.PI, TAU = PI * 2;
const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];

// Palette commune (identité TURBO 237 : couleurs chaudes, saturées, tropicales)
export const PAL = {
  leaf: [0x2f8f3a, 0x3fa34d, 0x2b7a3d, 0x4caf50], leafLight: 0x8ed15a, leafDark: 0x1f6b33,
  trunk: 0x7a5236, trunkLight: 0xa67c52, palmTrunk: 0x8b7355,
  tin: [0xa9b0b6, 0x9a4a34, 0x7f8c95, 0x3f6f9e, 0x8a3f2c], rust: 0x9a4a34,
  wall: [0xf2dfc2, 0xf6c98b, 0xe9a36b, 0xbfe0d2, 0xf4b6a6, 0xcfe3f5, 0xf7e38d, 0xd9c2e8, 0xffffff, 0xa8d8b0],
  shutter: [0x1f6fb2, 0x1e8a4c, 0xc0392b, 0xe0a100, 0x444b52],
  concrete: 0xb5b0a6, concreteDark: 0x8c877d, wood: 0x9c6b3f, woodDark: 0x6e4a2c,
  glass: 0x26384a, metal: 0x9aa1a8, black: 0x1b1b1e, white: 0xf4f2ec,
  cloth: [0xe63946, 0xffb703, 0x1d8cf8, 0x2ec4b6, 0xf15bb5, 0x8ac926, 0xffffff, 0xfb8500, 0x7b2cbf],
  skin: [0x6b4226, 0x8d5524, 0x5a3620, 0x7a4a2a],
  fruit: [0xe63946, 0xff9f1c, 0xffd23f, 0x6ab04c, 0xb5651d]
};

// ======================= VÉGÉTATION =======================
function trunkCurve(k, h, r0, r1, lean, col, col2, segs = 5) {
  for (let i = 0; i < segs; i++) {
    const f = i / segs, f2 = (i + 1) / segs, x = lean * f * f, x2 = lean * f2 * f2;
    k.cyl(r0 + (r1 - r0) * f2, r0 + (r1 - r0) * f, h / segs + 0.6, i % 2 ? col : col2, (x + x2) / 2, h * (f + f2) / 2, 0, 6, { rz: -Math.atan2(x2 - x, h / segs), ao: 0.1 });
  }
  return lean;
}

export const palm = seed => model(k => {            // palmier à huile
  const r = rng(seed), h = 44 + r() * 20, lean = (r() - 0.5) * 14;
  trunkCurve(k, h, 2.8, 2.0, lean, PAL.palmTrunk, 0x76603f, 4);
  k.blob(3.4, 0x6a5a3a, lean, h, 0, { detail: 0, sy: 0.8 });
  const n = 8;
  for (let i = 0; i < n; i++) k.frond(0x2c8a3c, 0x7cc653, lean, h + 1, 0, i * TAU / n + r() * 0.4, 24 + r() * 8, 10, 0.75, 1.15);
  for (let i = 0; i < 3; i++) k.frond(0x3a9c46, 0x9bd864, lean, h + 2, 0, i * TAU / 3 + 0.3, 17 + r() * 5, 8, 1.5, 0.9);
  for (let i = 0; i < 2; i++) k.blob(1.9, 0xc4491f, lean + Math.cos(i * 2.1) * 2.6, h - 2.2, Math.sin(i * 2.1) * 2.6, { detail: 0 });
});

export const coco = seed => model(k => {            // cocotier élancé
  const r = rng(seed), h = 62 + r() * 22, lean = (r() < 0.5 ? -1 : 1) * (8 + r() * 16);
  trunkCurve(k, h, 2.2, 1.4, lean, 0x9a8a72, 0x857660, 5);
  const n = 7;
  for (let i = 0; i < n; i++) k.frond(0x2f9440, 0x9ad65c, lean, h, 0, i * TAU / n + r() * 0.5, 30 + r() * 8, 8, 0.55, 1.2);
  for (let i = 0; i < 3; i++) k.frond(0x45a54c, 0xb5e36b, lean, h + 1, 0, i * TAU / 3 + 0.6, 18, 7, 1.6, 0.8);
  for (let i = 0; i < 2; i++) k.blob(1.6, 0x7a8f2a, lean + Math.cos(i * 1.6) * 2, h - 2, Math.sin(i * 1.6) * 2, { detail: 0 });
});

export const banana = seed => model(k => {          // bananier / plantain
  const r = rng(seed), h = 12 + r() * 6;
  k.cyl(1.4, 2.2, h, 0x8fae4b, 0, h / 2, 0, 6, { top: 0xb7cf6a });
  const n = 6;
  for (let i = 0; i < n; i++) k.frond(0x3fa544, 0xa6e060, 0, h, 0, i * TAU / n + r() * 0.5, 15 + r() * 6, 8.5, 1.2 - (i % 3) * 0.3, 1.0);
  if (r() < 0.7) { k.cyl(0.4, 0.4, 5, 0x6b7a2a, 2.2, h - 2.5, 0, 4, { rz: -0.7 }); k.blob(2.2, 0xe6c229, 3.6, h - 5, 0, { detail: 0, sy: 1.5 }); }
});

export const mango = seed => model(k => {           // manguier : gros houppier sombre
  const r = rng(seed), h = 15 + r() * 6;
  k.cyl(3.2, 4.8, h, PAL.trunk, 0, h / 2, 0, 7, { top: PAL.trunkLight });
  k.cyl(1.8, 2.6, 12, PAL.trunk, 4, h + 3, 2, 5, { rz: -0.7 }); k.cyl(1.8, 2.6, 12, PAL.trunk, -3, h + 3, -3, 5, { rz: 0.6, rx: 0.4 });
  const n = 5;
  for (let i = 0; i < n; i++) {
    const a = i * TAU / n + r(), d = 10 + r() * 6;
    k.blob(14 + r() * 5, pick(r, [0x256d33, 0x2b7a3d, 0x2f8f3a]), Math.cos(a) * d, h + 12 + r() * 6, Math.sin(a) * d, { top: 0x5fb64a, seed: i, sy: 0.85, detail: 0, jit: 0.16 });
  }
  k.blob(16, 0x2b7a3d, 0, h + 22, 0, { top: 0x74c452, seed: 9, sy: 0.8 });
  for (let i = 0; i < 4; i++) { const a = r() * TAU; k.blob(1.3, 0xff9f1c, Math.cos(a) * (17 + r() * 4), h + 6 + r() * 6, Math.sin(a) * (17 + r() * 4), { detail: 0, sy: 1.3, ao: 0 }); }
});

export const flamboyant = seed => model(k => {      // flamboyant : parasol rouge-orangé
  const r = rng(seed), h = 17 + r() * 5;
  k.cyl(2.4, 3.6, h, 0x6b4a36, 0, h / 2, 0, 6, { top: 0x8a6448 });
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + r(); k.cyl(1, 1.9, 17, 0x6b4a36, Math.cos(a) * 6, h + 5, Math.sin(a) * 6, 5, { ry: -a, rz: -0.95 }); }
  for (let i = 0; i < 7; i++) {
    const a = i * TAU / 7 + r() * 0.5, d = i < 6 ? 15 + r() * 6 : 0;
    if (i % 2 === 0) k.blob(13 + r() * 4, 0x2f8f3a, Math.cos(a) * d, h + 11, Math.sin(a) * d, { sy: 0.45, seed: i, top: 0x4caf50, detail: 0, jit: 0.15 });
    k.blob(11 + r() * 4, pick(r, [0xe8452c, 0xf25c2a, 0xd7301f]), Math.cos(a) * d * 0.95, h + 14.5, Math.sin(a) * d * 0.95, { sy: 0.4, seed: i + 20, top: 0xff8a3c, detail: i === 6 ? 1 : 0, jit: 0.15 });
  }
});

export const fromager = seed => model(k => {        // grand arbre de forêt à contreforts
  const r = rng(seed), h = 66 + r() * 22;
  k.cyl(3, 4.6, h, 0xa39b8c, 0, h / 2, 0, 7, { top: 0xc4bcae });
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + r(); k.box(11, 16, 1.4, 0x978f80, Math.cos(a) * 5, 6, Math.sin(a) * 5, { ry: -a, rz: 0.5 }); }
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + r(); k.cyl(1.2, 2.2, 22, 0xa39b8c, Math.cos(a) * 8, h - 4, Math.sin(a) * 8, 5, { ry: -a, rz: -1.0 }); }
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5 + r(), d = i < 4 ? 14 + r() * 6 : 0;
    k.blob(16 + r() * 5, pick(r, [0x2b7a3d, 0x34904a]), Math.cos(a) * d, h + 3 + r() * 5, Math.sin(a) * d, { sy: 0.6, seed: i, top: 0x7cc653, detail: i === 4 ? 1 : 0, jit: 0.16 });
  }
});

export const bush = seed => model(k => {
  const r = rng(seed), fl = pick(r, [0xff4f8b, 0xffd23f, 0xffffff, 0xff7b3a, null]);
  for (let i = 0; i < 3; i++) {
    const a = r() * TAU, d = i ? 4 + r() * 3 : 0, rad = 5 + r() * 3.5;
    k.blob(rad, pick(r, PAL.leaf), Math.cos(a) * d, rad * 0.62, Math.sin(a) * d, { sy: 0.78, seed: i + seed, top: PAL.leafLight, detail: i ? 0 : 1, jit: i ? 0.14 : 0.22 });
  }
  if (fl) for (let i = 0; i < 6; i++) { const a = r() * TAU, d = r() * 7; k.cone(1.1, 1.3, fl, Math.cos(a) * d, 6.2 + r() * 3, Math.sin(a) * d, 4, { ao: 0, rx: r(), rz: r() }); }
});

export const rock = seed => model(k => {
  const r = rng(seed);
  k.blob(7 + r() * 5, 0x8d8a84, 0, 3, 0, { detail: 0, jit: 0.3, sy: 0.7, seed, top: 0xb9b5ad });
  k.blob(4 + r() * 3, 0x7d7a75, 7 + r() * 3, 1.6, r() * 6 - 3, { detail: 0, jit: 0.3, sy: 0.7, seed: seed + 1, top: 0xa9a59d });
  if (r() < 0.6) k.blob(3, 0x96938c, -6, 1.2, 4, { detail: 0, jit: 0.3, sy: 0.6, seed: seed + 2 });
});

export const tuft = seed => model(k => {            // touffe d'herbe (non collisionnable, très légère)
  const r = rng(seed);
  for (let i = 0; i < 6; i++) {
    const a = r() * TAU, d = r() * 2.5, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 3 + r() * 3.5, w = 0.8, lx = Math.cos(a) * 1.8, lz = Math.sin(a) * 1.8;
    const A = [x - lz * w * 0.5, 0, z + lx * w * 0.5], B = [x + lz * w * 0.5, 0, z - lx * w * 0.5], C = [x + lx, h, z + lz];
    k.tri(A, B, C, 0x3f8f35, 0x3f8f35, 0xa8d85a); k.tri(B, A, C, 0x3f8f35, 0x3f8f35, 0xa8d85a);
  }
});

// ======================= BÂTIMENTS =======================
function shopFront(k, r, xf, W, bays, h = 12) {      // rideaux métalliques + une baie ouverte garnie
  const bw = W / bays, open = Math.floor(r() * bays), sc = pick(r, PAL.shutter);
  for (let i = 0; i < bays; i++) {
    const z = -W / 2 + bw * (i + 0.5);
    if (i === open) {
      k.box(0.6, h, bw - 3, 0x241d18, xf + 0.15, h / 2, z, { ao: 0 });
      for (let s = 0; s < 3; s++) for (let q = 0; q < 4; q++) k.box(1.2, 1.8, (bw - 5) / 4 - 0.4, pick(r, PAL.cloth), xf + 0.6, 2.4 + s * 3.2, z - (bw - 5) / 2 + (q + 0.5) * (bw - 5) / 4, { ao: 0 });
    } else {
      k.box(0.7, h, bw - 3, sc, xf + 0.15, h / 2, z, { ao: 0.3 });
      for (let s = 1; s < 5; s++) k.box(0.9, 0.35, bw - 3, 0x000000, xf + 0.15, s * h / 5, z, { ao: 0 });
    }
  }
}

export const boutique = seed => model((k, t) => {
  const r = rng(seed), W = 42 + Math.floor(r() * 3) * 6, D = 32, H = 16;
  t.box(D, H, W, 0xffffff, 0, H / 2, 0, { ao: 0.18 });
  k.box(D + 0.8, 2.4, W + 0.8, 0x6f665b, 0, 1.2, 0);
  const tin = pick(r, PAL.tin);
  k.box(D + 8, 1, W + 6, tin, 1, H + 2.6, 0, { rz: 0.11, top: 0xd9dde0, ao: 0.3 });        // toit de tôle monopente
  k.box(1.2, 3.4, W + 6, tin, D / 2 + 4.6, H + 1.6, 0, { ao: 0.3 });
  k.box(12, 0.7, W + 2, pick(r, PAL.tin), D / 2 + 6, H - 2.6, 0, { rz: -0.16, ao: 0.3 });    // auvent
  for (const z of [-W / 2 + 1, 0, W / 2 - 1]) k.cyl(0.6, 0.6, H - 4.6, PAL.woodDark, D / 2 + 11, (H - 4.6) / 2, z, 5);
  shopFront(k, r, D / 2, W - 4, W > 46 ? 3 : 2);
  k.box(7, 1, W + 2, PAL.concrete, D / 2 + 3.5, 0.5, 0);
  k.box(1, 6.4, 26, PAL.white, D / 2 + 5.4, H + 5.4, 0, { ao: 0 });                          // support d'enseigne
  for (let i = 0; i < 3; i++) k.box(3.5, 3, 4, pick(r, [PAL.wood, 0xd9a441, 0x3d7ea6]), D / 2 + 9 + r() * 3, 1.5, -W / 2 + 4 + r() * (W - 8), { ry: r() });
  k.blob(2.4, 0xcbbfa3, D / 2 + 8, 1.6, W / 2 - 5, { detail: 0, sy: 0.8 });
  return { W, D, rad: 30, signs: [{ x: D / 2 + 6, y: H + 5.4, z: 0, w: 25.6, h: 6.4 }] };
});

export const house = seed => model((k, t) => {
  const r = rng(seed), W = 40 + r() * 10, D = 34, H = 15;
  t.box(D, H, W, 0xffffff, 0, H / 2, 0, { ao: 0.2 });
  k.box(D + 0.8, 2, W + 0.8, 0x6f665b, 0, 1, 0);
  const tin = pick(r, PAL.tin);
  if (r() < 0.55) k.cone((D + 12) * 0.72, 11, tin, 0, H + 5.5, 0, 4, { ry: PI / 4, sz: (W + 10) / (D + 12), top: 0xd0d4d8, ao: 0.25 });   // toit 4 pentes
  else k.gable(D + 12, 10, W + 8, tin, 0, H, 0, { top: 0xd0d4d8, ao: 0.25 });
  k.box(10, 0.7, W * 0.6, tin, D / 2 + 5, H - 2.5, 0, { rz: -0.14 });                         // véranda
  for (const z of [-W * 0.28, W * 0.28]) k.cyl(0.8, 0.8, H - 4, PAL.white, D / 2 + 9, (H - 4) / 2, z, 6);
  k.box(9, 0.8, W * 0.62, PAL.concrete, D / 2 + 4.5, 0.4, 0);
  k.box(0.6, 11, 6, PAL.woodDark, D / 2 + 0.2, 5.5, 0, { ao: 0.1 });
  const sc = pick(r, PAL.shutter);
  for (const z of [-W * 0.3, W * 0.3]) { k.box(0.6, 6, 7, PAL.glass, D / 2 + 0.2, 8.5, z, { ao: 0 }); k.box(0.8, 6, 1.6, sc, D / 2 + 0.3, 8.5, z - 4.2); k.box(0.8, 6, 1.6, sc, D / 2 + 0.3, 8.5, z + 4.2); }
  for (const s of [-1, 1]) k.box(7, 6, 0.6, PAL.glass, 2, 8.5, s * (W / 2 + 0.2), { ao: 0 });
  k.cyl(3, 3, 8, 0x1f6fb2, -D / 2 + 4, 4, W / 2 + 5, 8, { top: 0x4a96d4 });                   // fût d'eau bleu
  if (r() < 0.5) { k.cyl(0.3, 0.3, 5, PAL.metal, -4, H + 9, 6, 4); k.cone(3, 1.4, 0xd8d8d8, -4, H + 12, 6, 8, { rx: 0.9 }); }
  return { W, D, rad: 30 };
});

export const immeuble = (seed, floors = 3, unfinished = false) => model((k, t) => {
  const r = rng(seed), W = 56 + Math.floor(r() * 3) * 8, D = 42, F = 17, H = floors * F;
  t.box(D, H - F, W, 0xffffff, 0, F + (H - F) / 2, 0, { ao: 0.2 });
  k.box(D, F, W, 0xcfc8ba, 0, F / 2, 0, { ao: 0.25 });
  shopFront(k, r, D / 2, W - 6, 3, 12.5);
  k.box(9, 0.7, W, pick(r, [0x1f6fb2, 0xc0392b, 0x1e8a4c, 0xe0a100]), D / 2 + 4.5, F - 2.6, 0, { rz: -0.12 });  // store
  const nw = Math.round(W / 14);
  for (let f = 1; f < floors; f++) {
    const y = f * F;
    k.box(5.5, 1, W + 1, PAL.concrete, D / 2 + 2.5, y + 0.5, 0);                                // dalle de balcon
    k.box(0.5, 4.2, W + 1, pick(r, [0x3a3f45, 0xffffff, 0x1f6fb2]), D / 2 + 5, y + 3, 0, { ao: 0.1 });
    for (let i = 0; i < nw; i++) {
      const z = -W / 2 + (i + 0.5) * W / nw;
      k.box(0.6, 8, 6.5, PAL.glass, D / 2 + 0.2, y + 8.5, z, { ao: 0, top: 0x3d5a73 });
      k.box(0.9, 0.7, 7.6, PAL.white, D / 2 + 0.2, y + 12.8, z, { ao: 0 });
      if (r() < 0.3) k.box(1.2, 4, 5, pick(r, PAL.cloth), D / 2 + 5.4, y + 3.4, z, { ao: 0 });   // linge au balcon
      if (r() < 0.25) k.box(2.4, 2, 3.4, 0xd8d8d8, D / 2 + 1.2, y + 3, z + 4.5);                 // climatiseur
    }
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) k.box(6, 7, 0.6, PAL.glass, -D / 4 + i * D / 2, y + 8.5, s * (W / 2 + 0.2), { ao: 0 });
  }
  if (unfinished) {                                    // dernier niveau en chantier : poteaux et fers en attente
    k.box(D, 1.2, W, PAL.concrete, 0, H + 0.6, 0);
    for (const x of [-D / 2 + 2, 0, D / 2 - 2]) for (let i = 0; i <= 3; i++) {
      const z = -W / 2 + 2 + i * (W - 4) / 3;
      k.box(2.2, 13, 2.2, PAL.concreteDark, x, H + 7.5, z); k.cyl(0.25, 0.25, 5, 0x5a3a2a, x + 0.5, H + 16, z, 3); k.cyl(0.25, 0.25, 4, 0x5a3a2a, x - 0.5, H + 15.5, z + 0.5, 3);
    }
    k.box(D * 0.5, 9, 1.2, 0x9c9488, -D / 4, H + 5.5, -W / 2 + 1);
  } else {
    k.box(D + 1.5, 2.6, W + 1.5, PAL.concrete, 0, H + 1.3, 0, { ao: 0.1 });
    k.cyl(3.6, 3.6, 7, 0x1e1e22, -D / 4, H + 6.5, W / 4, 8, { top: 0x3a3a40 });                  // citerne d'eau
    k.box(8, 7, 9, 0xd8d1c3, D / 6, H + 6, -W / 4);
    k.cyl(0.3, 0.3, 6, PAL.metal, 2, H + 5.5, W / 3, 4); k.cone(3.2, 1.4, 0xe2e2e2, 2, H + 9, W / 3, 8, { rz: -0.9 });
  }
  return { W, D, rad: Math.hypot(W, D) / 2 + 4, signs: [{ x: D / 2 + 5.4, y: F + 3.2, z: 0, w: 30, h: 7.5 }] };
});

export const station = () => model((k, t) => {        // station-service (marque fictive « 237 OIL »)
  k.box(64, 0.8, 76, 0x9b968c, -6, 0.4, 0, { ao: 0 });
  k.box(58, 3.2, 52, PAL.white, 4, 31, 0, { ao: 0.1 });
  t.box(59, 1.4, 53, 0xffffff, 4, 31, 0, { ao: 0 });
  k.box(56, 0.4, 50, 0xe9e9e2, 4, 29.3, 0, { ao: 0 });
  for (const z of [-14, 14]) {
    k.box(2.6, 29, 2.6, PAL.white, 4, 14.5, z);
    k.box(22, 1.4, 6, PAL.concrete, 4, 0.9, z);
    for (const x of [-3, 11]) {
      t.box(3.4, 9, 4.4, 0xffffff, x, 6, z, { ao: 0.15 });
      k.box(3.6, 2.6, 3.6, 0x1b1b1e, x, 8.6, z, { ao: 0 }); k.box(3.7, 1, 4.6, PAL.white, x, 11, z);
    }
  }
  k.box(22, 15, 60, PAL.white, -44, 7.5, 0); t.box(23, 2.6, 61, 0xffffff, -44, 16, 0, { ao: 0 });
  k.box(0.6, 9, 44, PAL.glass, -32.8, 6.5, 0, { ao: 0, top: 0x4b6a85 });
  k.box(0.8, 11, 6, 0x2a3a48, -32.7, 5.5, 14, { ao: 0 }); k.box(1, 6.8, 26.4, PAL.white, -33, 21.6, 0, { ao: 0 });
  k.box(3, 44, 3, PAL.white, 30, 22, 34); k.box(3.6, 22, 14, PAL.white, 30, 40, 34, { ao: 0 });
  for (let i = 0; i < 3; i++) k.cyl(2.2, 2.2, 6, [0xe63946, 0x1f6fb2, 0xffb703][i], -30, 3, -22 - i * 5, 8);
  return { rad: 62, signs: [{ x: 31.9, y: 40, z: 34, w: 13, h: 13, cell: 'oil' }, { x: 28.1, y: 40, z: 34, w: 13, h: 13, cell: 'oil', yaw: PI }, { x: -32.2, y: 21.6, z: 0, w: 25.6, h: 6.4, cell: 'shop14' }] };
});

export const stall = seed => model((k, t) => {        // étal de marché
  const r = rng(seed);
  k.box(8, 0.8, 16, PAL.wood, 0, 5.2, 0); for (const x of [-3.4, 3.4]) for (const z of [-7.4, 7.4]) k.box(0.8, 5, 0.8, PAL.woodDark, x, 2.5, z);
  for (const x of [-4.5, 4.5]) for (const z of [-8.5, 8.5]) k.cyl(0.4, 0.4, x > 0 ? 15 : 13, PAL.woodDark, x, x > 0 ? 7.5 : 6.5, z, 4);
  t.box(12, 0.5, 20, 0xffffff, 0, 14.4, 0, { rz: 0.2, ao: 0.25 });
  for (let i = 0; i < 4; i++) {
    const z = -6 + i * 4, c = pick(r, PAL.fruit);
    if (r() < 0.5) for (let q = 0; q < 5; q++) k.blob(0.95, c, -1.5 + (q % 3) * 1.5, 6.3 + (q > 2 ? 1 : 0), z + (q % 2) * 0.9, { detail: 0, ao: 0 });
    else { k.cyl(1.9, 1.5, 1.6, pick(r, [0x1f6fb2, 0xc0392b, 0xdcdcdc]), 0, 6.4, z, 8); k.blob(1.6, c, 0, 7.3, z, { detail: 0, sy: 0.6, ao: 0 }); }
  }
  k.blob(2.6, 0xd7c9a8, 6.5, 2, 5, { detail: 0, sy: 0.9 }); k.blob(2.4, 0xcdbd98, 7, 1.8, -1, { detail: 0, sy: 0.85 });
  if (r() < 0.6) for (let i = 0; i < 6; i++) k.blob(0.9, 0x6ab04c, 6 + (i % 3) * 1.1, 0.9 + (i > 2 ? 1 : 0), -6 + (i % 2), { detail: 0, sy: 1.6, ao: 0 });   // régime de plantains
  return { rad: 13 };
});

export const parasol = seed => model((k, t) => {      // vendeur sous parasol + call-box
  const r = rng(seed);
  k.cyl(0.35, 0.35, 15, PAL.metal, 0, 7.5, 0, 4);
  t.cone(10.5, 3.6, 0xffffff, 0, 15.6, 0, 8, { ao: 0.3 });
  k.cone(10.6, 0.5, PAL.white, 0, 13.7, 0, 8, { ao: 0 });
  if (r() < 0.5) {                                     // call-box
    t.box(6, 7, 6, 0xffffff, -3, 3.5, 0); k.box(6.6, 0.6, 6.6, PAL.woodDark, -3, 7.2, 0); k.box(0.4, 3, 5, PAL.white, 0.2, 4.5, 0, { ao: 0 });
  } else {
    k.box(5, 0.6, 8, PAL.wood, 2, 4.6, 0); for (const z of [-3.5, 3.5]) k.box(0.6, 4.4, 0.6, PAL.woodDark, 2, 2.2, z);
    for (let i = 0; i < 6; i++) k.blob(0.9, pick(r, PAL.fruit), 1 + (i % 2) * 1.6, 5.5, -3 + (i >> 1) * 2.6, { detail: 0, ao: 0 });
  }
  k.box(2.4, 2.6, 2.4, 0x2d6cdf, -1, 1.3, 5, { ao: 0.1 });
  return { rad: 9 };
});

export const person = (seed, load = false) => model((k, t) => {   // passant / vendeur ambulant (plateau sur la tête)
  const r = rng(seed), skin = pick(r, PAL.skin), h = 0.92 + r() * 0.2;
  const pants = pick(r, [0x26303a, 0x3b2f2f, 0x1f3a5f, 0x5a4632]);
  for (const z of [-0.8, 0.8]) k.box(1.3, 5 * h, 1.3, pants, 0, 2.5 * h, z, { ao: 0.2 });
  t.box(2.2, 4.4 * h, 3.6, 0xffffff, 0, 7.2 * h, 0, { ao: 0.15 });
  for (const z of [-2.3, 2.3]) k.box(1, 4 * h, 1, skin, 0.2, (load && z > 0 ? 9.6 : 7.2) * h, z, { ao: 0.1 });
  k.blob(1.45, skin, 0, 10.9 * h, 0, { detail: 0, jit: 0.05, ao: 0.1 });
  if (load) {
    k.cyl(3, 2.2, 1.4, pick(r, [0xdcdcdc, 0x1f6fb2, 0xc0392b]), 0, 13 * h, 0, 8);
    for (let i = 0; i < 6; i++) k.blob(0.9, pick(r, PAL.fruit), Math.cos(i) * 1.5, 13.9 * h, Math.sin(i) * 1.5, { detail: 0, ao: 0 });
  } else if (r() < 0.4) k.cyl(1.7, 1.7, 0.8, pick(r, PAL.cloth), 0, 12.2 * h, 0, 7, { ao: 0 });
  return { rad: 3 };
});

export const grandstand = () => model((k, t) => {     // tribune de la ligne de départ
  const W = 150, r = rng(5);
  for (let s = 0; s < 6; s++) {
    k.box(7, 4 + s * 4, W, s % 2 ? 0xbdb7ab : 0xa9a397, 18 - s * 7, (4 + s * 4) / 2, 0, { ao: 0.12 });
    for (let i = 0; i < 44; i++) if (r() < 0.82) {
      const z = -W / 2 + 3 + i * (W - 6) / 43, c = pick(r, PAL.cloth), y = 4 + s * 4;
      k.box(2, 3.4, 2.4, c, 18 - s * 7, y + 1.7, z, { ao: 0.15 }); k.box(1.5, 1.5, 1.5, pick(r, PAL.skin), 18 - s * 7, y + 4.3, z, { ao: 0 });
    }
  }
  t.box(3, 44, W + 4, 0xffffff, -22, 22, 0, { ao: 0.2 });
  for (const z of [-W / 2, -W / 4, 0, W / 4, W / 2]) k.box(2, 46, 2, PAL.white, 22, 23, z);
  k.box(52, 1.6, W + 12, 0xe9e9e2, 0, 47.5, 0, { rz: -0.07, top: 0xffffff, ao: 0.3 });
  t.box(1, 5, W + 12, 0xffffff, 26.4, 45.4, 0, { ao: 0 });
  k.box(1.2, 6, W, 0x2b2b30, 23, 3, 0, { ao: 0 });
  return { rad: 82, signs: [{ x: 23.7, y: 3, z: -50, w: 24, h: 6 }, { x: 23.7, y: 3, z: 0, w: 24, h: 6 }, { x: 23.7, y: 3, z: 50, w: 24, h: 6 }] };
});

// ======================= MOBILIER URBAIN =======================
export const lamp = () => model(k => {
  k.cyl(1.6, 2.2, 3, 0x4a5058, 0, 1.5, 0, 6); k.cyl(0.6, 0.9, 46, 0x6b727a, 0, 23, 0, 6, { top: 0x8a9199 });
  k.box(14, 0.8, 0.8, 0x6b727a, 6.4, 46, 0, { rz: 0.12 }); k.box(5, 1, 2.4, 0x3a3f45, 12, 46.6, 0); k.box(4, 0.5, 1.8, 0xfff3b0, 12, 46, 0, { ao: 0 });
  return { rad: 3 };
});
export const utilityPole = seed => model(k => {       // poteau électrique en bois
  const r = rng(seed);
  k.cyl(0.8, 1.2, 50, 0x5e4630, 0, 25, 0, 5, { top: 0x7a5c40, rz: (r() - 0.5) * 0.06 });
  k.box(0.8, 0.8, 14, 0x4d3926, 0, 46, 0); k.box(0.8, 0.8, 10, 0x4d3926, 0, 41, 0);
  for (const z of [-6, -2, 2, 6]) k.cyl(0.4, 0.5, 1.4, 0xd9e3ea, 0, 47, z, 5);
  if (r() < 0.4) k.cyl(2, 2, 5, 0x7f8c95, 1.8, 36, 0, 7);
  return { rad: 2 };
});
export const billboard = () => model(k => {
  for (const z of [-14, 14]) k.cyl(0.9, 1.2, 34, 0x5a6068, 0, 17, z, 6);
  k.box(1.6, 23, 45, 0x3a3f45, 0, 37, 0, { ao: 0.1 }); k.box(3, 1, 45, 0x5a6068, 0, 25, 0);
  return { rad: 8, signs: [{ x: 0.95, y: 37, z: 0, w: 42, h: 21, cell: 'bill' }] };
});
export const signBoard = () => model(k => {           // panneau carré sur poteau (freinage, danger…)
  k.cyl(0.5, 0.5, 20, PAL.metal, 0, 10, 0, 5); k.box(0.8, 10.6, 10.6, 0x30343a, 0, 19, 0, { ao: 0 });
  return { rad: 2, signs: [{ x: 0.5, y: 19, z: 0, w: 10, h: 10 }] };
});
export const chevron = () => model(k => {             // balise de virage
  for (const z of [-7, 7]) k.cyl(0.5, 0.5, 14, PAL.metal, 0, 7, z, 5);
  k.box(0.8, 9.6, 19.6, 0x1b1b1e, 0, 14, 0, { ao: 0 });
  return { rad: 3, signs: [{ x: 0.5, y: 14, z: 4.8, w: 9, h: 9 }, { x: 0.5, y: 14, z: -4.8, w: 9, h: 9 }] };
});
export const flag = () => model((k, t) => {
  k.cyl(0.4, 0.6, 44, 0xd8d8d8, 0, 22, 0, 5); k.blob(0.9, 0xffd23f, 0, 44.4, 0, { detail: 0, ao: 0 });
  for (let i = 0; i < 7; i++) t.box(0.3, 9, 2.02, 0xffffff, 0, 38.5, -1.4 - i * 2, { ao: 0.12 });   // en bandes : l'étoffe peut onduler
  return { rad: 2 };
});
export const wall = () => model((k, t) => {           // clôture en parpaings (longueur 20 le long de X)
  t.box(20, 10, 1.6, 0xffffff, 0, 5, 0, { ao: 0.3 }); k.box(20.2, 0.9, 2.2, PAL.concreteDark, 0, 10.4, 0);
  k.box(2.4, 12, 2.4, PAL.concrete, -10, 6, 0);
});
// --- barrières de bord de piste (pièce de longueur 20 le long de X, étirée à la pose) ---
export const jersey = () => model((k, t) => {
  t.box(20, 3.4, 5.4, 0xffffff, 0, 1.7, 0, { ao: 0.3 }); t.box(20, 5, 2.6, 0xffffff, 0, 5.6, 0, { ao: 0.15 });
  k.box(0.5, 8, 5.5, 0x55514b, 10, 4, 0, { ao: 0 });
});
export const rail = () => model(k => {                // glissière métallique
  for (const x of [-5, 5]) k.box(1, 7, 1.2, 0x5f666e, x, 3.5, 0.6);
  k.box(20, 2.8, 0.6, 0xb9c0c7, 0, 5.4, 0, { top: 0xe1e6ea, ao: 0.3 }); k.box(20, 0.7, 1, 0x9aa1a8, 0, 5.4, -0.2, { ao: 0 });
});
export const tyres = () => model((k, t) => {          // mur de pneus
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) (j === 1 ? k : t).cyl(2.5, 2.5, 2.3, j === 1 ? 0x1c1c1f : 0xffffff, -7.5 + i * 5, 1.2 + j * 2.4, 0, 8, { ao: 0.35 });
});

// ======================= VÉHICULES EN STATIONNEMENT =======================
function sedan(k, body, c, roofSign) {
  body.box(26, 5.4, 13, c, 0, 5.6, 0, { ao: 0.25 }); body.box(8, 1.4, 12.4, c, 9, 8.8, 0, { rz: -0.12 }); body.box(6, 1.2, 12.4, c, -10, 8.9, 0);
  k.box(13, 4.6, 11.6, PAL.glass, -1.5, 10.6, 0, { ao: 0, top: 0x4b6a85 }); body.box(11, 0.9, 11.8, c, -1.5, 13.2, 0);
  for (const z of [-5.9, 5.9]) for (const x of [-7.6, 4.6, -1.5]) body.box(0.9, 4.6, 0.5, c, x, 10.6, z);
  k.box(1, 2, 13.4, 0x2b2b30, 13.2, 3.8, 0); k.box(1, 2, 13.4, 0x2b2b30, -13.2, 3.8, 0);
  for (const z of [-4.6, 4.6]) { k.box(0.6, 1.6, 2.8, 0xfff6c2, 13.2, 6.6, z, { ao: 0 }); k.box(0.6, 1.4, 2.8, 0xd62828, -13.2, 6.8, z, { ao: 0 }); }
  for (const x of [8.4, -8.4]) for (const z of [-6.2, 6.2]) k.wheel(3.1, 2.2, x, z);
  if (roofSign) k.box(3, 1.6, 6, 0xffffff, -1.5, 14.4, 0, { ao: 0 });
}
export const taxiParked = () => model(k => { sedan(k, k, 0xf7c600, true); k.box(26.2, 1.1, 13.2, 0x1b1b1e, 0, 6.2, 0, { ao: 0 }); return { rad: 15 }; });
export const carParked = () => model((k, t) => { sedan(k, t, 0xffffff, false); return { rad: 15 }; });
export const minibus = seed => model((k, t) => {      // minibus de transport, galerie chargée
  const r = rng(seed);
  t.box(32, 13, 14, 0xffffff, 0, 9.5, 0, { ao: 0.25 }); k.box(24, 4.4, 14.3, PAL.glass, -1, 12.6, 0, { ao: 0, top: 0x4b6a85 });
  k.box(0.6, 5.4, 12, PAL.glass, 16.1, 12.2, 0, { ao: 0 }); k.box(1, 2.2, 14.4, 0x2b2b30, 16.2, 4, 0); k.box(32.2, 1.2, 14.2, 0x2b2b30, 0, 3.6, 0, { ao: 0 });
  for (const x of [10.5, -10.5]) for (const z of [-6.6, 6.6]) k.wheel(3.3, 2.4, x, z);
  k.box(24, 0.6, 12, 0x3a3f45, -1, 16.6, 0);
  for (let i = 0; i < 5; i++) k.box(4 + r() * 3, 2.4 + r() * 2.4, 5 + r() * 5, pick(r, [0xd7c9a8, 0x1f6fb2, 0xc0392b, 0x6ab04c, 0xffd23f, 0x7a5236]), -10 + i * 4.6, 18.4, (r() - 0.5) * 4, { ry: r() * 0.4 });
  return { rad: 18 };
});
export const motoParked = (seed, rider = false) => model((k, t) => {
  const r = rng(seed);
  k.wheel(3.2, 1.4, 6.5, 0); k.wheel(3.2, 1.4, -6, 0);
  t.box(8, 3, 3, 0xffffff, 0.5, 6.4, 0, { ao: 0.2 }); k.box(7, 1.6, 3.2, 0x1b1b1e, -2.6, 8.6, 0); k.box(3, 3, 2.4, 0x3a3f45, 0.5, 4, 0);
  k.cyl(0.4, 0.4, 8, PAL.metal, 6, 7, 0, 4, { rz: 0.45 }); k.box(0.8, 0.8, 8, 0x2b2b30, 4.6, 11, 0); k.box(1, 1.6, 2, 0xfff6c2, 6.4, 9.4, 0, { ao: 0 });
  t.box(4, 0.6, 3, 0xffffff, -6, 6.6, 0);
  if (rider) {
    const skin = pick(r, PAL.skin);
    k.box(2.6, 5, 3.6, pick(r, PAL.cloth), -1.5, 12, 0); k.blob(1.6, pick(r, [0xe63946, 0x1b1b1e, 0xffb703]), -1, 16, 0, { detail: 0, jit: 0.05 });
    for (const z of [-2.2, 2.2]) { k.box(4.4, 1, 1, skin, 1.4, 12.6, z, { rz: -0.4 }); k.box(1.4, 5, 1.4, 0x26303a, -0.5, 6.5, z * 0.9, { rz: 0.3 }); }
  }
  return { rad: 8 };
});
export const handcart = seed => model(k => {          // pousse-pousse
  const r = rng(seed);
  k.box(14, 1, 8, PAL.wood, 0, 4.4, 0); k.wheel(3, 1, 0, -4.6, 0x2b2b30, 0x7a5236); k.wheel(3, 1, 0, 4.6, 0x2b2b30, 0x7a5236);
  for (const z of [-3.4, 3.4]) k.box(8, 0.6, 0.6, PAL.woodDark, 10.5, 4.6, z);
  for (let i = 0; i < 4; i++) k.blob(2.3, pick(r, [0xd7c9a8, 0xcdbd98, 0xe8dcc0]), -4 + (i % 2) * 5, 6.2 + (i > 1 ? 2.6 : 0), (i % 2 ? 1 : -1), { detail: 0, sy: 0.75 });
  return { rad: 9 };
});

// ======================= LOINTAINS =======================
export const hill = seed => model(k => {
  const r = rng(seed);
  k.cone(1, 1, 0x4f9a4a, 0, 0.5, 0, 7, { top: 0x7fbf5f, ao: 0.35, ry: r() * 3 });
  k.cone(0.7, 0.72, 0x479046, 0.55, 0.36, 0.3, 6, { top: 0x74b85a, ao: 0.35, ry: r() * 3 });
  k.cone(0.6, 0.6, 0x55a04e, -0.5, 0.3, -0.35, 6, { top: 0x86c665, ao: 0.35, ry: r() * 3 });
});
export const cloud = seed => model(k => {
  const r = rng(seed);
  for (let i = 0; i < 5; i++) k.blob(0.5 + r() * 0.5, 0xffffff, (i - 2) * 0.7, r() * 0.25, (r() - 0.5) * 0.8, { detail: i === 2 ? 1 : 0, sy: 0.55, jit: 0.1, ao: 0.1, seed: seed + i });
});

// ======================= DÉCOR PROPRE À CHAQUE CIRCUIT =======================
export const pirogue = seed => model((k, t) => {      // pirogue de pêcheur tirée sur le sable (Kribi)
  const r = rng(seed), L = 34;
  t.box(L, 3.2, 6.4, 0xffffff, 0, 2.2, 0, { ao: 0.2 }); k.box(L - 3, 0.8, 5, 0x6b4a2e, 0, 3.6, 0, { ao: 0 });
  for (const s of [-1, 1]) { t.box(7, 3, 4.6, 0xffffff, s * (L / 2 + 2.6), 2.9, 0, { rz: s * 0.32, ao: 0.2 }); k.box(3, 2.2, 2.6, 0x1b1b1e, s * (L / 2 + 6.2), 4.4, 0, { rz: s * 0.5 }); }
  k.box(L + 2, 0.7, 6.7, 0x1b1b1e, 0, 3.7, 0, { ao: 0 }); k.box(L - 2, 0.5, 5.6, 0x7a5636, 0, 3.75, 0, { ao: 0 });
  for (const x of [-8, 2, 11]) k.box(1.6, 0.7, 5.4, 0x8a6442, x, 4.3, 0);
  k.cyl(0.35, 0.35, 20, 0x8a6442, 3, 5.4, 4.4, 5, { rz: PI / 2 - 0.08 });                       // pagaie posée sur le bord
  if (r() < 0.6) { k.blob(3.2, 0x2f6f8f, -11, 5.2, 0, { detail: 0, sy: 0.5, jit: 0.3, seed }); k.blob(2, 0xd9d2c0, -6, 4.8, 1, { detail: 0, sy: 0.5, seed: seed + 3 }); }   // filets
  return { rad: 14 };
});
export const fishHut = seed => model((k, t) => {      // case de pêcheur sur pilotis, toit de palmes
  const r = rng(seed);
  for (const x of [-11, 11]) for (const z of [-9, 9]) k.cyl(0.9, 1.1, 12, 0x6b4a2e, x, 6, z, 5);
  k.box(27, 1.2, 23, 0x8a6442, 0, 12, 0); t.box(24, 13, 20, 0xffffff, 0, 19, 0, { ao: 0.25 });
  k.box(0.6, 8.5, 5.2, 0x3a2a1c, 12.1, 17, -3); k.box(0.6, 4.4, 4.4, 0x24333d, 12.1, 20, 5);       // porte, fenêtre
  k.gable(30, 9, 27, 0xb89a55, 0, 25.5, 0, { top: 0xd0b56c }); k.box(31, 0.8, 28, 0x9a7f42, 0, 25.6, 0);
  for (let i = 0; i < 5; i++) k.box(3.4, 0.6, 1.4, 0x8a6442, 14.5 + i * 3.1, 11.2 - i * 2.3, -3);   // échelle-escalier
  k.cyl(0.4, 0.4, 16, 0x6b4a2e, 16, 8, 9, 5); k.cyl(0.4, 0.4, 16, 0x6b4a2e, 16, 8, -11, 5); k.box(0.4, 0.5, 20, 0x6b4a2e, 16, 15, -1);
  for (let i = 0; i < 5; i++) k.box(0.5, 4 + r() * 3, 2.2, pick(r, [0xd9d2c0, 0xc0b49a, 0xa9b7c0]), 16, 12, -9 + i * 4);   // poissons / linge qui sèche
  return { rad: 17 };
});
export const sailBoat = seed => model((k, t) => {     // pirogue à voile au large
  const r = rng(seed);
  t.box(40, 4, 8, 0xffffff, 0, 1, 0, { ao: 0.2 }); for (const s of [-1, 1]) t.box(8, 3.6, 5.5, 0xffffff, s * 23, 2, 0, { rz: s * 0.35 });
  k.box(42, 0.8, 8.4, 0x1b1b1e, 0, 3, 0, { ao: 0 }); k.cyl(0.5, 0.6, 34, 0x6b4a2e, 2, 19, 0, 5);
  k.tri([2.6, 6, 0], [2.6, 35, 0], [-17, 8, 2 + r() * 3], 0xf4efe2, 0xffffff, 0xe6dcc6); k.tri([2.6, 6, 0], [-17, 8, 2], [2.6, 35, 0], 0xe6dcc6);
  k.box(2.4, 5, 2.4, pick(r, [0x1d8cf8, 0xfb8500, 0xffffff]), -9, 5.4, 0); k.blob(1.5, 0x6b4226, -9, 9, 0, { detail: 0, ao: 0 });        // pêcheur assis
  return { rad: 22 };
});
export const logPile = seed => model(k => {           // grumes empilées (Mbalmayo, ville du bois)
  const r = rng(seed), L = 46, R0 = 4.2;
  const rows = [[-9, 0, 9], [-4.5, 4.5], [0]];
  rows.forEach((row, j) => row.forEach(z => {
    const rr = R0 * (0.85 + r() * 0.3), y = rr + j * R0 * 1.72, dx = (r() - 0.5) * 6, c = pick(r, [0x7a5636, 0x6b4a2e, 0x8a6442]);
    k.cyl(rr, rr, L, c, dx, y, z, 8, { rz: PI / 2, ao: 0.15 });
    for (const s of [-1, 1]) k.cyl(rr * 0.86, rr * 0.86, 0.5, 0xd9b27c, dx + s * (L / 2 + 0.1), y, z, 8, { rz: PI / 2, ao: 0 });
  }));
  for (const x of [-16, 16]) for (const z of [-14, 14]) k.box(1.6, 14, 1.6, 0x4d3926, x, 7, z);
  return { rad: 22 };
});
export const hut = seed => model((k, t) => {          // case ronde en terre, toit de chaume
  const r = rng(seed), R0 = 11 + r() * 2;
  t.cyl(R0, R0 + 0.6, 13, 0xffffff, 0, 6.5, 0, 10, { ao: 0.3 }); k.cone(R0 + 5, 15, 0xb89a55, 0, 20.5, 0, 10, { top: 0x8f7438 }); k.cyl(R0 + 5.2, R0 + 5.2, 0.8, 0x9a7f42, 0, 13.2, 0, 10);
  k.box(0.8, 9, 5.5, 0x3a2a1c, R0 + 0.2, 4.6, 0); k.blob(1.2, 0x8f7438, 0, 28.4, 0, { detail: 0, ao: 0 });
  if (r() < 0.7) { k.cyl(2.6, 2, 3.4, 0x5a4636, R0 + 9, 1.7, 8, 7); k.cyl(1.3, 1.3, 9, 0x8a6442, R0 + 9, 5.5, 8, 5); }   // mortier et pilon
  return { rad: R0 + 5 };
});
export const neon = seed => model((k, t) => {         // enseigne lumineuse sur mât (Bastos la nuit)
  const r = rng(seed), h = 34 + r() * 10;
  k.cyl(1, 1.4, h, 0x2b2f36, 0, h / 2, 0, 6); k.box(3, 20, 13, 0x15171c, 0, h + 8, 0, { ao: 0 });
  for (const s of [-1, 1]) { t.box(0.5, 17, 10.4, 0xffffff, s * 1.7, h + 8, 0, { ao: 0 }); k.box(0.6, 2, 7, 0xffffff, s * 1.75, h + 12, 0, { ao: 0 }); k.box(0.6, 1.2, 5, 0xffffff, s * 1.75, h + 5, 0, { ao: 0 }); }
  return { rad: 4, glow: h + 8 };
});
export const mast = () => model(k => {                // pylône relais des hauteurs (Mont Fébé)
  const H = 110;
  for (let j = 0; j < 5; j++) { const y0 = j * H / 5, w0 = 9 - j * 1.5, w1 = 9 - (j + 1) * 1.5, c = j % 2 ? 0xf4f2ec : 0xd9482b;
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.cyl(0.5, 0.6, H / 5 + 0.4, c, sx * (w0 + w1) / 2, y0 + H / 10, sz * (w0 + w1) / 2, 4, { rz: -sx * Math.atan2(w0 - w1, H / 5), rx: sz * Math.atan2(w0 - w1, H / 5) });
    k.box(w1 * 2, 0.5, 0.5, c, 0, y0 + H / 5, w1); k.box(w1 * 2, 0.5, 0.5, c, 0, y0 + H / 5, -w1); k.box(0.5, 0.5, w1 * 2, c, w1, y0 + H / 5, 0); k.box(0.5, 0.5, w1 * 2, c, -w1, y0 + H / 5, 0); }
  k.cyl(0.4, 0.4, 16, 0xd8d8d8, 0, H + 8, 0, 5); k.cyl(4, 4, 1.4, 0xe8eef2, 3.5, H - 14, 0, 9, { rz: PI / 2 }); k.cyl(3, 3, 1.2, 0xe8eef2, -3, H - 30, 2, 9, { rz: PI / 2 });
  k.box(12, 9, 10, 0xcfd8dc, 14, 4.5, 0, { top: 0x8a9199 });
  return { rad: 12 };
});
export const boulder = seed => model(k => {           // gros rochers de montagne
  const r = rng(seed);
  k.blob(16 + r() * 8, 0x8d8a84, 0, 8, 0, { detail: 0, jit: 0.32, sy: 0.75, seed, top: 0xb9b5ad });
  k.blob(10 + r() * 5, 0x7d7a75, 15 + r() * 5, 4.5, r() * 12 - 6, { detail: 0, jit: 0.3, sy: 0.7, seed: seed + 1, top: 0xa9a59d });
  k.blob(7, 0x96938c, -14, 3, 8, { detail: 0, jit: 0.3, sy: 0.6, seed: seed + 2, top: 0xb9b5ad });
  if (r() < 0.6) k.blob(5, 0x4c8a45, 4, 15, 3, { detail: 0, sy: 0.4, jit: 0.3, seed: seed + 5 });      // mousse
  return { rad: 24 };
});
export const floodlight = () => model(k => {          // projecteur de stade
  const H = 84;
  k.cyl(1.3, 2.4, H, 0x8a9199, 0, H / 2, 0, 6, { top: 0xb9c0c6 }); k.box(3, 15, 26, 0x2b2f36, 1.2, H + 5, 0, { rz: -0.22 });
  for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) k.box(0.7, 3.4, 4.6, 0xfff6cf, 3.1 + (a - 1) * 0.9, H + 0.6 + a * 4.4, -9 + b * 6, { rz: -0.22, ao: 0 });
  return { rad: 4 };
});
export const container = seed => model((k, t) => {    // conteneurs empilés (zone de fret de Mvan)
  const r = rng(seed), two = r() < 0.6;
  const one = (K, y, dz, dx) => { K.box(48, 19, 19, 0xffffff, dx, y + 9.5, dz, { ao: 0.2 }); for (let i = -5; i <= 5; i++) k.box(0.6, 17, 19.4, 0x22262c, dx + i * 4.2, y + 9.5, dz, { ao: 0 }); k.box(0.5, 16, 8.4, 0x30343a, dx + 24.1, y + 9.5, dz - 4.6, { ao: 0 }); k.box(0.5, 16, 8.4, 0x30343a, dx + 24.1, y + 9.5, dz + 4.6, { ao: 0 }); };
  one(t, 0, 0, 0); if (two) one(t, 19, 0, (r() - 0.5) * 6);
  return { rad: 26 };
});
export const direction = () => model(k => {           // grand panneau de direction (échangeur)
  for (const z of [-17, 17]) k.cyl(1, 1.3, 46, 0x8a9199, 0, 23, z, 6);
  k.box(1.6, 20, 44, 0x1f5fae, 0, 38, 0, { ao: 0 }); k.box(1.8, 21.4, 45.4, 0xf4f2ec, -0.2, 38, 0, { ao: 0 });
  for (const [y, w] of [[43, 30], [38, 22], [33, 26]]) k.box(0.4, 2, w, 0xf4f2ec, 1, y, -3 - (30 - w) / 2, { ao: 0 });
  for (const y of [43, 38, 33]) { k.box(0.4, 1.2, 5, 0xf4f2ec, 1, y, 17, { ao: 0 }); k.box(0.4, 3, 1.2, 0xf4f2ec, 1, y, 19, { ao: 0 }); }
  return { rad: 8 };
});

// supporter debout, bras levés (animé par le matériau : saute et agite les bras). Partie teintable : le maillot.
export function fan(skinCol = 0x8d5a3b) {
  return model((k, t) => {
    k.cyl(0.95, 0.8, 1.5, 0x2a2c38, 0, 0.75, 0, 7, { ao: 0 });
    t.cyl(1.2, 1.0, 2.2, 0xffffff, 0, 2.55, 0, 8); t.cyl(0.55, 1.2, 0.5, 0xffffff, 0, 3.9, 0, 8, { ao: 0 });
    for (const sd of [-1, 1]) {
      t.cyl(0.36, 0.42, 1.5, 0xffffff, 0, 4.1, sd * 1.75, 5, { rx: sd * 0.42, ao: 0 });
      k.cyl(0.3, 0.34, 1.3, skinCol, 0, 5.35, sd * 2.32, 5, { rx: sd * 0.42, ao: 0 });
      k.blob(0.42, skinCol, 0, 6.1, sd * 2.62, { jit: 0, detail: 0, ao: 0 });
    }
    k.blob(1.0, skinCol, 0, 5.0, 0, { jit: 0, detail: 1, ao: 0 });
    k.blob(1.04, 0x1a1414, -0.12, 5.22, 0, { jit: 0, detail: 1, ao: 0 });
    return { rad: 3 };
  });
}
