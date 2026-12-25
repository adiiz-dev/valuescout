'use client'
import {KiteButton} from './Kite'
import {ChartColumn,ExternalLink,Newspaper,Scale} from 'lucide-react'
import type {Listing,Security} from '@/lib/listings'
import type {Market} from './useMarket'
import {Mark,money,dateLabel,signed,tone} from './visuals'
import {StarButton} from './shell'
import {NewsFeed} from './News'
export function ListingReport({r,market,open,compare,full=false}:{r:Listing,market:Market,open:(s:Security)=>void,compare:(s:Security[])=>void,full?:boolean}){
 const link='https://www.nseindia.com/get-quotes/equity?symbol='+encodeURIComponent(r.sym)
 const format=(n:number|null)=>n==null?'—':money(n)
 return <div className={full?'report wider':'panel inspector wider'}>
 <div className="line identity"><Mark s={r.sym} size={44}/><div className="grow"><div className="nameLine"><h2>{r.sym}</h2><span className="exchange">NSE · {r.series}</span></div>
 <p title={r.name}>{r.name===r.sym?'NSE listing':r.name}</p></div><StarButton sym={r.sym} saved={market.saved.list.includes(r.sym)} on={()=>market.star(r.sym)}/></div>
 <div className="quote"><strong>{format(r.price)}</strong>{r.change!=null&&<span className={tone(r.change)}>{signed(r.change,2)}</span>}<KiteButton sym={r.sym}/></div>
 <small>{r.price==null?'No verified close for this session':dateLabel(r.day)+' close'}</small>
 <h3><ChartColumn size={18}/>Price indicators</h3>
 {r.signalDay&&r.signalDay!==r.day&&<small>Indicators dated {dateLabel(r.signalDay)}</small>}
 <div className="reportMetrics">
 <div><small>1M return</small><strong>{r.month==null?'—':signed(r.month,2)}</strong></div>
 <div><small>RSI (14)</small><strong>{r.rsi?.toFixed(1)??'—'}</strong></div>
 <div><small>Trend</small><strong>{r.trend||'—'}</strong></div>
 <div><small>20-day SMA</small><strong>{format(r.ma20)}</strong></div>
 <div><small>50-day SMA</small><strong>{format(r.ma50)}</strong></div>
 </div>
 <p className="secondary">{r.adjustment?'A large price gap needs a corporate action check. Indicators are withheld. ':r.rsi==null?'Some sessions are missing. ':''}Financial inputs are incomplete. This stock has no Scout score or model value.</p>
 <div className="sources"><a href={link} target="_blank" rel="noreferrer">NSE quote <ExternalLink size={13}/></a><a href={'https://www.screener.in/company/'+encodeURIComponent(r.sym)+'/'} target="_blank" rel="noreferrer">Financials <ExternalLink size={13}/></a></div>
 <div className="actions">{!full&&<button className="plain grow" onClick={()=>open(r)}><Newspaper size={16}/>News & details</button>}<button className="plain" onClick={()=>compare([r])}><Scale size={16}/>Compare</button></div>
 {full&&<NewsFeed company={r} key={r.sym}/>}
 </div>
}
