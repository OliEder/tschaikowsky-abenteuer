#!/usr/bin/env node
"use strict";
/* Übersicht aller Test- und Dokuseiten: erzeugt docs/index.html.
   Gesammelt wird aus dem Ordner, nicht von Hand: das Spiel, die Werkstattseiten (werkstatt/<name>/index.html, Titel aus <title>),
   die Übersichten und Dokumente unter docs/ (HTML und Markdown), das Inventar und die Skizzen.
   Aufruf: node tools/seiten.js (schreibt), node tools/seiten.js --pruefen (Exit 1, wenn docs/index.html veraltet ist).
   Die Seite ist nicht für Suchmaschinen (noindex, nofollow, noarchive) und kommt ohne fremde Anfragen aus. */
const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const ZIEL='docs/index.html';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const lies=rel=>fs.readFileSync(path.join(root,rel),'utf8');
const gibt=rel=>fs.existsSync(path.join(root,rel));
const dateien=(ordner,endung)=>gibt(ordner)?fs.readdirSync(path.join(root,ordner)).filter(n=>n.endsWith(endung)).sort().map(n=>ordner+'/'+n):[];
const titelHtml=rel=>{const m=lies(rel).match(/<title>([^<]*)<\/title>/i);return m?m[1].replace(/\s*[·–-]\s*Tschaikowsky-Abenteuer\s*$/,'').trim():path.basename(rel)};
const titelMd=rel=>{const m=lies(rel).match(/^#\s+(.+)$/m);return m?m[1].trim():path.basename(rel)};

/* Kurze Erklärung je Seite; was hier fehlt, bekommt nur seinen Titel. Schlüssel: Pfad ab dem Wurzelordner. */
const WOZU={
 'index.html':'Das Spiel selbst.',
 'rechtliches.html':'Impressum und Datenschutzhinweis.',
 'werkstatt/index.html':'Einstieg in die Werkstatt: Mechaniken, die außerhalb des Spiels erprobt werden.',
 'werkstatt/spiele/index.html':'Jede Aufgabe und jedes Rätsel des Spiels direkt starten (verrät Lösungen).',
 'werkstatt/takt/index.html':'Notenspiel und „Kurbeln im Takt“ mit allen Einstellungen (Begleitung, Klick, Platz je Note).',
 'werkstatt/fassungen/index.html':'Die Stücke als einfache und Profi-Fassung sehen, hören und spielen.',
 'werkstatt/harfe/index.html':'Harfe stimmen über die Spannung.',
 'werkstatt/puzzle/index.html':'Notenblatt-Puzzle mit gerissenen Teilen.',
 'werkstatt/ebenen/index.html':'Bildebenen mit Tiefe: Figuren vor und hinter Teilen der Szene.',
 'werkstatt/atmen/index.html':'Ruhebewegung der Figuren: Atmen im Code.',
 'werkstatt/leistung/index.html':'Leistung auf diesem Gerät messen: Bildrate mit den Effekten des Spiels, Verzögerung des Tons.',
 'werkstatt/video/index.html':'Video-Probe zum Einrollen des Plakats.',
 'werkstatt/plakat/index.html':'Probe zur Plakattafel.',
 'docs/darsteller.html':'Alle Bilder und Bildfolgen je Figur, mit Stimmproben.',
 'docs/gegenstaende.html':'Gegenstände, Instrumente, Karten, Bilder der Oberfläche.',
 'docs/szenen.html':'Alle Szenenbilder.',
 'docs/drehbuch.html':'Alle Texte des Spiels in der Reihenfolge der Geschichte (verrät Lösungen).',
 'docs/galerie.html':'Bildmaterial der ersten Wellen.',
 'docs/entscheidungen.md':'Entscheidungen des Auftraggebers mit Datum.',
 'docs/medien.md':'Herkunft und Lizenzen von Bildern und Aufnahmen.',
 'docs/kosten.md':'Verbrauch an Credits und Tokens.',
 'docs/drehbuch.md':'Das Drehbuch als Text.',
 'docs/inventar/README.md':'Einstieg ins Inventar: was es schon gibt und wo es benutzt wird.'};

function sammle(){
  const von=(rel,titel)=>({rel,titel,wozu:WOZU[rel]||''});
  const html=rel=>von(rel,titelHtml(rel)),md=rel=>von(rel,titelMd(rel));
  const werkstatt=(gibt('werkstatt')?fs.readdirSync(path.join(root,'werkstatt'),{withFileTypes:true}):[])
    .filter(e=>e.isDirectory()&&gibt('werkstatt/'+e.name+'/index.html')).map(e=>'werkstatt/'+e.name+'/index.html').sort();
  return[
   {titel:'Spiel',seiten:['index.html','rechtliches.html'].filter(gibt).map(html)},
   {titel:'Werkstatt: zum Ausprobieren',seiten:[...(gibt('werkstatt/index.html')?['werkstatt/index.html']:[]),...werkstatt].map(html)},
   {titel:'Übersichten der Bilder und Texte',seiten:dateien('docs','.html').filter(r=>r!==ZIEL).map(html)},
   {titel:'Inventar',seiten:dateien('docs/inventar','.md').sort((a,b)=>(b.endsWith('README.md'))-(a.endsWith('README.md'))||a.localeCompare(b)).map(md)},
   {titel:'Dokumente',seiten:dateien('docs','.md').map(md)},
   {titel:'Stand je Strang',seiten:dateien('docs/arbeit','.md').map(md)},
   {titel:'Skizzen',seiten:dateien('docs/skizzen','.html').map(html)}].filter(a=>a.seiten.length)}

/* Adresse einer Seite von docs/index.html aus */
const adresse=rel=>rel.startsWith('docs/')?rel.slice(5):'../'+(rel==='index.html'?'':rel).replace(/index\.html$/,'');

function seite(){
  const ab=sammle();
  const teil=a=>`<section><h2>${esc(a.titel)}</h2><ul>${a.seiten.map(s=>`<li><a href="${esc(adresse(s.rel)||'../')}">${esc(s.titel)}</a>${s.wozu?`<span> ${esc(s.wozu)}</span>`:''}<code>${esc(s.rel)}</code></li>`).join('')}</ul></section>`;
  return`<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow, noarchive"><title>Test- und Dokuseiten · Tschaikowsky-Abenteuer</title>
<style>
:root{color-scheme:light dark;--bg:#fbfaf7;--fg:#222;--mut:#5f5f5f;--lin:#e2ddd2;--acc:#2f5597;--kart:#fff}
@media (prefers-color-scheme:dark){:root{--bg:#15171b;--fg:#e8e6e1;--mut:#a7adb4;--lin:#30343b;--acc:#9ab7ff;--kart:#1c1f24}}
*{box-sizing:border-box}html{touch-action:manipulation}
body{margin:0;background:var(--bg);color:var(--fg);font:17px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:60rem;margin:0 auto;padding:1rem 1rem 4rem}
h1{font-size:1.5rem;margin:1rem 0 .2rem}h2{font-size:1.1rem;margin:1.8rem 0 .4rem;padding-top:.7rem;border-top:1px solid var(--lin)}
p{color:var(--mut);margin:.2rem 0 0}
ul{list-style:none;margin:0;padding:0;display:grid;gap:.4rem}
li{background:var(--kart);border:1px solid var(--lin);border-radius:8px;padding:.5rem .7rem}
a{color:var(--acc);font-weight:700}li span{color:var(--fg)}
code{display:block;color:var(--mut);font-size:.78rem;overflow-wrap:anywhere}
</style></head>
<body><main>
<h1>Test- und Dokuseiten</h1>
<p>Erzeugt von <code style="display:inline">tools/seiten.js</code> aus dem Ordner (<code style="display:inline">npm run doku</code>). Nicht für Suchmaschinen. Markdown-Dateien zeigt der Browser als Text.</p>
${ab.map(teil).join('\n')}
</main></body></html>
`}

if(require.main===module){
  const neu=seite(),ziel=path.join(root,ZIEL);
  if(process.argv.includes('--pruefen')){
    if(!fs.existsSync(ziel)||fs.readFileSync(ziel,'utf8')!==neu){console.error(ZIEL+' ist veraltet: npm run doku ausführen');process.exit(1)}
    console.log('Übersicht der Test- und Dokuseiten ist aktuell.')}
  else{fs.writeFileSync(ziel,neu);console.log(ZIEL+' geschrieben ('+sammle().reduce((n,a)=>n+a.seiten.length,0)+' Seiten).')}}
module.exports={sammle,seite,adresse,ZIEL};
