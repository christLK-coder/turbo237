// Outil de dev (non requis pour jouer) : captures headless d'un circuit pour comparer avant/après.
// Prérequis : Chrome installé + `npm i playwright-core` dans un dossier à part (pas une dépendance du jeu).
// Usage : [ONLY=vue1,vue2] node capture.js <dossier du projet> <dossier de sortie> [trackId=0] [low|medium|high]
const { chromium } = require('playwright-core');
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');

(async () => {
  const [proj, out, trackId = '0', q = 'high'] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const PORT = 3137;
  const srv = spawn(process.execPath, ['server.js', String(PORT)], { cwd: proj, stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 1200));
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
    page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
    await page.goto(`http://localhost:${PORT}/?q=${q}`);
    await page.fill('#name', 'Test');
    await page.click('#joinBtn');
    await page.waitForSelector('#s-lobby:not(.hidden)');
    if (trackId !== '0') { await page.selectOption('#selTrack', trackId); await page.waitForTimeout(300); }
    await page.waitForTimeout(2000);   // décor GLB chargé
    await page.click('#startBtn');
    await page.waitForFunction(() => window.race && window.race.started, null, { timeout: 30000 });
    await page.waitForTimeout(2500);     // laisse les GLB se charger
    await page.screenshot({ path: path.join(out, '00_jeu_depart.png') });
    const views = [
      ['01_depart', -14, 0, 0], ['02_quartier', 0.12, 0, 0], ['03_virage', 0.19, 0.3, 0], ['04_carrefour', 0.28, 0, 0], ['05_marche', 0.40, -0.3, 0],
      ['06_vert', 0.55, 0, 0], ['07_residentiel', 0.72, 0, 0], ['08_haut', 0.55, 0, 1], ['09_sol', 0.12, 0.85, 2], ['10_boutiques', 0.14, 0.6, 2], ['11_marche_cote', 0.41, 0.6, 2], ['12_residentiel_cote', 0.72, -0.6, 3], ['13_rue_quartier', 0.13, 1, 4], ['14_rue_carrefour', 0.27, 1, 4], ['15_rue_marche', 0.40, -1, 4], ['16_rue_quartier2', 0.86, -1, 4], ['19_tremplin1', 0.072, 0, 0], ['20_tremplin2', 0.68, 0, 0], ['21_tremplin_cote', 0.085, 0.9, 2], ['17_station_d', 0.2725, 1, 5], ['18_station_g', 0.2725, -1, 5]
    ].filter(v => process.env.ONLY ? process.env.ONLY.split(",").includes(v[0]) : true);
    for (const [name, f, lat, mode] of views) {
      const url = await page.evaluate(([f, lat, mode]) => {
        const r = window.race, T = r.track, N = T.N, me = r.me;
        r.running = false;
        const i = ((f < 0 || f >= 1 ? Math.round(f) : Math.round(f * N)) % N + N) % N, p = T.pts[i], d = T.dir[i];
        me.x = p[0] - d[1] * lat * T.w / 2; me.y = p[1] + d[0] * lat * T.w / 2; me.a = Math.atan2(d[1], d[0]); me.idx = i; me.vx = me.vy = 0; me.turboT = 0;
        const now = performance.now();
        r.renderer.setPixelRatio(1); r.renderer.setSize(1280, 720, false); r.fpsAcc = 0; r.fpsN = 0; for (let k = 0; k < 110; k++) r.render(1 / 60, now);
        if (mode) {
          const h = r.heightAt(i), cam = r.camera, fx = d[0], fz = d[1];
          if (mode === 1) { cam.position.set(me.x - fx * 260, h + 190, me.y - fz * 260); cam.lookAt(me.x + fx * 120, h, me.y + fz * 120); }
          else if (mode === 5) { cam.position.set(p[0] - fx * 30, h + 26, p[1] - fz * 30); cam.lookAt(p[0] - fz * lat * 150 + fx * 20, h + 12, p[1] + fx * lat * 150 + fz * 20); }
          else if (mode === 4) { const L = lat * (T.w / 2 + 88), px = p[0] - fz * L, pz = p[1] + fx * L; cam.position.set(px - fx * 40, h + 13, pz - fz * 40); cam.lookAt(px + fx * 60 - fz * lat * 14, h + 9, pz + fz * 60 + fx * lat * 14); }
          else if (mode === 3) { cam.position.set(me.x - fx * 30 - fz * 10, h + 9, me.y - fz * 30 + fx * 10); cam.lookAt(me.x + fx * 60 + fz * 50, h, me.y + fz * 60 - fx * 50); }
          else { cam.position.set(me.x - fx * 30 + fz * 10, h + 9, me.y - fz * 30 - fx * 10); cam.lookAt(me.x + fx * 60 - fz * 50, h, me.y + fz * 60 + fx * 50); }
          cam.updateMatrixWorld(); r.env.update(0, cam, me.x, me.y);
          r.renderer.render(r.scene, cam);
        }
        return r.renderer.domElement.toDataURL('image/png');
      }, [f, lat, mode]);
      fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(url.split(',')[1], 'base64'));
    }
    const info = await page.evaluate(() => ({ calls: window.race.renderer.info.render.calls, tris: window.race.renderer.info.render.triangles, tex: window.race.renderer.info.memory.textures, gl: (() => { const g = window.race.renderer.getContext(); const e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; })() }));
    console.log('INFO', JSON.stringify(info));
  } catch (e) { console.log('ECHEC', e.message); process.exitCode = 1; }
  finally { console.log('ERREURS', JSON.stringify(errors, null, 1)); await browser.close(); srv.kill(); }
})();
