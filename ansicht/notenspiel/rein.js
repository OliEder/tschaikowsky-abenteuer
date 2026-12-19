"use strict";
/* Notenspiel, reiner Teil (Werkstatt und Spiel teilen ihn): Noten laufen von rechts auf einen Zielkreis zu, das Kind drückt, hält und lässt los.
   Nur Rechenfunktionen, kein Browserzugriff (in Node getestet, tests/werkstatt-takt.test.js); Klang, Uhr und Darstellung stehen in kern.js.
   Auf oberster Ebene steht nur der Name Takt (Objekt mit allen Funktionen, im Browser window.Takt, in Node module.exports).
   Beim Laden: nichts; nur Deklarationen.
   Die Notenwerte stammen aus audio/stuecke/zeiten.json (Felder stimme, zaehlzeiten, betont, takte), die Einzeltöne aus audio/spiel/index.json.
   Alle Zeiten der Noten sind Spielzeit in Sekunden: 0 = Beginn der Runde, bereits durch das Tempo gestreckt (Medienzeit / rate).
   Es wird kein HTML aus Daten gebaut: Knoten entstehen mit createElement, gemalt wird auf eine Zeichenfläche. */
(function(wurzel){

/* ---------- rein ---------- */
const STANDARD={weitStart:2,startFaktor:1.5,fenster:.30,schwelle:100,schritt:.1,takte:8,faktorMax:2,kurz:.25,treffer:50};
const TEMPI={schnecke:{name:'Schnecke',rate:.6,tempo:'Schneckentempo'},spaziergang:{name:'Spaziergang',rate:.8,tempo:'Spaziergang-Tempo'},marsch:{name:'Marsch',rate:1,tempo:'Marschtempo'}};
const TEMPO_FOLGE=['schnecke','spaziergang','marsch'];
const INSTRUMENTE={
  /* Melodieinstrumente (ein Knopf, drücken und halten): wie 'floete' (sie richten sich nach ihr), klang: Instrument im Tonindex audio/spiel/index.json,
     lage: Oktavversatz gegen die Noten des Katalogs (a4 bis g5), wie im Katalog (raeume/katalog.js). tonhoehen: hat Stufen, in denen man die Tonhöhe drücken muss (Tabelle: Flöte, Harfe, Klavier). */
  floete:{name:'Flöte',knoepfe:['spielen'],hilfe:'Alle Töne der Melodie, drücken und halten',klang:'floete',lage:0,tonhoehen:true},
  harfe:{name:'Harfe',knoepfe:['spielen'],hilfe:'Alle Töne der Melodie, drücken und halten',wie:'floete',klang:'harfe',lage:0,tonhoehen:true},
  klavier:{name:'Klavier',knoepfe:['spielen'],hilfe:'Alle Töne der Melodie, drücken und halten',wie:'floete',klang:'klavier',lage:0,tonhoehen:true},
  glockenspiel:{name:'Glockenspiel',knoepfe:['spielen'],hilfe:'Alle Töne der Melodie, drücken und halten',wie:'floete',klang:'glockenspiel',lage:1},
  celesta:{name:'Celesta',knoepfe:['spielen'],hilfe:'Alle Töne der Melodie, drücken und halten',wie:'floete',klang:'celesta',lage:1},
  kontrabass:{name:'Kontrabass',knoepfe:['spielen'],hilfe:'Alle Töne der Melodie, drücken und halten',wie:'floete',klang:'kontrabass-gestrichen',lage:-2},
  triangel:{name:'Triangel',knoepfe:['schlagen'],hilfe:'Nur die betonten Zählzeiten, kurze Schläge'},
  tamburin:{name:'Tamburin',knoepfe:['rasseln','schlagen'],hilfe:'Rasseln auf die leichten, schlagen auf die betonten Zählzeiten'},
  /* Im Spiel zusätzlich (ein Knopf, die betonten Zählzeiten wie bei der Triangel). wie: nach welchem Instrument sich Noten und Eingabe richten;
     toene: aus welchem Instrument des Tonindex und welchen Einzeltönen es klingt (Ersatz, solange es keine eigenen Aufnahmen gibt, siehe docs/arbeit/ansicht.md). */
  kleinetrommel:{name:'Kleine Trommel',knoepfe:['schlagen'],hilfe:'Nur die betonten Zählzeiten, kurze Schläge',wie:'triangel',toene:{ins:'tamburin',offen:'schlag',gedaempft:'schlag'}},
  drehorgel:{name:'Drehorgel',knoepfe:['drehen'],hilfe:'Nur die betonten Zählzeiten, die Kurbel drehen',wie:'triangel',toene:{ins:'tamburin',offen:'schlag',gedaempft:'schuettler'}},
  becken:{name:'Becken',knoepfe:['schlagen'],hilfe:'Nur die betonten Zählzeiten, kurze Schläge',wie:'triangel',toene:{ins:'triangel',offen:'offen',gedaempft:'offen'}}};
/* nach welchem Grundinstrument (floete, triangel, tamburin) sich ein Instrument richtet */
const grundInstrument=inst=>(INSTRUMENTE[inst]&&INSTRUMENTE[inst].wie)||inst;
/* spielt ein Instrument die Töne der Melodie (Notenzeile mit Tonhöhen) statt der Zählzeiten? */
const melodisch=inst=>grundInstrument(inst)==='floete';
const hatTonhoehen=inst=>!!(INSTRUMENTE[inst]&&INSTRUMENTE[inst].tonhoehen);
/* katalog: Schlüssel in KATALOG.melodien (raeume.js); kreuze: Zahl der Kreuze der Tonart am Schlüssel (D-Dur: 2) */
const STUECKE={
  'marsch-klavier':{name:'Marsch, Klavier',datei:'marsch/marsch-klavier-1-16.mp3',katalog:'marsch',kreuze:2},
  'marsch-orchester':{name:'Marsch, Orchester',datei:'marsch/marsch-orchester-1-16.mp3',katalog:'marsch',kreuze:2},
  'walzer-klavier':{name:'Walzer, Klavier',datei:'walzer/walzer-klavier-34-60.mp3',katalog:'walzer',kreuze:2},
  'walzer-orchester':{name:'Walzer, Orchester',datei:'walzer/walzer-orchester-34-60.mp3',katalog:'walzer',kreuze:2},
  /* die übrigen Stücke mit Aufnahme und Taktzeiten (zum Prüfen der Fassungen: einfach und Profi) */
  'trepak-klavier':{name:'Trepak, Klavier',datei:'trepak/trepak-klavier-1-48.mp3',katalog:'trepak',kreuze:0},
  'zuckerfee-klavier':{name:'Tanz der Zuckerfee, Klavier',datei:'zuckerfee/zuckerfee-klavier-1-16.mp3',katalog:'zuckerfee',kreuze:0},
  'rohrfloeten-klavier':{name:'Tanz der Rohrflöten, Klavier',datei:'rohrfloeten/rohrfloeten-klavier-1-18.mp3',katalog:'rohrfloeten',kreuze:0},
  'chinesisch-klavier':{name:'Chinesischer Tanz, Klavier',datei:'chinesisch/chinesisch-klavier-1-16.mp3',katalog:'chinesisch',kreuze:0},
  'arabisch-klavier':{name:'Arabischer Tanz, Klavier',datei:'arabisch/arabisch-klavier-5-32.mp3',katalog:'arabisch',kreuze:0},
  'spanisch-klavier':{name:'Spanischer Tanz, Klavier',datei:'spanisch/spanisch-klavier-1-28.mp3',katalog:'spanisch',kreuze:0},
  'ouverture-klavier':{name:'Ouvertüre, Klavier',datei:'ouverture/ouverture-klavier-1-32.mp3',katalog:'ouverture',kreuze:0},
  /* in der Fassung der Drehorgel (nur für das Kurbeln im Takt, Abschnitt unten; sonst nicht in der Auswahl der Stücke) */
  'marsch-drehorgel':{name:'Marsch, Drehorgel',datei:'marsch/marsch-drehorgel-1-16.mp3',katalog:'marsch',kreuze:2,kurbel:true},
  'trepak-drehorgel':{name:'Trepak, Drehorgel',datei:'trepak/trepak-drehorgel-1-48.mp3',katalog:'trepak',kreuze:0,kurbel:true}};
/* pegel:anfang (erzeugt von werkstatt/takt/pegel.js, nicht von Hand ändern): [RMS der aktiven Fenster, Spitze] in dBFS */
const PEGEL={aufnahmen:{
  "arabisch/arabisch-klarinette-5-32.mp3":[-17.8,-2.9],
  "arabisch/arabisch-klavier-5-32.mp3":[-18.1,-2.4],
  "arabisch/arabisch-orchester-5-32.mp3":[-18.4,-2.3],
  "arabisch/arabisch-summen-5-32.mp3":[-17.6,-5.1],
  "chinesisch/chinesisch-floete-2-16.mp3":[-19.1,-6.3],
  "chinesisch/chinesisch-klavier-1-16.mp3":[-18.1,-2.4],
  "chinesisch/chinesisch-orchester-1-16.mp3":[-19.5,-3.5],
  "chinesisch/chinesisch-summen-2-16.mp3":[-18.4,-4.8],
  "marsch/marsch-drehorgel-1-16.mp3":[-17.5,-4.8],
  "marsch/marsch-klavier-1-16.mp3":[-17.7,-2.4],
  "marsch/marsch-orchester-1-16.mp3":[-18.9,-2.5],
  "marsch/marsch-spieluhr-1-16.mp3":[-21.5,-2.3],
  "marsch/marsch-summen-1-16.mp3":[-17.8,-4.7],
  "ouverture/ouverture-klavier-1-32.mp3":[-17.7,-2.4],
  "ouverture/ouverture-orchester-1-32.mp3":[-18.9,-2.4],
  "ouverture/ouverture-streicher-1-32.mp3":[-19.5,-2.3],
  "ouverture/ouverture-summen-1-32.mp3":[-18.1,-3.1],
  "rohrfloeten/rohrfloeten-floeten-3-18.mp3":[-18.4,-2.4],
  "rohrfloeten/rohrfloeten-klavier-1-18.mp3":[-18,-2.4],
  "rohrfloeten/rohrfloeten-orchester-1-18.mp3":[-19,-2.4],
  "rohrfloeten/rohrfloeten-summen-3-18.mp3":[-18.2,-4],
  "spanisch/spanisch-hafen-5-28.mp3":[-18.2,-2.6],
  "spanisch/spanisch-klavier-1-28.mp3":[-18.8,-2.8],
  "trepak/trepak-drehorgel-1-48.mp3":[-18.8,-4],
  "trepak/trepak-klavier-1-48.mp3":[-17.8,-2.4],
  "trepak/trepak-orchester-1-48.mp3":[-18.9,-2.8],
  "trepak/trepak-summen-1-48.mp3":[-17.9,-3],
  "walzer/walzer-klavier-34-60.mp3":[-18.8,-2.4],
  "walzer/walzer-orchester-34-60.mp3":[-18.6,-2.5],
  "walzer/walzer-spieluhr-38-60.mp3":[-21.7,-2.3],
  "walzer/walzer-summen-38-60.mp3":[-17.9,-2.5],
  "zuckerfee/zuckerfee-klavier-1-16.mp3":[-18.9,-2.4],
  "zuckerfee/zuckerfee-orchester-1-16.mp3":[-19.6,-2.8],
  "zuckerfee/zuckerfee-spieluhr-5-16.mp3":[-21.4,-2.4],
  "zuckerfee/zuckerfee-summen-5-16.mp3":[-17.8,-3.8]},
 instrumente:{
  "celesta":[-20.7,-7.9],
  "floete":[-20.6,-13.6],
  "glockenspiel":[-23.3,-4.9],
  "harfe":[-20.4,-3.8],
  "klavier":[-19.8,-2.7],
  "kontrabass-gestrichen":[-19.1,-9.4],
  "kontrabass-gezupft":[-19.1,-2.1],
  "tamburin":[-25.9,-7.6],
  "tamburin/schlag":[-26.1,-8.4],
  "tamburin/schuettler":[-25.7,-7.6],
  "triangel":[-29.5,-7],
  "triangel/gedaempft":[-28.1,-7],
  "triangel/offen":[-31.7,-9.1]}};
/* pegel:ende */
const SPEICHER='nuss-werkstatt-takt';

const runden=x=>Math.round(x*1000)/1000;
const taktBeginn=(e,t)=>{const z=(e.takte||[]).find(x=>x[0]===t);return z?z[1]:null};
/* die Runde beginnt im ersten Takt, in dem die Melodiestimme einsetzt (beim Marsch Takt 1, beim Walzer Takt 38) */
function ersterTakt(e){const s=e.stimme||[];return s.length?Math.min(...s.map(n=>n.takt)):e.erster_takt}

/* ---------- Notenschrift (rein) ---------- */
const TONSTUFE={c:0,d:1,e:2,f:3,g:4,a:5,b:6};
const E4=4*7+TONSTUFE.e;
const KREUZ_REIHE=['f','c','g','d','a','e','b'],KREUZ_STUFE={f:8,c:5,g:9,d:6,a:3,e:7,b:4};
/* Ton wie im Katalog („f#5“, „bb4“) -> Stufe auf dem Fünfliniensystem: e4 (untere Linie) = 0, jede Linie und jeder Zwischenraum zählt eins */
function tonStufe(ton){
  const m=typeof ton==='string'?ton.match(/^([a-g])([#b]?)(\d)$/):null;
  if(!m)throw new Error('Ungültiger Ton: '+ton);
  return{stufe:+m[3]*7+TONSTUFE[m[1]]-E4,buchstabe:m[1],zeichen:m[2]}}
/* welches Zeichen steht vor der Note: '#', 'b', 'auf' (Auflösung gegen die Tonart) oder '' (die Tonart gilt) */
function vorzeichenFuer(ton,kreuze){
  const t=tonStufe(ton),kr=KREUZ_REIHE.slice(0,kreuze||0);
  if(t.zeichen==='#')return kr.includes(t.buchstabe)?'':'#';
  if(t.zeichen==='b')return'b';
  return kr.includes(t.buchstabe)?'auf':''}
/* Notenwert in Achteln -> Zeichen. Alle Werte, die das Notenbild des Spiels setzt (ansicht/notenbild.js, DAUERN): Zweiunddreißigstel (0,25), Sechzehntel (0,5), punktiertes Sechzehntel (0,75),
   Achtel, punktiertes Achtel (1,5), Viertel, punktierte Viertel, Halbe, punktierte Halbe, Ganze, punktierte Ganze, dazu Triolen (drei Töne im Platz von zweien gleichen Werten: 1/3, 2/3, 4/3 Achtel; Zeichen wie die ungeteilten Werte, mit triole:true) */
const NOTENFORM_LISTE=[
  [.25,{kopf:'voll',stiel:true,fahne:3,punkt:false}],[.5,{kopf:'voll',stiel:true,fahne:2,punkt:false}],[.75,{kopf:'voll',stiel:true,fahne:2,punkt:true}],
  [1,{kopf:'voll',stiel:true,fahne:1,punkt:false}],[1.5,{kopf:'voll',stiel:true,fahne:1,punkt:true}],[2,{kopf:'voll',stiel:true,fahne:0,punkt:false}],[3,{kopf:'voll',stiel:true,fahne:0,punkt:true}],
  [4,{kopf:'offen',stiel:true,fahne:0,punkt:false}],[6,{kopf:'offen',stiel:true,fahne:0,punkt:true}],[8,{kopf:'ganz',stiel:false,fahne:0,punkt:false}],[12,{kopf:'ganz',stiel:false,fahne:0,punkt:true}],
  [1/3,{kopf:'voll',stiel:true,fahne:2,punkt:false,triole:true}],[2/3,{kopf:'voll',stiel:true,fahne:1,punkt:false,triole:true}],[4/3,{kopf:'voll',stiel:true,fahne:0,punkt:false,triole:true}]];
const EPS=1e-6,nah=(a,b)=>Math.abs(a-b)<EPS,rd6=x=>Math.round(x*1e6)/1e6;
function notenForm(achtel){const f=NOTENFORM_LISTE.find(x=>nah(x[0],achtel));if(!f)throw new Error('Ungültiger Notenwert: '+achtel);return f[1]}
const notenwertGueltig=achtel=>NOTENFORM_LISTE.some(x=>nah(x[0],achtel));
/* Lücke in Achteln -> Pausen (größte zuerst: 8 ganze, 4 halbe, 2 Viertel, 1 Achtel); so füllt der Kern eine Lücke vor der ersten Note (alte Form des Katalogs) */
function pausenZerlegen(achtel){const l=[];for(const w of[8,4,2,1])while(achtel>=w){l.push(w);achtel-=w}return l}
/* Eine Pause beliebiger Länge (Achtel) -> Pausenwerte, die das Notenbild zeichnet (größte zuerst, ein Wert mit Punkt statt zweier); Triolenwerte bleiben wie sie sind */
const PAUSENWERTE=[8,6,4,3,2,1.5,1,.75,.5,.25,4/3,2/3,1/3];
function pausenStuecke(achtel){
  const f=PAUSENWERTE.find(x=>nah(x,achtel));if(f!==undefined)return[f];
  const l=[];let r=achtel;
  for(const w of[8,6,4,3,2,1.5,1,.75,.5,.25])while(r>=w-EPS){l.push(w);r=rd6(r-w)}
  return l.length?l:[rd6(achtel)]}
const taktAchtel=takt=>{const m=String(takt).match(/^(\d+)\/(\d+)$/);if(!m)throw new Error('Ungültiger Takt: '+takt);return{zaehler:+m[1],nenner:+m[2],achtel:+m[1]*8/+m[2]}};

/* ---------- Zählen nach der Taktart (rein) ---------- */
const ZAHLWORTE=['eins','zwei','drei','vier','fünf','sechs'];
/* Wie wird in einem Takt gezählt? 2/4: eins, zwei (Viertel); 3/4: eins, zwei, drei; 4/4: vier Viertel; 2/2: zwei Halbe; 3/8: drei Achtel (die Zählzeit ist ein Achtel);
   6/8, 9/8, 12/8: je punktierte Viertel (zwei, drei, vier). Rückgabe {schlaege, dauer (Achtel je Zählzeit), einheit, worte, text}; die Eins wird betont (stark), die übrigen leicht. */
function zaehlPlan(takt){
  const{zaehler,nenner}=taktAchtel(takt);
  const punktiert=nenner===8&&zaehler>3&&zaehler%3===0;
  const schlaege=punktiert?zaehler/3:zaehler,dauer=punktiert?3:8/nenner;
  const einheit=punktiert?'punktierteViertel':nenner===8?'achtel':nenner===4?'viertel':nenner===2?'halbe':'ganze';
  const worte=Array.from({length:schlaege},(_,k)=>ZAHLWORTE[k]||String(k+1));
  return{schlaege,dauer,einheit,worte,text:worte.join(', ')}}

/* ---------- Spielplan einer Notenliste (rein) ---------- */
/* Notenliste [[Ton, Wert in Achteln, Zeichen?]] (Ton 'r' ist eine Pause; Zeichen b = Haltebogen zur nächsten Note, s = Staccato) -> Töne, Pausen, Köpfe.
   Ein Haltebogen zwischen zwei Noten gleicher Tonhöhe ohne Lücke macht einen Ton (ein Druck, gehalten über beide Werte); sein zweiter Kopf steht im Notenbild, verlangt aber keinen Druck.
   Rückgabe {toene:[{nr,k,ton,pos,achtel,laenge,staccato,koepfe}], pausen:[{k,pos,achtel}], koepfe:[{k,pos,wert,pause?,fort?,ton (Nummer des Tons)}], gesamt}; pos in Achteln ab Anfang der Liste, k = Index in der Liste. */
function spielPlan(noten){
  const toene=[],pausen=[],koepfe=[];let p=0;
  noten.forEach((n,k)=>{
    const w=n[1],z=typeof n[2]==='string'?n[2]:'',pos=rd6(p);p+=w;
    if(n[0]==='r'){pausen.push({k,pos,achtel:w});koepfe.push({k,pos,wert:w,pause:true});return}
    const v=toene[toene.length-1];
    if(v&&v.bindung&&v.ton===n[0]&&nah(v.pos+v.laenge,pos)){v.laenge=rd6(v.laenge+w);v.bindung=z.includes('b');v.koepfe.push({k,pos,wert:w});koepfe.push({k,pos,wert:w,fort:true,ton:v.nr});return}
    const t={nr:toene.length,k,ton:n[0],pos,achtel:w,laenge:w,bindung:z.includes('b'),staccato:z.includes('s'),koepfe:[{k,pos,wert:w}]};
    toene.push(t);koepfe.push({k,pos,wert:w,ton:t.nr})});
  return{toene,pausen,koepfe,gesamt:rd6(p)}}

/* Beginn eines Takts in der Aufnahme (Sekunden); über das Ende der Liste hinaus mit der Länge des letzten Takts fortgesetzt */
function taktZeit(e,b){
  const t=e.takte||[];if(t.length<2)throw new Error('Zeitmarken der Takte fehlen');
  const last=t[t.length-1],prev=t[t.length-2],hit=t.find(x=>x[0]===b);
  if(hit)return hit[1];
  if(b>last[0])return rd6(last[1]+(b-last[0])*(last[1]-prev[1]));
  throw new Error('Takt '+b+' liegt vor der Aufnahme')}
/* Zeit in der Aufnahme (Sekunden) für die Stelle p (Achtel ab dem Anfang des Takts takt0): Die Zeit wird in jedem Takt gleichmäßig geteilt (aus den Taktzeiten der Aufnahme und den Notenwerten) */
function zeitAnStelle(e,takt0,barE,p){
  const k=Math.floor((p+EPS)/barE),b=takt0+k,t0=taktZeit(e,b),t1=taktZeit(e,b+1);
  return rd6(t0+((p-k*barE)/barE)*(t1-t0))}
/* Deckt die Aufnahme die Takte von bis (Nummern der Partitur) und beginnt sie nicht später als der erste Takt? Dann kann man die Töne einer Fassung aus ihren Taktzeiten rechnen */
function deckt(e,von,bis){
  const t=e&&e.takte;if(!(t&&t.length>1&&von>=t[0][0]&&bis<=t[t.length-1][0]))return false;
  const a=t.find(x=>x[0]===von);return!!a&&a[1]>=-1e-6}   // beginnt der erste Takt der Fassung vor dem Anfang der Datei (Summen von Zuckerfee und Chinesischem Tanz), kann man nicht dazu spielen
/* Zeitmarken je Ton einer Fassung (neue Form des Katalogs, kat.takte gesetzt): die vorhandenen Zeitmarken je Note (e.melodie) haben Vorrang, wenn Zahl, Takt, Stelle im Takt und Tonhöhe
   zur Fassung passen; sonst werden sie aus den Taktzeiten gerechnet. Rückgabe je Ton {t (Medienzeit), takt, zz (Viertel im Takt), midi}. */
function melodieFuer(e,kat,plan){
  const barE=taktAchtel(kat.takt).achtel,takt0=kat.takte[0],mel=e.melodie||[];
  const stelle=t=>{const b=Math.floor((t.pos+EPS)/barE);return{takt:takt0+b,zz:rd6((t.pos-b*barE)/2)}};
  if(mel.length&&mel.length===plan.toene.length&&plan.toene.every((t,i)=>{const s=stelle(t),m=mel[i];return m&&m.takt===s.takt&&Math.abs(m.zz-s.zz)<.03&&(tonMidi(t.ton)-m.midi)%12===0}))return mel;
  return plan.toene.map(t=>{const s=stelle(t);return{i:t.nr,t:zeitAnStelle(e,takt0,barE,t.pos),d:0,midi:tonMidi(t.ton),takt:s.takt,zz:s.zz}})}

/* ---------- Läufe: schnelle Töne mit einem Druck ---------- */
/* Folgen zwei Töne im gewählten Tempo dichter aufeinander als LAUF_GRENZE (Sekunden), gehört der zweite zum Lauf des ersten: Das Kind drückt nur den ersten Ton der Gruppe,
   die übrigen spielt das Instrument von selbst, in ihrem Rhythmus (im Notenbild verbindet ein Bogen die Gruppe). Grund: Ein Kind tippt mit einem Finger auf dem Telefon höchstens fünf Mal
   in der Sekunde zuverlässig (180 ms Abstand, gut fünf Drücke in der Sekunde; zum Vergleich: ein Achtel im Marsch ist 238 ms lang, ein Sechzehntel 119 ms); schneller verlangt das Spiel keinen Druck mehr je Note.
   Im Notenbild ist es ehrlich: Alle Noten stehen da und erklingen; der Bogen zeigt, dass sie zusammengehören. */
const LAUF_GRENZE=.18;

/* Noten einer Runde. e = Eintrag aus zeiten.json; o = {instrument,takte,rate,katalog}. katalog = {takt,noten:[[Ton,Achtel,Zeichen?]],takte?:[von,bis]} aus KATALOG.melodien.
   Alte Form (ohne katalog.takte): nur Töne, Zeitmarken je Note aus e.melodie (Note i gehört zu melodie[i]); die Runde beginnt im Takt der ersten Note.
   Neue Form (mit katalog.takte, den Takten der Partitur): die Noten beginnen am Anfang des ersten Takts und enthalten Pausen ('r') und Haltebögen; die Zeiten stammen aus den Taktzeiten
   der Aufnahme (melodieFuer), die Runde endet am Ende der Fassung.
   Flöte (Melodieinstrumente): die Köpfe der Noten, verbunden mit ihrem Einsatz t. Triangel und Tamburin: die Zählzeiten (e.zaehlzeiten, e.betont).
   Alle Zeiten in Spielzeit: (Medienzeit − Beginn des ersten Takts) / rate.
   Rückgabe {noten,pausen,ticks,vorTicks,taktlinien,vor,ende,von,takt0,takt1,rate,zaehler,dtMin,dtAlle,laeufe}:
   noten: {i,t,d,kurz,knopf,takt,zz,ton?,midi?,tmidi?,achtel?,stufe?,vz?,pos?,nur?,von?}; d ist der Notenwert in Sekunden (bei Schlag 0), kurz: Achtel und kürzer, Staccato sowie Schläge.
   nur: 'bindung' (zweiter Kopf eines gebundenen Tons, von = Kopf des Tons, vorKopf = der Kopf davor) oder 'lauf' (spielt sich selbst, von = erster Ton des Laufs): beides verlangt keinen Druck und zählt nicht.
   Der erste Ton eines Laufs trägt lauf:{bis (letzter Kopf), n}. pausen: {t,achtel,d (Sekunden),pos?,ganz?}.
   vorTicks: zwei Takte Vorlauf (t negativ) {t,zahl,stark,los}, nach der Taktart gezählt (zaehlPlan); ticks: die Schläge der Runde {t,zahl,stark}, ebenso nach der Taktart gezählt (dieselben Schläge wie beim Einzählen); taktlinien: Zeiten der Taktstriche (auch im Vorlauf). */
function rundenNoten(e,o){
  const rate=o.rate>0?o.rate:1,inst=o.instrument||'floete',anz=Math.max(1,o.takte|0||STANDARD.takte);
  const kat=o.katalog;
  if(!kat||!kat.noten||!kat.noten.length)throw new Error('Katalog oder Einsätze fehlen');
  const neu=!!kat.takte,plan=spielPlan(kat.noten),T=plan.toene;
  const mel=neu?melodieFuer(e,kat,plan):(e.melodie||[]);
  if(!mel.length)throw new Error('Katalog oder Einsätze fehlen');
  const{achtel:barE}=taktAchtel(kat.takt),zaehlen=zaehlPlan(e.takt||kat.takt),zaehler=zaehlen.schlaege;
  const takt0=neu?kat.takte[0]:mel[0].takt,e0=neu?0:Math.round(mel[0].zz*2);
  const von=taktBeginn(e,takt0)??0,barMedia=(taktBeginn(e,takt0+1)??von+1)-von,achtelMedia=barMedia/barE;
  const zeit=s=>runden(Math.max(0,s-von)/rate);
  const zeitAn=p=>neu?zeitAnStelle(e,takt0,barE,p):von+p*achtelMedia;   // Medienzeit der Stelle p (Achtel ab Anfang des ersten Takts)
  const betont=e.betont||{};
  const n=Math.min(mel.length,T.length);
  /* Lage jedes Tons in Achteln ab Taktanfang */
  const lage=T.slice(0,n).map(t=>rd6(e0+t.pos));
  const ende0=n?(n===T.length?e0+plan.gesamt:e0+T[n-1].pos+T[n-1].laenge):e0;
  const deckung=Math.ceil(ende0/barE-1e-9);
  const takt1=Math.min(takt0+((melodisch(inst)||neu)?Math.min(anz,deckung):anz)-1,e.letzter_takt);
  const bis=taktBeginn(e,takt1+1)??e.dauer;
  const innen=t=>t>=takt0&&t<=takt1;
  const barNr=p=>Math.floor((p+EPS)/barE);
  let noten=[],pausen=[],laeufe=[];
  if(melodisch(inst)){
    const kopf=(t,c,extra)=>{   // Kopf c (Eintrag von t.koepfe) des Tons t; Zeit und Takt aus den Zeitmarken (erster Kopf) oder der Stelle im Takt
      const ts=tonStufe(t.ton),p=rd6(e0+c.pos),b=barNr(p);
      return Object.assign({i:0,t:0,d:0,kurz:false,knopf:o.knoepfe?Math.max(0,o.knoepfe.findIndex(k=>k.ton===t.ton)):0,takt:takt0+b,zz:rd6((p-b*barE)/2),ton:t.ton,tmidi:tonMidi(t.ton),achtel:c.wert,stufe:ts.stufe,pos:p},extra)};
    for(let i=0;i<n;i++){
      const t=T[i],m=mel[i];if(barNr(lage[i])>takt1-takt0)break;
      const erster=kopf(t,t.koepfe[0],{t:zeit(m.t),midi:m.midi,zz:m.zz,vz:vorzeichenFuer(t.ton,o.kreuze)});
      erster.d=neu?runden(Math.max(0,zeitAn(e0+t.pos+t.laenge)-zeitAn(e0+t.pos))/rate):runden(t.laenge*achtelMedia/rate);
      erster.kurz=t.laenge<=1+EPS||t.staccato;erster.nr=t.nr;
      const idx=noten.length;noten.push(erster);
      for(let c=1;c<t.koepfe.length;c++){
        const kc=t.koepfe[c];if(barNr(e0+kc.pos)>takt1-takt0)break;
        noten.push(kopf(t,kc,{t:zeit(zeitAn(e0+kc.pos)),midi:m.midi,nur:'bindung',von:idx,vorKopf:noten.length-1,kurz:true}))}}
    noten.forEach((x,k)=>{x.i=k});
    /* Läufe: ein Ton, der dichter als LAUF_GRENZE auf den Ton davor folgt, spielt sich selbst */
    let letzter=null;
    for(const x of noten){
      if(x.nur==='bindung')continue;
      if(letzter&&x.t-letzter.t<LAUF_GRENZE-1e-9){
        const st=letzter.nur==='lauf'?noten[letzter.von]:letzter;
        x.nur='lauf';x.von=st.i;
        if(!st.lauf){st.lauf={bis:x.i,n:2};laeufe.push(st.i)}else{st.lauf.bis=x.i;st.lauf.n++}}
      letzter=x}
    /* der zweite Kopf eines gebundenen Tons mitten im Lauf gehört zum Lauf (sein Bogen endet dort) */
    noten.forEach(x=>{if(x.nur==='bindung'&&noten[x.von].nur==='lauf'){const st=noten[noten[x.von].von];if(st.lauf.bis<x.i)st.lauf.bis=x.i}});
    let ende=0;
    const luecke=(von0,bis0)=>{let p=von0;for(const w of pausenZerlegen(bis0-von0)){pausen.push({t:runden(p*achtelMedia/rate),achtel:w,d:runden(w*achtelMedia/rate)});p+=w}};
    if(neu){
      for(const pa of plan.pausen){
        if(barNr(e0+pa.pos)>takt1-takt0)break;
        let p=e0+pa.pos;const ganz=nah(pa.achtel,barE)&&nah(p%barE,0);
        for(const w of(ganz?[barE]:pausenStuecke(pa.achtel))){pausen.push({t:zeit(zeitAn(p)),achtel:ganz?8:w,pos:rd6(p),ganz,d:runden(Math.max(0,zeitAn(p+w)-zeitAn(p))/rate)});p+=w}}}
    else{
      T.slice(0,n).forEach((t,k)=>{if(lage[k]>ende)luecke(ende,lage[k]);ende=lage[k]+t.laenge});
      if(n&&lage[0]>0&&!pausen.length)luecke(0,lage[0])}}
  else{
    for(const z of e.zaehlzeiten||[]){
      if(!innen(z[0]))continue;
      const art=betont[String(z[1])];
      if(grundInstrument(inst)==='triangel'){if(art)noten.push({t:zeit(z[2]),d:0,kurz:true,knopf:0,takt:z[0],zz:z[1],ton:art==='stark'?'offen':'gedaempft',stark:art==='stark'})}
      else noten.push({t:zeit(z[2]),d:0,kurz:true,knopf:art?1:0,takt:z[0],zz:z[1],ton:art?'schlag':'schuettler',stark:!!art})}
    noten.sort((a,b)=>a.t-b.t)}
  /* ticks (das Tippen im Takt während der Runde): wie das Einzählen nach der Taktart gezählt (zaehlPlan: Marsch 4/4 vier Schläge je Takt, 2/4 zwei, 3/4 und 3/8 drei), die Eins betont,
     die Schläge gleichmäßig über den Takt geteilt (Taktzeiten der Aufnahme); nicht aus der Liste der betonten Zählzeiten der Aufnahme (e.zaehlzeiten), die nur die Spielaufgabe des Schlagwerks ist */
  const ticks=[];
  for(let b=takt0;b<=takt1;b++){
    /* Die Grenzen der Takte wie bei den Noten (zeitAn): auch der letzte Takt endet dort, wo ihn die Noten rechnen (Länge des vorigen Takts), nicht erst am Ende der Aufnahme */
    const b0=neu?zeitAn((b-takt0)*barE):taktBeginn(e,b),b1=neu?zeitAn((b-takt0+1)*barE):b===takt1?bis:(taktBeginn(e,b+1)??bis);if(b0==null||b1==null||!(b1>b0))continue;
    for(let k=0;k<zaehler;k++)ticks.push({t:zeit(b0+k*(b1-b0)/zaehler),stark:k===0,zahl:k+1})}
  const vor=runden(barMedia/rate);
  const vorTicks=[];
  for(const bar of[-2,-1])for(let k=0;k<zaehler;k++)vorTicks.push({t:runden(bar*vor+k*vor/zaehler),zahl:k+1,stark:k===0,los:bar===-1&&k===zaehler-1});
  const taktlinien=[-2*vor,-vor];
  for(let t=takt0;t<=takt1+1;t++){const b=taktBeginn(e,t);if(b!=null)taktlinien.push(zeit(b))}
  /* Zählen mit Unterteilung: die Silben der Runde und des Einzählens (zaehlSilben); die Teilung richtet sich nach der kürzesten Note der Fassung, Zählzeiten mit Triolen werden in drei geteilt */
  const kuerzest=melodisch(inst)?kuerzesterWert(noten,pausen):null,grenzen=[],dreier=[];
  for(let b=takt0;b<=takt1;b++){const b0=neu?zeitAn((b-takt0)*barE):taktBeginn(e,b);if(b0!=null){grenzen.push(zeit(b0));dreier.push(new Set())}}
  grenzen.push(zeit(neu?zeitAn((takt1-takt0+1)*barE):bis));
  if(melodisch(inst)){
    const beat=(pos)=>{const b=barNr(pos);return{b,k:Math.floor((pos-b*barE+EPS)/zaehlen.dauer)}};
    for(const x of noten.concat(pausen))if(x.pos!==undefined&&x.achtel!==undefined&&(nah(x.achtel,2/3)||nah(x.achtel,1/3))){const q=beat(x.pos);if(dreier[q.b])dreier[q.b].add(q.k)}}
  const silbenTakt=e.takt||kat.takt,teile=melodisch(inst)?zaehlTeileAusStellen(silbenTakt,noten.filter(x=>x.nur!=='bindung'&&x.pos!==undefined).map(x=>x.pos)):1,so={teile},
    silben=silbenAnNoten(silbenListe(silbenTakt,kuerzest,grenzen,dreier,so),noten),vorSilben=silbenListe(silbenTakt,kuerzest,[-2*vor,-vor,0],null,so).filter(x=>x.gross);   // das Einzählen zeigt nur die Hauptzählzeiten (dort stehen keine Noten)
  /* kleinster Abstand zweier Drücke (nur die Noten, die man drückt) und zweier Köpfe (für den Platz im Bild) */
  let dtMin=Infinity,dtAlle=Infinity;
  const druck=noten.filter(x=>!x.nur);
  for(let k=1;k<druck.length;k++)dtMin=Math.min(dtMin,druck[k].t-druck[k-1].t);
  for(let k=1;k<noten.length;k++)dtAlle=Math.min(dtAlle,noten[k].t-noten[k-1].t);
  if(!Number.isFinite(dtMin)||dtMin<=0)dtMin=vor/zaehler;
  if(!Number.isFinite(dtAlle)||dtAlle<=0)dtAlle=dtMin;
  return{takt:kat.takt,kreuze:o.kreuze||0,noten,pausen,ticks,vorTicks,taktlinien,vor,ende:runden(Math.max(0,bis-von)/rate),von,takt0,takt1,rate,zaehler,dtMin,dtAlle,laeufe,zaehlen,kuerzest,teile,silben,vorSilben}}

/* Tempo strecken: Zeiten und Dauern durch den Faktor teilen (0,6 = langsamer). Gibt neue Noten zurück. */
function strecken(noten,rate){return noten.map(n=>Object.assign({},n,{t:runden(n.t/rate),d:runden(n.d/rate)}))}

const einsatzPunkte=(abstand,fenster)=>Math.max(0,100*(1-Math.abs(abstand)/fenster));
/* Ein anderer Knopf zur richtigen Zeit (Stufen mit Tonhöhen): 40 Prozent der Punkte der Note; die Serie beginnt von vorn wie bei jedem ungenauen Treffer (unter der Trefferschwelle) */
const FALSCH_ANTEIL=.4;
const HALTEN_ANTEIL=.6; // ab 60 Prozent des Notenwerts gilt das Halten als voll erfüllt (die Stücke sind abgesetzt gespielt)
/* Halten: Anteil des Notenwerts, der gehalten wurde, geteilt durch 0,6, höchstens 100 */
function haltenPunkte(n,druck,los,fenster){
  const a=Math.max(druck,n.t),b=Math.min(los,n.t+n.d);
  return 100*Math.min(1,Math.max(0,b-a)/(HALTEN_ANTEIL*n.d))}
/* Längenbalken unter den Noten, reine Geometrie in Sekunden: {i,t,laenge,spur,knopf,kurz}. Länge = HALTEN_ANTEIL mal Notenwert (wer bis zum Ende hält, bekommt die vollen Haltepunkte);
   kurze Noten und Schläge: feste Länge BALKEN_MIN; vor dem nächsten Balken derselben Spur bleibt BALKEN_LUECKE frei. Spur = Knopf, wenn es zwei Knöpfe gibt, sonst 0. */
const BALKEN_MIN=.14,BALKEN_LUECKE=.07,BALKEN_FARBEN=['#2a6fdb','#d9731a'];
function laengenBalken(noten,opt){
  const zwei=((opt&&opt.knoepfe)||1)>1,B=noten.map((n,i)=>({i,t:n.t,laenge:n.kurz?BALKEN_MIN:HALTEN_ANTEIL*n.d,spur:zwei?n.knopf:0,knopf:n.knopf,kurz:!!n.kurz,vor:null,nach:null,nur:!!n.nur})).filter(b=>!b.nur);   // Köpfe, die man nicht drückt (Lauf, zweiter Kopf eines Haltebogens), tragen keinen Balken
  const letzt=[];for(let k=B.length-1;k>=0;k--){const b=B[k],nach=letzt[b.spur];if(nach!==undefined){b.laenge=Math.max(0,Math.min(b.laenge,nach-b.t-BALKEN_LUECKE));b.nach=nach}letzt[b.spur]=b.t}
  const vorher=[];for(const b of B){if(vorher[b.spur]!==undefined)b.vor=vorher[b.spur];vorher[b.spur]=b.t}
  /* Folgt auf eine Note unmittelbar ein Kopf, der sich selbst spielt (Lauf), endet ihr Balken vor ihm: sonst läge er unter den Köpfen des Laufs */
  B.forEach(b=>{for(let k=b.i+1;k<noten.length;k++){const q=noten[k];if(q.nur==='bindung')continue;if(q.nur==='lauf'&&(b.nach===null||q.t<b.nach)){b.nach=q.t;b.laenge=Math.max(0,Math.min(b.laenge,q.t-b.t-BALKEN_LUECKE))}break}});
  return B}
/* Wo der Balken in der Zeile wirklich liegt (Pixel, rein): a = Mitte des Kopfs der Note, e = Ende der Länge ohne die runden Enden, vor und nach = Mitte des Kopfs der vorigen und der nächsten Note
   derselben Spur (oder null), o {r (Rundung = Zielkreis), kopf (halbe Kopfbreite), luecke}. Die runden Enden sind so breit wie der Zielkreis; dicht stehende Balken würden ineinander und über den Kopf der Nachbarnote ragen.
   Darum endet der Balken vor dem Kopf der nächsten Note und beginnt hinter dem der vorigen, je mit einer sichtbaren Lücke, und zwei Balken teilen sich den Raum zwischen den Köpfen höchstens bis zur Mitte.
   Die Wertung bleibt unberührt (sie rechnet mit den Längen in Sekunden). Der Balken umfasst immer mindestens den eigenen Kopf. */
function balkenSpanne(a,e,vor,nach,o){
  let x0=a-o.r,x1=e+o.r;
  if(vor!=null)x0=Math.max(x0,(vor+a)/2+o.luecke/2,vor+o.kopf+o.luecke);
  if(nach!=null)x1=Math.min(x1,(a+nach)/2-o.luecke/2,nach-o.kopf-o.luecke);
  return{x0:Math.min(x0,a-o.kopf*.6),x1:Math.max(x1,a+o.kopf*.6)}}
/* Längenbalken in der Notenzeile: Deckkraft steigt beim Halten gleichmäßig von BALKEN_ANFANG auf 1 (erreicht, wenn voll Sekunden gehalten sind). */
const BALKEN_ANFANG=.3;
const balkenDeckkraft=(gehalten,voll)=>voll>0?BALKEN_ANFANG+(1-BALKEN_ANFANG)*Math.min(1,Math.max(0,gehalten/voll)):1;
/* Restlänge (Sekunden) des Balkens einer stehenden Note zur Zeit t: das rechte Ende läuft im Tempo der Musik auf den Kreis zu */
const balkenRest=(laenge,t0,t)=>Math.max(0,laenge-Math.max(0,t-t0));
/* Lage eines Knopfs in der Zeile: dy in Zeilenabständen A zur Mittellinie (zwei Knöpfe wie Schlagzeugnoten: erster Knopf oben, zweiter unten), r = Kreisradius in A */
const knopfLage=(knoepfe,knopf)=>knoepfe>1?{dy:knopf?1.25:-1.25,r:1.1}:{dy:0,r:1.55};
/* Abgang einer losgelassenen Note nach ihren Punkten: kräftig (ab 90) oder klein (ab 50) wegspritzen, sonst herunterfallen */
const abgangArt=p=>p>=90?{art:'spritzen',staerke:'kraeftig'}:p>=50?{art:'spritzen',staerke:'klein'}:{art:'fallen',staerke:null};
/* Wertung einer Note, 0 bis 100: Einsatz 70 Prozent, Halten 30 Prozent; kurze Noten (n.kurz, sonst unter o.kurz Sekunden) zählen nur den Einsatz; nicht gedrückt = 0.
   fenster: Fenster dieser Note (die ersten Noten haben ein größeres) */
function wertungNote(n,druck,los,opt,fenster){
  const o=Object.assign({},STANDARD,opt),f=fenster||o.fenster;
  if(druck==null)return 0;
  const e=einsatzPunkte(druck-n.t,f),kurz=n.kurz!==undefined?n.kurz:n.d<o.kurz;
  if(kurz)return Math.round(e);
  return Math.round(.7*e+.3*haltenPunkte(n,druck,los==null?Infinity:los,f))}
/* Kombo: Zustand {serie,beste}. Ab o.treffer Punkten wächst die Serie; der Faktor steigt je Note der Serie um o.schritt bis o.faktorMax */
function komboSchritt(k,punkte,opt){
  const o=Object.assign({},STANDARD,opt),ok=punkte>=o.treffer;
  const faktor=ok?Math.round(Math.min(o.faktorMax,1+o.schritt*k.serie)*1000)/1000:1;
  const serie=ok?k.serie+1:0;
  return{serie,beste:Math.max(k.beste||0,serie),faktor,gewertet:punkte*faktor}}
const durchschnitt=l=>l.length?l.reduce((a,b)=>a+b,0)/l.length:0;
const geschafft=(d,schwelle)=>d>=(schwelle===undefined?STANDARD.schwelle:schwelle);
/* Ansagen zum Durchgang: eine Warteschlange, jede eine Zeile, nie zwei zugleich. Eintrag {text,start,ende,schneller} in Millisekunden; rein, gibt die neue Reihe zurück. */
const ANSAGE_MIN=1200;
const ansageDauer=text=>Math.max(ANSAGE_MIN,600+String(text).length*55);
function ansageEinreihen(q,text,t,o){
  q=q.filter(k=>k.ende>t);const l=q[q.length-1],schn=!!(o&&o.schneller);
  if(l&&l.schneller!==schn){   // „schneller!“ und die Durchgangs-Ansage werden eine Zeile
    const z=schn?l.text+' · jetzt schneller!':text+' · jetzt schneller!';
    return q.slice(0,-1).concat([{text:z,start:l.start,ende:Math.max(l.start+ansageDauer(z),t+ANSAGE_MIN),schneller:false,verschmolzen:true}])}
  const start=Math.max(t,l?l.ende:t);
  return q.concat([{text,start,ende:start+ansageDauer(text),schneller:schn}])}
const ansageJetzt=(q,t)=>q.find(k=>k.start<=t&&t<k.ende)||null;
const wortFuer=p=>p>=90?'Genau!':p>=70?'Gut!':p>=50?'Weiter so!':p>=25?'Fast!':'';
function ergebnisSatz(getroffen,gesamt,serie){return`Du hast ${getroffen} von ${gesamt} Noten getroffen, längste Serie ${serie}.`}
const bestKey=(instrument,tempo,stufe)=>instrument+'|'+tempo+(stufe>1?'|s'+stufe:'');
/* Bestwert fortschreiben; gibt {best,neu} zurück (neu: besser als der alte Wert) */
function bestAktualisieren(speicher,key,wert){const alt=speicher[key],neu=!(alt>=wert);if(neu)speicher[key]=wert;return{best:speicher[key],neu:neu&&alt!==undefined}}
/* Die Herausforderung nach „geschafft“: erst langsameres Tempo -> schnelleres, dann Mitspielen -> Selbst spielen */
function herausforderung(stufe,tempo){
  const i=TEMPO_FOLGE.indexOf(tempo);
  if(i>=0&&i<TEMPO_FOLGE.length-1)return`Schaffst du es auch im ${TEMPI[TEMPO_FOLGE[i+1]].tempo}?`;
  if(stufe==='mitspielen')return'Schaffst du es auch, wenn du jetzt selbst spielst?';
  return'Du hast alles geschafft. Probiere ein anderes Instrument!'}
/* ---------- Stufen der Flöte mit Tonhöhen (rein) ---------- */
const STUFEN=[{nr:1,name:'Rhythmus',hilfe:'Ein Knopf, du drückst im Takt'},{nr:2,name:'Töne mit Namen',hilfe:'Ein Knopf für jede Tonhöhe, die Namen stehen über den Noten'},
  {nr:3,name:'Töne ohne Namen',hilfe:'Wie Stufe 2, aber ohne Namen über den Noten'},{nr:4,name:'Vom Blatt',hilfe:'Auch die Farben der Balken fehlen: Lies die Tonhöhe von den Notenlinien'}];
const stufeWahl=n=>Number.isInteger(n)&&n>=1&&n<=STUFEN.length?n:1;
const naechsteStufe=n=>stufeWahl(n)<STUFEN.length?stufeWahl(n)+1:null;
/* Was eine Stufe zeigt: toene (ein Knopf je Tonhöhe), namenNoten (Name über jeder Note), farbigeBalken (Balken in der Farbe ihres Knopfs), namenKnoepfe */
function stufeAnzeige(n){n=stufeWahl(n);return{toene:n>1,namenNoten:n===2,farbigeBalken:n>1&&n<4,namenKnoepfe:n>1}}
const STUFE_FRAGE={1:'Schaffst du es auch mit Tönen?',2:'Schaffst du es auch ohne die Namen über den Noten?',3:'Schaffst du es auch ohne die Farben? Dann liest du vom Blatt.'};
const stufeFrage=n=>STUFE_FRAGE[stufeWahl(n)]||null;
const tonhoehenWort=r=>r==='hoch'?'Zu hoch':r==='tief'?'Zu tief':'';
/* deutscher Notenname eines Katalogtons: c, cis, des, es, fis, h (b im Katalog = h), b (bb im Katalog) */
function tonName(ton){
  const t=tonStufe(ton),b=t.buchstabe,z=t.zeichen;
  if(z==='#')return b==='b'?'his':b+'is';
  if(z==='b')return b==='b'?'b':b==='e'||b==='a'?b+'s':b+'es';
  return b==='b'?'h':b}
/* Farben der Tonhöhen-Knöpfe von tief nach hoch (Okabe und Ito, für Farbfehlsichtige unterscheidbar; auf den Knöpfen steht zusätzlich der Name), Schrift in dunkel oder weiß */
const TON_FARBEN=[{farbe:'#0072b2',schrift:'#fff'},{farbe:'#c1540a',schrift:'#fff'},{farbe:'#00775a',schrift:'#fff'},{farbe:'#8f3b8f',schrift:'#fff'},{farbe:'#f0c000',schrift:'#2b2118'}];
const TON_TASTEN=['KeyD','KeyF','KeyG','KeyH','KeyJ'];
/* Die Knöpfe zu einer Liste von Katalogtönen: eine Tonhöhe, ein Knopf, von tief nach hoch (höchstens fünf). Name mit ′ je höherer Oktave bei gleichem Namen. */
function tonKnoepfe(toene){
  const ein=[...new Map(toene.map(t=>[tonMidi(t),t])).entries()].sort((a,b)=>a[0]-b[0]);
  if(ein.length>TON_FARBEN.length)throw new Error('Mehr als fünf Tonhöhen');
  const start=Math.floor((TON_TASTEN.length-ein.length)/2),gesehen={};
  return ein.map(([midi,ton],k)=>{
    const n=tonName(ton),rang=gesehen[n]=(gesehen[n]===undefined?0:gesehen[n]+1),taste=TON_TASTEN[start+k];
    return{ton,midi,name:n+'′'.repeat(rang),farbe:TON_FARBEN[k].farbe,schrift:TON_FARBEN[k].schrift,taste,kappe:taste.slice(3),ziffer:'Digit'+(k+1)}})}
/* Ausschnitt mit höchstens max verschiedenen Tonhöhen (reine Funktion, kein Verzeichnis): der längste zusammenhängende Abschnitt der Noten [[Ton,Achtel]], der an einem
   Taktanfang beginnt und an einem Taktende (oder am Ende der Melodie) aufhört. Gibt es keinen von mindestens zwei Takten, gilt der längste ab einem Taktanfang. Bei Gleichstand der frühere.
   anfang: Achtel, die die erste Note nach dem Taktanfang liegt (Auftakt). Hat die ganze Melodie höchstens max Töne, ist es die ganze. Rückgabe {von,bis (Noten, einschließlich),takt0,takt1 (Takte ab dem Taktanfang der ersten Note, 0 gezählt),toene (Katalogtöne, tief nach hoch),gesamt,achtel}. */
function ausschnittFuenf(noten,takt,anfang,max,zaehlt){
  max=max||5;anfang=anfang||0;
  const barE=taktAchtel(takt).achtel,n=noten.length,von=[],bis=[],plan=spielPlan(noten);
  {let p=anfang;for(const x of noten){von.push(rd6(p));p+=x[1];bis.push(rd6(p))}}
  const imTakt=x=>nah(x/barE,Math.round(x/barE));          // liegt x auf einem Taktstrich?
  /* zählbar: Töne, deren Tonhöhe ein Knopf braucht (keine Pause, kein zweiter Kopf eines Haltebogens, nicht, was sich selbst spielt: zaehlt(Nummer des Tons) falsch) */
  const kp=plan.koepfe,zaehlbar=i=>!kp[i].pause&&!kp[i].fort&&(!zaehlt||zaehlt(kp[i].ton));
  const midis=noten.map((x,i)=>zaehlbar(i)?tonMidi(x[0]):null),gesamt=new Set(midis.filter(m=>m!==null)).size;
  const ergebnis=(a,b)=>({von:a,bis:b,takt0:Math.floor(von[a]/barE+EPS),takt1:Math.floor((bis[b]-EPS)/barE),toene:[...new Map(noten.slice(a,b+1).map((x,k)=>[midis[a+k],x[0]]).filter(x=>x[0]!==null)).entries()].sort((x,y)=>x[0]-y[0]).map(x=>x[1]),gesamt,achtel:rd6(bis[b]-von[a])});
  if(n&&gesamt<=max)return ergebnis(0,n-1);
  let best=null,bestAny=null;
  for(let i=0;i<n;i++){
    if(!imTakt(von[i])||kp[i].fort)continue;
    const d=new Set();
    for(let j=i;j<n;j++){
      if(midis[j]!==null)d.add(midis[j]);if(d.size>max)break;
      const l=bis[j]-von[i];
      if(!bestAny||l>bestAny.l+EPS)bestAny={i,j,l};
      if((j===n-1||imTakt(bis[j]))&&(!best||l>best.l+EPS))best={i,j,l}}}
  const w=best&&best.l>=2*barE-EPS?best:bestAny||best;
  if(!w){let j=0;const d=new Set();while(j<n&&(midis[j]===null||(d.add(midis[j]),d.size<=max)))j++;return ergebnis(0,Math.max(0,j-1))}
  return ergebnis(w.i,w.j)}
/* Teilliste der Noten für einen Ausschnitt (Ergebnis von ausschnittFuenf); ein Haltebogen am Ende fällt weg (die Note, an die er bände, fehlt) */
function ausschnittNoten(noten,a){
  const l=noten.slice(a.von,a.bis+1).map(x=>x.slice()),x=l[l.length-1];
  if(x&&x.length>2&&typeof x[2]==='string'){x[2]=x[2].replace('b','');if(x[2]==='')x.length=2}
  return l}
/* Einzelton für eine Tonhöhe: erst in den Tonumfang des Instruments schieben (Oktaven), dann den nächsten vorhandenen nehmen.
   toene: Objekt {name:{midi,datei,…}} aus audio/spiel/index.json. */
function tonWaehlen(toene,midi){
  const l=Object.values(toene||{}).filter(t=>Number.isFinite(t.midi));if(!l.length)return null;
  const lo=Math.min(...l.map(t=>t.midi)),hi=Math.max(...l.map(t=>t.midi));
  let m=midi;while(m<lo)m+=12;while(m>hi)m-=12;
  return l.reduce((b,t)=>Math.abs(t.midi-m)<Math.abs(b.midi-m)?t:b)}

/* Zuordnung eines Drucks: die offene Note derselben Taste, deren Einsatz am nächsten liegt, im Fenster. -1: keine */
function zuordnen(noten,zustand,knopf,t,fenster,egal){
  let best=-1,bd=Infinity;
  for(let i=0;i<noten.length;i++){
    if(zustand[i].fertig||zustand[i].druck!=null||(!egal&&noten[i].knopf!==knopf))continue;
    const d=Math.abs(noten[i].t-t),f=typeof fenster==='function'?fenster(i):fenster;if(d<=f&&d<bd){bd=d;best=i}}
  return best}

/* Eine Runde mit Wertung. druck(knopf,t,id) beim Drücken, los(id,t) beim Loslassen, zeit(t) lässt verpasste und zu lang gehaltene Noten fertig werden.
   Jeder Aufruf gibt die dabei fertig gewordenen Noten als Ereignisse {i,punkte,faktor,gewertet,serie,verpasst} zurück. */
function neueRunde(noten,opt){
  const o=Object.assign({},STANDARD,opt||{});
  const fen=i=>i<o.weitStart?o.fenster*o.startFaktor:o.fenster;
  const leer=n=>({falsch:null,druck:null,los:null,fertig:!!(n&&n.nur),punkte:0,gewertet:0,faktor:1});   // Köpfe ohne Druck (nur) sind von Anfang an fertig und zählen nicht
  const z=noten.map(leer);
  const offen=new Map();let k={serie:0,beste:0},summe=0,getroffen=0,fertige=0;
  const anzahl=()=>noten.reduce((a,n)=>a+(n.nur?0:1),0);
  function fertig(i,los){
    const n=noten[i],s=z[i];s.fertig=true;s.los=los;
    s.punkte=wertungNote(n,s.druck,los,o,fen(i));if(s.falsch)s.punkte=Math.round(s.punkte*FALSCH_ANTEIL);
    const r=komboSchritt(k,s.punkte,o);k={serie:r.serie,beste:r.beste};
    s.faktor=r.faktor;s.gewertet=r.gewertet;summe+=r.gewertet;if(s.punkte>=o.treffer)getroffen++;fertige++;
    return{i,punkte:s.punkte,faktor:r.faktor,gewertet:r.gewertet,serie:k.serie,verpasst:s.druck==null,falsch:s.falsch||undefined}}
  const R={
    noten,zustand:z,optionen:o,
    /* Das Notenfeld ist um einen weiteren Durchgang gewachsen (selbst spielen im Kreis, durchgangAnhaengen): Zustände ergänzen; Serie und Kombo laufen weiter */
    anhaengen(){while(z.length<noten.length)z.push(leer(noten[z.length]))},
    druck(knopf,t,id){
      let i=zuordnen(noten,z,knopf,t,fen),falsch=null;
      if(i<0&&o.tonhoehe){i=zuordnen(noten,z,knopf,t,fen,true);if(i>=0)falsch=knopf>noten[i].knopf?'hoch':'tief'}   // ein anderer Knopf zur richtigen Zeit
      if(i<0)return{i:-1};
      z[i].druck=t;z[i].falsch=falsch;
      if(noten[i].d<o.kurz)return{i,ereignis:fertig(i,t),falsch};
      offen.set(id,i);return{i,halten:true,falsch}},
    los(id,t){
      if(!offen.has(id))return null;const i=offen.get(id);offen.delete(id);
      return{i,ereignis:fertig(i,t)}},
    zeit(t){
      const aus=[];
      for(let i=0;i<noten.length;i++){
        const s=z[i];if(s.fertig)continue;
        if(s.druck==null){if(t>noten[i].t+fen(i))aus.push(fertig(i,null))}
        else if(t>noten[i].t+noten[i].d+fen(i)){for(const[id,j]of offen)if(j===i)offen.delete(id);aus.push(fertig(i,Number.isFinite(t)?t:null))}}
      return aus},
    ergebnis(){
      const gesamt=anzahl(),d=gesamt?summe/gesamt:0;
      return{getroffen,gesamt,serie:k.beste,aktuelleSerie:k.serie,summe,durchschnitt:d,wert:Math.round(d),geschafft:geschafft(d,o.schwelle),fertig:fertige===gesamt}}};
  return R}
/* Eine ganze Runde aus einer Liste von Eingaben auswerten: [{knopf,druck,los}] (los fehlt oder null: nicht losgelassen) */
function rundeAuswerten(noten,eingaben,opt){
  const R=neueRunde(noten,opt),ereig=[];
  eingaben.forEach((e,idx)=>{ereig.push({t:e.druck,art:0,e,idx});if(e.los!=null)ereig.push({t:e.los,art:1,e,idx})});
  ereig.sort((a,b)=>a.t-b.t||a.art-b.art);
  for(const x of ereig){R.zeit(x.t);if(x.art===0)R.druck(x.e.knopf,x.e.druck,x.idx);else R.los(x.idx,x.e.los)}
  R.zeit(Infinity);return R.ergebnis()}

/* ---------- Uhr (rein) ---------- */
/* Spielzeit 0 = Beginn der Runde = Zeitpunkt „start“ auf der Uhr des AudioContext (currentTime). */
const kontextSpiel=(ctxZeit,start)=>ctxZeit-start;
const spielKontext=(spiel,start)=>start+spiel;
const VERSATZ_MAX=250; // Millisekunden, Grenze des Ausgleichs in beide Richtungen
/* Welche Quelle liefert die Spielzeit? 'kontext': Uhr des AudioContext (Aufnahme als Puffer, falls es eine gibt, nur im Originaltempo, denn ein Puffer senkt beim Verlangsamen die Tonhöhe);
   'element': Audio-Element als Rückfall (langsame Tempi mit Aufnahme, Ladefehler, Kontext nicht aktiv); 'uhr': nur performance.now (ohne AudioContext, ohne Aufnahme).
   o = {kontextLaeuft, aufnahme (Begleitung durch die Aufnahme), rate, puffer (Aufnahme als Puffer vorhanden)} */
function zeitgeberArt(o){
  if(o.aufnahme)return o.kontextLaeuft&&o.puffer&&o.rate>=1?'kontext':'element';
  return o.kontextLaeuft?'kontext':'uhr'}
/* Startwert des Ausgleichs aus der vom Gerät gemeldeten Verzögerung (Sekunden) in ganzen Millisekunden */
function latenzStart(ausgabe,basis){
  const s=Number.isFinite(ausgabe)&&ausgabe>0?ausgabe:Number.isFinite(basis)&&basis>0?basis:0;
  return Math.min(VERSATZ_MAX,Math.max(0,Math.round(s*1000)))}

/* ---------- selbst spielen im Kreis (rein) ---------- */
/* Ton wie im Katalog („f#5“, „bb4“) -> Halbtonzahl (MIDI) */
function tonMidi(ton){
  const m=typeof ton==='string'?ton.match(/^([a-g])([#b]?)(\d)$/):null;
  if(!m)throw new Error('Ungültiger Ton: '+ton);
  return 12*(+m[3]+1)+{c:0,d:2,e:4,f:5,g:7,a:9,b:11}[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)}
/* Grundtempo des Stücks, abgelesen aus den Zeitmarken der Aufnahme: ein Takt in Sekunden */
function grundTakt(e){const t=e.takte||[];if(t.length<2)throw new Error('Zeitmarken der Takte fehlen');return runden(t[1][1]-t[0][1])}
/* Ein Eintrag wie in zeiten.json, aber ohne Aufnahme: Zeiten nur aus dem Katalog (Takt, Achtelwerte) und dem Grundtempo.
   Betonung und Taktnummer kommen aus dem Eintrag e. Der Eintrag deckt genau die Takte, die der Katalog füllt. */
function eAusKatalog(e,kat){
  const{zaehler,achtel:barE}=taktAchtel(kat.takt),bar=grundTakt(e),ach=bar/barE;
  if(kat.takte){   // neue Form: die Takte der Partitur stehen im Katalog, die Zeiten der Töne rechnet rundenNoten aus den Taktzeiten (hier: alle Takte gleich lang)
    const takt0=kat.takte[0],nT=kat.takte[1]-kat.takte[0]+1,zp=zaehlPlan(kat.takt),zz=[];
    for(let k=0;k<nT;k++)for(let z=0;z<zp.schlaege;z++)zz.push([takt0+k,z+1,runden(k*bar+z*bar/zp.schlaege)]);
    return{takt:kat.takt,erster_takt:takt0,letzter_takt:takt0+nT-1,dauer:runden(nT*bar),takte:Array.from({length:nT+1},(_,k)=>[takt0+k,runden(k*bar)]),zaehlzeiten:zz,betont:e.betont||{},melodie:[],stimme:[],tempo:e.tempo}}
  const m0=(e.melodie||[])[0],takt0=m0?m0.takt:ersterTakt(e),e0=m0?Math.round(m0.zz*2):0;
  let pos=e0;const mel=kat.noten.map(([ton,a],i)=>{const n={i,t:runden(pos*ach),d:runden(a*ach*.9),midi:tonMidi(ton),takt:takt0+Math.floor(pos/barE),zz:(pos%barE)/2};pos+=a;return n});
  const nT=Math.ceil(pos/barE),zz=[];
  for(let k=0;k<nT;k++)for(let z=0;z<zaehler;z++)zz.push([takt0+k,z+1,runden(k*bar+z*bar/zaehler)]);
  return{takt:kat.takt,erster_takt:takt0,letzter_takt:takt0+nT-1,dauer:runden(nT*bar),takte:Array.from({length:nT+1},(_,k)=>[takt0+k,runden(k*bar)]),zaehlzeiten:zz,betont:e.betont||{},melodie:mel,stimme:mel,tempo:e.tempo}}
/* Gesamte Runde aus dem ersten Durchgang P: Kopie, in die weitere Durchgänge angehängt werden. Jede Note trägt ihren Durchgang dg. */
function gesamtRunde(P){
  const G=Object.assign({},P,{noten:P.noten.map(n=>Object.assign({},n,{dg:0})),pausen:P.pausen.slice(),ticks:P.ticks.slice(),silben:(P.silben||[]).slice(),taktlinien:P.taktlinien.slice()});
  G.durchgaenge=[{dg:0,start:0,ende:P.ende,rate:P.rate,von:0,bis:P.noten.length}];return G}
/* Durchgang P (mit eigener Zeit ab 0) ohne Lücke hinten anhängen. Gibt die neuen Noten zurück (dieselben Objekte wie in G.noten). */
function durchgangAnhaengen(G,P){
  const off=G.ende,dg=G.durchgaenge.length,von=G.noten.length;
  const neu=P.noten.map((n,k)=>{const x=Object.assign({},n,{t:runden(n.t+off),dg,i:von+k});if(n.von!==undefined)x.von=n.von+von;if(n.vorKopf!==undefined)x.vorKopf=n.vorKopf+von;if(n.lauf)x.lauf={bis:n.lauf.bis+von,n:n.lauf.n};return x});
  G.noten.push(...neu);
  for(const p of P.pausen)G.pausen.push(Object.assign({},p,{t:runden(p.t+off)}));
  for(const k of P.ticks)G.ticks.push(Object.assign({},k,{t:runden(k.t+off)}));
  for(const k of P.silben||[])G.silben.push(Object.assign({},k,{t:runden(k.t+off)}));
  for(const t of P.taktlinien){const u=runden(t+off);if(t>=0&&!G.taktlinien.some(x=>Math.abs(x-u)<1e-6))G.taktlinien.push(u)}
  G.ende=runden(off+P.ende);G.rate=P.rate;
  G.dtMin=Math.min(G.dtMin,P.dtMin);if(P.dtAlle!==undefined)G.dtAlle=Math.min(G.dtAlle===undefined?Infinity:G.dtAlle,P.dtAlle);if(P.laeufe)G.laeufe=(G.laeufe||[]).concat(P.laeufe.map(i=>i+von));
  G.durchgaenge.push({dg,start:off,ende:G.ende,rate:P.rate,von,bis:G.noten.length});
  return neu}
/* Wie viele Noten man in einer Runde drücken muss (ohne Läufe und zweite Köpfe gebundener Töne) */
const druckZahl=R=>R.noten.reduce((a,n)=>a+(n.nur?0:1),0);
/* Ein schnelleres Tempo im Kreis ist nur sinnvoll, solange nicht der größte Teil der Noten zu Läufen verschmilzt: mindestens 60 Prozent der Drücke des ersten Durchgangs müssen bleiben */
const schnellerErlaubt=(neu,erster)=>druckZahl(neu)>=Math.ceil(.6*druckZahl(erster));
/* Wertung eines Durchgangs: Punkte sind der Durchschnitt der gewerteten Noten dieses Durchgangs (wie ergebnis() der ganzen Runde) */
function wertungDurchgang(noten,z,dg,opt){
  const o=Object.assign({},STANDARD,opt||{});let summe=0,gesamt=0,getroffen=0,fertig=0,serie=0,beste=0;
  noten.forEach((n,i)=>{
    if((n.dg||0)!==dg||n.nur)return;gesamt++;const s=z[i];if(!s.fertig)return;
    fertig++;summe+=s.gewertet;if(s.punkte>=o.treffer){getroffen++;serie++;beste=Math.max(beste,serie)}else serie=0});
  const d=gesamt?summe/gesamt:0;
  return{gesamt,fertig,getroffen,serie:beste,summe,durchschnitt:d,wert:Math.round(d),mittelFertig:fertig?summe/fertig:0,geschafft:geschafft(d,o.schwelle),alle:fertig===gesamt}}
/* Feinere Tempostufen für selbst spielen: nichts wird gestreckt, jedes Tempo klingt sauber */
const SELBST_RATEN=[.6,.7,.8,.9,1,1.1,1.2,1.3];
const stufeSchneller=rate=>{const r=SELBST_RATEN.find(x=>x>rate+1e-9);return r===undefined?rate:r};
const tempoName=rate=>TEMPO_FOLGE.find(k=>Math.abs(TEMPI[k].rate-rate)<1e-9)||'t'+Math.round(rate*100);
/* Ein Durchgang war gut genug für die nächste Stufe: genug Noten sind beurteilt, ihr Durchschnitt erreicht die Aufstiegsschwelle; o.halten schaltet es ab */
function schnellerWerden(w,opt){
  const o=Object.assign({},STANDARD,opt||{});
  return !o.halten&&w.gesamt>0&&w.fertig>=Math.ceil(w.gesamt/2)&&w.mittelFertig>=o.schwelle}
/* Zeit (ab Beginn des Durchgangs), zu der über das Tempo des nächsten entschieden wird: nicht vor 60 Prozent, und bevor dessen Noten ins Bild laufen (sicht = Sekunden, die man vorausschaut) */
const entscheidungsZeit=(dauer,sicht)=>Math.max(dauer-sicht,.6*dauer);
/* Zahl der Eingaben je beendetem Durchgang; endet der letzte ohne Eingabe, hört das Spiel von selbst auf */
const leerlauf=eingaben=>eingaben.length>0&&eingaben[eingaben.length-1]===0;

/* ---------- Einmessen durch Mitzählen (rein) ---------- */
const AUSREISSER=120,STREUUNG_MAX=60,TIPPER_MIN=3; // Millisekunden und Zahl
const begrenzen=ms=>Math.min(VERSATZ_MAX,Math.max(-VERSATZ_MAX,Math.round(ms)));
const median=l=>{const s=l.slice().sort((a,b)=>a-b),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
/* Versatz des Geräts (Verzögerung von Ton, Anzeige und Reaktion) aus den Tippern des Kindes zu den Zählzeiten (alles in Sekunden, Spielzeit):
   Jede Zählzeit nimmt den nächsten freien Tipper in ihrem Fenster (halber Abstand der Zählzeiten, höchstens 0,35 s). Versatz = Median der Abweichungen in Millisekunden;
   Abweichungen mehr als 120 ms vom Median zählen nicht; es müssen mindestens drei übrig sein, und ihre mittlere Abweichung vom Median darf höchstens 60 ms sein.
   Rückgabe {versatz (ms, auf ±250 begrenzt, oder null), grund, n}. */
function versatzAusTippern(tipper,soll){
  const abst=soll.length>1?median(soll.slice(1).map((t,i)=>t-soll[i])):1,fenster=Math.min(.35,abst/2),frei=tipper.slice(),d=[];
  for(const z of soll){let b=-1,bd=Infinity;frei.forEach((t,i)=>{const x=Math.abs(t-z);if(x<=fenster&&x<bd){bd=x;b=i}});if(b>=0){d.push((frei[b]-z)*1000);frei.splice(b,1)}}
  return versatzAusAbweichungen(d)}
/* Die Regel selbst: d = Abweichungen (Druck minus Schlag) in Millisekunden, o.mindest = wie viele nötig sind (Standard 3). Dieselbe Regel für das Mitzählen und das Einstimmen. */
function versatzAusAbweichungen(d,o){
  const min=(o&&o.mindest)||TIPPER_MIN;
  if(d.length<min)return{versatz:null,grund:'zu wenige',n:d.length};
  let m=median(d);const gut=d.filter(x=>Math.abs(x-m)<=AUSREISSER);
  if(gut.length<min)return{versatz:null,grund:'zu wenige',n:gut.length};
  m=median(gut);
  if(durchschnitt(gut.map(x=>Math.abs(x-m)))>STREUUNG_MAX)return{versatz:null,grund:'ungleichmäßig',n:gut.length};
  return{versatz:begrenzen(m),grund:'',n:gut.length}}
/* Gleitend nachführen: neuer Wert zu einem Drittel, alter zu zwei Dritteln (der erste Wert gilt ganz); ohne neue Messung bleibt der alte */
function versatzNachfuehren(alt,neu){
  const hat=Number.isFinite(alt),neuOk=Number.isFinite(neu);
  if(!neuOk)return hat?begrenzen(alt):null;
  return hat?begrenzen(alt*2/3+neu/3):begrenzen(neu)}
/* Fenster des Mitzählens: der zweite Vorlauftakt (Zählzeiten soll) und eine halbe Zählzeit davor und danach; was dort getippt wird, zählt nicht als Note */
function mitzaehlFenster(R){
  const soll=R.vorTicks.slice(-R.zaehler).map(k=>k.t),halb=R.vor/R.zaehler/2;
  return{soll,von:soll[0]-halb,bis:soll[soll.length-1]+halb}}

/* ---------- Starttempo (rein) ---------- */
const ZIEL_EINSAETZE=1; // Einsätze je Sekunde, bei denen ein Kind in Ruhe mitkommt
/* Einsätze (Noten) je Sekunde einer Runde bei ihrem Tempo */
const einsaetzeJeSekunde=R=>R.ende>0?R.noten.filter(n=>!n.nur).length/R.ende:0;   // Drücke je Sekunde: was sich selbst spielt, zählt nicht
/* Tempostufe, bei der die Einsätze je Sekunde dem Ziel am nächsten kommen (dichte100: Einsätze je Sekunde im Originaltempo); bei Gleichstand das schnellere */
function empfohlenesTempo(dichte100,ziel){
  const z=ziel>0?ziel:ZIEL_EINSAETZE;let best=null,bd=Infinity;
  for(const k of[...TEMPO_FOLGE].reverse()){const d=Math.abs(Math.log(Math.max(1e-6,dichte100)*TEMPI[k].rate/z));if(d<bd-1e-9){bd=d;best=k}}
  return best}
/* Starttempo für ein Instrument in einem Stück: nach der Dichte der Drücke je Sekunde (ersten acht Takte, bei einer Fassung mit Takten der Partitur die ganze Fassung) bei jedem Tempo.
   Es wird je Tempo gerechnet, weil die Läufe vom Tempo abhängen (was sich selbst spielt, zählt nicht): eine Profi-Fassung mit schnellen Noten bekommt so ein ruhigeres Tempo als die einfache. */
function startTempo(e,kat,inst,kreuze){
  let best=null,bd=Infinity;
  for(const k of[...TEMPO_FOLGE].reverse()){
    const R=rundenNoten(e,{instrument:inst,takte:kat&&kat.takte?99:8,rate:TEMPI[k].rate,katalog:kat,kreuze});
    const d=Math.abs(Math.log(Math.max(1e-6,einsaetzeJeSekunde(R))/ZIEL_EINSAETZE));
    if(d<bd-1e-9){bd=d;best=k}}
  return best}

/* ---------- Einstimmen und Kennenlernen (rein; nur die Werkstatt schaltet beide ein, Entscheidung vom 18.12.2026 in docs/entscheidungen.md) ---------- */
/* Einstimmen: ruhiger Schlag (Sekunden je Schlag), ein Platz dauert zwei Schläge: der Knopf blinkt auf dem ersten, das Kind drückt auf dem zweiten.
   Ein Druck zählt von 0,3 Schlägen vor bis 0,5 Schläge nach dem Schlag (die Fenster sind weit, weil Geräte bis 250 ms spät klingen). */
const EINSTIMM={schlag:.8,vor:.3,nach:.5,vorzaehlen:3,mindest:3};
/* Reihenfolge der Knöpfe: von tief nach hoch je einmal (n Tonknöpfe); ein Knopf viermal; Tamburin Rassel und Schlag je zweimal; mindest: so oft wiederholen, bis es mindestens so viele Plätze sind (0: wie vorgegeben) */
function einstimmReihe(inst,n,mindest){
  let r;
  if(grundInstrument(inst)==='tamburin')r=[0,0,1,1];
  else if(!(n>1))r=[0,0,0,0];
  else r=Array.from({length:n},(_,i)=>i);
  const l=r.slice();while(mindest>0&&l.length<mindest)l.push(r[l.length%r.length]);
  return l}
function einstimmenNeu(reihe,o){return{reihe:reihe.slice(),schlag:(o&&o.schlag)||EINSTIMM.schlag,pos:0,b0:0,abw:[],verpasst:0,fertig:false}}
/* Zeit (Sekunden ab dem Schlag 0) des Schlags, auf dem gedrückt werden soll */
const einstimmenDruckZeit=z=>(z.b0+1)*z.schlag;
/* Ein Druck zur Zeit t: 'frei' (außerhalb des Fensters, zählt nicht), 'ok' (richtiger Knopf, Abweichung in ms), 'falsch' (anderer Knopf: der Platz wird übersprungen, ein Takt Pause, derselbe Ton noch einmal) */
function einstimmenDruck(z,knopf,t){
  if(z.fertig)return{z,art:'frei'};
  const tp=einstimmenDruckZeit(z),d=t-tp;
  if(d<-EINSTIMM.vor*z.schlag||d>EINSTIMM.nach*z.schlag)return{z,art:'frei'};
  if(knopf!==z.reihe[z.pos])return{z:Object.assign({},z,{b0:z.b0+4,verpasst:z.verpasst+1}),art:'falsch'};
  const n=Object.assign({},z,{abw:z.abw.concat(runden(d*1000)),pos:z.pos+1,b0:z.b0+2});n.fertig=n.pos>=n.reihe.length;
  return{z:n,art:'ok',abw:runden(d*1000)}}
/* Zeit vergeht: kam im Fenster kein Druck, ist der Platz verpasst (ein Takt Pause, derselbe Ton noch einmal) */
function einstimmenZeit(z,t){
  if(!z.fertig&&t>einstimmenDruckZeit(z)+EINSTIMM.nach*z.schlag)return{z:Object.assign({},z,{b0:z.b0+4,verpasst:z.verpasst+1}),art:'verpasst'};
  return{z,art:null}}
/* Was zur Zeit t (ohne Verzögerung des Geräts) zu sehen ist: Zahl beim Vorzählen, leuchtender Knopf, blinkt (der Schlag vor dem Druck), jetzt (der Schlag zum Drücken) */
function einstimmenAnzeige(z,t){
  const P=z.schlag,b=Math.floor(t/P+1e-9);
  if(b<0)return{vor:b>=-EINSTIMM.vorzaehlen?-b:0,knopf:-1,blinkt:false,jetzt:false,schlag:b};
  if(z.fertig||t<z.b0*P)return{vor:0,knopf:-1,blinkt:false,jetzt:false,schlag:b};
  return{vor:0,knopf:z.reihe[z.pos],blinkt:t<(z.b0+1)*P,jetzt:t>=(z.b0+1)*P,schlag:b}}
/* Neue Verzögerung aus den Abweichungen eines Einstimmens: gleichmäßige Drücke ersetzen den alten Wert ganz (es war ein eigens ruhig gespielter Versuch), sonst bleibt er.
   Rückgabe {wert (ms oder null), uebernommen, grund}. o.mindest: wie viele brauchbare Drücke nötig sind (Standard 3). */
function einstimmenErgebnis(abw,alt,o){
  const r=versatzAusAbweichungen(abw,o);
  if(r.versatz===null)return{wert:Number.isFinite(alt)?begrenzen(alt):null,uebernommen:false,grund:r.grund};
  return{wert:r.versatz,uebernommen:true,grund:''}}

/* Kennenlernen: Reihenfolge der Töne, die abgefragt werden (Beutel: jeder Ton einmal, dann neu gemischt; der erste ist nie der letzte des vorigen Beutels). zufall: Funktion 0 bis <1 */
function kennenBeutel(n,zufall,letzter){
  const l=Array.from({length:n},(_,i)=>i);
  for(let i=n-1;i>0;i--){const j=Math.floor(zufall()*(i+1));[l[i],l[j]]=[l[j],l[i]]}
  if(n>1&&l[0]===letzter){const j=1+Math.floor(zufall()*(n-1));[l[0],l[j]]=[l[j],l[0]]}
  return l}
/* Wie lange das Kind einen Knopf hält: kurz bis 0,4 s, lang ab 1 s; dazwischen weder noch (die Note bleibt stehen, es geht weiter, wenn es passt) */
const KURZ_MAX=.4,LANG_MIN=1;
const haltenPasst=(ziel,dauer)=>ziel==='kurz'?dauer<=KURZ_MAX:dauer>=LANG_MIN;
/* Ablauf vor dem Spiel: Angebot (nur beim ersten Mal je Instrument und Stufe), Kennenlernen, Einstimmen, Bereit („Los“, daneben „Erst üben“), Spiel.
   Ablauf z = {phase, eingestimmt}; das Stück beginnt nie von selbst: nur das Ereignis 'los' aus 'bereit' führt in 'spiel'. */
const ablaufStart=angeboten=>({phase:angeboten?'einstimmen':'angebot',eingestimmt:false});
function ablaufSchritt(z,ereignis){
  const p=z.phase;
  if(p==='angebot'&&ereignis==='kennenlernen')return Object.assign({},z,{phase:'kennen'});
  if(p==='angebot'&&ereignis==='gleich')return Object.assign({},z,{phase:'einstimmen'});
  if(p==='kennen'&&ereignis==='los')return Object.assign({},z,{phase:z.eingestimmt?'bereit':'einstimmen'});
  if(p==='einstimmen'&&ereignis==='fertig')return{phase:'bereit',eingestimmt:true};
  if(p==='bereit'&&ereignis==='ueben')return Object.assign({},z,{phase:'kennen'});
  if(p==='bereit'&&ereignis==='los')return Object.assign({},z,{phase:'spiel'});
  return z}
/* Die Frage nach einer Minute: höchstens zweimal (nach „Noch üben“ nach einer weiteren Minute noch einmal), nie öfter. t in Sekunden. */
const frageNeu=(t,dauer)=>({seit:t,dauer:dauer>0?dauer:60,gefragt:0,offen:false});
const frageFaellig=(f,t)=>!f.offen&&f.gefragt<2&&t-f.seit>=f.dauer;
const frageStellen=f=>Object.assign({},f,{offen:true,gefragt:f.gefragt+1});
const frageBeantwortet=(f,t)=>Object.assign({},f,{offen:false,seit:t});
/* Merkzeichen je Instrument und Stufe im Speicher der Werkstatt: kennen (Angebot gemacht), einstimmen (Zähler je Instrument), oboe (das a schon gehört) */
const kennenSchluessel=(inst,stufe)=>inst+'|s'+(stufe>1?stufe:1);
const kennenAngeboten=(sp,inst,stufe)=>!!(sp.kennen&&sp.kennen[kennenSchluessel(inst,stufe)]);
function kennenMerken(sp,inst,stufe){(sp.kennen=sp.kennen||{})[kennenSchluessel(inst,stufe)]=true;return sp}
const einstimmenAnzahl=(sp,inst)=>(sp.einstimmen&&sp.einstimmen[inst])|0;
function einstimmenZaehlen(sp,inst){(sp.einstimmen=sp.einstimmen||{})[inst]=einstimmenAnzahl(sp,inst)+1;return sp}
function alleVergessen(sp){delete sp.kennen;delete sp.einstimmen;delete sp.oboe;delete sp.versatz;return sp}
/* Wörter und Sätze von Pip (nur Text, ungesprochen) */
const AKKUSATIV={floete:'die Flöte',harfe:'die Harfe',klavier:'das Klavier',glockenspiel:'das Glockenspiel',celesta:'die Celesta',kontrabass:'den Kontrabass',triangel:'die Triangel',tamburin:'das Tamburin',kleinetrommel:'die Kleine Trommel',drehorgel:'die Drehorgel',becken:'das Becken'};
const schlagwerk=inst=>grundInstrument(inst)!=='floete';
const einstimmWort=inst=>schlagwerk(inst)?'Einspielen':'Einstimmen';
const tonSprech=name=>/′/.test(name)?'hohe '+name.replace(/′/g,''):name;
const PIP={
  angebot:inst=>`Möchtest du ${AKKUSATIV[inst]||'das Instrument'} erst kennenlernen?`,
  frei:inst=>grundInstrument(inst)==='tamburin'?'Probier beide Knöpfe aus.':!melodisch(inst)?'Probier den Knopf aus.':hatTonhoehen(inst)?'Probier die Knöpfe aus: Jeder hat seine Note.':'Probier den Knopf aus: kurz drücken, lang halten.',
  zielTon:name=>`Spiel mir das ${tonSprech(name)}.`,
  zielKnopf:(inst,knopf,ziel)=>melodisch(inst)?(ziel==='lang'?'Halte den Knopf lang.':'Drück ihn kurz.'):grundInstrument(inst)==='tamburin'?(knopf?'Schlag zu!':'Rassel mal!'):'Schlag einmal an.',
  fein:'Fein!',
  minute:'Das klappt schon gut. Wollen wir es mit der Musik versuchen?',
  rahmen:inst=>schlagwerk(inst)?'Vor dem Konzert spielt sich das Schlagwerk ein. Wenn dein Knopf blinkt, drück ihn auf den nächsten Schlag.':'Vor dem Konzert stimmt sich das Orchester ein. Die Oboe gibt den Ton a an. Dann sind wir dran: Wenn dein Knopf blinkt, drück ihn auf den nächsten Schlag.',
  rahmenKurz:inst=>schlagwerk(inst)?'Wir spielen uns ein: Wenn dein Knopf blinkt, drück ihn auf den nächsten Schlag.':'Wir stimmen uns ein: Wenn dein Knopf blinkt, drück ihn auf den nächsten Schlag.',
  vorzaehlen:'Ich zähle vor.',
  fertig:inst=>schlagwerk(inst)?'Das Schlagwerk ist eingespielt.':'Das Orchester ist eingestimmt.',
  bereit:'Alles bereit. Wenn du magst, geht es los.',
  /* Kurbeln im Takt (Drehorgel), nur Text, ungesprochen */
  kurbel:{
    zeigt:'Ich dreh die Kurbel einmal rundherum: EINS, zwei, drei, vier.',
    frei:'Jetzt du! Drück die Knöpfe der Reihe nach, wie die Kurbel läuft.',
    fein:'Fein! Einmal rundherum. Wollen wir es mit der Musik versuchen?',
    rahmen:'Vor dem Konzert kurbelt sich die Drehorgel ein. Ich zähle vor, dann drückst du bei jedem Schlag den Knopf, auf den der Punkt zeigt.',
    rahmenKurz:'Wir kurbeln uns ein: Drück den Knopf mit dem Punkt im Takt.',
    fertig:'Die Drehorgel ist eingekurbelt.',
    startFolgt:'Drück oben, das ist die EINS. Dann spielt die Orgel, so lange du kurbelst.',
    wartet:'Die Orgel wartet auf deine Kurbel.',
    startFest:'Ich zähle vor, dann kurbelst du mit der Musik mit.',
    lauf:'Kurbel im Takt: EINS, zwei, drei, vier.',
    ende:'Geschafft! Die Drehorgel hat zu Ende gespielt.'}};

/* ---------- Kurbeln im Takt (Drehorgel; rein) ----------
   Entscheidung vom 18.12.2026 (docs/entscheidungen.md): Die Drehorgel ist kein Melodieinstrument, das Kind hält den Takt. Vier Knöpfe sind die vier Stellungen der Kurbel
   (0 oben, 1 links, 2 unten, 3 rechts); der Reihe nach gedrückt ergeben sie eine Umdrehung = einen Takt mit vier Zählzeiten, „EINS, zwei, drei, vier“, die Eins immer oben.
   Zwei Arten: 'folgt' (die Musik folgt dem Kurbeln, wie bei einer echten Drehorgel: Abspielrate aus den Abständen der Drücke, die Tonhöhe geht mit) und
   'fest' (die Musik läuft im festen Tempo, gewertet wird, wie nah jeder Druck am Schlag liegt). Kein Scheitern: nichts davon bestraft; es gibt nur Takte, die sauber waren. */
const KURBEL_POS=['oben','links','unten','rechts'];
const KURBEL_WORT=['EINS','zwei','drei','vier'];
const KURBEL_RICHTUNG={gegen:{name:'oben, links, unten, rechts',reihe:[0,1,2,3]},mit:{name:'oben, rechts, unten, links',reihe:[0,3,2,1]}};
const KURBEL_STUFEN=[{nr:1,name:'Mit Zählhilfe',hilfe:'Zahlen auf den Knöpfen, ein Lichtpunkt zeigt den nächsten Knopf, ein Klick zählt mit'},
  {nr:2,name:'Nur die Eins',hilfe:'Nur die Eins ist zu sehen und zu hören'},{nr:3,name:'Nur die Musik',hilfe:'Keine Hilfe zu sehen: Du hörst nur die Musik'},{nr:4,name:'Schneller',hilfe:'Wie Stufe 3, aber ein Viertel schneller'}];
const kurbelStufeWahl=n=>Number.isInteger(n)&&n>=1&&n<=KURBEL_STUFEN.length?n:1;
/* Was eine Stufe zeigt: zahlen (Zahlen auf den Knöpfen und in der Mitte), licht (Punkt oder Ring zum nächsten Knopf), klick (alle Schläge, bei Stufe 2 nur die Eins), eins (die Eins ist hervorgehoben), tempo (Faktor zum gewählten Tempo) */
function kurbelStufeAnzeige(n){n=kurbelStufeWahl(n);return{zahlen:n===1,licht:n===1,klick:n===1?'alle':n===2?'eins':'kein',eins:n<=2,tempo:n===4?1.25:1}}
/* Wie gezählt wird: aus dem Takt des Stücks (zeiten.json: '4/4' Marsch, '2/4' Trepak). Viervierteltakt: ein Schlag je Viertelumdrehung, ein Takt = eine Umdrehung.
   Zweivierteltakt: modus 'halb' (eine halbe Umdrehung je Schlag: Eins oben, Zwei unten, ein Takt = eine Umdrehung, nur zwei Knöpfe) oder 'zwei' (zwei Takte je Umdrehung, alle vier Knöpfe, die Eins des zweiten Takts liegt unten). */
function kurbelPlan(takt,modus){
  const z=+(String(takt).split('/')[0])||4;
  if(z===2)return modus==='zwei'?{proTakt:2,schritt:1,knoepfe:[0,1,2,3],takteJeUmdrehung:2}:{proTakt:2,schritt:2,knoepfe:[0,2],takteJeUmdrehung:1};
  return{proTakt:4,schritt:1,knoepfe:[0,1,2,3],takteJeUmdrehung:1}}
/* Knopf (Stellung) zum Schlag k (0 = erste Eins; negative k zählen zurück, für das Vorzählen) */
function kurbelKnopf(k,plan,richtung){
  const r=(KURBEL_RICHTUNG[richtung]||KURBEL_RICHTUNG.gegen).reihe,s=(((k*plan.schritt)%4)+4)%4;
  return r[s]}
const kurbelZahl=(k,plan)=>(((k%plan.proTakt)+plan.proTakt)%plan.proTakt)+1;
/* Winkel der Kurbel in Grad (0 = rechts, 90 = unten, y nach unten wie auf der Zeichenfläche) für eine Stellung */
const kurbelWinkel=knopf=>[-90,180,90,0][knopf];
/* Welche Zählzeit (1 bis proTakt) sagt ein Knopf? 0: der Knopf gehört in diesem Zählen nicht zur Umdrehung (Trepak mit halber Umdrehung je Schlag: links und rechts) */
function kurbelZahlVonKnopf(knopf,plan,richtung){
  for(let k=0;k<plan.knoepfe.length;k++)if(kurbelKnopf(k,plan,richtung)===knopf)return kurbelZahl(k,plan);
  return 0}
/* Um wie viele Grad (positiv: im Uhrzeigersinn, negativ: dagegen) dreht sich die Kurbel von der Stellung des Winkels cur zur Stellung knopf, in Drehrichtung der Reihenfolge (0 bis unter eine Umdrehung) */
function kurbelDrehung(cur,knopf,richtung){
  const mit=richtung==='mit',w=kurbelWinkel(knopf);
  let d=(((w-cur)%360)+360)%360;if(Math.abs(d-360)<1e-9)d=0;
  return mit?d:(d===0?0:d-360)}
/* Der Eins am nächsten liegender Schlag zu k (bei Gleichstand der spätere) */
const kurbelNaechsteEins=(k,plan)=>Math.round(k/plan.proTakt+1e-9)*plan.proTakt;
/* Der Schlag k' mit der Zählzeit 1 und dem Knopf knopf, der k am nächsten liegt (bei Gleichstand der spätere); null, wenn der Knopf keine Eins trägt */
function kurbelEinsFuer(knopf,k,plan,richtung){
  let b=null;
  for(let d=-plan.knoepfe.length;d<=plan.knoepfe.length;d++){const j=k+d;if(j>=0&&kurbelZahl(j,plan)===1&&kurbelKnopf(j,plan,richtung)===knopf&&(b===null||Math.abs(j-k)<=Math.abs(b-k)))b=j}
  return b}
/* Ein Druck gegen den erwarteten Schlag k: 'ok' (richtiger Knopf), 'eins' (der Knopf der Eins: man findet mit ihr wieder hinein, der Zähler springt zur nächsten Eins), 'falsch' (die Kurbel ruckt, der Zähler bleibt) */
function kurbelDruckArt(knopf,k,plan,richtung){
  if(knopf===kurbelKnopf(k,plan,richtung))return{art:'ok',k};
  const e=kurbelEinsFuer(knopf,k,plan,richtung);
  if(e!==null)return{art:'eins',k:e};
  return{art:'falsch',k}}

/* --- Art 'folgt': Abspielrate aus den Drücken --- */
const KURBEL_STEHEN=2.2;   // nach so vielen Abständen ohne Druck steht die Musik; ab dem ersten überfälligen Schlag läuft sie langsamer und tiefer aus
/* Grenzen der Abspielrate (Verhältnis zur Aufnahme) und Gewicht des neuesten Abstands in der Glättung: leiern 0 (sanft) bis 1 (stark) */
const kurbelGrenzen=leiern=>{const l=Math.min(1,Math.max(0,leiern));return{min:runden(1-(.15+.35*l)),max:runden(1+(.15+.35*l))}};
const kurbelGewicht=leiern=>runden(.3+.5*Math.min(1,Math.max(0,leiern)));
/* Zustand: irec = Abstand der Schläge in der Aufnahme (s), ziel = Abstand im gewählten Tempo (s), glatt = geglätteter Abstand der Drücke (s), letzter = Zeit des letzten Drucks (s) */
const kurbelNeu=o=>({irec:o.irec,ziel:o.ziel,leiern:o.leiern===undefined?.5:o.leiern,glatt:null,letzter:null,n:0,lauf:0});
/* Ein Druck zur Zeit t. Nach langem Stehen (mehr als KURBEL_STEHEN Abstände) beginnt ein neuer Lauf: der erste Abstand danach zählt nicht, die Musik setzt im Zieltempo ein. */
function kurbelDruck(z,t){
  const I=z.glatt||z.ziel,n=Object.assign({},z);
  if(z.letzter===null){n.lauf=z.lauf+1;n.n=1;n.glatt=null}
  else if(t-z.letzter>KURBEL_STEHEN*I){n.lauf=z.lauf+1;n.n=1;n.glatt=null}
  else{
    const d=Math.min(z.ziel*4,Math.max(z.ziel*.25,t-z.letzter));
    n.glatt=z.glatt===null?d:z.glatt+kurbelGewicht(z.leiern)*(d-z.glatt);n.n=z.n+1}
  n.letzter=t;return n}
/* Wie viel von der Rate noch da ist: 1, solange der nächste Druck nicht überfällig ist, danach linear bis 0 bei KURBEL_STEHEN Abständen (die Musik läuft aus) */
function kurbelFaktor(z,t){
  if(z.letzter===null)return 0;
  const I=z.glatt||z.ziel,el=t-z.letzter;
  return el<=I?1:Math.max(0,(KURBEL_STEHEN-el/I)/(KURBEL_STEHEN-1))}
/* Abspielrate zur Zeit t (1 = Aufnahme im Originaltempo; 0 = steht). Die Tonhöhe geht mit der Rate mit, wie bei einer Drehorgel oder einer Schallplatte. */
function kurbelRate(z,t){
  if(z.letzter===null)return 0;
  const I=z.glatt||z.ziel,g=kurbelGrenzen(z.leiern),r=Math.min(g.max,Math.max(g.min,z.irec/I));
  return runden(r*kurbelFaktor(z,t))}
/* Stellung der Musik in Schlägen (Bruchzahl) aus der Stelle in der Aufnahme: bt = Zeiten der Schläge in der Aufnahme; vor dem ersten und nach dem letzten wird fortgesetzt */
function kurbelSchlagPos(bt,pos){
  const n=bt.length;if(n<2)return 0;
  if(pos<=bt[0])return(pos-bt[0])/(bt[1]-bt[0]);
  if(pos>=bt[n-1])return n-1+(pos-bt[n-1])/(bt[n-1]-bt[n-2]);
  let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(bt[m]<=pos)lo=m;else hi=m}
  return lo+(pos-bt[lo])/(bt[hi]-bt[lo])}
/* Gegenstück: Stelle in der Aufnahme (s) zum Schlag b (Bruchzahl) */
function kurbelPosVonSchlag(bt,b){
  const n=bt.length;if(n<2)return 0;
  if(b<=0)return bt[0]+b*(bt[1]-bt[0]);
  if(b>=n-1)return bt[n-1]+(b-(n-1))*(bt[n-1]-bt[n-2]);
  const i=Math.floor(b);return bt[i]+(b-i)*(bt[i+1]-bt[i])}
/* Die Musik hängt an der Kurbel: Nach dem Druck auf den Schlag k (zuletzt) soll sie bei k + vergangene Zeit/Abstand stehen (nie über den nächsten Schlag hinaus). Rückgabe: Fehler in Schlägen (soll minus ist) */
const kurbelPhasenFehler=(k,seit,I,schlagPos)=>k+Math.min(1,Math.max(0,seit/I))-schlagPos;
const KURBEL_SPRUNG=.9;   // Schläge Abweichung, ab denen die Musik an die Stelle der Kurbel springt, statt nachzuregeln
/* Rate mit sanfter Korrektur zur Kurbel hin (höchstens ±20 Prozent); r = 0 bleibt 0 */
const kurbelNachgeregelt=(r,fehler)=>r>0?runden(r*(1+Math.min(.2,Math.max(-.2,.5*fehler)))):0;
/* Die Rate läuft nicht sprunghaft, sondern nähert sich dem Ziel (Zeitkonstante tau, wie AudioParam.setTargetAtTime); Stelle (Aufnahmesekunden) und Rate nach dt Sekunden */
function kurbelFortschritt(pos,r0,ziel,dt,tau){
  const e=Math.exp(-dt/tau);
  return{pos:pos+ziel*dt+(r0-ziel)*tau*(1-e),r:ziel+(r0-ziel)*e}}
/* Saubere Takte der Art 'folgt': ein Takt ist sauber, wenn jeder Abstand zwischen den Drücken des Takts (samt dem Abstand zur Eins hin) höchstens toleranz (Anteil) vom Zielabstand abweicht und kein falscher Knopf dazwischen war.
   Das sind Takte, die gleichmäßig und nah am Zieltempo gekurbelt wurden; alles andere wird nicht gezählt und nicht kommentiert. */
const sauberNeu=(plan,o)=>({proTakt:plan.proTakt,ziel:o.ziel,tol:o.toleranz===undefined?.25:o.toleranz,ok:true,takte:0,sauber:0,serie:0,beste:0,letzter:null,bar:-1});
const abstandPasst=(s,d)=>d===null||Math.abs(d/s.ziel-1)<=s.tol;
/* Ein richtiger Druck auf den Schlag k, d = Abstand zum vorigen Druck (jeder Druck, auch ein falscher) oder null (Beginn eines Laufs). Rückgabe {s, takt: null | {m, sauber}} */
function sauberDruck(s,k,d){
  const n=Object.assign({},s),j=((k%s.proTakt)+s.proTakt)%s.proTakt;
  if(j===0){n.ok=abstandPasst(s,d);n.bar=Math.floor(k/s.proTakt)}else n.ok=s.ok&&abstandPasst(s,d)&&k>=1&&(s.bar===Math.floor(k/s.proTakt));
  if(j===s.proTakt-1){
    n.takte=s.takte+1;const sauber=n.ok;
    if(sauber){n.sauber=s.sauber+1;n.serie=s.serie+1;n.beste=Math.max(s.beste,n.serie)}else n.serie=0;
    n.ok=true;n.bar=-1;return{s:n,takt:{m:Math.floor(k/s.proTakt),sauber}}}
  return{s:n,takt:null}}
/* Ein falscher Knopf oder ein Sprung der Zählung verdirbt den Takt, der gerade läuft */
const sauberVerdorben=s=>Object.assign({},s,{ok:false});

/* --- Art 'fest': die Musik läuft im festen Tempo, die Drücke werden gegen die Schläge gewertet --- */
/* Fenster um einen Schlag (Sekunden, Spielzeit): höchstens 0,3 s, höchstens 45 Prozent des Abstands; sauber: höchstens 0,2 s und 35 Prozent */
const festFenster=I=>runden(Math.min(.3,.45*I));
const festSauber=I=>runden(Math.min(.2,.35*I));
/* beats: Zeiten der Schläge (Spielzeit, s), plan wie kurbelPlan, richtung, I: Abstand der Schläge */
function festNeu(beats,plan,richtung,I){
  return{beats:beats.slice(),plan,richtung,fenster:festFenster(I),sauber:festSauber(I),druck:beats.map(()=>null),fertig:beats.map(()=>false),
    takte:0,saubere:0,serie:0,beste:0}}
/* Ein Druck zur Zeit t: nimmt den nächsten Schlag ohne Druck im Fenster. Rückgabe {z, art:'treffer'|'frei', k, abw (s), richtig, punkte} */
function festDruck(z,knopf,t){
  let b=-1,bd=Infinity;
  z.beats.forEach((bt,k)=>{if(z.druck[k]||z.fertig[k])return;const d=Math.abs(t-bt);if(d<=z.fenster&&d<bd){bd=d;b=k}});
  if(b<0)return{z,art:'frei'};
  const richtig=knopf===kurbelKnopf(b,z.plan,z.richtung),abw=runden(t-z.beats[b]),n=Object.assign({},z,{druck:z.druck.slice()});
  n.druck[b]={knopf,abw,richtig};
  return{z:n,art:'treffer',k:b,abw,richtig,punkte:einsatzPunkte(abw,z.fenster)}}
/* Zeit vergeht: Schläge, deren Fenster vorbei ist, sind abgeschlossen; ist damit ein Takt voll, steht sein Ergebnis in takte (Liste {m, sauber}) */
function festZeit(z,t){
  const n=Object.assign({},z,{fertig:z.fertig.slice()}),takte=[],P=z.plan.proTakt;
  for(let k=0;k<z.beats.length;k++){
    if(n.fertig[k]||t<=z.beats[k]+z.fenster)continue;
    n.fertig[k]=true;
    if(k%P===P-1){
      let ok=true;for(let i=k-P+1;i<=k;i++){const d=n.druck[i];if(!d||!d.richtig||Math.abs(d.abw)>z.sauber){ok=false;break}}
      n.takte++;if(ok){n.saubere++;n.serie++;n.beste=Math.max(n.beste,n.serie)}else n.serie=0;
      takte.push({m:Math.floor(k/P),sauber:ok})}}
  return{z:n,takte}}

/* --- Einkurbeln: vier bis acht Schläge im Takt, daraus die Verzögerung des Geräts (wie das Einstimmen der anderen Instrumente) --- */
const EINKURBELN={schlag:.6,vorzaehlen:4,schlaege:8,mindest:3};
function einkurbelnNeu(plan,richtung,o){
  const P=(o&&o.schlag)||EINKURBELN.schlag,n=(o&&o.schlaege)||EINKURBELN.schlaege;
  return{plan,richtung,schlag:P,n,genommen:Array(n).fill(false),abw:[],fertig:false}}
/* Ein Druck zur Zeit t (Sekunden ab dem ersten Schlag): der richtige Knopf auf einem freien Schlag im Fenster (0,5 Schläge) zählt, jeder andere nicht (ohne Folgen) */
function einkurbelnDruck(z,knopf,t){
  if(z.fertig)return{z,art:'frei'};
  const f=z.schlag*.5;let b=-1,bd=Infinity;
  for(let k=0;k<z.n;k++){if(z.genommen[k])continue;const d=Math.abs(t-k*z.schlag);if(d<=f&&d<bd){bd=d;b=k}}
  if(b<0)return{z,art:'frei'};
  if(knopf!==kurbelKnopf(b,z.plan,z.richtung))return{z,art:'falsch'};
  const n=Object.assign({},z,{genommen:z.genommen.slice(),abw:z.abw.concat(runden((t-b*z.schlag)*1000))});n.genommen[b]=true;
  return{z:n,art:'ok',k:b,abw:runden((t-b*z.schlag)*1000)}}
/* Zeit vergeht: nach dem letzten Schlag und dem halben Fenster ist es vorbei */
function einkurbelnZeit(z,t){return z.fertig||t<=(z.n-1)*z.schlag+z.schlag*.5?z:Object.assign({},z,{fertig:true})}
/* Was der Einkurbeln-Zeiger zeigt: t Sekunden ab dem ersten Schlag. k = der nächste Schlag, der gedrückt werden soll, anteil = wie weit der Weg vom vorigen Schlag dorthin ist (0 bis 1; im Vorzählen jeweils der Weg von Zählzeit zu Zählzeit), vor = größer 0 beim Vorzählen */
function einkurbelnAnzeige(z,t){
  const P=z.schlag,k=Math.min(z.n-1,Math.max(0,Math.ceil(t/P-1e-9)));let rest=k*P-t;
  if(rest>P)rest=rest%P||P;
  return{vor:t<0?Math.max(1,Math.ceil(-t/P-1e-9)):0,k,anteil:Math.min(1,Math.max(0,1-rest/P))}}

/* Balkengruppen: aufeinanderfolgende Noten mit Fähnchen (Achtel, Sechzehntel, Zweiunddreißigstel, punktierte, Triolen) innerhalb einer Zählzeit (4/4, 3/4, 2/4 je Viertel, 2/2 je Halbe, 6/8, 3/8, 12/8 je punktierte Viertel),
   Pausen und längere Noten trennen, eine Triole bildet ihre Dreiergruppe für sich; dieselbe Regel wie im Notenbild (ansicht/notenbild.js).
   Rückgabe {liste:[[Notenindex]], von:{Index:Gruppe}, tri:[{i:[Index,Index,Index], gruppe (Nummer in liste oder null)}]}. */
function balkenGruppen(R){
  const m=String(R.takt||'4/4').split('/').map(Number),z=m[0],nn=m[1],zaehlzeit=nn===2?4:nn===8?(z%3===0?3:2):2,liste=[],von={},tri=[],triVon=new Map();
  const form=n=>{if(n.stufe===undefined||n.achtel===undefined)return null;try{return notenForm(n.achtel)}catch(e){return null}};
  const fenster=n=>Math.floor((n.pos+EPS)/zaehlzeit),folgt=(l,n)=>nah(l.pos+l.achtel,n.pos);
  {let lauf=[];const zu=()=>{for(let k=0;k+2<lauf.length;k+=3){const g=lauf.slice(k,k+3);g.forEach(i=>triVon.set(i,tri.length));tri.push({i:g,gruppe:null})}lauf=[]};
   R.noten.forEach((n,i)=>{const f=form(n);if(f&&f.triole){const l=lauf.length?R.noten[lauf[lauf.length-1]]:null;if(l&&!folgt(l,n))zu();lauf.push(i)}else zu()});zu()}
  let akt=[];
  const zu=()=>{if(akt.length>1)liste.push(akt);akt=[]};
  R.noten.forEach((n,i)=>{
    const f=form(n);
    if(!f||!f.stiel||f.fahne<1){zu();return}
    const li=akt.length?akt[akt.length-1]:-1,l=li>=0?R.noten[li]:null;
    if(l&&folgt(l,n)&&fenster(l)===fenster(n)&&triVon.get(li)===triVon.get(i))akt.push(i);else{zu();akt=[i]}});
  zu();liste.forEach((g,gi)=>g.forEach(i=>{von[i]=gi}));
  tri.forEach(t=>{const g=von[t.i[0]];if(g!==undefined&&t.i.every(i=>von[i]===g))t.gruppe=g});
  return{liste,von,tri}}

/* ---------- Fassungen: einfach und Profi ---------- */
/* Zu einer Melodie des Katalogs gibt es die einfache Fassung (m.noten, die Töne der Zählzeiten) und, wo der Katalog es hat, die Profi-Fassung (m.profi.noten: das Original der Partitur mit den schnellen Noten,
   Sechzehnteln und Triolen, dieselben Takte). Das Kind wählt je Stück; im Spiel gilt zuerst immer „einfach“. */
const FASSUNGEN={einfach:{name:'Einfach',hilfe:'Die Töne auf den Zählzeiten'},profi:{name:'Profi',hilfe:'Wie in der Partitur, mit schnellen Noten'}};
const FASSUNG_FOLGE=['einfach','profi'];
const hatProfi=m=>!!(m&&m.profi&&Array.isArray(m.profi.noten)&&m.profi.noten.length);
/* gemerkte Wahl (sp.fassungWahl[melodie]); ohne Wahl oder ohne Profi-Fassung: einfach */
const fassungWahl=(sp,mel,m)=>{const w=sp&&sp.fassungWahl&&sp.fassungWahl[mel];return w==='profi'&&hatProfi(m)?'profi':'einfach'};
function fassungMerken(sp,mel,f){(sp.fassungWahl=sp.fassungWahl||{})[mel]=f==='profi'?'profi':'einfach';return sp}
/* Die Melodie in der gewählten Fassung, in der Form, die rundenNoten liest ({takt,noten,takte?}); die einfache ist die Melodie selbst */
function katalogFassung(m,f){return f==='profi'&&hatProfi(m)?Object.assign({},m,{noten:m.profi.noten}):m}
/* Zeit und Dauer jedes Kopfs einer Notenliste (jeder Ton, auch der zweite Kopf eines gebundenen Tons; keine Pausen) in Sekunden der Aufnahme e, gerechnet aus den Taktzeiten (kat.takte, kat.takt):
   für die mitlaufende Marke in kleinen Notenbildern. Rückgabe [{t,d}] oder null, wenn die Aufnahme die Takte nicht deckt (dann gelten die Zeitmarken je Note der alten Form). */
function kopfZeiten(e,kat){
  if(!kat||!Array.isArray(kat.takte)||!Array.isArray(kat.noten)||!e||!Array.isArray(e.takte)||e.takte.length<2)return null;
  const barE=taktAchtel(kat.takt).achtel,t0=kat.takte[0];
  try{
    return spielPlan(kat.noten).koepfe.filter(k=>!k.pause).map(k=>{const t=zeitAnStelle(e,t0,barE,k.pos);return{t,d:rd6(zeitAnStelle(e,t0,barE,k.pos+k.wert)-t)}})}
  catch(err){return null}}
/* Die ersten `anfang` Takte einer Notenliste für kleine Ansichten (Notizbuch, Notenpult, „Welches Stück passt?“, Notenzeile): an der Taktgrenze abgeschnitten, ein Haltebogen am Schnitt fällt weg;
   ohne anfang, bei ungültiger Taktart oder bei einer Melodie, die nicht länger ist: dieselbe Liste (rein). */
function notenAnfang(noten,takt,anfang){
  const t=/^(\d+)\/(\d+)$/.exec(String(takt));
  if(!Array.isArray(noten)||!t||!Number.isInteger(anfang)||anfang<1)return noten;
  const grenze=anfang*(+t[1])*8/(+t[2]);let p=0,n=0;
  for(const x of noten){if(p>=grenze-1e-6)break;p+=x[1];n++}
  if(n>=noten.length)return noten;
  const l=noten.slice(0,n).map(x=>x.slice()),x=l[l.length-1];
  if(x.length>2&&typeof x[2]==='string'){x[2]=x[2].replace('b','');if(x[2]==='')x.length=2}
  return l}
/* Wie viele Noten die Fassung hat (ohne Pausen): für Anzeigen und Prüfungen */
const notenZahl=noten=>noten.filter(n=>n[0]!=='r').length;
/* ---------- Lautstärke: die eigenen Töne vorn, die Begleitung im Hintergrund ----------
   Vorgabe des Auftraggebers (18.12.2026, nach dem ersten Hören am 19.12.2026 nachgestellt): Mit Begleitung (die Aufnahme läuft mit) bleibt sie im Hintergrund, aber hörbar; was das Kind selbst spielt, muss deutlich zu hören sein.
   Es geht nicht um die Abstimmung des Gesamtwerks, sondern um die Erfahrung des eigenen Spielens. Darum liegt die Begleitung im Mittel 9 dB (leise) oder 5 dB (mittel) unter den eigenen Tönen (vorher 14 und 10 dB: „Leise ist zu leise“).
   Die Aufnahmen sind verschieden laut, darum bekommt jede ihren eigenen Faktor aus der Messung (Tabelle PEGEL, erzeugt von werkstatt/takt/pegel.js: Pegel der Aufnahmen und der Einzeltöne);
   die eigenen Töne klingen mit EIGEN_GAIN in allen Spielarten gleich laut. Das Metronom (leises Tippen im Takt, nur auf Wunsch) liegt 12 dB unter den eigenen Tönen, das Einzählen davor 3 dB darunter.
   Am Ausgang begrenzt ein Begrenzer (kern.js, ausgang), der nur bei Übersteuerung eingreift. */
const EIGEN_GAIN=.9;
const BEGLEITUNG={aus:null,leise:-9,mittel:-5};         // dB der Begleitung gegen die eigenen Töne (kein „laut“); aus = allein spielen
const BEGLEIT_FOLGE=['aus','leise','mittel'];
const BEGLEIT_NAME={aus:'Aus',leise:'Leise',mittel:'Mittel'};
const ABSTAND_MIN=3,ABSTAND_MAX=15;                     // Regler der Takt-Werkstatt „Abstand der Begleitung in dB“ (überschreibt nur dort die Stufe)
const KLICK_DB=-12;                                     // Metronom während der Runde (nur auf Wunsch): deutlich unter den eigenen Tönen (−12 dB) und unter der Begleitung „Mittel“ (−5 dB)
const VORZAEHL_DB=-3;                                   // das Einzählen vor dem Start (immer): gut hörbar, noch unter den eigenen Tönen
const EINS_DB=2;                                        // die Eins ist etwas kräftiger als die übrigen Zählzeiten
const KURBEL_LEIT_DB=-8;                                // Leitschlag beim Kurbeln im Takt, Stufe 1 (neben der Musik, die dort das eigene Spiel ist): wie bisher gut 14 dB unter der Musik
const dbVon=g=>20*Math.log10(g),gainVon=db=>Math.pow(10,db/20);
const leistungsMittel=l=>10*Math.log10(l.reduce((a,x)=>a+Math.pow(10,x/10),0)/l.length);
/* Pegel (dBFS, Momentanpegel) der eigenen Töne eines Instruments aus der Tabelle: Schlagwerk nach den Einzeltönen, die es spielt; null, wenn die Tabelle es nicht kennt */
function eigenPegel(inst){
  const I=INSTRUMENTE[inst],P=PEGEL.instrumente;
  if(I&&I.toene){const l=[...new Set([I.toene.offen,I.toene.gedaempft])].map(t=>P[I.toene.ins+'/'+t]).filter(Boolean).map(x=>x[0]);if(l.length)return leistungsMittel(l)}
  const k=(I&&I.klang)||inst,x=P[k];return x?x[0]:null}
/* Verstärkung der Aufnahme (Dateiname ab audio/stuecke/) für die gewählte Begleitung ('aus', 'leise', 'mittel'): so, dass ihr Pegel (RMS der aktiven Musik) um BEGLEITUNG[wahl] dB unter dem
   Pegel der eigenen Töne des Instruments liegt (eigene Töne mit EIGEN_GAIN); 0 bei „aus“; höchstens 1. Kennt die Tabelle die Aufnahme oder das Instrument nicht: ein vorsichtiger fester Wert.
   abstand (wahlfrei, nur die Takt-Werkstatt): Abstand in dB (ABSTAND_MIN bis ABSTAND_MAX), er ersetzt den Abstand der Stufe. */
const abstandWert=a=>Number.isFinite(+a)&&a!==null&&a!==''?Math.min(ABSTAND_MAX,Math.max(ABSTAND_MIN,+a)):null;
function begleitAbstand(wahl,abstand){
  const v=BEGLEITUNG[wahl];if(v===null||v===undefined)return null;
  const a=abstandWert(abstand);return a===null?v:-a}
function begleitGain(datei,inst,wahl,abstand){
  const v=begleitAbstand(wahl,abstand);if(v===null)return 0;
  const r=PEGEL.aufnahmen[datei],e=eigenPegel(inst);
  if(!r||e===null)return Math.min(1,gainVon(v-4));
  return Math.min(1,gainVon(e+dbVon(EIGEN_GAIN)+v-r[0]))}
/* ---------- Das Tippen im Takt (Metronom, Einzählen) ----------
   Kein Triangel-Schlag und kein Tamburin mehr: ein kurzer, weicher Ton, im Browser erzeugt (Web Audio, eine Sinusschwingung mit geglätteter Hüllkurve), keine Audiodatei.
   Drei Klangvarianten (der Auftraggeber wählt in der Takt-Werkstatt, Adresse ?klang=holz|tippen|weich): Die Eins ist je etwas höher (und kräftiger, EINS_DB), die übrigen Zählzeiten tiefer.
     holz:   Sinus 620 Hz (Eins 740 Hz), Anstieg 2 ms, Abklingen mit 7 ms Zeitkonstante, 30 ms lang: ein heller, kurzer „Holz“-Ton
     tippen: Sinus, der von 300 auf 150 Hz fällt (Eins 340 auf 170 Hz), Anstieg 3 ms, Abklingen 9 ms, 30 ms lang: ein dumpfes Tippen mit dem Finger auf den Tisch
     weich:  Sinus 330 Hz (Eins 392 Hz), Hann-Fenster über 30 ms (Anstieg und Abklingen je 15 ms, kein Knacken): der sanfteste Ton, die Voreinstellung
   Pegel: gemessen wie die eigenen Töne, nur über 50 ms statt 400 ms (der Ton ist kürzer): klickPegel(form) ist der Effektivwert über das Fenster von 50 ms bei Verstärkung 1 in dBFS. */
const KLICK_VARIANTEN={
  holz:{name:'Holz',nach:{f0:620,f1:620,anstieg:.002,tau:.007,dauer:.030,form:'exp'},eins:{f0:740,f1:740,anstieg:.002,tau:.007,dauer:.030,form:'exp'}},
  tippen:{name:'Tippen',nach:{f0:300,f1:150,anstieg:.003,tau:.009,dauer:.030,form:'exp'},eins:{f0:340,f1:170,anstieg:.003,tau:.009,dauer:.030,form:'exp'}},
  weich:{name:'Weich',nach:{f0:330,f1:330,anstieg:.015,tau:0,dauer:.030,form:'hann'},eins:{f0:392,f1:392,anstieg:.015,tau:0,dauer:.030,form:'hann'}}};
const KLICK_FOLGE=['holz','tippen','weich'];
const KLICK_STANDARD='weich';
const klickVariante=v=>KLICK_VARIANTEN[v]?v:KLICK_STANDARD;
/* Form eines Klicks: {f0,f1,anstieg,tau,dauer,form}; eins: die Eins (stark) oder eine andere Zählzeit */
const klickForm=(variante,eins)=>KLICK_VARIANTEN[klickVariante(variante)][eins?'eins':'nach'];
/* Hüllkurve (0 bis 1) zur Zeit t (s) nach dem Beginn: Hann-Fenster oder weicher Anstieg (Kosinus) mit Abklingen (e-Funktion), die letzten 5 ms laufen auf 0 aus */
function klickHuelle(f,t){
  if(t<0||t>=f.dauer)return 0;
  if(f.form==='hann')return .5*(1-Math.cos(2*Math.PI*t/f.dauer));
  const auf=t<f.anstieg?.5*(1-Math.cos(Math.PI*t/f.anstieg)):Math.exp(-(t-f.anstieg)/f.tau);
  return auf*Math.min(1,(f.dauer-t)/.005)}
/* Pegel in dBFS (Effektivwert über 50 ms) eines Klicks mit der Verstärkung 1: Sinus mit Amplitude 1 × Hüllkurve, die Leistung ist die Hälfte des Quadrats der Hülle */
const klickPegelMerk={};
function klickPegel(f){
  const k=[f.f0,f.f1,f.anstieg,f.tau,f.dauer,f.form].join('|');if(klickPegelMerk[k]!==undefined)return klickPegelMerk[k];
  const dt=.00005;let sum=0;for(let t=dt/2;t<f.dauer;t+=dt)sum+=Math.pow(klickHuelle(f,t),2)*dt;
  return klickPegelMerk[k]=Math.round(10*Math.log10(.5*sum/.05)*100)/100}
/* Werte der Hüllkurve für den Verstärker (Web Audio setValueCurveAtTime), mit der Verstärkung gain multipliziert */
function klickKurve(f,gain,n){
  n=n||64;const a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=klickHuelle(f,f.dauer*i/(n-1)*.9999)*gain;return a}
/* Verstärkung eines Klicks (Eins stark: EINS_DB lauter) für das Instrument: der Pegel (siehe klickPegel) liegt um KLICK_DB unter den eigenen Tönen des Instruments;
   extraDb: zusätzliche dB (das Einzählen: VORZAEHL_DB-KLICK_DB); variante: Klangvariante; nie über 1 */
function klickGain(stark,inst,extraDb,variante){
  const f=klickForm(variante,stark),e=eigenPegel(inst);
  if(e===null)return stark?.12:.1;
  return Math.min(1,gainVon(e+dbVon(EIGEN_GAIN)+KLICK_DB+(stark?EINS_DB:0)+(extraDb||0)-klickPegel(f)))}
/* Einen Klick spielen: c Audiokontext, ziel Ausgang, stark die Eins, gain (Verstärkung 1 = Hülle mit Amplitude 1), wann Zeit auf der Uhr des Kontexts, variante Klangvariante.
   Eine Sinusschwingung (bei „tippen“ mit fallender Tonhöhe) und ein Verstärker mit der Hüllkurve; wird nach dem Ende selbst abgebaut. Gibt {f,gain,wann} zurück (zum Prüfen). */
function klickSpielen(c,ziel,stark,gain,wann,variante){
  const f=klickForm(variante,stark),t=Math.max(wann||0,c.currentTime),o=c.createOscillator(),g=c.createGain();
  o.type='sine';o.frequency.setValueAtTime(f.f0,t);if(f.f1!==f.f0)o.frequency.exponentialRampToValueAtTime(f.f1,t+f.dauer);
  g.gain.value=0;g.gain.setValueCurveAtTime(klickKurve(f,gain),t,f.dauer);
  o.connect(g);g.connect(ziel);o.start(t);o.stop(t+f.dauer+.03);
  return{f,gain,wann:t}}
/* Verstärkung der Begleitmelodie aus Einzeltönen des Klaviers (das Schlagwerk spielt gegen die Melodie, wenn es allein spielt): wie die Begleitung „leise“ gegen die eigenen Töne */
function begleitTonGain(inst,abstand){
  const k=PEGEL.instrumente.klavier,e=eigenPegel(inst);
  if(!k||e===null)return .15;
  return Math.min(1,gainVon(e+dbVon(EIGEN_GAIN)+begleitAbstand('leise',abstand)-k[0]))}
/* Welche Stärke der Begleitung gilt, wenn das Kind sie einschaltet: die zuletzt gewählte (sp.begleitungsstufe), sonst leise; „aus“ gibt es nicht als Stufe, sondern als Schalter */
const begleitungsStufe=sp=>sp&&sp.begleitungsstufe==='mittel'?'mittel':'leise';
/* Das Metronom (leises Tippen im Takt während der Runde): nur, wenn das Kind es eingeschaltet hat. Gespeichert unter dem Schlüssel metronom (Wahrheitswert, Voreinstellung aus).
   Der frühere Schlüssel klick (Voreinstellung war „an“, er sagt nichts über eine Wahl) wird nicht gelesen: Alle bisherigen Spieler beginnen mit „aus“. */
const metronomAn=sp=>!!sp&&sp.metronom===true;
const METRONOM_NAME='Tippen im Takt';
const METRONOM_FRAGE='Soll beim Spielen ein leises Tippen den Takt mitzählen?';
const METRONOM_NEIN='Nein, nur einzählen',METRONOM_JA='Ja, mitzählen';

/* ---------- Zählen mit Unterteilung (rein) ---------- */
/* Die Zählhilfe richtet sich nach der kürzesten Note der Fassung: nur Viertel und länger: „1 2 3 4“; mit Achteln: „1 und 2 und“; mit Sechzehntel: „1 te und te 2 te und te“;
   im 3/8 (die Zählzeit ist ein Achtel) mit Sechzehnteln „1 te 2 te 3 te“. Eine Zählzeit, in der Triolen stehen, wird in drei geteilt: „1 tri o“ (Vorschlag A, die Zahl bleibt) oder „tri o le“ (Vorschlag B,
   das Wort Triole ersetzt die Zahl). Die Hauptzählzeiten bleiben groß (gross), die Unterteilungen sind klein. Zweiunddreißigstel zählen nicht eigens: die Unterteilung endet bei den Sechzehnteln. */
const TRIOLE_ZAEHLEN={zahl:['tri','o'],wort:['tri','o','le']};
const TEILE_SILBEN={2:['und'],4:['te','und','te']};
const TRIOLE_WAHL='zahl';   // Vorschlag A „1 tri o“; 'wort' wäre „tri o le“ (der Auftraggeber entscheidet)
const istTriole=a=>nah(a,1/3)||nah(a,2/3)||nah(a,4/3);
/* kürzester Notenwert (Achtel) einer Fassung: nur Noten (eine Pause ist keine Einheit für Kreis und Zählen), ohne Triolenwerte (sie teilen ihre Zählzeit in drei) und ohne zweite Köpfe von Bindungen; null, wenn es nichts gibt */
function kuerzesterWert(noten,pausen){
  let m=Infinity;
  for(const n of noten||[])if(n.achtel!==undefined&&!istTriole(n.achtel)&&n.nur!=='bindung')m=Math.min(m,n.achtel);
  return Number.isFinite(m)?m:null}
/* in wie viele Teile wird jede Zählzeit geteilt (1, 2 oder 4; 3 nur in der zusammengesetzten Taktart 6/8 und ähnlich) */
function zaehlTeile(takt,kuerzest){
  const z=zaehlPlan(takt),d=z.dauer;
  if(kuerzest===null||kuerzest===undefined||kuerzest>=d-EPS)return 1;
  if(d===3)return 3;
  const raster=Math.pow(2,Math.floor(Math.log2(kuerzest+EPS))),t=Math.round(d/raster),hoechst=d>=2?4:2;   // punktierte Werte liegen auf dem Raster des nächstkleineren einfachen Werts; Zweiunddreißigstel zählen nicht eigens
  return Math.min(hoechst,t>=4?4:t>=2?2:1)}
/* Wie fein muss die Zählzeit geteilt werden, damit jede Note, die darin beginnt, ihre Silbe hat? positionen: Stellen der Köpfe in Achteln ab Taktanfang; Triolenstellen (Drittel) zählen hier nicht (die Zählzeit wird dort in drei geteilt) */
function zaehlTeileAusStellen(takt,positionen){
  const z=zaehlPlan(takt),d=z.dauer,hoechst=d>=2?4:2;let t=1;
  for(const p of positionen){
    const r=((p%d)+d)%d/d;if(r<1e-4||r>1-1e-4)continue;
    if(d===3)return 3;
    if(Math.abs(r*3-Math.round(r*3))<1e-4)continue;
    t=Math.max(t,Math.abs(r*2-Math.round(r*2))<1e-4?2:4)}
  return Math.min(hoechst,t)}
/* Silben einer Zählzeit: Liste {text, gross}; teile 1: nur die Zahl; 3 (Triole): „1 tri o“ oder „tri o le“; k = Nummer der Zählzeit (ab 1) */
function zaehlSilben(takt,kuerzest,o){
  o=o||{};const z=zaehlPlan(takt),teile=o.teile||zaehlTeile(takt,kuerzest),wahl=o.triole||TRIOLE_WAHL;
  const beat=(k,t)=>{
    const zahl=String(k+1);
    if(t===3&&wahl==='wort')return TRIOLE_ZAEHLEN.wort.map((w,j)=>({text:w,gross:j===0}));
    const kl=t===3?TRIOLE_ZAEHLEN.zahl:t===2&&z.dauer<1+EPS?['te']:TEILE_SILBEN[t]||[];   // ist die Zählzeit ein Achtel (3/8), teilen die Sechzehntel sie: „1 te 2 te 3 te“
    return[{text:zahl,gross:true}].concat(kl.map(w=>({text:w,gross:false})))};
  return{schlaege:z.schlaege,teile,beat,text:Array.from({length:z.schlaege},(_,k)=>beat(k,teile).map(s=>s.text).join(' ')).join(' ')}}
/* Was zählt eine Fassung des Katalogs (kat {takt,noten}): kürzester Notenwert (Achtel, ohne Triolen und gebundene zweite Köpfe, mit Pausen) und ob Triolen vorkommen */
function katalogZaehlen(kat){
  const pl=spielPlan(kat.noten);let m=Infinity,tri=false;
  const stellen=[];
  for(const w of pl.koepfe){if(w.fort)continue;if(istTriole(w.wert)){tri=true}else if(!w.pause)m=Math.min(m,w.wert);if(!w.pause)stellen.push(w.pos)}
  const kuerzest=Number.isFinite(m)?m:null;
  return{kuerzest,triole:tri,teile:zaehlTeileAusStellen(kat.takt,stellen)}}
const ZAEHLEN_NAME='Zählen anzeigen';
/* Satz für Kinder, wie gezählt wird: ein Takt, die Zählzeiten mit Zahlwort (eins, zwei, …) und ihren Silben; kommen Triolen vor, ein zweiter Satz dazu */
function zaehlSatz(kat){
  const z=katalogZaehlen(kat),S=zaehlSilben(kat.takt,z.kuerzest,{teile:z.teile}),pl=zaehlPlan(kat.takt);
  const wort=(s,k)=>s.gross?pl.worte[k]:s.text;
  const takt=Array.from({length:S.schlaege},(_,k)=>S.beat(k,S.teile).map(b=>wort(b,k)).join(' ')).join(', ');
  const tri=z.triole?' Wo drei Noten auf eine Zählzeit passen, zählst du „'+(TRIOLE_WAHL==='wort'?TRIOLE_ZAEHLEN.wort:[pl.worte[0]].concat(TRIOLE_ZAEHLEN.zahl)).join(' ')+'“.':'';
  return{teile:z.teile,triole:z.triole,text:(z.teile>1||z.triole?'Zähl mit: '+takt+'.'+tri:'Zähl mit: '+takt+'.')}}
/* alle Silben einer Runde (und des Einzählens) mit ihrer Zeit: bar = Taktgrenzen (Zeiten) von bar0 bis bar1; dreier = Zählzeiten (Nummer ab 0 im Takt), in denen Triolen stehen, je Takt */
function silbenListe(takt,kuerzest,taktgrenzen,dreier,o){
  const S=zaehlSilben(takt,kuerzest,o),n=S.schlaege,pl=zaehlPlan(takt),barE=taktAchtel(takt).achtel,out=[];
  for(let b=0;b+1<taktgrenzen.length;b++){
    const b0=taktgrenzen[b],b1=taktgrenzen[b+1],dB=(b1-b0)/n;
    for(let k=0;k<n;k++){
      const dr=dreier&&dreier[b]&&dreier[b].has(k),teile=dr&&S.teile!==3?3:S.teile,sil=S.beat(k,teile);
      sil.forEach((s,j)=>out.push({t:runden(b0+k*dB+j*dB/sil.length),text:s.text,gross:s.gross,stark:k===0&&j===0,zahl:k+1,teil:j,pos:rd6(b*barE+(k+j/sil.length)*pl.dauer),abst:dB/sil.length}))}}
  return out}
/* Die Silben stehen dort, wo die Note zum Kreis kommt, und nur dort, wo etwas steht: Die Hauptzählzeiten stehen immer (groß, die Eins betont); eine Silbe der Unterteilung steht nur über einem Kopf (einer Note oder einem Lauf),
   der an dieser Stelle des Takts beginnt, nie über einer Pause. Liegt ein Kopf auf der Stelle einer Silbe, gilt seine Zeit, sofern sie höchstens 0,4 Silbenabstände von der Zeit des gleichmäßig geteilten Takts abweicht
   (Aufnahmen spielen nicht ganz gleichmäßig; weicht ein Einsatz mehr ab, bleibt die Silbe im Raster). */
function silbenAnNoten(silben,noten){
  const t=new Map();for(const n of noten)if(n.nur!=='bindung'&&n.pos!==undefined&&!t.has(rd6(n.pos)))t.set(rd6(n.pos),n.t);
  return silben.filter(s=>s.gross||t.has(s.pos)).map(s=>{const nt=t.get(s.pos);return nt!==undefined&&Math.abs(nt-s.t)<=.4*s.abst?Object.assign({},s,{t:nt}):s})}

/* ---------- Die Bahn: Platz und Zeichenkästen (rein) ---------- */
/* Die Breite der Bahn richtet sich nach der kürzesten Note: Zwei Köpfe, die man drückt, stehen mindestens einen Kreisdurchmesser plus KREIS_RAND auseinander (so liegen nie zwei Drücke zugleich im Kreis,
   „im Kreis“ heißt: die Mitte des Kopfs liegt im Kreis); Köpfe, die sich selbst spielen (Läufe), und alle anderen Zeichen brauchen den Platz ihrer Zeichenkästen (Kopf, Vorzeichen, Punkt, Hals, Fähnchen, Balken,
   Pause, Taktstrich, Triolenziffer, Bogen, Name, Zählzeile) plus KASTEN_LUFT und mindestens LESEN_MIN zwischen zwei Köpfen. Die Breite gilt für die ganze Runde (Pixel je Sekunde, ein Wert). Länge in A = Abstand zweier Notenlinien.
   Alles hier rechnet in A (y nach unten, 0 = Mittellinie) mit den Umrissen der Notenschrift G (NOTENSCHRIFT.glyphen: Breite w, Kasten b = [x0,y0,x1,y1] mit y nach oben, Ankerpunkte a). */
const KREIS_RAND=.4,KASTEN_LUFT=.12,LESEN_MIN=2.4,DRUCK_MIN=2.88,SICHT_MAX=6.2,SICHT_TAKTE=1,A_KLEIN=9,A_KLEIN_TABLET=20,ZAEHLZEITEN_VORAUS=2,GESCHW_FAKTOR=1.25,A_GROSS=26,TELEFON_HOEHE=300;
const KOPF_SK=1.3,GANZ_SK=1.1,VZ_SK=.8,HALS_D=.17,EBENE=.75,TAKT_VOR=1.45,KOPF_RX=.82,HILFS_UEBER=.4;
const KOPF_NAMEN={voll:'noteheadBlack',offen:'noteheadHalf',ganz:'noteheadWhole'},VZ_NAMEN={'#':'accidentalSharp','b':'accidentalFlat'};
const vzName=z=>VZ_NAMEN[z]||'accidentalNatural';
/* Pause nach ihrem Wert in Achteln: [Wert, Zeichen, Punkt] (wie pauseName im Notenbild): Ganze (8) hängt an der vierten Linie, die übrigen stehen auf der Mitte; Triolenwerte tragen das Zeichen des nächsten einfachen Werts */
const PAUSE_ZEICHEN=[[8,'restWhole',0],[6,'restHalf',1],[4,'restHalf',0],[3,'restQuarter',1],[2,'restQuarter',0],[1.5,'rest8th',1],[1,'rest8th',0],[.75,'rest16th',1],[.5,'rest16th',0],[.25,'rest32nd',0],[4/3,'restQuarter',0],[2/3,'rest8th',0],[1/3,'rest16th',0]];
const pauseZeichen=achtel=>PAUSE_ZEICHEN.find(q=>Math.abs(q[0]-achtel)<1e-6)||PAUSE_ZEICHEN[8];
/* Durchmesser des Zielkreises und Mindestabstand zweier Drücke in A */
const kreisRadiusA=knoepfe=>knopfLage(knoepfe,0).r;
const druckAbstandA=(knoepfe,platz)=>platz>0?platz*2*kreisRadiusA(knoepfe):Math.max(2*kreisRadiusA(knoepfe)+KREIS_RAND,DRUCK_MIN);   // platz (nur die Takt-Werkstatt zum Ausprobieren): Abstand in Kreisdurchmessern
/* Ort des Halses (Mitte, in A rechts und unterhalb der Kopfmitte) nach den Ankerpunkten der Schrift; sc = Maßstab des Kopfs */
function halsLageA(G,form,sc,dir){
  const sk=(form.kopf==='ganz'?GANZ_SK:KOPF_SK)*sc,hw=G[KOPF_NAMEN[form.kopf]].w*sk/2,lw=HALS_D,an=G[form.kopf==='ganz'?'noteheadHalf':KOPF_NAMEN[form.kopf]].a;
  return dir==='auf'?{dx:an.stemUpSE[0]*sk-hw-lw/2,dy:-an.stemUpSE[1]*sk}:{dx:-hw+an.stemDownNW[0]*sk+lw/2,dy:-an.stemDownNW[1]*sk}}
/* Lage eines Balkens (A = Maßstab der Eingabe: 1, wenn pts in A stehen, sonst Pixel je A): gemeinsame Halsrichtung nach dem fernsten Kopf, Neigung nach dem Verlauf der Köpfe (höchstens 0,25), Hälse mindestens 3,5 A
   (und 0,75 A je weiterem Balken) bis zur Außenkante, Dicke 0,5 A. pts: [{px,py,sx,sy}], nb: Zahl der Balken */
function balkenLageA(A,pts,stufen,y4,nb){
  const fern=stufen.reduce((m,s,k)=>Math.abs(s-4)>Math.abs(stufen[m]-4)?k:m,0),dir=stufen[fern]>=4?'ab':'auf',f=pts[0],l=pts[pts.length-1],lmin=A*(3.5+.75*((nb||1)-1));
  const m=l.sx>f.sx?Math.max(-.25,Math.min(.25,.5*(l.py-f.py)/(l.sx-f.sx))):0;
  let y0=dir==='auf'?Infinity:-Infinity;
  for(const p of pts){const dx=m*(p.sx-f.sx),c=dir==='auf'?Math.min(p.sy-lmin,y4)-dx:Math.max(p.sy+lmin,y4)-dx;y0=dir==='auf'?Math.min(y0,c):Math.max(y0,c)}
  return{dir,aussen:xx=>y0+m*(xx-f.sx),xf:f.sx,xl:l.sx,dirB:dir==='auf'?1:-1,dicke:A*.5}}
/* Bogen (Haltebogen, Bogen über einem Lauf) von xa nach xb auf der Höhe ya: Kasten in A. dir +1 unter den Köpfen, -1 darüber */
function bogenKasten(xa,xb,y,dir){
  const h=Math.min(1.1,Math.max(.5,(xb-xa)*.1)),dk=.22,tief=h*.8+dk*2;
  return dir>0?{x0:xa,x1:xb,y0:y,y1:y+tief}:{x0:xa,x1:xb,y0:y-tief,y1:y}}
/* Taktstriche: Abstand (A) links vom ersten Kopf des Takts; trägt der erste Kopf ein Vorzeichen, steht der Strich davor (nicht durch das Zeichen) */
function taktAbstaende(R,G){
  return R.taktlinien.map(t=>{
    const n=(R.noten||[]).find(q=>q.vz&&Math.abs(q.t-t)<.004);
    return n?Math.max(TAKT_VOR,KOPF_RX+.55+G[vzName(n.vz)].w*VZ_SK+.35):TAKT_VOR})}
/* Ort einer Pause: in der Mitte ihrer Zeit, aber nie über einen Taktstrich oder das Vorzeichen der nächsten Note hinaus (dann rückt sie nach links neben das Hindernis). Rückgabe {ta, ox, py, name, punkt}:
   Anker (Zeit) und Versatz in A (Mitte des Zeichens) rechts vom Anker; die Breite hängt von der Schrift G und der Breite der Bahn p (A je Sekunde) ab. */
function pauseOrt(R,G,k,p){
  const pa=R.pausen[k],f=pauseZeichen(pa.achtel),name=f[1],g=G[name],py=name==='restWhole'?-1:0;
  if(!pa.d)return{ta:pa.t,ox:.6,py,name,punkt:!!f[2]};
  const tE=pa.t+pa.d,mitte=pa.achtel<=2+EPS?pa.t:pa.t+pa.d/2,tol=.004;   // eine Pause bis zur Viertel steht am Anfang ihrer Zeit (wie ein Kopf an seiner), längere in der Mitte
  let rechts=0;   // Platz, den das Nächste links von seinem Anker beansprucht
  const tl=R.taktlinien.findIndex(t=>Math.abs(t-tE)<tol);
  if(tl>=0)rechts=taktAbstaende(R,G)[tl]+.06;
  const nn=R.noten.find(n=>Math.abs(n.t-tE)<tol);
  if(nn){rechts=Math.max(rechts,nn.vz?KOPF_RX+.55+G[vzName(nn.vz)].w*VZ_SK:.95)}
  else if(tl<0)return{ta:mitte,ox:0,py,name,punkt:!!f[2]};
  const halb=g.w/2,rand=f[2]?.25+.4:0,schluss=-(rechts+.12+rand+halb);   // Mitte, wenn der rechte Rand (mit Punkt) vor dem Hindernis endet
  // anders als die Mitte der Zeit nur, wenn die Mitte zu weit rechts läge: das hängt von p ab
  const xm=p*mitte,xs=p*(nn?nn.t:tE)+schluss;
  return xm<=xs?{ta:mitte,ox:0,py,name,punkt:!!f[2]}:{ta:nn?nn.t:tl>=0?R.taktlinien[tl]:tE,ox:schluss,py,name,punkt:!!f[2]}}
/* Bogen über einem Lauf: Seite (+1 unter, -1 über den Köpfen) und Höhe y (A, relativ zur Mittellinie) der Enden. dir: Richtung der Hälse der Gruppe (gegenüber), ohne Balken die Mehrzahl der Hälse;
   mit Namen über den Noten (namen) liegt der Bogen darüber */
function laufBogenY(noten,i,bis,dir,namen,cyA,hA){
  let oben=1e9,unten=-1e9,ab=0,k=0;
  for(let j=i;j<=bis&&j<noten.length;j++){const y=2-noten[j].stufe/2;oben=Math.min(oben,y);unten=Math.max(unten,y);if(noten[j].stufe>=4)ab++;k++}
  const d=dir?(dir==='ab'?-1:1):(ab*2>k?-1:1);
  const y=Math.min(Math.max(d<0?oben-(namen?4.2:1.1):unten+1.1,.6-cyA),hA-cyA-.45);
  return{d,y}}
/* Grundlinie (A) der 3 einer Triole mit Balken: an der Außenseite des Balkens (Außenkante ye, Richtung dir); fehlt dort die Bildfläche, auf der Seite der Köpfe (kopfY = der Kopf, der dem Balken am fernsten liegt) */
function trioleGrundlinie(dir,ye,kopfY,cyA,hA){
  const sk=1.2,aussen=dir==='auf'?ye-.5:ye+.5+1.5*sk,unten=hA-cyA-.25;
  if(aussen<=unten&&aussen-1.5*sk>=-cyA+.1)return aussen;
  return dir==='auf'?kopfY+.9+1.5*sk:kopfY-.9}
/* Zeile der Zählzeiten (A, absolut von oben): feste Höhe über der Notenzeile; mit Namen über den Noten rückt sie höher */
const zeileY=(cyA,namen)=>Math.max(1,cyA-2-(namen?4.7:3.6));
/* Schriftgröße (Pixel) einer Zahl oder Silbe der Zählzeile bei Zeilenabstand Apx: die Hauptzählzeiten groß (die Eins größer), die Unterteilungen klein, nie unter ZAHL_MIN und SILBE_MIN Pixeln; jetzt: die, die gerade dran ist, größer */
const ZAHL_MIN=16,SILBE_MIN=14;
const zeileSchrift=(s,jetzt,Apx)=>Math.round(Math.max(s.gross?ZAHL_MIN:SILBE_MIN,Apx*(s.gross?(jetzt?1.45:s.zahl===1?1.25:1):(jetzt?.95:.8))));
/* Alle Zeichenkästen der Bahn, wenn alle Noten ruhig laufen: [{art,i,grp,x0,x1,y0,y1,ta,l,r}] in A; x = p·t + Versatz (ta = Ankerzeit, l und r = Versatz links und rechts; Balken und Bögen haben keinen Anker).
   o: {G, p (A je Sekunde), cyA, hA (Mitte und Höhe der Bildfläche in A), perk, knoepfe (Zahl der Knöpfe), namen (Funktion Note -> Name oder null), silben (Liste der Silben, sonst die Zählzeiten der Runde)} */
function bahnKaesten(R,o){
  const G=o.G,p=o.p,perk=!!o.perk,cyA=o.cyA,hA=o.hA,K=[],noten=R.noten,X=t=>p*t;
  const kasten=(art,i,ta,l,r,y0,y1,ex)=>K.push(Object.assign({art,i,ta,l,r,x0:X(ta)+l,x1:X(ta)+r,y0,y1},ex));
  const frei=(art,i,x0,x1,y0,y1,ex)=>K.push(Object.assign({art,i,x0,x1,y0,y1},ex));
  const zeichenKasten=(art,i,ta,ox,oy,name,sk,ex)=>{const b=G[name].b;kasten(art,i,ta,ox+b[0]*sk,ox+b[2]*sk,oy-b[3]*sk,oy-b[1]*sk,ex)};   // Zeichen mit Ursprung (X(ta)+ox, oy)
  const ynStd=zeileY(cyA,!!o.namen)-cyA;   // Höhe der Zählzeile über der Mittellinie, wenn nichts höher steht (die Namen über den Noten richten sich nach ihr)
  const bg=perk?{liste:[],tri:[]}:balkenGruppen(R),bgNote=new Map(),BG=new Map(),yS=s=>2-s/2;
  bg.liste.forEach((g,gi)=>{
    const fahnen=g.map(i=>notenForm(noten[i].achtel).fahne),nb=Math.max(...fahnen);
    const pts=g.map(i=>{const n=noten[i],px=X(n.t),py=yS(n.stufe),h=halsLageA(G,notenForm(n.achtel),1,n.stufe>=4?'ab':'auf');return{px,py,sx:px+h.dx,sy:py+h.dy,stufe:n.stufe}});
    const B=balkenLageA(1,pts,pts.map(q=>q.stufe),yS(4),nb);
    pts.forEach((q,k)=>{const h=halsLageA(G,notenForm(1),1,B.dir);q.sx=q.px+h.dx;q.sy=q.py+h.dy});
    const B2=balkenLageA(1,pts,pts.map(q=>q.stufe),yS(4),nb);
    g.forEach((i,k)=>bgNote.set(i,{dir:B2.dir,stielY:B2.aussen(pts[k].sx),gi}));
    BG.set(gi,{B:B2,g,sx:pts.map(q=>q.sx)});
    /* der Balken ist schräg: ein Kasten je Strecke zwischen zwei Hälsen (sonst wäre der Kasten viel höher als der Balken) */
    const xs0=B2.xf-HALS_D/2,xs1=B2.xl+HALS_D/2,stuecke=Math.max(1,Math.ceil((xs1-xs0)/1));
    for(let k=0;k<stuecke;k++){
      const xa=xs0+(xs1-xs0)*k/stuecke,xb=xs0+(xs1-xs0)*(k+1)/stuecke,ys=[];
      for(let lv=0;lv<nb;lv++){const o0=B2.dirB*lv*EBENE;for(const xx of[xa,xb])ys.push(B2.aussen(xx)+o0,B2.aussen(xx)+o0+B2.dirB*B2.dicke)}
      frei('balken',-1,xa,xb,Math.min(...ys),Math.max(...ys),{grp:gi,von:g[0],bis:g[g.length-1]})}});
  const kopfX=i=>X(noten[i].t);
  for(let i=0;i<noten.length;i++){
    const n=noten[i],t=n.t;
    let form,py,dir,sc=1,stiel;
    if(!perk){
      form=notenForm(n.achtel);py=yS(n.stufe);dir=n.stufe>=4?'ab':'auf';
      stiel=Math.max(3.5,dir==='auf'?py:-py)+(form.fahne>1?.5*(form.fahne-1):0)}
    else{
      form=notenForm(2);sc=n.stark?1.3:1;
      if(o.tamburin){py=knopfLage(2,n.knopf).dy;dir=n.knopf?'ab':'auf'}else{py=0;dir='auf'}
      stiel=3}
    const bn=bgNote.get(i);if(bn){dir=bn.dir;}
    const sk=(form.kopf==='ganz'?GANZ_SK:KOPF_SK)*sc,gk=G[KOPF_NAMEN[form.kopf]],hw=gk.w*sk/2;
    const h=halsLageA(G,form,sc,dir),sxo=h.dx,sy=py+h.dy,ye=bn?bn.stielY:dir==='auf'?py-stiel:py+stiel;
    if(bn)stiel=Math.abs(ye-py);
    kasten('kopf',i,t,-hw,hw,py-gk.b[3]*sk,py-gk.b[1]*sk);
    if(!perk){
      for(let s=-2;s>=n.stufe;s-=2)kasten('hilfslinie',i,t,-(hw+HILFS_UEBER),hw+HILFS_UEBER,yS(s)-.08,yS(s)+.08,{zeile:s});
      for(let s=10;s<=n.stufe;s+=2)kasten('hilfslinie',i,t,-(hw+HILFS_UEBER),hw+HILFS_UEBER,yS(s)-.08,yS(s)+.08,{zeile:s});
      if(n.vz){const nm=vzName(n.vz);zeichenKasten('vorzeichen',i,t,-KOPF_RX*sc-.55-G[nm].w*VZ_SK,py,nm,VZ_SK)}}
    if(form.punkt)zeichenKasten('punkt',i,t,KOPF_RX*sc+.45,py-(!perk&&n.stufe%2===0?.28:0),'augmentationDot',1);
    if(form.stiel)kasten('stiel',i,t,sxo-HALS_D/2,sxo+HALS_D/2,Math.min(sy,ye),Math.max(sy,ye),bn?{grp:bn.gi}:{});
    if(form.fahne&&!bn){
      const nm=['','flag8th','flag16th','flag32nd'][form.fahne]+(dir==='auf'?'Up':'Down'),fa=G[nm].a[dir==='auf'?'stemUpNW':'stemDownSW'];
      zeichenKasten('fahne',i,t,sxo-HALS_D/2,ye+fa[1]*sk,nm,sk)}
    if(o.namen&&!perk&&!n.nur){
      const nm=o.namen(n);
      if(nm){
        const hm=hA-cyA;let nx=0,y;
        if(dir==='ab')y=Math.max(ynStd+1.6,py-2.8);
        else if(py+2.7<=hm-.7)y=py+2.7;
        else{nx=KOPF_RX*.92;y=Math.max(ynStd+1.6,py-stiel-1.45)}
        const wN=nm.length*.84+.5;kasten('name',i,t,nx-wN/2,nx+wN/2,y-.8,y+.8)}}}   // Schrift 1,35 A mit hellem Rand: Versalhöhe etwa 1 A plus Rand
  /* Pausen: in der Mitte ihrer Zeit (ohne Dauer: etwas rechts von ihrem Anfang) */
  (R.pausen||[]).forEach((pa,k)=>{
    const q=pauseOrt(R,G,k,p),g=G[q.name];
    zeichenKasten('pause',-2-k,q.ta,q.ox-g.w/2,q.py,q.name,1,{pause:k});
    if(q.punkt)zeichenKasten('pause',-2-k,q.ta,q.ox+g.w/2+.25,q.py-.3,'augmentationDot',1,{pause:k})});
  /* Taktstriche */
  const ab=perk?null:taktAbstaende(R,G);
  R.taktlinien.forEach((t,k)=>kasten('taktstrich',-100-k,t,-(ab?ab[k]:TAKT_VOR)-.06,-(ab?ab[k]:TAKT_VOR)+.06,-2,2));
  const meta=o.meta||{};meta.bogen=new Map();
  if(!perk){
    /* Triolenziffern */
    (bg.tri||[]).forEach((tr,k)=>{
      const xs=tr.i.map(i=>kopfX(i));
      if(tr.gruppe!==null&&BG.has(tr.gruppe)){
        const Gr=BG.get(tr.gruppe),k0=Gr.g.indexOf(tr.i[0]),k2=Gr.g.indexOf(tr.i[2]),xb=(Gr.sx[k0]+Gr.sx[k2])/2,ye=Gr.B.aussen(xb),g3=G.tuplet3,sk=1.2;
        const kopfY=Gr.B.dir==='auf'?Math.max(...tr.i.map(i=>yS(noten[i].stufe)))+.65:Math.min(...tr.i.map(i=>yS(noten[i].stufe)))-.65,y=trioleGrundlinie(Gr.B.dir,ye,kopfY,cyA,hA);
        const b=g3.b;frei('triole',-1,xb-g3.w*sk/2+b[0]*sk,xb-g3.w*sk/2+b[2]*sk,y-b[3]*sk,y-b[1]*sk,{grp:'tri'+k,von:tr.i[0],bis:tr.i[2]})}
      else{
        const oben3=Math.min(...tr.i.map(i=>yS(noten[i].stufe)))-4.6,yb=Math.max(oben3,1.3-cyA),xm=(xs[0]+xs[2])/2,g3=G.tuplet3,sk=1.2,yz=Math.min(yb-1.55+.5+1.5*sk,hA-cyA-.25),b=g3.b;
        frei('triole',-1,xs[0],xm-.9,yb,yb+.5,{grp:'tri'+k,klammer:true,von:tr.i[0],bis:tr.i[2]});
        frei('triole',-1,xm+.9,xs[2],yb,yb+.5,{grp:'tri'+k,klammer:true,von:tr.i[0],bis:tr.i[2]});
        frei('triole',-1,xm-g3.w*sk/2+b[0]*sk,xm-g3.w*sk/2+b[2]*sk,yz-b[3]*sk,yz-b[1]*sk,{grp:'tri'+k,von:tr.i[0],bis:tr.i[2]})}});
    /* Haltebögen: eng an den Köpfen, gegenüber dem Hals */
    for(let i=0;i<noten.length;i++){
      const n=noten[i];if(n.nur!=='bindung')continue;
      const a=n.vorKopf,d=(bgNote.get(i)?bgNote.get(i).dir:n.stufe>=4?'ab':'auf')==='auf'?1:-1,yy=yS(n.stufe)+d*.85,xa=kopfX(a)+.55,xb=kopfX(i)-.35;
      if(xb<=xa)continue;
      const b=bogenKasten(xa,xb,yy,d);frei('bogen',-1,b.x0,b.x1,b.y0,b.y1,{bis:i,von:a,eigen:[a,i],bind:true})}
    /* Bögen über den Läufen: außerhalb aller Köpfe, Hälse, Balken und Namen im Bereich des Bogens, auf der Seite gegenüber den Hälsen der Gruppe (ohne Balken: der Mehrzahl) */
    const fest=K.filter(k=>k.art!=='zahl'&&k.art!=='taktstrich'&&k.art!=='bogen');
    for(const i of R.laeufe||[]){
      const n=noten[i];if(!n||!n.lauf)continue;
      const bis=n.lauf.bis,bn=bgNote.get(i),xa=kopfX(i)-.3,xb=kopfX(bis)+.3;
      const d0=laufBogenY(noten,i,bis,bn?bn.dir:null,false,cyA,hA).d;
      const seite=d=>{   // Höhe der Bogenenden auf der Seite d und ob der Bogen dort in die Bildfläche passt (oben bleibt Platz für die Zählzeile)
        let ext=d<0?Infinity:-Infinity;
        for(const k of fest){if(k.x1<xa-.15||k.x0>xb+.15)continue;if(d<0)ext=Math.min(ext,k.y0);else ext=Math.max(ext,k.y1)}
        const y=d<0?ext-.35:ext+.35,tief=bogenKasten(xa,xb,y,d);
        return{d,y,passt:d<0?tief.y0>=1.7-cyA:tief.y1<=hA-cyA-.15}};
      let q=seite(d0);if(!q.passt){const q2=seite(-d0);if(q2.passt)q=q2}
      const d=q.d,y=q.y,b=bogenKasten(xa,xb,y,d);   // passt er auf keiner Seite, bleibt die Überschneidung stehen und das Bild wird kleiner (bahnLage)
      meta.bogen.set(i,{d,y});
      frei('bogen',-1,b.x0,b.x1,b.y0,b.y1,{von:i,bis,lauf:true})}}
  /* Zählzeile: über allem, was in der Bahn steht (und mindestens in der Standardhöhe) */
  let oben=Infinity;for(const k of K)if(k.art!=='taktstrich')oben=Math.min(oben,k.y0);
  const zl=o.silben||R.vorTicks.concat(R.ticks).map(k=>({t:k.t,text:String(k.zahl),gross:true,zahl:k.zahl})),Apx=o.h/hA;
  const halb=Math.max(...zl.map(s=>zeileSchrift(s,true,Apx)/Apx))*.55;   // halbe Höhe der größten Schrift der Zeile
  const yn=Math.max(halb+.2-cyA,Math.min(ynStd,oben-2*KASTEN_LUFT-halb-.05));meta.yn=yn;meta.ynStd=ynStd;zl.forEach((s,k)=>{const fs=zeileSchrift(s,true,Apx)/Apx,w=Math.max(.5,s.text.length*.6*fs+.2);kasten('zahl',-300-k,s.t,-w/2,w/2,yn-fs*.55,yn+fs*.55)});
  return K}
/* Überschneidungen: Paare von Kästen, die sich berühren oder überlappen (mit KASTEN_LUFT Abstand). Eigene Teile einer Note, Hälse und Balken derselben Gruppe, ein Bogen mit den Köpfen unter ihm sowie
   die Teile einer Triolenziffer gehören zusammen und werden nicht gezählt. Rückgabe [{a,b}] (die beiden Kästen) */
function kaestenUeberschneidungen(K){
  const aus=[],L=KASTEN_LUFT;
  const kopfTeile=new Set(['kopf','vorzeichen','punkt','hilfslinie','name']);
  const zusammen=(a,b)=>{
    if(a.i>=0&&a.i===b.i)return true;
    if(a.grp!==undefined&&a.grp===b.grp)return true;
    if((a.art==='bogen'||b.art==='bogen')){const bo=a.art==='bogen'?a:b,ot=bo===a?b:a;
      if(bo.bind&&bo.eigen.includes(ot.i)&&ot.art!=='bogen'&&kopfTeile.has(ot.art))return true;
      if(bo.lauf&&ot.i>=bo.von&&ot.i<=bo.bis&&kopfTeile.has(ot.art))return true}
    if(a.pause!==undefined&&a.pause===b.pause)return true;
    return false};
  const S=K.slice().sort((a,b)=>a.x0-b.x0);
  for(let m=0;m<S.length;m++){
    const a=S[m];
    for(let n=m+1;n<S.length&&S[n].x0<a.x1+L;n++){
      const b=S[n];
      if(a.y1+L<=b.y0||b.y1+L<=a.y0)continue;
      if(a.x1+L<=b.x0)continue;
      if(a.art==='hilfslinie'&&b.art==='hilfslinie')continue;   // Hilfslinien dicht stehender Töne fließen zu einer Linie zusammen
      if((a.art==='bogen'&&b.art==='taktstrich')||(a.art==='taktstrich'&&b.art==='bogen'))continue;   // ein Bogen darf über einen Taktstrich gehen
      if(zusammen(a,b))continue;
      aus.push({a,b})}}
  return aus}
/* nötige Breite (A je Sekunde) für ein überschneidendes Paar, wenn beide am Takt hängen; sonst 0 (nicht lösbar durch Breite allein) */
function paarBedarf(u){
  let a=u.a,b=u.b;if(a.ta===undefined||b.ta===undefined)return 0;
  if(a.ta>b.ta){const x=a;a=b;b=x}
  const dt=b.ta-a.ta;if(!(dt>.01))return 0;   // gleichzeitig (auf die Millisekunde): keine Frage der Breite
  return(a.r-b.l+KASTEN_LUFT)/dt}
/* Prüfung einer Bahn: Kästen und Überschneidungen (Test über alle Stücke, Fassungen, Stufen) */
function bahnPruefung(R,o){
  const K=bahnKaesten(R,o),ue=kaestenUeberschneidungen(K);
  return{kaesten:K,ueberschneidungen:ue.map(u=>({a:{art:u.a.art,i:u.a.i},b:{art:u.b.art,i:u.b.i},kasten:[u.a,u.b].map(k=>({x0:k.x0,x1:k.x1,y0:k.y0,y1:k.y1}))}))}}
/* Breite der Bahn in A je Sekunde: das Größte aus dem Mindestabstand der Drücke (Kreisdurchmesser plus Rand), dem Mindestabstand aller Köpfe (LESEN_MIN) und dem, was die Zeichenkästen verlangen
   (wiederholt, bis nichts mehr überschneidet). Rückgabe {p, grund ('druck'|'lesen'|'kaesten'), druck, lesen, kaesten, rest (Überschneidungen, die Breite allein nicht löst)} */
function bahnBreite(R,o){
  const druck=druckAbstandA(o.knoepfe||1,o.platz)/R.dtMin,   // nur die kleinste Zeit zwischen zwei Drücken: eine Pause braucht den Platz ihres Zeichens und überlagert nichts (Kästen), bestimmt aber die Breite nicht
    lesen=LESEN_MIN/Math.max(1e-9,R.dtAlle||R.dtMin);
  let p=Math.max(druck,lesen),rest=[];const p0=p;
  for(let it=0;it<60;it++){
    const ue=kaestenUeberschneidungen(bahnKaesten(R,Object.assign({},o,{p})));
    let q=p;rest=[];
    for(const u of ue){const b=paarBedarf(u);if(b>0)q=Math.max(q,b*1.0001);else rest.push(u)}
    if(q<=p+1e-9){rest=ue.filter(u=>!(paarBedarf(u)>0));break}
    p=q}
  return{p,grund:p>p0+1e-9?'kaesten':lesen>druck?'lesen':'druck',druck,lesen,kaesten:p,rest}}
/* Lage der Bahn im Bild w×h Pixel: A (Zeilenabstand in Pixeln, höchstens A_GROSS, bei langen Takten kleiner, damit mindestens SICHT_TAKTE Takt voraus zu sehen ist, nicht unter A_KLEIN),
   Spiellinie xk, Pixel je Sekunde pps. o: {w,h,G,perk,knoepfe,namen,tamburin,silben} */
function bahnLage(R,o){
  const A0=Math.max(10,Math.min(o.h*.09,A_GROSS)),telefon=o.h<TELEFON_HOEHE,perk=!!o.perk,kr=perk?0:R.kreuze||0,cy=o.h*(o.namen?.68:.58),c=2.7+kr+1.7+4.2;
  const boden=Math.min(telefon?A_KLEIN:A_KLEIN_TABLET,A0),hart=Math.min(A_KLEIN,A0);   // boden: so klein wird A für den Vorausblick höchstens (Tablet und Rechner: die Noten bleiben groß); hart: so klein nur, wenn sonst Zeichen überlappen oder keine zwei Zählzeiten voraus zu sehen sind
  const vor=Math.max(R.vor||0,1e-6),loes=A=>bahnBreite(R,Object.assign({},o,{cyA:cy/A,hA:o.h/A}));
  const sichtA=(p,takte)=>(o.w-8)/(c+p*vor*takte);
  /* Geschwindigkeit: Die Bahn läuft höchstens GESCHW_FAKTOR mal so schnell wie vor dem Auftrag (Breite der Köpfe nach dem Abstand der Drücke und der Köpfe, bei diesem A0); dafür darf A bis zum Boden sinken */
  const frueher=A=>{const kb=1.6*A,xk0=8+A*(2.7+kr+1.7+4.2);return Math.max(1.8*kb/R.dtMin,Math.min(1.5*kb/(R.dtAlle||R.dtMin),14*kb),(o.w-xk0)/6.2)};
  let A=o.A||A0,br=loes(A);
  if(!o.A)for(let it=0;it<30;it++){
    /* Rangfolge: (1) keine Überschneidung, (2) mindestens ZAEHLZEITEN_VORAUS Zählzeiten voraus, (3) ein Takt voraus, soweit der Maßstab dafür nicht unter den Boden sinken muss */
    let neu=Math.min(A,Math.max(boden,sichtA(br.p,SICHT_TAKTE)));
    neu=Math.min(neu,sichtA(br.p,ZAEHLZEITEN_VORAUS/Math.max(1,R.zaehler||1)));
    if(!telefon&&br.p*A>GESCHW_FAKTOR*frueher(A0))neu=Math.min(neu,Math.max(boden,GESCHW_FAKTOR*frueher(A0)/br.p));   // nicht viel schneller als früher, soweit die Noten dafür nicht unter den Boden sinken
    if(br.rest.length)neu=Math.min(neu,A*.94);   // was die Breite allein nicht löst (Bogen, Triolenziffer, Zeile), löst ein kleineres Bild
    neu=Math.max(neu,hart);
    if(neu>=A-.01)break;
    A=neu;br=loes(A)}
  const links=8+A*(2.7+kr+1.7),xk=links+A*4.2;
  let ppsA=br.p;if(ppsA*A<(o.w-xk)/SICHT_MAX)ppsA=(o.w-xk)/SICHT_MAX/A;
  const pps=ppsA*A;
  if(o.meta)bahnKaesten(R,Object.assign({},o,{p:ppsA,cyA:cy/A,hA:o.h/A}));   // füllt o.meta (Höhe der Zeile, Bögen) für die Breite, die gilt
  return{A,cy,perk,xk,links,clip:links-A*.3,pps,ppsA,kopfB:A*1.6,grund:br.grund,breite:br,taktBreite:pps*vor,takteVoraus:(o.w-xk)/(pps*vor),zaehlzeitenVoraus:(o.w-xk)/(pps*vor)*(R.zaehler||1),sichtS:(o.w-xk)/pps}}
/* Der Kopf berührt den Kreis, solange seine Mitte höchstens kreisRadius plus halbe Kopfbreite von der Spiellinie entfernt ist: so lange (Sekunden, einseitig) ist die Note „im Kreis“ */
const kreisZeit=(ppsA,knoepfe)=>(kreisRadiusA(knoepfe)+KOPF_SK*1.18/2)/ppsA;
const kreisMitteZeit=(ppsA,knoepfe)=>kreisRadiusA(knoepfe)/ppsA;

const PIP_LAUF='Unter einem Bogen drückst du nur die erste Note, den Rest spielt das Instrument von selbst.';
const api={KREIS_RAND,KASTEN_LUFT,LESEN_MIN,DRUCK_MIN,SICHT_MAX,SICHT_TAKTE,A_KLEIN,A_KLEIN_TABLET,ZAEHLZEITEN_VORAUS,GESCHW_FAKTOR,TELEFON_HOEHE,A_GROSS,KOPF_SK,GANZ_SK,VZ_SK,HALS_D,EBENE,TAKT_VOR,KOPF_RX,HILFS_UEBER,KOPF_NAMEN,vzName,PAUSE_ZEICHEN,pauseZeichen,kreisRadiusA,druckAbstandA,halsLageA,balkenLageA,bogenKasten,taktAbstaende,zeileY,zeileSchrift,katalogZaehlen,ZAEHLEN_NAME,zaehlSatz,ZAHL_MIN,SILBE_MIN,pauseOrt,laufBogenY,trioleGrundlinie,paarBedarf,bahnKaesten,kaestenUeberschneidungen,bahnPruefung,bahnBreite,bahnLage,kreisZeit,kreisMitteZeit,TRIOLE_ZAEHLEN,TEILE_SILBEN,TRIOLE_WAHL,kuerzesterWert,zaehlTeile,zaehlTeileAusStellen,zaehlSilben,silbenListe,silbenAnNoten,VORZAEHL_DB,EIGEN_GAIN,EINS_DB,KURBEL_LEIT_DB,BEGLEITUNG,BEGLEIT_FOLGE,BEGLEIT_NAME,ABSTAND_MIN,ABSTAND_MAX,abstandWert,begleitAbstand,KLICK_DB,KLICK_VARIANTEN,KLICK_FOLGE,KLICK_STANDARD,klickVariante,klickForm,klickHuelle,klickPegel,klickKurve,klickSpielen,metronomAn,METRONOM_NAME,METRONOM_FRAGE,METRONOM_NEIN,METRONOM_JA,PEGEL,eigenPegel,begleitGain,klickGain,begleitTonGain,begleitungsStufe,kopfZeiten,notenAnfang,druckZahl,schnellerErlaubt,balkenGruppen,notenwertGueltig,pausenStuecke,zaehlPlan,spielPlan,taktZeit,zeitAnStelle,deckt,melodieFuer,LAUF_GRENZE,ausschnittNoten,FASSUNGEN,FASSUNG_FOLGE,hatProfi,fassungWahl,fassungMerken,katalogFassung,notenZahl,PIP_LAUF,melodisch,hatTonhoehen,STUFEN,stufeWahl,naechsteStufe,stufeAnzeige,stufeFrage,tonhoehenWort,tonName,tonKnoepfe,ausschnittFuenf,FALSCH_ANTEIL,TON_FARBEN,TON_TASTEN,grundInstrument,ansageEinreihen,ansageJetzt,ANSAGE_MIN,runden,KREUZ_REIHE,KREUZ_STUFE,einsaetzeJeSekunde,empfohlenesTempo,startTempo,ZIEL_EINSAETZE,begrenzen,versatzAusTippern,versatzNachfuehren,mitzaehlFenster,tonMidi,grundTakt,eAusKatalog,gesamtRunde,durchgangAnhaengen,wertungDurchgang,SELBST_RATEN,stufeSchneller,tempoName,schnellerWerden,entscheidungsZeit,leerlauf,kontextSpiel,spielKontext,VERSATZ_MAX,zeitgeberArt,latenzStart,tonStufe,vorzeichenFuer,notenForm,pausenZerlegen,taktAchtel,STANDARD,TEMPI,INSTRUMENTE,STUECKE,TEMPO_FOLGE,SPEICHER,ersterTakt,rundenNoten,strecken,einsatzPunkte,haltenPunkte,HALTEN_ANTEIL,laengenBalken,balkenSpanne,BALKEN_ANFANG,balkenDeckkraft,balkenRest,knopfLage,abgangArt,BALKEN_MIN,BALKEN_LUECKE,BALKEN_FARBEN,wertungNote,komboSchritt,durchschnitt,geschafft,wortFuer,ergebnisSatz,
  bestKey,bestAktualisieren,herausforderung,tonWaehlen,zuordnen,neueRunde,rundeAuswerten,versatzAusAbweichungen,EINSTIMM,einstimmReihe,einstimmenNeu,einstimmenDruckZeit,einstimmenDruck,einstimmenZeit,einstimmenAnzeige,einstimmenErgebnis,kennenBeutel,KURZ_MAX,LANG_MIN,haltenPasst,ablaufStart,ablaufSchritt,frageNeu,frageFaellig,frageStellen,frageBeantwortet,kennenSchluessel,kennenAngeboten,kennenMerken,einstimmenAnzahl,einstimmenZaehlen,alleVergessen,AKKUSATIV,schlagwerk,einstimmWort,tonSprech,PIP,KURBEL_POS,KURBEL_WORT,KURBEL_RICHTUNG,KURBEL_STUFEN,kurbelStufeWahl,kurbelStufeAnzeige,kurbelPlan,kurbelKnopf,kurbelZahl,kurbelWinkel,kurbelZahlVonKnopf,kurbelDrehung,kurbelNaechsteEins,kurbelEinsFuer,kurbelDruckArt,KURBEL_STEHEN,kurbelGrenzen,kurbelGewicht,kurbelNeu,kurbelDruck,kurbelFaktor,kurbelRate,kurbelSchlagPos,kurbelPosVonSchlag,kurbelPhasenFehler,KURBEL_SPRUNG,kurbelNachgeregelt,kurbelFortschritt,sauberNeu,sauberDruck,sauberVerdorben,festFenster,festSauber,festNeu,festDruck,festZeit,EINKURBELN,einkurbelnNeu,einkurbelnDruck,einkurbelnZeit,einkurbelnAnzeige};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else wurzel.Takt=api;
})(typeof window!=='undefined'?window:globalThis);
