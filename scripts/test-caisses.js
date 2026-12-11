// vérifie le ramassage des caisses cadeaux sur tout le tour (vrai serveur, vraie boucle de jeu)
const { chromium } = require('playwright-core'); const { spawn } = require('child_process');
(async () => {
  const proj = process.argv[2], PORT = 3139;
  const srv = spawn(process.execPath, ['server.js', String(PORT)], { cwd: proj, stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  const errors = [];
  try {
    const page = await b.newPage({ viewport: { width: 640, height: 360 } });
    page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
    await page.goto(`http://localhost:${PORT}/?q=low`);
    await page.fill('#name', 'Test'); await page.click('#joinBtn'); await page.waitForSelector('#s-lobby:not(.hidden)');
    await page.click('#startBtn'); await page.waitForFunction(() => window.race && window.race.started, null, { timeout: 30000 });
    // 1) couverture géométrique : en traversant une rangée à n'importe quelle position latérale, touche-t-on une caisse ?
    const cover = await page.evaluate(() => {
      const r = window.race, T = r.track, me = r.me, R = me.st.r + 16, half = T.w / 2, holes = [];
      for (let row = 0; row < T.boxes.length / 4; row++) {
        const bs = T.boxes.slice(row * 4, row * 4 + 4), i = T.nearest(bs[0].x, bs[0].y).i, p = T.pts[i], d = T.dir[i];
        for (let lat = -half; lat <= half; lat += 2) { const x = p[0] - d[1] * lat, y = p[1] + d[0] * lat; if (!bs.some(q => Math.hypot(q.x - x, q.y - y) < R)) holes.push([row, lat]); }
      }
      return { rayon: R, nbCaisses: T.boxes.length, trous: holes.length, exemples: holes.slice(0, 6), boxY: r.boxes.slice(0, 32).map(q => +(q.mesh.position.y - r.heightAt(T.nearest(q.x, q.y).i)).toFixed(1)).filter((v, k) => k % 4 === 0) };
    });
    console.log('COUVERTURE', JSON.stringify(cover));
    // 2) ramassage réel de chaque caisse
    const n = cover.nbCaisses; let ok = 0; const fails = [];
    for (let k = 0; k < n; k++) {
      await page.evaluate(k => { const r = window.race, q = r.boxes[k], me = r.me, T = r.track, i = T.nearest(q.x, q.y).i, d = T.dir[i]; me.x = q.x; me.y = q.y; me.a = Math.atan2(d[1], d[0]); me.vx = me.vy = 0; me.idx = i; }, k);
      try { await page.waitForFunction(() => !!window.race.item, null, { timeout: 2500 }); ok++; } catch { fails.push(k); }
      const st = await page.evaluate(k => { const r = window.race, q = r.boxes[k]; const s = { item: r.item, visible: q.mesh.visible, active: q.active }; r.useItem(); return s; }, k);
      if (st.visible) fails.push('visible' + k);
      await page.waitForTimeout(120);
    }
    console.log('RAMASSAGE', JSON.stringify({ ok, total: n, fails }));
    // 3) en tenant déjà un objet : la caisse suivante ne doit PAS être consommée
    const held = await page.evaluate(async () => {
      const r = window.race; await new Promise(res => setTimeout(res, 10500));           // réapparition des caisses
      const put = k => { const q = r.boxes[k]; r.me.x = q.x; r.me.y = q.y; r.me.vx = r.me.vy = 0; };
      put(0); await new Promise(res => setTimeout(res, 700)); const first = r.item;
      put(5); await new Promise(res => setTimeout(res, 700));
      return { first, stillSame: r.item === first, box5Active: r.boxes[5].active, box5Visible: r.boxes[5].mesh.visible, box0Visible: r.boxes[0].mesh.visible };
    });
    console.log('OBJET_EN_MAIN', JSON.stringify(held));
  } catch (e) { console.log('ECHEC', e.message); } finally { console.log('ERREURS', JSON.stringify(errors)); await b.close(); srv.kill(); }
})();
