// mesure le tangage de la caméra sur un tour simulé à vitesse constante
const { chromium } = require('playwright-core'); const { spawn } = require('child_process');
(async () => {
  const proj = process.argv[2], PORT = 3138;
  const srv = spawn(process.execPath, ['server.js', String(PORT)], { cwd: proj, stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  const errors = [];
  try {
    const page = await b.newPage({ viewport: { width: 640, height: 360 } });
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
    await page.goto(`http://localhost:${PORT}/?q=low`);
    await page.fill('#name', 'Test'); await page.click('#joinBtn'); await page.waitForSelector('#s-lobby:not(.hidden)');
    const ui = await page.evaluate(() => ({ vol: document.getElementById('vol').value, comfort: document.getElementById('comfort').checked, mute: !!document.getElementById('muteBtn') }));
    console.log('UI', JSON.stringify(ui));
    await page.click('#startBtn'); await page.waitForFunction(() => window.race && window.race.started, null, { timeout: 30000 });
    for (const comfort of [true, false]) {
      await page.evaluate(c => { const el = document.getElementById('comfort'); if (el.checked !== c) el.click(); }, comfort);
      const r = await page.evaluate(() => {
        const r = window.race, T = r.track, N = T.N, me = r.me; r.running = false;
        const v = 400, dt = 1 / 60, step = v * dt / (T.L / N);
        let f = 0, prev = null, maxRate = 0, min = 9, max = -9, sumAbs = 0, n = 0, minClear = 99, maxCarOff = 0;
        const dir = new (r.camera.position.constructor)();
        for (let k = 0; k < N / step + 120; k++) {
          f += step; const i = Math.floor(f) % N, t = f - Math.floor(f), j = (i + 1) % N, p = T.pts[i], q = T.pts[j], d = T.dir[i];
          me.x = p[0] + (q[0] - p[0]) * t; me.y = p[1] + (q[1] - p[1]) * t; me.a = Math.atan2(d[1], d[0]); me.vx = d[0] * v; me.vy = d[1] * v;
          me.idx = T.nearest(me.x, me.y, i).i; me.turboT = 0;
          r.render(dt, performance.now());
          if (k < 120) continue;            // laisse la caméra se stabiliser
          r.camera.getWorldDirection(dir); const pitch = Math.asin(dir.y) * 180 / Math.PI;
          if (prev != null) { const rate = Math.abs(pitch - prev) / dt; maxRate = Math.max(maxRate, rate); sumAbs += rate; n++; }
          prev = pitch; min = Math.min(min, pitch); max = Math.max(max, pitch);
          const ci = T.nearest(r.camera.position.x, r.camera.position.z).i; minClear = Math.min(minClear, r.camera.position.y - T.height[ci]);
          maxCarOff = Math.max(maxCarOff, Math.abs(me.mesh.position.y - r.heightXY(me.x, me.y, me.idx)));
        }
        r.running = true;
        return { pitchMin: +min.toFixed(2), pitchMax: +max.toFixed(2), maxPitchRateDegPerS: +maxRate.toFixed(2), meanRate: +(sumAbs / n).toFixed(2), minCamClearance: +minClear.toFixed(1), fov: r.camera.fov, carOffRoad: +maxCarOff.toFixed(3) };
      });
      console.log(comfort ? 'CONFORT ' : 'NORMAL  ', JSON.stringify(r));
    }
  } catch (e) { console.log('ECHEC', e.message); } finally { console.log('ERREURS', JSON.stringify(errors)); await b.close(); srv.kill(); }
})();
