import type {Result} from './market'
export type Mode='Undervalued'|'High quality'|'Momentum'|'All stocks'
export const modes:Mode[]=['Undervalued','High quality','Momentum','All stocks']
export const available={sector:'',price:'',pe:'',roe:'',de:'',upside:'',minCap:'',maxCap:'',rsi:'',profit:'',score:'',positive:false,trend:false,smaller:false}
export type Filters=typeof available
export const ok=(r:Result,f:Filters,mode:Mode)=>{
 if(mode==='Undervalued'&&!r.eligible)return false
 if(mode==='High quality'&&(r.hold||r.quality<75||r.profit<0))return false
 if(mode==='Momentum'&&(r.hold||r.technical<65||r.month<=0||r.price<r.ma20))return false
 return (!f.sector||r.sector===f.sector)&&(!f.price||r.price<=+f.price)&&(!f.pe||r.pe<=+f.pe)&&
 (!f.roe||r.roe>=+f.roe)&&(!f.de||(!r.bank&&r.de<=+f.de))&&(!f.upside||(!r.hold&&r.upside>=+f.upside))&&
 (!f.minCap||r.cap>=+f.minCap)&&(!f.maxCap||r.cap<=+f.maxCap)&&(!f.rsi||r.rsi<=+f.rsi)&&
 (!f.profit||r.profit>=+f.profit)&&(!f.score||(!r.hold&&r.score>=+f.score))&&
 (!f.positive||(!r.bank&&r.fcf>0))&&(!f.trend||r.trend==='Bullish')&&(!f.smaller||r.cap<20000)
}
export const filterCount=(f:Filters)=>Object.entries(f).filter(([key,value])=>!!value&&key!=='sector').length
export const ranked=(all:Result[],q:string)=>{
 const s=q.trim().toLowerCase().replace(/^nse[: ]/,'')
 return all.filter(a=>[a.sym,a.name].some(k=>k.toLowerCase().includes(s))).sort((a,b)=>rank(a)-rank(b))
 function rank(a:Result){return a.sym.toLowerCase()===s?0:a.sym.toLowerCase().startsWith(s)?1:a.name.toLowerCase().startsWith(s)?2:3}
}
export const words=(s:Result)=>s.bank?'P/B':'P/E'
export const insight=(r:Result)=>{
 if(r.hold)return r.warnings[0]||'Review the available financial data.'
 return r.multiple.toFixed(1)+'× '+words(r)+' is '+Math.abs(r.relative).toFixed(0)+'% '+(r.relative>=0?'below':'above')+' the '+(r.sector==='IT services'?r.sector:r.sector.toLowerCase())+' peer median. '+(r.profit>=0?'Profit grew ':'Profit fell ')+Math.abs(r.profit).toFixed(1)+'% over the trailing year. '+(r.price>r.ma50?'Price is above':'Price is at or below')+' the 50-day average.'
}
export const describe=(s:Result)=>insight(s)+' '+(s.warnings.find(v=>!v.includes('50-session'))||s.check)
export type Answer={message:string,rows:Result[],compare?:boolean,apply?:{f:Filters,m:Mode}}
export function ask(q:string,all:Result[],focus:Result|undefined,list:string[]):Answer{
 let s=q.toLowerCase().trim().replace(/,/g,'').replace(/(p|d)\s*\/\s*e\b/g,'$1e').replace(/₹\s*/g,'')
 const clean=s.replace(/\boil (and|&) gas\b/g,'energy group').replace(/indian oil\b/g,'ioc').replace(/oil (india|and natural gas)\b/g,(_,name)=>name==='india'?'oil':'ongc')
 const names=all.filter(r=>[r.sym,r.name].some(t=>(' '+clean.replace(/[?!.:]/g,' ')+' ').includes(' '+t.toLowerCase()+' '))).sort((a,b)=>s.indexOf(a.sym.toLowerCase())-s.indexOf(b.sym.toLowerCase()))
 const targets=names.length?names:focus?[focus]:[]
 if(!names.length&&/\b(compare|vs)\b/.test(s)&&!/peers?|this|these/.test(s))return {message:'I couldn’t match those symbols. Choose up to four companies from Search stocks.',rows:[]}
 if(names.length===1&&/\b(vs|versus|and|with)\b/.test(s)&&/\bcompare\b|\bvs\b/.test(s)&&!/peer|sector/.test(s))return {message:'I matched only '+names[0].sym+'. Check the other symbol in Search stocks or ask to compare with peers.',rows:names}
 if(names.length>1||(/\bcompare\b|\bvs\b/.test(s)&&targets.length)){
  const rows=names.length>1?names.slice(0,4):[targets[0],...all.filter(a=>a.sector===targets[0].sector&&a.sym!==targets[0].sym).slice(0,2)]
  const best=[...rows].sort((a,b)=>b.score-a.score)[0]
  return {rows,compare:true,message:'Across these companies, '+best.sym+' scores highest at '+best.score+'/100. '+describe(best)}
 }
 if(targets.length&&(names.length>0||/^(why|explain|risk|risks|analyse|analyze|technicals|fundamentals|weakness|peers?)\??$|\b(this stock|this company|this one|its risks|why is it|tell me more)\b/.test(s))){
  const r=targets[0]
  return {rows:[r],message:r.sym+' · '+(r.hold?'Review required':r.score+'/100')+'\n'+
   (/risks?|weakness/.test(s)?[...r.warnings,r.check].join(' '):/technicals?|trend|momentum/.test(s)?
    r.trend+' trend. RSI (14) is '+r.rsi.toFixed(1)+'. The 20-day average is ₹'+r.ma20.toFixed(2)+' and the 50-day is ₹'+r.ma50.toFixed(2)+'. Volume is '+r.volRatio.toFixed(1)+'× its prior 20-session average. '+(r.warnings[0]||r.check):
    describe(r)+' '+(r.hold?'':'The model uses '+r.modelMultiple.toFixed(1)+'× '+(r.bank?'book value':'trailing earnings')+'.'))}
 }
 const f={...available}
 let m:Mode=/undervalue|cheap|value|bargain|discount|potential|highest upside|largest gap/.test(s)?'Undervalued':/quality|strong fundamental/.test(s)?'High quality':/momentum/.test(s)?'Momentum':/best stocks|top stocks/.test(s)?'Undervalued':'All stocks'
 const labels:string[]=[]
 if(/small|smaller/.test(s)){f.smaller=true;labels.push('market cap below ₹20,000 Cr')}
 if(/large[ -]?cap/.test(s)){f.minCap='50000';labels.push('market cap ≥ ₹50,000 Cr')}
 if(/mid[ -]?cap/.test(s)){f.minCap='20000';f.maxCap='50000';labels.push('market cap ₹20,000–50,000 Cr')}
 if(/low debt|little debt/.test(s)){f.de='0.5';labels.push('debt/equity ≤ 0.5')}
 if(/debt.free/.test(s)){f.de='0';labels.push('debt/equity = 0')}
 if(/positive profit|growing profit/.test(s)){f.profit='0';labels.push('non-declining profit')}
 if(/bullish|uptrend/.test(s)){f.trend=true;labels.push('bullish trend')}
 if(/cash flow|positive fcf/.test(s)){f.positive=true;labels.push('positive free cash flow')}
 const groups=[...new Set(all.map(r=>r.sector))]
 const sector=groups.find(k=>s.includes(k.toLowerCase()))||groups.find(k=>s.split(/\s/).includes(k.toLowerCase().split(' ')[0])&&!['IT services','Auto parts'].includes(k))
 if(sector)f.sector=sector
 else if(/\bit\b|software|tech stocks/.test(s))f.sector='IT services'
 else if(/\bauto\b/.test(s))f.sector='Automobiles'
 const banks=!sector&&/\bbanks?\b|banking/.test(s)
 if(f.sector||banks)labels.push(f.sector||'banks')
 const limits:[keyof Pick<Filters,'pe'|'price'|'de'|'rsi'|'roe'|'upside'|'profit'|'score'|'maxCap'|'minCap'>,string,string,string][]=[
  ['pe','pe','max','P/E'],['de','de|debt|debt to equity','max','D/E'],['rsi','rsi','max','RSI'],
  ['roe','roe','min','ROE'],['upside','upside|gap','min','model gap'],['score','score','min','score'],
  ['profit','profit growth','min','profit growth'],['maxCap','market cap|mcap','max','market cap'],['minCap','market cap|mcap','min','market cap']]
 for(const [key,phrase,dir,title] of limits){
  const op=dir==='min'?'over|above|at least|>=?|more than':'under|below|at most|<=?|less than'
  const hit=s.match(new RegExp('(?:^|\\s)(?:'+phrase+')\\s*(?:'+op+')\\s*(\\d+(?:\\.\\d+)?)'))
  if(hit){f[key]=hit[1];labels.push(title+(dir==='min'?' ≥ ':' ≤ ')+hit[1]);s=s.replace(hit[0],' ')}
 }
 if(/\b(roe|profit growth|rsi|de|pe|upside|score|dividend yield|price|debt|eps|revenue|book|cap)\s*(?:above|over|under|below|greater than|at most|more than|less than|[<>])/i.test(s.replace(/price\s*(under|below|less than|<)/,'price '))){
  return {message:'I couldn’t safely match that limit. Try “P/E below 20”, “ROE above 15”, “RSI below 60” or choose Filters for the available ranges.',rows:[]}
 }
 const price=s.match(/(?:under|below|less than|<=?)\s*(?:rs\.?\s*)?(\d+(?:\.\d+)?)/)
 if(price){f.price=price[1];labels.push('price ≤ ₹'+price[1])}
 const watched=/watchlist|saved/.test(s)
 if(!labels.length&&m==='All stocks'&&!watched&&!/best|top|rank|highest|all stocks|potential/.test(s)){
  return {rows:[],message:'I can screen the covered NSE shares, compare tickers and explain risks. Try “Undervalued under ₹500”, “Compare INFY and TCS” or “Risks for MASTEK”.'}
 }
 let rows=all.filter(r=>ok(r,f,m)&&(!banks||r.bank)&&(!watched||list.includes(r.sym)))
 const highest=/highest upside|largest gap/.test(s)
 if(highest)rows=rows.filter(r=>!r.hold).sort((a,b)=>b.upside-a.upside)
 const num=Math.min(8,+(q.match(/top (\d+)/i)?.[1]||4))
 return {rows:rows.slice(0,num),message:(rows.length?rows.length+(rows.length===1?' match':' matches'):'No matches')+' · '+[watched?'Watchlist':m,...labels].join(', ')+'. '+(rows.length?(highest?'Sorted by model gap. ':'Sorted by score. ')+rows[0].sym+' · '+describe(rows[0]):'Try relaxing one condition.'),apply:(watched||banks||highest)?undefined:{f,m}}
}
