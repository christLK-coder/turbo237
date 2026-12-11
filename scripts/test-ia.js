// Outil de dev : test des adversaires IA sans navigateur. Un faux joueur humain suit la ligne centrale à vitesse
// constante ; on vérifie que les IA restent sur la piste, bouclent leurs tours, finissent, et que l'écart reste serré.
// Usage : node scripts/test-ia.js [trackId=0] [vitesse humain=400] [niveau 0..2=1] [nb IA=5] [tours=2]
const { spawn } = require('child_process'); const path = require('path'); const WebSocket = require('ws');
const { TRACKS, buildTrack } = require('../public/tracks.js');
const trackId = +(process.argv[2] || 0), speed = +(process.argv[3] || 400), level = +(process.argv[4] || 1), nb = +(process.argv[5] || 5), laps = +(process.argv[6] || 2), PORT = 3150 + trackId;
const T = buildTrack(TRACKS[trackId]), N = T.N;
const srv = spawn(process.execPath, ['server.js', String(PORT)], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
setTimeout(() => {
  const ws = new WebSocket(`ws://localhost:${PORT}`); let myId = null, t0 = 0, timer = null, maxOff = 0, items = {}, gaps = [], fins = [], names = {}, done = false;
  const out = m => ws.send(JSON.stringify(m));
  const end = res => { if (done) return; done = true; clearInterval(timer);
    console.log(JSON.stringify({ circuit: TRACKS[trackId].name, niveau: level, vitesseHumain: speed, ecartMaxAuCentre: Math.round(maxOff), demiLargeurPlusMarge: T.w / 2 + 60,
      ecartMoyenTeteIA_points: Math.round(gaps.reduce((a, b) => a + b, 0) / (gaps.length || 1)), ecartMin: Math.round(Math.min(...gaps)), ecartMax: Math.round(Math.max(...gaps)), objets: items,
      arrivees: fins.map(f => `${f.place}. ${f.name} ${(f.time / 1000).toFixed(1)}s`), classement: res ? res.rank.map(r => r.place + '. ' + r.name + (r.time ? '' : ' (non arrivé)')) : 'pas de résultat' }, null, 1));
    ws.close(); srv.kill(); process.exit(0); };
  ws.on('open', () => out({ t: 'join', name: 'Humain', vehicle: 0, pilot: 0 }));
  ws.on('message', raw => { const m = JSON.parse(raw);
    if (m.t === 'hello' || m.t === 'you' || m.id && myId == null && m.t !== 'lobby') myId = m.id ?? myId;
    if (m.t === 'lobby') { if (myId == null) { const me = m.players.find(p => !p.bot); if (me) myId = me.id; }
      for (const p of m.players) names[p.id] = p.name;
      if (m.phase === 'lobby' && !t0 && !ws._cfg) { ws._cfg = 1; out({ t: 'cfg', bots: nb, level, laps, trackId }); setTimeout(() => out({ t: 'start' }), 400); } }
    if (m.t === 'go') { t0 = Date.now() + m.delay; console.log('départ :', m.slots.length, 'pilotes dont', m.slots.length - 1, 'IA');
      timer = setInterval(() => { const t = (Date.now() - t0) / 1000; if (t < 0) return; const dist = t * speed, i = Math.floor(dist / 10) - 4, lap = Math.floor((i + N) / N) - 1;
        const k = ((i % N) + N) % N, q = T.pts[k], d = T.dir[k]; out({ t: 's', d: [q[0] + d[1] * 40, q[1] - d[0] * 40, Math.atan2(d[1], d[0]), i, d[0] * speed, d[1] * speed, 0] });
        if (i >= laps * N && !ws._fin) { ws._fin = 1; out({ t: 'fin' }); } }, 50); }
    if (m.t === 'st') { let best = -1e9, mine = null; for (const s of m.p) { if (s[0] === myId) { mine = s[4]; continue; } best = Math.max(best, s[4]); const off = T.nearest(s[1], s[2]).d; if (off > maxOff) maxOff = off; }
      if (mine != null && best > -1e8 && Date.now() > t0 + 6000 && !ws._fin) gaps.push(best - mine); }
    if (m.t === 'boxT') items.caisses = (items.caisses || 0) + 1; if (m.t === 'trap') items.bananes = (items.bananes || 0) + 1; if (m.t === 'shot') items.mangues = (items.mangues || 0) + 1; if (m.t === 'dark') items.delestages = (items.delestages || 0) + 1;
    if (m.t === 'fin') fins.push(m);
    if (m.t === 'res') end(m);
  });
  setTimeout(() => end(null), 150000);
}, 900);
