#!/usr/bin/env node
/* Erzeugt paket.json (Dateilisten und Größen von Grund- und Musikpaket) und trägt die Version in sw.js ein.
   Aufruf: node tools/paket.js            schreibt paket.json und sw.js
           node tools/paket.js --pruefen  prüft nur, ob beides zum Ordnerinhalt passt (Exit 1 sonst)
   Nach jeder Änderung an Code, Bildern oder Aufnahmen neu ausführen. Nach einem Merge nie von Hand auflösen, sondern neu erzeugen. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');

const WURZEL=['index.html','app.js','data.js','raeume.js','welt.js','ansicht.js','offline.js','welt.css'];
const ORDNER=['audio/vo','audio/instr','audio/nk','img'];
const MUSIK='audio/nk/ganz'; // gehört zum Musikpaket, nicht zum Grundpaket

function dateien(root,ordner){
  const aus=[];
  const gehe=d=>{
    for(const e of fs.readdirSync(path.join(root,d),{withFileTypes:true})){
      const rel=d+'/'+e.name;
      if(e.isDirectory()){if(rel!==MUSIK)gehe(rel)}
      else if(!e.name.startsWith('.'))aus.push(rel)}};
  if(fs.existsSync(path.join(root,ordner)))gehe(ordner);
  return aus.sort()}

function baue(root){
  const grund=[...WURZEL.filter(f=>fs.existsSync(path.join(root,f))),...ORDNER.flatMap(o=>dateien(root,o))];
  const musik=dateien(root,MUSIK);
  const hash=crypto.createHash('sha1'),bytes=l=>l.reduce((s,f)=>s+fs.statSync(path.join(root,f)).size,0);
  for(const f of[...grund,...musik]){hash.update(f);hash.update(fs.readFileSync(path.join(root,f)))}
  return{version:hash.digest('hex').slice(0,12),grund,musik,bytes:{grund:bytes(grund),musik:bytes(musik)}}}

const text=p=>JSON.stringify(p,null,1)+'\n';
const versionsZeile=v=>`const VERSION='${v}';`;

function schreibe(root){
  const p=baue(root);
  fs.writeFileSync(path.join(root,'paket.json'),text(p));
  const sw=path.join(root,'sw.js'),s=fs.readFileSync(sw,'utf8');
  if(!/^const VERSION='[^']*';/m.test(s))throw new Error('sw.js: Zeile "const VERSION=\'…\';" fehlt');
  fs.writeFileSync(sw,s.replace(/^const VERSION='[^']*';/m,versionsZeile(p.version)));
  return p}

function aktuell(root){
  const p=baue(root),datei=path.join(root,'paket.json');
  return fs.existsSync(datei)&&fs.readFileSync(datei,'utf8')===text(p)
    &&fs.readFileSync(path.join(root,'sw.js'),'utf8').includes(versionsZeile(p.version))}

if(require.main===module){
  const root=path.join(__dirname,'..');
  if(process.argv.includes('--pruefen')){
    const ok=aktuell(root);
    console.log(ok?'paket.json und sw.js sind aktuell':'veraltet: node tools/paket.js ausführen');
    process.exit(ok?0:1)}
  const p=schreibe(root),mb=b=>(b/1e6).toFixed(1);
  console.log(`Version ${p.version}: Grundpaket ${p.grund.length} Dateien (${mb(p.bytes.grund)} MB), Musikpaket ${p.musik.length} Dateien (${mb(p.bytes.musik)} MB)`)}
module.exports={baue,schreibe,aktuell};
