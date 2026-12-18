"use strict";
/* Notenspiel, Kern (Werkstatt und Spiel teilen ihn): Uhr (AudioContext), Töne, Zeichnen auf eine eigene Zeichenfläche, eine Runde führen, Eingaben (Knöpfe, Tastatur).
   Er kennt keine Seite: Der Aufrufer übergibt einen Behälter und Rückrufe. Menü, Einstellungen, Ergebnis und Erklärung gehören dem Aufrufer
   (Werkstatt: werkstatt/takt/takt.js; Spiel: ansicht/raetsel/mittippen.js). Die reinen Funktionen stehen in rein.js (Objekt Takt) und müssen davor geladen sein.
   Es wird kein HTML aus Daten gebaut: Knoten entstehen mit createElement, gemalt wird auf eine Zeichenfläche.

   Notenspiel.erzeuge(o) liefert den Kern für einen Behälter. o:
     host         Element; der Kern baut hinein: Kopf (Applaus, Punkte, Serie, Stopp), Zeichenfläche, Knöpfe des Instruments
     wegSpiel, wegStueck   Pfade zu audio/spiel/ und audio/stuecke/ (mit Schrägstrich am Ende), vom Seitenordner aus
     kontext()    (wahlfrei) der AudioContext des Aufrufers, sonst ein eigener
     stumm()      (wahlfrei) true: keine Töne (die Runde läuft still weiter)
     ruhig()      (wahlfrei) true: „Bewegung reduzieren“
     speicher     (wahlfrei) {lesen(), schreiben(j)}, Standard: localStorage unter Takt.SPEICHER
     escape       false: Escape bricht nicht ab (der Aufrufer behandelt es)
     beiEnde(e)   eine Runde ist zu Ende: {art:'runde'|'kreis', erg|liste, probe, stufe, instr, tempo, o}
     beiAbbruch() Stopp oder Escape ohne Ergebnis (der Aufrufer zeigt wieder sein Menü)
     beiVersatz() der Versatz des Geräts wurde neu eingemessen
   starten(e, probe): e = {stufe:'mitspielen'|'selbst', schwer (1 bis 4, nur bei Instrumenten mit Tonhöhen-Stufen: Takt.INSTRUMENTE[..].tonhoehen), tempo, instrument, stueck:{datei,katalog,kreuze}, balken, klick, halten, mitzaehlen, o:{fenster,schwelle,schritt,takte}}
   Zum Prüfen: window.__takt (Zustand der laufenden Runde, Töne, Ergebnis).
   Auf oberster Ebene steht nur der Name Notenspiel. Beim Laden: nichts; nur Deklarationen. */
(function(wurzel){
const T=wurzel.Takt;
const{INSTRUMENTE,TEMPI,TEMPO_FOLGE,SPEICHER,kontextSpiel,spielKontext,zeitgeberArt,latenzStart,rundenNoten,eAusKatalog,gesamtRunde,laengenBalken,balkenSpanne,neueRunde,tonWaehlen,begrenzen,mitzaehlFenster,versatzAusTippern,versatzNachfuehren,
  wertungDurchgang,durchgangAnhaengen,schnellerWerden,stufeSchneller,entscheidungsZeit,bestAktualisieren,bestKey,tempoName,leerlauf,wortFuer,ansageEinreihen,ansageJetzt,knopfLage,abgangArt,BALKEN_FARBEN,balkenRest,balkenDeckkraft,
  BALKEN_ANFANG,BALKEN_MIN,HALTEN_ANTEIL,haltenPunkte,notenForm,KREUZ_REIHE,KREUZ_STUFE,startTempo,runden,grundInstrument,melodisch,hatTonhoehen,tonKnoepfe,ausschnittFuenf,stufeAnzeige,stufeWahl,tonhoehenWort,tonStufe,vorzeichenFuer,tonMidi,tonName,
  EINSTIMM,einstimmReihe,einstimmenNeu,einstimmenDruck,einstimmenZeit,einstimmenAnzeige,einstimmenErgebnis,kennenBeutel,LANG_MIN,haltenPasst,ablaufStart,ablaufSchritt,frageNeu,frageFaellig,frageStellen,frageBeantwortet,kennenAngeboten,kennenMerken,einstimmenAnzahl,einstimmenZaehlen,einstimmWort,tonSprech,schlagwerk,PIP}=T;
/* gemeinsam für alle Kerne einer Seite: geladene Daten und entschlüsselte Töne (nach Pfad) */
let ZEITEN=null,SPIEL=null,ktxEigen=null;const puffer={},aufnahmen={};
const ERZWINGEN=(()=>{try{return new URLSearchParams(location.search).get('zeitgeber')}catch(e){return null}})(); // ?zeitgeber=element erzwingt den Rückfall (zum Messen)
const knoten=(tag,attr,...kinder)=>{const k=document.createElement(tag);for(const[a,v]of Object.entries(attr||{}))a==='text'?k.textContent=v:k.setAttribute(a,v);k.append(...kinder);return k};
/* Die Formen des Kerns (Kopf, Bahn, Knöpfe), Farben über Variablen, damit Werkstatt und Spiel sie verschieden einfärben können */
const STIL=`.ns-wurzel{position:relative;width:100%;height:100%;display:grid;grid-template-rows:auto minmax(0,1fr) clamp(88px,26vh,150px);gap:6px;color:var(--ns-tinte,#2b2118);font-family:var(--ns-schrift,system-ui,sans-serif);touch-action:manipulation;user-select:none;-webkit-user-select:none}
.ns-kopf{display:flex;align-items:center;gap:12px;min-height:44px}.ns-kopf.still{visibility:hidden}
.ns-applaus{flex:1;display:flex;align-items:center;gap:8px;min-width:0}.ns-applaus b{font-size:.9rem}
.ns-balken{position:relative;height:20px;background:var(--ns-spur,#e8dcc4);border-radius:10px;flex:1;overflow:visible}.ns-balken .ns-fuell{height:100%;background:var(--ns-orange,#d9731a);border-radius:10px;width:0}
.ns-balken .ns-marke{position:absolute;top:-4px;bottom:-4px;width:4px;margin-left:-2px;background:var(--ns-braun,#7a2e1d);border-radius:2px}
.ns-punkte{font-weight:800;font-size:1.3rem;min-width:2.6ch;text-align:right}.ns-serie{font-weight:700;min-width:7.5ch}.ns-info{font-weight:700;color:var(--ns-braun,#7a2e1d);min-width:0;max-width:46%;line-height:1.15}.ns-info.ansage{color:var(--ns-orange-dunkel,#a8420a)}@media (prefers-reduced-motion:no-preference){.ns-info{transition:opacity .15s}}
.ns-stopp{font:inherit;min-height:44px;min-width:44px;padding:0 14px;border:2px solid var(--ns-braun,#7a2e1d);border-radius:10px;background:var(--ns-papier,#fff);color:var(--ns-braun,#7a2e1d);cursor:pointer}
.ns-bahn{width:100%;height:100%;display:block;background:var(--ns-papier,#fff);border-radius:12px;border:2px solid var(--ns-rand,#e0d2b4)}
.ns-knoepfe{display:flex;gap:10px}
.ns-knopf{flex:1;min-height:88px;min-width:88px;border:0;border-radius:18px;font:inherit;color:#fff;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;touch-action:none;box-shadow:0 5px 0 rgba(0,0,0,.25)}
.ns-knopf.k0{background:var(--ns-blau,#2a6fdb)}.ns-knopf.k1{background:var(--ns-orange,#d9731a)}.ns-knopf .ns-gross{font-size:1.5rem;font-weight:800}
.ns-knopf.th{min-width:0;border:3px solid rgba(255,255,255,.75)}.ns-knopf.th .ns-gross{font-size:2.1rem;line-height:1}.ns-knopf.th .ns-kappe{font-size:1rem;min-width:1.8em}@media (max-height:400px){.ns-knopf.th .ns-gross{font-size:1.7rem}}
.ns-kappe{min-width:2.4em;padding:.15em .6em;border-radius:8px;background:#fff;color:#2b2118;font-weight:800;font-size:1.25rem;border-bottom:4px solid #bbb;box-shadow:0 1px 3px rgba(0,0,0,.3)}.ns-kappe.breit{padding:.15em 1.6em;letter-spacing:.04em}
@media (pointer:coarse){.ns-kappe{display:none}}
.ns-knopf.an{transform:translateY(4px);box-shadow:0 1px 0 rgba(0,0,0,.25);filter:brightness(1.15)}
.ns-knopf:focus-visible,.ns-stopp:focus-visible{outline:3px solid var(--ns-blau,#2a6fdb);outline-offset:2px}
.ns-wurzel.uebung .ns-applaus,.ns-wurzel.uebung .ns-punkte,.ns-wurzel.uebung .ns-serie{display:none}
.ns-wurzel.uebung .ns-kopf{flex-wrap:wrap;gap:6px 12px}.ns-wurzel.uebung .ns-info{max-width:none;flex:1 1 15em;font-size:1.1rem;line-height:1.2}
.ns-wurzel.uebung .ns-info::before{content:'Pip: ';color:var(--ns-orange-dunkel,#a8420a)}
.ns-aktionen{display:flex;gap:8px;flex-wrap:wrap}.ns-aktionen:empty{display:none}
.ns-aktion{font:inherit;min-height:44px;padding:0 16px;border:2px solid var(--ns-braun,#7a2e1d);border-radius:10px;background:var(--ns-papier,#fff);color:var(--ns-braun,#7a2e1d);cursor:pointer}
.ns-aktion.haupt{background:var(--ns-blau,#2a6fdb);border-color:var(--ns-blau,#2a6fdb);color:#fff;font-weight:800}
.ns-aktion:focus-visible{outline:3px solid var(--ns-blau,#2a6fdb);outline-offset:2px}
.ns-knopf.blinkt{outline:6px solid #ffd23f;outline-offset:-10px;filter:brightness(1.25)}@media (prefers-reduced-motion:no-preference){.ns-knopf.blinkt{animation:ns-blinken .4s ease-in-out infinite alternate}@keyframes ns-blinken{from{transform:scale(1)}to{transform:scale(1.07)}}}
.ns-sr{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
@media (max-height:400px){.ns-wurzel.uebung .ns-info{font-size:.95rem}.ns-aktion{min-height:40px}}`;
function stilEinfuegen(){if(document.querySelector('style[data-ns]'))return;const s=document.createElement('style');s.dataset.ns='';s.textContent=STIL;document.head.appendChild(s)}
const KAPPEN={floete:['Leertaste'],triangel:['Leertaste'],kleinetrommel:['Leertaste'],becken:['Leertaste'],drehorgel:['Leertaste'],tamburin:['F','J']};

function erzeuge(opt){
const host=opt.host,WEG_SPIEL=opt.wegSpiel,WEG_STUECK=opt.wegStueck;
stilEinfuegen();
const wurz=knoten('div',{class:'ns-wurzel'});
const kopf=knoten('div',{class:'ns-kopf still','data-ns':'kopf'},
  knoten('div',{class:'ns-applaus','data-ns':'applaus'},knoten('b',{text:'Applaus'}),knoten('div',{class:'ns-balken'},knoten('div',{class:'ns-fuell','data-ns':'applaus-fuell'}),knoten('div',{class:'ns-marke','data-ns':'applaus-marke',style:'left:66%'}))),
  knoten('span',{class:'ns-punkte','data-ns':'punkte','aria-label':'Applaus-Punkte'}),knoten('span',{class:'ns-serie','data-ns':'serie','aria-label':'Serie'}),knoten('span',{class:'ns-info','data-ns':'info','aria-live':'polite'}),
  knoten('div',{class:'ns-aktionen','data-ns':'aktionen',role:'group','aria-label':'Auswahl'}),
  knoten('button',{type:'button',class:'ns-stopp','data-ns':'stopp',hidden:''},'Stopp'));
wurz.append(kopf,knoten('canvas',{class:'ns-bahn','data-ns':'bahn','aria-hidden':'true'}),knoten('div',{class:'ns-knoepfe','data-ns':'knoepfe',role:'group','aria-label':'Instrument'}));
wurz.append(knoten('span',{class:'ns-sr','data-ns':'sr','aria-live':'polite','role':'status'}));
host.append(wurz);
const $=n=>wurz.querySelector('[data-ns="'+n+'"]');
const ruhig=()=>opt.ruhig?!!opt.ruhig():!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const stumm=()=>!!(opt.stumm&&opt.stumm());
let einst={instrument:opt.instrument||'floete'};
let S=null; // laufende Runde: {R,runde,phase,…}
let rahmen=0,tot=false,gesamtGedrueckt=0; // gesamtGedrueckt: alle Drücke außerhalb des Mitzähl-Takts seit dem Erzeugen (auch in abgebrochenen Runden)
const kopfAn=an=>{kopf.classList.toggle('still',!an);$('stopp').hidden=!an};
function ktx(){
  try{
    if(opt.kontext){const c=opt.kontext();if(c&&c.state==='suspended')c.resume();return c||null}
    if(!ktxEigen){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;ktxEigen=new A()}
    if(ktxEigen.state==='suspended')ktxEigen.resume();return ktxEigen}catch(e){return null}}
function laden(){
  return Promise.all([ZEITEN?0:fetch(WEG_STUECK+'zeiten.json').then(r=>r.json()).then(j=>{ZEITEN=j.dateien}),SPIEL?0:fetch(WEG_SPIEL+'index.json').then(r=>r.json()).then(j=>{SPIEL=j.instrumente})])}
function pufferHolen(datei){
  const sl=WEG_SPIEL+datei;if(puffer[sl])return puffer[sl];const c=ktx();if(!c)return Promise.resolve(null);
  return puffer[sl]=fetch(sl).then(r=>r.ok?r.arrayBuffer():null).then(b=>b?new Promise(res=>c.decodeAudioData(b,res,()=>res(null))):null).catch(()=>null)}
/* Einzeltöne eines Instruments (Name → Eintrag des Index); Instrumente mit toene (Kleine Trommel, Becken) klingen aus einem anderen Instrument des Index */
function toeneFuer(inst){
  const a=INSTRUMENTE[inst]&&INSTRUMENTE[inst].toene;
  if(a){const I=SPIEL&&SPIEL[a.ins];if(!I)return{};const t=I.toene;return{offen:t[a.offen],gedaempft:t[a.gedaempft],schlag:t[a.offen],schuettler:t[a.offen]}}
  const I=SPIEL&&SPIEL[(INSTRUMENTE[inst]&&INSTRUMENTE[inst].klang)||inst];return I?I.toene:{}}
/* Klang aus einem Eintrag des Index spielen; gibt {los(sofort)} zurück (zum Ausklingen beim Loslassen) */
function klingen(ton,gain,wann){
  if(!ton)return null;const c=ktx();if(!c)return null;
  (window.__takt&&window.__takt.toene||[]).push(ton.datei);
  const h={q:null,g:null};
  if(stumm()){h.los=()=>{};return h}
  pufferHolen(ton.datei).then(buf=>{
    if(!buf)return;const q=c.createBufferSource(),g=c.createGain();q.buffer=buf;g.gain.value=gain;q.connect(g);g.connect(c.destination);
    q.start(wann||0,Math.max(0,(ton.vorlauf_ms||0)/1000));h.q=q;h.g=g;if(h.aus)h.los()});
  h.los=()=>{h.aus=true;if(!h.q)return;try{h.g.gain.setTargetAtTime(0,c.currentTime,.02);h.q.stop(c.currentTime+.14)}catch(e){}};
  return h}
/* Melodieinstrument: der Ton der Katalognote (um die Lage des Instruments versetzt), im Umfang des Instruments, sonst der nächste vorhandene; Schlagwerk: der Schlag nach Art der Note */
const tonFuerMidi=(inst,midi)=>tonWaehlen(toeneFuer(inst),midi+12*((INSTRUMENTE[inst]&&INSTRUMENTE[inst].lage)||0));
const tonFuerNote=(inst,n)=>melodisch(inst)?tonFuerMidi(inst,n.tmidi!==undefined?n.tmidi:n.midi):(toeneFuer(inst)[n.ton]||null);
function klickTon(stark){const T=SPIEL;return stark?T.triangel&&T.triangel.toene.gedaempft:T.tamburin&&T.tamburin.toene.schuettler}

/* Zeitgeber: eine kleine Schnittstelle für die Quelle der Spielzeit. {art, jetzt(), zeitFuer(t) (Zeit auf der Uhr des AudioContext), beginnen(), los(), tick(g), stopp()}.
   'kontext': die Uhr des AudioContext, die Aufnahme (falls es eine gibt) ist ein Puffer, der zu einem festen Zeitpunkt dieser Uhr startet.
   'element': Rückfall mit dem Audio-Element der Aufnahme, die Zeit wird zwischen dessen Sprüngen mit performance.now geschätzt (höchstens 0,1 s).
   Wer später vorab erzeugte langsame Fassungen als Puffer hat, ändert nur zeitgeberArt (rate>=1). */
function aufnahmeHolen(datei){
  const c=ktx();if(!c)return Promise.resolve(null);
  const sl=WEG_STUECK+datei;if(aufnahmen[sl])return aufnahmen[sl];
  const p=fetch(sl).then(r=>r.ok?r.arrayBuffer():null).then(b=>b?new Promise(res=>{try{const q=c.decodeAudioData(b,res,()=>res(null));if(q&&q.catch)q.catch(()=>res(null))}catch(e){res(null)}}):null).catch(()=>null);
  aufnahmen[sl]=p;p.then(b=>{if(!b)delete aufnahmen[sl]});return p}
function zeitgeberKontext(c,T0,puff,von,ende){
  const z={art:'kontext',T0,q:null,
    jetzt:()=>kontextSpiel(c.currentTime,T0),zeitFuer:t=>spielKontext(t,T0),
    beginnen(){if(puff){const q=c.createBufferSource();q.buffer=puff;q.connect(c.destination);q.start(T0,von);try{q.stop(T0+ende+.5)}catch(e){}z.q=q}},
    los(){},tick(){},stopp(){if(z.q){try{z.q.stop()}catch(e){}z.q=null}}};
  return z}
function zeitgeberElement(c,aud,vor,von,rate){
  const z={art:aud?'element':'uhr',aud,start:performance.now()+400,wartet:false,laeuft:false,letzteA:0,letzteUhr:0,warteBis:0,
    jetzt(){
      if(z.wartet)return 0;
      if(z.laeuft){const a=aud.currentTime;if(a!==z.letzteA){z.letzteA=a;z.letzteUhr=performance.now()}
        return runden((z.letzteA-von)/rate+Math.min(.1,(performance.now()-z.letzteUhr)/1000))}
      return(performance.now()-z.start)/1000-2*vor},
    zeitFuer:t=>(c?c.currentTime:0)+(t-z.jetzt()),beginnen(){},
    los(){if(aud){z.wartet=true;aud.play().catch(()=>{z.wartet=false});z.warteBis=performance.now()+2500}},
    tick(g,ende){
      if(z.wartet){
        if(aud.currentTime>von+.002){z.wartet=false;z.laeuft=true;z.letzteA=aud.currentTime;z.letzteUhr=performance.now()}
        else if(performance.now()>z.warteBis){z.wartet=false;z.start=performance.now()-2*vor*1000;try{aud.pause()}catch(e){}}}
      if(aud&&g>ende&&!aud.paused){aud.pause();z.laeuft=false;z.start=performance.now()-(g+2*vor)*1000}},   // die Aufnahme ist aus: die Zeit läuft mit performance.now weiter (sonst bleibt sie stehen und die Runde endet nie)
    stopp(){if(aud){try{aud.pause()}catch(e){}}}};
  return z}
function jetzt(){
  if(!S||S.phase==='laden'||!S.zg)return -9;
  return S.zg.jetzt()}

function knoepfeBauen(th){
  const box=$('knoepfe');box.replaceChildren();const I=INSTRUMENTE[einst.instrument],kappen=KAPPEN[einst.instrument]||['Leertaste'];
  const binde=(b,i)=>{
    b.addEventListener('pointerdown',ev=>{ev.preventDefault();try{b.setPointerCapture(ev.pointerId)}catch(e){}b.classList.add('an');drueck(i,'p'+ev.pointerId)});
    const hoch=ev=>{b.classList.remove('an');lass('p'+ev.pointerId)};
    b.addEventListener('pointerup',hoch);b.addEventListener('pointercancel',hoch);
    b.addEventListener('keydown',ev=>{if(ev.code==='Enter')ev.preventDefault()});
    box.append(b)};
  if(th){   // ein Knopf je Tonhöhe, von tief nach hoch, in der Farbe und mit dem Namen des Tons
    th.knoepfe.forEach((k,i)=>binde(knoten('button',{type:'button',class:'ns-knopf th k'+i,style:`background:${k.farbe};color:${k.schrift}`,'data-ton':k.ton,'aria-label':`Ton ${k.name}, ${I.name}, Taste ${k.kappe}`},knoten('span',{class:'ns-gross',text:k.name}),knoten('span',{class:'ns-kappe',text:k.kappe})),i));
    return}
  I.knoepfe.forEach((name,i)=>{
    const zusatz=kappen.length>1&&i===1?' (auch Leertaste)':'';
    binde(knoten('button',{type:'button',class:'ns-knopf k'+i,'aria-label':`${name}, ${I.name}, Taste ${kappen[i]}${zusatz}`},knoten('span',{class:'ns-gross',text:name}),knoten('span',{class:'ns-kappe'+(kappen[i].length>1?' breit':''),text:kappen[i]})),i)})}
function knopfAn(i,an){const b=$('knoepfe').children[i];if(b)b.classList.toggle('an',an)}

/* ---------- Runde ---------- */
async function rundeStarten(e0,probe){
  if(S||U)return;
  einst=e0;const o=e0.o,c=ktx(),st=einst.stueck;
  const e=ZEITEN&&ZEITEN[st.datei];if(!e)return;
  const rate=TEMPI[einst.tempo].rate,stufe=probe?'probe':einst.stufe;
  const kreuze=st.kreuze,selbst=stufe==='selbst',kreis=selbst&&!probe;
  /* Stufen mit Tonhöhen (Flöte, Harfe, Klavier): ein Ausschnitt mit höchstens fünf Tönen (ausschnittFuenf), je Tonhöhe ein Knopf; mit Aufnahme läuft genau dieser Teil der Aufnahme (Zeitmarken und Noten werden gleich zugeschnitten) */
  const schwer=hatTonhoehen(einst.instrument)?stufeWahl(einst.schwer):1;let kat=st.katalog,eRec=e,th=null;
  if(schwer>1){
    const mel=e.melodie||[],a=ausschnittFuenf(kat.noten,kat.takt,mel.length?Math.round(mel[0].zz*2):0);
    kat=Object.assign({},kat,{noten:kat.noten.slice(a.von,a.bis+1)});eRec=Object.assign({},e,{melodie:mel.slice(a.von,a.bis+1)});
    th=Object.assign({schwer,knoepfe:tonKnoepfe(a.toene)},stufeAnzeige(schwer))}
  const nK=th?th.knoepfe:null;
  /* selbst spielen: Noten nur aus dem Katalog, Zeiten aus Takt, Achtelwerten und dem Grundtempo der Aufnahme; im Kreis immer wieder, ohne Lücke */
  const eK=selbst?eAusKatalog(eRec,kat):null;
  const nenn=(inst,r)=>selbst?rundenNoten(eK,{instrument:inst,takte:probe?2:99,rate:r,katalog:kat,kreuze,knoepfe:nK}):rundenNoten(eRec,{instrument:inst,takte:probe?2:o.takte,rate:r,katalog:kat,kreuze,knoepfe:nK});
  const P0=nenn(einst.instrument,rate),R=selbst?gesamtRunde(P0):P0;
  S={R,stueck:st,eK,kat,kreuze,nenn,th,schwer,kreis,melodie:[],melNr:0,dgFertig:{},dgErg:[],eingaben:[],angesagt:0,schnell:{},ansagen:[],B:laengenBalken(R.noten,{knoepfe:INSTRUMENTE[einst.instrument].knoepfe.length}),balken:!!einst.balken,probe:!!probe,stufe,o,inst:einst.instrument,tempo:einst.tempo,runde:neueRunde(R.noten,Object.assign({},o,{takte:undefined,tonhoehe:!!th})),phase:'laden',worte:[],funken:[],ab:{},glanzKnopf:0,glanz:-9,glanzFarbe:'#f2b705',halten:new Map(),
    tickNr:0,vorNr:0,gedrueckt:0,zg:null,hinweis:'',endeGestellt:false};
  if(selbst&&!melodisch(einst.instrument)){melodieAnhaengen(nenn('floete',rate),0)}
  {const sp0=speicherLesen();S.versatz=Number.isFinite(sp0.versatz)?begrenzen(sp0.versatz):latenzStart(c&&c.outputLatency,c&&c.baseLatency);   // ms, wird von den Tippern abgezogen
   S.mitz=Object.assign({an:!!einst.mitzaehlen&&!einstimmenAn(),fertig:false,tipper:[]},mitzaehlFenster(R))}
  kopfAn(true);knoepfeBauen(th);$('applaus').hidden=probe;
  $('info').dataset.probe=probe?'Proberunde, Taste: '+(th?th.knoepfe.map(k=>k.kappe).join(', '):(KAPPEN[einst.instrument]||['Leertaste']).join(' oder ')):'';$('info').textContent=$('info').dataset.probe;anzeige();
  /* Melodieinstrumente laden nur die Töne, die die Runde braucht (Klavier und Harfe haben je dreißig und mehr), Schlagwerk seine zwei bis vier */
  const eigene=melodisch(einst.instrument)?[...new Set(R.noten.map(n=>tonFuerNote(einst.instrument,n)).filter(Boolean))]:Object.values(toeneFuer(einst.instrument));
  if(c)await Promise.all(eigene.map(t=>pufferHolen(t.datei)).concat([72,76,79,84].map(m=>tonWaehlen(toeneFuer('glockenspiel'),m)).filter(Boolean).map(t=>pufferHolen(t.datei)),[SPIEL.tamburin,SPIEL.triangel].filter(Boolean).flatMap(I=>Object.values(I.toene).map(t=>pufferHolen(t.datei)))));
  if(c&&S.melodie.length)await Promise.all(S.melodie.map(m=>tonWaehlen(toeneFuer('klavier'),m.midi)).filter(Boolean).map(t=>pufferHolen(t.datei)));
  const aufn=stufe!=='selbst'&&!stumm();let puff=null;
  if(aufn&&c&&rate>=1&&ERZWINGEN!=='element')puff=await aufnahmeHolen(st.datei);
  if(c&&c.state!=='running')await Promise.race([Promise.resolve(c.resume()).catch(()=>{}),new Promise(r=>setTimeout(r,1500))]);
  if(!S)return;
  let art=zeitgeberArt({kontextLaeuft:!!c&&c.state==='running',aufnahme:aufn,rate,puffer:!!puff});
  if(ERZWINGEN==='element')art=aufn?'element':'uhr';
  if(art==='kontext'){S.zg=zeitgeberKontext(c,c.currentTime+.4+2*R.vor,puff,R.von,R.ende);S.zg.beginnen()}
  else{
    let aud=null;
    if(aufn){
      const a=new Audio(WEG_STUECK+st.datei);a.preload='auto';a.preservesPitch=a.webkitPreservesPitch=a.mozPreservesPitch=true;a.playbackRate=rate;a.volume=1;
      await new Promise(res=>{const t=setTimeout(res,3000);a.addEventListener('loadedmetadata',()=>{clearTimeout(t);res()},{once:true});a.load()});
      try{a.currentTime=R.von}catch(err){}
      a.playbackRate=rate;aud=a}
    if(!S)return;
    S.zg=zeitgeberElement(c,aud,R.vor,R.von,rate)}
  S.phase='einzaehlen';
  S.punkteAlt=-1;
  window.__takt.runde=S;cancelAnimationFrame(rahmen);rahmen=requestAnimationFrame(schleife)}

/* Begleitmelodie aus Einzeltönen (Klavier) für Instrumente ohne Melodie: Noten der Flötenstimme eines Durchgangs, um off Sekunden verschoben */
function melodieAnhaengen(P,off){for(const n of P.noten)S.melodie.push({t:runden(n.t+off),midi:n.midi})}
/* Zahl der Durchgänge, die schon begonnen haben (g in Spielzeit); vor dem Start -1 */
const durchgangBei=(G,g)=>{let k=-1;for(const d of G.durchgaenge)if(g>=d.start)k=d.dg;return k};
function ticksPlanen(g){
  const c=ktx();if(!c||!SPIEL)return;
  const laut=S.stufe==='selbst'?.4:.25;
  const plan=(l,nr,gain)=>{let n=nr;while(n<l.length&&l[n].t<=g+.2){const k=l[n];
    if(k.t>=g-.04&&(k.los||gain(k)>0))klingen(k.los?(SPIEL.triangel&&SPIEL.triangel.toene.offen):klickTon(k.stark),k.los?.9:gain(k),S.zg.zeitFuer(k.t));n++}return n};
  S.vorNr=plan(S.R.vorTicks,S.vorNr,()=>.6);
  S.tickNr=plan(S.R.ticks,S.tickNr,()=>einst.klick?laut:0);
  const T=toeneFuer('klavier');
  while(S.melNr<S.melodie.length&&S.melodie[S.melNr].t<=g+.2){const m=S.melodie[S.melNr++];if(m.t>=g-.04)klingen(tonWaehlen(T,m.midi),.55,S.zg.zeitFuer(m.t))}}

function schleife(){
  rahmen=0;if(!S)return;
  const g=jetzt();
  if(S.phase==='einzaehlen'||S.phase==='lauf'){
    ticksPlanen(g);
    if(S.phase==='einzaehlen'&&g>=0){S.phase='lauf';S.zg.los()}
    S.zg.tick(g,S.R.ende);
    if(!S.mitz.fertig&&g>=S.mitz.bis)mitzaehlenAbschliessen();
  const gk=g-S.versatz/1000;
    for(const e of S.runde.zeit(gk))rueckmeldung(e);
    if(S.kreis&&g>=0)kreisSchritt(g,gk);
    else if(!S.kreis&&gk>S.R.ende+S.o.fenster+.4&&!S.endeGestellt){S.endeGestellt=true;beenden()}}
  anzeige();zeichne(g);
  if(S&&S.phase!=='ende')rahmen=requestAnimationFrame(schleife)}

/* Einmessen: nach dem Mitzähl-Takt aus den Tippern den Versatz bestimmen, speichern und gleitend nachführen */
function mitzaehlenAbschliessen(){
  const m=S.mitz;m.fertig=true;if(!m.an)return;
  const r=versatzAusTippern(m.tipper,m.soll);m.ergebnis=r;
  if(r.versatz===null)return;
  const sp=speicherLesen();S.versatz=versatzNachfuehren(Number.isFinite(sp.versatz)?sp.versatz:null,r.versatz);sp.versatz=S.versatz;speicherSchreiben(sp);
  if(opt.beiVersatz)opt.beiVersatz();ansagen(`Eingemessen: ${S.versatz} ms`,'#2a6fdb',false,1800)}
/* Tipper im Mitzähl-Takt: zählt nicht als Note, klingt aber wie das Instrument */
function mitTippen(knopf,roh){
  S.mitz.tipper.push(roh);S.glanz=performance.now();S.glanzFarbe='#9aa7b5';S.glanzKnopf=knopf;
  const T=toeneFuer(S.inst),t=S.th?tonFuerMidi(S.inst,S.th.knoepfe[knopf].midi):melodisch(S.inst)?tonFuerNote(S.inst,S.R.noten[0]):grundInstrument(S.inst)==='triangel'?T.offen:(knopf?T.schlag:T.schuettler),h=klingen(t,.45);
  if(h&&melodisch(S.inst))setTimeout(()=>h.los(),160)}
/* Ansage im Bild (Durchgangswechsel, Punkte) */
/* Ansage zum Durchgang: eine Zeile in der oberen Leiste (statt des Durchgangstexts), nacheinander in einer Warteschlange, nie über den Noten */
function ansagen(text,farbe,hoch,dauer,schneller){if(S)S.ansagen=ansageEinreihen(S.ansagen,text,performance.now(),{schneller:!!schneller})}
function infoZeigen(){
  if(!S||!$('info'))return;
  const k=ansageJetzt(S.ansagen,performance.now()),el=$('info');
  const text=k?k.text:S.kreis&&S.phase==='lauf'&&!S.probe?`Durchgang ${Math.max(0,durchgangBei(S.R,jetzt()))+1} · ${Math.round(S.R.durchgaenge[Math.max(0,durchgangBei(S.R,jetzt()))].rate*100)} %`:(S.probe?el.dataset.probe||'':'');
  if(el.textContent!==text)el.textContent=text;
  el.classList.toggle('ansage',!!k)}
const SICHT=6.2; // Sekunden, die man in der Notenzeile höchstens vorausschaut (lage: (w-xk)/6.2)
/* Selbst spielen im Kreis: Durchgänge beurteilen, den nächsten ohne Lücke anhängen (eine Stufe schneller nach einem guten Durchgang), bei Leerlauf aufhören */
function kreisSchritt(g,gk){
  const G=S.R,ds=G.durchgaenge,cur=durchgangBei(G,g),last=ds[ds.length-1],o=S.o;
  if(S.angesagt<cur){S.angesagt=cur;if(S.schnell[cur])ansagen('schneller!',null,true,0,true)}   // „Durchgang N“ steht schon in der Leiste
  if(cur===last.dg&&g>=last.start+entscheidungsZeit(last.ende-last.start,SICHT)){
    const w=wertungDurchgang(G.noten,S.runde.zustand,last.dg,o),rate=schnellerWerden(w,Object.assign({},o,{halten:einst.halten}))?stufeSchneller(last.rate):last.rate;
    const P=S.nenn(S.inst,rate);durchgangAnhaengen(G,P);S.runde.anhaengen();
    S.B=laengenBalken(G.noten,{knoepfe:INSTRUMENTE[S.inst].knoepfe.length});
    if(!melodisch(S.inst))melodieAnhaengen(S.nenn('floete',rate),G.durchgaenge[G.durchgaenge.length-1].start);
    S.schnell[G.durchgaenge.length-1]=rate>last.rate+1e-9}
  for(const d of ds){
    if(S.dgFertig[d.dg]||gk<d.ende+o.fenster+.05)continue;
    S.dgFertig[d.dg]=true;
    const w=wertungDurchgang(G.noten,S.runde.zustand,d.dg,o),sp=speicherLesen(),neu=bestAktualisieren(sp,(opt.bestKey||bestKey)(S.inst,tempoName(d.rate),S.stueck,S.schwer),w.wert);speicherSchreiben(sp);
    S.dgErg.push({dg:d.dg,rate:d.rate,wert:w.wert,getroffen:w.getroffen,gesamt:w.gesamt,serie:w.serie,geschafft:w.geschafft,best:neu.best,neuerBest:neu.neu});
    ansagen(`Durchgang ${d.dg+1}: ${w.wert} Punkte`+(neu.neu?'. Neuer Bestwert!':''),w.geschafft?'#a8420a':'#2b2118',false,2400);
    if(leerlauf(S.dgErg.map(x=>S.eingaben[x.dg]||0))){S.endeGestellt=true;beenden();return}}}

function abbrechen(){if(U){uebungAbbruch();return}if(!S)return;if(S.kreis&&S.dgErg.length&&!S.endeGestellt){S.endeGestellt=true;beenden()}else{stoppen();kopfAn(false);if(opt.beiAbbruch)opt.beiAbbruch()}}

function stoppen(){
  if(!S)return;if(S.zg)S.zg.stopp();
  for(const h of S.halten.values())h.ton&&h.ton.los();
  S.phase='ende';const alt=S;S=null;cancelAnimationFrame(rahmen);if(window.__takt)window.__takt.letzte=alt;return alt}

function beenden(){
  if(S.kreis)return beendenKreis();
  for(const[id]of S.halten)lass(id);
  const rest=S.runde.zeit(Infinity);rest.forEach(rueckmeldung);anzeige();
  const probe=S.probe,stufe=S.stufe,schwer=S.schwer,instr=S.inst,tempo=S.tempo,o=S.o,stueck=S.stueck,gedrueckt=S.gedrueckt,erg=S.runde.ergebnis();
  stoppen();window.__takt.ergebnis=erg;
  kopfAn(true);if(opt.beiEnde)opt.beiEnde({art:'runde',erg,probe,stufe,schwer,instr,tempo,o,stueck,gedrueckt})}

function beendenKreis(){
  for(const[id]of S.halten)lass(id);
  const liste=S.dgErg.slice(),instr=S.inst,o=S.o,tempo=S.tempo,stueck=S.stueck,stufe=S.stufe,schwer=S.schwer,gedrueckt=S.gedrueckt;
  stoppen();window.__takt.ergebnis=liste;kopfAn(true);if(opt.beiEnde)opt.beiEnde({art:'kreis',liste,probe:false,stufe,schwer,instr,tempo,o,stueck,gedrueckt})}
function anzeige(){
  if(!S)return;const e=S.runde.ergebnis();
  if(!S.probe){
    const max=S.o.schwelle*1.5,w=S.kreis?wertungDurchgang(S.R.noten,S.runde.zustand,Math.max(0,durchgangBei(S.R,jetzt())),S.o):e;   // im Kreis zählt der laufende Durchgang
    $('applaus-fuell').style.width=Math.min(100,w.durchschnitt/max*100)+'%';
    $('applaus-marke').style.left=(S.o.schwelle/max*100)+'%';
    $('punkte').textContent=String(w.wert);
    const f=S.letzterFaktor||1;$('serie').textContent=`Serie ${e.aktuelleSerie}`+(e.aktuelleSerie>0?` ×${String(f.toFixed(1)).replace('.',',')}`:'')}
  else $('serie').textContent=''}

/* ---------- Eingabe und Rückmeldung ---------- */
function drueck(knopf,id){
  if(U){uebungDruck(knopf,id);return}
  if(!S||(S.phase!=='einzaehlen'&&S.phase!=='lauf')||S.halten.has(id))return;
  const roh=jetzt();
  if(S.mitz.an&&roh>=S.mitz.von&&roh<S.mitz.bis){mitTippen(knopf,roh);return}
  const g=roh-S.versatz/1000,r=S.runde.druck(knopf,g,id),n=r.i>=0?S.R.noten[r.i]:null;
  if(S.kreis&&g>=0){const k=durchgangBei(S.R,g);S.eingaben[k]=(S.eingaben[k]||0)+1}
  let ton=null,gain=S.stufe==='selbst'?.9:.35;
  if(S.th)ton=klingen(tonFuerMidi(S.inst,S.th.knoepfe[knopf].midi),gain);   // es klingt immer der Ton des gedrückten Knopfs: Das Kind hört, ob es stimmt
  else if(S.stufe==='selbst'||n){
    let ref=n;
    if(!ref){let bd=Infinity;S.R.noten.forEach((m,i)=>{const d=Math.abs(m.t-g);if(m.knopf===knopf&&d<bd&&!S.runde.zustand[i].fertig){bd=d;ref=m}})}
    if(ref){ton=klingen(tonFuerNote(S.inst,ref),gain)}
    else if(!melodisch(S.inst)){const T=toeneFuer(S.inst);ton=klingen(grundInstrument(S.inst)==='triangel'?T.offen:(knopf?T.schlag:T.schuettler),gain)}}
  if(r.i>=0)freiraeumen(r.i);
  S.gedrueckt++;gesamtGedrueckt++;
  S.glanz=performance.now();S.glanzFarbe=n?(r.falsch?'#9aa7b5':'#f2b705'):'#9aa7b5';S.glanzKnopf=knopf;
  if(r.falsch)S.worte.push({text:tonhoehenWort(r.falsch),t:performance.now(),farbe:'#7a2e1d'});   // gleich beim Drücken: zu hoch oder zu tief
  if(r.ereignis)rueckmeldung(r.ereignis);
  if(r.halten){S.halten.set(id,{ton,i:r.i,seit:performance.now()});S.hinweis='halten …'}
  else if(ton&&melodisch(S.inst)&&!r.halten){const h=ton;setTimeout(()=>h.los(),180)}
  window.__takt.letzterDruck={knopf,g,i:r.i}}
/* Ein neuer Treffer: andere Noten, die noch am Zielkreis stehen (kurze Noten warten nach dem Loslassen einen Augenblick), gehen sofort. So sitzt nie mehr als eine Note samt Name im Kreis */
function freiraeumen(i){
  const jetzt=performance.now();
  for(const k of Object.keys(S.ab)){const a=S.ab[k];if(+k===i||jetzt>=a.t0)continue;for(const f of S.funken)if(f.t===a.t0)f.t=jetzt;a.t0=jetzt}}
function lass(id){
  if(U){uebungLass(id);return}
  if(!S)return;const h=S.halten.get(id);if(!h)return;S.halten.delete(id);
  const g=jetzt()-S.versatz/1000,r=S.runde.los(id,g);
  if(h.ton){const rest=Math.max(0,180-(performance.now()-h.seit));setTimeout(()=>h.ton.los(),rest)}
  if(r&&r.ereignis)rueckmeldung(r.ereignis);
  if(h.i>=0)abgangStart(h.i);
  S.hinweis=''}
/* Farbe eines Längenbalkens: je Knopf wie sein Knopf (Tonhöhen-Stufen 2 und 3), in Stufe 4 einfarbig, sonst die Farbe des Knopfs von Tamburin und Co. */
const balkenFarbe=k=>S&&S.th?(S.th.farbigeBalken?S.th.knoepfe[k].farbe:'#5b6b7a'):BALKEN_FARBEN[k]||BALKEN_FARBEN[0];
/* Abgang einer Note, die nicht mehr gehalten wird: nach ihren Punkten wegspritzen oder herunterfallen; kurze Noten bleiben einen Augenblick stehen */
function gehalten(i){for(const h of S.halten.values())if(h.i===i)return true;return false}
function kreisPos(i){
  const n=S.R.noten[i],A=L.A,perk=!melodisch(S.inst);
  return{x:L.xk,y:perk?L.cy+(S.inst==='tamburin'?knopfLage(2,n.knopf).dy*A:0):L.y(n.stufe)}}
function abgangStart(i){
  const n=S.R.noten[i],s=S.runde.zustand[i];if(S.ab[i]||!s.fertig||s.druck==null||(!n.kurz&&gehalten(i)))return;
  const a=abgangArt(s.punkte),t0=performance.now()+(n.kurz?160:0);S.ab[i]=Object.assign({t0},a);
  if(a.art==='spritzen'&&!ruhig()&&L){const p=kreisPos(i),viel=a.staerke==='kraeftig',farben=[balkenFarbe(n.knopf),'#ffd23f'];
    for(let k=0;k<(viel?18:8);k++)S.funken.push({t:t0,w:Math.random()*6.28,v:(viel?70:40)+Math.random()*(viel?100:50),x:p.x,y:p.y,farbe:farben[k%2],gr:viel?5:3.5})}}
function rueckmeldung(e){
  if(!S)return;
  S.letzterFaktor=e.verpasst?1:e.faktor;
  if(e.verpasst)return;
  const n=S.R.noten[e.i],wort=e.falsch?'':wortFuer(e.punkte);abgangStart(e.i);S.glanzKnopf=n.knopf;
  S.glanz=performance.now();S.glanzFarbe=e.punkte>=90?'#ffd23f':e.punkte>=50?'#f2b705':'#9aa7b5';
  if(wort)S.worte.push({text:wort,t:performance.now(),farbe:e.punkte>=90?'#a8420a':'#2b2118'});
  if(!S.probe&&e.serie>0&&e.serie%5===0){
    S.worte.push({text:`Serie ${e.serie}!`,t:performance.now(),farbe:'#2a6fdb',hoch:true});
    for(let k=0;k<14;k++)S.funken.push({t:performance.now(),w:Math.random()*6.28,v:60+Math.random()*90});
    const G=toeneFuer('glockenspiel'),c=ktx();
    if(G&&c)[72,76,79,84].forEach((m,j)=>klingen(tonWaehlen(G,m),.4,c.currentTime+j*.07))}}

/* ---------- Zeichnen ---------- */
const cv=()=>$('bahn');let L=null;
function groesse(){const c=cv(),r=c.getBoundingClientRect(),d=window.devicePixelRatio||1;c.width=Math.max(10,Math.round(r.width*d));c.height=Math.max(10,Math.round(r.height*d));return{w:r.width,h:r.height,d}}
const SCHLUESSEL_PFAD='M0.15 0.05C0.15 -0.35 -0.45 -0.35 -0.45 0.15C-0.45 0.75 0.75 0.85 0.8 0.05C0.85 -0.85 -0.1 -1.2 -0.5 -1.7C-0.95 -2.25 -0.55 -3.0 0.05 -3.4C0.35 -3.1 0.25 -2.4 -0.15 -1.9L0.15 1.1C0.2 1.45 -0.15 1.55 -0.35 1.3';
const KREUZ_PFAD='M-0.8 -2.8V3.2M0.8 -3.2V2.8M-1.8 -0.4L1.8 -1.4M-1.8 1.4L1.8 0.4';
const BE_PFAD='M-1 -4.4V1.2C0.6 0.4 1.5 -0.6 0.9 -1.3C0.3 -1.9 -0.4 -1.5 -1 -0.8';
const AUF_PFAD='M-0.9 -3.4V1.2L0.9 0.6M0.9 -1.2V3.4L-0.9 3.8M-0.9 -1.2L0.9 -1.8';
const INK='#2b2118';
/* Lage der Bahn: A = Abstand zweier Linien in Pixeln, cy = mittlere Linie, xk = Spiellinie, pps = Pixel je Sekunde */
function lage(w,h){
  const perk=!melodisch(S.inst);let A=Math.max(10,Math.min(h*.09,26)),cy=h*(S.th&&S.th.namenNoten?.68:.62);   // mit Namen über den Noten sitzt die Zeile etwas tiefer: oben ist Platz für die Namen hoher Noten
  const kopfB=A*1.6;
  const kr=perk?0:S.R.kreuze||0,uhr=A*1.7;
  const links=8+A*2.7+kr*A*1.0+uhr,clip=links-A*.3,xk=links+A*4.2;
  const pps=Math.max(1.8*kopfB/S.R.dtMin,(w-xk)/6.2);
  return{A,cy,perk,xk,clip,pps,links,kopfB,y:s=>cy+2*A-s*A/2,kr}}
function pfad(x,d,tx,ty,sk,lw,farbe){x.save();x.translate(tx,ty);x.scale(sk,sk);x.lineWidth=lw/sk;x.strokeStyle=farbe||INK;x.lineCap='round';x.lineJoin='round';x.stroke(new Path2D(d));x.restore()}
/* eine Note zeichnen: form aus notenForm(), dir 'auf'|'ab', o {scale,fill,alpha,stufe,vz,stiel(Länge)} */
function note(x,px,py,form,dir,o){
  const A=L.A,sc=o.scale||1,rx=A*.82*sc,ry=A*.58*sc,lw=A*.17;
  x.save();x.globalAlpha=o.alpha===undefined?1:o.alpha;
  if(o.stufe!==undefined){x.strokeStyle=INK;x.lineWidth=A*.12;
    for(let s=-2;s>=o.stufe;s-=2){x.beginPath();x.moveTo(px-rx*1.6,L.y(s));x.lineTo(px+rx*1.6,L.y(s));x.stroke()}
    for(let s=10;s<=o.stufe;s+=2){x.beginPath();x.moveTo(px-rx*1.6,L.y(s));x.lineTo(px+rx*1.6,L.y(s));x.stroke()}}
  if(o.vz){const d=o.vz==='#'?KREUZ_PFAD:o.vz==='b'?BE_PFAD:AUF_PFAD;pfad(x,d,px-rx-A*1.1,py,A/3.2,A*.13)}
  const sx=dir==='auf'?px+rx*.92:px-rx*.92,len=o.stiel||A*3.5;
  if(form.stiel){x.beginPath();x.moveTo(sx,py);x.lineTo(sx,dir==='auf'?py-len:py+len);x.lineWidth=lw;x.strokeStyle=INK;x.stroke()}
  if(form.fahne){const ye=dir==='auf'?py-len:py+len,f=dir==='auf'?1:-1;x.beginPath();x.moveTo(sx,ye);x.bezierCurveTo(sx+A*.3,ye+f*A*.9,sx+A*1.5,ye+f*A*1.2,sx+A*1.0,ye+f*A*2.4);x.lineWidth=lw*1.25;x.strokeStyle=INK;x.stroke()}
  x.save();x.translate(px,py);if(form.kopf!=='ganz')x.rotate(-.35);
  x.beginPath();x.ellipse(0,0,form.kopf==='ganz'?rx*1.15:rx,ry,0,0,6.2832);
  x.fillStyle=form.kopf==='voll'?(o.fill||INK):(o.fillHell||'#fff');x.fill();x.lineWidth=form.kopf==='voll'?lw*.6:lw*1.1;x.strokeStyle=INK;x.stroke();x.restore();
  if(form.punkt){x.beginPath();x.arc(px+rx+A*.65,py-(o.aufLinie?A*.28:0),A*.2,0,6.2832);x.fillStyle=INK;x.fill()}
  x.restore()}
/* Name der Note (Tonhöhen-Stufe 2) in der Farbe ihres Knopfs mit hellem Rand, immer unmittelbar an seiner Note: Hals nach unten: über dem Kopf (außerhalb des Zielkreises, Radius 1,55 A mit Rand);
   Hals nach oben (tiefe Noten): unter dem Kopf, wo noch Platz in der Zeile ist, sonst über dem Ende des Halses. Linien, Kopf, Hals und Zählzeiten bleiben frei. len: Länge des Halses */
function noteName(x,px,py,dir,k,alpha,yn,len){
  const A=L.A,hm=x.canvas.height/(window.devicePixelRatio||1),sx=px+A*.82*.92;
  let nx=px,y;
  if(dir==='ab')y=Math.max(yn+A*1.6,py-A*2.8);
  else if(py+A*2.7<=hm-A*.7)y=py+A*2.7;
  else{nx=sx;y=Math.max(yn+A*1.6,py-len-A*1.0)}
  x.save();x.globalAlpha=alpha;x.font=`800 ${Math.round(A*1.35)}px system-ui,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';
  x.lineWidth=A*.5;x.strokeStyle='rgba(255,255,255,.95)';x.strokeText(k.name,nx,y);x.fillStyle=k.schrift==='#fff'?k.farbe:'#8a6a00';x.fillText(k.name,nx,y);x.restore()}
function pause(x,px,achtel){
  const A=L.A,cy=L.cy;x.save();x.fillStyle=INK;x.globalAlpha=.85;
  if(achtel===8)x.fillRect(px-A*.7,L.y(6),A*1.4,A*.5);
  else if(achtel===4)x.fillRect(px-A*.7,cy-A*.5,A*1.4,A*.5);
  else if(achtel===2)pfad(x,'M-0.5 -1.9L0.6 -0.7L-0.4 0.5L0.5 1.8M0.5 1.8C-0.6 1.3 -0.9 2.3 -0.1 2.7',px,cy,A/1.25,A*.2);
  else{x.beginPath();x.arc(px-A*.3,cy-A*.55,A*.24,0,6.2832);x.fill();pfad(x,'M-0.2 -0.5C0.3 -0.5 0.5 -0.7 0.6 -1.1L-0.4 1.6',px,cy,A/1.3,A*.2)}
  x.restore()}
function zeichne(g){
  const c=cv(),{w,h,d}=groesse(),x=c.getContext('2d');
  x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);
  if(!S){L={A:14,cy:h*.62,y:s=>h*.62+28-s*7};staffLinien(x,w,h,!melodisch(einst.instrument));return}
  L=lage(w,h);const{A,cy,xk,pps,clip,perk,y}=L;
  const R=S.R,alle=R.noten,z=S.runde.zustand;
  const ticksAlle=R.vorTicks.concat(R.ticks);
  let gd=g;if(ruhig()){gd=ticksAlle[0].t;for(const k of ticksAlle)if(k.t<=g)gd=k.t}
  const px=t=>xk+(t-gd)*pps;
  // stehende Noten (gehalten oder kurz nach dem Treffer) und Fortschritt des Abgangs (-1: noch nicht, 0 bis 1, ab 1 weg)
  const ms=performance.now(),gh=new Set();for(const hh of S.halten.values())if(hh.i>=0)gh.add(hh.i);
  const stehtI=i=>z[i].druck!=null&&(gh.has(i)||(!!S.ab[i]&&ms<S.ab[i].t0));
  const abI=i=>S.ab[i]&&ms>=S.ab[i].t0?(ms-S.ab[i].t0)/(ruhig()?250:S.ab[i].art==='fallen'?700:260):-1;
  const nK=INSTRUMENTE[S.inst].knoepfe.length,rr=knopfLage(nK,0).r*A;
  const noteY=n=>!perk?y(n.stufe):S.inst==='tamburin'?cy+knopfLage(2,n.knopf).dy*A:cy;
  const stehend=alle.some((n,i)=>stehtI(i));
  const gk=g-S.versatz/1000;   // Zeit der Wertung (ohne den Versatz des Geräts)
  const okI=new Set();alle.forEach((n,i)=>{if(stehtI(i)&&!n.kurz&&haltenPunkte(n,z[i].druck,gk)>=99.9)okI.add(i)});
  staffLinien(x,w,h,perk);
  // Schlüssel, Vorzeichen, Taktangabe
  const ycl=perk?cy:y(2);
  if(!perk){pfad(x,SCHLUESSEL_PFAD,8+A*1.2,ycl,A,A*.25);
    for(let k=0;k<L.kr;k++){const b=KREUZ_REIHE[k];pfad(x,KREUZ_PFAD,8+A*2.8+k*A*1.0,y(KREUZ_STUFE[b]),A/3.2,A*.13)}}
  else{x.fillStyle=INK;x.fillRect(8+A*.6,cy-A,A*.35,A*2);x.fillRect(8+A*1.3,cy-A,A*.35,A*2)}
  const tkx=L.links-A*.9;x.fillStyle=INK;x.textAlign='center';x.textBaseline='middle';x.font=`800 ${Math.round(A*2.1)}px system-ui,sans-serif`;
  const tk=String(R.takt||'4/4').split('/');x.fillText(tk[0],tkx,perk?cy-A*.95:y(6));x.fillText(tk[1],tkx,perk?cy+A*.95:y(2));
  // alles, was läuft, hinter dem Schlüssel abschneiden
  x.save();x.beginPath();x.rect(clip,0,w-clip,h);x.clip();
  const oben=perk?cy-A*2:y(8),unten=perk?cy+A*2:y(0);
  x.strokeStyle='rgba(43,33,24,.5)';x.lineWidth=A*.1;
  for(const t of R.taktlinien){const bx=px(t)-A*TAKT_VOR;if(bx<clip-5||bx>w+5)continue;x.beginPath();x.moveTo(bx,oben);x.lineTo(bx,unten);x.stroke()}
  // Zählzeiten über dem Takt
  const yn=Math.max(A*1.0,oben-A*(S.th&&S.th.namenNoten?4.7:3.6));let aktuell=null;   // mit Namen über den Noten rücken die Zählzeiten höher
  for(const k of ticksAlle)if(k.t<=g+.001)aktuell=k;
  for(const k of ticksAlle){const bx=px(k.t);if(bx<clip-10||bx>w+10)continue;const jetzt=k===aktuell;
    x.fillStyle=jetzt?'#d9731a':'rgba(43,33,24,.62)';x.font=`${jetzt||k.zahl===1?'800':'600'} ${Math.round(A*(jetzt?1.45:k.zahl===1?1.25:1.0))}px system-ui,sans-serif`;
    if(!(g<0&&jetzt))x.fillText(String(k.zahl),bx,yn)}
  for(const p of R.pausen)if(!perk){const bx=px(p.t)+A*.6;if(bx>clip-20&&bx<w+20)pause(x,bx,p.achtel)}
  if(S.balken)balkenZeichnen(x,gk,px,{stehtI,abI,noteY,rr,okI});
  // Noten
  for(let i=0;i<alle.length;i++){
    const n=alle[i],s=z[i],bx=px(n.t);
    const breit=n.kurz?0:n.d*pps,st=stehtI(i),ab=abI(i);if(ab>=1)continue;
    if(!st&&ab<0&&(bx+breit<clip-30||bx>w+30))continue;
    const fertig=s.fertig&&s.druck!=null,verp=s.fertig&&s.druck==null;
    /* Steht eine Note im Kreis, blenden andere Noten, die ihr zu nah kommen (die nächste, solange die gehaltene noch klingt), mit der Entfernung aus: nie zwei Köpfe, Hälse und Namen übereinander */
    const dx=Math.abs(bx-xk),eigen=st||ab>=0||!stehend,frei=eigen?1:Math.max(0,Math.min(1,(dx-A*.9)/(A*1.1))),nameFrei=eigen?1:Math.max(0,Math.min(1,(dx-A*2.6)/(A*1.4))),alpha=(verp?.3:1)*frei;
    let py,dir,form,opt={alpha,fill:fertig?'#ffb703':s.druck!=null?'#ffd23f':INK,fillHell:fertig?'#ffe9a0':'#fff'};
    if(!perk){py=y(n.stufe);dir=n.stufe>=4?'ab':'auf';form=notenForm(n.achtel);opt.stufe=n.stufe;opt.vz=n.vz;opt.aufLinie=n.stufe%2===0;
      opt.stiel=Math.max(A*3.5,dir==='auf'?py-cy:cy-py)}
    else{form=notenForm(2);opt.scale=n.stark?1.3:1;
      if(S.inst==='tamburin'){py=noteY(n);dir=n.knopf?'ab':'auf';opt.stiel=A*3}
      else{py=cy;dir='auf';opt.stiel=A*3}
      if(S.inst==='tamburin'&&!n.knopf)opt.fill=fertig?'#ffb703':INK}
    const nx=st||ab>=0?xk:bx;
    if(ab>=0){ // Abgang: spritzen (Note zerplatzt, Funken kommen aus dem Kreis) oder fallen (kippt und fällt aus dem Bild)
      opt.stufe=undefined;opt.alpha=alpha*(S.ab[i].art==='fallen'?1-ab*ab:1-ab);
      if(S.ab[i].art==='spritzen'){if(!ruhig())opt.scale=(opt.scale||1)*(1+ab*.7);note(x,nx,py,form,dir,opt)}
      else if(ruhig())note(x,nx,py,form,dir,opt);
      else{x.save();x.translate(nx,py+ab*ab*A*10);x.rotate(ab*1.1);note(x,0,0,form,dir,opt);x.restore()}}
    else{note(x,nx,py,form,dir,opt);if(S.th&&S.th.namenNoten&&!perk&&nameFrei>0)noteName(x,nx,py,dir,S.th.knoepfe[n.knopf],alpha*nameFrei,yn,opt.stiel)}}
  x.restore();
  // Spiellinie und Zielkreis (Tamburin: je Knopf einer, in dessen Farbe); die Flöte hat einen Kreis auf der Höhe der stehenden oder nächsten Note
  let ziel=alle.findIndex((n,i)=>stehtI(i));if(ziel<0)ziel=alle.findIndex((n,i)=>!z[i].fertig);let zy=cy;
  if(ziel>=0)zy=noteY(alle[ziel]);
  x.strokeStyle='rgba(122,46,29,.55)';x.lineWidth=A*.22;x.beginPath();x.moveTo(xk,perk?cy-A*3.4:y(11));x.lineTo(xk,perk?cy+A*3.4:y(-3));x.stroke();
  const dt=(performance.now()-S.glanz)/1000,leuchten=ruhig()?(dt<.25?1:0):Math.max(0,1-dt/.45);
  const kreise=S.inst==='tamburin'?[0,1].map(k=>({k,y:cy+knopfLage(2,k).dy*A,farbe:BALKEN_FARBEN[k]})):[{k:0,y:zy,farbe:'#7a2e1d'}];
  for(const kk of kreise){
    if(leuchten>0&&(kreise.length===1||kk.k===S.glanzKnopf)){x.beginPath();x.arc(xk,kk.y,rr+A*.5*leuchten,0,6.2832);x.fillStyle=S.glanzFarbe;x.globalAlpha=.55*leuchten;x.fill();x.globalAlpha=1}
    const gut=ziel>=0&&okI.has(ziel)&&(kreise.length===1||alle[ziel].knopf===kk.k);
    x.beginPath();x.arc(xk,kk.y,rr,0,6.2832);x.lineWidth=gut?A*.42:A*.3;x.strokeStyle=gut?INK:kk.farbe;x.stroke();
    if(gut){const mx=xk+rr*.78,my=kk.y-rr*.78,q=A*.62;x.beginPath();x.arc(mx,my,q,0,6.2832);x.fillStyle='#2e8b3d';x.fill();
      x.beginPath();x.moveTo(mx-q*.5,my);x.lineTo(mx-q*.1,my+q*.4);x.lineTo(mx+q*.55,my-q*.4);x.strokeStyle='#fff';x.lineWidth=A*.16;x.lineCap='round';x.lineJoin='round';x.stroke()}}
  // Vorlauf: große Zahl und „und los“
  x.textAlign='center';x.textBaseline='middle';
  if(g<0){
    let vt=null;for(const k of R.vorTicks)if(k.t<=g+.001)vt=k;
    if(S.mitz.an&&g>=S.mitz.von&&g<0&&!(vt&&vt.los)){x.fillStyle='#2a6fdb';x.textAlign='left';x.font=`800 ${Math.round(A*1.5)}px system-ui,sans-serif`;x.fillText('Jetzt du: eins, zwei, …',xk+A*2.6,yn+A*2.3);x.textAlign='center'}
    if(vt){x.fillStyle=vt.los?'#d9731a':'#2b2118';x.font=`800 ${Math.round(A*(vt.zahl===1?4.2:3.2))}px system-ui,sans-serif`;
      if(vt.los){x.textAlign='left';x.font=`800 ${Math.round(A*2.4)}px system-ui,sans-serif`;x.fillText('und los!',xk+A*2.2,Math.min(h-A*1.3,unten+A*2.6))}
      else x.fillText(String(vt.zahl),xk,yn+A*.6)}
    else{x.fillStyle=INK;x.font=`700 ${Math.round(A*1.4)}px system-ui,sans-serif`;x.textAlign='left';x.fillText('Gleich zählt es ein …',xk+A*2.2,yn+A*1.7)}}
  x.textAlign='center';
  // Hinweise der Proberunde
  if(S.probe&&S.phase==='lauf'){
    S.hinweis=S.hinweis==='halten …'?S.hinweis:hinweisFuer(g);
    x.font=`700 ${Math.round(A*1.5)}px system-ui,sans-serif`;x.fillStyle='#7a2e1d';x.fillText(S.hinweis,w*.62,h*.93)}
  // Wörter und Funken
  const jetztMs=performance.now(),wy=S.inst==='tamburin'?cy+knopfLage(2,0).dy*A:zy;   // das Wort sitzt über dem Kreis, beim Tamburin über dem oberen
  S.worte=S.worte.filter(k=>jetztMs-k.t<600);
  for(const k of S.worte){const a=(jetztMs-k.t)/600,up=ruhig()?0:a*A*.5;x.globalAlpha=1-a*a;x.fillStyle=k.farbe;x.font=`800 ${Math.round(A*1.05)}px system-ui,sans-serif`;x.fillText(k.text,xk,Math.max(A*1.2,wy-rr-A*.85-up-(k.hoch?A*1.2:0)))}   // klein, gleich über dem Zielkreis, nicht über den kommenden Noten
  x.globalAlpha=1;
  infoZeigen();
  x.globalAlpha=1;
  S.funken=S.funken.filter(k=>jetztMs-k.t<700);
  for(const k of S.funken){const a=(jetztMs-k.t)/700;if(a<0)continue;const dd=ruhig()?k.v*.4:k.v*a;x.globalAlpha=1-a;x.fillStyle=k.farbe||'#ffd23f';x.beginPath();x.arc((k.x===undefined?xk:k.x)+Math.cos(k.w)*dd,(k.y===undefined?zy:k.y)+Math.sin(k.w)*dd+(k.x===undefined?0:a*a*A*2),k.gr||4,0,6.2832);x.fill()}
  x.globalAlpha=1}
/* Längenbalken in der Notenzeile: hinter der Note, über den Notenlinien, so hoch wie der Zielkreis, halb durchsichtig (30 Prozent); beginnt mit rundem Ende an der Note und läuft mit ihr in den Kreis.
   Eine gehaltene Note steht im Kreis, ihr Balken wird kürzer und beim Halten gleichmäßig kräftiger (100 Prozent bei voll erfülltem Halten). Linien und Taktstriche werden über dem Balken dünn nachgezogen. */
/* Die Taktlinie steht (in Zeilenabständen A) vor dem Kopf der ersten Note des Takts, nicht durch ihn: sonst sähe ein Hals nach unten wie zwei Hälse aus */
const TAKT_VOR=1.45;
function balkenRand(x,bx,by,w,hh){const r=Math.min(hh/2,w/2);x.beginPath();x.moveTo(bx+r,by);x.lineTo(bx+w-r,by);x.arc(bx+w-r,by+r,r,-1.5708,1.5708);x.lineTo(bx+r,by+hh);x.arc(bx+r,by+r,r,1.5708,4.7124);x.closePath()}
function balkenZeichnen(x,g,px,H){
  const{A,clip,xk,pps,cy,perk}=L,z=S.runde.zustand,alle=S.R.noten,W=x.canvas.width/(window.devicePixelRatio||1),r=H.rr;
  const linien=perk?[cy]:[0,2,4,6,8].map(s=>L.y(s));
  for(const b of S.B){
    const n=alle[b.i],s=z[b.i],st=H.stehtI(b.i);
    if(H.abI(b.i)>=0||(s.druck!=null&&!st))continue;
    const yy=H.noteY(n),farbe=balkenFarbe(b.knopf),verp=s.fertig&&s.druck==null;
    let x0,x1,alpha;
    const vorX=b.vor===null||st?null:px(b.vor),nachX=b.nach===null?null:px(b.nach),sp={r,kopf:A*.82,luecke:A*.3};   // Nachbarn derselben Spur: der Balken ragt nicht in den nächsten und nicht über dessen Kopf (balkenSpanne)
    if(st){({x0,x1}=balkenSpanne(xk,xk+(Math.max(0,b.t-g)+balkenRest(b.laenge,b.t,g))*pps,null,nachX,sp));alpha=balkenDeckkraft(g-Math.max(s.druck,n.t),b.kurz?BALKEN_MIN:HALTEN_ANTEIL*n.d)}
    else{({x0,x1}=balkenSpanne(px(b.t),px(b.t+b.laenge),vorX,nachX,sp));alpha=BALKEN_ANFANG*(verp?.6:1)}
    if(x1<clip-10||x0>W+10)continue;
    x.save();balkenRand(x,x0,yy-r,x1-x0,2*r);
    x.globalAlpha=alpha;x.fillStyle=farbe;x.fill();x.lineWidth=A*.08;x.strokeStyle=farbe;x.globalAlpha=Math.min(1,alpha+.25);x.stroke();
    x.save();balkenRand(x,x0,yy-r,x1-x0,2*r);x.clip();x.strokeStyle=INK;x.globalAlpha=.55;x.lineWidth=A*.06;
    for(const ly of linien){x.beginPath();x.moveTo(x0,ly);x.lineTo(x1,ly);x.stroke()}
    x.lineWidth=A*.1;for(const t of S.R.taktlinien){const bx=px(t)-A*TAKT_VOR;if(bx<x0||bx>x1)continue;x.beginPath();x.moveTo(bx,perk?cy-A*2:L.y(8));x.lineTo(bx,perk?cy+A*2:L.y(0));x.stroke()}
    x.restore();x.restore()}}
function staffLinien(x,w,h,perk){
  const A=L.A,cy=L.cy;x.strokeStyle=INK;x.lineWidth=A*.1;x.globalAlpha=.75;
  const l=perk?[cy]:[0,2,4,6,8].map(s=>L.y(s));
  for(const yy of l){x.beginPath();x.moveTo(6,yy);x.lineTo(w-4,yy);x.stroke()}x.globalAlpha=1}
function hinweisFuer(g){
  let n=null;for(const m of S.R.noten){if(m.t+Math.max(m.d,.1)>=g-.2){n=m;break}}
  if(!n||g<n.t-.9)return'';
  if(g<n.t-.25)return'gleich …';
  if(g<=n.t+.25)return!n.kurz?'jetzt drücken …':'jetzt drücken und loslassen';
  if(g<n.t+n.d-.1)return'halten …';
  return'loslassen'}

/* ---------- Tastatur ---------- */
function taste(ev,an){
  if(ev.code==='Escape'){if(opt.escape!==false&&an&&(S||U)){ev.preventDefault();abbrechen()}return}
  if(!U&&(!S||(S.phase!=='einzaehlen'&&S.phase!=='lauf')))return;
  const Q=U||S,viele=INSTRUMENTE[Q.inst].knoepfe.length>1;
  let k=-1;
  if(Q.th){k=Q.th.knoepfe.findIndex((b,i)=>ev.code===b.taste||ev.code==='Digit'+(i+1)||ev.code==='Numpad'+(i+1))}
  else if(viele){if(ev.code==='KeyF')k=0;else if(ev.code==='KeyJ'||ev.code==='Space')k=1}
  else if(ev.code==='Space'||ev.code==='KeyF'||ev.code==='KeyJ')k=0;
  if(k<0)return;
  ev.preventDefault();if(ev.repeat)return;
  if(an){knopfAn(k,true);drueck(k,'t'+ev.code)}else{knopfAn(k,false);lass('t'+ev.code)}}
const tasteAn=ev=>taste(ev,true),tasteAus=ev=>taste(ev,false);
const sichtbar=()=>{if(document.hidden&&U){uebungAbbruch();return}if(document.hidden&&S){stoppen();kopfAn(false);if(opt.beiAbbruch)opt.beiAbbruch()}};
const groesser=()=>{if(!S&&!U&&!tot)zeichne(0)};

/* ---------- Einstimmen und Kennenlernen (Schalter opt.einstimmen; im Spiel aus, nur die Werkstatt schaltet ihn ein) ----------
   Ablauf (rein: ablaufSchritt in rein.js): Angebot (erstes Mal je Instrument und Stufe) -> Kennenlernen (ohne Tempo und Punkte) -> Einstimmen (ruhiger Schlag, die Verzögerung des Geräts wird eingemessen) -> Bereit („Los“, daneben „Erst üben“) -> Runde.
   Optionen dazu: einstimmen (true oder Funktion), verzoegerung() künstliche Verzögerung in ms (zum Messen), frageSekunden() Dauer bis zur Frage im Kennenlernen (Standard 60), drueckeMin() Mindestzahl der Plätze im Einstimmen (0: jeder Knopf einmal). */
let U=null; // laufende Übung
function einstimmenAn(){return typeof opt.einstimmen==='function'?!!opt.einstimmen():!!opt.einstimmen}
const uhr=()=>{const c=ktx();return c?c.currentTime:performance.now()/1000};
const kuenstlich=()=>{const v=opt.verzoegerung?+opt.verzoegerung():0;return Number.isFinite(v)?v:0};
const sagen=t=>{const e=$('sr');if(e){e.textContent='';setTimeout(()=>{e.textContent=t},30)}};
const SCHON=inst=>({id:'schon',text:schlagwerk(inst)?'Schon eingespielt':'Schon eingestimmt'});
function aktionen(liste,fokus){
  const key=liste.map(a=>a.id).join('|'),box=$('aktionen');if(U&&U.aktKey===key)return;if(U)U.aktKey=key;
  box.replaceChildren();
  for(const a of liste){const b=knoten('button',{type:'button',class:'ns-aktion'+(a.haupt?' haupt':''),'data-aktion':a.id},a.text);b.addEventListener('click',()=>aktion(a.id));box.append(b)}
  if(fokus&&liste.length&&U&&U.th)box.firstChild.focus()}   // ohne Tonknöpfe spielt die Leertaste: kein Knopf mit Fokus, sonst löste sie ihn aus
const pipText=t=>{if(!U)return;const el=$('info');if(el.textContent!==t)el.textContent=t;U.text=t};
function uebungKnoepfe(e0){
  const inst=e0.instrument,I=INSTRUMENTE[inst],st=e0.stueck,e=ZEITEN&&ZEITEN[st.datei],kreuze=st.kreuze||0;
  const schwer=hatTonhoehen(inst)?stufeWahl(e0.schwer):1;let th=null;
  if(schwer>1&&e){const kat=st.katalog,mel=e.melodie||[],a=ausschnittFuenf(kat.noten,kat.takt,mel.length?Math.round(mel[0].zz*2):0);th=Object.assign({schwer,knoepfe:tonKnoepfe(a.toene)},stufeAnzeige(schwer))}
  let liste;
  if(th)liste=th.knoepfe.map((k,i)=>({knopf:i,name:k.name,farbe:k.farbe,schrift:k.schrift,midi:k.midi,ton:k.ton,stufe:tonStufe(k.ton).stufe,vz:vorzeichenFuer(k.ton,kreuze)}));
  else if(melodisch(inst)){const ton=st.katalog.noten[0][0];liste=[{knopf:0,name:I.knoepfe[0],farbe:'#2a6fdb',schrift:'#fff',midi:tonMidi(ton),ton,stufe:tonStufe(ton).stufe,vz:vorzeichenFuer(ton,kreuze)}]}
  else liste=I.knoepfe.map((n,i)=>({knopf:i,name:n,farbe:BALKEN_FARBEN[i]||BALKEN_FARBEN[0],schrift:'#fff'}));
  return{inst,schwer,th,liste,perk:!melodisch(inst),kreuze,hold:melodisch(inst)&&!th}}
function uebungStart(e0,probe){
  if(S||U)return;
  einst=e0;
  const k=uebungKnoepfe(e0),inst=k.inst;
  U=Object.assign(k,{e0,probe:!!probe,art:'angebot',z:ablaufStart(kennenAngeboten(speicherLesen(),inst,k.schwer)),hell:{},halten:new Map(),gedrueckt:0,text:'',aktKey:null,kennen:null,notenOrt:[]});
  wurz.classList.add('uebung');kopfAn(true);knoepfeBauen(U.th);
  const eigene=U.perk?Object.values(toeneFuer(inst)):U.liste.map(n=>tonFuerMidi(inst,n.midi)).filter(Boolean);
  U.geladen=ktx()?Promise.all(eigene.map(t=>pufferHolen(t.datei)).concat([SPIEL.tamburin,SPIEL.triangel].filter(Boolean).flatMap(I=>Object.values(I.toene).map(t=>pufferHolen(t.datei))),[tonWaehlen(toeneFuer('floete'),69)].filter(Boolean).map(t=>pufferHolen(t.datei)))):Promise.resolve();
  phaseAn(U.z.phase);
  cancelAnimationFrame(rahmen);rahmen=requestAnimationFrame(uebungSchleife)}
function phaseAn(p){
  if(!U)return;
  if(p==='angebot'){
    const sp=speicherLesen();kennenMerken(sp,U.inst,U.schwer);speicherSchreiben(sp);
    U.art='angebot';pipText(PIP.angebot(U.inst));sagen(U.text);
    aktionen([{id:'kennenlernen',text:'Kennenlernen',haupt:true},{id:'gleich',text:'Gleich spielen'}],true)}
  else if(p==='kennen')kennenStart();
  else if(p==='einstimmen')einstimmenStart();
  else if(p==='bereit'){
    U.art='bereit';pipText(PIP.bereit);sagen(U.text);
    for(const b of $('knoepfe').children)b.classList.remove('blinkt');
    aktionen([{id:'los',text:'Los',haupt:true},{id:'ueben',text:'Erst üben'}],true)}
  else if(p==='spiel'){const e0=U.e0,probe=U.probe;uebungEnde();rundeStarten(e0,probe)}}
function aktion(id){
  if(!U)return;
  if(id==='schon'){einstimmenFertig(true);return}
  if(id==='noch'){U.frage=frageBeantwortet(U.frage,uhr());U.aktKey=null;kennenText();aktionen([]);return}
  U.z=ablaufSchritt(U.z,id);U.aktKey=null;phaseAn(U.z.phase)}
function uebungEnde(){
  if(!U)return;
  for(const h of U.halten.values())h.ton&&h.ton.los();
  U=null;cancelAnimationFrame(rahmen);rahmen=0;wurz.classList.remove('uebung');$('aktionen').replaceChildren();
  for(const b of $('knoepfe').children)b.classList.remove('blinkt','an')}
function uebungAbbruch(){uebungEnde();kopfAn(false);if(opt.beiAbbruch)opt.beiAbbruch()}

/* ---------- Kennenlernen ---------- */
function kennenStart(){
  U.art='kennen';
  const ziele=U.hold?[{knopf:0,art:'kurz'},{knopf:0,art:'lang'}]:U.liste.map(n=>({knopf:n.knopf}));
  U.kennen={teil:'frei',ziele,beutel:[],letzter:-1,ziel:null,gespielt:new Set(),n:0,erfolgT:0,weiterAb:0,ghost:null};
  U.frage=frageNeu(uhr(),opt.frageSekunden?+opt.frageSekunden():60);
  kennenText();aktionen([])}
function kennenText(){
  const K=U.kennen;
  if(U.frage&&U.frage.offen){pipText(PIP.minute);sagen(U.text);aktionen([{id:'los',text:'Los',haupt:true},{id:'noch',text:'Noch üben'}],true);return}
  if(K.teil==='frei')pipText(PIP.frei(U.inst));
  else{const z=K.ziel;pipText(U.th?PIP.zielTon(U.liste[z.knopf].name):PIP.zielKnopf(U.inst,z.knopf,z.art))}
  sagen(U.text)}
function kennenNeuesZiel(){
  const K=U.kennen;if(K.beutel.length===0)K.beutel=kennenBeutel(K.ziele.length,Math.random,K.letzter);
  K.letzter=K.beutel.shift();K.ziel=K.ziele[K.letzter];K.teil='ziel';K.erfolgT=0;K.weiterAb=0;K.ghost=null;kennenText()}
function kennenDruck(knopf){
  const K=U.kennen;K.n++;K.gespielt.add(knopf);
  if(K.teil==='frei'){if(K.gespielt.size>=U.liste.length&&(U.liste.length>1||K.n>=3)&&!K.weiterAb)K.weiterAb=performance.now()+1000;return}
  if(K.erfolgT)return;
  if(knopf!==K.ziel.knopf){K.ghost={knopf,t:performance.now()};return}
  if(!U.hold)kennenErfolg()}
function kennenErfolg(){const K=U.kennen;K.erfolgT=performance.now();K.weiterAb=K.erfolgT+1100;pipText(PIP.fein);sagen(U.text)}

/* ---------- Einstimmen ---------- */
async function einstimmenStart(){
  const sp=speicherLesen(),erst=einstimmenAnzahl(sp,U.inst)===0,oboe=!sp.oboe&&!schlagwerk(U.inst);
  einstimmenZaehlen(sp,U.inst);if(oboe)sp.oboe=true;speicherSchreiben(sp);
  const P=EINSTIMM.schlag,n=U.th?U.liste.length:INSTRUMENTE[U.inst].knoepfe.length;
  U.art='einstimmen';U.z2=null;U.T0=null;U.endeT=null;U.fertigT=null;U.klickNr=-EINSTIMM.vorzaehlen;U.anz=null;
  U.einst={erst,oboe,P,reihe:einstimmReihe(U.inst,n,opt.drueckeMin?+opt.drueckeMin():0)};
  pipText(erst?PIP.rahmen(U.inst):PIP.rahmenKurz(U.inst));sagen(U.text);
  aktionen(erst?[]:[SCHON(U.inst)]);
  const mein=U;try{await U.geladen}catch(e){}
  if(U!==mein||U.art!=='einstimmen')return;
  const vorlauf=oboe?3.2:erst?4.5:1.5;
  if(oboe)klingen(tonWaehlen(toeneFuer('floete'),69),.7);   // Ersatz für das a der Oboe: der Ton a4 der Flöte (ein Einzelton der Oboe liegt nicht im Projekt)
  U.T0=uhr()+vorlauf+EINSTIMM.vorzaehlen*P;U.z2=einstimmenNeu(U.einst.reihe,{schlag:P});
  window.__takt.einstimmen={abw:[],ergebnis:null,reihe:U.einst.reihe,T0:U.T0}}
function einstimmenFertig(ueberspringen){
  if(!U||U.art!=='einstimmen'||U.fertigT)return;
  U.fertigT=uhr();
  if(!ueberspringen&&U.z2){
    const sp=speicherLesen(),erg=einstimmenErgebnis(U.z2.abw,sp.versatz,{mindest:EINSTIMM.mindest});
    if(erg.uebernommen){sp.versatz=erg.wert;speicherSchreiben(sp);if(opt.beiVersatz)opt.beiVersatz()}
    window.__takt.einstimmen={abw:U.z2.abw.slice(),ergebnis:erg,reihe:U.einst.reihe,T0:U.T0,verpasst:U.z2.verpasst}}
  else window.__takt.einstimmen={abw:[],ergebnis:{wert:null,uebernommen:false,grund:'übersprungen'},reihe:U.einst.reihe,T0:U.T0};
  if(ueberspringen){U.z=ablaufSchritt(U.z,'fertig');U.aktKey=null;phaseAn(U.z.phase);return}
  pipText(PIP.fertig(U.inst));sagen(U.text);aktionen([])}
function einstimmenSchritt(){
  const z=U.z2;if(!z||!U.T0)return;
  const P=z.schlag,jetztU=uhr(),tr=jetztU-U.T0;
  if(!z.fertig){
    while(U.klickNr<=Math.floor((tr+.3)/P)&&U.klickNr<z.b0+4){const b=U.klickNr++;klingen(klickTon(true),.55,U.T0+b*P+kuenstlich()/1000)}
    U.z2=einstimmenZeit(z,tr).z}
  if(U.z2.fertig&&!U.fertigT){if(!U.endeT)U.endeT=jetztU;einstimmenFertig(false)}
  if(U.fertigT&&jetztU-U.fertigT>1.4&&U.art==='einstimmen'){U.z=ablaufSchritt(U.z,'fertig');U.aktKey=null;phaseAn(U.z.phase);return}
  // der Knopf des Platzes blinkt einen Schlag vor dem Druck; die Bildschirmleser hören beim Wechsel des Platzes, welcher Knopf blinkt
  const a=einstimmenAnzeige(U.z2,tr-kuenstlich()/1000);U.anz=a;
  const kn=$('knoepfe').children;for(let i=0;i<kn.length;i++)kn[i].classList.toggle('blinkt',a.knopf===i&&a.blinkt);
  const platz=U.z2.fertig?'':U.z2.pos+'/'+U.z2.b0;
  if(a.knopf>=0&&a.blinkt&&U.sagePlatz!==platz){U.sagePlatz=platz;const it=U.liste[a.knopf];sagen(U.th?`Knopf ${tonSprech(it.name)} blinkt`:`Knopf ${it.name} blinkt`)}
  if(a.vor>0&&U.text!==PIP.vorzaehlen)pipText(PIP.vorzaehlen);
  else if(a.vor===0&&tr>=0&&U.text===PIP.vorzaehlen)pipText(PIP.rahmenKurz(U.inst))}

/* ---------- Eingaben der Übung ---------- */
function uebungTon(knopf){
  const T=toeneFuer(U.inst);
  if(U.th)return klingen(tonFuerMidi(U.inst,U.liste[knopf].midi),.8);
  if(melodisch(U.inst))return klingen(tonFuerMidi(U.inst,U.liste[0].midi),.8);
  return klingen(grundInstrument(U.inst)==='triangel'?T.offen:(knopf?T.schlag:T.schuettler),.8)}
function uebungDruck(knopf,id){
  if(!U||U.halten.has(id)||!U.liste[knopf])return;
  const t=uhr();U.gedrueckt++;U.hell[knopf]=performance.now();
  const ton=uebungTon(knopf);U.halten.set(id,{ton,knopf,t0:t});
  if(U.art==='einstimmen'){
    if(U.z2&&U.T0){
      const r=einstimmenDruck(U.z2,knopf,t-U.T0);U.z2=r.z;
      if(r.art==='ok')window.__takt.einstimmen.abw=U.z2.abw.slice();
      if(U.z2.fertig&&!U.endeT)U.endeT=t}
    aktionen(U.fertigT||(U.z2&&U.z2.fertig)?[]:[SCHON(U.inst)])}   // beim ersten Mal erscheint „Schon eingestimmt“ erst nach dem ersten Ton
  if(U.art==='kennen')kennenDruck(knopf);
  if(ton&&U.th)setTimeout(()=>ton.los(),180);
  window.__takt.letzterDruck={knopf,g:t-(U.T0||0),i:-1}}
function uebungLass(id){
  const h=U&&U.halten.get(id);if(!h)return;U.halten.delete(id);
  const dauer=uhr()-h.t0;
  if(h.ton&&!U.th)setTimeout(()=>h.ton.los(),Math.max(0,180-dauer*1000));
  const K=U.kennen;
  if(U.art==='kennen'&&U.hold&&K.teil==='ziel'&&!K.erfolgT&&h.knopf===K.ziel.knopf&&haltenPasst(K.ziel.art,dauer))kennenErfolg()}

/* ---------- Zeichnen der Übung ---------- */
function lageU(w,h){
  const perk=U.perk,A=Math.max(10,Math.min(h*.09,26)),kr=perk?0:U.kreuze||0,cy=h*(U.th&&U.th.namenNoten?.68:.62);
  const links=8+A*2.7+kr*A+A*1.7;
  return{A,cy,perk,xk:w*.5,clip:links-A*.3,pps:1,links,kopfB:A*1.6,y:s=>cy+2*A-s*A/2,kr}}
function zeichneU(){
  const c=cv(),{w,h,d}=groesse(),x=c.getContext('2d'),ms=performance.now(),nun=uhr();
  x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);
  L=lageU(w,h);const{A,cy,perk,xk,y}=L,n=U.liste.length,K=U.kennen,ziel=U.art==='kennen'&&K&&K.teil==='ziel'&&K.ziel;
  staffLinien(x,w,h,perk);
  if(!perk){pfad(x,SCHLUESSEL_PFAD,8+A*1.2,y(2),A,A*.25);
    for(let k=0;k<L.kr;k++){const b=KREUZ_REIHE[k];pfad(x,KREUZ_PFAD,8+A*2.8+k*A*1.0,y(KREUZ_STUFE[b]),A/3.2,A*.13)}}
  else{x.fillStyle=INK;x.fillRect(8+A*.6,cy-A,A*.35,A*2);x.fillRect(8+A*1.3,cy-A,A*.35,A*2)}
  const rr=knopfLage(perk?n:1,0).r*A,yn=Math.max(A*1.2,cy-2*A-A*(U.th&&U.th.namenNoten?4.7:3.6));
  const ort=it=>perk?(U.inst==='tamburin'?cy+knopfLage(2,it.knopf).dy*A:cy):y(it.stufe);
  const zeichneEine=(px,it,o)=>{
    const py=ort(it),dir=perk?(U.inst==='tamburin'&&it.knopf?'ab':'auf'):(it.stufe>=4?'ab':'auf'),form=notenForm(o.achtel||2),lit=o.lit;
    const farbe=U.th&&U.th.farbigeBalken?it.farbe:'#f2b705',op={alpha:o.alpha,fill:lit?farbe:INK,fillHell:lit?farbe:'#fff',stiel:perk?A*3:Math.max(A*3.5,dir==='auf'?py-cy:cy-py)};
    if(!perk){op.stufe=it.stufe;op.vz=it.vz;op.aufLinie=it.stufe%2===0}
    note(x,px,py,form,dir,op);
    if(o.name&&U.th&&U.th.namenNoten&&!perk)noteName(x,px,py,dir,U.th.knoepfe[it.knopf],o.alpha,yn,op.stiel)};
  U.notenOrt=[];
  if(ziel){
    const it=U.liste[ziel.knopf],ok=K.erfolgT>0,py=ort(it);
    zeichneEine(xk,it,{alpha:1,lit:ok,name:true,achtel:ziel.art==='lang'?4:2});
    x.beginPath();x.arc(xk,py,rr,0,6.2832);x.lineWidth=ok?A*.42:A*.3;x.strokeStyle=ok?INK:'#7a2e1d';x.stroke();
    if(ok){const mx=xk+rr*.78,my=py-rr*.78,q=A*.62;x.beginPath();x.arc(mx,my,q,0,6.2832);x.fillStyle='#2e8b3d';x.fill();x.beginPath();x.moveTo(mx-q*.5,my);x.lineTo(mx-q*.1,my+q*.4);x.lineTo(mx+q*.55,my-q*.4);x.strokeStyle='#fff';x.lineWidth=A*.16;x.lineCap='round';x.lineJoin='round';x.stroke()}
    if(U.hold){   // der Balken zeigt die Länge: so lang muss der Knopf gehalten werden (kurz: bis zur Marke), er füllt sich beim Halten
      const hh=[...U.halten.values()].find(q=>q.knopf===ziel.knopf),pps=A*6,len=(ziel.art==='lang'?LANG_MIN:.25)*pps,bx=xk+rr*1.5,by=py-A*.5,bh=A,dauer=hh?nun-hh.t0:0;
      x.save();x.globalAlpha=.3;x.fillStyle=it.farbe;balkenRand(x,bx,by,len,bh);x.fill();x.restore();
      if(dauer>0){x.save();x.globalAlpha=.9;x.fillStyle=it.farbe;balkenRand(x,bx,by,Math.min(len,Math.max(bh,dauer*pps)),bh);x.fill();x.restore()}
      x.strokeStyle='#7a2e1d';x.lineWidth=A*.14;x.beginPath();x.moveTo(bx+len,by-A*.3);x.lineTo(bx+len,by+bh+A*.3);x.stroke()}
    if(K.ghost&&ms-K.ghost.t<1100){const g=K.ghost,a=1-(ms-g.t)/1100;zeichneEine(xk+A*6,U.liste[g.knopf],{alpha:Math.max(.05,a),lit:true,name:true})}}
  else{
    const sp=Math.min(A*8,(w-2*L.links)/Math.max(1,n)),mitte=(L.links+w)/2;
    const a=U.art==='einstimmen'?U.anz:null;
    U.liste.forEach((it,i)=>{
      const px=n===1?xk:mitte+(i-(n-1)/2)*sp*(perk?.7:1),gedr=[...U.halten.values()].some(q=>q.knopf===i),jung=U.hell[i]&&ms-U.hell[i]<480,lit=gedr||jung||(a&&a.knopf===i),alpha=lit?1:(U.art==='einstimmen'?.4:.7);
      zeichneEine(px,it,{alpha,lit,name:true});U.notenOrt.push({knopf:i,x:px,y:ort(it)});
      if(a&&a.knopf===i&&(a.jetzt||a.blinkt)){x.beginPath();x.arc(px,ort(it),rr*(a.jetzt?1.25:1.05),0,6.2832);x.lineWidth=a.jetzt?A*.4:A*.18;x.strokeStyle=a.jetzt?'#d9731a':'rgba(217,115,26,.55)';x.stroke()}})}
  // Einstimmen: Zahlen beim Vorzählen und ein Zeichen, das mit jedem Schlag aufleuchtet (sichtbar und hörbar)
  if(U.art==='einstimmen'&&U.T0&&U.z2){
    const P=U.z2.schlag,tv=nun-U.T0-kuenstlich()/1000,a=U.anz||einstimmenAnzeige(U.z2,tv),ph=tv>=-EINSTIMM.vorzaehlen*P?((tv/P)%1+1)%1:1,nah=ph<.22;
    x.beginPath();x.arc(w-A*2.4,A*2.2,A*1.1*(ruhig()?1:1+.3*Math.max(0,1-ph/.25)),0,6.2832);x.fillStyle=nah?'#d9731a':'#e8b98a';x.fill();
    if(a.vor>0){x.fillStyle='#2b2118';x.textAlign='center';x.textBaseline='middle';x.font=`800 ${Math.round(A*4)}px system-ui,sans-serif`;x.fillText(String(EINSTIMM.vorzaehlen+1-a.vor),xk,yn+A*.5)}}
  x.globalAlpha=1}
function uebungSchleife(){
  rahmen=0;if(!U)return;
  const ms=performance.now();
  if(U.art==='einstimmen')einstimmenSchritt();
  if(!U)return;
  if(U.art==='kennen'&&U.kennen){
    const K=U.kennen;
    if(K.weiterAb&&ms>=K.weiterAb)kennenNeuesZiel();
    if(U.frage&&frageFaellig(U.frage,uhr())){U.frage=frageStellen(U.frage);kennenText()}}
  zeichneU();
  if(U)rahmen=requestAnimationFrame(uebungSchleife)}
$('bahn').addEventListener('pointerdown',ev=>{   // die Note antippen: ihr Knopf klingt und leuchtet (Note zum Knopf, die Gegenrichtung zu „Knopf zur Note“)
  if(!U||U.art==='einstimmen'||!U.notenOrt.length)return;
  const r=cv().getBoundingClientRect(),px=ev.clientX-r.left,py=ev.clientY-r.top;let b=null,bd=(L?L.A:14)*2.4;
  for(const o of U.notenOrt){const dd=Math.hypot(o.x-px,o.y-py);if(dd<bd){bd=dd;b=o}}
  if(!b)return;const id='c'+ev.pointerId,kn=$('knoepfe').children[b.knopf];
  uebungDruck(b.knopf,id);if(kn)kn.classList.add('an');setTimeout(()=>{if(kn)kn.classList.remove('an');uebungLass(id)},260)});

/* ---------- Schnittstelle ---------- */
function speicherLesen(){if(opt.speicher)return opt.speicher.lesen();try{const j=JSON.parse(localStorage.getItem(SPEICHER)||'{}');return j&&typeof j==='object'?j:{}}catch(e){return{}}}
function speicherSchreiben(j){if(opt.speicher)return opt.speicher.schreiben(j);try{localStorage.setItem(SPEICHER,JSON.stringify(j))}catch(e){}}
/* Starttempo und eigene Wahl je Instrument: {tempo, empf, wahl} (die Wahl gilt, sonst die Empfehlung nach der Notendichte) */
function tempoFuer(instrument,stueck){
  const e=ZEITEN&&ZEITEN[stueck.datei];if(!e||!stueck.katalog)return null;
  const empf=startTempo(e,stueck.katalog,instrument,stueck.kreuze),wahl=(speicherLesen().tempoWahl||{})[instrument];
  return{tempo:wahl&&TEMPI[wahl]?wahl:empf,empf,wahl:wahl&&TEMPI[wahl]?wahl:null}}
/* Stufe (Tonhöhen) je Instrument */
function stufeFuer(instrument){return hatTonhoehen(instrument)?stufeWahl((speicherLesen().schwerWahl||{})[instrument]):1}
function stufeMerken(instrument,n){const j=speicherLesen();(j.schwerWahl=j.schwerWahl||{})[instrument]=stufeWahl(n);speicherSchreiben(j)}
function tempoMerken(instrument,tempo){const j=speicherLesen();(j.tempoWahl=j.tempoWahl||{})[instrument]=tempo;speicherSchreiben(j)}
function versatzText(){
  const sp=speicherLesen(),c=opt.kontext?opt.kontext():ktxEigen;
  return Number.isFinite(sp.versatz)?`${sp.versatz} ms (eingemessen)`:`noch nicht eingemessen, Startwert ${latenzStart(c&&c.outputLatency,c&&c.baseLatency)} ms`}
function versatzLoeschen(){const j=speicherLesen();delete j.versatz;speicherSchreiben(j)}
function zerstoeren(){
  if(tot)return;
  if(S){if(S.zg)S.zg.stopp();for(const h of S.halten.values())h.ton&&h.ton.los();S=null}
  U=null;
  tot=true;cancelAnimationFrame(rahmen);rahmen=0;
  document.removeEventListener('keydown',tasteAn);document.removeEventListener('keyup',tasteAus);document.removeEventListener('visibilitychange',sichtbar);window.removeEventListener('resize',groesser);
  wurz.remove();if(window.__takt&&window.__takt.kern===api)delete window.__takt}
document.addEventListener('keydown',tasteAn);document.addEventListener('keyup',tasteAus);
document.addEventListener('visibilitychange',sichtbar);window.addEventListener('resize',groesser);
$('stopp').addEventListener('click',abbrechen);
const api={laden,starten:(e0,probe)=>einstimmenAn()?uebungStart(e0,probe):rundeStarten(e0,probe),abbrechen,stoppen,zerstoeren,zeichneLeer:()=>zeichne(0),laeuft:()=>!!(S||U),gedrueckt:()=>gesamtGedrueckt,zeiten:()=>ZEITEN,spiel:()=>SPIEL,tempoFuer,tempoMerken,stufeFuer,stufeMerken,versatzText,versatzLoeschen,speicherLesen,speicherSchreiben,kontext:ktx,knoepfeBauen:inst=>{einst=Object.assign({},einst,{instrument:inst});knoepfeBauen()},wurzel:wurz,stoppKnopf:()=>$('stopp')};
window.__takt={kern:api,get phase(){return S?S.phase:'ruhe'},get noten(){return S?S.R.noten:[]},get stufe(){return S?S.stufe:null},get schwer(){return S?S.schwer:null},get th(){return S?S.th:null},jetzt,get zeitgeber(){return S&&S.zg?S.zg.art:null},get runde(){return S},get uebung(){return U},uhr,get durchgaenge(){return S?S.dgErg:(window.__takt.letzte?window.__takt.letzte.dgErg:[])},set runde(v){},ergebnis:null,toene:[],get einstellungen(){return Object.assign({},einst)},api:T};
knoepfeBauen();zeichne(0);
return api}

wurzel.Notenspiel={erzeuge};
})(typeof window!=='undefined'?window:globalThis);
