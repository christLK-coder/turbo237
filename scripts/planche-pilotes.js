// planche des pilotes : 8 portraits (tels que le jeu les rend) + benskin et buggy avec chaque tête, vus de dos
const { chromium } = require('playwright-core'); const { spawn } = require('child_process'); const fs = require('fs'); const path = require('path');
(async () => {
  const proj = process.argv[2], out = process.argv[3], PORT = 3145; fs.mkdirSync(out, { recursive: true });
  const srv = spawn(process.execPath, ['server.js', String(PORT)], { cwd: proj, stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  const errors = [];
  try {
    const page = await b.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
    await page.goto(`http://localhost:${PORT}/`); await page.waitForTimeout(1500);
    const res = await page.evaluate(async () => {
      const THREE = await import('./vendor/three.module.js'); const V = await import('./vehicles.js'); const PL = await import('./pilots.js');
      await new Promise(r => V.onVehiclesReady(r)); await new Promise(r => PL.onPilotsReady(r));
      // portraits
      const sheet = document.createElement('canvas'); sheet.width = 8 * 200; sheet.height = 230; const c2 = sheet.getContext('2d'); c2.fillStyle = '#0c1126'; c2.fillRect(0, 0, 1600, 230);
      let nImg = 0;
      for (let i = 0; i < 8; i++) {
        const html = PL.pilotFace(i, 180), m = html.match(/src="([^"]+)"/);
        if (m) { nImg++; const im = new Image(); im.src = m[1]; await im.decode(); c2.fillStyle = '#26315e'; c2.beginPath(); c2.arc(i * 200 + 100, 100, 92, 0, 7); c2.fill(); c2.drawImage(im, i * 200 + 10, 10, 180, 180); }
        c2.fillStyle = '#fff'; c2.font = 'bold 17px sans-serif'; c2.textAlign = 'center'; c2.fillText(PL.PILOTS[i].name, i * 200 + 100, 216);
      }
      // véhicules ouverts
      const cv = document.createElement('canvas'); cv.width = 1600; cv.height = 800;
      const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); R.setSize(1600, 800, false); R.toneMapping = THREE.NeutralToneMapping;
      const sc = new THREE.Scene(); sc.background = new THREE.Color(0x8fc4ee); sc.add(new THREE.HemisphereLight(0xbfd9ff, 0xc99560, 1.5));
      const sun = new THREE.DirectionalLight(0xffdca8, 3.2); sun.position.set(-40, 90, 50); sc.add(sun);
      const gr = new THREE.Mesh(new THREE.PlaneGeometry(900, 600), new THREE.MeshLambertMaterial({ color: 0x7d7f95 })); gr.rotation.x = -Math.PI / 2; sc.add(gr);
      const COL = [0xffb703, 0xe02a2a, 0x1d3a8a, 0x18a558, 0xff6a00, 0xf4f2ec, 0x8a2be2, 0x1b1b1e];
      for (let i = 0; i < 8; i++) { const a = V.buildVehicle(1, COL[i], i); a.position.set(0, 0, (i - 3.5) * 26); sc.add(a); const g = V.buildVehicle(4, COL[i], i); g.position.set(-60, 0, (i - 3.5) * 26); sc.add(g); }
      const cam = new THREE.PerspectiveCamera(30, 2, 1, 1000), shots = {};
      for (const [n, p, t] of [['dos', [-215, 70, 0], [-25, 8, 0]], ['face', [150, 50, 0], [-25, 8, 0]]]) { cam.position.set(...p); cam.lookAt(...t); R.render(sc, cam); shots[n] = cv.toDataURL('image/jpeg', 0.92); }
      return { nImg, sheet: sheet.toDataURL('image/jpeg', 0.92), shots };
    });
    console.log('portraits rendus', res.nImg, '/ 8');
    fs.writeFileSync(path.join(out, 'pilotes_portraits.jpg'), Buffer.from(res.sheet.split(',')[1], 'base64'));
    for (const k in res.shots) fs.writeFileSync(path.join(out, 'pilotes_vehicules_' + k + '.jpg'), Buffer.from(res.shots[k].split(',')[1], 'base64'));
  } catch (e) { console.log('ECHEC', e.message); } finally { console.log('ERREURS', JSON.stringify(errors)); await b.close(); srv.kill(); }
})();
