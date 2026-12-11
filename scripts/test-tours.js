// Outil de dev : sur chaque circuit, le pilote automatique du client boucle-t-il un tour ? + images/seconde et charge.
// Usage : node test-tours.js <dossier du projet> [low|medium|high] [liste de circuits ex. 0,3,5] [nb IA=3]
const { chromium } = require('playwright-core'); const { spawn } = require('child_process');
(async () => {
  const proj = process.argv[2], q = process.argv[3] || 'medium', list = (process.argv[4] || '0,1,2,3,4,5').split(','), bots = process.argv[5] || '3', PORT = 3148;
  for (const tid of list) {
    const srv = spawn(process.execPath, ['server.js', String(PORT)], { cwd: proj, stdio: 'ignore' });
    await new Promise(r => setTimeout(r, 1200));
    const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
    const errors = [];
    try {
      const page = await b.newPage({ viewport: { width: 1280, height: 720 } });
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(`http://localhost:${PORT}/?q=${q}`); await page.waitForTimeout(2000);
      await page.fill('#name', 'Test'); await page.click('#joinBtn'); await page.waitForSelector('#s-lobby:not(.hidden)');
      await page.selectOption('#selTrack', tid); await page.selectOption('#selBots', bots); await page.waitForTimeout(500);
      await page.click('#startBtn'); await page.waitForFunction(() => window.race && window.race.started, null, { timeout: 60000 });
      const res = await page.evaluate(async () => {
        const r = window.race, T = r.track, me = r.me; r.autoDrive = true;
        let frames = 0, maxOff = 0, worst = 0, last = performance.now(), sauts = 0, wasAir = false; const t0 = last, need = T.L / 330 * 1000 + 9000;
        while (performance.now() - t0 < need && me.lap < 1) { await new Promise(res => requestAnimationFrame(res)); const n = performance.now(); worst = Math.max(worst, n - last); last = n; frames++;
          maxOff = Math.max(maxOff, T.nearest(me.x, me.y, me.idx).d); if (me.air && !wasAir) sauts++; wasAir = me.air; }
        const sec = (performance.now() - t0) / 1000, info = r.renderer.info.render;
        return { circuit: T.name, tourBoucle: me.lap >= 1, duree_s: +sec.toFixed(1), ips: +(frames / sec).toFixed(1), pireImage_ms: Math.round(worst), ecartMaxAuCentre: Math.round(maxOff), demiLargeur: T.w / 2, sauts, triangles: info.triangles, appels: info.calls, voitures: r.cars.size, qualite: r.Q ? r.Q.tier : '?' };
      });
      console.log(JSON.stringify(res), 'ERREURS', JSON.stringify(errors));
    } catch (e) { console.log('ECHEC circuit', tid, e.message, JSON.stringify(errors)); } finally { await b.close(); srv.kill(); await new Promise(r => setTimeout(r, 500)); }
  }
})();
