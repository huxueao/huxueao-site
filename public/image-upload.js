import {t} from './i18n.js';
export const IMAGE_LIMIT=1_000_000;
const allowed=['image/png','image/jpeg','image/webp','image/gif'];
export async function prepareImage(file){
  if(!allowed.includes(file.type))throw Error(t('Use a PNG, JPEG, WebP or GIF image.','请选择 PNG、JPEG、WebP 或 GIF 图片。'));
  if(file.size>20_000_000)throw Error(t('Choose an image under 20 MB.','请选择小于 20 MB 的图片。'));
  if(file.size<=IMAGE_LIMIT)return file;
  if(file.type==='image/gif')throw Error(t('Animated GIFs must be under 1 MB.','GIF 动图需要小于 1 MB。'));
  let bitmap;try{bitmap=await createImageBitmap(file);}catch{throw Error(t('This image could not be opened. Try another file.','无法读取这张图片，请换一个文件。'));}
  try{
    const ratio=Math.min(1,2400/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
    const context=canvas.getContext('2d');
    for(let attempt=0;attempt<5;attempt++){
      context.drawImage(bitmap,0,0,canvas.width,canvas.height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',Math.max(.6,.9-attempt*.08)));
      if(blob&&blob.size<=IMAGE_LIMIT)return blob;
      canvas.width=Math.max(1,Math.round(canvas.width*.8));canvas.height=Math.max(1,Math.round(canvas.height*.8));
    }
    throw Error(t('This image is still too large. Resize it and try again.','图片仍然过大，请缩小后重试。'));
  }finally{bitmap.close();}
}
