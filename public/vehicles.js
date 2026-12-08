// Véhicules : stats + modèles 3D low-poly construits en boîtes
import * as THREE from './vendor/three.module.js';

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

const mat = (c, extra = {}) => new THREE.MeshLambertMaterial({ color: c, ...extra });
const box = (w, h, d, m, x = 0, y = 0, z = 0) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z); b.castShadow = true; return b;
};
const cyl = (r, h, m, x = 0, y = 0, z = 0, seg = 10) => {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m);
  c.position.set(x, y, z); c.castShadow = true; return c;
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

export function buildVehicle(type, colorHex) {
  const v = VEHICLES[type] || VEHICLES[0];
  const g = new THREE.Group();
  const col = new THREE.Color(colorHex);
  const body = mat(col), dark = mat(0x222222), glass = mat(0x8fd3ff), chrome = mat(0xdddddd), black = mat(0x111111);
  const wheels = [];
  const W = (r, w, x, z) => { const wh = wheel(r, w, x, z, dark); g.add(wh); wheels.push(wh); };

  switch (v.id) {
    case 'taxi': {
      const yellow = mat(0xf7c600);
      g.add(box(26, 6, 14, yellow, 0, 6, 0));
      g.add(box(14, 6, 12, yellow, -1, 12, 0));
      g.add(box(13, 4.5, 12.4, glass, -1, 12, 0));
      g.add(box(8, 2, 5, body, -1, 16, 0));                 // enseigne couleur joueur
      g.add(box(26.2, 1.2, 1.5, body, 0, 8, 7.3)); g.add(box(26.2, 1.2, 1.5, body, 0, 8, -7.3)); // bandes
      g.add(box(1, 2, 10, chrome, 13.2, 4, 0));
      W(3.2, 2.4, 8, 7); W(3.2, 2.4, 8, -7); W(3.2, 2.4, -8, 7); W(3.2, 2.4, -8, -7);
      break;
    }
    case 'benskin': {
      g.add(box(14, 4, 4, body, 0, 7, 0));                  // cadre
      g.add(box(6, 2.5, 6, dark, -3, 9.5, 0));              // selle
      g.add(box(3, 6, 2, chrome, 7, 9, 0));                 // fourche
      g.add(box(2, 1.5, 10, chrome, 7.5, 12, 0));           // guidon
      // pilote
      g.add(box(4, 5, 4, mat(0x2b2b2b), -1, 13, 0)); g.add(box(3.5, 3.5, 3.5, body, -1, 17.5, 0));
      g.add(box(3, 3, 3, mat(0xc68642), 1.5, 13.5, 0));     // sac avant
      W(3.5, 2, 7, 0); W(3.5, 2, -6, 0);
      break;
    }
    case 'bus': {
      g.add(box(40, 14, 16, body, 0, 11, 0));
      g.add(box(40.2, 4, 16.2, mat(0xf2f2f2), 0, 6, 0));   // bande basse blanche
      g.add(box(36, 4, 16.4, glass, -1, 14, 0));
      g.add(box(1, 9, 14, glass, 20.2, 12, 0));             // pare-brise
      g.add(box(38, 1, 14, mat(0xd6d6d6), 0, 18.5, 0));     // toit
      g.add(box(10, 3, 12, mat(0xffd54a), -14, 20, 0));     // bagages sur le toit
      g.add(box(6, 2.5, 10, mat(0x3da35d), -5, 20, 0));
      W(4, 3, 13, 8); W(4, 3, 13, -8); W(4, 3, -12, 8); W(4, 3, -12, -8);
      break;
    }
    case 'v8': {
      g.add(box(28, 9, 15, body, 0, 8.5, 0));
      g.add(box(18, 7, 14, body, -3, 15, 0));
      g.add(box(17, 5, 14.4, mat(0x1c1c1c), -3, 15.5, 0));  // vitres teintées
      g.add(box(1.5, 5, 12, chrome, 14.2, 7, 0));           // calandre
      g.add(box(2, 1.2, 1.2, mat(0x1e5cff, { emissive: 0x1e5cff }), 10, 13, 5)); // gyrophare
      g.add(box(2, 1.2, 1.2, mat(0xff2e2e, { emissive: 0xff2e2e }), 10, 13, -5));
      g.add(box(16, 1.5, 1.5, chrome, -2, 19.3, 5)); g.add(box(16, 1.5, 1.5, chrome, -2, 19.3, -5)); // barres de toit
      W(4.2, 3, 9, 8); W(4.2, 3, 9, -8); W(4.2, 3, -9, 8); W(4.2, 3, -9, -8);
      break;
    }
    case 'buggy': {
      g.add(box(22, 4, 12, body, 0, 7, 0));
      g.add(box(8, 3, 10, dark, -4, 9.5, 0));               // siège
      g.add(box(1.2, 9, 1.2, chrome, 4, 12, 5)); g.add(box(1.2, 9, 1.2, chrome, 4, 12, -5));
      g.add(box(1.2, 9, 1.2, chrome, -8, 12, 5)); g.add(box(1.2, 9, 1.2, chrome, -8, 12, -5));
      g.add(box(14, 1, 12, body, -2, 16.5, 0));             // arceau / toit
      g.add(box(6, 3, 8, dark, -9, 9, 0));                  // moteur arrière
      W(4.5, 3.5, 7, 8); W(4.5, 3.5, 7, -8); W(4.5, 3.5, -8, 8); W(4.5, 3.5, -8, -8);
      break;
    }
    case 'gt': {
      g.add(box(27, 4.5, 14, body, 0, 5.5, 0));
      g.add(box(14, 4, 11, body, -3, 9.5, 0));
      g.add(box(12, 3, 11.4, glass, -3, 9.8, 0));
      g.add(box(2, 1, 14, dark, -13, 10, 0)); g.add(box(1, 3, 1, dark, -13, 8.5, 5)); g.add(box(1, 3, 1, dark, -13, 8.5, -5)); // aileron
      g.add(box(8, 0.8, 5, mat(0x0a0a0a), 5, 7.9, 0));     // prise d'air
      g.add(box(1, 1.5, 3, mat(0xffffcc, { emissive: 0xffffaa }), 13.6, 5, 5)); g.add(box(1, 1.5, 3, mat(0xffffcc, { emissive: 0xffffaa }), 13.6, 5, -5));
      W(3.2, 2.8, 8.5, 7.2); W(3.2, 2.8, 8.5, -7.2); W(3.4, 3.2, -8.5, 7.2); W(3.4, 3.2, -8.5, -7.2);
      break;
    }
    case 'pickup': {
      g.add(box(30, 7, 14, body, 0, 7.5, 0));
      g.add(box(11, 7, 13, body, 4, 14, 0));
      g.add(box(10, 5, 13.4, glass, 4, 14.5, 0));
      g.add(box(13, 3, 12, dark, -8, 12, 0));               // benne
      g.add(box(9, 3, 8, mat(0x8b5a2b), -8, 14.5, 0));      // chargement (bois)
      g.add(box(1.5, 4, 12, chrome, 15.2, 6, 0));
      W(4, 3, 10, 7.8); W(4, 3, 10, -7.8); W(4, 3, -9, 7.8); W(4, 3, -9, -7.8);
      break;
    }
    case 'monster': {
      g.add(box(26, 8, 14, body, 0, 16, 0));
      g.add(box(14, 6, 12, body, -2, 23, 0));
      g.add(box(13, 4, 12.4, glass, -2, 23.5, 0));
      g.add(box(26, 2, 14, black, 0, 11.5, 0));             // châssis
      g.add(box(1, 6, 10, chrome, 13.2, 15, 0));
      g.add(box(4, 3, 3, dark, -11, 21, 4)); g.add(box(4, 3, 3, dark, -11, 21, -4)); // échappements
      W(7, 5, 9, 9); W(7, 5, 9, -9); W(7, 5, -9, 9); W(7, 5, -9, -9);
      break;
    }
  }
  g.userData.wheels = wheels;
  g.userData.stats = v;
  return g;
}
