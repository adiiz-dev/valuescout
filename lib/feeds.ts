import type { Bar, Snapshot, Override } from './market'

export const validDate=(d:string)=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d
function dayString(s:string){
 if(validDate(s))return s
 const m=s.match(/^(\d\d?)[- ]([a-z]{3})[- ](\d{4})$/i)
 if(!m)return ''
 const month="JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ").indexOf(m[2].toUpperCase())+1
 const d=m[3]+'-'+('0'+month).slice(-2)+'-'+('0'+m[1]).slice(-2)
 return validDate(d)?d:''
}
function cells(s:string){return s.split(',').map(cell=>cell.trim().replace(/^"|"$/g,'').trim())}
export const acceptable=(v:Bar)=>validDate(v[0])&&v[2]>=Math.max(v[3],v[1],v[4])&&v[3]<=Math.min(v[1],v[4])&&v[3]>0&&v[5]>0&&v[2]<1e8&&v.slice(1).every(Number.isFinite)
export function parseNSE(raw:string,coverage:Set<string>){
 const lines=raw.trim().split(/\r?\n/),header=cells(lines.shift()||'').map(s=>s.toUpperCase())
 const idx=['SYMBOL','SERIES','DATE1','OPEN_PRICE','HIGH_PRICE','LOW_PRICE','CLOSE_PRICE','TTL_TRD_QNTY'].map(k=>header.indexOf(k))
 if(idx.includes(-1))throw Error('Select the unzipped NSE Full Bhavcopy and Security Deliverable CSV.')
 const days:Record<string,Snapshot>={}
 for(const row of lines){
  const c=cells(row),[sym,series,date,o,h,l,cl,vol]=idx.map(i=>c[i])
  if(!coverage.has(sym)||series!=='EQ')continue
  const day=dayString(date||''),b:Bar=[day,+o,+h,+l,+cl,+vol]
  if(!acceptable(b))continue
  const data=days[day]??={day,source:'NSE report',quotes:{}}
  data.quotes[sym]=b
 }
 return Object.values(days)
}
export function parseTej(raw:unknown,day:string,coverage:Set<string>):Snapshot{
 const out:Snapshot={day,source:'TejHQ',quotes:{}}
 if(!raw||typeof raw!=='object')return out
 const obj=raw as Record<string,unknown>
 const data=Array.isArray(raw)?raw:obj.data||obj.rows||obj.results||obj.snapshot
 if(!Array.isArray(data))return out
 for(const row of data){
  if(!row||typeof row!=='object')continue
  const sym=row.symbol||row.ticker
  if(!coverage.has(sym)||(row.series&&row.series!=='EQ')||(row.date&&row.date.slice(0,10)!==day))continue
  const b:Bar=[day,Number(row.open),Number(row.high),Number(row.low),Number(row.close),Number(row.volume??row.qty??row.total_traded_qty)]
  if(acceptable(b))out.quotes[sym]=b
 }
 return out
}
export const columns=['sym','asOf','eps','book','roe','roa','de','fcf','div','sales','profit','qProfit'] as const
export function parseFundamentals(raw:string,coverage:Set<string>,today:string){
 const lines=raw.trim().split(/\r?\n/),header=cells(lines.shift()||'')
 const idx=columns.map(k=>header.indexOf(k))
 if(idx.includes(-1))throw Error('Use the financial inputs template, keeping all column headers.')
 const data:Record<string,Override>={}
 for(const line of lines){
  if(!line.trim())continue
  const c=cells(line),[sym,asOf,...nums]=idx.map(i=>c[i])
  if(!coverage.has(sym))throw Error('Outside the covered list: '+String(sym).slice(0,20))
  if(data[sym])throw Error('Duplicate financial row for '+sym)
  const [eps,book,roe,roa,de,fcf,div,sales,profit,qProfit]=nums.map(Number)
  if(!validDate(asOf)||asOf>today||asOf<'2026-12-18'||nums.some((n,i)=>((!n&&i<9)||!Number.isFinite(Number(n))||Math.abs(+n)>1e7))||eps<=0||book<=0||de<0||div<0)throw Error('Check dates and numeric inputs for '+sym+'. EPS and book value must be positive.')
  data[sym]={asOf,eps,book,roe,roa,de,fcf,div,sales,profit,qProfit:nums[9]?qProfit:null}
 }
 if(!Object.keys(data).length)throw Error('No rows detected.')
 return data
}
