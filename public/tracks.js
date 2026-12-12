// Définition des circuits (partagé navigateur / node pour les tests)
(function (root) {
  const TRACKS = [
    {
      name: 'Mvog-Ada Speedway', width: 170,
      ramps: [[0.09, 9], [0.695, 6.5]],   // tremplins : [fraction du tour, hauteur de la lèvre]
      pts: [[0, 0], [900, -120], [1650, 0], [2050, 420], [1950, 950], [1450, 1150], [1150, 850],
            [750, 950], [520, 1450], [0, 1560], [-520, 1250], [-650, 650], [-420, 170]]
    },
    {
      name: 'Ovale du Mfoundi', width: 200,          // ville rapide : presque plat, grandes courbes
      relief: [14, 2, 0.4, 1, 0], ramps: [[0.09, 8], [0.59, 7]],
      pts: [[0, 0], [1100, 0], [1700, 250], [1800, 700], [1500, 1100], [1100, 1250], [0, 1250],
            [-600, 1050], [-750, 600], [-550, 180]]
    },
    {
      name: 'Serpent du Mont Fébé', width: 150,      // montagne : fortes pentes, épingles
      relief: [82, 2, 1.1, 3, -0.6], ramps: [[0.11, 6]], tunnels: [[0.4, 0.47]],
      pts: [[0, 0], [800, -60], [1400, 200], [1550, 700], [1200, 1050], [800, 850], [450, 1150],
            [600, 1600], [100, 1900], [-450, 1650], [-500, 1100], [-150, 800], [-550, 450], [-400, 100]]
    },
    {
      name: 'Corniche de Kribi', width: 180,         // littoral : long, sablonneux, la mer d'un côté
      relief: [9, 2, 0.3, 3, 1.2], ramps: [[0.09, 8], [0.26, 7]],
      pts: [[0, 0], [700, -150], [1500, -50], [2300, -250], [3000, 0], [3300, 600], [2900, 1100], [2200, 950],
            [1600, 1250], [900, 1050], [300, 1350], [-400, 1100], [-600, 500], [-350, 120]]
    },
    {
      name: 'Forêt de Mbalmayo', width: 150,         // jungle : étroit, sinueux, vallonné
      relief: [58, 3, 0.2, 5, 1.7], ramps: [[0.955, 6]], shortcut: [0.4305, 0.5442],
      pts: [[0, 0], [600, -200], [1200, 100], [1500, 700], [2100, 900], [2500, 1500], [2000, 2000], [1400, 1700],
            [900, 2100], [300, 1800], [500, 1200], [0, 900], [-500, 1200], [-900, 700], [-500, 300]]
    },
    {
      name: 'Bastos by Night', width: 190,           // ville de nuit : large, rapide, lampadaires
      relief: [30, 2, 2.1, 3, 0.4], ramps: [[0.2, 8]], tunnels: [[0.66, 0.72]],
      pts: [[0, 0], [1000, 0], [1800, -300], [2500, 100], [2600, 800], [2000, 1200], [1300, 900], [700, 1300],
            [900, 1900], [200, 2200], [-500, 1800], [-300, 1100], [-800, 600], [-500, 100]]
    },
    {
      name: 'Échangeur de Mvan', width: 170,         // circuit en 8 : la piste passe sur un pont au-dessus d'elle-même
      relief: [16, 2, 0.9, 3, 0.2], ramps: [[0.72, 7]], bridge: true,
      pts: [[0, 0], [800, 0], [1500, 300], [2100, 900], [2900, 1100], [3300, 600], [2900, 100], [2100, 300],
            [1500, 900], [800, 1200], [0, 1200], [-500, 600]]
    }
  ];

  function buildTrack(def) {
    const P = def.pts, n = P.length, dense = [];
    const f = (a, b, c, d, t) => {
      const t2 = t * t, t3 = t2 * t;
      return 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
    };
    for (let i = 0; i < n; i++) {
      const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
      for (let k = 0; k < 40; k++) {
        const t = k / 40;
        dense.push([f(p0[0], p1[0], p2[0], p3[0], t), f(p0[1], p1[1], p2[1], p3[1], t)]);
      }
    }
    // ré-échantillonnage à pas constant (~10 unités)
    const m = dense.length, cum = [0];
    for (let i = 1; i <= m; i++) {
      const a = dense[i - 1], b = dense[i % m];
      cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    const L = cum[m], N = Math.round(L / 10), pts = [];
    let k = 0;
    for (let j = 0; j < N; j++) {
      const s = j * L / N;
      while (cum[k + 1] < s) k++;
      const a = dense[k], b = dense[(k + 1) % m];
      const t = (s - cum[k]) / ((cum[k + 1] - cum[k]) || 1);
      pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
    const dir = pts.map((_, i) => {
      const a = pts[(i - 1 + N) % N], b = pts[(i + 1) % N];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      return [dx / l, dy / l];
    });
    let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    for (const p of pts) { minX = Math.min(minX, p[0]); minY = Math.min(minY, p[1]); maxX = Math.max(maxX, p[0]); maxY = Math.max(maxY, p[1]); }

    function nearest(x, y, hint) {
      let best = -1, bd = Infinity;
      if (hint != null && hint >= 0) {
        for (let o = -60; o <= 60; o++) {
          const i = ((hint + o) % N + N) % N, p = pts[i];
          const d = (p[0] - x) ** 2 + (p[1] - y) ** 2;
          if (d < bd) { bd = d; best = i; }
        }
      }
      if (best < 0 || Math.sqrt(bd) > def.width) {
        for (let i = 0; i < N; i++) {
          const p = pts[i], d = (p[0] - x) ** 2 + (p[1] - y) ** 2;
          if (d < bd) { bd = d; best = i; }
        }
      }
      return { i: best, d: Math.sqrt(bd) };
    }

    // relief : vallons doux et périodiques (se referment sur le tour), toujours >= 0
    const height = new Float32Array(N), RL = def.relief || [48, 2, 0.7, 3, -1.3];
    for (let i = 0; i < N; i++) {
      const u = i / N * Math.PI * 2;
      // grandes collines lentes : on VOIT la route monter/descendre devant soi, sans succession rapide
      // de bosses (qui faisait tanguer l'image). Toujours >= 0, se referme sur le tour.
      // def.relief = [amplitude, fréquence 1, phase 1, fréquence 2, phase 2] (fréquences entières : tour fermé)
      const h = Math.sin(u * RL[1] + RL[2]) * 0.6 + Math.sin(u * RL[3] + RL[4]) * 0.4;
      height[i] = (h + 1) * RL[0];   // pilote : ~0..96
    }

    // pont : là où la piste se croise, le premier passage monte sur un pont, le second passe dessous.
    // Deux niveaux distincts : chacun suit son propre tronçon (recherche « nearest » avec indice de départ).
    let cross = null;
    if (def.bridge) {
      let bd = 1e9, iu = 0, il = 0;
      for (let i = 0; i < N; i += 2) for (let j = i + 80; j < N; j += 2) { if (N - (j - i) < 80) continue; const a = pts[i], b = pts[j], d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2; if (d < bd) { bd = d; iu = i; il = j; } }
      const ss = t => t * t * (3 - 2 * t), win = (k, flat, fall) => { const a = Math.abs(k); return a <= flat ? 1 : a >= flat + fall ? 0 : ss(1 - (a - flat) / fall); };
      const h0 = height[il], UP = 48;
      for (let k = -80; k <= 80; k++) {
        const a = ((il + k) % N + N) % N, b = ((iu + k) % N + N) % N, wl = win(k, 22, 30), wu = win(k, 12, 64);
        height[a] += (h0 - height[a]) * wl; height[b] += (h0 + UP - height[b]) * wu;
      }
      cross = { iu, il, x: pts[iu][0], y: pts[iu][1], low: h0, up: h0 + UP };
    }

    // raccourci : couloir étroit en terre qui coupe une boucle (plus court, mais bordé de murets)
    let cut = null, cutAt = () => null;
    if (def.shortcut) {
      const i0 = Math.round(def.shortcut[0] * N), i1 = Math.round(def.shortcut[1] * N), a = pts[i0], b = pts[i1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len, HW = def.width / 2, sm = t => t * t * (3 - 2 * t);
      cut = { i0, i1, ax: a[0], ay: a[1], bx: b[0], by: b[1], ux, uy, len, w: 46, h0: height[i0], h1: height[i1] };
      // { t : position le long du couloir (0..1), l : écart latéral signé, h : hauteur du couloir, k : 0 sur la piste → 1 dans le couloir }
      cutAt = (x, y, dTrack) => {
        const sx = x - a[0], sy = y - a[1], t = (sx * ux + sy * uy) / len; if (t <= 0 || t >= 1) return null;
        const l = sx * uy - sy * ux; if (Math.abs(l) > cut.w + 90) return null;
        const tt = Math.max(0, Math.min(1, t));
        return { t, l, h: cut.h0 + (cut.h1 - cut.h0) * sm(tt), k: sm(Math.max(0, Math.min(1, (dTrack - HW + 10) / 50))) };
      };
    }

    // arbres décoratifs (pseudo-aléatoire déterministe)
    let seed = 12345 + N;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const trees = [];
    for (let tries = 0; tries < 2500 && trees.length < 140; tries++) {
      const x = minX - 500 + rnd() * (maxX - minX + 1000);
      const y = minY - 500 + rnd() * (maxY - minY + 1000);
      if (nearest(x, y).d > def.width / 2 + 110) trees.push([x, y, 22 + rnd() * 26]);
    }

    // objets poussables : fûts (b) et cônes (c), placés en groupes le long du circuit
    const objects = [];
    const nbGroups = 9;
    for (let g = 0; g < nbGroups; g++) {
      const i = Math.floor((g + 0.5) * N / nbGroups);
      const side = (g % 2 === 0 ? 1 : -1) * (0.15 + rnd() * 0.5);
      const p = pts[i], d = dir[i], nx = -d[1], ny = d[0];
      const type = rnd() < 0.5 ? 'b' : 'c';
      const count = type === 'b' ? 3 : 4;
      for (let k = 0; k < count; k++) {
        const along = (k - (count - 1) / 2) * 22;
        const lat = side * def.width / 2;
        objects.push({ type, x: p[0] + d[0] * along + nx * lat, y: p[1] + d[1] * along + ny * lat, h: height[i], i });
      }
    }

    // caisses d'objets (power-ups) : larges rangées qui barrent toute la piste,
    // impossibles à rater quel que soit ton placement (style Beach Buggy)
    const boxes = [];
    const nbRows = 8;
    for (let r = 0; r < nbRows; r++) {
      const i = Math.floor((r + 0.5) * N / nbRows);
      const p = pts[i], d = dir[i], nx = -d[1], ny = d[0];
      for (const f of [-0.72, -0.24, 0.24, 0.72]) {
        const lat = f * (def.width / 2);
        boxes.push({ x: p[0] + nx * lat, y: p[1] + ny * lat, h: height[i] });
      }
    }

    // tremplins : rampe de 60 unités de long sur la partie centrale de la piste
    const ramps = (def.ramps || []).map(([f, lip]) => ({ i0: Math.round(f * N), n: 6, lip, lat: def.width / 2 * 0.6 }));
    // hauteur de la rampe sous le point (x, y) proche de l'indice idx (0 hors rampe)
    function rampH(x, y, idx, slope) {
      for (const r of ramps) {
        const di = idx - r.i0; if (di < -1 || di > r.n) continue;
        const q = pts[idx], d = dir[idx], dx = x - q[0], dy = y - q[1];
        const sAlong = di + (dx * d[0] + dy * d[1]) / (L / N); if (sAlong <= 0 || sAlong > r.n) continue;
        if (Math.abs(dy * d[0] - dx * d[1]) > r.lat) continue;
        return slope ? r.lip * 1.5 * Math.sqrt(sAlong / r.n) / (r.n * L / N) : r.lip * Math.pow(sAlong / r.n, 1.5);
      }
      return 0;
    }

    return { name: def.name, w: def.width, pts, dir, N, L, bounds: { minX, minY, maxX, maxY }, nearest, trees, objects, boxes, height, ramps, rampH, tunnels: def.tunnels || [], cross, cut, cutAt };
  }

  root.TRACKS = TRACKS;
  root.buildTrack = buildTrack;
  if (typeof module !== 'undefined') module.exports = { TRACKS, buildTrack };
})(typeof window !== 'undefined' ? window : globalThis);
