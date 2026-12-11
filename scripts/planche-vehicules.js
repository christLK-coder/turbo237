// planche de contrôle des véhicules : les 8 modèles tels que le jeu les construit (buildVehicle), vus arrière et avant
const { chromium } = require('playwright-core'); const { spawn } = require('child_process'); const fs = require('fs'); const path = require('path');
(async () => {
  const proj = process.argv[2], out = process.argv[3], PORT = 3141; fs.mkdirSync(out, { recursive: true });
  const srv = spawn(process.execPath, ['server.js', String(PORT)], { cwd: proj, stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  const errors = [];
  try {
    const page = await b.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
    await page.goto(`http://localhost:${PORT}/`); await page.waitForTimeout(1500);
    const res = await page.evaluate(async () => {
      const THREE = await import('./vendor/three.module.js'); const V = await import('./vehicles.js');
      await new Promise(r => V.onVehiclesReady(r));
      const cv = document.createElement('canvas'); cv.width = 1600; cv.height = 900;
      const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); R.setSize(1600, 900, false);
      R.toneMapping = THREE.NeutralToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
      const sc = new THREE.Scene(); sc.background = new THREE.Color(0x8fc4ee);
      sc.add(new THREE.HemisphereLight(0xbfd9ff, 0xc99560, 1.5));
      const sun = new THREE.DirectionalLight(0xffdca8, 3.2); sun.position.set(60, 90, 50); sun.castShadow = true;
      Object.assign(sun.shadow.camera, { left: -120, right: 120, top: 80, bottom: -80, far: 400 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.002; sc.add(sun);
      const gr = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshLambertMaterial({ color: 0x7d7f95 })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; sc.add(gr);
      const COL = [0xffb703, 0xe02a2a, 0x1d3a8a, 0x1b1b1e, 0x18a558, 0xff6a00, 0xf4f2ec, 0x8a2be2], info = [];
      V.VEHICLES.forEach((v, i) => {
        const m = V.buildVehicle(i, COL[i]); m.position.set((i < 4 ? 0 : 1) * -70 + 20, 0, ((i % 4) - 1.5) * 46); sc.add(m);
        const bb = new THREE.Box3().setFromObject(m), s = bb.getSize(new THREE.Vector3());
        let tris = 0; m.traverse(o => { if (o.isMesh) tris += o.geometry.attributes.position.count / 3; });
        info.push({ id: v.id, L: +s.x.toFixed(1), H: +s.y.toFixed(1), W: +s.z.toFixed(1), minY: +bb.min.y.toFixed(2), roues: m.userData.wheels.length, tris: Math.round(tris) });
      });
      const cam = new THREE.PerspectiveCamera(34, 16 / 9, 1, 1000), shots = {};
      for (const [name, p, t] of [['arriere', [-205, 62, 0], [-10, 6, 0]], ['avant', [165, 55, 30], [-20, 6, 0]], ['cote', [-15, 30, 230], [-15, 8, 0]]]) {
        cam.position.set(...p); cam.lookAt(...t); R.render(sc, cam); shots[name] = cv.toDataURL('image/jpeg', 0.92);
      }
      return { info, shots };
    });
    for (const k in res.shots) fs.writeFileSync(path.join(out, 'vehicules_' + k + '.jpg'), Buffer.from(res.shots[k].split(',')[1], 'base64'));
    for (const i of res.info) console.log(JSON.stringify(i));
  } catch (e) { console.log('ECHEC', e.message); } finally { console.log('ERREURS', JSON.stringify(errors)); await b.close(); srv.kill(); }
})();
