// Android/Chromium ve iPhone/WebKit profilleriyle mobil yayın kontrolleri.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const output=path.resolve(__dirname,'../test-results');
process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(output,'browser-cache');
const {chromium,webkit,devices}=require('playwright');
const {createServer}=require('../tools/serve.cjs');
const server=createServer(),report={physicalDevices:false,engines:[],checks:[]};
fs.mkdirSync(output,{recursive:true});
const chrome=process.env.CHROME_PATH||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p=>fs.existsSync(p));

async function tap(page,selector,session){
 if(!session)return page.tap(selector);
 const target=page.locator(selector);await target.scrollIntoViewIfNeeded();const r=await target.boundingBox();assert.ok(r);
 await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2,id:1,radiusX:4,radiusY:4}]});
 await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
}
async function fits(page,selectors){
 const bad=await page.evaluate(selectors=>{
  const f=document.querySelector('#app').getBoundingClientRect();
  return selectors.filter(s=>{const r=document.querySelector(s).getBoundingClientRect();return !r.width||!r.height||r.left<f.left-.5||r.right>f.right+.5||r.top<f.top-.5||r.bottom>f.bottom+.5;});
 },selectors);assert.deepEqual(bad,[]);
}
async function waitHome(page){
 await page.locator('#home').waitFor({state:'visible'});await page.waitForFunction(()=>window.__gameTest.getState().assetsReady);
 assert.equal(await page.locator('#start').isEnabled(),true);
}
async function bootProbe(page){
 await page.addInitScript(()=>{
  document.addEventListener('DOMContentLoaded',()=>{
   const splash=document.querySelector('#splash'),home=document.querySelector('#home');
   window.bootCheck={seen:!splash.hidden&&home.hidden,started:performance.now(),finished:null};
   const observer=new MutationObserver(()=>{if(splash.hidden){window.bootCheck.finished=performance.now();observer.disconnect();}});
   observer.observe(splash,{attributes:true,attributeFilter:['hidden']});
  });
  const play=HTMLMediaElement.prototype.play;
  window.mobileAudioEvents=[];
  HTMLMediaElement.prototype.play=function(...args){
   const cheer=this.src.includes('ferhat-cheer.wav');if(cheer){window.mobileCheerAudio=this;window.mobileAudioEvents.push({event:'play',muted:this.muted,when:performance.now()});}
   const promise=play.apply(this,args);if(cheer)promise.then(()=>window.mobileAudioEvents.push({event:'started',when:performance.now()}),e=>window.mobileAudioEvents.push({event:'rejected',name:e.name,message:e.message}));return promise;
  };
 });
}
async function mediaProgress(page){
 for(let i=0;i<50;i++){
  const state=await page.evaluate(()=>{const a=window.mobileCheerAudio;return a?{time:a.currentTime,paused:a.paused,error:a.error?.code}:null;});
  if(state?.time>0)return state;
  if(state?.error)throw Error('Tebrik sesinin kod çözme hatası: '+state.error);
  await page.waitForTimeout(100);
 }
 throw Error('Tebrik sesi ilerlemedi: '+JSON.stringify(await page.evaluate(()=>{const a=window.mobileCheerAudio;return {media:a?{time:a.currentTime,paused:a.paused,muted:a.muted,readyState:a.readyState,error:a.error?.code}:null,events:window.mobileAudioEvents,mode:window.__gameTest.getState().mode,cheerTime:window.__gameTest.getState().cheerTime};})));
}

(async()=>{
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port;
  const engines=[['chromium',chromium,devices['Pixel 7']]];
  if(fs.existsSync(webkit.executablePath()))engines.push(['webkit',webkit,devices['iPhone 13']]);
  else if((process.env.MOBILE_ENGINES||'').includes('webkit'))throw Error('WebKit kurulmalı: PLAYWRIGHT_BROWSERS_PATH=test-results/browser-cache npx playwright install webkit');
  else console.log('SKIP: WebKit tarayıcısı kurulu değil; yalnızca Chromium çalıştırılacak.');
  for(const [name,type,device]of engines){
   if(process.env.MOBILE_ENGINES&&!process.env.MOBILE_ENGINES.split(',').includes(name))continue;
   const browser=await type.launch({headless:true,...(name==='chromium'&&chrome?{executablePath:chrome}:{})});
   try{
    const context=await browser.newContext({...device,locale:'tr-TR'}),page=await context.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));await bootProbe(page);
    await page.goto(url+'/?test=1',{waitUntil:'domcontentloaded'});
    assert.equal(await page.locator('#splash').getAttribute('aria-label'),'MADE BY MsF');
    await page.waitForTimeout(220);
    if(await page.locator('#splash').isVisible())await page.screenshot({path:path.join(output,'splash-'+name+'.png'),scale:'css'});
    await waitHome(page);
    const boot=await page.evaluate(()=>({...window.bootCheck,duration:performance.getEntriesByName('msf-splash-end')[0].startTime-performance.getEntriesByName('msf-splash-start')[0].startTime}));
    assert.equal(boot.seen,true);assert.ok(boot.duration>=900&&boot.duration<2500,'Açılış süresi: '+JSON.stringify(boot));
    await fits(page,['#start','#show-help','.record-strip']);
    await page.tap('#show-help');await page.tap('#help-ok');
    await page.tap('#start');await page.waitForFunction(()=>window.__gameTest.getState().mode==='playing',null,{timeout:name==='webkit'?60000:30000});
    const target=await page.evaluate(()=>{
     const t=window.__gameTest;
     for(const o of t.getState().objects){o.x=-200;o.y=t.getState().height+200;o.vx=0;o.vy=0;o.gravity=0;o.visible=false;}
     t.spawn(true);const o=t.getState().objects.at(-1);o.x=t.getState().width*.3;o.y=t.getState().height*.35;o.vx=0;o.vy=0;o.gravity=0;o.rot=0;o.vr=0;o.visible=true;
     return {x:o.x,y:o.y,w:o.w,value:o.item.value};
    });
    const r=await page.locator('#game').boundingBox();let session;
    if(name==='chromium'){
     session=await context.newCDPSession(page);
     const points=x=>[{x:r.x+x,y:r.y+target.y,id:1,radiusX:4,radiusY:4}];
     await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points(target.x-target.w*.7)});
     for(let i=1;i<=4;i++)await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points(target.x-target.w*.7+target.w*1.4*i/4)});
     await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }else{
     await page.mouse.move(r.x+target.x-target.w*.7,r.y+target.y);await page.mouse.down();await page.mouse.move(r.x+target.x+target.w*.7,r.y+target.y,{steps:3});await page.mouse.up();
    }
    assert.equal(await page.evaluate(()=>window.__gameTest.getState().score),1000+target.value);
    await page.evaluate(()=>{const t=window.__gameTest;for(let i=0;i<4;i++){t.spawn(true);t.cut(t.getState().objects.at(-1));}});
    assert.equal(await page.locator('#cheer-count').textContent(),'5 COMBO!');
    // Bu Windows WebKit derlemesinde AudioContext yok; yalın WAV denemesi de
    // gerçek dosyayı oynatmıyor. Bu ortamı iPhone ses testi geçmiş gibi raporlama.
    const audioUnavailable=name==='webkit'&&process.platform==='win32'&&await page.evaluate(()=>!window.AudioContext&&!window.webkitAudioContext);
    if(audioUnavailable){
     assert.ok(await page.evaluate(()=>window.mobileAudioEvents.some(e=>e.event==='play'&&!e.muted)));
     report.checks.push('WebKit/Windows: gerçek ses oynatma doğrulanamadı; iPhone üzerinde tebrik sesi ayrıca kontrol edilmeli.');
     console.log('SKIP: WebKit/Windows gerçek ses oynatma; ses başlatma komutu ve susturma kontrol ediliyor.');
    }else assert.ok((await mediaProgress(page)).time>0);
    await tap(page,'#play .sound-toggle',session);assert.equal(await page.evaluate(()=>window.mobileCheerAudio.paused),true);
    // Sekme/uygulama arka plana alınmasını taklit et: skor ve zaman korunmalı.
    await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));delete document.hidden;});
    const paused=await page.evaluate(()=>window.__gameTest.getState());assert.equal(paused.mode,'paused');
    await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>window.__gameTest.getState().elapsed),paused.elapsed);
    await tap(page,'#resume',session);assert.equal(await page.evaluate(()=>window.__gameTest.getState().mode),'playing');
    await page.setViewportSize({width:844,height:390});
    // WebKit resize olayını CSS yerleşiminden bir sonraki turda gönderebilir.
    await page.waitForFunction(()=>{const e=document.querySelector('#game'),r=e.getBoundingClientRect(),d=Math.min(2.5,devicePixelRatio);return e.width===Math.round(r.width*d)&&e.height===Math.round(r.height*d);});
    await fits(page,['#pause','#score','#game','.play-footer']);
    const bitmap=await page.locator('#game').evaluate(e=>({width:e.width,height:e.height,rect:e.getBoundingClientRect().toJSON(),dpr:Math.min(2.5,devicePixelRatio)}));
    assert.equal(bitmap.width,Math.round(bitmap.rect.width*bitmap.dpr));
    assert.equal(bitmap.height,Math.round(bitmap.rect.height*bitmap.dpr));
    await tap(page,'#pause',session);await tap(page,'#end-turn',session);
    const saved=await page.evaluate(()=>window.__gameTest.getState().saved);await tap(page,'#menu',session);
    assert.ok(await page.locator('#splash').isHidden());assert.ok(await page.locator('#home').isVisible());
    await page.reload();await waitHome(page);
    assert.equal(await page.evaluate(()=>window.__gameTest.getState().saved.best),saved.best);
    await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
    await context.setOffline(true);await page.reload();await waitHome(page);
    assert.ok(await page.locator('#character').evaluate(e=>e.naturalWidth>0));
    assert.deepEqual(errors,[]);
    report.engines.push({name,version:browser.version(),device:device.defaultBrowserType==='webkit'?'iPhone/WebKit':'Android/Chromium',splashMs:Math.round(boot.duration),audio:audioUnavailable?'unverified-windows-webkit':true,offline:true,javascriptErrors:errors});
    await context.close();

    // Hareket azaltma açıkken logo bir saniye boyunca okunur kalmalı.
    const quiet=await browser.newContext({viewport:{width:360,height:640},hasTouch:true,isMobile:true,reducedMotion:'reduce'}),quietPage=await quiet.newPage();
    await quietPage.clock.install();await quietPage.clock.pauseAt(new Date(Date.now()+100));
    await quietPage.goto(url+'/?test=1',{waitUntil:'domcontentloaded'});
    assert.ok(await quietPage.locator('#splash').isVisible());assert.equal(await quietPage.locator('.splash-brand').evaluate(e=>getComputedStyle(e).opacity),'1');
    await quietPage.screenshot({path:path.join(output,'splash-'+name+'.png'),scale:'css'});
    await quietPage.clock.runFor(1001);
    await waitHome(quietPage);await quiet.close();
    console.log('PASS: '+name+' — 1 saniyelik MsF açılışı, mobil yerleşim, kesme, tebrik görseli, '+(audioUnavailable?'ses komutları (gerçek oynatma hariç)':'gerçek tebrik sesi')+', arka plan/mola, yön değiştirme, kayıt ve çevrimdışı açılış.');

    if(name==='chromium'){
     const notch=await browser.newContext({viewport:{width:320,height:568},hasTouch:true,isMobile:true}),p=await notch.newPage(),cdp=await notch.newCDPSession(p);
     await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:44,bottom:34,left:0,right:0}});
     await p.goto(url+'/?test=1');await waitHome(p);
     const padding=await p.locator('#home').evaluate(e=>({top:parseFloat(getComputedStyle(e).paddingTop),bottom:parseFloat(getComputedStyle(e).paddingBottom)}));
     assert.ok(padding.top>=44&&padding.bottom>=34);await fits(p,['#start','#show-help']);
     await tap(p,'#home .sound-toggle',cdp);await tap(p,'#start',cdp);
     await p.waitForFunction(()=>window.__gameTest.getState().mode==='playing');
     assert.ok(await p.locator('.hud').evaluate(e=>parseFloat(getComputedStyle(e).paddingTop)>=44));
     assert.ok(await p.locator('.play-footer').evaluate(e=>parseFloat(getComputedStyle(e).paddingBottom)>=34));
     await p.screenshot({path:path.join(output,'mobile-safe-area-portrait.png'),scale:'css'});
     await tap(p,'#pause',cdp);await p.setViewportSize({width:844,height:390});
     await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:0,bottom:21,left:44,right:44}});
     await tap(p,'#resume',cdp);await fits(p,['#pause','#game','.play-footer']);
     assert.ok(await p.locator('.play-footer').evaluate(e=>parseFloat(getComputedStyle(e).paddingBottom)>=21));
     await p.screenshot({path:path.join(output,'mobile-safe-area-landscape.png'),scale:'css'});await notch.close();
     report.checks.push('Çentik ve alt hareket çubuğu: 44/34 px dikey, 44/21 px yatay güvenli alan');
    }
   }finally{await browser.close();}
  }
  // İlk bağlantı yavaş veya bir görsel hatalıysa görünmez ürünlerle oyun başlamamalı.
  const browser=await chromium.launch({headless:true,...(chrome?{executablePath:chrome}:{})});
  try{
   const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),page=await context.newPage();
   let releaseImage;const hold=new Promise(resolve=>{releaseImage=resolve;});
   await context.route('**/assets/products/catalog-0-0.png',async route=>{await hold;await route.continue();});
   await page.goto(url+'/?test=1',{waitUntil:'domcontentloaded'});await page.locator('#home').waitFor({state:'visible'});
   assert.equal(await page.locator('#start').isEnabled(),false);assert.ok(await page.locator('#asset-status').isVisible());
   releaseImage();await waitHome(page);await context.close();
   const failure=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),p=await failure.newPage();let fail=true;
   await failure.route('**/assets/products/catalog-0-0.png',route=>fail?route.abort():route.continue());
   await p.goto(url+'/?test=1');await p.locator('#home').waitFor({state:'visible'});
   assert.equal(await p.locator('#start').isEnabled(),false);assert.ok(await p.locator('#retry-assets').isVisible());
   fail=false;const navigation=p.waitForEvent('domcontentloaded');await p.tap('#retry-assets');await navigation;await waitHome(p);await failure.close();
   const noJs=await browser.newContext({javaScriptEnabled:false}),noJsPage=await noJs.newPage();await noJsPage.goto(url+'/');assert.ok(await noJsPage.locator('.no-script').isVisible());await noJs.close();
   report.checks.push('Yavaş/hatalı görsel yüklemesinde başlatma kilidi, yeniden deneme ve JavaScript kapalı durumu');
  }finally{await browser.close();}
  fs.writeFileSync(path.join(output,'mobile-report.json'),JSON.stringify(report,null,2));
  console.log('PASS: Mobil güvenli alan, yavaş/hatalı yükleme, yeniden deneme ve azaltılmış hareket kontrolleri.');
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
