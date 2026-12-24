// Sound kaydının ilk tebrik cümlesini keser; yeni ses sentezlemez.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'.sound-state');
const original=fs.readdirSync(dir).find(name=>name.endsWith('.wav'));
if(!original)throw Error('Sound WAV kaydı bulunamadı.');
const source=fs.readFileSync(path.join(dir,original));
if(source.toString('ascii',0,4)!=='RIFF'||source.toString('ascii',8,12)!=='WAVE')throw Error('Geçersiz WAV');
let format,data;
for(let p=12;p+8<=source.length;){const name=source.toString('ascii',p,p+4),size=source.readUInt32LE(p+4);if(name==='fmt ')format=source.subarray(p+8,p+8+size);if(name==='data')data=source.subarray(p+8,p+8+size);p+=8+size+(size%2);}
if(!format||!data||format.readUInt16LE(0)!==1||format.readUInt16LE(14)!==16)throw Error('PCM16 WAV gerekli.');
const channels=format.readUInt16LE(2),rate=format.readUInt32LE(4),align=format.readUInt16LE(12);
const count=Math.min(data.length,Math.round(rate*3.6)*align),clip=data.subarray(0,count);
function wav(pcm,channels,sampleRate){const out=Buffer.alloc(44+pcm.length);out.write('RIFF');out.writeUInt32LE(36+pcm.length,4);out.write('WAVEfmt ',8);out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(channels,22);out.writeUInt32LE(sampleRate,24);out.writeUInt32LE(sampleRate*channels*2,28);out.writeUInt16LE(channels*2,32);out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(pcm.length,40);pcm.copy(out,44);return out;}
fs.writeFileSync(path.join(root,'assets/audio/ferhat-cheer.wav'),wav(clip,channels,rate));
// Yalnızca dahili dinleme için daha küçük mono kopya.
const skip=Math.max(1,Math.round(rate/24000)),frames=Math.floor(clip.length/align/skip),mono=Buffer.alloc(frames*2);
let peak=0,sum=0;
for(let i=0;i<frames;i++){let value=0;for(let c=0;c<channels;c++)value+=clip.readInt16LE(i*skip*align+c*2);value=Math.round(value/channels);mono.writeInt16LE(value,i*2);peak=Math.max(peak,Math.abs(value));sum+=value*value;}
fs.writeFileSync(path.join(root,'test-results/cheer-listen.wav'),wav(mono,1,rate/skip));
console.log(JSON.stringify({seconds:clip.length/align/rate,channels,sampleRate:rate,peak:peak/32768,rms:Math.sqrt(sum/frames)/32768}));
