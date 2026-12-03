export const MISSING_CHINESE_NAME = '中文名稱待補齊';
export function hasChineseName(name:unknown):name is string {
 return typeof name==='string'&&name!==MISSING_CHINESE_NAME&&!/^物品\s*#\d+$/.test(name)&&/\p{Script=Han}/u.test(name);
}
export function chineseItemName(name:unknown):string {
 return hasChineseName(name)?name.trim():MISSING_CHINESE_NAME;
}
