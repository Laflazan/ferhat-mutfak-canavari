// Özel aktarım isteğini dosyadan okur; bağlantılar yalnızca alt sürecin stdin borusuna gider.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const dir=path.resolve(__dirname,'../.sound-state'),request=path.join(dir,'request.json');
const links=JSON.parse(fs.readFileSync(request,'utf8'));
for(const link of links){
 const file=path.join(dir,link.name);
 if(fs.existsSync(file)&&fs.statSync(file).size===link.size){console.log(link.mimeType+': saved');continue;}
 const result=spawnSync(process.execPath,[path.join(__dirname,'save-sound.cjs')],{cwd:dir,input:JSON.stringify(link),encoding:'utf8',timeout:70000,windowsHide:true});
 if(result.status!==0){console.error(result.stderr.trim()||'Sound transfer failed.');process.exit(1);}
 console.log(link.mimeType+': saved');
}
fs.unlinkSync(request);
