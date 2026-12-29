/** Follow the live slot rectangle so the flight stays attached while mobile scrolls. */
export function animateEquipmentTransfer(source:HTMLElement,target:HTMLElement,icon:string,signal:AbortSignal){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,mobile=matchMedia('(max-width:950px)').matches;
 const start=source.getBoundingClientRect();
 if(mobile){const header=Math.max(0,document.querySelector('header')?.getBoundingClientRect().bottom??0);window.scrollTo({top:Math.max(0,window.scrollY+target.getBoundingClientRect().top-header-100),behavior:reduced?'instant':'smooth'});}
 if(reduced||!icon||signal.aborted)return Promise.resolve();
 return new Promise<void>(resolve=>{
  const image=document.createElement('img');image.src=icon;image.alt='';image.setAttribute('aria-hidden','true');image.className='eq-transfer-image';image.style.transform=`translate3d(${start.left}px,${start.top}px,0)`;document.body.append(image);
  const size=38,x=start.left+start.width/2-size/2,y=start.top+start.height/2-size/2;let frame=0;const began=performance.now();
  const finish=()=>{cancelAnimationFrame(frame);image.remove();signal.removeEventListener('abort',finish);resolve();};
  signal.addEventListener('abort',finish,{once:true});
  const tick=(now:number)=>{
   if(signal.aborted){finish();return;}
   const progress=Math.min(1,(now-began)/780),ease=1-Math.pow(1-progress,3),end=target.getBoundingClientRect();
   image.style.transform=`translate3d(${x+(end.left+end.width/2-size/2-x)*ease}px,${y+(end.top+end.height/2-size/2-y)*ease-Math.sin(progress*Math.PI)*55}px,0) scale(${1+Math.sin(progress*Math.PI)*.18})`;
   image.style.opacity=String(progress>.85?1-(progress-.85)/.15:1);
   if(progress<1)frame=requestAnimationFrame(tick);else{try{target.animate?.([{filter:'brightness(1.8)',transform:'scale(1.12)'},{filter:'brightness(1)',transform:'scale(1)'}],{duration:360,easing:'ease-out'});}catch{/* A decorative pulse must never block another swap. */}finish();}
  };
  frame=requestAnimationFrame(tick);
 });
}
