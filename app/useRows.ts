'use client'
import {useEffect,useRef,useState} from 'react'
// Window the DOM only. The scrollbar spans the entire list, including the last result.
export function useRows<T>(items:T[],reset:string,height=72){
 const ref=useRef<HTMLDivElement>(null)
 const [at,set]=useState({offset:0,size:900})
 const long=items.length>200
 useEffect(()=>{
  if(ref.current)ref.current.scrollTop=0
  set({offset:0,size:ref.current?.clientHeight||900})
 },[reset,long])
 const start=long?Math.min(Math.max(0,items.length-1),Math.max(0,Math.floor(at.offset/height)-9)):0
 const end=long?Math.min(items.length,Math.ceil((at.offset+at.size)/height)+9):items.length
 return {ref,long,visible:items.slice(start,end),before:start*height,after:(items.length-end)*height,
 onScroll:()=>{const v=ref.current;if(v&&long)set({offset:v.scrollTop,size:v.clientHeight})}}
}
