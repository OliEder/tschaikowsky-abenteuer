#!/usr/bin/env node
"use strict";
/* Darsteller-Seite: docs/darsteller.html zeigt je Figur alle ihre Bilder und Bildfolgen nebeneinander, damit man prüfen kann, ob sie zueinander passen
   (Frisur, Kleidung, Farben, Größe). Aufruf: npm run darsteller (oder node tools/darsteller.js). Die Seite ist erzeugt: nie von Hand ändern.
   Quellen: img/spieler, img/fig (Standbilder), img/anim/spieler, img/anim/fig, img/anim (Bildfolgen, 8 Bilder nebeneinander) und
   docs/medien-quellen/kandidaten/<figur>--<name>.jpg (Vorschläge, die noch nicht im Spiel sind). Die Figur ist der Dateiname bis zum ersten Bindestrich. */
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const BILDER=8; // jede Bildfolge hat acht Bilder nebeneinander
const NAMEN={junge:'Junge (Spieler)',maedchen:'Mädchen (Spielerin)',pip:'Pip',tsch:'Tschaikowski',nuss:'Nussknacker',koenig:'Mäusekönig',fee:'Zuckerfee',clara:'Clara',drehorgel:'Drehorgelspieler'};
const VORN=['maedchen','junge','pip'];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* Breite und Höhe einer Bilddatei aus dem Kopf lesen (WebP: VP8, VP8L, VP8X; JPEG: SOF-Abschnitt; PNG: IHDR). */
function masse(datei){
  const b=fs.readFileSync(datei);
  if(b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'){
    const art=b.toString('ascii',12,16);
    if(art==='VP8X')return{b:1+b.readUIntLE(24,3),h:1+b.readUIntLE(27,3)};
    if(art==='VP8L'){const n=b.readUInt32LE(21);return{b:1+(n&0x3fff),h:1+((n>>14)&0x3fff)}}
    if(art==='VP8 ')return{b:b.readUInt16LE(26)&0x3fff,h:b.readUInt16LE(28)&0x3fff}}
  if(b[0]===0x89&&b.toString('ascii',1,4)==='PNG')return{b:b.readUInt32BE(16),h:b.readUInt32BE(20)};
  if(b[0]===0xff&&b[1]===0xd8){
    let i=2;
    while(i<b.length){
      if(b[i]!==0xff){i++;continue}
      const m=b[i+1];
      if(m>=0xc0&&m<=0xcf&&m!==0xc4&&m!==0xc8&&m!==0xcc)return{b:b.readUInt16BE(i+7),h:b.readUInt16BE(i+5)};
      i+=2+b.readUInt16BE(i+2)}}
  throw new Error('Maße nicht lesbar: '+datei)}

const liste=(ordner,filter=()=>true)=>fs.existsSync(path.join(root,ordner))?fs.readdirSync(path.join(root,ordner)).filter(n=>/\.(webp|jpg|png)$/.test(n)&&filter(n)).sort().map(n=>ordner+'/'+n):[];
const figurVon=rel=>path.basename(rel).replace(/\.[a-z]+$/,'').split('-')[0];

function sammle(){
  const figuren=new Map();
  const zu=(figur,eintrag)=>{if(!figuren.has(figur))figuren.set(figur,[]);figuren.get(figur).push(eintrag)};
  for(const rel of[...liste('img/spieler'),...liste('img/fig')])zu(figurVon(rel),{art:'bild',rel,...masse(path.join(root,rel))});
  for(const rel of[...liste('img/anim/spieler'),...liste('img/anim/fig'),...liste('img/anim',n=>/^pip-/.test(n))])zu(figurVon(rel),{art:'folge',rel,...masse(path.join(root,rel))});
  for(const rel of liste('docs/medien-quellen/kandidaten',n=>n.includes('--')))zu(path.basename(rel).split('--')[0],{art:'kandidat',rel,...masse(path.join(root,rel))});
  const rang=f=>VORN.includes(f)?VORN.indexOf(f):VORN.length;
  return[...figuren.entries()].sort((a,b)=>rang(a[0])-rang(b[0])||a[0].localeCompare(b[0]))}

const CSS=`
:root{color-scheme:light dark;--bg:#e9e6df;--fg:#222;--mut:#5f5f5f;--lin:#cfc9bc;--kart:#f7f5f0;--feld:#8a929b;--acc:#2f5597}
@media (prefers-color-scheme:dark){:root{--bg:#15171b;--fg:#e8e6e1;--mut:#a7adb4;--lin:#30343b;--kart:#1c1f24;--feld:#59616b;--acc:#9ab7ff}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
header{position:sticky;top:0;z-index:2;background:var(--kart);border-bottom:1px solid var(--lin);padding:.5rem .8rem}
header b{margin-right:.8rem}header nav{display:inline}header a{color:var(--acc);margin-right:.7rem;white-space:nowrap;display:inline-block}
main{padding:0 .8rem 4rem}section{scroll-margin-top:5rem}
h2{font-size:1.2rem;margin:1.6rem 0 .2rem;padding-top:.8rem;border-top:1px solid var(--lin)}h2 small{font-weight:400;color:var(--mut);font-size:.85rem}
h3{font-size:.85rem;margin:.9rem 0 .3rem;color:var(--mut);text-transform:uppercase;letter-spacing:.06em}
.reihe{display:flex;flex-wrap:wrap;gap:.6rem;align-items:flex-end}
figure{margin:0;background:var(--kart);border:1px solid var(--lin);border-radius:8px;padding:.4rem;max-width:100%}
figure .feld{background:var(--feld);border-radius:4px;display:flex;align-items:flex-end;justify-content:center;overflow:hidden}
figure img{display:block;height:260px;width:auto;max-width:100%}
figure.kandidat img{height:auto;width:min(560px,100%)}
figcaption{font-size:.75rem;color:var(--mut);margin-top:.3rem;max-width:16rem;overflow-wrap:anywhere}
.folge{height:260px;background-repeat:no-repeat;background-size:auto 100%;animation:lauf 1s steps(${BILDER}) infinite}
@keyframes lauf{to{background-position-x:calc(-1*var(--weite))}}
@media (prefers-reduced-motion:reduce){.folge{animation:none}}
.hinweis{color:var(--mut);font-size:.85rem;max-width:60rem}
`;

function karte(e){
  const name=path.basename(e.rel),pfad='../'+e.rel.split('/').map(encodeURIComponent).join('/');
  if(e.art==='folge'){
    const bb=e.b/BILDER,w=Math.round(bb*260/e.h),weite=w*BILDER;
    return`<figure><div class="feld"><div class="folge" role="img" aria-label="${esc(name)}" style="width:${w}px;--weite:${weite}px;background-image:url('${pfad}')"></div></div><figcaption>${esc(name)}<br>${BILDER} × ${Math.round(bb)}×${e.h}</figcaption></figure>`}
  return`<figure class="${e.art==='kandidat'?'kandidat':''}"><div class="feld"><img src="${pfad}" alt="${esc(name)}" loading="lazy" width="${e.b}" height="${e.h}"></div><figcaption>${esc(name)}<br>${e.b}×${e.h}</figcaption></figure>`}

function baue(){
  const figuren=sammle();
  const teil=(titel,liste)=>liste.length?`<h3>${titel}</h3><div class="reihe">${liste.map(karte).join('')}</div>`:'';
  const abschnitte=figuren.map(([id,l])=>`<section id="${esc(id)}"><h2>${esc(NAMEN[id]||id)} <small>${esc(id)}, ${l.length} ${l.length===1?'Datei':'Dateien'}</small></h2>${teil('Standbilder',l.filter(e=>e.art==='bild'))}${teil('Bildfolgen',l.filter(e=>e.art==='folge'))}${teil('Vorschläge, noch nicht im Spiel',l.filter(e=>e.art==='kandidat'))}</section>`).join('\n');
  const nav=figuren.map(([id])=>`<a href="#${esc(id)}">${esc(NAMEN[id]||id)}</a>`).join('');
  return`<!doctype html>\n<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow, noarchive"><title>Darsteller · Tschaikowsky-Abenteuer</title>\n<style>${CSS}</style></head>\n<body>\n<header><b>Darsteller</b><nav aria-label="Figuren">${nav}</nav></header>\n<main>\n<p class="hinweis">Alle Bilder und Bildfolgen je Figur, zum Prüfen, ob sie zueinander passen. Standbilder und Bildfolgen sind gleich hoch dargestellt (nicht im Maßstab des Spiels). Erzeugt mit <code>npm run darsteller</code> aus den Ordnern <code>img/spieler</code>, <code>img/fig</code>, <code>img/anim</code> und <code>docs/medien-quellen/kandidaten</code>; nicht von Hand ändern. Figuren, die fest in ein Szenenbild gemalt sind, fehlen hier.</p>\n${abschnitte}\n</main></body></html>\n`}

if(require.main===module){
  const ziel=path.join(root,'docs','darsteller.html'),html=baue();
  fs.writeFileSync(ziel,html);
  console.log(`docs/darsteller.html: ${sammle().length} Figuren, ${(html.length/1024).toFixed(0)} KB`)}
module.exports={baue,sammle,masse};
