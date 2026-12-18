import {getChatGPTUser} from '@/app/chatgpt-auth'
import {getDb} from '@/db'
import {closes} from '@/db/schema'
import {desc} from 'drizzle-orm'
import {baseDate, todayIST, type Snapshot} from '@/lib/market'
import {parseNSE,parseTej} from '@/lib/feeds'
import raw from '@/data/universe.json'
import type {Stock} from '@/lib/market'
const universe=raw as Stock[]
export const dynamic='force-dynamic'
const coverage=new Set(universe.map(a=>a.sym))
const options={headers:{'cache-control':'private, no-store'}}
const cache=new Map<string,{until:number,result:Promise<Snapshot|null>}>()
function report(day:string){
 const now=Date.now(),cached=cache.get(day)
 if(cached&&cached.until>now)return cached.result
 for(const [key,item] of cache)if(item.until<=now)cache.delete(key)
 const result=readReport(day)
 cache.set(day,{until:now+600000,result})
 return result
}
async function readReport(day:string){
 const ddmmyyyy=day.split('-').reverse().join('')
 for(const kind of ['nse','mirror','tej']){
  try{
   const url=kind==='tej'?'https://api.tejhq.dev/v1/snapshot/nse?date='+day:
   (kind==='nse'?'https://nsearchives.nseindia.com/products/content/sec_bhavdata_full_':'https://raw.githubusercontent.com/parthparikh88/nse-index-closes/main/bhav/sec_bhavdata_full_')+ddmmyyyy+'.csv'
   const r=await fetch(url,{signal:AbortSignal.timeout(3800),redirect:'error'})
   if(!r.ok)continue
   const snap=kind==='tej'?parseTej(await r.json(),day,coverage):parseNSE(await r.text(),coverage).find(s=>s.day===day)
   if(snap&&Object.keys(snap.quotes).length>=coverage.size*0.9)return kind==='mirror'?{...snap,source:'NSE report (mirror)'}:snap
  }catch{}
 }
 return null
}
async function recent(){
 const rows=await getDb().select().from(closes).orderBy(desc(closes.day)).limit(100)
 return rows.map(r=>({...r,quotes:JSON.parse(r.quotes)}) as Snapshot).reverse()
}
export async function GET(){
 return Response.json({sessions:await recent()},options)
}
export async function POST(req:Request){
 if(req.headers.get('sec-fetch-site')!=='same-origin')return new Response(null,{status:403})
 const user=await getChatGPTUser()
 const sessions=await recent(),existing=new Set(sessions.map(a=>a.day))
 const today=todayIST(),now=new Date(Date.now()+19800000)
 const requested:string[]=[]
 const url=new URL(req.url)
 const checkSeed=url.searchParams.has('verify')
 // Guests keep their own cache. Only consider the bounded calendar window below.
 if(!user)for(const d of (url.searchParams.get('stored')||'').slice(0,1200).split(','))existing.add(d)
 // Work back through missing business dates in batches that respect source limits.
 for(let i=0;i<=155&&requested.length<4;i++){
  const d=new Date(Date.parse(today)-i*86400000)
  const day=d.toISOString().slice(0,10)
  if(day<=baseDate)break
  if(existing.has(day)||[0,6].includes(d.getUTCDay())||(i===0&&now.getUTCHours()<16))continue
  const cached=cache.get(day)
  if(cached&&cached.until>Date.now()&&!(await cached.result))continue
  if(i>7&&sessions.some(s=>s.day<day)&&sessions.some(s=>s.day>day)){
    const left=sessions.filter(s=>s.day<day).at(-1)?.day, right=sessions.find(s=>s.day>day)?.day
    if(left&&right&&Date.parse(right)-Date.parse(left)<=4*86400000)continue
  }
  requested.push(day)
 }
 if(!requested.length&&checkSeed)requested.push(sessions.at(-1)?.day||baseDate)
 const received=(await Promise.all(requested.map(report))).filter((s):s is Snapshot=>!!s)
 for(const s of received){
  if(s.day<=baseDate||existing.has(s.day))continue
  const data={day:s.day,source:s.source,quotes:JSON.stringify(s.quotes)}
  if(user)await getDb().insert(closes).values(data).onConflictDoNothing()
  else sessions.push(s)
 }
 const check=received.find(s=>s.day===baseDate)
 const matched=check?universe.filter(a=>Math.abs(Number(a.history.at(-1)?.[4])-check.quotes[a.sym]?.[4])<0.011).length:null
 return Response.json({sessions:user?await recent():sessions.sort((a,b)=>a.day.localeCompare(b.day)).slice(-100),tried:requested,received:received.map(s=>s.day),source:received[0]?.source,matched},options)
}
