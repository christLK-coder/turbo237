// Outil de dev : une coupure réseau ne doit ni créer de doublon ni faire perdre sa place (reprise sous 15 s).
// Usage : node scripts/test-reconnexion.js
const { spawn } = require('child_process'); const path = require('path'); const WebSocket = require('ws');
const PORT = 3160, srv = spawn(process.execPath, ['server.js', String(PORT)], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
const wait = ms => new Promise(r => setTimeout(r, ms));
const open = (name, onMsg) => new Promise(res => { const ws = new WebSocket(`ws://localhost:${PORT}`); ws.on('message', raw => { const m = JSON.parse(raw); if (m.t === 'welcome') res({ ws, id: m.id, token: m.token }); onMsg && onMsg(m); }); });
(async () => {
  await wait(900); const out = {}; let lobbyB = null, leftSeen = [];
  const B = await open('B', m => { if (m.t === 'lobby') lobbyB = m; if (m.t === 'left') leftSeen.push(m.id); });
  B.ws.send(JSON.stringify({ t: 'join', name: 'Bob', vehicle: 0, pilot: 1 }));
  const A = await open('A'); A.ws.send(JSON.stringify({ t: 'join', name: 'Alice', vehicle: 2, pilot: 3 })); await wait(400);
  out.avant = lobbyB.players.map(p => p.id + ':' + p.name);
  A.ws.terminate(); await wait(1500);
  out.pendantCoupure = lobbyB.players.map(p => p.id + ':' + p.name); out.departAnnonce = leftSeen.slice();
  let resumed = null; const A2 = await open('A2', m => { if (m.t === 'resumed' || m.t === 'resumeFail') resumed = m; });
  A2.ws.send(JSON.stringify({ t: 'resume', id: A.id, token: A.token })); await wait(500);
  out.reprise = resumed; out.apresReprise = lobbyB.players.map(p => p.id + ':' + p.name + ' pilote ' + p.pilot + ' véhicule ' + p.vehicle);
  let bad = null; const X = await open('X', m => { if (m.t === 'resumed' || m.t === 'resumeFail') bad = m.t; });
  X.ws.send(JSON.stringify({ t: 'resume', id: B.id, token: 'faux' })); await wait(300); out.repriseAvecMauvaisJeton = bad; X.ws.terminate();
  A2.ws.terminate(); await wait(16500);
  out.apres16sSansRetour = lobbyB.players.map(p => p.id + ':' + p.name); out.departAnnonceFinal = leftSeen;
  console.log(JSON.stringify(out, null, 1)); B.ws.close(); srv.kill(); process.exit(0);
})();
