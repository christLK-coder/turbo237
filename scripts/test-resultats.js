const { chromium } = require('playwright-core'); const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs');
(async () => {
  const proj = process.argv[2], out = process.argv[3], PORT = 3152; fs.mkdirSync(out, { recursive: true });
  const srv = spawn(process.execPath, ['server.js', String(PORT)], { cwd: proj, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }); const errors = [];
  try {
    const page = await b.newPage({ viewport: { width: 1280, height: 720 } }); page.on('pageerror', e => errors.push(e.message));
    await page.goto(`http://localhost:${PORT}/?q=low`); await page.waitForTimeout(2000);
    await page.fill('#name', 'Moi'); await page.click('#joinBtn'); await page.waitForSelector('#s-lobby:not(.hidden)');
    await page.selectOption('#selTrack', '1'); await page.selectOption('#selLaps', '1'); await page.selectOption('#selBots', '5'); await page.selectOption('#selLevel', '2'); await page.waitForTimeout(500);
    await page.click('#startBtn'); await page.waitForFunction(() => window.race, null, { timeout: 40000 });
    await page.waitForFunction(() => /^[123]$/.test(document.getElementById('center').textContent), null, { timeout: 20000 }); await page.waitForTimeout(250); await page.screenshot({ path: path.join(out, 'compte_a_rebours.png') });
    await page.waitForFunction(() => window.race.started, null, { timeout: 20000 }); await page.evaluate(() => { window.race.autoDrive = true; });
    let hits = 0; page.on('console', () => {}); 
    await page.waitForSelector('#s-res:not(.hidden)', { timeout: 90000 }); await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(out, 'resultats_podium.png') });
    console.log('PODIUM', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('#podium .step')].map(e => e.className + ' ' + e.querySelector('b').textContent))));
    await page.click('#resBtn'); await page.waitForTimeout(500); await page.screenshot({ path: path.join(out, 'salon_championnat.png') });
  } catch (e) { console.log('ECHEC', e.message); } finally { console.log('ERREURS', JSON.stringify(errors)); await b.close(); srv.kill(); }
})();
