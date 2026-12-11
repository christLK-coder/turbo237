// Outil de dev : traverse le raccourci de la Forêt de Mbalmayo (cap verrouillé sur le couloir, puis cap dévié pour
// tester les murets) et vérifie : sortie atteinte, écart latéral borné, hauteur sans à-coup, progression correcte.
// Usage : node test-raccourci.js <dossier du projet>
const { chromium } = require('playwright-core'); const { spawn } = require('child_process');
(async () => {
  const proj = process.argv[2], PORT = 3154;
  const srv = spawn(process.execPath, ['server.js', String(PORT)], { cwd: proj, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }); const errors = [];
  try {
    const page = await b.newPage({ viewport: { width: 640, height: 360 } }); page.on('pageerror', e => errors.push(e.message));
    await page.goto(`http://localhost:${PORT}/?q=low`); await page.waitForTimeout(2000);
    await page.fill('#name', 'Moi'); await page.click('#joinBtn'); await page.waitForSelector('#s-lobby:not(.hidden)');
    await page.selectOption('#selTrack', '4'); await page.waitForTimeout(400); await page.click('#startBtn'); await page.waitForFunction(() => window.race && window.race.started, null, { timeout: 60000 });
    for (const dev of [0, 0.35]) {
      const r = await page.evaluate(async dev => { const R = window.race, T = R.track, C = T.cut, me = R.me, ang = Math.atan2(C.uy, C.ux);
        const i = (C.i0 - 12 + T.N) % T.N, p = T.pts[i]; me.x = p[0]; me.y = p[1]; me.idx = i; me.prevIdx = i; me.armed = true; me.lap = 0; me.a = Math.atan2(T.dir[i][1], T.dir[i][0]); me.vx = T.dir[i][0] * 300; me.vy = T.dir[i][1] * 300;
        R.autopilot = () => ({ steer: 0, brake: false, drift: false, turbo: false, ram: false, gas: true, up: true, accel: true });
        R.autoDrive = true; let maxL = 0, maxStep = 0, ph = null, tMax = 0, grass = 0, n = 0, inCorr = 0; const t0 = performance.now(), prog0 = me.prog;
        while (performance.now() - t0 < 9000) { await new Promise(r => requestAnimationFrame(r));
          const ct = T.cutAt(me.x, me.y, T.nearest(me.x, me.y, me.idx).d);
          me.a = ang + (ct && ct.t > 0.3 && ct.t < 0.6 ? dev : 0);
          if (ct && ct.k >= 1) { inCorr++; maxL = Math.max(maxL, Math.abs(ct.l)); if (me.grass) grass++; }
          const h = R.heightXY(me.x, me.y, me.idx); if (ph != null) maxStep = Math.max(maxStep, Math.abs(h - ph)); ph = h; n++;
          if (ct) tMax = Math.max(tMax, ct.t); if (me.idx > C.i1 + 3 && me.idx < C.i1 + 60) break; }
        return { deviation: dev, sorti: me.idx > C.i1, idx: me.idx, i1: C.i1, tMax: +tMax.toFixed(2), ecartLateralMax: Math.round(maxL), demiLargeurCouloir: C.w, sautHauteurMaxParImage: +maxStep.toFixed(2), imagesDansCouloir: inCorr, imagesHerbe: grass, progAvant: Math.round(prog0), progApres: Math.round(me.prog), duree_s: +((performance.now() - t0) / 1000).toFixed(1), vitesse: Math.round(Math.hypot(me.vx, me.vy)) }; }, dev);
      console.log(JSON.stringify(r));
    }
  } catch (e) { console.log('ECHEC', e.message); } finally { console.log('ERREURS', JSON.stringify(errors)); await b.close(); srv.kill(); }
})();
