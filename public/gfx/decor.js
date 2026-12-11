// TURBO 237 — décor modélisé dans Blender (public/models/decor/*.glb, sources : assets-source/blender/).
// Chaque GLB est converti UNE fois au format du kit (géométrie fusionnée, couleurs par sommet, partie
// « teintable » séparée) : il s'affiche ensuite en InstancedMesh comme le décor procédural → très peu
// d'appels de rendu, et le décor procédural reste le repli tant qu'un fichier n'est pas chargé.
import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';

// s : échelle ; tint : matériau recoloré par instance (murs) ; rot : rotation Y (la façade Blender −Y → +X du jeu)
const DEFS = {
  boutique: { s: 0.86, tint: 'wall' }, maison: { s: 0.84, tint: 'wall' }, etal: { s: 0.9 }, callbox: { s: 0.9 },
  benskin: { s: 1, rot: 0 }, palmier: { s: 1 },
  // lot 2
  immeuble: { s: 1, tint: 'wall' }, immeuble_chantier: { s: 1, tint: 'wall' }, taxi: { s: 1, rot: 0 }, minibus: { s: 1, rot: 0, tint: 'paint' },
  personnage_a: { s: 1, tint: 'cloth' }, personnage_b: { s: 1, tint: 'cloth' }, manguier: { s: 1 },
  // lot 3 (cell : case de l'atlas imposée aux enseignes du modèle)
  station: { s: 1, tint: 'paint', cell: 'shop14' }, voiture: { s: 1, rot: 0, tint: 'paint' }, bananier: { s: 1 }, flamboyant: { s: 1 }, fromager: { s: 1 },
  cocotier: { s: 1 }, charrette: { s: 1, rot: 0 }, lampadaire: { s: 1 }, poteau: { s: 1 }, panneau: { s: 1, cell: 'bill' }, parasol: { s: 1, tint: 'cloth' }
};
const READY = new Map();

function convert(root, def) {
  root.updateMatrixWorld(true);
  const R = new THREE.Matrix4().makeRotationY(def.rot ?? Math.PI / 2).multiply(new THREE.Matrix4().makeScale(def.s, def.s, def.s));
  const H = Math.max(1, new THREE.Box3().setFromObject(root).max.y * def.s);
  const parts = { fixed: { pos: [], nrm: [], col: [] }, tint: { pos: [], nrm: [], col: [] } };
  const bb = new THREE.Box3(), M = new THREE.Matrix4(), signs = [];
  root.traverse(m => {
    if (!m.isMesh) return;
    let g = m.geometry.clone(); if (g.index) g = g.toNonIndexed();
    g.applyMatrix4(M.multiplyMatrices(R, m.matrixWorld));
    if (!g.attributes.normal) g.computeVertexNormals();
    const mat = m.material, name = mat.name || '';
    if (name === 'sign' || m.name.startsWith('sign')) {                  // emplacement d'enseigne : remplacé par une décalcomanie de l'atlas
      g.computeBoundingBox(); const b = g.boundingBox;
      signs.push({ x: b.max.x + 0.2, y: (b.min.y + b.max.y) / 2, z: (b.min.z + b.max.z) / 2, w: b.max.z - b.min.z, h: b.max.y - b.min.y, cell: def.cell });
      return;
    }
    const T = name === def.tint ? parts.tint : parts.fixed, c = name === def.tint ? { r: 1, g: 1, b: 1 } : mat.color;
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) {
      const sh = 0.8 + 0.2 * Math.min(1, Math.max(0, p[i + 1] / (H * 0.45)));       // faux AO : assombrit le pied
      T.pos.push(p[i], p[i + 1], p[i + 2]); T.nrm.push(n[i], n[i + 1], n[i + 2]); T.col.push(c.r * sh, c.g * sh, c.b * sh);
    }
    bb.union(g.boundingBox || (g.computeBoundingBox(), g.boundingBox));
  });
  const build = t => {
    if (!t.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(t.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(t.nrm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(t.col, 3)); g.computeBoundingSphere(); return g;
  };
  const sx = bb.max.x - bb.min.x, sz = bb.max.z - bb.min.z;
  return { fixed: build(parts.fixed), tint: build(parts.tint), rad: Math.hypot(sx, sz) / 2 * 0.82, signs: signs.length ? signs : undefined };
}

// modèle prêt (ou null s'il n'est pas encore chargé → repli procédural)
export const decorModel = name => READY.get(name) || null;

// chargement en tâche de fond dès l'ouverture du jeu (fichiers locaux : fonctionne hors-ligne)
export const decorReady = Promise.all(Object.entries(DEFS).map(([name, def]) => new Promise(res => {
  new GLTFLoader().load(`models/decor/${name}.glb`, gltf => { try { READY.set(name, convert(gltf.scene, def)); } catch (e) { console.warn('Décor ' + name + ' illisible', e); } res(); },
    undefined, e => { console.warn('Décor ' + name + ' non chargé', e); res(); });
})));
