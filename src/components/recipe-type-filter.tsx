'use client';
import {useI18n} from './i18n-provider';
import {ItemTypeMenu} from './item-type-menu';
import type {RecipeTypeOption} from '@/lib/recipe-types';

export function RecipeTypeFilter({options,counts,selected,onChange}:{options:RecipeTypeOption[];counts:Map<string,number>;selected:string;onChange:(id:string)=>void}){
 const {t}=useI18n();
 return <ItemTypeMenu label={t('配方成品類別')} value={selected} onChange={onChange} options={[{value:'all',label:t('全部類型'),count:counts.get('all')??0},...options.map(option=>({value:option.id,label:t(option.label),count:counts.get(option.id)??0}))]}/>;
}
