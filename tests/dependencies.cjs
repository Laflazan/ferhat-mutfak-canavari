// Boş/geçersiz paket sürümlerinin ve eksik platform kayıtlarının yayına girmesini engelle.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
const lock=JSON.parse(fs.readFileSync(path.join(root,'package-lock.json'),'utf8'));
const version=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
assert.ok(typeof pkg.version==='string'&&version.test(pkg.version),'package.json sürümü geçerli olmalı');
assert.equal(lock.lockfileVersion,3);
assert.equal(lock.name,pkg.name);assert.equal(lock.version,pkg.version);
assert.equal(lock.packages[''].name,pkg.name);assert.equal(lock.packages[''].version,pkg.version);
assert.deepEqual(lock.packages[''].engines,pkg.engines);
for(const field of ['dependencies','devDependencies','optionalDependencies']){
 assert.deepEqual(lock.packages[''][field],pkg[field],field+' kilit dosyasıyla eşleşmeli');
 for(const [name,required]of Object.entries(pkg[field]||{}))assert.equal(lock.packages['node_modules/'+name]?.version,required,name+' sürümü sabit kalmalı');
}
for(const [location,entry]of Object.entries(lock.packages)){
 if(entry.link)continue;
 assert.ok(typeof entry.version==='string'&&version.test(entry.version),'Eksik/geçersiz kilit sürümü: '+(location||'kök'));
 if(location){assert.ok(entry.resolved,'İndirme adresi eksik: '+location);assert.ok(entry.integrity,'Bütünlük değeri eksik: '+location);}
}
const canvas=lock.packages['node_modules/@napi-rs/canvas'];
for(const [name,required]of Object.entries(canvas.optionalDependencies)){
 const entry=lock.packages['node_modules/'+name];
 assert.equal(entry?.version,required,'Canvas platform kaydı eksik/geçersiz: '+name);
 assert.equal(entry.optional,true);
}
console.log('PASS: Paket/kilit sürümleri tutarlı; tüm Canvas platform kayıtları tam.');
