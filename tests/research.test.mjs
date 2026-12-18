import test from 'node:test'
import assert from 'node:assert/strict'
import records from '../data/universe.json' with {type:'json'}
import {measure,rsi14,baseDate} from '../lib/market.ts'
import {ask,ok,available} from '../lib/screen.ts'
import {parseNSE,parseTej,columns,parseFundamentals,acceptable} from '../lib/feeds.ts'
const all=measure(records)
const covered=new Set(records.map(a=>a.sym))
const find=s=>all.find(a=>a.sym===s)
const query=q=>ask(q,all,all[0],[])
test('All 177 companies have aligned, valid 50-session OHLCV histories',()=>{
 assert.equal(covered.size,177)
 assert.equal(new Set(records.map(r=>r.sector)).size,18)
 const dates=records[0].history.map(b=>b[0])
 assert.equal(new Set(dates).size,50)
 assert.deepEqual(dates,[...dates].sort())
 for(const a of records){
   assert.equal(a.history.length,50)
   assert.equal(a.history.at(-1)[0],baseDate)
   assert.deepEqual(a.history.map(b=>b[0]),dates)
   assert.ok(a.history.every(acceptable),a.sym)
   assert.ok(a.eps>0&&a.book>0&&a.cap>0)
 }
})
test('Rankings, model and discounted candidates remain coherent',()=>{
 for(const r of all){
  for(const k of ['rsi','technical','quality','score','valuation'])assert.ok(r[k]>=0&&r[k]<=100)
  assert.ok(Number.isFinite(r.value)&&r.value>0)
  assert.ok(!r.hold)
  assert.ok(r.peerN>=3)
  assert.equal(r.basis,r.bank?r.book:r.eps)
  const multiples=all.filter(a=>a.sector===r.sector&&a.sym!==r.sym).map(a=>r.bank?a.pb:a.pe).sort((a,b)=>a-b)
  assert.equal(r.peer,(multiples[Math.floor(multiples.length/2)]+multiples[Math.ceil(multiples.length/2)-1])/2)
  if(r.eligible)assert.ok(r.multiple<r.peer&&r.upside>=10&&r.quality>=45&&(r.bank||r.de<=1.5&&r.fcf>0))
 }
 assert.equal(all.filter(a=>a.eligible).length,19)
 assert.equal(all.filter(a=>ok(a,{...available,smaller:true},'Undervalued')).length,9)
})
test('NSE close, growth, P/E and directional indicators match calculations',()=>{
 assert.equal(find('HEROMOTOCO').price,5338)
 assert.equal(find('HEROMOTOCO').change.toFixed(2),'1.62')
 assert.equal(find('MASTEK').price,1596.2)
 assert.equal(find('LUPIN').qProfit,-22.2)
 assert.equal(find('LUPIN').profit,20.1)
 assert.equal(find('INFY').pe.toFixed(2),'14.33')
 assert.equal(find('SBIN').multiple,find('SBIN').pb)
 assert.equal(rsi14(Array(50).fill(10)),50)
 assert.equal(rsi14(Array.from({length:40},(_,i)=>i)),100)
 assert.equal(rsi14(Array.from({length:40},(_,i)=>40-i)),0)
})
test('A validated close updates valuation and technicals, missing and suspect data are withheld',()=>{
 const prev=find('LUPIN'),day='2026-12-21'
 const quotes=Object.fromEntries(all.map(s=>[s.sym,[day,s.price,s.price*1.1,s.price,s.price*1.1,1000000]]))
 delete quotes.TCS
 quotes.INFY=[day,500,510,490,500,100]
 const updated=measure(records,[{day,quotes,source:'test'}])
 const a=updated.find(s=>s.sym==='LUPIN')
 assert.ok(a.pe>prev.pe&&a.ma20>prev.ma20&&a.price>prev.price&&a.rsi>prev.rsi)
 assert.ok(updated.find(s=>s.sym==='TCS').hold)
 assert.ok(updated.find(s=>s.sym==='INFY').broken)
})
test('Debts, uptrend, return on equity and price requests stay distinct',()=>{
 const a=query('Undervalued small-caps with ROE above 15% and PE below 20')
 assert.equal(a.apply.f.price,'')
 assert.equal(a.apply.f.roe,'15')
 assert.equal(a.apply.f.pe,'20')
 assert.ok(a.rows.length>0&&a.rows.every(r=>r.eligible&&r.cap<2e4&&r.pe<=20&&r.roe>=15))
 assert.ok(query('PE < 10').rows.some(r=>r.price>10))
 assert.ok(query('Undervalued under ₹500').rows.every(r=>r.price<=500&&r.eligible))
 assert.ok(query('IT stocks with low debt').rows.every(r=>r.sector==='IT services'&&r.de<=0.5))
 assert.ok(query('Oil and gas stocks').rows.every(r=>r.sector==='Oil & gas'))
 assert.ok(query('Compare INFY and TCS').compare)
 assert.ok(query('Risks for Lupin').message.includes('22.2'))
 assert.equal(query('ROE below 7').rows.length,0)
})
test('Parse standard NSE report fields, filter series and reject invalid records',()=>{
 const raw='SYMBOL, SERIES, DATE1, PREV_CLOSE, OPEN_PRICE, HIGH_PRICE, LOW_PRICE, LAST_PRICE, CLOSE_PRICE, AVG_PRICE, TTL_TRD_QNTY\nLUPIN, EQ, 18-Dec-2026, 2202.1, 2200, 2300, 2195, 2282, 2285, 2220, 122111\nLUPIN, BL, 18-Dec-2026, 12, 2, 5, 1, 4, 3, 2, 4'
 const data=parseNSE(raw,covered)
 assert.deepEqual(data[0].quotes.LUPIN,[baseDate,2200,2300,2195,2285,122111])
 assert.deepEqual(parseTej({data:[{symbol:'LUPIN',open:2200,high:2300,low:2195,close:2285,volume:122111}]},baseDate,covered).quotes,data[0].quotes)
 assert.throws(()=>parseNSE('garbage',covered))
})
test('Saving a financial input template and re-importing it preserves all scores',()=>{
 const csv=[columns.join(','),...all.map(a=>columns.map(k=>a[k]).join(','))].join('\n')
 const inputs=parseFundamentals(csv,covered,baseDate)
 assert.deepEqual(measure(records,[],inputs).map(a=>a.score),all.map(a=>a.score))
 assert.throws(()=>parseFundamentals(csv.replace(baseDate,'2030-01-01'),covered,baseDate))
})
