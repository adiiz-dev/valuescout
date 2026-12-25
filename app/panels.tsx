'use client'
import {useState,useRef,useEffect} from 'react'
import {Search,RefreshCw,Upload,Download,SendHorizontal,X,Check,Scale,BookOpen,Database,Trash2,SlidersHorizontal} from 'lucide-react'
import {type Market,sectors,coverage} from './useMarket'
import {type Result,type Weights,weights,baseDate} from '@/lib/market'
import {available,type Filters,ask,type Answer,type Mode} from '@/lib/screen'
import {columns} from '@/lib/feeds'
import {useRows} from './useRows'
import {findSecurity,scored,eligibleListing,type Security} from '@/lib/listings'
import {NewsFeed} from './News'
import {Stars,dateLabel,money,signed,tone,Mark,Score} from './visuals'
import {Select,download} from './shell'
export function FilterPanel({initial,apply,market}:{initial:Filters,apply:(v:Filters)=>void,market:Market}){
 const [draft,set]=useState(initial),[w,setW]=useState<Weights>(market.w)
 const total=w[0]+w[1]+w[2]
 const labels=[['price','Max price (₹)'],['upside','Min model upside (%)'],['pe','Max P/E'],['roe','Min ROE (%)'],['de','Max debt / equity'],['profit','Min profit growth (%)'],['minCap','Min market cap (₹ Cr)'],['maxCap','Max market cap (₹ Cr)'],['rsi','Max RSI (14)'],['score','Min Scout score']] as const
 return <form onSubmit={e=>{e.preventDefault();if(!total)return;market.preference(w);apply(draft)}} className="filters pane">
 <Select value={draft.sector} set={v=>set({...draft,sector:v})} label="Industry" items={sectors} placeholder="All sectors"/>
 <div className="inputgrid">{labels.map(([key,title])=><label key={key}>{title}<input type="number" step="any" min={['upside','roe','profit'].includes(key)?-1000:0} max={['score','rsi'].includes(key)?100:1e8} placeholder="Any" value={draft[key]} onChange={e=>set({...draft,[key]:e.target.value})}/></label>)}</div>
 {([['smaller','Market cap below ₹20,000 Cr'],['trend','Bullish trend only'],['positive','Positive free cash flow']] as const).map(([k,t])=><label key={k} className="check"><input type="checkbox" checked={draft[k]} onChange={e=>set({...draft,[k]:e.target.checked})}/>{t}</label>)}
 <small>Cash flow and debt filters exclude banks.</small>
 <details><summary><SlidersHorizontal size={16}/>Score weights</summary>
 <p className="secondary">Adjust the ranking emphasis. Weights are normalised to 100% and saved on this device.</p>
 <div className="ranges">{['Valuation','Business quality','Technicals'].map((n,i)=><label key={n}>{n}<b>{total?Math.round(w[i]/total*100):0}%</b><input aria-label={n} type="range" value={w[i]} min="0" max="100" onChange={e=>{const c=[...w] as Weights;c[i]=+e.target.value;setW(c)}}/></label>)}</div></details>
 {(!total||Number(draft.minCap)>Number(draft.maxCap)&&draft.maxCap)&&<p className="neg">Check the cap range and select a nonzero weight.</p>}
 <div className="formfooter"><button type="button" className="quiet" onClick={()=>{set(available);setW(weights)}}>Reset all</button><button disabled={!total||!!(draft.maxCap&&Number(draft.minCap)>Number(draft.maxCap))} className="primary" type="submit">Apply filters</button></div>
 </form>
}
export function Picker({all,choose,omit=[],placeholder='Search by company or symbol',compact=false}:{all:Security[],choose:(r:Security)=>void,omit?:string[],placeholder?:string,compact?:boolean}){
 const [q,set]=useState('')
 const results=findSecurity(all,q).filter(r=>!omit.includes(r.sym))
 const w=useRows(results,q+omit.join(','),66)
 return <div className="finder"><label className="searchinput"><Search size={19}/><input autoFocus={!compact} aria-label={placeholder} value={q} placeholder={placeholder} onChange={e=>set(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&results.length){choose(results[0]);set('')}}}/>{q&&<button className="icon" aria-label="Clear" onClick={()=>set('')}><X size={16}/></button>}</label>
 {!compact&&<small className="resultCount" role="status">{results.length.toLocaleString('en-IN')} {q?'matches':'NSE listings'} · Search by ticker or name</small>}
 {(!compact||q)&&<div className="suggest" ref={w.ref} onScroll={w.onScroll}>
 {w.before>0&&<div style={{height:w.before}}/>}
 {w.visible.map(r=><button key={r.sym} onClick={()=>{choose(r);set('')}}><Mark s={r.sym}/><div className="grow"><b>{r.sym}</b><small>{r.name===r.sym?'NSE listing':r.name}</small></div><span>{r.price==null?'—':money(r.price)}</span>{!compact&&(scored(r)?<Score score={r.score} hold={r.hold}/>:<span className="liteLabel">NSE</span>)}</button>)}
 {w.after>0&&<div style={{height:w.after}}/>}
 {!results.length&&<p>No matching listing. Try an NSE symbol.</p>}</div>}
 </div>
}
export function DataPanel({market:m}:{market:Market}){
 const file1=useRef<HTMLInputElement>(null),file2=useRef<HTMLInputElement>(null)
 const [sure,confirm]=useState(false)
 function input(what:boolean){return <input hidden type="file" ref={what?file1:file2} accept=".csv,text/csv" multiple={!what} onChange={e=>{const a=Array.from(e.target.files||[]);e.target.value='';void m.upload(a,what)}}/>}
 return <div className="pane dataPane">
 <h3><Database size={18}/>Data coverage</h3><p>{m.securities.length.toLocaleString('en-IN')} NSE symbols in the directory. {coverage.size} have financial data in {sectors.length} groups. The latest saved session for the valuation model is <b>{dateLabel(m.day)}</b> from {m.source}.</p>
 <p>End-of-day prices are checked on opening after a new session is due. A refresh requests up to four missing weekdays. It revalues the shares and recalculates the indicators. Financial statements update separately. For the wider directory, prices and indicators can have different dates. Check the stock report for each date.</p>
 <button className="plain" disabled={m.busy} onClick={()=>m.refresh()}><RefreshCw size={16} className={m.busy?'spin':''}/>{m.busy?'Checking…':'Check closing prices'}</button>
 {m.status&&<div role="status" className="status">{m.status}</div>}
 <hr/><h3>Import NSE closing prices</h3>
 <p>Use “Full Bhavcopy and Security Deliverable data” from <a href="https://www.nseindia.com/all-reports" target="_blank" rel="noreferrer">NSE reports</a>. Choose one or more unzipped CSVs after {dateLabel(baseDate)}. Imports stay in this browser and override matching dates.</p>
 {input(false)}<button className="plain" onClick={()=>file2.current?.click()}><Upload size={16}/>Import bhavcopy</button>
 <hr/><h3>Update financial inputs</h3>
 <p>The initial financial snapshot is dated 18 Dec 2026. Growth is based on results through September 2026. To update the screen, edit the template using verified accounts. Keep the headings and only include companies you want to change.</p>
 <details><summary>Column guide</summary><p>Use the NSE symbol and YYYY-MM-DD for asOf. Enter trailing EPS, book value per share, free cash flow (fcf) and annual dividend (div) in rupees. Enter ROE, ROA, trailing sales and profit growth and latest quarter profit growth (qProfit) as year-on-year percentage numbers where applicable, without a % sign. Use debt/equity as a ratio. Leave qProfit blank if there is no positive comparison base. The model requires positive EPS and book value.</p></details>
 <div className="actions"><button className="plain" onClick={()=>download('ValueScout-inputs',[[...columns],...m.all.map(s=>columns.map(k=>s[k]))])}><Download size={16}/>Template</button>
 {input(true)}<button className="plain" onClick={()=>file1.current?.click()}><Upload size={16}/>Import inputs</button></div>
 <p>{m.local.length} imported sessions · {Object.keys(m.saved.inputs).length} custom financial rows · {m.sync}</p>
 {(m.local.length>0||Object.keys(m.saved.inputs).length>0)&&<button className="plain neg" onClick={()=>{if(sure){m.resetInputs();confirm(false)}else confirm(true)}}><Trash2 size={16}/>{sure?'Confirm clearing imports':'Clear my imports'}</button>}
 <hr/><h3>Sources and dates</h3><p>Closing prices use the NSE full bhavcopy. The <a href="https://github.com/parthparikh88/nse-index-closes/tree/main/bhav" target="_blank" rel="noreferrer">report archive</a> and <a href="https://github.com/hirendotmehta-arch/quantum-stock-intelligence/blob/main/data/universe.csv" target="_blank" rel="noreferrer">equity directory</a> supply the wider list. Trailing ratios come from <a href="https://stockanalysis.com/" target="_blank" rel="noreferrer">Stock Analysis</a>. Sales and profit growth calculated from quarterly reports via <a href="https://www.screener.in/" target="_blank" rel="noreferrer">Screener.in</a>. New end-of-day prices use <a href="https://tejhq.dev/docs" target="_blank" rel="noreferrer">TejHQ</a> and NSE reports when available. Each stock's full analysis links to its sources.</p>
 </div>
}
export function Guide({market:m}:{market:Market}){
 const sum=m.w.reduce((a,b)=>a+b,0)
 return <div className="pane guide"><h3><BookOpen size={18}/>Reading the screen</h3>
 <p>The <b>Scout score</b> ranks research candidates from 0 to 100. It combines {m.w.map(n=>Math.round(n*100/sum)).join('% / ')}% for valuation, quality and technicals respectively. Change these weights in Filters. A score of 80 does not mean an 80% chance of success.</p>
 <p><b>Undervalued</b> requires a model gap of at least 10%, a multiple below the peer median, quality ≥45, trailing profit decline no worse than 20% and average daily turnover ≥₹2 Cr. Non-banks must have positive free cash flow and debt/equity ≤1.5. Banks need ROA ≥0.7%.</p>
 <p><b>High quality</b> requires quality ≥75 and non-declining profit. <b>Momentum</b> requires technicals ≥65, a positive 21-session return and price above its 20-day average. <b>All stocks</b> includes expensive and flagged shares for context. Search and All stocks cover {m.securities.length.toLocaleString('en-IN')} symbols. Only the {coverage.size} companies with financial inputs in {sectors.length} groups enter the valuation model. Dashes mark unavailable data. Wider price indicators use the dates on each report. Check the exchange for corporate actions. News is separate from scoring.</p>
 <h3>What “Est. upside” means</h3>
 <p>Model value divided by the closing price, minus one. This is a relative valuation scenario without a time horizon. A premium to a low peer group can be justified. The model can miss structural problems and expensive sectors.</p>
 <p>The base value uses trailing EPS × estimated P/E, or book value per share × estimated P/B for banks. Each peer median excludes the company itself. The Scenarios tab shows the calculation and lets you change the assumptions.</p>
 <details><summary>Model formulas</summary><p>Cap the peer P/E at 12 + 0.5 × ROE (bounded 0–32) + 0.24 × sales growth (bounded −10–20), within 10–32×. For banks cap P/B at 0.45 + 0.095 × ROE, within 0.65–3×. Take the geometric mean of that capped multiple and the observed multiple, then multiply by 0.8 + 0.003 × quality, capped at 1.08. Oil and metals get a 10% haircut. Profit growth between 40% and 120% reduces non-bank multiples by up to 28% linearly.</p>
 <p>Scores below scale linearly across each indicated range and stop at the endpoints. Valuation uses 70 points for model gap (−16 to 31%) and 30 for peer discount (−10 to 45%). Quality uses 30 points for ROE (4 to 25%), 20 for debt/equity (1.6 to 0), 25 for free cash flow divided by earnings (0 to 1), and 25 for growth. Banks replace the first 75 with 40 for ROE (4 to 19%) and 35 for ROA (0.3 to 2.1%). Growth splits equally into trailing sales (−5 to 20%) and profit (−10 to 25%).</p>
 <p>Technicals use 25 points for price vs SMA20 (−5 to 4%), 20 for SMA20 vs SMA50 (−5 to 4%), 20 for 21-session return (−8 to 10%), 25 for Wilder RSI (30 to 55, full until 68 then fading to 0 at 85) and 10 for up-day volume vs the previous 20 sessions (0.4 to 1.6×). Bullish means price ≥ SMA20 ≥ SMA50. Bearish means price &lt; SMA20 &lt; SMA50.</p>
 <p>Penalties subtract 10 points for turnover below ₹2 Cr, 8 each for negative or zero non-bank cash flow or profit falling more than 20%, 6 for a quarterly decline over 10%, and 5 for profit growth above 100%.</p></details>
 <h3>Limits and safeguards</h3><p>Uses raw daily price changes. The base chart covers 50 sessions. One week means five session changes, one month 21 changes and two months the last 50 closes. Indicators can be distorted by splits and dividends. Per-share inputs, dividends and share counts need review after corporate actions. Shares with stale or incomplete data or fewer than three peers lose their model ranking.</p>
 <p>Research only. The scoring rules are heuristics and have not been backtested. Review filings and your own risk limits before investing. Drafts can open in Kite for review. Only you can confirm an order on Zerodha. <a href="https://investor.sebi.gov.in/tech_fund_analysis.html" target="_blank" rel="noreferrer">SEBI investor guide</a></p></div>
}
export function Scout({market,focus,open,compare,apply}:{market:Market,focus:Security,open:(r:Security)=>void,compare:(r:Security[])=>void,apply:(f:Filters,m:Mode)=>void}){
 const [history,set]=useState<{q:string,a:Answer,news?:Security|true,wide?:Security[]}[]>([]),[q,change]=useState('')
 const ref=useRef<HTMLDivElement>(null)
 const current=history.at(-1)?.a.rows[0]||focus
 function send(text:string){
  if(!text.trim())return
  const lower=text.toLowerCase().trim()
  const isNews=/\b(news|headlines|updates|articles)\b/i.test(text)
  if(isNews){
   const term=lower.replace(/\b(news|headlines|updates|articles|latest|today|show|me|for|about|on|please|tell|the|stock|of)\b/g,' ').replace(/[?!]/g,' ').replace(/\s+/g,' ').trim()
   const target=/^(market|india|indian market|nse)$/.test(term)?true:!term||/^this( company)?$/.test(term)?current:findSecurity(market.securities,term)[0]
   set([...history,{q:text,a:{message:target?'Open any headline to read the source.':'No matching listing. Use an NSE symbol or ask for market news.',rows:[]},news:target}])
  }else if(/^(show (me )?)?(all stocks|all shares|all nse stocks|watchlist|my watchlist)$/.test(lower)){
   const watched=lower.includes('watchlist'),wide=market.securities.filter(s=>!watched||market.saved.list.includes(s.sym))
   set([...history,{q:text,a:{rows:[],message:wide.length.toLocaleString('en-IN')+' listings. Stocks without sufficient financial data have no score.'},wide}])
  }else{
   const result=ask(text,market.all,scored(current)?current:undefined,market.saved.list)
   const filter=result.apply?.f
   const extra=filter&&result.apply?.m==='All stocks'?market.securities.filter(s=>!scored(s)&&eligibleListing(s,filter,'All stocks')):[]
   const named=market.securities.find(s=>s.sym.toLowerCase()===lower||s.name.toLowerCase()===lower)
   if(named&&!scored(named))set([...history,{q:text,a:{rows:[],message:'Open '+named.sym+' for available technical data and news. Financial inputs are incomplete.'},wide:[named]}])
   else if(extra.length){
    const n=Number(lower.match(/top\s+(\d+)/)?.[1])
    const combined=[...result.rows,...extra]
    const wide=n?combined.slice(0,n):combined
    set([...history,{q:text,a:{...result,rows:[],message:combined.length.toLocaleString('en-IN')+' matches across the directory. Stocks with financials are listed first.'},wide}])
   }else set([...history,{q:text,a:result}])
  }
  change('')
 }
 useEffect(()=>{if(ref.current&&history.length)ref.current.scrollTop=ref.current.scrollHeight-(ref.current.lastElementChild?.clientHeight||0)},[history])
 return <div className="scout"><div className="conversation" ref={ref}><h3><Stars/>Stock research assistant</h3><p>I can find headlines across {market.securities.length.toLocaleString('en-IN')} symbols and analyse {coverage.size} companies with financials. Try “News for INFY” or “Market news”.</p>
 {history.map(({q,a,news,wide},i)=><div key={i} className="exchangeBlock"><div className="qText">{q}</div><div className="response"><Stars size={18}/><p>{a.message}</p></div>
 {news&&<NewsFeed company={news===true?undefined:news}/>}
 {wide&&<ScoutList rows={wide} open={open}/>}
 {a.rows.map(r=><button className="answerStock" key={r.sym} onClick={()=>open(r)}><Mark s={r.sym} size={30}/><b>{r.sym}</b><span>{money(r.price)}</span><Score score={r.score} hold={r.hold}/></button>)}
 {a.apply&&<button className="plain" onClick={()=>apply(a.apply!.f,a.apply!.m)}><Check size={16}/>Apply this screen</button>}
 {a.compare&&<button className="plain" onClick={()=>compare(a.rows)}><Scale size={16}/>Compare side by side</button>}</div>)}</div>
 <div className="starters">{['News for '+current.sym,'Undervalued under ₹500','Smaller stocks with low debt','Compare INFY and TCS','Risks for '+current.sym].map(t=><button onClick={()=>send(t)} key={t}>{t}</button>)}</div>
 <form onSubmit={e=>{e.preventDefault();send(q)}}><input autoFocus placeholder="Ask about a company or a screen…" value={q} onChange={e=>change(e.target.value)} aria-label="Research question" maxLength={300}/><button className="primary" disabled={!q.trim()} aria-label="Send"><SendHorizontal size={19}/></button></form></div>
}
function ScoutList({rows,open}:{rows:Security[],open:(s:Security)=>void}){
 const w=useRows(rows,'scout',54)
 return <div className="scoutRows" ref={w.ref} onScroll={w.onScroll}>
 <div style={{height:w.before}}/>{w.visible.map(r=><button className="answerStock" key={r.sym} onClick={()=>open(r)}><Mark s={r.sym} size={30}/><b>{r.sym}</b><span>{r.price==null?'—':money(r.price)}</span>{scored(r)&&<Score score={r.score} hold={r.hold}/>}</button>)}<div style={{height:w.after}}/>
 </div>
}
export function Compare({market,syms,set,open}:{market:Market,syms:string[],set:(v:string[])=>void,open:(r:Security)=>void}){
 const map=new Map(market.securities.map(r=>[r.sym,r]))
 const selected=syms.map(s=>map.get(s)!).filter(Boolean)
 function value(r:Security,key:string,fn:(s:Result)=>string){
  if(scored(r))return fn(r)
  if(key==='Close')return r.price==null?'—':money(r.price)
  if(key==='Close date')return r.price==null?'—':dateLabel(r.day)
  if(key==='Scout score')return 'Unrated'
  if(key==='Key risk')return 'No financial coverage'
  if(r.day!==r.signalDay)return '—'
  if(key==='RSI (14)'&&r.rsi!=null)return r.rsi.toFixed(1)
  if(key==='1M return'&&r.month!=null)return signed(r.month)
  if(key==='Trend')return r.trend||'—'
  return '—'
 }
 const entries:[string,(r:Result)=>string][]=[
 ['Sector',r=>r.sector],['Close date',r=>dateLabel(r.day)],['Close',r=>money(r.price)],['Scout score',r=>r.hold?'On hold':r.score+'/100'],['Model gap',r=>r.hold?'—':signed(r.upside)],['Market cap',r=>money(r.cap,0)+' Cr'],['P/E',r=>r.pe.toFixed(2)+'×'],['P/B',r=>r.pb.toFixed(2)+'×'],['ROE',r=>r.roe.toFixed(1)+'%'],['ROA',r=>r.roa.toFixed(2)+'%'],['Debt / equity',r=>r.bank?'—':r.de.toFixed(2)+'×'],['FCF yield',r=>r.bank?'—':r.fcfYield.toFixed(2)+'%'],['Profit YoY',r=>signed(r.profit)],['Sales YoY',r=>signed(r.sales)],['RSI (14)',r=>r.rsi.toFixed(1)],['1M return',r=>signed(r.month)],['Trend',r=>r.trend],['Key risk',r=>r.warnings[0]||r.check]]
 return <div className="compareBody"><div className="compareControls"><Picker compact all={market.securities} omit={syms} choose={r=>set([...syms,r.sym])} placeholder="Add a stock to compare…"/><span>{syms.length} selected</span>{syms.length>0&&<button className="quiet" onClick={()=>set([])}>Clear</button>}</div>
 {!selected.length?<div className="empty"><Scale/><h2>Choose stocks to compare</h2><p>Search above or compare every company on the undervalued screen.</p><button className="primary" onClick={()=>set(market.all.filter(r=>r.eligible).map(r=>r.sym))}>Add all value matches</button></div>:
 <div className="comparison"><table><thead><tr><th>Metric</th>{selected.map(r=><th key={r.sym}><div className="line"><button onClick={()=>open(r)}><Mark s={r.sym} size={29}/>{r.sym}</button><button className="icon" onClick={()=>set(syms.filter(s=>s!==r.sym))} aria-label={'Remove '+r.sym}><X size={16}/></button></div></th>)}</tr></thead>
 <tbody>{entries.map(([k,fn])=><tr key={k}><td>{k}</td>{selected.map(r=><td key={r.sym} className={value(r,k,fn).endsWith('%')?tone(parseFloat(value(r,k,fn))):''}>{value(r,k,fn)}</td>)}</tr>)}</tbody></table></div>}
 </div>
}
