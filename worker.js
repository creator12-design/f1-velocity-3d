// Generated per build. A new worker waits for old tabs to close before cleanup.
const root=new URL(self.registration.scope)
const prefix='velocity:'+root.pathname+':'
const version=prefix+'__VERSION__'
const files=__FILES__
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version)
 try{await cache.addAll(files.map(f=>new Request(new URL(f,root),{cache:'reload'})))}
 catch(error){await caches.delete(version);throw error}
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==version)await caches.delete(name)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url)
 if(req.method!=='GET'||url.origin!==root.origin||!url.pathname.startsWith(root.pathname))return
 const file=url.pathname.slice(root.pathname.length)||'index.html'
 if(!files.includes(file))return
 event.respondWith((async()=>{
  const response=await (await caches.open(version)).match(new URL(file,root))
  if(!response)return fetch(req)
  const range=req.headers.get('range')?.match(/^bytes=(\d+)-(\d*)$/)
  if(!range)return response
  const blob=await response.blob(),from=+range[1],end=range[2]?Math.min(blob.size,+range[2]+1):blob.size
  if(from>=end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+blob.size}})
  return new Response(blob.slice(from,end,blob.type),{status:206,headers:{
   'Content-Type':blob.type,'Content-Length':end-from,'Accept-Ranges':'bytes','Content-Range':'bytes '+from+'-'+(end-1)+'/'+blob.size
  }})
 })())
})
