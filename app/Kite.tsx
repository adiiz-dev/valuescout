'use client'
import {createContext,useContext,useEffect,useMemo,useRef,useState} from 'react'
import {ArrowUpRight,ArrowRightLeft,Check,Copy,ExternalLink,KeyRound,Pencil,Plus,ShieldCheck,Trash2,X} from 'lucide-react'
import {checkDraft,kiteReturnPath,kiteURL,maxLegs,orderFields,publicKey,type OrderDraft} from '@/lib/kite'
import type {Security} from '@/lib/listings'
import type {Market} from './useMarket'
import {Picker} from './panels'
import {Mark,dateLabel,money} from './visuals'

export type KiteTab='draft'|'basket'|'setup'|'returned'
export const KiteContext=createContext<(sym:string)=>void>(()=>{})
export function KiteButton({sym}:{sym:string}){
 const open=useContext(KiteContext)
 return <button className="kiteStock" type="button" onClick={()=>open(sym)} aria-label={'Draft a Kite order for '+sym}><ArrowUpRight size={15}/>Kite</button>
}
const storeKey='valuescout.publisher.public.v1'
const developerURL='https://developers.kite.trade/'
const brokerURL='https://kite.zerodha.com/'
function CopyField({value,label}:{value:string,label:string}){
 const [copied,notice]=useState('')
 return <div className="kiteCopy"><input aria-label={label} readOnly value={value} onFocus={e=>e.currentTarget.select()}/>
 <button type="button" className="plain" aria-label={'Copy '+label} onClick={async e=>{
  const input=e.currentTarget.previousElementSibling as HTMLInputElement
  try{await navigator.clipboard.writeText(value);notice('Copied')}
  catch{input.focus();input.select();notice('Selected')}
  setTimeout(()=>notice(''),2000)
 }}>{copied?<Check size={16}/>:<Copy size={16}/>}{copied||'Copy'}</button></div>
}
function Setup({own,site,save,back}:{own:string,site:string,save:(v:string)=>void,back:()=>void}){
 const [value,edit]=useState(''),[error,show]=useState('')
 const active=own||site
 function apply(){
  const next=publicKey(value)
  if(!next){show('Use only the short public API key from a Publisher app. Never paste an API secret.');return}
  save(next);edit('');show('')
 }
 return <div className="kiteSetup">
 {active&&<div className="kiteCard"><div className="kiteLine"><b><Check size={17}/>{own?'Tab key saved':'Site key available'} · ••••{active.slice(-4)}</b>
 {own&&<button className="kiteLink" onClick={()=>{save('');edit('');show('')}}>Remove key</button>}</div>
 <p>Kite checks the app key when you open the order review. Saving a key does not sign you in.</p>
 <button className="plain" onClick={back}>Continue to orders <ArrowUpRight size={16}/></button></div>}
 <div className="kiteLine"><h3>Set up Kite Publisher</h3><a href="https://kite.trade/publisher/" target="_blank" rel="noopener noreferrer">Free plan <ExternalLink size={13}/></a></div>
 <ol className="kiteSteps">
 <li><b>Open the developer console</b><p>Sign up or log in with your Kite Connect developer account. Use <strong>Create +</strong> and choose <strong>Publisher</strong>.</p>
 <a className="plain" href={developerURL} target="_blank" rel="noopener noreferrer">Open Kite Developers <ExternalLink size={15}/></a></li>
 <li><b>Register the app</b><p>Use ValueScout as the app name. If asked for a website or redirect URL, use the matching field below.</p>
 <label>Website</label><CopyField value={window.location.origin+'/'} label="website URL"/>
 <label>Redirect URL</label><CopyField value={window.location.origin+kiteReturnPath} label="redirect URL"/></li>
 <li><b>Use the public API key</b><p>After creating the app, copy only its API key. Never enter a secret, password, PIN, OTP or token here.</p>
 <label htmlFor="publisherKey">Public Publisher API key</label>
 <div className="kiteCopy"><input id="publisherKey" type="text" value={value} onChange={e=>{edit(e.target.value);show('')}} autoComplete="off" spellCheck={false} autoCapitalize="none" placeholder="Public app key"/>
 <button className="primary" disabled={!value.trim()} onClick={apply}>Save key</button></div>
 {error&&<p role="alert">{error}</p>}
 <p>Your key is used in this tab only. Other visitors won’t receive it. A site operator can configure a shared public key separately.</p></li>
 </ol>
 </div>
}
type Props={market:Market,initial:KiteTab,sym:string,orders:OrderDraft[],update:(orders:OrderDraft[])=>void}
export function KiteDialog({market,initial,sym,orders,update}:Props){
 const [tab,setTab]=useState<KiteTab>(initial)
 const original=orders.find(d=>d.symbol===sym)
 const [selected,select]=useState(sym),[side,direction]=useState<string>(original?.side||''),[qty,quantity]=useState(original?String(original.shares):''),[limit,price]=useState(original?(original.paise/100).toFixed(2):'')
 const [own,setOwn]=useState(''),[site,setSite]=useState(''),[storageWarn,warn]=useState(false)
 const [confirm,acknowledge]=useState(false),sent=useRef(false)
 const [handedOff,handoff]=useState(false),[saved,showSaved]=useState(false)
 const box=useRef<HTMLDivElement>(null)
 const directory=useMemo(()=>new Map(market.listings.map(row=>[row.sym,row.series])),[market.listings])
 const security=market.securities.find(r=>r.sym===selected)
 const key=own||site,series=directory.get(selected)
 const existing=orders.find(d=>d.symbol===selected)
 const result=checkDraft(selected,series,side,qty,limit)
 const fields=orderFields(key,orders,directory)
 const amount=(s:string)=>orders.reduce((sum,d)=>sum+(d.side===s?d.paise*d.shares:0),0)/100
 useEffect(()=>{
  try{setOwn(publicKey(sessionStorage.getItem(storeKey)))}catch{warn(true)}
  const c=new AbortController()
  fetch('/api/kite/config',{cache:'no-store',signal:c.signal}).then(r=>r.ok?r.json() as Promise<{publisherKey?:unknown}>:{publisherKey:''}).then(o=>setSite(publicKey(o.publisherKey))).catch(()=>{})
  return ()=>c.abort()
 },[])
 function change(t:KiteTab){
  setTab(t);acknowledge(false)
  box.current?.closest('dialog')?.scrollTo(0,0)
 }
 function save(value:string){
  try{if(value)sessionStorage.setItem(storeKey,value);else sessionStorage.removeItem(storeKey)}catch{warn(true)}
  setOwn(value);acknowledge(false)
  showSaved(!!value)
  if(value)change(orders.length?'basket':'draft')
 }
 function edit(symbol:string){
  const d=orders.find(o=>o.symbol===symbol)
  select(symbol);direction(d?.side||'');quantity(d?String(d.shares):'');price(d?(d.paise/100).toFixed(2):'')
  change('draft')
 }
 function add(){
  const draft=result.draft
  if(!draft||(!existing&&orders.length>=maxLegs))return
  update(existing?orders.map(d=>d.symbol===draft.symbol?draft:d):[...orders,draft])
  select('');direction('');quantity('');price('');change('basket')
 }
 function remove(d:OrderDraft){
  update(orders.filter(o=>o.symbol!==d.symbol));acknowledge(false)
  if(selected===d.symbol)select('')
 }
 const tabs:[KiteTab,string][]=[['draft','New order'],['basket','Basket ('+orders.length+')'],['setup','Setup']]
 if(tab==='returned'||handedOff)return <div className="kitePane">
 <div className="kiteCard"><h3>Check your orders in Kite</h3>
 <p>{handedOff?'We requested a review in a new tab. If it didn’t open, check your browser’s pop-up settings. ':''}ValueScout cannot verify fills or cancellations. Check the order book before preparing another order.</p>
 <a className="plain" href={brokerURL} target="_blank" rel="noopener noreferrer">Open Kite <ExternalLink size={15}/></a></div></div>
 return <div className="kitePane" ref={box}>
 <div className="kiteTabs">{tabs.map(([t,label])=><button key={t} aria-pressed={t===tab} onClick={()=>change(t)}>{t==='setup'&&<KeyRound size={14}/>}{label}</button>)}</div>
 {saved&&tab!=='setup'&&<div className="kiteSaved" role="status"><Check size={17}/>Public key saved for this tab. Kite verifies it at review.</div>}
 {storageWarn&&<p role="status">Browser storage is unavailable. The key lasts until this dialog closes.</p>}
 {tab==='setup'?<Setup own={own} site={site} save={save} back={()=>change(orders.length?'basket':'draft')}/>:tab==='draft'?<>
 {!security?<><h3>Choose an NSE stock</h3>
 <Picker all={market.securities} choose={(s:Security)=>edit(s.sym)} placeholder="Search by company or ticker" compact/>
 <p>Prepare buy or sell limits for NSE delivery. Drafts stay in this page until you refresh or send them to Kite.</p></>:
 <>
 <div className="kiteCard">
 <div className="kiteLine"><Mark s={security.sym}/><div className="grow"><b>{security.sym} · NSE {series}</b><small>{security.name}</small></div>
 <button className="icon" aria-label="Change stock" onClick={()=>edit('')}><X size={18}/></button></div>
 <div className="kiteLine kiteClose"><small>{security.price!=null?dateLabel(security.day)+' close':'Close unavailable'} · Delayed</small><b>{security.price!=null?money(security.price):'—'}</b></div>
 </div>
 {series!=='EQ'?<p role="alert">{market.directoryState.startsWith('Loading')?'Checking the NSE series…':'Only verified NSE EQ listings are supported. Check the series directly in Kite.'}</p>:<>
 <div className="kiteLine"><h3>{existing?'Edit draft':'Delivery order'}</h3><small>CNC · LIMIT · DAY</small></div>
 <div className="kiteSides">{['BUY','SELL'].map(s=><button type="button" key={s} aria-pressed={side===s} onClick={()=>direction(s)}>{s==='BUY'?'Buy':'Sell'}</button>)}</div>
 <div className="kiteInputs">
 <label>Shares<input inputMode="numeric" value={qty} onChange={e=>quantity(e.target.value.trim())} placeholder="Quantity" autoComplete="off"/></label>
 <label>Limit price (₹)<input inputMode="decimal" value={limit} onChange={e=>price(e.target.value.trim())} placeholder="Price per share" autoComplete="off"/></label>
 </div>
 {side&&qty&&limit&&result.error&&<p role="alert">{result.error}</p>}
 <div className="kiteLine kiteValue"><span>Value at limit</span><strong>{result.draft?money(result.draft.paise*result.draft.shares/100):'—'}</strong></div>
 <p>{side==='SELL'?'Check that you hold enough shares for delivery. ':''}Check the current quote and tick size in Kite. The amount excludes fees and taxes. A limit order may remain unfilled.</p>
 {orders.length>=maxLegs&&!existing?<p role="alert">This basket is full. Review or remove a draft first.</p>:
 <button className="primary kiteWide" disabled={!result.draft} onClick={add}>{existing?<Check size={17}/>:<Plus size={17}/>}{existing?'Update draft':'Add to basket'}</button>}
 </>}
 </>}
 {!key&&<button className="kiteLink setupLink" onClick={()=>change('setup')}><KeyRound size={15}/>Set up a free Publisher key <ArrowUpRight size={14}/></button>}
 </>:<>
 <div className="kiteLine"><h3>Order drafts</h3><button className="kiteLink" disabled={orders.length>=maxLegs} onClick={()=>edit('')}><Plus size={16}/>Add stock</button></div>
 {!orders.length?<p>Your basket is empty. Add a delivery order to check the shares, price and total here.</p>:<>
 <div className="kiteOrders">{orders.map(d=><div className="kiteLine" key={d.symbol}>
 <div className="grow"><b><em className={'kite'+d.side}>{d.side}</em> {d.symbol}</b><small>{d.shares} × {money(d.paise/100)} · NSE</small></div>
 <b>{money(d.shares*d.paise/100)}</b>
 <button className="icon" aria-label={'Edit '+d.symbol} onClick={()=>edit(d.symbol)}><Pencil size={16}/></button>
 <button className="icon" aria-label={'Remove '+d.symbol} onClick={()=>remove(d)}><Trash2 size={16}/></button>
 </div>)}</div>
 <div className="kiteTotals"><div><small>Buy value</small><b>{money(amount('BUY'))}</b></div><div><small>Sell value</small><b>{money(amount('SELL'))}</b></div></div>
 <p>Delivery (CNC) · Day limits · Values exclude charges. Check quantities, prices, funds and holdings in Kite before confirming.</p>
 {!key?<button className="primary kiteWide" onClick={()=>change('setup')}><KeyRound size={16}/>Set up free Kite Publisher</button>:!fields?<p role="alert">Check the NSE listing series for each draft. Review opens only for verified EQ stocks.</p>:
 <form action={kiteURL} method="post" target="_blank" rel="noopener noreferrer" onSubmit={e=>{
  if(!confirm||sent.current){e.preventDefault();return}
  sent.current=true
  // Leave the form mounted until the browser has started the cross-origin POST.
  setTimeout(()=>{handoff(true);update([]);acknowledge(false)},0)
 }}>
 <input type="hidden" name="api_key" value={fields.api_key}/><input type="hidden" name="data" value={fields.data}/>
 <label className="kiteConfirm"><input type="checkbox" checked={confirm} onChange={e=>acknowledge(e.target.checked)}/>I’ve checked these drafts and want to send them to Zerodha for review.</label>
 <button className="primary kiteWide" disabled={!confirm} type="submit">Review in Kite <ExternalLink size={16}/></button>
 </form>}
 </>}
 </>}
 {tab!=='setup'&&<div className="kiteHint"><ShieldCheck size={17}/><span>Only Kite handles sign-in and final order approval. ValueScout cannot see your account or track fills.</span></div>}
 </div>
}
export function KiteLauncher({count,open}:{count:number,open:()=>void}){
 return <button className="plain kiteMain" onClick={open} aria-label="Kite orders and setup"><ArrowRightLeft size={16}/>Kite{count>0&&<strong>{count}</strong>}</button>
}
