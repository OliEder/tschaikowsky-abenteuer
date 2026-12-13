const VERSION='dev';
/* Service Worker: legt das Grundpaket beim Installieren in den Speicher und bedient danach alles von dort.
   Das Musikpaket (Speicher "nuss-musik") füllt die Seite selbst (offline.js). Die Zeile VERSION trägt tools/paket.js ein. */
const GRUND='nuss-grund-'+VERSION,MUSIK='nuss-musik';
const melden=async m=>{for(const c of await self.clients.matchAll({includeUncontrolled:true}))c.postMessage(m)};

self.addEventListener('install',e=>e.waitUntil((async()=>{
  try{
    const p=await (await fetch('paket.json',{cache:'no-store'})).json();
    const c=await caches.open(GRUND),liste=[...p.grund,'paket.json'];
    let n=0;
    for(const f of liste){
      const r=await fetch(f,{cache:'reload'});
      if(!r.ok)throw new Error(f+' ('+r.status+')');
      await c.put(f,r);n++;
      if(n%10===0||n===liste.length)melden({typ:'grund',n,von:liste.length})}
  }catch(err){melden({typ:'fehler',text:String(err.message||err)});throw err}
})()));

self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('nuss-grund-')&&k!==GRUND)await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(bedienen(r))});

/* Adresse mit "/" am Ende ist die Startseite; ?v=… wird beim Abgleich ignoriert */
async function suche(r){
  const u=new URL(r.url),ziel=u.pathname.endsWith('/')?new Request(u.origin+u.pathname+'index.html'):r;
  for(const name of[GRUND,MUSIK]){
    const t=await (await caches.open(name)).match(ziel,{ignoreSearch:true});
    if(t)return t}
  return null}

/* Safari verlangt bei Audio Teilantworten (Range). Hier aus dem Speicher geschnitten. */
async function bedienen(r){
  const t=await suche(r);
  if(!t)return fetch(r).catch(()=>new Response('Offline: nicht im Speicher',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}}));
  const range=r.headers.get('range'),m=range&&range.match(/^bytes=(\d*)-(\d*)$/);
  if(!m||(!m[1]&&!m[2]))return t;
  const buf=await t.arrayBuffer(),L=buf.byteLength;
  const a=m[1]?+m[1]:Math.max(0,L-+m[2]),b=m[1]&&m[2]?Math.min(+m[2],L-1):L-1;
  if(a>=L)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+L}});
  return new Response(buf.slice(a,b+1),{status:206,statusText:'Partial Content',headers:{
    'Content-Type':t.headers.get('Content-Type')||'application/octet-stream',
    'Content-Range':`bytes ${a}-${b}/${L}`,'Content-Length':String(b-a+1)}})}
