// Şeffaf PNG'leri doğrula; açık ve koyu zeminlerde bütün ürünleri görsel kontrol için çiz.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {loadImage,createCanvas}=require('@napi-rs/canvas');
const root=path.resolve(__dirname,'..'),output=path.join(root,'test-results');
const sandbox={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'catalog.js'),'utf8'),sandbox);
fs.mkdirSync(output,{recursive:true});

(async()=>{
  const sheet=createCanvas(1000,1360),preview=sheet.getContext('2d'),report=[];
  preview.fillStyle='#102c28';preview.fillRect(0,0,sheet.width,sheet.height);
  const catalog=sandbox.window.CATALOG;
  assert.equal(catalog.flatMap(row=>row.files).length,32);
  for(let i=0;i<catalog.length;i++)for(let j=0;j<4;j++){
    const file=catalog[i].files[j],bytes=fs.readFileSync(path.join(root,'assets/products',file));
    assert.equal(bytes.subarray(1,4).toString(),'PNG',file+' PNG olmalı');
    const image=await loadImage(bytes),canvas=createCanvas(image.width,image.height),ctx=canvas.getContext('2d');
    ctx.drawImage(image,0,0);
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    let transparent=0,solid=0;
    for(let p=3;p<pixels.length;p+=4){if(pixels[p]<16)transparent++;if(pixels[p]>=240)solid++;}
    const total=image.width*image.height;
    assert.ok(transparent/total>.10,file+' arka planı şeffaf olmalı');
    assert.ok(solid/total>.03,file+' ürünün kendisi görünür kalmalı');
    report.push({file,width:image.width,height:image.height,transparentFraction:transparent/total,solidFraction:solid/total});
    const x=j*250,y=i*170;
    for(let theme=0;theme<2;theme++){
      preview.fillStyle=theme?'#eee8d6':'#163f34';preview.fillRect(x+theme*125+4,y+4,117,140);
      const scale=Math.min(105/image.width,128/image.height);
      preview.drawImage(image,x+theme*125+62.5-image.width*scale/2,y+74-image.height*scale/2,image.width*scale,image.height*scale);
    }
    preview.fillStyle='#f5e4b7';preview.font='11px system-ui';preview.textAlign='center';
    preview.fillText(i+'-'+j+' · '+catalog[i].names[j],x+125,y+160);
  }
  fs.writeFileSync(path.join(output,'transparent-products.png'),sheet.toBuffer('image/png'));
  const obstacles=sandbox.window.BAD_CATALOG.filter(item=>item.file);
  assert.equal(obstacles.length,4);
  const strip=createCanvas(1000,210),s=strip.getContext('2d');s.fillStyle='#e7e7d5';s.fillRect(0,0,1000,210);
  for(let i=0;i<obstacles.length;i++){
    const item=obstacles[i],bytes=fs.readFileSync(path.join(root,'assets',item.file));
    assert.equal(bytes.subarray(1,4).toString(),'PNG');
    const image=await loadImage(bytes),c=createCanvas(image.width,image.height),x=c.getContext('2d');x.drawImage(image,0,0);
    const data=x.getImageData(0,0,c.width,c.height).data;let empty=0,solid=0;
    for(let p=3;p<data.length;p+=4){if(data[p]<16)empty++;if(data[p]>=240)solid++;}
    assert.ok(empty/(c.width*c.height)>.01,item.name+' şeffaf olmalı');
    assert.ok(solid/(c.width*c.height)>.03,item.name+' görünür kalmalı');
    report.push({file:item.file,width:image.width,height:image.height,transparentFraction:empty/(c.width*c.height)});
    const scale=Math.min(225/image.width,170/image.height);s.drawImage(image,i*250+125-image.width*scale/2,90-image.height*scale/2,image.width*scale,image.height*scale);
    s.font='bold 13px system-ui';s.textAlign='center';s.fillStyle='#163e34';s.fillText(item.name,i*250+125,198);
  }
  fs.writeFileSync(path.join(output,'new-obstacles.png'),strip.toBuffer('image/png'));
  const speech=fs.readFileSync(path.join(root,'assets/audio/ferhat-cheer.wav'));
  assert.equal(speech.toString('ascii',0,4),'RIFF');assert.equal(speech.toString('ascii',8,12),'WAVE');
  assert.equal(speech.readUInt32LE(40)/speech.readUInt32LE(28),3.6);
  fs.writeFileSync(path.join(output,'transparency-report.json'),JSON.stringify(report,null,2));
  console.log('PASS: 32 mutfak PNG + 4 yeni şeffaf yanlış ürün; açık/koyu zemin kontrolü; 3,6 saniyelik tebrik WAV dosyası.');
})().catch(error=>{console.error(error);process.exitCode=1;});
