#!/usr/bin/env node
"use strict";
/* Stand: hält den erzeugten Block „Stand“ in README.md und STATUS.md aktuell und zeigt den Stand der Branches.
   Aufruf: node tools/stand.js             schreibt den Block zwischen den Marken in README.md und STATUS.md
           node tools/stand.js --pruefen   Exit 1 und Dateinamen, wenn ein Block nicht zu den Dateien passt
           node tools/stand.js --branches  Tabelle aller Branches gegenüber main (schreibt nichts)
           node tools/stand.js --branches --basis <Branch>   dazu der Abschnitt „Überschneidungen“ (Basis: integration/prototyp, Rückfall main)
           node tools/stand.js --pruefen-ueberschneidung     Exit 1, wenn zwei aktive Branches dieselbe Datei ändern
           node tools/stand.js --plan <Datei oder Ordner> …  nennt aktive Branches und offene Arbeitsordner, die einem geplanten Auftrag in die Quere kämen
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

/* Überschneidungen: welche Dateien ändern zwei aktive Branches? Erzeugte Dateien zählen nicht (sie werden neu erzeugt, nie gemergt).
   README.md, STATUS.md und index.html enthalten erzeugte Blöcke neben Handschrift: sie zählen, werden aber gekennzeichnet. */
const ERZEUGT=['paket.json','sw.js','docs/drehbuch.md','docs/drehbuch.html'];
const MIT_BLOECKEN=['README.md','STATUS.md','index.html'];
const BASIS='integration/prototyp';

const gitIn=(cwd,a)=>cp.execFileSync('git',a,{cwd,encoding:'utf8'});
const zeilen=s=>s.split('\n').filter(Boolean);
/* ohne trim: die erste Zeile von `status --porcelain` beginnt mit einem Leerzeichen */

/* Quellen: je aktivem Branch die gegenüber der gemeinsamen Basis geänderten Dateien (Map Datei → {offen}), dazu die offenen Änderungen der Arbeitsordner */
function sammle(root,wunsch){
  const git=a=>gitIn(root,a).trim();
  const lokal=zeilen(git(['for-each-ref','--format=%(refname:short)','refs/heads']));
  const basis=lokal.includes(wunsch||BASIS)?(wunsch||BASIS):(wunsch&&!lokal.includes(wunsch)?(()=>{throw new Error('Basis nicht gefunden: '+wunsch)})():'main');
  const aus=new Set(['main',basis]);
  const quellen=new Map();
  const nimm=name=>{if(!quellen.has(name))quellen.set(name,new Map());return quellen.get(name)};
  for(const name of lokal){
    if(aus.has(name)||Number(git(['rev-list','--count',basis+'..'+name]))===0)continue;
    const q=nimm(name),mb=git(['merge-base',basis,name]);
    for(const f of zeilen(git(['diff','--name-only',mb+'..'+name])))q.set(f,{offen:false})}
  let pfad='',name='';const ordner=[];
  for(const z of[...git(['worktree','list','--porcelain']).split('\n'),'']){
    if(z.startsWith('worktree ')){pfad=z.slice(9);name=path.basename(pfad)}
    else if(z.startsWith('branch refs/heads/'))name=z.slice(18);
    else if(z===''&&pfad){ordner.push({pfad,name});pfad=''}}
  for(const o of ordner){
    if(aus.has(o.name))continue;
    for(const z of zeilen(gitIn(o.pfad,['status','--porcelain','-uall']))){
      const f=z.slice(3).split(' -> ').pop().replace(/^"|"$/g,'');
      const q=nimm(o.name);if(!q.has(f))q.set(f,{offen:true})}}
  for(const q of quellen.values())for(const f of[...q.keys()])if(ERZEUGT.includes(f))q.delete(f);
  return{basis,quellen:[...quellen].filter(([,d])=>d.size).map(([n,dateien])=>({name:n,dateien})).sort((a,b)=>a.name<b.name?-1:1)}}

function ueberschneidungen(root,{basis}={}){
  const s=sammle(root,basis),je=new Map();
  for(const q of s.quellen)for(const[f,i]of q.dateien){if(!je.has(f))je.set(f,[]);je.get(f).push({name:q.name,offen:i.offen})}
  const treffer=[...je].filter(([,l])=>l.length>1).sort((a,b)=>a[0]<b[0]?-1:1)
    .map(([datei,l])=>({datei,branches:l.map(x=>x.name),offen:l.filter(x=>x.offen).map(x=>x.name),bloecke:MIT_BLOECKEN.includes(datei)}));
  return{basis:s.basis,quellen:s.quellen,treffer}}

const normal=p=>p.replace(/^\.\//,'').replace(/\/+$/,'');
const passt=(f,p)=>f===p||f.startsWith(p+'/');
/* Ein geplanter Auftrag mit Dateien oder Ordnern: Treffer je Branch oder Arbeitsordner */
function planpruefung(root,pfade,{basis}={}){
  const ps=pfade.map(normal).filter(p=>!ERZEUGT.includes(p));
  return sammle(root,basis).quellen.map(q=>({branch:q.name,dateien:[...q.dateien.keys()].filter(f=>ps.some(p=>passt(f,p))).sort(),offen:[...q.dateien].some(([f,i])=>i.offen&&ps.some(p=>passt(f,p)))}))
    .filter(x=>x.dateien.length)}

function tabelle(zs){
  const b=zs[0].map((_,i)=>Math.max(...zs.map(z=>z[i].length)));
  return zs.map(z=>z.map((s,i)=>s.padEnd(b[i])).join('  ').trimEnd()).join('\n')}

function bericht(root,opt){
  const u=ueberschneidungen(root,opt);
  const k=['Überschneidungen (Basis: '+u.basis+')'];
  k.push(u.quellen.length?'aktive Branches und Arbeitsordner: '+u.quellen.map(q=>`${q.name} (${q.dateien.size})`).join(', '):'keine aktiven Branches');
  if(!u.treffer.length)k.push('keine Überschneidung');
  else k.push(tabelle([['Datei','geändert in','Hinweis'],...u.treffer.map(x=>[x.datei,x.branches.join(', '),[x.bloecke?'enthält erzeugte Blöcke':'',x.offen.length?'noch nicht committet in '+x.offen.join(', '):''].filter(Boolean).join('; ')])]));
  return k.join('\n')}

function planBericht(root,pfade,opt){
  const t=planpruefung(root,pfade,opt),k=['Plan: '+pfade.join(', ')];
  if(!t.length)k.push('frei: kein aktiver Branch und kein offener Arbeitsordner berührt diese Dateien');
  else k.push(tabelle([['Branch oder Ordner','berührt','Hinweis'],...t.map(x=>[x.branch,x.dateien.join(', '),x.offen?'noch nicht committet':''])]));
  return k.join('\n')}

if(require.main===module){
  const arg=process.argv.slice(2),i=arg.indexOf('--quelle');
  const root=i>=0?path.resolve(arg[i+1]):path.join(__dirname,'..');
  const bi=arg.indexOf('--basis'),opt={basis:bi>=0?arg[bi+1]:undefined};
  try{
    if(arg.includes('--plan')){
      const p=[];for(const a of arg.slice(arg.indexOf('--plan')+1)){if(a.startsWith('--'))break;p.push(a)}
      if(!p.length)throw new Error('--plan braucht mindestens eine Datei oder einen Ordner');
      process.stdout.write(planBericht(root,p,opt)+'\n')}
    else if(arg.includes('--pruefen-ueberschneidung')){
      process.stdout.write(bericht(root,opt)+'\n');
      if(ueberschneidungen(root,opt).treffer.length){console.error('Überschneidung: bitte nacheinander statt gleichzeitig arbeiten.');process.exit(1)}}
    else if(arg.includes('--branches'))process.stdout.write(branches(root)+'\n\n'+bericht(root,opt)+'\n');
    else if(arg.includes('--pruefen')){
      const v=veraltet(root);
      if(v.length){console.error('Block „Stand“ veraltet in: '+v.join(', ')+'. Bitte `npm run doku` ausführen.');process.exit(1)}
      console.log('Block „Stand“ ist aktuell')}
    else{schreibe(root);console.log('Block „Stand“ geschrieben: '+DATEIEN.join(', '))}
  }catch(x){console.error(x.message);process.exit(1)}
}
module.exports={lese,block,setze,schreibe,veraltet,branches,ueberschneidungen,planpruefung,bericht,ERZEUGT,MIT_BLOECKEN,ANFANG,ENDE,DATEIEN};
