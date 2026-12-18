export type Article={title:string,url:string,source:string,at:number}
export type Subject={sym:string,name:string}
export type HeadlineFeed={items:Article[],checked:number,feeds:string[],delayed?:boolean}
export const indianIndex='https://raw.githubusercontent.com/qxakshat/zenpub/main/stock/news/news.json'
const publishers:Record<string,string>={
 'livemint.com':'Mint','business-standard.com':'Business Standard','thehindubusinessline.com':'Businessline',
 'economictimes.indiatimes.com':'The Economic Times','moneycontrol.com':'Moneycontrol','cnbctv18.com':'CNBC-TV18',
 'reuters.com':'Reuters','financialexpress.com':'Financial Express','businessinsider.in':'Business Insider India',
 'businessworld.in':'BW Businessworld','indiatoday.in':'India Today','thehindu.com':'The Hindu','businesstoday.in':'Business Today',
 'ndtvprofit.com':'NDTV Profit','hindustantimes.com':'Hindustan Times','indianexpress.com':'The Indian Express',
 'timesofindia.indiatimes.com':'The Times of India','zeebiz.com':'Zee Business','etnownews.com':'ET Now',
 'upstox.com':'Upstox','bseindia.com':'BSE','nseindia.com':'NSE','investing.com':'Investing.com','theprint.in':'ThePrint'
}
const words=(s:string)=>s.toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim()
const shortName=(s:string)=>s.replace(/\s+(?:limited|ltd\.?)$/i,'').trim()
const aliases:Record<string,string[]>={SBIN:['SBI','State Bank of India'],RELIANCE:['Reliance Industries','RIL'],BHARTIARTL:['Airtel'],HINDUNILVR:['HUL'],HEROMOTOCO:['Hero MotoCorp'],SUNPHARMA:['Sun Pharma'],PAYTM:['One 97 Communications'],PRISMOYO:['OYO'],INDIGO:['IndiGo'],OIL:['Oil India'],LT:['L&T'],BANKINDIA:['Bank of India'],COALINDIA:['Coal India'],'M&M':['Mahindra & Mahindra']}
export function mentions(title:string,subject:Subject){
 const t=' '+words(title)+' ',s=subject.sym,n=shortName(subject.name)
 const keys=[...(aliases[s]||[])]
 if(n.toUpperCase()!==s)keys.push(n)
 if(s.length>=3&&!['IT','OIL','POWER','INDIA','IDEA','GOLD','SUN','CASH','BANK','YES','BSE','NSE','GLOBAL','MARKET','RED','MORE','BOND','PRIME','STAR','FINE','NET','BEST','GREEN','WATER','VOLUME'].includes(s))keys.push(s)
 return keys.some(key=>{const k=words(key);return k.length>=3&&t.includes(' '+k+' ')})
}
export function newsSearch(subject?:Subject){
 const q=subject?shortName(subject.name)+' NSE shares':'Indian stock market NSE Nifty Sensex'
 return 'https://news.google.com/search?q='+encodeURIComponent(q)+'&hl=en-IN&gl=IN&ceid=IN:en'
}
export function gdeltLink(subject?:Subject){
 const phrase=subject?shortName(subject.name).replace(/[^a-zA-Z0-9 &.\-]/g,' ').trim():''
 const query=(phrase?'"'+phrase+'" (shares OR stock OR earnings OR NSE)':'(Nifty OR Sensex OR "Indian stocks")')+' sourcecountry:IN sourcelang:english'
 return 'https://api.gdeltproject.org/api/v2/doc/doc?'+new URLSearchParams({query,mode:'artlist',format:'json',timespan:'7d',sort:'DateDesc',maxrecords:'250'})
}
export function parseArticles(raw:unknown,now=Date.now()){
 const stories:Article[]=[]
 if(!raw||typeof raw!=='object')return stories
 const obj=raw as Record<string,unknown>
 const rows=obj.items||obj.articles
 if(!Array.isArray(rows))return stories
 for(const row of rows){
  if(typeof row?.title!=='string'||typeof (row.sourceLink??row.url)!=='string')continue
  try{
   const url=new URL(row.sourceLink??row.url)
   if(url.protocol!=='https:'||url.username||url.password||url.port||url.href.length>2400)continue
   const base=Object.keys(publishers).find(d=>url.hostname===d||url.hostname.endsWith('.'+d))
   if(!base)continue
   const when=String(row.time??row.seendate??'').replace(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/,'$1-$2-$3T$4:$5:$6Z')
   const at=Date.parse(when)
   if(!Number.isFinite(at)||at>now+600000||at<now-7*86400000)continue
   const title=row.title.replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&#39;|&apos;/g,"'").replace(/&quot;/g,'"').replace(/\s+/g,' ').trim()
   if(title.length<8||title.length>420)continue
   url.hash=''
   for(const k of [...url.searchParams.keys()])if(k.startsWith('utm_')||k==='fbclid')url.searchParams.delete(k)
   stories.push({title,at,source:publishers[base],url:url.toString()})
  }catch{}
 }
 return distinct(stories)
}
export function distinct(items:Article[]){
 const seen=new Set<string>()
 return [...items].sort((a,b)=>b.at-a.at).filter(a=>{
  const title=words(a.title)
  if(!title||seen.has(a.url)||seen.has(title))return false
  seen.add(title);seen.add(a.url);return true
 })
}
