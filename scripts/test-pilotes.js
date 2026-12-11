// test de la sélection de pilote : accueil, salon (2 joueurs), HUD, résultats côté réseau
const { chromium } = require('playwright-core'); const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs');
(async () => {
  const proj = process.argv[2], out = process.argv[3], PORT = 3142; fs.mkdirSync(out, { recursive: true });
  const srv = spawn(process.execPath, ['server.js', String(PORT)], { cwd: proj, stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  const errors = [];
  try {
    const mk = async (name) => { const pg = await b.newPage({ viewport: { width: 1280, height: 800 } }); pg.on('pageerror', e => errors.push(name + ' PAGEERROR ' + e.message)); await pg.goto(`http://localhost:${PORT}/?q=medium`); await pg.waitForTimeout(2500); return pg; };
    const A = await mk('A'), B = await mk('B');
    for (let i = 0; i < 3; i++) await A.click('#pNext');
    await A.click('#vNext');                       // benskin : véhicule ouvert
    await A.waitForTimeout(600); await A.screenshot({ path: path.join(out, 'pilote_accueil.png') });
    await A.fill('#name', 'Alice'); await A.click('#joinBtn'); await A.waitForSelector('#s-lobby:not(.hidden)');
    await B.fill('#name', 'Bob'); await B.click('#joinBtn'); await B.waitForSelector('#s-lobby:not(.hidden)');
    await B.selectOption('#selPilot', '6'); await A.waitForTimeout(700);
    const seen = await A.evaluate(() => window.lobbyDebug ? null : [...document.querySelectorAll('#plist li .hint')].map(e => e.textContent));
    console.log('SALON vu par A', JSON.stringify(seen));
    await A.screenshot({ path: path.join(out, 'pilote_salon.png') });
    await A.click('#startBtn'); await A.waitForFunction(() => window.race && window.race.started, null, { timeout: 40000 });
    await A.waitForTimeout(1500);
    console.log('HUD', await A.evaluate(() => document.getElementById('hudPilot').innerHTML.slice(0, 60)));
    await A.screenshot({ path: path.join(out, 'pilote_course.png') });
  } catch (e) { console.log('ECHEC', e.message); } finally { console.log('ERREURS', JSON.stringify(errors)); await b.close(); srv.kill(); }
})();
