import {parseArticles,mentions,distinct,gdeltLink,indianIndex,type Subject,type Article} from '@/lib/news'
import {validSymbol} from '@/lib/listings'
import raw from '@/data/universe.json'
import listings from '@/data/listings.json'
export const dynamic='force-dynamic'
const subjects=new Map<string,Subject>()
for(const {sym,name} of [...listings,...raw] as Subject[])subjects.set(sym,{sym,name})
type Cached={expires:number,checked:number,items:Article[],failed:boolean}
const cache=new Map<string,Cached>()
let gdeltAfter=0
async function get(key:string,url:string,ttl:number){
 const now=Date.now(),old=cache.get(key)
 if(old&&old.expires>now)return old
 if(key!=='india'){
  if(gdeltAfter>now)return old
  gdeltAfter=now+6000
 }
 try{
  const res=await fetch(url,{headers:{accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(4600)})
  if(!res.ok||Number(res.headers.get('content-length'))>4e6)throw Error()
  const raw=await res.text()
  if(raw.length>4e6)throw Error()
  const items=parseArticles(JSON.parse(raw),now)
  if(!items.length)throw Error()
  const data={expires:now+ttl,checked:now,items,failed:false}
  if(cache.size>=60)cache.delete(cache.keys().next().value!)
  cache.set(key,data)
  return data
 }catch{
  const data={expires:now+90000,checked:old?.checked||0,items:old&&now-old.checked<86400000?old.items:[],failed:true}
  if(cache.size>=60)cache.delete(cache.keys().next().value!)
  cache.set(key,data)
  return data
 }
}
export async function GET(req:Request){
 const sym=(new URL(req.url).searchParams.get('symbol')||'').trim().toUpperCase()
 if(sym&&!validSymbol(sym))return Response.json({error:'Invalid NSE ticker'},{status:400})
 const company=sym?subjects.get(sym)??{sym,name:sym}:undefined
 const [india,gdelt]=await Promise.all([get('india',indianIndex,600000),get('gdelt:'+sym,gdeltLink(company),900000)])
 const merged=distinct([...(india?.items||[]),...(gdelt?.items||[])])
 const items=company?merged.filter(a=>mentions(a.title,company)):merged
 const feeds=[india?.items.length?'Zenpub':'',gdelt?.items.length?'GDELT':''].filter(Boolean)
 const checked=Math.max(india?.checked||0,gdelt?.checked||0)
 const delayed=!feeds.length||![india,gdelt].some(s=>s?.items.length&&!s.failed)
 return Response.json({items,checked,feeds,delayed},{headers:{'Cache-Control':delayed?'no-store':'public, max-age=180, s-maxage=300'}})
}
