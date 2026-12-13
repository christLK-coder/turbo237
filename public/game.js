// TURBO 237 — client : physique 2D, rendu 3D low-poly, réseau
import * as THREE from './vendor/three.module.js';
import { VEHICLES, buildVehicle, onVehiclesReady } from './vehicles.js';
import { PILOTS, pilotFace, onPilotsReady } from './pilots.js';
import { makeMusic } from './music.js';
import { drawQR } from './qr.js';
import './tracks.js';
import { detectQuality, Kit } from './gfx/kit.js';
import { buildEnvironment, STAND_OFF, STAND_SPOTS, GATE_SCALE } from './gfx/environment.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';

const Q = detectQuality();   // qualité graphique adaptée à l'appareil (forçable : ?q=low|medium|high)

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const angLerp = (a, b, t) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * t; };
const fmt = ms => { const s = Math.floor(ms / 1000), d = Math.floor((ms % 1000) / 100); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}.${d}`; };
const ordinal = n => n === 1 ? '1<sup>er</sup>' : `${n}<sup>e</sup>`;
const isTouch = matchMedia('(pointer: coarse)').matches;
if (isTouch) {   // téléphone : mise en page tactile, et le bouton OBJET affiche directement l'objet en stock
  document.body.classList.add('touch');
  $('tItem').replaceChildren($('itemIco'), $('itemLbl')); $('tItem').classList.add('empty'); $('tTarget').classList.add('off');
}
// l'écran ne doit ni se mettre en veille ni basculer en portrait pendant qu'on joue (quand le téléphone le permet)
let wake = null;
const keepAwake = () => { try { if (navigator.wakeLock && !wake) navigator.wakeLock.request('screen').then(w => { wake = w; w.addEventListener('release', () => { wake = null; }); }).catch(() => {}); } catch {} };
document.addEventListener('visibilitychange', () => { if (!document.hidden && isTouch && phase !== 'join') keepAwake(); });
const goLandscape = () => {
  const lock = () => { try { const p = screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'); if (p) p.catch(() => {}); } catch {} };
  const el = document.documentElement;
  if (el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen().then(lock).catch(() => {}); else lock();
};

// retire les couleurs du drapeau (vert/rouge) des modèles Blender → identité noir + jaune TURBO 237
const NO_FLAG = { G237_Green: 0x131315, G237_Red: 0x131315, GS_CM_Green: 0x131315, GS_CM_Red: 0x131315 };
function recolorNoFlag(root) {
  root.traverse(o => {
    if (!o.isMesh) return;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of ms) if (m && NO_FLAG[m.name] !== undefined) m.color.setHex(NO_FLAG[m.name]);
  });
}

// ---------- Constantes physiques ----------
const BASE_VMAX = 430, BASE_ACCEL = 300, BASE_TURN = 2.5;
const GRAVITY = 230;        // gravité des sauts (unités/s²)
const FENCE = 60;           // distance au-delà du bord où l'on est repoussé (réduite de 100 à 60 : décor plus proche de la piste)
const OBJ = { b: { r: 9, m: 0.28, h: 14 }, c: { r: 6, m: 0.10, h: 12 } };

// ---------- État global ----------
let ws, myId = null, COLORS = [], lobby = null, phase = 'join';
let myVehicle = +(localStorage.getItem('t237_vehicle') || 0);
let myPilot = +(localStorage.getItem('t237_pilot') || 0) % 8 || 0;
let audio = null;

// ================= RÉGLAGES JOUEUR =================
// volume (0..1) et mode « confort visuel » (caméra stable, sans effets de vitesse) — mémorisés sur l'appareil
const SET = { vol: 0.5, music: 0.5, muted: false, comfort: true, tilt: false };
try { Object.assign(SET, JSON.parse(localStorage.getItem('t237_set') || '{}')); } catch {}
const saveSet = () => { try { localStorage.setItem('t237_set', JSON.stringify(SET)); } catch {} };
const applyVolume = () => { if (audio) { audio.volume(SET.muted ? 0 : SET.vol); audio.music.volume(SET.music * 2.4); } const b = $('muteBtn'); if (b) b.textContent = SET.muted || SET.vol === 0 ? '🔇' : '🔊'; };



// ================= APERÇU DU VÉHICULE (écran d'accueil) =================
const preview = (() => {
  const cv = $('preview');
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  const sc = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(35, 2, 1, 500);
  cam.position.set(60, 32, 60); cam.lookAt(0, 8, 0);
  sc.add(new THREE.HemisphereLight(0xffffff, 0x334466, 1.1));
  const dl = new THREE.DirectionalLight(0xffffff, 1.4); dl.position.set(40, 80, 30); sc.add(dl);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(30, 30, 2, 32), new THREE.MeshLambertMaterial({ color: 0x1b2a55 }));
  disc.position.y = -1; sc.add(disc);
  let mesh = null, color = '#e63946';
  function set(type, col) {
    color = col || color;
    if (mesh) sc.remove(mesh);
    const ry = mesh ? mesh.rotation.y : 0;
    mesh = buildVehicle(type, color, myPilot); mesh.rotation.y = ry; sc.add(mesh);
  }
  function frame() {
    if (cv.offsetParent === null) return;
    const w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== w * r.getPixelRatio()) { r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    if (mesh) mesh.rotation.y += 0.012;
    r.render(sc, cam);
  }
  return { set, frame };
})();

function showVehicle() {
  const v = VEHICLES[myVehicle];
  $('vName').textContent = v.name; $('vDesc').textContent = v.desc;
  const stats = [['Vitesse', v.vmax, 0.9, 1.16], ['Accélération', v.accel, 0.7, 1.35], ['Maniabilité', v.turn, 0.7, 1.35], ['Poids', v.mass, 0.45, 2.3], ['Tout-terrain', 1.6 - v.grass, 0, 1.3]];
  $('vStats').innerHTML = stats.map(([n, val, lo, hi]) => `<div class="stat"><span>${n}</span><div class="bar"><i style="width:${Math.round(15 + 85 * (val - lo) / (hi - lo))}%"></i></div></div>`).join('');
  preview.set(myVehicle);
  localStorage.setItem('t237_vehicle', myVehicle);
}
$('vPrev').onclick = () => { myVehicle = (myVehicle + VEHICLES.length - 1) % VEHICLES.length; showVehicle(); };
$('vNext').onclick = () => { myVehicle = (myVehicle + 1) % VEHICLES.length; showVehicle(); };
$('name').value = localStorage.getItem('t237_name') || '';
showVehicle();

// ---------- choix du pilote ----------
function showPilot(tell) {
  const p = PILOTS[myPilot];
  $('pFace').innerHTML = pilotFace(myPilot, 84); $('pName').textContent = p.name; $('pDesc').textContent = p.desc;
  localStorage.setItem('t237_pilot', myPilot);
  if ($('selPilot').options.length) $('selPilot').value = myPilot;
  preview.set(myVehicle);                                   // benskin / buggy : la tête change dans l'aperçu
  if (tell && phase === 'lobby') send({ t: 'pilot', pilot: myPilot });
}
$('pPrev').onclick = () => { myPilot = (myPilot + PILOTS.length - 1) % PILOTS.length; showPilot(true); };
$('pNext').onclick = () => { myPilot = (myPilot + 1) % PILOTS.length; showPilot(true); };
PILOTS.forEach((p, i) => $('selPilot').add(new Option(p.name, i)));
$('selPilot').onchange = () => { myPilot = +$('selPilot').value; showPilot(true); };
showPilot();
onPilotsReady(() => { showPilot(); if (phase === 'lobby') renderLobby(); });
onVehiclesReady(() => { if (phase === 'join' || phase === 'lobby') showVehicle(); });   // remplace l'aperçu par le modèle détaillé une fois chargé

fetch('/info').then(r => r.json()).then(i => {
  // ouvert par un lien public (serveur hébergé en ligne ou tunnel) : l'adresse à donner est ce lien, pas une adresse locale
  const pub = !/^(localhost|127\.|\[?::1)/.test(location.hostname) && !/^\d+\.\d+\.\d+\.\d+$/.test(location.hostname);
  const urls = pub ? [location.origin] : i.ips.map(ip => `http://${ip}:${i.port}`);
  $('srv').innerHTML = urls.length ? `Tes amis se connectent à : <span class="url">${urls.join('</span> ou <span class="url">')}</span>` : '';
  $('lobbyUrl').outerHTML = '<span id="lobbyUrl">' + ((urls.length ? urls : [location.host]).map(u => '<span class="url">' + u + '</span>').join(' ')) + '</span>';
  // QR code : l'adresse à scanner depuis un téléphone. Si la page est ouverte par un lien public (tunnel), c'est ce lien ;
  // sinon l'adresse du réseau local (clic sur le QR = adresse suivante quand le PC a plusieurs cartes réseau).
  const local = /^(localhost|127\.|\[?::1)/.test(location.hostname), isIp = /^\d+\.\d+\.\d+\.\d+$/.test(location.hostname);
  const list = !local && !isIp ? [location.origin] : [...urls].sort((a, b) => (/\.1:/.test(a) ? 1 : 0) - (/\.1:/.test(b) ? 1 : 0));
  if (!local && isIp) { const k = list.indexOf(location.origin); if (k > 0) list.unshift(list.splice(k, 1)[0]); }
  let qi = 0;
  const showQR = () => { const u = list[qi % list.length]; for (const id of ['qr', 'qr2']) { const ok = u && drawQR($(id), u, 4); $(id).parentNode.style.display = ok ? '' : 'none'; $(id).title = u || ''; } for (const id of ['qrUrl', 'qrUrl2']) $(id).textContent = u || ''; };
  for (const id of ['qr', 'qr2']) $(id).onclick = () => { qi++; showQR(); };
  showQR();
}).catch(() => {});

// ================= RÉSEAU =================
function connect() {
  const s = ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
  lastMsg = Date.now(); fresh = true;
  s.onmessage = e => { if (s !== ws) return; lastMsg = Date.now(); fresh = false; handle(JSON.parse(e.data)); };
  s.onclose = () => { if (s === ws) netLost(); };
  s.onerror = () => {};
}
// Connexion perdue (fermée, ou muette depuis trop longtemps) : on réessaie tout seul. Une fois dans le salon ou en
// course, on reprend sa place (points, voiture, course en cours) ; le serveur la garde 45 s.
function netLost() {
  const old = ws; ws = null;
  if (old) { old.onclose = old.onmessage = null; try { old.close(); } catch {} }
  if (!lostAt) { lostAt = Date.now(); tries = 0; }
  if (phase === 'join') $('joinErr').textContent = 'Serveur injoignable — nouvelle tentative…';
  else {
    if (Date.now() - lostAt > 40000) return location.reload();
    $('netLost').style.display = 'block';
  }
  clearTimeout(retryT); retryT = setTimeout(connect, Math.min(2500, 500 + 350 * tries++));
}
let lostAt = 0, myToken = null, lastMsg = 0, retryT = 0, tries = 0, curRace = 0, fresh = true;
// le serveur envoie un signe de vie toutes les 5 s : plus rien depuis 11 s → la connexion est morte, on la relance
// (4 s seulement pour une tentative qui n'a encore rien reçu : on ne reste pas bloqué sur un essai sans réponse)
setInterval(() => { if (ws && Date.now() - lastMsg > (fresh ? 4000 : 11000)) netLost(); }, 1000);
function backToLobby() {
  phase = 'lobby'; $('hud').classList.add('hidden'); $('touch').classList.add('hidden');
  if (race) race.end(); if (audio) audio.music.play('menu');
  show('s-lobby'); renderLobby();
}
const send = m => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };

function handle(m) {
  switch (m.t) {
    case 'welcome':
      if (lostAt && myToken && phase !== 'join') { send({ t: 'resume', id: myId, token: myToken, race: phase === 'race' ? curRace : 0 }); break; }
      if (lostAt) { lostAt = 0; $('joinErr').textContent = ''; $('joinBtn').disabled = false; }
      myId = m.id; myToken = m.token; COLORS = m.colors; break;
    case 'pg': send({ t: 'pg' }); break;
    case 'resumed': lostAt = 0; $('netLost').style.display = 'none'; if (phase === 'race' && !m.same) backToLobby(); break;
    case 'resumeFail': location.reload(); break;
    case 'full': $('joinErr').textContent = 'La partie est pleine (8 pilotes max).'; $('joinBtn').disabled = false; break;
    case 'lobby': lobby = m; if (phase === 'join' && m.players.some(p => p.id === myId)) { phase = 'lobby'; show('s-lobby'); } renderLobby(); break;
    case 'go': startRace(m); break;
    case 'st': if (race) race.onState(m); break;
    case 'hit': if (race) race.onHit(m); break;
    case 'item': if (race) race.onItem(m); break;
    case 'boxT': if (race) race.onBox(m.k, false); break;
    case 'boxU': if (race) race.onBox(m.k, true); break;
    case 'trap': if (race) race.onTrap(m); break;
    case 'trapX': if (race) race.onTrapX(m); break;
    case 'shot': if (race) race.onShot(m); break;
    case 'shotX': if (race) race.onShotX(m); break;
    case 'dark': if (race) race.onDark(m); break;
    case 'fin': if (race) race.onFinish(m); break;
    case 'left': if (race) race.removeCar(m.id); break;
    case 'res': showResults(m); break;
  }
}

function show(id) {
  for (const s of ['s-join', 's-lobby', 's-res']) $(s).classList.toggle('hidden', s !== id);
}

$('joinBtn').onclick = () => {
  const name = $('name').value.trim() || 'Pilote';
  localStorage.setItem('t237_name', name);
  if (!audio) audio = makeAudio();
  if (audio && !audio.music.song) audio.music.play('menu');
  $('joinBtn').disabled = true;
  if (isTouch) { goLandscape(); keepAwake(); if (SET.tilt) setTilt(true); }
  send({ t: 'join', name, vehicle: myVehicle, pilot: myPilot });
};
$('name').addEventListener('keydown', e => { if (e.key === 'Enter') $('joinBtn').click(); });

// ================= SALON =================
for (let i = 0; i < window.TRACKS.length; i++) $('selTrack').add(new Option(window.TRACKS[i].name, i));
for (let i = 1; i <= 10; i++) $('selLaps').add(new Option(i, i));
VEHICLES.forEach((v, i) => $('selVehicle').add(new Option(v.name, i)));
$('selTrack').onchange = () => send({ t: 'cfg', trackId: +$('selTrack').value });
$('selLaps').onchange = () => send({ t: 'cfg', laps: +$('selLaps').value });
for (let i = 0; i <= 7; i++) $('selBots').add(new Option(i ? i : 'Aucun', i));
$('selBots').onchange = () => send({ t: 'cfg', bots: +$('selBots').value });
$('selLevel').onchange = () => send({ t: 'cfg', level: +$('selLevel').value });
$('selVehicle').onchange = () => { myVehicle = +$('selVehicle').value; localStorage.setItem('t237_vehicle', myVehicle); send({ t: 'vehicle', vehicle: myVehicle }); };
$('startBtn').onclick = () => send({ t: 'start' });
$('vol').value = Math.round(SET.vol * 100);
$('vol').oninput = () => { SET.vol = +$('vol').value / 100; SET.muted = false; saveSet(); applyVolume(); };
$('comfort').checked = SET.comfort;
$('comfort').onchange = () => { SET.comfort = $('comfort').checked; saveSet(); };
$('muteBtn').onclick = () => { SET.muted = !SET.muted; saveSet(); applyVolume(); };
addEventListener('keydown', e => { if (e.code === 'KeyM' && document.activeElement.tagName !== 'INPUT') $('muteBtn').click(); });
applyVolume();
$('resBtn').onclick = () => { show('s-lobby'); };
$('mus').value = Math.round(SET.music * 100);
$('mus').oninput = () => { SET.music = +$('mus').value / 100; saveSet(); applyVolume(); };
addEventListener('pointerdown', () => { if (!audio) audio = makeAudio(); if (audio) { audio.resume(); if (phase !== 'race' && !audio.music.song) audio.music.play('menu'); } }, { once: true });

function renderLobby() {
  if (!lobby) return;
  const host = lobby.hostId === myId;
  $('plist').innerHTML = lobby.players.map(p =>
    `<li><span class="pring" style="border-color:${p.color}">${pilotFace(p.pilot | 0, 34)}</span><b>${esc(p.name)}</b><span class="hint">${PILOTS[p.pilot | 0].name} · ${VEHICLES[p.vehicle].name}</span>${p.bot ? '<span class="tag" style="background:#9aa3b8">IA</span>' : ''}${p.id === lobby.hostId ? '<span class="tag">HÔTE</span>' : ''}${p.id === myId ? '<span class="tag" style="background:#fff">TOI</span>' : ''}<span class="pts">${lobby.raceNo ? p.points + ' pts' : ''}</span></li>`).join('');
  $('selTrack').value = lobby.trackId; $('selLaps').value = lobby.laps;
  $('selTrack').disabled = !host; $('selLaps').disabled = !host;
  $('selBots').value = lobby.bots | 0; $('selLevel').value = lobby.level ?? 1; $('selBots').disabled = !host; $('selLevel').disabled = !host;
  $('selVehicle').value = myVehicle;
  $('hostArea').classList.toggle('hidden', !host);
  $('waitArea').classList.toggle('hidden', host);
  if (lobby.raceNo) {
    const sorted = [...lobby.players].sort((a, b) => b.points - a.points);
    $('standings').innerHTML = `<h2>Championnat · ${lobby.raceNo} course${lobby.raceNo > 1 ? 's' : ''}</h2>` +
      sorted.map((p, i) => `<div class="row" style="gap:8px"><b style="width:22px">${i + 1}.</b><span class="pring" style="border-color:${p.color}">${pilotFace(p.pilot | 0, 26)}</span>${esc(p.name)}<span class="pts">${p.points} pts · ${p.wins} 🏆</span></div>`).join('');
  } else $('standings').innerHTML = '';
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ================= AUDIO =================
const ENGINES = {
  taxi: { f: 1, lp: 1, g: 1 }, benskin: { f: 1.65, lp: 1.5, g: 0.85 }, bus: { f: 0.72, lp: 0.85, g: 1.1 }, v8: { f: 0.84, lp: 0.95, g: 1.05 },
  buggy: { f: 1.35, lp: 1.3, g: 0.9 }, gt: { f: 1.18, lp: 1.35, g: 1 }, pickup: { f: 0.9, lp: 0.95, g: 1.05 }, monster: { f: 0.64, lp: 0.8, g: 1.15 },
};
function makeAudio() {
  let ctx; try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  const master = ctx.createGain(); master.gain.value = SET.muted ? 0 : SET.vol * 0.6; master.connect(ctx.destination);
  const music = makeMusic(ctx, master); music.volume(SET.music * 2.4);
  let EN = ENGINES.taxi;
  // moteur : ronronnement grave et rond (référence Beach Buggy). Uniquement des ondes douces
  // (triangle + sinus), filtre passe-bas fermé, niveau bas : il accompagne, il ne couvre rien.
  const osc = ctx.createOscillator(); osc.type = 'triangle'; osc.frequency.value = 55;
  const osc2 = ctx.createOscillator(); osc2.type = 'sine'; osc2.frequency.value = 27;       // sous-grave
  const osc3 = ctx.createOscillator(); osc3.type = 'sine'; osc3.frequency.value = 110;
  const g3 = ctx.createGain(); g3.gain.value = 0.25;                                        // harmonique discrète
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220; lp.Q.value = 0.3;
  const eg = ctx.createGain(); eg.gain.value = 0;
  osc.connect(lp); osc2.connect(lp); osc3.connect(g3); g3.connect(lp); lp.connect(eg); eg.connect(master);
  osc.start(); osc2.start(); osc3.start();
  // bruit blanc partagé + boucles filtrées (drift, vent, frottement barrière)
  const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const loopNoise = (type, freq, q) => {
    const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; if (q) f.Q.value = q;
    const g = ctx.createGain(); g.gain.value = 0;
    s.connect(f); f.connect(g); g.connect(master); s.start();
    return { f, g };
  };
  const drift = loopNoise('bandpass', 900, 0.7);
  const wind = loopNoise('bandpass', 520, 0.4);          // souffle grave (un sifflement aigu fatigue vite)
  const scr = loopNoise('bandpass', 1700, 1.2);
  const crowd = loopNoise('bandpass', 1000, 0.35);       // rumeur de la foule près des tribunes
  const burst = (freq, dur, vol, type = 'bandpass') => {
    const s = ctx.createBufferSource(); s.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(); s.stop(ctx.currentTime + dur);
  };
  const beep = (freq, dur, vol = 0.3) => {
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = freq;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g); g.connect(master); o.start(); o.stop(ctx.currentTime + dur);
  };
  const thud = (vol, f0 = 130) => {  // impact sourd : sinus qui chute dans les graves
    const t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(38, t + 0.18);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(g); g.connect(master); o.start(); o.stop(t + 0.25);
  };
  return {
    resume: () => ctx.resume(),
    music,
    setEngine(id) { EN = ENGINES[id] || ENGINES.taxi; },
    crowd(v) { crowd.g.gain.setTargetAtTime(v * (0.8 + 0.2 * Math.sin(ctx.currentTime * 2.3)), ctx.currentTime, 0.4); },
    cheer() {                                              // acclamation : la rumeur enfle puis retombe
      const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = buf;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.5; f.frequency.setValueAtTime(800, t); f.frequency.linearRampToValueAtTime(1500, t + 0.5);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.11, t + 0.35); g.gain.exponentialRampToValueAtTime(0.001, t + 1.9);
      s.loop = true; s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + 2);
    },
    whoosh() { const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = buf; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(350, t); f.frequency.exponentialRampToValueAtTime(1100, t + 0.35);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.09, t + 0.12); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + 0.55); },
    volume(v) { master.gain.setTargetAtTime(v * 0.6, ctx.currentTime, 0.05); },
    engine(speed, turbo, on) {
      const t = ctx.currentTime, sp = Math.abs(speed);
      // le régime monte puis retombe doucement à chaque rapport
      const norm = clamp(sp / 520, 0, 1.3);
      const g = Math.min(3, Math.floor(norm * 4)), within = clamp(norm * 4 - g, 0, 1);
      const f = (44 + g * 7 + within * 30 + (turbo ? 14 : 0)) * EN.f;   // plage étroite : pas de montée stridente
      osc.frequency.setTargetAtTime(f, t, 0.12); osc2.frequency.setTargetAtTime(f / 2, t, 0.12); osc3.frequency.setTargetAtTime(f * 2, t, 0.12);
      lp.frequency.setTargetAtTime((200 + sp * 0.55 + (turbo ? 120 : 0)) * EN.lp, t, 0.15);
      eg.gain.setTargetAtTime(on ? (0.07 + sp / 9000) * EN.g : 0, t, 0.15);
      wind.g.gain.setTargetAtTime(Math.pow(clamp(sp / 640, 0, 1), 2) * 0.05, t, 0.3);
    },
    slide(v, sp = 300) { drift.g.gain.setTargetAtTime(v, ctx.currentTime, 0.05); drift.f.frequency.setTargetAtTime(600 + sp, ctx.currentTime, 0.1); },
    scrape(v) { scr.g.gain.setTargetAtTime(v, ctx.currentTime, 0.04); },
    crash(v) { const k = clamp(v, 0.1, 1); thud(k * 0.7); burst(300, 0.3, k * 0.45, 'lowpass'); if (k > 0.45) burst(2600, 0.15, k * 0.25, 'highpass'); },
    clink() { burst(2500, 0.12, 0.25, 'highpass'); },
    turbo() {
      const t = ctx.currentTime;
      const s = ctx.createBufferSource(); s.buffer = buf;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.6; f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(3800, t + 0.7);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
      s.connect(f); f.connect(g); g.connect(master); s.start(); s.stop(t + 0.9);
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(420, t + 0.5);
      const og = ctx.createGain(); og.gain.setValueAtTime(0.1, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      o.connect(og); og.connect(master); o.start(); o.stop(t + 0.6);
    },
    ram() { thud(0.8, 90); burst(180, 0.35, 0.55, 'lowpass'); },
    pick() { beep(660, 0.09, 0.16); setTimeout(() => beep(880, 0.09, 0.16), 80); setTimeout(() => beep(1175, 0.14, 0.18), 160); },
    throwIt() { burst(900, 0.22, 0.25, 'bandpass'); },
    boom() { thud(0.85, 70); burst(240, 0.4, 0.45, 'lowpass'); },
    slip() { burst(520, 0.3, 0.25); beep(320, 0.25, 0.1); },
    dark() {
      const t = ctx.currentTime;
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.8);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
      o.connect(g); g.connect(master); o.start(); o.stop(t + 0.9);
    },
    beep,
    stop() { eg.gain.setTargetAtTime(0, ctx.currentTime, 0.1); for (const l of [drift, wind, scr, crowd]) l.g.gain.setTargetAtTime(0, ctx.currentTime, 0.1); }
  };
}

// ================= ENTRÉES =================
const input = { steer: 0, left: false, right: false, brake: false, drift: false, turbo: false, ram: false, item: false, cycleTarget: false };
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowDown: 'brake', KeyS: 'brake', Space: 'ram', ShiftLeft: 'turbo', ShiftRight: 'turbo', KeyX: 'turbo', ControlLeft: 'drift', ControlRight: 'drift', KeyC: 'drift', ArrowUp: 'item', KeyW: 'item', KeyT: 'cycleTarget' };
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (e.code in KEYS) { e.preventDefault(); if (KEYS[e.code]) input[KEYS[e.code]] = true; } });
addEventListener('keyup', e => { if (e.target.tagName === 'INPUT') return; if (e.code in KEYS) { e.preventDefault(); if (KEYS[e.code]) input[KEYS[e.code]] = false; } });
addEventListener('blur', () => { for (const k in input) if (typeof input[k] === 'boolean') input[k] = false; });

// Tactile : plusieurs doigts, glissement entre gauche/droite
(() => {
  const map = { tL: 'left', tR: 'right', tBrake: 'brake', tDrift: 'drift', tTurbo: 'turbo', tRam: 'ram', tItem: 'item', tTarget: 'cycleTarget' };
  const btns = Object.keys(map).map(id => $(id));
  const pointers = new Map();
  const refresh = () => {
    for (const k of Object.values(map)) input[k] = false;
    for (const b of pointers.values()) if (b) input[map[b.id]] = true;
    for (const b of btns) b.classList.toggle('on', input[map[b.id]]);
  };
  const under = (x, y) => { const el = document.elementFromPoint(x, y); return el ? el.closest('#touch .btn') : null; };
  const t = $('touch');
  t.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button !== 0) return; pointers.set(e.pointerId, under(e.clientX, e.clientY)); refresh(); e.preventDefault(); });
  t.addEventListener('pointermove', e => { if (pointers.has(e.pointerId)) { pointers.set(e.pointerId, under(e.clientX, e.clientY)); refresh(); } });
  const up = e => { pointers.delete(e.pointerId); refresh(); };
  t.addEventListener('pointerup', up); t.addEventListener('pointercancel', up);
  for (const b of btns) b.addEventListener('contextmenu', e => e.preventDefault());
})();

// Direction par inclinaison : on penche le téléphone comme un volant. On lit la part de la pesanteur qui tire vers
// la droite de l'écran : ça marche que le téléphone soit tenu presque à plat ou redressé, dans les deux sens du paysage.
const tilt = { on: false, got: 0, v: 0 };
function onTilt(e) {
  if (e.beta == null || e.gamma == null) return;
  const b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180, dx = Math.cos(b) * Math.sin(g), dy = -Math.sin(b);
  const ang = screen.orientation && typeof screen.orientation.angle === 'number' ? screen.orientation.angle : (window.orientation || 0), th = ang * Math.PI / 180;
  const sx = dx * Math.cos(th) - dy * Math.sin(th);                                   // -1 … 1 : penché à gauche … à droite
  const raw = clamp((Math.abs(sx) - 0.035) / 0.33, 0, 1) * Math.sign(sx);             // zone morte ~2°, butée vers 21°
  tilt.v += (raw - tilt.v) * 0.45; tilt.got = Date.now(); input.steer = tilt.v;
}
async function setTilt(on) {   // à appeler depuis un geste de l'utilisateur (l'iPhone demande une autorisation)
  removeEventListener('deviceorientation', onTilt); tilt.on = false; tilt.v = 0; input.steer = 0; document.body.classList.remove('tilt');
  const fail = why => { SET.tilt = false; saveSet(); $('tilt').checked = false; $('tiltMsg').textContent = why; };
  $('tiltMsg').textContent = '';
  if (!on) return;
  if (typeof DeviceOrientationEvent === 'undefined' || !window.isSecureContext) return fail('Inclinaison indisponible avec cette adresse : ouvre le jeu par un lien en https.');
  try { if (DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') return fail("Autorise l'accès aux mouvements du téléphone pour diriger en l'inclinant."); } catch { return fail("Autorise l'accès aux mouvements du téléphone pour diriger en l'inclinant."); }
  tilt.on = true; tilt.got = 0; addEventListener('deviceorientation', onTilt); document.body.classList.add('tilt');
  setTimeout(() => { if (tilt.on && !tilt.got) { setTilt(false); fail("Ce téléphone n'envoie pas son inclinaison : les flèches restent actives."); } }, 2500);
}
$('tilt').checked = SET.tilt;
$('tilt').onchange = () => { SET.tilt = $('tilt').checked; saveSet(); setTilt(SET.tilt); };

// ================= COURSE =================
let race = null;
setTimeout(() => Race.assets(), 0);
Object.defineProperty(window, 'race', { get: () => race });

function startRace(m) {
  if (race) race.dispose();
  show(null);
  $('hud').classList.remove('hidden');
  if (isTouch) $('touch').classList.remove('hidden');
  phase = 'race'; curRace = m.raceNo | 0;
  if (isTouch) keepAwake();
  if (audio) { audio.resume(); audio.music.play('race'); }
  race = new Race(m);
}

function showResults(m) {
  phase = 'lobby';
  $('hud').classList.add('hidden'); $('touch').classList.add('hidden');
  if (race) race.end();
  if (audio) audio.music.play('menu');
  $('resSub').textContent = `Course ${m.raceNo}`;
  // podium : les trois premiers, dans l'ordre 2e – 1er – 3e
  const pod = [m.rank[1], m.rank[0], m.rank[2]].filter(Boolean);
  $('podium').innerHTML = pod.map(r => `<div class="step p${r.place}" style="animation-delay:${(3 - r.place) * 0.18}s"><span class="pring" style="border-color:${r.color}">${pilotFace(r.pilot | 0, r.place === 1 ? 92 : 70)}</span><b>${esc(r.name)}${r.id === myId ? ' ⭐' : ''}</b><div class="block" style="height:${[0, 84, 58, 40][r.place]}px">${r.place}</div></div>`).join('');
  $('resTable').innerHTML = `<tr><th></th><th>Pilote</th><th>Véhicule</th><th class="num">Temps</th><th class="num">Meilleur tour</th><th class="num">Points</th><th class="num">Total</th></tr>` +
    m.rank.map(r => `<tr><td class="place">${r.place}</td><td><span class="pring" style="border-color:${r.color}; vertical-align:middle; margin-right:8px">${pilotFace(r.pilot | 0, 30)}</span>${esc(r.name)}${r.id === myId ? ' <span class="tag" style="background:#fff">TOI</span>' : ''}</td><td class="hint">${VEHICLES[r.vehicle].name}</td><td class="num">${r.time != null ? fmt(r.time) : '—'}</td><td class="num">${r.best ? fmt(r.best) : '—'}</td><td class="num">+${r.pts}</td><td class="num"><b>${r.total}</b></td></tr>`).join('');
  show('s-res');
  renderLobby();
}

class Race {
  static olaT = { value: 0 };
  constructor(m) {
    this.laps = m.laps; this.trackId = m.trackId;
    this.track = window.buildTrack(window.TRACKS[m.trackId]);
    this.startAt = performance.now() + m.delay;
    this.started = false; this.over = false; this.lastCount = 4;
    this.slots = m.slots;
    this.cars = new Map();      // id -> { mesh, label, data... }
    this.places = new Map();    // id -> place (arrivés)
    this.netT = 0; this.rankT = 0;
    this.buildScene();
    this.buildCars();
    this.setupHUD();
    this.last = performance.now(); this.acc = 0;
    this.running = true;
    this.loop = this.loop.bind(this);
    this.warm();
    { const wait = this.startAt - performance.now() - 1100; if (wait > 300) setTimeout(() => { if (this.running && !this.over && !this.started) this.warm(); }, wait); }   // 2e passe juste avant le départ : modèles arrivés entre-temps (jamais pendant la course)
    requestAnimationFrame(this.loop);
    this.onResize = () => this.resize(); addEventListener('resize', this.onResize); this.resize();
  }

  // Préchauffage : tout ce qui apparaîtra pendant la course (décor lointain, versions allégées, effets) est envoyé à
  // la carte graphique et ses programmes sont compilés MAINTENANT, pendant le compte à rebours. Sinon chaque
  // nouveauté à l'écran provoquait un à-coup en pleine course, très sensible sur téléphone.
  warm() {
    const r = this.renderer, sc = this.scene, hid = [], cul = [], off = [], seen = this.warmed || (this.warmed = new WeakSet());
    sc.traverse(o => {
      for (const m of o.material ? [].concat(o.material) : []) if (m.transparent && m.side === THREE.DoubleSide) m.forceSinglePass = true;   // sinon : 2 passes + programme re-préparé à chaque image
      if (o.isMesh || o.isPoints || o.isLine || o.isSprite) {
        if (seen.has(o)) { if (o.visible) { off.push(o); o.visible = false; } return; }   // déjà préchauffé : on ne le redessine pas
        seen.add(o);
      }
      if (!o.visible) { hid.push(o); o.visible = true; } if (o.frustumCulled) { cul.push(o); o.frustumCulled = false; }
    });
    const dummy = new THREE.Mesh(Race.bubGeo || (Race.bubGeo = new THREE.SphereGeometry(1, 20, 14)), new THREE.MeshBasicMaterial({ color: 0x6fd6ff, transparent: true, opacity: 0.28, depthWrite: false })); sc.add(dummy);
    const fx = this.warmed.fx ? [] : [this.makeBananaMesh(), this.makeShotMesh()]; this.warmed.fx = true; for (const o of fx) sc.add(o);   // objets lancés en course
    const sz = r.getSize(new THREE.Vector2());
    try { r.setScissorTest(true); r.setScissor(0, 0, 1, 1); r.render(sc, this.camera); } catch {}
    r.setScissorTest(false); r.setScissor(0, 0, sz.x, sz.y);
    sc.remove(dummy); for (const o of fx) sc.remove(o);   // les matières restent en vie : leurs programmes compilés aussi
    for (const o of hid) o.visible = false; for (const o of cul) o.frustumCulled = true; for (const o of off) o.visible = true;
  }

  // ---------- Scène ----------
  buildScene() {
    const T = this.track, half = T.w / 2;
    if (!Race.renderer) {
      Race.renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: Q.aa, powerPreference: 'high-performance' });
      Race.renderer.setPixelRatio(Q.dpr);
      Race.renderer.debug.checkShaderErrors = false;   // évite une attente bloquante à chaque programme compilé
      Race.renderer.shadowMap.enabled = !!Q.shadow; Race.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      Race.renderer.toneMapping = THREE.NeutralToneMapping;   // garde les couleurs franches (ACES les délavait) ; exposition réglée par le thème
    }
    this.renderer = Race.renderer;
    const sc = this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, 2, 2, 5400);
    // ciel, lumières, terrain, piste et décor : voir gfx/environment.js
    this.env = buildEnvironment({ scene: sc, track: T, trackId: this.trackId, Q, renderer: this.renderer });
    this.sun = this.env.sun;

    // portique de départ/arrivée + tribunes (modèles Blender maison)
    this.loadGate(sc, T);
    this.loadGrandstands(sc, T);

    // objets poussables
    // fûts et cônes : deux géométries partagées (couleurs par sommet), un seul matériau
    const objMat = new THREE.MeshLambertMaterial({ vertexColors: true }), objGeo = {};
    {
      const b = OBJ.b, kb = new Kit(0.25);
      kb.cyl(b.r, b.r, b.h, 0xf77f00, 0, b.h / 2, 0, 12, { top: 0xffa733 });
      for (const y of [0.3, 0.7]) kb.cyl(b.r + 0.5, b.r + 0.5, 1.2, 0x1b1b1e, 0, b.h * y, 0, 12, { ao: 0 });
      kb.cyl(b.r - 1.2, b.r - 1.2, 0.5, 0xc96500, 0, b.h + 0.1, 0, 12, { ao: 0 }); kb.cyl(1.4, 1.4, 0.9, 0x1b1b1e, b.r * 0.45, b.h + 0.3, 0, 6, { ao: 0 });
      objGeo.b = kb.build();
      const c = OBJ.c, kc = new Kit(0.2), h = c.h;
      kc.box(c.r * 2.5, 1, c.r * 2.5, 0x1b1b1e, 0, 0.5, 0);
      kc.cyl(c.r * 0.62, c.r, h * 0.4, 0xff6a00, 0, 1 + h * 0.2, 0, 10); kc.cyl(c.r * 0.4, c.r * 0.62, h * 0.24, 0xf4f2ec, 0, 1 + h * 0.52, 0, 10, { ao: 0 });
      kc.cyl(c.r * 0.12, c.r * 0.4, h * 0.34, 0xff6a00, 0, 1 + h * 0.81, 0, 10, { ao: 0 });
      objGeo.c = kc.build();
    }
    this.objects = T.objects.map((o, k) => {
      const spec = OBJ[o.type];
      const mesh = new THREE.Mesh(objGeo[o.type], objMat); mesh.castShadow = true;
      const oh = this.heightXY(o.x, o.y, o.i);
      mesh.position.set(o.x, oh, o.y); sc.add(mesh);
      return { k, type: o.type, x: o.x, y: o.y, h: oh, idx: o.i, vx: 0, vy: 0, mesh, cool: 0, spin: 0, ...spec };
    });

    // particules
    this.particles = ['dust', 'spark', 'flame'].map((kind, i) => this.makeParticles(kind, [0xd8c39a, 0xffe066, 0xff6a00][i], [3.4, 1.8, 2.8][i]));

    // lignes de vitesse accrochées à la caméra (visibles seulement à haute vitesse / turbo)
    sc.add(this.camera);
    this.speedLines = this.makeSpeedLines();
    this.camera.add(this.speedLines.mesh);

    // traces de pneus : anneau d'instances réutilisées, posées pendant les drifts
    const skidGeo = new THREE.PlaneGeometry(3.6, 10); skidGeo.rotateX(-Math.PI / 2);
    this.skids = new THREE.InstancedMesh(skidGeo, new THREE.MeshBasicMaterial({ color: 0x141414, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), 240);
    this.skids.frustumCulled = false; this.skidN = 0;
    const hide = new THREE.Matrix4().makeTranslation(0, -200, 0);
    for (let i = 0; i < 240; i++) this.skids.setMatrixAt(i, hide);
    sc.add(this.skids);

    this.fxv = $('fxv'); this.fxflash = $('fxflash');

    // caisses d'objets (power-ups) : cadeaux flottants, cachés quand ramassés
    this.item = null; this.targetId = null; this.updateItemHUD();
    this.trapsCl = new Map(); this.shotsCl = new Map(); this.darkT = 0;
    this.reticle = this.makeReticle(); sc.add(this.reticle);
    if (!Race.giftTex) {                                    // face de caisse : « ? » sur fond jaune, cadre noir
      const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d');
      const gr = c.createRadialGradient(128, 110, 20, 128, 128, 180); gr.addColorStop(0, '#ffe07a'); gr.addColorStop(0.6, '#ffb703'); gr.addColorStop(1, '#e08a00');
      c.fillStyle = '#17171a'; c.fillRect(0, 0, 256, 256); c.fillStyle = gr; c.beginPath(); c.roundRect(20, 20, 216, 216, 34); c.fill();
      c.fillStyle = '#17171a'; for (const [x, y] of [[40, 40], [216, 40], [40, 216], [216, 216]]) { c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); }
      c.font = '900 190px Impact, "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 22; c.lineJoin = 'round'; c.strokeStyle = '#17171a'; c.strokeText('?', 128, 138); c.fillStyle = '#ffffff'; c.fillText('?', 128, 138);
      Race.giftTex = new THREE.CanvasTexture(cv); Race.giftTex.colorSpace = THREE.SRGBColorSpace; Race.giftTex.anisotropy = 4;
    }
    const giftGeo = new THREE.BoxGeometry(13, 13, 13);
    const giftMat = new THREE.MeshLambertMaterial({ map: Race.giftTex, emissive: 0xffffff, emissiveMap: Race.giftTex, emissiveIntensity: 0.42 });
    const haloGeo = new THREE.RingGeometry(8.5, 11, 24); haloGeo.rotateX(-Math.PI / 2);
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
    this.boxes = T.boxes.map((b, k) => {
      const grp = new THREE.Group();
      const m1 = new THREE.Mesh(giftGeo, giftMat); m1.castShadow = true; m1.rotation.set(0.5, 0, 0.5); grp.add(m1);
      const halo = new THREE.Mesh(haloGeo, haloMat); halo.position.y = -9.5; grp.add(halo);
      grp.position.set(b.x, (b.h || 0) + 9, b.y); grp.rotation.y = k * 0.7;
      sc.add(grp);
      return { k, x: b.x, y: b.y, h: b.h || 0, mesh: grp, active: true };
    });
  }

  // petit régime de bananes posé au sol
  makeBananaMesh() {
    const g = new THREE.Group(), yel = new THREE.MeshLambertMaterial({ color: 0xf7c600 });
    for (const [a, x, z] of [[0, 2.5, 0], [2.1, -1.2, 2.2], [4.2, -1.2, -2.2]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(6, 2.2, 3), yel);
      b.position.set(x, 1.4, z); b.rotation.y = a; b.rotation.z = 0.25; b.castShadow = true; g.add(b);
    }
    const tip = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), new THREE.MeshLambertMaterial({ color: 0x7a4a1f }));
    tip.position.y = 3; g.add(tip);
    return g;
  }
  makeShotMesh() {
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.SphereGeometry(4.5, 10, 8), new THREE.MeshLambertMaterial({ color: 0xff8800, emissive: 0xcc4400 }));
    m.scale.x = 1.35; g.add(m);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(3, 0.8, 2), new THREE.MeshLambertMaterial({ color: 0x3da35d }));
    leaf.position.set(-5, 2, 0); g.add(leaf);
    return g;
  }
  loadGate(sc, T) {
    const place = (tpl, late) => {
      const g = tpl.clone(true);
      const s = GATE_SCALE(T.w / 2);                  // piliers juste derrière les barrières (hors de la zone roulable)
      g.scale.setScalar(s);
      const p = T.pts[0], d = T.dir[0];
      g.position.set(p[0], this.heightAt(0), p[1]);
      g.rotation.y = Math.atan2(d[0], d[1]) + Math.PI; // largeur en travers, texte face aux voitures
      g.traverse(o => { if (o.isMesh) o.castShadow = true; });
      late ? this.addLate(sc, g) : sc.add(g);
    };
    if (Race.gateTpl) return place(Race.gateTpl);
    Race.assets().then(() => { if (Race.gateTpl && this.running && this.scene === sc) place(Race.gateTpl, true); });
  }
  // Portique et tribunes : chargés une seule fois, dès l'ouverture de la page, pour être prêts avant la première course.
  static assets() {
    if (Race.assetP) return Race.assetP;
    const L = new GLTFLoader(), get = (u, then) => new Promise(res => L.load(u, g => { try { then(g.scene); } catch (e) { console.warn('Modèle illisible', u, e); } res(); }, undefined, e => { console.warn('Modèle non chargé', u, e); res(); }));
    return Race.assetP = Promise.all([
      get('models/gate.glb', sc => { recolorNoFlag(sc); Race.gateTpl = sc; }),
      get('models/grandstand.glb', sc => {
        recolorNoFlag(sc);
        sc.traverse(o => { if (o.isMesh && /^GS_(Crowd|Skin)/.test(o.material.name)) o.visible = false; });   // anciens spectateurs en cubes
        Race.addCrowd(sc); Race.standTpl = sc;
      })
    ]);
  }
  // Un modèle arrivé en pleine course : ses programmes sont compilés en tâche de fond AVANT qu'il soit affiché (pas d'à-coup)
  addLate(sc, g) {
    const add = () => { if (this.scene === sc && this.running) sc.add(g); };
    try { this.renderer.compileAsync(g, this.camera, sc).then(add, add); } catch { add(); }
  }
  loadGrandstands(sc, T) {
    const half = T.w / 2, L = half + STAND_OFF;              // juste au-delà de la barrière
    const spots = STAND_SPOTS(T.N);                          // une tribune de chaque côté du départ
    const place = (tpl, late) => {
      for (const [i, s] of spots) {
        const g = tpl.clone(true);
        const p = T.pts[i], d = T.dir[i], nx = -d[1], ny = d[0];
        g.position.set(p[0] + nx * s * L, this.heightAt(i), p[1] + ny * s * L);
        g.rotation.y = Math.atan2(s * d[1], -s * d[0]);      // face à la piste
        g.traverse(o => { if (o.isMesh) o.castShadow = !o.userData.crowd; });
        late ? this.addLate(sc, g) : sc.add(g);
      }
    };
    if (Race.standTpl) return place(Race.standTpl);
    Race.assets().then(() => { if (Race.standTpl && this.running && this.scene === sc) place(Race.standTpl, true); });
  }
  // Foule des tribunes : vrais petits spectateurs (corps, tête, bras levés) posés sur les 7 gradins, en deux lots
  // instanciés (vêtements colorés / peau). Toute l'animation est faite par la carte graphique : chacun saute à son
  // rythme, agite les bras, et une ola parcourt la tribune.
  static addCrowd(stand) {
    const body = new Kit(0.18), skin = new Kit(0);
    body.cyl(0.95, 0.8, 1.5, 0x2a2c38, 0, 0.75, 0, 7, { ao: 0 });                         // jambes
    body.cyl(1.2, 1.0, 2.2, 0xffffff, 0, 2.55, 0, 8);                                     // buste
    body.cyl(0.55, 1.2, 0.5, 0xffffff, 0, 3.9, 0, 8, { ao: 0 });                          // épaules
    for (const sd of [-1, 1]) {
      body.cyl(0.36, 0.42, 1.5, 0xffffff, sd * 1.75, 4.1, 0, 5, { rz: -sd * 0.42, ao: 0 });   // manches (bras levés)
      skin.cyl(0.3, 0.34, 1.3, 0xffffff, sd * 2.32, 5.35, 0, 5, { rz: -sd * 0.42 });           // avant-bras
      skin.blob(0.42, 0xffffff, sd * 2.62, 6.1, 0, { jit: 0, detail: 0 });                    // mains
    }
    skin.blob(1.0, 0xffffff, 0, 5.0, 0, { jit: 0, detail: 1 });                           // tête
    const hair = new Kit(0); hair.blob(1.04, 0x1a1414, 0, 5.22, -0.12, { jit: 0, detail: 1 });
    const gB = body.build(), gS = skin.build(), gH = hair.build();
    const anim = m => { m.onBeforeCompile = sh => {
      sh.uniforms.uOla = Race.olaT;
      sh.vertexShader = 'uniform float uOla;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float cx = instanceMatrix[3].x, cr = fract(sin(cx * 12.9898 + instanceMatrix[3].y * 78.233) * 43758.5453);
        float ola = pow(max(0.0, sin(uOla * 1.9 - cx * 0.055)), 8.0);
        float mood = smoothstep(0.35, 0.75, sin(uOla * 0.31 + cr * 6.283) * 0.5 + 0.5);                 // chacun s'enflamme par moments
        float hop = pow(abs(sin(uOla * (4.2 + cr * 2.4) + cr * 6.283)), 2.0) * mood;
        float arm = smoothstep(1.3, 1.7, abs(position.x)) * max(0.0, position.y - 3.4);
        transformed.x += (sin(uOla * (7.0 + cr * 3.0) + cr * 20.0) * 0.32 * (0.25 + mood) - sign(position.x) * 0.5 * (1.0 - min(1.0, mood + ola))) * arm;
        transformed.y += hop * 0.75 + ola * 2.1 - arm * 0.45 * (1.0 - min(1.0, mood + ola));
        transformed.x += sin(uOla * 2.3 + cr * 9.0) * 0.12 * position.y * 0.2;`);
    }; return m; };
    const mB = anim(new THREE.MeshLambertMaterial({ vertexColors: true })), mS = anim(new THREE.MeshLambertMaterial({ vertexColors: true })), mH = anim(new THREE.MeshLambertMaterial({ vertexColors: true }));
    const SHIRT = [0xffb703, 0xf4f2ec, 0x1d8cf8, 0xe63946, 0x2ec4b6, 0xf15bb5, 0xfb8500, 0x8ac926, 0x9b5de5, 0x1b1b1e, 0xffd23f, 0xffffff, 0x3a86ff, 0xff5d8f];
    const SKIN = [0x8d5a3b, 0x6f4328, 0xa9714b, 0x5a3622, 0x7b4a2e];
    const spots = []; let sd = 7;
    const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (let row = 0; row < 7; row++) for (let x = -56.5 + rnd() * 1.5; x < 57; x += 3.25 + rnd() * 0.9) if (rnd() > 0.1) spots.push([x, 0.35 + row * 4.2, -2.9 - row * 5.5, 0.92 + rnd() * 0.2, (rnd() - 0.5) * 0.5]);
    const M = new THREE.Matrix4(), Qt = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
    const mk = (geo, mat, pal) => {
      const im = new THREE.InstancedMesh(geo, mat, spots.length);
      spots.forEach((q, i) => { im.setMatrixAt(i, M.compose(P.set(q[0], q[1], q[2]), Qt.setFromAxisAngle(Y, q[4]), S.set(q[3], q[3], q[3]))); im.setColorAt(i, C.set(pal ? pal[(i * 7 + (i >> 3)) % pal.length] : 0xffffff)); });
      im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.userData.crowd = true; stand.add(im); return im;
    };
    mk(gB, mB, SHIRT); mk(gS, mS, SKIN); mk(gH, mH, null);
  }
  makeReticle() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
    c.strokeStyle = '#ff3b3b'; c.lineWidth = 7; c.beginPath(); c.arc(64, 64, 42, 0, 7); c.stroke();
    c.lineWidth = 6;
    for (const deg of [0, 90, 180, 270]) { const r = deg * Math.PI / 180; c.beginPath(); c.moveTo(64 + Math.cos(r) * 28, 64 + Math.sin(r) * 28); c.lineTo(64 + Math.cos(r) * 56, 64 + Math.sin(r) * 56); c.stroke(); }
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false, transparent: true }));
    sp.scale.set(22, 22, 1); sp.visible = false; sp.renderOrder = 10; return sp;
  }
  // choisit/garde la cible : adversaire devant le plus proche (auto), T / bouton CIBLE pour changer
  updateTargeting() {
    const me = this.me; if (!me) { return; }
    const cand = [...this.cars.values()].filter(c => c.id !== myId && !c.fin);
    if (!cand.length) { this.targetId = null; this.reticle.visible = false; this.setTargetChip(null); return; }
    if (input.cycleTarget && !me.tgtLatch) {
      const sorted = cand.slice().sort((a, b) => b.prog - a.prog);
      const i = sorted.findIndex(c => c.id === this.targetId);
      this.targetId = sorted[(i + 1) % sorted.length].id;
    }
    me.tgtLatch = input.cycleTarget;
    let tgt = cand.find(c => c.id === this.targetId);
    if (!tgt) {   // cible perdue (déconnexion / arrivée) → auto : le plus proche devant, sinon le plus proche
      const ahead = cand.filter(c => c.prog > me.prog);
      const pool = (ahead.length ? ahead : cand).slice();
      pool.sort((a, b) => ((a.x - me.x) ** 2 + (a.y - me.y) ** 2) - ((b.x - me.x) ** 2 + (b.y - me.y) ** 2));
      tgt = pool[0]; this.targetId = tgt.id;
    }
    this.reticle.visible = true; this.reticle.position.set(tgt.x, (tgt.mesh ? tgt.mesh.position.y : 0) + 30, tgt.y);
    this.setTargetChip(tgt.name);
  }
  setTargetChip(name) {
    const el = $('targetChip'); if (!el || this.chipName === name) return; this.chipName = name;
    if (name) { el.innerHTML = `🎯 ${esc(name)}`; el.style.opacity = 1; } else el.style.opacity = 0;
  }
  // hauteur de la piste à un index donné (relief)
  heightAt(idx) {
    const H = this.track.height; if (!H) return 0;
    const N = this.track.N, f = ((idx % N) + N) % N, i = Math.floor(f), t = f - i;
    return H[i] + (H[(i + 1) % N] - H[i]) * t;      // interpolée : pas de « marches » entre deux points de piste
  }
  // hauteur exacte de la piste sous un point (x, y) proche du point d'indice idx
  heightXY(x, y, idx) {
    const T = this.track, p = T.pts[idx], d = T.dir[idx];
    const h = this.heightAt(idx + clamp(((x - p[0]) * d[0] + (y - p[1]) * d[1]) / (T.L / T.N), -1, 1));
    if (T.cut) { const ct = T.cutAt(x, y, Math.hypot(x - p[0], y - p[1])); if (ct && Math.abs(ct.l) < T.cut.w + 26) return h + (ct.h - h) * ct.k; }
    return h;
  }

  makeSpeedLines() {
    const n = 54, pos = new Float32Array(n * 6), L = [];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = 7 + Math.random() * 13;
      L.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: -10 - Math.random() * 70, len: 7 + Math.random() * 11 });
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
    const mesh = new THREE.LineSegments(g, m); mesh.frustumCulled = false; mesh.renderOrder = 9; mesh.visible = false;
    return { mesh, L, pos };
  }
  stepSpeedLines(frame, f) {
    const S = this.speedLines;
    S.mesh.material.opacity = lerp(S.mesh.material.opacity, f * 0.55, 1 - Math.exp(-8 * frame));
    if (S.mesh.material.opacity < 0.02) { S.mesh.visible = false; return; }
    S.mesh.visible = true;
    S.L.forEach((l, i) => {
      l.z += (250 + f * 500) * frame;
      if (l.z > -6) l.z = -85 - Math.random() * 15;
      S.pos.set([l.x, l.y, l.z, l.x, l.y, l.z + l.len], i * 6);
    });
    S.mesh.geometry.attributes.position.needsUpdate = true;
  }
  dropSkid(car) {
    const va = Math.atan2(car.vy, car.vx), rotY = Math.PI / 2 - va;
    const fx = Math.cos(car.a), fy = Math.sin(car.a), rx = -fy, ry = fx;
    const M = Race.skidM || (Race.skidM = new THREE.Matrix4());
    for (const side of [-1, 1]) {
      const x = car.x - fx * 7 + rx * side * 5.4, z = car.y - fy * 7 + ry * side * 5.4;
      M.makeRotationY(rotY).setPosition(x, 0.35 + (this.skidN % 6) * 0.015, z);
      this.skids.setMatrixAt(this.skidN % 240, M); this.skidN++;
    }
    this.skids.instanceMatrix.needsUpdate = true;
  }
  flash(color, op) {
    const f = this.fxflash; if (!f) return;
    f.style.background = color; f.style.transition = 'none'; f.style.opacity = op;
    requestAnimationFrame(() => { f.style.transition = 'opacity .35s'; f.style.opacity = 0; });
  }

  makeParticles(kind, color, size) {
    const n = 180, pos = new Float32Array(n * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    if (!Race.dotTex) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 32; const c = cv.getContext('2d');
      const gr = c.createRadialGradient(16, 16, 2, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr; c.fillRect(0, 0, 32, 32); Race.dotTex = new THREE.CanvasTexture(cv);
    }
    const m = new THREE.PointsMaterial({ color, size, map: Race.dotTex, transparent: true, opacity: 0.8, depthWrite: false, sizeAttenuation: true });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.visible = false; this.scene.add(pts);
    const items = Array.from({ length: n }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
    return { kind, pts, items, next: 0, pos };
  }
  emit(kind, x, z, count, speed, up = 20) {
    const P = this.particles.find(p => p.kind === kind); P.live = 1; P.pts.visible = true;
    for (let i = 0; i < count; i++) {
      const it = P.items[P.next]; P.next = (P.next + 1) % P.items.length;
      const a = Math.random() * Math.PI * 2, s = speed * (0.4 + Math.random() * 0.6);
      it.life = kind === 'spark' ? 0.35 : 0.6; it.x = x; it.y = 3 + Math.random() * 4; it.z = z;
      it.vx = Math.cos(a) * s; it.vz = Math.sin(a) * s; it.vy = up * Math.random();
    }
  }
  stepParticles(dt) {
    for (const P of this.particles) {
      if (!P.live) continue;                                   // rien en vol : rien à calculer ni à renvoyer à la carte graphique
      const pos = P.pos, items = P.items; let live = 0;
      for (let i = 0, j = 0; i < items.length; i++, j += 3) {
        const it = items[i];
        if (it.life > 0) { it.life -= dt; it.x += it.vx * dt; it.z += it.vz * dt; it.y += it.vy * dt; it.vy -= 40 * dt; if (it.y < 0.5) it.y = 0.5; pos[j] = it.x; pos[j + 1] = it.y; pos[j + 2] = it.z; live++; }
        else { pos[j] = 0; pos[j + 1] = -100; pos[j + 2] = 0; }
      }
      P.live = live; P.pts.visible = live > 0;
      P.pts.geometry.attributes.position.needsUpdate = true;
    }
  }

  // ---------- Voitures ----------
  buildCars() {
    const T = this.track;
    this.slots.forEach((s, i) => {
      // grille de départ : 2 par rangée, derrière la ligne
      const row = Math.floor(i / 2), side = i % 2 ? 1 : -1;
      const idx = (T.N - 4 - row * 5) % T.N;
      const p = T.pts[idx], d = T.dir[idx], nx = -d[1], ny = d[0];
      const x = p[0] + nx * side * T.w * 0.22, y = p[1] + ny * side * T.w * 0.22;
      const mesh = buildVehicle(s.vehicle, s.color, s.pilot | 0); this.scene.add(mesh);
      if (s.id === myId) { $('hudPilot').innerHTML = pilotFace(s.pilot | 0, 46); $('hudPilot').style.borderColor = s.color; }
      const st = VEHICLES[s.vehicle];
      if (s.id === myId && audio) audio.setEngine(st.id);
      const car = { id: s.id, name: s.name, color: s.color, st, mesh, x, y, a: Math.atan2(d[1], d[0]), vx: 0, vy: 0, synced: s.id === myId,
        idx, lap: 0, maxIdx: 0, prog: 0, flags: 0, fin: false, spin: 0, roll: 0, skidAcc: 0, joltT: 0,
        tx: x, ty: y, ta: Math.atan2(d[1], d[0]), tvx: 0, tvy: 0 };
      if (s.id !== myId) { car.label = this.makeLabel(s.name, s.color); this.scene.add(car.label); }
      this.cars.set(s.id, car);
    });
    const me = this.me = this.cars.get(myId);
    if (me) { me.prevIdx = me.idx; me.armed = false; me.gauge = 0; me.turboT = 0; me.ramT = 0; me.ramDir = 0; me.lapStart = 0; me.best = null; me.grass = false; me.drifting = false; me.slip = false; me.slowT = 0; }
    this.camPos = new THREE.Vector3(); this.camLook = new THREE.Vector3();
    if (me) { this.camPos.set(me.x - Math.cos(me.a) * 60, 30, me.y - Math.sin(me.a) * 60); this.camLook.set(me.x, 5, me.y); }
  }
  makeLabel(name, color) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const c = cv.getContext('2d');
    c.font = 'bold 36px sans-serif'; c.textAlign = 'center'; c.lineWidth = 8; c.strokeStyle = 'rgba(0,0,0,.7)'; c.strokeText(name, 128, 44); c.fillStyle = color; c.fillText(name, 128, 44);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false, transparent: true }));
    sp.scale.set(34, 8.5, 1); return sp;
  }
  removeCar(id) { const c = this.cars.get(id); if (!c) return; this.scene.remove(c.mesh); if (c.label) this.scene.remove(c.label); this.cars.delete(id); }

  // ---------- Réseau ----------
  onState(m) {
        for (const s of m.p) {
      const c = this.cars.get(s[0]); if (!c || s[0] === myId) continue;
      c.tx = s[1]; c.ty = s[2]; c.ta = s[3]; c.prog = s[4]; c.tvx = s[5]; c.tvy = s[6]; c.flags = s[7]; c.fin = !!s[8];
      if (!c.synced) { c.x = c.tx; c.y = c.ty; c.a = c.ta; c.synced = true; }
      if (s[9]) {   // horloge propre à chaque voiture : plus petit écart observé (les paquets en retard ne le faussent pas)
        const o = Date.now() - s[9]; c.off = c.off == null ? o : Math.min(c.off + 0.5, o);
        const B = c.buf || (c.buf = []);
        if (!B.length || s[9] > B[B.length - 1].t) {
          B.push({ t: s[9], x: s[1], y: s[2], a: s[3], vx: s[5], vy: s[6] }); if (B.length > 26) B.shift();
          // irrégularité du réseau : pire retard récent par rapport au meilleur trajet (redescend doucement)
          c.jit = Math.max(Math.min(400, o - c.off), (c.jit || 0) - 1);
        }
      }
    }
    if (m.o) for (const o of m.o) { const ob = this.objects[o[0]]; if (!ob) continue; if (ob.cool <= 0) { ob.x = lerp(ob.x, o[1], 0.5); ob.y = lerp(ob.y, o[2], 0.5); } ob.vx = o[3]; ob.vy = o[4]; }
  }
  onHit(m) {
    const me = this.me; if (!me || me.fin) return;
    if (this.blocked('coup de bélier')) return;
    me.vx += m.vx; me.vy += m.vy; me.spin += m.spin;
    const from = this.cars.get(m.from);
    this.toast(`💥 ${from ? esc(from.name) : 'Quelqu\'un'} t'a percuté !`);
    this.emit('spark', me.x, me.y, 30, 160, 40);
    if (audio) audio.crash(1);
    this.shake = 0.5; me.joltT = 0.4;
    this.flash('rgba(255,60,30,.4)', 0.4);
  }
  onFinish(m) {
    this.places.set(m.id, m.place);
    if (m.id !== myId) this.feed(`${esc(m.name)} termine ${m.place === 1 ? '1er' : m.place + 'e'} · ${fmt(m.time)}`);
  }

  // ---------- Power-ups ----------
  updateItemHUD() {
    const ITEM_INFO = { banane: ['🍌', 'BANANES'], mangue: ['🥭', 'MANGUE'], delestage: ['⚡', 'DÉLESTAGE'], nitro: ['🔥', this.itemSup ? 'SUPER NITRO' : 'NITRO'], bouclier: ['🛡️', 'BOUCLIER'] };
    const s = $('itemSlot'); if (!s) return;
    const info = this.item ? ITEM_INFO[this.item] : null;
    $('itemIco').textContent = info ? info[0] : '—';
    $('itemLbl').textContent = info ? info[1] : 'OBJET';
    for (const el of [s, $('tItem')]) {
      el.classList.toggle('empty', !this.item);
      if (info) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); setTimeout(() => el.classList.remove('pop'), 220); }
    }
    $('tTarget').classList.toggle('off', this.item !== 'mangue');   // le bouton CIBLE n'apparaît que quand il sert
  }
  onItem(m) { this.item = m.it; this.itemSup = !!m.sup; this.updateItemHUD(); if (audio) audio.pick(); }
  // bouclier : absorbe un seul coup (mangue, bananes, délestage, bélier)
  blocked(what) {
    const me = this.me; if (!me || !(me.shieldT > 0)) return false;
    me.shieldT = 0; this.toast('🛡️ Bouclier : ' + what + ' bloqué !'); this.emit('spark', me.x, me.y, 18, 120, 30); if (audio) audio.clink();
    return true;
  }
  onBox(k, up) {
    const b = this.boxes[k]; if (!b) return;
    b.active = up; b.mesh.visible = up;
    if (!up) this.emit('spark', b.x, b.y, 10, 70, 30);
  }
  onTrap(m) {
    const mesh = this.makeBananaMesh();
    mesh.position.set(m.x, this.heightAt(this.track.nearest(m.x, m.y).i), m.y);
    this.scene.add(mesh);
    this.trapsCl.set(m.id, { id: m.id, x: m.x, y: m.y, mesh, grace: m.from === myId ? 1.2 : 0 });
  }
  onTrapX(m) {
    const tr = this.trapsCl.get(m.id); if (!tr) return;
    this.scene.remove(tr.mesh); this.trapsCl.delete(m.id);
    if (m.victim !== myId) this.emit('dust', tr.x, tr.y, 8, 50, 20);
  }
  onShot(m) {
    const mesh = this.makeShotMesh();
    mesh.position.set(m.x, 6, m.y);
    this.scene.add(mesh);
    this.shotsCl.set(m.id, { id: m.id, from: m.from, tgt: m.tgt || 0, x: m.x, y: m.y, a: m.a, life: 3.5, idx: -1, mesh });
    if (m.from === myId) this.toast('🥭 Mangue-fusée lancée !');
    else if (m.tgt === myId) { this.toast('⚠️ Mangue en approche — esquive !'); if (audio) audio.beep(760, 0.12, 0.18); }
  }
  onShotX(m) {
    const sh = this.shotsCl.get(m.id); if (!sh) return;
    this.explodeShot(sh, false);
  }
  explodeShot(sh, silent) {
    this.scene.remove(sh.mesh); this.shotsCl.delete(sh.id);
    this.emit('flame', sh.x, sh.y, 14, 90, 30); this.emit('spark', sh.x, sh.y, 10, 110, 35);
    if (!silent && audio) audio.boom();
  }
  onDark(m) {
    const me = this.me;
    if (m.from === myId) { this.toast('⚡ Tu as coupé le courant de ceux qui sont devant !'); return; }
    if (!me || me.fin || (m.prog != null && me.prog <= m.prog)) return;       // ne touche que ceux qui sont devant le lanceur
    if (this.blocked('délestage')) return;
    me.slowT = 3; this.darkT = 2.2;
    const from = this.cars.get(m.from);
    this.toast(`⚡ DÉLESTAGE de ${from ? esc(from.name) : '?'} ! Moteurs au ralenti…`);
    if (audio) audio.dark();
  }
  useItem() {
    const me = this.me, it = this.item;
    if (!it || !me) return;
    this.item = null; this.updateItemHUD();
    const fx = Math.cos(me.a), fy = Math.sin(me.a);
    if (it === 'nitro') { me.gauge = Math.min(2, me.gauge + (this.itemSup ? 2 : 1)); if (audio) audio.pick(); send({ t: 'use' }); }
    else if (it === 'bouclier') { me.shieldT = 8; this.toast('🛡️ Bouclier actif 8 s'); if (audio) audio.pick(); send({ t: 'use' }); }
    else if (it === 'banane') { send({ t: 'use', x: me.x - fx * 32, y: me.y - fy * 32 }); if (audio) audio.throwIt(); }
    else if (it === 'mangue') { send({ t: 'use', x: me.x + fx * 22, y: me.y + fy * 22, a: me.a, target: this.targetId || 0 }); if (audio) audio.throwIt(); }
    else send({ t: 'use' });   // délestage : le serveur diffuse
  }
  stepItems(dt) {
    const me = this.me, T = this.track;
    // fusées : suivent la piste, explosent sur un mur, un adversaire… ou moi
    for (const sh of [...this.shotsCl.values()]) {
      const nr = T.nearest(sh.x, sh.y, sh.idx >= 0 ? sh.idx : undefined); sh.idx = nr.i;
      const tcar = sh.tgt ? this.cars.get(sh.tgt) : null;
      let desired;
      if (tcar && !tcar.fin) desired = Math.atan2(tcar.y - sh.y, tcar.x - sh.x);   // tête chercheuse, cadence limitée → esquivable
      else { const d = T.dir[nr.i]; desired = Math.atan2(d[1], d[0]); }            // sinon suit la piste
      sh.a = angLerp(sh.a, desired, Math.min(1, 2.0 * dt));
      sh.x += Math.cos(sh.a) * 700 * dt; sh.y += Math.sin(sh.a) * 700 * dt;
      sh.life -= dt;
      sh.mesh.position.set(sh.x, this.heightAt(sh.idx) + 6, sh.y); sh.mesh.rotation.y = -sh.a; sh.mesh.rotation.z -= 14 * dt;
      if (Math.random() < 0.6) this.emit('flame', sh.x, sh.y, 1, 15, 4);
      if (sh.life <= 0 || nr.d > T.w / 2 + FENCE) { this.explodeShot(sh, sh.life <= 0); continue; }
      if (me && !me.fin && sh.from !== myId && Math.hypot(me.x - sh.x, me.y - sh.y) < me.st.r + 9) {
        if (!this.blocked('mangue')) {
          me.vx += Math.cos(sh.a) * 420; me.vy += Math.sin(sh.a) * 420; me.spin += 3.5; me.slowT = 0.8; me.joltT = 0.35;
          this.shake = 0.45; this.flash('rgba(255,140,30,.4)', 0.4);
          this.toast('🥭 Touché par une mangue-fusée !');
        }
        send({ t: 'boom', id: sh.id });
        this.explodeShot(sh, false);
      }
    }
    if (!me || me.fin) return;
    // ramassage des caisses
    if (this.item) {
      // objet déjà en stock : la caisse reste en place (pour les autres), mais on le dit au joueur
      this.boxHintT = Math.max(0, (this.boxHintT || 0) - dt);
      if (!this.boxHintT) for (const b of this.boxes) {
        if (!b.active) continue;
        const dx = me.x - b.x, dy = me.y - b.y;
        if (dx * dx + dy * dy < (me.st.r + 16) ** 2) { this.boxHintT = 4; this.toast('Objet déjà en stock — utilise-le pour en reprendre un'); break; }
      }
    } else {
      for (const b of this.boxes) {
        if (!b.active) continue;
        const dx = me.x - b.x, dy = me.y - b.y;
        if (dx * dx + dy * dy < (me.st.r + 16) ** 2) { b.active = false; send({ t: 'box', k: b.k }); if (audio) audio.clink(); break; }
      }
    }
    // pièges bananes
    for (const tr of this.trapsCl.values()) {
      if (tr.grace > 0) { tr.grace -= dt; continue; }
      if (Math.hypot(me.x - tr.x, me.y - tr.y) < me.st.r + 9) {
        if (!this.blocked('bananes')) { me.spin += (Math.random() < 0.5 ? -1 : 1) * 5; me.slowT = 1.2; this.shake = 0.25; this.toast('🍌 Glissade sur les bananes !'); }
        this.emit('dust', tr.x, tr.y, 10, 50, 20);
        if (audio) audio.slip();
        this.scene.remove(tr.mesh); this.trapsCl.delete(tr.id);
        send({ t: 'trapHit', id: tr.id });
        break;
      }
    }
  }

  // ---------- HUD ----------
  setupHUD() {
    $('lap').textContent = `1 / ${this.laps}`; $('feed').innerHTML = ''; $('center').textContent = ''; $('toast').style.opacity = 0;
    this.mini = $('mini').getContext('2d');
    const B = this.track.bounds, pad = 20;
    const sx = (300 - pad * 2) / (B.maxX - B.minX), sy = (300 - pad * 2) / (B.maxY - B.minY);
    this.miniS = Math.min(sx, sy);
    this.miniOX = 150 - ((B.minX + B.maxX) / 2) * this.miniS; this.miniOY = 150 - ((B.minY + B.maxY) / 2) * this.miniS;
    this.miniT = 0;
  }
  feed(html) { const d = document.createElement('div'); d.innerHTML = html; $('feed').prepend(d); setTimeout(() => d.remove(), 6000); }
  toast(html) { const t = $('toast'); t.innerHTML = html; t.style.opacity = 1; clearTimeout(this.toastT); this.toastT = setTimeout(() => t.style.opacity = 0, 1800); }
  center(text, big) { const c = $('center'); const ch = c.textContent !== text; c.textContent = text; c.style.transform = big ? 'scale(1.3)' : 'scale(1)'; c.style.opacity = text ? 1 : 0; if (ch && text) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } }

  drawMini() {
    const c = this.mini, T = this.track, S = this.miniS, ox = this.miniOX, oy = this.miniOY;
    c.clearRect(0, 0, 300, 300);
    if (this.miniBg) c.drawImage(this.miniBg, 0, 0);
    else { this.miniBg = document.createElement('canvas'); this.miniBg.width = this.miniBg.height = 300; const d = this.miniBg.getContext('2d'); this.drawMiniTrack(d, T, S, ox, oy); c.drawImage(this.miniBg, 0, 0); }
    for (const car of this.cars.values()) {
      const me = car.id === myId;
      c.beginPath(); c.arc(car.x * S + ox, car.y * S + oy, me ? 7 : 5, 0, Math.PI * 2);
      c.fillStyle = car.color; c.fill(); c.lineWidth = 2; c.strokeStyle = me ? '#fff' : 'rgba(0,0,0,.6)'; c.stroke();
    }
  }
  drawMiniTrack(c, T, S, ox, oy) {
    c.lineWidth = Math.max(4, T.w * S); c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineCap = c.lineJoin = 'round';
    c.beginPath(); for (let i = 0; i < T.N; i += 3) { const p = T.pts[i]; c[i ? 'lineTo' : 'moveTo'](p[0] * S + ox, p[1] * S + oy); } c.closePath(); c.stroke();
    c.lineWidth = Math.max(2, T.w * S - 4); c.strokeStyle = 'rgba(255,255,255,.35)'; c.stroke();
    if (T.cut) { c.setLineDash([5, 6]); c.lineWidth = 3; c.strokeStyle = 'rgba(255,183,3,.9)'; c.beginPath(); c.moveTo(T.cut.ax * S + ox, T.cut.ay * S + oy); c.lineTo(T.cut.bx * S + ox, T.cut.by * S + oy); c.stroke(); c.setLineDash([]); }
    const p0 = T.pts[0]; c.fillStyle = '#fff'; c.fillRect(p0[0] * S + ox - 3, p0[1] * S + oy - 3, 6, 6);
  }

  // ---------- Saut : hauteur au-dessus de la piste ----------
  // Au sol, la voiture suit la rampe et mémorise sa vitesse verticale ; en quittant la lèvre elle part en
  // vol balistique. Renvoie true à l'atterrissage. Aucune donnée réseau en plus : chaque client rejoue le
  // saut des autres à partir de leur position et de leur vitesse.
  stepAir(c, idx, speed, dt) {
    const g = this.track.rampH(c.x, c.y, idx), gPrev = c.gPrev || 0; c.gPrev = g;
    let z = c.z || 0, vz = c.vz || 0;
    if (!c.air) {
      if (g >= gPrev - 0.5) { c.vz = clamp(this.track.rampH(c.x, c.y, idx, true) * speed, 0, speed * 0.3); c.z = g; return false; }   // au sol : suit la rampe
      c.air = true; c.airT = 0; z = gPrev;                                                              // le sol se dérobe (lèvre) : décollage
    }
    vz -= GRAVITY * dt; z += vz * dt; c.airT += dt;
    if (z <= g) { c.z = g; c.vz = 0; c.air = false; return true; }
    c.z = z; c.vz = vz; return false;
  }

  // ---------- Physique (ma voiture) ----------
  stepMe(dt) {
    const me = this.me, T = this.track, st = me.st;
    const inp = (me.fin || this.autoDrive) && this.started ? this.autopilot() : (this.started ? input : { steer: 0, brake: true, drift: false, turbo: false, ram: false });
    const steer = inp.steer !== undefined && !inp.left && !inp.right ? inp.steer : (inp.left ? -1 : 0) + (inp.right ? 1 : 0);

    const fx = Math.cos(me.a), fy = Math.sin(me.a), rx = -fy, ry = fx;
    let vf = me.vx * fx + me.vy * fy, vl = me.vx * rx + me.vy * ry;
    const speed = Math.hypot(me.vx, me.vy);

    // piste / herbe / barrière
    const nr = T.nearest(me.x, me.y, me.idx); me.idx = nr.i;
    const half = T.w / 2; me.grass = nr.d > half;
    const ct = T.cut ? T.cutAt(me.x, me.y, nr.d) : null, inCut = !!ct && Math.abs(ct.l) < T.cut.w + 26 && ct.k > 0;
    if (inCut) {                                             // raccourci : terre roulante, murets de chaque côté
      me.grass = false;
      if (Math.abs(ct.l) > T.cut.w && ct.k >= 1 && nr.d > half + 40) {
        const sg = Math.sign(ct.l), nx = sg * T.cut.uy, ny = -sg * T.cut.ux, over = Math.abs(ct.l) - T.cut.w;
        me.x -= nx * over; me.y -= ny * over;
        const vn = me.vx * nx + me.vy * ny;
        if (vn > 0) { me.vx -= nx * vn * 1.4; me.vy -= ny * vn * 1.4; if (vn > 120) { this.emit('spark', me.x, me.y, 10, 100, 30); if (audio) audio.crash(vn / 500); me.joltT = Math.max(me.joltT, 0.2); } }
        me.scrapeT = 0.12; vf = me.vx * fx + me.vy * fy; vl = me.vx * rx + me.vy * ry;
      }
    } else if (nr.d > half + FENCE) {
      const p = T.pts[nr.i], nx = (me.x - p[0]) / nr.d, ny = (me.y - p[1]) / nr.d;
      me.x = p[0] + nx * (half + FENCE); me.y = p[1] + ny * (half + FENCE);
      const vn = me.vx * nx + me.vy * ny;
      if (vn > 0) { me.vx -= nx * vn * 1.4; me.vy -= ny * vn * 1.4; if (vn > 120) { this.emit('spark', me.x, me.y, 12, 100, 30); if (audio) audio.crash(vn / 500); this.shake = 0.25; me.joltT = Math.max(me.joltT, 0.2); if (vn > 260) this.flash('rgba(255,255,255,.22)', 0.22); } }
      me.scrapeT = 0.12;    // on frotte contre la barrière
      vf = me.vx * fx + me.vy * fy; vl = me.vx * rx + me.vy * ry;
    }

    // aspiration : quelqu'un juste devant, même direction
    me.slip = false;
    for (const o of this.cars.values()) {
      if (o === me) continue;
      const dx = o.x - me.x, dy = o.y - me.y, dist = Math.hypot(dx, dy);
      if (dist > 25 && dist < 140) {
        const ahead = (dx * fx + dy * fy) / dist, lat = Math.abs(dx * rx + dy * ry);
        if (ahead > 0.9 && lat < 28 && Math.abs(Math.cos(o.a - me.a)) > 0.85) me.slip = true;
      }
    }

    // vitesse max du moment
    let vmax = BASE_VMAX * st.vmax;
    if (me.turboT > 0) vmax *= 1.45;
    if (me.slip) vmax *= 1.12;
    if (me.grass) vmax *= 1 - 0.5 * clamp(st.grass, 0, 1.2) / 1.2;
    if (me.slowT > 0) vmax *= 0.55;   // bananes ou délestage
    if (me.fin) vmax *= 0.6;

    // moteur / frein (en l'air : ni moteur ni frein, on garde son élan)
    const air = !!me.air;
    if (air) { /* vol */ }
    else if (!this.started) vf = 0;                      // compte à rebours : la voiture reste immobile sur sa case (elle reculait)
    else if (inp.brake) vf += (vf > -60 ? -520 : 0) * dt;
    else if (vf < vmax) vf += BASE_ACCEL * st.accel * (me.turboT > 0 ? 2.2 : 1) * (1 - Math.max(0, vf) / vmax * 0.6) * dt;
    else vf += (vmax - vf) * 2.5 * dt;
    vf *= 1 - (air ? 0.05 : 0.25) * dt;
    if (me.grass && !air) vf *= 1 - 1.3 * st.grass * dt;

    // drift
    const drifting = inp.drift && Math.abs(vf) > 110 && !me.fin && !air;
    me.drifting = drifting;
    const grip = air ? 0.4 : drifting ? 1.7 : (me.grass ? 4.5 : 8.5);
    vl *= Math.max(0, 1 - grip * dt);
    if (drifting) {
      vf *= 1 - 0.22 * dt;
      if (Math.abs(vl) > 35 && steer !== 0) me.gauge = Math.min(2, me.gauge + dt / 1.5);
      me.skidAcc += speed * dt;
      if (Math.abs(vl) > 25 && me.skidAcc > 8) { me.skidAcc = 0; this.dropSkid(me); }
    }

    // turbo / bélier / objet
    if (me.turboT > 0) me.turboT -= dt;
    if (me.ramT > 0) me.ramT -= dt;
    if (me.slowT > 0) me.slowT -= dt;
    if (inp.item && !me.itemLatch && !me.fin) this.useItem();
    me.itemLatch = inp.item;
    if (inp.turbo && !me.turboLatch && me.gauge >= 1 && me.turboT <= 0 && !me.fin) { me.gauge -= 1; me.turboT = 1.6; if (audio) audio.turbo(); }
    me.turboLatch = inp.turbo;
    if (inp.ram && !me.ramLatch && me.gauge >= 1 && me.ramT <= 0 && !me.fin) {
      me.gauge -= 1; me.ramT = 0.45; me.ramDir = steer || 0;
      if (me.ramDir) vl += me.ramDir * 330; else vf += 260;
      if (audio) audio.ram(); this.shake = 0.2;
    }
    me.ramLatch = inp.ram;

    // direction
    const turn = BASE_TURN * st.turn * (drifting ? 1.5 : 1) * (me.grass ? 0.8 : 1) * (air ? 0.3 : 1);
    const sf = clamp(Math.abs(vf) / 160, 0, 1) * Math.sign(vf || 1);
    me.a += steer * turn * sf * dt + me.spin * dt;
    me.spin *= Math.max(0, 1 - 4 * dt);

    // recomposer dans l'ancienne base → le glissement naît du changement de cap
    me.vx = fx * vf + rx * vl; me.vy = fy * vf + ry * vl;
    me.x += me.vx * dt; me.y += me.vy * dt;

    // saut
    const wasAir = me.air;
    if (this.stepAir(me, me.idx, Math.abs(vf), dt) && me.airT > 0.15) {          // atterrissage
      me.joltT = Math.max(me.joltT, 0.2); this.emit('dust', me.x, me.y, 14, 70, 16); if (audio) audio.crash(0.25);
      if (me.airT > 0.55) { me.gauge = Math.min(2, me.gauge + 0.3); this.toast('🚀 Beau saut ! Jauge +'); }   // sauter récompense
    }

    if (me.air && !wasAir && audio) audio.whoosh();
    if ((me.z || 0) < 6) { this.collideCars(me, dt); this.collideObjects(me, dt); }   // en vol, on passe au-dessus

    // progression / tours
    const N = T.N, i = me.idx;
    const crossF = me.prevIdx > N * 0.8 && i < N * 0.2, crossB = me.prevIdx < N * 0.2 && i > N * 0.8;
    if (crossF) {
      if (!me.armed) { me.armed = true; me.maxIdx = 0; me.lapStart = performance.now(); }
      else if (me.maxIdx > N * 0.6) {
        me.lap++; me.maxIdx = 0; if (audio) audio.cheer();
        const now = performance.now(), lt = now - me.lapStart; me.lapStart = now;
        send({ t: 'lap', time: lt }); if (!me.best || lt < me.best) me.best = lt;
        if (me.lap >= this.laps && !me.fin) { me.fin = true; send({ t: 'fin' }); this.center('ARRIVÉE !', true); setTimeout(() => this.center(''), 2500); if (audio) { audio.beep(880, 0.15); setTimeout(() => audio.beep(1320, 0.4), 150); } }
        else if (me.lap === this.laps - 1) { this.center('DERNIER TOUR', false); setTimeout(() => this.center(''), 1500); }
        else { this.center(`TOUR ${me.lap + 1}`, false); setTimeout(() => this.center(''), 1200); }
      }
    } else if (crossB && me.armed) { if (me.lap > 0) { me.lap--; me.maxIdx = N; } else me.armed = false; }
    if (me.armed) me.maxIdx = Math.max(me.maxIdx, i);
    me.prevIdx = i;
    me.prog = me.armed ? me.lap * N + i : i - N;
    me.flags = (drifting ? 1 : 0) | (me.turboT > 0 ? 2 : 0) | (me.grass ? 4 : 0) | (inp.brake ? 8 : 0) | (me.ramT > 0 ? 16 : 0) | (me.shieldT > 0 ? 32 : 0);
    if (me.shieldT > 0) me.shieldT -= dt;
    me.steerVis = steer; me.vf = vf; me.vl = vl;

    // effets
    if ((drifting && Math.abs(vl) > 30) || (me.grass && speed > 60)) this.emit('dust', me.x - fx * 10, me.y - fy * 10, 3, 40, 10);
    if (me.turboT > 0) this.emit('flame', me.x - fx * 14, me.y - fy * 14, 4, 25, 6);
    me.scrapeT = Math.max(0, (me.scrapeT || 0) - dt);
    const scraping = me.scrapeT > 0 && speed > 90;
    if (scraping && Math.random() < 0.5) this.emit('spark', me.x, me.y, 2, 70, 22);
    if (audio && !this.over) {
      audio.engine(vf, me.turboT > 0, true);
      audio.slide(drifting ? 0.18 : (me.grass && speed > 60 ? 0.08 : 0), speed);
      audio.scrape(scraping ? clamp(speed / 2000, 0.05, 0.18) : 0);
      audio.crowd(clamp(1 - Math.min(me.idx, T.N - me.idx) / 40, 0, 1) * 0.035);
    }
  }

  autopilot() {
    const me = this.me, T = this.track, tgt = T.pts[(me.idx + 18) % T.N];
    let d = Math.atan2(tgt[1] - me.y, tgt[0] - me.x) - me.a;
    while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    return { steer: clamp(d * 3, -1, 1), brake: false, drift: false, turbo: false, ram: false };
  }

  collideCars(me, dt) {
    for (const o of this.cars.values()) {
      if (o === me || (o.z || 0) > 6) continue;
      if (this.track.cross && o.idx != null && Math.abs(this.heightAt(me.idx) - this.heightAt(o.idx)) > 20) continue;   // l'un sur le pont, l'autre dessous
      const dx = me.x - o.x, dy = me.y - o.y, d = Math.hypot(dx, dy) || 0.01, minD = me.st.r + o.st.r;
      if (d >= minD) continue;
      const nx = dx / d, ny = dy / d, overlap = minD - d;
      me.x += nx * overlap * 0.7; me.y += ny * overlap * 0.7;
      const rvx = me.vx - o.vx, rvy = me.vy - o.vy, vn = rvx * nx + rvy * ny;
      if (vn < 0) {
        const mO = o.st.mass, mM = me.st.mass;
        const j = -(1.4) * vn * (mO / (mM + mO));
        me.vx += nx * j; me.vy += ny * j;
        me.spin += (rvx * -ny + rvy * nx) * 0.004 * (mO / mM);
        const force = -vn;
        if (force > 60) {
          this.emit('spark', (me.x + o.x) / 2, (me.y + o.y) / 2, Math.min(25, force / 10), 120, 30);
          if (audio) audio.crash(force / 350);
          this.shake = Math.max(this.shake || 0, Math.min(0.35, force / 650));
          if (force > 280) { me.joltT = Math.max(me.joltT, 0.25); this.flash('rgba(255,255,255,.25)', 0.25); }
        }
        if (me.ramT > 0) {
          send({ t: 'hit', id: o.id, vx: -nx * 520 * (mM / mO), vy: -ny * 520 * (mM / mO), spin: (Math.random() < 0.5 ? -1 : 1) * 3 });
          me.ramT = 0; this.toast(`🔨 BÉLIER sur ${esc(o.name)} !`); if (audio) audio.crash(1);
        }
      }
    }
  }
  collideObjects(me, dt) {
    for (const ob of this.objects) {
      ob.cool -= dt;
      const dx = me.x - ob.x, dy = me.y - ob.y, d = Math.hypot(dx, dy) || 0.01, minD = me.st.r + ob.r;
      if (d >= minD) continue;
      const nx = dx / d, ny = dy / d;
      const vn = me.vx * nx + me.vy * ny;
      me.x += nx * (minD - d) * 0.3; me.y += ny * (minD - d) * 0.3;
      if (vn < 0) {
        const push = (-vn) * 1.1 + 60;
        const ivx = -nx * push + me.vx * 0.5, ivy = -ny * push + me.vy * 0.5;
        me.vx *= 1 - ob.m * 0.6; me.vy *= 1 - ob.m * 0.6;
        ob.vx += ivx; ob.vy += ivy; ob.cool = 0.4; ob.spin = (Math.random() - 0.5) * 20;
        send({ t: 'imp', k: ob.k, vx: ivx, vy: ivy });
        this.emit('spark', ob.x, ob.y, 6, 60, 25); if (audio) audio.clink();
      }
    }
  }
  stepObjects(dt) {
    for (const ob of this.objects) {
      ob.x += ob.vx * dt; ob.y += ob.vy * dt;
      const f = Math.max(0, 1 - 2.2 * dt); ob.vx *= f; ob.vy *= f;
      const sp = Math.hypot(ob.vx, ob.vy);
      if (sp > 1 || ob.x !== ob.lx || ob.y !== ob.ly) { ob.idx = this.track.nearest(ob.x, ob.y, ob.idx).i; ob.h = this.heightXY(ob.x, ob.y, ob.idx); ob.lx = ob.x; ob.ly = ob.y; }   // suit le relief quand on le pousse
      ob.mesh.position.set(ob.x, ob.h, ob.y);
      if (sp > 5) { ob.mesh.rotation.z = lerp(ob.mesh.rotation.z, clamp(ob.vx / 300, -1.2, 1.2), 0.1); ob.mesh.rotation.x = lerp(ob.mesh.rotation.x, clamp(-ob.vy / 300, -1.2, 1.2), 0.1); ob.mesh.rotation.y += ob.spin * dt; }
      else { ob.mesh.rotation.z *= 0.9; ob.mesh.rotation.x *= 0.9; }
    }
  }

  // ---------- Autres voitures (interpolation) ----------
  stepOthers(dt) {
    for (const c of this.cars.values()) {
      if (c.id === myId) continue;
      // interpolation entre instantanés : on affiche les autres ~120 ms dans le passé, entre deux positions reçues
      // (courbe de Hermite avec leurs vitesses) → mouvement régulier même si les paquets arrivent par à-coups.
      // Le recul s'adapte au réseau : ~130 ms en Wi-Fi local, jusqu'à 380 ms sur une liaison internet irrégulière
      // (il grandit vite quand les paquets tardent, et redescend lentement quand la liaison se calme).
      const want = clamp(70 + (c.jit || 0) * 1.15, 120, 380); if (c.delay == null) c.delay = Math.max(130, want);
      c.delay += clamp(want - c.delay, -25 * dt, 140 * dt);
      const B = c.buf, rt = Date.now() - (c.off || 0) - c.delay, ox = c.x, oy = c.y, ovx = c.vx || 0, ovy = c.vy || 0;
      if (B && B.length >= 2 && rt > B[0].t) {
        let j = B.length - 1; while (j > 0 && B[j - 1].t > rt) j--;
        const s0 = B[Math.max(0, j - 1)], s1 = B[j];
        if (rt <= s1.t && s1 !== s0) {
          const T = (s1.t - s0.t) / 1000, u = clamp((rt - s0.t) / (s1.t - s0.t), 0, 1), u2 = u * u, u3 = u2 * u;
          const h0 = 2 * u3 - 3 * u2 + 1, h1 = u3 - 2 * u2 + u, h2 = -2 * u3 + 3 * u2, h3 = u3 - u2;
          c.x = h0 * s0.x + h1 * T * s0.vx + h2 * s1.x + h3 * T * s1.vx; c.y = h0 * s0.y + h1 * T * s0.vy + h2 * s1.y + h3 * T * s1.vy;
          c.a = angLerp(s0.a, s1.a, u); c.vx = lerp(s0.vx, s1.vx, u); c.vy = lerp(s0.vy, s1.vy, u);
        } else {                                              // rien de plus récent : on prolonge brièvement le dernier état
          const e = (rt - s1.t) / 1000, ee = Math.min(0.3, e), still = e > 0.3; c.x = s1.x + s1.vx * ee; c.y = s1.y + s1.vy * ee; c.a = s1.a; c.vx = still ? 0 : s1.vx; c.vy = still ? 0 : s1.vy;
        }
        // Anti-saut : si la position calculée fait un bond (paquet en retard, reprise après un trou), on n'affiche
        // pas le bond : l'écart est absorbé puis résorbé en ~0,3 s. La voiture glisse au lieu de se téléporter.
        if (c.rx != null) {
          const el = clamp((rt - c.rt) / 1000, 0, 0.1), jx = c.x - (c.rx + ovx * el), jy = c.y - (c.ry + ovy * el), ja = Math.atan2(Math.sin(c.a - c.ra), Math.cos(c.a - c.ra));
          if (jx * jx + jy * jy > 6) { c.ex -= jx; c.ey -= jy; }
          if (Math.abs(ja) > 0.25) c.ea -= ja;
          if (c.ex * c.ex + c.ey * c.ey > 150 * 150) { c.ex = c.ey = c.ea = 0; }   // trop loin : on recale d'un coup
        } else { c.ex = ox - c.x; c.ey = oy - c.y; c.ea = 0; if (c.ex * c.ex + c.ey * c.ey > 150 * 150) c.ex = c.ey = 0; }
        c.rx = c.x; c.ry = c.y; c.ra = c.a; c.rt = rt;
        const kd = Math.exp(-9 * dt); c.ex *= kd; c.ey *= kd; c.ea *= kd;
        c.x += c.ex; c.y += c.ey; c.a += c.ea;
      } else {
        c.rx = null;
        c.tx += c.tvx * dt; c.ty += c.tvy * dt;
        const k = 1 - Math.exp(-12 * dt);
        c.x = lerp(c.x, c.tx, k); c.y = lerp(c.y, c.ty, k); c.a = angLerp(c.a, c.ta, k);
        c.vx = c.tvx; c.vy = c.tvy;
      }
      c.idx = this.track.nearest(c.x, c.y, c.idx).i; this.stepAir(c, c.idx, Math.hypot(c.vx, c.vy), dt);
      if (c.flags & 1 || c.flags & 4) this.emit('dust', c.x, c.y, 1, 30, 8);
      if (c.flags & 2) this.emit('flame', c.x - Math.cos(c.a) * 14, c.y - Math.sin(c.a) * 14, 2, 20, 5);
      if (c.flags & 1) {
        c.skidAcc += Math.hypot(c.tvx, c.tvy) * dt;
        if (c.skidAcc > 9) { c.skidAcc = 0; this.dropSkid(c); }
      }
    }
  }

  // ---------- Boucle ----------
  loop(now) {
    if (!this.running) return;
    requestAnimationFrame(this.loop);
    let frame = Math.min(0.1, (now - this.last) / 1000); this.last = now;
    // Un pas de simulation par image affichée (découpé en pas de ~1/60 s si l'appareil est lent). Avec un pas fixe à
    // 60 Hz, un écran à 90/120 Hz ou un téléphone à ~50 images/s affichait des images sans mouvement puis des
    // images doubles : saccades visibles alors même que le rendu suivait.
    if (frame > 0.0005) { const n = Math.max(1, Math.ceil(frame * 60 - 0.25)), dt = frame / n; for (let i = 0; i < n; i++) this.tick(dt, now); }
    this.render(frame, now);
  }
  tick(dt, now) {
    // compte à rebours
    if (!this.started) {
      const remaining = (this.startAt - now) / 1000;
      const n = Math.ceil(remaining);
      if (n !== this.lastCount && n >= 1 && n <= 3) { this.lastCount = n; this.center(String(n), false); if (audio) audio.beep(440, 0.2); }
      if (remaining <= 0) { this.started = true; this.center('GO !', true); if (audio) audio.beep(880, 0.5); setTimeout(() => this.center(''), 900); if (this.me) this.me.lapStart = performance.now(); }
    }
    if (this.me) this.stepMe(dt);
    this.stepOthers(dt);
    this.stepObjects(dt);
    this.stepItems(dt);
    if (this.started && this.me && !this.me.fin) this.updateTargeting();
    if (this.darkT > 0) this.darkT -= dt;
    this.stepParticles(dt);
    if (this.me && (this.netT += dt) >= 0.05) { this.netT = 0; const me = this.me; send({ t: 's', c: Date.now(), d: [me.x, me.y, me.a, me.prog, me.vx, me.vy, me.flags] }); }
  }

  render(frame, now) {
    const me = this.me;
    // caisses d'objets : flottement et rotation
    for (const b of this.boxes) {
      if (!b.active) continue;
      b.mesh.rotation.y += 1.6 * frame;
      b.mesh.position.y = b.h + 12 + Math.sin(now * 0.003 + b.k) * 2.2;   // flotte AU-DESSUS du relief (avant : hauteur absolue → s'enfonçait dans les côtes)
    }
    // meshes
    const Ntrk = this.track.N;
    for (const c of this.cars.values()) {
      const m = c.mesh;
      const cIdx = c.id === myId ? (this.me ? this.me.idx : 0) : (((Math.round(c.prog) % Ntrk) + Ntrk) % Ntrk);
      c.dispY = c.id === myId && this.me ? this.heightXY(c.x, c.y, cIdx) : lerp(c.dispY || 0, this.track.cut ? this.heightXY(c.x, c.y, c.idx ?? cIdx) : this.heightAt(c.prog), 1 - Math.exp(-14 * frame));
      let yy = c.dispY;
      if (c.joltT > 0) { c.joltT -= frame; yy += Math.abs(Math.sin(c.joltT * 28)) * c.joltT * 4; }
      yy += c.z || 0;
      // suspension : la caisse se cabre un peu à l'accélération, plonge au freinage (amplitude faible, amortie)
      const spN = Math.hypot(c.vx, c.vy), accN = (spN - (c.spPrev ?? spN)) / Math.max(frame, 0.004); c.spPrev = spN;
      c.accS = lerp(c.accS || 0, clamp(accN, -900, 900), 1 - Math.exp(-5 * frame));
      const squat = clamp(c.accS / 5200, -0.07, 0.05);
      c.pitch = lerp(c.pitch || 0, c.air ? clamp((c.vz || 0) / 420, -0.22, 0.26) : (c.z > 0.3 ? 0.14 : squat), 1 - Math.exp(-9 * frame));
      m.position.set(c.x, yy, c.y);
      // bulle du bouclier (visible par tous)
      const shOn = c.id === myId && me ? me.shieldT > 0 : !!(c.flags & 32);
      if (shOn && !c.bubble) { c.bubble = new THREE.Mesh(Race.bubGeo || (Race.bubGeo = new THREE.SphereGeometry(1, 20, 14)), new THREE.MeshBasicMaterial({ color: 0x6fd6ff, transparent: true, opacity: 0.28, depthWrite: false })); c.bubble.scale.setScalar((c.st ? c.st.r : 14) * 1.7); this.scene.add(c.bubble); }
      if (c.bubble) { c.bubble.visible = shOn; if (shOn) { c.bubble.position.set(c.x, yy + 8, c.y); c.bubble.material.opacity = 0.24 + 0.08 * Math.sin(performance.now() / 140); } }
      const fx = Math.cos(c.a), fy = Math.sin(c.a);
      const vl = c.vx * -fy + c.vy * fx, vf = c.vx * fx + c.vy * fy;
      c.roll = lerp(c.roll, clamp(-vl * 0.0012, -0.18, 0.18), 0.15);
      m.rotation.set(c.roll, -c.a, c.pitch, 'YXZ');
      const steer = c.id === myId ? (me.steerVis || 0) : clamp(vl / 150, -1, 1);
      for (const w of m.userData.wheels) {
        w.userData.spin.rotation.z -= vf * frame / w.userData.r;
        if (w.userData.front) w.rotation.y = -steer * 0.45;
      }
      if (c.label) c.label.position.set(c.x, (c.dispY || 0) + 34, c.y);
    }
    if (me) {
      // caméra poursuite : recul et FOV liés à la vitesse, regard dans le virage, inclinaison, vibrations
      const fx = Math.cos(me.a), fy = Math.sin(me.a);
      const sp = Math.hypot(me.vx, me.vy);
      const spF = clamp(sp / 430, 0, 1.5);
      const boost = me.turboT > 0;
      // CONFORT : l'horizon doit rester calme. La voiture suit la piste au plus près, mais la caméra ne
      // prend le relief qu'à travers un filtre lent (elle « glisse » au-dessus des vallons au lieu de tanguer),
      // le champ de vision reste fixe et la caméra ne s'incline pas.
      const cf = SET.comfort;
      const mh = this.heightXY(me.x, me.y, me.idx);
      // cadrage : la voiture occupe le tiers bas de l'écran et la route devant elle reste dégagée, quel que soit le
      // gabarit du véhicule (un 4x4 haut recule et remonte la caméra) et la pente (la caméra ne s'écrase plus en côte)
      if (this.vehH == null) { const bb = new THREE.Box3().setFromObject(me.mesh); this.vehH = clamp(bb.max.y - bb.min.y - 13, 0, 14); }
      const dist = 50 + this.vehH * 0.6 + sp * (cf ? 0.02 : 0.035), tx = me.x - fx * dist, tz = me.y - fy * dist;
      const k = 1 - Math.exp(-7 * frame), ky = 1 - Math.exp(-(cf ? 2.2 : 5) * frame);
      if (this.camH == null) { this.camH = mh; this.lookH = mh; }
      // hauteur du sol sous la caméra (derrière la voiture) : évite de passer sous la piste au sommet d'une côte
      const back = this.heightAt(me.idx - dist / (this.track.L / this.track.N));
      const jz = (me.z || 0) * 0.6;
      this.camH = lerp(this.camH, Math.max(mh, back) + jz, ky); this.lookH = lerp(this.lookH, mh + jz, ky);
      this.camH = clamp(this.camH, mh + jz - 5, mh + jz + 12); this.lookH = clamp(this.lookH, mh + jz - 5, mh + jz + 5);   // le filtre lisse le relief sans jamais laisser la caméra décrocher
      const h = 31 + this.vehH * 0.8 + sp * (cf ? 0.008 : 0.016) - (boost && !cf ? 4 : 0);
      this.camPos.x = lerp(this.camPos.x, tx, k); this.camPos.z = lerp(this.camPos.z, tz, k);
      this.camPos.y = Math.max(this.camH + h, back + 12, mh + h * 0.8);
      const lookAside = cf ? 0 : (me.steerVis || 0) * clamp(sp / 300, 0, 1) * (me.drifting ? 12 : 6);
      this.camLook.x = lerp(this.camLook.x, me.x + fx * 90 - fy * lookAside, k * 1.5);
      this.camLook.y = this.lookH + 11 + this.vehH * 0.3;
      this.camLook.z = lerp(this.camLook.z, me.y + fy * 90 + fx * lookAside, k * 1.5);
      this.camera.position.copy(this.camPos);
      if (this.shake > 0) { this.shake -= frame; const sh = cf ? 0 : this.shake * 5; /* aucune secousse en mode confort */ this.camera.position.x += (Math.random() - .5) * sh; this.camera.position.y += (Math.random() - .5) * sh * 0.7; }
      this.camera.lookAt(this.camLook);
      if (!cf) {
        this.camBank = lerp(this.camBank || 0, clamp(-(me.steerVis || 0) * spF * 0.022 - (me.vl || 0) * 0.00008, -0.04, 0.04), 1 - Math.exp(-3 * frame));
        this.camera.rotateZ(this.camBank);
      }
      const fovT = cf ? 62 : (boost ? 74 : 61 + spF * 7);
      if (Math.abs(this.camera.fov - fovT) > 0.01) { this.camera.fov = lerp(this.camera.fov, fovT, 1 - Math.exp(-3.5 * frame)); this.camera.updateProjectionMatrix(); }
      this.stepSpeedLines(frame, boost ? (SET.comfort ? 0.2 : 0.45) : 0);   // lignes de vitesse réservées au turbo
      Race.olaT.value += frame;
      this.env.update(frame, this.camera, me.x, me.y);

      // HUD
      this.hudT = (this.hudT || 0) + frame;
      if (this.hudT > 0.08) {
        this.hudT = 0;
        const H = this.hudC || (this.hudC = {}), put = (id, v, html) => { if (H[id] !== v) { H[id] = v; $(id)[html ? 'innerHTML' : 'textContent'] = v; } };
        put('speed', `${Math.round(Math.abs(me.vf || 0) * 0.5)}<small> km/h</small>`, true);
        // voile sombre des bords : jamais sur téléphone (un calque plein écran par-dessus le jeu coûte cher), sauf délestage
        const vig = +Math.max(SET.comfort || isTouch ? 0 : clamp((spF - 0.6) * 0.8, 0, 0.45) + (boost ? 0.1 : 0), this.darkT > 0 ? 0.3 + this.darkT * 0.2 : 0).toFixed(2);
        if (this.fxv && H.vig !== vig) { H.vig = vig; this.fxv.style.opacity = vig; this.fxv.style.display = vig > 0 ? '' : 'none'; }
        put('lap', `${Math.min(me.lap + 1, this.laps)} / ${this.laps}`);
        put('time', this.started ? fmt(now - this.startAt) : '0:00.0');
        const bars = $('gauge').children;
        for (let i = 0; i < 2; i++) { const f = Math.round(clamp(me.gauge - i, 0, 1) * 50) / 50; if (H['g' + i] !== f) { H['g' + i] = f; bars[i].firstChild.style.width = f * 100 + '%'; bars[i].classList.toggle('full', f >= 1); } }
        // classement
        const list = [...this.cars.values()].sort((a, b) => {
          const pa = this.places.get(a.id), pb = this.places.get(b.id);
          if (pa && pb) return pa - pb; if (pa) return -1; if (pb) return 1;
          return b.prog - a.prog;
        });
        const pos = list.indexOf(me) + 1;
        put('pos', `${ordinal(pos)}<span style="font-size:.6em;opacity:.6">/${list.length}</span>`, true);
        if ((this.miniN = (this.miniN | 0) + 1) % 2 === 0) this.drawMini();
      }
    }
    if (!me) this.env.update(frame, this.camera, this.camera.position.x, this.camera.position.z);
    this.adaptQuality(frame);
    if (Q.shadow && Q.tier !== 'high') { this.renderer.shadowMap.autoUpdate = false; this.renderer.shadowMap.needsUpdate = (this.frameN = (this.frameN | 0) + 1) % 2 === 0; }   // qualité moyenne : ombres recalculées une image sur deux
    this.renderer.render(this.scene, this.camera);
  }

  // résolution dynamique : si l'appareil peine, on réduit la définition plutôt que la fluidité
  adaptQuality(frame) {
    this.fpsAcc = (this.fpsAcc || 0) + frame; this.fpsN = (this.fpsN || 0) + 1;
    if (this.fpsAcc < 2) return;
    const avg = this.fpsAcc / this.fpsN; this.fpsAcc = 0; this.fpsN = 0;
    // Changer la définition recrée les tampons d'image : c'est un à-coup en soi. On le fait donc rarement : jamais dans
    // les premières secondes, seulement après 2 mesures lentes de suite, puis plus rien pendant 10 s ; on ne remonte
    // qu'après 12 s de fluidité parfaite.
    const n = this.aqN = (this.aqN || 0) + 1; if (n < 3) return;
    this.aqSlow = avg > 1 / 45 ? (this.aqSlow || 0) + 1 : 0; this.aqFast = avg < 1 / 57 ? (this.aqFast || 0) + 1 : 0;
    const cur = this.renderer.getPixelRatio(), MIN = 0.7, set = v => { this.renderer.setPixelRatio(v); this.renderer.setSize(innerWidth, innerHeight, false); this.aqWait = n + 5; this.aqSlow = this.aqFast = 0; };
    if (this.aqTry && n >= this.aqTry.at) {   // la baisse n'a rien apporté (appareil bridé à 30 images/s, ou limité par le processeur) :
      const t = this.aqTry; this.aqTry = null;   // on rétablit la définition et on n'y touche plus
      if (avg > t.avg * 0.92) { set(t.cur); this.aqLock = true; return; }
    }
    if (n < (this.aqWait || 0)) return;
    if (this.aqSlow >= 2 && cur > MIN && !this.aqLock) { this.aqTry = { avg, cur, at: n + 2 }; set(Math.max(MIN, cur * clamp(Math.sqrt(1 / 52 / avg), 0.6, 0.93))); }
    else if (this.aqFast >= 6 && cur < Q.dpr && !this.aqLock) set(Math.min(Q.dpr, cur + 0.2));
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    $('rotate').style.display = (isTouch && h > w && phase === 'race') ? 'flex' : 'none';
  }
  end() { this.over = true; if (audio) audio.stop(); $('rotate').style.display = 'none'; }
  dispose() {
    this.running = false; removeEventListener('resize', this.onResize);
    this.end();
    this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(mm => { if (mm.map) mm.map.dispose(); mm.dispose(); }); } });
    this.renderer.renderLists.dispose();
  }
}

// Boucle de l'aperçu (écran d'accueil)
(function previewLoop() { requestAnimationFrame(previewLoop); if (phase === 'join') preview.frame(); })();

connect();
