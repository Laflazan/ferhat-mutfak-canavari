// Yalnızca oyunun ihtiyaç duyduğu herkese açık dosyaları yayın klasörüne kopyala.
const fs=require('node:fs'),path=require('node:path');
const {publicFiles}=require('./public-files.cjs');
const root=path.resolve(__dirname,'..'),out=path.join(root,'dist');
const version=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')).version;
const {files,cache}=publicFiles();
for(const file of files){
 const source=path.join(root,file),destination=path.join(out,file);
 if(!fs.existsSync(source))throw Error('Eksik yayın dosyası: '+file);
 fs.mkdirSync(path.dirname(destination),{recursive:true});
 if(file==='game.js'){
  const code=fs.readFileSync(source,'utf8'),start=code.indexOf('// Test seam is active only'),end=code.lastIndexOf('\n})();');
  if(start<0||end<start)throw Error('Debug bölümünün sınırları bulunamadı');
  fs.writeFileSync(destination,code.slice(0,start)+code.slice(end));
 }else fs.copyFileSync(source,destination);
}
const manifest={version,cache,files:files.map(file=>({file,bytes:fs.statSync(path.join(out,file)).size}))};
fs.writeFileSync(path.join(out,'release-manifest.json'),JSON.stringify(manifest,null,2));
console.log('Yayın klasörü hazır: dist/ — '+version+' — '+files.length+' dosya — '+manifest.files.reduce((n,file)=>n+file.bytes,0)+' bayt');
