#!/usr/bin/env node
"use strict";
/* Skripte: hält den erzeugten Block der <script>-Zeilen in index.html aktuell. Quelle ist skripte.json (die Skripte in Ladereihenfolge).
   Aufruf: node tools/skripte.js             schreibt den Block zwischen den Marken in index.html
           node tools/skripte.js --pruefen   Exit 1 und klare Meldung, wenn Block und Liste nicht zusammenpassen oder eine Datei fehlt
           weiterer Schalter: --quelle <Ordner> (Standard: der Ordner über tools/)
   Die Version steht an EINER Stelle: am Link des Stylesheets (<link rel="stylesheet" href="welt.css?v=…">). Der Block übernimmt sie für jedes Skript;
   eine Veröffentlichung zählt sie dort hoch und führt `npm run doku` aus. Gleiche Eingaben ergeben byteweise denselben Block.
   Außerdem geprüft: Jede .js-Datei unter ansicht/ und raeume/ steht in der Liste (damit nichts vergessen wird, weder im Browser noch im Offline-Paket). */
const fs=require('node:fs'),path=require('node:path');

const ANFANG='<!-- skripte:anfang -->',ENDE='<!-- skripte:ende -->';
const ORDNER_MIT_SKRIPTEN=['ansicht','raeume'];

function liste(root){
  let l;
  try{l=JSON.parse(fs.readFileSync(path.join(root,'skripte.json'),'utf8'))}catch(e){throw new Error('skripte.json nicht lesbar: '+e.message)}
  if(!Array.isArray(l)||!l.length||!l.every(s=>typeof s==='string'&&/^[\w][\w./-]*\.js$/.test(s)&&!s.includes('..')))throw new Error('skripte.json: eine nicht leere Liste von Dateinamen (*.js, relativ zum Hauptordner) erwartet');
  const doppelt=l.filter((s,i)=>l.indexOf(s)!==i);
  if(doppelt.length)throw new Error('skripte.json: doppelt eingetragen: '+[...new Set(doppelt)].join(', '));
  return l}

function version(html){ // die eine Stelle: der Link des Stylesheets
  const m=html.match(/<link rel="stylesheet" href="welt\.css\?v=([^"'&\s]+)">/);
  if(!m)throw new Error('index.html: <link rel="stylesheet" href="welt.css?v=…"> nicht gefunden (an ihm steht die Version)');
  return m[1]}

function fehlende(root,l){ // Dateien der Liste, die es nicht gibt, und .js unter ansicht/ und raeume/, die nicht in der Liste stehen
  const aus=l.filter(f=>!fs.existsSync(path.join(root,f))).map(f=>`skripte.json nennt ${f}, die Datei gibt es nicht`);
  const gehe=d=>{
    if(!fs.existsSync(path.join(root,d)))return;
    for(const e of fs.readdirSync(path.join(root,d),{withFileTypes:true})){
      const rel=d+'/'+e.name;
      if(e.isDirectory())gehe(rel);
      else if(e.name.endsWith('.js')&&!l.includes(rel))aus.push(`${rel} fehlt in skripte.json (es würde weder geladen noch ins Offline-Paket aufgenommen)`)}};
  ORDNER_MIT_SKRIPTEN.forEach(gehe);
  return aus}

function block(l,v){
  return[ANFANG,
    '<!-- Erzeugt mit `npm run doku` (tools/skripte.js) aus skripte.json; die Version steht am Link des Stylesheets. Nicht von Hand ändern. -->',
    ...l.map(f=>`<script src="${f}?v=${v}"></script>`),
    ENDE].join('\n')}

function setze(text,b){
  const a=text.indexOf(ANFANG),e=text.indexOf(ENDE);
  if(a<0||e<a)throw new Error(`Marken ${ANFANG} und ${ENDE} nicht gefunden`);
  return text.slice(0,a)+b+text.slice(e+ENDE.length)}

function soll(root){
  const l=liste(root),ist=fs.readFileSync(path.join(root,'index.html'),'utf8');
  let neu;
  try{neu=setze(ist,block(l,version(ist)))}catch(x){throw new Error('index.html: '+x.message)}
  return{ist,neu,probleme:fehlende(root,l)}}

const schreibe=root=>{const s=soll(root);if(s.probleme.length)throw new Error(s.probleme.join('\n'));if(s.ist!==s.neu)fs.writeFileSync(path.join(root,'index.html'),s.neu)};
const meldungen=root=>{const s=soll(root),m=[...s.probleme];if(s.ist!==s.neu)m.push('Block der Skripte in index.html passt nicht zu skripte.json und zur Version am Link des Stylesheets. Bitte `npm run doku` ausführen.');return m};

if(require.main===module){
  const arg=process.argv.slice(2),i=arg.indexOf('--quelle');
  const root=i>=0?path.resolve(arg[i+1]):path.join(__dirname,'..');
  try{
    if(arg.includes('--pruefen')){
      const m=meldungen(root);
      if(m.length){console.error(m.join('\n'));process.exit(1)}
      console.log('Block der Skripte in index.html ist aktuell')}
    else{schreibe(root);console.log('Block der Skripte geschrieben: index.html')}
  }catch(x){console.error(x.message);process.exit(1)}
}
module.exports={liste,version,block,setze,soll,schreibe,meldungen,fehlende,ANFANG,ENDE};
