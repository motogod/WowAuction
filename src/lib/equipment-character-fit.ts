import bounds from '../data/equipment-character-bounds.json';
type Box={top:number;bottom:number;left:number;right:number};
/** Share of the sprite box the drawn figure should fill, so sheets with extra transparent padding render as large as tight ones. */
const TARGET_HEIGHT=.95,MAX_SCALE=1.25;
/** How far down the figure the rays converge: roughly where the head meets the shoulders. */
const HEAD_SHARE=.15;
/**
 * CSS variables that scale a sprite about its feet and centre it horizontally, from the measured figure bounds of its sheet
 * (scripts/measure-equipment-characters.mjs). Sheets without measurements render unchanged.
 */
export function characterFit(sheet:string,gender:'male'|'female'):Record<string,string|number>{
 const entry=(bounds as Record<string,Partial<Record<'male'|'female',Box>>>)[sheet],box=entry?.[gender]??entry?.female??entry?.male;
 if(!box)return {};
 const scale=Math.min(MAX_SCALE,Math.max(1,TARGET_HEIGHT/(box.bottom-box.top)));
 const drop=scale*(1-box.bottom),shift=scale*(.5-(box.left+box.right)/2);
 // Burst origin: just below the top of the figure (head and shoulders), as a share of the sprite box measured from its top.
 const figure=scale*(box.bottom-box.top),head=1-figure+figure*HEAD_SHARE;
 return {'--eq-fit-scale':+scale.toFixed(3),'--eq-fit-x':`${(shift*100).toFixed(1)}%`,'--eq-fit-y':`${(drop*100).toFixed(1)}%`,'--eq-head-y':+head.toFixed(3)};
}
