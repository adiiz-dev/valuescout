import test from 'node:test'
import assert from 'node:assert/strict'
import {findSecurity,eligibleListing,combine,scored,master,dayQuotes,summarize,validSymbol} from '../lib/listings.ts'
import {mentions,distinct,parseArticles,gdeltLink} from '../lib/news.ts'
import {rsi14,baseDate} from '../lib/market.ts'
import {ask,available} from '../lib/screen.ts'

const now=Date.parse(baseDate+'T14:00:00Z')
const company={sym:'INFY',name:'Infosys Limited'}
test('Both news formats retain source, link, date and title without body text or tracking',()=>{
 const entries=parseArticles({items:[
  {sourceLink:'https://www.livemint.com/story?utm_source=app',title:'Infosys shares in focus',time:new Date(now-1000).toISOString(),summary:'omitted'},
  {sourceLink:'https://www.livemint.com/story?utm_source=copy',title:'An alternate headline',time:new Date(now-2000).toISOString()}
 ]},now)
 assert.deepEqual(entries,[{source:'Mint',url:'https://www.livemint.com/story',title:'Infosys shares in focus',at:now-1000}])
 const other=parseArticles({articles:[{url:'https://www.reuters.com/markets/india',title:'India shares &amp; exports',seendate:'20261218T081501Z'}]},now)
 assert.equal(other[0].at,Date.parse('2026-12-18T08:15:01Z'))
 assert.equal(distinct([...other,...entries,...other]).length,2)
 assert.ok(gdeltLink(company).includes('Infosys'))
})
test('Reject stale, future, insecure and deceptive story links',()=>{
 const article={time:new Date(now).toISOString(),title:'A news headline'}
 for(const sourceLink of ['javascript:void(0)','http://livemint.com/path','https://livemint.com.example.org','https://x@y.livemint.com'])
  assert.equal(parseArticles({items:[{...article,sourceLink}]},now).length,0)
 const raw={items:[{...article,sourceLink:'https://www.livemint.com/news'}]}
 assert.equal(parseArticles(raw,now+8*86400000).length,0)
 assert.equal(parseArticles(raw,now-3600000).length,0)
})
test('News matches ticker boundaries and aliases',()=>{
 assert.equal(mentions('TCS, Infosys shares after results',company),true)
 assert.equal(mentions('INFY reports quarterly results',company),true)
 assert.equal(mentions('INFYDATA reports quarterly results',company),false)
 assert.equal(mentions('Crude oil prices rally',{sym:'OIL',name:'Oil India'}),false)
 assert.equal(mentions('RIL posts results',{sym:'RELIANCE',name:'Reliance Industries'}),true)
})
test('All symbols survive search and deduplication, including the last match',()=>{
 const list=Array.from({length:5301},(_,i)=>({sym:'TICK'+i,name:'Industries '+i}))
 const securities=combine([{...list[0],score:90}],list)
 assert.equal(securities.length,5301)
 assert.equal(scored(securities[0]),true)
 assert.equal(findSecurity(securities,'industries').length,5301)
 assert.equal(findSecurity(securities,'NSE:TICK5300')[0].sym,'TICK5300')
})
test('Daily quote parsing uses the closing column and the right trading date',()=>{
 const csv='SYMBOL,SERIES,DATE1,PREV_CLOSE,LAST_PRICE,CLOSE_PRICE,TTL_TRD_QNTY\nTEST,EQ,18-Dec-2026,19,21,20,500\nSMALL,SM,18-Dec-2026,22,19,18,3\nYESTERDAY,EQ,17-Dec-2026,21,22,23,5'
 const map=dayQuotes(csv,baseDate)
 assert.equal(map.size,2)
 assert.equal(map.get('TEST').price,20)
 assert.equal(map.get('SMALL').price,18)
 assert.deepEqual(master('SYMBOL, NAME OF COMPANY, SERIES\nM&M,Test Ltd,EQ\nABC,"ABC, Co",SM\nABC-RE,ABC,BE'),[['M&M','Test Ltd','EQ'],['ABC','ABC, Co','SM']])
 for(const bad of ['../test','foo\nbar','@ABC','TEST-RE',''])assert.ok(!validSymbol(bad))
})
test('Incomplete accounts never get a valuation and incomplete histories withhold signals',()=>{
 const prices=Array.from({length:50},(_,i)=>i+50)
 const stock=summarize(['TEST','Test','EQ',98,prices],baseDate,rsi14)
 assert.equal(stock.rsi,100)
 assert.equal(stock.ma50,74.5)
 assert.equal(eligibleListing(stock,available,'Undervalued'),false)
 assert.equal(eligibleListing(stock,{...available,pe:'20'},'All stocks'),false)
 assert.equal(eligibleListing(stock,{...available,price:'100'},'All stocks'),true)
 prices[20]=null
 assert.equal(summarize(['TEST','Test','EQ',98,prices],baseDate,rsi14).rsi,null)
 prices[40]=1000
 assert.equal(summarize(['TEST','Test','EQ',98,prices],baseDate,rsi14).ma20,null)
})
test('Ask Scout respects an explicit top count and otherwise returns all results',()=>{
 const all=Array.from({length:40},(_,i)=>({sym:'DEMO'+i,name:'Example '+i,eligible:true,sector:'Textiles',price:1,multiple:3,relative:11,profit:4,ma50:3,warnings:[],check:'Verify accounts.'}))
 assert.equal(ask('Undervalued',all,all[0],[]).rows.length,40)
 assert.equal(ask('Top 24 undervalued',all,all[0],[]).rows.length,24)
})
