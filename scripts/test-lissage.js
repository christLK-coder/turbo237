// Outil de dev : régularité du mouvement d'un autre joueur vu à l'écran (2 navigateurs). On compare, image par image,
// la vitesse apparente de sa voiture à sa vitesse réelle : plus l'écart-type est bas, plus le mouvement est lisse.
// Usage : node test-lissage.js <dossier du projet>
const { chromium } = require('playwright-core'); const { spawn } = require('child_process');
(async () => {
  const proj = process.argv[2], PORT = 3151;
  const srv = spawn(process.execPath, ['server.js', String(PORT)], { cwd: proj, stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  const errors = [];
  try {
    const mk = async n => { const pg = await b.newPage({ viewport: { width: 640, height: 360 } }); pg.on('pageerror', e => errors.push(n + ' ' + e.message)); await pg.goto(`http://localhost:${PORT}/?q=low`); await pg.waitForTimeout(2000); await pg.fill('#name', n); await pg.click('#joinBtn'); await pg.waitForSelector('#s-lobby:not(.hidden)'); return pg; };
    const A = await mk('Alice'), B = await mk('Bob');
    await A.click('#startBtn');
    for (const p of [A, B]) await p.waitForFunction(() => window.race && window.race.started, null, { timeout: 40000 });
    await A.evaluate(() => { window.race.autoDrive = true; }); await B.waitForTimeout(4000);
    const idA = await A.evaluate(() => window.race.me.id);
    const res = await B.evaluate(async idA => { const r = window.race, c = r.cars.get(idA); let px = c.x, py = c.y, pt = performance.now(), rel = [], back = 0, n = 0; const t0 = pt;
      while (performance.now() - t0 < 12000) { await new Promise(res => requestAnimationFrame(res)); const t = performance.now(), dt = (t - pt) / 1000; if (dt < 0.004) continue;
        const dx = c.x - px, dy = c.y - py, v = Math.hypot(c.vx, c.vy); if (v > 150) { const along = (dx * c.vx + dy * c.vy) / v / dt; rel.push(along / v); if (along < 0) back++; n++; } px = c.x; py = c.y; pt = t; }
      const m = rel.reduce((a, b) => a + b, 0) / rel.length, sd = Math.sqrt(rel.reduce((a, b) => a + (b - m) ** 2, 0) / rel.length);
      return { images: n, vitesseApparenteMoyenne: +m.toFixed(3), ecartType: +sd.toFixed(3), reculs: back, min: +Math.min(...rel).toFixed(2), max: +Math.max(...rel).toFixed(2) }; }, idA);
    console.log(JSON.stringify(res));
  } catch (e) { console.log('ECHEC', e.message); } finally { console.log('ERREURS', JSON.stringify(errors)); await b.close(); srv.kill(); }
})();
