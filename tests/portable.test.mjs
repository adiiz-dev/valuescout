import {test} from 'node:test'
import assert from 'node:assert/strict'
import {measure,rsi14,baseDate} from '../lib/market.ts'
import {parseNSE,parseFundamentals,columns} from '../lib/feeds.ts'
import {ask} from '../lib/screen.ts'
test('The 14-session RSI handles constant and directional prices',()=>{
 assert.equal(rsi14(Array(50).fill(14)),50)
 assert.equal(rsi14(Array.from({length:50},(_,i)=>i)),100)
 assert.equal(rsi14(Array.from({length:50},(_,i)=>50-i)),0)
})
test('NSE import keeps valid equity records and rejects incomplete columns',()=>{
 const d='SYMBOL,SERIES,DATE1,OPEN_PRICE,HIGH_PRICE,LOW_PRICE,CLOSE_PRICE,TTL_TRD_QNTY\nTEST,EQ,18-Dec-2026,100,101,96,99,1000'
 const covered=new Set(['TEST'])
 assert.deepEqual(parseNSE(d,covered)[0].quotes.TEST,[baseDate,100,101,96,99,1000])
 assert.throws(()=>parseNSE('abc',covered))
})
test('The valuation model requires positive earnings and book value',()=>{
 const csv=columns.join(',')+'\nTEST,2026-12-18,0,100,10,2,1,5,2,7,10,2'
 assert.throws(()=>parseFundamentals(csv,new Set(['TEST']),baseDate))
})
test('Peer valuation excludes the subject company, and numeric filters remain distinct',()=>{
 const rows=[10,20,30,40].map((price,i)=>({
 sym:'TEST'+i,name:'Test '+i,cap:5000,sector:'Textiles',asOf:baseDate,eps:1,book:5,
 roe:20,roa:5,de:0.1,fcf:1,div:0,sales:12,profit:14,qProfit:8,
 history:Array.from({length:50},(_,j)=>[new Date(Date.parse(baseDate)-(49-j)*86400000).toISOString().slice(0,10),price,price,price,price,5000000])
 }))
 const all=measure(rows),first=all.find(r=>r.sym==='TEST0')
 assert.equal(first.peer,30)
 const answer=ask('PE below 15 and ROE above 10',all,first,[])
 assert.equal(answer.apply.f.pe,'15')
 assert.equal(answer.apply.f.price,'')
 assert.equal(answer.apply.f.roe,'10')
 assert.equal(answer.rows.length,1)
})
