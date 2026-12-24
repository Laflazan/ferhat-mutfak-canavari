// node tests/smoke.cjs — Chrome/Edge veya Playwright Chromium ile gerçek tarayıcı testi.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {createServer}=require('../tools/serve.cjs');
const output=path.resolve(__dirname,'../test-results');
fs.mkdirSync(output,{recursive:true});
const KEY='ferhat-mutfak-canavari-v1';
const server=createServer();
const checks=[];
const check=text=>{checks.push(text);console.log('PASS: '+text);};
const state=page=>page.evaluate(()=>window.__gameTest.getState());
const screenshot=async(page,name)=>{
  await page.locator('#ferhat-cheer').evaluate(el=>{if(!el.hidden)for(const animation of el.getAnimations())animation.finish();});
  return page.screenshot({path:path.join(output,name+'.png'),scale:'css',animations:'disabled'});
};

async function flyingProduct(page) {
  const handle=await page.waitForFunction(()=>{
    const s=window.__gameTest.getState();
    const o=s.objects.find(o=>o.visible&&o.item.value>0&&Math.abs(o.vy)<140);
    return o?{id:o.id,x:o.x,y:o.y,w:o.w,h:o.h,rot:o.rot,item:{value:o.item.value,name:o.item.name}}:false;
  });
  try{return await handle.jsonValue();}finally{await handle.dispose();}
}
// Fizik ayrı doğrulanır; giriş testi sırasında hedefi sabitleyerek yavaş CI
// makinelerinde ürünün komutlar arasında aşağı düşmesini engelle.
async function inputTarget(page,id){
  return page.evaluate(id=>{
    const t=window.__gameTest,s=t.getState();
    let o=s.objects.find(o=>o.id===id);
    if(!o){t.spawn(true);o=t.getState().objects.at(-1);}
    for(const other of t.getState().objects){other.x=-300;other.y=s.height+300;other.vx=other.vy=other.gravity=0;other.visible=false;}
    o.x=s.width*.3;o.y=s.height*.35;o.vx=o.vy=o.gravity=o.rot=o.vr=0;o.visible=true;
    return {id:o.id,x:o.x,y:o.y,w:o.w,h:o.h};
  },id);
}
async function swipe(page, object, touch=false) {
  const bounds=await page.locator('canvas').boundingBox();
  const latest=()=>page.evaluate(id=>window.__gameTest.getState().objects.find(o=>o.id===id),object.id);
  object=await latest()||object;
  const start=Math.max(2,object.x-object.w*.7);
  const y=bounds.y+object.y;
  if (touch) {
    const session=await page.context().newCDPSession(page);
    page.testTouchSession=session;
    const point=(x,y)=>[{x:bounds.x+x,y:bounds.y+y,id:1,radiusX:5,radiusY:5,force:1}];
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:point(start,object.y)});
    for(let i=1;i<=4;i++){
      object=await latest()||object;
      const x=Math.max(2,Math.min(bounds.width-2,object.x+object.w*.7*(i/2-1)));
      await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:point(x,object.y)});
    }
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  } else {
    await page.mouse.move(bounds.x+start,y);
    await page.mouse.down();
    object=await latest()||object;
    await page.mouse.move(bounds.x+object.x,bounds.y+object.y,{steps:2});
    object=await latest()||object;
    await page.mouse.move(bounds.x+Math.min(bounds.width-2,object.x+object.w*.7),bounds.y+object.y,{steps:2});
    await page.mouse.up();
  }
}
// CDP kesişi ve sonraki dokunuşlar aynı oturumdan gönderilmelidir.
async function tap(page,selector) {
  if(!page.testTouchSession)return page.tap(selector);
  const locator=page.locator(selector);
  await locator.scrollIntoViewIfNeeded();
  const r=await locator.boundingBox();
  assert.ok(r,selector+' görünür olmalı');
  const touchPoints=[{x:r.x+r.width/2,y:r.y+r.height/2,id:1,radiusX:5,radiusY:5,force:1}];
  await page.testTouchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints});
  await page.testTouchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
}
async function assertFits(page,selectors,description) {
  const overflow=await page.evaluate(selectors=>{
    const frame=document.querySelector('#app').getBoundingClientRect();
    return selectors.filter(selector=>{
      const r=document.querySelector(selector).getBoundingClientRect();
      return r.width<=0||r.height<=0||r.left<frame.left-.5||r.right>frame.right+.5||r.top<frame.top-.5||r.bottom>frame.bottom+.5;
    });
  },selectors);
  assert.deepEqual(overflow,[],description);
}

(async()=>{
  let browser;
  try {
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const url='http://127.0.0.1:'+server.address().port;
    const executablePath=process.env.CHROME_PATH||[
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
      'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
      'C:/Program Files/Microsoft/Edge/Application/msedge.exe'
    ].find(file=>fs.existsSync(file));
    browser=await chromium.launch({headless:true,...(executablePath?{executablePath}:{})});
    const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});
    const page=await context.newPage();
    await page.addInitScript(()=>{
      window.testCheerPlays=[];
      const original=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(...args){
        if(this.src.includes('ferhat-cheer.wav')){window.testCheerAudio=this;window.testCheerPlays.push({muted:this.muted});}
        return original.apply(this,args);
      };
    });
    const errors=[],failedResponses=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400)failedResponses.push(r.url());});
    await page.goto(url+'/?test=1');
    await page.locator('#home').waitFor({state:'visible'});
    await page.waitForFunction(()=>document.querySelector('#character').naturalWidth>0);
    assert.equal(await page.locator('#character').evaluate(e=>e.naturalWidth),1024);
    await screenshot(page,'mutfak-home');
    await page.tap('#show-help');assert.ok(await page.locator('#modal').isVisible());
    await page.tap('#help-ok');
    await page.tap('#home .sound-toggle');
    assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).sound,KEY),false);
    check('Ferhat görseli, yardım ve kalıcı ses tercihi');

    await page.tap('#start');
    await page.waitForFunction(()=>window.__gameTest.getState().mode==='playing');
    let object=await flyingProduct(page);
    const rising=object.y;
    await page.waitForTimeout(100);
    const moving=await page.evaluate(id=>window.__gameTest.getState().objects.find(o=>o.id===id),object.id);
    assert.ok(moving&&moving.y!==rising,'Ürünün balistik hareketi ilerlemeli');
    object=await inputTarget(page,object.id);
    let before=await state(page);
    await page.evaluate(()=>{
      window.testPointerTypes=[];
      window.testPointerMoves=[];
      document.querySelector('canvas').addEventListener('pointerdown',e=>window.testPointerTypes.push(e.pointerType));
      for(const type of ['pointerdown','pointermove','pointerup'])document.querySelector('canvas').addEventListener(type,e=>window.testPointerMoves.push({type,x:e.clientX,y:e.clientY,id:e.pointerId,buttons:e.buttons}));
    });
    await swipe(page,object);
    let after=await state(page);
    if(after.objects.some(o=>o.id===object.id))console.log('Swipe diagnostic:',JSON.stringify({before:{elapsed:before.elapsed,score:before.score,cuts:before.cutCount},after:{elapsed:after.elapsed,score:after.score,cuts:after.cutCount},target:{x:object.x,y:object.y,w:object.w,h:object.h,rot:object.rot},moves:await page.evaluate(()=>window.testPointerMoves)}));
    assert.ok(!after.objects.some(o=>o.id===object.id),'Hedef ürün kesilmeli');
    assert.ok(after.cutCount>before.cutCount,'Gerçek fare hareketi satış sayısını artırmalı');
    assert.equal(await page.locator('#score').textContent(),'₺'+Math.round(after.score).toLocaleString('tr-TR'));
    assert.ok(after.particleCount>0,'Kesilen ürün parçalanmalı');
    await screenshot(page,'mutfak-play');
    check('Gerçek fare sürüklemesi, fırlatma, dönme, parçalanma ve skor');

    object=await flyingProduct(page);object=await inputTarget(page,object.id);before=await state(page);
    await swipe(page,object,true);after=await state(page);
    assert.ok(!after.objects.some(o=>o.id===object.id),'Dokunmatik hedef kesilmeli');
    assert.ok(after.cutCount>before.cutCount,'Gerçek parmak hareketi satış sayısını artırmalı');
    assert.deepEqual(await page.evaluate(()=>window.testPointerTypes),['mouse','touch']);
    assert.equal(await page.evaluate(()=>scrollY),0);
    check('Gerçek dokunma olaylarıyla parmak kesişi ve kaymayan oyun alanı');

    const combo=await page.evaluate(()=>{
      const t=window.__gameTest;t.step(1.2);
      const before=t.getState().score;
      let sum=0;
      for(let i=0;i<3;i++){t.spawn(true);const o=t.getState().objects.at(-1);sum+=o.item.value;t.cut(o);}
      return {delta:t.getState().score-before,expected:sum+500};
    });
    assert.equal(combo.delta,combo.expected);
    assert.ok((await page.locator('#toast').textContent()).includes('+₺500'));
    check('Üçlü combo bonusu ve ekrandaki geri bildirimi');

    // Eşik görsellerini ve sesi, fizik saatini dondurarak kararlı biçimde kontrol et.
    await page.clock.install();await page.clock.pauseAt(new Date(Date.now()+100));
    const gainCombos=async count=>page.evaluate(count=>{
      const t=window.__gameTest;t.start();for(let i=0;i<70;i++)t.step(.04);
      for(let i=0;i<count;i++){t.spawn(true);const o=t.getState().objects.at(-1);o.x=t.getState().width*.3;o.y=t.getState().height*.4;t.cut(o);}
      for(let i=0;i<25;i++)t.step(.04);
      return t.getState();
    },count);
    const four=await gainCombos(4);assert.equal(four.cheerCount,0);assert.equal(await page.locator('#ferhat-cheer').isVisible(),false);
    const five=await gainCombos(5);
    assert.equal(five.cutCount,5,'İlk tebrik 15 değil, tam 5 doğru üründe gelmeli');
    assert.equal(five.comboChain,5);assert.equal(five.cheerCount,1);
    assert.equal(await page.locator('#cheer-count').textContent(),'5 COMBO!');
    assert.ok(await page.locator('#ferhat-cheer').isVisible());
    assert.equal(await page.locator('#ferhat-cheer img').evaluate(e=>e.naturalWidth),1024);
    assert.equal(await page.evaluate(()=>window.testCheerPlays.length),0,'Sessiz modda ses oynatılmamalı');
    const cheerBox=await page.locator('#ferhat-cheer').boundingBox(),arenaBox=await page.locator('canvas').boundingBox();
    const target={x:cheerBox.x+cheerBox.width/2,y:cheerBox.y+cheerBox.height/2};
    assert.equal(await page.evaluate(p=>document.elementFromPoint(p.x,p.y).id,target),'game','Tebrik katmanı dokunmayı engellememeli');
    const behind=await page.evaluate(p=>{
      const t=window.__gameTest;t.spawn(true);const o=t.getState().objects.at(-1);
      o.x=p.x;o.y=p.y;o.vx=0;o.vy=0;o.gravity=0;o.rot=0;o.vr=0;o.visible=true;return o;
    },{x:target.x-arenaBox.x,y:target.y-arenaBox.y});
    const preCut=await state(page);await swipe(page,behind);assert.ok((await state(page)).score>preCut.score);
    await screenshot(page,'ferhat-combo-5');
    await tap(page,'#play .sound-toggle');await page.waitForTimeout(180);
    assert.equal((await state(page)).saved.sound,true);
    const ten=await gainCombos(10);assert.equal(ten.cutCount,10);assert.equal(ten.cheerCount,2);assert.equal(ten.lastCheerCombo,10);
    let spoken;
    for(let i=0;i<40;i++){
      spoken=await page.evaluate(()=>({paused:window.testCheerAudio.paused,currentTime:window.testCheerAudio.currentTime,error:window.testCheerAudio.error?.code,plays:window.testCheerPlays.filter(x=>!x.muted).length}));
      if(spoken.currentTime>0||spoken.error)break;
      await page.waitForTimeout(100);
    }
    assert.equal(spoken.paused,false);assert.ok(spoken.currentTime>0);assert.equal(spoken.error,undefined);assert.ok(spoken.plays>=2);
    await screenshot(page,'ferhat-combo-10');
    await tap(page,'#play .sound-toggle');assert.equal(await page.evaluate(()=>window.testCheerAudio.paused),true);
    const fifteen=await gainCombos(15);assert.equal(fifteen.cutCount,15);assert.equal(fifteen.cheerCount,3);assert.equal(fifteen.comboChain,15);
    assert.equal(await page.locator('#cheer-count').textContent(),'15 COMBO!');
    await screenshot(page,'ferhat-combo-15');
    const gradual=await page.evaluate(()=>{
      const t=window.__gameTest,before=t.getDifficulty();t.changeScore(100000);const immediate=t.getDifficulty();
      for(let i=0;i<25;i++)t.step(.04);
      const later=t.getDifficulty();t.changeScore(-5000);
      return {before,immediate,later,afterPenalty:t.getDifficulty()};
    });
    assert.deepEqual(gradual.before,gradual.immediate,'Büyük puan artışı aniden hızlandırmamalı');
    assert.ok(gradual.later.spawnInterval<gradual.before.spawnInterval);
    assert.ok(gradual.before.spawnInterval-gradual.later.spawnInterval<.01,'Bir saniyedeki hız artışı küçük olmalı');
    assert.deepEqual(gradual.later,gradual.afterPenalty);
    for(const size of [{width:320,height:568},{width:568,height:320}]){
      await page.setViewportSize(size);await gainCombos(5);
      await screenshot(page,'ferhat-combo-'+size.width+'x'+size.height);
      await assertFits(page,['#ferhat-cheer','#combo-chain'],'Tebrik görünümü '+JSON.stringify(size));
      assert.equal(await page.locator('#ferhat-cheer').evaluate(e=>Number(getComputedStyle(e).opacity)),1);
    }
    await page.setViewportSize({width:390,height:844});await gainCombos(15);
    await page.clock.resume();
    check('Tam 5/10/15 doğru üründe Ferhat, ses ve konuşma balonu; sessiz mod; mobil katman');
    check('Büyük ciro artışında bile aniden sıçramayan, saniyelere yayılan tempo');

    await tap(page,'#pause');
    const paused=await state(page);
    assert.equal(paused.mode,'paused');
    await page.waitForTimeout(150);
    assert.equal((await state(page)).elapsed,paused.elapsed);
    assert.equal((await state(page)).score,paused.score);
    await tap(page,'#resume');
    assert.equal((await state(page)).mode,'playing');
    await tap(page,'#pause');await tap(page,'#end-turn');
    const finished=await state(page);
    assert.equal(finished.mode,'ended');
    assert.equal(finished.saved.last,finished.peak);
    assert.equal(finished.saved.best,finished.peak);
    await screenshot(page,'mutfak-end');
    await tap(page,'#restart');
    await page.waitForFunction(()=>window.__gameTest.getState().mode==='playing');
    assert.equal((await state(page)).target,finished.saved.last);
    await page.evaluate(()=>{
      const t=window.__gameTest;t.spawn(true);
      const o=t.getState().objects.at(-1);o.item=window.BAD_CATALOG[2];t.cut(o);
    });
    const ended=await state(page);
    assert.equal(ended.mode,'ended');
    assert.equal(ended.score,0);
    assert.equal(ended.saved.last,1000);
    assert.equal(ended.saved.best,finished.saved.best);
    await page.reload();
    await page.locator('#home').waitFor({state:'visible'});
    assert.equal(await page.locator('#home-target').textContent(),'₺1.000');
    assert.equal((await state(page)).saved.best,finished.saved.best);
    assert.equal((await state(page)).saved.sound,false);
    check('Mola/devam, vardiya kaydı, yeni hedef, yanlış ürünle Game Over ve yenilemede rekor');

    // Aynı uygulama içinde dikey/yatay geçiş ve fizik alanının yeniden boyutlanması.
    const dimensions=[
      {width:320,height:568},{width:360,height:640},{width:390,height:844},{width:430,height:932},
      {width:568,height:320},{width:667,height:375},{width:844,height:390},{width:1280,height:800}
    ];
    for(const size of dimensions) {
      await page.setViewportSize(size);
      await page.waitForTimeout(80);
      await assertFits(page,['#start','#show-help','.record-strip','.gift-note','.character-stage'],'Ana ekran '+JSON.stringify(size));
      assert.equal(await page.locator('#home').evaluate(e=>e.scrollHeight>e.clientHeight||e.scrollWidth>e.clientWidth),false);
      await screenshot(page,'layout-'+size.width+'x'+size.height);
      await tap(page,'#start');
      await page.waitForFunction(()=>window.__gameTest.getState().width>0);
      await assertFits(page,['#pause','#score','#target','canvas','.play-footer'],'Oyun ekranı '+JSON.stringify(size));
      const bounds=await page.locator('canvas').boundingBox(),s=await state(page);
      assert.ok(bounds.height>150);
      assert.ok(Math.abs(bounds.width-s.width)<1&&Math.abs(bounds.height-s.height)<1);
      const bitmap=await page.locator('canvas').evaluate(e=>({width:e.width,height:e.height}));
      assert.equal(bitmap.width,Math.round(s.width*2));
      assert.equal(bitmap.height,Math.round(s.height*2));
      await tap(page,'#pause');
      await tap(page,'#quit');
    }
    await page.setViewportSize({width:390,height:844});
    await tap(page,'#start');
    await page.waitForFunction(()=>window.__gameTest.getState().mode==='playing');
    await page.setViewportSize({width:844,height:390});
    await page.waitForTimeout(100);
    let resized=await state(page),rect=await page.locator('canvas').boundingBox();
    assert.ok(Math.abs(resized.height-rect.height)<1);
    await screenshot(page,'mutfak-landscape-play');
    await tap(page,'#pause');await tap(page,'#quit');
    check('8 ekran boyutu, yatay mobil yerleşim, Retina Canvas ve oyun sırasında yön değişimi');
    assert.deepEqual(errors,[]);
    assert.deepEqual(failedResponses,[]);
    await context.close();

    // Eski oyun önbelleğini kaldırırken başka uygulamaların önbelleğini koru.
    const offlineContext=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const offline=await offlineContext.newPage();
    const offlineErrors=[];
    offline.on('pageerror',e=>offlineErrors.push(e.message));
    await offline.goto(url+'/style.css');
    await offline.evaluate(async()=>{
      await caches.open('mutfak-canavari-v1');
      await caches.open('other-prototype');
    });
    await offline.goto(url+'/');
    await offline.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
    await offline.waitForFunction(()=>navigator.serviceWorker.controller!==null);
    const keys=await offline.evaluate(()=>caches.keys());
    assert.ok(keys.includes('mutfak-canavari-v1.2.0'));
    assert.ok(!keys.includes('mutfak-canavari-v1'));
    assert.ok(keys.includes('other-prototype'));
    const storedAudio=await offline.evaluate(async()=>{const response=await caches.match('./assets/audio/ferhat-cheer.wav');return {type:response.headers.get('content-type'),bytes:(await response.arrayBuffer()).byteLength};});
    assert.equal(storedAudio.type,'audio/wav');assert.ok(storedAudio.bytes>100000);
    assert.equal(await offline.evaluate(()=>window.__gameTest),undefined,'Normal oyunda test arayüzü bulunmamalı');
    await offlineContext.setOffline(true);
    await offline.goto(url+'/?source=home-screen');
    await offline.waitForFunction(()=>document.querySelector('#character').naturalWidth>0);
    await offline.tap('#home .sound-toggle');
    await offline.tap('#start');
    await offline.waitForFunction(()=>document.querySelector('#countdown').hidden);
    await offline.waitForTimeout(700);
    const painted=await offline.locator('canvas').evaluate(e=>{
      const data=e.getContext('2d').getImageData(0,0,e.width,e.height).data;
      for(let i=3;i<data.length;i+=4)if(data[i])return true;
      return false;
    });
    assert.ok(painted,'Çevrimdışı oyunda ürünler çizilmeli');
    await screenshot(offline,'mutfak-offline');
    await offline.tap('#pause');await offline.tap('#end-turn');
    assert.ok(await offline.locator('#restart').isVisible());
    assert.deepEqual(offlineErrors,[]);
    await offlineContext.close();
    check('PWA sürüm güncellemesi, diğer önbelleklerin korunması ve tamamen çevrimdışı oynama');

    fs.writeFileSync(path.join(output,'report.json'),JSON.stringify({
      browser:await browser.version(),checks,viewports:dimensions,javascriptErrors:errors,failedResponses
    },null,2));
    console.log('Tüm tarayıcı kontrolleri geçti. Görseller ve rapor: test-results/');
  } finally {
    if(browser)await browser.close();
    await new Promise(resolve=>server.close(resolve));
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
