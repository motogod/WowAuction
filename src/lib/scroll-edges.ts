/** Ignore subpixel rounding and Safari's elastic overscroll at either edge. */
export function scrollEdges(scrollLeft:number,clientWidth:number,scrollWidth:number){
 const max=Math.max(0,scrollWidth-clientWidth),position=Math.max(0,Math.min(max,scrollLeft));
 return {left:position>1,right:max-position>1};
}
