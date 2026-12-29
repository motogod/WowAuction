import {Bell} from 'lucide-react';
export function PriceAlertHint({label}:{label:string}){
 return <span className="price-alert-hint"><Bell className="price-alert-hint-bell" size={11} aria-hidden="true"/><span>{label}</span></span>;
}
