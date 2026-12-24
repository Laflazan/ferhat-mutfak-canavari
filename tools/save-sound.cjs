// Python bulunmayan yerel ortamlarda Sound resource_link verisini yalnızca stdin'den alır.
// İmzalı bağlantıları komut satırına veya hata çıktısına yazmaz.
const fs=require('node:fs'),https=require('node:https'),path=require('node:path');
const {pipeline}=require('node:stream/promises');
const {Transform}=require('node:stream');
let stage='input';
(async()=>{
 if(process.stdin.isTTY)throw Error('Piped input required');
 const chunks=[];let length=0;
 for await(const chunk of process.stdin){length+=chunk.length;if(length>65536)throw Error('Input too large');chunks.push(chunk);}
 const link=JSON.parse(Buffer.concat(chunks).toString());stage='validation';
 const suffix=link.mimeType==='audio/wav'?'wav':link.mimeType==='application/octet-stream'?'dat':null;
 const limit=suffix==='wav'?116000000:10485760;
 if(!suffix||link.type!=='resource_link'||!link.uri.startsWith('sediment://')||!Number.isSafeInteger(link.size)||link.size<=0||link.size>limit)throw Error('Invalid metadata');
 const url=new URL(link._meta['openai/downloadUrl']);
 if(url.protocol!=='https:'||!/^sdmnt[a-z0-9]+\.oaiusercontent\.com$/.test(url.hostname))throw Error('Invalid host');
 if(!new RegExp('^(?:sound|music)-[0-9]{1,3}(?:\\.[0-9]{1,2})?s-[0-9a-f]{12}\\.'+suffix+'$').test(link.name))throw Error('Invalid name');
 stage='download';const response=await new Promise((resolve,reject)=>{const r=https.get(url,res=>res.statusCode===200?resolve(res):reject(Error('Download failed')));r.setTimeout(60000,()=>r.destroy(Error('Timeout')));r.on('error',reject);});
 let size=0;
 const counter=new Transform({transform(chunk,encoding,callback){size+=chunk.length;if(size>link.size)return callback(Error('Oversized download'));callback(null,chunk);}});
 const file=path.join(process.cwd(),link.name);
 stage='write';await pipeline(response,counter,fs.createWriteStream(file,{flags:'wx',mode:0o600}));
 if(size!==link.size)throw Error('Incomplete download');
 console.log(JSON.stringify({saved:true,name:link.name,bytes:size}));
})().catch(error=>{console.error(JSON.stringify({saved:false,stage,code:error.code||'validation-or-transfer'}));process.exitCode=1;});
