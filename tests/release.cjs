// Yayın klasörünün içeriğini ve alt klasörden çalışan gerçek PWA'yı doğrula.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {loadImage}=require('@napi-rs/canvas');
const {createServer}=require('../tools/serve.cjs');
const {publicFiles}=require('../tools/public-files.cjs');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'dist'),output=path.join(root,'test-results');
const {files,cache}=publicFiles(),metadata=JSON.parse(fs.readFileSync(path.join(dir,'release-manifest.json'),'utf8'));
const allowed=new Set([...files,'release-manifest.json']);
const actual=fs.readdirSync(dir,{recursive:true}).filter(file=>fs.statSync(path.join(dir,file)).isFile()).map(file=>file.split(path.sep).join('/'));
assert.deepEqual(actual.sort(),[...allowed].sort(),'Yayın klasörü yalnızca herkese açık oyun dosyalarını içermeli');
assert.equal(metadata.cache,cache);
for(const file of files){
 const bytes=fs.readFileSync(path.join(dir,file));assert.ok(bytes.length>0,file);
 if(file.endsWith('.js'))new vm.Script(bytes.toString('utf8'),{filename:file});
 if(file!=='game.js')assert.ok(bytes.equals(fs.readFileSync(path.join(root,file))),file+' güncel olmalı');
}
assert.equal(fs.readFileSync(path.join(dir,'game.js'),'utf8').includes('__gameTest'),false);
const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
for(const match of html.matchAll(/(?:src|href)="([^"]+)"/g))assert.ok(allowed.has(match[1]),'Eksik HTML kaynağı: '+match[1]);
const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.webmanifest'),'utf8'));
assert.equal(manifest.display,'standalone');assert.equal(manifest.lang,'tr');
const server=createServer({root:dir,basePath:'/gift/'});
(async()=>{
 let browser;
 const report={version:metadata.version,cache,physicalDevicesTested:false,httpsDeploymentTested:false,checks:[],files:metadata.files.length,bytes:metadata.files.reduce((n,f)=>n+f.bytes,0)};
 try{
  for(const icon of manifest.icons){const image=await loadImage(path.join(dir,icon.src));assert.equal(icon.sizes,image.width+'x'+image.height);}
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/gift/';
  const executablePath=process.env.CHROME_PATH||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p=>fs.existsSync(p));
  browser=await chromium.launch({headless:true,...(executablePath?{executablePath}:{})});
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),page=await context.newPage(),errors=[],badResponses=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)badResponses.push(r.status()+' '+new URL(r.url()).pathname);});
  await page.goto(url+'?test=1',{waitUntil:'domcontentloaded'});
  console.log('CHECK: Yayın HTML/JS ve açılış yükleniyor.');
  assert.equal(await page.evaluate(()=>typeof window.__gameTest),'undefined','Yayın sürümünde debug kancası olmamalı');
  await page.locator('#home').waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('#start').disabled);
  await page.tap('#home .sound-toggle');await page.tap('#start');
  assert.ok(await page.locator('#countdown').isVisible());await page.waitForFunction(()=>document.querySelector('#countdown').hidden);
  await page.waitForTimeout(700);
  const painted=await page.locator('#game').evaluate(e=>{const p=e.getContext('2d').getImageData(0,0,e.width,e.height).data;for(let i=3;i<p.length;i+=4)if(p[i])return true;return false;});
  assert.ok(painted,'Yayın paketinde ürünler çizilmeli');
  await page.screenshot({path:path.join(output,'release-game.png'),scale:'css'});
  await page.tap('#pause');assert.ok(await page.locator('#resume').isVisible());
  const frozen=await page.locator('#game').evaluate(e=>e.toDataURL());await page.waitForTimeout(200);
  assert.equal(await page.locator('#game').evaluate(e=>e.toDataURL()),frozen,'Mola sırasında fizik/çizim durmalı');
  await page.tap('#resume');
  // Debug API kullanmadan, dört kaçırmanın normal Game Over oluşturmasını bekle.
  await page.locator('#restart').waitFor({state:'visible',timeout:20000});
  console.log('CHECK: Gerçek Game Over ve kayıt doğrulanıyor.');
  assert.equal(await page.locator('#score').textContent(),'₺0');
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('ferhat-mutfak-canavari-v1')));
  assert.equal(saved.last,1000);assert.equal(saved.best,1000);
  await page.tap('#menu');assert.equal(await page.locator('#home-target').textContent(),'₺1.000');
  await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
  const scope=await page.evaluate(()=>navigator.serviceWorker.ready.then(r=>r.scope));assert.equal(scope,url);
  await context.setOffline(true);await page.goto(url);
  await page.locator('#home').waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('#start').disabled);
  assert.equal(await page.locator('#home-best').textContent(),'₺1.000');
  assert.equal(await page.locator('#character').evaluate(e=>e.naturalWidth),1024);
  assert.equal(await page.evaluate(()=>typeof window.__gameTest),'undefined');
  assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);
  await context.close();
  report.checks=['Yalnızca '+files.length+' herkese açık çalışma dosyası','Özel ses kaynakları ve geliştirme dosyaları pakette yok','Debug/test API üretim sürümünden çıkarıldı','Manifest ve 192/512 ikonları doğru','/gift/ alt yolunda başlatma, çizim ve mola/devam','Gerçek kaçırmalarla Game Over ve kalıcı kayıt','Servis çalışanı kapsamı, çevrimdışı açılış ve kayıtların korunması','JavaScript ve HTTP kaynak hatası yok'];
  report.readyForStaticHosting=true;
  fs.writeFileSync(path.join(output,'release-audit.json'),JSON.stringify(report,null,2));
  console.log('PASS: Yayın paketi — temiz içerik, debug kapalı, alt klasör, gerçek Game Over, kayıt, offline ve sıfır JS/HTTP hatası.');
 }finally{if(browser)await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
