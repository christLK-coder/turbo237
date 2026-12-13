// Audit du décor : sur chaque circuit, (1) rien ne recouvre la route (terrain replié, bas-côtés), (2) aucun objet solide
// n'est posé en deçà des barrières. Usage : node scripts/audit-decor.js [qualité=medium] [circuits=0,1,2,3,4,5,6]
// Résultat attendu : cover = seulement les tremplins / portails de tunnel / entrée du raccourci, bad = {}.
const { chromium } = require('playwright-core'); const { spawn } = require('child_process'); const path = require('path');
const AUDIT = "(async()=>{const THREE=await import('/vendor/three.module.js');const r=window.race,T=r.track,N=T.N,half=T.w/2,ms=[],bad={},tot={};\nr.scene.updateMatrixWorld(true);\nr.scene.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh&&!m.isSkinnedMesh&&m.visible)ms.push(m)});\n// 1. terrain par-dessus la route\nlet cover=0,n=0;const rc=new THREE.Raycaster();const ex=[];\nfor(let i=0;i<N;i+=3)for(const lat of [0,-0.8,0.8]){const p=T.pts[i],d=T.dir[i],x=p[0]-d[1]*lat*half,z=p[1]+d[0]*lat*half;rc.set(new THREE.Vector3(x,T.height[i]+18,z),new THREE.Vector3(0,-1,0));\n const h=rc.intersectObjects(ms,false).filter(h=>h.object.renderOrder<9&&!h.object.material.transparent)[0];n++;if(!h||(h.object.renderOrder<2&&h.point.y>T.height[i]-3&&!h.object.parent.parent)){cover++;if(ex.length<5)ex.push([i,lat,h&&+h.point.y.toFixed(1),+T.height[i].toFixed(1),h&&h.object.renderOrder])}}\n// 2. décor trop près de la piste (points bas des modèles)\nconst skip=new Set(['jersey','rail','tyres','tuft','hill','cloud','']);const v=new THREE.Vector3(),M=new THREE.Matrix4();\nr.scene.traverse(m=>{if(!m.isInstancedMesh||skip.has(m.name))return;const P=m.geometry.attributes.position,st=Math.max(1,Math.floor(P.count/150));\n for(let k=0;k<m.count;k++){m.getMatrixAt(k,M);let mn=1e9;for(let i=0;i<P.count;i+=st){if(P.getY(i)>14)continue;v.fromBufferAttribute(P,i).applyMatrix4(M);const d=T.nearest(v.x,v.z).d;if(d<mn)mn=d;}\n  tot[m.name]=(tot[m.name]||0)+1;if(mn<half+76+2){(bad[m.name]=bad[m.name]||[]).push(+(mn-half-76).toFixed(1));}}});\nfor(const k in bad)bad[k]=[bad[k].length+'/'+tot[k],Math.min(...bad[k])];\nreturn {cover:cover+'/'+n,ex,bad,inst:Object.values(tot).reduce((a,b)=>a+b,0)};})()\n";
(async () => {
  const proj = path.join(__dirname, '..'), q = process.argv[2] || 'medium', list = (process.argv[3] || '0,1,2,3,4,5,6').split(','), PORT = 3171;
  for (const tid of list) {
    const srv = spawn(process.execPath, ['server.js', String(PORT)], { cwd: proj, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 1200));
    const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
    try {
      const page = await b.newPage({ viewport: { width: 640, height: 360 } }); page.on('pageerror', e => console.log('ERR', e.message));
      await page.goto('http://localhost:' + PORT + '/?q=' + q); await page.fill('#name', 'Audit'); await page.click('#joinBtn'); await page.waitForSelector('#s-lobby:not(.hidden)');
      if (tid !== '0') { await page.selectOption('#selTrack', tid); await page.waitForTimeout(300); }
      await page.waitForTimeout(2000); await page.click('#startBtn'); await page.waitForFunction(() => window.race && window.race.started, null, { timeout: 60000 }); await page.waitForTimeout(2500);
      console.log('circuit', tid, JSON.stringify(await page.evaluate(AUDIT)));
    } catch (e) { console.log('circuit', tid, 'ECHEC', e.message); process.exitCode = 1; }
    finally { await b.close(); srv.kill(); }
  }
})();
