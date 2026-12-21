#!/usr/bin/env node
"use strict";
/* Inventar der Medien und Mechaniken: kurze Tabellen je Bereich, damit ein Agent vor einem Auftrag sieht, was es schon gibt
   (Name, Maße, was es zeigt, ob und wo das Spiel es benutzt). Erzeugt nach docs/inventar/:
     README.md       Wegweiser, Zahlen, Regeln        szenen.md    Szenenbilder (img/szenen)
     figuren*.md     Figuren: Standbilder, Bildfolgen   gegenstaende.md  Tasche, Instrumente, Karten, Oberfläche
     aufnahmen.md    Musikstücke, Einzeltöne, Stimmen   werkstatt.md Werkstattseiten und Rätselarten
     raeume.md       Räume mit Bildern, Figuren, Rätseln
   Aufruf: node tools/inventar.js            schreibt die Dateien (läuft in npm run doku mit)
           node tools/inventar.js --pruefen  Exit 1, wenn eine Datei veraltet ist oder ein Szenenbild / Figuren-Standbild keine Beschreibung hat (läuft in npm test mit)
           node tools/inventar.js --luecken  listet alle fehlenden Beschreibungen und veraltete Einträge der Quelle (nur Ausgabe, Exit 0)
   Quelle der Beschreibungen (ein Satz je Datei, von Hand gepflegt, Muster mit * erlaubt): docs/inventar/beschreibungen.json.
   „Benutzt in“ kommt aus den geladenen Daten der Welt (raeume.js, data.js: jede Zeichenkette, die ein Dateipfad ist, mit ihrem Pfad in den Daten)
   und aus der Suche nach dem Pfad im Code (Skripte aus skripte.json, welt.css, index.html, Manifest; Kommentare zählen nicht). Dazu wenige
   ausdrückliche Regeln für Pfade, die der Code zusammensetzt (siehe nutzung). Treffer nur in werkstatt/, tests/ oder docs/ gelten nicht als benutzt.
   Die Dateien sind erzeugt: nie von Hand ändern. Keine Zeitstempel, feste Sortierung: zwei Läufe hintereinander ändern nichts. */
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const{masse}=require('./uebersichten.js'); // liest Breite und Höhe aus dem Dateikopf
const AUS='docs/inventar',QUELLE=AUS+'/beschreibungen.json';
const KOPF='Erzeugt von `tools/inventar.js` (`npm run doku`), nicht von Hand ändern. Sätze zu den Bildern und Aufnahmen: `docs/inventar/beschreibungen.json`.';

/* Gruppierung der Figuren wie in tools/uebersichten.js (der Test tests/inventar.test.js vergleicht die Tabellen mit dem Text dort) */
const BILDER=8; // eine Bildfolge hat acht Bilder nebeneinander, außer den hier genannten
const BILDER_JE={'grischa-kurbeln':16,'grischa-waermen':16,'buch-greift':16,'grischa-orgel-dreht':12,'grischa-orgel-greift':10,'grischa-orgel-laesst-los':12};
const FIGUR_VON={grischa:'drehorgel'}; // Dateien, deren Name mit einem anderen Wort beginnt als die Figur
const NAMEN={junge:'Junge (Spieler)',maedchen:'Mädchen (Spielerin)',pip:'Pip',tsch:'Tschaikowski',erz:'Erzählerin',nuss:'Nussknacker',koenig:'Mäusekönig',fee:'Zuckerfee',clara:'Clara',drehorgel:'Grischa, der Drehorgelspieler',buch:'Buchhändler'};
const VORN=['maedchen','junge','pip'];
const HAUPT=new Set([...VORN,'tsch','erz','nuss','koenig','fee','clara','drehorgel','buch','maus','dirigent']); // figuren.md; die übrigen (Statisten in Räumen) stehen in figuren-weitere.md

/* ---------- kleine Helfer ---------- */
const vgl=(a,b)=>a<b?-1:a>b?1:0;
const lies=rel=>fs.readFileSync(path.join(root,rel),'utf8');
const gibt=rel=>fs.existsSync(path.join(root,rel));
const BILD=/\.(webp|jpg|png)$/;
function baum(ordner,re){ // alle Dateien unter ordner (rekursiv), sortiert; re filtert den Namen
  const aus=[],gehe=d=>{if(!gibt(d))return;for(const e of fs.readdirSync(path.join(root,d),{withFileTypes:true})){const rel=d+'/'+e.name;if(e.name.startsWith('.'))continue;if(e.isDirectory())gehe(rel);else if(!re||re.test(e.name))aus.push(rel)}};
  gehe(ordner);return aus.sort(vgl)}
const kb=rel=>{const k=fs.statSync(path.join(root,rel)).size/1024;return(k<10?k.toFixed(1):String(Math.round(k))).replace('.',',')};
const mass=rel=>{if(/\.svg$/.test(rel))return{b:0,h:0};return masse(path.join(root,rel))};
const zelle=s=>String(s).replace(/\|/g,'\\|').replace(/\r?\n/g,' ');
const tabelle=(kopf,zeilen)=>[`| ${kopf.join(' | ')} |`,`|${kopf.map(()=>'---').join('|')}|`,...zeilen.map(z=>`| ${z.map(zelle).join(' | ')} |`)].join('\n');
const code=s=>'`'+s+'`';
const stamm=rel=>rel.replace(/\.[a-z0-9]+$/i,'');
const figurVon=rel=>{const f=path.basename(rel).replace(/\.[a-z]+$/,'').split('-')[0];return FIGUR_VON[f]||f};
const bilderVon=rel=>BILDER_JE[path.basename(rel).replace(/\.[a-z]+$/,'')]||BILDER;

/* ---------- Beschreibungen ---------- */
const muster=m=>new RegExp('^'+m.split('*').map(t=>t.replace(/[.+?^${}()|[\]\\]/g,'\\$&')).join('[^/]*')+'$');
function beschreibung(rel,tab){ // genauer Pfad vor Muster, unter den Mustern das mit dem längsten festen Text; sonst null
  if(Object.prototype.hasOwnProperty.call(tab,rel))return tab[rel];
  let best=null,len=-1;
  for(const[m,t]of Object.entries(tab)){if(!m.includes('*'))continue;if(muster(m).test(rel)&&m.replace(/\*/g,'').length>len){best=t;len=m.replace(/\*/g,'').length}}
  return best}
function ladeBeschreibungen(){
  if(!gibt(QUELLE))return{};
  let j;try{j=JSON.parse(lies(QUELLE))}catch(e){throw new Error(QUELLE+' nicht lesbar: '+e.message)}
  for(const[k,v]of Object.entries(j))if(typeof v!=='string'||!v.trim())throw new Error(QUELLE+': '+k+' braucht einen Satz (Text)');
  return j}

/* ---------- Daten der Welt ---------- */
const{aufnahmeSchluessel}=require('../aufnahme.js'); // Name der Sprachaufnahme: Sprecherkürzel und Text, dieselbe Funktion wie im Spiel
const PFAD=/^(img|audio)\/.+\.[A-Za-z0-9]+$/;
const KURZ=/^[a-z]+\/[\w\-/]+$/; // „stuecke/marsch/marsch-summen-1-16“: Weg ohne audio/ und .mp3
function weltLaden(){
  const W=require('../raeume.js');
  const d=require('./lade.js').lade(['WHO','CH','INSTR','STUECKE','QUIZ'],{nur:['data.js']});
  const welt={...W,...d};
  for(const k of Object.keys(welt))if(typeof welt[k]==='function')delete welt[k];
  const m=lies('app.js').match(/const FIG=\{([^}]*)\}/),fig={};
  if(m)for(const[,k,n]of m[1].matchAll(/(\w+):\['([\w-]+)'/g))fig[k]=n; // Sprecher → Bilddatei img/fig/<n>.webp
  return{welt,fig,who:d.WHO}}

/* Wandert durch alle Daten. Rückgabe: daten (Pfad → [{label,name}]), figuren (Name → [label]), gibt (Gegenstand → [label]), texte (Name der Aufnahme: Schlüssel aus Sprecher und Text → Sprecherbuchstabe oder '' für Text ohne Sprecherzeichen, den die Erzählerin spricht). */
function wandere(welt){
  const daten=new Map(),figuren=new Map(),gibtVon=new Map(),texte=new Map();
  const add=(m,k,v)=>{if(!m.has(k))m.set(k,[]);const l=m.get(k);if(!l.some(x=>JSON.stringify(x)===JSON.stringify(v)))l.push(v)};
  const bedingung=e=>{const t=[];if(Array.isArray(e.wenn)&&e.wenn.length)t.push('wenn '+e.wenn.join(','));if(Array.isArray(e.nicht)&&e.nicht.length)t.push('nicht '+e.nicht.join(','));return t.length?' ('+t.join('; ')+')':''};
  const geh=(o,pfad,eltern)=>{
    if(typeof o==='string'){
      const schluessel=pfad.slice(pfad.lastIndexOf('.')+1).replace(/\[.*$/,'');
      const m=o.match(/^([A-Z][A-Z0-9]?)\|([\s\S]*)$/);
      if(m){texte.set(aufnahmeSchluessel(m[1],m[2]),m[1])}else{const k=aufnahmeSchluessel('',o);if(!texte.has(k))texte.set(k,'')}
      if(PFAD.test(o))add(daten,o,{label:pfad,name:eltern&&typeof eltern.name==='string'?eltern.name:eltern&&typeof eltern.text==='string'?eltern.text:''});
      else if(KURZ.test(o)){add(daten,'audio/'+o+'.mp3',{label:pfad,name:''})}
      if(/\.figur[A-Za-z]*(\.|$)/.test(pfad)&&/^[\w-]+$/.test(o))add(figuren,o,pfad); // Feld figur…, auch verschachtelt (figurVorspiel.kontrabass)
      if(schluessel==='gibt'&&/^\w+$/.test(o))add(gibtVon,o,pfad.slice(0,pfad.lastIndexOf('.')));
      return}
    if(Array.isArray(o)){o.forEach((e,i)=>geh(e,pfad+'['+(e&&typeof e==='object'&&typeof e.id==='string'?e.id:i)+(e&&typeof e==='object'&&!Array.isArray(e)?bedingung(e):'')+']',o));return}
    if(o&&typeof o==='object')for(const[k,v]of Object.entries(o))geh(v,pfad?pfad+'.'+k:k,o)};
  for(const[name,wert]of Object.entries(welt)){
    if(name==='RAEUME')for(const[id,r]of Object.entries(wert))geh(r,id,null);
    else geh(wert,name,null)}
  return{daten,figuren,gibt:gibtVon,texte}}

/* ---------- Code, Werkstatt, Tests, Doku: welche Pfade kommen wo vor ---------- */
function ohneKommentare(text,art){ // nimmt Kommentare weg; Zeichenketten bleiben (einfach: ' " ` , // und /* */ )
  if(art==='html')return text.replace(/<!--[\s\S]*?-->/g,' ');
  if(art==='css')return text.replace(/\/\*[\s\S]*?\*\//g,' ');
  let o='',i=0;const n=text.length;
  while(i<n){
    const c=text[i],d=text[i+1];
    if(c==='/'&&d==='*'){const e=text.indexOf('*/',i+2);i=e<0?n:e+2;o+=' ';continue}
    if(c==='/'&&d==='/'&&(i===0||/[\s;,{}()]/.test(text[i-1]))){while(i<n&&text[i]!=='\n')i++;continue}
    if(c==='"'||c==="'"||c==='`'){let j=i+1;while(j<n&&text[j]!==c){if(text[j]==='\\')j++;else if(text[j]==='\n'&&c!=='`')break;j++}o+=text.slice(i,j+1);i=j+1;continue}
    o+=c;i++}
  return o}
function pfadeIn(text){ // {datei:Set, ordner:Set, praefix:Set}
  const r={datei:new Set(),ordner:new Set(),praefix:new Set()};
  for(const[m]of text.matchAll(/\b(?:img|audio)\/[\w\-/.]*/g)){
    const p=m.replace(/\.+$/,'');
    if(p.endsWith('/'))r.ordner.add(p);else if(/\.[A-Za-z0-9]+$/.test(p))r.datei.add(p);else r.praefix.add(p)}
  return r}
const artVon=rel=>/\.css$/.test(rel)?'css':/\.(html|webmanifest)$/.test(rel)?'html':'js';
function indexiere(dateien,ohneKomm){ // dateien: {rel:text} → {datei:Map, ordner:Map, praefix:Map, komm:Map} (Pfad → [rel der Datei])
  const x={datei:new Map(),ordner:new Map(),praefix:new Map(),komm:new Map()};
  const put=(m,k,rel)=>{if(!m.has(k))m.set(k,[]);if(!m.get(k).includes(rel))m.get(k).push(rel)};
  for(const rel of Object.keys(dateien).sort(vgl)){
    const roh=pfadeIn(dateien[rel]);
    const rein=ohneKomm?pfadeIn(ohneKommentare(dateien[rel],artVon(rel))):roh;
    for(const k of['datei','ordner','praefix'])for(const p of rein[k])put(x[k],p,rel);
    if(ohneKomm)for(const p of roh.datei)if(!rein.datei.has(p))put(x.komm,p,rel)}
  return x}

/* eingaben: {welt, fig, code:{rel:text}, werkstatt:{…}, tests:{…}, doku:{…}, spiel:[Pfade aus audio/spiel/index.json]} */
function baueKontext(e){
  const w=wandere(e.welt);
  const rein={};for(const[r,t]of Object.entries(e.code))rein[r]=ohneKommentare(t,artVon(r));
  return{...w,rein,welt:e.welt,fig:e.fig||{},code:indexiere(e.code,true),werk:indexiere(e.werkstatt||{}),test:indexiere(e.tests||{}),doku:indexiere(e.doku||{}),spiel:new Set(e.spiel||[])}}

/* Wie benutzt das Spiel diese Datei? Rückgabe {daten:[{label,name}], code:[Text], kommentar, werkstatt, test, doku (je Liste von Dateien), benutzt}.
   Ausdrückliche Regeln für Pfade, die der Code zusammensetzt (hier ergänzen, wenn neue Weisen dazukommen):
   - img/fig/<name>.webp: Name steht in einem Feld figur… der Orte, in der Tabelle FIG (app.js, Sprecher der Sprechblasen) oder als Zeichenkette in einer Datei, die img/fig/ zusammensetzt
   - Ordner, den eine Zeichenkette im Code vollständig nennt (zum Beispiel 'img/szenen/loge-buehne/'): alle Dateien unmittelbar darin
   - bloßer Anfang im Code (zum Beispiel 'img/szene' + Nummer): Dateien, die so beginnen und danach nur Name und Endung haben
   - audio/spiel/<instrument>/<ton>.mp3: stehen in audio/spiel/index.json, und der Code nennt den Ordner audio/spiel/ */
function nutzung(rel,k){
  const n={daten:[...(k.daten.get(rel)||[])],code:[],kommentar:[],werkstatt:[],test:[],doku:[]};
  for(const f of k.code.datei.get(rel)||[])n.code.push(f);
  const dir=path.posix.dirname(rel),name=stamm(path.posix.basename(rel));
  if(dir==='img/fig'){
    for(const l of k.figuren.get(name)||[])n.daten.push({label:l,name:''});
    if(Object.values(k.fig).includes(name))n.code.push('Sprechblase (FIG in app.js)');
    if(!n.daten.length&&!n.code.length)for(const f of k.code.ordner.get('img/fig/')||[])if(new RegExp(`['"]${name}['"]`).test(k.rein[f]))n.code.push(f+' (Name im Code)')} // nur, wenn sonst nichts gefunden
  else for(const f of k.code.ordner.get(dir+'/')||[])n.code.push(f+' (Ordner)');
  for(const[p,fs_]of k.code.praefix)if(rel.startsWith(p)&&/^[\w-]*\.[a-z0-9]+$/i.test(rel.slice(p.length)))for(const f of fs_)n.code.push(f+' (Nummer)');
  if(k.spiel.has(rel)&&k.code.ordner.has('audio/spiel/'))n.code.push('audio/spiel/index.json (Töne, geladen von '+k.code.ordner.get('audio/spiel/')[0]+')');
  n.code=[...new Set(n.code)];
  if(n.daten.length)n.code=n.code.filter(f=>!/^(raeume\/|data\.js)/.test(f)); // dieselbe Stelle, schon mit ihrem Pfad in den Daten genannt
  n.kommentar=k.code.komm.get(rel)||[];
  n.werkstatt=k.werk.datei.get(rel)||[];
  n.test=k.test.datei.get(rel)||[];
  n.doku=k.doku.datei.get(rel)||[];
  n.benutzt=n.daten.length>0||n.code.length>0;
  return n}
/* genau eine Einstufung je Datei */
const einstufung=n=>n.benutzt?'benutzt':n.werkstatt.length?'nur Werkstatt':n.test.length?'nur Test':n.doku.length?'nur Doku':n.kommentar.length?'nur Kommentar':'unbenutzt';
const kurz=(l,max=2)=>l.slice(0,max).map(code).join(', ')+(l.length>max?` (+${l.length-max})`:'');
function benutztIn(n,max=3){
  const teile=[...n.daten.map(d=>d.label),...n.code];
  if(teile.length)return kurz(teile,max);
  const z=[];
  if(n.werkstatt.length)z.push('nur Werkstatt: '+kurz(n.werkstatt,1));
  if(n.test.length)z.push('nur Test: '+kurz(n.test,1));
  if(n.doku.length)z.push('nur Doku: '+kurz(n.doku,1));
  if(n.kommentar.length)z.push('nur Kommentar: '+kurz(n.kommentar,1));
  return'**unbenutzt**'+(z.length?' ('+z.join('; ')+')':'')}

/* ---------- Eingaben aus dem Arbeitsordner ---------- */
function eingaben(){
  const{welt,fig,who}=weltLaden();
  const lesen=liste=>Object.fromEntries(liste.map(r=>[r,lies(r)]));
  const skripte=require('./lade.js').liste(root);
  const festen=['welt.css','index.html','manifest.webmanifest','rechtliches.html'].filter(gibt);
  const textart=/\.(js|html|css|json|md|webmanifest)$/;
  const werk=baum('werkstatt',textart).filter(r=>!/\/medien\//.test(r));
  const tests=baum('tests',/\.js$/);
  const doku=baum('docs',/\.md$/).filter(r=>!/^docs\/(medien|kosten|drehbuch)\.md$/.test(r)&&!r.startsWith(AUS+'/'));
  let spiel=[];if(gibt('audio/spiel/index.json')){const j=JSON.parse(lies('audio/spiel/index.json'));spiel=Object.values(j.instrumente).flatMap(i=>Object.values(i.toene).map(t=>'audio/spiel/'+t.datei))}
  const k=baueKontext({welt,fig,code:lesen([...skripte,...festen]),werkstatt:lesen(werk),tests:lesen(tests),doku:lesen(doku),spiel});
  return{welt,fig,who,k}}

/* ---------- Seiten ---------- */
const ohneBeschr='(Beschreibung fehlt)';
function kontextSeite(tab,k){
  const luecken=[];
  const beschr=(rel,pflicht,daten)=>{
    const t=beschreibung(rel,tab);if(t!==null)return t;
    if(/^docs\/medien-quellen\/kandidaten\//.test(rel))return'Vorschlag: '+path.posix.basename(rel).replace(/^[^-]*--/,'').replace(/\.[a-z]+$/,'').replace(/-/g,' ');
    const nm=[...new Set(daten||(k.daten.get(rel)||[]).map(d=>d.name).filter(Boolean))];
    if(nm.length===1&&!pflicht)return nm[0];
    luecken.push({rel,pflicht});return ohneBeschr};
  return{beschr,luecken}}

function bildZeile(rel,k,b,pflicht,extra){ // Datei | Maße | KB | Beschreibung | Benutzt in
  const m=mass(rel),n=nutzung(rel,k);
  return{rel,n,zeile:[code(rel),m.b?`${m.b}×${m.h}`:'SVG',kb(rel),b.beschr(rel,pflicht),benutztIn(n)],...extra}}
const zaehle=(zeilen)=>({anzahl:zeilen.length,unbenutzt:zeilen.filter(z=>!z.n.benutzt).length});
const unbenutztListe=zeilen=>{const u=zeilen.filter(z=>!z.n.benutzt).map(z=>code(z.rel.replace(/^img\/szenen\//,'')));return u.length?`**Unbenutzt (${u.length}):** ${u.join(', ')}`:'Alles wird benutzt.'};

function szenen(tab,k){
  const b=kontextSeite(tab,k),kopf=['Datei','Maße','KB','Beschreibung','Benutzt in'];
  const zs=baum('img/szenen',BILD).sort((a,c)=>vgl(stamm(a),stamm(c))).map(r=>bildZeile(r,k,b,true));
  const alt=[...baum('img').filter(r=>/^img\/(szene\d|karte|portraet)/.test(r)&&r.split('/').length===2&&BILD.test(r))].map(r=>bildZeile(r,k,b,false));
  const text=[`# Szenenbilder (\`img/szenen/\`)`,'',KOPF,'',
    'Ein Bild je Zeile, nach Namen geordnet, Varianten desselben Orts stehen beieinander (Grundbild zuerst). „Benutzt in“: Raum-id und Feld in `raeume/` (bei Varianten die Bedingung), sonst die Code-Datei; **unbenutzt**: nichts im Spiel verweist darauf. Räume und ihre Bilder: `raeume.md`.','',
    `${zs.length} Bilder. ${unbenutztListe(zs)}`,'',tabelle(kopf,zs.map(z=>z.zeile)),'',
    '## Bisherige Kapitelreise (nicht die Spielwelt)','',tabelle(kopf,alt.map(z=>z.zeile)),''].join('\n');
  return{text,...zaehle([...zs,...alt]),luecken:b.luecken}}

/* Figuren: Gruppen wie in tools/uebersichten.js */
function figurenSammeln(){
  const gr=new Map(),zu=(f,e)=>{if(!gr.has(f))gr.set(f,{bild:[],folge:[],kandidat:[]});gr.get(f)[e.art].push(e.rel)};
  const liste=(o,f=()=>true)=>baum(o,BILD).filter(r=>r.split('/').length===o.split('/').length+1&&f(path.posix.basename(r)));
  for(const r of[...liste('img/spieler'),...liste('img/fig')])zu(figurVon(r),{art:'bild',rel:r});
  for(const r of[...liste('img/anim/spieler'),...liste('img/anim/fig'),...liste('img/anim',n=>/^pip-/.test(n))])zu(figurVon(r),{art:'folge',rel:r});
  for(const r of liste('docs/medien-quellen/kandidaten',n=>n.includes('--')))zu(path.posix.basename(r).split('--')[0],{art:'kandidat',rel:r});
  return gr}
const NAMEN_ZUSATZ={maus:'Maus (graue Maus)',korrepetitor:'Korrepetitor',dirigent:'Dirigent'}; // Figuren, die weder in NAMEN noch in FIG/WHO stehen
function figurenSeiten(tab,k,who){
  const b=kontextSeite(tab,k),gr=figurenSammeln();
  const name=id=>NAMEN[id]||NAMEN_ZUSATZ[id]||(()=>{const l=Object.entries(k.fig).find(([,n])=>n===id);return l&&who&&who[l[0]]?who[l[0]][1]:id})();
  const rang=f=>VORN.includes(f)?VORN.indexOf(f):VORN.length;
  const ids=[...gr.keys()].sort((a,c)=>rang(a)-rang(c)||vgl(a,c));
  const teile={haupt:[],weitere:[]},zz={haupt:[],weitere:[]};
  for(const id of ids){
    const g=gr.get(id),bilder=g.bild.map(r=>{const z=bildZeile(r,k,b,true);z.zeile[1]='Standbild '+z.zeile[1];return z});
    const folgen=g.folge.map(r=>{const m=mass(r),n=bilderVon(r),z=bildZeile(r,k,b,false);z.zeile[1]=`Bildfolge ${n} × ${Math.round(m.b/n)}×${m.h}`;return z});
    const kand=g.kandidat.map(r=>{const z=bildZeile(r,k,b,false);z.n={...z.n,benutzt:true};z.zeile[1]='Vorschlag '+z.zeile[1];z.zeile[4]='Vorschlag, nicht im Spiel';return z});
    zz[HAUPT.has(id)?'haupt':'weitere'].push(...bilder,...folgen);
    const raeume=[...new Set(bilder.flatMap(z=>z.n.daten.map(d=>d.label.split('.')[0])).filter(l=>/^[a-z_0-9]+$/.test(l)))].sort(vgl);
    const sprecher=Object.entries(k.fig).filter(([,n])=>bilder.some(z=>z.rel==='img/fig/'+n+'.webp')).map(([x])=>x).sort(vgl);
    const unben=[...bilder,...folgen].filter(z=>!z.n.benutzt).length;
    const s=[`## ${name(id)} (${code(id)})`,'',`${raeume.length?'Steht als Figur im Raum in: '+raeume.map(code).join(', '):'Steht in keinem Raum als eigene Figur'}${sprecher.length?`; Sprecher ${sprecher.join(', ')} (Sprechblasen)`:''}. Standbilder: ${bilder.length}, Bildfolgen: ${folgen.length}${kand.length?`, Vorschläge: ${kand.length}`:''}; unbenutzt: ${unben}.`,'',
      tabelle(['Datei','Art, Maße','KB','Beschreibung','Benutzt in'],[...bilder,...folgen,...kand].map(z=>z.zeile)),''];
    (HAUPT.has(id)?teile.haupt:teile.weitere).push(s.join('\n'))}
  const kopf=(titel,rest)=>[`# ${titel}`,'',KOPF,'',rest,''].join('\n');
  const text={
    'figuren.md':kopf('Figuren: Spieler, Pip und Hauptfiguren','Je Figur eine Tabelle mit den Standbildern (`img/spieler`, `img/fig`) und den Bildfolgen (`img/anim`: Laufen, Ruhe, besondere Bewegungen; acht Bilder nebeneinander, außer wo die Zahl dabeisteht), zusammengefasst nach dem Anfang des Dateinamens (Gruppierung wie `tools/uebersichten.js`; `docs/darsteller.html` zeigt dieselben Bilder als Seite). „Benutzt in“: Raum.Ort.Feld mit `figur:…` oder die Code-Datei. Personen, die nur an einem Ort stehen: `figuren-weitere.md`.')+'\n'+teile.haupt.join('\n'),
    'figuren-weitere.md':kopf('Figuren: weitere Personen in den Räumen','Gleicher Aufbau wie `figuren.md`, für die Personen, die nur an einem Ort stehen (Händlerin, Wirt, Tänzer, Musiker). Spieler, Pip und Hauptfiguren: `figuren.md`.')+'\n'+teile.weitere.join('\n')};
  return{text,haupt:zaehle(zz.haupt),weitere:zaehle(zz.weitere),luecken:b.luecken}}

function gegenstaende(tab,k){
  const b=kontextSeite(tab,k),G=k.welt.GEGENSTAENDE||{};
  const tasche=Object.entries(G).sort((a,c)=>vgl(a[0],c[0])).map(([id,g])=>[code(id),g.name||'',g.bild?code(g.bild):(g.instrument?'Instrument '+g.instrument:'(kein Bild)'),(k.gibt.get(id)||[]).slice(0,2).map(code).join(', ')||'–']);
  const abschnitte=[['Bilder der Gegenstände','img/gegenstaende',true],['Instrumente','img/instrumente',true],['Karten (Bildkarten zum Ordnen)','img/karten',true],['Celesta','img/celesta',true],['Oberfläche (Tasche, Notizbuch, Schriftzug)','img/ui',true],['App-Icons','img/icon',true]];
  const zs=[],teile=[];
  for(const[titel,ordner]of abschnitte){const l=baum(ordner,BILD).map(r=>bildZeile(r,k,b,false));zs.push(...l);teile.push(`## ${titel} (${code(ordner)})`,'',tabelle(['Datei','Maße','KB','Beschreibung','Benutzt in'],l.map(z=>z.zeile)),'')}
  const sonst=[...baum('img',/\.svg$/).filter(r=>r.split('/').length===2),...baum('img/anim',BILD).filter(r=>r.split('/').length===3&&!/^pip-/.test(path.posix.basename(r)))].map(r=>bildZeile(r,k,b,false));
  zs.push(...sonst);teile.push('## Einzelne Bilder und Bildfolgen von Dingen','',tabelle(['Datei','Maße','KB','Beschreibung','Benutzt in'],sonst.map(z=>z.zeile)),'');
  const text=['# Gegenstände, Instrumente, Karten, Oberfläche','',KOPF,'',
    'Oben die Gegenstände der Tasche aus den Daten (`raeume/gegenstaende.js`; „Gegeben von“ = Ort, an dem `gibt:` den Gegenstand ins Spiel bringt; – = nicht über `gibt:`, sondern aus Teilen zusammengesetzt oder auf anderem Weg erhalten), darunter die Bilddateien je Ordner. Instrumente der Instrumentenkunde: `KATALOG.instrumente` in `raeume/katalog.js`, Töne: `aufnahmen.md`. Figuren: `figuren.md`.','',
    `## Gegenstände der Tasche (${tasche.length}, aus \`raeume/gegenstaende.js\`)`,'',tabelle(['Id','Name','Bild','Gegeben von'],tasche),'',...teile].join('\n');
  return{text,anzahl:zs.length+tasche.length,unbenutzt:zs.filter(z=>!z.n.benutzt).length,luecken:b.luecken,tasche:tasche.length}}

/* MP3: Dauer aus dem Xing-/Info-Kopf (genau), sonst aus Größe und Bitrate (nur Näherung für gleichbleibende Rate); null, wenn nicht lesbar */
function mp3Dauer(datei){
  const b=fs.readFileSync(datei);let i=0;
  if(b.toString('latin1',0,3)==='ID3')i=10+(((b[6]&127)<<21)|((b[7]&127)<<14)|((b[8]&127)<<7)|(b[9]&127));
  while(i+4<b.length&&!(b[i]===0xff&&(b[i+1]&0xe0)===0xe0))i++;
  if(i+4>=b.length)return null;
  const h=b.readUInt32BE(i),ver=(h>>19)&3,lay=(h>>17)&3,bi=(h>>12)&15,sr=(h>>10)&3;
  if(ver===1||lay!==1||bi===0||bi===15||sr===3)return null; // nur MPEG 1, 2, 2.5 Layer III
  const v1=ver===3,mono=((h>>6)&3)===3,kbps=(v1?[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320]:[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160])[bi];
  const rate=[44100,48000,32000][sr]/(v1?1:ver===2?2:4),spf=v1?1152:576;
  const off=i+4+(((h>>16)&1)?0:2)+(v1?(mono?17:32):(mono?9:17)),tag=b.toString('latin1',off,off+4);
  if((tag==='Xing'||tag==='Info')&&(b.readUInt32BE(off+4)&1))return b.readUInt32BE(off+8)*spf/rate;
  return(b.length-i)*8/(kbps*1000)}
const sek=s=>s===null?'?':s.toFixed(1).replace('.',',')+' s';
const NOTEN=['c','cis','d','dis','e','f','fis','g','gis','a','ais','h'];
const noteName=midi=>NOTEN[midi%12]+(Math.floor(midi/12)-1);

function aufnahmen(tab,k,who){
  const b=kontextSeite(tab,k),kopf=['Datei','Dauer','KB','Beschreibung','Benutzt in'];
  const M=(k.welt.KATALOG&&k.welt.KATALOG.melodien)||{};
  const zeile=(rel,beschrDaten)=>{const n=nutzung(rel,k);return{rel,n,zeile:[code(rel),sek(mp3Dauer(path.join(root,rel))),kb(rel),b.beschr(rel,false,beschrDaten),benutztIn(n)]}};
  const stuecke=baum('audio/stuecke',/\.mp3$/).map(r=>{const m=path.posix.basename(r).match(/^(.+?)-([a-z]+)-(\d+)-(\d+)\.mp3$/);const st=m?m[1]:'?',z=zeile(r,m&&M[st]?[`${M[st].name}, Fassung ${m[2]}, Takte ${m[3]} bis ${m[4]}`]:null);if(m&&M[st]&&beschreibung(r,tab)!==null)z.zeile[3]=`${M[st].name}, Takte ${m[3]} bis ${m[4]}: ${beschreibung(r,tab)}`;return z});
  const instr=baum('audio/instr',/\.mp3$/).map(r=>zeile(r,(()=>{const I=(k.welt.KATALOG&&k.welt.KATALOG.instrumente)||{},id=stamm(path.posix.basename(r)),e=I[id]||Object.values(I).find(x=>stamm(path.posix.basename(x.klang||''))===id);return e?[`${e.name}: Klangprobe (${e.familie})`]:null})()));
  const nk=baum('audio/nk',/\.mp3$/).map(r=>zeile(r,null));
  /* Einzeltöne */
  const toene=[];let tonDateien=0;
  if(gibt('audio/spiel/index.json')){const j=JSON.parse(lies('audio/spiel/index.json'));
    for(const[id,i]of Object.entries(j.instrumente).sort((a,c)=>vgl(a[0],c[0]))){
      const t=Object.values(i.toene).sort((a,c)=>a.midi-c.midi),dateien=t.map(x=>'audio/spiel/'+x.datei),nn=dateien.map(r=>nutzung(r,k));
      tonDateien+=t.length;
      const beschr=beschreibung('audio/spiel/'+id+'/*',tab)||'';
      toene.push({id,n:{benutzt:nn.some(x=>x.benutzt)},zeile:[code('audio/spiel/'+id+'/'),i.art,t.length,i.art==='schlag'?'Schläge, keine Tonhöhen':t.length?`${noteName(t[0].midi)} bis ${noteName(t[t.length-1].midi)}`:'',nn.some(x=>x.benutzt)?`${nn.filter(x=>x.benutzt).length} Töne über audio/spiel/index.json`:'**unbenutzt**',beschr||ohneBeschr]});
      if(!beschr)b.luecken.push({rel:'audio/spiel/'+id+'/*',pflicht:false})}}
  /* Stimmproben */
  let proben=[];const sp='docs/medien-quellen/stimmproben/stimmproben.json';
  if(gibt(sp))proben=JSON.parse(lies(sp)).map(p=>[p.figur,p.name,p.gewaehlt?'gewählt':'',p.beschreibung||'',code('docs/medien-quellen/stimmproben/'+p.datei)]);
  /* Sprachaufnahmen: Name = Schlüssel aus Sprecher und Text (aufnahme.js); Sprecher aus dem Buchstaben vor dem | in den Texten der Welt */
  const vo=baum('audio/vo',/\.mp3$/),nachHash=k.texte;
  const je=new Map();
  for(const r of vo){const h=path.posix.basename(r,'.mp3');const s=nachHash.has(h)?nachHash.get(h):null;const sn=s===null?'ohne Text in den heutigen Daten (bisherige Reise oder früherer Wortlaut)':s===''?'Text ohne Sprecherzeichen (Antwort, Frage, Karte)':(who&&who[s]?who[s][1]:s);je.set(sn,(je.get(sn)||0)+1)}
  const voZeilen=[...je.entries()].sort((a,c)=>c[1]-a[1]||vgl(a[0],c[0])).map(([s,n])=>[s,n]);
  const luft=[...stuecke,...instr,...nk];
  const text=['# Aufnahmen','',KOPF,'',
    'Musik und Töne unter `audio/`. Dauer aus dem MP3-Kopf (ungefähr, ohne Abhängigkeit gelesen). „Benutzt in“ wie bei den Bildern; `audio/vo/` (Sprache) nur als Zahlen. Herkunft und Lizenz: `docs/medien.md`; Takte stehen im Dateinamen (`<stück>-<fassung>-<von>-<bis>.mp3`).','',
    `## Musikstücke der Spielwelt (\`audio/stuecke/\`, ${stuecke.length} Dateien)`,'','Fassungen: orchester, klavier, spieluhr, summen (gesummt), drehorgel und je Stück besondere Fassungen. Zeiten je Note und Takt: `audio/stuecke/zeiten.json` (nicht jede Zeile hier).','',tabelle(kopf,stuecke.map(z=>z.zeile)),'',
    `## Einzeltöne zum Selberspielen (\`audio/spiel/\`, ${tonDateien} Töne in ${toene.length} Instrumenten)`,'','Index: `audio/spiel/index.json` (Ton, midi, Vorlauf, Quelle). Je Instrument nur Zahl und Umfang, nicht jede Datei.','',tabelle(['Ordner','Art','Töne','Umfang','Benutzt in','Beschreibung'],toene.map(t=>t.zeile)),'',
    `## Instrumentenproben (\`audio/instr/\`, ${instr.length} Dateien)`,'',tabelle(kopf,instr.map(z=>z.zeile)),'',
    `## Bisherige Kapitelreise (\`audio/nk/\`, ${nk.length} Dateien)`,'',tabelle(kopf,nk.map(z=>z.zeile)),'',
    `## Stimmproben (\`docs/medien-quellen/stimmproben/\`, ${proben.length}, nicht im Spiel)`,'',proben.length?tabelle(['Figur','Name','Wahl','Beschreibung','Datei'],proben):'Keine.','',
    `## Sprachaufnahmen (\`audio/vo/\`, ${vo.length} Dateien)`,'','Dateiname = Schlüssel aus Sprecherkürzel und Text (`aufnahmeSchluessel` in `aufnahme.js`; Verfahren: `STATUS.md`, „Text ändern“). Zahl je Sprecher, soweit der Satz in den heutigen Daten steht:','',tabelle(['Sprecher','Aufnahmen'],voZeilen),''].join('\n');
  return{text,anzahl:luft.length+toene.length+proben.length,unbenutzt:luft.filter(z=>!z.n.benutzt).length+toene.filter(t=>!t.n.benutzt).length,luecken:b.luecken,vo:vo.length,toene:tonDateien}}

/* Rätselarten: Schlüssel im Feld raetsel eines Ortes → Name, Datei(en) */
const RAETSELARTEN=[
  ['notenspiel','Notenspiel (Taktspiel)','`ansicht/raetsel/mittippen.js`, `ansicht/notenspiel/`','kein Rätsel im Ort; wahlfrei „Selbst spielen“ nach einem Hören-Ort, im Notizbuch und an der Notenzeile'],
  ['benennen','Stück benennen am Notenpult','`ansicht/notenpult.js`'],
  ['reihenfolge','Bildkarten ordnen','`ansicht/raetsel/ordnen.js`'],
  ['zuordnen','Zuordnen (Paare, Kulissen und Musik)','`ansicht/raetsel/zuordnen.js`'],
  ['dirigieren','Dirigentenpult (Tempo und Lautstärke)','`ansicht/raetsel/dirigent.js`'],
  ['passt','Welches Stück passt?','`ansicht/raetsel/stueck.js`'],
  ['klaenge','Auswahl mit Klängen (Hörauswahl, Vorspiel)','`ansicht/raetsel/auswahl.js`'],
  ['code','Zahlenschloss','`app.js` (`code`)'],
  ['hear','Hörrätsel mit Klangprobe','`app.js` (`choice`)'],
  ['choice','Frage mit Antworten','`app.js` (`choice`)'],
  ['order','Ordnen (bisherige Reise)','`app.js` (`order`)'],
  ['pairs','Paare (bisherige Reise)','`app.js` (`pairs`)'],
  ['game','Minispiel (bisherige Reise)','`app.js` (`GAMES`)']];
const artDerRaetsel=q=>{if(!q||typeof q!=='object')return'?';for(const[s]of RAETSELARTEN)if(q[s]!==undefined&&!(s==='choice'&&q.klaenge))return s;return q.klaenge?'klaenge':'?'};

function raeume(tab,k){
  const R=k.welt.RAEUME||{},akte=k.welt.AKTE||[];
  const aktVon=id=>{const a=akte.find(x=>(x.raeume||[]).includes(id));return a?a.akt:'?'};
  const zeilen=Object.entries(R).map(([id,r])=>{
    const bilder=[r.bild,...(r.bilder||[]).map(x=>x.bild)].filter(Boolean).map(x=>x.replace(/^img\/szenen\//,'')),figuren=[...k.figuren].filter(([,l])=>l.some(x=>x.startsWith(id+'.'))).map(([n])=>n).sort(vgl);
    const arten={};for(const o of r.orte||[])if(o.art==='raetsel'){const a=artDerRaetsel(o.raetsel);arten[a]=(arten[a]||0)+1}
    const nR=Object.values(arten).reduce((s,x)=>s+x,0);
    return{akt:aktVon(id),id,z:[code(id),r.titel||'',aktVon(id),[...new Set(bilder)].map(code).join(', ')||'(kein Bild)',figuren.map(code).join(', ')||'-',(r.orte||[]).length,nR?`${nR} (${Object.entries(arten).sort((a,c)=>vgl(a[0],c[0])).map(([a,n])=>a+' '+n).join(', ')})`:'0',r.fertig?'ja':'nein']}}).sort((a,c)=>(a.akt-c.akt)||0);
  const text=['# Räume','',KOPF,'',`${zeilen.length} Räume der Spielwelt (\`raeume/<id>.js\`), nach Akt und Reihenfolge der Daten. „Szenenbild(er)“: Grundbild und Zustände aus den Daten (Bedingungen: \`szenen.md\`, Spalte „Benutzt in“). „Orte“: Tippstellen im Raum. Rätselarten: \`werkstatt.md\`. \`fertig\`: Raum ist von der Vertonung freigegeben (\`fertig:true\` setzt nur der Auftraggeber).`,'',
    tabelle(['Raum','Titel','Akt','Szenenbild(er)','Figuren','Orte','Rätsel','fertig'],zeilen.map(x=>x.z)),''].join('\n');
  return{text,anzahl:zeilen.length,unbenutzt:0,luecken:[]}}

function werkstatt(tab,k){
  const idx=lies('werkstatt/index.html'),arbeit=gibt('docs/arbeit/werkstatt.md')?lies('docs/arbeit/werkstatt.md'):'';
  const seiten=[...idx.matchAll(/<li><a href="([\w-]+)\/">([^<]*)<\/a>:\s*([^<]*)<\/li>/g)].map(([,d,t,e])=>{
    const imSpiel=arbeit.split('\n').some(l=>l.includes('werkstatt/'+d+'/')&&/ins Spiel übernommen/.test(l));
    const titel=(lies('werkstatt/'+d+'/index.html').match(/<title>([^<]*)<\/title>/)||[,t])[1];
    return[code('werkstatt/'+d+'/'),titel.replace(/\s+[–-]\s+(Werkstatt|Tschaikowsky-Abenteuer)$/,''),e.replace(/\s+/g,' ').trim(),imSpiel?'im Spiel':'Probe']});
  const R=k.welt.RAEUME||{},zaehler={};
  for(const[id,r]of Object.entries(R))for(const o of r.orte||[])if(o.art==='raetsel'){const a=artDerRaetsel(o.raetsel);if(!zaehler[a])zaehler[a]={orte:0,raeume:new Set()};zaehler[a].orte++;zaehler[a].raeume.add(id)}
  const arten=RAETSELARTEN.map(([s,n,d,bem])=>[n,code('raetsel:{'+s+'}'),d,zaehler[s]?zaehler[s].orte:0,zaehler[s]?[...zaehler[s].raeume].sort(vgl).join(', '):(bem||'-')]);
  const unbekannt=zaehler['?']?[['(unbekannte Art)','','Datei eintragen: `RAETSELARTEN` in `tools/inventar.js`',zaehler['?'].orte,[...zaehler['?'].raeume].join(', ')]]:[];
  const artZahl={};for(const r of Object.values(R))for(const o of r.orte||[])artZahl[o.art]=(artZahl[o.art]||0)+1;
  const dateien=baum('ansicht/raetsel',/\.js$/).concat(baum('ansicht/raum',/\.js$/)).map(r=>{
    const t=lies(r),c=t.match(/\/\*\s*([^\n]*)/),kopf=(c?c[1]:'').split(/\.\s/)[0].replace(/\s*\*\/.*$/,'').replace(/\.$/,'').slice(0,120);
    const art=RAETSELARTEN.filter(([,,d])=>d.includes(r)),n=art.reduce((x,[sch])=>x+(zaehler[sch]?zaehler[sch].orte:0),0);
    const vorkommen=/raum\/plakat/.test(r)?`Bildfolgen in den Daten: ${JSON.stringify(R).split('"bildfolge"').length-1}`:/raum\/loge/.test(r)?'Raum `loge`':/notenblatt/.test(r)?`${(k.welt.KOMBI||[]).length} Zusammensetzungen (KOMBI in raeume/)`:art.length?(n||!art[0][3]?`${n} ${n===1?'Ort':'Orte'}`:art[0][3]):'Hilfsteil, kein eigener Ort';
    return[code(r),kopf,vorkommen]});
  const text=['# Werkstatt, Rätselarten und Mechaniken','',KOPF,'',
    'Regel 14 in `AGENTS.md`: Eine neue oder überarbeitete Mechanik wird zuerst in `werkstatt/<name>/` erprobt. Vor einer neuen Mechanik hier nachsehen, ob es sie schon gibt.','',
    `## Werkstattseiten (\`werkstatt/\`, ${seiten.length})`,'','Titel aus dem `<title>`, Satz aus `werkstatt/index.html`, Stand aus `docs/arbeit/werkstatt.md` („ins Spiel übernommen“ oder Probe). Die Seiten werden ausgeliefert, sind aber nicht im Offline-Paket und tragen `noindex`.','',tabelle(['Ordner','Titel','Was es ist','Stand'],seiten),'',
    '## Rätselarten im Spiel','','Art des Ortes `art:\'raetsel\'` nach dem Schlüssel im Feld `raetsel`; Zahl der Orte in den Räumen von `raeume/`. Verteiler: `ansicht/raetsel/loese.js`.','',tabelle(['Rätselart','Schlüssel','Datei','Orte','Räume'],[...arten,...unbekannt]),'',
    '## Andere Arten von Orten','','Zahl der Orte je `art` in allen Räumen: '+Object.entries(artZahl).sort((a,c)=>vgl(a[0],c[0])).map(([a,n])=>`${code(a)} ${n}`).join(', ')+'. Darstellung: `ansicht/tippen.js`, `ansicht/gespraech.js`, `ansicht/orte.js`.','',
    '## Dateien der Rätsel und besonderen Räume (`ansicht/raetsel/`, `ansicht/raum/`)','',tabelle(['Datei','Kopfzeile der Datei','Vorkommen'],dateien),''].join('\n');
  return{text,anzahl:seiten.length+RAETSELARTEN.length+dateien.length,unbenutzt:0,luecken:[]}}

/* ---------- alles zusammen ---------- */
function baueAlles(opt={}){
  const e=eingaben(),tab=opt.tab||ladeBeschreibungen(),k=e.k;
  const s=szenen(tab,k),f=figurenSeiten(tab,k,e.who),g=gegenstaende(tab,k),a=aufnahmen(tab,k,e.who),r=raeume(tab,k),w=werkstatt(tab,k);
  const luecken=[...s.luecken,...f.luecken,...g.luecken,...a.luecken];
  const zeile=(datei,was,x)=>`| [\`${datei}\`](${datei}) | ${was} | ${x.anzahl} | ${x.unbenutzt} |`;
  const readme=['# Inventar: was es schon gibt','',KOPF,'',
    'Vor jedem Auftrag, der Bilder, Bildfolgen, Aufnahmen oder eine Mechanik braucht oder erzeugt: hier die passende Datei lesen und nichts beauftragen, was schon da ist, **auch nicht, wenn das Spiel es nicht benutzt** (Spalte „Benutzt in“: **unbenutzt** heißt, es liegt fertig im Ordner).','',
    '| Datei | Wofür | Einträge | davon unbenutzt |','|---|---|---|---|',
    zeile('szenen.md','Welche Szenenbilder und Varianten eines Orts gibt es?',s),
    zeile('figuren.md','Welche Standbilder und Bildfolgen haben Spieler, Pip und die Hauptfiguren?',f.haupt),
    zeile('figuren-weitere.md','Und die Personen, die nur in einem Raum stehen (Händlerin, Wirt, Tänzer, …)?',f.weitere),
    zeile('gegenstaende.md','Welche Gegenstände, Instrumente, Karten, Oberflächenbilder gibt es?',g),
    zeile('aufnahmen.md','Welche Musikstücke, Einzeltöne, Stimmen gibt es?',a),
    zeile('werkstatt.md','Welche Mechaniken und Rätselarten gibt es, welche Probeseiten?',w),
    zeile('raeume.md','Welcher Raum hat welche Bilder, Figuren, Rätsel?',r),'',
    `Beschreibung fehlt bei ${luecken.length} Einträgen (davon ${luecken.filter(l=>l.pflicht).length} Pflicht: Szenenbilder und Standbilder der Figuren). Liste: \`node tools/inventar.js --luecken\`.`,'',
    '## So findest du etwas','','In der Datei nach dem Ort oder der Figur suchen (`grep -n markt docs/inventar/szenen.md`). Beispiele: „Gibt es einen Markt ohne Drehorgel?“ → `szenen.md`, Zeilen mit `markt`, Beschreibung lesen. „Welche Bildfolgen hat der Buchhändler?“ → `figuren.md`, Abschnitt „Buchhändler“. „Welche Rätselarten gibt es?“ → `werkstatt.md`.','',
    '## Eine Beschreibung ergänzen','',
    'Ein neues Medium bekommt einen Satz in `docs/inventar/beschreibungen.json` (Pfad → was man sieht oder hört, sachlich, mit dem, was es von seinen Varianten unterscheidet; Muster mit `*` gelten für Gruppen, ein genauer Pfad geht vor). Danach `npm run doku`. Ohne Satz für ein Szenenbild oder ein Standbild einer Figur wird `npm test` rot. Die Sätze zu Bildern und Aufnahmen pflegt der Strang `medien`.','',
    '## Wie „benutzt“ ermittelt wird, und wo es täuschen kann','',
    '- Aus den geladenen Daten (`raeume.js`, `data.js`): jede Zeichenkette, die ein Dateipfad ist, mit ihrem Pfad in den Daten (`markt.bild`, `theater_aussen.bilder[0 (wenn plakat_ab)].bild`, `GEGENSTAENDE.plakat.bild`). Dazu Wege ohne `audio/` und `.mp3` (`stuecke/…`).',
    '- Aus dem Code: der vollständige Pfad als Text in den Skripten (`skripte.json`), `welt.css`, `index.html`, `manifest.webmanifest`, `rechtliches.html`; Kommentare zählen nicht.',
    '- Ausdrückliche Regeln für zusammengesetzte Pfade: `img/fig/<name>.webp` (Feld `figur…` eines Ortes, Sprecher in `FIG` in `app.js` oder der Name als Zeichenkette in einer Datei, die `img/fig/` zusammensetzt), ein Ordner, den eine Zeichenkette im Code ganz nennt, bloße Anfänge wie `img/szene`, Töne aus `audio/spiel/index.json`.',
    '- Treffer nur in `werkstatt/`, `tests/` oder `docs/` zählen **nicht**: sie stehen als „nur Werkstatt“, „nur Test“, „nur Doku“ bei den unbenutzten.',
    '- Täuschen kann es: (1) ein Pfad, den der Code auf neue Weise zusammensetzt, erscheint als unbenutzt; (2) eine Datei, die nur ein Ordner-Treffer oder ein Datenfeld nennt, gilt als benutzt, auch wenn die Bedingung im Spiel nie eintritt; (3) `audio/spiel/` und Ordner-Treffer sind grob (ein Ton gilt als benutzt, sobald der Index geladen wird); (4) Sprachaufnahmen (`audio/vo/`) stehen nur als Zahl da.',
    '- Die Ruhebewegungen (`img/anim/*/*-ruhe.webp`) sind laut `tools/paket.js` noch nicht im Spiel und nicht im Offline-Paket.','',
    '## Was nicht hier steht','','Texte und Abläufe: `docs/drehbuch.md`. Herkunft, Erzeugungs-Ids, Kosten und Lizenzen der Medien: `docs/medien.md` (1 000+ Zeilen, gezielt suchen). Bilder ansehen: `docs/szenen.html`, `docs/darsteller.html`, `docs/gegenstaende.html`. Die Dateien dieses Ordners liegen nicht im Offline-Paket (`tools/paket.js` packt nur `img/`, `audio/` und die Skripte).',''].join('\n');
  const dateien={'README.md':readme,'szenen.md':s.text,...f.text,'gegenstaende.md':g.text,'aufnahmen.md':a.text,'raeume.md':r.text,'werkstatt.md':w.text};
  return{dateien,luecken,tab,zahlen:{szenen:s,figuren:f,gegenstaende:g,aufnahmen:a,raeume:r,werkstatt:w},kontext:k}}

function main(){
  const arg=process.argv.slice(2),pruefen=arg.includes('--pruefen'),lueck=arg.includes('--luecken');
  for(const a of arg)if(!['--pruefen','--luecken'].includes(a)){console.error('unbekanntes Argument: '+a);process.exit(2)}
  const t0=Date.now(),erg=baueAlles();
  if(lueck){
    for(const l of erg.luecken)console.log((l.pflicht?'PFLICHT  ':'         ')+l.rel);
    const alt=[...new Set(Object.keys(erg.tab).filter(m=>!m.includes('*')&&!gibt(m)))];
    for(const m of alt)console.log('veralteter Eintrag (Datei fehlt): '+m);
    for(const m of Object.keys(erg.tab).filter(m=>m.includes('*'))){const re=muster(m);if(![...erg.kontext.daten.keys(),...[...baum('img',BILD),...baum('audio',/\.mp3$/)]].some(r=>re.test(r)))console.log('Muster ohne Treffer: '+m)}
    console.log(`${erg.luecken.length} Beschreibungen fehlen, davon ${erg.luecken.filter(l=>l.pflicht).length} Pflicht.`);return}
  let alt=0;
  const pflicht=erg.luecken.filter(l=>l.pflicht);
  if(pruefen){
    for(const[name,text]of Object.entries(erg.dateien)){const ziel=path.join(root,AUS,name);if(!fs.existsSync(ziel)||fs.readFileSync(ziel,'utf8')!==text.replace(/\n*$/,'\n')){alt++;console.error(`${AUS}/${name} ist veraltet: npm run doku ausführen`)}}
    for(const l of pflicht)console.error(`${l.rel}: keine Beschreibung; Satz eintragen in ${QUELLE} (Pfad → ein Satz: was man sieht), dann npm run doku`);
    const vorhanden=gibt(AUS)?fs.readdirSync(path.join(root,AUS)).filter(n=>/\.md$/.test(n)&&!(n in erg.dateien)):[];
    for(const n of vorhanden){alt++;console.error(`${AUS}/${n} gehört nicht (mehr) zum Inventar: löschen`)}
    if(alt||pflicht.length)process.exit(1);
    console.log(`Inventar ist aktuell (${Object.keys(erg.dateien).length} Dateien, ${erg.luecken.length} Beschreibungen fehlen, keine davon Pflicht).`);return}
  fs.mkdirSync(path.join(root,AUS),{recursive:true});
  for(const[name,text]of Object.entries(erg.dateien))fs.writeFileSync(path.join(root,AUS,name),text.replace(/\n*$/,'\n'));
  for(const n of gibt(AUS)?fs.readdirSync(path.join(root,AUS)):[])if(/\.md$/.test(n)&&!(n in erg.dateien))fs.unlinkSync(path.join(root,AUS,n));
  if(pflicht.length)console.error(`Achtung: ${pflicht.length} Pflichtbeschreibungen fehlen (npm test wird rot): ${pflicht.slice(0,5).map(l=>l.rel).join(', ')}${pflicht.length>5?' …':''}`);
  console.log(`Inventar: ${Object.entries(erg.dateien).map(([n,t])=>`${n} ${t.split('\n').length} Zeilen`).join(', ')} (${((Date.now()-t0)/1000).toFixed(1)} s)`)}

if(require.main===module)main();
module.exports={einstufung,figurenSammeln,beschreibung,baueKontext,nutzung,benutztIn,wandere,ohneKommentare,pfadeIn,mp3Dauer,figurVon,bilderVon,baueAlles,BILDER_JE,FIGUR_VON,NAMEN,HAUPT,RAETSELARTEN,artDerRaetsel};
