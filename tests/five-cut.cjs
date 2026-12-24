// Dondurulmuş test saati kullanmadan, gerçek ekranda tam beş kesişte Ferhat'ı doğrula.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createServer}=require('../tools/serve.cjs');
const output=path.resolve(__dirname,'../test-results'),server=createServer();
fs.mkdirSync(output,{recursive:true});
(async()=>{
 let browser;
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const executablePath=process.env.CHROME_PATH||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p=>fs.existsSync(p));
  browser=await chromium.launch({headless:true,...(executablePath?{executablePath}:{})});
  for(const viewport of [{width:320,height:568},{width:568,height:320}]){
   const context=await browser.newContext({viewport,hasTouch:true,isMobile:true});
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:'+server.address().port+'/?test=1');
   await page.tap('#home .sound-toggle');await page.tap('#start');
   await page.waitForFunction(()=>window.__gameTest.getState().mode==='playing');
   for(let i=1;i<=5;i++){
    const o=await page.evaluate(()=>{
     const t=window.__gameTest;
     // Her hareket tek hedefi kesmeli; rastgele fırlatılan diğer ürünler testi etkilemesin.
     for(const other of t.getState().objects){other.x=t.getState().width+other.w*2;other.y=t.getState().height+other.h*2;other.vx=0;other.vy=0;other.gravity=0;other.visible=false;}
     t.spawn(true);const o=t.getState().objects.at(-1);
     o.x=t.getState().width*.25;o.y=t.getState().height*.35;o.vx=0;o.vy=0;o.gravity=0;o.rot=0;o.vr=0;o.visible=true;
     return {x:o.x,y:o.y,w:o.w};
    });
    const bounds=await page.locator('#game').boundingBox();
    await page.mouse.move(bounds.x+o.x-o.w*.7,bounds.y+o.y);await page.mouse.down();
    await page.mouse.move(bounds.x+o.x+o.w*.7,bounds.y+o.y,{steps:2});await page.mouse.up();
    const s=await page.evaluate(()=>window.__gameTest.getState());
    assert.equal(s.cutCount,i);assert.equal(s.comboChain,i);assert.equal(s.cheerCount,i===5?1:0);
   }
   await page.waitForTimeout(650);
   assert.equal(await page.locator('#cheer-count').textContent(),'5 COMBO!');
   assert.equal(await page.locator('#ferhat-cheer').evaluate(e=>({hidden:e.hidden,opacity:getComputedStyle(e).opacity})).then(v=>!v.hidden&&Number(v.opacity)===1),true);
   assert.equal(await page.locator('#ferhat-cheer img').evaluate(e=>e.naturalWidth),1024);
   await page.screenshot({path:path.join(output,'ferhat-real-five-'+viewport.width+'x'+viewport.height+'.png'),scale:'css'});
   assert.deepEqual(errors,[]);await context.close();
  }
  console.log('PASS: Normal oyun saati ve gerçek beş fare kesişiyle, dikey/yatay telefonda Ferhat görünür.');
 }finally{if(browser)await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
