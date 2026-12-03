/** Compare current buyout to the quantity-weighted inferred average; absent prices are not zero. */
export function priceDeviation(current:number|null|undefined,average:number|null|undefined):number|null{
 if(current==null||average==null||!Number.isFinite(current)||!Number.isFinite(average)||current<=0||average<=0)return null;
 return (current/average-1)*100;
}
