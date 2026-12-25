export const dynamic='force-dynamic'
// Do not inspect, store, forward or render the callback query. A return is not a fill.
export function GET(){
 return new Response(null,{status:303,headers:{
  Location:'/#kite-return','Cache-Control':'private, no-store','Referrer-Policy':'no-referrer',
  'X-Robots-Tag':'noindex, nofollow'
 }})
}
