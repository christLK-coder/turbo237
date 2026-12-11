// Pilotes : personnages à choisir (purement cosmétique — aucune influence sur les stats).
// Modèles faits pour le projet dans Blender : public/models/pilots/<id>.glb = « head » (origine à la base du cou,
// visage vers +X) + « torso » (buste). Le matériau « paint » prend la couleur du joueur.
// Tant que les modèles ne sont pas chargés (ou s'ils manquent), on affiche une pastille avec un emoji.
import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';

export const PILOTS = [
  { id: 'tonton',    name: 'Tonton Benskin',  desc: '30 ans de moto-taxi, zéro clignotant.',        emo: '🧔🏿' },
  { id: 'mama',      name: 'Mama Makala',     desc: 'Reine des beignets. Double tout le monde.',    emo: '👩🏿' },
  { id: 'sapeur',    name: 'Grand Sapeur',    desc: 'Arrive premier, et surtout bien habillé.',     emo: '🕶️' },
  { id: 'piment',    name: 'Petit Piment',    desc: 'Petite, mais ça pique dans les virages.',      emo: '👧🏿' },
  { id: 'dj',        name: 'DJ Ndolè',        desc: 'Roule au rythme. Ne freine jamais sur le beat.', emo: '🎧' },
  { id: 'coach',     name: 'Coach Sifflet',   desc: 'Crie « ACCÉLÈRE ! » même à l\'arrêt.',          emo: '👨🏿‍🦲' },
  { id: 'mamie',     name: 'Mamie Turbo',     desc: 'Tricote à l\'arrêt, vole en ligne droite.',     emo: '👵🏿' },
  { id: 'capitaine', name: 'Capitaine Wouri', desc: 'A quitté la pirogue pour le bitume.',          emo: '🎣' },
];

const mat = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x2a2620, shininess: 22 });
const TPL = [], FACES = [];
let ready = false, cbs = [];
export const onPilotsReady = cb => { if (ready) cb(); else cbs.push(cb); };

// fusionne les maillages d'un nœud : positions + normales + couleur du matériau ; liste des sommets « paint »
function merge(root) {
  const pos = [], nor = [], col = [], paint = [];
  root.updateMatrixWorld(true);
  root.traverse(m => {
    if (!m.isMesh) return;
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    g.applyMatrix4(m.matrixWorld); if (!g.attributes.normal) g.computeVertexNormals();
    const P = g.attributes.position, N = g.attributes.normal, c = m.material.color, isPaint = m.material.name === 'paint';
    for (let i = 0; i < P.count; i++) {
      if (isPaint) paint.push(pos.length / 3);
      pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); col.push(c.r, c.g, c.b);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return { g, paint };
}
function tinted(part, colorHex) {
  if (!part.paint.length) return part.g;
  const g = part.g.clone(), c = new THREE.Color(colorHex), a = g.attributes.color;
  for (const i of part.paint) a.setXYZ(i, c.r, c.g, c.b);
  return g;
}

// tête 3D du pilote (à poser sur le cou d'un véhicule ouvert) — null si le modèle n'est pas disponible
export function pilotHead(i, colorHex) {
  const t = TPL[i]; if (!t) return null;
  const m = new THREE.Mesh(tinted(t.head, colorHex), mat); m.castShadow = true; return m;
}
// portrait : balise HTML (image rendue depuis le modèle 3D, sinon pastille emoji)
export function pilotFace(i, size = 40) {
  const p = PILOTS[i] || PILOTS[0], st = `width:${size}px;height:${size}px`;
  return FACES[i] ? `<img class="pface" style="${st}" src="${FACES[i]}" alt="">`
    : `<span class="pface" style="${st};font-size:${Math.round(size * 0.55)}px">${p.emo}</span>`;
}

(function load() {
  if (typeof document === 'undefined') return;
  const loader = new GLTFLoader();
  Promise.all(PILOTS.map((p, i) => new Promise(res => loader.load('models/pilots/' + p.id + '.glb', g => {
    try {
      let head = null, torso = null;
      g.scene.traverse(o => { if (o.name === 'head') head = o; else if (o.name === 'torso') torso = o; });
      if (head) TPL[i] = { head: merge(head), torso: torso ? merge(torso) : null };
    } catch (e) { console.warn('Pilote illisible : ' + p.id, e); }
    res();
  }, undefined, () => res())))).then(() => {
    // portraits : un rendu par pilote dans un petit canevas temporaire
    if (TPL.some(Boolean)) {
      try {
        const cv = document.createElement('canvas'); cv.width = cv.height = 192;
        const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
        R.toneMapping = THREE.NeutralToneMapping;
        const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 1, 100);
        cam.position.set(17, 3.2, 6); cam.lookAt(0, 1.7, 0);
        sc.add(new THREE.HemisphereLight(0xffffff, 0x8a6a55, 1.7));
        const dl = new THREE.DirectionalLight(0xfff0d8, 2.4); dl.position.set(8, 9, 7); sc.add(dl);
        TPL.forEach((t, i) => {
          if (!t) return;
          const grp = new THREE.Group();
          grp.add(new THREE.Mesh(tinted(t.head, 0xffb703), mat)); if (t.torso) grp.add(new THREE.Mesh(tinted(t.torso, 0xffb703), mat));
          sc.add(grp); R.render(sc, cam); FACES[i] = cv.toDataURL('image/png'); sc.remove(grp);
        });
        R.dispose(); R.forceContextLoss();
      } catch (e) { console.warn('Portraits indisponibles', e); }
    }
    ready = true; cbs.forEach(cb => cb()); cbs = [];
  });
})();
