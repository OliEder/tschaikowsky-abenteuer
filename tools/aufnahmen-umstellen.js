#!/usr/bin/env node
"use strict";
/* Einmalige Umstellung der Sprachaufnahmen (Entscheidung vom 21.12.2026): Aufnahmen heißen nach Sprecher und Text (aufnahme.js), nicht mehr nur nach dem Text.
   Aufruf: node tools/aufnahmen-umstellen.js --probe    gibt nur die Zuordnung alt → neu aus (und was sich nicht zuordnen lässt), ändert nichts
           node tools/aufnahmen-umstellen.js            führt die Umstellung aus (idempotent: ein zweiter Lauf findet nichts mehr)
           weitere Schalter: --json (Zuordnung als JSON), --wurzel <Ordner> (Projekt), --vo <Ordner>, --doku <Ordner>, --arbeit <Ordner> (für Proben), --ohne-git (fs.rename statt git mv)
   Was geschieht:
   - audio/vo/<alt>.mp3 → <neu>.mp3 mit git mv. Kommt derselbe Text bei mehreren Sprechern vor, gehört die Datei dem Sprecher laut Nachweis (aufnahmen.json); die andere Stelle bleibt ohne Aufnahme.
     Dateien ohne Zeile im Spiel („verwaist“) bleiben liegen, wie sie sind.
   - die Schlüssel in docs/vertonung/aufnahmen.json, verlauf.json (Sätze, Takes, Textwechsel „neu“), sprechfassungen.json
   - vertonung-arbeit/ (nicht im Git): kandidaten/, eingang/erledigt/, alt/, neu.json; auftraege/ und entscheidungen/ bleiben als Verlauf liegen
   - die Zuordnung steht danach in docs/vertonung/umstellung-2026-12-21.json (die Abnahmeseite schreibt damit gespeicherte Urteile um)
   Die alte Rechnung (nur der Text) steht allein hier (altHash); sonst rechnet nichts mehr so. Das Skript bleibt im Repository als Nachweis. */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const{aufnahmeSchluessel,AUFNAHME_ERZAEHLERIN}=require('../aufnahme.js');
const G=require('./vertonung/gemeinsam.js'),Q=require('./vertonung/quelle.js'),Bz=require('./vertonung/besetzung.js'),S=require('./vertonung/sprechfassung.js');
const{schreibeAufnahmen}=require('./vertonung/uebernehmen.js');

const ZUORDNUNG='umstellung-2026-12-21.json';
/* die Rechnung bis 0.36.0: Prüfzahl nur aus dem Text */
const altHash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=((h*33)^s.charCodeAt(i))>>>0;return h.toString(16).padStart(8,'0')};
const HEX=/^[0-9a-f]{8}$/;

/* Sätze der bisherigen Kapitelreise (data.js): [Sprecher, Text]; ohne Kürzel spricht die Erzählerin (wie tests/check.js und app.js) */
function kapitelPaare(wurzel){
  const{CH,INSTR,QUIZ}=require('./lade.js').lade(['CH','INSTR','QUIZ'],{root:wurzel,nur:['data.js'],isoliert:true});
  const aus=[],zeile=l=>{const i=l.indexOf('|');aus.push([l.slice(0,i),l.slice(i+1)])},ohne=t=>aus.push([AUFNAHME_ERZAEHLERIN,t]);
  for(const c of CH)for(const s of c.steps){
    (s.say||[]).forEach(zeile);(s.explore||[]).forEach(o=>o.lines.forEach(zeile));
    const q=s.choice||s.code||s.order||s.pairs||s.hear;if(q)ohne(q);
    if(s.why)zeile(s.why);if(s.intro)zeile(s.intro)}
  for(const i of INSTR)ohne(i[1].replace(' (Geige)',', auch Geige genannt')+'. '+i[4]);
  for(const[q]of QUIZ)ohne(q);
  ['Richtig!','Super gemacht!','Du hast ein Notenblatt zurückgeholt!'].forEach(ohne);
  aus.push(['P','Nicht ganz. Versuch es noch einmal.']);
  return aus}

/* Alle Paare (Sprecher, Text), die das Spiel spricht, mit altem und neuem Schlüssel. Rückgabe: Map neu → Paar, dazu die Zeilen der Spielwelt (mit Kennungen) */
function sammle(wurzel){
  const q=Q.zeilen(wurzel),zeilen=Q.waehle(q,{auchUnfertige:true,mitLeer:true}),paare=new Map();
  const add=(sprecher,text,z)=>{const neu=aufnahmeSchluessel(sprecher,text);if(!paare.has(neu))paare.set(neu,{sprecher,text,alt:altHash(text),neu,zeile:z||null});else if(z&&!paare.get(neu).zeile)paare.get(neu).zeile=z};
  for(const z of zeilen)add(z.sprecher,z.text,z);
  for(const[s,t]of kapitelPaare(wurzel))add(s,t,null);
  return{q,zeilen,paare}}

/* Wem gehört eine alte Datei oder ein alter Schlüssel? Ein Paar mit dem alten Schlüssel: dieses. Mehrere: der Sprecher laut Hinweis (Nachweis, Satz im Verlauf, Kandidat), sonst keiner (null). */
function besitzer(kandidaten,sprecherHinweis){
  if(!kandidaten||!kandidaten.length)return null;
  if(kandidaten.length===1)return kandidaten[0];
  if(sprecherHinweis){const t=kandidaten.filter(p=>p.sprecher===sprecherHinweis);if(t.length===1)return t[0]}
  return null}

/* Welcher der Sprecher mit demselben Text hat diese Erzeugung gemacht? Dienst und Stimme der Erzeugung gegen die Besetzung; genau einer muss passen. */
function sprecherVonErzeugung(erzeugung,kandidaten,b){
  if(!erzeugung||!erzeugung.dienst||erzeugung.stimme===undefined)return null;
  const t=kandidaten.filter(p=>{const e=Bz.eintrag(b,p.sprecher);return e&&e.dienst===erzeugung.dienst&&e.stimme&&String(e.stimme.kennung)===String(erzeugung.stimme)});
  return t.length===1?t[0].sprecher:null}

const ersetzeId=(id,alt,neu)=>typeof id==='string'&&id.startsWith(alt+'-')?neu+id.slice(alt.length):id;

/* Der Plan: nichts davon ändert Dateien */
function plane(opt={}){
  const wurzel=path.resolve(opt.wurzel||path.join(__dirname,'..')),p=G.pfade({wurzel,vo:opt.vo,doku:opt.doku,arbeit:opt.arbeit});
  const{q,zeilen,paare}=sammle(wurzel),b=Bz.lade(p),ctx=S.lade(p,q.daten.KATALOG);
  const jeAlt=new Map();for(const x of paare.values()){if(!jeAlt.has(x.alt))jeAlt.set(x.alt,[]);jeAlt.get(x.alt).push(x)}
  const neuSet=new Set(paare.keys());
  const nachweis=G.liesJson(p.aufnahmen,{aufnahmen:[]}).aufnahmen||[];
  const nachweisVon=new Map(nachweis.map(a=>[a.hash,a]));
  const aufDisk=d=>fs.existsSync(d)?fs.readdirSync(d):[];
  /* ein alter Schlüssel, der noch umzustellen ist (nicht schon ein neuer) */
  const istAlt=h=>HEX.test(h)&&jeAlt.has(h)&&!neuSet.has(h);
  /* Wem gehört die Aufnahme laut Nachweis? Bei geteiltem Text entscheidet zuerst die Stimme der Erzeugung (Dienst und Kennung gegen die Besetzung): Der Nachweis nennt bei
     geteilten Texten bis heute den Sprecher der zuletzt gelesenen Zeile, nicht den, für den erzeugt wurde. Erst dann der Sprecher im Nachweis. */
  const eigner=new Map();
  for(const a of nachweis){
    if(!jeAlt.has(a.hash)||neuSet.has(a.hash))continue;
    const c=jeAlt.get(a.hash),sp=c.length>1?sprecherVonErzeugung(a.erzeugung,c,b)||a.sprecher:a.sprecher,e=besitzer(c,sp);
    if(e)eigner.set(a.hash,{paar:e,korrigiert:e.sprecher!==a.sprecher})}
  const plan={p,b,ctx,wurzel,paare,zeilen,jeAlt,neuSet,nachweis,nachweisVon,istAlt,eigner,
    vo:[],verwaist:[],mehrdeutig:[],schonNeu:0,kandidaten:[],erledigt:[],alt:[],zuordnung:[]};
  /* audio/vo */
  for(const f of aufDisk(p.vo).filter(f=>/^[0-9a-f]{8}\.mp3$/.test(f)).sort()){
    const h=f.slice(0,8);
    if(neuSet.has(h)&&!jeAlt.has(h)){plan.schonNeu++;continue}
    if(!istAlt(h)){plan.verwaist.push(h);continue}
    const eig=(eigner.get(h)||{}).paar||besitzer(jeAlt.get(h),null);
    if(!eig){plan.mehrdeutig.push({hash:h,sprecher:jeAlt.get(h).map(x=>x.sprecher),was:'audio/vo ohne klaren Nachweis'});continue}
    plan.vo.push({alt:h,neu:eig.neu,sprecher:eig.sprecher})}
  /* Zuordnung für die Abnahmeseite: jedes Paar, ob mit Datei oder ohne */
  const mitDatei=new Set(plan.vo.map(v=>v.neu));
  for(const x of paare.values())plan.zuordnung.push({alt:x.alt,sprecher:x.sprecher,neu:x.neu,datei:mitDatei.has(x.neu)||fs.existsSync(path.join(p.vo,x.neu+'.mp3'))?'ja':'nein'});
  plan.zuordnung.sort((a,c)=>a.alt.localeCompare(c.alt)||a.sprecher.localeCompare(c.sprecher));
  /* Dateien der Arbeitsordner: Name <hash>-<k>.mp3|json oder <hash>-<datum>.mp3 */
  const ordner=(dir,re,ziel)=>{
    for(const f of aufDisk(dir).sort()){
      const m=re.exec(f);if(!m)continue;const h=m[1];
      if(!istAlt(h))continue;
      const cands=jeAlt.get(h);let sp=null,meta=null,erz=null;
      const jf=path.join(dir,f.replace(/\.(mp3|json)$/,'.json'));
      if(fs.existsSync(jf)){try{meta=JSON.parse(fs.readFileSync(jf,'utf8'))}catch(e){meta=null}}
      if(meta)erz=meta.erzeugung||(meta.erzeugt!==undefined?meta:null);
      if(cands.length>1)sp=sprecherVonErzeugung(erz,cands,b)||(meta&&meta.sprecher)||null;
      const eig=cands.length===1?cands[0]:besitzer(cands,sp);
      if(!eig){plan.mehrdeutig.push({hash:h,datei:path.relative(wurzel,path.join(dir,f)),sprecher:cands.map(x=>x.sprecher),was:'Arbeitsordner ohne klaren Sprecher'});continue}
      ziel.push({dir,datei:f,alt:h,neu:eig.neu,sprecher:eig.sprecher,korrigiert:!!(meta&&meta.sprecher&&meta.sprecher!==eig.sprecher)})}};
  ordner(p.kandidaten,/^([0-9a-f]{8})-\d+\.(mp3|json)$/,plan.kandidaten);
  ordner(path.join(p.eingang,'erledigt'),/^([0-9a-f]{8})-\d+\.(mp3|json)$/,plan.erledigt);
  ordner(p.alt,/^([0-9a-f]{8})-[\d-]+\.mp3$/,plan.alt);
  return plan}

/* Datei umbenennen: git mv, wenn sie im Git liegt, sonst fs.rename */
function verschiebe(wurzel,von,nach,mitGit){
  if(fs.existsSync(nach))throw new Error('Ziel liegt schon vor: '+nach);
  if(mitGit){
    const rel=path.relative(wurzel,von),r=cp.spawnSync('git',['ls-files','--error-unmatch',rel],{cwd:wurzel,encoding:'utf8'});
    if(r.status===0){
      const m=cp.spawnSync('git',['mv',rel,path.relative(wurzel,nach)],{cwd:wurzel,encoding:'utf8'});
      if(m.status!==0)throw new Error('git mv '+rel+': '+String(m.stderr).trim());
      return}}
  fs.renameSync(von,nach)}

function fuehreAus(opt={}){
  const plan=plane(opt),{p,wurzel}=plan,mitGit=!opt.ohneGit,bericht={vo:0,kandidaten:0,erledigt:0,alt:0,json:{},korrigiert:[]};
  /* Namen dürfen sich nicht überkreuzen (ein neuer Schlüssel gleich einem alten): bei vier Milliarden Möglichkeiten unwahrscheinlich, aber hier geprüft */
  const quellen=new Set(plan.vo.map(v=>v.alt));
  for(const v of plan.vo)if(quellen.has(v.neu))throw new Error('neuer Name '+v.neu+' ist zugleich ein alter Name: Abbruch, bitte melden');
  for(const v of plan.vo){verschiebe(wurzel,path.join(p.vo,v.alt+'.mp3'),path.join(p.vo,v.neu+'.mp3'),mitGit);bericht.vo++}
  /* aufnahmen.json */
  if(fs.existsSync(p.aufnahmen)){
    const nachweis=G.liesJson(p.aufnahmen).aufnahmen;let n=0;
    for(const a of nachweis){
      if(!plan.istAlt(a.hash))continue;
      const e=plan.eigner.get(a.hash);if(!e)continue;
      const eig=e.paar,alt=a.hash;
      if(e.korrigiert){ // der Nachweis nennt den falschen Sprecher: Angaben richtigstellen (Stimme, Kennungen, Sprechfassung der richtigen Rolle)
        const z=eig.zeile,r=Bz.eintrag(plan.b,eig.sprecher);
        bericht.korrigiert.push('aufnahmen.json '+alt+': Sprecher '+a.sprecher+' → '+eig.sprecher);
        a.sprecher=eig.sprecher;if(z){a.kennungen=z.kennungen;a.sprechfassung=S.sprechfassung(z,plan.b,plan.ctx).text}
        if(r){a.stimme=r.stimme;a.dienst=r.dienst;a.modell=r.modell;a.nachbearbeitung=r.nachbearbeitung||{};a.einstellung=Bz.einstellung(plan.b,eig.sprecher)}}
      a.hash=eig.neu;if(a.kandidat)a.kandidat=ersetzeId(a.kandidat,alt,eig.neu);n++}
    if(n)schreibeAufnahmen(p.aufnahmen,nachweis);bericht.json.aufnahmen=n}
  /* verlauf.json */
  {const V=require('./vertonung/verlauf.js');
   if(fs.existsSync(V.pfad(p))){
    const v=V.lies(p);let n=0;const neu={};
    for(const[h,s]of Object.entries(v.saetze)){
      const eig=plan.istAlt(h)?(plan.eigner.get(h)||{}).paar||besitzer(plan.jeAlt.get(h),s.sprecher):null;
      if(!eig){neu[h]=s;continue}
      if(eig.sprecher!==s.sprecher){s.sprecher=eig.sprecher;if(eig.zeile)s.kennung=eig.zeile.kennung}
      for(const t of s.takes||[])t.kandidat=ersetzeId(t.kandidat,h,eig.neu);
      neu[eig.neu]=s;n++}
    v.saetze=neu;
    for(const w of v.textwechsel){ // „neu“ ist der Schlüssel des Textes nach der Änderung; „alt“ gehört zum früheren Wortlaut, der nicht mehr vorliegt, und bleibt, wie er war
      if(!plan.istAlt(w.neu))continue;
      const z=plan.zeilen.find(x=>(x.kennungen||[]).includes(w.kennung)),eig=besitzer(plan.jeAlt.get(w.neu),z&&z.sprecher);
      if(eig){w.neu=eig.neu;n++}}
    if(n)V.schreibe(p,v);
    bericht.json.verlauf=n}}
  /* sprechfassungen.json */
  if(fs.existsSync(p.sprechfassungen)){
    const j=G.liesJson(p.sprechfassungen),neu={};let n=0;
    for(const[h,w]of Object.entries(j.saetze||{})){
      if(!plan.istAlt(h)){neu[h]=w;continue}
      for(const x of plan.jeAlt.get(h)){neu[x.neu]=w;n++}} // von Hand gesetzt für diesen Wortlaut: gilt für jeden Sprecher, der ihn sagt
    j.saetze=neu;
    if(n){j._hinweis=String(j._hinweis).replace('Schlüssel = Hash des angezeigten Textes','Schlüssel = Prüfzahl aus Sprecher und Text (aufnahme.js; tools/vertonung liste zeigt ihn)');G.schreibeJson(p.sprechfassungen,j,1)}
    bericht.json.sprechfassungen=n}
  /* Arbeitsordner (nicht im Git) */
  const verschiebeOrdner=liste=>{
    let zaehler=0;
    for(const x of liste){
      const neuName=ersetzeId(x.datei,x.alt,x.neu),von=path.join(x.dir,x.datei),nach=path.join(x.dir,neuName);
      if(!fs.existsSync(von))continue;
      if(/\.json$/.test(x.datei)){
        let m=null;try{m=JSON.parse(fs.readFileSync(von,'utf8'))}catch(e){m=null}
        if(m&&m.hash===x.alt)m.hash=x.neu;
        if(m&&x.korrigiert){ // der Kandidat gehört einem anderen Sprecher, als sein Protokoll sagt (Dienst und Stimme der Erzeugung): Angaben richtigstellen
          const z=plan.paare.get(x.neu).zeile;
          bericht.korrigiert.push(neuName+': Sprecher '+m.sprecher+' → '+x.sprecher);
          m.sprecher=x.sprecher;if(z){m.kennungen=z.kennungen;m.text=z.text;m.sprechfassung=S.sprechfassung(z,plan.b,plan.ctx).text}
          m.einstellung=Bz.einstellung(plan.b,x.sprecher)}
        if(m)fs.writeFileSync(von,JSON.stringify(m,null,1)+'\n')}
      verschiebe(wurzel,von,nach,false);zaehler++}
    return zaehler};
  bericht.kandidaten=verschiebeOrdner(plan.kandidaten);bericht.erledigt=verschiebeOrdner(plan.erledigt);bericht.alt=verschiebeOrdner(plan.alt);
  /* neu.json: Wünsche „neu erzeugen“ je Schlüssel */
  if(fs.existsSync(p.neu)){
    const j=G.liesJson(p.neu),neu={};let n=0;
    for(const[h,w]of Object.entries(j)){
      const eig=plan.istAlt(h)?besitzer(plan.jeAlt.get(h),w&&w.sprecher):null;
      if(eig){neu[eig.neu]=w;n++}else neu[h]=w}
    if(n)fs.writeFileSync(p.neu,JSON.stringify(neu,null,1)+'\n');bericht.json.neu=n}
  /* die Zuordnung (Quelle für die Abnahmeseite) */
  const zd=path.join(p.doku,ZUORDNUNG);
  if(!fs.existsSync(zd)||bericht.vo||bericht.json.aufnahmen||bericht.kandidaten){
    G.stelle(path.dirname(zd));
    fs.writeFileSync(zd,'{"hinweis":"Einmalige Umstellung der Aufnahmen am 21.12.2026 (tools/aufnahmen-umstellen.js): Schlüssel alt (Prüfzahl nur aus dem Text) → neu (aus Sprecher und Text, aufnahme.js). Die Abnahmeseite schreibt damit gespeicherte Urteile um. datei: ob zu dieser Zeile eine Aufnahme in audio/vo liegt.","umstellung":[\n'+plan.zuordnung.map(x=>JSON.stringify(x)).join(',\n')+'\n]}\n')}
  return{plan,bericht}}

function ausgabe(plan,json){
  if(json){console.log(JSON.stringify({umstellung:plan.zuordnung,vo:plan.vo,verwaist:plan.verwaist,mehrdeutig:plan.mehrdeutig},null,1));return}
  console.log('Zuordnung alt → neu (Sprecher), nur Dateien in audio/vo:');
  for(const v of plan.vo)console.log('  '+v.alt+' → '+v.neu+'  '+v.sprecher);
  const geteilt=[...plan.jeAlt].filter(([,l])=>new Set(l.map(x=>x.sprecher)).size>1);
  console.log('\n'+plan.vo.length+' Dateien in audio/vo umzubenennen, '+plan.schonNeu+' tragen schon einen neuen Namen, '+plan.verwaist.length+' verwaist (keine Zeile im Spiel, bleiben liegen).');
  console.log(plan.zuordnung.length+' Zeilen (Sprecher und Text) im Spiel, davon '+plan.zuordnung.filter(x=>x.datei==='ja').length+' mit Aufnahme nach der Umstellung.');
  console.log('Bisher geteilt (derselbe Text, mehrere Sprecher): '+geteilt.length);
  for(const[h,l]of geteilt){const e=plan.eigner.get(h),hatDatei=plan.vo.some(v=>v.alt===h)||fs.existsSync(path.join(plan.p.vo,h+'.mp3'));
    console.log('  '+h+': '+l.map(x=>x.sprecher+' → '+x.neu).join(', ')+(hatDatei?'; die Datei gehört '+(e?e.paar.sprecher+(e.korrigiert?' (der Nachweis nennt '+plan.nachweisVon.get(h).sprecher+', die Stimme der Erzeugung ist die von '+e.paar.sprecher+')':''):'(unklar)'):'; keine Datei'))}
  console.log('Arbeitsordner: '+plan.kandidaten.length+' Dateien in kandidaten/, '+plan.erledigt.length+' in eingang/erledigt/, '+plan.alt.length+' in alt/.');
  for(const k of plan.kandidaten.filter(x=>x.korrigiert&&/\.json$/.test(x.datei)))console.log('  Kandidat '+k.datei+' gehört nach seiner Erzeugung (Dienst und Stimme) dem Sprecher '+k.sprecher+', nicht dem im Protokoll: wird richtiggestellt.');
  for(const m of plan.mehrdeutig)console.log('NICHT ZUZUORDNEN: '+JSON.stringify(m))}

function haupt(argv){
  const a={};for(let i=0;i<argv.length;i++){if(argv[i].startsWith('--')){const k=argv[i].slice(2).replace(/-([a-z])/g,(m,c)=>c.toUpperCase()),n=argv[i+1];if(n!==undefined&&!n.startsWith('--')){a[k]=n;i++}else a[k]=true}}
  const opt={wurzel:a.wurzel,vo:a.vo,doku:a.doku,arbeit:a.arbeit,ohneGit:!!a.ohneGit};
  try{
    if(a.probe){const plan=plane(opt);ausgabe(plan,!!a.json);return plan.mehrdeutig.length?2:0}
    const{plan,bericht}=fuehreAus(opt);
    ausgabe(plan,false);
    console.log('\nUmgestellt: '+bericht.vo+' Dateien in audio/vo; Schlüssel in aufnahmen.json '+(bericht.json.aufnahmen||0)+', verlauf.json '+(bericht.json.verlauf||0)+', sprechfassungen.json '+(bericht.json.sprechfassungen||0)+', neu.json '+(bericht.json.neu||0)+'; Arbeitsordner: '+bericht.kandidaten+' Kandidaten, '+bericht.erledigt+' erledigt, '+bericht.alt+' alt.');
    for(const k of bericht.korrigiert)console.log('Richtiggestellt: '+k);
    console.log('Weiter: npm run paket && npm run doku && npm run paket, dann npm test.');
    return plan.mehrdeutig.length?2:0}
  catch(e){console.error('Umstellung: '+e.message);if(process.env.VERTONUNG_FEHLER)console.error(e.stack);return 1}}

if(require.main===module)process.exit(haupt(process.argv.slice(2)));
module.exports={plane,fuehreAus,haupt,altHash,kapitelPaare,sammle,besitzer,sprecherVonErzeugung,ZUORDNUNG};
