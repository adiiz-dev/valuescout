'use client'
import {useEffect,useState} from 'react'
import {CircleUserRound,Search,Star,Scale,SlidersHorizontal,Download,RefreshCw,ChevronLeft,ChevronRight,BookOpen,Layers3,ChartNoAxesCombined,ShieldCheck,Gem,LayoutGrid,Database,X,Info,ArrowDown,ArrowUp} from 'lucide-react'
import {useMarket,coverage,sectors} from './useMarket'
import {Emblem,Stars,Spark,Mark,Score,signed,tone,dateLabel,money} from './visuals'
import {type Result,days} from '@/lib/market'
import {type Mode,type Filters,available,filterCount,modes,ok} from '@/lib/screen'
import {FilterPanel,DataPanel,Guide,Picker,Compare,Scout} from './panels'
import {Modal,StarButton,Select,download} from './shell'
import {Full,Mini} from './research'
type Panel='filters'|'guide'|'data'|'search'|'scout'|'stock'|'profile'|''
type Field='sym'|'price'|'month'|'pe'|'upside'|'score'|'cap'|'roe'|'change'
const nav=['Screener','Watchlist','Compare'] as const
const fields:[Field,string,string][]=[['sym','Company','Company ticker'],['price','Price','Last close and daily change'],['month','1M trend','21-session price return'],['pe','P/E','Close divided by trailing earnings per share'],['upside','Est. upside','Model value relative to price. This is an illustrative gap, not a forecast.'],['score','Score','Weighted valuation, company quality and technical signals, out of 100.']]
const perPage=10
export default function Page(){
 if(!coverage.size)return <main className="wrap"><section className="intro"><span className="brand"><Emblem/><span>Value<span>Scout</span></span></span></section>
  <section className="panel pane" style={{maxWidth:660,margin:'8vh auto'}}>
   <h1>Local research data</h1>
   <p>This checkout contains the app and the scoring model. To open the populated screener immediately, use the public app.</p>
   <p><a href="https://valuescout-in-adh47.chummycaramel8.chatgpt.site/">Open ValueScout</a></p>
   <hr/><h3>Run with your own data</h3>
   <p>Put your financial inputs, company list and 50 daily reports in <code>data/import/</code>. Run <code>npm run prepare-data</code>, then restart the local server.</p>
   <a href="https://github.com/adiiz-dev/valuescout/blob/main/data/README.md">Market data guide</a>
  </section></main>
 return <Screener/>
}
function Screener(){
 const market=useMarket(),{all,saved}=market
 const [view,show]=useState<typeof nav[number]>('Screener'),[modal,set]=useState<Panel>(''),[mode,setMode]=useState<Mode>('Undervalued')
 const [filter,setFilter]=useState<Filters>(available),[order,sort]=useState<{field:Field,asc:boolean}>({field:'score',asc:false})
 const [page,move]=useState(1),[picked,pick]=useState(''),[details,detail]=useState(''),[basket,put]=useState<string[]>([])
 const watch=view==='Watchlist',pair=view==='Compare'
 const target=watch?all.filter(a=>saved.list.includes(a.sym)):all
 const rows=target.filter(r=>ok(r,filter,watch?'All stocks':mode)).sort((a,b)=>{
  if((order.field==='score'||order.field==='upside')&&a.hold!==b.hold)return a.hold?1:-1
  return (order.asc?1:-1)*(order.field==='sym'?a.sym.localeCompare(b.sym):a[order.field]-b[order.field])
 })
 const pages=Math.ceil(rows.length/perPage),current=Math.max(1,Math.min(page,pages)),visible=rows.slice((current-1)*perPage,current*perPage)
 const r=visible.find(a=>a.sym===picked)||visible[0]
 const active=all.find(a=>a.sym===details)||r||all[0]
 function reset(){move(1);pick('')}
 function apply(f:Filters,m?:Mode){setFilter(f);if(m){setMode(m);show('Screener')}reset();set('')}
 function go(v:typeof nav[number]){show(v);set('');setFilter(available);sort({field:'score',asc:false});reset();window.scrollTo({top:0})}
 function open(stock:Result){detail(stock.sym);set('stock')}
 function compare(stocks:Result[]){put(stocks.map(s=>s.sym).slice(0,4));go('Compare')}
 function selectStock(stock:Result){
  pick(stock.sym)
  if(window.matchMedia('(max-width: 1020px)').matches)open(stock)
 }
 function exportData(){
  download('ValueScout-'+market.day,[['NSE','Company','Sector','Close date','Close INR','Change %','Cap Cr','PE','PB','ROE %','Debt to equity','FCF yield %','Sales YoY %','Profit YoY %','Qtr profit YoY %','SMA20','SMA50','RSI14','1M %','Trend','Model value','Scenario gap %','Quality','Technical','Valuation','Score','Risk','Financials as of'],...rows.map(x=>[x.sym,x.name,x.sector,x.day,x.price,+x.change.toFixed(2),Math.round(x.cap),+x.pe.toFixed(2),+x.pb.toFixed(2),x.roe,x.bank?null:x.de,x.bank?null:+x.fcfYield.toFixed(2),x.sales,x.profit,x.qProfit,+x.ma20.toFixed(2),+x.ma50.toFixed(2),+x.rsi.toFixed(1),+x.month.toFixed(2),x.trend,x.hold?null:+x.value.toFixed(2),x.hold?null:+x.upside.toFixed(2),x.quality,x.technical,x.hold?null:x.valuation,x.hold?null:x.score,x.warnings.join(' ')+' '+x.check,x.asOf])])
  market.notify('Exported '+rows.length+' companies to CSV.')
 }
 function next(p:number){move(p);pick('');window.scrollTo({top:0,behavior:'smooth'})}
 useEffect(()=>{
  function keyboard(e:KeyboardEvent){
   if((e.target as Element)?.matches('input,select,textarea')||modal)return
   if((e.key.toLowerCase()==='k'&&(e.ctrlKey||e.metaKey))||e.key==='/'){e.preventDefault();set('search')}
  }
  window.addEventListener('keydown',keyboard)
  return ()=>window.removeEventListener('keydown',keyboard)
 },[modal])
 const count=filterCount(filter),stale=days(market.now,market.day)>4
 const titles:Record<Panel,string>={filters:'Filters & scoring',guide:'How it works',data:'Market data',search:'Search stocks',scout:'Ask Scout',stock:'Stock analysis',profile:'Research workspace','':''}
 const close=()=>set('')
 return <>
 <header className="top"><div className="wrap bar">
 <button className="brand" aria-label="ValueScout home" onClick={()=>{go('Screener');setMode('Undervalued')}}><Emblem/><span>Value<span>Scout</span></span></button>
 <nav>{nav.map((name,i)=>{const Icon=[LayoutGrid,Star,Scale][i];return <button key={name} onClick={()=>go(name)} className={view===name?'selected':''}><Icon size={17} strokeWidth={1.9}/>{name}{i===1&&saved.list.length>0&&<sup>{saved.list.length}</sup>}</button>})}</nav>
 <div className="userbar"><button className="searchbar" aria-label="Search stocks" onClick={()=>set('search')}><Search size={18}/><span>Search stocks…</span><kbd>/</kbd></button>
 <button className="avatar" title="Your workspace" aria-label="Your workspace" onClick={()=>set('profile')}><CircleUserRound size={22} strokeWidth={1.8}/></button></div>
 </div></header>
 <main className="wrap">
 <section className="intro"><div><h1>{watch?'Watchlist':pair?'Compare stocks':'Stock screener'}</h1>
 <div className="dateline"><button onClick={()=>set('data')} title="View coverage and data sources"><span className="flag"><i/></span>NSE India<span className="dot"/> {watch?saved.list.length+' saved':coverage.size+' stocks'}<span className="dot"/><span className={stale?'stale':''}>{dateLabel(market.day)} close</span></button><button className="miniicon" disabled={market.busy} onClick={()=>market.refresh()} aria-label="Refresh prices" title="Refresh closing prices"><RefreshCw className={market.busy?'spin':''} size={14}/></button></div>
 </div><div className="headBtns"><button className="guidebtn" onClick={()=>set('guide')}><BookOpen size={17}/>How it works</button><button className="primary ask" onClick={()=>set('scout')}><Stars size={18}/>Ask Scout</button></div></section>
 {stale&&<button className="warning stale-alert" onClick={()=>set('data')}><Info size={16}/> Prices are more than four days old. Check for a new close or import NSE data.</button>}
 {pair?<Compare market={market} syms={basket} set={put} open={open}/>:<>
 <section className="toolbar">
 {!watch?<div className="presets">{modes.map((key,i)=>{const Icon=[Gem,ShieldCheck,ChartNoAxesCombined,Layers3][i];return <button key={key} aria-pressed={mode===key} className={mode===key?'on':''} onClick={()=>{setMode(key);sort({field:'score',asc:false});reset()}}><Icon size={16} strokeWidth={1.85}/>{key}</button>})}</div>:<p className="watchlabel"><Star size={17}/>Your saved research</p>}
 <div className="tools"><Select value={filter.sector} set={v=>apply({...filter,sector:v})} items={sectors} placeholder="All sectors" label="Filter by sector"/>
 <button className={'plain '+(count?'highlight':'')} onClick={()=>set('filters')}><SlidersHorizontal size={16}/>Filters {count>0&&<b>{count}</b>}</button>
 <button className="plain download" title="Export CSV" aria-label="Export CSV" disabled={!rows.length} onClick={exportData}><Download size={17}/></button></div></section>
 {(count>0||!!filter.sector)&&<div className="activeFilters"><span>{rows.length} matching companies</span>{filter.sector&&<button onClick={()=>apply({...filter,sector:''})}>{filter.sector}<X size={13}/></button>}{count>0&&<button onClick={()=>set('filters')}>{count} custom {count===1?'filter':'filters'}</button>}<button onClick={()=>apply(available)}>Clear all</button></div>}
 <section className={'workspace '+(!r?'noResults':'')}>
 <div className="panel stockPanel">
 {!r?<div className="empty">{watch&&!target.length?<><Star/><h2>Start your watchlist</h2><p>Save a company with the star beside its name to follow its fundamentals and trend.</p><button className="primary" onClick={()=>go('Screener')}>Explore stocks</button></>:<><Search/><h2>No matching companies</h2><p>Try a different screen or expand your filter range.</p><button className="plain" onClick={()=>apply(available,watch?undefined:'All stocks')}>Clear filters</button></>}</div>:
 <><table className="stocktable">
 <thead><tr><th className="starcell"><span className="srOnly">Save</span></th>{fields.map(([key,label,tip])=><th key={key} className={'col-'+key} aria-sort={order.field!==key?'none':order.asc?'ascending':'descending'}><button title={tip} onClick={()=>{sort({field:key,asc:order.field===key?!order.asc:key==='sym'||key==='pe'});reset()}}>{label}{key==='sym'&&<span className="counter">{rows.length}</span>}{key===order.field?(order.asc?<ArrowUp size={14}/>:<ArrowDown size={14}/>):key==='upside'?<Info size={13}/>:null}</button></th>)}</tr></thead>
 <tbody>{visible.map(s=><tr key={s.sym} onClick={()=>selectStock(s)} className={s.sym===r.sym?'picked':''}>
 <td className="starcell"><StarButton sym={s.sym} saved={saved.list.includes(s.sym)} on={()=>market.star(s.sym)}/></td>
 <td className="col-sym"><button className="symbol" title={s.name+' · '+s.sector} onDoubleClick={()=>open(s)}><Mark s={s.sym}/><span><b>{s.sym}</b><small>{s.name}</small></span></button></td>
 <td className="col-price"><b>{money(s.price)}</b><small className={tone(s.change)}>{signed(s.change,2)}</small></td>
 <td className="col-month" title={signed(s.month,2)+" over 21 sessions"}><Spark r={s}/></td><td className="col-pe">{s.pe.toFixed(1)}<span className="mult">×</span></td>
 <td className={'col-upside '+(s.hold?'':tone(s.upside))}>{s.hold?'—':signed(s.upside)}</td>
 <td className="col-score"><Score score={s.score} hold={s.hold}/></td></tr>)}</tbody></table>
 <div className="pages"><span>{(current-1)*perPage+1}–{Math.min(current*perPage,rows.length)} of {rows.length} stocks</span>
 <div><button aria-label="Previous page" disabled={current<=1} onClick={()=>next(current-1)}><ChevronLeft size={16}/></button>{Array.from({length:pages},(_,i)=>i+1).filter(i=>Math.abs(i-current)<2||i===1||i===pages).map((i,j,a)=><span key={i}>{i-a[j-1]>1&&<i>…</i>}<button className={current===i?'on':''} onClick={()=>next(i)}>{i}</button></span>)}<button aria-label="Next page" disabled={current>=pages} onClick={()=>next(current+1)}><ChevronRight size={16}/></button></div></div></>}
 </div>
 {r&&<Mini market={market} r={r} open={open} compare={compare}/>}
 </section></>}
 <footer><span>For research only. Estimated upside is a model scenario, not a forecast.</span><div><button onClick={()=>set('data')}>Data sources</button><button onClick={()=>set('guide')}>Methodology</button></div></footer>
 </main>
 {modal&&<Modal key={modal} title={titles[modal]} close={close} variant={'modal-'+modal}>
 {modal==='filters'?<FilterPanel initial={filter} apply={apply} market={market}/>:modal==='guide'?<Guide market={market}/>:modal==='data'?<DataPanel market={market}/>:modal==='scout'?<Scout focus={r||all[0]} market={market} open={open} compare={compare} apply={apply}/>:modal==='search'?<Picker all={all} choose={open}/>:modal==='stock'?<Full key={active.sym} market={market} r={active} open={s=>{open(s);document.querySelector('dialog')?.scrollTo(0,0)}} compare={compare}/>:<div className="pane profile"><p>Your stock research</p><small>{saved.list.length} saved stocks · {market.sync}</small>{market.sync==='This browser'&&<p>Guest watchlists and imports stay in this browser. Other visitors cannot view them from their own devices.</p>}{market.sync==='Synced'&&<p>Watchlist and financial inputs sync to your account. Price file imports stay in this browser.</p>}<button className="plain" onClick={()=>go('Watchlist')}><Star size={17}/>Watchlist</button><button className="plain" onClick={()=>set('data')}><Database size={17}/>Market data & imports</button><button className="plain" onClick={()=>set('guide')}><BookOpen size={17}/>How it works</button></div>}
 </Modal>}
 {market.toast&&!modal&&<div className="toast" role="status">{market.toast}<button onClick={()=>market.notify('')} aria-label="Dismiss"><X size={15}/></button></div>}
 </>
}
