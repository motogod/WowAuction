/** Assign cards in source order to the shortest column, preserving order for ties. */
export function masonryLayout(width:number,heights:number[],minimum=440,gap=18,maxColumns=3){
 const columns=Math.max(1,Math.min(maxColumns,heights.length||1,Math.floor((width+gap)/(minimum+gap))));
 const cardWidth=Math.max(0,(width-gap*(columns-1))/columns),bottoms=Array<number>(columns).fill(0);
 const positions=heights.map(height=>{const column=bottoms.indexOf(Math.min(...bottoms)),top=bottoms[column];bottoms[column]=top+Math.max(0,height)+gap;return {left:column*(cardWidth+gap),top};});
 return {columns,cardWidth,positions,height:heights.length?Math.max(...bottoms)-gap:0};
}
