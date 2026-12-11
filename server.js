// TURBO 237 — serveur de course en réseau local
// Lancement : node server.js   (port par défaut 3000, ou : node server.js 4000)
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { WebSocketServer } = require('ws');
const { TRACKS, buildTrack } = require('./public/tracks.js');

const PORT = parseInt(process.argv[2] || process.env.PORT || '3000', 10);
const PUB = path.join(__dirname, 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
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
  fs.readFile(f, (e, d) => {
    if (e) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(d);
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
const ITEMS = ['banane', 'mangue', 'delestage', 'nitro'];

const send = (ws, m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); };
function broadcast(m) {
  const s = JSON.stringify(m);
  for (const p of players.values()) if (p.joined && p.ws.readyState === 1) p.ws.send(s);
}
function joined() { return [...players.values()].filter(p => p.joined); }
function lobbyMsg() {
  return {
    t: 'lobby', phase, hostId, laps, trackId, raceNo,
    players: joined().map(p => ({ id: p.id, name: p.name, color: p.color, vehicle: p.vehicle, pilot: p.pilot, racing: p.racing, points: p.points, wins: p.wins }))
  };
}
function pickHost() {
  if (hostId && players.has(hostId) && players.get(hostId).joined) return;
  const first = joined()[0];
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
  objects = []; boxes = []; traps = []; shots.clear();
  broadcast(lobbyMsg());
  console.log('🏁 Course terminée :', rank.map(r => `${r.place}. ${r.name}`).join('  '));
}

wss.on('connection', ws => {
  const p = { id: nextId++, ws, name: 'Pilote', color: COLORS[0], vehicle: 0, pilot: 0, joined: false, racing: false, fin: false, s: null, points: 0, wins: 0, item: null };
  players.set(p.id, p);
  send(ws, { t: 'welcome', id: p.id, colors: COLORS });

  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    switch (m.t) {
      case 'join': {
        if (p.joined) return;
        if (joined().length >= MAX_PLAYERS) return send(ws, { t: 'full' });
        p.name = String(m.name || 'Pilote').trim().slice(0, 14) || 'Pilote';
        p.vehicle = Number.isInteger(m.vehicle) ? Math.max(0, Math.min(NB_VEHICLES - 1, m.vehicle)) : 0;
        p.pilot = pilotOf(m.pilot);
        const used = new Set(joined().map(x => x.color));
        p.color = (COLORS.includes(m.color) && !used.has(m.color)) ? m.color : (COLORS.find(c => !used.has(c)) || COLORS[p.id % COLORS.length]);
        p.joined = true;
        pickHost();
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
        broadcast(lobbyMsg());
        break;
      }
      case 'start': {
        if (p.id !== hostId || phase !== 'lobby') return;
        const racers = joined();
        if (!racers.length) return;
        phase = 'race'; finishCount = 0; firstFinish = 0; raceNo++;
        const delay = 4000;
        raceStart = Date.now() + delay;
        for (const r of racers) { r.racing = true; r.fin = false; r.s = null; r.time = null; r.best = null; r.item = null; }
        const track = buildTrack(TRACKS[trackId]);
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
        p.s = m.d.slice(0, 7).map(Number);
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
        if (v && v.racing) send(v.ws, { t: 'hit', from: p.id, vx: +m.vx || 0, vy: +m.vy || 0, spin: +m.spin || 0 });
        break;
      }
      case 'box': { // ramassage d'une caisse d'objet
        if (!p.racing || phase !== 'race') return;
        const b = boxes[m.k | 0];
        if (!b || !b.active || p.item) return;
        b.active = false; b.at = Date.now() + 10000;
        p.item = ITEMS[Math.floor(Math.random() * ITEMS.length)];
        broadcast({ t: 'boxT', k: b.k });
        send(ws, { t: 'item', it: p.item });
        break;
      }
      case 'use': { // utilisation de l'objet en stock (le serveur sait lequel)
        if (!p.racing || !p.item) return;
        const it = p.item; p.item = null;
        if (it === 'banane') { const id = trapId++; const x = +m.x || 0, y = +m.y || 0; traps.push({ id, x, y }); broadcast({ t: 'trap', id, x, y, from: p.id }); }
        else if (it === 'mangue') { const id = shotId++; shots.set(id, Date.now()); const tg = players.get(m.target | 0); const tgt = (tg && tg.racing && !tg.fin) ? tg.id : 0; broadcast({ t: 'shot', id, from: p.id, x: +m.x || 0, y: +m.y || 0, a: +m.a || 0, tgt }); }
        else if (it === 'delestage') broadcast({ t: 'dark', from: p.id });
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
        p.fin = true; p.time = Date.now() - raceStart; finishCount++;
        if (!firstFinish) firstFinish = Date.now();
        broadcast({ t: 'fin', id: p.id, name: p.name, time: p.time, place: finishCount });
        console.log(`   ${finishCount}. ${p.name}  ${(p.time / 1000).toFixed(2)} s`);
        break;
      }
      case 'abort': {
        if (p.id === hostId && phase === 'race') endRace();
        break;
      }
    }
  });

  ws.on('close', () => {
    players.delete(p.id);
    if (p.joined) console.log(`➖ ${p.name} est parti`);
    pickHost();
    broadcast({ t: 'left', id: p.id });
    broadcast(lobbyMsg());
  });
});

function lanLabel(ws) { try { return ws._socket.remoteAddress.replace('::ffff:', ''); } catch { return '?'; } }

// Boucle serveur : objets (50 Hz), diffusion des positions (20 Hz), fin de course
let tick = 0;
setInterval(() => {
  if (phase !== 'race') return;
  const dt = 0.02;
  for (const o of objects) {
    if (!o.moved) continue;
    o.x += o.vx * dt; o.y += o.vy * dt;
    const f = Math.max(0, 1 - 2.2 * dt);
    o.vx *= f; o.vy *= f;
    if (Math.abs(o.vx) < 1 && Math.abs(o.vy) < 1) { o.vx = o.vy = 0; }
  }
  const now = Date.now();
  for (const b of boxes) if (!b.active && now >= b.at) { b.active = true; broadcast({ t: 'boxU', k: b.k }); }
  for (const [id, t0] of shots) if (now - t0 > 5000) shots.delete(id);
  if (++tick % 3 !== 0) return; // ~17 Hz
  const racers = [...players.values()].filter(p => p.racing);
  if (!racers.length) { phase = 'lobby'; objects = []; broadcast(lobbyMsg()); return; }
  const arr = [];
  for (const r of racers) if (r.s) arr.push([r.id, ...r.s.map(v => Math.round(v * 100) / 100), r.fin ? 1 : 0]);
  const ob = [];
  for (const o of objects) if (o.moved) { ob.push([o.k, Math.round(o.x), Math.round(o.y), Math.round(o.vx), Math.round(o.vy)]); if (!o.vx && !o.vy) o.moved = false; }
  broadcast({ t: 'st', p: arr, o: ob });
  if (racers.every(r => r.fin) || (firstFinish && Date.now() - firstFinish > 40000)) endRace();
}, 20);

server.listen(PORT, '0.0.0.0', () => {
  console.log('\n  🏎️   TURBO 237 — serveur lancé !\n');
  console.log(`  Sur ce PC :         http://localhost:${PORT}`);
  for (const ip of lanIPs()) console.log(`  Pour tes amis :     http://${ip}:${PORT}`);
  console.log('\n  Tout le monde doit être sur le même Wi-Fi. Laisse cette fenêtre ouverte.\n');
});
