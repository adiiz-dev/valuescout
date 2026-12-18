'use client'
import {useId,useState} from 'react'
import type {Result,Bar} from '@/lib/market'
import {ChartCandlestick,ChartNoAxesCombined} from 'lucide-react'
import {pct} from '@/lib/market'

export const money=(n:number,precision=2)=>'₹'+n.toLocaleString('en-IN',{minimumFractionDigits:precision,maximumFractionDigits:precision})
export const signed=(n:number,p=1)=>(n>0?'+':'')+n.toFixed(p)+'%'
export const dateLabel=(s:string,year=true)=>new Date(s+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:year?'numeric':undefined,timeZone:'UTC'})
export const tone=(n:number)=>n<0?'neg':n>0?'pos':''
export function Emblem(){return <svg viewBox="0 0 42 42" width="38" height="38" aria-hidden>
 <path fill="#46e0b1" d="M1 9h9.1l10.7 18.3L32.3 6.8h8.5l-16.3 29H17z"/>
 <path fill="#8efbce" d="M14.1 8.9h8.3l2.1 3.7-4.2 7.1z"/></svg>}
export function Stars({size=20}:{size?:number}){return <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden><path d="M10 3.5c1.26 5.81 2.7 7.39 8.6 8.92a.63.63 0 0 1 0 1.17c-5.9 1.51-7.34 3.11-8.6 8.91a.6.6 0 0 1-1.18 0c-1.31-5.8-2.55-7.4-8.29-8.91a.63.63 0 0 1 0-1.17c5.74-1.53 6.98-3.11 8.29-8.92a.6.6 0 0 1 1.18 0ZM19 0l1.23 3.64L24 5l-3.77 1.28L19 10l-1.4-3.72L14 5l3.6-1.36Z"/></svg>}
export function Mark({s,size=36}:{s:string,size?:number}){
 const styles:Record<string,[string,string,string]>={INFY:['#0878b8','#fff','Infosys'],TCS:['#fff','#c02d90','tcs'],ONGC:['#9e222b','#fff','ONGC'],ROUTE:['#fa761f','#fff','R'],EMAMILTD:['#0a61ad','#fff','emami'],ATUL:['#0b78b1','#fff','Atul'],RSYSTEMS:['#003e73','#fff','RS'],SONATSOFTW:['#4257ae','#fff','S'],BSOFT:['#fff','#b32b50','birla'],WIPRO:['#fff','#362372','wipro'],VRLLOG:['#ffde39','#a8810c','VRL'],HDFCBANK:['#11448d','#fff','HDFC'],SBIN:['#fff','#0888d2','SBI'],HCLTECH:['#0875c8','#fff','HCL'],ICICIBANK:['#bd4719','#fff','i'],ITC:['#143572','#fff','ITC'],BEL:['#fff','#25509a','BEL'],LT:['#ffd636','#1f3954','L&T'],TANLA:['#fbfbff','#75308c','tanla'],OIL:['#fff','#e42a39','OIL'],RELIANCE:['#faf8f6','#ab8024','R']}
 const custom=['HEROMOTOCO','LUPIN','MASTEK','IOC','VEDL','COALINDIA','NATIONALUM','BANKINDIA']
 const palette=['#294866','#624265','#604737','#3b4680','#71434a','#295663','#28624f','#513f74']
 const [bg,fg,label]=styles[s]||[custom.includes(s)?'#f6f8fa':palette[(s.charCodeAt(0)+s.charCodeAt(s.length-1))%palette.length],'#f7f9fa',s.slice(0,2)]
 const gid='log'+useId().replace(/[^a-zA-Z0-9]/g,'')
 return <svg className="mark" style={{width:size,height:size,background:bg}} viewBox="0 0 40 40" aria-hidden>
  {s==='HEROMOTOCO'?<g><path d="M9 9l10 6v12L9 33Z" fill="#181a1c"/><path d="M9 8l10-6v12L9 8Zm12 7 10-6v24l-10-6Z" fill="#ed242d"/><path d="M10 33l10-5 10 5-10 5Z" fill="#d9232d"/></g>:
  s==='LUPIN'?<g fill="#099148">{Array.from({length:10},(_,i)=><ellipse key={i} cx={20} cy={11.1} rx="2.65" ry="6.8" transform={'rotate('+36*i+' 20 20)'}/>)}<circle cx="20" cy="20" r="4.5" fill="#fff"/><circle cx="20" cy="20" r="2.8"/></g>:
  s==='MASTEK'?<g><path fill="#144698" d="M5 30V9h5l10 11L30 9h5v21h-6V18l-9 10-9-10v12z"/><path fill="#02a9c1" d="m10 9 10 11-4 4L5 11V9Z"/></g>:
  s==='IOC'?<g><circle cx={20} cy={20} r={17.3} fill="#ff7825" stroke="#28356a" strokeWidth="1.6"/><path fill="#19265c" d="M3 15h34v10H3z"/><text x="20" y="22.4" fontSize="7.2" textAnchor="middle" fontWeight="700" fill="white">IndianOil</text></g>:
  s==='VEDL'?<g><path d="M5 10h8l9 17-4 6Z" fill="#135f9e"/><path d="M17 10h17l-12 22-4-7 5-9h-3z" fill="#16965b"/></g>:
  s==='COALINDIA'?<g fill="#252932"><circle cx="20" cy="20" r="14" fill="none" stroke="#d84133" strokeWidth="3"/><path d="m8 18 5-6 10 2 9 9-9 5-11-3z"/><path d="m17 13 3 6 10 2" stroke="#fafafa" fill="none" strokeWidth="1.3"/></g>:
  s==='NATIONALUM'?<g fill="#154486"><path d="M5 28 19 6l15 22H21l-4-6-4 6Zm12-9h9l-5-7Z" fillRule="evenodd"/><text x="20" y="34" fontSize="6.5" textAnchor="middle" fontWeight="800">NALCO</text></g>:
  s==='BANKINDIA'?<path d="m20 3 4 12h13l-10 8 4 12-11-7-11 7 4-12-10-8h13Z" fill="#fa832b" stroke="#3270ac" strokeWidth="1.5"/>:
  <><defs><linearGradient id={gid}><stop stopColor="#f7911e"/><stop offset="1" stopColor="#ae239e"/></linearGradient></defs>
  {s==='WIPRO'&&<circle cx="20" cy="20" r="16.5" fill="none" stroke="#958bc8" strokeWidth="3" strokeDasharray="1.4 2.7"/>}
  <text x="20" y="20.8" dominantBaseline="central" textAnchor="middle" style={{fontFamily:s==='INFY'?'Georgia':'Arial',fontSize:label.length>=5?9:label.length===4?10:label.length===3?14:label.length===2?16:22,letterSpacing:-0.55,fontWeight:s==='INFY'?500:750,fontStyle:s==='INFY'?'italic':'normal'}} fill={s==='TCS'?'url(#'+gid+')':fg}>{label}</text></>}
 </svg>
}
export function Spark({r}:{r:Result}){
 const uid=useId().replace(/[^a-zA-Z0-9]/g,'')
 const xs=r.history.slice(-22).map(b=>b[4]),hi=Math.max(...xs),lo=Math.min(...xs)
 const d=xs.map((n,i)=>(i===0?'M':'L')+(2+i*94/(xs.length-1)).toFixed(2)+' '+(30-26*(n-lo)/(hi-lo||1)).toFixed(2)).join('')
 const color=r.month<0?'#f47a86':'#44dcb0'
 return <svg viewBox="0 0 98 36" preserveAspectRatio="none" className="spark" role="img" aria-label={'1 month '+signed(r.month)}><defs><linearGradient id={uid} x1="0" x2="0" y1="0" y2="1"><stop stopColor={color} stopOpacity=".23"/><stop offset="1" stopColor={color} stopOpacity="0"/></linearGradient></defs><path d={d+'L96 36H2Z'} fill={'url(#'+uid+')'}/><path d={d} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/></svg>
}
export function Score({score,hold=false}:{score:number,hold?:boolean}){
 const c=hold?'#8b98a9':score>=80?'#48e4b8':score>=65?'#6cdbc0':score>=50?'#efba67':'#e68284'
 return <span className="score" aria-label={hold?'On hold':'Score '+score+' out of 100'}><svg viewBox="0 0 38 38" fill="none"><circle cx="19" cy="19" r="16.3" stroke="#303943" strokeWidth="3"/><circle cx="19" cy="19" r="16.3" pathLength="100" stroke={c} strokeWidth="3" strokeLinecap="round" strokeDasharray={score+' 100'} transform="rotate(-90 19 19)"/></svg><b>{hold?'–':score}</b></span>
}
const periods=[['1W',6],['1M',22],['2M',50]] as const
export function Chart({r,large=false}:{r:Result,large?:boolean}){
 const [n,setN]=useState<number>(50),[candles,setCandles]=useState(false),[hover,setHover]=useState<number|null>(null)
 const uid='price'+useId().replace(/[^a-zA-Z0-9]/g,'')
 const bars=r.history.slice(-n),vmax=Math.max(...bars.map(b=>b[5]))
 const lo=Math.min(...bars.map(b=>b[candles?3:4])),hi=Math.max(...bars.map(b=>b[candles?2:4]))
 const dx=hi-lo||hi*0.005, high=hi+dx*.075,low=lo-dx*.1
 const y=(v:number)=>9+141*(high-v)/(high-low),x=(i:number)=>8+i*384/(bars.length-1)
 const d=bars.map((b,i)=>(i?'L':'M')+x(i).toFixed(2)+' '+y(b[4]).toFixed(2)).join('')
 const growth=pct(r.price,bars[0][4]),color=growth<0?'#ff7f92':'#48e5b2'
 const pick=hover!==null?bars[hover]:undefined
 const cy=(b:Bar)=>b[4]>=b[1]?'#40d6a5':'#ff7789'
 const width=boundWidth(bars.length)
 function boundWidth(len:number){return Math.min(19,385/len*.62)}
 return <div className={'chart '+(large?'bigchart':'')}>
 <div className="timebar"><div className="seg">{periods.map(([period,v])=><button key={v} className={v===n?'on':''} onClick={()=>{setN(v);setHover(null)}}>{period}</button>)}</div><span className={'periodreturn '+tone(growth)}>{signed(growth,2)}</span><div className="chart-toggle">{[false,true].map(v=><button key={String(v)} title={v?'Candlesticks':'Line chart'} aria-label={v?'Candlesticks':'Line chart'} className={v===candles?'on':''} onClick={()=>setCandles(v)}>{v?<ChartCandlestick size={17}/>:<ChartNoAxesCombined size={17}/>}</button>)}</div></div>
 <div className="chartarea">
 <div className="plot" tabIndex={0} role="img" aria-label={r.sym+' '+bars.length+' daily prices. Use left and right keys to inspect.'} onPointerMove={e=>{const b=e.currentTarget.getBoundingClientRect();setHover(Math.max(0,Math.min(bars.length-1,Math.round(((e.clientX-b.left)*400/b.width-8)*(bars.length-1)/384))))}} onPointerLeave={()=>setHover(null)} onBlur={()=>setHover(null)} onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setHover(Math.min(bars.length-1,Math.max(0,(hover??bars.length-1)+(e.key==='ArrowLeft'?-1:1))))}}}>
 <svg viewBox="0 0 400 195" width="100%" height="100%" preserveAspectRatio="none">
 <defs><linearGradient id={uid} x1="0" x2="0" y1="0" y2="1"><stop stopColor={color} stopOpacity=".31"/><stop offset="1" stopColor={color} stopOpacity=".008"/></linearGradient></defs>
 {[0,1,2,3].map(i=><path key={i} d={'M0 '+(9+47*i)+'H400'} stroke="#303b44" strokeDasharray="3 4" strokeWidth=".9"/>)}
 {bars.map((b,i)=><rect key={i} x={x(i)-width/2} y={191-32*b[5]/vmax} width={width} height={32*b[5]/vmax} fill={cy(b)} opacity=".4" rx=".9"/>)}
 {candles?bars.map((b,i)=><g key={i} fill={cy(b)} stroke={cy(b)}><line x1={x(i)} x2={x(i)} y1={y(b[2])} y2={y(b[3])}/><rect x={x(i)-width/2} width={width} y={Math.min(y(b[1]),y(b[4]))} height={Math.max(Math.abs(y(b[1])-y(b[4])),.65)}/></g>):<>
 <path d={d+'V156H8Z'} fill={'url(#'+uid+')'}/><path d={d} stroke={color} strokeWidth="2.25" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" fill="none"/>
 <circle cx={392} cy={y(r.price)} r="8" fill={color} opacity=".19"/><circle cx={392} cy={y(r.price)} r="4.1" fill={color}/></>}
 {pick&&hover!=null&&<><line x1={x(hover)} x2={x(hover)} y1={0} y2={194} stroke="#91a6b4" strokeDasharray="3 3"/><circle cx={x(hover)} cy={y(pick[4])} r="5" fill="#f4fbfa" stroke={color} strokeWidth={2}/></>}
 </svg>
 {pick&&hover!=null&&<div className={'crosshair '+(hover>bars.length*.5?'left':'')}><b>{dateLabel(pick[0])} · {money(pick[4])}</b>{candles&&<span>O {pick[1]} · H {pick[2]} · L {pick[3]}</span>}<span>Volume {pick[5].toLocaleString('en-IN')}</span></div>}
 </div>
 <div className="axis">{[0,1,2,3].map(i=><span key={i} style={{top:((9+i*47)/195)*100+'%'}}>{(high-i*(high-low)/3).toLocaleString('en-IN',{maximumFractionDigits:dx<15?1:0})}</span>)}</div>
 </div>
 <div className="xlabels">{[0,1,2,3].map(i=><span key={i}>{dateLabel(bars[Math.round((bars.length-1)*i/3)][0],false)}</span>)}</div>
 </div>
}
