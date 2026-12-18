// Build the local research universe from data files you have permission to use.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {parseNSE,parseFundamentals} from '../lib/feeds.ts'
import {baseDate,todayIST} from '../lib/market.ts'
const src=resolve(process.argv[2]||'data/import')
const companies=JSON.parse(readFileSync(join(src,'companies.json'),'utf8'))
if(!Array.isArray(companies)||companies.length<4)throw Error('Include at least four comparable companies.')
const coverage=new Set(companies.map(c=>c.sym))
if(coverage.size!==companies.length)throw Error('Duplicate symbols')
const inputs=parseFundamentals(readFileSync(join(src,'financials.csv'),'utf8'),coverage,todayIST())
const byDate=new Map()
for(const file of readdirSync(join(src,'prices')).filter(name=>name.toLowerCase().endsWith('.csv'))){
  const sessions=parseNSE(readFileSync(join(src,'prices',file),'utf8'),coverage)
  for(const session of sessions)if(session.day<=baseDate)byDate.set(session.day,session.quotes)
}
const dates=[...byDate.keys()].sort().slice(-50)
if(dates.length!==50||dates.at(-1)!==baseDate)throw Error('Provide 50 valid NSE trading sessions ending '+baseDate)
const stocks=companies.map(c=>{
  const {sym,name,sector,cap,standalone=false}=c
  if(!/^[A-Z0-9&-]+$/.test(sym)||!name||!sector||!Number.isFinite(cap)||cap<=0||!inputs[sym])throw Error('Invalid company or financial information for '+sym)
  if(companies.filter(a=>a.sector===sector).length<4)throw Error('At least four companies are needed in '+sector)
  const history=dates.map(date=>{
    const bar=byDate.get(date)[sym]
    if(!bar)throw Error('Missing quote for '+sym+' on '+date)
    return bar
  })
  return {sym,name,sector,cap,standalone,...inputs[sym],history,roic:null,interest:null,margin:0}
})
writeFileSync('data/universe.json',JSON.stringify(stocks))
console.log('Validated '+stocks.length+' stocks with '+dates.length+' sessions each.')
