'use client'
import {useEffect,useState,useRef,useMemo} from 'react'
import {combine,type Listing} from '@/lib/listings'
import raw from '@/data/universe.json'
import {type Stock,type Override,type Snapshot,type Weights,baseDate,measure,todayIST,weights} from '@/lib/market'
import {dateLabel} from './visuals'
import {parseFundamentals,parseNSE} from '@/lib/feeds'
const stocks=raw as Stock[]
export const coverage=new Set(stocks.map(r=>r.sym))
export const sectors=Array.from(new Set(stocks.map(r=>r.sector))).sort()
const storageKey='valuescout-public-guest-v1'
type Saved={list:string[],inputs:Record<string,Override>}
const blank:Saved={list:[],inputs:{}}
function read<T>(key:string,fallback:T):T{try{return JSON.parse(localStorage.getItem(key)??'null')??fallback}catch{return fallback}}
function write(key:string,data:unknown){try{localStorage.setItem(key,JSON.stringify(data));return true}catch{return false}}
function merge(a:Snapshot[],b:Snapshot[]){
 return Object.values(Object.fromEntries([...a,...b].map(t=>[t.day,t]))).sort((x,y)=>x.day.localeCompare(y.day)).slice(-100)
}
type Update={sessions:Snapshot[],matched?:number,received:string[],tried:string[],source:string}
async function payload<T=Update>(url:string,init?:RequestInit){
 const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(15000),...init})
 if(!r.ok)throw Error('Service unavailable')
 return r.json() as Promise<T>
}
export function useMarket(){
 const [listings,setListings]=useState<Listing[]>([])
 const [directoryState,setDirectoryState]=useState('Loading NSE listings…')
 const [saved,setSaved]=useState(blank),[w,setW]=useState<Weights>(weights)
 const [remote,setRemote]=useState<Snapshot[]>([]),[local,setLocal]=useState<Snapshot[]>([])
 const [toast,notify]=useState(''),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[sync,setSync]=useState('Connecting')
 const [now,setNow]=useState(baseDate)
 const scope=useRef('guest')
 const rev=useRef(0),queue=useRef(Promise.resolve()),busyRef=useRef(false),initialized=useRef(false)
 const tape=useMemo(()=>merge(remote,local),[remote,local])
 const all=useMemo(()=>measure(stocks,tape,saved.inputs,w),[tape,saved.inputs,w])
 const day=tape.at(-1)?.day||baseDate,source=tape.at(-1)?.source||'Research snapshot'
 const securities=useMemo(()=>combine(all,listings),[all,listings])
 const [reload,retry]=useState(0)
 useEffect(()=>{
  let active=true
  setDirectoryState('Loading NSE listings…')
  payload<Listing[]>('/api/listings?day='+day).then(rows=>{
   if(!active)return
   if(!Array.isArray(rows)||!rows.length)throw Error()
   setListings(rows)
   setDirectoryState('')
  }).catch(()=>{if(active)setDirectoryState('Could not refresh the wider list. Showing available stocks.')})
  return ()=>{active=false}
 },[day,reload])
 async function refresh(manual=true){
  if(busyRef.current)return
  setBusy(true);busyRef.current=true
  if(manual)retry(n=>n+1)
  if(manual)setStatus('Checking published end-of-day reports…')
  try{
    const params=new URLSearchParams()
    if(manual)params.set('verify','1')
    const cached=read<Snapshot[]>('scout-quotes',[])
    if(cached.length)params.set('stored',cached.map(s=>s.day).join(','))
    const res=await payload('/api/market?'+params.toString(),{method:'POST'})
    if(!Array.isArray(res.sessions))throw Error()
    setRemote(prev=>{const next=merge(prev,res.sessions);write('scout-quotes',next);return next})
    const latest=merge(cached,res.sessions).at(-1)?.day||baseDate
    let message=res.matched!=null?res.source+' confirmed '+res.matched+' of '+coverage.size+' closing prices for '+dateLabel(baseDate)+'.':
      res.received?.length?'Checked '+res.source+'. Latest stored close is '+dateLabel(latest)+'.':
      !res.tried?.length?'No new session is due yet.':'No new report could be verified. Stored prices are unchanged.'
    if(res.matched!=null&&res.matched<coverage.size)message+=' Stored values retained. Check any differences against NSE.'
    setStatus(message);if(manual)notify(message)
  }catch{const msg='Price service unavailable. Keeping the last dated snapshot.';setStatus(msg);if(manual)notify(msg)}
  finally{setBusy(false);busyRef.current=false}
 }
 useEffect(()=>{
  if(initialized.current)return
  initialized.current=true
  setNow(todayIST());setRemote(read('scout-quotes',[]))
  function loadWorkspace(id:string,data:Saved){
    scope.current=id
    if(!rev.current){
      const pending=id==='guest'?null:read<Saved|null>('scout-backup-'+id,null)
      setSaved(pending||data)
      if(pending)void Promise.resolve().then(()=>{if(!rev.current)update(pending)})
    }
    setLocal(read('scout-files-'+id,[]))
    setW(read('scout-weights-'+id,weights))
    setSync(id==='guest'?'This browser':'Synced')
  }
  const guest=()=>loadWorkspace('guest',read(storageKey,blank))
  payload<Saved&{local?:boolean,scope?:string}>('/api/research').then(data=>{
   if(data.local||!data.scope){guest();return}
   if(!Array.isArray(data.list)||!data.inputs)throw Error()
   loadWorkspace(data.scope,{list:data.list,inputs:data.inputs})
  }).catch(guest)
  payload('/api/market').then(data=>{
   if(!Array.isArray(data.sessions))throw Error()
   const sessions=merge(read<Snapshot[]>('scout-quotes',[]),data.sessions)
   setRemote(sessions);write('scout-quotes',sessions)
   if((sessions.at(-1)?.day||baseDate)<todayIST())void refresh(false)
  }).catch(()=>setStatus('Could not load new quotes. Stored prices are shown.'))
 },[])
 useEffect(()=>{if(toast){const timer=setTimeout(()=>notify(''),4800);return ()=>clearTimeout(timer)}},[toast])
 function update(value:Saved){
  setSaved(value);const version=++rev.current
  const key=scope.current==='guest'?storageKey:'scout-backup-'+scope.current
  const ok=write(key,value)
  if(scope.current==='guest'){if(!ok)notify('Browser storage full. Changes apply only to this session.');return}
  queue.current=queue.current.then(async()=>{
   try{await payload('/api/research',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(value)})
   if(rev.current===version){
    setSync('Synced')
    try{localStorage.removeItem(key)}catch{}
   }}
   catch{if(rev.current===version){setSync('Browser backup');notify(ok?'Cloud save unavailable. Changes saved in this browser only.':'Could not save. Changes apply only to this session.')}}
  })
 }
 function star(sym:string){
  const has=saved.list.includes(sym)
  update({...saved,list:has?saved.list.filter(t=>t!==sym):[...saved.list,sym]})
  notify(sym+(has?' removed from watchlist':' added to watchlist'))
 }
 function preference(v:Weights){setW(v);write('scout-weights-'+scope.current,v)}
 async function upload(files:File[],fund:boolean){
  if(!files.length)return
  try{
   if(files.some(f=>f.size>6e6)||files.length>100)throw Error('Choose up to 100 CSV files, each under 6 MB.')
   if(fund){
    const inputs=parseFundamentals(await files[0].text(),coverage,todayIST())
    const changed=Object.entries(inputs).filter(([sym,v])=>{
      const orig=stocks.find(x=>x.sym===sym)!
      return Object.keys(v).some(k=>v[k as keyof Override]!==orig[k as keyof Override])
    })
    const next={...saved.inputs,...inputs}
    for(const key of Object.keys(inputs))if(!changed.some(([t])=>t===key))delete next[key]
    update({...saved,inputs:next})
    setStatus('Validated '+Object.keys(inputs).length+' rows. '+Object.keys(next).length+' custom financial records active.')
   }else{
    let next=[...local]
    for(const file of files){
     const sessions=parseNSE(await file.text(),coverage)
     if(!sessions.length)throw Error('No matching equity quotes. Use the full NSE security report.')
     for(const s of sessions){
      if(s.day<=baseDate||s.day>todayIST())throw Error('Use trading sessions after 18 Dec 2026, up to today.')
      if(Object.keys(s.quotes).length<coverage.size*.9)throw Error('Incomplete session. At least 90% of covered shares must be present.')
      next=merge(next,[{...s,source:'Imported NSE CSV'}])
     }
    }
    if(!write('scout-files-'+scope.current,next))throw Error('Not enough storage in this browser.')
    setLocal(next);setStatus('Validated '+files.length+' files. Imported prices take precedence in this browser.')
   }
  }catch(e){setStatus(e instanceof Error?e.message:'Unable to read CSV file.')}
 }
 function resetInputs(){setLocal([]);write('scout-files-'+scope.current,[]);update({...saved,inputs:{}});setStatus('Imported values cleared. Using published data.')}
 return {all,securities,listings,directoryState,day,source,status,saved,star,busy,refresh,notify,toast,sync,now,w,preference,upload,local,resetInputs}
}
export type Market=ReturnType<typeof useMarket>
