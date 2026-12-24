'use strict';
(() => {
const $=id=>document.getElementById(id), canvas=$('game'), ctx=canvas.getContext('2d');
const fmt=n=>'₺'+Math.round(n).toLocaleString('tr-TR');
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x)), rand=(a,b)=>a+Math.random()*(b-a);
const KEY='ferhat-mutfak-canavari-v1';
let saved={last:0,best:0,sound:true};
try { saved={...saved,...JSON.parse(localStorage.getItem(KEY)||'{}')}; } catch {}
const storedScore=value=>{const n=Number(value);return Number.isSafeInteger(n)&&n>=0?n:0;};
saved.last=storedScore(saved.last); saved.best=Math.max(saved.last,storedScore(saved.best));saved.sound=typeof saved.sound==='boolean'?saved.sound:true;
const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(saved));}catch{}};
let mode='home', width=0,height=0,dpr=1,score=1000,peak=1000,target=0,elapsed=0,spawnClock=0,level=1,cutCount=0,missCount=0,streak=0,comboClock=0,recordBeat=false,objects=[],particles=[],labels=[],trail=[],pointer=null,lastFrame=0,countdownTime=0,runToken=0,shake=0,messageToken=0;
let audio=null, raf=0;
let comboChain=0,bestComboChain=0,cheerTime=0,cheerCount=0,lastCheerCombo=0,cheerAudioToken=0,difficultyProgress=0,assetsReady=false;
const cheerAudio=window.Audio?new window.Audio('assets/audio/ferhat-cheer.wav'):null;
if(cheerAudio)cheerAudio.preload='auto';
const positives=window.CATALOG.flatMap(row=>row.names.map((name,j)=>{
 const image=new Image();image.src='assets/products/'+row.files[j];
 return {name,kind:row.kind,value:row.values[j],image};
}));
const negativeSprite=new Image(); negativeSprite.src='assets/distractors.png';
const negatives=window.BAD_CATALOG.map(item=>{
 if(!item.file)return item;
 const image=new Image();image.src='assets/'+item.file;return {...item,image};
});
const hero=$('character'); hero.addEventListener('load',()=>hero.classList.add('loaded'));if(hero.complete&&hero.naturalWidth)hero.classList.add('loaded');hero.addEventListener('error',()=>hero.hidden=true);
const requiredImages=[hero,negativeSprite,...positives.map(item=>item.image),...negatives.filter(item=>item.image).map(item=>item.image)];
function refreshAssets(){
 const failed=requiredImages.some(image=>image.complete&&!image.naturalWidth);
 assetsReady=!failed&&requiredImages.every(image=>image.complete&&image.naturalWidth);
 $('start').disabled=!assetsReady;$('start-label').textContent=assetsReady?'OYUNA BAŞLA':failed?'YÜKLENEMEDİ':'HAZIRLANIYOR…';
 $('asset-status').hidden=assetsReady;$('asset-status').textContent=failed?'Ürünler yüklenemedi. Bağlantını kontrol edip yeniden dene.':'Ürünler hazırlanıyor…';
 $('retry-assets').hidden=!failed;
 if($('splash').hidden)$('app').setAttribute('aria-busy',String(!assetsReady));
}
for(const image of requiredImages){image.addEventListener?.('load',refreshAssets);image.addEventListener?.('error',refreshAssets);}
$('retry-assets').onclick=()=>location.reload();refreshAssets();
for(let i=0;i<33;i++){const flake=document.createElement('i');flake.className='flake';flake.style.left=rand(0,100)+'%';flake.style.setProperty('--size',rand(2,5)+'px');flake.style.setProperty('--duration',rand(6,15)+'s');flake.style.setProperty('--delay',-rand(0,15)+'s');$('home').querySelector('.snow').append(flake);}
function refreshSound(){
  document.querySelectorAll('[data-sound]').forEach(el=>{el.textContent=saved.sound?'♪':'×';el.parentElement.setAttribute('aria-label',saved.sound?'Sesi kapat':'Sesi aç');el.parentElement.setAttribute('aria-pressed',String(saved.sound));});
}
function initAudio(){if(!saved.sound)return;try{audio ||= new (window.AudioContext||window.webkitAudioContext)();if(audio.state!=='running'&&audio.state!=='closed')audio.resume().catch(()=>{});}catch{}}
function tone(type){
 if(!saved.sound)return;initAudio();if(!audio)return;
 const now=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();osc.connect(gain);gain.connect(audio.destination);
 osc.type=type==='bad'?'triangle':'sine';
 const frequencies={good:[540,950],bad:[170,90],combo:[750,1250],start:[440,740],miss:[280,180],end:[220,98]};
 const [a,b]=frequencies[type]||frequencies.good;
 osc.frequency.setValueAtTime(a,now);osc.frequency.exponentialRampToValueAtTime(b,now+.13);
 gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime((type==='bad'?.16:.09)*(cheerTime>0?.45:1),now+.014);gain.gain.exponentialRampToValueAtTime(.0001,now+.22);osc.start(now);osc.stop(now+.24);
 osc.onended=()=>{osc.disconnect();gain.disconnect();};
}
function speak(){
 if(!saved.sound)return;
 try{if(!window.speechSynthesis)return;const u=new SpeechSynthesisUtterance('Bol satışlar!');u.lang='tr-TR';u.rate=.92;u.pitch=1.01;const voice=window.speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith('tr'));if(voice)u.voice=voice;window.speechSynthesis.cancel();window.speechSynthesis.speak(u);}catch{}
}
function stopCheerAudio(){cheerAudioToken++;if(cheerAudio){cheerAudio.pause();cheerAudio.currentTime=0;}}
function unlockCheerAudio(){
 if(!cheerAudio||!saved.sound)return;
 const token=++cheerAudioToken;cheerAudio.muted=true;
 cheerAudio.play().then(()=>{if(token!==cheerAudioToken)return;cheerAudio.pause();cheerAudio.currentTime=0;cheerAudio.muted=false;}).catch(()=>{if(token===cheerAudioToken)cheerAudio.muted=false;});
}
function playCheerAudio(){
 if(!cheerAudio||!saved.sound)return;
 stopCheerAudio();cheerAudio.muted=false;cheerAudio.play().catch(()=>{});
}
document.querySelectorAll('.sound-toggle').forEach(b=>b.addEventListener('click',()=>{saved.sound=!saved.sound;persist();refreshSound();if(saved.sound){tone('start');unlockCheerAudio();}else{stopCheerAudio();try{speechSynthesis.cancel();}catch{}}}));
refreshSound();
function resize(){
 const r=canvas.getBoundingClientRect();if(r.width<=0||r.height<=0)return;
 let ow=width,oh=height;width=r.width;height=r.height;dpr=Math.min(2.5,window.devicePixelRatio||1);
 canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
 if(ow>0&&oh>0&&(ow!==width||oh!==height)){
  const sx=width/ow,sy=height/oh;
  for(const o of objects){o.x*=sx;o.y*=sy;o.vx*=sx;o.vy*=sy;o.gravity*=sy;}
  for(const p of particles){p.x*=sx;p.y*=sy;p.vx*=sx;p.vy*=sy;}
  for(const l of labels){l.x*=sx;l.y*=sy;}
  if(pointer)try{canvas.releasePointerCapture(pointer.id);}catch{}
  trail=[];pointer=null;
 }
}
window.addEventListener('resize',resize);if(window.ResizeObserver)new ResizeObserver(resize).observe($('arena'));
function homeNumbers(){$('home-target').textContent=fmt(saved.last);$('home-best').textContent=fmt(saved.best);}
homeNumbers();
function hideModal(){ $('modal').hidden=true; }
function showModal(html){$('modal-content').innerHTML=html;$('modal').hidden=false;requestAnimationFrame(()=>{const b=$('modal-content').querySelector('button');b?.focus({preventScroll:true});});}
function showHelp(){
 showModal('<div class="eyebrow">SATIŞ EĞİTİMİ</div><h2 id="modal-title">Parmağınla satış yap!</h2><div class="rules"><div class="rule"><span class="symbol" style="color:#a4e8a4">+</span><div><b>Mutfak ürünlerini kes</b><small>Masalar ve sandalyeler ciro kazandırır. Ciro yükseldikçe tempo yavaş yavaş artar.</small></div></div><div class="rule"><span class="symbol" style="color:#ffa6a0">−</span><div><b>Diğer ürünlere dokunma</b><small>Yatak, baza, ofis sandalyesi, kanepe, berjer, gardırop ve şifonyer ciro kaybettirir.</small></div></div><div class="rule"><span class="symbol">↘</span><div><b>Ürün kaçırma!</b><small>Kaçan mutfak ürünü −₺250. Ciro sıfırlanırsa vardiya biter.</small></div></div><div class="rule"><span class="symbol" style="color:#f9d17b">✦</span><div><b>5 doğru ürün kes, Ferhat Abi gelsin!</b><small>Her doğru ürün 1 combo: üst üste 5, 10, 15… doğru kesişte Ferhat Abi tebrik eder. Ürün beklerken seri kaybolmaz; yanlış kesiş veya kaçırma seriyi sıfırlar. Ayrıca 1,15 saniyeyi aşmadan her 3 doğru kesiş +₺500 bonus kazandırır.</small></div></div></div><button class="primary" id="help-ok">ANLADIM</button>');
 $('help-ok').onclick=hideModal;
}
$('show-help').onclick=showHelp;
function updateHUD(){
 $('score').textContent=fmt(score);$('target').textContent=fmt(target);
 $('target-fill').style.width=(target?clamp(score/target*100,0,100):clamp(score/5000*100,0,100))+'%';
 $('target-status').textContent=target?(score>target?'Hedef geçildi!':'Geçmeye çalış!'):'İlk vardiya';
 $('level').textContent='VARDİYA '+level;
 $('combo-chain').textContent=comboChain+' COMBO';$('combo-chain').hidden=comboChain===0;
}
function resetCombo(){streak=0;comboClock=0;comboChain=0;$('combo-chain').hidden=true;}
function clearCheer(){cheerTime=0;$('ferhat-cheer').hidden=true;stopCheerAudio();}
function celebrateCombo(){
 lastCheerCombo=comboChain;cheerCount++;cheerTime=4.2;
 $('toast').hidden=true;clearTimeout(toast.timer);
 const el=$('ferhat-cheer');$('cheer-count').textContent=comboChain+' COMBO!';
 $('cheer-line').textContent='Aferin! Böyle devam, bol satışlar!';
 el.hidden=false;el.style.animation='none';void el.offsetWidth;el.style.animation='';
 $('announce').textContent=comboChain+' combo! Aferin! Böyle devam, bol satışlar!';playCheerAudio();
}
function getDifficulty(){
 const progress=difficultyProgress;
 // İlk iki vardiya aynı kalır; üçüncüden sonra baskı sürekliliği bozmadan artar.
 const advanced=clamp((progress-2/9)/(1-2/9),0,1);
 const pressure=progress+.45*(1-2/9)*advanced*(1-advanced);
 return {progress,level:1+Math.floor(progress*9),spawnInterval:Math.max(.30,1.05-.70*pressure-.05*advanced),flightSpeed:Math.min(1.65,1+.55*pressure+.10*advanced),badChance:Math.min(.43,.20+.20*pressure+.03*advanced),doubleChance:.50*advanced,tripleChance:.18*clamp((pressure-.70)/.30,0,1)};
}
function msg(text,ms=1100){const token=++messageToken;$('game-message').textContent=text;$('game-message').hidden=false;setTimeout(()=>{if(token===messageToken)$('game-message').hidden=true;},ms);}
function toast(text,ms=1100){const el=$('toast');el.textContent=text;el.hidden=false;clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.hidden=true,ms);}
function goHome(){
 mode='home';runToken++;hideModal();clearCheer();resetCombo();pointer=null;objects=[];trail=[];particles=[];labels=[];$('play').hidden=true;$('home').hidden=false;homeNumbers();
}
function startGame(){
 if(!assetsReady)return;
 $('splash').hidden=true;
 runToken++;target=saved.last;score=1000;peak=1000;elapsed=0;spawnClock=.18;level=1;cutCount=0;missCount=0;streak=0;comboClock=0;recordBeat=target>0&&score>target;objects=[];particles=[];labels=[];trail=[];shake=0;pointer=null;countdownTime=2.6;
 resetCombo();clearCheer();bestComboChain=0;cheerCount=0;lastCheerCombo=0;difficultyProgress=0;
 hideModal();$('home').hidden=true;$('play').hidden=false;$('game-message').hidden=true;$('toast').hidden=true;
 resize();mode='countdown';$('countdown').hidden=false;$('countdown').textContent='3';updateHUD();initAudio();unlockCheerAudio();tone('start');speak();lastFrame=performance.now();startLoop();
}
$('start').onclick=startGame;
function pauseGame(){
 if(mode!=='playing'&&mode!=='countdown')return;const previous=mode;mode='paused';pointer=null;trail=[];
 if(cheerAudio)cheerAudio.pause();
 try{window.speechSynthesis?.cancel();}catch{}
 showModal('<div class="eyebrow">MOLA ZAMANI</div><h2 id="modal-title">Vardiya durdu.</h2><p>Ferhat Abi, daha satılacak çok ürün var!</p><div class="stat"><small>GÜNCEL CİRO</small><b>'+fmt(score)+'</b></div><button class="primary" id="resume">DEVAM ET</button><button class="secondary" id="end-turn">Vardiyayı bitir ve skoru kaydet</button><button class="text-btn" id="quit">Ana menüye dön (kaydetme)</button>');
 $('resume').onclick=()=>{hideModal();mode=previous;lastFrame=performance.now();initAudio();startLoop();if(cheerTime>0&&saved.sound&&cheerAudio&&!cheerAudio.ended)cheerAudio.play().catch(()=>{});};
 $('end-turn').onclick=()=>finish('Vardiya tamamlandı!');
 $('quit').onclick=()=>goHome();
}
$('pause').onclick=pauseGame;
// Kesme hareketinden hemen sonraki dokunuşta tarayıcı click üretimini bastırabilir.
// Mola düğmesi parmak/kalem basıldığı anda çalışır; fare ve klavye onclick kullanır.
$('pause').addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.pointerType==='pen'){e.preventDefault();pauseGame();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(mode==='playing'||mode==='countdown'))pauseGame();});
window.addEventListener('keydown',e=>{if(e.key==='Escape'){if(mode==='playing'||mode==='countdown')pauseGame();else if(mode==='paused')$('resume')?.click();else if(mode==='home'&&!$('modal').hidden)hideModal();}});
function finish(reason='Ciro sıfırlandı!'){
 if(mode==='ended'||mode==='home')return;mode='ended';pointer=null;trail=[];$('countdown').hidden=true;
 clearCheer();
 const oldBest=saved.best, oldTarget=target; saved.last=peak;saved.best=Math.max(saved.best,peak);persist();
 const record=peak>oldBest,beat=oldTarget>0&&peak>oldTarget;
 tone('end');
 showModal('<div class="eyebrow">'+(record?'✦ YENİ REKOR ✦':'VARDİYA SONU')+'</div><h2 id="modal-title">'+reason+'</h2><p>'+(record?'İşte Ferhat Abi! Bol satışlar!':beat?'Önceki BYRMPŞA cirosunu geçtin!':'Bir sonraki vardiyada daha fazlasını yapabilirsin!')+'</p><small style="color:#bdd6b5;letter-spacing:.12em;font-weight:800;font-size:10px">BYRMPŞA CİRO</small><div class="big-score">'+fmt(peak)+'</div><div class="modal-stats"><div class="stat"><small>SON CİRO</small><b>'+fmt(score)+'</b></div><div class="stat"><small>REKOR</small><b>'+fmt(saved.best)+'</b></div><div class="stat"><small>SATILAN</small><b>'+cutCount+'</b></div><div class="stat"><small>KAÇAN</small><b>'+missCount+'</b></div></div><button class="primary" id="restart">YENİDEN OYNA <span>↻</span></button><button class="secondary" id="menu">ANA MENÜ</button>');
 $('restart').onclick=startGame;$('menu').onclick=goHome;
}
function changeScore(delta){
 score=Math.max(0,score+delta);peak=Math.max(peak,score);
 updateHUD();
 if(target&&score>target&&!recordBeat){recordBeat=true;msg('✦ BYRMPŞA cirosu geçildi!',1600);tone('combo');}if(score===0)finish();
}
function chooseProduct(forceGood=false){
 const chance=getDifficulty().badChance;let choices=(!forceGood&&Math.random()<chance)?negatives:positives;return choices[Math.floor(rand(0,choices.length))];
}
let objectId=0;
function spawn(forceGood=false){
 const item=chooseProduct(forceGood),isChair=item.kind==='chair'||item.kind==='office'||item.kind==='wardrobe';
 const size=clamp(width*(isChair?.255:.32),83,145)*rand(.92,1.06);
 let w=size,h=isChair?size*1.04:size*.77;
 if(item.image?.naturalWidth){const scale=Math.min(w/item.image.naturalWidth,h/item.image.naturalHeight);w=item.image.naturalWidth*scale;h=item.image.naturalHeight*scale;}
 const x=rand(w*.55,width-w*.55),y=height+h*.65;
 const gravity=Math.max(550,height*1.63)*getDifficulty().flightSpeed**2;
 const top=rand(height*.12,height*.40);
 const vy=-Math.sqrt(2*gravity*Math.max(100,y-top));
 let vx=(width*.5-x)*rand(.30,.62)+rand(-45,45);
 objects.push({id:++objectId,item,x,y,w,h,vx,vy,gravity,rot:rand(-.24,.24),vr:rand(-1.05,1.05),age:0,visible:false});
}
function step(dt){
 if(mode==='countdown'){
  countdownTime-=dt;$('countdown').textContent=countdownTime>.6?Math.ceil(countdownTime-.15):'SAT!';
  if(countdownTime<=0){mode='playing';$('countdown').hidden=true;spawn(true);spawnClock=getDifficulty().spawnInterval;msg('Parmağını sürükle!',1300);}
  return;
 }
 if(mode!=='playing')return;
 elapsed+=dt;
 // Ciro hedefi anında sıçrasa da tempo saniyede en fazla %1,25 ilerler.
 difficultyProgress=Math.min(clamp((peak-1000)/60000,0,1),difficultyProgress+dt*.0125);
 const nextLevel=getDifficulty().level;if(level!==nextLevel){level=nextLevel;msg('VARDİYA '+level+' · Hızlanıyoruz!',1150);updateHUD();}
 // Süre sınırı yalnızca üçlü satış bonusuna aittir; doğru ürün serisine değil.
 if(comboClock>0){comboClock=Math.max(0,comboClock-dt);if(comboClock===0)streak=0;}
 if(cheerTime>0){cheerTime=Math.max(0,cheerTime-dt);if(cheerTime===0){$('ferhat-cheer').hidden=true;}}
 spawnClock-=dt;
 if(spawnClock<=0){
  const difficulty=getDifficulty();
  if(objects.length<10){
   spawn(elapsed<4);
   if(objects.length<10&&elapsed>=4&&Math.random()<difficulty.doubleChance)spawn();
   if(objects.length<10&&elapsed>=4&&Math.random()<difficulty.tripleChance)spawn();
  }
  spawnClock=difficulty.spawnInterval*rand(.97,1.03);
 }
 for(let i=objects.length-1;i>=0;i--){
  const o=objects[i];o.age+=dt;o.vy+=o.gravity*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.rot+=o.vr*dt;
  if(o.y<height-o.h*.2)o.visible=true;
  if(o.x<o.w*.42&&o.vx<0){o.x=o.w*.42;o.vx*=-.65;}
  if(o.x>width-o.w*.42&&o.vx>0){o.x=width-o.w*.42;o.vx*=-.65;}
  if(o.visible&&o.vy>0&&o.y-o.h*.75>height){
    objects.splice(i,1);if(o.item.value>0){missCount++;resetCombo();changeScore(-250);labels.push({x:clamp(o.x,50,width-50),y:height-25,text:'−₺250',color:'#9c302b',life:1,max:1});tone('miss');if(mode==='ended')break;}
  }
 }
 for(const p of particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=500*dt;p.rot+=p.vr*dt;}
 particles=particles.filter(p=>p.life>0);
 for(const l of labels){l.life-=dt;l.y-=42*dt;}labels=labels.filter(l=>l.life>0);
 shake=Math.max(0,shake-dt*33);
}
function pathRound(c,x,y,w,h,r){ c.beginPath();c.roundRect(x,y,w,h,Math.min(r,w/2,h/2));}
function drawFallback(c,item,w,h){
 c.save();c.scale(w/100,h/100);c.lineWidth=5;c.lineJoin='round';c.lineCap='round';c.strokeStyle='#3e4543';c.fillStyle='#ad8760';
 if(item.kind==='chair'||item.kind==='office'){
  pathRound(c,-25,-48,50,47,8);c.fill();c.stroke();c.fillStyle='#cdb592';pathRound(c,-33,-1,66,14,5);c.fill();c.stroke();c.beginPath();if(item.kind==='office'){c.moveTo(0,12);c.lineTo(0,42);c.moveTo(-27,48);c.lineTo(0,42);c.lineTo(27,48);c.stroke();[-27,27].forEach(x=>{c.beginPath();c.arc(x,48,4,0,Math.PI*2);c.fillStyle='#323632';c.fill();});}else{c.moveTo(-26,14);c.lineTo(-31,47);c.moveTo(26,14);c.lineTo(31,47);c.stroke();}
 }else if(item.kind==='table'){
  c.beginPath();c.moveTo(-45,-24);c.lineTo(32,-24);c.lineTo(46,-7);c.lineTo(-31,-7);c.closePath();c.fill();c.stroke();c.beginPath();c.moveTo(-31,-7);c.lineTo(-31,43);c.moveTo(43,-7);c.lineTo(43,35);c.moveTo(-44,-24);c.lineTo(-44,30);c.stroke();
 }else if(item.kind==='wardrobe'||item.kind==='dresser'){
  c.fillStyle=item.kind==='wardrobe'?'#ac8257':'#72766c';pathRound(c,-36,-47,72,91,4);c.fill();c.stroke();c.beginPath();
  if(item.kind==='wardrobe'){c.moveTo(0,-44);c.lineTo(0,42);}else{for(const y of [-16,13]){c.moveTo(-33,y);c.lineTo(33,y);}}c.stroke();
 }else if(item.kind==='sofa'||item.kind==='armchair'){
  c.fillStyle=item.kind==='sofa'?'#7b8fa5':'#ae755c';pathRound(c,-39,-37,78,65,10);c.fill();c.stroke();pathRound(c,-48,-7,96,47,9);c.fill();c.stroke();
 }else{c.fillStyle=item.kind==='bed'?'#77958f':'#888c8b';pathRound(c,-45,-20,90,55,5);c.fill();c.stroke();if(item.kind==='bed'){c.fillStyle='#f4edd9';pathRound(c,-38,-15,32,19,5);c.fill();}else{c.beginPath();c.moveTo(-45,-23);c.lineTo(41,-47);c.lineTo(45,-20);c.stroke();}}
 c.restore();
}
function drawProduct(c,item,w,h){
 if(item.image&&item.image.complete&&item.image.naturalWidth){
  const scale=Math.min(w/item.image.naturalWidth,h/item.image.naturalHeight);
  const dw=item.image.naturalWidth*scale,dh=item.image.naturalHeight*scale;
  c.save();
  c.shadowColor='#294c3440';c.shadowBlur=5;c.shadowOffsetY=3;
  c.drawImage(item.image,-dw/2,-dh/2,dw,dh);
  c.restore();
 }else if(item.value<0&&Number.isInteger(item.sprite)&&negativeSprite.complete&&negativeSprite.naturalWidth){
  const spans=[[50,552],[590,1400],[1442,2154]],span=spans[item.sprite], sx=span[0],sw=span[1]-span[0],sh=negativeSprite.naturalHeight,scale=Math.min(w/sw,h/sh);
  c.save();c.shadowColor='#26373755';c.shadowBlur=9;c.shadowOffsetY=4;c.drawImage(negativeSprite,sx,0,sw,sh,-sw*scale/2,-sh*scale/2,sw*scale,sh*scale);c.restore();
 }else{drawFallback(c,item,w*.9,h*.85);}
}
function drawObject(o,fragment=false){
 ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.rot);
 if(fragment){ctx.beginPath();if(o.side<0){ctx.rect(-o.w*.6,-o.h*.7,o.w*.6,o.h*1.4);}else{ctx.rect(0,-o.h*.7,o.w*.6,o.h*1.4);}ctx.clip();}
 drawProduct(ctx,o.item,o.w,o.h);
 ctx.restore();
}
function draw(){
 if(!width||!height)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);ctx.save();
 if(shake>0)ctx.translate(rand(-shake,shake),rand(-shake,shake));
 for(const o of objects)drawObject(o);
 for(const p of particles){ctx.save();ctx.globalAlpha=clamp(p.life/p.max,0,1);if(p.item)drawObject(p,true);else{ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.fillStyle=p.color;ctx.fillRect(-p.size/2,-p.size/2,p.size,p.size*.6);}ctx.restore();}
 for(const l of labels){ctx.save();ctx.globalAlpha=clamp(l.life/l.max*2,0,1);ctx.font='900 '+(l.big?22:19)+'px system-ui';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#fff6de';ctx.strokeText(l.text,l.x,l.y);ctx.fillStyle=l.color;ctx.fillText(l.text,l.x,l.y);ctx.restore();}
 const now=performance.now();trail=trail.filter(p=>now-p.t<160);
 if(trail.length>1){ctx.lineCap='round';for(let i=1;i<trail.length;i++){const a=trail[i-1],b=trail[i],life=clamp(1-(now-b.t)/160,0,1);ctx.save();ctx.globalAlpha=life;ctx.strokeStyle='#eebc59';ctx.lineWidth=10*life+1;ctx.shadowColor='#ffe294';ctx.shadowBlur=9;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.shadowBlur=0;ctx.strokeStyle='#fffef6';ctx.lineWidth=4*life+1;ctx.stroke();ctx.restore();}}
 ctx.restore();
}
function loop(now){
 let dt=clamp((now-lastFrame)/1000,0,.04);lastFrame=now;
 if(mode==='home'){raf=0;return;}
 if(mode==='paused'||mode==='ended'){draw();raf=0;return;}
 step(dt);draw();raf=requestAnimationFrame(loop);
}
function startLoop(){if(!raf)raf=requestAnimationFrame(loop);}
function segmentHits(o,a,b){
 // Liang–Barsky segment/rotated AABB intersection; small tolerance helps finger input.
 const cos=Math.cos(o.rot),sin=Math.sin(o.rot);
 const local=p=>({x:(p.x-o.x)*cos+(p.y-o.y)*sin,y:-(p.x-o.x)*sin+(p.y-o.y)*cos});
 let p=local(a),q=local(b),dx=q.x-p.x,dy=q.y-p.y,t0=0,t1=1,hw=o.w*.45+5,hh=o.h*.45+5;
 for(const [k,v] of [[-dx,p.x+hw],[dx,hw-p.x],[-dy,p.y+hh],[dy,hh-p.y]]){
 if(Math.abs(k)<1e-8){if(v<0)return false;}else{const t=v/k;if(k<0)t0=Math.max(t0,t);else t1=Math.min(t1,t);if(t0>t1)return false;}
 }
 return true;
}
function burst(o,good){
 for(const side of [-1,1])particles.push({...o,side,vx:side*rand(110,190),vy:rand(-80,-20),vr:side*rand(2,4),life:.58,max:.58});
 const colors=good?['#438c63','#e2b14c','#fff8d9','#70ac7f']:['#b84444','#e19d76','#fff0e0'];
 for(let i=0;i<11;i++)particles.push({x:o.x,y:o.y,vx:rand(-170,170),vy:rand(-190,45),rot:rand(0,6.3),vr:rand(-8,8),color:colors[Math.floor(rand(0,colors.length))],size:rand(3,8),life:.6,max:.6});
}
function cut(o){
 let idx=objects.indexOf(o);if(idx<0||mode!=='playing')return;objects.splice(idx,1);const good=o.item.value>0;burst(o,good);
 let delta=o.item.value;let label=good?'+'+fmt(delta):'−'+fmt(-delta);
 if(good){
  cutCount++;comboChain++;bestComboChain=Math.max(bestComboChain,comboChain);streak=comboClock>0?streak+1:1;comboClock=1.15;tone('good');
  if(streak%3===0){delta+=500;label='BONUS +'+fmt(delta);tone('combo');if(cheerTime<=0)toast("✦ 3'LÜ SATIŞ! +₺500");}
  if(comboChain%5===0)celebrateCombo();
 }else{resetCombo();shake=9;tone('bad');if(navigator.vibrate)navigator.vibrate(55);toast('Yanlış reyon!');}
 labels.push({x:clamp(o.x,good?62:55,width-(good?62:55)),y:clamp(o.y-o.h*.28,18,height-12),text:label,color:good?'#14573a':'#a93430',life:1,max:1,big:good&&streak%3===0});
 changeScore(delta);
}
function point(e){const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top,t:performance.now()};}
canvas.addEventListener('pointerdown',e=>{if(mode!=='playing'||pointer!==null||e.button!==0)return;e.preventDefault();canvas.setPointerCapture?.(e.pointerId);pointer={id:e.pointerId,last:point(e)};trail=[pointer.last];initAudio();});
function movePointer(e){
 if(!pointer||pointer.id!==e.pointerId||mode!=='playing')return;
 const p=point(e),a=pointer.last;
 if(Math.hypot(p.x-a.x,p.y-a.y)<2)return;
 trail.push(p);if(trail.length>22)trail.shift();
 const hits=objects.filter(o=>o.visible&&segmentHits(o,a,p));
 hits.sort((u,v)=>Math.hypot(u.x-a.x,u.y-a.y)-Math.hypot(v.x-a.x,v.y-a.y));for(const o of hits){if(mode!=='playing')break;cut(o);}
 if(pointer)pointer.last=p;
}
canvas.addEventListener('pointermove',e=>{if(pointer?.id===e.pointerId){e.preventDefault();movePointer(e);}});
// Hızlı bir sürüklemede son konum yalnızca pointerup ile gelebilir.
canvas.addEventListener('pointerup',e=>{movePointer(e);endPointer(e);});
function endPointer(e){if(pointer?.id===e.pointerId){pointer=null;try{canvas.releasePointerCapture(e.pointerId);}catch{}}}
canvas.addEventListener('pointercancel',endPointer);canvas.addEventListener('lostpointercapture',endPointer);
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
// Açılış logosu yalnızca belge ilk açıldığında gösterilir; menüye dönüşte tekrarlanmaz.
performance.mark?.('msf-splash-start');
setTimeout(()=>{performance.mark?.('msf-splash-end');$('splash').hidden=true;if(mode==='home')$('home').hidden=false;$('app').setAttribute('aria-busy',String(!assetsReady));},1000);
// Test seam is active only with ?test=1, not in normal play.
if(new URLSearchParams(location.search).has('test'))window.__gameTest={start:startGame,finish,spawn,cut,changeScore,step,segmentHits,getDifficulty,getState:()=>({mode,score,peak,target,saved:{...saved},objects:objects.slice(),width,height,level,elapsed,cutCount,missCount,streak,comboClock,comboChain,bestComboChain,cheerCount,lastCheerCombo,cheerTime,assetsReady,difficulty:getDifficulty(),particleCount:particles.length})};
})();
