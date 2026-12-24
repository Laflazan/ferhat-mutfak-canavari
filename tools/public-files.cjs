const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
function publicFiles(){
 const source=fs.readFileSync(path.join(root,'sw.js'),'utf8');
 const result=vm.runInNewContext(source+'\n;({files:FILES,cache:CACHE});',{self:{addEventListener(){}}});
 const files=[...new Set([...Array.from(result.files).filter(file=>file!=='./').map(file=>file.replace(/^\.\//,'')),'sw.js'])];
 for(const file of files)if(file.includes('..')||file.startsWith('/')||file.split('/').some(part=>part.startsWith('.')))throw Error('Geçersiz yayın dosyası');
 return {files,cache:result.cache};
}
module.exports={publicFiles};
