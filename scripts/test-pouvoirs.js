// Outil de dev : tirage des pouvoirs selon la position + bouclier + délestage ciblé. Deux joueurs par WebSocket.
// Usage : node scripts/test-pouvoirs.js
const { spawn } = require('child_process'); const path = require('path'); const WebSocket = require('ws');
const PORT = 3161, srv = spawn(process.execPath, ['server.js', String(PORT)], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
const wait = ms => new Promise(r => setTimeout(r, ms));
const open = name => new Promise(res => { const ws = new WebSocket(`ws://localhost:${PORT}`), o = { ws, items: [], darks: [], boxes: new Set() }; ws.on('message', raw => { const m = JSON.parse(raw); if (m.t === 'welcome') { o.id = m.id; ws.send(JSON.stringify({ t: 'join', name, vehicle: 0, pilot: 0 })); res(o); } if (m.t === 'item') { o.items.push(m.it + (m.sup ? '+' : '')); o.got = true; } if (m.t === 'dark') o.darks.push(m); if (m.t === 'go') o.go = true; }); });
(async () => {
  await wait(900); const A = await open('Devant'), B = await open('Derriere'); await wait(300);
  A.ws.send(JSON.stringify({ t: 'cfg', laps: 3, track: 0, bots: 0 })); await wait(200); A.ws.send(JSON.stringify({ t: 'start' }));
  while (!A.go || !B.go) await wait(100); await wait(5500);
  const st = (o, prog) => o.ws.send(JSON.stringify({ t: 's', c: Date.now(), d: [0, 0, 0, prog, 0, 0, 0] }));
  const count = {}; let k = 0;
  for (let n = 0; n < 160; n++) {                     // chaque joueur ramasse une caisse puis utilise l'objet, en boucle
    st(A, 500); st(B, 100);
    for (const o of [A, B]) { o.got = false; for (let tries = 0; tries < 40 && !o.got; tries++) { o.ws.send(JSON.stringify({ t: 'box', k: k++ % 30 })); await wait(8); } o.ws.send(JSON.stringify({ t: 'use', x: 0, y: 0, a: 0 })); }
    await wait(5);
  }
  const tally = o => o.items.reduce((c, it) => (c[it] = (c[it] || 0) + 1, c), {});
  console.log(JSON.stringify({ enTete: tally(A), enQueue: tally(B), delestagesAvecPosition: A.darks.filter(d => typeof d.prog === 'number').length + '/' + A.darks.length, lanceursDelestage: [...new Set(A.darks.map(d => d.from === A.id ? 'tete' : 'queue'))] }, null, 1));
  A.ws.close(); B.ws.close(); srv.kill(); process.exit(0);
})();
