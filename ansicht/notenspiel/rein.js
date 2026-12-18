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
  /* in der Fassung der Drehorgel (nur für das Kurbeln im Takt, Abschnitt unten; sonst nicht in der Auswahl der Stücke) */
  'marsch-drehorgel':{name:'Marsch, Drehorgel',datei:'marsch/marsch-drehorgel-1-16.mp3',katalog:'marsch',kreuze:2,kurbel:true},
  'trepak-drehorgel':{name:'Trepak, Drehorgel',datei:'trepak/trepak-drehorgel-1-48.mp3',katalog:'trepak',kreuze:0,kurbel:true}};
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
/* Notenwert in Achteln -> Zeichen */
const NOTENFORM={1:{kopf:'voll',stiel:true,fahne:1,punkt:false},2:{kopf:'voll',stiel:true,fahne:0,punkt:false},3:{kopf:'voll',stiel:true,fahne:0,punkt:true},
  4:{kopf:'offen',stiel:true,fahne:0,punkt:false},6:{kopf:'offen',stiel:true,fahne:0,punkt:true},8:{kopf:'ganz',stiel:false,fahne:0,punkt:false},12:{kopf:'ganz',stiel:false,fahne:0,punkt:true}};
function notenForm(achtel){const f=NOTENFORM[achtel];if(!f)throw new Error('Ungültiger Notenwert: '+achtel);return f}
/* Lücke in Achteln -> Pausen (größte zuerst: 8 ganze, 4 halbe, 2 Viertel, 1 Achtel) */
function pausenZerlegen(achtel){const l=[];for(const w of[8,4,2,1])while(achtel>=w){l.push(w);achtel-=w}return l}
const taktAchtel=takt=>{const m=String(takt).match(/^(\d+)\/(\d+)$/);if(!m)throw new Error('Ungültiger Takt: '+takt);return{zaehler:+m[1],nenner:+m[2],achtel:+m[1]*8/+m[2]}};

/* Noten einer Runde. e = Eintrag aus zeiten.json; o = {instrument,takte,rate,katalog}. katalog = {takt,noten:[[Ton,Achtel]]} aus KATALOG.melodien.
   Flöte: die Katalognoten, verbunden mit ihrem Einsatz t aus e.melodie (Notenwert und Notenbild aus dem Katalog, nicht aus der klingenden Länge d).
   Triangel und Tamburin: die Zählzeiten (e.zaehlzeiten, e.betont). Die Runde beginnt am Anfang des Takts, in dem die erste Katalognote steht.
   Alle Zeiten in Spielzeit: (Medienzeit − Beginn dieses Takts) / rate. Die Flöte spielt höchstens so viele Takte, wie der Katalog Noten hat.
   Rückgabe {noten,pausen,ticks,vorTicks,taktlinien,vor,ende,von,takt0,takt1,rate,zaehler,dtMin}:
   noten: {t,d,kurz,knopf,takt,zz,i?,ton?,midi?,achtel?,stufe?,vz?}; d ist der Notenwert in Sekunden (bei Schlag 0), kurz: Achtel und kürzer sowie Schläge.
   vorTicks: zwei Takte Vorlauf (t negativ) {t,zahl,stark,los}; ticks: die Zählzeiten der Runde {t,zahl,stark}; taktlinien: Zeiten der Taktstriche (auch im Vorlauf). */
function rundenNoten(e,o){
  const rate=o.rate>0?o.rate:1,inst=o.instrument||'floete',anz=Math.max(1,o.takte|0||STANDARD.takte);
  const mel=e.melodie||[],kat=o.katalog;
  if(!kat||!mel.length)throw new Error('Katalog oder Einsätze fehlen');
  const{zaehler,achtel:barE}=taktAchtel(kat.takt);
  const takt0=mel[0].takt,e0=Math.round(mel[0].zz*2);
  const von=taktBeginn(e,takt0)??0,barMedia=(taktBeginn(e,takt0+1)??von+1)-von,achtelMedia=barMedia/barE;
  const zeit=s=>runden(Math.max(0,s-von)/rate);
  const betont=e.betont||{};
  const n=Math.min(mel.length,kat.noten.length);
  /* Lage jeder Katalognote in Achteln ab Taktanfang */
  const lage=[];let pos=e0;for(let i=0;i<n;i++){lage.push(pos);pos+=kat.noten[i][1]}
  const deckung=Math.ceil(pos/barE);
  const takt1=Math.min(takt0+(melodisch(inst)?Math.min(anz,deckung):anz)-1,e.letzter_takt);
  const bis=taktBeginn(e,takt1+1)??e.dauer;
  const innen=t=>t>=takt0&&t<=takt1;
  let noten=[],pausen=[];
  if(melodisch(inst)){
    for(let i=0;i<n;i++){
      const a=kat.noten[i][1],m=mel[i],b=Math.floor(lage[i]/barE);
      if(b>takt1-takt0)break;
      const ts=tonStufe(kat.noten[i][0]);
      noten.push({i,t:zeit(m.t),d:runden(a*achtelMedia/rate),kurz:a<=1,knopf:o.knoepfe?Math.max(0,o.knoepfe.findIndex(k=>k.ton===kat.noten[i][0])):0,takt:takt0+b,zz:m.zz,midi:m.midi,tmidi:tonMidi(kat.noten[i][0]),ton:kat.noten[i][0],achtel:a,stufe:ts.stufe,vz:vorzeichenFuer(kat.noten[i][0],o.kreuze),pos:lage[i]})}
    let ende=0;
    const luecke=(von0,bis0)=>{let p=von0;for(const w of pausenZerlegen(bis0-von0)){pausen.push({t:runden(p*achtelMedia/rate),achtel:w});p+=w}};
    noten.forEach((nt,k)=>{if(nt.pos>ende)luecke(ende,nt.pos);ende=nt.pos+nt.achtel});
    if(noten.length&&noten[0].pos>0&&!pausen.length)luecke(0,noten[0].pos)}
  else{
    for(const z of e.zaehlzeiten||[]){
      if(!innen(z[0]))continue;
      const art=betont[String(z[1])];
      if(grundInstrument(inst)==='triangel'){if(art)noten.push({t:zeit(z[2]),d:0,kurz:true,knopf:0,takt:z[0],zz:z[1],ton:art==='stark'?'offen':'gedaempft',stark:art==='stark'})}
      else noten.push({t:zeit(z[2]),d:0,kurz:true,knopf:art?1:0,takt:z[0],zz:z[1],ton:art?'schlag':'schuettler',stark:!!art})}}
  noten.sort((a,b)=>a.t-b.t);
  const ticks=(e.zaehlzeiten||[]).filter(z=>innen(z[0])).map(z=>({t:zeit(z[2]),stark:!!betont[String(z[1])],zahl:z[1]}));
  const vor=runden(barMedia/rate);
  const vorTicks=[];
  for(const bar of[-2,-1])for(let k=0;k<zaehler;k++)vorTicks.push({t:runden(bar*vor+k*vor/zaehler),zahl:k+1,stark:k===0,los:bar===-1&&k===zaehler-1});
  const taktlinien=[-2*vor,-vor];
  for(let t=takt0;t<=takt1+1;t++){const b=taktBeginn(e,t);if(b!=null)taktlinien.push(zeit(b))}
  let dtMin=Infinity;for(let k=1;k<noten.length;k++)dtMin=Math.min(dtMin,noten[k].t-noten[k-1].t);
  if(!Number.isFinite(dtMin)||dtMin<=0)dtMin=vor/zaehler;
  return{takt:kat.takt,kreuze:o.kreuze||0,noten,pausen,ticks,vorTicks,taktlinien,vor,ende:runden(Math.max(0,bis-von)/rate),von,takt0,takt1,rate,zaehler,dtMin}}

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
  const zwei=((opt&&opt.knoepfe)||1)>1,B=noten.map((n,i)=>({i,t:n.t,laenge:n.kurz?BALKEN_MIN:HALTEN_ANTEIL*n.d,spur:zwei?n.knopf:0,knopf:n.knopf,kurz:!!n.kurz,vor:null,nach:null}));
  const letzt=[];for(let k=B.length-1;k>=0;k--){const b=B[k],nach=letzt[b.spur];if(nach!==undefined){b.laenge=Math.max(0,Math.min(b.laenge,nach-b.t-BALKEN_LUECKE));b.nach=nach}letzt[b.spur]=b.t}
  const vorher=[];for(const b of B){if(vorher[b.spur]!==undefined)b.vor=vorher[b.spur];vorher[b.spur]=b.t}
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
function ausschnittFuenf(noten,takt,anfang,max){
  max=max||5;anfang=anfang||0;
  const barE=taktAchtel(takt).achtel,n=noten.length,von=[],bis=[];let p=anfang;
  for(const[,a]of noten){von.push(p);p+=a;bis.push(p)}
  const midis=noten.map(x=>tonMidi(x[0])),gesamt=new Set(midis).size;
  const ergebnis=(a,b)=>({von:a,bis:b,takt0:Math.floor(von[a]/barE),takt1:Math.floor((bis[b]-1)/barE),toene:[...new Map(noten.slice(a,b+1).map(x=>[tonMidi(x[0]),x[0]])).entries()].sort((x,y)=>x[0]-y[0]).map(x=>x[1]),gesamt,achtel:bis[b]-von[a]});
  if(n&&gesamt<=max)return ergebnis(0,n-1);
  let best=null,bestAny=null;
  for(let i=0;i<n;i++){
    if(von[i]%barE!==0)continue;
    const d=new Set();
    for(let j=i;j<n;j++){
      d.add(midis[j]);if(d.size>max)break;
      const l=bis[j]-von[i];
      if(!bestAny||l>bestAny.l)bestAny={i,j,l};
      if((j===n-1||bis[j]%barE===0)&&(!best||l>best.l))best={i,j,l}}}
  const w=best&&best.l>=2*barE?best:bestAny||best;
  if(!w){let j=0;const d=new Set();while(j<n&&(d.add(midis[j]),d.size<=max))j++;return ergebnis(0,Math.max(0,j-1))}
  return ergebnis(w.i,w.j)}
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
  const z=noten.map(()=>({falsch:null,druck:null,los:null,fertig:false,punkte:0,gewertet:0,faktor:1}));
  const offen=new Map();let k={serie:0,beste:0},summe=0,getroffen=0,fertige=0;
  function fertig(i,los){
    const n=noten[i],s=z[i];s.fertig=true;s.los=los;
    s.punkte=wertungNote(n,s.druck,los,o,fen(i));if(s.falsch)s.punkte=Math.round(s.punkte*FALSCH_ANTEIL);
    const r=komboSchritt(k,s.punkte,o);k={serie:r.serie,beste:r.beste};
    s.faktor=r.faktor;s.gewertet=r.gewertet;summe+=r.gewertet;if(s.punkte>=o.treffer)getroffen++;fertige++;
    return{i,punkte:s.punkte,faktor:r.faktor,gewertet:r.gewertet,serie:k.serie,verpasst:s.druck==null,falsch:s.falsch||undefined}}
  const R={
    noten,zustand:z,optionen:o,
    /* Das Notenfeld ist um einen weiteren Durchgang gewachsen (selbst spielen im Kreis, durchgangAnhaengen): Zustände ergänzen; Serie und Kombo laufen weiter */
    anhaengen(){while(z.length<noten.length)z.push({falsch:null,druck:null,los:null,fertig:false,punkte:0,gewertet:0,faktor:1})},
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
      const d=noten.length?summe/noten.length:0;
      return{getroffen,gesamt:noten.length,serie:k.beste,aktuelleSerie:k.serie,summe,durchschnitt:d,wert:Math.round(d),geschafft:geschafft(d,o.schwelle),fertig:fertige===noten.length}}};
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
  const m0=(e.melodie||[])[0],takt0=m0?m0.takt:ersterTakt(e),e0=m0?Math.round(m0.zz*2):0;
  let pos=e0;const mel=kat.noten.map(([ton,a],i)=>{const n={i,t:runden(pos*ach),d:runden(a*ach*.9),midi:tonMidi(ton),takt:takt0+Math.floor(pos/barE),zz:(pos%barE)/2};pos+=a;return n});
  const nT=Math.ceil(pos/barE),zz=[];
  for(let k=0;k<nT;k++)for(let z=0;z<zaehler;z++)zz.push([takt0+k,z+1,runden(k*bar+z*bar/zaehler)]);
  return{takt:kat.takt,erster_takt:takt0,letzter_takt:takt0+nT-1,dauer:runden(nT*bar),takte:Array.from({length:nT+1},(_,k)=>[takt0+k,runden(k*bar)]),zaehlzeiten:zz,betont:e.betont||{},melodie:mel,stimme:mel,tempo:e.tempo}}
/* Gesamte Runde aus dem ersten Durchgang P: Kopie, in die weitere Durchgänge angehängt werden. Jede Note trägt ihren Durchgang dg. */
function gesamtRunde(P){
  const G=Object.assign({},P,{noten:P.noten.map(n=>Object.assign({},n,{dg:0})),pausen:P.pausen.slice(),ticks:P.ticks.slice(),taktlinien:P.taktlinien.slice()});
  G.durchgaenge=[{dg:0,start:0,ende:P.ende,rate:P.rate,von:0,bis:P.noten.length}];return G}
/* Durchgang P (mit eigener Zeit ab 0) ohne Lücke hinten anhängen. Gibt die neuen Noten zurück (dieselben Objekte wie in G.noten). */
function durchgangAnhaengen(G,P){
  const off=G.ende,dg=G.durchgaenge.length,von=G.noten.length;
  const neu=P.noten.map((n,k)=>Object.assign({},n,{t:runden(n.t+off),dg,i:von+k}));
  G.noten.push(...neu);
  for(const p of P.pausen)G.pausen.push(Object.assign({},p,{t:runden(p.t+off)}));
  for(const k of P.ticks)G.ticks.push(Object.assign({},k,{t:runden(k.t+off)}));
  for(const t of P.taktlinien){const u=runden(t+off);if(t>=0&&!G.taktlinien.some(x=>Math.abs(x-u)<1e-6))G.taktlinien.push(u)}
  G.ende=runden(off+P.ende);G.rate=P.rate;
  G.dtMin=Math.min(G.dtMin,P.dtMin);
  G.durchgaenge.push({dg,start:off,ende:G.ende,rate:P.rate,von,bis:G.noten.length});
  return neu}
/* Wertung eines Durchgangs: Punkte sind der Durchschnitt der gewerteten Noten dieses Durchgangs (wie ergebnis() der ganzen Runde) */
function wertungDurchgang(noten,z,dg,opt){
  const o=Object.assign({},STANDARD,opt||{});let summe=0,gesamt=0,getroffen=0,fertig=0,serie=0,beste=0;
  noten.forEach((n,i)=>{
    if((n.dg||0)!==dg)return;gesamt++;const s=z[i];if(!s.fertig)return;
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
const einsaetzeJeSekunde=R=>R.ende>0?R.noten.length/R.ende:0;
/* Tempostufe, bei der die Einsätze je Sekunde dem Ziel am nächsten kommen (dichte100: Einsätze je Sekunde im Originaltempo); bei Gleichstand das schnellere */
function empfohlenesTempo(dichte100,ziel){
  const z=ziel>0?ziel:ZIEL_EINSAETZE;let best=null,bd=Infinity;
  for(const k of[...TEMPO_FOLGE].reverse()){const d=Math.abs(Math.log(Math.max(1e-6,dichte100)*TEMPI[k].rate/z));if(d<bd-1e-9){bd=d;best=k}}
  return best}
/* Starttempo für ein Instrument in einem Stück: nach der Notendichte der ersten acht Takte im Originaltempo */
function startTempo(e,kat,inst,kreuze){
  return empfohlenesTempo(einsaetzeJeSekunde(rundenNoten(e,{instrument:inst,takte:8,rate:1,katalog:kat,kreuze})))}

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

/* Balkengruppen: aufeinanderfolgende Achtel innerhalb einer Zählzeit (4/4, 3/4, 2/4 je Viertel, 2/2 je Halbe, 6/8, 3/8, 12/8 je punktierte Viertel), Pausen und längere Noten trennen,
   dieselbe Regel wie im Notenbild (ansicht/notenbild.js). Rückgabe {liste:[[Notenindex]], von:{Index:Gruppe}}. */
function balkenGruppen(R){
  const m=String(R.takt||'4/4').split('/').map(Number),z=m[0],nn=m[1],zaehlzeit=nn===2?4:nn===8?(z%3===0?3:2):2,liste=[],von={};let akt=[];
  const zu=()=>{if(akt.length>1)liste.push(akt);akt=[]};
  R.noten.forEach((n,i)=>{
    if(n.achtel!==1||n.stufe===undefined){zu();return}
    const l=akt.length?R.noten[akt[akt.length-1]]:null;
    if(l&&l.pos+l.achtel===n.pos&&Math.floor(l.pos/zaehlzeit)===Math.floor(n.pos/zaehlzeit))akt.push(i);else{zu();akt=[i]}});
  zu();liste.forEach((g,gi)=>g.forEach(i=>{von[i]=gi}));return{liste,von}}
const api={balkenGruppen,melodisch,hatTonhoehen,STUFEN,stufeWahl,naechsteStufe,stufeAnzeige,stufeFrage,tonhoehenWort,tonName,tonKnoepfe,ausschnittFuenf,FALSCH_ANTEIL,TON_FARBEN,TON_TASTEN,grundInstrument,ansageEinreihen,ansageJetzt,ANSAGE_MIN,runden,KREUZ_REIHE,KREUZ_STUFE,einsaetzeJeSekunde,empfohlenesTempo,startTempo,ZIEL_EINSAETZE,begrenzen,versatzAusTippern,versatzNachfuehren,mitzaehlFenster,tonMidi,grundTakt,eAusKatalog,gesamtRunde,durchgangAnhaengen,wertungDurchgang,SELBST_RATEN,stufeSchneller,tempoName,schnellerWerden,entscheidungsZeit,leerlauf,kontextSpiel,spielKontext,VERSATZ_MAX,zeitgeberArt,latenzStart,tonStufe,vorzeichenFuer,notenForm,pausenZerlegen,taktAchtel,STANDARD,TEMPI,INSTRUMENTE,STUECKE,TEMPO_FOLGE,SPEICHER,ersterTakt,rundenNoten,strecken,einsatzPunkte,haltenPunkte,HALTEN_ANTEIL,laengenBalken,balkenSpanne,BALKEN_ANFANG,balkenDeckkraft,balkenRest,knopfLage,abgangArt,BALKEN_MIN,BALKEN_LUECKE,BALKEN_FARBEN,wertungNote,komboSchritt,durchschnitt,geschafft,wortFuer,ergebnisSatz,
  bestKey,bestAktualisieren,herausforderung,tonWaehlen,zuordnen,neueRunde,rundeAuswerten,versatzAusAbweichungen,EINSTIMM,einstimmReihe,einstimmenNeu,einstimmenDruckZeit,einstimmenDruck,einstimmenZeit,einstimmenAnzeige,einstimmenErgebnis,kennenBeutel,KURZ_MAX,LANG_MIN,haltenPasst,ablaufStart,ablaufSchritt,frageNeu,frageFaellig,frageStellen,frageBeantwortet,kennenSchluessel,kennenAngeboten,kennenMerken,einstimmenAnzahl,einstimmenZaehlen,alleVergessen,AKKUSATIV,schlagwerk,einstimmWort,tonSprech,PIP,KURBEL_POS,KURBEL_WORT,KURBEL_RICHTUNG,KURBEL_STUFEN,kurbelStufeWahl,kurbelStufeAnzeige,kurbelPlan,kurbelKnopf,kurbelZahl,kurbelWinkel,kurbelZahlVonKnopf,kurbelDrehung,kurbelNaechsteEins,kurbelEinsFuer,kurbelDruckArt,KURBEL_STEHEN,kurbelGrenzen,kurbelGewicht,kurbelNeu,kurbelDruck,kurbelFaktor,kurbelRate,kurbelSchlagPos,kurbelPosVonSchlag,kurbelPhasenFehler,KURBEL_SPRUNG,kurbelNachgeregelt,kurbelFortschritt,sauberNeu,sauberDruck,sauberVerdorben,festFenster,festSauber,festNeu,festDruck,festZeit,EINKURBELN,einkurbelnNeu,einkurbelnDruck,einkurbelnZeit,einkurbelnAnzeige};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else wurzel.Takt=api;
})(typeof window!=='undefined'?window:globalThis);
