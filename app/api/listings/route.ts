import {baseDate,todayIST} from '@/lib/market'
import {dayQuotes,master,type Listing} from '@/lib/listings'
import initial from '@/data/listings.json'
export const dynamic='force-dynamic'
let cached:{day:string,until:number,rows:Listing[]}|undefined
async function csv(url:string){
 const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(4200)})
 if(!r.ok||Number(r.headers.get('content-length'))>4e6)throw Error()
 const raw=await r.text()
 if(raw.length>4e6)throw Error()
 return raw
}
async function refresh(day:string){
 const directory=new Map((initial as Listing[]).map(r=>[r.sym,r]))
 const stamp=day.split('-').reverse().join('')+'.csv'
 const [companies,quotes]=await Promise.all([
  csv('https://nsearchives.nseindia.com/content/equities/EQUITY_L.csv').then(master).catch(()=>[]),
  Promise.any(['https://nsearchives.nseindia.com/products/content/sec_bhavdata_full_','https://raw.githubusercontent.com/parthparikh88/nse-index-closes/main/bhav/sec_bhavdata_full_'].map(async prefix=>{
   const rows=dayQuotes(await csv(prefix+stamp),day)
   if(rows.size<1000)throw Error()
   return rows
  })).catch(()=>null)
 ])
 for(const [sym,name,series] of companies)if(!directory.has(sym)){
  directory.set(sym,{sym,name,series,day,price:null,change:null,signalDay:'',month:null,ma20:null,ma50:null,rsi:null,adjustment:false,trend:''})
 }
 if(quotes)for(const [sym,q] of quotes){
  const s=directory.get(sym)
  if(s)directory.set(sym,{...s,day,series:q.series,price:q.price,change:q.prev?+((q.price/q.prev-1)*100).toFixed(2):null})
 }
 return [...directory.values()]
}
export async function GET(req:Request){
 const day=new URL(req.url).searchParams.get('day')||baseDate
 if(!/^\d{4}-\d\d-\d\d$/.test(day)||day<baseDate||day>todayIST()||!Number.isFinite(Date.parse(day))||new Date(day).toISOString().slice(0,10)!==day)return new Response(null,{status:400})
 if(day===baseDate&&initial.length)return Response.json(initial,{headers:{'Cache-Control':'public, max-age=3600'}})
 if(!cached||day!==cached.day||cached.until<Date.now())cached={day,until:Date.now()+600000,rows:await refresh(day)}
 return Response.json(cached.rows,{headers:{'Cache-Control':'public, max-age=600'}})
}
