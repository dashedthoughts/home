module.exports=async({ev,shot,settle,p})=>{ await settle(14); await shot('t0'); await ev(()=>{__game.goto(3,0);window.dispatchEvent(new Event('touchstart'));__game.advance(6)}); await settle(16);
 await ev(()=>{__game.input.right=true;const E=__game.engine;let n=0;while(!E.s.arena&&n++<1500)E.stepOnce();__game.input.right=false;__game.advance(.9);E.r.cam.init=false}); await settle(14); await p.waitForTimeout(400); await shot('t1');
 await ev(()=>{__game.pause()}); await p.waitForTimeout(500); await shot('t2');
 console.log(JSON.stringify(await ev(()=>[...document.querySelectorAll('button')].filter(b=>b.offsetWidth&&(b.offsetWidth<40||b.offsetHeight<40)).map(b=>b.textContent+b.offsetWidth+'x'+b.offsetHeight))));
};
