"use strict";
/* Notenspiel (Werkstatt, Strang ansicht): Noten laufen von rechts auf einen Zielkreis zu, das Kind drückt, hält und lässt los.
   Oben die reinen Rechenfunktionen (in Node getestet, tests/werkstatt-takt.test.js), unten Klang, Uhr und Darstellung (nur im Browser).
   Die Notenwerte stammen aus audio/stuecke/zeiten.json (Felder stimme, zaehlzeiten, betont, takte), die Einzeltöne aus audio/spiel/index.json.
   Alle Zeiten der Noten sind Spielzeit in Sekunden: 0 = Beginn der Runde, bereits durch das Tempo gestreckt (Medienzeit / rate).
   Es wird kein HTML aus Daten gebaut: Knoten entstehen mit createElement, gemalt wird auf eine Zeichenfläche. */
(function(wurzel){

/* ---------- rein ---------- */
const STANDARD={fenster:.30,schwelle:100,schritt:.1,takte:8,faktorMax:2,kurz:.25,treffer:50};
const TEMPI={schnecke:{name:'Schnecke',rate:.6,tempo:'Schneckentempo'},spaziergang:{name:'Spaziergang',rate:.8,tempo:'Spaziergang-Tempo'},marsch:{name:'Marsch',rate:1,tempo:'Marschtempo'}};
const TEMPO_FOLGE=['schnecke','spaziergang','marsch'];
const INSTRUMENTE={
  floete:{name:'Flöte',knoepfe:['spielen'],hilfe:'Alle Töne der Melodie, drücken und halten'},
  triangel:{name:'Triangel',knoepfe:['schlagen'],hilfe:'Nur die betonten Zählzeiten, kurze Schläge'},
  tamburin:{name:'Tamburin',knoepfe:['rasseln','schlagen'],hilfe:'Rasseln auf die leichten, schlagen auf die betonten Zählzeiten'}};
const STUECKE={
  'marsch-klavier':{name:'Marsch, Klavier',datei:'marsch/marsch-klavier-1-16.mp3'},
  'marsch-orchester':{name:'Marsch, Orchester',datei:'marsch/marsch-orchester-1-16.mp3'},
  'walzer-klavier':{name:'Walzer, Klavier',datei:'walzer/walzer-klavier-34-60.mp3'},
  'walzer-orchester':{name:'Walzer, Orchester',datei:'walzer/walzer-orchester-34-60.mp3'}};
const SPEICHER='nuss-werkstatt-takt';

const runden=x=>Math.round(x*1000)/1000;
const taktBeginn=(e,t)=>{const z=(e.takte||[]).find(x=>x[0]===t);return z?z[1]:null};
/* die Runde beginnt im ersten Takt, in dem die Melodiestimme einsetzt (beim Marsch Takt 1, beim Walzer Takt 38) */
function ersterTakt(e){const s=e.stimme||[];return s.length?Math.min(...s.map(n=>n.takt)):e.erster_takt}

/* Noten einer Runde. e = Eintrag aus zeiten.json (dateien[…]); o = {instrument,takte,rate}.
   Gibt {noten,ticks,vorTicks,vor,ende,von,takt0,takt1,rate} zurück:
   noten: {t,d,knopf,takt,zz,midi?,ton?} nach t sortiert; ticks: alle Zählzeiten der Runde {t,stark}; vorTicks: die Zählzeiten des Einzähl-Takts (t negativ);
   vor: Länge des Einzähl-Takts; ende: Spielzeit am Ende des letzten Takts. */
function rundenNoten(e,o){
  const rate=o.rate>0?o.rate:1,inst=o.instrument||'floete',anz=Math.max(1,o.takte|0||STANDARD.takte);
  const takt0=ersterTakt(e),takt1=Math.min(takt0+anz-1,e.letzter_takt);
  const von=taktBeginn(e,takt0)??0;
  const bis=taktBeginn(e,takt1+1)??e.dauer;
  const betont=e.betont||{};
  const innen=t=>t>=takt0&&t<=takt1;
  const zeit=s=>runden(Math.max(0,s-von)/rate);
  let noten=[];
  if(inst==='floete'){
    noten=(e.stimme||[]).filter(n=>innen(n.takt)).map(n=>({t:zeit(n.t),d:runden(n.d/rate),midi:n.midi,knopf:0,takt:n.takt,zz:n.zz}))}
  else{
    for(const z of e.zaehlzeiten||[]){
      if(!innen(z[0]))continue;
      const art=betont[String(z[1])];
      if(inst==='triangel'){if(art)noten.push({t:zeit(z[2]),d:0,knopf:0,takt:z[0],zz:z[1],ton:art==='stark'?'offen':'gedaempft'})}
      else noten.push({t:zeit(z[2]),d:0,knopf:art?1:0,takt:z[0],zz:z[1],ton:art?'schlag':'schuettler'})}}
  noten.sort((a,b)=>a.t-b.t);
  const ticks=(e.zaehlzeiten||[]).filter(z=>innen(z[0])).map(z=>({t:zeit(z[2]),stark:!!betont[String(z[1])],takt:z[0],zz:z[1]}));
  const naechster=taktBeginn(e,takt0+1);
  const takt=naechster!=null?naechster-von:(bis-von)/Math.max(1,takt1-takt0+1);
  const vor=runden(takt/rate);
  const vorTicks=ticks.filter(k=>k.takt===takt0).map(k=>({t:runden(k.t-vor),stark:k.stark}));
  return{noten,ticks,vorTicks,vor,ende:runden(Math.max(0,bis-von)/rate),von,takt0,takt1,rate}}

/* Tempo strecken: Zeiten und Dauern durch den Faktor teilen (0,6 = langsamer). Gibt neue Noten zurück. */
function strecken(noten,rate){return noten.map(n=>Object.assign({},n,{t:runden(n.t/rate),d:runden(n.d/rate)}))}

const einsatzPunkte=(abstand,fenster)=>Math.max(0,100*(1-Math.abs(abstand)/fenster));
/* Halten: 60 Prozent Anteil der Dauer, der gehalten wurde, 40 Prozent Loslassen nahe am Ende */
function haltenPunkte(n,druck,los,fenster){
  const a=Math.max(druck,n.t),b=Math.min(los,n.t+n.d),gehalten=Math.min(1,Math.max(0,b-a)/n.d);
  const ende=Number.isFinite(los)?Math.max(0,1-Math.abs(los-(n.t+n.d))/fenster):0;
  return 100*(.6*gehalten+.4*ende)}
/* Wertung einer Note, 0 bis 100: Einsatz 70 Prozent, Halten 30 Prozent; Noten unter o.kurz Sekunden zählen nur den Einsatz; nicht gedrückt = 0 */
function wertungNote(n,druck,los,opt){
  const o=Object.assign({},STANDARD,opt);
  if(druck==null)return 0;
  const e=einsatzPunkte(druck-n.t,o.fenster);
  if(n.d<o.kurz)return Math.round(e);
  return Math.round(.7*e+.3*haltenPunkte(n,druck,los==null?Infinity:los,o.fenster))}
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
    const d=Math.abs(noten[i].t-t);if(d<=fenster&&d<bd){bd=d;best=i}}
  return best}

/* Eine Runde mit Wertung. druck(knopf,t,id) beim Drücken, los(id,t) beim Loslassen, zeit(t) lässt verpasste und zu lang gehaltene Noten fertig werden.
   Jeder Aufruf gibt die dabei fertig gewordenen Noten als Ereignisse {i,punkte,faktor,gewertet,serie,verpasst} zurück. */
function neueRunde(noten,opt){
  const o=Object.assign({},STANDARD,opt||{});
  const z=noten.map(()=>({druck:null,los:null,fertig:false,punkte:0,gewertet:0,faktor:1}));
  const offen=new Map();let k={serie:0,beste:0},summe=0,getroffen=0,fertige=0;
  function fertig(i,los){
    const n=noten[i],s=z[i];s.fertig=true;s.los=los;
    s.punkte=wertungNote(n,s.druck,los,o);
    const r=komboSchritt(k,s.punkte,o);k={serie:r.serie,beste:r.beste};
    s.faktor=r.faktor;s.gewertet=r.gewertet;summe+=r.gewertet;if(s.punkte>=o.treffer)getroffen++;fertige++;
    return{i,punkte:s.punkte,faktor:r.faktor,gewertet:r.gewertet,serie:k.serie,verpasst:s.druck==null}}
  const R={
    noten,zustand:z,optionen:o,
    druck(knopf,t,id){
      const i=zuordnen(noten,z,knopf,t,o.fenster);if(i<0)return{i:-1};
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
        if(s.druck==null){if(t>noten[i].t+o.fenster)aus.push(fertig(i,null))}
        else if(t>noten[i].t+noten[i].d+o.fenster){for(const[id,j]of offen)if(j===i)offen.delete(id);aus.push(fertig(i,Number.isFinite(t)?t:null))}}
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

const api={STANDARD,TEMPI,INSTRUMENTE,STUECKE,TEMPO_FOLGE,SPEICHER,ersterTakt,rundenNoten,strecken,einsatzPunkte,haltenPunkte,wertungNote,komboSchritt,durchschnitt,geschafft,wortFuer,ergebnisSatz,
  bestKey,bestAktualisieren,herausforderung,tonWaehlen,zuordnen,neueRunde,rundeAuswerten};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else wurzel.Takt=api;
if(typeof document==='undefined')return;

/* ---------- Browser: Klang, Uhr, Darstellung ---------- */
const WEG_SPIEL='../../audio/spiel/',WEG_STUECK='../../audio/stuecke/';
const $=id=>document.getElementById(id);
const knoten=(tag,attr,...kinder)=>{const k=document.createElement(tag);for(const[a,v]of Object.entries(attr||{}))a==='text'?k.textContent=v:k.setAttribute(a,v);k.append(...kinder);return k};
const ruhig=()=>!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
let ZEITEN=null,SPIEL=null,ktxObj=null;const puffer={};
const einst={stufe:'mitspielen',tempo:'schnecke',instrument:'floete',stueck:'marsch-klavier'};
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

/* Spielzeit */
function jetzt(){
  if(!S)return -9;
  if(S.audioWartet)return 0;
  if(S.audioLaeuft){
    const a=S.aud.currentTime;if(a!==S.letzteA){S.letzteA=a;S.letzteUhr=performance.now()}
    return runden((S.letzteA-S.R.von)/S.R.rate+Math.min(.1,(performance.now()-S.letzteUhr)/1000))}
  return(performance.now()-S.start)/1000-S.R.vor}

function menueAn(an){$('menue').hidden=!an;$('ergebnis').hidden=true;$('stopp').hidden=an;$('spielkopf').classList.toggle('still',an)}
function knoepfeBauen(){
  const box=$('knoepfe');box.replaceChildren();const I=INSTRUMENTE[einst.instrument];
  const tasten=I.knoepfe.length>1?['Leertaste','Taste F oder J']:['Leertaste'];
  I.knoepfe.forEach((name,i)=>{
    const b=knoten('button',{type:'button',class:'tonknopf k'+i,'aria-label':`${name}, ${I.name}, ${tasten[i]}`},knoten('span',{class:'gross',text:name}),knoten('span',{class:'klein',text:tasten[i]}));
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
  const R=rundenNoten(e,{instrument:einst.instrument,takte:probe?2:o.takte,rate});
  S={R,probe:!!probe,stufe,o,inst:einst.instrument,tempo:einst.tempo,runde:neueRunde(R.noten,Object.assign({},o,{takte:undefined})),phase:'laden',worte:[],funken:[],glanz:-9,glanzFarbe:'#f2b705',halten:new Map(),
    tickNr:0,vorNr:0,start:0,aud:null,audioWartet:false,audioLaeuft:false,letzteA:0,letzteUhr:0,hinweis:'',endeGestellt:false};
  menueAn(false);$('ergebnis').hidden=true;knoepfeBauen();$('applaus').hidden=probe;
  $('info').textContent=probe?'Proberunde':'';anzeige();
  if(c)await Promise.all(Object.values(toeneFuer(einst.instrument)).map(t=>pufferHolen(t.datei)).concat(Object.values(SPIEL.glockenspiel?SPIEL.glockenspiel.toene:{}).map(t=>pufferHolen(t.datei)),[SPIEL.tamburin,SPIEL.triangel].filter(Boolean).flatMap(I=>Object.values(I.toene).map(t=>pufferHolen(t.datei)))));
  if(stufe!=='selbst'){
    const a=new Audio(WEG_STUECK+STUECKE[einst.stueck].datei);a.preload='auto';a.preservesPitch=a.webkitPreservesPitch=a.mozPreservesPitch=true;a.playbackRate=rate;a.volume=1;
    await new Promise(res=>{const t=setTimeout(res,3000);a.addEventListener('loadedmetadata',()=>{clearTimeout(t);res()},{once:true});a.load()});
    try{a.currentTime=R.von}catch(err){}
    a.playbackRate=rate;S.aud=a}
  if(!S)return;
  S.phase='einzaehlen';S.start=performance.now()+400;
  S.punkteAlt=-1;
  window.__takt.runde=S;cancelAnimationFrame(rahmen);rahmen=requestAnimationFrame(schleife)}

function einstellungen(){
  const v=id=>Number($(id).value);
  return{fenster:v('e-fenster'),schwelle:v('e-schwelle'),schritt:v('e-schritt'),takte:v('e-takte')}}

function ticksPlanen(g){
  const c=ktx();if(!c||!SPIEL)return;
  const plan=(l,nr,vorher)=>{let n=nr;while(n<l.length&&l[n].t<=g+.12){const k=l[n];if(k.t>=g-.04)klingen(klickTon(k.stark),.5,c.currentTime+Math.max(0,k.t-g));n++}return n};
  S.vorNr=plan(S.R.vorTicks,S.vorNr);
  if(S.stufe==='selbst')S.tickNr=plan(S.R.ticks,S.tickNr)}

function schleife(){
  rahmen=0;if(!S)return;
  const g=jetzt();
  if(S.phase==='einzaehlen'||S.phase==='lauf'){
    ticksPlanen(g);
    if(S.phase==='einzaehlen'&&g>=0){
      S.phase='lauf';
      if(S.aud){S.audioWartet=true;S.aud.play().catch(()=>{S.audioWartet=false});S.warteBis=performance.now()+2500}}
    if(S.audioWartet){
      if(S.aud.currentTime>S.R.von+.002){S.audioWartet=false;S.audioLaeuft=true;S.letzteA=S.aud.currentTime;S.letzteUhr=performance.now()}
      else if(performance.now()>S.warteBis){S.audioWartet=false;S.aud=null;S.start=performance.now()-S.R.vor*1000}}
    for(const e of S.runde.zeit(g))rueckmeldung(e);
    if(S.aud&&g>S.R.ende&&!S.aud.paused)S.aud.pause();
    if(g>S.R.ende+S.o.fenster+.4&&!S.endeGestellt){S.endeGestellt=true;beenden()}}
  anzeige();zeichne(g);
  if(S&&S.phase!=='ende')rahmen=requestAnimationFrame(schleife)}

function stoppen(){
  if(!S)return;if(S.aud){S.aud.pause();S.aud=null}
  for(const h of S.halten.values())h.ton&&h.ton.los();
  S.phase='ende';const alt=S;S=null;cancelAnimationFrame(rahmen);if(window.__takt)window.__takt.letzte=alt;return alt}

function beenden(){
  for(const[id]of S.halten)lass(id);
  const rest=S.runde.zeit(Infinity);rest.forEach(rueckmeldung);anzeige();
  const probe=S.probe,stufe=S.stufe,instr=S.inst,tempo=S.tempo,o=S.o,erg=S.runde.ergebnis();
  stoppen();window.__takt.ergebnis=erg;
  menueAn(false);zeigeErgebnis(erg,{probe,stufe,instr,tempo,o})}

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
function balken(wert,schwelle,klasse){
  const max=schwelle*1.5,f=Math.min(1,Math.max(0,wert/max));
  const b=knoten('div',{class:'balken '+(klasse||''),role:'img','aria-label':`Applaus ${Math.round(wert)}, Marke bei ${schwelle}`});
  const fuell=knoten('div',{class:'fuell'}),marke=knoten('div',{class:'marke'});fuell.style.width=(f*100)+'%';marke.style.left=(schwelle/max*100)+'%';
  b.append(fuell,marke);return b}
function anzeige(){
  if(!S)return;const e=S.runde.ergebnis();
  if(!S.probe){
    const max=S.o.schwelle*1.5;$('applaus-fuell').style.width=Math.min(100,e.durchschnitt/max*100)+'%';
    $('applaus-marke').style.left=(S.o.schwelle/max*100)+'%';
    $('punkte').textContent=String(e.wert);
    const f=S.letzterFaktor||1;$('serie').textContent=`Serie ${e.aktuelleSerie}`+(e.aktuelleSerie>0?` ×${String(f.toFixed(1)).replace('.',',')}`:'')}
  else $('serie').textContent=''}

/* ---------- Eingabe und Rückmeldung ---------- */
function drueck(knopf,id){
  if(!S||(S.phase!=='einzaehlen'&&S.phase!=='lauf')||S.halten.has(id))return;
  const g=jetzt(),r=S.runde.druck(knopf,g,id),n=r.i>=0?S.R.noten[r.i]:null;
  let ton=null,gain=S.stufe==='selbst'?.9:.35;
  if(S.stufe==='selbst'||n){
    let ref=n;
    if(!ref){let bd=Infinity;S.R.noten.forEach((m,i)=>{const d=Math.abs(m.t-g);if(m.knopf===knopf&&d<bd&&!S.runde.zustand[i].fertig){bd=d;ref=m}})}
    if(ref){ton=klingen(tonFuerNote(S.inst,ref),gain)}
    else if(S.inst!=='floete'){const T=toeneFuer(S.inst);ton=klingen(S.inst==='triangel'?T.offen:(knopf?T.schlag:T.schuettler),gain)}}
  S.glanz=performance.now();S.glanzFarbe=n?'#f2b705':'#9aa7b5';
  if(r.ereignis)rueckmeldung(r.ereignis);
  if(r.halten){S.halten.set(id,{ton,i:r.i,seit:performance.now()});S.hinweis='halten …'}
  else if(ton&&S.inst==='floete'&&!r.halten){const h=ton;setTimeout(()=>h.los(),180)}
  window.__takt.letzterDruck={knopf,g,i:r.i}}
function lass(id){
  if(!S)return;const h=S.halten.get(id);if(!h)return;S.halten.delete(id);
  const g=jetzt(),r=S.runde.los(id,g);
  if(h.ton){const rest=Math.max(0,180-(performance.now()-h.seit));setTimeout(()=>h.ton.los(),rest)}
  if(r&&r.ereignis)rueckmeldung(r.ereignis);
  S.hinweis=''}
function rueckmeldung(e){
  if(!S)return;
  S.letzterFaktor=e.verpasst?1:e.faktor;
  if(e.verpasst)return;
  const n=S.R.noten[e.i],wort=wortFuer(e.punkte);
  S.glanz=performance.now();S.glanzFarbe=e.punkte>=90?'#ffd23f':e.punkte>=50?'#f2b705':'#9aa7b5';
  if(wort)S.worte.push({text:wort,t:performance.now(),farbe:e.punkte>=90?'#a8420a':'#2b2118'});
  if(!S.probe&&e.serie>0&&e.serie%5===0){
    S.worte.push({text:`Serie ${e.serie}!`,t:performance.now(),farbe:'#2a6fdb',hoch:true});
    for(let k=0;k<14;k++)S.funken.push({t:performance.now(),w:Math.random()*6.28,v:60+Math.random()*90});
    const G=toeneFuer('glockenspiel'),c=ktx();
    if(G&&c)[72,76,79,84].forEach((m,j)=>klingen(tonWaehlen(G,m),.4,c.currentTime+j*.07))}}

/* ---------- Zeichnen ---------- */
const cv=()=>$('bahn');
function groesse(){const c=cv(),r=c.getBoundingClientRect(),d=window.devicePixelRatio||1;c.width=Math.max(10,Math.round(r.width*d));c.height=Math.max(10,Math.round(r.height*d));return{w:r.width,h:r.height,d}}
function zeichne(g){
  const c=cv(),{w,h,d}=groesse(),x=c.getContext('2d');
  x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);
  const cy=h*.5,xk=w*.2,pps=(w-xk)/2.6,r=Math.min(h*.36,72),r0=Math.min(h*.13,26);
  // Notenlinien
  x.strokeStyle='rgba(43,33,24,.18)';x.lineWidth=1.5;
  for(let k=-2;k<=2;k++){x.beginPath();x.moveTo(0,cy+k*r*.55);x.lineTo(w,cy+k*r*.55);x.stroke()}
  if(!S){return}
  const beat=S.R.ticks.length>1?S.R.ticks[1].t-S.R.ticks[0].t:.5,gd=ruhig()?Math.floor(g/(beat/4))*(beat/4):g;
  const alle=S.R.noten,z=S.runde.zustand,farben=['#2a6fdb','#d9731a'];
  for(let i=0;i<alle.length;i++){
    const n=alle[i],s=z[i],kx=xk+(n.t-gd)*pps,len=n.d*pps;
    if(kx+len+r0<-10||kx-r0>w+10)continue;
    const fertig=s.fertig&&s.druck!=null,verpasst=s.fertig&&s.druck==null;
    x.globalAlpha=verpasst?.28:1;
    const links=kx-r0,rx=(len+2*r0)/2;
    x.beginPath();x.ellipse(links+rx,cy,rx,r0,0,0,6.2832);
    x.fillStyle=fertig?'#ffd23f':s.druck!=null?'#ffe28a':farben[n.knopf]+'cc';x.fill();
    x.lineWidth=2.5;x.strokeStyle=fertig?'#b8860b':'#2b2118';x.stroke();
    x.beginPath();x.arc(kx,cy,r0*.85,0,6.2832);x.fillStyle=fertig?'#b8860b':'#2b2118';x.fill();
    x.globalAlpha=1}
  // Zielkreis (nur Anzeige)
  const dt=(performance.now()-S.glanz)/1000,leuchten=ruhig()?(dt<.25?1:0):Math.max(0,1-dt/.45);
  if(leuchten>0){x.beginPath();x.arc(xk,cy,r+8*leuchten,0,6.2832);x.fillStyle=S.glanzFarbe;x.globalAlpha=.55*leuchten;x.fill();x.globalAlpha=1}
  x.beginPath();x.arc(xk,cy,r,0,6.2832);x.lineWidth=6;x.strokeStyle='#7a2e1d';x.stroke();
  x.beginPath();x.arc(xk,cy,r-8,0,6.2832);x.lineWidth=2;x.strokeStyle='rgba(122,46,29,.4)';x.stroke();
  // Einzählen
  x.textAlign='center';x.textBaseline='middle';x.fillStyle='#2b2118';
  if(S.phase==='einzaehlen'||g<0){
    const l=S.R.vorTicks;let nr=0;for(let k=0;k<l.length;k++)if(g>=l[k].t-.05)nr=k+1;
    x.font=`700 ${Math.round(r*1.1)}px system-ui,sans-serif`;x.fillText(nr>0?String(nr):'',xk,cy);
    x.font=`600 ${Math.round(Math.min(h*.09,22))}px system-ui,sans-serif`;x.fillText(S.stufe==='selbst'?'Zähle mit …':'Gleich geht es los …',w*.62,h*.14)}
  // Hinweise der Proberunde
  if(S.probe&&S.phase==='lauf'){
    S.hinweis=S.hinweis==='halten …'?S.hinweis:hinweisFuer(g);
    x.font=`700 ${Math.round(Math.min(h*.12,30))}px system-ui,sans-serif`;x.fillStyle='#7a2e1d';x.fillText(S.hinweis,w*.55,h*.14)}
  // Wörter und Funken
  const jetztMs=performance.now();
  S.worte=S.worte.filter(k=>jetztMs-k.t<900);
  for(const k of S.worte){const a=(jetztMs-k.t)/900,up=ruhig()?0:a*40;x.globalAlpha=1-a*a;x.fillStyle=k.farbe;x.font=`800 ${Math.round(Math.min(h*.14,34))}px system-ui,sans-serif`;x.fillText(k.text,xk,Math.max(20,cy-r-18-up-(k.hoch?34:0)))}
  x.globalAlpha=1;
  S.funken=S.funken.filter(k=>jetztMs-k.t<700);
  for(const k of S.funken){const a=(jetztMs-k.t)/700,dd=ruhig()?k.v*.4:k.v*a;x.globalAlpha=1-a;x.fillStyle='#ffd23f';x.beginPath();x.arc(xk+Math.cos(k.w)*dd,cy+Math.sin(k.w)*dd,4,0,6.2832);x.fill()}
  x.globalAlpha=1}
function hinweisFuer(g){
  let n=null;for(const m of S.R.noten){if(m.t+Math.max(m.d,.1)>=g-.2){n=m;break}}
  if(!n)return'';
  if(g<n.t-.9)return'';
  if(g<n.t-.25)return'gleich …';
  if(g<=n.t+.25)return n.d>=S.runde.optionen.kurz?'jetzt drücken …':'jetzt drücken, gleich loslassen';
  if(g<n.t+n.d-.1)return'halten …';
  return'loslassen'}

/* ---------- Tastatur ---------- */
const TASTEN={Space:0,KeyF:1,KeyJ:1};
function taste(ev,an){
  if(!S||(S.phase!=='einzaehlen'&&S.phase!=='lauf'))return;
  if(!(ev.code in TASTEN))return;
  ev.preventDefault();if(ev.repeat)return;
  const viele=INSTRUMENTE[S.inst].knoepfe.length>1,k=viele?TASTEN[ev.code]:0;
  if(an){knopfAn(k,true);drueck(k,'t'+ev.code)}else{knopfAn(k,false);lass('t'+ev.code)}}

/* ---------- Aufbau ---------- */
function auswahl(ziel,eintraege,feld,beschr){
  const box=$(ziel);box.replaceChildren();
  for(const[k,v]of eintraege){
    const b=knoten('button',{type:'button',class:'chip','aria-pressed':String(einst[feld]===k)},v);
    b.addEventListener('click',()=>{einst[feld]=k;for(const x of box.children)x.setAttribute('aria-pressed',String(x===b));if(feld==='instrument')$('inst-hilfe').textContent=INSTRUMENTE[k].hilfe});
    box.append(b)}}
function aufbauen(){
  auswahl('w-stufe',[['mitspielen','Mitspielen'],['selbst','Selbst spielen']],'stufe');
  auswahl('w-tempo',Object.entries(TEMPI).map(([k,v])=>[k,`${v.name} ${Math.round(v.rate*100)} %`]),'tempo');
  auswahl('w-inst',Object.entries(INSTRUMENTE).map(([k,v])=>[k,v.name]),'instrument');
  $('inst-hilfe').textContent=INSTRUMENTE[einst.instrument].hilfe;
  const st=$('e-stueck');for(const[k,v]of Object.entries(STUECKE))st.append(knoten('option',{value:k,text:v.name}));
  st.addEventListener('change',()=>{einst.stueck=st.value});
  for(const[id,fmt]of[['e-fenster',v=>'± '+String(v).replace('.',',')+' s'],['e-schwelle',v=>v],['e-schritt',v=>'+'+String(v).replace('.',',')]]){
    const inp=$(id),aus=$(id+'-w'),f=()=>{aus.textContent=fmt(inp.value)};inp.addEventListener('input',f);f()}
  $('start').addEventListener('click',()=>{ktx();starten(false)});
  $('probe').addEventListener('click',()=>{ktx();starten(true)});
  $('stopp').addEventListener('click',()=>{stoppen();menueAn(true)});
  document.addEventListener('keydown',ev=>taste(ev,true));document.addEventListener('keyup',ev=>taste(ev,false));
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&S){stoppen();menueAn(true)}});
  window.addEventListener('resize',()=>{if(!S)zeichne(0)});
  window.__takt={get phase(){return S?S.phase:'ruhe'},get noten(){return S?S.R.noten:[]},get stufe(){return S?S.stufe:null},jetzt,get runde(){return S},set runde(v){},ergebnis:null,toene:[],get einstellungen(){return Object.assign({},einst,einstellungen())},api};
  knoepfeBauen();menueAn(true);zeichne(0)}
function los(){laden().then(aufbauen).catch(err=>{const m=$('fehler');if(m){m.hidden=false;m.textContent='Die Daten konnten nicht geladen werden.'}})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',los);else los();
})(typeof window!=='undefined'?window:globalThis);
