#!/usr/bin/env node
"use strict";
/* Stand: hält den erzeugten Block „Stand“ in README.md und STATUS.md aktuell und zeigt den Stand der Branches.
   Aufruf: node tools/stand.js             schreibt den Block zwischen den Marken in README.md und STATUS.md
           node tools/stand.js --pruefen   Exit 1 und Dateinamen, wenn ein Block nicht zu den Dateien passt
           node tools/stand.js --branches  Tabelle aller Branches gegenüber main (schreibt nichts)
           weiterer Schalter: --quelle <Ordner> (Standard: der Ordner über tools/)
   Der Block enthält nur, was aus den Dateien des Branches ablesbar ist (Version, Datum, Räume, Akte), keine Commit-Nummern:
   Gleiche Dateien ergeben byteweise denselben Block. Nach einem Merge nie von Hand auflösen, sondern neu erzeugen. */
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');

const DATEIEN=['README.md','STATUS.md'];
const ANFANG='<!-- stand:anfang -->',ENDE='<!-- stand:ende -->';

function lese(root){
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const v=[...new Set([...html.matchAll(/\?v=([^"'&\s]+)/g)].map(m=>m[1]))];
  if(v.length!==1)throw new Error('index.html: genau eine Version an allen ?v= erwartet, gefunden: '+(v.join(', ')||'keine'));
  const m=html.match(/<meta name="stand" content="([^"]*)">/);
  if(!m)throw new Error('index.html: <meta name="stand" content="…"> nicht gefunden');
  const datei=path.resolve(root,'raeume.js');
  delete require.cache[require.resolve(datei)];
  const D=require(datei);
  return{version:v[0],datum:m[1],raeume:Object.keys(D.RAEUME).length,akte:D.AKTE.map(a=>({akt:a.akt,titel:a.titel,frei:!!a.freigegeben}))}}

function block(d){
  const nenne=l=>l.length?l.map(a=>`Akt ${a.akt} „${a.titel}“`).join(', '):'keine';
  return[ANFANG,
    '<!-- Erzeugt mit `npm run doku` (tools/stand.js). Nicht von Hand ändern, nach einem Merge neu erzeugen. -->',
    `**Stand dieses Branches:** Version ${d.version} vom ${d.datum} · ${d.raeume} Räume der Spielwelt · freigegeben: ${nenne(d.akte.filter(a=>a.frei))} · noch gesperrt: ${nenne(d.akte.filter(a=>!a.frei))}`,
    ENDE].join('\n')}

function setze(text,b){
  const a=text.indexOf(ANFANG),e=text.indexOf(ENDE);
  if(a<0||e<a)throw new Error(`Marken ${ANFANG} und ${ENDE} nicht gefunden`);
  return text.slice(0,a)+b+text.slice(e+ENDE.length)}

function soll(root){
  const b=block(lese(root));
  return DATEIEN.map(f=>{
    const ist=fs.readFileSync(path.join(root,f),'utf8');
    try{return{f,ist,neu:setze(ist,b)}}catch(x){throw new Error(f+': '+x.message)}})}
const schreibe=root=>{for(const s of soll(root))if(s.ist!==s.neu)fs.writeFileSync(path.join(root,s.f),s.neu)};
const veraltet=root=>soll(root).filter(s=>s.ist!==s.neu).map(s=>s.f);

/* Spalten: Branch, voraus und zurück gegenüber main, auf GitHub (ja = gleicher Commit, anders, nein), Datum des letzten Commits, Urteil, Arbeitsordner */
function branches(root){
  const git=a=>cp.execFileSync('git',a,{cwd:root,encoding:'utf8'}).trim();
  const refs=git(['for-each-ref','--format=%(refname)\t%(objectname)\t%(committerdate:short)','refs/heads','refs/remotes/origin']).split('\n').filter(Boolean).map(z=>z.split('\t'));
  const lokal=new Map(),fern=new Map();
  for(const[ref,sha,datum]of refs){
    if(ref.startsWith('refs/heads/'))lokal.set(ref.slice(11),{sha,datum});
    else if(!ref.endsWith('/HEAD'))fern.set(ref.slice(20),{sha,datum})}
  const ordner=new Map();let pfad='';
  for(const z of git(['worktree','list','--porcelain']).split('\n')){
    if(z.startsWith('worktree '))pfad=z.slice(9);
    if(z.startsWith('branch refs/heads/'))ordner.set(z.slice(18),pfad)}
  const zeilen=[['Branch','voraus','zurück','GitHub','Datum','Urteil','Arbeitsordner']];
  for(const name of[...new Set([...lokal.keys(),...fern.keys()])].sort()){
    const l=lokal.get(name),f=fern.get(name),ref=l?name:'origin/'+name;
    const[zurueck,voraus]=lokal.has('main')?git(['rev-list','--left-right','--count','main...'+ref]).split(/\s+/):['?','?'];
    const urteil=name==='main'?'Produktion':voraus==='0'?'ganz in main':'wird gebraucht';
    zeilen.push([name+(l?'':' (nur GitHub)'),voraus,zurueck,!f?'nein':l&&l.sha!==f.sha?'anders':'ja',(l||f).datum,urteil,ordner.get(name)||'-'])}
  const breite=zeilen[0].map((_,i)=>Math.max(...zeilen.map(z=>z[i].length)));
  return zeilen.map(z=>z.map((s,i)=>s.padEnd(breite[i])).join('  ').trimEnd()).join('\n')}

if(require.main===module){
  const arg=process.argv.slice(2),i=arg.indexOf('--quelle');
  const root=i>=0?path.resolve(arg[i+1]):path.join(__dirname,'..');
  try{
    if(arg.includes('--branches'))process.stdout.write(branches(root)+'\n');
    else if(arg.includes('--pruefen')){
      const v=veraltet(root);
      if(v.length){console.error('Block „Stand“ veraltet in: '+v.join(', ')+'. Bitte `npm run doku` ausführen.');process.exit(1)}
      console.log('Block „Stand“ ist aktuell')}
    else{schreibe(root);console.log('Block „Stand“ geschrieben: '+DATEIEN.join(', '))}
  }catch(x){console.error(x.message);process.exit(1)}
}
module.exports={lese,block,setze,schreibe,veraltet,branches,ANFANG,ENDE,DATEIEN};
