#!/usr/bin/env node
"use strict";
/* Übersichten der Bilder, zum Prüfen, ob alles zueinander passt (Frisur, Kleidung, Farben, Stil):
     docs/darsteller.html    je Figur alle Standbilder, Bildfolgen und Vorschläge
     docs/gegenstaende.html  Gegenstände, Instrumente, Karten, Oberfläche
     docs/szenen.html        je Raum alle Szenenbilder und Zustände
   Aufruf: node tools/uebersichten.js            schreibt die drei Seiten (läuft in npm run doku mit)
           node tools/uebersichten.js --pruefen  Exit-Code 1, wenn eine Seite nicht zu den Ordnern passt (läuft in npm test mit)
   Die Seiten sind erzeugt: nie von Hand ändern. Ein neues Bild erscheint von selbst, sobald es im Ordner liegt und die Seiten neu erzeugt sind.
   Quellen: img/spieler, img/fig, img/anim, img/gegenstaende, img/instrumente, img/karten, img/celesta, img/ui, img/szenen und
   docs/medien-quellen/kandidaten/<figur>--<name>.jpg (Vorschläge, die noch nicht im Spiel sind). Die Figur ist der Dateiname bis zum ersten Bindestrich;
   eine Bildfolge hat acht Bilder nebeneinander. Die Räume und ihre Bilder kommen aus raeume.js. */
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const BILDER=8; // eine Bildfolge hat acht Bilder nebeneinander, außer den hier genannten
const BILDER_JE={'grischa-kurbeln':16,'grischa-waermen':16,'buch-greift':16,'grischa-orgel-dreht':12,'grischa-orgel-greift':10,'grischa-orgel-laesst-los':12};
const bilderVon=rel=>BILDER_JE[path.basename(rel).replace(/\.[a-z]+$/,'')]||BILDER;
/* Dateien, deren Name mit einem anderen Wort beginnt als die Figur, zu der sie gehören */
const FIGUR_VON={grischa:'drehorgel'};
/* Stimmproben: docs/medien-quellen/stimmproben/stimmproben.json, je Probe {figur,datei,name,beschreibung,text,gewaehlt}; die Aufnahmen liegen im selben Ordner. */
const STIMMEN='docs/medien-quellen/stimmproben';
const stimmproben=()=>{const f=path.join(root,STIMMEN,'stimmproben.json');if(!fs.existsSync(f))return[];const l=JSON.parse(fs.readFileSync(f,'utf8'));for(const e of l)if(!fs.existsSync(path.join(root,STIMMEN,e.datei)))throw new Error('Stimmprobe fehlt: '+e.datei);return l};
const NAMEN={junge:'Junge (Spieler)',maedchen:'Mädchen (Spielerin)',pip:'Pip',tsch:'Tschaikowski',erz:'Erzählerin',nuss:'Nussknacker',koenig:'Mäusekönig',fee:'Zuckerfee',clara:'Clara',drehorgel:'Grischa, der Drehorgelspieler',buch:'Buchhändler'};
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
const tief=ordner=>fs.existsSync(path.join(root,ordner))?fs.readdirSync(path.join(root,ordner),{withFileTypes:true}).flatMap(e=>e.isDirectory()?tief(ordner+'/'+e.name):/\.(webp|jpg|png)$/.test(e.name)?[ordner+'/'+e.name]:[]).sort():[];
const figurVon=rel=>{const f=path.basename(rel).replace(/\.[a-z]+$/,'').split('-')[0];return FIGUR_VON[f]||f};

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
figure.kandidat img{height:auto;width:560px}
figure.breit img{height:auto;width:420px}figure.frei img{height:auto;max-height:260px;width:auto;max-width:min(420px,100%)}
header .seiten a{font-weight:700}header .seiten a[aria-current]{color:var(--fg);text-decoration:none}
figcaption{font-size:.75rem;color:var(--mut);margin-top:.3rem;max-width:16rem;overflow-wrap:anywhere}
.folge{height:260px;background-repeat:no-repeat;background-size:auto 100%;animation:lauf 1s steps(8) infinite}
@keyframes lauf{to{background-position-x:calc(-1*var(--weite))}}
@media (prefers-reduced-motion:reduce){.folge{animation:none}}
.hinweis{color:var(--mut);font-size:.85rem;max-width:60rem}
.stimmen{display:flex;flex-wrap:wrap;gap:.6rem}.stimme{background:var(--kart);border:1px solid var(--lin);border-radius:8px;padding:.5rem .6rem;width:20rem;max-width:100%}.stimme.gewaehlt{border:2px solid var(--acc)}.stimme b{display:block}.stimme small{color:var(--mut);display:block;margin:.1rem 0 .4rem}.stimme audio{width:100%}.stimme q{display:block;font-size:.8rem;color:var(--mut);margin-top:.3rem}
`;

function karte(e){
  const name=path.basename(e.rel),pfad='../'+e.rel.split('/').map(encodeURIComponent).join('/');
  if(e.art==='folge'){
    const n=bilderVon(e.rel),bb=e.b/n,w=Math.round(bb*260/e.h),weite=w*n;
    return`<figure><div class="feld"><div class="folge" role="img" aria-label="${esc(name)}" style="width:${w}px;--weite:${weite}px;background-image:url('${pfad}')${n===BILDER?'':`;animation-duration:${n/8}s;animation-timing-function:steps(${n})`}"></div></div><figcaption>${esc(name)}<br>${n} × ${Math.round(bb)}×${e.h}</figcaption></figure>`}
  return`<figure class="${e.art==='kandidat'?'kandidat':e.art==='szene'?'breit':e.art==='ding'?'frei':''}"><div class="feld"><img src="${pfad}" alt="${esc(name)}" loading="lazy" width="${e.b}" height="${e.h}"></div><figcaption>${esc(name)}<br>${e.b}×${e.h}</figcaption></figure>`}

const SEITEN=[['darsteller','Darsteller'],['gegenstaende','Gegenstände'],['szenen','Szenen']];
const eintrag=(art,rel)=>({art,rel,...masse(path.join(root,rel))});
const teil=(titel,liste)=>liste.length?`<h3>${esc(titel)}</h3><div class="reihe">${liste.map(karte).join('')}</div>`:'';

function seite(id,einleitung,abschnitte){ // abschnitte: [{id,titel,klein,teile:[[Titel,Liste]]}]
  const titel=SEITEN.find(s=>s[0]===id)[1];
  const seiten=SEITEN.map(([d,t])=>`<a href="${d}.html"${d===id?' aria-current="page"':''}>${esc(t)}</a>`).join('');
  const nav=abschnitte.map(a=>`<a href="#${esc(a.id)}">${esc(a.titel)}</a>`).join('');
  const inhalt=abschnitte.map(a=>`<section id="${esc(a.id)}"><h2>${esc(a.titel)} <small>${esc(a.klein)}</small></h2>${a.teile.map(([t,l])=>teil(t,l)).join('')}${a.dazu||''}</section>`).join('\n');
  return`<!doctype html>\n<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow, noarchive"><title>${esc(titel)} · Tschaikowsky-Abenteuer</title>\n<style>${CSS}</style></head>\n<body>\n<header><span class="seiten">${seiten}</span><nav aria-label="Abschnitte">${nav}</nav></header>\n<main>\n<p class="hinweis">${einleitung} Erzeugt mit <code>npm run doku</code> aus den Bildordnern; nicht von Hand ändern.</p>\n${inhalt}\n</main></body></html>\n`}

const zahl=n=>`${n} ${n===1?'Datei':'Dateien'}`;

const stimmen=l=>l.length?`<h3>Stimmproben</h3><div class="stimmen">${l.map(p=>`<div class="stimme${p.gewaehlt?' gewaehlt':''}"><b>${esc(p.name)}${p.gewaehlt?' (gewählt)':''}</b><small>${esc(p.beschreibung||'')}</small><audio controls preload="none" src="../${STIMMEN}/${encodeURIComponent(p.datei)}"></audio>${p.text?`<q>${esc(p.text)}</q>`:''}</div>`).join('')}</div>`:'';

function darsteller(){
  const proben=stimmproben();
  return seite('darsteller','Alle Bilder und Bildfolgen je Figur, zum Prüfen, ob sie zueinander passen. Standbilder und Bildfolgen sind gleich hoch dargestellt (nicht im Maßstab des Spiels). Figuren, die fest in ein Szenenbild gemalt sind, fehlen hier.',
    sammle().map(([id,l])=>({id,titel:NAMEN[id]||id,klein:`${id}, ${zahl(l.length)}`,dazu:stimmen(proben.filter(p=>p.figur===id)),teile:[['Standbilder',l.filter(e=>e.art==='bild')],['Bildfolgen',l.filter(e=>e.art==='folge')],['Vorschläge, noch nicht im Spiel',l.filter(e=>e.art==='kandidat')]]})))}

function gegenstaende(){
  const gruppen=[['gegenstaende','Gegenstände der Tasche','img/gegenstaende'],['instrumente','Instrumente','img/instrumente'],['karten','Karten','img/karten'],['celesta','Celesta','img/celesta'],['ui','Oberfläche','img/ui']];
  const ab=gruppen.map(([id,titel,ordner])=>{const l=tief(ordner).map(r=>eintrag('ding',r));return{id,titel,klein:`${ordner}, ${zahl(l.length)}`,teile:[['Bilder',l]]}});
  const folgen=liste('img/anim',n=>!/^pip-/.test(n)).map(r=>eintrag('folge',r));
  if(folgen.length)ab.push({id:'folgen',titel:'Bildfolgen von Dingen',klein:`img/anim, ${zahl(folgen.length)}`,teile:[['Bildfolgen',folgen]]});
  return seite('gegenstaende','Alle Gegenstände, Instrumente, Karten und Bilder der Oberfläche.',ab.filter(a=>a.teile.some(t=>t[1].length)))}

function szenen(){
  const{RAEUME}=require(path.join(root,'raeume.js'));
  const alle=tief('img/szenen'),frei=new Set(alle),ab=[];
  for(const[id,r]of Object.entries(RAEUME)){
    const text=JSON.stringify(r),l=alle.filter(rel=>text.includes(rel)||(rel.includes('/loge-buehne/')&&id==='loge'));
    if(!l.length)continue;
    /* Zustände, die der Raum nicht als Pfad nennt (er setzt sie im Code zusammen), gehören zu dem Raum, dessen Grundbild ihr Name fortsetzt (markt-spielt.jpg zu markt.jpg). */
    const stamm=r.bild?r.bild.replace(/\.[a-z]+$/,'')+'-':null;
    if(stamm)for(const rel of alle)if(rel.startsWith(stamm)&&!l.includes(rel)&&!alle.some(a=>a!==r.bild&&a.replace(/\.[a-z]+$/,'')+'-'!==stamm&&rel.startsWith(a.replace(/\.[a-z]+$/,'')+'-')&&a.length>r.bild.length&&Object.values(RAEUME).some(q=>q.bild===a)))l.push(rel);
    l.forEach(rel=>frei.delete(rel));
    const haupt=l.filter(rel=>rel===r.bild),rest=l.filter(rel=>rel!==r.bild);
    ab.push({id,titel:r.titel||id,klein:`${id}, ${zahl(l.length)}`,teile:[['Grundbild',haupt.map(x=>eintrag('szene',x))],['Zustände und Teile',rest.map(x=>eintrag('szene',x))]]})}
  if(frei.size)ab.push({id:'ohne-raum',titel:'In keinem Raum verwendet',klein:zahl(frei.size),teile:[['Bilder',[...frei].map(x=>eintrag('szene',x))]]});
  const alt=liste('img',n=>/^(szene\d|karte|portraet)/.test(n)).map(x=>eintrag('szene',x));
  if(alt.length)ab.push({id:'kapitelreise',titel:'Bisherige Kapitelreise',klein:`img, ${zahl(alt.length)}`,teile:[['Bilder',alt]]});
  return seite('szenen','Alle Szenenbilder je Raum, mit ihren Zuständen. Ein Bild, das mehrere Räume verwenden, steht bei jedem dieser Räume.',ab)}

const baue=()=>({'darsteller.html':darsteller(),'gegenstaende.html':gegenstaende(),'szenen.html':szenen()});

if(require.main===module){
  const seiten=baue(),pruefen=process.argv.includes('--pruefen');
  let alt=0;
  for(const[name,html]of Object.entries(seiten)){
    const ziel=path.join(root,'docs',name);
    if(pruefen){if(!fs.existsSync(ziel)||fs.readFileSync(ziel,'utf8')!==html){alt++;console.error(`docs/${name} ist veraltet: npm run doku ausführen`)}}
    else fs.writeFileSync(ziel,html)}
  if(pruefen){if(alt)process.exit(1);console.log('Übersichten der Bilder sind aktuell (Darsteller, Gegenstände, Szenen).')}
  else console.log('Übersichten: '+Object.entries(seiten).map(([n,h])=>`docs/${n} ${(h.length/1024).toFixed(0)} KB`).join(', '))}
module.exports={baue,sammle,masse};
