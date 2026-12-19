"use strict";
/* Ansicht der Spielwelt: Raum zeichnen, Figur laufen lassen, Leiste, Karte, Hinweise.
   Die Regeln stehen in welt.js, der Inhalt in raeume.js. Hier gibt es nur Darstellung und Bedienung.
   Von app.js kommen $, $$, esc, setHTML, addHTML, preHTML, hud, hudWire, app, panel, mode, dialog, code, choice, order, pairs, GAMES,
   flakes, later, leave, gen, P, save. */
/* Die Darstellung liegt in Teilen unter ansicht/ (Reihenfolge und Laderegeln: skripte.json; Entwurf: docs/superpowers/specs/2026-12-17-modularisierung-design.md).
   ansicht.js im Hauptordner ist nur noch der Einstieg für Node. */
/* Reine Hilfen: Geometrie, Tiefe, Flächen, Karte. Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   Rechnen ohne Browser (in Node getestet): nächster Punkt auf der Laufbahn, Tiefenskalierung (Maßstab, Größe der Figuren), Flächen der Orte, Geometrie der Karte.
   Enthält auf oberster Ebene: naechster, nebenFigur, NEBEN_FIGUR, nebenAbstand, pfad, strecke, laenge, punktBei, PROPORTION, MASSSTAB_MIN, massstab, skala, pipLinks, pipX, FIGUR_FAKTOR, KIND_FAKTOR, figurHoehe, massBei, kindHoeheBei, PIP_VERSATZ, pipLageTiefe, flaechen, inFlaeche, sichtbareKarte, karteGeometrie.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* ---------- Geometrie (rein, in Node testbar) ---------- */
/* nächster Punkt auf der Laufbahn: {i: Teilstück, t: Anteil darauf, x, y, d: Abstand} */
function naechster(weg,p){
  let best=null;
  for(let i=0;i<weg.length-1;i++){
    const[x1,y1]=weg[i],[x2,y2]=weg[i+1],dx=x2-x1,dy=y2-y1,l2=dx*dx+dy*dy||1;
    const t=Math.max(0,Math.min(1,((p[0]-x1)*dx+(p[1]-y1)*dy)/l2));
    const x=x1+t*dx,y=y1+t*dy,d=Math.hypot(p[0]-x,p[1]-y);
    if(!best||d<best.d)best={i,t,x,y,d}}
  return best}
/* Wo das Kind vor einer Figur stehen bleibt (A18): seitlich neben ihr, abstand Einheiten zur Seite, von der es kommt (vonX), auf der Laufbahn und im Bild
   (rand Einheiten vom Rand). Passt diese Seite nicht, die andere. Gibt {x,y,figurLinks} zurück (figurLinks: die Figur steht links vom Kind). */
function nebenFigur(weg,vonX,figur,abstand,rand=6){
  const xs=weg.map(p=>p[0]),lo=Math.max(Math.min(...xs),rand),hi=Math.min(Math.max(...xs),160-rand);
  const seite=vonX<=figur[0]?-1:1;
  let x=figur[0]+seite*abstand;
  if(x<lo||x>hi)x=figur[0]-seite*abstand;
  x=Math.max(lo,Math.min(hi,x));
  const n=naechster(weg,[x,figur[1]]);
  return{x:n.x,y:n.y,figurLinks:figur[0]<n.x}}
const NEBEN_FIGUR=10; // Einheiten zur Seite (mal Maßstab des Raums)
/* Abstand Kind zu Figur: 10 Einheiten mal Maßstab, aber mindestens so viel, dass sich die Körper nicht überlappen
   (halbe Körperbreite etwa 0,18 der Höhe bei Kind und Figur, dazu eine Einheit Luft) */
const nebenAbstand=(figurH,kindH,mass)=>Math.max(NEBEN_FIGUR*mass,.18*(figurH+kindH)+1);
/* Weg von einem Punkt zu einem anderen, immer entlang der Laufbahn */
function pfad(weg,von,nach){
  const a=naechster(weg,von),b=naechster(weg,nach),pts=[[a.x,a.y]];
  if(a.i+a.t<=b.i+b.t){for(let i=a.i+1;i<=b.i;i++)pts.push(weg[i])}
  else{for(let i=a.i;i>b.i;i--)pts.push(weg[i])}
  pts.push([b.x,b.y]);return pts}
const strecke=(pts,i)=>Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
const laenge=pts=>pts.reduce((s,p,i)=>i?s+strecke(pts,i):0,0);
/* Punkt nach d Einheiten entlang der Linie: [x, y, links]. links ist true, false oder null (senkrecht: Richtung beibehalten). */
function punktBei(pts,d){
  let acc=0,i=1;
  while(i<pts.length-1&&acc+strecke(pts,i)<d){acc+=strecke(pts,i);i++}
  const s=strecke(pts,i),u=s?Math.max(0,Math.min(1,(d-acc)/s)):1,a=pts[i-1],b=pts[i];
  return[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,b[0]<a[0]?true:b[0]>a[0]?false:null]}

/* ---------- Tiefenskalierung (rein, in Node testbar) ---------- */
/* Höhe des Kindes (Einheiten der Szene 160×100) am Fußpunkt y: vorn (Y_VORN) HELD_VORN, hinten (Y_HINTEN) HELD_HINTEN, dazwischen linear, außerhalb geklammert.
   Die Laufwege der Räume liegen vorn (y 88 bis 92), dort ist das Kind etwa 29 bis 30 hoch (vorher 20, im Spieltest viel zu klein neben Türen und Möbeln).
   Erwachsene ohne eigene Höhe in den Daten (hoehe) sind ERWACHSEN mal so groß wie das Kind am selben Fußpunkt (1,27 nach Messung von kern, K19c), Pip PIP mal (halb so groß wie das Kind).
   Das Sprite des Kindes hat das Seitenverhältnis 3:5 (gezeichnet in HELD_BASIS Einheiten Höhe und mit scale vergrößert). */
const PROPORTION={Y_VORN:92,Y_HINTEN:64,HELD_VORN:30,HELD_HINTEN:22,ERWACHSEN:1.27,PIP:.5,HELD_BASIS:20};
/* Maßstab eines Raums (massstab in raeume.js): Die Bilder sind aus unterschiedlicher Entfernung gezeichnet, im Büro steht man nah an der Wand.
   Ein fehlender oder unbrauchbarer Wert gilt als 1, sonst wird er auf MASSSTAB_MIN bis MASSSTAB_MAX begrenzt (wie die Datenprüfung in kern). */
const MASSSTAB_MIN=.6,MASSSTAB_MAX=2.2;
const massstab=m=>typeof m==='number'&&Number.isFinite(m)&&m>0?Math.max(MASSSTAB_MIN,Math.min(MASSSTAB_MAX,m)):1;
function skala(y,m=1){
  const P=PROPORTION,f=massstab(m);
  if(typeof y!=='number'||!Number.isFinite(y))return P.HELD_VORN*f;
  const t=Math.max(0,Math.min(1,(y-P.Y_HINTEN)/(P.Y_VORN-P.Y_HINTEN)));
  return(P.HELD_HINTEN+t*(P.HELD_VORN-P.HELD_HINTEN))*f}
/* Pip steht links neben dem Kind (im Bild); ragte er dort aus dem Bild (Eingang am linken Rand, großer Maßstab), steht er rechts.
   x,y Fußpunkt des Kindes, m Maßstab des Raums. Pip ist im Grundmaß (HELD_BASIS 20) 6,1 breit und steht 7,9 bis 14 neben der Mitte. */
function pipLinks(x,y,m=1){
  const f=skala(y,m)/PROPORTION.HELD_BASIS;
  return x-14*f>=0||x+14*f>160}
/* lokales x des Pip-Bilds im Kind (#heldk), das beim Gehen nach links gespiegelt wird (scale(-1 1)) */
const pipX=(links,gespiegelt)=>links!==gespiegelt?-14:7.9;
/* Höhe einer Figur der Daten: eigene Höhe (hoehe, eine positive Zahl, in Einheiten der Szene und ohne Maßstab), sonst ein Erwachsener an seinem Fußpunkt im Maßstab des Raums */
/* Höhe je Figur im Verhältnis zu einem stehenden Erwachsenen (K30: der Korrepetitor sitzt am Klavier, etwa 0,85) */
const FIGUR_FAKTOR={korrepetitor:.85};
/* Kinderfiguren: Höhe im Verhältnis zum Spielkind am selben Fußpunkt (nicht zu einem Erwachsenen). Gemessen an den Bildern (img/fig, alle 620 hoch, Kopf 100 bis 112 hoch wie beim
   Spielkind, nur Wirtssohn mit rund 80 kleiner): Warja, Sonja und Kolja sind ältere Kinder als das Spielkind (etwas höher, der Kopf bleibt so groß wie sein Kopf), Kolja auf der Bank
   hat denselben Kopf wie der stehende Kolja (das Bild enthält Bank und Krücke), die Kinder der Stadt liegen um 1. Der Wert gilt statt ERWACHSEN und FIGUR_FAKTOR. */
const KIND_FAKTOR={warja:1.04,sonja:1.02,kolja:1.08,'kolja-bank':1.08,wirtssohn:1,teetochter:.98,schiffsjunge:.95};
const figurHoehe=(o,m=1)=>typeof o.hoehe==='number'&&Number.isFinite(o.hoehe)&&o.hoehe>0?o.hoehe:skala(o.y,m)*(KIND_FAKTOR[o.figur]||PROPORTION.ERWACHSEN*(FIGUR_FAKTOR[o.figur]||1));

/* ---------- Gang in die Tiefe (rein, in Node testbar; Auftrag A: Laufen) ---------- */
/* Maßstab auf der Höhe y in einem Raum (wie WELT.massstabBei, begrenzt wie massstab): mit tiefe linear zwischen massUnten bei yUnten und massOben bei yOben, sonst der Maßstab des Raums */
function massBei(r,y){
  const t=r&&r.tiefe,m=massstab(r&&r.massstab);
  if(!t||typeof t!=='object'||typeof y!=='number'||!Number.isFinite(y))return m;
  const f=Math.max(0,Math.min(1,(t.yUnten-y)/(t.yUnten-t.yOben)));
  return massstab(t.massUnten+(t.massOben-t.massUnten)*f)}
/* Höhe des Kindes (Einheiten der Szene) am Fußpunkt y in diesem Raum; Pip ist PIP mal so groß, gemessen am eigenen Fußpunkt */
const kindHoeheBei=(r,y)=>skala(y,massBei(r,y));
/* Wo Pip im Gang steht, wenn das Kind bei (kx,ky) steht. v zwischen -1 und 1 sagt, wo Pip zum Kind steht: 1 = Kind geht hinauf (von der Kamera weg), Pip folgt ihm und steht
   näher an der Kamera (tiefer im Bild, also größer); -1 = Kind geht herunter (auf die Kamera zu), Pip folgt und steht weiter weg (höher im Bild, kleiner); 0 = auf gleicher Höhe.
   Seitlich steht Pip immer versetzt (PIP_VERSATZ.seite mal Höhe des Kindes), damit die beiden schräg hintereinander gehen und sich nicht verdecken.
   Pip bleibt zwischen yOben - 2 (kurz vor dem Ende des Läufers) und unten im Bild (unten: 2,5 Einheiten über dem Rand). Gibt Lage, Höhe von Pip und Höhe des Kindes zurück. */
const PIP_VERSATZ={tief:.2,seite:.17,unten:97.5};
function pipLageTiefe(r,kx,ky,v){
  const t=r.tiefe,hk=kindHoeheBei(r,ky),vv=Math.max(-1,Math.min(1,v||0));
  const py=Math.max(t.yOben-2,Math.min(PIP_VERSATZ.unten,ky+vv*PIP_VERSATZ.tief*hk));
  return{x:kx+PIP_VERSATZ.seite*hk,y:py,hoehe:PROPORTION.PIP*kindHoeheBei(r,py),kind:hk}}

/* ---------- Flächen der Orte (rein, in Node testbar) ---------- */
/* Ein Ort kann eine Fläche haben (flaeche:[[x1,y1,x2,y2],…], Rechtecke in Einheiten der Szene 160×100, zum Beispiel die Straße eines Ausgangs zur Stadt).
   Liefert die Rechtecke als {x,y,w,h}, geordnet (x1 und x2 dürfen vertauscht sein), auf das Bild beschnitten; Unbrauchbares fällt weg. */
function flaechen(o){
  if(!o||!Array.isArray(o.flaeche))return[];
  return o.flaeche.flatMap(q=>{
    if(!Array.isArray(q)||q.length!==4||!q.every(n=>typeof n==='number'&&Number.isFinite(n)))return[];
    const x1=Math.max(0,Math.min(q[0],q[2])),x2=Math.min(160,Math.max(q[0],q[2])),y1=Math.max(0,Math.min(q[1],q[3])),y2=Math.min(100,Math.max(q[1],q[3]));
    return x2>x1&&y2>y1?[{x:x1,y:y1,w:x2-x1,h:y2-y1}]:[]})}
/* Liegt der Punkt [x,y] (Einheiten der Szene) in der Fläche des Orts? Ränder zählen dazu. */
const inFlaeche=(o,[x,y])=>flaechen(o).some(q=>x>=q.x&&x<=q.x+q.w&&y>=q.y&&y<=q.y+q.h);

/* ---------- Karte (rein, in Node testbar) ---------- */
/* Linien der Wege (als Punktliste für polyline) und Pins mit Beschriftung. Karte: 160×100. Ein Zeichen der Beschriftung ist etwa 2,9 breit.
   anker: Die Beschriftung bleibt im Bild (am Rand beginnt oder endet der Text am Pin). ly: über dem Pin, ganz oben darunter. */
/* Die Karte mit den sichtbaren Stationen (WELT.stationen, K29) und nur den Wegen zwischen ihnen; die aktuelle Station ist immer dabei (rein, in Node testbar) */
function sichtbareKarte(K,ST,aktuell){
  const da=new Set((ST||[]).map(x=>x.id));da.add(aktuell);
  return{...K,stationen:Object.fromEntries(Object.entries(K.stationen).filter(([id])=>da.has(id))),wege:K.wege.filter(([a,b])=>da.has(a)&&da.has(b))}}
function karteGeometrie(K,aktuell){
  if(!Object.prototype.hasOwnProperty.call(K.stationen,aktuell))throw new Error('Station unbekannt: '+aktuell);
  const S=K.stationen,pkt=id=>[S[id].x,S[id].y];
  const wege=K.wege.map(([a,b,via])=>[pkt(a),...via,pkt(b)].map(p=>p.join(',')).join(' '));
  /* Wegpunkte dicht abgetastet, damit eine Beschriftung gesucht werden kann, die auf keinem Weg liegt */
  const spur=[];
  for(const w of wege){const q=w.split(' ').map(t=>t.split(',').map(Number));
    for(let i=1;i<q.length;i++){const n=Math.max(1,Math.ceil(Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1])/.5));
      for(let k=0;k<=n;k++)spur.push([q[i-1][0]+(q[i][0]-q[i-1][0])*k/n,q[i-1][1]+(q[i][1]-q[i-1][1])*k/n])}}
  const belegt=[],stationen=Object.values(S);
  const pins=Object.entries(S).map(([id,s])=>{
    const w=s.name.length*2.9,h=w/2;
    /* bisheriger Platz (Standard): über dem Pin, am Rand bündig; sonst ein freier Platz neben oder unter dem Pin oder links bündig */
    const standard={lx:s.x,ly:s.y<12?s.y+10:s.y-5.5,anker:s.x-h<2?'start':s.x+h>158?'end':'middle'};
    const kasten=(anker,lx,ly)=>{const x0=anker==='start'?lx:anker==='end'?lx-w:lx-w/2;return{x0,x1:x0+w,y0:ly-4.5,y1:ly+1.2}};
    const frei=k=>k.x0>=1&&k.x1<=159&&k.y0>=1&&k.y1<=99
      &&!spur.some(([x,y])=>x>k.x0-1&&x<k.x1+1&&y>k.y0-1&&y<k.y1+1)
      &&!stationen.some(t=>t.x>k.x0-3&&t.x<k.x1+3&&t.y>k.y0-3&&t.y<k.y1+3)
      &&!belegt.some(b=>!(k.x1<=b.x0||b.x1<=k.x0||k.y1<=b.y0||b.y1<=k.y0));
    const kandidaten=[];
    for(const dy of[-5.5,8.5,1.5,-10,12.5,-14.5])for(const[anker,dx]of[['middle',0],['start',4.5],['end',-4.5]])if(!(anker==='middle'&&dy===1.5))kandidaten.push({anker,lx:s.x+dx,ly:s.y+dy});
    if(2+w>=s.x-8)for(const dy of[-14.5,-10,-5.5,8.5,12.5])kandidaten.push({anker:'start',lx:2,ly:s.y+dy}); // links am Bildrand bündig, nur wenn der Text bis nahe an den Pin reicht
    for(const dy of[17,-18.5,21])for(const[anker,dx]of[['middle',0],['start',4.5],['end',-4.5]])kandidaten.push({anker,lx:s.x+dx,ly:s.y+dy}); // weiter weg, wenn nahe Wege alles belegen (Station am Rand, K19d)
    if(2+w>=s.x-8)for(const dy of[17,-18.5,21])kandidaten.push({anker:'start',lx:2,ly:s.y+dy});
    /* bei vielen Stationen (seit K29) noch weiter suchen: seitlich versetzt, dann in einem größeren Umkreis */
    for(const dy of[-5.5,8.5,1.5,-10,12.5,-14.5,17,-18.5,21,-23,25])for(const dx of[8,-8,14,-14,20,-20])kandidaten.push({anker:dx>0?'start':'end',lx:s.x+dx,ly:s.y+dy});
    const wahl=kandidaten.find(c=>frei(kasten(c.anker,c.lx,c.ly)))||standard;
    belegt.push(kasten(wahl.anker,wahl.lx,wahl.ly));
    return{id,name:s.name,x:s.x,y:s.y,hier:id===aktuell,anker:wahl.anker,lx:wahl.lx,ly:wahl.ly}});
  return{wege,pins}}

