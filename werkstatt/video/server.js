"use strict";
/* Kleiner Server nur mit der Standardbibliothek: liefert den Ordner, in dem er gestartet wird, mit Bereichsantworten (Range, 206), wie Safari sie für Videos verlangt.
   Start im Projektordner:  node werkstatt/video/server.js [Port]   (Standard 8005, gebunden an 0.0.0.0) */
const http=require('http'),fs=require('fs'),path=require('path');
const WURZEL=process.cwd(),PORT=+process.argv[2]||8005;
const ART={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.mp4':'video/mp4','.webm':'video/webm','.mp3':'audio/mpeg','.wav':'audio/wav','.webmanifest':'application/manifest+json'};
http.createServer((q,a)=>{
  let p;try{p=decodeURIComponent(new URL(q.url,'http://x').pathname)}catch(e){a.writeHead(400);return a.end()}
  let f=path.join(WURZEL,p);if(!f.startsWith(WURZEL)){a.writeHead(403);return a.end()}
  fs.stat(f,(e,s)=>{
    if(!e&&s.isDirectory()){f=path.join(f,'index.html');return fs.stat(f,(e2,s2)=>e2?(a.writeHead(404),a.end('nicht gefunden')):senden(q,a,f,s2))}
    if(e)return a.writeHead(404,{'Content-Type':'text/plain'}),a.end('nicht gefunden');
    senden(q,a,f,s)})
}).listen(PORT,'0.0.0.0',()=>console.log('http://localhost:'+PORT+'/werkstatt/video/'));
function senden(q,a,f,s){
  const kopf={'Content-Type':ART[path.extname(f)]||'application/octet-stream','Accept-Ranges':'bytes','Cache-Control':'no-cache'};
  const r=q.headers.range,L=s.size;
  if(r){
    const m=/^bytes=(\d*)-(\d*)$/.exec(r);
    if(m&&(m[1]||m[2])){
      const x=m[1]?+m[1]:Math.max(0,L-+m[2]),y=m[1]&&m[2]?Math.min(+m[2],L-1):L-1;
      if(x>=L||y<x){a.writeHead(416,{'Content-Range':'bytes */'+L});return a.end()}
      a.writeHead(206,{...kopf,'Content-Range':`bytes ${x}-${y}/${L}`,'Content-Length':y-x+1});
      return q.method==='HEAD'?a.end():fs.createReadStream(f,{start:x,end:y}).pipe(a)}}
  a.writeHead(200,{...kopf,'Content-Length':L});
  if(q.method==='HEAD')return a.end();
  fs.createReadStream(f).pipe(a)}
