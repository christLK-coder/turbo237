// test du saut : la voiture (pilote automatique, vraie boucle de jeu) passe les tremplins ; on enregistre la hauteur
const { chromium } = require('playwright-core'); const { spawn } = require('child_process'); const fs = require('fs');
(async () => {
  const proj = process.argv[2], out = process.argv[3], PORT = 3140;
  const srv = spawn(process.execPath, ['server.js', String(PORT)], { cwd: proj, stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  const errors = [];
  try {
    const page = await b.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
    await page.goto(`http://localhost:${PORT}/?q=medium`);
    await page.fill('#name', 'Test'); await page.click('#joinBtn'); await page.waitForSelector('#s-lobby:not(.hidden)');
    await page.waitForTimeout(2000); const TID = process.argv[4] || '0'; await page.selectOption('#selTrack', TID); await page.waitForTimeout(400); await page.click('#startBtn'); await page.waitForFunction(() => window.race && window.race.started, null, { timeout: 30000 });
    const NR = await page.evaluate(() => window.race.track.ramps.length);
    for (const [ri, name] of Array.from({ length: NR }, (_, k) => [k, 'c' + TID + '_tremplin' + (k + 1)])) {
      const res = await page.evaluate(async ri => {
        const r = window.race, T = r.track, me = r.me, rp = T.ramps[ri], N = T.N;
        const i = ((rp.i0 - 22) % N + N) % N, p = T.pts[i], d = T.dir[i];
        me.x = p[0]; me.y = p[1]; me.a = Math.atan2(d[1], d[0]); me.vx = d[0] * 400; me.vy = d[1] * 400; me.idx = i; me.z = 0; me.vz = 0; me.air = false; me.gPrev = 0;
        r.autoDrive = true; const g0 = me.gauge;
        let maxZ = 0, airT = 0, t0 = performance.now(), took = -1, land = -1, shots = [], last = 0, offRoad = false, landLat = 0;
        while (performance.now() - t0 < 3500) {
          await new Promise(res => requestAnimationFrame(res));
          maxZ = Math.max(maxZ, me.z || 0);
          if (me.air && took < 0) took = me.idx;
          if (me.air) { airT = me.airT; if (T.nearest(me.x, me.y, me.idx).d > T.w / 2) offRoad = true; }
          if (!me.air && took >= 0 && land < 0) { land = me.idx; landLat = T.nearest(me.x, me.y, me.idx).d; }
          if (me.air && me.airT > 0.35 && !last) { last = 1; shots.push(r.renderer.domElement.toDataURL('image/jpeg', 0.9)); }
        }
        r.autoDrive = false;
        return { lip: rp.lip, rampIdx: rp.i0, maxZ: +maxZ.toFixed(1), airT: +airT.toFixed(2), decollage: took, atterrissage: land, ecartCentreAtterrissage: +landLat.toFixed(0), horsPisteEnVol: offRoad, gaugeGain: +(me.gauge - g0).toFixed(2), shot: shots[0] };
      }, ri);
      if (res.shot) fs.writeFileSync(require('path').join(out, name + '.jpg'), Buffer.from(res.shot.split(',')[1], 'base64')); delete res.shot;
      console.log(name, JSON.stringify(res));
    }
  } catch (e) { console.log('ECHEC', e.message); } finally { console.log('ERREURS', JSON.stringify(errors)); await b.close(); srv.kill(); }
})();
