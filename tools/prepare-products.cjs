// ImageGen'in temizlediği PNG atlaslarını, alfa kanalını koruyarak tekil ürünlere ayırır.
// Arka plan temizliği burada yapılmaz; girdiler assets/products/sheets içindeki çıktılardır.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const root=path.resolve(__dirname,'..');
const sandbox={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'catalog.js'),'utf8'),sandbox);

(async()=>{
  const catalog=sandbox.window.CATALOG;
  for(let i=0;i<catalog.length;i++){
    const image=await loadImage(path.join(root,'assets/products/sheets/catalog-'+i+'.png'));
    const sheet=createCanvas(image.width,image.height),ctx=sheet.getContext('2d');
    ctx.drawImage(image,0,0);
    const pixels=ctx.getImageData(0,0,sheet.width,sheet.height).data;
    const files=[];
    for(let j=0;j<4;j++){
      const left=Math.round(j*sheet.width/4),right=Math.round((j+1)*sheet.width/4);
      let minX=right,minY=sheet.height,maxX=left,maxY=0;
      for(let y=0;y<sheet.height;y++)for(let x=left;x<right;x++){
        if(pixels[(y*sheet.width+x)*4+3]<32)continue;
        minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
      }
      if(minX>maxX||minY>maxY)throw Error('Boş ürün: '+i+'-'+j);
      minX=Math.max(left,minX-4);maxX=Math.min(right-1,maxX+4);
      minY=Math.max(0,minY-4);maxY=Math.min(sheet.height-1,maxY+4);
      const w=maxX-minX+1,h=maxY-minY+1;
      const output=createCanvas(w,h),out=output.getContext('2d');
      out.drawImage(image,minX,minY,w,h,0,0,w,h);
      const file='catalog-'+i+'-'+j+'.png';
      fs.writeFileSync(path.join(root,'assets/products',file),output.toBuffer('image/png'));
      files.push(file);
    }
    const {names,kind,values}=catalog[i];
    catalog[i]={names,kind,values,files};
  }
  const source='// Özgün ürün isimleri ve oyun puanları; görseller şeffaf, yazısız PNG dosyalarıdır.\n'
    +'window.CATALOG = [\n'+catalog.map(row=>'  '+JSON.stringify(row)).join(',\n')+'\n];\n'
    +'window.BAD_CATALOG = '+JSON.stringify(sandbox.window.BAD_CATALOG,null,2)+';\n';
  fs.writeFileSync(path.join(root,'catalog.js'),source);
  console.log('32 ürün, şeffaf PNG olarak alfa kanalı korunarak dışa aktarıldı.');
})().catch(error=>{console.error(error);process.exitCode=1;});
