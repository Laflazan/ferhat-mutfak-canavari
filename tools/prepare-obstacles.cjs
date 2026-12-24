// ImageGen atlasını, alfa kanalını değiştirmeden dört oyun PNG'sine ayır.
const fs=require('node:fs'),path=require('node:path');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const dir=path.resolve(__dirname,'../assets/obstacles');
(async()=>{
 const image=await loadImage(path.join(dir,'sheets/living-room.png'));
 const source=createCanvas(image.width,image.height),ctx=source.getContext('2d');ctx.drawImage(image,0,0);
 const pixels=ctx.getImageData(0,0,image.width,image.height).data;
 const boundaries=[0,.30,.535,.74,1],names=['sofa','armchair','wardrobe','dresser'];
 for(let i=0;i<4;i++){
  const left=Math.round(boundaries[i]*image.width),right=Math.round(boundaries[i+1]*image.width);
  let x0=right,y0=image.height,x1=left,y1=0;
  for(let y=0;y<image.height;y++)for(let x=left;x<right;x++)if(pixels[(y*image.width+x)*4+3]>=32){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  if(x0>x1)throw Error('Boş ürün: '+names[i]);
  x0=Math.max(left,x0-4);x1=Math.min(right-1,x1+4);y0=Math.max(0,y0-4);y1=Math.min(image.height-1,y1+4);
  const w=x1-x0+1,h=y1-y0+1,out=createCanvas(w,h);out.getContext('2d').drawImage(image,x0,y0,w,h,0,0,w,h);
  fs.writeFileSync(path.join(dir,names[i]+'.png'),out.toBuffer('image/png'));
 }
 console.log('Kanepe, berjer, gardırop ve şifonyer PNG dosyaları hazır.');
})().catch(e=>{console.error(e);process.exitCode=1;});
