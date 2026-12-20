"use strict";
/* Befehl „pruefen“: je Kandidat Dauer, Wörter je Minute, Lautheit, Übersteuerung, Stille in der Mitte (Aussetzer) und, wenn Whisper da ist,
   die Mitschrift mit Abgleich gegen den angezeigten Text (Wortfehler, mitgesprochene Regieanweisung); bei Zählsätzen Abstände der Zählwörter und ob die Eins lauter ist.
   Ergebnis je Kandidat: in Ordnung / auffällig mit Grund (in die .json neben dem Kandidaten geschrieben). */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const A=require('./audio.js'),S=require('./sprechfassung.js'),Q=require('./quelle.js');
const{liesJson,schreibeJson,ffprobe}=require('./gemeinsam.js');

const GRENZEN={wpmVon:70,wpmBis:210,lufsAbweichung:3,spitzeDb:-0.8,stilleMitte:1.2,stilleMitteMitPause:2.2,wortfehlerAnteil:0.15,zaehlStreuung:0.25,einsLauter:1.0};

/* ---- Mitschrift (Whisper über Python); ohne Whisper: null ---- */
function mitschrift(dateien,opt={}){
  if(opt.ohne)return{fehler:'abgeschaltet (--ohne-mitschrift)'};
  const py=A.python(['numpy','faster_whisper']);
  if(!py)return{fehler:'nicht mitgeschrieben: Python mit faster-whisper fehlt (VERTONUNG_PYTHON setzen, siehe docs/vertonung/README.md)'};
  const os=require('os');
  const r=cp.spawnSync(py,['-I',path.join(__dirname,'mitschrift.py'),...dateien],{encoding:'utf8',cwd:os.tmpdir(),maxBuffer:1<<28});
  if(r.status!==0)return{fehler:'nicht mitgeschrieben: '+String(r.stderr).split('\n').filter(x=>x&&!/ctranslate2/.test(x)).slice(-2).join(' ')};
  const aus={};
  for(const l of r.stdout.split('\n')){if(!l.trim().startsWith('{'))continue;try{const j=JSON.parse(l);aus[j.datei]=j}catch(e){}}
  return{ergebnisse:aus}}

/* ---- Abgleich der Mitschrift mit dem angezeigten Text ---- */
const WORT=t=>t.toLowerCase().replace(/ß/g,'ss').replace(/[^\p{L}\p{N}]+/gu,'');
function abstand(a,b){const m=a.length,n=b.length;if(!m)return n;if(!n)return m;let v=Array.from({length:n+1},(_,j)=>j);
  for(let i=1;i<=m;i++){let l=v[0];v[0]=i;for(let j=1;j<=n;j++){const t=v[j];v[j]=Math.min(v[j]+1,v[j-1]+1,l+(a[i-1]===b[j-1]?0:1));l=t}}return v[n]}
const aehnlich=(a,b)=>a===b||abstand(a,b)<=Math.max(1,Math.floor(Math.max(a.length,b.length)*0.34));
/* erwartete Wörter: angezeigter Text ohne weggelassene Lautmalerei; Zahlen als Wörter */
function erwartet(zeile,ctx){
  const lm=S.lautmaleriePruefen(zeile.text,ctx).text;
  return S.ziffernZuWorten(lm).text.replace(/\[[^\]]*\]/g,' ').split(/\s+/).map(WORT).filter(Boolean)}
function gesprochen(text){
  const z=text.replace(/(\d+)/g,(m)=>S.zahlWort(+m));
  return z.split(/\s+/).map(WORT).filter(Boolean)}
/* Ausrichtung nach Levenshtein auf Wortebene: Ersetzungen, Auslassungen, Einfügungen */
function ausrichten(soll,ist){
  const m=soll.length,n=ist.length,d=Array.from({length:m+1},()=>new Array(n+1).fill(0));
  for(let i=0;i<=m;i++)d[i][0]=i;for(let j=0;j<=n;j++)d[0][j]=j;
  for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(aehnlich(soll[i-1],ist[j-1])?0:1));
  const ops=[];let i=m,j=n;
  while(i>0||j>0){
    if(i>0&&j>0&&d[i][j]===d[i-1][j-1]+(aehnlich(soll[i-1],ist[j-1])?0:1)){if(!aehnlich(soll[i-1],ist[j-1]))ops.push({art:'falsch',soll:soll[i-1],ist:ist[j-1]});i--;j--}
    else if(i>0&&d[i][j]===d[i-1][j]+1){ops.push({art:'fehlt',soll:soll[i-1]});i--}
    else{ops.push({art:'zusaetzlich',ist:ist[j-1]});j--}}
  return ops.reverse()}
/* Wörter der Regieanweisungen der Sprechfassung (englisch oder deutsch), die mitgesprochen worden sein könnten */
const FUELL=new Set(['die','der','das','und','mit','ein','eine','den','dem','nur','wie','ist','bei']);
const anweisungsWoerter=(fassung,erw=[])=>{const text=new Set(erw);return[...fassung.matchAll(/\[([^\]]*)\]/g)].flatMap(m=>m[1].split(/[\s,]+/)).map(WORT).filter(w=>w.length>2&&!FUELL.has(w)&&!text.has(w))};

function auswertenZaehlen(mit,fassung){
  const folge=['eins','zwei','drei','vier','fünf','sechs','sieben','acht'].map(WORT);
  const w=mit.woerter.map(x=>Object.assign({n:WORT(x.w)},x)).map(x=>Object.assign(x,{n:/^\d$/.test(x.n)?folge[+x.n-1]:x.n}));
  const zaehl=w.filter(x=>folge.includes(x.n));
  if(zaehl.length<2)return{befunde:['Zählwörter nicht erkannt: Mitschrift hat keine Zahlenfolge']};
  const abstaende=[];for(let i=1;i<zaehl.length;i++)abstaende.push(zaehl[i].start-zaehl[i-1].start);
  /* Abstände nur innerhalb einer Folge: über eine Pause zwischen zwei Folgen hinweg nicht mitteln */
  const mittel=abstaende.reduce((a,b)=>a+b,0)/abstaende.length,streu=Math.sqrt(abstaende.reduce((a,b)=>a+(b-mittel)**2,0)/abstaende.length)/mittel;
  const eins=zaehl.filter(x=>x.n==='eins'&&x.rms_db!==null),rest=zaehl.filter(x=>x.n!=='eins'&&x.rms_db!==null);
  const mE=eins.length?eins.reduce((a,b)=>a+b.rms_db,0)/eins.length:null,mR=rest.length?rest.reduce((a,b)=>a+b.rms_db,0)/rest.length:null;
  const diff=mE!==null&&mR!==null?mE-mR:null,befunde=[];
  if(streu>GRENZEN.zaehlStreuung)befunde.push('Zählen ungleichmäßig: Abstände '+abstaende.map(x=>x.toFixed(2)).join('; ')+' s (Streuung '+Math.round(streu*100)+' %)');
  if(diff!==null&&diff<GRENZEN.einsLauter)befunde.push('Eins nicht betont: nur '+diff.toFixed(1)+' dB lauter als die übrigen Zahlen');
  return{abstaende:abstaende.map(x=>Math.round(x*100)/100),streuung:Math.round(streu*100),einsLauterDb:diff===null?null:Math.round(diff*10)/10,befunde}}

function pruefeKandidat(datei,meta,ctx,ziel,mit,fassungen){
  const info=ffprobe(datei),lm=A.messeLautheit(datei),st=A.messeStille(datei,info.dauer,-40,0.4);
  const zeile={text:meta.text,kennung:(meta.kennungen||[])[0]},erw=erwartet(zeile,ctx);
  const sprechMin=Math.max(0.2,info.dauer-st.vorn-st.hinten)/60,wpm=Math.round(erw.length/sprechMin);
  const befunde=[],ok=[];
  if(wpm<GRENZEN.wpmVon||wpm>GRENZEN.wpmBis)befunde.push('Tempo auffällig: '+wpm+' Wörter je Minute');
  if(lm.lufs!==null&&isFinite(lm.lufs)&&Math.abs(lm.lufs-ziel.lufs)>GRENZEN.lufsAbweichung)befunde.push('Lautheit weicht ab: '+lm.lufs+' LUFS statt '+ziel.lufs);
  if(lm.spitze!==null&&lm.spitze>GRENZEN.spitzeDb)befunde.push('Übersteuerung: Spitze '+lm.spitze+' dBFS');
  const mitPause=/…|\[[^\]]*pause[^\]]*\]/i.test(meta.sprechfassung||'')||/…/.test(meta.text);
  const grenze=mitPause?GRENZEN.stilleMitteMitPause:GRENZEN.stilleMitte;
  for(const s of st.mitte)if(s.dauer>grenze)befunde.push('Stille in der Mitte: '+s.dauer.toFixed(1)+' s bei '+s.von.toFixed(1)+' s (Aussetzer?)');
  const r={dauer:Math.round(info.dauer*100)/100,woerterJeMinute:wpm,lufs:lm.lufs,spitze:lm.spitze,stilleVorn:Math.round(st.vorn*100)/100,stilleHinten:Math.round(st.hinten*100)/100,stilleMitte:st.mitte.map(s=>Math.round(s.dauer*100)/100)};
  const m=mit&&mit.ergebnisse&&mit.ergebnisse[datei];
  if(m&&!m.fehler){
    r.mitschrift=m.text;
    const ist=gesprochen(m.text),ops=ausrichten(erw,ist);
    const aw=new Set(anweisungsWoerter(meta.sprechfassung||'',erw)),mitgesprochen=ops.filter(o=>o.art==='zusaetzlich'&&aw.has(o.ist)).map(o=>o.ist);
    const fehler=ops.filter(o=>!(o.art==='zusaetzlich'&&aw.has(o.ist)));
    r.wortfehler=fehler.map(o=>o.art==='falsch'?'„'+o.soll+'“ als „'+o.ist+'“':o.art==='fehlt'?'„'+o.soll+'“ fehlt':'„'+o.ist+'“ zusätzlich');
    if(mitgesprochen.length)befunde.push('Regieanweisung mitgesprochen: '+[...new Set(mitgesprochen)].join(', '));
    if(fehler.length&&fehler.length/Math.max(1,erw.length)>GRENZEN.wortfehlerAnteil)befunde.push('Mitschrift weicht ab ('+fehler.length+' von '+erw.length+' Wörtern): '+r.wortfehler.slice(0,6).join('; '));
    else if(fehler.length)r.hinweise=['Kleine Abweichungen der Mitschrift: '+r.wortfehler.join('; ')];
    if(meta.sprechfassung&&/EINS/.test(meta.sprechfassung)){const z=auswertenZaehlen(m,meta.sprechfassung);if(z.abstaende)r.zaehlen={abstaende:z.abstaende,streuungProzent:z.streuung,einsLauterDb:z.einsLauterDb};befunde.push(...z.befunde)}}
  else r.mitschrift=null,r.mitschriftGrund=(mit&&mit.fehler)||(m&&m.fehler)||'nicht mitgeschrieben';
  r.befund=befunde.length?'auffällig':'in Ordnung';r.gruende=befunde;
  return r}

function lauf(p,args){
  if(!fs.existsSync(p.kandidaten)){console.log('Keine Kandidaten ('+p.kandidaten+').');return{}}
  const ids=fs.readdirSync(p.kandidaten).filter(f=>/^[0-9a-f]{8}-\d+\.json$/.test(f)).map(f=>f.slice(0,-5)).sort();
  const sel=ids.filter(id=>(!args.hash||id.startsWith(args.hash))&&(!args.sprecher||(liesJson(path.join(p.kandidaten,id+'.json'),{}).sprecher===args.sprecher)));
  if(!sel.length){console.log('Keine Kandidaten gewählt.');return{}}
  const q=Q.zeilen(p.wurzel),ctx=S.lade(p,q.daten.KATALOG),ziel=A.zielwerte(p);
  const dateien=sel.map(id=>path.join(p.kandidaten,id+'.mp3'));
  const mit=mitschrift(dateien,{ohne:!!args.ohneMitschrift});
  if(mit.fehler)console.log('Hinweis: '+mit.fehler);
  const bericht={ok:0,auffaellig:0};
  for(const id of sel){
    const mp=path.join(p.kandidaten,id+'.json'),meta=liesJson(mp),datei=path.join(p.kandidaten,id+'.mp3');
    const r=pruefeKandidat(datei,meta,ctx,ziel,mit);
    meta.pruefung=r;schreibeJson(mp,meta);
    bericht[r.befund==='in Ordnung'?'ok':'auffaellig']++;
    console.log(id+'  '+meta.sprecher+'  '+r.dauer+' s  '+r.woerterJeMinute+' W/min  '+r.lufs+' LUFS  '+r.befund+(r.gruende.length?': '+r.gruende.join(' | '):'')+(r.mitschrift===null?'  [nicht mitgeschrieben]':''))}
  console.log(bericht.ok+' in Ordnung, '+bericht.auffaellig+' auffällig.');
  return bericht}

module.exports={lauf,pruefeKandidat,ausrichten,erwartet,gesprochen,auswertenZaehlen,mitschrift,GRENZEN};
