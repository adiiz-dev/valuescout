'use client'
import {KiteButton} from './Kite'
import {NewsFeed} from './News'
import {useState} from 'react'
import {Newspaper,Maximize2,Scale,TriangleAlert,ChartColumn,BookOpen,ShieldCheck,SlidersHorizontal,TrendingUp,Info} from 'lucide-react'
import {type Result,pct} from '@/lib/market'
import {insight,words} from '@/lib/screen'
import {Chart,Mark,Stars,money,signed,tone,dateLabel,Score} from './visuals'
import {StarButton} from './shell'
import type {Market} from './useMarket'
export type Focus={r:Result,market:Market,open:(s:Result)=>void,compare:(stocks:Result[])=>void,news?:(s:Result)=>void,newsFirst?:boolean}
export function Quote({r,market,expand}:{r:Result,market:Market,expand?:()=>void}){
 const delta=r.price-r.history.at(-2)![4]
 return <><div className="line identity"><Mark s={r.sym} size={45}/><div className="grow"><div className="nameLine"><h2>{r.sym}</h2><span className="exchange">NSE</span></div><p>{r.name}</p></div>
 <StarButton sym={r.sym} saved={market.saved.list.includes(r.sym)} on={()=>market.star(r.sym)}/>
 {expand&&<button className="icon" title="Expand report" aria-label="Expand report" onClick={expand}><Maximize2 size={17}/></button>}</div>
 <div className="quote"><strong>{money(r.price)}</strong><span className={tone(r.change)}>{delta>=0?'+':''}{delta.toFixed(2)} ({signed(r.change,2)})</span><small>1D</small><KiteButton sym={r.sym}/></div>
 {r.day!==market.day&&<small>Last available close {dateLabel(r.day)}</small>}</>
}
export function Mini({r,market,open,compare,news}:Focus){
 return <aside className="panel inspector"><Quote r={r} market={market} expand={()=>open(r)}/>
 <Chart key={r.sym} r={r}/>
 <div className="ministats">
 <div><small>Model value</small><b>{r.hold?'—':money(r.value,0)}</b></div>
 <div><small>Est. upside</small><b className={tone(r.upside)}>{r.hold?'—':signed(r.upside)}</b></div>
 <div><small>RSI (14)</small><b>{r.rsi.toFixed(1)}</b></div>
 </div>
 <div className="scoutNote"><h3><Stars size={18}/> Scout insight</h3><p>{insight(r)}</p><div className="warning"><TriangleAlert size={15}/><p>{r.warnings.find(v=>!v.includes('50-session'))||r.check}</p></div></div>
 <div className="actions"><button className="plain grow" onClick={()=>open(r)}><ChartColumn size={17}/>Full analysis</button><button className="plain storyButton" onClick={()=>news?.(r)} title="Company news" aria-label={"News for "+r.sym}><Newspaper size={16}/>News</button><button className="plain" onClick={()=>compare([r])} title="Compare this stock" aria-label="Compare this stock"><Scale size={17}/></button></div>
 </aside>
}
function metrics(a:[string,string][]){return <div className="reportMetrics">{a.map(([title,value])=><div key={title}><small>{title}</small><strong>{value}</strong></div>)}</div>}
function Sources({r}:{r:Result}){return <><h3>Check the data</h3><p className="secondary">NSE close on {dateLabel(r.day)}. {r.custom?'Financial inputs from your CSV dated '+dateLabel(r.asOf)+'.':'Fundamentals collected '+dateLabel(r.asOf)+'. Growth uses '+(r.standalone?'standalone':'consolidated')+' results through September 2026.'} Market cap is approximate.</p><div className="sources">
 <a href={'https://www.nseindia.com/get-quotes/equity?symbol='+encodeURIComponent(r.sym)} target="_blank" rel="noreferrer">NSE quote & filings</a>
 <a href={'https://www.screener.in/company/'+r.sym+(r.standalone?'/':'/consolidated/')+'#quarters'} target="_blank" rel="noreferrer">Quarterly results</a>
 <a href={'https://stockanalysis.com/quote/nse/'+r.sym+'/statistics/'} target="_blank" rel="noreferrer">Financial ratios</a>
 <a href={'https://stockanalysis.com/quote/nse/'+r.sym+'/history/'} target="_blank" rel="noreferrer">Price history</a></div></>}
export function Full({r,market,open,compare,newsFirst}:Focus){
 const [tab,select]=useState(newsFirst?'News':'Overview'),[shift,setShift]=useState(0),[mult,setMult]=useState(0)
 const basis=r.bank?'Book value':'Earnings', scenario=r.value*(1+shift/100)*(1+mult/100)
 const peerList=market.all.filter(p=>p.sector===r.sector&&p.sym!==r.sym&&!p.hold)
 const sections=['Overview','Fundamentals','Technicals','News','Scenarios']
 const icons=[BookOpen,ShieldCheck,TrendingUp,Newspaper,SlidersHorizontal]
 return <div className="report"><Quote r={r} market={market}/>
 <div className="tabs">{sections.map((name,i)=>{const Icon=icons[i];return <button key={name} onClick={()=>select(name)} className={tab===name?'active':''}><Icon size={16}/>{name}</button>})}</div>
 {tab==='Overview'?<>
 <div className="scoreline"><div><Score score={r.score} hold={r.hold}/><b>Scout score</b></div>{['Valuation','Quality','Technical'].map((k,i)=>{const score=[r.valuation,r.quality,r.technical][i];return <div key={k}><div className="between"><small>{k}</small><b>{i===0&&r.hold?'—':score}</b></div><div className="meter"><i style={{width:(i===0&&r.hold?0:score)+'%'}}/></div></div>})}</div>
 <div className="scoutNote"><h3><Stars/> Research summary</h3><p>{insight(r)} {!r.hold&&'The model estimates '+money(r.value)+' per share, '+Math.abs(r.upside).toFixed(1)+'% '+(r.upside>0?'above':'below')+' the close.'}</p></div>
 <h3>What could change the case</h3><ul>{r.warnings.map(text=><li key={text}>{text}</li>)}<li>{r.check}</li></ul>
 <h3>{r.sector} peers</h3><p className="secondary">All rated alternatives in this group. The median excludes {r.sym}.</p>
 <div className="peerBoxes">{peerList.map(p=><button onClick={()=>open(p)} key={p.sym}><Mark s={p.sym} size={28}/><span><b>{p.sym}</b><small>{words(p)} {p.multiple.toFixed(1)}×</small></span></button>)}</div>
 <div className="actions"><button className="primary" onClick={()=>select('Scenarios')}>Stress-test value</button><button className="plain" onClick={()=>compare([r,...peerList])}><Scale size={16}/>Compare peers</button></div>
 </>:tab==='Fundamentals'?<>
 <h3>Valuation and profitability</h3>
 {metrics([['Market cap',money(r.cap,0)+' Cr'],['Trailing P/E',r.pe.toFixed(2)+'×'],['Price / book',r.pb.toFixed(2)+'×'],['EPS (TTM)',money(r.eps)],['Book / share',money(r.book)],['ROE',r.roe.toFixed(1)+'%'],['ROA',r.roa.toFixed(2)+'%'],['Dividend yield',r.yieldPct.toFixed(2)+'%'],['Peer median '+words(r),r.peer.toFixed(1)+'×']])}
 <h3>Growth and financial health</h3>
 {metrics([['Sales YoY · TTM',signed(r.sales)],['Profit YoY · TTM',signed(r.profit)],['Quarter profit YoY',r.qProfit==null?'N/M':signed(r.qProfit)],...(!r.bank?[['Debt / equity',r.de.toFixed(2)+'×'],['FCF / share',money(r.fcf)],['FCF yield',r.fcfYield.toFixed(1)+'%']] as [string,string][]:[])])}
 <p className="secondary">{r.bank?'Funding is part of a bank’s business. For lenders, the model uses price to book and return on assets. Check non-performing loans and capital adequacy separately.':'Free cash flow (FCF) is operating cash flow after capital expenditure. Read it alongside earnings to check cash conversion.'} Growth compares four quarters with the previous four, or the latest quarter with the year-ago quarter. N/M means the prior base was non-positive.</p>
 </>:tab==='Technicals'?<>
 <Chart key={r.sym} r={r} large/>
 <h3>{r.trend} trend</h3>
 {metrics([['20-day SMA',money(r.ma20)],['50-day SMA',money(r.ma50)],['RSI (14)',r.rsi.toFixed(1)],['1-month return',signed(r.month,2)],['Volume vs 20D',r.volRatio.toFixed(2)+'×'],['Avg turnover',money(r.turnover,1)+' Cr'],['50-day low',money(Math.min(...r.history.slice(-50).map(b=>b[3])))],['50-day high',money(Math.max(...r.history.slice(-50).map(b=>b[2])))],['Session volume',r.vol.toLocaleString('en-IN')]])}
 <p className="secondary">The close is {Math.abs(pct(r.price,r.ma20)).toFixed(1)}% {r.price>=r.ma20?'above':'below'} its 20-day average. {r.rsi>70?'RSI is elevated. A reversal is possible, though a strong trend can persist.':r.rsi<30?'RSI indicates heavy selling. A rebound is uncertain.':'RSI is between 30 and 70.'} Volume bars reflect daily shares traded. Returns exclude dividends.</p>
 </>:tab==='News'?<NewsFeed key={r.sym} company={r}/>:r.hold?<p className="warning">{r.warnings[0]}</p>:<>
 <h3>Valuation stress test</h3><p className="secondary">Change {basis.toLowerCase()} per share and the {words(r)} multiple independently. The estimates are scenarios with no price target date.</p>
 <div className="scenarios">{[['Stress',-20,-20],['Base',0,0],['Optimistic',10,10]].map(([title,a,b])=>{const v=r.value*(1+Number(a)/100)*(1+Number(b)/100);return <button className={shift===a&&mult===b?'selected':''} onClick={()=>{setShift(+a);setMult(+b)}} key={title}><small>{title}</small><strong>{money(v,0)}</strong><span className={tone(v-r.price)}>{signed(pct(v,r.price))}</span></button>})}</div>
 <div className="ranges"><label>{basis} change <b>{signed(shift,0)}</b><input aria-label={basis+' change'} type="range" min="-60" max="50" value={shift} onChange={e=>setShift(+e.target.value)}/></label>
 <label>Multiple change <b>{signed(mult,0)}</b><input aria-label="Multiple change" type="range" min="-60" max="50" value={mult} onChange={e=>setMult(+e.target.value)}/></label></div>
 <div className="scenarioOutput">{money(r.basis*(1+shift/100))} × {(r.modelMultiple*(1+mult/100)).toFixed(2)} ≈ <b>{money(scenario)}</b><strong className={tone(scenario-r.price)}>{signed(pct(scenario,r.price))}</strong></div>
 <h3>How the model gets there</h3><p className="secondary">The median {words(r)} of {r.peerN} peers is {r.peer.toFixed(2)}×. The model caps it at {r.capMultiple.toFixed(2)}× and takes the geometric mean of that capped figure and the current {r.multiple.toFixed(2)}×. It multiplies the result by {r.adjustment.toFixed(3)} for quality{r.windfall<1?', '+r.windfall.toFixed(3)+' for unusually high profit growth':''}{r.sectorFactor<1?' and 0.90 for cyclical risk':''}. This gives {r.modelMultiple.toFixed(2)}×, applied to {money(r.basis)} per share.</p>
 </>}
 <hr/><Sources r={r}/><div className="disclaimer"><Info size={16}/>For research only. Scenarios are estimates and can be wrong. No orders are placed.</div></div>
}
