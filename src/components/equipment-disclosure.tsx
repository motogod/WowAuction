'use client';
import {useId,useState,type ReactNode} from 'react';
export function EquipmentDisclosure({title,children,className=''}:{title:ReactNode;children:ReactNode;className?:string}){
 const [open,setOpen]=useState(false),id=useId();
 return <div className={`eq-disclosure ${className}`} data-open={open}>
  <button type="button" className="eq-disclosure-toggle" aria-expanded={open} aria-controls={id} onClick={()=>setOpen(value=>!value)}><span className="eq-disclosure-arrow" aria-hidden="true">▸</span>{title}</button>
  <div id={id} className="eq-disclosure-reveal" aria-hidden={!open} inert={!open}><div className="eq-disclosure-content">{children}</div></div>
 </div>;
}
