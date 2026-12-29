import reference from '../data/crafting-output-names.json';
import {hasChineseName} from './item-name';

/** Exact crafted-item IDs from the WoW: Forever recipe output, never recipe titles. */
export function craftedOutputName(id:number):string|undefined{
 const name=(reference.items as Record<string,string>)[id];
 return hasChineseName(name)?name:undefined;
}
