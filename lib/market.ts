export type Bar=[string,number,number,number,number,number] // day, open, high, low, close, volume
export type Stock={
 sym:string,name:string,sector:string,cap:number,eps:number,book:number,roe:number,roa:number,de:number,
 fcf:number,div:number,roic:number|null,margin:number,interest:number|null,asOf:string,sales:number,profit:number,
 qProfit:number|null,standalone:boolean,history:Bar[]
}
export type Override=Pick<Stock,'eps'|'book'|'roe'|'roa'|'de'|'fcf'|'div'|'profit'|'sales'|'qProfit'|'asOf'>
export type Snapshot={day:string,source:string,quotes:Record<string,Bar>}
export type Weights=[number,number,number]
export const weights:Weights=[45,35,20]
export const baseDate='2026-12-18'
export const bound=(x:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,x))
const scale=(x:number,lo:number,hi:number)=>bound((x-lo)/(hi-lo),0,1)
const avg=(a:number[])=>a.reduce((s,n)=>s+n,0)/a.length
const median=(a:number[])=>{const sorted=[...a].sort((x,y)=>x-y),n=sorted.length;return (sorted[Math.floor((n-1)/2)]+sorted[Math.floor(n/2)])/2}
export const pct=(a:number,b:number)=>100*(a/b-1)
export const days=(a:string,b:string)=>(Date.parse(a)-Date.parse(b))/86400000
export const todayIST=()=>new Date(Date.now()+19800000).toISOString().slice(0,10)
export function rsi14(a:number[]){
 const d=a.slice(1).map((v,i)=>v-a[i])
 let up=avg(d.slice(0,14).map(v=>Math.max(v,0))),down=avg(d.slice(0,14).map(v=>Math.max(-v,0)))
 for (const v of d.slice(14)){up=(up*13+Math.max(0,v))/14;down=(down*13+Math.max(0,-v))/14}
 return up+down===0?50:100*up/(up+down)
}
export function measure(stocks: Stock[],extra:Snapshot[]=[],custom:Record<string,Override>={},w:Weights=weights){
 const tape=[...extra].sort((a,b)=>a.day.localeCompare(b.day))
 const newest=tape.at(-1)?.day||baseDate
 const inputs=stocks.map(stock=>{
  const s={...stock,...custom[stock.sym]}
  const bank=s.sector.includes('banks')
  const history=[...stock.history,...tape.flatMap(d=>d.day>baseDate&&d.quotes[s.sym]?[d.quotes[s.sym]]:[])].slice(-100)
  const close=history.map(v=>v[4]),price=close.at(-1)!,day=history.at(-1)![0]
  const cap=stock.cap*price/stock.history.at(-1)![4],pe=price/s.eps,pb=price/s.book
  const ma20=avg(close.slice(-20)),ma50=avg(close.slice(-50)),rsi=rsi14(close),change=pct(price,close.at(-2)!),month=pct(price,close.at(-22)!)
  const vol=history.at(-1)![5],volRatio=vol/Math.max(avg(history.slice(-21,-1).map(b=>b[5])),1)
  const turnover=avg(history.slice(-20).map(b=>b[4]*b[5]))/1e7
  const thin=turnover<2, fcfYield=100*s.fcf/price,yieldPct=100*s.div/price
  const broken=history.some((b,i)=>i>0&&b[0]>s.asOf&&Math.abs(pct(b[4],close[i-1]))>25)
  const incomplete=day!==newest||history.slice(-50).some((b,i,a)=>i>0&&days(b[0],a[i-1][0])>6)
  const expired=days(day,s.asOf)>120
  const hold=broken||incomplete||expired
  const growth=0.5*scale(s.sales,-5,20)+0.5*scale(s.profit,-10,25)
  const quality=Math.round(bank?
    40*scale(s.roe,4,19)+35*scale(s.roa,0.3,2.1)+25*growth:
    30*scale(s.roe,4,25)+20*scale(s.de,1.6,0)+25*scale(s.fcf/s.eps,0,1)+25*growth)
  const trend=price>=ma20&&ma20>=ma50?'Bullish':price<ma20&&ma20<ma50?'Bearish':'Mixed'
  const technical=Math.round(25*scale(pct(price,ma20),-5,4)+20*scale(pct(ma20,ma50),-5,4)+
    20*scale(month,-8,10)+25*scale(rsi,30,55)*scale(rsi,85,68)+10*scale(volRatio,0.4,1.6)*(change>0?1:0))
  const multiple=bank?pb:pe
  return {...s,custom:!!custom[s.sym],price,day,bank,history,cap,pe,pb,ma20,ma50,rsi,month,change,vol,volRatio,turnover,fcfYield,yieldPct,quality,technical,trend,multiple,thin,broken,expired,incomplete,hold}
 })
 return inputs.map(s=>{
  const peers=inputs.filter(p=>p.sym!==s.sym&&p.sector===s.sector&&!p.hold&&p.multiple>0)
  const peer=peers.length?median(peers.map(p=>p.multiple)):s.multiple
  const relative=100*(1-s.multiple/peer)
  const capMultiple=s.bank?bound(0.45+0.095*s.roe,0.65,3):
    bound(12+0.5*bound(s.roe,0,32)+0.24*bound(s.sales,-10,20),10,32)
  const adjustment=bound(0.8+0.003*s.quality,0.8,1.08)
  // Temper re-rating assumptions by blending today's multiple and the capped peer multiple.
  // Discount recent surges where trailing profit may not represent sustainable earnings.
  const windfall=s.bank?1:1-0.28*scale(s.profit,40,120)
  const sectorFactor=['Oil & gas','Metals & mining'].includes(s.sector)?0.9:1
  const modelMultiple=Math.sqrt(s.multiple*Math.min(peer,capMultiple))*adjustment*windfall*sectorFactor
  const basis=s.bank?s.book:s.eps
  const value=basis*modelMultiple,upside=pct(value,s.price)
  const valuation=Math.round(70*scale(upside,-16,31)+30*scale(relative,-10,45))
  const warnings:string[]=[]
  if (s.broken)warnings.push('Large price gap. Check for a split or bonus before using per-share numbers.')
  if (s.incomplete)warnings.push('Missing recent close or a gap in price history. Refresh or import the missing sessions.')
  if (s.expired)warnings.push('Financial inputs are more than 120 days behind the price. Update the fundamentals.')
  if(peers.length<3)warnings.push('Fewer than three usable peers. No reliable sector comparison.')
  if(s.thin)warnings.push('Average turnover is below ₹2 crore a day. Exiting a position may be harder.')
  if(!s.bank&&s.fcf<=0)warnings.push('Free cash flow is non-positive. Check capital spending and collections.')
  if(!s.bank&&s.de>1)warnings.push('Debt exceeds equity. Review interest costs and repayment schedules.')
  if(s.bank&&s.roa<1)warnings.push('Return on assets is under 1%. Check credit costs and bad loans.')
  if(s.qProfit!=null&&s.qProfit<-10)warnings.push('Latest quarterly profit fell '+Math.abs(s.qProfit).toFixed(1)+'% year on year. Check why before relying on trailing earnings.')
  if(s.profit<-5)warnings.push('Trailing profit fell '+Math.abs(s.profit).toFixed(1)+'% year on year. Check whether margins can recover.')
  if(s.profit>70)warnings.push('Profit growth exceeds 70%. Check for a low base or one-off gains.')
  if(s.sales<0)warnings.push('Trailing revenue contracted. A cheap multiple can reflect lower demand.')
  if(s.rsi>70)warnings.push('RSI is above 70. Recent strength could reverse.')
  if(s.price<s.ma50)warnings.push('The close is below its 50-session average. The longer trend is weak.')
  if(s.rsi<30)warnings.push('RSI is below 30. Selling pressure can persist.')
  if(upside>40)warnings.push('A large model gap can signal structural risk. Stress-test the earnings and peer multiple.')
  if(!s.bank&&s.fcf>0&&s.fcf/s.eps<0.5)warnings.push('Less than half of reported earnings converted to free cash flow.')
  const checks:Record<string,string>={
   'Private banks':'Review bad loans, deposit growth and net interest margins in the latest bank filing.',
   'Public banks':'Review loan quality, provisioning and any new share issuance.',
   'IT services':'Check deal wins, client concentration and the latest operating margin.',
   'Power':'Check tariff decisions, receivables and debt-funded investment.',
   'Oil & gas':'Check refining margins, commodity prices and regulated selling prices.',
   'Metals & mining':'Stress-test profits at lower commodity prices. Peak earnings can make the P/E look cheap.',
   'Pharma':'Check regulatory inspections, patent exposure and pricing of key drugs.',
   'Cement':'Check capacity use, freight costs and regional cement prices.',
   'Infrastructure':'Check the order book, execution delays and overdue receivables.',
   'Defence':'Check contract timing, customer advances and conversion of orders into cash.',
   'Chemicals':'Check raw-material costs and competition from imports.',
   'Automobiles':'Check retail demand, dealer inventory and discounting.',
   'Auto parts':'Check customer concentration and exposure to changing vehicle technologies.',
   'Consumer goods':'Check sales volumes separately from price increases and input costs.',
   'Building products':'Review construction demand, dealer inventories and input costs.',
   'Textiles':'Check changes in cotton prices, capacity use and export orders.',
   'Logistics':'Check freight rates, volumes and fuel costs per shipment.',
   'Electricals':'Check copper costs, order growth and working capital.'
  }
  const hold=s.hold||peers.length<3
  const penalty=(s.qProfit!=null&&s.qProfit<-10?6:0)+(s.thin?10:0)+(s.profit<-20?8:0)+(!s.bank&&s.fcf<=0?8:0)+(s.profit>100?5:0)
  const score=hold?0:Math.round(bound((w[0]*valuation+w[1]*s.quality+w[2]*s.technical)/(w[0]+w[1]+w[2])-penalty,0,100))
  const eligible=!hold&&upside>=10&&relative>0&&s.quality>=45&&s.profit>=-20&&!s.thin&&(s.bank?s.roa>=0.7:s.fcf>0&&s.de<=1.5)
  return {...s,peer,peerN:peers.length,relative,modelMultiple,windfall,sectorFactor,basis,value,upside,valuation,adjustment,capMultiple,score,penalty,warnings,check:checks[s.sector],hold,eligible}
 }).sort((a,b)=>b.score-a.score||b.quality-a.quality||a.sym.localeCompare(b.sym))
}
export type Result=ReturnType<typeof measure>[number]
