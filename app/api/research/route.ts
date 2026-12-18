import {validSymbol} from '@/lib/listings'
import {getDb} from '@/db'
import {notebooks} from '@/db/schema'
import {eq} from 'drizzle-orm'
import {getChatGPTUser} from '@/app/chatgpt-auth'
import {columns,parseFundamentals} from '@/lib/feeds'
import {todayIST} from '@/lib/market'
import raw from '@/data/universe.json'
import type {Stock} from '@/lib/market'
const universe=raw as Stock[]
const coverage=new Set(universe.map(a=>a.sym))
export const dynamic='force-dynamic'
const options={headers:{'cache-control':'private, no-store','vary':'Cookie'}}
export async function GET(){
 const user=await getChatGPTUser()
 if(!user)return Response.json({local:true},options)
 const row=await getDb().select().from(notebooks).where(eq(notebooks.owner,user.userId)).get()
 // Only a site-scoped, non-reversible storage namespace is sent to this visitor.
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('ValueScout:'+user.userId))
 const scope=Array.from(new Uint8Array(digest)).slice(0,16).map(v=>v.toString(16).padStart(2,'0')).join('')
 return Response.json({scope,list:JSON.parse(row?.list||'[]'),inputs:JSON.parse(row?.inputs||'{}')},options)
}
export async function POST(req:Request){
 const user=await getChatGPTUser()
 if(!user||req.headers.get('sec-fetch-site')!=='same-origin'||!req.headers.get('content-type')?.includes('application/json'))return new Response(null,{status:403})
 const body=await req.text()
 if(body.length>90000)return new Response(null,{status:413})
 let list,inputs
 try{
  const data=JSON.parse(body)
  if(!Array.isArray(data.list)||data.list.some((v:string)=>!validSymbol(v)))throw Error()
  list=[...new Set(data.list)]
  const lines=Object.keys(data.inputs).map(sym=>columns.map(k=>k==='sym'?sym:data.inputs[sym][k]).join(','))
  inputs=lines.length?parseFundamentals([columns.join(','),...lines].join('\n'),coverage,todayIST()):{}
 }catch{return new Response(null,{status:400})}
 const values={list:JSON.stringify(list),inputs:JSON.stringify(inputs)}
 await getDb().insert(notebooks).values({owner:user.userId,...values}).onConflictDoUpdate({target:notebooks.owner,set:values})
 return Response.json({ok:true},options)
}
