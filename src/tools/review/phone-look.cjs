// ph.cjs <root> <outprefix> <w> <h> [hash] [drive secs] : the Redline menu, then driving, on a phone
const L=require('../film-lib.cjs');const [,,root,out,w='393',h='660',track='',secs='14']=process.argv;
L.run(root,async(p,url)=>{const e=[];p.on('pageerror',x=>e.push(x.message.slice(0,200)));
 await p.goto(url+'#/play');await p.waitForSelector('.rl-panel',{timeout:30000});await p.waitForTimeout(9000);
 if(track){await p.locator(`text=${track}`).first().click();await p.waitForTimeout(5000);}
 await p.screenshot({path:out+'-menu.png'});
 const over=()=>p.evaluate(()=>{const v=[...document.querySelectorAll('button,h1,a,input,.rl-slit,[class*=rl-] p,[class*=rl-] b')].filter(x=>{const r=x.getBoundingClientRect(),s=getComputedStyle(x);return r.width>4&&r.height>4&&s.visibility!=='hidden'&&+s.opacity>.05&&x.checkVisibility({opacityProperty:true,visibilityProperty:true})});const o=[];for(const a of v)for(const b of v){if(a===b||a.contains(b)||b.contains(a)||v.indexOf(a)>v.indexOf(b))continue;const A=a.getBoundingClientRect(),B=b.getBoundingClientRect(),x=Math.min(A.right,B.right)-Math.max(A.left,B.left),y=Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top);if(x>4&&y>4)o.push((a.innerText||a.placeholder||a.ariaLabel||a.className).slice(0,18).replace(/\n/g,' ')+' × '+(b.innerText||b.placeholder||b.ariaLabel||b.className).slice(0,18).replace(/\n/g,' '))}const off=v.filter(x=>{const r=x.getBoundingClientRect();return r.right>innerWidth+1||r.left<-1||r.bottom>innerHeight+1||r.top<-1}).map(x=>(x.innerText||x.ariaLabel||x.className).slice(0,18).replace(/\n/g,' '));return JSON.stringify({overlap:o,off,scroll:[document.documentElement.scrollWidth,innerWidth]})});
 console.log(out,'menu',await over());
 await p.locator('button:text-is("Drive")').click();await p.waitForTimeout(+secs*1000);await p.screenshot({path:out+'-drive.png'});console.log(out,'drive',await over());
 console.log(e.join('\n')||'no errors');
},{viewport:{width:+w,height:+h},deviceScaleFactor:2,isMobile:true,hasTouch:true}).then(()=>process.exit(0),x=>{console.log('FAIL',x.message.slice(0,400));process.exit(1)});
