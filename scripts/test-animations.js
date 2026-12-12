// Vérifie que la foule (ola) et les drapeaux bougent : deux rendus à 0,35 s d'écart depuis une caméra fixe, % de pixels modifiés.
const { chromium } = require('playwright-core'); const { spawn } = require('child_process'); const fs = require('fs'); const path = require('path');
(async () => {
  const proj = process.argv[2], out = process.argv[3], PORT = 3159; fs.mkdirSync(out, { recursive: true });
  const srv = spawn(process.execPath, ['server.js', String(PORT)], { cwd: proj, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  try {
    const page = await b.newPage({ viewport: { width: 640, height: 360 } }); page.on('pageerror', e => console.log('ERR', e.message)); page.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 200)); });
    await page.goto(`http://localhost:${PORT}/?q=high`); await page.waitForTimeout(2000);
    await page.fill('#name', 'Moi'); await page.click('#joinBtn'); await page.waitForSelector('#s-lobby:not(.hidden)');
    await page.click('#startBtn'); await page.waitForFunction(() => window.race && window.race.started, null, { timeout: 90000 }); await page.waitForTimeout(2500);
    const r = await page.evaluate(async () => { const R = window.race, sc = R.scene, T = R.track, cam = R.camera.clone(), w = T.w / 2, out = {};
      const cv = document.createElement('canvas'); cv.width = 320; cv.height = 180; const cx = cv.getContext('2d', { willReadFrequently: true });
      const grab = () => { R.renderer.render(sc, cam); cx.drawImage(R.renderer.domElement, 0, 0, 320, 180); return cx.getImageData(0, 0, 320, 180).data; };
      const diff = async (name, pos, look) => { cam.position.set(...pos); cam.lookAt(...look); cam.updateMatrixWorld(); const a = grab(); out[name + '_img'] = R.renderer.domElement.toDataURL('image/jpeg', 0.85); await new Promise(r => setTimeout(r, 350)); const b2 = grab(); let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b2[i]) + Math.abs(a[i + 1] - b2[i + 1]) + Math.abs(a[i + 2] - b2[i + 2]) > 40) n++; out[name] = +(n / (a.length / 4) * 100).toFixed(2); };
      const i = T.N - 9, q = T.pts[i], d = T.dir[i], h = R.heightAt(i), L = w + 78;
      await diff('tribune_pct', [q[0] - d[1] * (w - 20), h + 45, q[1] + d[0] * (w - 20)], [q[0] - d[1] * (L + 20), h + 8, q[1] + d[0] * (L + 20)]);
      const j = 30, q2 = T.pts[j], d2 = T.dir[j], h2 = R.heightAt(j), F = w + 87;
      await diff('drapeaux_pct', [q2[0] - d2[1] * (F - 45) - d2[0] * 30, h2 + 62, q2[1] + d2[0] * (F - 45) - d2[1] * 30], [q2[0] - d2[1] * F + d2[0] * 30, h2 + 30, q2[1] + d2[0] * F + d2[1] * 30]);
      const st = [q[0] - d[1] * w * 2, h + 300, q[1] + d[0] * w * 2]; await diff('temoin_sol_pct', st, [st[0] + 1, h, st[2]]);
      return out; });
    for (const k in r) if (k.endsWith('_img')) { fs.writeFileSync(path.join(out, k + '.jpg'), Buffer.from(r[k].split(',')[1], 'base64')); delete r[k]; }
    console.log(JSON.stringify(r));
  } catch (e) { console.log('ECHEC', e.message); } finally { await b.close(); srv.kill(); }
})();
