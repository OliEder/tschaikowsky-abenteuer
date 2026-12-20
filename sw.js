const VERSION='401b38312c48';
/* Service Worker: legt das Grundpaket beim Installieren in den Speicher und bedient danach alles von dort.
   Das Musikpaket (Speicher "nuss-musik") füllt die Seite selbst (offline.js). Die Zeile VERSION trägt tools/paket.js ein. */
const GRUND='nuss-grund-'+VERSION,MUSIK='nuss-musik';
const melden=async m=>{try{for(const c of await self.clients.matchAll({includeUncontrolled:true}))c.postMessage(m)}catch(e){}};

if(typeof self!=='undefined'&&self.addEventListener){
  self.addEventListener('install',e=>e.waitUntil((async()=>{
    try{
      const p=await (await fetch('paket.json',{cache:'no-store'})).json();
      const c=await caches.open(GRUND),liste=[...p.grund,'paket.json'];
      const alt=await alterSpeicher();
      let n=0;
      for(const f of liste){
        /* unverändert (gleiche Prüfsumme wie im alten Speicher): übernehmen statt neu laden */
        const da=alt&&unveraendert(alt.summen,p.summen,f)?await alt.c.match(f):null;
        if(da)await c.put(f,da);
        else{
          const r=await fetch(f,{cache:'reload'});
          if(!r.ok||r.redirected)throw new Error(f+' ('+(r.redirected?'umgeleitet':r.status)+')');
          await c.put(f,r)}
        n++;
        if(n%10===0||n===liste.length)await melden({typ:'grund',n,von:liste.length})}
    }catch(err){await melden({typ:'fehler',text:String(err.message||err)});throw err}
  })()));

  self.addEventListener('activate',e=>e.waitUntil((async()=>{
    for(const k of await caches.keys())if(k.startsWith('nuss-grund-')&&k!==GRUND)await caches.delete(k);
    await self.clients.claim();
  })()));

  /* Die Seite bittet darum, sofort zu wechseln (Knopf „Jetzt aktualisieren“): die wartende Fassung übernimmt */
  self.addEventListener('message',e=>{if(e.data&&e.data.typ==='jetzt')self.skipWaiting()});

  self.addEventListener('fetch',e=>{
    const r=e.request;
    if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
    e.respondWith(bedienen(r))});
}

/* rein: Darf die Datei aus dem alten Speicher übernommen werden? Nur wenn beide Fassungen eine Prüfsumme nennen und sie gleich ist. paket.json selbst wird immer neu geladen. */
function unveraendert(alt,neu,f){return!!(alt&&neu&&f!=='paket.json'&&typeof neu[f]==='string'&&neu[f]&&alt[f]===neu[f])}
/* Der Speicher der vorigen Fassung samt den Prüfsummen seiner paket.json; null, wenn es keinen gibt oder er noch keine Prüfsummen kennt */
async function alterSpeicher(){
  try{
    for(const k of await caches.keys()){
      if(!k.startsWith('nuss-grund-')||k===GRUND)continue;
      const c=await caches.open(k),r=await c.match('paket.json');if(!r)continue;
      const p=await r.json();if(p&&p.summen)return{c,summen:p.summen}}
  }catch(e){}
  return null}

/* Adresse mit "/" am Ende ist die Startseite; ?v=… wird beim Abgleich ignoriert */
async function suche(r){
  const u=new URL(r.url),ziel=u.pathname.endsWith('/')?new Request(u.origin+u.pathname+'index.html'):r;
  for(const name of[GRUND,MUSIK]){
    const t=await (await caches.open(name)).match(ziel,{ignoreSearch:true});
    if(t)return t}
  return null}

/* rein: Range-Kopf auswerten. null = ignorieren (ganze Datei, Status 200), {status:416} = nicht erfüllbar, sonst {a,b} (beide inklusive) */
function bereich(kopf,L){
  const m=typeof kopf==='string'&&kopf.match(/^bytes=(\d*)-(\d*)$/);
  if(!m||(!m[1]&&!m[2])||(m[1]&&m[2]&&+m[2]<+m[1]))return null;
  const a=m[1]?+m[1]:Math.max(0,L-+m[2]),b=m[1]&&m[2]?Math.min(+m[2],L-1):L-1;
  if(a>=L)return{status:416};
  return{a,b}}

/* Safari verlangt bei Audio Teilantworten (Range). Hier aus dem Speicher geschnitten. */
async function bedienen(r){
  const t=await suche(r).catch(()=>null);
  if(!t)return fetch(r).catch(()=>new Response('Offline: nicht im Speicher',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}}));
  const kopf=r.headers.get('range');
  if(!kopf)return t;
  const buf=await t.clone().arrayBuffer(),L=buf.byteLength,z=bereich(kopf,L);
  if(!z)return t;
  if(z.status)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+L}});
  return new Response(buf.slice(z.a,z.b+1),{status:206,statusText:'Partial Content',headers:{
    'Content-Type':t.headers.get('Content-Type')||'application/octet-stream',
    'Content-Range':`bytes ${z.a}-${z.b}/${L}`,'Content-Length':String(z.b-z.a+1)}})}

if(typeof module!=='undefined')module.exports={bereich,unveraendert};
