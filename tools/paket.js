#!/usr/bin/env node
/* Erzeugt paket.json (Dateilisten und Größen von Grund- und Musikpaket) und trägt die Version in sw.js ein.
   Aufruf: npm run paket           schreibt paket.json und sw.js (prüft sw.js zuerst, bei Fehler wird nichts geschrieben)
           npm run pruefe:paket    prüft nur, ob beides zum Ordnerinhalt passt (Exit 1 sonst); andere Argumente: Exit 2
   Nach jeder Änderung an Code, Bildern oder Aufnahmen neu ausführen. Nach einem Merge nie von Hand auflösen, sondern neu erzeugen. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const{liste}=require('./skripte.js');

const FEST=['index.html','welt.css','manifest.webmanifest','rechtliches.html']; // dazu kommen die Skripte aus skripte.json (Quelle der Liste; so geht keine Teildatei vergessen)
const wurzel=root=>[...FEST,...liste(root)];
const ORDNER=['audio/vo','audio/instr','audio/nk','audio/stuecke','audio/spiel','audio/atmo','img']; // audio/stuecke: Musik der Spielwelt samt zeiten.json
const MUSIK='audio/nk/ganz'; // gehört zum Musikpaket, nicht zum Grundpaket, und ist freiwillig
/* Noch nicht im Spiel verwendet und deshalb nicht im Paket (rund 7 MB): die Ruhebewegungen der Figuren (img/anim/fig/*-ruhe.webp, img/anim/spieler/*-ruhe.webp).
   Die Laufstreifen (…-lauf-<richtung>.webp) zeigt die Darstellung (ansicht/figuren.js) und sie gehören ins Paket. Sobald die Ruhebewegungen gezeigt werden, hier streichen
   (vorher auf Spielgröße verkleinern, siehe docs/medien.md). */
const NICHT_IM_PAKET=rel=>/^img\/anim\/(fig|spieler)\/.*-ruhe\.webp$/.test(rel);

function dateien(root,ordner){
  const aus=[];
  const gehe=d=>{
    for(const e of fs.readdirSync(path.join(root,d),{withFileTypes:true})){
      const rel=d+'/'+e.name;
      if(e.name.startsWith('.'))continue;
      if(e.isDirectory()){if(rel!==MUSIK)gehe(rel)}
      else if(e.isFile()&&!NICHT_IM_PAKET(rel))aus.push(rel)}};
  gehe(ordner);
  return aus.sort()}

function baue(root){
  const WURZEL=wurzel(root);
  for(const p of[...WURZEL,...ORDNER])if(!fs.existsSync(path.join(root,p)))throw new Error('fehlt: '+p);
  const grund=[...WURZEL,...ORDNER.flatMap(o=>dateien(root,o))];
  const musik=fs.existsSync(path.join(root,MUSIK))?dateien(root,MUSIK):[];
  const hash=crypto.createHash('sha1'),bytes=l=>l.reduce((s,f)=>s+fs.statSync(path.join(root,f)).size,0);
  /* summen: je Datei eine kurze Prüfsumme. Der Service Worker lädt bei einer neuen Fassung nur, was sich geändert hat, und übernimmt den Rest aus dem alten Speicher. */
  const summen={};
  for(const f of[...grund,...musik]){const inhalt=fs.readFileSync(path.join(root,f));hash.update(f);hash.update(inhalt);summen[f]=crypto.createHash('sha1').update(inhalt).digest('hex').slice(0,10)}
  return{version:hash.digest('hex').slice(0,12),grund,musik,bytes:{grund:bytes(grund),musik:bytes(musik)},summen}}

const text=p=>JSON.stringify(p,null,1)+'\n';
const versionsZeile=v=>`const VERSION='${v}';`;

function leseSw(root){ // genau eine Versionszeile, sonst Fehler (z. B. nach einem Merge-Konflikt)
  const datei=path.join(root,'sw.js');
  if(!fs.existsSync(datei))throw new Error('fehlt: sw.js');
  const s=fs.readFileSync(datei,'utf8'),z=[...s.matchAll(/^const VERSION='([^']*)';/gm)];
  if(z.length===0)throw new Error(`sw.js: Zeile "const VERSION='…';" nicht gefunden (genau dieses Format, ohne Leerzeichen)`);
  if(z.length>1)throw new Error(`sw.js: die Zeile const VERSION muss genau einmal vorkommen, gefunden ${z.length} (Merge-Konflikt?)`);
  return{s,version:z[0][1]}}

function schreibe(root){
  const sw=leseSw(root),p=baue(root);
  fs.writeFileSync(path.join(root,'paket.json'),text(p));
  fs.writeFileSync(path.join(root,'sw.js'),sw.s.replace(/^const VERSION='[^']*';/m,versionsZeile(p.version)));
  return p}

function aktuell(root){
  const sw=leseSw(root),p=baue(root),datei=path.join(root,'paket.json');
  return sw.version===p.version&&fs.existsSync(datei)&&fs.readFileSync(datei,'utf8')===text(p)}

if(require.main===module){
  const arg=process.argv.slice(2),root=path.join(__dirname,'..');
  if(arg.length>1||(arg.length&&arg[0]!=='--pruefen')){console.error('Aufruf: npm run paket | npm run pruefe:paket');process.exit(2)}
  try{
    if(arg[0]==='--pruefen'){
      const ok=aktuell(root);
      console.log(ok?'paket.json und sw.js sind aktuell':'veraltet: npm run paket ausführen');
      process.exit(ok?0:1)}
    const p=schreibe(root),mb=b=>(b/1e6).toFixed(1);
    console.log(`Version ${p.version}: Grundpaket ${p.grund.length} Dateien (${mb(p.bytes.grund)} MB), Musikpaket ${p.musik.length} Dateien (${mb(p.bytes.musik)} MB)`)
  }catch(e){console.error(e.message);process.exit(1)}}
module.exports={baue,schreibe,aktuell,wurzel,ORDNER};
