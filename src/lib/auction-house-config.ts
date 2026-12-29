export function parseAuctionHouseIds(value:string|undefined):number[]{
 const entries=(value??'').split(',').map(entry=>entry.trim()).filter(Boolean);
 if(entries.some(entry=>!/^\d+$/.test(entry)||!Number.isSafeInteger(Number(entry))||Number(entry)<=0)){
  throw Error('Invalid BLIZZARD_HOUSE_IDS: expected positive integer IDs separated by commas');
 }
 return [...new Set(entries.map(Number))];
}
