// chaque véhicule comme véhicule du joueur, en course (vue de jeu réelle), assemblé en une planche
const { chromium } = require('playwright-core'); const { spawn } = require('child_process'); const fs = require('fs'); const path = require('path');
(async () => {
  const proj = process.argv[2], out = process.argv[3], PORT = 3149; fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  const shots = [], errors = [], infos = [];
  for (let v = 0; v < 8; v++) {
    const srv = spawn(process.execPath, ['server.js', String(PORT)], { cwd: proj, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 1100));
    try {
      const page = await b.newPage({ viewport: { width: 640, height: 400 } }); page.on('pageerror', e => errors.push(v + ' ' + e.message));
      await page.goto(`http://localhost:${PORT}/?q=medium`); await page.waitForTimeout(2200);
      await page.fill('#name', 'Test'); await page.click('#joinBtn'); await page.waitForSelector('#s-lobby:not(.hidden)');
      await page.selectOption('#selVehicle', String(v)); await page.selectOption('#selPilot', String(v)); await page.waitForTimeout(300);
      await page.click('#startBtn'); await page.waitForFunction(() => window.race && window.race.started, null, { timeout: 60000 });
      await page.evaluate(() => { window.race.autoDrive = true; }); await page.waitForTimeout(5200);
      infos.push(await page.evaluate(() => { const m = window.race.me; return { v: m.st.id, roues: m.mesh.userData.wheels.length, tourneRoue: +Math.abs(m.mesh.userData.wheels[0].userData.spin.rotation.z).toFixed(1), y: +(m.mesh.position.y - window.race.heightAt(m.idx)).toFixed(1), vitesse: Math.round(Math.hypot(m.vx, m.vy)) }; }));
      shots.push((await page.screenshot({ type: 'jpeg', quality: 88 })).toString('base64')); await page.close();
    } catch (e) { errors.push(v + ' ECHEC ' + e.message); } finally { srv.kill(); await new Promise(r => setTimeout(r, 400)); }
  }
  const pg = await b.newPage({ viewport: { width: 1280, height: 400 } });
  await pg.setContent(`<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(4,640px);width:2560px">${shots.map(s => `<img src="data:image/jpeg;base64,${s}" width="640" height="400">`).join('')}</body>`);
  await pg.setViewportSize({ width: 2560, height: 800 }); await pg.waitForTimeout(500); await pg.screenshot({ path: path.join(out, 'vehicules_en_course.jpg'), type: 'jpeg', quality: 85 });
  for (const i of infos) console.log(JSON.stringify(i)); console.log('ERREURS', JSON.stringify(errors)); await b.close();
})();
