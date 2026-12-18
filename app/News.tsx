'use client'
import {useState,useEffect,useMemo} from 'react'
import {Newspaper,ExternalLink,Search,RefreshCw,Star,X,Radio,Clock3} from 'lucide-react'
import {mentions,newsSearch,parseArticles,indianIndex,distinct,type Subject,type HeadlineFeed} from '@/lib/news'
import {findSecurity} from '@/lib/listings'
import reading from '@/data/reading.json'

const cache=new Map<string,HeadlineFeed>()
const time=(stamp:number)=>new Date(stamp).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',hour12:true})+' IST'
const byCompany=(items:HeadlineFeed['items'],s?:Subject)=>s?items.filter(a=>mentions(a.title,s)):items
async function headlines(company?:Subject,refresh=false){
 const key=company?.sym||'',prev=cache.get(key)
 if(!refresh&&prev&&Date.now()-prev.checked<180000)return prev
 const backup=cache.get('')
 const local=backup&&Date.now()-backup.checked<86400000?byCompany(backup.items,company):[]
 try{
  const res=await fetch('/api/news'+(key?'?symbol='+encodeURIComponent(key):''),{signal:AbortSignal.timeout(8500),cache:refresh?'reload':'default'})
  if(!res.ok)throw Error()
  const data:HeadlineFeed=await res.json()
  if(data.feeds.length){
   if((!data.delayed&&data.feeds.includes('Zenpub'))||data.items.length){
    const value={...data,items:distinct([...data.items,...local])}
    if(cache.size>45)cache.delete(cache.keys().next().value!)
    cache.set(key,value)
    return value
   }
  }
 }catch{}
 if(backup&&!backup.delayed&&Date.now()-backup.checked<300000&&!refresh)return {...backup,items:local}
 // No search term, portfolio or user identifier is sent to the shared index.
 try{
  const response=await fetch(indianIndex,{signal:AbortSignal.timeout(5000),referrerPolicy:'no-referrer',credentials:'omit',redirect:'error',cache:refresh?'reload':'default'})
  if(!response.ok)throw Error()
  const raw=await response.text()
  if(raw.length>4e6)throw Error()
  const items=parseArticles(JSON.parse(raw))
  if(!items.length)throw Error()
  const data={items,checked:Date.now(),feeds:['Zenpub']}
  cache.set('',data)
  const result={...data,items:byCompany(items,company)}
  cache.set(key,result)
  return result
 }catch{}
 if(prev&&Date.now()-prev.checked<86400000)return {...prev,delayed:true}
 if(local.length&&backup)return {...backup,items:local,delayed:true}
 return {items:byCompany(reading,company),checked:0,feeds:[],delayed:true}
}
export function NewsFeed({company,stocks=[],watch=[],standalone=false}:{company?:Subject,stocks?:Subject[],watch?:string[],standalone?:boolean}){
 const [query,search]=useState(''),[only,watchOnly]=useState(false),[feed,setFeed]=useState<HeadlineFeed|null>(null)
 const [retry,setRetry]=useState(0),[busy,setBusy]=useState(true)
 useEffect(()=>{
  let active=true
  setBusy(true)
  void headlines(company,retry>0).then(data=>{if(active){setFeed(data);setBusy(false)}})
  return ()=>{active=false}
 },[company?.sym,retry])
 const q=query.trim().toLowerCase()
 const followed=useMemo(()=>{const syms=new Set(watch);return stocks.filter(s=>syms.has(s.sym))},[watch,stocks])
 const match=useMemo(()=>q&&stocks.length?findSecurity(stocks,q).find(r=>r.sym.toLowerCase()===q):undefined,[stocks,q])
 const stories=useMemo(()=>feed?.items.filter(a=>(!only||followed.some(r=>mentions(a.title,r)))&&(!q||a.title.toLowerCase().includes(q)||a.source.toLowerCase().includes(q)||(match&&mentions(a.title,match))))||[],[feed,q,only,followed,match])
 return <section className={'feed '+(standalone?'marketFeed':'companyFeed')} aria-label={company?company.sym+' news':'Market headlines'}>
 {standalone&&<div className="newsTools">
 <div className="presets"><button className={!only?'on':''} aria-pressed={!only} onClick={()=>watchOnly(false)}><Newspaper size={16}/>All news</button><button className={only?'on':''} aria-pressed={only} onClick={()=>watchOnly(true)}><Star size={16}/>Watchlist</button></div>
 <label className="searchinput"><Search size={17}/><input type="search" placeholder="Search headlines, ticker or publisher" aria-label="Filter news" value={query} onChange={e=>search(e.target.value)}/>{query&&<button aria-label="Clear news search" onClick={()=>search('')}><X size={16}/></button>}</label>
 </div>}
 <div className={standalone?'panel newsPanel':'newsPanel'}>
 <div className="feedTitle"><div><h3><Newspaper size={18}/>{company?company.sym+' news':only?'Watchlist news':'Market headlines'}</h3>
 <small role="status">{busy?'Checking news sources…':(feed?.delayed?'Feed unavailable · '+(feed.checked?'Cached headlines':'Saved reading list'):stories.length+(stories.length===1?' match · Checked ':' matches · Checked ')+time(feed!.checked))}</small></div>
 <button className="icon" aria-label="Refresh news" title="Refresh news" onClick={()=>setRetry(v=>v+1)} disabled={busy}><RefreshCw className={busy?'spin':''} size={17}/></button></div>
 {!feed&&busy?<div className="newsLoading" aria-label="Loading news"><i/><i/><i/></div>:
 !stories.length?<div className="newsEmpty">{only&&!watch.length?'Star a company to see matching headlines here.':company?'No matching headlines in this feed. See the links below for more coverage.':'No headlines match this search. Try the company name or a different publisher.'}</div>:
 <div className="headlines">{stories.map(a=><a className="story" href={a.url} key={a.url} target="_blank" rel="noopener noreferrer"><div>
 <div className="byline"><span>{a.source}</span><time dateTime={new Date(a.at).toISOString()}>{time(a.at)}</time></div>
 <strong>{a.title}</strong></div><ExternalLink size={16}/></a>)}</div>}
 <div className="feedSources"><a href={newsSearch(company||match)} target="_blank" rel="noreferrer">Search Google News</a>
 {company&&<a href={'https://www.nseindia.com/get-quotes/equity?symbol='+encodeURIComponent(company.sym)} target="_blank" rel="noreferrer">NSE filings</a>}
 {feed?.feeds.includes('GDELT')&&<a href="https://www.gdeltproject.org/" target="_blank" rel="noreferrer">GDELT Project</a>}
 {feed?.feeds.includes('Zenpub')&&<a href="https://github.com/qxakshat/zenpub" target="_blank" rel="noreferrer">Zenpub index</a>}</div>
 </div>
 {standalone&&<aside className="panel newsInfo"><h3><Radio size={18}/>About this feed</h3>
 <p>Open a headline to read the publisher’s article. Company matches use words in the headline and can miss a story or match a similar name.</p>
 <p>Search for any stock and open News for a focused check. Headlines do not change Scout scores.</p>
 <p className="line"><Clock3 size={15}/>Times are in India Standard Time.</p></aside>}
 </section>
}
