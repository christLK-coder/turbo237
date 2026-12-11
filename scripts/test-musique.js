// mesure objective des niveaux : rendu hors ligne (OfflineAudioContext) de chaque musique → crête et niveau moyen (dBFS)
const { chromium } = require('playwright-core'); const { spawn } = require('child_process');
(async () => {
  const proj = process.argv[2], PORT = 3143;
  const srv = spawn(process.execPath, ['server.js', String(PORT)], { cwd: proj, stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
  try {
    const page = await b.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(`http://localhost:${PORT}/`); await page.waitForTimeout(1500);
    const res = await page.evaluate(async () => {
      const { makeMusic } = await import('./music.js'); const out = {};
      for (const name of ['menu', 'race']) {
        const SR = 44100, DUR = 40, ctx = new OfflineAudioContext(1, SR * DUR, SR);
        const m = makeMusic(ctx, ctx.destination); m.volume(0.5 * 2.4 * 0.5 * 0.6);   // réglages par défaut : musique 50 %, volume 50 %
        m.play(name); m.schedule(DUR - 0.5);
        const buf = await ctx.startRendering(), d = buf.getChannelData(0);
        let peak = 0, sum = 0, n = 0; for (let i = SR * 3; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; sum += d[i] * d[i]; n++; }
        // énergie par bande (grave < 250 Hz, médium, aigu > 3 kHz) par filtrage simple à un pôle
        let lo = 0, hi = 0, yl = 0, yh = 0, pl = 0; const al = 1 - Math.exp(-2 * Math.PI * 250 / SR), ah = 1 - Math.exp(-2 * Math.PI * 3000 / SR);
        for (let i = SR * 3; i < d.length; i++) { yl += al * (d[i] - yl); lo += yl * yl; pl += ah * (d[i] - pl); const h = d[i] - pl; hi += h * h; }
        const db = x => +(20 * Math.log10(Math.max(x, 1e-9))).toFixed(1);
        out[name] = { crete_dBFS: db(peak), moyen_dBFS: db(Math.sqrt(sum / n)), grave_dB: db(Math.sqrt(lo / n)), aigu_dB: db(Math.sqrt(hi / n)), boucle_s: name === 'menu' ? +(8 * 4 * 60 / 88).toFixed(1) : +(16 * 4 * 60 / 120).toFixed(1) };
        const full = new OfflineAudioContext(1, SR * 10, SR), m2 = makeMusic(full, full.destination); m2.volume(1 * 2.4 * 1 * 0.6); m2.play(name); m2.schedule(9.5);
        const d2 = (await full.startRendering()).getChannelData(0); let pk = 0; for (const v of d2) pk = Math.max(pk, Math.abs(v)); out[name].crete_tout_a_fond_dBFS = db(pk);
      }
      return out;
    });
    console.log(JSON.stringify(res, null, 1)); console.log('ERREURS', JSON.stringify(errors));
  } catch (e) { console.log('ECHEC', e.message); } finally { await b.close(); srv.kill(); }
})();
