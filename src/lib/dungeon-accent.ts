/** Sample the saturated colors in the artwork, ignoring shadows and near-white pixels. */
export function dungeonAccent(pixels:ArrayLike<number>):string{
 const bins=Array.from({length:24},()=>({weight:0,x:0,y:0}));
 for(let i=0;i+3<pixels.length;i+=4){
  if(pixels[i+3]<128)continue;
  const r=pixels[i]/255,g=pixels[i+1]/255,b=pixels[i+2]/255,max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;
  if(max<.16||max>.98&&delta<.1||delta<.07)continue;
  const saturation=delta/max;
  let hue=max===r?((g-b)/delta)%6:max===g?(b-r)/delta+2:(r-g)/delta+4;
  hue=(hue*60+360)%360;
  const weight=saturation*saturation*max;
  const bin=bins[Math.floor(hue/15)%24];bin.weight+=weight;bin.x+=Math.cos(hue*Math.PI/180)*weight;bin.y+=Math.sin(hue*Math.PI/180)*weight;
 }
 const strongest=bins.reduce((best,bin)=>bin.weight>best.weight?bin:best,bins[0]);
 if(!strongest.weight)return '#718b91';
 let hue=(Math.atan2(strongest.y,strongest.x)*180/Math.PI+360)%360;
 // Ember-colored scenes get a red accent rather than returning to the previous gold border.
 if(hue<45)hue=Math.min(hue,14);
 return `hsl(${Math.round(hue)} 58% 56%)`;
}

const artworkAccents=new Map<string,string>();
/** Shared by overview borders and the sticky context badge. Only reads local artwork. */
export function imageDungeonAccent(image:HTMLImageElement):string{
 const cached=artworkAccents.get(image.src);if(cached)return cached;
 try{const canvas=document.createElement('canvas');canvas.width=32;canvas.height=32;const context=canvas.getContext('2d',{willReadFrequently:true});if(context){context.drawImage(image,0,0,32,32);const accent=dungeonAccent(context.getImageData(0,0,32,32).data);artworkAccents.set(image.src,accent);return accent;}}catch{/* Missing or unreadable artwork uses a neutral fallback. */}
 return '#718b91';
}
