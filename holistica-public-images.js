/* Public editorial images only. No Auth/API/signed/private files or user responses. */
(function(g){
'use strict';
const CACHE='holistica-public-images-v1',TTL=7*24*60*60*1000,MAX_ENTRIES=120,MAX_IMAGE_BYTES=2*1024*1024,MAX_BYTES=32*1024*1024;
const flights=new Map();
function eligible(req){
 if(req.method!=='GET'||req.headers?.has('authorization')||req.headers?.has('range'))return false;
 try{const u=new URL(req.url);return u.origin==='https://lsoddhgahdfcpmuydmbt.supabase.co'&&/^\/storage\/v1\/object\/public\/(recipe-images|holistica-site-assets)\/.+\.(?:jpe?g|png|webp)$/i.test(u.pathname)&&![...u.searchParams.keys()].some(k=>/token|signature|authorization/i.test(k));}catch{return false;}
}
async function trim(cache){
 const keys=await cache.keys();let bytes=0;const items=[];
 for(const k of keys){const r=await cache.match(k);const size=Number(r?.headers.get('x-hc-image-bytes')||0);bytes+=size;items.push({k,size,date:Number(r?.headers.get('x-hc-image-stored')||0)});}
 items.sort((a,b)=>a.date-b.date);
 while(items.length>MAX_ENTRIES||bytes>MAX_BYTES){const old=items.shift();bytes-=old.size;await cache.delete(old.k);}
}
async function handle(req){
 let cache,cached;
 try{cache=await caches.open(CACHE);cached=await cache.match(req.url);if(cached&&Date.now()-Number(cached.headers.get('x-hc-image-stored'))<TTL)return cached;}catch{}
 if(flights.has(req.url))return (await flights.get(req.url)).clone();
 const flight=(async()=>{
  let res;
  try{res=await fetch(req.url,{mode:'cors',credentials:'omit'});}catch{
   if(cached)return cached;return fetch(req);
  }
  if(!res.ok){if(cached)return cached;return res;}
  if(!cache||!/^image\/(jpeg|png|webp)(;|$)/i.test(res.headers.get('content-type')||''))return res;
  try{const data=await res.clone().arrayBuffer();if(data.byteLength<=MAX_IMAGE_BYTES){const h=new Headers(res.headers);h.delete('content-encoding');h.set('content-length',String(data.byteLength));h.set('x-hc-image-stored',String(Date.now()));h.set('x-hc-image-bytes',String(data.byteLength));await cache.put(req.url,new Response(data,{status:200,headers:h}));await trim(cache);}}catch{}
  return res;
 })();
 flights.set(req.url,flight);
 try{return (await flight).clone();}finally{flights.delete(req.url);}
}
g.HolisticaPublicImages={eligible,handle,CACHE};
})(self);
