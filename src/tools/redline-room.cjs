// Is any parked car standing in a wall? Measures, in metres, the nearest solid thing to the car in the garage and to every car in the finish shots, on every map,
// against the real triangles on the page: node tools/redline-room.cjs <built site> [maps]. Fails under 1.2 m.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'); const [root, only] = process.argv.slice(2), MIN = 1.2;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp' };
const FIN = { me: [-1.2, 9], second: [-6.2, 11.5], first: [-7.4, 14.5], rest: [[5.6, 3.4], [9, 0.8], [12.4, -1.8]] }; // as in render/world.js
const sv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const C = await import('../src/game/track/circuit.js'), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let bad = 0;
  await Promise.all((only || 'tokyo,suzuka,kite,pass').split(',').map(async (map) => { try {
    C.useMap(map); const A = C.LOOKOUT, G = A.stage || A, ST = G.stand || [0, 6, 0], ON = (L, u, f, h) => [L.x + Math.cos(L.h) * u + Math.sin(L.h) * f, L.y + (L.g || 0) * f, L.z + Math.sin(L.h) * u - Math.cos(L.h) * f, h], F = C.LOOKOUT.finish || FIN, LIST = [['me', ...F.me, -0.5], ['second', ...F.second, -0.5], ['first', ...F.first, -0.5], ...F.rest.map((q, i) => ['rest' + i, ...q, -0.5])].map(([n, u, f, h]) => [n, ...ON(A, u, f, A.h + h)]); LIST.unshift(['here', ...ON(G, ST[0], ST[1], G.h + 2.55 + (ST[2] || 0))]); // the car in the menu, then every car at the finish, each [name, x, y, z, heading]
    const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); await p.addInitScript((m) => localStorage.setItem('nc2:redline', JSON.stringify({ map: m, radio: 'synth', v: 2 })), map);
    await p.goto(`http://127.0.0.1:${sv.address().port}/#/play`); await p.waitForFunction(() => window.__redline && document.querySelector('.rl-still.gone'), null, { timeout: 90000 });
    const out = JSON.parse(await p.evaluate((LIST)=>{const g=window.__redline;g.stocking(true);g.pause();g.advance?.(0);const sc=g.scene;sc.updateMatrixWorld(true);
  let car=null;sc.traverse(o=>{if(!car&&o.isMesh&&o.userData.now){let q=o;while(q.parent!==sc)q=q.parent;car=q;}});const mine=new Set(),out={};car.traverse(o=>mine.add(o));for(const [n,cx,cy,cz,h] of LIST){const C={x:cx,y:cy,z:cz};
  const seg=[];const M=sc.matrixWorld.clone(),v=car.position.clone(),vis=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true;};
  sc.traverse(o=>{if(!o.isMesh||mine.has(o)||!vis(o)||!o.geometry.attributes.position||o.userData.post)return;const m=[].concat(o.material)[0];if(m.transparent||m.blending===2||m.depthWrite===false)return;if(/^(traffic|lay-by|yard)$/.test(o.name))return;const P=o.geometry.attributes.position,I=o.geometry.index,n=I?I.count:P.count,k=o.isInstancedMesh?o.count:1;
   for(let j=0;j<k;j++){if(o.isInstancedMesh){o.getMatrixAt(j,M);M.premultiply(o.matrixWorld);const e=M.elements;if(k>1&&Math.hypot(e[12]-C.x,e[14]-C.z)>40)continue;}else M.copy(o.matrixWorld);
    for(let i=0;i<n;i+=3){const t=[];let near=true;for(let q=0;q<3;q++){v.fromBufferAttribute(P,I?I.getX(i+q):i+q).applyMatrix4(M);t.push([v.x-C.x,v.y-C.y,v.z-C.z]);if(q===0&&Math.hypot(v.x-C.x,v.z-C.z)>60){near=false;break;}}if(!near)continue;
     const ax=t[1][0]-t[0][0],ay=t[1][1]-t[0][1],az=t[1][2]-t[0][2],bx=t[2][0]-t[0][0],by=t[2][1]-t[0][1],bz=t[2][2]-t[0][2],nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;if(Math.abs(ny)>0.85*Math.hypot(nx,ny,nz))continue;/*ground*/const lo=Math.min(t[0][1],t[1][1],t[2][1]),hi=Math.max(t[0][1],t[1][1],t[2][1]);if(hi<0.18||lo>1.35)continue;seg.push([t,o.name||o.parent?.name||'']);}}});
  // sample every triangle finely enough and measure from the car's own box
  const pts=[];for(const [t,nm] of seg){const d=Math.max(Math.hypot(t[0][0]-t[1][0],t[0][2]-t[1][2]),Math.hypot(t[0][0]-t[2][0],t[0][2]-t[2][2]),Math.hypot(t[1][0]-t[2][0],t[1][2]-t[2][2])),N=Math.min(60,Math.ceil(d/0.35)+1);for(let a=0;a<=N;a++)for(let b=0;b<=N-a;b++){const w=[a/N,b/N,1-(a+b)/N],y=w[0]*t[0][1]+w[1]*t[1][1]+w[2]*t[2][1];if(y<0.18||y>1.35)continue;pts.push([w[0]*t[0][0]+w[1]*t[1][0]+w[2]*t[2][0],w[0]*t[0][2]+w[1]*t[1][2]+w[2]*t[2][2]]);}}
  const room=(dx,dz,hh)=>{let m=99;const c=Math.cos(hh),s=Math.sin(hh);for(const [x,z] of pts){const X=x-dx,Z=z-dz,u=Math.abs(X*c+Z*s)-1.05,f=Math.abs(X*s-Z*c)-2.4,d=Math.hypot(Math.max(0,u),Math.max(0,f));if(d<m)m=d;}return m;};
  out[n]=+room(0,0,h).toFixed(2);}
  return JSON.stringify(out);}, LIST)), low = Object.entries(out).filter(([, v]) => v < MIN); if (low.length) bad = 1; console.log(low.length ? 'IN THE WAY' : 'clear', map, JSON.stringify(out)); await p.context().close();
  } catch (e) { bad = 1; console.log(map, 'FAILED', e.message.slice(0, 300)); } }));
  await b.close(); sv.close(); process.exit(bad);
});
