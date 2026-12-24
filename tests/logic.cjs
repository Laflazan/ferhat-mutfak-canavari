// node tests/logic.cjs — gerçek Canvas ile, tarayıcı gerektirmeyen oyun testleri.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {createCanvas, loadImage} = require('@napi-rs/canvas');
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'test-results');
fs.mkdirSync(output, {recursive:true});
const KEY = 'ferhat-mutfak-canavari-v1';
const storage = {};
let images;

class Element {
  constructor() {
    this.hidden = false;
    this.textContent = '';
    this.style = {setProperty(){}};
    this.listeners = {};
    this.classList = {add(){}};
    this.parentElement = this;
  }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  dispatch(type, event) { for (const fn of this.listeners[type] || []) fn(event); }
  querySelector() { return new Element(); }
  append() {} setAttribute() {} focus() {} setPointerCapture() {} releasePointerCapture() {}
  getBoundingClientRect() { return {width:390, height:630, left:0, top:0}; }
}

function harness({unavailable=false} = {}) {
  const elements = {};
  const get = id => elements[id] ||= new Element();
  const document = {getElementById:get, querySelectorAll:()=>[], addEventListener(){}, createElement:()=>new Element()};
  const canvas = createCanvas(390,630), surface = get('game');
  get('character').complete=true;get('character').naturalWidth=1024;
  surface.getContext = () => canvas.getContext('2d');
  Object.defineProperties(surface, {
    width:{get:()=>canvas.width, set:v=>{canvas.width=v;}},
    height:{get:()=>canvas.height, set:v=>{canvas.height=v;}}
  });
  let imageIndex = 0;
  class LocalImage { constructor() { return images[imageIndex++]; } }
  const window = {addEventListener(){}, devicePixelRatio:1}, callbacks = [];
  const localStorage = {
    getItem(key) { if (unavailable) throw Error('Storage unavailable'); return storage[key]; },
    setItem(key, value) { if (unavailable) throw Error('Storage unavailable'); storage[key]=value; }
  };
  const context = {window, document, Image:LocalImage, localStorage,
    location:{search:'?test=1',protocol:'file:'}, navigator:{}, URLSearchParams,
    performance:{now:()=>100}, requestAnimationFrame:fn=>{callbacks.push(fn);return callbacks.length;},
    setTimeout:()=>1, clearTimeout(){}, console};
  vm.createContext(context);
  for (const file of ['catalog.js','game.js']) vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context);
  return {test:window.__gameTest, canvas, surface, get, window, callbacks};
}

function play() {
  const h = harness();
  h.test.start();
  for (let i=0;i<70;i++) h.test.step(.04);
  assert.equal(h.test.getState().mode,'playing');
  return h;
}
function product(h, item) {
  h.test.spawn(true);
  const o = h.test.getState().objects.at(-1);
  if (item) o.item = item;
  o.x=195; o.y=300; o.rot=0; o.visible=true;
  return o;
}
function event(x, y, extra={}) {
  return {pointerId:1, button:0, clientX:x, clientY:y, preventDefault(){}, ...extra};
}

(async()=>{
  images = await Promise.all([...Array.from({length:8},(_,i)=>Array.from({length:4},(_,j)=>'products/catalog-'+i+'-'+j+'.png')).flat(),'distractors.png',...['sofa','armchair','wardrobe','dresser'].map(name=>'obstacles/'+name+'.png')]
    .map(name=>loadImage(path.join(root,'assets',name))));
  for (const im of images) {
    Object.defineProperty(im,'src',{set(){},get(){return '';}});
    if (!im.naturalWidth) Object.defineProperty(im,'naturalWidth',{get(){return this.width;}});
    if (!im.naturalHeight) Object.defineProperty(im,'naturalHeight',{get(){return this.height;}});
  }
  let h = harness(), t = h.test;
  assert.equal(h.window.CATALOG.flatMap(row=>row.names).length,32);
  t.start();
  assert.equal(t.getState().score,1000);
  assert.equal(t.getState().mode,'countdown');
  t.step(.04);
  assert.equal(t.getState().objects.length,0,'Geri sayımda ürün fırlatılmaz');
  for (let i=0;i<85;i++) t.step(.04);
  let o = t.getState().objects.find(o=>o.visible);
  assert.ok(o && o.vy<0,'İlk ürün görünür alana yükselmeli');
  const y=o.y, rotation=o.rot;
  t.step(.04);
  assert.ok(o.y<y && o.rot!==rotation,'Fırlatma ve dönme ilerlemeli');
  h.callbacks.shift()(100);
  fs.writeFileSync(path.join(output,'mutfak-arena-test.png'),h.canvas.toBuffer('image/png'));
  assert.ok(t.segmentHits(o,{x:o.x-100,y:o.y},{x:o.x+100,y:o.y}));
  assert.equal(t.segmentHits(o,{x:-200,y:-200},{x:-100,y:-100}),false);

  // Basılı sürükleme, son bırakma konumu, sağ tuş ve iptal edilen dokunuş.
  h=play(); t=h.test; o=product(h);
  let before=t.getState().score;
  h.surface.dispatch('pointerdown',event(125,300));
  h.surface.dispatch('pointermove',event(265,300));
  h.surface.dispatch('pointerup',event(265,300));
  assert.equal(t.getState().score,before+o.item.value);
  assert.equal(t.getState().particleCount,13,'Kesilen ürün ikiye ayrılmalı ve parçacık üretmeli');
  h=play();t=h.test;o=product(h);before=t.getState().score;
  h.surface.dispatch('pointerdown',event(125,300));
  h.surface.dispatch('pointerup',event(265,300));
  assert.equal(t.getState().score,before+o.item.value,'Hızlı kesişte son bırakma noktası işlenmeli');
  h=play();t=h.test;o=product(h);before=t.getState().score;
  h.surface.dispatch('pointerdown',event(125,300,{button:2}));
  h.surface.dispatch('pointermove',event(265,300,{button:2}));
  h.surface.dispatch('pointerup',event(265,300,{button:2}));
  assert.equal(t.getState().score,before,'Sağ fare tuşu kesmemeli');
  h.surface.dispatch('pointerdown',event(125,300));
  h.surface.dispatch('pointercancel',event(125,300));
  h.surface.dispatch('pointermove',event(265,300));
  assert.equal(t.getState().score,before,'İptal edilen dokunuş kesmemeli');
  h.surface.dispatch('pointerdown',event(125,300));
  h.surface.dispatch('pointerdown',event(265,300,{pointerId:2}));
  h.surface.dispatch('pointermove',event(195,300,{pointerId:2}));
  assert.equal(t.getState().score,before,'İkinci parmak ilk hareketi ele geçirmemeli');
  h.surface.dispatch('pointermove',event(265,300));
  h.surface.dispatch('pointerup',event(265,300));
  assert.equal(t.getState().score,before+o.item.value);

  h=play();t=h.test;
  for (let i=0;i<6;i++) {
    o=product(h);before=t.getState().score;t.cut(o);
    assert.equal(t.getState().score,before+o.item.value+((i+1)%3===0?500:0));
  }
  h=play();t=h.test;
  t.cut(product(h));t.cut(product(h));
  for (let i=0;i<30;i++) t.step(.04);
  o=product(h);before=t.getState().score;t.cut(o);
  assert.equal(t.getState().score,before+o.item.value,'1,15 saniye aşılınca yalnızca üçlü bonus sıfırlanmalı');
  assert.equal(t.getState().streak,1);
  assert.equal(t.getState().comboChain,3,'Ürün beklerken doğru kesiş serisi korunmalı');

  // Her doğru ürün bir combo: ilk tebrik tam beşinci kesişte görünür.
  h=play();t=h.test;
  for(let i=1;i<=15;i++){
    t.cut(product(h));
    assert.equal(t.getState().comboChain,i);
    assert.equal(t.getState().cheerCount,Math.floor(i/5));
    if(i%5===0){
      assert.equal(t.getState().lastCheerCombo,i);
      assert.equal(h.get('cheer-count').textContent,i+' COMBO!');
      assert.equal(h.get('ferhat-cheer').hidden,false);
    }
  }
  assert.equal(t.getState().bestComboChain,15);
  t.step(.01);assert.equal(t.getState().cheerCount,3,'Aynı eşik iki kere ödüllendirilmemeli');
  h.get('pause').onclick();const cheerPaused=t.getState().cheerTime;t.step(1);
  assert.equal(t.getState().cheerTime,cheerPaused,'Mola, tebrik süresini de dondurmalı');
  h.get('resume').onclick();
  t.cut(product(h,h.window.BAD_CATALOG[0]));
  assert.equal(t.getState().comboChain,0,'Yanlış ürün combo serisini sıfırlamalı');
  assert.equal(t.getState().bestComboChain,15);
  for(let i=0;i<3;i++)t.cut(product(h));
  assert.equal(t.getState().comboChain,3);
  for(const flying of t.getState().objects){flying.y=250;flying.vy=0;flying.gravity=0;}
  for(let i=0;i<30;i++)t.step(.04);
  assert.equal(t.getState().comboChain,3,'Süre aşımı doğru ürün serisini bozmamalı');
  assert.equal(t.getState().streak,0,'Hızlı üçlü bonusun süresi dolmalı');
  for(let i=0;i<2;i++)t.cut(product(h));
  assert.equal(t.getState().comboChain,5);
  assert.equal(t.getState().cheerCount,4,'Yeni serinin beşinci ürününde yeniden tebrik gelmeli');
  o=product(h);o.y=t.getState().height+o.h*2;o.vy=100;t.step(.001);
  assert.equal(t.getState().comboChain,0,'Kaçan mutfak ürünü combo serisini sıfırlamalı');
  t.finish();assert.equal(h.get('ferhat-cheer').hidden,true,'Oyun sonunda tebrik kapanmalı');
  t.start();assert.equal(t.getState().comboChain,0);assert.equal(t.getState().cheerCount,0);assert.equal(t.getState().bestComboChain,0);

  // Büyük ciro sıçraması bile anında hızlandırmamalı; tempo kare kare yükselmeli.
  h=play();t=h.test;const slow=t.getDifficulty();
  t.spawn(true);const slowGravity=t.getState().objects.at(-1).gravity;
  t.changeScore(200000);
  assert.deepEqual(t.getDifficulty(),slow,'Skor birden artsa bile tempo o anda değişmemeli');
  let previous=slow;
  for(let i=0;i<2010;i++){
    t.step(.04);const current=t.getDifficulty();
    assert.ok(previous.spawnInterval-current.spawnInterval<.001,'Tek karede geliş hızı sıçramamalı');
    assert.ok(current.flightSpeed-previous.flightSpeed<.001,'Tek karede uçuş hızı sıçramamalı');
    assert.ok(current.progress>=previous.progress,'Tempo geriye gitmemeli');
    if(current.level<=2){
      assert.equal(current.spawnInterval,1.05-.70*current.progress,'İlk iki vardiyanın geliş temposu korunmalı');
      assert.equal(current.flightSpeed,1+.55*current.progress,'İlk iki vardiyanın uçuş hızı korunmalı');
      assert.equal(current.badChance,.20+.20*current.progress,'İlk iki vardiyanın yanlış ürün olasılığı korunmalı');
      assert.equal(current.doubleChance,0);assert.equal(current.tripleChance,0);
    }else if(current.progress<1){
      assert.ok(current.spawnInterval<1.05-.70*current.progress,'Üçüncü vardiyadan sonra geliş daha sık olmalı');
      assert.ok(current.flightSpeed>1+.55*current.progress,'Üçüncü vardiyadan sonra ürünler daha hızlı uçmalı');
      assert.ok(current.badChance>.20+.20*current.progress,'Üçüncü vardiyadan sonra yanlış ürün riski artmalı');
    }
    if(i===249){
      assert.ok(current.spawnInterval>.95&&current.flightSpeed<1.08,'İlk 10 saniye yumuşak kalmalı');
      assert.equal(current.doubleChance,0,'Başlangıçta ani çift ürün dalgası olmamalı');
    }
    previous=current;
  }
  const fast=t.getDifficulty();
  t.spawn(true);assert.ok(t.getState().objects.at(-1).gravity>slowGravity);
  assert.ok(fast.spawnInterval<slow.spawnInterval);
  assert.ok(fast.flightSpeed>slow.flightSpeed);
  assert.ok(fast.badChance>slow.badChance);
  assert.ok(fast.doubleChance>slow.doubleChance&&fast.tripleChance>0);
  assert.ok(fast.spawnInterval>=.29&&fast.flightSpeed<=1.65&&fast.badChance<=.43);
  t.changeScore(-5000);assert.deepEqual(t.getDifficulty(),fast,'Ceza alınca kazanılan hız düşmemeli');
  t.start();assert.deepEqual(t.getDifficulty(),slow,'Yeni vardiya başlangıç hızına dönmeli');

  h=play();t=h.test;t.changeScore(20000);
  assert.equal(h.window.BAD_CATALOG.length,7);
  for (const bad of h.window.BAD_CATALOG) {
    o=product(h,bad);before=t.getState().score;t.cut(o);
    assert.equal(t.getState().score,before+bad.value,bad.name+' cezası');
    assert.equal(t.getState().streak,0);
  }
  o=product(h);o.y=t.getState().height+o.h*2;o.vy=100;
  before=t.getState().score;t.step(.001);
  assert.equal(t.getState().score,before-250,'Kaçan mutfak ürünü cezası');
  assert.equal(t.getState().missCount,1);
  o=product(h,h.window.BAD_CATALOG[0]);o.y=t.getState().height+o.h*2;o.vy=100;
  before=t.getState().score;t.step(.001);
  assert.equal(t.getState().score,before,'Kaçan yanlış ürün cezasız olmalı');
  h.get('pause').dispatch('pointerdown',event(0,0,{pointerType:'touch'}));
  assert.equal(t.getState().mode,'paused','Dokunmatik mola click beklemeden açılmalı');
  const paused=t.getState();t.step(.04);
  assert.equal(t.getState().elapsed,paused.elapsed);
  assert.equal(t.getState().score,paused.score);
  h.get('resume').onclick();
  assert.equal(t.getState().mode,'playing');
  const peak=t.getState().peak,expectedBest=Math.max(t.getState().saved.best,peak);t.finish('Test tamamlandı');
  assert.equal(t.getState().saved.last,peak);
  assert.equal(t.getState().saved.best,expectedBest);
  t.finish();assert.equal(t.getState().saved.last,peak,'Vardiya yalnızca bir defa kaydedilmeli');
  h=play();t=h.test;
  assert.equal(t.getState().target,peak,'Yeni vardiyanın hedefi önceki zirve olmalı');
  t.changeScore(-100000);
  assert.equal(t.getState().score,0);
  assert.equal(t.getState().mode,'ended');
  assert.equal(t.getState().saved.last,1000);
  assert.equal(t.getState().saved.best,expectedBest,'Düşük vardiya tüm zamanların rekorunu silmemeli');
  h=play();t=h.test;const saved=t.getState().saved;
  t.changeScore(20000);h.get('pause').onclick();h.get('quit').onclick();
  assert.equal(t.getState().mode,'home');
  assert.deepEqual(t.getState().saved,saved,'Kaydetmeden çıkış kayıtları değiştirmemeli');

  for (const corrupt of ['{broken','{"last":1e400,"best":-5,"sound":"false"}']) {
    storage[KEY]=corrupt;t=harness().test;
    assert.equal(t.getState().saved.last,0);
    assert.equal(t.getState().saved.best,0);
    assert.equal(t.getState().saved.sound,true);
  }
  t=harness({unavailable:true}).test;t.start();t.finish();
  assert.equal(t.getState().saved.last,1000,'LocalStorage kapalıyken oyun çalışmalı');
  console.log('PASS: 32 mutfak ve 7 yanlış ürün; fare/dokunma; tam 5/10/15 doğru kesişte Ferhat; beklerken korunan seri; zamana yayılan yumuşak tempo; zorluk sınırları; mola; Game Over; BYRMPŞA/rekor; kayıtlar.');
})().catch(error=>{console.error(error);process.exitCode=1;});
