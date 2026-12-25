import test from 'node:test'
import assert from 'node:assert/strict'
import {publicKey,orderFields,kiteURL,checkDraft,maxLegs} from '../lib/kite.ts'
import {GET} from '../app/api/kite/return/route.ts'

const id='testIdentifier01'
const series=new Map([['M&M','EQ'],['INFY','EQ'],['ABC','BE']])
const buy=checkDraft('M&M','EQ','BUY','3','100.05').draft
const sell=checkDraft('INFY','EQ','SELL','1','1200').draft

test('CNC orders are editable DAY limits with exact paise and allowlisted fields only',()=>{
 assert.equal(buy.paise*buy.shares,30015)
 assert.equal(kiteURL,'https://kite.zerodha.com/connect/basket')
 const form=orderFields(id,[{...buy,untrusted:'extra'},sell],series)
 assert.equal(form.api_key,id)
 assert.deepEqual(JSON.parse(form.data),[
  {variety:'regular',exchange:'NSE',tradingsymbol:'M&M',transaction_type:'BUY',quantity:3,order_type:'LIMIT',product:'CNC',price:100.05,validity:'DAY',readonly:false},
  {variety:'regular',exchange:'NSE',tradingsymbol:'INFY',transaction_type:'SELL',quantity:1,order_type:'LIMIT',product:'CNC',price:1200,validity:'DAY',readonly:false}
 ])
})
test('no implicit order side, zero limits, fractions of shares, overflow, other series or unknown symbols',()=>{
 const args=['INFY','EQ','BUY','2','0.01']
 assert.equal(checkDraft(...args).draft.paise,1)
 for(const [i,invalid] of [['','INFY-RE','A<B','NSE:INFY'],['SM','BE',undefined],['','B','buy'],['0','-1','1.5','1e4','999999999999999999999'],['0.00','0','9.006','-1','1e5','999999999999999999999']].entries()){
  for(const v of invalid){const a=args.slice();a[i]=v;assert.ok(checkDraft(...a).error)}
 }
 for(const patch of [{symbol:'ABC'},{symbol:'UNKNOWN'},{paise:0},{shares:1.2},{side:'SHORT'}])
  assert.equal(orderFields(id,[{...buy,...patch}],series),null)
})
test('invalid key material and ambiguous baskets never reach the form',()=>{
 for(const v of [null,{},'', 'a'.repeat(32),'abc:def','a b c d','http://xyz'])assert.equal(publicKey(v),'')
 assert.equal(orderFields('',[buy],series),null)
 assert.equal(orderFields(id,[],series),null)
 assert.equal(orderFields(id,[buy,buy],series),null)
 const many=Array.from({length:maxLegs+1},(_,i)=>({...buy,symbol:'X'+i}))
 assert.equal(orderFields(id,many,new Map(many.map(d=>[d.symbol,'EQ']))),null)
})
test('callback never passes status, redirect overrides or request tokens on to the app',async()=>{
 const r=GET(new Request('https://example.org/api/kite/return?status=success&request_token=dummy&next=https://example.com'))
 assert.equal(r.status,303)
 assert.equal(r.headers.get('location'),'/#kite-return')
 assert.match(r.headers.get('cache-control'),/no-store/)
 assert.equal(r.headers.get('referrer-policy'),'no-referrer')
 assert.equal(await r.text(),'')
})
