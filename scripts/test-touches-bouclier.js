// Outil de dev : Maj = turbo, Espace = bélier ; le bouclier absorbe un coup ; le délestage épargne ceux de derrière.
// Usage : node test-touches-bouclier.js <dossier du projet>
const { chromium } = require('playwright-core'); const { spawn } = require('child_process');
(async () => {
  const proj = process.argv[2], PORT = 3157;
  const srv = spawn(process.execPath, ['server.js', String(PORT)], { cwd: proj, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }); const errors = [];
  try {
    const page = await b.newPage({ viewport: { width: 640, height: 360 } }); page.on('pageerror', e => errors.push(e.message));
    await page.goto(`http://localhost:${PORT}/?q=low`); await page.waitForTimeout(2000);
    await page.fill('#name', 'Moi'); await page.click('#joinBtn'); await page.waitForSelector('#s-lobby:not(.hidden)');
    await page.selectOption('#selTrack', '2'); await page.waitForTimeout(300); await page.click('#startBtn'); await page.waitForFunction(() => window.race && window.race.started, null, { timeout: 60000 });
    await page.evaluate(() => { window.race.autoDrive = false; }); await page.waitForTimeout(2500);
    const out = {};
    await page.evaluate(() => { window.race.me.gauge = 2; }); await page.keyboard.down('ShiftLeft'); await page.waitForTimeout(200); await page.keyboard.up('ShiftLeft');
    out.majDonneTurbo = await page.evaluate(() => window.race.me.turboT > 0);
    await page.waitForTimeout(2000); await page.evaluate(() => { window.race.me.gauge = 2; }); await page.keyboard.down('Space'); await page.waitForTimeout(200); await page.keyboard.up('Space');
    out.espaceDonneBelier = await page.evaluate(() => window.race.me.ramT > 0 || (window.race.me.flags & 16) > 0);
    Object.assign(out, await page.evaluate(async () => { const R = window.race, me = R.me, o = {}; const fr = () => new Promise(r => requestAnimationFrame(r));
      R.item = 'bouclier'; R.useItem(); await fr(); await fr(); o.bouclierActif = me.shieldT > 0; o.bulleVisible = !!(R.cars.get(me.id).bubble && R.cars.get(me.id).bubble.visible);
      const v0 = [me.vx, me.vy, me.spin]; R.onHit({ vx: 300, vy: 0, spin: 3, from: 0 }); o.coupBloque = me.vx === v0[0] && me.spin === v0[2] && !(me.shieldT > 0);
      R.onHit({ vx: 300, vy: 0, spin: 0, from: 0 }); o.secondCoupPasse = me.vx !== v0[0];
      me.slowT = 0; R.onDark({ from: 0, prog: me.prog + 50 }); o.delestageEpargneCeuxDerriere = me.slowT === 0;
      R.onDark({ from: 0, prog: me.prog - 50 }); o.delestageToucheCeuxDevant = me.slowT > 0;
      o.barilsAuSol = Math.max(...R.objects.map(ob => Math.abs(ob.h - R.heightXY(ob.x, ob.y, ob.idx)))); return o; }));
    console.log(JSON.stringify(out));
  } catch (e) { console.log('ECHEC', e.message); } finally { console.log('ERREURS', JSON.stringify(errors)); await b.close(); srv.kill(); }
})();
