"use strict";
/* Notenspiel (Werkstatt, Strang ansicht): Noten laufen von rechts auf einen Zielkreis zu, das Kind drückt, hält und lässt los.
   Oben die reinen Rechenfunktionen (in Node getestet, tests/werkstatt-takt.test.js), unten Klang, Uhr und Darstellung (nur im Browser).
   Die Notenwerte stammen aus audio/stuecke/zeiten.json (Felder stimme, zaehlzeiten, betont, takte), die Einzeltöne aus audio/spiel/index.json.
   Alle Zeiten der Noten sind Spielzeit in Sekunden: 0 = Beginn der Runde, bereits durch das Tempo gestreckt (Medienzeit / rate).
   Es wird kein HTML aus Daten gebaut: Knoten entstehen mit createElement, gemalt wird auf eine Zeichenfläche. */
(function(wurzel){

/* ---------- rein ---------- */
const STANDARD={weitStart:2,startFaktor:1.5,fenster:.30,schwelle:100,schritt:.1,takte:8,faktorMax:2,kurz:.25,treffer:50};
const TEMPI={schnecke:{name:'Schnecke',rate:.6,tempo:'Schneckentempo'},spaziergang:{name:'Spaziergang',rate:.8,tempo:'Spaziergang-Tempo'},marsch:{name:'Marsch',rate:1,tempo:'Marschtempo'}};
const TEMPO_FOLGE=['schnecke','spaziergang','marsch'];
const INSTRUMENTE={
  floete:{name:'Flöte',knoepfe:['spielen'],hilfe:'Alle Töne der Melodie, drücken und halten'},
  triangel:{name:'Triangel',knoepfe:['schlagen'],hilfe:'Nur die betonten Zählzeiten, kurze Schläge'},
  tamburin:{name:'Tamburin',knoepfe:['rasseln','schlagen'],hilfe:'Rasseln auf die leichten, schlagen auf die betonten Zählzeiten'}};
/* katalog: Schlüssel in KATALOG.melodien (raeume.js); kreuze: Zahl der Kreuze der Tonart am Schlüssel (D-Dur: 2) */
const STUECKE={
  'marsch-klavier':{name:'Marsch, Klavier',datei:'marsch/marsch-klavier-1-16.mp3',katalog:'marsch',kreuze:2},
  'marsch-orchester':{name:'Marsch, Orchester',datei:'marsch/marsch-orchester-1-16.mp3',katalog:'marsch',kreuze:2},
  'walzer-klavier':{name:'Walzer, Klavier',datei:'walzer/walzer-klavier-34-60.mp3',katalog:'walzer',kreuze:2},
  'walzer-orchester':{name:'Walzer, Orchester',datei:'walzer/walzer-orchester-34-60.mp3',katalog:'walzer',kreuze:2}};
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
  const takt1=Math.min(takt0+(inst==='floete'?Math.min(anz,deckung):anz)-1,e.letzter_takt);
  const bis=taktBeginn(e,takt1+1)??e.dauer;
  const innen=t=>t>=takt0&&t<=takt1;
  let noten=[],pausen=[];
  if(inst==='floete'){
    for(let i=0;i<n;i++){
      const a=kat.noten[i][1],m=mel[i],b=Math.floor(lage[i]/barE);
      if(b>takt1-takt0)break;
      const ts=tonStufe(kat.noten[i][0]);
      noten.push({i,t:zeit(m.t),d:runden(a*achtelMedia/rate),kurz:a<=1,knopf:0,takt:takt0+b,zz:m.zz,midi:m.midi,ton:kat.noten[i][0],achtel:a,stufe:ts.stufe,vz:vorzeichenFuer(kat.noten[i][0],o.kreuze),pos:lage[i]})}
    let ende=0;
    const luecke=(von0,bis0)=>{let p=von0;for(const w of pausenZerlegen(bis0-von0)){pausen.push({t:runden(p*achtelMedia/rate),achtel:w});p+=w}};
    noten.forEach((nt,k)=>{if(nt.pos>ende)luecke(ende,nt.pos);ende=nt.pos+nt.achtel});
    if(noten.length&&noten[0].pos>0&&!pausen.length)luecke(0,noten[0].pos)}
  else{
    for(const z of e.zaehlzeiten||[]){
      if(!innen(z[0]))continue;
      const art=betont[String(z[1])];
      if(inst==='triangel'){if(art)noten.push({t:zeit(z[2]),d:0,kurz:true,knopf:0,takt:z[0],zz:z[1],ton:art==='stark'?'offen':'gedaempft',stark:art==='stark'})}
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
const HALTEN_ANTEIL=.6; // ab 60 Prozent des Notenwerts gilt das Halten als voll erfüllt (die Stücke sind abgesetzt gespielt)
/* Halten: Anteil des Notenwerts, der gehalten wurde, geteilt durch 0,6, höchstens 100 */
function haltenPunkte(n,druck,los,fenster){
  const a=Math.max(druck,n.t),b=Math.min(los,n.t+n.d);
  return 100*Math.min(1,Math.max(0,b-a)/(HALTEN_ANTEIL*n.d))}
/* Längenbalken unter den Noten, reine Geometrie in Sekunden: {i,t,laenge,spur,knopf,kurz}. Länge = HALTEN_ANTEIL mal Notenwert (wer bis zum Ende hält, bekommt die vollen Haltepunkte);
   kurze Noten und Schläge: feste Länge BALKEN_MIN; vor dem nächsten Balken derselben Spur bleibt BALKEN_LUECKE frei. Spur = Knopf, wenn es zwei Knöpfe gibt, sonst 0. */
const BALKEN_MIN=.14,BALKEN_LUECKE=.07,BALKEN_FARBEN=['#2a6fdb','#d9731a'];
function laengenBalken(noten,opt){
  const zwei=((opt&&opt.knoepfe)||1)>1,B=noten.map((n,i)=>({i,t:n.t,laenge:n.kurz?BALKEN_MIN:HALTEN_ANTEIL*n.d,spur:zwei?n.knopf:0,knopf:n.knopf,kurz:!!n.kurz}));
  const letzt=[];for(let k=B.length-1;k>=0;k--){const b=B[k],nach=letzt[b.spur];if(nach!==undefined)b.laenge=Math.max(0,Math.min(b.laenge,nach-b.t-BALKEN_LUECKE));letzt[b.spur]=b.t}
  return B}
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
const wortFuer=p=>p>=90?'Genau!':p>=70?'Gut!':p>=50?'Weiter so!':p>=25?'Fast!':'';
function ergebnisSatz(getroffen,gesamt,serie){return`Du hast ${getroffen} von ${gesamt} Noten getroffen, längste Serie ${serie}.`}
const bestKey=(instrument,tempo)=>instrument+'|'+tempo;
/* Bestwert fortschreiben; gibt {best,neu} zurück (neu: besser als der alte Wert) */
function bestAktualisieren(speicher,key,wert){const alt=speicher[key],neu=!(alt>=wert);if(neu)speicher[key]=wert;return{best:speicher[key],neu:neu&&alt!==undefined}}
/* Die Herausforderung nach „geschafft“: erst langsameres Tempo -> schnelleres, dann Mitspielen -> Selbst spielen */
function herausforderung(stufe,tempo){
  const i=TEMPO_FOLGE.indexOf(tempo);
  if(i>=0&&i<TEMPO_FOLGE.length-1)return`Schaffst du es auch im ${TEMPI[TEMPO_FOLGE[i+1]].tempo}?`;
  if(stufe==='mitspielen')return'Schaffst du es auch, wenn du jetzt selbst spielst?';
  return'Du hast alles geschafft. Probiere ein anderes Instrument!'}
/* Einzelton für eine Tonhöhe: erst in den Tonumfang des Instruments schieben (Oktaven), dann den nächsten vorhandenen nehmen.
   toene: Objekt {name:{midi,datei,…}} aus audio/spiel/index.json. */
function tonWaehlen(toene,midi){
  const l=Object.values(toene||{}).filter(t=>Number.isFinite(t.midi));if(!l.length)return null;
  const lo=Math.min(...l.map(t=>t.midi)),hi=Math.max(...l.map(t=>t.midi));
  let m=midi;while(m<lo)m+=12;while(m>hi)m-=12;
  return l.reduce((b,t)=>Math.abs(t.midi-m)<Math.abs(b.midi-m)?t:b)}

/* Zuordnung eines Drucks: die offene Note derselben Taste, deren Einsatz am nächsten liegt, im Fenster. -1: keine */
function zuordnen(noten,zustand,knopf,t,fenster){
  let best=-1,bd=Infinity;
  for(let i=0;i<noten.length;i++){
    if(zustand[i].fertig||zustand[i].druck!=null||noten[i].knopf!==knopf)continue;
    const d=Math.abs(noten[i].t-t),f=typeof fenster==='function'?fenster(i):fenster;if(d<=f&&d<bd){bd=d;best=i}}
  return best}

/* Eine Runde mit Wertung. druck(knopf,t,id) beim Drücken, los(id,t) beim Loslassen, zeit(t) lässt verpasste und zu lang gehaltene Noten fertig werden.
   Jeder Aufruf gibt die dabei fertig gewordenen Noten als Ereignisse {i,punkte,faktor,gewertet,serie,verpasst} zurück. */
function neueRunde(noten,opt){
  const o=Object.assign({},STANDARD,opt||{});
  const fen=i=>i<o.weitStart?o.fenster*o.startFaktor:o.fenster;
  const z=noten.map(()=>({druck:null,los:null,fertig:false,punkte:0,gewertet:0,faktor:1}));
  const offen=new Map();let k={serie:0,beste:0},summe=0,getroffen=0,fertige=0;
  function fertig(i,los){
    const n=noten[i],s=z[i];s.fertig=true;s.los=los;
    s.punkte=wertungNote(n,s.druck,los,o,fen(i));
    const r=komboSchritt(k,s.punkte,o);k={serie:r.serie,beste:r.beste};
    s.faktor=r.faktor;s.gewertet=r.gewertet;summe+=r.gewertet;if(s.punkte>=o.treffer)getroffen++;fertige++;
    return{i,punkte:s.punkte,faktor:r.faktor,gewertet:r.gewertet,serie:k.serie,verpasst:s.druck==null}}
  const R={
    noten,zustand:z,optionen:o,
    /* Das Notenfeld ist um einen weiteren Durchgang gewachsen (selbst spielen im Kreis, durchgangAnhaengen): Zustände ergänzen; Serie und Kombo laufen weiter */
    anhaengen(){while(z.length<noten.length)z.push({druck:null,los:null,fertig:false,punkte:0,gewertet:0,faktor:1})},
    druck(knopf,t,id){
      const i=zuordnen(noten,z,knopf,t,fen);if(i<0)return{i:-1};
      z[i].druck=t;
      if(noten[i].d<o.kurz)return{i,ereignis:fertig(i,t)};
      offen.set(id,i);return{i,halten:true}},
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
  if(d.length<TIPPER_MIN)return{versatz:null,grund:'zu wenige',n:d.length};
  let m=median(d);const gut=d.filter(x=>Math.abs(x-m)<=AUSREISSER);
  if(gut.length<TIPPER_MIN)return{versatz:null,grund:'zu wenige',n:gut.length};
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

const api={einsaetzeJeSekunde,empfohlenesTempo,startTempo,ZIEL_EINSAETZE,begrenzen,versatzAusTippern,versatzNachfuehren,mitzaehlFenster,tonMidi,grundTakt,eAusKatalog,gesamtRunde,durchgangAnhaengen,wertungDurchgang,SELBST_RATEN,stufeSchneller,tempoName,schnellerWerden,entscheidungsZeit,leerlauf,kontextSpiel,spielKontext,VERSATZ_MAX,zeitgeberArt,latenzStart,tonStufe,vorzeichenFuer,notenForm,pausenZerlegen,taktAchtel,STANDARD,TEMPI,INSTRUMENTE,STUECKE,TEMPO_FOLGE,SPEICHER,ersterTakt,rundenNoten,strecken,einsatzPunkte,haltenPunkte,HALTEN_ANTEIL,laengenBalken,BALKEN_ANFANG,balkenDeckkraft,balkenRest,knopfLage,abgangArt,BALKEN_MIN,BALKEN_LUECKE,BALKEN_FARBEN,wertungNote,komboSchritt,durchschnitt,geschafft,wortFuer,ergebnisSatz,
  bestKey,bestAktualisieren,herausforderung,tonWaehlen,zuordnen,neueRunde,rundeAuswerten};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else wurzel.Takt=api;
if(typeof document==='undefined')return;

/* ---------- Browser: Klang, Uhr, Darstellung ---------- */
const WEG_SPIEL='../../audio/spiel/',WEG_STUECK='../../audio/stuecke/';
const $=id=>document.getElementById(id);
const knoten=(tag,attr,...kinder)=>{const k=document.createElement(tag);for(const[a,v]of Object.entries(attr||{}))a==='text'?k.textContent=v:k.setAttribute(a,v);k.append(...kinder);return k};
const ruhig=()=>!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
let ZEITEN=null,SPIEL=null,ktxObj=null;const puffer={},aufnahmen={};
const ERZWINGEN=(()=>{try{return new URLSearchParams(location.search).get('zeitgeber')}catch(e){return null}})(); // ?zeitgeber=element erzwingt den Rückfall (zum Messen)
const einst={stufe:'mitspielen',tempo:'schnecke',instrument:'floete',stueck:'marsch-klavier',balken:true,klick:true,halten:false,mitzaehlen:true};
let S=null; // laufende Runde: {R,runde,phase,…}
let rahmen=0;

function ktx(){try{if(!ktxObj){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;ktxObj=new A()}if(ktxObj.state==='suspended')ktxObj.resume();return ktxObj}catch(e){return null}}
function laden(){
  return Promise.all([fetch(WEG_STUECK+'zeiten.json').then(r=>r.json()).then(j=>{ZEITEN=j.dateien}),fetch(WEG_SPIEL+'index.json').then(r=>r.json()).then(j=>{SPIEL=j.instrumente})])}
function pufferHolen(datei){
  if(puffer[datei])return puffer[datei];const c=ktx();if(!c)return Promise.resolve(null);
  return puffer[datei]=fetch(WEG_SPIEL+datei).then(r=>r.ok?r.arrayBuffer():null).then(b=>b?new Promise(res=>c.decodeAudioData(b,res,()=>res(null))):null).catch(()=>null)}
function toeneFuer(inst){const I=SPIEL&&SPIEL[inst==='floete'?'floete':inst];return I?I.toene:{}}
/* Klang aus einem Eintrag des Index spielen; gibt {los(sofort)} zurück (zum Ausklingen beim Loslassen) */
function klingen(ton,gain,wann){
  if(!ton)return null;const c=ktx();if(!c)return null;
  (window.__takt&&window.__takt.toene||[]).push(ton.datei);
  const h={q:null,g:null};
  pufferHolen(ton.datei).then(buf=>{
    if(!buf)return;const q=c.createBufferSource(),g=c.createGain();q.buffer=buf;g.gain.value=gain;q.connect(g);g.connect(c.destination);
    q.start(wann||0,Math.max(0,(ton.vorlauf_ms||0)/1000));h.q=q;h.g=g;if(h.aus)h.los()});
  h.los=()=>{h.aus=true;if(!h.q)return;try{h.g.gain.setTargetAtTime(0,c.currentTime,.02);h.q.stop(c.currentTime+.14)}catch(e){}};
  return h}
const tonFuerNote=(inst,n)=>inst==='floete'?tonWaehlen(toeneFuer('floete'),n.midi):(toeneFuer(inst)[n.ton]||null);
function klickTon(stark){const T=SPIEL;return stark?T.triangel&&T.triangel.toene.gedaempft:T.tamburin&&T.tamburin.toene.schuettler}

/* Zeitgeber: eine kleine Schnittstelle für die Quelle der Spielzeit. {art, jetzt(), zeitFuer(t) (Zeit auf der Uhr des AudioContext), beginnen(), los(), tick(g), stopp()}.
   'kontext': die Uhr des AudioContext, die Aufnahme (falls es eine gibt) ist ein Puffer, der zu einem festen Zeitpunkt dieser Uhr startet.
   'element': Rückfall mit dem Audio-Element der Aufnahme, die Zeit wird zwischen dessen Sprüngen mit performance.now geschätzt (höchstens 0,1 s).
   Wer später vorab erzeugte langsame Fassungen als Puffer hat, ändert nur zeitgeberArt (rate>=1). */
function aufnahmeHolen(datei){
  const c=ktx();if(!c)return Promise.resolve(null);
  if(aufnahmen[datei])return aufnahmen[datei];
  const p=fetch(WEG_STUECK+datei).then(r=>r.ok?r.arrayBuffer():null).then(b=>b?new Promise(res=>{try{const q=c.decodeAudioData(b,res,()=>res(null));if(q&&q.catch)q.catch(()=>res(null))}catch(e){res(null)}}):null).catch(()=>null);
  aufnahmen[datei]=p;p.then(b=>{if(!b)delete aufnahmen[datei]});return p}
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
      if(aud&&g>ende&&!aud.paused)aud.pause()},
    stopp(){if(aud){try{aud.pause()}catch(e){}}}};
  return z}
function jetzt(){
  if(!S||S.phase==='laden'||!S.zg)return -9;
  return S.zg.jetzt()}

function menueAn(an){$('menue').hidden=!an;$('ergebnis').hidden=true;$('stopp').hidden=an;$('spielkopf').classList.toggle('still',an)}
const KAPPEN={floete:['Leertaste'],triangel:['Leertaste'],tamburin:['F','J']};
function knoepfeBauen(){
  const box=$('knoepfe');box.replaceChildren();const I=INSTRUMENTE[einst.instrument],kappen=KAPPEN[einst.instrument];
  I.knoepfe.forEach((name,i)=>{
    const zusatz=kappen.length>1&&i===1?' (auch Leertaste)':'';
    const b=knoten('button',{type:'button',class:'tonknopf k'+i,'aria-label':`${name}, ${I.name}, Taste ${kappen[i]}${zusatz}`},knoten('span',{class:'gross',text:name}),knoten('span',{class:'kappe'+(kappen[i].length>1?' breit':''),text:kappen[i]}));
    b.addEventListener('pointerdown',ev=>{ev.preventDefault();try{b.setPointerCapture(ev.pointerId)}catch(e){}b.classList.add('an');drueck(i,'p'+ev.pointerId)});
    const hoch=ev=>{b.classList.remove('an');lass('p'+ev.pointerId)};
    b.addEventListener('pointerup',hoch);b.addEventListener('pointercancel',hoch);
    b.addEventListener('keydown',ev=>{if(ev.code==='Enter')ev.preventDefault()});
    box.append(b)})}
function knopfAn(i,an){const b=$('knoepfe').children[i];if(b)b.classList.toggle('an',an)}

/* ---------- Runde ---------- */
async function starten(probe){
  if(S)return;
  const o=einstellungen(),c=ktx();
  const e=ZEITEN&&ZEITEN[STUECKE[einst.stueck].datei];if(!e)return;
  const rate=TEMPI[einst.tempo].rate,stufe=probe?'probe':einst.stufe;
  const kat=KATALOG.melodien[STUECKE[einst.stueck].katalog],kreuze=STUECKE[einst.stueck].kreuze,selbst=stufe==='selbst',kreis=selbst&&!probe;
  /* selbst spielen: Noten nur aus dem Katalog, Zeiten aus Takt, Achtelwerten und dem Grundtempo der Aufnahme; im Kreis immer wieder, ohne Lücke */
  const eK=selbst?eAusKatalog(e,kat):null;
  const nenn=(inst,r)=>selbst?rundenNoten(eK,{instrument:inst,takte:probe?2:99,rate:r,katalog:kat,kreuze}):rundenNoten(e,{instrument:inst,takte:probe?2:o.takte,rate:r,katalog:kat,kreuze});
  const P0=nenn(einst.instrument,rate),R=selbst?gesamtRunde(P0):P0;
  S={R,eK,kat,kreuze,nenn,kreis,melodie:[],melNr:0,dgFertig:{},dgErg:[],eingaben:[],angesagt:0,schnell:{},ansagen:[],B:laengenBalken(R.noten,{knoepfe:INSTRUMENTE[einst.instrument].knoepfe.length}),balken:!!einst.balken,probe:!!probe,stufe,o,inst:einst.instrument,tempo:einst.tempo,runde:neueRunde(R.noten,Object.assign({},o,{takte:undefined})),phase:'laden',worte:[],funken:[],ab:{},glanzKnopf:0,glanz:-9,glanzFarbe:'#f2b705',halten:new Map(),
    tickNr:0,vorNr:0,gedrueckt:0,zg:null,hinweis:'',endeGestellt:false};
  if(selbst&&einst.instrument!=='floete'){melodieAnhaengen(nenn('floete',rate),0)}
  {const sp0=speicherLesen();S.versatz=Number.isFinite(sp0.versatz)?begrenzen(sp0.versatz):latenzStart(c&&c.outputLatency,c&&c.baseLatency);   // ms, wird von den Tippern abgezogen
   S.mitz=Object.assign({an:!!einst.mitzaehlen,fertig:false,tipper:[]},mitzaehlFenster(R))}
  menueAn(false);$('ergebnis').hidden=true;knoepfeBauen();$('applaus').hidden=probe;
  $('info').textContent=probe?'Proberunde, Taste: '+KAPPEN[einst.instrument].join(' oder '):'';anzeige();
  if(c)await Promise.all(Object.values(toeneFuer(einst.instrument)).map(t=>pufferHolen(t.datei)).concat(Object.values(SPIEL.glockenspiel?SPIEL.glockenspiel.toene:{}).map(t=>pufferHolen(t.datei)),[SPIEL.tamburin,SPIEL.triangel].filter(Boolean).flatMap(I=>Object.values(I.toene).map(t=>pufferHolen(t.datei)))));
  if(c&&S.melodie.length)await Promise.all(S.melodie.map(m=>tonWaehlen(toeneFuer('klavier'),m.midi)).filter(Boolean).map(t=>pufferHolen(t.datei)));
  const aufn=stufe!=='selbst';let puff=null;
  if(aufn&&c&&rate>=1&&ERZWINGEN!=='element')puff=await aufnahmeHolen(STUECKE[einst.stueck].datei);
  if(c&&c.state!=='running')await Promise.race([Promise.resolve(c.resume()).catch(()=>{}),new Promise(r=>setTimeout(r,1500))]);
  if(!S)return;
  let art=zeitgeberArt({kontextLaeuft:!!c&&c.state==='running',aufnahme:aufn,rate,puffer:!!puff});
  if(ERZWINGEN==='element')art=aufn?'element':'uhr';
  if(art==='kontext'){S.zg=zeitgeberKontext(c,c.currentTime+.4+2*R.vor,puff,R.von,R.ende);S.zg.beginnen()}
  else{
    let aud=null;
    if(aufn){
      const a=new Audio(WEG_STUECK+STUECKE[einst.stueck].datei);a.preload='auto';a.preservesPitch=a.webkitPreservesPitch=a.mozPreservesPitch=true;a.playbackRate=rate;a.volume=1;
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
/* Einstellungen: der gemessene Versatz des Geräts in Millisekunden */
function versatzAnzeigen(){
  const sp=speicherLesen(),c=ktxObj,a=$('e-versatz');if(!a)return;
  a.textContent=Number.isFinite(sp.versatz)?`${sp.versatz} ms (eingemessen)`:`noch nicht eingemessen, Startwert ${latenzStart(c&&c.outputLatency,c&&c.baseLatency)} ms`}
function einstellungen(){
  const v=id=>Number($(id).value);
  return{fenster:v('e-fenster'),schwelle:v('e-schwelle'),schritt:v('e-schritt'),takte:v('e-takte')}}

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
  versatzAnzeigen();ansagen(`Eingemessen: ${S.versatz} ms`,'#2a6fdb',false,1800)}
/* Tipper im Mitzähl-Takt: zählt nicht als Note, klingt aber wie das Instrument */
function mitTippen(knopf,roh){
  S.mitz.tipper.push(roh);S.glanz=performance.now();S.glanzFarbe='#9aa7b5';S.glanzKnopf=knopf;
  const T=toeneFuer(S.inst),t=S.inst==='floete'?tonFuerNote('floete',S.R.noten[0]):S.inst==='triangel'?T.offen:(knopf?T.schlag:T.schuettler),h=klingen(t,.45);
  if(h&&S.inst==='floete')setTimeout(()=>h.los(),160)}
/* Ansage im Bild (Durchgangswechsel, Punkte) */
function ansagen(text,farbe,hoch,dauer){if(S)S.ansagen.push({text,t:performance.now(),farbe:farbe||'#2b2118',y:hoch?.2:.34,gross:hoch?2.6:1.9,dauer:dauer||1800})}
const SICHT=6.2; // Sekunden, die man in der Notenzeile höchstens vorausschaut (lage: (w-xk)/6.2)
/* Selbst spielen im Kreis: Durchgänge beurteilen, den nächsten ohne Lücke anhängen (eine Stufe schneller nach einem guten Durchgang), bei Leerlauf aufhören */
function kreisSchritt(g,gk){
  const G=S.R,ds=G.durchgaenge,cur=durchgangBei(G,g),last=ds[ds.length-1],o=S.o;
  if(S.angesagt<cur){S.angesagt=cur;const sch=S.schnell[cur];ansagen(sch?'schneller!':`Durchgang ${cur+1}`,sch?'#d9731a':'#7a2e1d',true,sch?1600:1100)}
  if(cur===last.dg&&g>=last.start+entscheidungsZeit(last.ende-last.start,SICHT)){
    const w=wertungDurchgang(G.noten,S.runde.zustand,last.dg,o),rate=schnellerWerden(w,Object.assign({},o,{halten:einst.halten}))?stufeSchneller(last.rate):last.rate;
    const P=S.nenn(S.inst,rate);durchgangAnhaengen(G,P);S.runde.anhaengen();
    S.B=laengenBalken(G.noten,{knoepfe:INSTRUMENTE[S.inst].knoepfe.length});
    if(S.inst!=='floete')melodieAnhaengen(S.nenn('floete',rate),G.durchgaenge[G.durchgaenge.length-1].start);
    S.schnell[G.durchgaenge.length-1]=rate>last.rate+1e-9}
  for(const d of ds){
    if(S.dgFertig[d.dg]||gk<d.ende+o.fenster+.05)continue;
    S.dgFertig[d.dg]=true;
    const w=wertungDurchgang(G.noten,S.runde.zustand,d.dg,o),sp=speicherLesen(),neu=bestAktualisieren(sp,bestKey(S.inst,tempoName(d.rate)),w.wert);speicherSchreiben(sp);
    S.dgErg.push({dg:d.dg,rate:d.rate,wert:w.wert,getroffen:w.getroffen,gesamt:w.gesamt,serie:w.serie,geschafft:w.geschafft,best:neu.best,neuerBest:neu.neu});
    ansagen(`Durchgang ${d.dg+1}: ${w.wert} Punkte`+(neu.neu?'. Neuer Bestwert!':''),w.geschafft?'#a8420a':'#2b2118',false,2400);
    if(leerlauf(S.dgErg.map(x=>S.eingaben[x.dg]||0))){S.endeGestellt=true;beenden();return}}}

function abbrechen(){if(!S)return;if(S.kreis&&S.dgErg.length&&!S.endeGestellt){S.endeGestellt=true;beenden()}else{stoppen();menueAn(true);$('start').focus()}}

function stoppen(){
  if(!S)return;if(S.zg)S.zg.stopp();
  for(const h of S.halten.values())h.ton&&h.ton.los();
  S.phase='ende';const alt=S;S=null;cancelAnimationFrame(rahmen);if(window.__takt)window.__takt.letzte=alt;return alt}

function beenden(){
  if(S.kreis)return beendenKreis();
  for(const[id]of S.halten)lass(id);
  const rest=S.runde.zeit(Infinity);rest.forEach(rueckmeldung);anzeige();
  const probe=S.probe,stufe=S.stufe,instr=S.inst,tempo=S.tempo,o=S.o,erg=S.runde.ergebnis();
  stoppen();window.__takt.ergebnis=erg;
  menueAn(false);zeigeErgebnis(erg,{probe,stufe,instr,tempo,o})}

function beendenKreis(){
  for(const[id]of S.halten)lass(id);
  const liste=S.dgErg.slice(),instr=S.inst,o=S.o;
  stoppen();window.__takt.ergebnis=liste;menueAn(false);zeigeDurchgaenge(liste,{instr,o})}
function speicherLesen(){try{const j=JSON.parse(localStorage.getItem(SPEICHER)||'{}');return j&&typeof j==='object'?j:{}}catch(e){return{}}}
function speicherSchreiben(j){try{localStorage.setItem(SPEICHER,JSON.stringify(j))}catch(e){}}
function zeigeErgebnis(erg,k){
  const box=$('ergebnis'),t=[];
  box.replaceChildren();box.hidden=false;
  if(k.probe){
    t.push(knoten('h2',{text:'Probe geschafft'}),knoten('p',{text:'Das war die Proberunde, sie wird nicht gewertet. Jetzt geht es richtig los.'}))}
  else{
    const sp=speicherLesen();
    const neu=bestAktualisieren(sp,bestKey(k.instr,k.tempo),erg.wert);speicherSchreiben(sp);
    t.push(knoten('h2',{text:erg.geschafft?'Geschafft! Der Saal klatscht.':erg.getroffen===0?'Noch einmal? Der Saal wartet.':'Das war schon ein schöner Applaus.'}),
      knoten('p',{class:'satz',text:ergebnisSatz(erg.getroffen,erg.gesamt,erg.serie)}),
      balken(erg.durchschnitt,k.o.schwelle,'ergebnisbalken'),
      knoten('p',{class:'best',text:`Bestwert (${INSTRUMENTE[k.instr].name}, ${TEMPI[k.tempo].name}): ${neu.best}`+(neu.neu?'. Neuer Bestwert!':'')}));
    if(erg.geschafft)t.push(knoten('p',{class:'herausf',text:herausforderung(k.stufe,k.tempo)}));
    t.push(knoten('p',{class:'notiz',text:'Mit deinen Noten im Notizbuch kannst du jederzeit üben.'}))}
  const noch=knoten('button',{type:'button',class:'knopf haupt',id:'nochmal',text:k.probe?'Jetzt richtig spielen':'Noch einmal'}),
    anders=knoten('button',{type:'button',class:'knopf',text:'Anders wählen'});
  noch.addEventListener('click',()=>{box.hidden=true;starten(false)});
  anders.addEventListener('click',()=>{box.hidden=true;menueAn(true)});
  t.push(knoten('div',{class:'reihe'},noch,anders));box.append(...t);noch.focus()}
function zeigeDurchgaenge(liste,k){
  const box=$('ergebnis'),t=[],gut=liste.filter(x=>x.geschafft).length,beste=liste.reduce((m,x)=>Math.max(m,x.wert),0);
  box.replaceChildren();box.hidden=false;
  t.push(knoten('h2',{text:gut?'Geschafft! Der Saal klatscht.':'Das war schon ein schöner Applaus.'}),
    knoten('p',{class:'satz',text:`${liste.length} ${liste.length===1?'Durchgang':'Durchgänge'}, bester: ${beste} Punkte.`}),
    balken(beste,k.o.schwelle,'ergebnisbalken'));
  const ul=knoten('ul',{class:'durchgaenge'});
  for(const x of liste)ul.append(knoten('li',{text:`Durchgang ${x.dg+1}, Tempo ${Math.round(x.rate*100)} %: ${x.wert} Punkte`+(x.neuerBest?' (neuer Bestwert)':'')}));
  t.push(ul);
  const noch=knoten('button',{type:'button',class:'knopf haupt',id:'nochmal',text:'Noch einmal'}),anders=knoten('button',{type:'button',class:'knopf',text:'Anders wählen'});
  noch.addEventListener('click',()=>{box.hidden=true;starten(false)});anders.addEventListener('click',()=>{box.hidden=true;menueAn(true)});
  t.push(knoten('div',{class:'reihe'},noch,anders));box.append(...t);noch.focus()}
function balken(wert,schwelle,klasse){
  const max=schwelle*1.5,f=Math.min(1,Math.max(0,wert/max));
  const b=knoten('div',{class:'balken '+(klasse||''),role:'img','aria-label':`Applaus ${Math.round(wert)}, Marke bei ${schwelle}`});
  const fuell=knoten('div',{class:'fuell'}),marke=knoten('div',{class:'marke'});fuell.style.width=(f*100)+'%';marke.style.left=(schwelle/max*100)+'%';
  b.append(fuell,marke);return b}
function anzeige(){
  if(!S)return;const e=S.runde.ergebnis();
  if(!S.probe){
    const max=S.o.schwelle*1.5,w=S.kreis?wertungDurchgang(S.R.noten,S.runde.zustand,Math.max(0,durchgangBei(S.R,jetzt())),S.o):e;   // im Kreis zählt der laufende Durchgang
    $('applaus-fuell').style.width=Math.min(100,w.durchschnitt/max*100)+'%';
    $('applaus-marke').style.left=(S.o.schwelle/max*100)+'%';
    $('punkte').textContent=String(w.wert);
    if(S.kreis&&S.phase==='lauf')$('info').textContent=`Durchgang ${Math.max(0,durchgangBei(S.R,jetzt()))+1} · ${Math.round(S.R.durchgaenge[Math.max(0,durchgangBei(S.R,jetzt()))].rate*100)} %`;
    const f=S.letzterFaktor||1;$('serie').textContent=`Serie ${e.aktuelleSerie}`+(e.aktuelleSerie>0?` ×${String(f.toFixed(1)).replace('.',',')}`:'')}
  else $('serie').textContent=''}

/* ---------- Eingabe und Rückmeldung ---------- */
function drueck(knopf,id){
  if(!S||(S.phase!=='einzaehlen'&&S.phase!=='lauf')||S.halten.has(id))return;
  const roh=jetzt();
  if(S.mitz.an&&roh>=S.mitz.von&&roh<S.mitz.bis){mitTippen(knopf,roh);return}
  const g=roh-S.versatz/1000,r=S.runde.druck(knopf,g,id),n=r.i>=0?S.R.noten[r.i]:null;
  if(S.kreis&&g>=0){const k=durchgangBei(S.R,g);S.eingaben[k]=(S.eingaben[k]||0)+1}
  let ton=null,gain=S.stufe==='selbst'?.9:.35;
  if(S.stufe==='selbst'||n){
    let ref=n;
    if(!ref){let bd=Infinity;S.R.noten.forEach((m,i)=>{const d=Math.abs(m.t-g);if(m.knopf===knopf&&d<bd&&!S.runde.zustand[i].fertig){bd=d;ref=m}})}
    if(ref){ton=klingen(tonFuerNote(S.inst,ref),gain)}
    else if(S.inst!=='floete'){const T=toeneFuer(S.inst);ton=klingen(S.inst==='triangel'?T.offen:(knopf?T.schlag:T.schuettler),gain)}}
  S.glanz=performance.now();S.glanzFarbe=n?'#f2b705':'#9aa7b5';S.glanzKnopf=knopf;
  if(r.ereignis)rueckmeldung(r.ereignis);
  if(r.halten){S.halten.set(id,{ton,i:r.i,seit:performance.now()});S.hinweis='halten …'}
  else if(ton&&S.inst==='floete'&&!r.halten){const h=ton;setTimeout(()=>h.los(),180)}
  window.__takt.letzterDruck={knopf,g,i:r.i}}
function lass(id){
  if(!S)return;const h=S.halten.get(id);if(!h)return;S.halten.delete(id);
  const g=jetzt()-S.versatz/1000,r=S.runde.los(id,g);
  if(h.ton){const rest=Math.max(0,180-(performance.now()-h.seit));setTimeout(()=>h.ton.los(),rest)}
  if(r&&r.ereignis)rueckmeldung(r.ereignis);
  if(h.i>=0)abgangStart(h.i);
  S.hinweis=''}
/* Abgang einer Note, die nicht mehr gehalten wird: nach ihren Punkten wegspritzen oder herunterfallen; kurze Noten bleiben einen Augenblick stehen */
function gehalten(i){for(const h of S.halten.values())if(h.i===i)return true;return false}
function kreisPos(i){
  const n=S.R.noten[i],A=L.A,perk=S.inst!=='floete';
  return{x:L.xk,y:perk?L.cy+(S.inst==='tamburin'?knopfLage(2,n.knopf).dy*A:0):L.y(n.stufe)}}
function abgangStart(i){
  const n=S.R.noten[i],s=S.runde.zustand[i];if(S.ab[i]||!s.fertig||s.druck==null||(!n.kurz&&gehalten(i)))return;
  const a=abgangArt(s.punkte),t0=performance.now()+(n.kurz?160:0);S.ab[i]=Object.assign({t0},a);
  if(a.art==='spritzen'&&!ruhig()&&L){const p=kreisPos(i),viel=a.staerke==='kraeftig',farben=[BALKEN_FARBEN[n.knopf]||BALKEN_FARBEN[0],'#ffd23f'];
    for(let k=0;k<(viel?18:8);k++)S.funken.push({t:t0,w:Math.random()*6.28,v:(viel?70:40)+Math.random()*(viel?100:50),x:p.x,y:p.y,farbe:farben[k%2],gr:viel?5:3.5})}}
function rueckmeldung(e){
  if(!S)return;
  S.letzterFaktor=e.verpasst?1:e.faktor;
  if(e.verpasst)return;
  const n=S.R.noten[e.i],wort=wortFuer(e.punkte);abgangStart(e.i);S.glanzKnopf=n.knopf;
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
  const perk=S.inst!=='floete';let A=Math.max(10,Math.min(h*.09,26)),cy=h*.62;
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
  if(!S){L={A:14,cy:h*.62,y:s=>h*.62+28-s*7};staffLinien(x,w,h,false);return}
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
  x.strokeStyle=INK;x.lineWidth=A*.14;
  for(const t of R.taktlinien){const bx=px(t);if(bx<clip-5||bx>w+5)continue;x.beginPath();x.moveTo(bx,oben);x.lineTo(bx,unten);x.stroke()}
  // Zählzeiten über dem Takt
  const yn=Math.max(A*1.0,oben-A*3.6);let aktuell=null;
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
    const fertig=s.fertig&&s.druck!=null,verp=s.fertig&&s.druck==null,alpha=verp?.3:1;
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
    else note(x,nx,py,form,dir,opt)}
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
    else{x.fillStyle=INK;x.font=`700 ${Math.round(A*1.4)}px system-ui,sans-serif`;x.textAlign='left';x.fillText('Gleich zählt es ein …',xk+A*2.2,yn+A*.6)}}
  x.textAlign='center';
  // Hinweise der Proberunde
  if(S.probe&&S.phase==='lauf'){
    S.hinweis=S.hinweis==='halten …'?S.hinweis:hinweisFuer(g);
    x.font=`700 ${Math.round(A*1.5)}px system-ui,sans-serif`;x.fillStyle='#7a2e1d';x.fillText(S.hinweis,w*.62,h*.93)}
  // Wörter und Funken
  const jetztMs=performance.now();
  S.worte=S.worte.filter(k=>jetztMs-k.t<900);
  for(const k of S.worte){const a=(jetztMs-k.t)/900,up=ruhig()?0:a*A*2;x.globalAlpha=1-a*a;x.fillStyle=k.farbe;x.font=`800 ${Math.round(A*1.9)}px system-ui,sans-serif`;x.fillText(k.text,xk,Math.max(A*1.5,zy-rr-A*1.0-up-(k.hoch?A*2.2:0)))}
  x.globalAlpha=1;
  S.ansagen=S.ansagen.filter(k=>jetztMs-k.t<k.dauer);
  for(const k of S.ansagen){const a=(jetztMs-k.t)/k.dauer;x.globalAlpha=Math.min(1,3*(1-a));x.fillStyle=k.farbe;x.font=`800 ${Math.round(A*k.gross)}px system-ui,sans-serif`;x.textAlign='center';x.fillText(k.text,xk+(w-xk)*.64,h*k.y)}
  x.globalAlpha=1;
  S.funken=S.funken.filter(k=>jetztMs-k.t<700);
  for(const k of S.funken){const a=(jetztMs-k.t)/700;if(a<0)continue;const dd=ruhig()?k.v*.4:k.v*a;x.globalAlpha=1-a;x.fillStyle=k.farbe||'#ffd23f';x.beginPath();x.arc((k.x===undefined?xk:k.x)+Math.cos(k.w)*dd,(k.y===undefined?zy:k.y)+Math.sin(k.w)*dd+(k.x===undefined?0:a*a*A*2),k.gr||4,0,6.2832);x.fill()}
  x.globalAlpha=1}
/* Längenbalken in der Notenzeile: hinter der Note, über den Notenlinien, so hoch wie der Zielkreis, halb durchsichtig (30 Prozent); beginnt mit rundem Ende an der Note und läuft mit ihr in den Kreis.
   Eine gehaltene Note steht im Kreis, ihr Balken wird kürzer und beim Halten gleichmäßig kräftiger (100 Prozent bei voll erfülltem Halten). Linien und Taktstriche werden über dem Balken dünn nachgezogen. */
function balkenRand(x,bx,by,w,hh){const r=hh/2;x.beginPath();x.moveTo(bx+r,by);x.lineTo(bx+w-r,by);x.arc(bx+w-r,by+r,r,-1.5708,1.5708);x.lineTo(bx+r,by+hh);x.arc(bx+r,by+r,r,1.5708,4.7124);x.closePath()}
function balkenZeichnen(x,g,px,H){
  const{A,clip,xk,pps,cy,perk}=L,z=S.runde.zustand,alle=S.R.noten,W=x.canvas.width/(window.devicePixelRatio||1),r=H.rr;
  const linien=perk?[cy]:[0,2,4,6,8].map(s=>L.y(s));
  for(const b of S.B){
    const n=alle[b.i],s=z[b.i],st=H.stehtI(b.i);
    if(H.abI(b.i)>=0||(s.druck!=null&&!st))continue;
    const yy=H.noteY(n),farbe=BALKEN_FARBEN[b.knopf]||BALKEN_FARBEN[0],verp=s.fertig&&s.druck==null;
    let x0,x1,alpha;
    if(st){x0=xk-r;x1=xk+(Math.max(0,b.t-g)+balkenRest(b.laenge,b.t,g))*pps+r;alpha=balkenDeckkraft(g-Math.max(s.druck,n.t),b.kurz?BALKEN_MIN:HALTEN_ANTEIL*n.d)}
    else{x0=px(b.t)-r;x1=px(b.t+b.laenge)+r;alpha=BALKEN_ANFANG*(verp?.6:1)}
    if(x1<clip-10||x0>W+10)continue;
    x.save();balkenRand(x,x0,yy-r,x1-x0,2*r);
    x.globalAlpha=alpha;x.fillStyle=farbe;x.fill();x.lineWidth=A*.08;x.strokeStyle=farbe;x.globalAlpha=Math.min(1,alpha+.25);x.stroke();
    x.save();balkenRand(x,x0,yy-r,x1-x0,2*r);x.clip();x.strokeStyle=INK;x.globalAlpha=.55;x.lineWidth=A*.06;
    for(const ly of linien){x.beginPath();x.moveTo(x0,ly);x.lineTo(x1,ly);x.stroke()}
    x.lineWidth=A*.1;for(const t of S.R.taktlinien){const bx=px(t);if(bx<x0||bx>x1)continue;x.beginPath();x.moveTo(bx,perk?cy-A*2:L.y(8));x.lineTo(bx,perk?cy+A*2:L.y(0));x.stroke()}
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
  if(ev.code==='Escape'){if(an&&S){ev.preventDefault();abbrechen()}return}
  if(!S||(S.phase!=='einzaehlen'&&S.phase!=='lauf'))return;
  const viele=INSTRUMENTE[S.inst].knoepfe.length>1;
  let k=-1;
  if(viele){if(ev.code==='KeyF')k=0;else if(ev.code==='KeyJ'||ev.code==='Space')k=1}
  else if(ev.code==='Space'||ev.code==='KeyF'||ev.code==='KeyJ')k=0;
  if(k<0)return;
  ev.preventDefault();if(ev.repeat)return;
  if(an){knopfAn(k,true);drueck(k,'t'+ev.code)}else{knopfAn(k,false);lass('t'+ev.code)}}

/* ---------- Aufbau ---------- */
/* Starttempo: nur Voreinstellung, solange das Kind für dieses Instrument noch kein Tempo gewählt hat */
function empfehlungAnwenden(){
  const st=STUECKE[einst.stueck],e=ZEITEN&&ZEITEN[st.datei],kat=KATALOG.melodien[st.katalog],hilfe=$('tempo-hilfe');
  if(!e||!kat)return;
  const empf=startTempo(e,kat,einst.instrument,st.kreuze),wahl=(speicherLesen().tempoWahl||{})[einst.instrument];
  einst.tempo=wahl&&TEMPI[wahl]?wahl:empf;      // eine eigene Wahl für dieses Instrument gilt, sonst die Empfehlung
  const box=$('w-tempo');TEMPO_FOLGE.forEach((k,i)=>{if(box.children[i])box.children[i].setAttribute('aria-pressed',String(k===einst.tempo))})
  if(hilfe)hilfe.textContent=`Empfohlen für ${INSTRUMENTE[einst.instrument].name}: ${TEMPI[empf].name}`+(wahl&&TEMPI[wahl]?` (du hast ${TEMPI[wahl].name} gewählt)`:'')}
function auswahl(ziel,eintraege,feld,beschr){
  const box=$(ziel);box.replaceChildren();
  for(const[k,v]of eintraege){
    const b=knoten('button',{type:'button',class:'chip','aria-pressed':String(einst[feld]===k)},v);
    b.addEventListener('click',()=>{einst[feld]=k;for(const x of box.children)x.setAttribute('aria-pressed',String(x===b));if(feld==='instrument'){$('inst-hilfe').textContent=INSTRUMENTE[k].hilfe;empfehlungAnwenden()}
      if(feld==='tempo'){const j=speicherLesen();(j.tempoWahl=j.tempoWahl||{})[einst.instrument]=k;speicherSchreiben(j);empfehlungAnwenden()}});
    box.append(b)}}
function aufbauen(){
  auswahl('w-stufe',[['mitspielen','Mitspielen'],['selbst','Selbst spielen']],'stufe');
  auswahl('w-tempo',Object.entries(TEMPI).map(([k,v])=>[k,`${v.name} ${Math.round(v.rate*100)} %`]),'tempo');
  einst.balken=speicherLesen().balken!==false;
  {const box=$('w-balken'),b=knoten('button',{type:'button',class:'chip','aria-pressed':String(einst.balken)},'Längenbalken');
   b.addEventListener('click',()=>{einst.balken=!einst.balken;b.setAttribute('aria-pressed',String(einst.balken));const j=speicherLesen();j.balken=einst.balken;speicherSchreiben(j)});box.append(b)}
  {const sp=speicherLesen(),box=$('w-dazu');einst.klick=sp.klick!==false;einst.mitzaehlen=sp.mitzaehlen!==false;
   const chip=(text,feld,vor,speichern)=>{const b=knoten('button',{type:'button',class:'chip','aria-pressed':String(!!einst[feld])},text);
     b.addEventListener('click',()=>{einst[feld]=!einst[feld];b.setAttribute('aria-pressed',String(einst[feld]));if(speichern){const j=speicherLesen();j[feld]=einst[feld];speicherSchreiben(j)}});box.append(b)};
   chip('Mitzählen','mitzaehlen',true,true);chip('Klick auf die Zählzeiten','klick',true,true);chip('Tempo halten','halten',false,false)}
  auswahl('w-inst',Object.entries(INSTRUMENTE).map(([k,v])=>[k,v.name]),'instrument');
  $('inst-hilfe').textContent=INSTRUMENTE[einst.instrument].hilfe;
  const st=$('e-stueck');for(const[k,v]of Object.entries(STUECKE))st.append(knoten('option',{value:k,text:v.name}));
  st.addEventListener('change',()=>{einst.stueck=st.value;empfehlungAnwenden()});
  for(const[id,fmt]of[['e-fenster',v=>'± '+String(v).replace('.',',')+' s'],['e-schwelle',v=>v],['e-schritt',v=>'+'+String(v).replace('.',',')]]){
    const inp=$(id),aus=$(id+'-w'),f=()=>{aus.textContent=fmt(inp.value)};inp.addEventListener('input',f);f()}
  $('e-versatz-neu').addEventListener('click',()=>{const j=speicherLesen();delete j.versatz;speicherSchreiben(j);versatzAnzeigen()});versatzAnzeigen();
  $('start').addEventListener('click',()=>{ktx();starten(false)});
  $('probe').addEventListener('click',()=>{ktx();starten(true)});
  $('stopp').addEventListener('click',abbrechen);
  document.addEventListener('keydown',ev=>taste(ev,true));document.addEventListener('keyup',ev=>taste(ev,false));
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&S){stoppen();menueAn(true)}});
  window.addEventListener('resize',()=>{if(!S)zeichne(0)});
  window.__takt={get phase(){return S?S.phase:'ruhe'},get noten(){return S?S.R.noten:[]},get stufe(){return S?S.stufe:null},jetzt,get zeitgeber(){return S&&S.zg?S.zg.art:null},get runde(){return S},get durchgaenge(){return S?S.dgErg:(window.__takt.letzte?window.__takt.letzte.dgErg:[])},set runde(v){},ergebnis:null,toene:[],get einstellungen(){return Object.assign({},einst,einstellungen())},api};
  empfehlungAnwenden();knoepfeBauen();menueAn(true);zeichne(0)}
function los(){laden().then(aufbauen).catch(err=>{const m=$('fehler');if(m){m.hidden=false;m.textContent='Die Daten konnten nicht geladen werden.'}})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',los);else los();
})(typeof window!=='undefined'?window:globalThis);
