import type {Result} from './market'
import type {Filters,Mode} from './screen'

export type Listing={
 sym:string,name:string,series:string,day:string,price:number|null,change:number|null,
 month:number|null,rsi:number|null,ma20:number|null,ma50:number|null,
 trend:string,adjustment:boolean,signalDay:string
}
export type Security=Result|Listing
export const scored=(r:Security):r is Result=>'score' in r
export const validSymbol=(s:unknown):s is string=>typeof s==='string'&&/^[A-Z0-9][A-Z0-9&.\-]{0,29}$/.test(s)&&!/-RE\d*$/.test(s)
const equity=new Set(['EQ','BE','BZ','SM','ST','SZ'])
export function master(raw:string){
 const [header,...lines]=raw.trim().split(/\r?\n/)
 const h=header.replace(/^\uFEFF/,'').split(',').map(t=>t.trim().toUpperCase())
 const sym=h.indexOf('SYMBOL'),name=h.findIndex(k=>['NAME','COMPANY NAME','NAME OF COMPANY'].includes(k)),series=h.indexOf('SERIES')
 if([sym,name,series].includes(-1))throw Error('Check the NSE equity list headers.')
 const map=new Map<string,[string,string,string]>()
 for(const line of lines){
  const cells=(line.match(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)||[]).map(t=>t.replace(/,$/,'').trim().replace(/^"|"$/g,'').trim())
  const s=cells[sym],n=cells[name],k=cells[series]
  if(validSymbol(s)&&equity.has(k)&&n&&n.length<180)map.set(s,[s,n,k])
 }
 return [...map.values()]
}
export type Rec=[string,string,string,number|null,(number|null)[]]
export function summarize([sym,name,series,prev,prices]:Rec,day:string,rsi14:(v:number[])=>number):Listing{
 const price=prices.at(-1)??null
 const complete=(n:number)=>prices.length>=n&&prices.slice(-n).every(v=>v!=null&&v>0&&Number.isFinite(v))
 const p=prices as number[],pct=(a:number,b:number)=>+((a/b-1)*100).toFixed(2)
 const adjustment=p.some((v,i)=>i&&v&&p[i-1]&&Math.abs(v/p[i-1]-1)>.25)
 const average=(n:number)=>!adjustment&&complete(n)?+(p.slice(-n).reduce((a,b)=>a+b)/n).toFixed(2):null
 const ma20=average(20),ma50=average(50)
 return {sym,name,series,price,day,change:price&&prev?pct(price,prev):null,signalDay:day,
   month:!adjustment&&complete(22)?pct(price!,p.at(-22)!):null,
   rsi:ma50?+rsi14(p.slice(-50)).toFixed(2):null,ma20,ma50,adjustment,
   trend:price&&ma20&&ma50?(price>=ma20&&ma20>=ma50?'Bullish':price<ma20&&ma20<ma50?'Bearish':'Mixed'):''}
}
export function eligibleListing(r:Listing,f:Filters,mode:Mode){
 if(mode!=='All stocks'||f.sector||f.roe||f.pe||f.de||f.minCap||f.maxCap||f.profit||f.upside||f.positive||f.score||f.smaller)return false
 if((f.rsi||f.trend)&&r.day!==r.signalDay)return false
 return (!f.price||r.price!=null&&r.price<=+f.price)&&(!f.rsi||r.rsi!=null&&r.rsi<=+f.rsi)&&(!f.trend||r.trend==='Bullish')
}
export function combine(all:Result[],list:Listing[]):Security[]{
 const result=new Map<string,Security>(all.map(s=>[s.sym,s]))
 for(const s of list)if(!result.has(s.sym))result.set(s.sym,s)
 return [...result.values()]
}
export function findSecurity<T extends Pick<Security,'sym'|'name'>>(all:T[],q:string){
 const s=q.trim().toLowerCase().replace(/^nse[: ]\s*/,'')
 if(!s)return all
 function rank(a:T){return a.sym.toLowerCase()===s?0:a.sym.toLowerCase().startsWith(s)?1:a.name.toLowerCase().startsWith(s)?2:3}
 return all.filter(a=>a.sym.toLowerCase().includes(s)||a.name.toLowerCase().includes(s)).sort((a,b)=>rank(a)-rank(b))
}
export function dayQuotes(raw:string,day:string){
 const lines=raw.trim().split(/\r?\n/),h=lines.shift()!.split(',').map(s=>s.trim().toUpperCase())
 const keys=['SYMBOL','SERIES','DATE1','PREV_CLOSE','CLOSE_PRICE','TTL_TRD_QNTY'].map(k=>h.indexOf(k))
 if(keys.includes(-1))throw Error('Missing columns in exchange report')
 const found=new Map<string,{price:number,prev:number|null,series:string}>()
 for(const line of lines){
  const a=line.split(','),[sym,series,date,b,c,v]=keys.map(i=>a[i]?.trim()||'')
  if(!validSymbol(sym)||!equity.has(series)||!(+c>0&&+c<1e8&&+v>0))continue
  const d=Date.parse(date+' 00:00:00 UTC')
  if(date!==day&&(!Number.isFinite(d)||new Date(d).toISOString().slice(0,10)!==day))continue
  found.set(sym,{price:+c,prev:+b>0?+b:null,series})
 }
 return found
}
