export function normalizeSearch(value:unknown):string|null{
 if(typeof value!=='string')return null;
 const term=value.normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase();
 return term.length>0&&term.length<=60&&!/[\u0000-\u001f\u007f]/.test(term)?term:null;
}
