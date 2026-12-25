'use client'
import {useEffect,useState} from 'react'
import {CircleUserRound,Search,Star,Scale,SlidersHorizontal,Download,RefreshCw,Newspaper,BookOpen,Layers3,ChartNoAxesCombined,ShieldCheck,Gem,LayoutGrid,Database,X,Info,ArrowDown,ArrowUp} from 'lucide-react'
import {useMarket,coverage,sectors} from './useMarket'
import {Emblem,Stars,Spark,Mark,Score,signed,tone,dateLabel,money} from './visuals'
import {scored,eligibleListing,findSecurity,type Security} from '@/lib/listings'
import {useRows} from './useRows'
import {ListingReport} from './ListingReport'
import {NewsFeed} from './News'
import {days} from '@/lib/market'
import {type Mode,type Filters,available,filterCount,modes,ok} from '@/lib/screen'
import {FilterPanel,DataPanel,Guide,Picker,Compare,Scout} from './panels'
import {Modal,StarButton,Select,download} from './shell'
import {Full,Mini} from './research'
import {KiteContext,KiteDialog,KiteLauncher,type KiteTab} from './Kite'
import type {OrderDraft} from '@/lib/kite'
type Panel='kite'|'filters'|'guide'|'data'|'search'|'scout'|'stock'|'profile'|''
type Field='sym'|'price'|'month'|'pe'|'upside'|'score'|'cap'|'roe'|'change'
const nav=['Screener','Watchlist','Compare','News'] as const
const fields:[Field,string,string][]=[['sym','Company','Company ticker'],['price','Price','Last close and daily change'],['month','1M trend','21-session price return'],['pe','P/E','Close divided by trailing earnings per share'],['upside','Est. upside','Model value relative to price. This is an illustrative gap, not a forecast.'],['score','Score','Weighted valuation, company quality and technical signals, out of 100.']]
export default function Page(){
 if(!coverage.size)return <main className="wrap"><section className="intro"><span className="brand"><Emblem/><span>Value<span>Scout</span></span></span></section>
  <section className="panel pane" style={{maxWidth:660,margin:'8vh auto'}}>
   <h1>Local research data</h1>
   <p>This checkout contains the app and the scoring model. To open the populated screener immediately, use the public app.</p>
   <p><a href="https://valuescout-in-adh47.chummycaramel8.chatgpt.site/">Open ValueScout</a></p>
   <hr/><h3>Run with your own data</h3>
   <p>Put your financial inputs, company list and 50 daily reports in <code>data/import/</code>. Run <code>npm run prepare-data</code>, then restart the local server.</p>
   <a href="https://github.com/adiiz-dev/valuescout/blob/main/data/README.md">Market data guide</a>
  </section><NewsFeed standalone/></main>
 return <Screener/>
}
function Screener(){
 const market=useMarket(),{all,saved}=market
 const [view,show]=useState<typeof nav[number]>('Screener'),[modal,set]=useState<Panel>(''),[mode,setMode]=useState<Mode>('Undervalued')
 const [filter,setFilter]=useState<Filters>(available),[order,sort]=useState<{field:Field,asc:boolean}>({field:'score',asc:false})
 const [newsFirst,newsOpen]=useState(false),[query,setQuery]=useState(''),[picked,pick]=useState(''),[details,detail]=useState(''),[basket,put]=useState<string[]>([])
 const [orders,updateOrders]=useState<OrderDraft[]>([])
 const [kite,showKite]=useState<{initial:KiteTab,sym:string}>({initial:'draft',sym:''})
 function openKite(symbol:string){
  showKite({initial:!symbol&&orders.length?'basket':'draft',sym:symbol});set('kite')
 }
 useEffect(()=>{
  function linked(){
   const h=window.location.hash
   if(h!=='#kite-setup'&&h!=='#kite-return')return
   showKite({initial:h==='#kite-setup'?'setup':'returned',sym:''});set('kite')
   history.replaceState(null,'',window.location.pathname)
  }
  linked()
  window.addEventListener('hashchange',linked)
  return ()=>window.removeEventListener('hashchange',linked)
 },[])
 const watch=view==='Watchlist',pair=view==='Compare',news=view==='News',wide=mode==='All stocks'||watch
 const savedSymbols=new Set(saved.list)
 const target=watch?market.securities.filter(a=>savedSymbols.has(a.sym)):wide?market.securities:all
 const visibleMode=watch?'All stocks':mode
 const rows=findSecurity(target,wide?query:'').filter(r=>scored(r)?ok(r,filter,visibleMode):eligibleListing(r,filter,visibleMode)).sort((a,b)=>{
  const f=order.field,dir=order.asc?1:-1
  if(f==='sym')return dir*a.sym.localeCompare(b.sym)
  const metric=(r:Security)=>{
   if(scored(r))return r.hold&&(f==='upside'||f==='score')?null:r[f]
   if(f==='price'||f==='change')return r[f]
   if(f==='month'&&r.signalDay===r.day)return r.month
   return null
  }
  const x=metric(a),y=metric(b)
  if(x==null||y==null){
   if(x!=null||y!=null)return x==null?1:-1
   if(scored(a)!==scored(b))return scored(a)?-1:1
   if((a.price==null)!==(b.price==null))return a.price==null?1:-1
   return a.sym.localeCompare(b.sym)
  }
  return dir*(x-y)
 })
 const windowed=useRows(rows,JSON.stringify([view,mode,filter,order,query]))
 const r=rows.find(a=>a.sym===picked)||rows[0]
 const active=market.securities.find(a=>a.sym===details)||r||all[0]
 function reset(){setQuery('');pick('')}
 function apply(f:Filters,m?:Mode){setFilter(f);if(m){setMode(m);show('Screener')}reset();set('')}
 function go(v:typeof nav[number]){show(v);set('');setFilter(available);sort({field:'score',asc:false});reset();window.scrollTo({top:0})}
 function open(stock:Security){newsOpen(false);detail(stock.sym);set('stock')}
 function stockNews(stock:Security){newsOpen(true);detail(stock.sym);set('stock')}
 function compare(stocks:Security[]){put([...new Set(stocks.map(s=>s.sym))]);go('Compare')}
 function selectStock(stock:Security){
  pick(stock.sym)
  if(window.matchMedia('(max-width: 1020px)').matches)open(stock)
 }
 function exportData(){
  download('ValueScout-'+market.day,[['NSE','Company','Sector','Close date','Close INR','Change %','Cap Cr','PE','PB','ROE %','Debt to equity','FCF yield %','Sales YoY %','Profit YoY %','Qtr profit YoY %','SMA20','SMA50','RSI14','1M %','Trend','Model value','Scenario gap %','Quality','Technical','Valuation','Score','Risk','Financials as of'],...rows.map(x=>scored(x)?[x.sym,x.name,x.sector,x.day,x.price,+x.change.toFixed(2),Math.round(x.cap),+x.pe.toFixed(2),+x.pb.toFixed(2),x.roe,x.bank?null:x.de,x.bank?null:+x.fcfYield.toFixed(2),x.sales,x.profit,x.qProfit,+x.ma20.toFixed(2),+x.ma50.toFixed(2),+x.rsi.toFixed(1),+x.month.toFixed(2),x.trend,x.hold?null:+x.value.toFixed(2),x.hold?null:+x.upside.toFixed(2),x.quality,x.technical,x.hold?null:x.valuation,x.hold?null:x.score,x.warnings.join(' ')+' '+x.check,x.asOf]:[x.sym,x.name,null,x.price==null?null:x.day,x.price,x.change,...Array(10).fill(null),...(x.day===x.signalDay?[x.ma20,x.ma50,x.rsi,x.month,x.trend]:[null,null,null,null,null]),null,null,null,null,null,null,'Financial inputs unavailable',null])])
  market.notify('Exported '+rows.length+' companies to CSV.')
 }
 useEffect(()=>{
  function keyboard(e:KeyboardEvent){
   if((e.target as Element)?.matches('input,select,textarea')||modal)return
   if((e.key.toLowerCase()==='k'&&(e.ctrlKey||e.metaKey))||e.key==='/'){e.preventDefault();set('search')}
  }
  window.addEventListener('keydown',keyboard)
  return ()=>window.removeEventListener('keydown',keyboard)
 },[modal])
 const count=filterCount(filter),stale=days(market.now,market.day)>4
 const titles:Record<Panel,string>={kite:'Kite by Zerodha',filters:'Filters & scoring',guide:'How it works',data:'Market data',search:'Search stocks',scout:'Ask Scout',stock:'Stock analysis',profile:'Research workspace','':''}
 const close=()=>set('')
 return <KiteContext.Provider value={openKite}>
 <header className="top"><div className="wrap bar">
 <button className="brand" aria-label="ValueScout home" onClick={()=>{go('Screener');setMode('Undervalued')}}><Emblem/><span>Value<span>Scout</span></span></button>
 <nav>{nav.map((name,i)=>{const Icon=[LayoutGrid,Star,Scale,Newspaper][i];return <button key={name} onClick={()=>go(name)} className={view===name?'selected':''}><Icon size={17} strokeWidth={1.9}/>{name}{i===1&&saved.list.length>0&&<sup>{saved.list.length}</sup>}</button>})}</nav>
 <div className="userbar"><button className="searchbar" aria-label="Search stocks" onClick={()=>set('search')}><Search size={18}/><span>Search stocks…</span><kbd>/</kbd></button>
 <KiteLauncher count={orders.length} open={()=>openKite('')}/>
 <button className="avatar" title="Your workspace" aria-label="Your workspace" onClick={()=>set('profile')}><CircleUserRound size={22} strokeWidth={1.8}/></button></div>
 </div></header>
 <main className="wrap">
 <section className="intro"><div><h1>{watch?'Watchlist':pair?'Compare stocks':news?'Market news':'Stock screener'}</h1>
 {news?<div className="dateline">Indian equities<span className="dot"/>Publisher links and company news</div>:<div className="dateline"><button onClick={()=>set('data')} title="View coverage and data sources"><span className="flag"><i/></span>NSE India<span className="dot"/> {watch?saved.list.length+' saved':market.directoryState.startsWith('Loading')?'Loading listings…':market.securities.length.toLocaleString('en-IN')+' listings'}<span className="dot"/><span className={stale?'stale':''}>{dateLabel(market.day)} close</span></button><button className="miniicon" disabled={market.busy} onClick={()=>market.refresh()} aria-label="Refresh prices" title="Refresh closing prices"><RefreshCw className={market.busy?'spin':''} size={14}/></button></div>}
 </div><div className="headBtns"><button className="guidebtn" onClick={()=>set('guide')}><BookOpen size={17}/>How it works</button><button className="primary ask" onClick={()=>set('scout')}><Stars size={18}/>Ask Scout</button></div></section>
 {!news&&stale&&<button className="warning stale-alert" onClick={()=>set('data')}><Info size={16}/> Prices are more than four days old. Check for a new close or import NSE data.</button>}
 {news?<NewsFeed standalone stocks={market.securities} watch={saved.list}/>:pair?<Compare market={market} syms={basket} set={put} open={open}/>:<>
 <section className="toolbar">
 {!watch?<div className="presets">{modes.map((key,i)=>{const Icon=[Gem,ShieldCheck,ChartNoAxesCombined,Layers3][i];return <button key={key} aria-pressed={mode===key} className={mode===key?'on':''} onClick={()=>{setMode(key);sort({field:'score',asc:false});reset()}}><Icon size={16} strokeWidth={1.85}/>{key}{key==='All stocks'&&!market.directoryState&&<span className="wideCount">{market.securities.length.toLocaleString('en-IN')}</span>}</button>})}</div>:<p className="watchlabel"><Star size={17}/>Your saved research</p>}
 <div className="tools"><Select value={filter.sector} set={v=>apply({...filter,sector:v})} items={sectors} placeholder="All sectors" label="Filter by sector"/>
 <button className={'plain '+(count?'highlight':'')} onClick={()=>set('filters')}><SlidersHorizontal size={16}/>Filters {count>0&&<b>{count}</b>}</button>
 <button className="plain download" title="Export CSV" aria-label="Export CSV" disabled={!rows.length} onClick={exportData}><Download size={17}/></button></div></section>
 {(count>0||!!filter.sector)&&<div className="activeFilters"><span>{rows.length} matching companies</span>{filter.sector&&<button onClick={()=>apply({...filter,sector:''})}>{filter.sector}<X size={13}/></button>}{count>0&&<button onClick={()=>set('filters')}>{count} custom {count===1?'filter':'filters'}</button>}<button onClick={()=>apply(available)}>Clear all</button></div>}
  {wide&&<div className="wideTools"><label className="searchinput"><Search size={17}/><input placeholder="Find a company or NSE ticker" value={query} aria-label="Filter listings" onChange={e=>{setQuery(e.target.value);pick('')}}/>{query&&<button onClick={()=>setQuery('')} aria-label="Clear search"><X size={15}/></button>}</label>
 <small role="status">{market.directoryState||rows.length.toLocaleString('en-IN')+(rows.length===1?' match · ':' matches · ')+rows.filter(scored).length+' with financials · Dashes mean data unavailable'}</small></div>}
 <section className={'workspace '+(!r?'noResults':'')}>
 <div className="panel stockPanel">
 {!r?<div className="empty">{watch&&!target.length?<><Star/><h2>Start your watchlist</h2><p>Save a company with the star beside its name to follow its fundamentals and trend.</p><button className="primary" onClick={()=>go('Screener')}>Explore stocks</button></>:<><Search/><h2>No matching companies</h2><p>Try a different screen or expand your filter range.</p><button className="plain" onClick={()=>apply(available,watch?undefined:'All stocks')}>Clear filters</button></>}</div>:
 <><div ref={windowed.ref} onScroll={windowed.onScroll} className={windowed.long?'longTable':'tableWrap'}><table className="stocktable" aria-rowcount={rows.length+1}>
 <thead><tr><th className="starcell"><span className="srOnly">Save</span></th>{fields.map(([key,label,tip])=><th key={key} className={'col-'+key} aria-sort={order.field!==key?'none':order.asc?'ascending':'descending'}><button title={tip} onClick={()=>{sort({field:key,asc:order.field===key?!order.asc:key==='sym'||key==='pe'});pick('')}}>{label}{key==='sym'&&<span className="counter">{rows.length}</span>}{key===order.field?(order.asc?<ArrowUp size={14}/>:<ArrowDown size={14}/>):key==='upside'?<Info size={13}/>:null}</button></th>)}</tr></thead>
 <tbody>{windowed.before>0&&<tr aria-hidden className="spacer"><td colSpan={7} style={{height:windowed.before}}/></tr>}
 {windowed.visible.map((s,i)=><tr key={s.sym} aria-rowindex={2+i+windowed.before/72} onClick={()=>selectStock(s)} className={s.sym===r.sym?'picked':''}>
 <td className="starcell"><StarButton sym={s.sym} saved={savedSymbols.has(s.sym)} on={()=>market.star(s.sym)}/></td>
 <td className="col-sym"><button className="symbol" title={s.name+' · '+(scored(s)?s.sector:'NSE '+s.series)} onClick={e=>{if(e.detail===0){e.stopPropagation();open(s)}}} onDoubleClick={()=>open(s)}><Mark s={s.sym}/><span><b>{s.sym}</b><small>{s.name===s.sym?'NSE listing':s.name}</small></span></button></td>
 <td className="col-price"><b>{s.price==null?'—':money(s.price)}</b>{s.price!=null&&s.day!==market.day?<small>{dateLabel(s.day,false)}</small>:s.change!=null&&<small className={tone(s.change)}>{signed(s.change,2)}</small>}</td>
 {scored(s)?<><td className="col-month" title={signed(s.month,2)+" over 21 sessions"}><Spark r={s}/></td><td className="col-pe">{s.pe.toFixed(1)}<span className="mult">×</span></td>
 <td className={'col-upside '+(s.hold?'':tone(s.upside))}>{s.hold?'—':signed(s.upside)}</td>
 <td className="col-score"><Score score={s.score} hold={s.hold}/></td></>:
 <><td className="col-month">{s.month==null||s.day!==s.signalDay?'—':<span className={tone(s.month)}>{signed(s.month)}</span>}</td>
 <td className="col-pe unavailable">—</td><td className="col-upside unavailable">—</td>
 <td className="col-score"><button className="icon" title="News and price details" aria-label={'News for '+s.sym} onClick={e=>{e.stopPropagation();open(s)}}><Newspaper size={17}/></button></td></>}
 </tr>)}
 {windowed.after>0&&<tr aria-hidden className="spacer"><td colSpan={7} style={{height:windowed.after}}/></tr>}</tbody></table></div>
 <div className="pages"><span>{rows.length.toLocaleString('en-IN')} {rows.length===1?'stock':'stocks'} · All matches shown</span><button className="backTop" onClick={()=>{windowed.ref.current?.scrollTo(0,0);window.scrollTo(0,0)}}>Back to top</button></div></>}
 </div>
 {r&&(scored(r)?<Mini market={market} r={r} open={open} news={stockNews} compare={compare}/>:<ListingReport r={r} market={market} open={open} compare={compare}/>)}
 </section></>}
 <footer><span>For research only. Estimated upside is a model scenario, not a forecast.</span><div><button onClick={()=>set('data')}>Data sources</button><button onClick={()=>set('guide')}>Methodology</button></div></footer>
 </main>
 {modal&&<Modal key={modal} title={titles[modal]} close={close} variant={'modal-'+modal}>
 {modal==='kite'?<KiteDialog market={market} orders={orders} update={updateOrders} {...kite}/>:modal==='filters'?<FilterPanel initial={filter} apply={apply} market={market}/>:modal==='guide'?<Guide market={market}/>:modal==='data'?<DataPanel market={market}/>:modal==='scout'?<Scout focus={r||all[0]} market={market} open={open} compare={compare} apply={apply}/>:modal==='search'?<Picker all={market.securities} choose={open}/>:modal==='stock'?scored(active)?<Full key={active.sym} newsFirst={newsFirst} market={market} r={active} open={s=>{open(s);document.querySelector('dialog')?.scrollTo(0,0)}} compare={compare}/>:<ListingReport full key={active.sym} r={active} market={market} open={open} compare={compare}/>:<div className="pane profile"><p>Your stock research</p><small>{saved.list.length} saved stocks · {market.sync}</small>{market.sync==='This browser'&&<p>Guest watchlists and imports stay in this browser. Other visitors cannot view them from their own devices.</p>}{market.sync==='Synced'&&<p>Watchlist and financial inputs sync to your account. Price file imports stay in this browser.</p>}<button className="plain" onClick={()=>go('Watchlist')}><Star size={17}/>Watchlist</button><button className="plain" onClick={()=>set('data')}><Database size={17}/>Market data & imports</button><button className="plain" onClick={()=>set('guide')}><BookOpen size={17}/>How it works</button></div>}
 </Modal>}
 {market.toast&&!modal&&<div className="toast" role="status">{market.toast}<button onClick={()=>market.notify('')} aria-label="Dismiss"><X size={15}/></button></div>}
 </KiteContext.Provider>
}
