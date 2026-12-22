// node shot.cjs site out script(json) -> steps evaluated in page with shots
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const [,, root,out,scn,vw='1280x720']=process.argv; const [vW,vH]=vw.split('x').map(Number);
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png'};
const sv=http.createServer((q,r)=>{let p=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();}else{r.writeHead(200,{'content-type':T[path.extname(p)]||'application/octet-stream'});r.end(d);}})}).listen(0,async()=>{
 const b=await chromium.launch(); try{const p=await (await b.newContext({viewport:{width:vW,height:vH},deviceScaleFactor:+(process.env.DSF||1),hasTouch:!!process.env.TOUCH,isMobile:!!process.env.TOUCH})).newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.log(m.text())});
 await p.goto('http://127.0.0.1:'+sv.address().port+'/?noloop');await p.waitForFunction(()=>window.__game);fs.mkdirSync(out,{recursive:true});
 const shot=n=>p.screenshot({path:out+'/'+n+'.png'}); const ev=(f,a)=>p.evaluate(f,a); const settle=async(n=12)=>{for(let i=0;i<n;i++){await ev(()=>__game.render());await p.waitForTimeout(60);}};
 await require(path.resolve(scn))({p,ev,shot,settle}); }catch(e){console.log('FAIL',e.message)}finally{await b.close();sv.close();}});
