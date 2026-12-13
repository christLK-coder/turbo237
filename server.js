// TURBO 237 — serveur de course en réseau local
// Lancement : node server.js   (port par défaut 3000, ou : node server.js 4000)
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const zlib = require('zlib');
const { WebSocketServer } = require('ws');
const { TRACKS, buildTrack } = require('./public/tracks.js');

const PORT = parseInt(process.argv[2] || process.env.PORT || '3000', 10);
const PUB = path.join(__dirname, 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8' };
// Par internet, tout passe par la connexion du PC hôte : fichiers compressés (gzip, gardés en mémoire) et
// réponse « 304 » quand le navigateur a déjà la bonne version → chargement bien plus rapide chez les amis.
const ZIP = new Set(['.html', '.js', '.css', '.svg', '.json', '.txt', '.glb']), zipCache = new Map();
const COLORS = ['#e63946', '#1d8cf8', '#2ec4b6', '#9b5de5', '#f15bb5', '#fb8500', '#8ac926', '#ffffff'];
const POINTS = [10, 7, 5, 3, 2, 1, 1, 1];
const MAX_PLAYERS = 8;
const NB_VEHICLES = 8;
const NB_PILOTS = 8;
const pilotOf = v => Number.isInteger(v) ? Math.max(0, Math.min(NB_PILOTS - 1, v)) : 0;

function lanIPs() {
  const ips = [];
  for (const list of Object.values(os.networkInterfaces()))
    for (const i of list || []) if (i.family === 'IPv4' && !i.internal) ips.push(i.address);
  return ips;
}

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/info') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ ips: lanIPs(), port: PORT }));
  }
  if (p === '/') p = '/index.html';
  if (p === '/favicon.ico') { res.writeHead(204); return res.end(); }
  const f = path.normalize(path.join(PUB, p));
  if (!f.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.stat(f, (e, st) => {
    if (e || !st.isFile()) { res.writeHead(404); return res.end('404'); }
    const ext = path.extname(f).toLowerCase(), tag = `"${st.size}-${Math.round(st.mtimeMs)}"`;
    const head = { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache', ETag: tag, Vary: 'Accept-Encoding' };
    if (req.headers['if-none-match'] === tag) { res.writeHead(304, head); return res.end(); }
    const gz = ZIP.has(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] || ''), hit = gz && zipCache.get(f);
    if (hit && hit.tag === tag) { head['Content-Encoding'] = 'gzip'; res.writeHead(200, head); return res.end(hit.buf); }
    fs.readFile(f, (e2, d) => {
      if (e2) { res.writeHead(404); return res.end('404'); }
      if (!gz) { res.writeHead(200, head); return res.end(d); }
      zlib.gzip(d, (e3, buf) => {
        if (e3) { res.writeHead(200, head); return res.end(d); }
        zipCache.set(f, { tag, buf }); head['Content-Encoding'] = 'gzip'; res.writeHead(200, head); res.end(buf);
      });
    });
  });
});

const wss = new WebSocketServer({ server });
const players = new Map();
let nextId = 1, phase = 'lobby', hostId = null, laps = 3, trackId = 0;
let raceStart = 0, firstFinish = 0, finishCount = 0, raceNo = 0;
let objects = []; // objets poussables de la course en cours
let boxes = [];   // caisses d'objets (power-ups)
let traps = [];   // pièges posés (bananes)
const shots = new Map(); // fusées en vol (anti-doublon des impacts)
let trapId = 1, shotId = 1;
const ITEMS = ['banane', 'mangue', 'delestage', 'nitro', 'bouclier'];
// Tirage selon la position : en tête → de quoi se protéger (bouclier, bananes) ; en queue → de quoi remonter
// (super nitro, délestage qui ralentit ceux de devant, mangue-fusée). Renvoie [objet, version renforcée ?].
const ITEM_W = [{ bouclier: 45, banane: 45, nitro: 10 }, { mangue: 30, nitro: 25, banane: 20, bouclier: 15, delestage: 10 }, { nitro: 35, delestage: 30, mangue: 25, bouclier: 10 }];
function pickItem(p) {
  const rs = [...players.values()].filter(r => r.racing && !r.fin && r.s).sort((a, b) => b.s[3] - a.s[3]), k = rs.indexOf(p);
  const r = rs.length > 1 && k >= 0 ? k / (rs.length - 1) : 0.5, W = ITEM_W[r < 0.34 ? 0 : r > 0.66 ? 2 : 1];
  let x = Math.random() * Object.values(W).reduce((a, b) => a + b, 0);
  for (const it in W) if ((x -= W[it]) <= 0) return [it, r > 0.66];
  return ['nitro', false];
}
const shielded = o => o.bot && o.b && o.b.shieldT > 0 ? (o.b.shieldT = 0, true) : false;

const send = (ws, m) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
function broadcast(m) {
  const s = JSON.stringify(m);
  for (const p of players.values()) if (p.joined && p.ws && p.ws.readyState === 1) p.ws.send(s);
}
function joined() { return [...players.values()].filter(p => p.joined); }
const humans = () => joined().filter(p => !p.bot);

// ================= ADVERSAIRES IA =================
// Simulés par le serveur : ce sont des « joueurs » sans connexion, dont l'état est diffusé comme celui des humains.
// Ils suivent la piste sur une file choisie, ralentissent un peu en virage, s'évitent, ramassent et utilisent les
// objets. L'élastique (rubber-banding) module leur vitesse selon l'écart avec le meilleur humain : courses serrées.
let botsWanted = 0, botLevel = 1, track = null;
const LEVELS = [{ name: 'Facile', skill: 0.9, band: 0.17, item: 0.5 }, { name: 'Normal', skill: 0.98, band: 0.17, item: 0.8 }, { name: 'Difficile', skill: 1.05, band: 0.15, item: 1 }];
const BOT_NAMES = ['Tonton Benskin', 'Mama Makala', 'Grand Sapeur', 'Petit Piment', 'DJ Ndolè', 'Coach Sifflet', 'Mamie Turbo', 'Capitaine Wouri'];
// rappel des stats de public/vehicles.js : [vmax, accel, turn, rayon]
const VSTATS = [[1, 1, 1, 13], [0.96, 1.35, 1.35, 9], [0.92, 0.7, 0.72, 17], [1, 0.9, 0.85, 14], [1, 1.12, 1.12, 12], [1.16, 1, 0.92, 13], [0.98, 0.92, 0.9, 14], [0.9, 0.82, 0.78, 15]];
const FENCE = 60;
function syncBots() {
  if (phase !== 'lobby') return;
  const bots = joined().filter(p => p.bot), want = Math.max(0, Math.min(botsWanted, MAX_PLAYERS - humans().length));
  while (bots.length > want) players.delete(bots.pop().id);
  while (bots.length < want) {
    const usedC = new Set(joined().map(x => x.color)), usedP = new Set(joined().map(x => x.pilot));
    let pilot = Math.floor(Math.random() * NB_PILOTS); for (let k = 0; k < NB_PILOTS && usedP.has(pilot); k++) pilot = (pilot + 1) % NB_PILOTS;
    const b = { id: nextId++, ws: null, bot: true, name: BOT_NAMES[pilot], pilot, vehicle: Math.floor(Math.random() * NB_VEHICLES),
      color: COLORS.find(c => !usedC.has(c)) || COLORS[nextId % COLORS.length], joined: true, racing: false, fin: false, s: null, points: 0, wins: 0, item: null };
    players.set(b.id, b); bots.push(b);
  }
}
const wrapA = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
function initBot(p, slot) {
  const T = track, row = Math.floor(slot / 2), side = slot % 2 ? 1 : -1, idx = (T.N - 4 - row * 5) % T.N;
  const q = T.pts[idx], d = T.dir[idx];
  p.b = { x: q[0] - d[1] * side * T.w * 0.22, y: q[1] + d[0] * side * T.w * 0.22, a: Math.atan2(d[1], d[0]), v: 0, idx, prevIdx: idx, lap: 0, armed: false, maxIdx: 0,
    lane: side * 0.22 * 2, laneT: 2 + Math.random() * 3, slowT: 0, turboT: 0, spin: 0, itemT: 0, skill: 1 + (Math.random() - 0.5) * 0.06, px: 0, py: 0, prog: idx - T.N };
  p.s = [p.b.x, p.b.y, p.b.a, idx - T.N, 0, 0, 0];
}
function stepBot(p, dt, now, racers, lead) {
  const T = track, b = p.b, N = T.N, half = T.w / 2, [vmaxK, accK, turnK, rad] = VSTATS[p.vehicle] || VSTATS[0], L = LEVELS[botLevel];
  if (now < raceStart) return;
  const nr = T.nearest(b.x, b.y, b.idx); b.idx = nr.i;
  // virage à venir : changement de cap sur ~250 unités
  const d0 = T.dir[b.idx], d1 = T.dir[(b.idx + 25) % N], bend = Math.abs(wrapA(Math.atan2(d1[1], d1[0]) - Math.atan2(d0[1], d0[0])));
  // file : change de temps en temps, s'écarte d'une voiture juste devant
  b.laneT -= dt; if (b.laneT <= 0) { b.laneT = 3 + Math.random() * 5; b.lane = (Math.random() * 2 - 1) * 0.62; }
  const fx = Math.cos(b.a), fy = Math.sin(b.a);
  for (const o of racers) {
    if (o === p || !o.s) continue;
    const dx = o.s[0] - b.x, dy = o.s[1] - b.y, dist = Math.hypot(dx, dy), orad = (VSTATS[o.vehicle] || VSTATS[0])[3];
    const ahead = dx * fx + dy * fy, lat = -dx * fy + dy * fx;
    // coup de bélier : de temps en temps, une IA au contact latéral d'un humain le pousse (jamais en niveau Facile)
    if (botLevel > 0 && !o.bot && !o.fin && !p.fin && (b.ramCd || 0) <= 0 && b.v > 250 && dist < rad + orad + 12 && Math.abs(ahead) < 16 && Math.abs(lat) > 6 && Math.abs(T.height[b.idx] - T.height[((Math.round(o.s[3]) % N) + N) % N]) < 20) {
      const k = botLevel === 2 ? 300 : 220; send(o.ws, { t: 'hit', from: p.id, vx: dx / dist * k, vy: dy / dist * k, spin: (lat > 0 ? 1 : -1) * 1.6 });
      b.ramCd = 8 + Math.random() * 8; b.ramT = 0.45;
    }
    if (ahead > 0 && ahead < 110 && Math.abs(lat) < 24) { b.lane = Math.max(-0.7, Math.min(0.7, b.lane + (lat > 0 ? -1 : 1) * 1.6 * dt)); b.laneT = Math.max(b.laneT, 1.2); }
    if (dist < rad + orad && dist > 0.01 && !(T.cross && Math.abs(T.height[b.idx] - T.height[((Math.round(o.s[3]) % N) + N) % N]) > 20)) { const push = (rad + orad - dist) * 0.5; b.x -= dx / dist * push; b.y -= dy / dist * push; b.v *= 1 - 0.6 * dt; }   // contact : l'IA cède
  }
  // vitesse cible : stats du véhicule × niveau × virage × élastique
  const rb = lead == null ? 1 : Math.max(1 - L.band, Math.min(1 + L.band, 1 + (lead - b.prog) / 70 * L.band));
  let vt = 430 * vmaxK * L.skill * b.skill * rb * (1 - Math.min(0.24, Math.max(0, bend - 0.35) * 0.3));
  if (b.turboT > 0) { vt *= 1.4; b.turboT -= dt; }
  if (b.slowT > 0) { vt *= 0.5; b.slowT -= dt; }
  if (p.fin) vt *= 0.55;
  if (nr.d > half) vt *= 0.7;
  b.v += Math.max(-520 * dt, Math.min(300 * accK * (b.turboT > 0 ? 2 : 1) * dt, vt - b.v));
  // direction : vise un point en avant sur sa file
  const la = (b.idx + 8 + Math.round(b.v / 45)) % N, tp = T.pts[la], td = T.dir[la];
  const tx = tp[0] - td[1] * b.lane * half, ty = tp[1] + td[0] * b.lane * half;
  const da = wrapA(Math.atan2(ty - b.y, tx - b.x) - b.a), maxTurn = 2.5 * turnK * 1.25 * dt;
  b.a += Math.max(-maxTurn, Math.min(maxTurn, da)) + b.spin * dt; b.spin *= Math.max(0, 1 - 3.5 * dt);
  // impulsions reçues (bélier, fusée) : s'amortissent
  b.x += (Math.cos(b.a) * b.v + b.px) * dt; b.y += (Math.sin(b.a) * b.v + b.py) * dt; b.px *= Math.max(0, 1 - 3 * dt); b.py *= Math.max(0, 1 - 3 * dt);
  const n2 = T.nearest(b.x, b.y, b.idx); b.idx = n2.i;
  if (n2.d > half + FENCE) { const q = T.pts[n2.i], k = (half + FENCE) / n2.d; b.x = q[0] + (b.x - q[0]) * k; b.y = q[1] + (b.y - q[1]) * k; b.v *= 0.9; }
  // tours
  const i = b.idx;
  if (b.prevIdx > N * 0.8 && i < N * 0.2) {
    if (!b.armed) { b.armed = true; b.maxIdx = 0; b.lapStart = now; }
    else if (b.maxIdx > N * 0.6) {
      b.lap++; b.maxIdx = 0; const lt = now - b.lapStart; b.lapStart = now; if (!p.best || lt < p.best) p.best = lt;
      if (b.lap >= laps && !p.fin) finish(p);
    }
  } else if (b.prevIdx < N * 0.2 && i > N * 0.8 && b.armed) { if (b.lap > 0) { b.lap--; b.maxIdx = N; } else b.armed = false; }
  if (b.armed) b.maxIdx = Math.max(b.maxIdx, i);
  b.prevIdx = i; b.prog = b.armed ? b.lap * N + i : i - N;
  // objets : ramassage, pièges, utilisation
  if (!p.fin) {
    if (!p.item) for (const bx of boxes) { if (!bx.active) continue; const q = T.boxes[bx.k]; if (Math.hypot(q.x - b.x, q.y - b.y) < rad + 16) { bx.active = false; bx.at = now + 10000; broadcast({ t: 'boxT', k: bx.k }); [p.item, b.itemSup] = pickItem(p); b.itemT = 1.5 + Math.random() * 4 / L.item; break; } }
    for (let k = traps.length - 1; k >= 0; k--) { const tr = traps[k]; if (tr.from === p.id && now - tr.t0 < 1500) continue; if (Math.hypot(tr.x - b.x, tr.y - b.y) < rad + 9) { traps.splice(k, 1); broadcast({ t: 'trapX', id: tr.id, victim: p.id }); if (!shielded(p)) { b.spin += (Math.random() < 0.5 ? -1 : 1) * 5; b.slowT = 1.2; } } }
    if (p.item && (b.itemT -= dt) <= 0) {
      const it = p.item; p.item = null;
      if (Math.random() > L.item) { /* niveau facile : gâche parfois son objet */ }
      else if (it === 'nitro') b.turboT = b.itemSup ? 2.6 : 1.6;
      else if (it === 'bouclier') b.shieldT = 8;
      else if (it === 'banane') { const id = trapId++, x = b.x - fx * 32, y = b.y - fy * 32; traps.push({ id, x, y, from: p.id, t0: now }); broadcast({ t: 'trap', id, x, y, from: p.id }); }
      else if (it === 'mangue') {
        let tg = null, best = 1e9; for (const o of racers) { if (o === p || o.fin || !o.s) continue; const gap = o.s[3] - b.prog; if (gap > 0 && gap < 70 && gap < best) { best = gap; tg = o; } }
        const id = shotId++, x = b.x + fx * 22, y = b.y + fy * 22; shots.set(id, { t0: now, x, y, a: b.a, tgt: tg ? tg.id : 0, from: p.id, idx: b.idx });
        broadcast({ t: 'shot', id, from: p.id, x, y, a: b.a, tgt: tg ? tg.id : 0 });
      }
      else if (it === 'delestage') { broadcast({ t: 'dark', from: p.id, prog: b.prog }); for (const o of racers) if (o.bot && o !== p && o.b.prog > b.prog && !shielded(o)) o.b.slowT = 2; }
    }
  }
  if (b.ramCd > 0) b.ramCd -= dt; if (b.ramT > 0) b.ramT -= dt; if (b.shieldT > 0) b.shieldT -= dt;
  const flags = (bend > 0.75 && b.v > 300 ? 1 : 0) | (b.turboT > 0 ? 2 : 0) | (nr.d > half ? 4 : 0) | (b.ramT > 0 ? 16 : 0) | (b.shieldT > 0 ? 32 : 0);
  p.s = [b.x, b.y, b.a, b.prog, Math.cos(b.a) * b.v + b.px, Math.sin(b.a) * b.v + b.py, flags];
}
// fusées : le serveur suit leur vol (même règle que les clients) pour toucher les IA
function stepShots(dt, racers) {
  if (!track) return;
  for (const [id, sh] of shots) {
    if (typeof sh !== 'object') continue;
    const nr = track.nearest(sh.x, sh.y, sh.idx); sh.idx = nr.i;
    const tg = sh.tgt ? players.get(sh.tgt) : null; let desired;
    if (tg && tg.s && !tg.fin) desired = Math.atan2(tg.s[1] - sh.y, tg.s[0] - sh.x); else { const d = track.dir[nr.i]; desired = Math.atan2(d[1], d[0]); }
    sh.a += wrapA(desired - sh.a) * Math.min(1, 2 * dt); sh.x += Math.cos(sh.a) * 700 * dt; sh.y += Math.sin(sh.a) * 700 * dt;
    for (const o of racers) {
      if (!o.bot || o.id === sh.from || o.fin) continue;
      if (Math.hypot(o.b.x - sh.x, o.b.y - sh.y) < (VSTATS[o.vehicle] || VSTATS[0])[3] + 9) { shots.delete(id); broadcast({ t: 'shotX', id, victim: o.id }); if (shielded(o)) break; o.b.px += Math.cos(sh.a) * 300; o.b.py += Math.sin(sh.a) * 300; o.b.spin += 3.5; o.b.slowT = 0.8; break; }
    }
  }
}
function finish(p) {
  p.fin = true; p.time = Date.now() - raceStart; finishCount++;
  if (!firstFinish) firstFinish = Date.now();
  broadcast({ t: 'fin', id: p.id, name: p.name, time: p.time, place: finishCount });
  console.log(`   ${finishCount}. ${p.name}  ${(p.time / 1000).toFixed(2)} s`);
}
function lobbyMsg() {
  return {
    t: 'lobby', phase, hostId, laps, trackId, raceNo,
    bots: botsWanted, level: botLevel,
    players: joined().map(p => ({ id: p.id, bot: !!p.bot, gone: !!p.gone, name: p.name, color: p.color, vehicle: p.vehicle, pilot: p.pilot, racing: p.racing, points: p.points, wins: p.wins }))
  };
}
function pickHost() {
  if (hostId && players.has(hostId) && players.get(hostId).joined && !players.get(hostId).gone) return;
  const first = humans().find(p => !p.gone) || humans()[0];   // un hôte coupé du réseau ne bloque pas le salon
  hostId = first ? first.id : null;
}

function endRace() {
  const racers = [...players.values()].filter(p => p.racing);
  const done = racers.filter(p => p.fin).sort((a, b) => a.time - b.time);
  const dnf = racers.filter(p => !p.fin).sort((a, b) => (b.s ? b.s[3] : 0) - (a.s ? a.s[3] : 0));
  const rank = [...done, ...dnf].map((p, i) => {
    const pts = POINTS[i] || 1;
    p.points += pts; if (i === 0) p.wins++;
    return { id: p.id, name: p.name, color: p.color, vehicle: p.vehicle, pilot: p.pilot, time: p.fin ? p.time : null, place: i + 1, best: p.best || null, pts, total: p.points };
  });
  broadcast({ t: 'res', rank, raceNo });
  for (const p of players.values()) { p.racing = false; p.fin = false; p.s = null; p.item = null; }
  phase = 'lobby';
  objects = []; boxes = []; traps = []; shots.clear(); syncBots();
  broadcast(lobbyMsg());
  console.log('🏁 Course terminée :', rank.map(r => `${r.place}. ${r.name}`).join('  '));
}

wss.on('connection', ws => {
  let p = { id: nextId++, ws, token: Math.random().toString(36).slice(2) + Date.now().toString(36), name: 'Pilote', color: COLORS[0], vehicle: 0, pilot: 0, joined: false, racing: false, fin: false, s: null, points: 0, wins: 0, item: null };
  players.set(p.id, p);
  send(ws, { t: 'welcome', id: p.id, token: p.token, colors: COLORS });
  ws.alive = true; ws.on('pong', () => { ws.alive = true; });

  ws.on('message', raw => {
    ws.alive = true;
    let m; try { m = JSON.parse(raw); } catch { return; }
    switch (m.t) {
      case 'resume': { // retour après une coupure : on reprend sa place (points, course en cours) au lieu d'en créer une nouvelle
        const old = players.get(m.id | 0);
        if (!old || old === p || !old.gone || old.token !== m.token || p.joined) return send(ws, { t: 'resumeFail' });
        clearTimeout(old.goneT); old.gone = false; old.ws = ws; players.delete(p.id); p = old;
        // la course a pu finir (ou une autre commencer) pendant la coupure : dans ce cas il retourne au salon
        const same = phase === 'race' && p.racing && (m.race | 0) === raceNo;
        if (p.racing && !same) { p.racing = false; p.fin = false; p.s = null; p.item = null; broadcast({ t: 'left', id: p.id }); }
        send(ws, { t: 'resumed', id: p.id, phase, same });
        console.log(`🔁 ${p.name} est revenu`);
        pickHost(); broadcast(lobbyMsg());
        break;
      }
      case 'join': {
        if (p.joined) return;
        if (humans().length >= MAX_PLAYERS) return send(ws, { t: 'full' });
        p.name = String(m.name || 'Pilote').trim().slice(0, 14) || 'Pilote';
        p.vehicle = Number.isInteger(m.vehicle) ? Math.max(0, Math.min(NB_VEHICLES - 1, m.vehicle)) : 0;
        p.pilot = pilotOf(m.pilot);
        const used = new Set(joined().map(x => x.color));
        p.color = (COLORS.includes(m.color) && !used.has(m.color)) ? m.color : (COLORS.find(c => !used.has(c)) || COLORS[p.id % COLORS.length]);
        p.joined = true;
        pickHost(); syncBots();
        console.log(`➕ ${p.name} a rejoint (${lanLabel(ws)})`);
        broadcast(lobbyMsg());
        break;
      }
      case 'pilot': {
        if (!p.joined || phase !== 'lobby') return;
        p.pilot = pilotOf(m.pilot);
        broadcast(lobbyMsg());
        break;
      }
      case 'vehicle': {
        if (!p.joined || phase !== 'lobby') return;
        if (Number.isInteger(m.vehicle)) p.vehicle = Math.max(0, Math.min(NB_VEHICLES - 1, m.vehicle));
        broadcast(lobbyMsg());
        break;
      }
      case 'cfg': {
        if (p.id !== hostId || phase !== 'lobby') return;
        if (Number.isInteger(m.laps)) laps = Math.max(1, Math.min(10, m.laps));
        if (Number.isInteger(m.trackId)) trackId = Math.max(0, Math.min(TRACKS.length - 1, m.trackId));
        if (Number.isInteger(m.bots)) { botsWanted = Math.max(0, Math.min(MAX_PLAYERS - 1, m.bots)); syncBots(); }
        if (Number.isInteger(m.level)) botLevel = Math.max(0, Math.min(LEVELS.length - 1, m.level));
        broadcast(lobbyMsg());
        break;
      }
      case 'start': {
        if (p.id !== hostId || phase !== 'lobby') return;
        const racers = joined();
        if (!racers.length) return;
        phase = 'race'; finishCount = 0; firstFinish = 0; endSoon = 0; raceNo++;
        const delay = 4000;
        raceStart = Date.now() + delay;
        for (const r of racers) { r.racing = true; r.fin = false; r.s = null; r.time = null; r.best = null; r.item = null; }
        track = buildTrack(TRACKS[trackId]);
        racers.forEach((r, i) => { if (r.bot) initBot(r, i); });
        objects = track.objects.map((o, k) => ({ k, type: o.type, x: o.x, y: o.y, vx: 0, vy: 0, moved: false }));
        boxes = track.boxes.map((b, k) => ({ k, active: true, at: 0 }));
        traps = []; shots.clear();
        broadcast({ t: 'go', trackId, laps, delay, raceNo, slots: racers.map(r => ({ id: r.id, name: r.name, color: r.color, vehicle: r.vehicle, pilot: r.pilot })) });
        broadcast(lobbyMsg());
        console.log(`🚦 Course ${raceNo} : ${racers.length} pilote(s), ${laps} tour(s), circuit « ${TRACKS[trackId].name} »`);
        break;
      }
      case 's': { // état : [x, y, angle, progression, vx, vy, flags]
        if (!p.racing || !Array.isArray(m.d)) return;
        p.s = m.d.slice(0, 7).map(Number); p.st = Number(m.c) || Date.now();
        break;
      }
      case 'imp': { // impulsion sur un objet
        if (!p.racing) return;
        const o = objects[m.k | 0];
        if (!o) return;
        o.vx += +m.vx || 0; o.vy += +m.vy || 0; o.moved = true;
        const sp = Math.hypot(o.vx, o.vy);
        if (sp > 420) { o.vx *= 420 / sp; o.vy *= 420 / sp; }
        break;
      }
      case 'hit': { // coup de bélier reçu par la victime
        if (!p.racing) return;
        const v = players.get(m.id | 0);
        if (v && v.racing && v.bot && shielded(v)) { /* bouclier de l'IA : coup absorbé */ }
        else if (v && v.racing && v.bot) { v.b.px += (+m.vx || 0) * 0.8; v.b.py += (+m.vy || 0) * 0.8; v.b.spin += +m.spin || 0; v.b.v *= 0.8; }
        else if (v && v.racing) send(v.ws, { t: 'hit', from: p.id, vx: +m.vx || 0, vy: +m.vy || 0, spin: +m.spin || 0 });
        break;
      }
      case 'box': { // ramassage d'une caisse d'objet
        if (!p.racing || phase !== 'race') return;
        const b = boxes[m.k | 0];
        if (!b || !b.active || p.item) return;
        b.active = false; b.at = Date.now() + 10000;
        const [it, sup] = pickItem(p); p.item = it;
        broadcast({ t: 'boxT', k: b.k });
        send(ws, { t: 'item', it, sup });
        break;
      }
      case 'use': { // utilisation de l'objet en stock (le serveur sait lequel)
        if (!p.racing || !p.item) return;
        const it = p.item; p.item = null;
        if (it === 'banane') { const id = trapId++; const x = +m.x || 0, y = +m.y || 0; traps.push({ id, x, y, from: p.id, t0: Date.now() }); broadcast({ t: 'trap', id, x, y, from: p.id }); }
        else if (it === 'mangue') { const id = shotId++; shots.set(id, { t0: Date.now(), x: +m.x || 0, y: +m.y || 0, a: +m.a || 0, tgt: (players.get(m.target | 0) || {}).id || 0, from: p.id, idx: undefined }); const tg = players.get(m.target | 0); const tgt = (tg && tg.racing && !tg.fin) ? tg.id : 0; broadcast({ t: 'shot', id, from: p.id, x: +m.x || 0, y: +m.y || 0, a: +m.a || 0, tgt }); }
        else if (it === 'delestage') { const pr = p.s ? p.s[3] : 0; broadcast({ t: 'dark', from: p.id, prog: pr }); for (const o of players.values()) if (o.bot && o.racing && !o.fin && o.b && o.b.prog > pr && !shielded(o)) o.b.slowT = 2; }
        // nitro : effet local chez le joueur, rien à diffuser
        break;
      }
      case 'trapHit': { // la victime a roulé sur un piège
        if (!p.racing) return;
        const i = traps.findIndex(tr => tr.id === (m.id | 0));
        if (i < 0) return;
        traps.splice(i, 1);
        broadcast({ t: 'trapX', id: m.id | 0, victim: p.id });
        break;
      }
      case 'boom': { // la victime a été touchée par une fusée
        if (!p.racing) return;
        const id = m.id | 0;
        if (!shots.has(id)) return;
        shots.delete(id);
        broadcast({ t: 'shotX', id, victim: p.id });
        break;
      }
      case 'lap': {
        if (p.racing && typeof m.time === 'number' && (!p.best || m.time < p.best)) p.best = m.time;
        break;
      }
      case 'fin': {
        if (!p.racing || p.fin || phase !== 'race') return;
        finish(p);
        break;
      }
      case 'pg': break;   // réponse au battement de cœur
      case 'abort': {
        if (p.id === hostId && phase === 'race') endRace();
        break;
      }
    }
  });

  ws.on('close', () => {
    if (p.ws !== ws) return;                               // connexion déjà remplacée par une reprise
    const me = p, drop = () => {
      if (me.ws) return;                                   // revenu entre-temps
      players.delete(me.id);
      if (me.joined) console.log(`➖ ${me.name} est parti`);
      pickHost(); syncBots();
      broadcast({ t: 'left', id: me.id });
      broadcast(lobbyMsg());
    };
    me.ws = null;
    if (!me.joined) return drop();
    // coupure réseau : on garde sa place 45 s (voiture à l'arrêt) pour lui laisser le temps de revenir
    me.gone = true; if (me.s) { me.s[4] = 0; me.s[5] = 0; }
    me.goneT = setTimeout(drop, 45000);
    pickHost(); broadcast(lobbyMsg());
  });
});

// Battement de cœur : une connexion qui ne répond plus (Wi-Fi coupé, téléphone en veille) ne se ferme pas toujours
// d'elle-même. Sans réponse pendant ~10 s, on la coupe : le joueur passe « en attente de retour ».
setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.alive === false) { ws.terminate(); continue; }
    ws.alive = false; try { ws.ping(); } catch {} send(ws, { t: 'pg' });
  }
}, 5000);

function lanLabel(ws) { try { return ws._socket.remoteAddress.replace('::ffff:', ''); } catch { return '?'; } }

// Boucle serveur : objets (50 Hz), diffusion des positions (20 Hz), fin de course
let endSoon = 0, lastTick = Date.now(), lastCast = 0;
setInterval(() => {
  // pas de temps réel : sous Windows un minuteur de 20 ms tombe plutôt toutes les ~31 ms
  const tNow = Date.now(), dt = Math.min(0.06, (tNow - lastTick) / 1000); lastTick = tNow;
  if (phase !== 'race') return;
  for (const o of objects) {
    if (!o.moved) continue;
    o.x += o.vx * dt; o.y += o.vy * dt;
    const f = Math.max(0, 1 - 2.2 * dt);
    o.vx *= f; o.vy *= f;
    if (Math.abs(o.vx) < 1 && Math.abs(o.vy) < 1) { o.vx = o.vy = 0; }
  }
  const now = Date.now();
  for (const b of boxes) if (!b.active && now >= b.at) { b.active = true; broadcast({ t: 'boxU', k: b.k }); }
  for (const [id, sh] of shots) if (now - sh.t0 > 5000) shots.delete(id);
  {
    const rc = [...players.values()].filter(p => p.racing);
    let lead = null; for (const r of rc) if (!r.bot && r.s && !r.fin) lead = Math.max(lead ?? -1e9, r.s[3]);
    for (const r of rc) if (r.bot) stepBot(r, dt, now, rc, lead);
    stepShots(dt, rc);
  }
  if (now - lastCast < 55) return; lastCast = now; // ~17 Hz
  const racers = [...players.values()].filter(p => p.racing);
  if (!racers.some(r => !r.bot)) { for (const r of racers) { r.racing = false; r.fin = false; r.s = null; r.item = null; } phase = 'lobby'; objects = []; syncBots(); broadcast(lobbyMsg()); return; }
  const arr = [];
  // dernier élément : horodatage de l'état (horloge de son auteur) pour l'interpolation chez les autres joueurs
  for (const r of racers) if (r.s) arr.push([r.id, ...r.s.map(v => Math.round(v * 100) / 100), r.fin ? 1 : 0, r.bot ? now : (r.st || now)]);
  const ob = [];
  for (const o of objects) if (o.moved) { ob.push([o.k, Math.round(o.x), Math.round(o.y), Math.round(o.vx), Math.round(o.vy)]); if (!o.vx && !o.vy) o.moved = false; }
  broadcast({ t: 'st', ts: now, p: arr, o: ob });
  if (racers.filter(r => !r.bot).every(r => r.fin) && racers.some(r => r.fin) && !racers.every(r => r.fin) && !endSoon) endSoon = Date.now() + 6000;   // humains arrivés : on n'attend pas les IA
  if (racers.every(r => r.fin) || (endSoon && Date.now() > endSoon) || (firstFinish && Date.now() - firstFinish > 40000)) endRace();
}, 20);

server.listen(PORT, '0.0.0.0', () => {
  console.log('\n  🏎️   TURBO 237 — serveur lancé !\n');
  console.log(`  Sur ce PC :         http://localhost:${PORT}`);
  for (const ip of lanIPs()) console.log(`  Pour tes amis :     http://${ip}:${PORT}`);
  console.log('\n  Tout le monde doit être sur le même Wi-Fi. Laisse cette fenêtre ouverte.\n');
});
