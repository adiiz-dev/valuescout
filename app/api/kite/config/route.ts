import {env} from 'cloudflare:workers'
import {publicKey} from '@/lib/kite'
export const dynamic='force-dynamic'
export function GET(){
 // Optional operator setting. The Publisher app identifier is intentionally public.
 const value=(env as unknown as {KITE_PUBLISHER_PUBLIC_KEY?:string}).KITE_PUBLISHER_PUBLIC_KEY
 return Response.json({publisherKey:publicKey(value)},{headers:{'Cache-Control':'no-store'}})
}
