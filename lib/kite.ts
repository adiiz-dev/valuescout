// The public offsite flow never needs a broker session, client secret or access token.
export const kiteURL='https://kite.zerodha.com/connect/basket'
export const kiteReturnPath='/api/kite/return'
export const maxLegs=10
export type Side='BUY'|'SELL'
export type OrderDraft={symbol:string,side:Side,shares:number,paise:number}
export type Directory=Map<string,string>
export type DraftResult={draft:OrderDraft,error?:never}|{draft?:never,error:string}

export function publicKey(value:unknown):string{
 // Only accept short public app identifiers. Never truncate a pasted credential.
 return typeof value==='string'&&/^[A-Za-z0-9]{6,24}$/.test(value.trim())?value.trim():''
}
export function checkDraft(symbol:string,series:string|undefined,side:string,qty:string,limit:string):DraftResult{
 if(series!=='EQ'||!/^[A-Z0-9][A-Z0-9&.\-]{0,29}$/.test(symbol)||/-RE\d*$/.test(symbol))
  return {error:'Only NSE EQ listings from the exchange directory are supported.'}
 if(side!=='BUY'&&side!=='SELL')return {error:'Choose Buy or Sell.'}
 if(!/^[1-9]\d*$/.test(qty)||!Number.isSafeInteger(Number(qty)))return {error:'Enter a positive whole number of shares.'}
 if(!/^(0|[1-9]\d*)(\.\d{1,2})?$/.test(limit))return {error:'Enter a rupee limit with up to two decimal places.'}
 const [rupees,fraction='']=limit.split('.')
 const paise=Number(rupees)*100+Number(fraction.padEnd(2,'0'))
 if(!(paise>0))return {error:'The limit must be greater than ₹0.'}
 const shares=Number(qty)
 if(!Number.isSafeInteger(paise*shares)||paise*shares>Number.MAX_SAFE_INTEGER/(2*maxLegs))
  return {error:'Amount is too large to calculate. Check quantity and price.'}
 return {draft:{symbol,side,shares,paise}}
}
export function orderFields(key:string,drafts:OrderDraft[],directory:Directory){
 const api_key=publicKey(key)
 if(!api_key||!drafts.length||drafts.length>maxLegs||new Set(drafts.map(d=>d.symbol)).size!==drafts.length)return null
 const basket=[]
 for(const d of drafts){
  if(!Number.isSafeInteger(d.paise)||!Number.isSafeInteger(d.shares))return null
  const checked=checkDraft(d.symbol,directory.get(d.symbol),d.side,String(d.shares),(d.paise/100).toFixed(2))
  if(!checked.draft||checked.draft.paise!==d.paise)return null
  basket.push({variety:'regular',exchange:'NSE',tradingsymbol:d.symbol,transaction_type:d.side,
   quantity:d.shares,order_type:'LIMIT',product:'CNC',price:d.paise/100,validity:'DAY',readonly:false})
 }
 return {api_key,data:JSON.stringify(basket)}
}
