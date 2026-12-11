// Outil de dev : colle le joueur au flanc d'une IA pendant 25 s et compte les coups de bélier reçus (niveau Normal puis Facile).
// Usage : node test-belier-ia.js <dossier du projet>
const { chromium } = require('playwright-core'); const { spawn } = require('child_process');
(async () => {
  const proj = process.argv[2];
  for (const [lvl, port] of [['1', 3155], ['0', 3156]]) {
    const srv = spawn(process.execPath, ['server.js', String(port)], { cwd: proj, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 1200));
    const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }); const errors = [];
    try {
      const page = await b.newPage({ viewport: { width: 640, height: 360 } }); page.on('pageerror', e => errors.push(e.message));
      await page.goto(`http://localhost:${port}/?q=low`); await page.waitForTimeout(2000);
      await page.fill('#name', 'Moi'); await page.click('#joinBtn'); await page.waitForSelector('#s-lobby:not(.hidden)');
      await page.selectOption('#selTrack', '1'); await page.selectOption('#selLaps', '5'); await page.selectOption('#selBots', '3'); await page.selectOption('#selLevel', lvl); await page.waitForTimeout(400);
      await page.click('#startBtn'); await page.waitForFunction(() => window.race && window.race.started, null, { timeout: 60000 }); await page.waitForTimeout(3000);
      const r = await page.evaluate(async () => { const R = window.race, me = R.me; let hits = 0, ramFlag = 0; const oh = R.onHit.bind(R); R.onHit = m => { hits++; };
        R.autoDrive = true; const bot = [...R.cars.values()].find(c => c.id !== me.id); const t0 = performance.now();
        while (performance.now() - t0 < 25000) { await new Promise(r => requestAnimationFrame(r)); const v = Math.hypot(bot.vx, bot.vy) || 1, nx = -bot.vy / v, ny = bot.vx / v;
          me.x = bot.x + nx * 22; me.y = bot.y + ny * 22; me.vx = bot.vx; me.vy = bot.vy; me.a = Math.atan2(bot.vy, bot.vx); if (bot.flags & 16) ramFlag++; }
        return { coupsRecus: hits, imagesAvecEffetBelier: ramFlag }; });
      console.log('niveau', lvl, JSON.stringify(r), 'ERREURS', JSON.stringify(errors));
    } catch (e) { console.log('ECHEC', e.message); } finally { await b.close(); srv.kill(); }
  }
})();
