'use client'
import {useRef,useEffect,type ReactNode} from 'react'
import {Star,ChevronDown,X} from 'lucide-react'
export function Modal({title,close,children,variant=''}:{title:string,close:()=>void,children:ReactNode,variant?:string}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{
  const elm=ref.current;elm?.showModal();elm?.querySelector<HTMLInputElement>('.searchinput input,.scout form input')?.focus()
  const original=document.body.style.overflow;document.body.style.overflow='hidden'
  return ()=>{elm?.close();document.body.style.overflow=original}
 },[])
 return <dialog ref={ref} className={variant} onCancel={e=>{e.preventDefault();close()}} onMouseDown={e=>{if(e.target===e.currentTarget)close()}} aria-label={title}>
 <div className="modalIn"><header className="dialoghead"><h2>{title}</h2><button className="icon" aria-label="Close" onClick={close}><X size={21}/></button></header>{children}</div></dialog>
}
export function StarButton({sym,saved,on}:{sym:string,saved:boolean,on:()=>void}){
 const label=(saved?'Remove '+sym+' from':'Add '+sym+' to')+' watchlist'
 return <button className={'icon star '+(saved?'saved':'')} aria-label={label} title={label} aria-pressed={saved} onClick={e=>{e.stopPropagation();on()}}><Star size={18} strokeWidth={1.75} fill={saved?'currentColor':'none'}/></button>
}
export function Select({value,set,items,label,placeholder}:{value:string,set:(v:string)=>void,items:string[],label:string,placeholder:string}){
 return <label className="select"><select aria-label={label} value={value} onChange={e=>set(e.target.value)}><option value="">{placeholder}</option>{items.map(item=><option key={item}>{item}</option>)}</select><ChevronDown size={16}/></label>
}
export function download(name:string,lines:(string|number|null|boolean)[][]){
 const csv=lines.map(row=>row.map(v=>{
   const s=typeof v==='string'&&/^[\t\r =+@-]*[=+@-]/.test(v)?"'"+v:String(v??'')
   return /[,\n"]/.test(s)?'"'+s.replaceAll('"','""')+'"':s
 }).join(',')).join('\r\n')
 const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
