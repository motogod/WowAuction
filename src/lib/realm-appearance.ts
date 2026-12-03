import type {ServerType} from './model';
const appearances:Partial<Record<ServerType,{background:string;icon:string}>>={
 pvp:{background:'#79364f',icon:'/realms/pvp.jpg'},
 pve:{background:'#2b6652',icon:'/realms/pve.jpg'},
 rp:{background:'#614286',icon:'/realms/rp.svg'},
 rppvp:{background:'#873c65',icon:'/realms/rppvp.svg'},
};
export function realmAppearance(type:ServerType|undefined){return (type&&appearances[type])||{background:'#4b5563',icon:undefined};}
