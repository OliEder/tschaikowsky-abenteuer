"use strict";
/* Notenspiel, Kern (Werkstatt und Spiel teilen ihn): Uhr (AudioContext), Töne, Zeichnen auf eine eigene Zeichenfläche, eine Runde führen, Eingaben (Knöpfe, Tastatur).
   Er kennt keine Seite: Der Aufrufer übergibt einen Behälter und Rückrufe. Menü, Einstellungen, Ergebnis und Erklärung gehören dem Aufrufer
   (Werkstatt: werkstatt/takt/takt.js; Spiel: ansicht/raetsel/mittippen.js). Die reinen Funktionen stehen in rein.js (Objekt Takt) und müssen davor geladen sein.
   Es wird kein HTML aus Daten gebaut: Knoten entstehen mit createElement, gemalt wird auf eine Zeichenfläche. Die Zeichen der Noten (Schlüssel, Köpfe, Fähnchen, Vorzeichen, Pausen, Ziffern) kommen aus NOTENSCHRIFT
   (ansicht/notenbild.js, muss davor geladen sein).

   Notenspiel.erzeuge(o) liefert den Kern für einen Behälter. o:
     host         Element; der Kern baut hinein: Kopf (Applaus, Punkte, Serie, Stopp), Zeichenfläche, Knöpfe des Instruments
     wegSpiel, wegStueck   Pfade zu audio/spiel/ und audio/stuecke/ (mit Schrägstrich am Ende), vom Seitenordner aus
     kontext()    (wahlfrei) der AudioContext des Aufrufers, sonst ein eigener
     stumm()      (wahlfrei) true: keine Töne (die Runde läuft still weiter)
     ruhig()      (wahlfrei) true: „Bewegung reduzieren“
     speicher     (wahlfrei) {lesen(), schreiben(j)}, Standard: localStorage unter Takt.SPEICHER
     escape       false: Escape bricht nicht ab (der Aufrufer behandelt es)
     beiEnde(e)   eine Runde ist zu Ende: {art:'runde'|'kreis', erg|liste, probe, stufe, instr, tempo, o}
     beiAbbruch(art) Stopp oder Escape ohne Ergebnis (der Aufrufer zeigt wieder sein Menü); art ist 'runde', wenn eine Runde lief (nicht das Kennenlernen oder Einstimmen)
     beiVersatz() der Versatz des Geräts wurde neu eingemessen
     beiMetronom(an) das Kind hat im „Bereit“ der Übung (Kennenlernen und Einstimmen, nur Werkstatt) die Frage nach dem Tippen im Takt beantwortet
   starten(e, probe): e = {stufe:'mitspielen'|'selbst', schwer (1 bis 4, nur bei Instrumenten mit Tonhöhen-Stufen: Takt.INSTRUMENTE[..].tonhoehen), tempo, instrument, stueck:{datei,katalog,kreuze}, balken, metronom (true: leises Tippen im Takt während der Runde; das Einzählen davor gibt es immer), halten, mitzaehlen (Einmessen im zweiten Einzähl-Takt), begleitung ('aus'|'leise'|'mittel'), o:{fenster,schwelle,schritt,takte}}
     Nur die Takt-Werkstatt setzt außerdem abstand (Abstand der Begleitung in dB, ersetzt die Stufe) und klickklang (Klangvariante des Tippens: holz, tippen, weich).
   kurbel       (wahlfrei) true oder Funktion: schaltet für die Drehorgel das Kurbeln im Takt ein (nur die Werkstatt; im Spiel nicht gesetzt, dann bleibt die Drehorgel ein Instrument mit einem Knopf); starten bekommt dann kurbel:{art,richtung,anordnung,hilfe,stufe,leiern,toleranz,trepak}, beiEnde {art:'kurbel', erg, …}
   Zum Prüfen: window.__takt (Zustand der laufenden Runde, Töne, Ergebnis; klicks: die gespielten Klicks {t,stark,gain,klang,art}; kurbel: Zustand des Kurbelns).
   Auf oberster Ebene steht nur der Name Notenspiel. Beim Laden: nichts; nur Deklarationen. */
(function(wurzel){
const T=wurzel.Takt;
const{bahnLage,pauseOrt,taktAbstaende,trioleGrundlinie,halsLageA,balkenLageA,KOPF_SK,GANZ_SK,VZ_SK,HILFS_UEBER,KOPF_RX,pauseZeichen,vzName,VORZAEHL_DB,KLICK_DB,KURBEL_LEIT_DB,EIGEN_GAIN,begleitGain,klickGain,klickSpielen,klickVariante,metronomAn,METRONOM_FRAGE,METRONOM_NEIN,METRONOM_JA,begleitTonGain,balkenGruppen,ausschnittNoten,druckZahl,schnellerErlaubt,fassungWahl,fassungMerken,INSTRUMENTE,TEMPI,TEMPO_FOLGE,SPEICHER,kontextSpiel,spielKontext,zeitgeberArt,latenzStart,rundenNoten,eAusKatalog,gesamtRunde,laengenBalken,balkenSpanne,neueRunde,tonWaehlen,begrenzen,mitzaehlFenster,versatzAusTippern,versatzNachfuehren,
  wertungDurchgang,durchgangAnhaengen,schnellerWerden,stufeSchneller,entscheidungsZeit,bestAktualisieren,bestKey,tempoName,leerlauf,wortFuer,ansageEinreihen,ansageJetzt,knopfLage,abgangArt,BALKEN_FARBEN,balkenRest,balkenDeckkraft,
  BALKEN_ANFANG,BALKEN_MIN,HALTEN_ANTEIL,haltenPunkte,notenForm,KREUZ_REIHE,KREUZ_STUFE,startTempo,runden,grundInstrument,melodisch,hatTonhoehen,tonKnoepfe,ausschnittFuenf,stufeAnzeige,stufeWahl,tonhoehenWort,tonStufe,vorzeichenFuer,tonMidi,tonName,
  EINSTIMM,einstimmReihe,einstimmenNeu,einstimmenDruck,einstimmenZeit,einstimmenAnzeige,einstimmenErgebnis,kennenBeutel,LANG_MIN,haltenPasst,ablaufStart,ablaufSchritt,frageNeu,frageFaellig,frageStellen,frageBeantwortet,kennenAngeboten,kennenMerken,einstimmenAnzahl,einstimmenZaehlen,einstimmWort,tonSprech,schlagwerk,PIP,KURBEL_POS,KURBEL_WORT,kurbelStufeWahl,kurbelStufeAnzeige,kurbelPlan,kurbelKnopf,kurbelZahl,kurbelWinkel,kurbelZahlVonKnopf,kurbelDrehung,kurbelDruckArt,kurbelGrenzen,kurbelNeu,kurbelDruck,kurbelFaktor,kurbelRate,kurbelSchlagPos,kurbelPosVonSchlag,kurbelPhasenFehler,KURBEL_SPRUNG,kurbelNachgeregelt,kurbelFortschritt,sauberNeu,sauberDruck,sauberVerdorben,festNeu,festDruck,festZeit,EINKURBELN,einkurbelnNeu,einkurbelnDruck,einkurbelnZeit,einkurbelnAnzeige}=T;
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
.ns-aktion[aria-pressed=true]{background:var(--ns-gold,#f2b705);border-color:var(--ns-braun,#7a2e1d);color:#241a00;font-weight:800}
.ns-aktion:focus-visible{outline:3px solid var(--ns-blau,#2a6fdb);outline-offset:2px}
.ns-knopf.blinkt{outline:6px solid #ffd23f;outline-offset:-10px;filter:brightness(1.25)}@media (prefers-reduced-motion:no-preference){.ns-knopf.blinkt{animation:ns-blinken .4s ease-in-out infinite alternate}@keyframes ns-blinken{from{transform:scale(1)}to{transform:scale(1.07)}}}
.ns-sr{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
@media (max-height:400px){.ns-wurzel.uebung .ns-info{font-size:.95rem}.ns-aktion{min-height:40px}}
/* Kurbeln im Takt (Drehorgel): vier Knöpfe um die Kurbel, Lichter für die Takte im Takt */
.ns-wurzel.kurbel .ns-bahn,.ns-wurzel.kurbel .ns-knoepfe,.ns-wurzel.kurbel .ns-applaus,.ns-wurzel.kurbel .ns-punkte,.ns-wurzel.kurbel .ns-serie{display:none}
.ns-lichter,.ns-reihe{display:none}.ns-wurzel.kurbel .ns-lichter{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.ns-licht{width:16px;height:16px;border-radius:50%;background:var(--ns-spur,#e8dcc4);border:2px solid var(--ns-rand,#e0d2b4);box-sizing:border-box}
.ns-licht.an{background:#ffd23f;border-color:#a8420a;box-shadow:0 0 8px #ffd23f}
.ns-wurzel.kurbel .ns-reihe{display:block;font-weight:800;color:var(--ns-braun,#7a2e1d);min-width:6.5ch}
.ns-wurzel.kurbel.uebung .ns-lichter,.ns-wurzel.kurbel.uebung .ns-reihe{display:none}
.ns-kurbel{grid-row:2/4;position:relative;display:grid;gap:8px;min-height:0;width:100%;max-width:1000px;max-height:560px;margin:0 auto;align-self:center;height:100%}
.ns-kurbel[data-anordnung=ecken]{grid-template-columns:minmax(0,1fr) minmax(0,1.25fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr) minmax(0,1fr)}
.ns-kurbel[data-anordnung=ecken] .kb0{grid-area:1/1}.ns-kurbel[data-anordnung=ecken] .kb1{grid-area:2/1}.ns-kurbel[data-anordnung=ecken] .kb2{grid-area:2/3}.ns-kurbel[data-anordnung=ecken] .kb3{grid-area:1/3}
.ns-kurbel[data-anordnung=ecken] .ns-kb-mitte{grid-area:1/2/3/3}
.ns-kurbel[data-anordnung=kreuz]{grid-template-columns:minmax(0,1fr) minmax(0,1.3fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr) minmax(0,1.5fr) minmax(0,1fr)}
.ns-kurbel[data-anordnung=kreuz] .kb0{grid-area:1/2}.ns-kurbel[data-anordnung=kreuz] .kb1{grid-area:2/1}.ns-kurbel[data-anordnung=kreuz] .kb2{grid-area:3/2}.ns-kurbel[data-anordnung=kreuz] .kb3{grid-area:2/3}
.ns-kurbel[data-anordnung=kreuz] .ns-kb-mitte{grid-area:2/2}
.ns-kb{min-width:0;min-height:0;border:3px solid rgba(255,255,255,.75);border-radius:24px;font:inherit;color:#fff;background:var(--ns-blau,#2a6fdb);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;touch-action:none;box-shadow:0 6px 0 rgba(0,0,0,.25);position:relative}
.ns-kb.eins{background:var(--ns-orange,#d9731a)}.ns-kb.stumm{background:#8a94a0;opacity:.7}
.ns-kb-zahl{font-size:clamp(1.4rem,6vh,2.6rem);font-weight:800;line-height:1;min-height:1em}
.ns-kb-fuss{display:flex;align-items:center;gap:8px}.ns-kb-sym{width:clamp(20px,5vh,30px);height:clamp(20px,5vh,30px)}
.ns-kb.an,.ns-kb.blitz{transform:translateY(4px);box-shadow:0 2px 0 rgba(0,0,0,.25);filter:brightness(1.18)}
.ns-kb:focus-visible{outline:3px solid #ffd23f;outline-offset:2px}
.ns-kb-mitte{min-width:0;min-height:0}
.ns-kb-bild{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
@media (max-height:400px){.ns-kb{border-radius:18px;gap:2px}.ns-kb-zahl{font-size:1.5rem}.ns-kurbel{gap:6px}}`;
function stilEinfuegen(){if(document.querySelector('style[data-ns]'))return;const s=document.createElement('style');s.dataset.ns='';s.textContent=STIL;document.head.appendChild(s)}
const KAPPEN={floete:['Leertaste'],triangel:['Leertaste'],kleinetrommel:['Leertaste'],becken:['Leertaste'],drehorgel:['Leertaste'],tamburin:['F','J']};

/* Ausgang mit Begrenzer: alle Töne (eigene Töne, Klick, Begleitung) laufen über einen Verstärker und einen DynamicsCompressorNode, der nur bei Übersteuerung eingreift (Schwelle -3 dB, harte Kante, Verhältnis 20):
   Mehrere Töne zusammen, etwa die eigenen mit einem Lauf und dem Klick, verzerren so nicht, und die Begleitung (um 10 bis 14 dB leiser) wird nicht im Takt der eigenen Töne herunter- und hochgeregelt. */
function ausgang(c){
  if(c.__nsAus)return c.__nsAus;
  const g=c.createGain();let ziel=g;
  try{const k=c.createDynamicsCompressor();k.threshold.value=-3;k.knee.value=0;k.ratio.value=20;k.attack.value=.002;k.release.value=.12;g.connect(k);k.connect(c.destination);ziel=g}catch(e){g.connect(c.destination)}
  c.__nsAus=ziel;return ziel}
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
function klingen(ton,gain,wann,bis){   // bis (wahlfrei): Zeit auf der Uhr des AudioContext, zu der der Ton ausklingt (Töne eines Laufs)
  if(!ton)return null;const c=ktx();if(!c)return null;
  (window.__takt&&window.__takt.toene||[]).push(ton.datei);
  const h={q:null,g:null};
  if(stumm()){h.los=()=>{};return h}
  pufferHolen(ton.datei).then(buf=>{
    if(!buf)return;const q=c.createBufferSource(),g=c.createGain();q.buffer=buf;g.gain.value=gain;q.connect(g);g.connect(ausgang(c));
    q.start(wann||0,Math.max(0,(ton.vorlauf_ms||0)/1000));h.q=q;h.g=g;
    if(bis!==undefined){try{g.gain.setTargetAtTime(0,Math.max(bis,c.currentTime),.02);q.stop(Math.max(bis,c.currentTime)+.14)}catch(err){}}
    if(h.aus)h.los()});
  h.los=()=>{h.aus=true;if(!h.q)return;try{h.g.gain.setTargetAtTime(0,c.currentTime,.02);h.q.stop(c.currentTime+.14)}catch(e){}};
  return h}
/* Melodieinstrument: der Ton der Katalognote (um die Lage des Instruments versetzt), im Umfang des Instruments, sonst der nächste vorhandene; Schlagwerk: der Schlag nach Art der Note */
const tonFuerMidi=(inst,midi)=>tonWaehlen(toeneFuer(inst),midi+12*((INSTRUMENTE[inst]&&INSTRUMENTE[inst].lage)||0));
const tonFuerNote=(inst,n)=>melodisch(inst)?tonFuerMidi(inst,n.tmidi!==undefined?n.tmidi:n.midi):(toeneFuer(inst)[n.ton]||null);
/* Das Tippen im Takt (Einzählen, Metronom, Zählhilfe): ein kurzer, weicher Ton aus dem Browser (rein.js: klickSpielen, keine Audiodatei); die Variante wählt nur die Werkstatt (einst.klickklang).
   stark: die Eins; inst: Instrument (nach seinen Tönen richtet sich die Lautstärke); art: 'vor' (Einzählen), 'metronom' (während der Runde), 'leit' (Leitschlag beim Kurbeln); wann: Zeit der Uhr des Kontexts */
const klickKlang=()=>klickVariante(einst&&einst.klickklang);
function klickTon(stark,inst,art,wann,klangWahl){
  const c=ktx();if(!c)return null;
  const klang=klangWahl?klickVariante(klangWahl):klickKlang(),extra=art==='vor'?VORZAEHL_DB-KLICK_DB:art==='leit'?KURBEL_LEIT_DB-KLICK_DB:0,gain=klickGain(stark,inst,extra,klang);
  const r={t:wann===undefined?c.currentTime:wann,stark:!!stark,gain,klang,art};
  (window.__takt&&window.__takt.klicks||[]).push(r);
  if(stumm())return r;
  try{klickSpielen(c,ausgang(c),stark,gain,wann,klang)}catch(e){}
  return r}
/* Zum Anhören in der Takt-Werkstatt: vier Schläge im Abstand einer halben Sekunde, die Eins zuerst; art 'vor' (Einzählen) oder 'metronom' (Tippen während der Runde), klang die Variante, inst das Instrument (nach ihm richtet sich die Lautstärke) */
function klickProbe(art,inst,klang){const c=ktx();if(!c)return;const t0=c.currentTime+.1;for(let i=0;i<4;i++)klickTon(i===0,inst||'floete',art,t0+i*.5,klang)}

/* Zeitgeber: eine kleine Schnittstelle für die Quelle der Spielzeit. {art, jetzt(), zeitFuer(t) (Zeit auf der Uhr des AudioContext), beginnen(), los(), tick(g), stopp()}.
   'kontext': die Uhr des AudioContext, die Aufnahme (falls es eine gibt) ist ein Puffer, der zu einem festen Zeitpunkt dieser Uhr startet.
   'element': Rückfall mit dem Audio-Element der Aufnahme, die Zeit wird zwischen dessen Sprüngen mit performance.now geschätzt (höchstens 0,1 s).
   Wer später vorab erzeugte langsame Fassungen als Puffer hat, ändert nur zeitgeberArt (rate>=1). */
function aufnahmeHolen(datei){
  const c=ktx();if(!c)return Promise.resolve(null);
  const sl=WEG_STUECK+datei;if(aufnahmen[sl])return aufnahmen[sl];
  const p=fetch(sl).then(r=>r.ok?r.arrayBuffer():null).then(b=>b?new Promise(res=>{try{const q=c.decodeAudioData(b,res,()=>res(null));if(q&&q.catch)q.catch(()=>res(null))}catch(e){res(null)}}):null).catch(()=>null);
  aufnahmen[sl]=p;p.then(b=>{if(!b)delete aufnahmen[sl]});return p}
function zeitgeberKontext(c,T0,puff,von,ende,laut){
  const z={art:'kontext',T0,q:null,
    jetzt:()=>kontextSpiel(c.currentTime,T0),zeitFuer:t=>spielKontext(t,T0),
    beginnen(){if(puff){const q=c.createBufferSource(),g=c.createGain();g.gain.value=laut===undefined?1:laut;q.buffer=puff;q.connect(g);g.connect(ausgang(c));q.start(T0,von);try{q.stop(T0+ende+.5)}catch(e){}z.q=q;window.__takt.lang=(window.__takt.lang||0)+1}},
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
      if(aud&&g>ende&&!aud.paused){aud.pause();z.laeuft=false;z.start=performance.now()-(g+2*vor)*1000}
      /* Endet die Aufnahme vor dem Ende der Runde (Fassungen bis zum letzten Takt der Aufnahme, langsames Tempo), bliebe die Zeit mit ihr stehen: dann läuft sie mit performance.now weiter */
      else if(aud&&z.laeuft&&(aud.ended||aud.paused)){z.laeuft=false;z.start=performance.now()-(g+2*vor)*1000}},   // die Aufnahme ist aus: die Zeit läuft mit performance.now weiter (sonst bleibt sie stehen und die Runde endet nie)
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
    let a;
    if(kat.takte){   // neue Form (Takte der Partitur): ein Teil der Fassung an Taktgrenzen; die Zeiten rechnet rundenNoten aus den Taktzeiten. Was sich als Lauf selbst spielt, braucht keinen Knopf (zaehlt).
      const P0=rundenNoten(e,{instrument:einst.instrument,takte:99,rate,katalog:kat,kreuze}),selbstTon=new Set(P0.noten.filter(n=>n.nur==='lauf').map(n=>n.nr));
      a=ausschnittFuenf(kat.noten,kat.takt,0,5,nr=>!selbstTon.has(nr));
      kat=Object.assign({},kat,{noten:ausschnittNoten(kat.noten,a),takte:[kat.takte[0]+a.takt0,kat.takte[0]+a.takt1]})}
    else{            // alte Form: Zeitmarken je Note, Katalog und Zeitmarken werden gleich zugeschnitten
      const mel=e.melodie||[];a=ausschnittFuenf(kat.noten,kat.takt,mel.length?Math.round(mel[0].zz*2):0);
      kat=Object.assign({},kat,{noten:kat.noten.slice(a.von,a.bis+1)});eRec=Object.assign({},e,{melodie:mel.slice(a.von,a.bis+1)})}
    th=Object.assign({schwer,knoepfe:tonKnoepfe(a.toene)},stufeAnzeige(schwer))}
  const nK=th?th.knoepfe:null;
  /* selbst spielen: Noten nur aus dem Katalog, Zeiten aus Takt, Achtelwerten und dem Grundtempo der Aufnahme; im Kreis immer wieder, ohne Lücke */
  const eK=selbst?eAusKatalog(eRec,kat):null;
  const nenn=(inst,r)=>selbst?rundenNoten(eK,{instrument:inst,takte:probe?2:99,rate:r,katalog:kat,kreuze,knoepfe:nK}):rundenNoten(eRec,{instrument:inst,takte:probe?2:o.takte,rate:r,katalog:kat,kreuze,knoepfe:nK});
  const P0=nenn(einst.instrument,rate),R=selbst?gesamtRunde(P0):P0;
  S={R,erster:P0,stueck:st,eK,kat,kreuze,nenn,th,schwer,kreis,melodie:[],melNr:0,dgFertig:{},dgErg:[],eingaben:[],angesagt:0,schnell:{},ansagen:[],B:laengenBalken(R.noten,{knoepfe:INSTRUMENTE[einst.instrument].knoepfe.length}),balken:!!einst.balken,probe:!!probe,stufe,o,inst:einst.instrument,tempo:einst.tempo,runde:neueRunde(R.noten,Object.assign({},o,{takte:undefined,tonhoehe:!!th})),phase:'laden',worte:[],funken:[],ab:{},glanzKnopf:0,glanz:-9,glanzFarbe:'#f2b705',halten:new Map(),
    tickNr:0,vorNr:0,gedrueckt:0,zg:null,hinweis:'',endeGestellt:false};
  if(selbst&&!melodisch(einst.instrument)){melodieAnhaengen(nenn('floete',rate),0)}
  {const sp0=speicherLesen();S.versatz=Number.isFinite(sp0.versatz)?begrenzen(sp0.versatz):latenzStart(c&&c.outputLatency,c&&c.baseLatency);   // ms, wird von den Tippern abgezogen
   S.mitz=Object.assign({an:!!einst.mitzaehlen&&!einstimmenAn(),fertig:false,tipper:[]},mitzaehlFenster(R))}
  kopfAn(true);knoepfeBauen(th);$('applaus').hidden=probe;
  $('info').dataset.probe=probe?'Proberunde, Taste: '+(th?th.knoepfe.map(k=>k.kappe).join(', '):(KAPPEN[einst.instrument]||['Leertaste']).join(' oder ')):'';$('info').textContent=$('info').dataset.probe;anzeige();
  /* Melodieinstrumente laden nur die Töne, die die Runde braucht (Klavier und Harfe haben je dreißig und mehr), Schlagwerk seine zwei bis vier */
  const eigene=melodisch(einst.instrument)?[...new Set(R.noten.map(n=>tonFuerNote(einst.instrument,n)).filter(Boolean))]:Object.values(toeneFuer(einst.instrument));
  if(c)await Promise.all(eigene.map(t=>pufferHolen(t.datei)).concat([72,76,79,84].map(m=>tonWaehlen(toeneFuer('glockenspiel'),m)).filter(Boolean).map(t=>pufferHolen(t.datei))));
  if(c&&S.melodie.length)await Promise.all(S.melodie.map(m=>tonWaehlen(toeneFuer('klavier'),m.midi)).filter(Boolean).map(t=>pufferHolen(t.datei)));
  const aufn=stufe!=='selbst'&&!stumm();let puff=null;
  const begleitung=begleitGain(st.datei,einst.instrument,stufe==='selbst'?'aus':(einst.begleitung||'leise'),einst.abstand) ;   // Verstärkung der Aufnahme nach ihrem gemessenen Pegel (Tabelle PEGEL) und der gewählten Begleitung
  if(aufn&&c&&rate>=1&&ERZWINGEN!=='element')puff=await aufnahmeHolen(st.datei);
  if(c&&c.state!=='running')await Promise.race([Promise.resolve(c.resume()).catch(()=>{}),new Promise(r=>setTimeout(r,1500))]);
  if(!S)return;
  let art=zeitgeberArt({kontextLaeuft:!!c&&c.state==='running',aufnahme:aufn,rate,puffer:!!puff});
  if(ERZWINGEN==='element')art=aufn?'element':'uhr';
  if(art==='kontext'){S.zg=zeitgeberKontext(c,c.currentTime+.4+2*R.vor,puff,R.von,R.ende,begleitung);S.zg.beginnen()}
  else{
    let aud=null;
    if(aufn){
      const a=new Audio(WEG_STUECK+st.datei);a.preload='auto';a.preservesPitch=a.webkitPreservesPitch=a.mozPreservesPitch=true;a.playbackRate=rate;a.volume=Math.min(1,begleitung);window.__takt.lang=(window.__takt.lang||0)+1;
      await new Promise(res=>{const t=setTimeout(res,3000);a.addEventListener('loadedmetadata',()=>{clearTimeout(t);res()},{once:true});a.load()});
      try{a.currentTime=R.von}catch(err){}
      a.playbackRate=rate;aud=a}
    if(!S)return;
    S.zg=zeitgeberElement(c,aud,R.vor,R.von,rate)}
  S.phase='einzaehlen';
  S.punkteAlt=-1;
  window.__takt.runde=S;cancelAnimationFrame(rahmen);rahmen=requestAnimationFrame(schleife)}

/* Begleitmelodie aus Einzeltönen (Klavier) für Instrumente ohne Melodie: Noten der Flötenstimme eines Durchgangs, um off Sekunden verschoben */
function melodieAnhaengen(P,off){for(const n of P.noten)if(n.nur!=='bindung')S.melodie.push({t:runden(n.t+off),midi:n.midi})}
/* Zahl der Durchgänge, die schon begonnen haben (g in Spielzeit); vor dem Start -1 */
const durchgangBei=(G,g)=>{let k=-1;for(const d of G.durchgaenge)if(g>=d.start)k=d.dg;return k};
function ticksPlanen(g){
  const c=ktx();if(!c||!SPIEL)return;
  const ig=S.inst;
  /* Das Einzählen (vorTicks) gibt es immer; das Metronom (ticks, die Zählzeiten der Runde) nur, wenn das Kind es eingeschaltet hat (einst.metronom) */
  const plan=(l,nr,art)=>{let n=nr;while(n<l.length&&l[n].t<=g+.2){const k=l[n];
    if(k.t>=g-.04)klickTon(k.stark,ig,art,S.zg.zeitFuer(k.t));n++}return n};
  S.vorNr=plan(S.R.vorTicks,S.vorNr,'vor');   // das Einzählen etwas kräftiger als das Metronom, beide unter den eigenen Tönen
  if(einst.metronom)S.tickNr=plan(S.R.ticks,S.tickNr,'metronom');
  const T=toeneFuer('klavier');
  while(S.melNr<S.melodie.length&&S.melodie[S.melNr].t<=g+.2){const m=S.melodie[S.melNr++];if(m.t>=g-.04)klingen(tonWaehlen(T,m.midi),begleitTonGain(S.inst,einst.abstand),S.zg.zeitFuer(m.t))}}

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
    const w=wertungDurchgang(G.noten,S.runde.zustand,last.dg,o);let rate=schnellerWerden(w,Object.assign({},o,{halten:einst.halten}))?stufeSchneller(last.rate):last.rate;
    let P=S.nenn(S.inst,rate);
    if(rate>last.rate&&!schnellerErlaubt(P,S.erster)){rate=last.rate;P=S.nenn(S.inst,rate)}   // sonst verschmilzt fast alles zu Läufen
    durchgangAnhaengen(G,P);S.runde.anhaengen();S.bg=null;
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

function abbrechen(){if(K){kurbelAbbruch();return}if(U){uebungAbbruch();return}if(!S)return;if(S.kreis&&S.dgErg.length&&!S.endeGestellt){S.endeGestellt=true;beenden()}else{stoppen();kopfAn(false);if(opt.beiAbbruch)opt.beiAbbruch('runde')}}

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
  let ton=null,gain=EIGEN_GAIN;   // die eigenen Töne klingen in jeder Spielart gleich laut, die Begleitung liegt leise darunter
  if(S.th)ton=klingen(tonFuerMidi(S.inst,S.th.knoepfe[knopf].midi),gain);   // es klingt immer der Ton des gedrückten Knopfs: Das Kind hört, ob es stimmt
  else if(S.stufe==='selbst'||n){
    let ref=n;
    if(!ref){let bd=Infinity;S.R.noten.forEach((m,i)=>{const d=Math.abs(m.t-g);if(m.knopf===knopf&&d<bd&&!S.runde.zustand[i].fertig){bd=d;ref=m}})}
    if(ref){ton=klingen(tonFuerNote(S.inst,ref),gain)}
    else if(!melodisch(S.inst)){const T=toeneFuer(S.inst);ton=klingen(grundInstrument(S.inst)==='triangel'?T.offen:(knopf?T.schlag:T.schuettler),gain)}}
  if(r.i>=0)freiraeumen(r.i);
  if(n&&n.lauf)laufSpielen(r.i,roh);
  S.gedrueckt++;gesamtGedrueckt++;
  S.glanz=performance.now();S.glanzFarbe=n?(r.falsch?'#9aa7b5':'#f2b705'):'#9aa7b5';S.glanzKnopf=knopf;
  if(r.falsch)S.worte.push({text:tonhoehenWort(r.falsch),t:performance.now(),farbe:'#7a2e1d'});   // gleich beim Drücken: zu hoch oder zu tief
  if(r.ereignis)rueckmeldung(r.ereignis);
  if(r.halten){S.halten.set(id,{ton,i:r.i,seit:performance.now()});S.hinweis='halten …'}
  else if(ton&&melodisch(S.inst)&&!r.halten){const h=ton;setTimeout(()=>h.los(),180)}
  window.__takt.letzterDruck={knopf,g,i:r.i}}
/* Der Druck auf den ersten Ton eines Laufs: die übrigen Töne des Laufs spielen sich von selbst, in ihrem Rhythmus, ab dem Druck (die Tonhöhen der Melodie, auch wenn der Knopf ein anderer war) */
function laufSpielen(i0,roh){
  const R=S.R,n=R.noten[i0],c=ktx();if(!c)return;
  for(let k=i0+1;k<=n.lauf.bis&&k<R.noten.length;k++){
    const f=R.noten[k];if(f.nur!=='lauf'||f.von!==i0)continue;
    const wann=S.zg.zeitFuer(roh+(f.t-n.t)),dauer=Math.max(.08,Math.min(.6*f.d,.35));
    klingen(tonFuerNote(S.inst,f),EIGEN_GAIN*.9,wann,wann+dauer)}}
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
/* Notenschrift: Die Umrisse (Schlüssel, Köpfe, Fähnchen, Vorzeichen, Pausen, Ziffern) kommen aus derselben Quelle wie das Notenbild des Spiels (NOTENSCHRIFT in ansicht/notenbild.js,
   Bravura, SIL Open Font License 1.1) und müssen davor geladen sein. Je Zeichen einmal als Path2D, dann nur noch füllen. Maße der Schrift: 250 Einheiten = ein Linienabstand A. */
const GLYPHE={};
function glyphe(name){let g=GLYPHE[name];if(!g){const q=NOTENSCHRIFT.glyphen[name];g=GLYPHE[name]={p:new Path2D(q.d),w:q.w,a:q.a}}return g}
/* Zeichen mit dem Ursprung (px,py) der Schrift, Größe sk mal Linienabstand; Breite in Pixeln liefert glyphe(name).w*sk*A */
function zeichen(x,name,px,py,sk,farbe){const g=glyphe(name),k=L.A*sk/NOTENSCHRIFT.einheit;x.save();x.translate(px,py);x.scale(k,-k);x.fillStyle=farbe||INK;x.fill(g.p);x.restore()}
const KOPF_NAME={voll:'noteheadBlack',offen:'noteheadHalf',ganz:'noteheadWhole'};
const SCHL_SK=.92,ZEIT_SK=.75;   // Maße der Köpfe, Vorzeichen, Hälse, Balken und Pausen stehen in rein.js (KOPF_SK, VZ_SK, halsLageA, balkenLageA, pauseOrt …), damit die Prüfung der Bahn dieselben Zahlen benutzt
/* Schlüssel, Tonart (Kreuze) und, wenn nicht Schlagzeug, die Taktangabe am Zeilenanfang */
function zeilenKopf(x,A,perk,cy,y,kr,takt){
  if(!perk){zeichen(x,'gClef',8,y(2),SCHL_SK);
    for(let k=0;k<kr;k++){const b=KREUZ_REIHE[k];zeichen(x,'accidentalSharp',8+A*2.75+k*A*1.0,y(KREUZ_STUFE[b]),.9)}}
  else{x.fillStyle=INK;x.fillRect(8+A*.6,cy-A,A*.35,A*2);x.fillRect(8+A*1.3,cy-A,A*.35,A*2)}
  if(!takt)return;
  const tkx=L.links-A*.9,tk=String(takt).split('/');
  tk.forEach((z,i)=>{let w=0;for(const c of z)w+=glyphe('timeSig'+c).w*A*ZEIT_SK;let ox=tkx-w/2;const yy=i?(perk?cy+A*.95:y(2)):(perk?cy-A*.95:y(6));for(const c of z){zeichen(x,'timeSig'+c,ox,yy,ZEIT_SK);ox+=glyphe('timeSig'+c).w*A*ZEIT_SK}})}
const INK='#2b2118';
/* Lage der Bahn: A = Abstand zweier Linien in Pixeln, cy = mittlere Linie, xk = Spiellinie, pps = Pixel je Sekunde. Die Breite richtet sich nach der kürzesten Note der Fassung (bahnLage in rein.js:
   zwei Drücke stehen mindestens einen Kreisdurchmesser plus Rand auseinander, Zeichen überschneiden sich nicht, mindestens ein Takt voraus ist zu sehen; dafür wird bei langen Takten der Maßstab A kleiner).
   Einmal je Bildgröße und Runde gerechnet; im Kreis (die Runde wächst um Durchgänge) bleibt A, nur die Breite wächst mit. */
function lage(w,h){
  const R=S.R,perk=!melodisch(S.inst),namen=!!(S.th&&S.th.namenNoten),zaehlen=zaehlenAn(),platz=einst.platz>0?einst.platz:undefined,key=w+'x'+h+'|'+R.noten.length+'|'+(zaehlen?1:0)+'|'+(platz||0);
  if(S.bahnC&&S.bahnC.key===key)return S.bahnC.L;
  const nK=INSTRUMENTE[S.inst].knoepfe.length,meta={},G=NOTENSCHRIFT.glyphen;
  const o={w,h,G,perk,platz,knoepfe:nK,tamburin:S.inst==='tamburin',namen:namen?n=>{const k=S.th.knoepfe[n.knopf];return k?k.name:null}:null,silben:zaehlen?R.vorSilben.concat(R.silben):null,meta};
  if(S.bahnC&&S.bahnC.w===w&&S.bahnC.h===h)o.A=S.bahnC.L.A;
  const B=bahnLage(R,o),A=B.A,cy=B.cy,kr=perk?0:R.kreuze||0;
  const L={A,cy,perk,w,zaehlen,xk:B.xk,clip:B.clip,pps:B.pps,ppsA:B.ppsA,links:B.links,kopfB:A*1.6,h,y:s=>cy+2*A-s*A/2,kr,yn:cy+meta.yn*A,ynName:cy+meta.ynStd*A,bogen:meta.bogen,cyA:cy/A,hA:h/A,
    taktAb:perk?null:taktAbstaende(R,G),pausen:perk?[]:R.pausen.map((_,k)=>pauseOrt(R,G,k,B.ppsA)),bahn:B};
  S.bahnC={key,w,h,L};return L}
/* eine Note zeichnen: form aus notenForm(), dir 'auf'|'ab', o {scale,fill,alpha,stufe,vz,stiel(Länge)}. Köpfe und Fähnchen der Schrift sind um KOPF_SK größer als im Notenbild (am Telefon gut zu sehen),
   Mitte und Breite des Kopfs bleiben die der früheren Ellipse (der Zielkreis passt weiter); Hälse und Fähnchen sitzen an den Ankerpunkten der Schrift. */
function halsLage(px,py,dir,form,sc){const h=halsLageA(NOTENSCHRIFT.glyphen,form,sc,dir);return{sx:px+h.dx*L.A,sy:py+h.dy*L.A}}
/* Lage eines Balkens: gemeinsame Halsrichtung nach dem fernsten Kopf, Neigung nach dem Verlauf der Köpfe (höchstens 0,25), Hälse mindestens 3,5 A (und 0,75 A je weiterem Balken) bis zur Außenkante,
   Dicke 0,5 A (wie im Notenbild); gerechnet in rein.js (balkenLageA). pts: [{px,py,sx,sy}], nb: Zahl der Balken (1 Achtel, 2 Sechzehntel, 3 Zweiunddreißigstel) */
function balkenLage(pts,stufen,y4,nb){return balkenLageA(L.A,pts,stufen,y4,nb)}
/* Balken zeichnen: der erste über alle Hälse, weitere Ebenen (Sechzehntel, Zweiunddreißigstel) über die Läufe der Köpfe mit mindestens so vielen Fähnchen, eine einzelne kürzere Note bekommt einen kurzen Teilbalken
   zur Gruppe hin (wie im Notenbild). fahnen: Zahl der Fähnchen je Kopf der Gruppe, sx: x der Hälse */
function balkenZeichnenNote(x,B,alpha,sx,fahnen){
  const A=L.A,lw=A*.17,ebene=A*.75;
  const poly=(xa,xb,lv)=>{const o0=B.dirB*lv*ebene,ya=B.aussen(xa)+o0,yb=B.aussen(xb)+o0;x.beginPath();x.moveTo(xa,ya);x.lineTo(xb,yb);x.lineTo(xb,yb+B.dirB*B.dicke);x.lineTo(xa,ya+B.dirB*B.dicke);x.closePath();x.fill()};
  x.save();x.globalAlpha=alpha;x.fillStyle=INK;
  poly(B.xf-lw/2,B.xl+lw/2,0);
  const nb=Math.max(1,...fahnen);
  for(let lv=1;lv<nb;lv++){
    let k=0;
    while(k<fahnen.length){
      if(fahnen[k]<=lv){k++;continue}
      let j=k;while(j+1<fahnen.length&&fahnen[j+1]>lv)j++;
      if(j>k)poly(sx[k]-lw/2,sx[j]+lw/2,lv);
      else if(k===0)poly(sx[k]-lw/2,sx[k]+Math.min(A*.9,(sx[1]-sx[0])*.6),lv);
      else poly(sx[k]-Math.min(A*.9,(sx[k]-sx[k-1])*.6),sx[k]+lw/2,lv);
      k=j+1}}
  x.restore()}
/* Bogen (Haltebogen und Bogen über einem Lauf): ein flacher Bogen zwischen zwei Punkten, in der Mitte am dicksten; dir +1 unter den Köpfen, -1 darüber */
function bogenZeichnen(x,xa,xb,ya,yb,dir,alpha){
  const A=L.A,xm=(xa+xb)/2,ym=(ya+yb)/2,h=dir*Math.min(A*1.1,Math.max(A*.5,(xb-xa)*.1)),dk=dir*A*.22;
  x.save();x.globalAlpha=alpha;x.fillStyle=INK;x.beginPath();x.moveTo(xa,ya);x.quadraticCurveTo(xm,ym+h*1.6,xb,yb);x.quadraticCurveTo(xm,ym+h*1.6-dk*2,xa,ya);x.closePath();x.fill();x.restore()}
/* Die 3 der Triole: in der Mitte der Gruppe, an der Außenseite des Balkens (hat die Gruppe einen) oder mit einer kurzen Klammer an den Hälsen */
function triole3(x,xm,y,alpha){   // y: Grundlinie
  const A=L.A,sk=1.2,g=glyphe('tuplet3');
  x.save();x.globalAlpha=alpha;zeichen(x,'tuplet3',xm-g.w*A*sk/2,y,sk,INK);x.restore()}
function note(x,px,py,form,dir,o){
  const A=L.A,sc=o.scale||1,rx=A*.82*sc,lw=A*.17,sk=(form.kopf==='ganz'?GANZ_SK:KOPF_SK)*sc;
  x.save();x.globalAlpha=o.alpha===undefined?1:o.alpha;
  if(o.stufe!==undefined){x.strokeStyle=INK;x.lineWidth=A*.12;const lx=(glyphe(KOPF_NAME[form.kopf]).w*sk/2+HILFS_UEBER)*A;   // Hilfslinien: Kopf plus 0,4 A auf jeder Seite (Maß der Schrift), dicht stehende fließen zusammen
    for(let s=-2;s>=o.stufe;s-=2){x.beginPath();x.moveTo(px-lx,L.y(s));x.lineTo(px+lx,L.y(s));x.stroke()}
    for(let s=10;s<=o.stufe;s+=2){x.beginPath();x.moveTo(px-lx,L.y(s));x.lineTo(px+lx,L.y(s));x.stroke()}}
  if(o.vz){const nm=vzName(o.vz),g=glyphe(nm);zeichen(x,nm,px-rx-A*.55-g.w*A*VZ_SK,py,VZ_SK)}
  const kopfName=KOPF_NAME[form.kopf],gk=glyphe(kopfName),hw=gk.w*sk*A/2,len=o.stiel||A*3.5;
  /* Hals: am Ankerpunkt der Schrift (rechts oben bei Hals nach oben, links unten sonst); o.stielY: Ende des Halses am Balken (dann kein Fähnchen) */
  const{sx,sy}=halsLage(px,py,dir,form,sc),ye=o.stielY!==undefined?o.stielY:dir==='auf'?py-len:py+len;
  if(form.stiel){x.beginPath();x.moveTo(sx,sy);x.lineTo(sx,ye);x.lineWidth=lw;x.strokeStyle=INK;x.stroke()}
  if(form.fahne&&o.stielY===undefined){const name=['','flag8th','flag16th','flag32nd'][form.fahne]+(dir==='auf'?'Up':'Down'),fa=glyphe(name).a[dir==='auf'?'stemUpNW':'stemDownSW'];zeichen(x,name,sx-lw/2,ye+fa[1]*sk*A,sk)}
  /* Kopf: bei hohlen Köpfen füllt fillHell das Loch (der Ring der Schrift liegt darüber), bei Treffern leuchtet der volle Kopf mit dunklem Rand */
  if(form.kopf!=='voll'){x.save();x.translate(px,py);x.rotate(-.4);x.beginPath();x.ellipse(0,0,A*sk*.42,A*sk*.27,0,0,6.2832);x.fillStyle=o.fillHell||'#fff';x.fill();x.restore()}
  zeichen(x,kopfName,px-hw,py,sk,form.kopf==='voll'?(o.fill||INK):INK);
  if(form.kopf==='voll'&&o.fill&&o.fill!==INK){x.save();x.translate(px-hw,py);const k=A*sk/NOTENSCHRIFT.einheit;x.scale(k,-k);x.lineWidth=A*.09/k;x.strokeStyle=INK;x.stroke(gk.p);x.restore()}
  if(form.punkt)zeichen(x,'augmentationDot',px+rx+A*.45,py-(o.aufLinie?A*.28:0),1);
  x.restore()}
/* Name der Note (Tonhöhen-Stufe 2) in der Farbe ihres Knopfs mit hellem Rand, immer unmittelbar an seiner Note: Hals nach unten: über dem Kopf (außerhalb des Zielkreises, Radius 1,55 A mit Rand);
   Hals nach oben (tiefe Noten): unter dem Kopf, wo noch Platz in der Zeile ist, sonst über dem Ende des Halses. Linien, Kopf, Hals und Zählzeiten bleiben frei. len: Länge des Halses */
function noteName(x,px,py,dir,k,alpha,yn,len){
  const A=L.A,hm=x.canvas.height/(window.devicePixelRatio||1),sx=px+A*.82*.92;
  let nx=px,y;
  if(dir==='ab')y=Math.max(yn+A*1.6,py-A*2.8);
  else if(py+A*2.7<=hm-A*.7)y=py+A*2.7;
  else{nx=sx;y=Math.max(yn+A*1.6,py-len-A*1.45)}
  x.save();x.globalAlpha=alpha;x.font=`800 ${Math.round(A*1.35)}px system-ui,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';
  x.lineWidth=A*.5;x.strokeStyle='rgba(255,255,255,.95)';x.strokeText(k.name,nx,y);x.fillStyle=k.schrift==='#fff'?k.farbe:'#8a6a00';x.fillText(k.name,nx,y);x.restore()}
/* Pause nach ihrem Wert in Achteln (wie pauseName im Notenbild): Ganze (8) hängt an der vierten Linie, die übrigen stehen auf der Mitte; punktierte Werte tragen einen Punkt, Triolenwerte das Zeichen des nächsten einfachen Werts */
/* Pause nach ihrem Wert in Achteln (pauseZeichen in rein.js, wie pauseName im Notenbild); Ort und Zeichen nach pauseOrt (Mitte ihrer Zeit, nie über einen Taktstrich oder ein Vorzeichen hinaus) */
function pause(x,px,q){
  const A=L.A,cy=L.cy,f=pauseZeichen(q.achtel),name=f[1],g=glyphe(name),py=cy+q.py*A;
  x.save();x.globalAlpha=.85;zeichen(x,name,px-g.w*A/2,py,1,INK);
  if(f[2])zeichen(x,'augmentationDot',px+g.w*A/2+A*.25,py-A*.3,1,INK);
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
  /* Balkengruppen (nur Instrumente mit Tonhöhen-Stufen): solange alle Noten einer Gruppe ruhig laufen, verbindet ein Balken ihre Hälse (zwei oder drei für Sechzehntel und Zweiunddreißigstel); sobald eine im Kreis steht oder abgeht, tragen die übrigen Fähnchen */
  const BG=new Map(),bgNote=new Map();
  if(!perk){
    if(!S.bg)S.bg=balkenGruppen(R);
    S.bg.liste.forEach((g,gi)=>{
      if(!g.every(i=>!stehtI(i)&&abI(i)<0))return;
      const fahnen=g.map(i=>notenForm(alle[i].achtel).fahne),nb=Math.max(...fahnen);
      const pts=g.map(i=>{const n=alle[i],bx=px(n.t),py=y(n.stufe),dirI=n.stufe>=4?'ab':'auf',f=notenForm(n.achtel),h=halsLage(bx,py,dirI,f,1);return{px:bx,py,sx:h.sx,sy:h.sy,stufe:n.stufe}});
      const B=balkenLage(pts,pts.map(q=>q.stufe),y(4),nb);
      pts.forEach((q,k)=>{const h=halsLage(q.px,q.py,B.dir,notenForm(1),1);q.sx=h.sx;q.sy=h.sy});
      const B2=balkenLage(pts,pts.map(q=>q.stufe),y(4),nb);
      g.forEach((i,k)=>bgNote.set(i,{dir:B2.dir,stielY:B2.aussen(pts[k].sx)}));BG.set(gi,{B:B2,g,fahnen,sx:pts.map(q=>q.sx)})});
  }
  /* wem gehört ein Kopf? Der Kopf, der gedrückt wird (ein Lauf-Ton und der zweite Kopf eines Haltebogens richten sich nach ihm) */
  const eigner=i=>{let k=i;while(alle[k].nur&&alle[k].von!==undefined)k=alle[k].von;return k};
  const gk=g-S.versatz/1000;   // Zeit der Wertung (ohne den Versatz des Geräts)
  const okI=new Set();alle.forEach((n,i)=>{if(stehtI(i)&&!n.kurz&&haltenPunkte(n,z[i].druck,gk)>=99.9)okI.add(i)});
  staffLinien(x,w,h,perk);
  // Schlüssel, Vorzeichen, Taktangabe
  zeilenKopf(x,A,perk,cy,y,L.kr,R.takt||'4/4');
  x.fillStyle=INK;x.textAlign='center';x.textBaseline='middle';
  // alles, was läuft, hinter dem Schlüssel abschneiden
  x.save();x.beginPath();x.rect(clip,0,w-clip,h);x.clip();
  const oben=perk?cy-A*2:y(8),unten=perk?cy+A*2:y(0);
  x.strokeStyle='rgba(43,33,24,.5)';x.lineWidth=A*.1;
  R.taktlinien.forEach((t,k)=>{const bx=px(t)-A*(L.taktAb?L.taktAb[k]:TAKT_VOR);if(bx<clip-5||bx>w+5)return;x.beginPath();x.moveTo(bx,oben);x.lineTo(bx,unten);x.stroke()})
  // Zählzeiten über dem Takt
  const yn=L.ynName,ynZ=L.yn;let aktuell=null;   // yn: Höhe der Zählzeiten und der Namen, wenn nichts höher steht (mit Namen über den Noten rücken sie höher); ynZ: wo die Zeile wirklich steht (über allem, was in der Bahn steht)
  const zeile=zaehlenAn()?R.vorSilben.concat(R.silben):ticksAlle.map(k=>({t:k.t,text:String(k.zahl),gross:true,zahl:k.zahl}));   // die Hauptzählzeiten groß, mit Unterteilung dazwischen die Silben klein
  for(const k of zeile)if(k.t<=g+.001)aktuell=k;
  for(const k of zeile){const bx=px(k.t);if(bx<clip-10||bx>w+10)continue;const jetzt=k===aktuell,gr=k.gross;
    x.fillStyle=jetzt?'#d9731a':gr?'rgba(43,33,24,.62)':'rgba(43,33,24,.55)';
    x.font=`${jetzt||(gr&&k.zahl===1)?'800':'600'} ${T.zeileSchrift(k,jetzt,A)}px system-ui,sans-serif`;
    if(!(g<0&&jetzt&&gr))x.fillText(k.text,bx,ynZ)}
  R.pausen.forEach((p,k)=>{if(perk)return;const q=L.pausen[k],bx=px(q.ta)+q.ox*A;if(bx>clip-20&&bx<w+20)pause(x,bx,{achtel:p.achtel,py:q.py})});   // die Pause steht in der Mitte ihrer Zeit (nie über einen Taktstrich oder ein Vorzeichen hinaus)
  if(S.balken)balkenZeichnen(x,gk,px,{stehtI,abI,noteY,rr,okI});
  // Noten
  const xKopf=i=>stehtI(i)||abI(i)>=0?xk:px(alle[i].t);
  for(let i=0;i<alle.length;i++){
    const n=alle[i],s=z[i],bx=px(n.t),ow=eigner(i),so=z[ow];
    const breit=n.kurz||n.nur?0:n.d*pps,st=stehtI(i),ab=abI(i);if(ab>=1)continue;
    if(!st&&ab<0&&(bx+breit<clip-30||bx>w+30))continue;
    const fertig=n.nur?so.druck!=null&&bx<=xk+A:s.fertig&&s.druck!=null,verp=so.fertig&&so.druck==null;
    /* Steht eine Note im Kreis, blenden andere Noten, die ihr zu nah kommen (die nächste, solange die gehaltene noch klingt), mit der Entfernung aus: nie zwei Köpfe, Hälse und Namen übereinander */
    const dx=Math.abs(bx-xk),eigen=st||ab>=0||!stehend||!!n.nur,frei=eigen?1:Math.max(0,Math.min(1,(dx-A*.9)/(A*1.1))),nameFrei=eigen?1:Math.max(0,Math.min(1,(dx-A*2.6)/(A*1.4))),alpha=(verp?.3:1)*frei;
    let py,dir,form,opt={alpha,fill:fertig?'#ffb703':s.druck!=null?'#ffd23f':INK,fillHell:fertig?'#ffe9a0':'#fff'};
    if(n.nur&&fertig)opt.fill='#ffd23f';
    if(!perk){py=y(n.stufe);dir=n.stufe>=4?'ab':'auf';form=notenForm(n.achtel);opt.stufe=n.stufe;opt.vz=n.vz;opt.aufLinie=n.stufe%2===0;
      opt.stiel=Math.max(A*3.5,dir==='auf'?py-cy:cy-py)+(form.fahne>1?A*.5*(form.fahne-1):0);
      const bn=bgNote.get(i);if(bn){dir=bn.dir;opt.stielY=bn.stielY;opt.stiel=Math.abs(bn.stielY-py)}}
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
    else{note(x,nx,py,form,dir,opt);if(S.th&&S.th.namenNoten&&!perk&&!n.nur&&nameFrei>0)noteName(x,nx,py,dir,S.th.knoepfe[n.knopf],alpha*nameFrei,yn,opt.stiel)}}
  for(const{B,g,fahnen,sx}of BG.values()){const al=Math.min(...g.map(i=>{const o=eigner(i);return z[o].fertig&&z[o].druck==null?.3:1}));balkenZeichnenNote(x,B,al,sx,fahnen)}
  if(!perk){
    /* Haltebögen: vom Kopf zum zweiten Kopf desselben Tons, auf der Seite der Köpfe (gegenüber dem Hals) */
    for(let i=0;i<alle.length;i++){
      const n=alle[i];if(n.nur!=='bindung')continue;
      const a=n.vorKopf,na=alle[a],xa=xKopf(a),xb=xKopf(i);if(abI(a)>=1||abI(i)>=1||xb<clip-A||xa>w+A)continue;
      const d=(bgNote.get(i)?bgNote.get(i).dir:n.stufe>=4?'ab':'auf')==='auf'?1:-1,yy=y(n.stufe)+d*A*.85,o=eigner(i),al=z[o].fertig&&z[o].druck==null?.3:1;
      bogenZeichnen(x,xa+A*.55,xb-A*.35,yy,yy,d,al*.9)}
    /* Läufe: ein Bogen über die ganze Gruppe zeigt, dass ein Druck genügt (die übrigen Töne spielen sich selbst) */
    for(const i of R.laeufe||[]){
      const n=alle[i];if(!n||!n.lauf||abI(i)>=1)continue;
      const bis=n.lauf.bis,xa=xKopf(i),xb=xKopf(bis);if(xb<clip-A||xa>w+A)continue;
      const q=L.bogen&&L.bogen.get(i);if(!q)continue;
      const al=z[i].fertig&&z[i].druck==null?.3:1;
      bogenZeichnen(x,xa-A*.3,xb+A*.3,cy+q.y*A,cy+q.y*A,q.d,al*.95)}
    /* Triolen: die 3 an der Außenseite des Balkens, ohne Balken oben über den Köpfen */
    for(const t of(S.bg&&S.bg.tri)||[]){
      if(t.i.some(i=>stehtI(i)||abI(i)>=0))continue;
      const xs=t.i.map(i=>px(alle[i].t));if(xs[2]<clip||xs[0]>w)continue;
      const xm=(xs[0]+xs[2])/2,al=z[eigner(t.i[0])].fertig&&z[eigner(t.i[0])].druck==null?.3:1;
      if(t.gruppe!==null&&BG.has(t.gruppe)){const G=BG.get(t.gruppe),k0=G.g.indexOf(t.i[0]),k2=G.g.indexOf(t.i[2]),xb=(G.sx[k0]+G.sx[k2])/2,Y=i=>(y(alle[i].stufe)-cy)/A;
        const kopfY=G.B.dir==='auf'?Math.max(...t.i.map(Y))+.65:Math.min(...t.i.map(Y))-.65;
        triole3(x,xb,cy+A*trioleGrundlinie(G.B.dir,(G.B.aussen(xb)-cy)/A,kopfY,L.cyA,L.hA),al)}
      else{const oben3=Math.min(...t.i.map(i=>y(alle[i].stufe)))-A*(4.6),yb=Math.max(oben3,A*1.3);
        x.save();x.globalAlpha=al;x.strokeStyle=INK;x.lineWidth=A*.12;x.beginPath();x.moveTo(xs[0],yb+A*.5);x.lineTo(xs[0],yb);x.lineTo(xm-A*.9,yb);x.moveTo(xm+A*.9,yb);x.lineTo(xs[2],yb);x.lineTo(xs[2],yb+A*.5);x.stroke();x.restore();
        triole3(x,xm,Math.min(yb+A*.75,L.h-A*.25),al)}}}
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
const TAKT_VOR=T.TAKT_VOR;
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
    x.lineWidth=A*.1;S.R.taktlinien.forEach((t,k)=>{const bx=px(t)-A*(L.taktAb?L.taktAb[k]:TAKT_VOR);if(bx<x0||bx>x1)return;x.beginPath();x.moveTo(bx,perk?cy-A*2:L.y(8));x.lineTo(bx,perk?cy+A*2:L.y(0));x.stroke()});
    x.restore();x.restore()}}
function staffLinien(x,w,h,perk){
  const A=L.A,cy=L.cy;x.strokeStyle=INK;x.lineWidth=A*.1;x.globalAlpha=.75;
  const l=perk?[cy]:[0,2,4,6,8].map(s=>L.y(s));
  for(const yy of l){x.beginPath();x.moveTo(6,yy);x.lineTo(w-4,yy);x.stroke()}x.globalAlpha=1}
function hinweisFuer(g){
  let n=null;for(const m of S.R.noten){if(!m.nur&&m.t+Math.max(m.d,.1)>=g-.2){n=m;break}}
  if(!n||g<n.t-.9)return'';
  if(g<n.t-.25)return'gleich …';
  if(g<=n.t+.25)return!n.kurz?'jetzt drücken …':'jetzt drücken und loslassen';
  if(g<n.t+n.d-.1)return'halten …';
  return'loslassen'}

/* ---------- Tastatur ---------- */
function taste(ev,an){
  if(ev.code==='Escape'){if(opt.escape!==false&&an&&(S||U||K)){ev.preventDefault();abbrechen()}return}
  if(K){kurbelTaste(ev,an);return}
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
const sichtbar=()=>{if(document.hidden&&K){kurbelAbbruch();return}if(document.hidden&&U){uebungAbbruch();return}if(document.hidden&&S){stoppen();kopfAn(false);if(opt.beiAbbruch)opt.beiAbbruch('runde')}};
const groesser=()=>{if(!S&&!U&&!K&&!tot)zeichne(0)};

/* ---------- Einstimmen und Kennenlernen (Schalter opt.einstimmen; im Spiel aus, nur die Werkstatt schaltet ihn ein) ----------
   Ablauf (rein: ablaufSchritt in rein.js): Angebot (erstes Mal je Instrument und Stufe) -> Kennenlernen (ohne Tempo und Punkte) -> Einstimmen (ruhiger Schlag, die Verzögerung des Geräts wird eingemessen) -> Bereit („Los“, daneben „Erst üben“) -> Runde.
   Optionen dazu: einstimmen (true oder Funktion), verzoegerung() künstliche Verzögerung in ms (zum Messen), frageSekunden() Dauer bis zur Frage im Kennenlernen (Standard 60), drueckeMin() Mindestzahl der Plätze im Einstimmen (0: jeder Knopf einmal). */
let U=null; // laufende Übung
/* Zählen anzeigen (Unterteilung der Zählzeiten in der Zeile über den Noten: „1 te und te 2 …“): was das Kind gewählt hat (einst.zaehlen), sonst in der Profi-Fassung an, in der einfachen aus (wie bisher nur die Hauptzählzeiten) */
function zaehlenAn(){return typeof einst.zaehlen==='boolean'?einst.zaehlen:einst.fassung==='profi'}
function einstimmenAn(){return typeof opt.einstimmen==='function'?!!opt.einstimmen():!!opt.einstimmen}
const uhr=()=>{const c=ktx();return c?c.currentTime:performance.now()/1000};
const kuenstlich=()=>{const v=opt.verzoegerung?+opt.verzoegerung():0;return Number.isFinite(v)?v:0};
const sagen=t=>{const e=$('sr');if(e){e.textContent='';setTimeout(()=>{e.textContent=t},30)}};
const SCHON=inst=>({id:'schon',text:schlagwerk(inst)?'Schon eingespielt':'Schon eingestimmt'});
function aktionen(liste,fokus){
  const key=liste.map(a=>a.id).join('|'),box=$('aktionen');if(U&&U.aktKey===key)return;if(U)U.aktKey=key;
  box.replaceChildren();
  for(const a of liste){const b=knoten('button',{type:'button',class:'ns-aktion'+(a.haupt?' haupt':''),'data-aktion':a.id},a.text);if(a.an!==undefined)b.setAttribute('aria-pressed',String(a.an));b.addEventListener('click',()=>aktion(a.id));box.append(b)}
  if(fokus&&liste.length&&U&&U.th)(box.querySelector('.haupt')||box.firstChild).focus()}   // ohne Tonknöpfe spielt die Leertaste: kein Knopf mit Fokus, sonst löste sie ihn aus
const pipText=t=>{if(!U)return;const el=$('info');if(el.textContent!==t)el.textContent=t;U.text=t};
function uebungKnoepfe(e0){
  const inst=e0.instrument,I=INSTRUMENTE[inst],st=e0.stueck,e=ZEITEN&&ZEITEN[st.datei],kreuze=st.kreuze||0;
  const schwer=hatTonhoehen(inst)?stufeWahl(e0.schwer):1;let th=null;
  if(schwer>1&&e){const kat=st.katalog,mel=e.melodie||[],a=ausschnittFuenf(kat.noten,kat.takt,kat.takte||!mel.length?0:Math.round(mel[0].zz*2));th=Object.assign({schwer,knoepfe:tonKnoepfe(a.toene)},stufeAnzeige(schwer))}
  let liste;
  if(th)liste=th.knoepfe.map((k,i)=>({knopf:i,name:k.name,farbe:k.farbe,schrift:k.schrift,midi:k.midi,ton:k.ton,stufe:tonStufe(k.ton).stufe,vz:vorzeichenFuer(k.ton,kreuze)}));
  else if(melodisch(inst)){const ton=(st.katalog.noten.find(n=>n[0]!=='r')||st.katalog.noten[0])[0];liste=[{knopf:0,name:I.knoepfe[0],farbe:'#2a6fdb',schrift:'#fff',midi:tonMidi(ton),ton,stufe:tonStufe(ton).stufe,vz:vorzeichenFuer(ton,kreuze)}]}
  else liste=I.knoepfe.map((n,i)=>({knopf:i,name:n,farbe:BALKEN_FARBEN[i]||BALKEN_FARBEN[0],schrift:'#fff'}));
  return{inst,schwer,th,liste,perk:!melodisch(inst),kreuze,hold:melodisch(inst)&&!th}}
function uebungStart(e0,probe){
  if(S||U)return;
  einst=e0;
  const k=uebungKnoepfe(e0),inst=k.inst;
  U=Object.assign(k,{e0,probe:!!probe,art:'angebot',z:ablaufStart(kennenAngeboten(speicherLesen(),inst,k.schwer)),hell:{},halten:new Map(),gedrueckt:0,text:'',aktKey:null,kennen:null,notenOrt:[]});
  wurz.classList.add('uebung');kopfAn(true);knoepfeBauen(U.th);
  const eigene=U.perk?Object.values(toeneFuer(inst)):U.liste.map(n=>tonFuerMidi(inst,n.midi)).filter(Boolean);
  U.geladen=ktx()?Promise.all(eigene.map(t=>pufferHolen(t.datei)).concat([tonWaehlen(toeneFuer('floete'),69)].filter(Boolean).map(t=>pufferHolen(t.datei)))):Promise.resolve();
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
    U.art='bereit';
    /* Beim ersten Mal die Frage nach dem Tippen im Takt (zwei Knöpfe, „nur einzählen“ ist vorgewählt); sie wird nur einmal gestellt (Schlüssel metronomGefragt), die Antwort setzt die Einstellung metronom */
    const sp=speicherLesen();U.frageMetro=!sp.metronomGefragt;if(U.frageMetro){sp.metronomGefragt=true;speicherSchreiben(sp)}
    pipText(U.frageMetro?PIP.bereit+' '+METRONOM_FRAGE:PIP.bereit);sagen(U.text);
    for(const b of $('knoepfe').children)b.classList.remove('blinkt');
    bereitAktionen()}
  else if(p==='spiel'){const e0=U.e0,probe=U.probe;uebungEnde();rundeStarten(e0,probe)}}
function bereitAktionen(){
  const an=!!U.e0.metronom;U.aktKey=null;
  aktionen([...(U.frageMetro?[{id:'metro-nein',text:METRONOM_NEIN,an:!an},{id:'metro-ja',text:METRONOM_JA,an}]:[]),{id:'los',text:'Los',haupt:true},{id:'ueben',text:'Erst üben'}],true)}
function aktion(id){
  if(!U)return;
  if(id==='metro-nein'||id==='metro-ja'){   // die Antwort setzt die Einstellung (gemerkt, später änderbar), die Seite erfährt es über beiMetronom
    const an=id==='metro-ja',sp=speicherLesen();sp.metronom=an;speicherSchreiben(sp);U.e0.metronom=an;if(einst)einst.metronom=an;
    if(opt.beiMetronom)opt.beiMetronom(an);
    bereitAktionen();const b=$('aktionen').querySelector(`[data-aktion="${id}"]`);if(b)b.focus();return}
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
    while(U.klickNr<=Math.floor((tr+.3)/P)&&U.klickNr<z.b0+4){const b=U.klickNr++;klickTon(true,U.inst,'vor',U.T0+b*P+kuenstlich()/1000)}
    U.z2=einstimmenZeit(z,tr).z;
    if(U.z2.verpasst>=2&&!U.fertigT)aktionen([SCHON(U.inst)])}   // wer zweimal nichts gedrückt hat, kann weitergehen: kein Kind hängt am Einstimmen (Regel 15)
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
  zeilenKopf(x,A,perk,cy,y,L.kr,null);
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

/* ---------- Kurbeln im Takt (Drehorgel; Schalter opt.kurbel, im Spiel aus, nur die Werkstatt schaltet ihn ein) ----------
   Entscheidung vom 18.12.2026 (docs/entscheidungen.md). Eigener Ablauf neben der Runde und der Übung: Angebot -> Kennenlernen („einmal rundherum“) -> Einkurbeln (Verzögerung einmessen) -> Bereit -> Lauf.
   Aufrufer: starten({instrument:'drehorgel', kurbel:{art,richtung,anordnung,hilfe,stufe,leiern,toleranz,trepak,bild (wahlfrei: true = keine eigene Scheibe, der Hintergrund .ns-kurbel.mitbild zeigt die Orgelwand)}, stueck:{datei,katalog,kreuze}, tempo, o:{takte}}). Reine Regeln: rein.js, Abschnitt „Kurbeln im Takt“.
   Art 'folgt': Eine Aufnahme (ein Puffer, eine Quelle) läuft mit der Abspielrate aus den Abständen der Drücke (kurbelRate); die Tonhöhe geht mit, es gibt keine Korrektur (wie bei einer Drehorgel oder Schallplatte).
   Die Stelle der Musik wird mitgerechnet (kurbelFortschritt) und sanft an die Stelle der Kurbel gebunden (kurbelPhasenFehler); bei mehr als 0,9 Schlägen Abweichung springt die Musik mit kurzem Überblenden.
   Art 'fest': die Aufnahme läuft im festen Tempo ab einem Zeitpunkt der Uhr des AudioContext, die Drücke werden gegen die Schläge gewertet (festDruck, festZeit). */
let K=null;
const kurbelAn=()=>typeof opt.kurbel==='function'?!!opt.kurbel():!!opt.kurbel;
const TAU=.04;   // Zeitkonstante der Abspielrate (Sekunden)
const KB_KAPPEN=['↑','←','↓','→'];
const svgNs='http://www.w3.org/2000/svg';
function kbSymbol(pos){   // kleines Bild der Kurbelstellung: Scheibe mit Knauf an der Stelle des Knopfs
  const w=kurbelWinkel(pos)*Math.PI/180,s=document.createElementNS(svgNs,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('class','ns-kb-sym');s.setAttribute('aria-hidden','true');
  const c=document.createElementNS(svgNs,'circle');c.setAttribute('cx','12');c.setAttribute('cy','12');c.setAttribute('r','10');c.setAttribute('fill','none');c.setAttribute('stroke','currentColor');c.setAttribute('stroke-width','2');c.setAttribute('opacity','.7');
  const k=document.createElementNS(svgNs,'circle');k.setAttribute('cx',String(12+7*Math.cos(w)));k.setAttribute('cy',String(12+7*Math.sin(w)));k.setAttribute('r','3.4');k.setAttribute('fill','currentColor');
  s.append(c,k);return s}
const kPip=t=>{if(!K)return;const el=$('info');if(el.textContent!==t)el.textContent=t;K.text=t};
function kAktionen(liste,fokus){
  const key=liste.map(a=>a.id).join('|'),box=$('aktionen');if(K.aktKey===key)return;K.aktKey=key;
  box.replaceChildren();
  for(const a of liste){const b=knoten('button',{type:'button',class:'ns-aktion'+(a.haupt?' haupt':''),'data-aktion':a.id},a.text);b.addEventListener('click',()=>kAktion(a.id));box.append(b)}
  if(fokus&&liste.length)box.firstChild.focus()}
const kKlick=(zahl,art,wann)=>klickTon(zahl===1,'drehorgel',art,wann);   // das Tippen im Takt: die Eins kräftiger und etwas höher; art 'vor' (Einzählen, Zeigen) oder 'leit' (Leitschlag neben der Musik)
function kBauen(){
  const c=K.c,kb=knoten('div',{class:'ns-kurbel','data-ns':'kurbel','data-anordnung':c.anordnung,role:'group','aria-label':'Kurbel der Drehorgel: vier Knöpfe'});
  K.knoepfe=[0,1,2,3].map(pos=>{
    const b=knoten('button',{type:'button',class:'ns-kb kb'+pos,'data-pos':String(pos)},knoten('span',{class:'ns-kb-zahl'}),knoten('span',{class:'ns-kb-fuss'},knoten('span',{class:'ns-kappe',text:KB_KAPPEN[pos]})));
    b.querySelector('.ns-kb-fuss').prepend(kbSymbol(pos));
    b.addEventListener('pointerdown',ev=>{ev.preventDefault();try{b.setPointerCapture(ev.pointerId)}catch(e){}b.classList.add('an');kDruck(pos,'p'+ev.pointerId)});
    const hoch=()=>b.classList.remove('an');b.addEventListener('pointerup',hoch);b.addEventListener('pointercancel',hoch);
    b.addEventListener('keydown',ev=>{if(ev.code==='Enter')ev.preventDefault()});
    return b});
  K.mitte=knoten('div',{class:'ns-kb-mitte'});K.cv=knoten('canvas',{class:'ns-kb-bild','aria-hidden':'true'});
  kb.append(...K.knoepfe,K.mitte,K.cv);K.kb=kb;wurz.insertBefore(kb,wurz.querySelector('.ns-sr'));
  const L=knoten('div',{class:'ns-lichter','data-ns':'lichter','aria-hidden':'true'});K.lichter=L;
  for(let i=0;i<K.nTakte;i++)L.append(knoten('span',{class:'ns-licht'}));
  kopf.insertBefore(L,$('info'));K.reihe=knoten('span',{class:'ns-reihe','data-ns':'reihe'});kopf.insertBefore(K.reihe,$('info'));
  if(c.bild)kb.classList.add('mitbild');   // das Bild der Orgelwand liegt hinter der Kurbel (Hintergrund im Behälter, Scheibe nur als Bahn)
  wurz.classList.add('kurbel');kBeschriften(true)}
/* Beschriftung der Knöpfe: Zahlen und Farbe nach der Stufe (Kennenlernen und Einkurbeln zeigen immer alle Zahlen) */
function kBeschriften(alle){
  const an=K.anz,c=K.c;
  K.knoepfe.forEach((b,pos)=>{
    const z=kurbelZahlVonKnopf(pos,K.plan,c.richtung),zeigeZahl=alle||an.zahlen,eins=z===1&&(alle||an.eins);
    const t=b.querySelector('.ns-kb-zahl');t.textContent=zeigeZahl?(z===0?'':(z===1?'EINS':String(z))):(eins?'EINS':'');
    b.classList.toggle('eins',eins);b.classList.toggle('stumm',z===0);
    b.setAttribute('aria-label',`Kurbel ${KURBEL_POS[pos]}`+(z?`, Zählzeit ${z}`:', gehört zu diesem Stück nicht zur Umdrehung')+`, Pfeiltaste ${['nach oben','nach links','nach unten','nach rechts'][pos]}`)})}
function kurbelStart(e0,probe){
  if(S||U||K)return;
  einst=e0;const c=Object.assign({art:'folgt',richtung:'gegen',anordnung:'ecken',hilfe:'punkt',stufe:1,leiern:.5,toleranz:.25,trepak:'halb'},e0.kurbel),st=e0.stueck,e=ZEITEN&&ZEITEN[st.datei];
  if(!e||!e.zaehlzeiten)return;
  const plan=kurbelPlan(e.takt,c.trepak),bt=e.zaehlzeiten.map(z=>z[2]),irec=(bt[bt.length-1]-bt[0])/(bt.length-1),anz=kurbelStufeAnzeige(c.stufe),rate=TEMPI[e0.tempo].rate*anz.tempo,o=e0.o||{};
  const nT=Math.max(plan.proTakt,Math.min(bt.length,(o.takte||8)*plan.proTakt)),nTakte=Math.floor(nT/plan.proTakt);
  K={e0,c,st,e,plan,bt,irec,anz,rate,I:irec/rate,nT,nTakte,probe:!!probe,art:'angebot',z:null,L:null,text:'',aktKey:null,winkel:kurbelWinkel(0),winkelZiel:kurbelWinkel(0),ruckT:-9,hell:[-9,-9,-9,-9],zahlAnz:null,worte:[],
    letztRahmen:performance.now(),puff:null,geladen:null,versatz:0,sagePlatz:null};
  kBauen();kopfAn(true);
  K.geladen=Promise.resolve();   // das Tippen im Takt kommt aus dem Browser, es gibt nichts zu laden
  window.__takt.kurbel=K;
  if(einstimmenAn()){K.z=ablaufStart(kennenAngeboten(speicherLesen(),'drehorgel',1));wurz.classList.add('uebung');kPhase(K.z.phase)}
  else kLaufStart();
  cancelAnimationFrame(rahmen);rahmen=requestAnimationFrame(kSchleife)}
function kPhase(p){
  if(!K)return;
  if(p==='angebot'){
    const sp=speicherLesen();kennenMerken(sp,'drehorgel',1);speicherSchreiben(sp);
    K.art='angebot';kPip(PIP.angebot('drehorgel'));sagen(K.text);
    kAktionen([{id:'kennenlernen',text:'Kennenlernen',haupt:true},{id:'gleich',text:'Gleich spielen'}],true)}
  else if(p==='kennen')kKennenStart();
  else if(p==='einstimmen')kEinStart();
  else if(p==='bereit'){
    K.art='bereit';kBeschriften(false);kPip(PIP.bereit);sagen(K.text);
    kAktionen([{id:'los',text:'Los',haupt:true},{id:'ueben',text:'Erst üben'}],true)}
  else if(p==='spiel')kLaufStart()}
function kAktion(id){
  if(!K)return;
  if(id==='schon'){kEinFertig(true);return}
  if(id==='noch'){K.frage=frageBeantwortet(K.frage,uhr());K.aktKey=null;kKennenText();kAktionen([]);return}
  K.z=ablaufSchritt(K.z,id);K.aktKey=null;kPhase(K.z.phase)}
/* Aufräumen: die Kurbel aus dem Bild nehmen, der Kern ist wieder frei */
function kEnde(){
  if(!K)return;
  kMusikAus(false);if(K.L&&K.L.timer)clearTimeout(K.L.timer);
  K.kb.remove();K.lichter.remove();K.reihe.remove();$('aktionen').replaceChildren();$('info').textContent='';
  wurz.classList.remove('kurbel','uebung');
  K=null;cancelAnimationFrame(rahmen);rahmen=0;if(window.__takt)window.__takt.kurbel=null}
function kurbelAbbruch(){kEnde();kopfAn(false);if(opt.beiAbbruch)opt.beiAbbruch()}

/* ---------- Zahl, Klang und Bild eines Drucks ---------- */
function kDreh(knopf){   // die Kurbel dreht sich zur Stellung des Knopfs, in Richtung der Reihenfolge
  K.winkelZiel+=kurbelDrehung(((K.winkelZiel%360)+360)%360,knopf,K.c.richtung);
  if(ruhig())K.winkel=K.winkelZiel}
const kRuck=()=>{K.ruckT=performance.now()};
function kZahlZeigen(zahl){K.zahlAnz={zahl,t:performance.now()}}
function kLicht(){   // die wachsende Reihe der Lichter und die Zahl daneben: nur Gutes
  const s=K.L?(K.c.art==='folgt'?K.L.s.serie:K.L.fz.serie):K.serieKennen||0;
  [...K.lichter.children].forEach((l,i)=>l.classList.toggle('an',i<s));
  const t=s>0?`Im Takt: ${s}`:'';if(K.reihe.textContent!==t)K.reihe.textContent=t}

/* ---------- Kennenlernen: einmal rundherum ---------- */
function kKennenStart(){
  K.art='kennen';wurz.classList.add('uebung');kBeschriften(true);
  K.kennen={teil:'zeigt',schritt:0,naechst:0,erfolgT:0,weiterAb:0,n:0,tNaechster:performance.now()+900};
  K.frage=frageNeu(uhr(),opt.frageSekunden?+opt.frageSekunden():60);
  kKennenText();kAktionen([])}
function kKennenText(){
  const k=K.kennen;
  if(K.frage&&K.frage.offen){kPip(PIP.minute);sagen(K.text);kAktionen([{id:'los',text:'Los',haupt:true},{id:'noch',text:'Noch üben'}],true);return}
  kPip(k.teil==='zeigt'?PIP.kurbel.zeigt:k.erfolgT?PIP.kurbel.fein:PIP.kurbel.frei);sagen(K.text)}
function kKennenSchritt(ms){
  const k=K.kennen;
  if(k.teil==='zeigt'&&ms>=k.tNaechster){   // die Orgel zeigt es: Knopf für Knopf, mit Klick und Zahl
    if(k.schritt<K.plan.proTakt){const pos=kurbelKnopf(k.schritt,K.plan,K.c.richtung);kDreh(pos);K.hell[pos]=ms;kZahlZeigen(k.schritt+1);kKlick(k.schritt+1,'vor');k.schritt++;k.tNaechster=ms+1000}
    else{k.teil='frei';k.tNaechster=0;kKennenText()}}
  if(k.erfolgT&&k.weiterAb&&ms>=k.weiterAb){k.weiterAb=0;kAktionen([{id:'los',text:'Los',haupt:true},{id:'noch',text:'Noch üben'}],false);sagen(K.text)}
  if(K.frage&&frageFaellig(K.frage,uhr())){K.frage=frageStellen(K.frage);kKennenText()}}
function kKennenDruck(pos){
  const k=K.kennen,z=kurbelZahlVonKnopf(pos,K.plan,K.c.richtung),ms=performance.now();
  if(k.teil==='zeigt')return;
  if(!z){kRuck();return}
  kDreh(pos);K.hell[pos]=ms;kZahlZeigen(z);kKlick(z,'vor');k.n++;
  if(pos===kurbelKnopf(k.naechst,K.plan,K.c.richtung))k.naechst++;else k.naechst=z===1?1:0;
  if(k.naechst>=K.plan.proTakt&&!k.erfolgT){k.erfolgT=ms;k.weiterAb=ms+1300;kKennenText()}
  if(k.naechst>=K.plan.proTakt)k.naechst=0}

/* ---------- Einkurbeln: acht Schläge im Takt, daraus die Verzögerung ---------- */
async function kEinStart(){
  const sp=speicherLesen(),erst=einstimmenAnzahl(sp,'drehorgel')===0;
  einstimmenZaehlen(sp,'drehorgel');speicherSchreiben(sp);
  K.art='einkurbeln';wurz.classList.add('uebung');kBeschriften(true);
  K.ein={z:einkurbelnNeu(K.plan,K.c.richtung),erst,T0:null,klickNr:-EINKURBELN.vorzaehlen,fertigT:null,anz:null,gedrueckt:0};
  kPip(erst?PIP.kurbel.rahmen:PIP.kurbel.rahmenKurz);sagen(K.text);
  kAktionen(erst?[]:[{id:'schon',text:'Schon eingekurbelt'}]);
  const mein=K;try{await K.geladen}catch(e){}
  if(K!==mein||K.art!=='einkurbeln')return;
  K.ein.T0=uhr()+(erst?3.2:1.2)+EINKURBELN.vorzaehlen*K.ein.z.schlag;
  window.__takt.einstimmen={abw:[],ergebnis:null,T0:K.ein.T0}}
function kEinFertig(ueberspringen){
  const E=K&&K.ein;if(!E||K.art!=='einkurbeln'||E.fertigT)return;
  E.fertigT=uhr();
  if(!ueberspringen&&E.z){
    const sp=speicherLesen(),erg=einstimmenErgebnis(E.z.abw,sp.versatz,{mindest:EINKURBELN.mindest});
    if(erg.uebernommen){sp.versatz=erg.wert;speicherSchreiben(sp);if(opt.beiVersatz)opt.beiVersatz()}
    window.__takt.einstimmen={abw:E.z.abw.slice(),ergebnis:erg,T0:E.T0}}
  else window.__takt.einstimmen={abw:[],ergebnis:{wert:null,uebernommen:false,grund:'übersprungen'},T0:E.T0};
  if(ueberspringen){K.z=ablaufSchritt(K.z,'fertig');K.aktKey=null;kPhase(K.z.phase);return}
  kPip(PIP.kurbel.fertig);sagen(K.text);kAktionen([])}
function kEinSchritt(now){
  const E=K.ein;if(!E||!E.T0)return;
  const z=E.z,P=z.schlag,tr=now-E.T0;
  if(!z.fertig){
    while(E.klickNr<=Math.floor((tr+.3)/P)&&E.klickNr<z.n){const b=E.klickNr++;kKlick(kurbelZahl(b,K.plan),'vor',E.T0+b*P+kuenstlich()/1000)}
    E.z=einkurbelnZeit(z,tr-kuenstlich()/1000)}
  if(E.z.fertig&&!E.fertigT)kEinFertig(false);
  if(E.fertigT&&now-E.fertigT>1.4&&K.art==='einkurbeln'){K.z=ablaufSchritt(K.z,'fertig');K.aktKey=null;kPhase(K.z.phase);return}
  E.anz=einkurbelnAnzeige(E.z,tr-kuenstlich()/1000);
  if(E.anz.vor>0&&K.text!==PIP.vorzaehlen)kPip(PIP.vorzaehlen);
  else if(E.anz.vor===0&&tr>=0&&K.text===PIP.vorzaehlen)kPip(PIP.kurbel.rahmenKurz)}
function kEinDruck(pos){
  const E=K.ein;if(!E||!E.T0||E.fertigT)return;
  const t=uhr()-E.T0,z=kurbelZahlVonKnopf(pos,K.plan,K.c.richtung);E.gedrueckt++;
  const r=einkurbelnDruck(E.z,pos,t);E.z=r.z;
  if(r.art==='falsch'||!z)kRuck();else{kDreh(pos);K.hell[pos]=performance.now();kZahlZeigen(z)}
  if(r.art==='ok')window.__takt.einstimmen.abw=E.z.abw.slice();
  if(r.art==='ok'&&E.z.abw.length>=1&&E.erst)kAktionen([{id:'schon',text:'Schon eingekurbelt'}])}

/* ---------- Musik für 'folgt': eine Quelle, ihre Abspielrate folgt der Kurbel ---------- */
function kMusikStart(pos,rate){
  const L=K.L,c=ktx();L.pos=pos;L.r=rate;L.zr=rate;L.tR=uhr();L.laeuft=true;
  (window.__takt.toene||[]).push('kurbel-musik');
  if(!c||!K.puff||stumm())return;
  const q=c.createBufferSource(),g=c.createGain();q.buffer=K.puff;q.playbackRate.value=Math.max(.05,rate);
  g.gain.setValueAtTime(0,c.currentTime);g.gain.linearRampToValueAtTime(1,c.currentTime+.02);
  q.connect(g);g.connect(ausgang(c));try{q.start(0,Math.max(0,pos))}catch(e){return}L.q=q;L.g=g}
function kMusikAus(sofort){   // läuft aus: sanft ausblenden (beim Aufräumen sofort)
  const L=K&&K.L,c=ktx();if(!L||!L.q)return;
  try{if(sofort||!L.g){L.q.stop()}else{L.g.gain.cancelScheduledValues(c.currentTime);L.g.gain.setTargetAtTime(0,c.currentTime,.03);L.q.stop(c.currentTime+.2)}}catch(e){}
  L.q=null;L.g=null}
function kMusikFortschreiben(now){const L=K.L,dt=now-L.tR;if(dt<=0)return;const f=kurbelFortschritt(L.pos,L.r,L.zr,dt,TAU);L.pos=f.pos;L.r=f.r;L.tR=now}
function kMusikZiel(ziel,gain,now){
  const L=K.L;kMusikFortschreiben(now);L.zr=ziel;
  if(L.q){const c=ktx();try{L.q.playbackRate.setTargetAtTime(Math.max(.05,ziel),c.currentTime,TAU);L.g.gain.setTargetAtTime(gain,c.currentTime,.03)}catch(e){}}}
function kMusikSpringen(schlag,now){   // an die Stelle der Kurbel: kurz überblenden
  const L=K.L,r=L.zr,pos=kurbelPosVonSchlag(K.bt,schlag);kMusikAus(false);kMusikStart(pos,Math.max(.05,r));L.tR=now;L.spruenge++}

/* ---------- Der Lauf ---------- */
async function kLaufStart(){
  K.art='lauf';wurz.classList.remove('uebung');kBeschriften(false);$('aktionen').replaceChildren();kopfAn(true);
  const c=ktx(),sp0=speicherLesen();K.versatz=Number.isFinite(sp0.versatz)?begrenzen(sp0.versatz):latenzStart(c&&c.outputLatency,c&&c.baseLatency);
  const aufn=!stumm();
  try{await K.geladen}catch(e){}
  if(c&&aufn)K.puff=await aufnahmeHolen(K.st.datei);
  if(c&&c.state!=='running')await Promise.race([Promise.resolve(c.resume()).catch(()=>{}),new Promise(r=>setTimeout(r,1500))]);
  if(!K)return;
  const folgt=K.c.art==='folgt',zielI=K.I,L=K.L={mode:K.c.art,pos:K.bt[0],r:0,zr:0,tR:0,q:null,g:null,laeuft:false,k:0,spruenge:0,letztAlle:null,fertigAb:null,endeAb:null,leit:null,klickNr:0,timer:null,beendet:false,
    s:sauberNeu(K.plan,{ziel:zielI,toleranz:K.c.toleranz}),z:kurbelNeu({irec:K.irec,ziel:zielI,leiern:K.c.leiern}),takteSauber:0};
  if(folgt){kPip(PIP.kurbel.startFolgt);sagen(K.text)}
  else{
    const T0=uhr()+.5+4*zielI,beats=K.bt.slice(0,K.nT).map(b=>T0+(b-K.bt[0])/K.rate);
    L.T0=T0;L.fz=festNeu(beats,K.plan,K.c.richtung,zielI);
    for(let j=0;j<4;j++)kKlick(j+1,'vor',T0-(4-j)*zielI);   // Vorzählen: eins, zwei, drei, vier
    if(c&&K.puff&&!stumm()){const q=c.createBufferSource(),g=c.createGain();g.gain.value=begleitGain(K.st.datei,'drehorgel','leise');q.buffer=K.puff;q.playbackRate.value=K.rate;q.connect(g);g.connect(ausgang(c));q.start(T0,K.bt[0]);   // fest: die Musik ist die Begleitung (leise); beim Kurbeln nach „folgt“ ist sie das eigene Spiel und bleibt laut
      try{q.stop(T0+(K.bt[K.nT-1]-K.bt[0])/K.rate+zielI+.5)}catch(e){}L.q=q;L.g=g}
    L.laeuft=true;kPip(PIP.kurbel.startFest);sagen(K.text)}
  window.__takt.runde=K;kLicht()}
function kLeitschlag(now){   // ruhiger Leitschlag im Zieltempo, ab dem Druck, der die Musik anwirft (Stufe 1: alle Schläge, Stufe 2: nur die Eins)
  const L=K.L,a=K.anz.klick;if(a==='kein'||!L.leit)return;
  const l=L.leit;
  while(l.t0+l.j*K.I<=now+.2){const k=l.k0+l.j,zahl=kurbelZahl(k,K.plan);if(k<K.nT&&(a==='alle'||zahl===1))kKlick(zahl,'leit',Math.max(now,l.t0+l.j*K.I));l.j++}}
function kFolgtSchritt(now){
  const L=K.L;
  if(L.beendet)return;
  if(L.laeuft){
    const fak=kurbelFaktor(L.z,now),r0=kurbelRate(L.z,now);
    if(r0<=0){kMusikAus(false);L.laeuft=false;L.leit=null;if(L.k<K.nT){kPip(PIP.kurbel.wartet);L.pause=true}}
    else{
      kMusikFortschreiben(now);
      const I=L.z.glatt||L.z.ziel,seit=now-L.z.letzter,e=kurbelPhasenFehler(L.k-1,seit,I,kurbelSchlagPos(K.bt,L.pos));
      if(Math.abs(e)>KURBEL_SPRUNG)kMusikSpringen(L.k-1+Math.min(1,seit/I),now);
      kMusikZiel(kurbelNachgeregelt(r0,Math.abs(e)>KURBEL_SPRUNG?0:e),Math.min(1,fak*2.2),now);
      kLeitschlag(now)}}
  if(L.fertigAb!==null&&!L.endeAb)L.endeAb=L.fertigAb+K.I*1.2;
  if(L.endeAb&&now>=L.endeAb)kLaufEnde()}
function kFestSchritt(now){
  const L=K.L;if(L.beendet)return;
  const g=now-K.versatz/1000;
  while(L.klickNr<K.nT&&L.fz.beats[L.klickNr]<=now+.2){const k=L.klickNr++,zahl=kurbelZahl(k,K.plan),a=K.anz.klick;if(a==='alle'||(a==='eins'&&zahl===1))kKlick(zahl,'leit',L.fz.beats[k])}
  const r=festZeit(L.fz,g);L.fz=r.z;
  for(const t of r.takte)kTakt(t.sauber);
  if(L.fz.fertig[K.nT-1]&&!L.endeAb)L.endeAb=now+.5;
  if(L.endeAb&&now>=L.endeAb)kLaufEnde()}
function kTakt(sauber){   // ein Takt ist vorbei: nur ein sauberer Takt wird gemeldet
  const L=K.L;if(sauber){L.takteSauber++;sagen(`Im Takt: ${K.c.art==='folgt'?L.s.serie:L.fz.serie}`)}
  kLicht()}
function kSchleifeLauf(now){
  if(!K.L)return;
  if(K.c.art==='folgt')kFolgtSchritt(now);else kFestSchritt(now)}

/* ---------- Eingaben im Lauf ---------- */
function kDruck(pos,id){
  if(!K)return;
  gesamtGedrueckt++;
  if(K.art==='kennen'){kKennenDruck(pos);return}
  if(K.art==='einkurbeln'){kEinDruck(pos);return}
  if(K.art!=='lauf'||!K.L||K.L.beendet)return;
  if(K.c.art==='folgt')kDruckFolgt(pos);else kDruckFest(pos)}
function kDruckFolgt(pos){
  const L=K.L,now=uhr(),pa=kurbelDruckArt(pos,L.k,K.plan,K.c.richtung);K.hell[pos]=performance.now();
  if(L.k>=K.nT)return;
  if(pa.art==='falsch'){   // die Kurbel ruckt; für das Tempo zählt der Druck trotzdem, mitten im Lauf
    kRuck();if(L.laeuft){L.z=kurbelDruck(L.z,now);L.s=sauberVerdorben(L.s);L.letztAlle=now}
    return}
  let kk=pa.k;if(kk>=K.nT)kk-=K.plan.proTakt;if(kk<0)kk=0;
  const lief=L.laeuft,d=lief&&L.letztAlle!==null&&pa.art==='ok'?now-L.letztAlle:null;
  L.z=kurbelDruck(L.z,now);
  const r=sauberDruck(L.s,kk,d);L.s=r.s;
  kDreh(pos);kZahlZeigen(kurbelZahl(kk,K.plan));L.letztAlle=now;
  const alt=L.k;L.k=kk+1;L.pause=false;
  if(!lief){kMusikStart(K.bt[kk],kurbelRate(L.z,now));L.leit={t0:now,k0:kk,j:0};if(K.anz.klick==='kein')L.leit=null;kPip(K.anz.zahlen?PIP.kurbel.lauf:'')}
  else if(pa.art==='eins'&&kk!==alt)kMusikSpringen(kk,now);
  if(r.takt)kTakt(r.takt.sauber);
  if(L.k>=K.nT)L.fertigAb=now;
  window.__takt.letzterDruck={knopf:pos,g:now,i:kk}}
function kDruckFest(pos){
  const L=K.L,now=uhr(),g=now-K.versatz/1000,r=festDruck(L.fz,pos,g);L.fz=r.z;K.hell[pos]=performance.now();
  if(r.art==='treffer'&&!r.richtig){kRuck();return}   // ein falscher Knopf: die Kurbel ruckt
  kDreh(pos);const k=r.art==='treffer'?r.k:null;if(k!==null){kZahlZeigen(kurbelZahl(k,K.plan));const w=wortFuer(r.punkte);if(w)K.worte.push({text:w,t:performance.now()})}
  window.__takt.letzterDruck={knopf:pos,g,i:r.art==='treffer'?r.k:-1}}
function kurbelTaste(ev,an){
  const pos={ArrowUp:0,ArrowLeft:1,ArrowDown:2,ArrowRight:3}[ev.code];
  if(pos===undefined)return;
  ev.preventDefault();if(ev.repeat)return;
  const b=K.knoepfe[pos];b.classList.toggle('an',an);if(an)kDruck(pos,'t'+ev.code)}

/* ---------- Ende ---------- */
function kLaufEnde(){
  const L=K.L;if(L.beendet)return;L.beendet=true;
  kMusikAus(false);
  const probe=K.probe,c=K.c,sp=speicherLesen(),takte=K.c.art==='folgt'?L.s.takte:L.fz.takte,beste=K.c.art==='folgt'?L.s.beste:L.fz.beste,sauber=K.c.art==='folgt'?L.s.sauber:L.fz.saubere;
  const key=`kurbel|${K.e0.stueck.datei.split('/')[0]}|${c.art}|${K.e0.tempo}|s${kurbelStufeWahl(c.stufe)}`;
  let best=null;if(!probe){best=bestAktualisieren(sp,key,beste);speicherSchreiben(sp)}
  const erg={takte,sauber,beste,best:best?best.best:null,neuerBest:!!(best&&best.neu),nTakte:K.nTakte,spruenge:L.spruenge};
  window.__takt.ergebnis=erg;
  L.timer=setTimeout(()=>{if(!K)return;const e0=K.e0;kEnde();kopfAn(true);if(opt.beiEnde)opt.beiEnde({art:'kurbel',erg,probe,stufe:kurbelStufeWahl(c.stufe),instr:'drehorgel',tempo:e0.tempo,o:e0.o,kurbel:c,stueck:e0.stueck})},700)}

/* ---------- Zeichnen ---------- */
function kZeichne(ms,now){
  const kb=K.kb,rb=kb.getBoundingClientRect(),d=window.devicePixelRatio||1,cvs=K.cv;
  if(rb.width<4||rb.height<4)return;
  const bw=Math.round(rb.width*d),bh=Math.round(rb.height*d);if(cvs.width!==bw||cvs.height!==bh){cvs.width=bw;cvs.height=bh}
  const x=cvs.getContext('2d');x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,rb.width,rb.height);
  const m=K.mitte.getBoundingClientRect(),cx=m.left-rb.left+m.width/2,cy=m.top-rb.top+m.height/2,R=Math.max(10,Math.min(m.width,m.height)/2*.95);
  const bc=K.knoepfe.map(b=>{   // r: Radius von Ring und Punkt; ax, ay: Ankerpunkt des Lichtpunkts am Rand zur Kurbel hin (der Punkt verdeckt so weder Zahl noch Pfeil)
    const q=b.getBoundingClientRect(),bx=q.left-rb.left+q.width/2,by=q.top-rb.top+q.height/2,dx=cx-bx,dy=cy-by,waag=Math.abs(dx)*1.4>=Math.abs(dy),pad=Math.min(24,Math.min(q.width,q.height)*.2);
    return{x:bx,y:by,r:Math.min(q.width,q.height)/2*.8,ax:waag?bx+Math.sign(dx)*(q.width/2-pad):bx,ay:waag?by:by+Math.sign(dy)*(q.height/2-pad)}});
  const dt=Math.min(100,ms-K.letztRahmen);K.letztRahmen=ms;
  if(!ruhig())K.winkel+=(K.winkelZiel-K.winkel)*(1-Math.exp(-dt/70));else K.winkel=K.winkelZiel;
  const rw=ms-K.ruckT<260&&!ruhig()?Math.sin((ms-K.ruckT)/260*Math.PI*3)*(1-(ms-K.ruckT)/260)*.35:0,w=(K.winkel+0)*Math.PI/180+rw;
  const lauf=K.art==='lauf'&&!!K.L,hilfe=lauf?K.anz.licht:(K.art==='kennen'||K.art==='einkurbeln');
  // Scheibe der Kurbel: Rand, Bahn des Knaufs, vier Marken, Knauf auf der zuletzt gedrückten Stellung
  x.save();if(!K.c.bild){x.beginPath();x.arc(cx,cy,R,0,6.2832);x.fillStyle='#fff7e6';x.fill();x.lineWidth=R*.06;x.strokeStyle='#7a2e1d';x.stroke()}
  x.beginPath();x.arc(cx,cy,R*.74,0,6.2832);x.lineWidth=R*.05;x.strokeStyle='rgba(122,46,29,.28)';x.stroke();
  for(let p=0;p<4;p++){const a=kurbelWinkel(p)*Math.PI/180,eins=p===0&&(K.art!=='lauf'||K.anz.eins);x.beginPath();x.arc(cx+Math.cos(a)*R*.74,cy+Math.sin(a)*R*.74,R*(eins?.075:.045),0,6.2832);x.fillStyle=eins?'#d9731a':'rgba(122,46,29,.5)';x.fill()}
  x.lineCap='round';x.strokeStyle='#8b5a2b';x.lineWidth=R*.1;x.beginPath();x.moveTo(cx+Math.cos(w)*R*.3,cy+Math.sin(w)*R*.3);x.lineTo(cx+Math.cos(w)*R*.74,cy+Math.sin(w)*R*.74);x.stroke();
  x.beginPath();x.arc(cx+Math.cos(w)*R*.74,cy+Math.sin(w)*R*.74,R*.17,0,6.2832);x.fillStyle='#b8741a';x.fill();x.lineWidth=R*.05;x.strokeStyle='#5a3a12';x.stroke();
  // die Zahl in der Mitte (Zählhilfe der Stufe 1, im Kennenlernen und Einkurbeln immer)
  const za=K.zahlAnz,zahlen=lauf?K.anz.zahlen:true;
  if(zahlen&&za&&ms-za.t<1400){const a=Math.max(0,1-(ms-za.t)/1400);x.globalAlpha=.25+.75*a;x.fillStyle=za.zahl===1?'#d9731a':'#2b2118';x.textAlign='center';x.textBaseline='middle';x.font=`800 ${Math.round(R*(za.zahl===1?.5:.62))}px system-ui,sans-serif`;x.fillText(za.zahl===1?'EINS':String(za.zahl),cx,cy+R*.02);x.globalAlpha=1}
  x.restore();
  // Treffer-Wörter über der Scheibe
  K.worte=K.worte.filter(k=>ms-k.t<700);x.textAlign='center';x.textBaseline='middle';
  for(const k of K.worte){const a=(ms-k.t)/700;x.globalAlpha=1-a*a;x.fillStyle='#a8420a';x.font=`800 ${Math.round(R*.2)}px system-ui,sans-serif`;x.fillText(k.text,cx,cy-R-R*.02-(ruhig()?0:a*R*.15))}x.globalAlpha=1;
  // Lichtpunkt oder Ring zum nächsten Knopf
  let nach=null;
  if(hilfe){
    if(K.art==='lauf'&&K.c.art==='fest'){const L=K.L,I=K.I,kf=Math.min(K.nT-1,Math.max(-4,Math.ceil((now-L.T0)/I-1e-9)));if(now<L.T0+(K.nT-1)*I+.3)nach={k:kf,anteil:1-(L.T0+kf*I-now)/I,pos:kurbelKnopf(kf,K.plan,K.c.richtung),von:kurbelKnopf(kf-1,K.plan,K.c.richtung)}}
    else if(K.art==='lauf'){const L=K.L;if(L.k<K.nT)nach={k:L.k,pos:kurbelKnopf(L.k,K.plan,K.c.richtung),von:L.k>0&&L.laeuft?kurbelKnopf(L.k-1,K.plan,K.c.richtung):null,anteil:L.laeuft&&L.z.letzter!==null?Math.min(1,(now-L.z.letzter)/(L.z.glatt||L.z.ziel)):null}}
    else if(K.art==='einkurbeln'&&K.ein&&K.ein.anz&&!K.ein.fertigT){const A=K.ein.anz;nach={k:A.k,pos:kurbelKnopf(A.k,K.plan,K.c.richtung),von:A.k>0?kurbelKnopf(A.k-1,K.plan,K.c.richtung):null,anteil:A.anteil}}
    else if(K.art==='kennen'&&K.kennen.teil==='frei'&&!K.kennen.erfolgT)nach={k:K.kennen.naechst,pos:kurbelKnopf(K.kennen.naechst,K.plan,K.c.richtung),von:null,anteil:null};
  }
  if(nach&&hilfe){
    const B=bc[nach.pos],ring=K.c.hilfe==='ring',punkt=!ring,an=nach.anteil;
    const farbe=kurbelZahl(nach.k,K.plan)===1?'#fff2b0':'#ffd23f';   // hell auf Orange und Blau, mit dunklem Saum
    const kreis=(r,breit,alpha)=>{x.globalAlpha=Math.min(1,alpha);x.beginPath();x.arc(B.x,B.y,r,0,6.2832);x.lineWidth=breit+4;x.strokeStyle='#2b2118';x.stroke();x.lineWidth=breit;x.strokeStyle=farbe;x.stroke();x.globalAlpha=1};   // gelber oder oranger Ring mit dunklem Saum: auf Blau und Orange gut zu sehen
    if(an===null||ruhig())kreis(B.r*1.05,5,an===null&&!ruhig()?.55+.4*Math.sin(ms/260):.95);
    if(an!==null){
      const a=Math.max(0,Math.min(1,an));
      if(ring&&!ruhig())kreis(B.r*(1.05+.45*(1-a)),5+3*a,.45+.55*a)
      else if(punkt&&!ruhig()){
        const V=nach.von!==null?{x:bc[nach.von].ax,y:bc[nach.von].ay}:{x:cx,y:cy},f=a*a*(3-2*a),px=V.x+(B.ax-V.x)*f,py=V.y+(B.ay-V.y)*f;
        kreis(B.r*1.05,4,.35+.5*a);
        x.beginPath();x.arc(px,py,Math.max(8,B.r*.17),0,6.2832);x.fillStyle=farbe;x.fill();x.lineWidth=3;x.strokeStyle='#2b2118';x.stroke()}}}
  // Knöpfe leuchten kurz, wenn gedrückt (auch von der Tastatur)
  K.knoepfe.forEach((b,i)=>b.classList.toggle('blitz',ms-K.hell[i]<260));
}
function kSchleife(){
  rahmen=0;if(!K)return;
  const ms=performance.now(),now=uhr();
  if(K.art==='kennen')kKennenSchritt(ms);else if(K.art==='einkurbeln')kEinSchritt(now);else if(K.art==='lauf')kSchleifeLauf(now);
  if(!K)return;
  kZeichne(ms,now);
  rahmen=requestAnimationFrame(kSchleife)}

/* ---------- Schnittstelle ---------- */
function speicherLesen(){if(opt.speicher)return opt.speicher.lesen();try{const j=JSON.parse(localStorage.getItem(SPEICHER)||'{}');return j&&typeof j==='object'?j:{}}catch(e){return{}}}
function speicherSchreiben(j){if(opt.speicher)return opt.speicher.schreiben(j);try{localStorage.setItem(SPEICHER,JSON.stringify(j))}catch(e){}}
/* Starttempo und eigene Wahl je Instrument: {tempo, empf, wahl} (die Wahl gilt, sonst die Empfehlung nach der Notendichte) */
function tempoFuer(instrument,stueck){
  const e=ZEITEN&&ZEITEN[stueck.datei];if(!e||!stueck.katalog)return null;
  let empf;try{empf=startTempo(e,stueck.katalog,instrument,stueck.kreuze)}catch(err){return null}   // die Aufnahme deckt die Takte der Fassung nicht
  const wahl=(speicherLesen().tempoWahl||{})[instrument];
  return{tempo:wahl&&TEMPI[wahl]?wahl:empf,empf,wahl:wahl&&TEMPI[wahl]?wahl:null}}
/* Stufe (Tonhöhen) je Instrument */
function stufeFuer(instrument){if(instrument==='drehorgel'&&kurbelAn())return kurbelStufeWahl((speicherLesen().schwerWahl||{})[instrument]);return hatTonhoehen(instrument)?stufeWahl((speicherLesen().schwerWahl||{})[instrument]):1}
function stufeMerken(instrument,n){const j=speicherLesen();(j.schwerWahl=j.schwerWahl||{})[instrument]=instrument==='drehorgel'?kurbelStufeWahl(n):stufeWahl(n);speicherSchreiben(j)}
/* Fassung (einfach oder Profi) je Stück: gemerkt im Speicher des Notenspiels, ohne Wahl und ohne Profi-Fassung einfach */
function fassungFuer(mel,m){return fassungWahl(speicherLesen(),mel,m)}
function fassungSpeichern(mel,f){const j=speicherLesen();fassungMerken(j,mel,f);speicherSchreiben(j)}
/* Zahl der Läufe (Gruppen, in denen sich Töne selbst spielen) einer Fassung bei einem Tempo; ohne Aufnahme oder bei Fehlern 0 */
function laeufeFuer(stueck,instrument,tempo){
  try{const e=ZEITEN&&ZEITEN[stueck.datei];if(!e||!melodisch(instrument))return 0;
    return rundenNoten(e,{instrument,takte:99,rate:TEMPI[tempo].rate,katalog:stueck.katalog,kreuze:stueck.kreuze||0}).laeufe.length}catch(err){return 0}}
function tempoMerken(instrument,tempo){const j=speicherLesen();(j.tempoWahl=j.tempoWahl||{})[instrument]=tempo;speicherSchreiben(j)}
function versatzText(){
  const sp=speicherLesen(),c=opt.kontext?opt.kontext():ktxEigen;
  return Number.isFinite(sp.versatz)?`${sp.versatz} ms (eingemessen)`:`noch nicht eingemessen, Startwert ${latenzStart(c&&c.outputLatency,c&&c.baseLatency)} ms`}
function versatzLoeschen(){const j=speicherLesen();delete j.versatz;speicherSchreiben(j)}
function zerstoeren(){
  if(tot)return;
  if(S){if(S.zg)S.zg.stopp();for(const h of S.halten.values())h.ton&&h.ton.los();S=null}
  U=null;if(K){kEnde();}
  tot=true;cancelAnimationFrame(rahmen);rahmen=0;
  document.removeEventListener('keydown',tasteAn);document.removeEventListener('keyup',tasteAus);document.removeEventListener('visibilitychange',sichtbar);window.removeEventListener('resize',groesser);
  wurz.remove();if(window.__takt&&window.__takt.kern===api)delete window.__takt}
document.addEventListener('keydown',tasteAn);document.addEventListener('keyup',tasteAus);
document.addEventListener('visibilitychange',sichtbar);window.addEventListener('resize',groesser);
$('stopp').addEventListener('click',abbrechen);
const api={laden,starten:(e0,probe)=>kurbelAn()&&e0.instrument==='drehorgel'&&e0.kurbel?kurbelStart(e0,probe):einstimmenAn()?uebungStart(e0,probe):rundeStarten(e0,probe),abbrechen,stoppen,zerstoeren,zeichneLeer:()=>zeichne(0),klickProbe,laeuft:()=>!!(S||U||K),gedrueckt:()=>gesamtGedrueckt,zeiten:()=>ZEITEN,spiel:()=>SPIEL,tempoFuer,tempoMerken,fassungFuer,fassungSpeichern,laeufeFuer,stufeFuer,stufeMerken,versatzText,versatzLoeschen,speicherLesen,speicherSchreiben,kontext:ktx,knoepfeBauen:inst=>{einst=Object.assign({},einst,{instrument:inst});knoepfeBauen()},wurzel:wurz,stoppKnopf:()=>$('stopp')};
window.__takt={kern:api,get phase(){return S?S.phase:'ruhe'},get noten(){return S?S.R.noten:[]},get stufe(){return S?S.stufe:null},get schwer(){return S?S.schwer:null},get th(){return S?S.th:null},jetzt,get zeitgeber(){return S&&S.zg?S.zg.art:null},get runde(){return S},get lage(){return S&&S.bahnC?S.bahnC.L:null},get uebung(){return U},uhr,get durchgaenge(){return S?S.dgErg:(window.__takt.letzte?window.__takt.letzte.dgErg:[])},set runde(v){},ergebnis:null,toene:[],klicks:[],get einstellungen(){return Object.assign({},einst)},api:T};
knoepfeBauen();zeichne(0);
return api}

wurzel.Notenspiel={erzeuge,ausgang};
})(typeof window!=='undefined'?window:globalThis);
