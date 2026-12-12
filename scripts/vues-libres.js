// Vues libres : node libre.js <projet> <dossier> <circuit> — photographie les mares et un bâtiment de près
const { chromium } = require('playwright-core'); const { spawn } = require('child_process'); const fs = require('fs'); const path = require('path');
(async () => {
  const proj = process.argv[2], out = process.argv[3], tid = process.argv[4] || '4', PORT = 3158; fs.mkdirSync(out, { recursive: true });
  const srv = spawn(process.execPath, ['server.js', String(PORT)], { cwd: proj, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  try {
    const page = await b.newPage({ viewport: { width: 1280, height: 720 } }); page.on('pageerror', e => console.log('ERR', e.message));
    await page.goto(`http://localhost:${PORT}/?q=high`); await page.waitForTimeout(2000);
    await page.fill('#name', 'Moi'); await page.click('#joinBtn'); await page.waitForSelector('#s-lobby:not(.hidden)');
    await page.selectOption('#selTrack', tid); await page.waitForTimeout(400); await page.click('#startBtn'); await page.waitForFunction(() => window.race && window.race.started, null, { timeout: 90000 }); await page.waitForTimeout(2500);
    await page.evaluate(() => { const R = window.race, T = R.track, i = Math.round(T.N * 0.15), q = T.pts[i]; R.autoDrive = false; R.me.x = q[0]; R.me.y = q[1]; R.me.idx = i; R.me.vx = R.me.vy = 0; }); await page.waitForTimeout(1500);
    const shots = await page.evaluate(() => { const R = window.race, sc = R.scene, T = R.track, cam = R.camera.clone(), res = {}; cam.far = 6000; cam.updateProjectionMatrix();
      const snap = (name, px, py, pz, tx, ty, tz) => { cam.position.set(px, py, pz); cam.lookAt(tx, ty, tz); cam.updateMatrixWorld(); R.renderer.render(sc, cam); res[name] = R.renderer.domElement.toDataURL('image/jpeg', 0.9); };
      const P = sc.userData.ponds || []; res.info = JSON.stringify(P.map(p => p.map(Math.round)));
      P.slice(0, 2).forEach((p, k) => { const nr = T.nearest(p[0], p[1]), q = T.pts[nr.i], dx = q[0] - p[0], dz = q[1] - p[1], d = Math.hypot(dx, dz); snap('mare' + k, p[0] + dx / d * (p[2] + 210), p[3] + 95, p[1] + dz / d * (p[2] + 210), p[0], p[3], p[1]); });
      const i = Math.round(T.N * 0.15), q = T.pts[i], d = T.dir[i], h = R.heightAt(i), w = T.w / 2; snap('batiments', q[0] - d[1] * (w + 25), h + 22, q[1] + d[0] * (w + 25), q[0] - d[1] * (w + 160) + d[0] * 60, h + 18, q[1] + d[0] * (w + 160) + d[1] * 60);
      const j = Math.round(T.N * 0.15) + 14, q2 = T.pts[j], d2 = T.dir[j], h2 = R.heightAt(j); snap('depart', q2[0] - d2[0] * 60, h2 + 30, q2[1] - d2[1] * 60, q2[0] + d2[1] * 160 + d2[0] * 40, h2 + 22, q2[1] - d2[0] * 160 + d2[1] * 40);
      return res; });
    console.log('MARES', shots.info); for (const k in shots) if (k !== 'info') fs.writeFileSync(path.join(out, k + '.jpg'), Buffer.from(shots[k].split(',')[1], 'base64'));
  } catch (e) { console.log('ECHEC', e.message); } finally { await b.close(); srv.kill(); }
})();
