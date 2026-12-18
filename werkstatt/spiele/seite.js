"use strict";
/* Spielesammlung, die Seite (werkstatt/spiele/index.html). Liste: liste.js (rein, aus den Daten). Hier: Daten laden, Liste zeichnen, Aufgabe im echten Spiel starten.
   Wie eine Aufgabe startet: Die Seite holt index.html des Spiels und setzt es als srcdoc in einen Rahmen, vorn mit einem kleinen Skript, das localStorage und sessionStorage
   des Rahmens durch einen Speicher im Arbeitsspeicher ersetzt. Darin liegt der Stand der Aufgabe (staende.json, erzeugt von erzeuge.js) unter nuss-v2. So läuft das echte Spiel
   mit seinen eigenen Skripten, und der echte Spielstand des Kindes (nuss-v2 dieser Adresse) wird weder gelesen noch geschrieben. Dann startet die Seite das Spiel (startWelt) und
   löst die Aufgabe aus wie das Spiel selbst (tippe, legen, notenspielFenster, aktEnde, programmzettel). Eigener Speicher der Sammlung: nur "nuss-spielesammlung" (angesehen, Ton).
   Kein innerHTML: Knoten entstehen mit createElement. Aufrufe ins Spiel laufen über die Function des Rahmens (globaler Gültigkeitsbereich des Spiels: W, P, tippe …). */
(function(){
const SCHLUESSEL='nuss-spielesammlung';
const $=id=>document.getElementById(id);
const h=(tag,attr,...kinder)=>{const e=document.createElement(tag);for(const[k,v]of Object.entries(attr||{})){if(v===false||v==null)continue;if(k==='text')e.textContent=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else e.setAttribute(k,v===true?'':v)}for(const c of kinder.flat())if(c!=null)e.append(c);return e};
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function bis(f,ms=15000,schritt=50){const t=Date.now();for(;;){let v;try{v=f()}catch(e){v=false}if(v)return v;if(Date.now()-t>ms)return false;await pause(schritt)}}

/* ---------- eigener Speicher der Sammlung ---------- */
let eigen={gesehen:{},ton:true};
try{const r=JSON.parse(localStorage.getItem(SCHLUESSEL));if(r&&typeof r==='object'){eigen.gesehen=r.gesehen&&typeof r.gesehen==='object'?r.gesehen:{};eigen.ton=r.ton!==false}}catch(e){}
const merke=()=>{try{localStorage.setItem(SCHLUESSEL,JSON.stringify(eigen))}catch(e){}};

/* ---------- Daten laden: dieselben Skripte wie das Spiel (skripte.json), nur Inhalt und Notenspiel-Kern ---------- */
const WURZEL=new URL('../../',location.href);
function skript(src){return new Promise((ok,fehl)=>{const s=document.createElement('script');s.src=new URL(src,WURZEL).href;s.onload=()=>ok();s.onerror=()=>fehl(new Error('Skript fehlt: '+src));document.head.append(s)})}
let LISTE=[],STAENDE={},SPIEL_HTML=null;
async function laden(){
  const r=await fetch(new URL('skripte.json',WURZEL));if(!r.ok)throw new Error('skripte.json nicht lesbar');
  const folge=(await r.json()).filter(f=>f.startsWith('raeume/')||f==='ansicht/notenspiel/rein.js');
  for(const f of folge)await skript(f); // nacheinander, wie der Browser sie in Reihenfolge lädt
  const s=await fetch('staende.json');
  STAENDE=s.ok?(await s.json()).staende||{}:{};
  LISTE=SPIELE_LISTE.aufgaben({RAEUME,KOMBI,KATALOG,AKTE,Takt})}

/* ---------- Liste zeichnen ---------- */
let artFilter=null,gefiltert=[];
const hatStand=a=>!!STAENDE[a.id];
function filtern(){
  const suche=$('suche').value,nur=$('nurneu').checked;
  return LISTE.filter(a=>(!artFilter||a.art===artFilter)&&SPIELE_LISTE.trifft(a,suche)&&(!nur||!eigen.gesehen[a.id]))}
function zeichneArten(){
  const z=SPIELE_LISTE.zaehle(LISTE),box=$('arten');box.replaceChildren();
  box.append(h('button',{type:'button',class:'chip','aria-pressed':String(!artFilter),onclick:()=>{artFilter=null;zeichne()}},'Alle',h('span',{class:'n',text:String(LISTE.length)})));
  for(const a of z.filter(x=>x.n>0))box.append(h('button',{type:'button',class:'chip','data-art':a.id,'aria-pressed':String(artFilter===a.id),onclick:()=>{artFilter=artFilter===a.id?null:a.id;zeichne()}},a.name,h('span',{class:'n',text:String(a.n)})));
  const leer=z.filter(x=>x.n===0);
  $('leereArten').textContent=leer.length?'Arten, die das Spiel kennt, die aber an keinem Ort vorkommen: '+leer.map(x=>x.name).join('; ')+'.':''}
function zeile(a){
  const startbar=a.startbar&&hatStand(a);
  const grund=!a.startbar?a.grund:(!hatStand(a)?'Kein Startstand in staende.json (node werkstatt/spiele/erzeuge.js neu laufen lassen).':null);
  const art=SPIELE_LISTE.ART[a.art];
  return h('li',{class:'aufg'+(eigen.gesehen[a.id]?' gesehen':'')+(startbar?'':' nein'),'data-id':a.id},
    h('div',{},h('h4',{text:a.name}),
      h('div',{class:'meta'},h('span',{class:'art'+(art&&art.veraltet?' veraltet':''),text:a.artName}),a.raum&&a.cap!==a.name?'Ort: '+a.cap:'',eigen.gesehen[a.id]?h('span',{class:'haken-gesehen',text:'angesehen'}):null),
      h('p',{class:'satz',text:a.satz})),
    startbar?h('button',{type:'button',class:'knopf start','aria-label':'Starten: '+a.name,onclick:()=>oeffne(a.id)},'Starten'):
      (a.start&&a.start.verweis?h('a',{class:'knopf start',href:a.start.verweis,target:'_blank',rel:'noopener'},'Werkstattseite'):h('span',{class:'klein',text:'nicht direkt startbar'})),
    grund?h('p',{class:'grund',text:'Nicht direkt startbar: '+grund}):null)}
function zeichne(){
  zeichneArten();
  gefiltert=filtern();
  const n=LISTE.length,st=LISTE.filter(a=>a.startbar&&hatStand(a)).length,ges=LISTE.filter(a=>eigen.gesehen[a.id]).length;
  $('zahlen').textContent=`${n} Aufgaben, davon ${st} direkt startbar, ${n-st} nicht. Angesehen: ${ges}. Angezeigt: ${gefiltert.length}.`;
  const wurzel=$('liste');wurzel.replaceChildren();
  for(const akt of SPIELE_LISTE.gliedern(gefiltert)){
    const A=AKTE.find(x=>x.akt===akt.akt);
    wurzel.append(h('h2',{text:akt.akt?'Akt '+akt.akt+(A&&A.titel?': '+A.titel:''):'Ohne festen Ort im Spiel'}));
    for(const r of akt.raeume)wurzel.append(h('h3',{text:r.titel}),h('ul',{class:'aufgaben'},r.aufgaben.map(zeile)))}
  $('nichts').hidden=gefiltert.length>0}

/* ---------- eine Aufgabe starten ---------- */
let aktuell=null,lauf=0,wacht=0;
const rahmen=()=>$('spiel');
function shimSkript(daten){
  const j=JSON.stringify(daten).replace(/</g,'\\u003c');
  return '<script>(function(){var m=new Map(Object.entries('+j+'));var s={getItem:function(k){return m.has(String(k))?m.get(String(k)):null},setItem:function(k,v){m.set(String(k),String(v))},removeItem:function(k){m.delete(String(k))},clear:function(){m.clear()},key:function(i){return Array.from(m.keys())[i]||null},get length(){return m.size}};'+
    'try{Object.defineProperty(window,"localStorage",{configurable:true,get:function(){return s}});Object.defineProperty(window,"sessionStorage",{configurable:true,get:function(){return s}})}catch(e){}})();<\/script>'}
async function spielHtml(){
  if(SPIEL_HTML)return SPIEL_HTML;
  const r=await fetch(new URL('index.html',WURZEL));if(!r.ok)throw new Error('index.html des Spiels nicht lesbar');
  SPIEL_HTML=await r.text();return SPIEL_HTML}
function zusammenbauen(html,speicher){
  const i=html.search(/<head[^>]*>/i);
  if(i<0)throw new Error('kein head im Spiel');
  const e=html.indexOf('>',i)+1;
  return html.slice(0,e)+'<base href="'+WURZEL.href+'">'+shimSkript(speicher)+html.slice(e)}
/* Code im globalen Gültigkeitsbereich des Spiels ausführen (W, P, tippe … sind dort sichtbar); mit wert:true gibt der Ausdruck seinen Wert zurück */
const imSpiel=(win,code,wert)=>new win.Function(wert?'return ('+code+')':code)();
async function starte(a){
  const mein=++lauf;clearInterval(wacht);
  const stand=STAENDE[a.id];
  $('laden').hidden=false;$('laden').textContent='Das Spiel wird vorbereitet …';$('status').textContent='';
  const z=SPIELE_LISTE.entpacke(stand);
  const speicher={'nuss-v2':JSON.stringify({st:0,done:{},open:false,mute:!eigen.ton,auto:false,slow:false,tastenGezeigt:true,welt:z})};
  if(a.start.typ==='notenspiel'&&Takt.hatTonhoehen(a.start.instrument))speicher['nuss-werkstatt-takt']=JSON.stringify({schwerWahl:{[a.start.instrument]:a.start.stufe}});
  const html=await spielHtml();if(mein!==lauf)return;
  const f=rahmen();
  await new Promise(ok=>{f.onload=()=>ok();f.srcdoc=zusammenbauen(html,speicher)});
  if(mein!==lauf)return;
  const win=f.contentWindow;
  if(!await bis(()=>imSpiel(win,"typeof startWelt==='function'&&typeof P==='object'&&typeof tippe==='function'",true),20000)){$('laden').textContent='Das Spiel startet nicht (Skripte nicht geladen).';return}
  if(mein!==lauf)return;
  imSpiel(win,'startWelt()');
  if(!await bis(()=>imSpiel(win,'W&&!W.busy',true),10000)){$('laden').textContent='Das Spiel ist beschäftigt und gibt die Aufgabe nicht frei.';return}
  if(mein!==lauf)return;
  const t=a.start,J=JSON.stringify;
  if(t.typ==='ort')imSpiel(win,`tippe(${J(t.ort)},false)`);
  else if(t.typ==='blatt')imSpiel(win,`legen(${J(t.blatt)},${J(KOMBI.find(x=>x.id===t.blatt).stuecke[0].gegenstand)})`);
  else if(t.typ==='notenspiel')imSpiel(win,`W.busy=true;notenspielFenster({mel:${J(t.melodie)},ins:${J(t.instrument)},beiZu:()=>{W.busy=false}})`);
  else if(t.typ==='aktende')imSpiel(win,`W.busy=true;aktEnde(${t.akt},()=>{W.busy=false})`);
  else if(t.typ==='finale')imSpiel(win,'programmzettel()');
  $('laden').hidden=true;
  try{f.focus();win.focus()}catch(e){}
  /* gelöst? Nur dort, wo das Spiel es festhält: erledigt am Ort, Blatt ganz */
  const ziel=t.typ==='ort'?`W.z.erledigt[${J(t.raum+'.'+t.ort)}]`:t.typ==='blatt'?`W.z.flaggen[${J(KOMBI.find(x=>x.id===t.blatt).flagge)}]`:null;
  if(ziel)wacht=setInterval(()=>{try{if(mein===lauf&&imSpiel(win,`!!(${ziel})`,true)){$('status').textContent='erledigt';clearInterval(wacht)}}catch(e){}},400)}

/* ---------- Wechsel zwischen Liste und Aufgabe (Adresse: #<id>) ---------- */
function oeffne(id){location.hash=id}
function naechsteVon(a){
  const l=gefiltert.some(x=>x.id===a.id)?gefiltert:LISTE;
  const i=l.findIndex(x=>x.id===a.id);
  return l.slice(i+1).find(x=>x.startbar&&hatStand(x))||null}
function zeigeAufgabe(a){
  aktuell=a;eigen.gesehen[a.id]=true;merke();
  $('listenansicht').hidden=true;$('spieleransicht').hidden=false;
  $('titel').textContent=a.name;
  $('nochmal').onclick=()=>starte(a).catch(e=>{$('laden').hidden=false;$('laden').textContent='Fehler: '+e.message});
  $('naechste').disabled=!naechsteVon(a);
  starte(a).catch(e=>{$('laden').hidden=false;$('laden').textContent='Fehler: '+e.message})}
function zeigeListe(){
  lauf++;clearInterval(wacht);
  const f=rahmen();try{f.removeAttribute('srcdoc');f.src='about:blank'}catch(e){}
  $('spieleransicht').hidden=true;$('listenansicht').hidden=false;
  const vorher=aktuell;aktuell=null;zeichne();
  if(vorher){const li=document.querySelector(`[data-id="${CSS.escape(vorher.id)}"]`);if(li){li.scrollIntoView({block:'center'});const b=li.querySelector('.start');if(b)b.focus()}}}
function ausAdresse(){
  const id=decodeURIComponent(location.hash.slice(1));
  const a=id&&LISTE.find(x=>x.id===id);
  if(a&&a.startbar&&hatStand(a))zeigeAufgabe(a);else zeigeListe()}

async function start(){
  $('suche').addEventListener('input',zeichne);
  $('nurneu').addEventListener('change',zeichne);
  $('ton').checked=eigen.ton;$('ton').addEventListener('change',()=>{eigen.ton=$('ton').checked;merke()});
  $('vergessen').addEventListener('click',()=>{eigen.gesehen={};merke();zeichne()});
  $('zurListe').addEventListener('click',()=>{if(location.hash)location.hash='';else zeigeListe()});
  $('naechste').addEventListener('click',()=>{const n=aktuell&&naechsteVon(aktuell);if(n)oeffne(n.id)});
  addEventListener('hashchange',ausAdresse);
  try{await laden()}catch(e){const f=$('ladefehler');f.hidden=false;f.textContent='Die Daten des Spiels lassen sich nicht laden: '+e.message;return}
  zeichne();
  ausAdresse()}
start();
})();
