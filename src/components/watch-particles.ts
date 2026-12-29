// Original browser effect: a small bloom gathers into a stream of glowing particles.
// Uses procedural Canvas drawing; no external code, textures or artwork.
const activeEffects=new Set<()=>void>();
type Point={x:number;y:number};
function curve(a:Point,b:Point,c:Point,d:Point,t:number):Point{
 const u=1-t;return {x:u*u*u*a.x+3*u*u*t*b.x+3*u*t*t*c.x+t*t*t*d.x,y:u*u*u*a.y+3*u*u*t*b.y+3*u*t*t*c.y+t*t*t*d.y};
}
export function watchParticles(source:HTMLElement|DOMRectReadOnly,glyph?:'star'|'bell',destinationTarget?:HTMLElement):()=>void{
 const target=destinationTarget??document.querySelector<HTMLElement>('[data-scope="watch"]');
 if(!target||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return ()=>{};
 while(activeEffects.size>=3)activeEffects.values().next().value?.();
 const group=target.parentElement;
 if(group){if(target.offsetLeft<group.scrollLeft)group.scrollLeft=target.offsetLeft;else if(target.offsetLeft+target.offsetWidth>group.scrollLeft+group.clientWidth)group.scrollLeft=target.offsetLeft+target.offsetWidth-group.clientWidth;}
 const dark=document.documentElement.classList.contains('dark'),accent=dark?'250,204,21':'168,134,0';
 const from='getBoundingClientRect' in source?source.getBoundingClientRect():source,destination=()=>{const rect=(target.querySelector('[data-scope-count]')??target).getBoundingClientRect();return {x:rect.left+rect.width/2,y:rect.top+rect.height/2};};
 const origin={x:from.left+from.width/2,y:from.top+from.height/2},end=destination();
 const left=Math.max(0,Math.min(origin.x,end.x)-110),top=Math.max(0,Math.min(origin.y,end.y)-110);
 const width=Math.min(window.innerWidth-left,Math.abs(origin.x-end.x)+220),height=Math.min(window.innerHeight-top,Math.abs(origin.y-end.y)+220);
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)return ()=>{};
 const ratio=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.ceil(width*ratio);canvas.height=Math.ceil(height*ratio);
 Object.assign(canvas.style,{position:'fixed',left:`${left}px`,top:`${top}px`,width:`${width}px`,height:`${height}px`,pointerEvents:'none',zIndex:'2000'});canvas.setAttribute('aria-hidden','true');document.body.appendChild(canvas);ctx.scale(ratio,ratio);
 const particles=Array.from({length:12},(_,i)=>{const angle=i*2.39996,radius=19+(i%4)*5;return {angle,radius,delay:310+i*26,duration:610+(i%3)*45,color:dark?(i%4===0?'167,243,208':i%3===0?'255,247,199':'250,204,21'):(i%3===0?'205,169,24':'168,134,0'),trail:[] as Point[]};});
 const lastLanding=Math.max(...particles.map(p=>p.delay+p.duration));
 let frame=0,stopped=false,landed=false;const pulses:Animation[]=[];const start=performance.now();
 const dispose=()=>{if(stopped)return;stopped=true;cancelAnimationFrame(frame);canvas.remove();pulses.forEach(a=>a.cancel());activeEffects.delete(dispose);window.removeEventListener('resize',dispose);};
 activeEffects.add(dispose);window.addEventListener('resize',dispose,{once:true});
 const glow=(x:number,y:number,size:number,color:string,alpha:number)=>{
  const gradient=ctx.createRadialGradient(x,y,0,x,y,size);gradient.addColorStop(0,`rgba(${color},${alpha})`);gradient.addColorStop(.25,`rgba(${color},${alpha*.45})`);gradient.addColorStop(1,`rgba(${color},0)`);ctx.fillStyle=gradient;ctx.fillRect(x-size,y-size,size*2,size*2);
 };
 const draw=(now:number)=>{
  if(stopped)return;const elapsed=now-start;if(elapsed>lastLanding+330||!target.isConnected){dispose();return;}
  ctx.clearRect(0,0,width,height);ctx.save();ctx.translate(-left,-top);ctx.globalCompositeOperation=dark ? 'lighter':'source-over';
  if(elapsed<360){const t=elapsed/360;glow(origin.x,origin.y,12+28*t,accent,(dark ? .55:.15)*(1-t));ctx.strokeStyle=`rgba(${accent},${(dark ? .6:.75)*(1-t)})`;ctx.lineWidth=1;ctx.beginPath();ctx.arc(origin.x,origin.y,4+25*t,0,Math.PI*2);ctx.stroke();}
  const aim=destination();
  for(const particle of particles){
   const {angle,radius,delay,duration,color,trail}=particle;
   const spread={x:origin.x+Math.cos(angle)*radius,y:origin.y+Math.sin(angle)*radius*.75};
   let position:Point,alpha=1;
   if(elapsed<delay){const expansion=1-Math.pow(1-Math.min(1,elapsed/220),3);position={x:origin.x+(spread.x-origin.x)*expansion,y:origin.y+(spread.y-origin.y)*expansion+Math.sin(elapsed*.012+angle)*1.1};alpha=Math.min(1,elapsed/70);}
   else{const t=Math.min(1,(elapsed-delay)/duration),progress=t*t*(3-2*t);
    position=curve(spread,{x:spread.x+Math.cos(angle)*64,y:spread.y+Math.sin(angle)*45-22},{x:aim.x+(spread.x-aim.x)*.18,y:aim.y-46},aim,progress);
    if(t>=1)alpha=Math.max(0,1-(elapsed-delay-duration)/120);
   }
   trail.push(position);if(trail.length>11)trail.shift();
   if(elapsed>delay){for(let j=1;j<trail.length;j++){ctx.strokeStyle=`rgba(${color},${alpha*(j/trail.length)*(dark ? .42:.82)})`;ctx.lineWidth=dark ? .5+1.2*j/trail.length:.8+1.4*j/trail.length;ctx.beginPath();ctx.moveTo(trail[j-1].x,trail[j-1].y);ctx.lineTo(trail[j].x,trail[j].y);ctx.stroke();}}
   if(alpha<=0)continue;const twinkle=.7+.3*Math.sin(elapsed*.019+angle);glow(position.x,position.y,dark ? 8:5,color,alpha*(dark ? .55:.16)*twinkle);ctx.fillStyle=`rgba(${dark ? '255,255,235':color},${alpha})`;ctx.beginPath();ctx.arc(position.x,position.y,1.2+(radius%3)*.25,0,Math.PI*2);ctx.fill();if(!dark){ctx.fillStyle=`rgba(255,226,158,${alpha*.85})`;ctx.beginPath();ctx.arc(position.x-.2,position.y-.2,.5,0,Math.PI*2);ctx.fill();}
   if(elapsed<delay&&twinkle>.87){ctx.strokeStyle=`rgba(${color},${alpha*.8})`;ctx.lineWidth=dark ? .7:1.1;ctx.beginPath();ctx.moveTo(position.x-4,position.y);ctx.lineTo(position.x+4,position.y);ctx.moveTo(position.x,position.y-4);ctx.lineTo(position.x,position.y+4);ctx.stroke();}
  }
  if(glyph){
   const t=Math.max(0,Math.min(1,(elapsed-320)/800)),progress=t*t*(3-2*t);
   const point=curve(origin,{x:origin.x+(glyph==='star'?-55:55),y:origin.y-45},{x:aim.x,y:aim.y-60},aim,progress);
   ctx.save();ctx.translate(point.x,point.y);ctx.rotate(Math.sin(elapsed*.025)*(1-t)*.16);ctx.globalAlpha=elapsed>1120?Math.max(0,1-(elapsed-1120)/150):Math.min(1,elapsed/100);ctx.strokeStyle=`rgb(${accent})`;ctx.fillStyle=dark?'#facc15':'#a88600';ctx.lineWidth=1.7;ctx.lineJoin='round';ctx.shadowColor=dark?'#facc15':'#a88600';ctx.shadowBlur=dark?9:2;
   ctx.beginPath();
   if(glyph==='star'){for(let i=0;i<10;i++){const angle=-Math.PI/2+i*Math.PI/5,r=i%2?4:9;const x=Math.cos(angle)*r,y=Math.sin(angle)*r;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);}ctx.closePath();ctx.fill();ctx.stroke();}
   else{ctx.moveTo(-7,5);ctx.quadraticCurveTo(-5,1,-5,-3);ctx.bezierCurveTo(-5,-10,5,-10,5,-3);ctx.quadraticCurveTo(5,1,7,5);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.arc(0,7,1.5,0,Math.PI);ctx.stroke();ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(0,-8);ctx.stroke();}
   ctx.restore();
  }
  const firstLanding=particles[0].delay+particles[0].duration;
  if(elapsed>firstLanding){const t=Math.min(1,(elapsed-firstLanding)/(lastLanding-firstLanding+250));glow(aim.x,aim.y,16+12*t,accent,(dark ? .5:.14)*Math.sin(t*Math.PI));ctx.strokeStyle=`rgba(${accent},${(dark ? .5:.8)*(1-t)})`;ctx.lineWidth=1;ctx.beginPath();ctx.arc(aim.x,aim.y,5+25*t,0,Math.PI*2);ctx.stroke();}
  if(elapsed>=lastLanding&&!landed){landed=true;const counter=target.querySelector('[data-scope-count]');if(counter)pulses.push(counter.animate([{transform:'scale(1)'},{transform:'scale(1.18)',filter:dark ? 'brightness(1.7)':'brightness(.95)'},{transform:'scale(1)',filter:'brightness(1)'}],{duration:280}));const background=getComputedStyle(target).backgroundColor;pulses.push(target.animate(dark ? [{boxShadow:'inset 0 0 0 rgba(250,204,21,0)'},{boxShadow:'inset 0 0 20px rgba(250,204,21,.2)'},{boxShadow:'inset 0 0 0 rgba(250,204,21,0)'}]:[{backgroundColor:background,boxShadow:'inset 0 0 0 1px rgba(180,83,9,0)'},{backgroundColor:'rgba(245,158,11,.16)',boxShadow:'inset 0 0 0 1px rgba(180,83,9,.45)'},{backgroundColor:background,boxShadow:'inset 0 0 0 1px rgba(180,83,9,0)'}],{duration:300}));}
  ctx.restore();frame=requestAnimationFrame(draw);
 };
 frame=requestAnimationFrame(draw);return dispose;
}
