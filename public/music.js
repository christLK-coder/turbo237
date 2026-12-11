// Musique du jeu : entièrement synthétisée dans le navigateur (aucun fichier audio, fonctionne hors ligne).
// Compositions originales du projet. Timbres ronds (sinus / triangle, filtre passe-bas), niveau bas :
// la musique accompagne, elle ne doit jamais fatiguer.
//   menu   : ballade douce (ré majeur, 88 bpm)
//   course : groove chaloupé à guitares et balafon (la majeur, 120 bpm)
const N = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const hz = (name, oct) => 440 * Math.pow(2, (N[name] - 9) / 12 + (oct - 4));
const CH = {                       // accords : fondamentale + notes (demi-tons)
  A: ['A', [0, 4, 7]], D: ['D', [0, 4, 7]], E: ['E', [0, 4, 7]], 'F#m': ['F#', [0, 3, 7]],
  Bm: ['B', [0, 3, 7]], G: ['G', [0, 4, 7]],
};
// mélodies : une chaîne de 16 pas par mesure ; chiffre = degré de la gamme pentatonique majeure du morceau
// (0 = tonique, 5 = octave…), « . » = silence, « - » = note tenue
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
const SONGS = {
  menu: {
    bpm: 88, key: 'D', oct: 4, swing: 0.1,
    chords: ['D', 'D', 'Bm', 'Bm', 'G', 'G', 'A', 'A'],
    bass: 'x.....x...x.....',
    kick: 'x.......x.......', shaker: '..x...x...x...x.', shVol: 0.02, kickVol: 0.10,
    arp: '0.1.2.1.0.1.2.1.', arpVol: 0.07,
    lead: ['4...-...3...2...', '2...-.......1...', '2...-...3...4...', '3...-...........', '5...-...4...3...', '3...-.......2...', '1...-...2...3...', '2...-...........'],
    leadVol: 0.11,
  },
  race: {
    bpm: 120, key: 'A', oct: 4, swing: 0.16,
    chords: ['A', 'A', 'D', 'D', 'F#m', 'D', 'E', 'E', 'A', 'A', 'D', 'D', 'F#m', 'D', 'E', 'E'],
    bass: 'x..x..x.x..x..x.',
    kick: 'x...x...x...x...', shaker: '..x...x...x...x.', shVol: 0.03, kickVol: 0.12,
    arp: '0.21.02.1.20.12.', arpVol: 0.075,
    lead: ['3.4.5...4.3.2...', '3...-...2.3.....', '4.5.6...5.4.3...', '4...-...3.4.....', '5.5.4.3.4...-...', '3.4.5...6...-...', '5...4...3...2...', '3...-...........',
           '5...6.5.4...3...', '5...-...4.5.....', '6...7.6.5...4...', '6...-...5.6.....', '7.6.5.4.5...-...', '5.6.7...8...-...', '7...6...5...4...', '5...-...........'],
    leadVol: 0.11,
  },
};

export function makeMusic(ctx, dest) {
  const out = ctx.createGain(); out.gain.value = 0;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4200; lp.Q.value = 0.2;
  lp.connect(out); out.connect(dest);
  const nb = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.25), ctx.sampleRate);
  { const d = nb.getChannelData(0); let s = 1234567; for (let i = 0; i < d.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = s / 0x3fffffff - 1; } }

  const tone = (t, f, dur, vol, type, atk = 0.006) => {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = f;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    o.connect(g); g.connect(lp); o.start(t); o.stop(t + dur + 0.02);
  };
  const balafon = (t, f, dur, vol) => { tone(t, f, dur, vol, 'sine'); tone(t, f * 4, 0.07, vol * 0.22, 'sine', 0.002); tone(t, f * 2, dur * 0.5, vol * 0.2, 'triangle'); };
  const guitar = (t, f, vol) => { tone(t, f, 0.22, vol, 'triangle', 0.004); };
  const bassNote = (t, f, dur, vol) => { tone(t, f, dur, vol, 'sine', 0.012); tone(t, f * 2, dur * 0.6, vol * 0.18, 'triangle', 0.012); };
  const kick = (t, vol) => {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(105, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.12);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.2);
    o.connect(g); g.connect(lp); o.start(t); o.stop(t + 0.22);
  };
  const shaker = (t, vol) => {
    const s = ctx.createBufferSource(); s.buffer = nb;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 5200; f.Q.value = 0.8;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.06);
    s.connect(f); f.connect(g); g.connect(lp); s.start(t); s.stop(t + 0.08);
  };

  let song = null, step = 0, nextT = 0, timer = null, vol = 0.35;
  function playStep(S, i, t) {
    const bar = Math.floor(i / 16) % S.chords.length, st = i % 16, [root, tri] = CH[S.chords[bar]];
    if (S.kick[st] === 'x') kick(t, S.kickVol);
    if (S.shaker[st] === 'x') shaker(t, S.shVol);
    if (S.bass[st] === 'x') { const alt = st === 8 || st === 11 ? 7 : 0; bassNote(t, hz(root, 2) * Math.pow(2, alt / 12), 0.32, 0.11); }
    const a = S.arp[st]; if (a !== '.') guitar(t, hz(root, 4) * Math.pow(2, tri[+a] / 12), S.arpVol);
    const line = S.lead[bar % S.lead.length], c = line[st];
    if (c !== '.' && c !== '-') {
      let len = 1; while (st + len < 16 && line[st + len] === '-') len++; while (st + len < 16 && line[st + len] === '.' && len < 4) len++;
      balafon(t, hz(S.key, S.oct) * Math.pow(2, PENTA[+c] / 12), 0.16 + len * 0.09, S.leadVol);
    }
  }
  // programme tous les pas jusqu'à l'instant « until »
  function schedule(until) {
    if (!song) return;
    const S = SONGS[song], dt = 60 / S.bpm / 4;
    while (nextT < until) { playStep(S, step, nextT + (step % 2 ? dt * S.swing : 0)); step++; nextT += dt; }
  }
  return {
    schedule,
    play(name) {
      if (song === name) return;
      song = SONGS[name] ? name : null; step = 0; nextT = ctx.currentTime + 0.12;
      out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(song ? vol : 0, ctx.currentTime, 0.4);
      if (!timer && typeof setInterval !== 'undefined' && !ctx.startRendering) timer = setInterval(() => { if (ctx.state === 'running') schedule(ctx.currentTime + 0.25); else nextT = Math.max(nextT, ctx.currentTime + 0.1); }, 60);
    },
    stop() { song = null; out.gain.setTargetAtTime(0, ctx.currentTime, 0.3); },
    volume(v) { vol = v; if (song) out.gain.setTargetAtTime(v, ctx.currentTime, 0.1); },
    get song() { return song; },
  };
}
