"use strict";
/* Bausteine für das Plakat (Strang ansicht): Bildfolge, Einrollen, Notenfetzen mit Pip.
   Reine Rechenfunktionen oben (in Node getestet, tests/ansicht.test.js), DOM-Arbeit unten.
   Die Szene ist wie im Spiel ein SVG mit viewBox 0 0 160 100; das Raumbild (1280×714) füllt sie mit „xMidYMid slice“.
   Alle Pixelangaben der Daten (px) beziehen sich auf das Raumbild und werden mit szeneAbbildung() in die Szene gerechnet.
   Es wird kein HTML-Text verarbeitet: Knoten entstehen mit createElementNS, Bild-Adressen kommen nur aus den Daten. */
(function(wurzel){
const BILD_B=1280,BILD_H=714,SZ_B=160,SZ_H=100;
const SVGNS='http://www.w3.org/2000/svg',XLINK='http://www.w3.org/1999/xlink';

/* ---------- rein ---------- */
/* Abbildung „slice“: Maßstab s und Versatz (ox, oy) von Raumbild-Pixeln in Szene-Einheiten */
function szeneAbbildung(bw=BILD_B,bh=BILD_H){
  const s=Math.max(SZ_B/bw,SZ_H/bh);return{s,ox:(SZ_B-bw*s)/2,oy:(SZ_H-bh*s)/2}}
function pxZuSzene(px,ab=szeneAbbildung()){
  const[l,o,b,h]=px;return{x:ab.ox+l*ab.s,y:ab.oy+o*ab.s,w:b*ab.s,h:h*ab.s}}
const zahlOk=(n,min)=>Number.isFinite(n)&&n>=min;
const pxOk=p=>Array.isArray(p)&&p.length===4&&p.every(Number.isFinite)&&p[2]>0&&p[3]>0;
/* Daten einer Bildfolge prüfen und ergänzen: fehlt folge, laufen alle Bilder der Reihe nach; fehlt pause, ist es eine Dauerschleife */
function bildfolgeDaten(d){
  if(!d||typeof d!=='object'||typeof d.bild!=='string'||!/^img\/[\w\-\/]+\.(webp|png)$/.test(d.bild))return null;
  if(!Number.isInteger(d.bilder)||d.bilder<1)return null;
  const folge=Array.isArray(d.folge)&&d.folge.length?d.folge:Array.from({length:d.bilder},(_,i)=>i);
  if(!folge.every(k=>Number.isInteger(k)&&k>=0&&k<d.bilder))return null;
  if(d.px!==undefined&&!pxOk(d.px))return null;
  return{bild:d.bild,bilder:d.bilder,px:d.px||null,folge,takt:zahlOk(d.takt,1)?d.takt:125,pause:zahlOk(d.pause,0)?d.pause:0}}
/* welches Bild des Streifens zur Zeit t (ms seit Start) gezeigt wird; nach einem Durchlauf ruht die Folge auf ihrem ersten Bild */
function bildfolgeBild(d,t){
  const f=d.folge,lauf=f.length*d.takt,zyklus=lauf+d.pause,m=((t%zyklus)+zyklus)%zyklus;
  return m>=lauf?f[0]:f[Math.floor(m/d.takt)]}
/* Einrollen: Fortschritt 0..1 aus der Zeit (sanfter Anfang und Schluss; die Rolle bleibt einen Rest vor dem oberen Rand) */
const EINROLLEN_MS=1800,EINROLLEN_ENDE=.93;
function einrollenFortschritt(ms,dauer=EINROLLEN_MS){const x=Math.max(0,Math.min(1,ms/dauer));return x*x*(3-2*x)*EINROLLEN_ENDE}
/* Lage von Kante und Rolle bei Fortschritt t, in Raumbild-Pixeln: kante = y der Rolle, dick = Dicke der Rolle (wächst mit dem Papier darin) */
function einrollenLage(t,d){
  const[,o,,h]=d.px,tt=Math.max(0,Math.min(1,t)),kante=o+h*(1-tt),dick=10+26*Math.sqrt(tt);
  return{kante,dick,rolleOben:Math.max(o,kante-dick*.55),sichtbar:tt>0}}
/* Der Notenfetzen klemmt hinter dem Plakat und wird frei, sobald die Rolle seine Oberkante (plus Rand) erreicht hat */
function fetzenFrei(t,d){return einrollenLage(t,d).kante<d.fetzen[1]+10}
const FETZEN_B=86,FETZEN_H=60;
/* Fallbewegung in Raumbild-Pixeln als Schlüsselbilder (Faktor s macht daraus Szene-Einheiten); endet unter dem Bildrand */
function fetzenFall(s=1){
  const e=(x,y,w,off,ease)=>({transform:`translate(${(x*s).toFixed(3)}px,${(y*s).toFixed(3)}px) rotate(${w}deg)`,offset:off,easing:ease});
  return[e(0,0,0,0,'cubic-bezier(.45,0,.9,.6)'),e(-16,110,-24,.35,'linear'),e(12,230,16,.68,'linear'),e(-4,400,-12,1)]}
function pipAuftritt(s=1,hoch=212){return[{transform:'translateY(0px)'},{transform:`translateY(${(-hoch*s).toFixed(3)}px)`,offset:.8},{transform:`translateY(${(-(hoch-12)*s).toFixed(3)}px)`}]}

/* ---------- DOM ---------- */
function el(name,att,kinder){
  const e=document.createElementNS(SVGNS,name);
  for(const k in att||{})e.setAttribute(k,att[k]);
  for(const c of kinder||[])e.appendChild(c);return e}
const ruhigGewuenscht=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches;
let zaehler=0;

/* Bildfolge als Knoten: Streifen in einem eigenen SVG, nur ein Bild sichtbar (viewBox läuft über den Streifen).
   Fehlt px, füllt sie das Elternelement (x/y 0, Breite/Höhe 100 %). opt.vorsatz: Pfad vor der Bildadresse (die Werkstatt liegt zwei Ordner tiefer). Gibt {knoten, stopp} zurück; start ist eine Zeit in ms. */
function bildfolgeKnoten(daten,opt){
  const d=bildfolgeDaten(daten);if(!d)return null;
  const o=opt||{},ab=o.abbildung||szeneAbbildung();
  const r=d.px?pxZuSzene(d.px,ab):null;
  const vor=o.vorsatz||'',bild=el('image',{href:vor+d.bild,x:0,y:0,width:d.bilder,height:1,preserveAspectRatio:'none'});
  bild.setAttributeNS(XLINK,'xlink:href',vor+d.bild);
  const k=el('svg',{class:'bildfolge',viewBox:'0 0 1 1',preserveAspectRatio:'none','aria-hidden':'true',overflow:'hidden',...(r?{x:r.x,y:r.y,width:r.w,height:r.h}:{x:0,y:0,width:'100%',height:'100%'})},[bild]);
  const zeige=i=>k.setAttribute('viewBox',`${i} 0 1 1`);
  zeige(d.folge[0]);
  let lauf=null,t0=0,aktuell=d.folge[0];
  const tick=()=>{const i=bildfolgeBild(d,performance.now()-t0);if(i!==aktuell){aktuell=i;zeige(i)}};
  const stopp=()=>{if(lauf){clearInterval(lauf);lauf=null}};
  const start=()=>{stopp();if(o.ruhig===undefined?ruhigGewuenscht():o.ruhig)return; // reduzierte Bewegung: das erste Bild steht still
    t0=performance.now();lauf=setInterval(tick,Math.max(16,Math.min(d.takt/2,40)))};
  return{knoten:k,start,stopp,daten:d}}

/* Einrollen: Ebenen leer (Brett), Plakat (oben, wird von unten abgedeckt) und Rolle. szene = SVG-Wurzel der Szene.
   Der Fetzen (SVG-Zeichnung) sitzt zwischen Brett und Plakat, so dass das Plakat ihn bis zum Einrollen verdeckt. */
function einrollenKnoten(daten,bilder,opt){
  if(!daten||!pxOk(daten.px)||!Array.isArray(daten.fetzen)||daten.fetzen.length!==2)return null;
  const ab=(opt&&opt.abbildung)||szeneAbbildung(),r=pxZuSzene(daten.px,ab),id='einr'+(++zaehler);
  const voll=href=>el('image',{href,x:0,y:0,width:SZ_B,height:SZ_H,preserveAspectRatio:'xMidYMid slice'});
  const klemme=el('rect',{x:r.x,y:r.y,width:r.w,height:r.h});
  const plakat=el('g',{'clip-path':`url(#${id})`},[voll(bilder.plakat)]);
  const grad=el('linearGradient',{id:id+'g',x1:0,y1:0,x2:0,y2:1},[
    el('stop',{offset:'0','stop-color':'#fffaf0'}),el('stop',{offset:'.45','stop-color':'#f3e7cf'}),el('stop',{offset:'.8','stop-color':'#d9c7a6'}),el('stop',{offset:'1','stop-color':'#bfa985'})]);
  const rolle=el('rect',{class:'rolle',x:r.x-4*ab.s,width:r.w+8*ab.s,height:0,rx:7*ab.s,fill:`url(#${id}g)`,stroke:'#3a2a20','stroke-width':2*ab.s,display:'none'});
  const fz=pxZuSzene([daten.fetzen[0],daten.fetzen[1],FETZEN_B,FETZEN_H],ab);
  const fetzen=fetzenKnoten(fz,ab.s);
  const wurzel=el('g',{class:'einrollen'},[el('defs',{},[el('clipPath',{id},[klemme]),grad]),voll(bilder.leer),fetzen,plakat,rolle]);
  const zeig=t=>{
    const L=einrollenLage(t,daten),kante=ab.oy+L.kante*ab.s,dick=L.dick*ab.s;
    klemme.setAttribute('height',Math.max(0,kante-r.y).toFixed(3));
    rolle.setAttribute('display',L.sichtbar?'inline':'none');rolle.setAttribute('height',dick.toFixed(3));
    rolle.setAttribute('y',Math.max(r.y,kante-dick*.55).toFixed(3))};
  zeig(0);
  return{knoten:wurzel,zeig,fetzen,abbildung:ab}}

/* Notenstück aus der Vorlage (schlichte Zeichnung), Ursprung oben links, Größe 86×60 skaliert auf die Szene */
function fetzenKnoten(r,s){
  const pfad=(dd,att)=>el('path',{d:dd,...att});
  const g=el('g',{class:'fetzen',transform:`translate(${r.x.toFixed(3)} ${r.y.toFixed(3)}) scale(${(r.w/FETZEN_B).toFixed(5)})`,'aria-hidden':'true'});
  const inner=el('g',{style:'transform-box:fill-box;transform-origin:50% 40%'});
  inner.append(pfad('M4 7 L20 3 L33 8 L49 2 L66 6 L82 4 L80 22 L84 38 L78 55 L61 51 L47 57 L30 52 L14 56 L3 50 L7 33 L2 19 Z',{fill:'#fbf3df',stroke:'#3a2a20','stroke-width':1.2}));
  const linien=el('g',{stroke:'#3a2a20','stroke-width':.8});for(const y of[19,25,31,37,43])linien.append(pfad(`M9 ${y} H76`));
  const noten=el('g',{fill:'#3a2a20'});
  [[18,37],[30,31],[42,34],[54,28]].forEach(([x,y])=>noten.append(el('ellipse',{cx:x,cy:y,rx:3.6,ry:2.6,transform:`rotate(-20 ${x} ${y})`})));
  noten.append(pfad('M21 37 V17 M33 31 V11 M45 34 V14 M57 28 V9',{stroke:'#3a2a20','stroke-width':1.1}),pfad('M67 19 V43',{stroke:'#3a2a20','stroke-width':1}),pfad('M71.5 19 V43',{stroke:'#3a2a20','stroke-width':3}));
  inner.append(linien,noten);g.append(inner);g.fallKnoten=inner;return g}

/* Ganze Strecke: Einrollen mit Fetzen und Pip. Rückgabe {knoten, los(), zurueck(), zeig(t)}.
   daten = {einrollen:{px,fetzen}, pip:{bildfolge}} ; bilder = {plakat, leer}. Bei reduzierter Bewegung springt alles zum Endzustand. */
function plakatStrecke(daten,bilder,opt){
  const o=opt||{},ruhig=o.ruhig===undefined?ruhigGewuenscht():o.ruhig;
  const E=einrollenKnoten(daten.einrollen,bilder,o);if(!E)return null;
  const ab=E.abbildung,pipD=bildfolgeDaten(daten.pip);
  let pip=null,pipHuelle=null;
  if(pipD&&pipD.px){
    pip=bildfolgeKnoten(pipD,{abbildung:ab,ruhig,vorsatz:o.vorsatz});
    pipHuelle=el('g',{class:'pipauftritt'},[pip.knoten]);pipHuelle.setAttribute('display','none')}
  const knoten=el('g',{class:'plakatstrecke'},[E.knoten]);if(pipHuelle)knoten.append(pipHuelle);
  let lauf=0,gefallen=false,anims=[],weiter=null;
  const aufraeumen=()=>{cancelAnimationFrame(lauf);anims.forEach(a=>{try{a.cancel()}catch(e){}});anims=[];if(pip)pip.stopp()};
  const pipZeigen=(sofort)=>{if(!pip)return;pipHuelle.setAttribute('display','inline');pip.start();
    const a=pipHuelle.animate(pipAuftritt(ab.s),{duration:sofort?1:700,delay:sofort?0:500,fill:'forwards',easing:'ease-out'});anims.push(a)};
  const fallen=()=>{if(gefallen)return;gefallen=true;
    if(ruhig){E.fetzen.setAttribute('display','none');pipZeigen(true);return}
    const a=E.fetzen.fallKnoten.animate(fetzenFall(1),{duration:1300,fill:'forwards'});anims.push(a);
    a.finished.then(()=>pipZeigen(false)).catch(()=>{})};
  const zeig=t=>{E.zeig(t);if(fetzenFrei(t,daten.einrollen))fallen()};
  return{knoten,zeig,
    los(){aufraeumen();gefallen=false;
      if(ruhig){zeig(EINROLLEN_ENDE);return}
      const t0=performance.now(),schritt=n=>{const ms=n-t0;zeig(einrollenFortschritt(ms));if(ms<EINROLLEN_MS)lauf=requestAnimationFrame(schritt)};lauf=requestAnimationFrame(schritt)},
    zurueck(){aufraeumen();gefallen=false;E.fetzen.removeAttribute('display');if(pipHuelle)pipHuelle.setAttribute('display','none');zeig(0)}}}

const api={szeneAbbildung,pxZuSzene,bildfolgeDaten,bildfolgeBild,einrollenFortschritt,einrollenLage,fetzenFrei,fetzenFall,pipAuftritt,bildfolgeKnoten,einrollenKnoten,plakatStrecke,EINROLLEN_MS,FETZEN_B,FETZEN_H};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else wurzel.Plakat=api;
})(typeof window!=='undefined'?window:globalThis);
