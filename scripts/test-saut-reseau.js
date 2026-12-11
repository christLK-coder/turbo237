// Outil de dev : le saut d'un joueur est-il bien vu par un autre joueur ? (2 navigateurs sur le même serveur)
// Usage : node test-saut-reseau.js <dossier du projet>   (prérequis : playwright-core + Chrome, comme capture.js)
const { chromium } = require('playwright-core'); const { spawn } = require('child_process');
(async () => {
  const proj = process.argv[2], PORT = 3147;
  const srv = spawn(process.execPath, ['server.js', String(PORT)], { cwd: proj, stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  const errors = [];
  try {
    const mk = async n => { const pg = await b.newPage({ viewport: { width: 800, height: 450 } }); pg.on('pageerror', e => errors.push(n + ' ' + e.message)); await pg.goto(`http://localhost:${PORT}/?q=low`); await pg.waitForTimeout(2000); await pg.fill('#name', n); await pg.click('#joinBtn'); await pg.waitForSelector('#s-lobby:not(.hidden)'); return pg; };
    const A = await mk('Alice'), B = await mk('Bob');
    await A.click('#startBtn');
    for (const p of [A, B]) await p.waitForFunction(() => window.race && window.race.started, null, { timeout: 40000 });
    const idA = await A.evaluate(() => window.race.me.id);
    const watch = B.evaluate(async idA => { const r = window.race; let maxZ = 0, airFrames = 0, frames = 0; const t0 = performance.now();
      while (performance.now() - t0 < 5000) { await new Promise(res => requestAnimationFrame(res)); const c = r.cars.get(idA); frames++; if (c) { maxZ = Math.max(maxZ, c.z || 0); if (c.air) airFrames++; } }
      return { hauteurMaxVueParBob: +maxZ.toFixed(1), imagesEnVol: airFrames, images: frames }; }, idA);
    const own = await A.evaluate(async () => { const r = window.race, T = r.track, me = r.me, rp = T.ramps[0], N = T.N, i = ((rp.i0 - 22) % N + N) % N, p = T.pts[i], d = T.dir[i];
      me.x = p[0]; me.y = p[1]; me.a = Math.atan2(d[1], d[0]); me.vx = d[0] * 400; me.vy = d[1] * 400; me.idx = i; me.z = 0; me.vz = 0; me.air = false; me.gPrev = 0; r.autoDrive = true;
      let maxZ = 0; const t0 = performance.now(); while (performance.now() - t0 < 4000) { await new Promise(res => requestAnimationFrame(res)); maxZ = Math.max(maxZ, me.z || 0); } return +maxZ.toFixed(1); });
    console.log('hauteur max chez Alice (qui saute)', own, '|', JSON.stringify(await watch));
  } catch (e) { console.log('ECHEC', e.message); } finally { console.log('ERREURS', JSON.stringify(errors)); await b.close(); srv.kill(); }
})();
