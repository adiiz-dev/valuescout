// Compute the wider directory from locally supplied NSE files. No financial defaults.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {baseDate,rsi14} from '../lib/market.ts'
import {master,dayQuotes,summarize} from '../lib/listings.ts'
const dir=resolve(process.argv[2]||'data/import')
const read=path=>readFileSync(path,'utf8')
const directory=master(read(join(dir,'EQUITY_L.csv')))
if(!directory.length)throw Error('Empty company directory')
const dates=new Map()
for(const file of readdirSync(join(dir,'prices')).filter(f=>f.toLowerCase().endsWith('.csv'))){
 const raw=read(join(dir,'prices',file))
 const [header,line]=raw.trim().split(/\r?\n/,2)
 const col=header.split(',').map(k=>k.trim().toUpperCase()).indexOf('DATE1')
 const date=line?.split(',')[col]?.trim()
 if(!date)throw Error('Missing DATE1 in '+file)
 const day=new Date(date+' 00:00:00 UTC').toISOString().slice(0,10)
 if(day>baseDate)continue
 const report=dayQuotes(raw,day)
 if(dates.has(day)||!report.size)throw Error('Duplicate or empty session in '+file)
 dates.set(day,report)
}
const days=[...dates.keys()].sort().slice(-50)
if(!days.length||days.at(-1)!==baseDate)throw Error('Include the session ending '+baseDate)
const rows=directory.map(([sym,name,series])=>{
 const last=dates.get(baseDate).get(sym)
 const closes=days.map(d=>dates.get(d).get(sym)?.price??null)
 return summarize([sym,name,last?.series||series,last?.prev??null,closes],baseDate,rsi14)
})
writeFileSync('data/listings.json',JSON.stringify(rows))
console.log('Prepared '+rows.length+' symbols from '+days.length+' reports.')
