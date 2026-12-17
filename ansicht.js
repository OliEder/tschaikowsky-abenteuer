"use strict";
/* Ansicht der Spielwelt: Raum zeichnen, Figur laufen lassen, Leiste, Karte, Hinweise.
   Die Regeln stehen in welt.js, der Inhalt in raeume.js. Hier gibt es nur Darstellung und Bedienung.
   Von app.js kommen $, $$, esc, setHTML, addHTML, preHTML, hud, hudWire, app, panel, mode, dialog, code, choice, order, pairs, GAMES,
   flakes, later, leave, gen, P, save. */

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
const figurHoehe=(o,m=1)=>typeof o.hoehe==='number'&&Number.isFinite(o.hoehe)&&o.hoehe>0?o.hoehe:skala(o.y,m)*PROPORTION.ERWACHSEN*(FIGUR_FAKTOR[o.figur]||1);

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

/* ---------- Notenbild (rein, in Node testbar) ---------- */
/* Ton → Stufe auf dem Fünfliniensystem: e4 (untere Linie) ist 0, jede Linie und jeder Zwischenraum zählt eine Stufe.
   Erlaubt sind c4 (Stufe -2, erste Hilfslinie unter dem System) bis c6 (Stufe 12, zweite Hilfslinie darüber). */
const TONSTUFE={c:0,d:1,e:2,f:3,g:4,a:5,b:6};
const E4=4*7+TONSTUFE.e,STUFE_MIN=-2,STUFE_MAX=12;
const DAUERN=[1,2,3,4,6,8]; // in Achteln: Achtel, Viertel, Viertel mit Punkt, Halbe, Halbe mit Punkt, Ganze
function tonStufe(ton){
  const m=typeof ton==='string'?ton.match(/^([a-g])([#b]?)(\d)$/):null;
  if(!m)throw new Error('Ungültiger Ton: '+ton);
  const stufe=+m[3]*7+TONSTUFE[m[1]]-E4;
  if(stufe<STUFE_MIN||stufe>STUFE_MAX)throw new Error('Ton außerhalb von c4 bis c6: '+ton);
  return{stufe,vorzeichen:m[2]}}
/* noten: [[Ton, Dauer in Achteln]], takt: '4/4', name (optional, nur wenn der Name bekannt ist) kommt in die Beschriftung. Rückgabe: SVG als Text. Ungültige Eingaben werfen einen Fehler. */
/* opt (alles freiwillig, ohne opt wie bisher): schluessel (Violinschlüssel vorn), taktangabe:false (ohne Taktzahlen), taktstriche (zwischen den Takten),
   schluss (Schlussstrich), riss:{links,rechts} (gezackte Risskante am Rand). So zeigt ein Stück eines Blatts, was auf ihm steht und wo es abgerissen ist. */
/* Violinschlüssel in Linienabständen (1 = Abstand zweier Linien), y nach unten, 0 = g-Linie: Schnecke um die g-Linie, oben bis −3,4 (oberste Linie −3),
   unten bis 1,5 (unterste Linie 1) mit Haken */
const SCHLUESSEL_PFAD='M0.15 0.05C0.15 -0.35 -0.45 -0.35 -0.45 0.15C-0.45 0.75 0.75 0.85 0.8 0.05C0.85 -0.85 -0.1 -1.2 -0.5 -1.7C-0.95 -2.25 -0.55 -3.0 0.05 -3.4C0.35 -3.1 0.25 -2.4 -0.15 -1.9L0.15 1.1C0.2 1.45 -0.15 1.55 -0.35 1.3';
/* Kreuz und Be in Einheiten der Szene, Mitte auf der Höhe der Note */
const KREUZ_PFAD='M-0.8 -2.8V3.2M0.8 -3.2V2.8M-1.8 -0.4L1.8 -1.4M-1.8 1.4L1.8 0.4';
const BE_PFAD='M-1 -4.4V1.2C0.6 0.4 1.5 -0.6 0.9 -1.3C0.3 -1.9 -0.4 -1.5 -1 -0.8';
function notenbild(noten,takt,name,opt){
  if(!Array.isArray(noten)||!noten.every(Array.isArray))throw new Error('Ungültige Noten');
  const t=typeof takt==='string'?takt.match(/^(\d{1,2})\/(\d{1,2})$/):null;
  if(!t)throw new Error('Ungültiger Takt: '+takt);
  const zaehler=+t[1],nenner=+t[2],o=opt&&typeof opt==='object'?opt:{},riss=o.riss&&typeof o.riss==='object'?o.riss:{};
  const mitTakt=o.taktangabe!==false,mitSchl=!!o.schluessel;
  /* A: Abstand zweier Linien. Y0: y der untersten Linie. X0: x der ersten Note. DX: Abstand der Noten. STIEL: kürzeste Stiellänge. */
  const A=3,Y0=26,DX=13,STIEL=9,y=s=>Y0-s*A/2;
  let vorn=4;const sx0=vorn+4;if(mitSchl)vorn+=9;const tx=vorn+5;if(mitTakt)vorn+=10;
  const X0=vorn+8,breite=X0+noten.length*DX+4+(o.schluss?3:0);
  let svg=`<svg class="noten" viewBox="0 0 ${breite} 40" role="img" aria-label="Notenbild${name?' '+String(name).replace(/[&<>"]/g,' '):''} im ${zaehler}/${nenner}-Takt, ${noten.length} Noten${mitSchl?', mit Schlüssel':''}${o.schluss?', mit Schlussstrich':''}${riss.links?', links abgerissen':''}${riss.rechts?', rechts abgerissen':''}">`;
  for(let i=0;i<5;i++)svg+=`<line class="ls" x1="2" x2="${breite-2}" y1="${y(i*2)}" y2="${y(i*2)}"/>`;
  /* Violinschlüssel als eigene Zeichnung (B9: ein Schriftzeichen sitzt je nach Gerät anders): in Linienabständen gezeichnet, Ursprung auf der g-Linie,
     die Schnecke umschließt sie; er reicht von knapp unter der untersten bis knapp über die oberste Linie */
  if(mitSchl)svg+=`<path class="sl" d="${SCHLUESSEL_PFAD}" transform="translate(${sx0} ${y(2)}) scale(${A})" stroke-width="${(0.75/A).toFixed(3)}"/>`;
  if(mitTakt)svg+=`<text class="tk" x="${tx}" y="${y(6)+2}" text-anchor="middle">${zaehler}</text><text class="tk" x="${tx}" y="${y(2)+2}" text-anchor="middle">${nenner}</text>`;
  if(o.taktstriche){const j=zaehler*8/nenner;let pos=0;noten.forEach(([,d],i)=>{pos+=d;if(j>0&&Math.abs(pos/j-Math.round(pos/j))<1e-9&&i<noten.length-1){const x=X0+i*DX+DX/2;svg+=`<line class="tl" x1="${x}" x2="${x}" y1="${y(8)}" y2="${y(0)}"/>`}})}
  if(o.schluss)svg+=`<line class="tl" x1="${breite-5}" x2="${breite-5}" y1="${y(8)}" y2="${y(0)}"/><rect class="ss" x="${breite-3.6}" y="${y(8)}" width="1.4" height="${A*4}"/>`;
  const zacke=x=>{let pts=[];for(let k=0;k<=10;k++)pts.push(`${(x+(k%2?1.3:-1.3)).toFixed(1)},${(2+k*3.6).toFixed(1)}`);return `<polyline class="riss" points="${pts.join(' ')}"/>`};
  if(riss.links)svg+=zacke(1.8);
  if(riss.rechts)svg+=zacke(breite-1.8);
  noten.forEach(([ton,d],i)=>{
    const{stufe,vorzeichen}=tonStufe(ton);
    if(!DAUERN.includes(d))throw new Error('Ungültige Dauer: '+d);
    /* r: 1 = Stiel nach oben rechts (unterhalb der mittleren Linie), -1 = nach unten links; der Stiel reicht mindestens bis zur mittleren Linie */
    const x=X0+i*DX,yy=y(stufe),r=stufe>=4?-1:1,sx=x+r*2.3,ende=yy-r*Math.max(STIEL,Math.abs(yy-y(4)));
    if(vorzeichen)svg+=`<path class="vz" data-vz="${vorzeichen==='#'?'kreuz':'be'}" d="${vorzeichen==='#'?KREUZ_PFAD:BE_PFAD}" transform="translate(${x-6} ${yy})"/>`; // gezeichnet wie der Schlüssel (B9)
    for(let s=-2;s>=stufe;s-=2)svg+=`<line class="hl" x1="${x-4}" x2="${x+4}" y1="${y(s)}" y2="${y(s)}"/>`;
    for(let s=10;s<=stufe;s+=2)svg+=`<line class="hl" x1="${x-4}" x2="${x+4}" y1="${y(s)}" y2="${y(s)}"/>`;
    svg+=`<ellipse class="n${d>=4?' offen':''}" cx="${x}" cy="${yy}" rx="2.4" ry="1.7" transform="rotate(-20 ${x} ${yy})"/>`;
    if(d<8)svg+=`<line class="st" x1="${sx}" x2="${sx}" y1="${yy}" y2="${ende}"/>`;
    if(d===1)svg+=`<line class="fl" x1="${sx}" y1="${ende}" x2="${sx+3.2}" y2="${ende+r*3.5}"/>`;
    if(d===3||d===6)svg+=`<circle class="pk" cx="${x+4.6}" cy="${stufe%2===0?yy-1.5:yy}" r=".7"/>`});
  return svg+'</svg>'}

/* ---------- Doppelklick-Schutz (rein, in Node testbar) ---------- */
/* Schließt ein Klick ein Fenster oder tauscht er eine Ansicht aus (Spielerwahl, Karte, Zurück, Gespräch beenden), trifft der zweite Klick eines Doppelklicks
   die Szene dahinter und löst dort einen Ort aus. Verworfen wird deshalb ein Klick auf die Szene oder in ein Fenster (.ov2), wenn der Klick davor höchstens 400 ms zurückliegt,
   fast an derselben Stelle war (24 px), nicht auf der Szene lag und sein Ziel inzwischen aus dem Dokument verschwunden oder gesperrt (inert) ist
   (Notizbuch-Knopf: Das Fenster öffnet sich über der Stelle, der Knopf darunter ist gesperrt, der zweite Klick träfe „Schließen“ oder einen Reiter).
   Spätere oder entferntere Klicks (auch die schnellen Klicks der Tests) und Klicks innerhalb der Szene bleiben unberührt. */
const KLICK_MS=400,KLICK_PX=24;
function klickDurchgeklickt(vorher,jetzt){
  return!!vorher&&!vorher.inSzene&&(!vorher.verbunden||!!vorher.inert)&&jetzt.t-vorher.t>=0&&jetzt.t-vorher.t<KLICK_MS&&Math.hypot(jetzt.x-vorher.x,jetzt.y-vorher.y)<KLICK_PX}

/* ---------- Rätsel „Welches Stück passt?“ (rein, in Node testbar) ---------- */
/* Mischen nach Fisher-Yates; zufall liefert Zahlen in [0,1) und ist in Tests fest vorgegeben. Die Eingabe bleibt unverändert. */
function mischen(liste,zufall=Math.random){
  const a=liste.slice();
  for(let i=a.length-1;i>0;i--){const j=Math.floor(zufall()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  return a}
/* Welche Klänge das Rätsel anbietet, gemischt: die richtige Melodie (q.passt) und zwei bis drei andere, ähnliche zuerst (aehnlich im Katalog).
   Unbekannte und doppelte Einträge fallen weg; fehlen Klänge, füllt der Katalog auf, aber nur mit Stücken, die das Kind gehört hat (gehoert: Kennung → wahr oder falsch,
   ohne Angabe gilt jedes). Gibt die Kennungen zurück. */
const PASST_MIN=3,PASST_MAX=4;
function passtOptionen(q,melodien,zufall=Math.random,gehoert=()=>true){
  const da=id=>typeof id==='string'&&Object.prototype.hasOwnProperty.call(melodien,id);
  if(!q||!da(q.passt))throw new Error('Unbekannte Melodie: '+(q&&q.passt));
  const aehnlich=Array.isArray(melodien[q.passt].aehnlich)?melodien[q.passt].aehnlich:[];
  const vorne=l=>[...l.filter(id=>aehnlich.includes(id)),...l.filter(id=>!aehnlich.includes(id))];
  const eigene=[...new Set((Array.isArray(q.optionen)?q.optionen:[]).filter(da))].filter(id=>id!==q.passt);
  let falsch=vorne(eigene);
  if(falsch.length<PASST_MIN-1)falsch=[...falsch,...vorne(Object.keys(melodien).filter(id=>id!==q.passt&&!falsch.includes(id)&&gehoert(id)))].slice(0,PASST_MIN-1);
  falsch=falsch.slice(0,PASST_MAX-1);
  if(!falsch.length)throw new Error('Zu wenige Klänge für das Rätsel');
  return mischen([q.passt,...falsch],zufall)}

/* Zeigt das Notizbuch bei einer Melodie den Anhören-Knopf? Nicht im offenen Rätsel (dort wäre der Klang ohne Notenlesen zu erraten), sonst, wenn es einen Ausschnitt gibt. */
const zeigtAnhoeren=(m,raetselOffen)=>!!m&&!!m.ausschnitt&&!raetselOffen;

/* ---------- Reiter (rein, in Node testbar) ---------- */
/* Pfeiltasten wechseln den Reiter im Kreis, Home und End springen an den Rand; jede andere Taste oder ein unbekannter Reiter ergibt null */
function reiterWeiter(ids,aktuell,taste){
  const n=ids.length,i=ids.indexOf(aktuell);
  if(i<0)return null;
  switch(taste){
    case 'ArrowRight':return ids[(i+1)%n];
    case 'ArrowLeft':return ids[(i-1+n)%n];
    case 'Home':return ids[0];
    case 'End':return ids[n-1];
    default:return null}}

/* ---------- Bilder der Gegenstände, Raster der Tasche, Seiten des Notizbuchs (rein, in Node testbar) ---------- */
/* Bild eines Gegenstands: ein eigenes Feld bild gilt; sonst das Bild des Instruments aus dem Katalog (GEGENSTAENDE[id].instrument → KATALOG.instrumente[…].bild);
   sonst null (der Gegenstand zeigt dann sein Zeichen auf einer Münze). alt ist der Name des Gegenstands. */
function gegenstandBild(G,KAT,id){
  const g=G&&Object.prototype.hasOwnProperty.call(G,id)?G[id]:null;if(!g)return null;
  if(typeof g.bild==='string'&&g.bild)return{src:g.bild,alt:g.name||id};
  const k=g.instrument&&KAT&&KAT.instrumente&&Object.prototype.hasOwnProperty.call(KAT.instrumente,g.instrument)?KAT.instrumente[g.instrument]:null;
  return k&&typeof k.bild==='string'&&k.bild?{src:k.bild,alt:g.name||k.name||id}:null}
/* Raster der Tasche für n Gegenstände auf einer Fläche von b mal h Pixeln: Spalten, Zeilen und Kantenlänge einer Zelle (höchstens max). Wird die Zelle kleiner
   als min, wird nicht weiter verkleinert, sondern in der Fläche gerollt (scrollt). */
function taschenRaster(n,b,h,opt){
  const min=(opt&&opt.min)||92,max=(opt&&opt.max)||150;
  if(!(n>0)||!(b>0)||!(h>0))return{spalten:1,zeilen:0,zelle:max,scrollt:false};
  let best=null;
  for(let c=1;c<=n;c++){const z=Math.ceil(n/c),k=Math.min(b/c,h/z,max);if(!best||k>=best.zelle-1e-9)best={spalten:c,zeilen:z,zelle:k}} // bei Gleichstand mehr Spalten
  if(best.zelle>=min)return{...best,zelle:Math.floor(best.zelle),scrollt:false};
  const c=Math.max(1,Math.min(n,Math.floor(b/min)));
  return{spalten:c,zeilen:Math.ceil(n/c),zelle:Math.floor(Math.min(max,b/c)),scrollt:Math.ceil(n/c)*Math.min(max,b/c)>h+1}}
/* Einträge auf Seiten verteilen: Ein Eintrag kommt auf die Seite, solange passt(teile,erste) „ja“ sagt (erste: es ist noch keine Seite voll). Ein Eintrag,
   der allein nicht passt, bekommt eine eigene Seite; ohne Einträge gibt es eine leere Seite. */
function seitenAufteilen(eintraege,passt){
  if(!eintraege.length)return[[]];
  const out=[];let teile=[];
  for(const x of eintraege){if(teile.length&&!passt([...teile,x],out.length===0)){out.push(teile);teile=[]}teile.push(x)}
  out.push(teile);return out}

/* ---------- Darstellung ---------- */
const SYMBOL={ansehen:'🔍',gegenstand:'✨',figur:'💬',gespraech:'💬',hoeren:'🎵',raetsel:'❓',tuer:'🚪',platz:'⬅️',karte:'🗺️'};
const SPIELER={
 maedchen:{name:'Mädchen',bild:'img/spieler/maedchen.webp',portrait:'img/spieler/maedchen-portrait.webp'},
 junge:{name:'Junge',bild:'img/spieler/junge.webp',portrait:'img/spieler/junge-portrait.webp'}};
/* nur die zwei bekannten Namen gelten (auch nicht „constructor“ o. Ä.), sonst gibt es keine Wahl */
const gueltigerSpieler=s=>typeof s==='string'&&Object.prototype.hasOwnProperty.call(SPIELER,s)?s:undefined;
const heldBild=()=>{const s=W&&gueltigerSpieler(W.z.spieler);return s?SPIELER[s].bild:'img/held.svg'};
let W=null; // laufendes Spiel: {z: Zustand, busy, sel: gewählter Gegenstand, zuletzt: zuletzt angetippter Ort}

/* Gespeicherter Spielstand, voll geprüft. Ist er beschädigt (Tasche, Blätter, Flaggen, Erledigtes oder Stufen haben die falsche Form), gibt es null
   (das Spiel beginnt neu). Unbekannte Gegenstände in der Tasche werden entfernt, der übrige Fortschritt bleibt.
   Ein Fehler nur am Ort verwirft den Fortschritt nicht (Befund der Prüfung): Gibt es den Raum nicht (auch nach WELT.migriere nicht, das alte Räume umhängt),
   steht das Kind im Startraum; ist nur die Position kaputt, am ersten Eingang seines Raums. */
const einfach=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
/* Erst prüfen, dann ergänzen: WELT.migriere gibt einem Stand aus der Zeit vor der Anfangsszene das Vorwissen und den Stadtplan
   (sonst käme er nie aus seinem Raum). Geprüft wird vorher, weil migriere fehlende Listen still ergänzen würde und ein beschädigter Stand dann als gültig gälte. */
const weltZustand=()=>{
  const z=P.welt;
  if(!einfach(z)||typeof z.raum!=='string')return null;
  if(!Array.isArray(z.tasche)||!Array.isArray(z.blaetter)||![z.flaggen,z.erledigt,z.stufe].every(einfach))return null;
  const m=WELT.migriere(z),kennt=r=>typeof r==='string'&&Object.prototype.hasOwnProperty.call(RAEUME,r);
  const posGut=p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n));
  if(!kennt(m.raum)){const s=WELT.neu(RAEUME,START);m.raum=s.raum;m.pos=s.pos.slice()}
  else if(!posGut(m.pos))m.pos=Object.values(RAEUME[m.raum].eingaenge)[0].slice();
  return{...m,tasche:m.tasche.filter(g=>Object.prototype.hasOwnProperty.call(GEGENSTAENDE,g))}};
const speichere=()=>{P.welt=W.z;save()};
const ruhig=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Einhängepunkt für app.js: Karte „Reise" */
function weltKnopf(){
  const z=weltZustand();
  preHTML($('#app'),`<div class="card"><b>🧭 Neues Abenteuer (Prototyp)</b><div class="note">Ein Kind der Theaterschule im Sankt Petersburg von 1892. Noch in Arbeit.</div><button class="btn" id="weltgo">${z?'Weiter spielen':'Los geht’s'}</button>${z?'<button class="btn alt" id="weltneu">Neu beginnen</button>':''}</div>`);
  $('#weltgo').onclick=()=>startWelt();
  const n=$('#weltneu');if(n)n.onclick=()=>{if(!confirm('Wirklich neu beginnen? Der bisherige Fortschritt geht verloren.'))return;P.welt=null;save();startWelt()}}

/* Sprecher, die raeume.js nutzt, die app.js (FIG) und data.js (WHO) aber noch nicht kennen: Ohne Eintrag bräche jede Sprechblase mit einem Fehler ab
   (seit K20 spricht der Drehorgelspieler auf dem Hauptweg). Bis die Integration sie einträgt, ergänzt die Ansicht sie hier; vorhandene Einträge bleiben. */
function startWelt(){
  leave();
  const z=weltZustand()||(P.welt=WELT.neu(RAEUME,START));
  /* Freigabe-Schnitt (K31): Was zu einem nicht freigegebenen Akt gehört (akt:n an Ort, Bedingung oder Station), gibt es nicht, auch nicht in alten Räumen und nicht für
     Stände, die schon Flaggen eines späteren Akts tragen. Mit ?akt=n an der Adresse (nie auf github.io) gilt Akt n als freigegeben. */
  WELT.freigabe(z,typeof AKTE!=='undefined'?AKTE:[]);{const e=entwicklungsAkt();if(e>z.frei)z.frei=e}
  W={z,busy:false,sel:null,zuletzt:null,zurueck:null,buehne:null,fort:new Set(),pipSzene:false,gespraech:null,nbDa:!!z.flaggen.nb_da};passtReihe.clear();passtAb();
  setHTML(app(),`<div class="play welt" data-mode="task">${hud('')}<div class="world"><div id="stage"></div><div id="cast" aria-hidden="true"></div><div id="inv" role="group" aria-label="Leiste"></div><button class="pipbtn" id="pip" aria-label="Pip um einen Tipp bitten"><img src="img/fig/pip.webp" alt=""></button><button class="nbbtn" id="nbbtn" aria-label="Notizbuch öffnen"><img src="img/ui/notizbuch-icon.webp" alt=""></button><div id="zettelplatz"></div><div id="notizen" role="status" aria-live="polite" aria-atomic="true"></div><div id="leer" role="status" aria-live="polite" aria-atomic="true"></div><div id="p" aria-live="polite"></div></div></div>`);
  hudWire();tippstellenSchalter();sprecherBeobachten();fassungZeigen();tastStop();later(tastHinweis,600);$('#pip').onclick=pipFragt;$('#nbbtn').onclick=()=>{const t=W.nbSeite;W.nbSeite=null;notizbuch(t||undefined)};knoepfe();
  if(gueltigerSpieler(W.z.spieler)){zeigeRaum();betrete()}
  else waehleSpieler(()=>{zeigeRaum();if(!betrete())fokus()})}

/* Schalter „Tippstellen zeigen“ im Kopf (Auge, aria-pressed, Standard aus, gespeichert in P.tippstellen): blendet Ringe, Symbole und Beschriftungen ein,
   für Kinder, die Hilfe brauchen. Der Kopf kommt aus app.js (hud), der Knopf wird hier vor „Noch einmal vorlesen“ eingesetzt. */
const tippstellenZeigen=()=>P.tippstellen===true;
function tippstellenSchalter(){
  const rp=$('#rp');if(!rp||$('#tipps'))return;
  const b=document.createElement('button');
  b.className='hb';b.id='tipps';b.setAttribute('aria-label','Tippstellen zeigen');b.title='Tippstellen zeigen';b.textContent='👁';
  const stand=()=>{b.setAttribute('aria-pressed',String(tippstellenZeigen()));b.classList.toggle('an',tippstellenZeigen())};
  b.onclick=()=>{P.tippstellen=!tippstellenZeigen();save();stand();if(W&&$('#spl'))zeichneOrte()};
  stand();rp.before(b)}

/* ---------- Steuerung mit der Tastatur am Rechner (A21) ----------
   Pfeil links/rechts oder A/D: das Kind läuft den Weg des Raums entlang (gedrückt halten läuft weiter, loslassen hält an). Der nächste Ort in Reichweite
   (waagrecht, großzügig, auch Bilder über dem Weg; bei mehreren der nächste in Laufrichtung) leuchtet dezent. Eingabe, Leertaste, E, Pfeil hoch oder W
   benutzen ihn. M Stadtplan (draußen), N Notizbuch, T Tasche, H oder P Pip. Gespräche haben ihre eigenen Tasten (Ziffern, Eingabe).
   Nie, wenn ein Fenster offen ist (dort gelten seine Tasten), im Rätsel, im Gespräch, während des Laufens zu einem Ort, in Eingabefeldern, mit Strg, Alt oder
   Befehlstaste, und nie Eingabe oder Leertaste auf einem Bedienelement außerhalb der Szene (Tab-Bedienung und Vorlesegeräte bleiben unberührt). */
const TASTEN={links:['ArrowLeft','a','A'],rechts:['ArrowRight','d','D'],benutzen:['Enter',' ','e','E','ArrowUp','w','W']};
const tastLauf={links:false,rechts:false,richtung:1,id:0,nah:null};
/* Befund der Prüfung: Wer am Ende einer Sprechblase noch einmal Eingabe drückt, löste den Ort sofort wieder aus; schnelles Drücken ergab eine Schleife.
   Drückt das Kind eine Benutzen-Taste, während etwas läuft (Sprechblase, Gespräch, Pult), merkt sich die Ansicht Ort und Zeit. Derselbe Ort wird mit einer
   Benutzen-Taste erst wieder ausgelöst, wenn TAST_RUHE_MS lang keine gedrückt wurde (jeder abgewiesene Druck zählt neu) oder eine andere Taste kam
   (Tab, Pfeil links oder rechts: eine neue Absicht). Maus und Finger sind nicht betroffen. */
const TAST_RUHE_MS=700;
let tastRuhe={id:null,t:-1e9};
const tastGesperrt=id=>{if(id!==tastRuhe.id||performance.now()-tastRuhe.t>=TAST_RUHE_MS)return false;tastRuhe.t=performance.now();return true};
const tastFrei=e=>{
  if(!W||!$('.play.welt')||$('.ov2')||$('.world.raetsel')||e.ctrlKey||e.metaKey||e.altKey)return false;
  const t=e.target;if(t&&t.closest&&t.closest('input,textarea,select,[contenteditable=""],[contenteditable="true"]'))return false;
  return true};
/* Orte in Reichweite: waagrechter Abstand zum Kind höchstens REICH mal Maßstab; bevorzugt in Laufrichtung (rein, in Node testbar) */
const REICH=18;
function naechsterOrt(orte,x,richtung,reich){
  const da=orte.filter(o=>Math.abs(o.x-x)<=reich);if(!da.length)return null;
  const vor=da.filter(o=>(o.x-x)*richtung>=-2);
  return(vor.length?vor:da).slice().sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0].id}
function nahZeigen(){
  $$('#spl .nah').forEach(g=>g.classList.remove('nah'));
  if(!W||!$('#sc'))return null;
  const sichtbar=RAEUME[W.z.raum].orte.filter(o=>WELT.sichtbar(W.z,o)&&!verborgen(o)&&$(`#spl [data-id="${CSS.escape(o.id)}"]:not(.fort)`)).map(o=>o.figur?{...o,...lageVon(o)}:o);
  const id=naechsterOrt(sichtbar,W.z.pos[0],tastLauf.richtung,REICH*raumMass());
  tastLauf.nah=id;
  if(id){const g=$(`#spl [data-id="${CSS.escape(id)}"]`);if(g)g.classList.add('nah')}
  /* der Name steht über allem (auch über dem Kind, das oft davor steht) */
  const c=$('#nahcap');
  if(c){const o=id&&WELT.ort(RAEUME,W.z.raum,id);if(o){const y=o.figur?o.y-figurHoehe(o,raumMass())-2:o.y-tipp/2-2;c.setAttribute('x',String(Math.max(14,Math.min(146,o.x))));c.setAttribute('y',String(Math.max(5,y).toFixed(1)));c.textContent=beschriftung(o)}else c.textContent=''}
  return id}
function tastSchritt(){
  if(!W||!$('#held'))return;
  const z=W.z,weg=RAEUME[z.raum].weg,dir=(tastLauf.rechts?1:0)-(tastLauf.links?1:0);
  if(!dir||W.busy||$('.ov2')||$('.world.raetsel')){tastLauf.id=0;speichere();nahZeigen();return}
  tastLauf.richtung=dir;
  const n=naechster(weg,z.pos),L=laenge(weg);let s=0;for(let i=0;i<n.i;i++)s+=Math.hypot(weg[i+1][0]-weg[i][0],weg[i+1][1]-weg[i][1]);
  s+=n.t*Math.hypot(weg[n.i+1][0]-weg[n.i][0],weg[n.i+1][1]-weg[n.i][1]);
  const jetzt=performance.now(),dt=Math.min(.05,(jetzt-(tastLauf.t||jetzt))/1000);tastLauf.t=jetzt;
  /* die Laufbahn hat ihre eigene Richtung: „rechts“ heißt zunehmendes x; läuft sie nach links, geht es auf ihr rückwärts */
  const ab=weg[weg.length-1][0]>=weg[0][0]?1:-1;
  s=Math.max(0,Math.min(L,s+dir*ab*40*raumMass()*dt));
  const[x,y]=punktBei(weg,s);z.pos=[x,y];
  $('#held').setAttribute('transform',heldTransform(x,y));$('#heldk').setAttribute('transform',dir<0?'scale(-1 1)':'');pipStellen(x,y,dir<0);
  nahZeigen();
  tastLauf.id=requestAnimationFrame(tastSchritt)}
function tastLos(){if(!tastLauf.id){tastLauf.t=performance.now();tastLauf.id=requestAnimationFrame(tastSchritt)}}
function tastStop(){tastLauf.links=tastLauf.rechts=false}
if(typeof document!=='undefined'){
  document.addEventListener('keydown',e=>{ // in der Aufnahmephase: vor allen anderen Tastenhörern, solange busy noch den Stand vor diesem Druck zeigt
    if(!W||e.ctrlKey||e.metaKey||e.altKey)return;
    if(!TASTEN.benutzen.includes(e.key)){tastRuhe.id=null;return}
    if(W.busy)tastRuhe={id:W.zuletzt,t:performance.now()}},true);
  document.addEventListener('keydown',e=>{
    if(!tastFrei(e))return;
    const k=e.key,aufKnopf=e.target&&e.target.closest&&e.target.closest('button,a,[role="button"],[role="tab"]')&&!e.target.closest('#sc');
    if(TASTEN.links.includes(k)||TASTEN.rechts.includes(k)){
      if(W.busy)return;
      e.preventDefault();tastHinweisWeg();
      if(e.repeat)return; // gedrückt halten: der Lauf läuft schon
      if(TASTEN.links.includes(k))tastLauf.links=true;else tastLauf.rechts=true;
      return tastLos()}
    if(W.busy)return;
    if(TASTEN.benutzen.includes(k)){
      if(aufKnopf&&(k==='Enter'||k===' '))return; // ein Knopf mit Fokus bekommt seine Taste
      if(e.target&&e.target.closest&&e.target.closest('#sc [data-id]')&&(k==='Enter'||k===' '))return; // ein Ort mit Fokus: wie bisher (sc.onkeydown)
      /* steht das Kind genau auf einem Versteck, findet es das (B8: mit der Tastatur suchen, ohne dass Tab es verrät) */
      const vs=RAEUME[W.z.raum].orte.find(o=>verborgen(o)&&WELT.sichtbar(W.z,o)&&Math.abs(o.x-W.z.pos[0])<=VERSTECK_NAH*raumMass());
      const id=(vs&&vs.id)||tastLauf.nah||nahZeigen();if(!id)return;
      e.preventDefault();tastHinweisWeg();if(e.repeat||tastGesperrt(id))return;
      return tippe(id)}
    if(e.repeat)return;
    const kl=k.length===1?k.toLowerCase():'';
    if(kl==='m'){const pb=$('#inv .slot.plan');if(pb&&planAusgang()){e.preventDefault();stadtplan(pb)}return}
    if(kl==='z'){const zb=$('#zettelbtn');if(zb&&!W.busy){e.preventDefault();zb.click()}return}
    if(kl==='n'){const nb=$('#nbbtn');if(nb&&!nb.hidden){e.preventDefault();nb.click()}return}
    if(kl==='t'){if($('#tasche')){e.preventDefault();taschenFenster()}return}
    if(kl==='h'||kl==='p'){if(W.z.flaggen.pip_da){e.preventDefault();pipFragt()}return}});
  document.addEventListener('keyup',e=>{if(TASTEN.links.includes(e.key))tastLauf.links=false;if(TASTEN.rechts.includes(e.key))tastLauf.rechts=false});
  addEventListener('blur',tastStop)}
/* Einmaliger Hinweis am Rechner (feiner Zeiger mit Schwebezustand, also nicht auf Tablets und Telefonen); weg nach der ersten Taste oder nach einer Weile */
function tastHinweis(){
  if(P.tastenGezeigt||typeof matchMedia!=='function'||!matchMedia('(pointer:fine) and (hover:hover)').matches)return;
  const w=$('.world');if(!w||$('#tasthinweis'))return;
  const d=document.createElement('div');d.id='tasthinweis';d.className='tasthinweis';d.setAttribute('role','note');
  /* A und D laufen, W und E benutzen wie Eingabe (TASTEN); S hat keine Aufgabe, darum steht hier nicht „WASD“ */
  setHTML(d,'⌨️ Pfeiltasten oder <kbd>A</kbd> <kbd>D</kbd>: laufen · <kbd>Eingabe</kbd>, <kbd>E</kbd> oder <kbd>W</kbd>: benutzen · <kbd>M</kbd> Stadtplan (draußen) · <kbd>N</kbd> Notizbuch · <kbd>T</kbd> Tasche · <kbd>H</kbd> Pip');
  w.appendChild(d);P.tastenGezeigt=true;save();later(tastHinweisWeg,9000)}
function tastHinweisWeg(){const d=$('#tasthinweis');if(d)d.remove()}
/* Fassung im Kopf (A19, Wunsch des Auftraggebers): klein neben dem Titel, damit man sieht, welche Fassung läuft (versionText aus app.js) */
function fassungZeigen(){
  const t=typeof versionText==='function'?versionText():'',h=$('.play.welt .hud b');if(!t||!h||$('.play.welt .hud .fassung'))return;
  const f=document.createElement('small');f.className='fassung';f.textContent=t;f.setAttribute('aria-label','Fassung: '+t);h.insertAdjacentElement('afterend',f)}
/* ---------- Wer spricht (A18) ----------
   Eine Regel für die ganze Welt: keine große Sprecherfigur (#cast ist in der Welt ausgeblendet, welt.css), sondern im Feld immer das runde Bild mit dem Namen.
   Steht der Sprecher als Figur im Raum (nicht fort), leuchtet diese Figur (Klasse spricht); spricht Pip, leuchtet Pip neben dem Kind; die Erzählerin hat keine Figur.
   So ist niemand doppelt zu sehen und nichts verdeckt das Kind. Der Sprecher kommt aus der Sprechblase (ihr Bild img/fig/<name>.webp) oder aus den Antworten. */
function sprecherZeigen(w){
  feldSeite(w);
  $$('#spl .spricht').forEach(e=>e.classList.remove('spricht'));
  const pip=$('#heldpip');if(pip)pip.classList.remove('spricht');
  if(!w||!FIG[w])return;
  if(w==='P'){if(pip)pip.classList.add('spricht');return}
  const bild='img/fig/'+FIG[w][0]+'.webp';
  const f=$$('#spl .sp.fig:not(.fort)').find(g=>{const i=g.querySelector('image');return i&&i.getAttribute('href')===bild});
  if(f)f.classList.add('spricht')}
/* Auf großen Bildschirmen im Querformat steht das Gesprächsfeld auf der Seite, auf der weder das Kind noch die sprechende Figur steht (data-feld an .play,
   welt.css); auf dem Telefon gilt die feste Aufteilung (szeneAusrichten). */
function feldSeite(w){
  const play=$('.play.welt'),kind=$('#heldk image:not(#heldpip)'),welt=$('.world');if(!play||!kind||!welt)return;
  const mitte=e=>{const b=e.getBoundingClientRect();return b.left+b.width/2};
  const bild=w&&FIG[w]?'img/fig/'+FIG[w][0]+'.webp':null;
  const fig=bild?$$('#spl .sp.fig:not(.fort)').find(g=>{const i=g.querySelector('image');return i&&i.getAttribute('href')===bild}):null;
  const xs=[mitte(kind),...(fig?[mitte(fig.querySelector('.treffer')||fig)]:[])],x=xs.reduce((a,b)=>a+b,0)/xs.length,wb=welt.getBoundingClientRect();
  play.dataset.feld=x<wb.left+wb.width/2?'r':'l'}
const sprecherVonBlase=()=>{
  const av=$('#p .bub .av, #p .wer .av');if(!av)return null;
  const m=/img\/fig\/([^/.]+)\.webp/.exec(av.getAttribute('src')||'');
  return m?Object.keys(FIG).find(k=>FIG[k][0]===m[1])||null:null};
let sprecherBeobachter=null;
function sprecherBeobachten(){
  if(sprecherBeobachter)sprecherBeobachter.disconnect();
  const p=$('#p');if(!p||typeof MutationObserver==='undefined')return;
  sprecherBeobachter=new MutationObserver(()=>sprecherZeigen(sprecherVonBlase()));
  sprecherBeobachter.observe(p,{childList:true,subtree:true})}

/* Beim Betreten eines Raums, nach dem Laden und nach der Reise: Nennen die Daten einen Ort (eintritt, im Foyer die Anfangsszene), wird er sofort ausgelöst,
   wie ein Antippen, aber ohne dass die Figur hinläuft. Gibt true zurück, wenn ein Ort ausgelöst wurde (dann setzt dieser später den Fokus). */
function betrete(){
  const id=WELT.eintritt(W.z,RAEUME);
  if(!id)return false;
  W.eintrittVon=id;W.busy=false;tippe(id,false);return true}
/* Kette beim Betreten (K28a): nach einem ausgelösten Ort, der kein Gespräch ist, fragt die Ansicht WELT.eintritt noch einmal (nur ein anderer Ort) */
function eintrittWeiter(id){
  if(W.eintrittVon!==id)return false;W.eintrittVon=null;
  const n=WELT.eintritt(W.z,RAEUME);if(!n||n===id)return false;
  W.eintrittVon=n;W.busy=false;tippe(n,false);return true}

/* Pip-Knopf erst ab pip_da, Notizbuch-Knopf erst ab nb_da (beim ersten Erscheinen pulsiert er einmal), Pip neben der Figur ab pip_da
   oder ab dem Stolpern in der Anfangsszene (W.pipSzene). */
let erscheinZeit=0;
function knoepfe(){
  const f=W.z.flaggen,pip=$('#pip'),nb=$('#nbbtn'),bild=$('#heldpip');
  if(pip)pip.hidden=!(f.pip_da||W.pipKnopfDa);
  if(nb){
    nb.hidden=!f.nb_da;
    if(f.nb_da&&!W.nbDa){clearTimeout(erscheinZeit);nb.classList.add('neu');erscheinZeit=later(()=>nb.classList.remove('neu'),2600)}}
  W.nbDa=!!f.nb_da;
  if(bild)bild.setAttribute('visibility',f.pip_da||W.pipSzene?'visible':'hidden');
  szeneAusrichten();pipTippStellen()} // Pip und Notizbuch kommen oder gehen: hoch beginnt die Szene unter ihnen

/* Fokusfalle für ein Fenster (Spielerwahl, Karte). Tab und Shift+Tab laufen im Kreis durch die freien Schaltflächen, auch wenn der Fokus
   auf der gesperrten Seite oder auf body liegt (nach einem Klick auf eine nicht fokussierbare Stelle). Escape wird nie an die Seite weitergegeben;
   beiEscape entscheidet, ob das Fenster schließt. Gibt die Funktion zurück, die die Falle wieder entfernt. */
function tabFalle(ov,beiEscape){
  const h=e=>{
    const fenster=document.querySelectorAll('.ov2');
    if(fenster.length&&fenster[fenster.length-1]!==ov)return; // liegt ein anderes Fenster darüber (Notizbuch über der Karte), gehört die Taste ihm
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(beiEscape)beiEscape();return}
    if(e.key!=='Tab')return;
    e.preventDefault();
    const k=[...ov.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),[tabindex="0"]')],n=k.length,i=k.indexOf(document.activeElement); // auch Regler und Auswahlfelder (Dirigentenpult, Zuordnen)
    if(!n)return ov.focus();
    k[i<0?(e.shiftKey?n-1:0):(i+(e.shiftKey?-1:1)+n)%n].focus()};
  document.addEventListener('keydown',h,true);
  return()=>document.removeEventListener('keydown',h,true)}

/* Wahl am Anfang: zwei Figuren zur Auswahl, die Wahl bleibt im Spielstand.
   Die Seite dahinter ist gesperrt (inert, wie bei der Karte), Escape schließt nicht (die Wahl ist nötig),
   Tab läuft im Kreis zwischen den zwei Schaltflächen. Wird das Spiel verlassen, räumt ein Wächter das Fenster weg. */
function waehleSpieler(fertig){
  const g=gen,play=$('.play'),ov=document.createElement('div');
  ov.className='ov2 spielerwahl';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-labelledby','spq');ov.tabIndex=-1; // ein Klick ins Fenster legt den Fokus auf das Fenster selbst, nicht auf die gesperrte Seite
  setHTML(ov,`<div class="mbox"><div class="q" id="spq">Wer tanzt am Theater?</div><div class="sp2">${Object.entries(SPIELER).map(([id,s])=>`<button class="btn" data-sp="${id}"><img src="${s.portrait}" alt="">${esc(s.name)}</button>`).join('')}</div></div>`);
  let wache=0,ab=()=>{};
  const zu=()=>{clearInterval(wache);ab();ov.remove();if(play)play.inert=false};
  const knoepfe=[...ov.querySelectorAll('[data-sp]')];
  knoepfe.forEach(b=>b.onclick=()=>{zu();if(g!==gen)return;W.z.spieler=b.dataset.sp;speichere();fertig()});
  ab=tabFalle(ov); // Escape tut hier nichts: die Wahl ist nötig
  if(play)play.inert=true;
  document.body.appendChild(ov);
  wache=setInterval(()=>{if(g!==gen||!ov.isConnected)zu()},250);
  knoepfe[0].focus()}

function zeigeRaum(){
  const z=W.z,r=RAEUME[z.raum],bild=raumBildJetzt();
  const tz=$('#taktspiel');if(tz){if(tz.ende)tz.ende();tz.remove()} // ein Taktspiel gehört zum Gespräch im alten Raum (sein Wächter räumt sonst erst nach bis zu 400 ms ab)
  leerWeg();
  $('.hud b').textContent='🧭 '+r.titel;
  $('.world').style.setProperty('--raumbild',`url(${bild})`); // nur weichgezeichnet hinter der Szene (welt.css), nie als zweites scharfes Bild (Safari kennt backdrop-filter nicht überall)
  setHTML($('#stage'),`<svg id="sc" viewBox="0 0 160 100" role="group" aria-label="${esc(r.titel)}"><defs><radialGradient id="schattenverlauf"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset=".6" stop-color="#000" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs><image class="raumbild" href="${esc(bild)}" width="160" height="100" preserveAspectRatio="xMidYMid slice"/>${r.snow?flakes(r.snow):''}<g id="piptipp" class="sp pipfig" tabindex="0" role="button" aria-label="Pip um Hilfe bitten" display="none"><rect class="treffer"/></g><g id="flaechen" aria-hidden="true"></g><g id="spl"></g><g id="fx"></g><g id="held" transform="${heldTransform(z.pos[0],z.pos[1])}"><ellipse class="schatten" rx="4.6" ry="1"/><g id="heldk"><ellipse class="schatten" cx="-11" rx="3" ry=".7"/><image id="heldpip" href="img/fig/pip.webp" x="-14" y="-10" width="6.1" height="10"/><image href="${heldBild()}" x="-6" y="-20" width="12" height="20"/><circle id="handmuenze" class="muenze-svg" cx="4.6" cy="-8.4" r="2.9" visibility="hidden"/><use id="handbild" href="#handbilddef" x="1.8" y="-11.6" visibility="hidden" aria-hidden="true"/><text id="handding" x="4.6" y="-7" font-size="4.6" text-anchor="middle" visibility="hidden" aria-hidden="true"></text></g></g><text id="nahcap" class="nahcap" text-anchor="middle" aria-hidden="true"></text><defs><image id="handbilddef" width="5.6" height="5.6" preserveAspectRatio="xMidYMid meet"/></defs></svg>`);
  const sc=$('#sc');
  szeneAusrichten();
  /* Ein Tipp in die Fläche eines Orts löst ihn aus (die Figur läuft zur Stelle des Tipps auf ihrem Weg); andere Orte liegen darüber und gehen vor */
  sc.onclick=e=>{const g=e.target.closest('[data-id]'),f=e.target.closest('[data-fl]');if(g)tippe(g.dataset.id);else if(e.target.closest('#piptipp'))pipFragt();else if(f)tippe(f.dataset.fl,true,szenenPunkt(e));else leerKlick(e)};
  sc.onkeydown=e=>{if(W.busy||e.repeat)return; // läuft ein Gespräch, schaltet Enter oder Leertaste es weiter (document.onkeydown in dialog); eine gehaltene Taste löst nichts erneut aus
    const g=e.target.closest('[data-id]');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();if(!tastGesperrt(g.dataset.id))tippe(g.dataset.id)}
    else if(e.target.closest('#piptipp')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();pipFragt()}};
  zeichneOrte();zeichneLeiste();knoepfe();pipStellen(z.pos[0],z.pos[1],false)}

/* Menschen stehen als Figur im Raum (figur: Bild img/fig/<figur>.webp, Fußpunkt x,y, Höhe hoehe oder nach figurHoehe), mit weichem Bodenschatten.
   Getippt wird auf eine unsichtbare Fläche, die mindestens TIPP_MIN Einheiten breit und hoch ist (bei 568×320 sind das mindestens 44 px). */
const TIPP_MIN=18,TIPP_PX=44;
/* Tippfläche in Einheiten der Szene: mindestens TIPP_MIN, und so groß, dass sie bei der gezeichneten Größe (viewBox 160×100, meet) mindestens TIPP_PX Pixel misst.
   Auf dem Smartphone im Hochformat (320 px breit) sind 18 Einheiten nur 36 px. (rein, in Node testbar) */
function tippMass(breite,hoehe){
  const s=Math.min(breite/160,hoehe/100);
  return Number.isFinite(s)&&s>0?Math.max(TIPP_MIN,TIPP_PX/s):TIPP_MIN}
let tipp=TIPP_MIN; // aktuelles Maß, gesetzt in zeichneOrte
/* Beschriftung am Rand: zur Bildmitte verschoben statt abgeschnitten (Text etwa 2,3 Einheiten je Zeichen). Höchstens CAP_VERSATZ, damit die Mitte
   des ganzen Orts (Tippfläche und Beschriftung) in der Tippfläche bleibt: Wer auf die Mitte eines Orts tippt, trifft ihn. */
const CAP_VERSATZ=12; // seit A19 12 (vorher 7): Türbeschriftungen stehen in kurzen Zeilen und dürfen weiter zur Mitte rücken
const capAnker=(x,text)=>{const h=String(text).length*1.15,d=x-h<1?1-(x-h):x+h>159?159-(x+h):0;return['middle',Math.max(-CAP_VERSATZ,Math.min(CAP_VERSATZ,d))]};
/* Beschriftung eines Orts (A19): Türen und Ausgänge nennen, wohin sie führen (fuehrt, K22), zum Beispiel „Tür zum Probensaal“, „Weg zur Stadt“;
   sonst die Beschriftung der Daten (cap). Gilt für den Fokus, den Schalter „Tippstellen zeigen“ und das aria-label. (rein, in Node testbar) */
const WEIBLICH=/(e|Stadt|Straße|Halle|Bühne)$/;
function beschriftung(o){
  if(!o||typeof o.fuehrt!=='string'||!o.fuehrt.trim())return o&&o.cap||'';
  const f=o.fuehrt.trim(),art=o.darstellung==='karte'||o.darstellung==='platz'?'Weg':'Tür';
  return `${art} ${WEIBLICH.test(f.split(' ')[0])?'zur':'zum'} ${f}`}
/* Zeilen einer Beschriftung: Türen zweizeilig („Tür zum“ / Ziel), ein langes Ziel nach Wörtern umbrochen (höchstens etwa 13 Zeichen je Zeile) */
function capZeilen(o){
  const t=beschriftung(o);if(!o||!o.fuehrt||!o.fuehrt.trim())return[t];
  const w=t.split(' '),z=[w.slice(0,2).join(' ')];let akt='';
  for(const x of w.slice(2)){if(akt&&(akt+' '+x).length>13){z.push(akt);akt=x}else akt=akt?akt+' '+x:x}
  if(akt)z.push(akt);return z}
const capSvg=(o,y)=>{const z=capZeilen(o),[a,dx]=capAnker(o.x,z.reduce((m,l)=>l.length>m.length?l:m,''));
  return `<text class="cap" x="${dx.toFixed(1)}" y="${y}" text-anchor="${a}">${z.map((l,i)=>`<tspan x="${dx.toFixed(1)}"${i?' dy="4.2"':''}>${esc(l)}</tspan>`).join('')}</text>`};
/* Auftritte in Gesprächen: Erreicht das Gespräch dieses Orts den Knoten, blendet die Figur aus (fort) und Pip erscheint neben dem Kind (pip).
   Anfangsszene: Tschaikowski eilt davon, das Kind stolpert über Pip (die Flagge pip_da kommt erst mit der letzten Antwort). */
const AUFTRITT={'foyer.tsch_anfang':{knoten:'stolpern',fort:true,pip:true}};
function figurSvg(o,klasse,fort,bis){
  const h=figurHoehe(o,raumMass()),bw=Math.max(tipp,h*.45),bh=Math.max(tipp,h);
  /* bis (B14): unterhalb dieser Höhe verdeckt der Tresen die Figur; dann ohne Schatten und nur der Teil darüber */
  const deckt=Number.isFinite(bis)&&bis<o.y,cid='fl-'+String(o.id).replace(/[^\w-]/g,'');
  const clip=deckt?`<clipPath id="${cid}"><rect x="${(-h).toFixed(2)}" y="${(-h-2).toFixed(2)}" width="${(2*h).toFixed(2)}" height="${(h+2+bis-o.y).toFixed(2)}"/></clipPath>`:'';
  return `<g class="sp fig${klasse}${fort?' fort':''}" data-id="${esc(o.id)}" tabindex="${fort?-1:0}" role="button" aria-label="${esc(o.cap)}"${fort?' aria-hidden="true"':''} transform="translate(${o.x} ${o.y})">${clip}${deckt?'':`<ellipse class="schatten" rx="${(h*.2).toFixed(2)}" ry="${(h*.045).toFixed(2)}"/>`}<image href="img/fig/${esc(o.figur)}.webp" x="${-h/2}" y="${-h}" width="${h}" height="${h}" preserveAspectRatio="xMidYMax meet"${deckt?` clip-path="url(#${cid})"`:''}/><rect class="treffer" x="${(-bw/2).toFixed(2)}" y="${(-bh).toFixed(2)}" width="${bw.toFixed(2)}" height="${bh.toFixed(2)}"/>${capSvg(o,4.5)}</g>`}

/* Versteckter Nussknacker: kleine Figur (NUSS_HOEHE Einheiten) am Fußpunkt mit weichem Schatten, ohne Ring und Beschriftung (auch nicht mit „Tippstellen zeigen“),
   Tippfläche wie bei allen Orten. Nach dem Fund bleibt er sichtbar, ruhig, mit einem kleinen Häkchen. */
const NUSS_HOEHE=5;
function versteckSvg(o,gefunden){
  const h=NUSS_HOEHE;
 return `<g class="sp versteck${gefunden?' gefunden':''}" data-id="${esc(o.id)}" tabindex="${gefunden?0:-1}" role="button" aria-label="${esc(o.cap||'Versteckter Nussknacker')}" transform="translate(${o.x} ${o.y})"><ellipse class="schatten" rx="${h*.32}" ry="${h*.09}"/><image href="img/fig/nuss.webp" x="${-h/2}" y="${-h}" width="${h}" height="${h}" preserveAspectRatio="xMidYMax meet"/><circle class="treffer" cy="${-h/2}" r="${(tipp/2).toFixed(2)}"/>${gefunden?`<text class="nck" x="1.4" y="${-h+.6}" aria-hidden="true">✓</text>`:''}</g>`}

/* Bildschirmpunkt eines Klicks in Einheiten der Szene, oder null */
function szenenPunkt(e){
  const sc=$('#sc'),m=sc&&sc.getScreenCTM&&sc.getScreenCTM();
  if(!m||!Number.isFinite(e.clientX))return null;
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());
  return[p.x,p.y]}
/* Freigabe eines Akts (AKTE); zum Testen von Entwicklungsständen gilt mit ?akt=n an der Adresse Akt n als freigegeben, nie auf github.io */
function entwicklungsAkt(){
  try{if(typeof location==='undefined'||/(^|\.)github\.io$/i.test(location.hostname))return 0;const a=Number(new URLSearchParams(location.search).get('akt'));return Number.isInteger(a)&&a>0?a:0}catch(e){return 0}}
function aktFrei(n){const a=typeof AKTE!=='undefined'&&Array.isArray(AKTE)?AKTE.find(x=>x.akt===n):null;return!a||a.freigegeben!==false||entwicklungsAkt()>=n}
/* Plakat-Bausteine: Bildfolge, Einrollen, Notenfetzen mit Pip. Übernommen aus werkstatt/plakat/plakat.js (die Werkstattseite behält ihre eigene Fassung, weil sie
   ansicht.js nicht laden kann; tests/ansicht.test.js prüft, dass die rechnenden Funktionen beider gleich sind). Einziger Unterschied: Eine Bildfolge, deren Knoten
   aus dem Bild genommen wurde (neuer Raum, neu gezeichnet), hält selbst an. Pixelangaben der Daten beziehen sich auf das Raumbild (1280×714), siehe szeneAbbildung. */
const Plakat=(()=>{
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
  const tick=()=>{if(!k.isConnected){stopp();return}const i=bildfolgeBild(d,performance.now()-t0);if(i!==aktuell){aktuell=i;zeige(i)}};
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

return {szeneAbbildung,pxZuSzene,bildfolgeDaten,bildfolgeBild,einrollenFortschritt,einrollenLage,fetzenFrei,fetzenFall,pipAuftritt,bildfolgeKnoten,einrollenKnoten,plakatStrecke,EINROLLEN_MS,FETZEN_B,FETZEN_H};
})();
/* Bildfolgen (B11): am Raumbild (bilder[…].bildfolge, mit px) und an einem Ort (bildfolge; ohne px steht Pip mit dem Notenfetzen am Ort). Sie liegen unter den
   Tippflächen und fangen keinen Tipp. Bei „Bewegung reduzieren“ steht das erste Bild still (Plakat.bildfolgeKnoten). */
const PIP_FOLGE={h:42.3,w:23.8}; // Szene-Einheiten: Bild von Pip mit dem Fetzen (360×640 je Bild), seine Oberkante liegt 14 unter dem Ort
const ortFolgePx=(o,ab=Plakat.szeneAbbildung())=>[(o.x-PIP_FOLGE.w/2-ab.ox)/ab.s,(o.y-14-ab.oy)/ab.s,PIP_FOLGE.w/ab.s,PIP_FOLGE.h/ab.s];
const svgNS='http://www.w3.org/2000/svg';
function folgeEinsetzen(knoten,start,kennung,wo){
  knoten.classList.add(wo);knoten.setAttribute('data-folge',kennung);start()}
function raumFolgePruefen(){
  const sc=$('#sc');if(!sc)return;
  const bild=raumBildJetzt(),b=(RAEUME[W.z.raum].bilder||[]).find(x=>x.bild===bild&&x.bildfolge),d=b?b.bildfolge:null,alt=sc.querySelector('.bildfolge.amraum'),key=d?JSON.stringify(d):'';
  if(alt&&alt.getAttribute('data-folge')===key)return;
  if(alt)alt.remove(); // seine Schleife hält von selbst an
  if(!d)return;
  const f=Plakat.bildfolgeKnoten(d),img=sc.querySelector('image.raumbild:not(.weg)');if(!f||!img)return;
  img.after(f.knoten);folgeEinsetzen(f.knoten,f.start,key,'amraum')}
function ortFolgenZeichnen(){
  const spl=$('#spl');if(!spl)return;
  const z=W.z;
  for(const o of RAEUME[z.raum].orte.slice().reverse()){
    if(!o.bildfolge||!WELT.sichtbar(z,o)||verborgen(o)||(o.art==='raetsel'&&z.erledigt[WELT.key(z.raum,o.id)]))continue;
    const f=Plakat.bildfolgeKnoten({...o.bildfolge,px:o.bildfolge.px||ortFolgePx(o)});if(!f)continue;
    spl.prepend(f.knoten);folgeEinsetzen(f.knoten,f.start,o.id,'amort')}}
/* Einrollen (B11): Beim Antippen des losen Plakats läuft die Strecke über dem Raumbild: Das Plakat rollt sich von unten ein, der Notenfetzen fällt, Pip kommt hinter
   dem Brett hervor. Die Sätze des Orts werden dazu gesprochen; danach räumt die Ansicht die Strecke ab, und Pip steht als Bildfolge des Orts (folgt) an derselben Stelle.
   Rückgabe: eine Funktion, die wartet, bis die Strecke fertig ist, und dann weitermacht. */
const EINROLLEN_GESAMT_MS=1800+1300+1300;
function einrollenStart(o){
  const sc=$('#sc'),img=sc&&sc.querySelector('image.raumbild:not(.weg)'),r=RAEUME[W.z.raum],pip=o.folgt?WELT.ort(RAEUME,W.z.raum,o.folgt):null;
  let pd=null;
  if(pip&&pip.bildfolge){const p=pip.bildfolge.px||ortFolgePx(pip),ab=Plakat.szeneAbbildung();pd={...pip.bildfolge,px:[p[0],p[1]+200,p[2],p[3]]}} // Pip steigt 200 Pixel auf (pipAuftritt)
  const S=img?Plakat.plakatStrecke({einrollen:o.einrollen,pip:pd},{plakat:r.bild,leer:raumBildJetzt()}):null;
  if(!S)return null;
  img.after(S.knoten);S.knoten.classList.add('strecke');S.los();
  const t0=performance.now();
  return fertig=>{const rest=ruhig()?0:Math.max(0,EINROLLEN_GESAMT_MS-(performance.now()-t0));later(()=>{S.knoten.remove();fertig()},rest)}}
/* folgt: Der genannte Ort wird gleich danach ausgelöst (Pip nach dem Plakat, der Weg zurück nach Pips Frage) */
function folgt(r,weiter){
  const o=typeof r.folgt==='string'?WELT.ort(RAEUME,W.z.raum,r.folgt):null;
  if(o&&WELT.sichtbar(W.z,o)){W.busy=false;return tippe(r.folgt,false)}
  weiter()}
/* Raumbild je Zustand (K30): immer aus WELT.raumBild, nach jeder Handlung neu gefragt; ein Wechsel blendet weich über (bei reduzierter Bewegung hart) */
const raumBildJetzt=()=>typeof WELT.raumBild==='function'?WELT.raumBild(W.z,RAEUME):RAEUME[W.z.raum].bild;
function raumBildPruefen(){
  const sc=$('#sc'),alt=sc&&sc.querySelector('image.raumbild:not(.weg)'),neu=raumBildJetzt();
  if(!alt||alt.getAttribute('href')===neu)return;
  $('.world').style.setProperty('--raumbild',`url(${neu})`);
  if(ruhig()){alt.setAttribute('href',neu);return}
  const n=alt.cloneNode(false);n.setAttribute('href',neu);n.classList.add('kommt');alt.after(n);alt.classList.add('weg');
  requestAnimationFrame(()=>requestAnimationFrame(()=>n.classList.remove('kommt')));
  setTimeout(()=>alt.remove(),900)}
/* ---------- Loge (Akt 4): Bühnenfeld und Programmzettel ----------
   Zu jedem Stück des Programms gibt es ein Bild der Bühne (img/szenen/loge-buehne/<melodie>.webp), das über dem Raumbild liegt; Lage im Bild der Loge in Pixeln
   des Raumbilds (1280×714). Die Zuordnung Melodie → Datei ist eine Regel der Darstellung; fehlt die Datei, bleibt das Raumbild. Die acht Hör-Orte prog1 bis
   prog8 werden nicht als Tippstellen gezeichnet: Sie stehen auf dem Programmzettel (eigene Seite), und jedes „Anhören“ löst genau den Ort aus. */
const BUEHNE={raum:'loge',px:[770,290,445,285],ordner:'img/szenen/loge-buehne/'};
const buehnenDatei=melodie=>/^[a-z0-9_-]+$/i.test(String(melodie||''))?BUEHNE.ordner+melodie+'.webp':null;
const zettelOrt=o=>!!o&&o.art==='hoeren'&&/^prog\d+$/.test(String(o.id));
/* Zeilen des Zettels aus den Orten des Raums (gehört = in der Loge angehört, Merkzeichen prog_gehoert:<melodie>, nicht das frühere gehoert:): Nummer in Reihenfolge der Daten (die des Balletts), Titel ohne die Zahl der Beschriftung, gehört oder nicht */
function zettelZeilen(orte,sichtbar,flaggen){
  return orte.filter(zettelOrt).map((o,i)=>({id:o.id,nr:i+1,titel:String(o.cap||o.id).replace(/^\d+\.\s*/,''),melodie:o.melodie,gehoert:!!(flaggen||{})['prog_gehoert:'+o.melodie],da:sichtbar(o)})).filter(x=>x.da)}
/* Stücke je Blatt: klein und niedrig (Telefon quer) zwei, schmal (Telefon hoch) drei, sonst alle acht auf einer Seite */
const zettelProBlatt=(b,h,n=8)=>Math.max(1,h<430?2:b<560?3:n);
const zettelBlaetter=(n,pro)=>Math.max(1,Math.ceil(n/Math.max(1,pro)));
const zettelTeil=(zeilen,seite,pro)=>zeilen.slice(seite*pro,seite*pro+pro);
/* Wischen: nach links vor, nach rechts zurück; nur ein deutlich waagerechter Zug */
const zettelWisch=(dx,dy)=>Math.abs(dx)>=50&&Math.abs(dx)>Math.abs(dy)*1.5?(dx<0?1:-1):0;
const buehnenLage=()=>Plakat.pxZuSzene(BUEHNE.px);
function buehnePruefen(){
  const sc=$('#sc');if(!sc)return;
  if(W.z.raum===BUEHNE.raum)tafelBildLaden(); /* der Schriftzug der Schlusstafel liegt dann schon im Speicher */
  const m=W.z.raum===BUEHNE.raum?W.buehne:null,datei=m?buehnenDatei(m):null,alt=[...sc.querySelectorAll('image.buehnenfeld:not(.weg)')].pop();
  if(alt&&m&&alt.getAttribute('data-m')===m)return;
  if(!datei){sc.querySelectorAll('image.buehnenfeld').forEach(n=>n.remove());return}
  if(W.buehneLaedt===m)return; // wird schon geladen (zeichneOrte läuft oft)
  W.buehneLaedt=m;
  const bild=new Image();
  bild.onerror=()=>{if(W&&W.buehneLaedt===m)W.buehneLaedt=null;if(W&&W.buehne===m)sc.querySelectorAll('image.buehnenfeld').forEach(n=>n.remove())}; // fehlt die Datei, bleibt das Raumbild
  bild.onload=()=>{
    if(W.buehneLaedt===m)W.buehneLaedt=null;
    if(!sc.isConnected||W.buehne!==m||W.z.raum!==BUEHNE.raum||sc.querySelector(`image.buehnenfeld:not(.weg)[data-m="${m}"]`))return;
    const alte=[...sc.querySelectorAll('image.buehnenfeld')],L=buehnenLage(),n=document.createElementNS(svgNS,'image');
    for(const[k,v]of Object.entries({href:datei,x:L.x.toFixed(2),y:L.y.toFixed(2),width:L.w.toFixed(2),height:L.h.toFixed(2),preserveAspectRatio:'none','data-m':m,class:'buehnenfeld'+(ruhig()||!alte.length?'':' kommt')}))n.setAttribute(k,v);
    (alte[alte.length-1]||sc.querySelector('image.raumbild:not(.weg)')).after(n);
    if(ruhig()||!n.classList.contains('kommt'))alte.forEach(a=>a.remove());
    else{alte.forEach(a=>a.classList.add('weg'));requestAnimationFrame(()=>requestAnimationFrame(()=>n.classList.remove('kommt')));setTimeout(()=>sc.querySelectorAll('image.buehnenfeld.weg').forEach(a=>a.remove()),900)}};
  bild.src=datei}
/* Der zuletzt gewählte Titel steht klein am unteren Rand der Bühne (nur Zierde: der Knopf nennt ihn dem Vorlesen) */
function buehnenTitel(){
  const spl=$('#spl');if(!spl||W.z.raum!==BUEHNE.raum||!W.buehne)return;
  const o=RAEUME[W.z.raum].orte.find(x=>zettelOrt(x)&&x.melodie===W.buehne);if(!o)return;
  const L=buehnenLage(),t='♪ '+String(o.cap).replace(/^\d+\.\s*/,''),b=Math.max(14,t.length*1.5+3);
  spl.append(...fragment(`<g class="buehnentitel" aria-hidden="true" transform="translate(${(L.x+L.w/2).toFixed(2)} ${(L.y+L.h-2.4).toFixed(2)})"><rect x="${(-b/2).toFixed(1)}" y="-2.3" width="${b.toFixed(1)}" height="3.6" rx="1.2"/><text text-anchor="middle" y=".2" font-size="2.3">${esc(t)}</text></g>`,true))}
/* Knopf „Programmzettel“: nur in der Loge und erst, wenn die Stücke zu sehen sind */
function zettelKnopf(){
  const pl=$('#zettelplatz');if(!pl)return;
  const r=RAEUME[W.z.raum],da=r.orte.some(o=>zettelOrt(o)&&WELT.sichtbar(W.z,o));
  if(!da){if(pl.firstChild)setHTML(pl,'');return}
  const o=W.buehne&&r.orte.find(x=>zettelOrt(x)&&x.melodie===W.buehne),ti=o?String(o.cap).replace(/^\d+\.\s*/,''):'';
  const n=(o?ti:'')+'|'+(W.z.raum);
  if(pl.dataset.s===n&&pl.firstChild)return;pl.dataset.s=n;
  setHTML(pl,`<button class="zettelbtn" id="zettelbtn" aria-label="Programmzettel öffnen${ti?'. Zuletzt: '+esc(ti):''}"><span aria-hidden="true">📜</span><span class="zb" aria-hidden="true">Programmzettel</span></button>`);
  $('#zettelbtn').onclick=()=>{if(!W.busy)programmzettel()}}
function programmzettel(){
  const r=RAEUME[W.z.raum];let seite=0,wisch=null;
  const f=fenster('zettelseite','Programmzettel',()=>{removeEventListener('resize',neu);const b=$('#zettelbtn');if(b)b.focus()});
  const zeile=x=>`<li class="zzeile${x.gehoert?' gehoert':''}" data-prog="${esc(x.id)}"><span class="znr" aria-hidden="true">${x.nr}.</span><span class="ztitel">${esc(x.titel)}</span><span class="zfuell" aria-hidden="true"></span><span class="zzust">${x.gehoert?'✔ gehört':'noch nicht'}</span><button class="btn sm zhoer" data-hoer="${esc(x.id)}" aria-label="${esc(x.nr+'. '+x.titel+' anhören'+(x.gehoert?', schon gehört':', noch nicht gehört'))}">🎵 Anhören</button></li>`;
  function zeig(fokus){
    const zl=zettelZeilen(r.orte,o=>WELT.sichtbar(W.z,o),W.z.flaggen),pro=zettelProBlatt(innerWidth,innerHeight,zl.length),n=zettelBlaetter(zl.length,pro);
    seite=Math.min(Math.max(0,seite),n-1);
    const gehoert=zl.filter(x=>x.gehoert).length;
    setHTML(f.ov,`<div class="mbox zettelbox"><div class="zettel" id="zblatt"><div class="zrahmen">
<div class="zkopf"><div class="zorn" aria-hidden="true">❦ ✦ ❦</div><h2 class="q" id="zettelseite-titel">Programmzettel</h2><div class="zsub">Der Nussknacker · Ballett von Pjotr Tschaikowski</div><div class="zsub zklein">Mariinski-Theater, Sankt Petersburg · 1892</div></div>
<ol class="zliste" aria-label="Die acht Stücke des Balletts, in der Reihenfolge der Aufführung">${zettelTeil(zl,seite,pro).map(zeile).join('')}</ol>
<div class="zfuss"><span class="zgehoert">${gehoert} von ${zl.length} gehört</span>${n>1?`<span class="zblatt" role="status" aria-live="polite">Seite ${seite+1} von ${n}</span>`:''}</div>
<div class="znav">${n>1?`<button class="btn sm alt" id="zzurueck" aria-label="Eine Seite zurück"${seite===0?' disabled':''}>◀ Zurück</button><button class="btn sm alt" id="zvor" aria-label="Eine Seite weiter"${seite>=n-1?' disabled':''}>Weiter ▶</button>`:''}<button class="btn sm gold" id="zzu" aria-label="Programmzettel schließen">✕ Schließen</button></div>
</div></div></div>`);
    const blatt=n=>{seite+=n;zeig(n>0?'#zvor':'#zzurueck')};
    f.ov.querySelectorAll('[data-hoer]').forEach(b=>b.onclick=()=>hoer(b.dataset.hoer));
    f.ov.querySelector('#zzu').onclick=()=>f.zu();
    const zu=f.ov.querySelector('#zzurueck'),vor=f.ov.querySelector('#zvor');
    if(zu)zu.onclick=()=>blatt(-1);if(vor)vor.onclick=()=>blatt(1);
    const bl=f.ov.querySelector('#zblatt');
    bl.addEventListener('pointerdown',e=>{wisch=[e.clientX,e.clientY]});
    bl.addEventListener('pointerup',e=>{const w=wisch&&zettelWisch(e.clientX-wisch[0],e.clientY-wisch[1]);wisch=null;if(w&&seite+w>=0&&seite+w<n)blatt(w)});
    bl.onkeydown=e=>{if(e.key==='ArrowRight'&&seite<n-1){e.preventDefault();blatt(1)}else if(e.key==='ArrowLeft'&&seite>0){e.preventDefault();blatt(-1)}};
    let k=fokus&&f.ov.querySelector(fokus);if(k&&k.disabled)k=f.ov.querySelector(fokus==='#zvor'?'#zzurueck':'#zvor');
    (k&&!k.disabled?k:f.ov.querySelector('[data-hoer]')||f.ov.querySelector('#zzu')).focus()}
  /* Anhören: die Seite schließt, die Bühne wechselt ihr Feld, und der Ort löst aus wie beim Antippen (ohne dass das Kind erst auf die Bühne läuft) */
  function hoer(id){W.buehne=WELT.ort(RAEUME,W.z.raum,id).melodie;f.zu();W.zurueck='#zettelbtn';zettelKnopf();zeichneOrte();tippe(id,false)}
  const neu=()=>{if(f.offen())zeig()};
  addEventListener('resize',neu);
  zeig()}
/* Lage einer Figur je Zustand (B14): {x,y} oder {x,y,bis}; unterhalb von bis verdeckt der Tresen die Figur */
const lageVon=o=>{const L=typeof WELT.figurLage==='function'&&W?WELT.figurLage(W.z,o):null;return L&&Number.isFinite(L.x)&&Number.isFinite(L.y)?L:{x:o.x,y:o.y}};
/* versteckte Orte (B8): nie einblenden, nicht in der Tab-Folge, nie „nächster Ort“; mit der Tastatur findet man sie, wenn das Kind darauf steht */
const verborgen=o=>typeof WELT.versteckt==='function'?!!WELT.versteckt(o):o.art==='versteck';
const VERSTECK_NAH=4;
function zeichneOrte(){
  raumBildPruefen();raumFolgePruefen();buehnePruefen();zettelKnopf();
  const z=W.z,r=RAEUME[z.raum],zeigen=tippstellenZeigen(),sc=$('#sc');
  if(sc){sc.classList.toggle('zeigen',zeigen);const b=sc.getBoundingClientRect();tipp=tippMass(b.width,b.height)}
  const da=r.orte.filter(o=>WELT.sichtbar(z,o)&&!(o.art==='gegenstand'&&z.erledigt[WELT.key(z.raum,o.id)]));
  /* Flächen in einer eigenen Ebene unter allen Tippflächen (#flaechen vor #spl): Türen, Figuren und Gegenstände darin bleiben treffbar.
     Sie sind kein eigenes Fokusziel (aria-hidden); die Tastatur erreicht den Ort an seinem Anker wie jeden anderen. */
  const fl=$('#flaechen');
  if(fl)setHTML(fl,da.filter(o=>!verborgen(o)).flatMap(o=>flaechen(o).map(q=>`<rect class="flaeche" data-fl="${esc(o.id)}" x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}"/>`)).join(''));
  /* Figuren stehen vor den Dingen: sie kommen zuletzt (oben), damit ein Ort dahinter (Bank, Tür) sie nicht verdeckt */
  const reihe=[...da.filter(o=>!o.figur&&!zettelOrt(o)),...da.filter(o=>o.figur)]; // die Stücke der Loge stehen auf dem Programmzettel
  setHTML($('#spl'),reihe.map(o=>{
    const fertig=o.art==='raetsel'&&z.erledigt[WELT.key(z.raum,o.id)];
    if(o.figur){const L=lageVon(o);return figurSvg({...o,x:L.x,y:L.y},'',W.fort.has(WELT.key(z.raum,o.id)),L.bis)}
    if(o.art==='versteck'||verborgen(o))return versteckSvg(o,!!z.flaggen['nuss:'+z.raum]);
    const e=o.e||SYMBOL[o.art==='ausgang'?o.darstellung||'platz':o.art];
    /* Standard: nur eine unsichtbare Tippfläche, die Beschriftung erscheint im Tastaturfokus. Mit „Tippstellen zeigen“ wie früher Ring, Symbol und Häkchen. */
    const zeichen=zeigen?`<circle class="halo" r="9"/><text class="em" font-size="13" text-anchor="middle" dominant-baseline="central">${e}</text>${fertig?'<text class="ck" x="4" y="-5">✅</text>':''}`:'';
    return `<g class="sp${o.art==='gegenstand'?'':' obj'}${fertig?' done':''}" data-id="${esc(o.id)}" tabindex="0" role="button" aria-label="${esc(beschriftung(o))}" transform="translate(${o.x} ${o.y})"><circle class="treffer" r="${(tipp/2).toFixed(2)}"/>${zeichen}${capSvg(o,12)}</g>`}).join(''));
  /* Blätter auf dem Pult (A22, K24): was WELT.notenblaetter dort meldet, sichtbar gestapelt an seinem Pult-Ort, auch wenn dieser Ort gerade unsichtbar ist
     (je Blatt ein Pult-Ort an derselben Stelle, nur einer zugleich sichtbar) */
  const auf=WELT.notenblaetter(z,RAEUME,KOMBI,KATALOG,GEGENSTAENDE).filter(b=>b.wo&&b.wo.art==='pult'&&b.wo.raum===z.raum);
  if(auf.length)$('#spl').append(...fragment(auf.map((b,k)=>{const o=r.orte.find(x=>x.id===b.wo.ort);if(!o)return'';
    const oy=zeigen?-11:0; // mit „Tippstellen zeigen“ über dem Ring, damit er die Blätter nicht verdeckt
    return `<g class="aufpult" data-blatt="${esc(b.id)}" aria-hidden="true" transform="translate(${(o.x+k*1.6).toFixed(2)} ${(o.y+oy-k*1.1).toFixed(2)})"><rect x="-4.2" y="-5.6" width="8.4" height="6" rx=".4"/><path d="M-3.2 -4.2h6.4M-3.2 -3h6.4M-3.2 -1.8h6.4M-3.2 -.6h6.4"/></g>`}).join(''),true)); // im SVG-Namensraum
  const zl=W.zielLeuchten;if(zl&&zl.raum===z.raum&&zl.ort){const g=$(`#spl [data-id="${CSS.escape(zl.ort)}"]`);if(g)g.classList.add('zielort')}
  ortFolgenZeichnen();buehnenTitel();figurenBlick();if(tastLauf.nah)nahZeigen();
  sprecherZeigen(sprecherVonBlase())} // neu gezeichnet: wer gerade spricht, leuchtet weiter
/* Ausrichtung der Szene (A18): auf dem Telefon quer links (rechts bleibt der Streifen für das Gesprächsfeld), hoch oben (das Feld liegt darunter), sonst mittig.
   Dazu zwei Maße für welt.css: --frei (Breite rechts neben der Szene) und --szeneh (Höhe der Szene). Die Tippflächen folgen von selbst (getScreenCTM). */
const SZENE_QUER='(orientation:landscape) and (max-height:430px)',SZENE_HOCH='(orientation:portrait)';
const szeneAusrichtung=()=>typeof matchMedia!=='function'?'xMidYMid meet':matchMedia(SZENE_QUER).matches?'xMinYMid meet':matchMedia(SZENE_HOCH).matches?'xMidYMin meet':'xMidYMid meet';
function szeneAusrichten(){
  const sc=$('#sc'),w=$('.world'),st=$('#stage');if(!sc||!w||!st)return;
  const par=szeneAusrichtung();
  sc.setAttribute('preserveAspectRatio',par);
  /* hoch: die Szene beginnt unter Leiste, Pip und Notizbuch (sonst lägen Orte oben im Bild unter diesen Knöpfen) */
  const b=w.getBoundingClientRect();let oben=0;
  if(par.startsWith('xMidYMin'))for(const e of $$('#inv, #pip, #nbbtn')){const r=e.getBoundingClientRect();if(r.height&&getComputedStyle(e).display!=='none')oben=Math.max(oben,r.bottom-b.top+6)}
  st.style.top=oben?Math.min(oben,b.height-b.width/1.6).toFixed(0)+'px':'';
  const sb=sc.getBoundingClientRect(),s=Math.min(sb.width/160,sb.height/100);
  w.style.setProperty('--frei',Math.max(0,b.width-160*s).toFixed(0)+'px');
  w.style.setProperty('--szeneh',(sb.top-b.top+100*s).toFixed(0)+'px');
  pipTippStellen()}
/* Ändert sich die Größe (Drehen, Adressleiste), passen die Tippflächen ihr Maß an; der Fokus bleibt auf seinem Ort */
let groesseZeit=0;
if(typeof window!=='undefined')addEventListener('resize',()=>{clearTimeout(groesseZeit);groesseZeit=setTimeout(()=>{
  const sc=$('#sc');if(!W||!sc||!$('#spl'))return;
  szeneAusrichten();
  const r=sc.getBoundingClientRect();if(Math.abs(tippMass(r.width,r.height)-tipp)<.01)return;
  const a=document.activeElement,id=a&&a.closest&&a.closest('#spl [data-id]')?a.closest('[data-id]').dataset.id:null;
  zeichneOrte();
  if(id){const g=$(`#spl [data-id="${id}"]`);if(g)g.focus()}},120)});

/* Der Stadtplan in der Leiste ist ein Knopf „Stadtplan öffnen“ (A16): nicht wählbar und nicht kombinierbar (er steht in keiner KOMBI). */
const PLAN='karte';
const istPlan=g=>g===PLAN&&!KOMBI.some(k=>k.a===g||k.b===g);
/* ---------- Gegenstandsbilder (Anzeige) ----------
   Das gezeichnete Bild eines Gegenstands (Instrument aus dem Katalog oder eigenes Feld bild, gegenstandBild) mit Alternativtext; ohne Bild sein Zeichen auf
   einer Münze (Papierschild), damit es neben den gezeichneten Bildern nicht fremd wirkt. klasse: Größe und Ort (hz Hand, dz Tasche, gz Ansicht). */
function dingZeichen(id,klasse,mitAlt){
  const g=GEGENSTAENDE[id]||{},b=gegenstandBild(GEGENSTAENDE,KATALOG,id);
  return b?`<img class="gbild ${klasse}" src="${esc(b.src)}" alt="${mitAlt?esc(b.alt):''}"${mitAlt?'':' aria-hidden="true"'}>`:`<span class="muenze ${klasse}" aria-hidden="true">${g.e||'❔'}</span>`}

/* ---------- Leiste ---------- */
/* Leiste (A20, K23): der Stadtplan als eigener Knopf, die Tasche (Symbol und Zahl, wackelt kurz, wenn etwas hineinkommt) und die Hand (leer oder der
   Gegenstand darin). Tipp auf die Tasche öffnet ihr Fenster, Tipp auf die volle Hand steckt den Gegenstand zurück, auf die leere öffnet die Tasche. */
function zeichneLeiste(){
  const a=document.activeElement,hatte=a&&a.closest&&a.closest('#inv')?(a.id||a.dataset.g):null; // der Fokus soll beim Neuzeichnen in der Leiste bleiben
  const t=WELT.taschenInhalt(W.z,GEGENSTAENDE,KOMBI,KATALOG),hand=W.z.hand,hg=hand&&GEGENSTAENDE[hand]||null;
  const neu=W.taschenZahl!=null&&t.anzahl>W.taschenZahl;W.taschenZahl=t.anzahl;
  const zeig=t.anzahl>0||!!hand||!!W.z.flaggen.pip_da;
  const plan=W.z.tasche.includes(PLAN)&&GEGENSTAENDE[PLAN]?`<button class="slot plan" data-g="${esc(PLAN)}" aria-label="Stadtplan öffnen">${dingZeichen(PLAN,"pz")}<span class="plancap" aria-hidden="true">Stadtplan</span></button>`:'';
  setHTML($('#inv'),plan+(zeig?`<button class="slot tasche${neu?' neu':''}" id="tasche" aria-label="Tasche, ${t.anzahl} ${t.anzahl===1?'Gegenstand':'Gegenstände'}"><img src="img/ui/tasche-icon.webp" alt=""><span class="zahl" aria-hidden="true">${t.anzahl}</span></button><button class="slot hand${hand?' voll':''}" id="hand" aria-label="${hand?'In der Hand: '+esc(hg?hg.name:hand):'Hand: leer'}">${hand?dingZeichen(hand,'hz'):'<span aria-hidden="true">✋</span>'}</button>`:''));
  const pb=$('#inv .slot.plan');if(pb)pb.onclick=()=>stadtplan(pb);
  const tb=$('#tasche');if(tb)tb.onclick=()=>taschenFenster();
  const hb=$('#hand');if(hb)hb.onclick=()=>handTipp();
  if(neu)later(()=>{const x=$('#tasche');if(x)x.classList.remove('neu')},1200);
  if(hatte){const b=$('#'+CSS.escape(hatte))||$$('#inv .slot').find(x=>x.dataset.g===hatte);if(b)b.focus()}
  handZeigen();
  szeneAusrichten()}
/* Die Spielfigur trägt den Gegenstand der Hand sichtbar (kleines Zeichen an der Hand, wächst mit dem Maßstab, weil es im Kind steckt) */
function handZeigen(){
  const t=$('#handding');if(!t)return;
  const g=W.z.hand,e=g&&GEGENSTAENDE[g]?GEGENSTAENDE[g].e:'',b=g?gegenstandBild(GEGENSTAENDE,KATALOG,g):null,bi=$('#handbild'),bd=$('#handbilddef'),mu=$('#handmuenze');
  t.textContent=e||'';
  if(bi){if(b&&bd)bd.setAttribute('href',b.src);bi.setAttribute('visibility',b?'visible':'hidden')}
  if(mu)mu.setAttribute('visibility',e&&!b?'visible':'hidden');
  t.setAttribute('visibility',e&&!b?'visible':'hidden')}
function taschWackeln(){const b=$('#tasche');if(!b)return;b.classList.remove('neu');void b.offsetWidth;b.classList.add('neu');later(()=>b.classList.remove('neu'),1200)}
function handTipp(){
  if(!W||W.busy||$('.ov2')||$('.world.raetsel'))return;
  if(W.z.hand){WELT.zurueck(W.z);speichere();zeichneLeiste();const b=$('#hand');if(b)b.focus();return}
  taschenFenster()}
/* ---------- Tasche ----------
   Fenster der Tasche: die offene Tasche von oben (img/ui/tasche-innen.jpg), die Gegenstände liegen auf der grünen Fläche. Das Raster passt sich der Zahl an
   (taschenRaster, gemessen an der Fläche); bei sehr vielen Gegenständen rollt die Fläche. Ein Tipp öffnet die Ansicht des Gegenstands mit seinen Aktionen (taschenInhalt). */
function taschenFenster(){
  if(!W||W.busy||$('.ov2'))return;
  const t=WELT.taschenInhalt(W.z,GEGENSTAENDE,KOMBI,KATALOG);
  const f=fenster('tasche','Tasche',()=>{removeEventListener('resize',passe);if(!W.naechsteAnsicht){const b=$('#tasche');if(b)b.focus()}});
  const ding=x=>`<button class="ding${x.inHand?' inhand':''}" role="listitem" data-g="${esc(x.id)}" aria-label="${esc(x.name)}${x.inHand?' (in der Hand)':''}">${dingZeichen(x.id,'dz',true)}<span class="dname">${esc(x.name)}</span>${x.inHand?'<span class="dhand" aria-hidden="true">✋</span>':''}</button>`;
  setHTML(f.ov,`<div class="mbox tbox"><div class="kopf"><div class="q" id="tasche-titel"><img class="tkopf" src="img/ui/tasche.webp" alt=""> Tasche</div><button class="btn sm alt stempel" data-a="zu">✕ Schließen</button></div><div class="taschenbild"><div class="taschen">${t.gegenstaende.length?`<div class="traster" role="list" aria-label="Gegenstände in der Tasche">${t.gegenstaende.map(ding).join('')}</div>`:'<p class="leertasche">Die Tasche ist leer.</p>'}</div></div></div>`);
  /* Raster nach Maß: Spalten und Zellgröße aus der Fläche (CSS-Variablen), neu beim Drehen */
  function passe(){
    if(!f.ov.isConnected)return removeEventListener('resize',passe);
    const fl=f.ov.querySelector('.taschen'),r=f.ov.querySelector('.traster');if(!fl||!r)return;
    const R=taschenRaster(t.gegenstaende.length,fl.clientWidth-8,fl.clientHeight-8,{min:92,max:220});
    r.style.setProperty('--sp',R.spalten);r.style.setProperty('--zelle',R.zelle+'px')}
  addEventListener('resize',passe);passe();
  f.ov.querySelector('[data-a="zu"]').onclick=()=>f.zu();
  f.ov.querySelectorAll('.ding').forEach(b=>b.onclick=()=>{W.naechsteAnsicht=true;f.zu();W.naechsteAnsicht=false;ansehen(b.dataset.g)});
  (f.ov.querySelector('.ding')||f.ov.querySelector('[data-a="zu"]')).focus()}

/* Stadtplan öffnen: Draußen (der Raum hat einen Ausgang zur Stadt) genau wie ein Tipp auf diesen Ausgang, ohne Hinlaufen: die Karte öffnet sich,
   oder die Sperre des Ausgangs mit seinem Sperrgrund. Drinnen öffnet sich die Karte nicht, es kommt eine kurze Antwort wie beim Leerklick.
   Während Gespräch, Szene, Rätsel, Gang (busy) oder bei offenem Fenster tut der Knopf nichts. Eine Auswahl in der Leiste wird aufgehoben.
   Danach kehrt der Fokus auf den Knopf zurück. */
const planAusgang=()=>WELT.karteHier(RAEUME,W.z);
function stadtplan(b){
  if(!W||W.busy||$('.ov2')||$('.world.raetsel'))return;
  W.zurueck='#inv [data-g="'+PLAN+'"]';
  const o=planAusgang();
  if(o)return tippe(o.id,false);
  const r=WELT.karteDrinnen(W.z,KARTE_DRINNEN);
  speichere();
  W.zurueck=null; // der Fokus bleibt ohnehin auf dem Knopf
  const k=(b&&b.isConnected?b:$('#inv [data-g="'+PLAN+'"]')).getBoundingClientRect();
  blase(r.lines,k.left+k.width/2,k.bottom)}
/* ---------- Gegenstand ansehen (A17b) ----------
   Fenster über dem Spiel (wie Notizbuch und Karte: gesperrte Seite, Fokusfalle, Escape, Wächter): großes Zeichen oder das Notenbild des Stücks mit Schlüssel,
   Taktangabe, Taktstrichen, Schlussstrich und Risskanten aus WELT.gegenstand, darunter die Sätze. Knöpfe: „Summen“ (wenn WELT.gegenstand es meldet),
   „Zusammensetzen“ (Stück eines Blatts, von dem mehr als ein Stück in der Leiste liegt), „In die Hand nehmen“ (der Gegenstand öffnet irgendwo etwas), „Schließen“.
   Schließen auch mit Tipp neben den Kasten; danach liegt der Fokus wieder auf dem Gegenstand in der Leiste. */
const blattMit=g=>KOMBI.find(k=>Array.isArray(k.stuecke)&&k.stuecke.some(x=>x.gegenstand===g))||null;
const brauchbar=g=>Object.values(RAEUME).some(r=>r.orte.some(o=>o.mit===g))||KOMBI.some(k=>!Array.isArray(k.stuecke)&&(k.a===g||k.b===g));
const notenbildVon=n=>{try{return notenbild(n.noten,n.takt,null,{schluessel:n.schluessel,taktangabe:n.taktangabe,taktstriche:true,schluss:n.schluss,riss:n.riss})}catch(e){console.error(e);return '<p class="note">Das Notenbild fehlt gerade.</p>'}};
function fenster(klasse,label,beiZu,opt){
  const g=gen,play=$('.play'),ov=document.createElement('div'),o=opt||{}; // o.esc: eigene Wirkung für Escape; o.randZu===false: ein Tipp neben den Kasten schließt nicht
  ov.className='ov2 '+klasse;ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-labelledby',klasse+'-titel');ov.tabIndex=-1;
  let wache=0,ab=()=>{},offen=true;
  const zu=()=>{if(!offen)return;offen=false;clearInterval(wache);ab();ov.remove();if(play)play.inert=false;if(g===gen&&beiZu)beiZu()};
  ab=tabFalle(ov,o.esc||zu);
  if(o.randZu!==false)ov.addEventListener('click',e=>{if(e.target===ov)zu()}); // Tipp neben den Kasten
  if(play)play.inert=true;
  document.body.appendChild(ov);
  wache=setInterval(()=>{if(g!==gen||!ov.isConnected)zu()},250);
  return{ov,zu,offen:()=>offen}}
/* Bild in der Ansicht „Gegenstand ansehen“: das gezeichnete Bild (mit Alternativtext) oder das Zeichen auf einer großen Münze */
function ansichtBild(g,a){
  const b=gegenstandBild(GEGENSTAENDE,KATALOG,g);
  return b?`<img class="gbild gz" src="${esc(b.src)}" alt="${esc(a.name)}">`:`<div class="anzeichen muenze gz" aria-hidden="true">${a.e}</div>`}
function ansehen(g){
  const a=WELT.gegenstand(W.z,GEGENSTAENDE,KOMBI,KATALOG,g);if(!a)return;
  const t=WELT.taschenInhalt(W.z,GEGENSTAENDE,KOMBI,KATALOG),eintrag=t.gegenstaende.find(x=>x.id===g),akt=eintrag?eintrag.aktionen:[];
  const hat=art=>akt.find(x=>x.art===art);
  const zurueckAuf=()=>{const b=$('#tasche');if(b)b.focus()};
  const f=fenster('ansicht','Gegenstand',()=>{stopVoice();zurueckAuf()});
  const zs=hat('zusammensetzen'),su=hat('summen');
  const knoepfe=[zs?'<button class="btn gold haupt" data-a="legen">🧩 Zusammensetzen</button>':'',su?'<button class="btn sm gold" data-a="summen">🎶 Ich summe es</button>':'',
    hat('hand')?'<button class="btn sm alt" data-a="nehmen">✋ In die Hand nehmen</button>':'',hat('zurueck')?'<button class="btn sm alt" data-a="weglegen">↩ Zurück in die Tasche</button>':'','<button class="btn sm alt" data-a="zu">✕ Schließen</button>'].join('');
  setHTML(f.ov,`<div class="mbox"><div class="q" id="ansicht-titel">${esc(a.name)}</div><div class="anbild">${a.noten?notenbildVon(a.noten):a.schau&&a.schau.bild?`<img class="schaubild" src="${esc(a.schau.bild)}" alt="${esc(a.name)}: ${esc(a.schau.alt||'das Bild des Gegenstands')}">`:ansichtBild(g,a)}</div>${a.noten&&(a.noten.riss.links||a.noten.riss.rechts)?'<p class="note anhinweis">Die gezackte Kante ist die Risskante.</p>':''}<div class="ansaetze">${(a.lines||[]).map(l=>{const[w,x]=split(l);return bubble(w,x)}).join('')}</div><div class="row2 anknoepfe">${knoepfe}</div></div>`);
  f.ov.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{
    const was=b.dataset.a;
    if(was==='summen'){melodieKlang(su.melodie,'summen',b);return mitlesen(f.ov.querySelector('.anbild svg.noten'),klangQuellen(KATALOG.melodien[su.melodie],'summen')[0])}
    if(was==='zu')return f.zu();
    if(was==='nehmen'){WELT.nimm(W.z,g,GEGENSTAENDE);speichere();f.zu();zeichneLeiste();const h=$('#hand');if(h)h.focus();return}
    if(was==='weglegen'){WELT.zurueck(W.z);speichere();f.zu();zeichneLeiste();return}
    if(was==='legen'){f.zu();return zs.vollstaendig?legen(zs.blatt,g):sprich(['P|Da fehlt noch ein Stück. Such weiter!'])}});
  /* die Sätze vorlesen (mit Ton), nacheinander */
  const L=(a.lines||[]).map(split);let i=0;const lies=()=>{if(!f.offen()||i>=L.length)return;speak(L[i++][1],lies)};lies();
  (f.ov.querySelector('[data-a]')||f.ov).focus()}

/* ---------- Instrumente spielen (A23, K26/K27) ----------
   Einzeltöne und Schläge je Instrument liegen unter audio/spiel/ (index.json: je Ton Datei, midi, vorlauf_ms). Sie klingen über Web Audio (mehrere zugleich,
   kleine Verzögerung); fehlt eine Datei oder Web Audio, bleibt es still und nichts bricht. Ton aus: kein Klang, ein Hinweis.
   Melodie spielen (Flöte, Klavier): geführt (die nächste Note leuchtet, ein Tipp oder die Leertaste spielt sie, das Kind bestimmt den Rhythmus) oder frei
   (die Töne der Melodie als Tasten von tief nach hoch, die nächste richtige leuchtet). Danach „Anhören“: das Gespielte noch einmal in derselben Zeit.
   Mittippen (Triangel, Tamburin): die Summen-Fassung läuft, im Takt tippen; die Zählzeiten leuchten, wenn der Tipp sitzt (ohne Scheitern). */
const NOTE_PC={c:0,d:2,e:4,f:5,g:7,a:9,b:11,h:11};
/* MIDI-Nummer einer Note wie 'f#5', 'bb4', 'c5' (rein, in Node testbar) */
function noteMidi(n){const m=/^([a-h])(#|b|is|es)?(-?\d)$/i.exec(String(n||''));if(!m)return null;const a=m[2]==='#'||m[2]==='is'?1:m[2]==='b'||m[2]==='es'?-1:0;return 12*(+m[3]+1)+NOTE_PC[m[1].toLowerCase()]+a}
/* Ton eines Instruments für eine Katalognote: Note plus 12·lage Halbtöne, im Index nach midi gesucht (rein) */
/* Töne eines Instruments im Index: unter seiner id oder in einer Spielart (kontrabass-gezupft, kontrabass-gestrichen); art wird bevorzugt (rein) */
function spielInstrument(I,id,art){const A=I&&I.instrumente;if(!A||!id)return null;if(A[id])return A[id];if(art&&A[id+'-'+art])return A[id+'-'+art];const k=Object.keys(A).find(x=>x.startsWith(id+'-'));return k?A[k]:null}
function tonFuer(ins,note,lage=0){const t=noteMidi(note);if(t==null||!ins||!ins.toene)return null;const ziel=t+12*(lage||0);return Object.values(ins.toene).find(x=>x.midi===ziel)||null}
/* Zielschläge zum Mittippen aus den Takten der Zeiten (rein): Marsch und 2/2 auf eins und zwei (halbe Takte), Walzer (3/4) auf eins */
function zielSchlaege(takte,takt,dauer){
  const z=+(String(takt||'4/4').split('/')[0])||4,teile=z===3?1:2,aus=[];
  (takte||[]).forEach(([,t],i)=>{const ende=i+1<takte.length?takte[i+1][1]:(dauer||t+2),l=(ende-t)/teile;for(let k=0;k<teile;k++)aus.push(+(t+k*l).toFixed(3))});
  return aus}
/* Wie gut sitzt ein Tipp zur Zeit t? genau (≤ 0,12 s), fast (≤ 0,25 s), sonst nichts (rein) */
function taktBewertung(t,ziele){if(!ziele||!ziele.length)return{art:'nichts',i:-1};let i=0;for(let k=1;k<ziele.length;k++)if(Math.abs(ziele[k]-t)<Math.abs(ziele[i]-t))i=k;const d=Math.abs(ziele[i]-t);return{art:d<=.12?'genau':d<=.25?'fast':'nichts',i}}
/* Mittippen mit Zielkreis (B18). Plan der ersten Takte aus den Zeiten einer Klangdatei (rein): Zählzeiten mit Gewicht (stark = die Eins, mittel, leicht),
   z Zählzeiten je Takt, p Sekunden je Zählzeit, tEnde = Ende des letzten Takts. Ohne Zählzeiten in den Daten null (dann wird Mittippen nicht angeboten). */
function taktPlan(e,takt,maxTakte){
  if(!e||!Array.isArray(e.zaehlzeiten)||e.zaehlzeiten.length<2)return null;
  const zz=e.zaehlzeiten,z0=zz[0][0],z=Math.max(...zz.filter(x=>x[0]===z0).map(x=>x[1])),n=maxTakte||(z===2?8:4),bet=e.betont||{1:'stark'};
  const beats=zz.filter(x=>x[0]<z0+n&&Number.isFinite(x[2])).map(([tk,k,t])=>({takt:tk,zz:k,t,gewicht:bet[k]==='stark'||bet[k]==='mittel'?bet[k]:'leicht'}));
  if(beats.length<2||z<2)return null;
  const p=(beats[beats.length-1].t-beats[0].t)/(beats.length-1);
  return{z,p,beats,t0:beats[0].t,tEnde:beats[beats.length-1].t+p,takt:takt||e.takt||null}}
/* Welche Zählzeit trifft ein Tipp zur Zeit t? Die nächste noch nicht getroffene (im Modus „eins“ nur die Eins): genau (≤ 0,12 s), fast (≤ 0,25 s), sonst nichts (rein) */
function tippZiel(t,beats,benutzt,modus){
  let b=-1,d=Infinity;
  (beats||[]).forEach((x,i)=>{if((benutzt&&benutzt.has(i))||(modus==='eins'&&x.gewicht!=='stark'))return;const a=Math.abs(x.t-t);if(a<d){d=a;b=i}});
  return{art:b<0||d>.25?'nichts':d<=.12?'genau':'fast',i:b<0||d>.25?-1:b,d}}
/* Zusammenfassung einer Runde, freundlich und ohne Note (rein) */
function taktFazit(genau,fast,ziele){
  const g=genau+fast;
  if(!ziele)return 'Tipp beim nächsten Mal mit!';
  if(g>=ziele)return `Wunderbar! Alle ${ziele} getroffen, ${genau} davon ganz genau.`;
  if(g*2>=ziele)return `Schön! ${g} von ${ziele} getroffen, ${genau} davon ganz genau.`;
  return `${g} von ${ziele} getroffen. Beim nächsten Mal wird es noch besser!`}
let SPIEL=null,spielLaden=null,audioKtx=null;const spielPuffer={};
function spielIndex(){if(spielLaden)return spielLaden;spielLaden=typeof fetch!=='function'?Promise.resolve(null):fetch('audio/spiel/index.json').then(x=>x.ok?x.json():null).then(j=>{SPIEL=j&&j.instrumente?j:null;return SPIEL}).catch(()=>null);return spielLaden}
function ktx(){try{if(!audioKtx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;audioKtx=new A()}if(audioKtx.state==='suspended')audioKtx.resume();return audioKtx}catch(e){return null}}
function tonPuffer(datei){
  if(spielPuffer[datei])return spielPuffer[datei];
  const c=ktx();if(!c)return Promise.resolve(null);
  return spielPuffer[datei]=fetch('audio/spiel/'+datei).then(x=>x.ok?x.arrayBuffer():null).then(b=>b?new Promise(res=>c.decodeAudioData(b,res,()=>res(null))):null).catch(()=>null)}
/* einen Ton spielen; gibt die Datei zurück (für Tests sichtbar in window.__toene) */
function tonSpielen(ton){
  if(!ton)return null;
  (window.__toene=window.__toene||[]).push(ton.datei);
  if(P.mute)return ton.datei;
  tonPuffer(ton.datei).then(buf=>{const c=ktx();if(!buf||!c)return;const q=c.createBufferSource();q.buffer=buf;q.connect(c.destination);q.start(0,Math.max(0,(ton.vorlauf_ms||0)/1000));
    TOENE_AN.add(q);q.onended=()=>TOENE_AN.delete(q)});
  return ton.datei}
/* die gerade klingenden Einzeltöne (für Stopp) */
const TOENE_AN=new Set();
function toeneStill(){TOENE_AN.forEach(q=>{try{q.stop()}catch(e){}});TOENE_AN.clear()}
/* ---------- Mittippen mit Zielkreis (B18) ----------
   Ein fester Kreis ist die Tippfläche (mindestens 64 Pixel); die Zählzeiten laufen als Punkte von rechts auf ihn zu, die Eins groß. Das Kind tippt, wenn ein Punkt
   in der Mitte liegt (Maus, Finger, Leertaste). Eine Runde: ein ganzer Takt Klicks im Tempo des Stücks mit großen Zahlen, dann setzt die Musik ein, vier Takte
   (bei Zweivierteln acht); danach der Fazit-Satz, eine kurze Pause und die nächste Runde, bis das Kind stoppt. Anfangs zählt nur die Eins, das Kind kann auf alle
   Zählzeiten umschalten. Die Punkte hängen an der Zeit der Musik (mu.currentTime), solange sie klingt, sonst an einer eigenen Uhr (Einzählen, Ton aus).
   Bei „Bewegung reduzieren“ rücken die Punkte in ganzen Zählzeiten vor. Zustand zum Prüfen in window.__takt, Klicks in window.__klicks.
   Wo die Daten keine Zählzeiten haben, wird das Mittippen nicht angeboten (taktPlan liefert null). */
let tzErklaert=false;
function klickSpielen(betont){
  const T=SPIEL&&SPIEL.instrumente,ton=T&&(betont?T.triangel&&T.triangel.toene.gedaempft:T.tamburin&&T.tamburin.toene.schuettler);
  if(!ton)return;(window.__klicks=window.__klicks||[]).push(ton.datei);
  if(P.mute)return;
  tonPuffer(ton.datei).then(buf=>{const c=ktx();if(!buf||!c)return;const q=c.createBufferSource();q.buffer=buf;q.connect(c.destination);q.start(0,Math.max(0,(ton.vorlauf_ms||0)/1000));TOENE_AN.add(q);q.onended=()=>TOENE_AN.delete(q)})}
function taktSpiel(host,o){
  host.classList.add('tz');
  const g=gen,S={phase:'bereit',runde:0,modus:'eins',klicks:0,tipps:0,genau:0,fast:0,verpasst:0,ziele:0,rGenau:0,rFast:0,rZiele:0,aktiv:false,zahl:0};
  window.__takt=S;
  setHTML(host,`<div class="tz-erkl"><p>Tippe auf den Kreis, wenn ein Punkt genau in der Mitte ist. Der große Punkt ist die Eins. Vorher zählt es einen Takt ein.</p></div>
<div class="tz-bahn"><span class="tz-demo" aria-hidden="true"></span><span class="tz-zahl" aria-hidden="true"></span><button type="button" class="tz-kreis" id="${o.kreisId}" aria-label="${esc(o.kreisText||'Im Takt tippen')}"><span aria-hidden="true">${o.kreisZeichen||''}</span></button></div>
<div class="row2 tz-knoepfe"><button type="button" class="btn sm gold tz-los" data-tz="los">▶ Los</button><div class="row2 tz-modus" role="group" aria-label="Welche Zählzeiten?"><button type="button" class="btn sm gold" data-tzm="eins" aria-pressed="true">Nur die Eins</button><button type="button" class="btn sm alt" data-tzm="alle" aria-pressed="false">Alle Zählzeiten</button></div><button type="button" class="btn sm alt" data-tz="hilfe">❔ Wie geht das?</button></div>`);
  const bahn=host.querySelector('.tz-bahn'),kreis=host.querySelector('.tz-kreis'),zahl=host.querySelector('.tz-zahl'),los=host.querySelector('[data-tz="los"]'),stand=o.stand;
  let plan=null,punkte=[],benutzt=new Set(),zeit=[],raf=0,vStart=0,spaet=0;
  const sag=t=>{if(stand)stand.textContent=t},phase=p=>{S.phase=p;host.dataset.phase=p};
  host.dataset.phase='bereit';
  const modus=m=>{S.modus=m;host.querySelectorAll('[data-tzm]').forEach(b=>{const an=b.dataset.tzm===m;b.classList.toggle('gold',an);b.classList.toggle('alt',!an);b.setAttribute('aria-pressed',String(an))});punkte.forEach(p=>p.el.classList.toggle('nebenher',m==='eins'&&p.b.gewicht!=='stark'))};
  host.querySelectorAll('[data-tzm]').forEach(b=>b.onclick=()=>modus(b.dataset.tzm));
  const istZiel=p=>S.modus==='alle'||p.b.gewicht==='stark';
  /* die Zeit der Musik: die Datei, solange sie klingt, sonst die eigene Uhr (negativ während des Einzählens) */
  const jetzt=()=>{
    if(!P.mute&&S.phase==='spielt'&&!mu.paused&&mu.currentTime>0&&zeitenSchluessel(mu.currentSrc||mu.src)===o.schluessel)return mu.currentTime;
    return(performance.now()-vStart)/1000-plan.z*plan.p+plan.t0};
  const frame=()=>{
    raf=0;if(g!==gen||!host.isConnected||!S.aktiv)return;
    const t=jetzt(),br=bahn.clientWidth,kx=kreis.offsetLeft+kreis.offsetWidth/2,pps=Math.max(60,(br-kx-14)/2.2),stufen=ruhig();
    punkte.forEach(p=>{
      let dt=p.b.t-t;
      if(stufen)dt=dt>0?Math.ceil(dt/plan.p-1e-9)*plan.p:(dt>-.25?0:-plan.p);
      const sicht=dt>-.6&&dt<2.3,r=p.r;
      if(sicht!==p.sicht){p.sicht=sicht;p.el.hidden=!sicht}
      if(sicht)p.el.style.transform=`translate(${(kx+dt*pps-r).toFixed(1)}px,-50%)`;
      if(!p.fertig&&p.b.t-t<-.25){p.fertig=true;if(istZiel(p)&&!benutzt.has(p.i)){S.verpasst++;S.ziele++;S.rZiele++;p.el.classList.add('verpasst')}}});
    if(S.phase==='spielt'&&(t>=plan.tEnde||(!P.mute&&mu.ended&&performance.now()-spaet>600)))return rundeEnde();
    raf=requestAnimationFrame(frame)};
  const rundeStart=()=>{
    S.runde++;S.rGenau=S.rFast=S.rZiele=0;benutzt=new Set();
    punkte.forEach(p=>{p.fertig=false;p.sicht=null;p.el.className='tz-p '+p.b.gewicht+((S.modus==='eins'&&p.b.gewicht!=='stark')?' nebenher':'');p.el.hidden=true});
    phase('einzaehlen');vStart=performance.now();S.zahl=0;sag(S.runde>1?'Noch eine Runde: zähl mit!':'Zähl mit: gleich geht es los.');
    for(let k=0;k<plan.z;k++)zeit.push(later(()=>{S.zahl=k+1;S.klicks++;zahl.textContent=String(k+1);zahl.classList.remove('puls');void zahl.offsetWidth;zahl.classList.add('puls');klickSpielen(k===0)},k*plan.p*1000));
    zeit.push(later(()=>{zahl.textContent='';phase('spielt');spaet=performance.now();
      if(!P.mute){mu.onerror=null;mu.src=o.quelle;const pr=mu.play();if(pr&&pr.catch)pr.catch(()=>{})}
      sag('Tipp auf den Kreis, wenn ein Punkt in der Mitte ist.')},Math.max(0,(plan.z*plan.p-plan.t0)*1000)));
    if(!raf)raf=requestAnimationFrame(frame)};
  const rundeEnde=()=>{
    stopClip();phase('pause');
    S.fazit=taktFazit(S.rGenau,S.rFast,S.rZiele);sag(S.fazit+' Gleich geht es weiter.');
    zeit.push(later(()=>{if(S.aktiv&&S.phase==='pause')rundeStart()},2800))};
  const stopp=()=>{
    if(!S.aktiv)return;S.aktiv=false;zeit.forEach(clearTimeout);zeit=[];cancelAnimationFrame(raf);raf=0;stopClip();toeneStill();zahl.textContent='';
    punkte.forEach(p=>{p.el.hidden=true});phase('bereit');if(stoppAn&&stoppAn.knopf===los)stoppZurueck();
    sag(S.tipps?`${S.runde} Runde${S.runde===1?'':'n'} geübt: ${S.genau} ganz genau, ${S.fast} fast. Gut gemacht!`:'Tipp beim nächsten Mal mit!');
    los.innerHTML='▶ Los';if(host.contains(document.activeElement))los.focus()};
  const start=()=>{
    if(!plan||S.aktiv)return;tzErklaert=true;host.classList.add('erklaert');S.aktiv=true;S.runde=0;S.genau=S.fast=S.verpasst=S.ziele=S.tipps=0;
    stoppKnopf(los,stopp,()=>S.aktiv);if(P.mute)los.innerHTML='⏹ Stopp';kreis.focus();rundeStart()};
  los.onclick=()=>{if(S.aktiv)stopp();else start()}; // mit Ton klickt der Stopp-Hörer des Fensters zuerst (klangStopp), bei Ton aus dieser Zweig
  host.querySelector('[data-tz="hilfe"]').onclick=()=>{stopp();host.classList.remove('erklaert');sag('');los.focus()};
  const tippe=()=>{
    if(g!==gen)return;
    if(o.schlag)tonSpielen(o.schlag);
    if(!S.aktiv||(S.phase!=='spielt'&&S.phase!=='einzaehlen')){if(!S.aktiv)sag('Drück erst auf „Los“, dann zählt es ein.');return}
    S.tipps++;const t=jetzt(),r=tippZiel(t,plan.beats,benutzt,S.modus);
    if(r.art==='nichts'){kreis.classList.remove('genau','fast');return}
    benutzt.add(r.i);const p=punkte[r.i];p.fertig=true;p.el.classList.add(r.art);S.ziele++;S.rZiele++;
    if(r.art==='genau'){S.genau++;S.rGenau++}else{S.fast++;S.rFast++}
    kreis.classList.remove('genau','fast');void kreis.offsetWidth;kreis.classList.add(r.art);
    sag(r.art==='genau'?'Genau!':'Fast!');
    later(()=>kreis.classList.remove('genau','fast'),ruhig()?500:320)};
  /* pointerdown tippt ohne Verzug; der folgende click (Maus, Finger) zählt nicht noch einmal, ein click ohne vorheriges pointerdown (Tastatur, Hilfstechnik) schon */
  let pd=0;
  kreis.addEventListener('pointerdown',e=>{if(e.button>0)return;pd=performance.now();tippe()});
  kreis.addEventListener('click',()=>{if(pd&&performance.now()-pd<700){pd=0;return}tippe()});
  /* Tastatur auf dem Kreis: Leertaste und Eingabe tippen beim Drücken (nicht erst beim Loslassen) */
  kreis.addEventListener('keydown',e=>{if(e.key!==' '&&e.key!=='Enter')return;e.preventDefault();if(!e.repeat)tippe()});
  kreis.addEventListener('keyup',e=>{if(e.key===' ')e.preventDefault()});
  S.tippe=tippe;
  Promise.all([zeitenHolen(),spielIndex()]).then(()=>{
    if(g!==gen||!host.isConnected)return;
    const e=ZEITEN&&o.schluessel&&ZEITEN.dateien[o.schluessel];plan=taktPlan(e,o.takt);
    if(!plan){phase('fehlt');host.querySelector('.tz-erkl').textContent='Zu diesem Stück gibt es noch keine Zählzeiten.';return}
    S.plan=plan;
    const r={stark:17,mittel:13,leicht:10};
    plan.beats.forEach((b,i)=>{const el=document.createElement('span');el.className='tz-p '+b.gewicht;el.setAttribute('aria-hidden','true');el.hidden=true;bahn.appendChild(el);punkte.push({el,b,i,r:r[b.gewicht],fertig:false,sicht:null})});
    modus('eins');
    if(tzErklaert){host.classList.add('erklaert');if(o.auto)start()}
    else if(o.fokus)los.focus()});
  S.stopp=stopp;
  return{stopp,start,tippe,zustand:S,los:()=>los,kreis:()=>kreis,erklaert:()=>tzErklaert}}
/* Das Fenster zum Spielen. art 'melodie' (ins: Instrument-id mit Tönen, mel: Melodie-id) oder 'takt' (ins: Schlaginstrument). nachher: nach dem Ende (Klavier: Tschaikowskis Satz). */
function spielFenster(art,insId,melId,nachher,abbruch){
  const m=KATALOG.melodien[melId],K=KATALOG.instrumente[insId]||{};if(!m)return;
  let takt=null;
  const f=fenster('spielen','Spielen',()=>{if(takt)takt.stopp();stopVoice();stopClip();stoppZurueck();toeneStill();document.removeEventListener('keydown',taste,true);if(fertig&&nachher)nachher();else if(abbruch)abbruch()});
  let fertig=false,modus='gefuehrt',i=0,start=0,aufnahme=[],treffer=0,schlaege=0;
  const noten=m.noten,titel=art==='takt'?`🥁 Mittippen: ${esc(m.name)} mit ${esc(K.name||insId)}`:`🎶 ${esc(m.name)} auf ${insId==='klavier'?'dem Klavier':'der '+esc(K.name||insId)}`;
  setHTML(f.ov,`<div class="mbox"><div class="kopf"><div class="q" id="spielen-titel">${titel}</div><button class="btn sm alt" data-a="zu">✕ Schließen</button></div>
${P.mute?'<p class="note pton">Zum Spielen den Ton einschalten: oben 🔇 antippen.</p>':''}
<div class="spblatt">${notenbildVon({noten,takt:m.takt,schluessel:true,taktangabe:true,schluss:true})}</div>
${art==='melodie'?`<div class="row2 spmodus" role="group" aria-label="Wie spielen?"><button class="btn sm gold" data-m="gefuehrt" aria-pressed="true">Mit Hilfe</button><button class="btn sm alt" data-m="frei" aria-pressed="false">Frei</button></div>
<div class="sptasten" id="sptasten"></div><button class="btn gold sptipp" id="sptipp">👆 Nächste Note</button>`:`<div id="tz"></div>`}
<p class="note spstand" id="spstand" aria-live="polite"></p><div class="row2"><button class="btn sm alt" data-a="nochmal" hidden>🔁 Anhören</button></div></div>`);
  const svg=f.ov.querySelector('.spblatt svg.noten'),ellipsen=[...svg.querySelectorAll('ellipse.n')],stand=f.ov.querySelector('#spstand');
  const leuchte=j=>ellipsen.forEach((e,k)=>{e.classList.toggle('klingt',k===j);e.classList.toggle('gespielt',k<j)});
  f.ov.querySelector('[data-a="zu"]').onclick=()=>f.zu();
  spielIndex().then(()=>{
    const I=spielInstrument(SPIEL,insId,'gestrichen');
    if(art==='melodie'){
      const toene=noten.map(([n])=>tonFuer(I,n,K.lage||0));
      const tasten=[...new Set(noten.map(([n])=>noteMidi(n)))].sort((a,b)=>a-b);
      const nameVon=mi=>{const n=noten.find(([x])=>noteMidi(x)===mi);return n?n[0].replace(/\d/,'').replace('#','is').replace(/^(.)b$/,'$1es'):''};
      setHTML(f.ov.querySelector('#sptasten'),tasten.map((mi,k)=>`<button class="btn sm sptaste" data-midi="${mi}" style="--hoehe:${k}" aria-label="Ton ${esc(nameVon(mi))}">${esc(nameVon(mi))}</button>`).join(''));
      const zeigeModus=()=>{f.ov.querySelectorAll('[data-m]').forEach(b=>{const an=b.dataset.m===modus;b.classList.toggle('gold',an);b.classList.toggle('alt',!an);b.setAttribute('aria-pressed',String(an))});
        f.ov.querySelector('#sptasten').hidden=modus!=='frei';f.ov.querySelector('#sptipp').hidden=modus!=='gefuehrt';markiere()};
      const markiere=()=>{leuchte(fertig?-1:i);f.ov.querySelectorAll('.sptaste').forEach(b=>b.classList.toggle('naechste',!fertig&&+b.dataset.midi===noteMidi(noten[i]&&noten[i][0])))};
      const spiele=(k,mi)=>{if(fertig)return;if(!aufnahme.length)start=performance.now();
        const t=mi!=null&&mi!==noteMidi(noten[i][0])?tonFuer(I,noten.find(([n])=>noteMidi(n)===mi)[0],K.lage||0):toene[i];
        tonSpielen(t);aufnahme.push([performance.now()-start,t]);
        if(mi!=null&&mi!==noteMidi(noten[i][0])){stand.textContent='Hör genau: Welcher Ton kommt jetzt?';return}
        i++;stand.textContent=i<noten.length?`${i} von ${noten.length} Noten`:'';
        if(i>=noten.length){fertig=true;stand.textContent='Geschafft! Du hast die Melodie gespielt.';f.ov.querySelector('[data-a="nochmal"]').hidden=false;f.ov.querySelector('[data-a="nochmal"]').focus()}
        markiere()};
      f.ov.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{modus=b.dataset.m;zeigeModus()});
      f.ov.querySelector('#sptipp').onclick=()=>spiele(i,null);
      f.ov.querySelectorAll('.sptaste').forEach(b=>b.onclick=()=>spiele(i,+b.dataset.midi));
      /* Anhören: die gespielte Melodie in derselben Zeit; der Knopf wird zum Stopp (halt: geplante Töne verwerfen, klingende anhalten) */
      f.ov.querySelector('[data-a="nochmal"]').onclick=e=>{const b=e.currentTarget,a=aufnahme.slice();let aus=false;
        const uhr=a.map(([t,ton])=>later(()=>{if(!aus)tonSpielen(ton)},t)),bis=performance.now()+(a.length?a[a.length-1][0]:0)+1200;
        stoppKnopf(b,()=>{aus=true;uhr.forEach(clearTimeout);toeneStill()},()=>!aus&&performance.now()<bis)};
      zeigeModus();f.ov.querySelector('#sptipp').focus()}
    else{
      /* Mittippen mit Zielkreis (B18): Erklärung, Einzählen, Punkte laufen auf den Kreis zu; die Summen-Fassung (Klänge an ihrem Ort: das Kind summt selbst) */
      const schlag=I&&I.toene?Object.values(I.toene)[0]:null,quelle=klangQuellen(m,'summen')[0];
      mitlesen(svg,quelle);
      takt=taktSpiel(f.ov.querySelector('#tz'),{quelle,schluessel:zeitenSchluessel(quelle),takt:m.takt,schlag,stand,kreisId:'sptipp',kreisText:'Im Takt tippen (Leertaste)',kreisZeichen:'👆',auto:true,fokus:true})}});
  /* Leertaste spielt die nächste Note bzw. tippt; Ziffern nicht */
  function taste(e){if(e.key===' '&&!(e.target.closest&&e.target.closest('button'))){e.preventDefault();const b=f.ov.querySelector('#sptipp');if(b&&!b.hidden)b.click()}}
  document.addEventListener('keydown',taste,true)}
/* Klavier bei Tschaikowski (spielbar): nach seiner Antwort „Selbst spielen“ mit allen gehörten und benannten Melodien */
function selbstSpielenAnbieten(id,weiter){
  const r=WELT.spielen(W.z,RAEUME,id,KATALOG);
  if(!r||r.art!=='spielen'||!r.melodien.length)return weiter();
  const f=fenster('spielwahl','Selbst spielen',()=>{if(!W.naechsteAnsicht)weiter()});
  setHTML(f.ov,`<div class="mbox"><div class="q" id="spielwahl-titel">🎹 Selbst spielen?</div><div class="row2 spwahl">${r.melodien.map(m=>`<button class="btn gold" data-mel="${esc(m.id)}">${esc(m.name)}</button>`).join('')}</div><div class="row2"><button class="btn sm alt" data-a="nein">Nein, danke</button></div></div>`);
  f.ov.querySelector('[data-a="nein"]').onclick=()=>f.zu();
  f.ov.querySelectorAll('[data-mel]').forEach(b=>b.onclick=()=>{const m=r.melodien.find(x=>x.id===b.dataset.mel);W.naechsteAnsicht=true;f.zu();W.naechsteAnsicht=false;
    /* zu Ende gespielt: Tschaikowski sagt seinen Satz; vorher geschlossen: ohne Satz weiter */
    spielFenster('melodie',r.instrument,m.id,()=>{W.busy=true;sprich(m.lines,weiter)},weiter)});
  f.ov.querySelector('[data-mel]').focus()}
/* ---------- Bildkarten ordnen (A22, K24/K25) ----------
   Ein Fenster mit großen Bildkarten (WELT.karten: gemischt, nie schon richtig), die das Kind in eine Reihe legt: Ziehen auf einen anderen Platz, Antippen und dann
   den Platz antippen, Tastatur (Pfeil links und rechts verschiebt die Karte). Geprüft wird erst mit dem Knopf „So ist es richtig?“ (WELT.lege): Bei vier Karten gibt
   es 24 Lagen, eine Prüfung nach jedem Zug lohnte das Durchprobieren ohne Hinsehen. Falsch: die Figur sagt ihre Zeilen (kein Tadel), die Karten bleiben liegen;
   richtig: Fenster zu, die Zeilen, Fund und Wissen wie bei jedem gelösten Rätsel. Die Bilder tragen ihren Kurztext als alt. */
function reihenfolge(id){
  const welt=$('.world'),G=gen;
  let K=WELT.karten(W.z,RAEUME,id,Math.random),lage=K.karten.slice(),gewaehlt=-1,fertig=false;
  if(K.geloest){W.busy=false;return sprich(['E|Das hast du schon geordnet.'],()=>pruefeEnde())}
  const n=lage.length,zu=f2=>{};
  const f=fenster('reihe',K.karten.some(k=>Number.isFinite(k.laenge))?'Klangstäbe ordnen':'Bilder ordnen',()=>{stopVoice();if(G!==gen)return;W.busy=false;zeichneOrte();if(!fertig){const b=$(`#spl [data-id="${id}"]`);if(b)b.focus()}});
  W.busy=true;
  setHTML(f.ov,`<div class="mbox"><div class="kopf"><div class="q" id="reihe-titel">${K.karten.some(k=>Number.isFinite(k.laenge))?'🔔 Klangstäbe ordnen':'🖼️ Bilder ordnen'}</div><button class="btn sm alt" id="rzu">✕ Schließen</button></div><div class="rfrage" id="rfrage" aria-live="polite">${(K.frage||[]).map(l=>{const[w,t]=split(l);return bubble(w,t)}).join('')}</div><div class="kartenreihe" id="kreihe" role="list" aria-label="Bilder in einer Reihe, von links nach rechts">${lage.map((k,i)=>`<div class="kplatz" role="listitem" data-platz="${i}"><span class="knr" aria-hidden="true">${i+1}</span><button class="karte" data-i="${i}"></button></div>`).join('')}</div><div class="row2"><button class="btn gold" id="rpruef">✔ So ist es richtig?</button></div></div>`);
  const reihe=f.ov.querySelector('#kreihe');
  /* Klangstäbe (K28b): statt eines Bilds ein Stab nach seiner Länge; Antippen spielt seinen Ton (Einzelton über Web Audio) */
  const maxL=Math.max(...K.karten.map(k=>Number.isFinite(k.laenge)?k.laenge:0),1);
  const bildVon=k=>Number.isFinite(k.laenge)?`<svg class="stab" viewBox="0 10 40 24" aria-hidden="true"><rect x="${(20-18*k.laenge/maxL).toFixed(1)}" y="16" width="${(36*k.laenge/maxL).toFixed(1)}" height="12" rx="2"/><circle cx="${(20-18*k.laenge/maxL+3).toFixed(1)}" cy="22" r="1.3"/><circle cx="${(20+18*k.laenge/maxL-3).toFixed(1)}" cy="22" r="1.3"/></svg><span class="stabtext">${esc(k.text)}</span>`
    :k.bild?`<img src="${esc(k.bild)}" alt="${esc(k.text)}">`:`<span class="kplatzhalter">${esc(k.text)}</span>`;
  const stabTon=k=>{if(!k||typeof k.klang!=='string')return;const datei=k.klang.replace(/^audio\/spiel\//,'');
    spielIndex().then(I=>{let v=0;if(I)for(const ins of Object.values(I.instrumente||{}))for(const t of Object.values(ins.toene||{}))if(t.datei===datei)v=t.vorlauf_ms||0;tonSpielen({datei,vorlauf_ms:v})})};
  const zeichne=fokusAuf=>{
    lage.forEach((k,i)=>{const b=reihe.querySelector(`.karte[data-i="${i}"]`);
      if(b.dataset.k!==k.id){setHTML(b,bildVon(k));b.dataset.k=k.id}
      b.classList.toggle('gewaehlt',gewaehlt===i);b.setAttribute('aria-pressed',String(gewaehlt===i));
      b.setAttribute('aria-label',`Platz ${i+1} von ${n}: ${k.text}`)});
    if(fokusAuf!=null){const b=reihe.querySelector(fokusAuf);if(b)b.focus()}};
  const tausche=(i,j,fokusI=j)=>{if(fertig||i===j||j<0||j>=n)return;[lage[i],lage[j]]=[lage[j],lage[i]];gewaehlt=-1;zeichne(`.karte[data-i="${fokusI}"]`)};
  const waehle=i=>{if(fertig)return;stabTon(lage[i]);if(gewaehlt<0||gewaehlt===i){gewaehlt=gewaehlt===i?-1:i;return zeichne(`.karte[data-i="${i}"]`)}tausche(gewaehlt,i,i)};
  const ziehen=(e,b,i)=>{
    if(fertig||e.button>0)return;
    const x0=e.clientX,y0=e.clientY;let gezogen=false;
    b.setPointerCapture&&b.setPointerCapture(e.pointerId);
    const weg=ev=>{const dx=ev.clientX-x0,dy=ev.clientY-y0;if(!gezogen&&Math.hypot(dx,dy)<8)return;gezogen=true;b.classList.add('zieht');b.style.transform=`translate(${dx}px,${dy}px)`};
    const los=ev=>{
      b.removeEventListener('pointermove',weg);b.removeEventListener('pointerup',los);b.removeEventListener('pointercancel',los);
      b.classList.remove('zieht');b.style.transform='';
      if(!gezogen)return;b.dataset.gezogen='1';
      const unter=document.elementsFromPoint(ev.clientX,ev.clientY).map(x=>x.closest&&x.closest('.kplatz')).find(x=>x&&x.dataset.platz!==String(i));
      if(unter)tausche(i,+unter.dataset.platz)};
    b.addEventListener('pointermove',weg);b.addEventListener('pointerup',los);b.addEventListener('pointercancel',los)};
  reihe.querySelectorAll('.karte').forEach(b=>{const i=+b.dataset.i;
    b.onclick=()=>{if(b.dataset.gezogen){delete b.dataset.gezogen;return}waehle(i)};
    b.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();tausche(i,i+(e.key==='ArrowLeft'?-1:1))}};
    b.onpointerdown=e=>ziehen(e,b,i)});
  f.ov.querySelector('#rzu').onclick=()=>f.zu();
  const frageFeld=f.ov.querySelector('#rfrage');
  f.ov.querySelector('#rpruef').onclick=()=>{
    if(fertig)return;
    const r=WELT.lege(W.z,RAEUME,id,lage.map(k=>k.id));speichere();
    if(r.art==='falsch'){
      setHTML(frageFeld,(r.lines||[]).map(l=>{const[w,t]=split(l);return bubble(w,t)}).join(''));
      reihe.classList.remove('falsch');void reihe.offsetWidth;reihe.classList.add('falsch');
      const L=(r.lines||[]).map(split);let i=0;const lies=()=>{if(!f.offen()||i>=L.length)return;speak(L[i++][1],lies)};lies();return}
    if(r.art!=='richtig'){f.zu();return}
    fertig=true;reihe.classList.add('geordnet');f.ov.querySelectorAll('button').forEach(b=>b.disabled=true);
    later(()=>{f.zu();zeichneOrte();zeichneLeiste();W.busy=true;
      sprich(r.lines,()=>{if(r.wissen)notiereWissen(r.wissen);W.busy=false;speichere();pruefeEnde()})},ruhig()?150:700)};
  zeichne();
  /* die Frage vorlesen */
  const L=(K.frage||[]).map(split);let i=0;const lies=()=>{if(!f.offen()||i>=L.length)return;speak(L[i++][1],lies)};lies();
  reihe.querySelector('.karte').focus()}

/* ---------- Auswahl mit Klängen (A24c, K28c) ----------
   Mit der Frage spielen die Klänge nacheinander (etwa erst der Marsch, dann die Rohrflöten); „🔁 Noch einmal hören“ ist dabei der Stopp-Knopf
   und spielt die Folge danach wieder. Bei Ton aus klingt nichts. */
function klaengeFolge(q,knopf,fertig){
  const L=q.klaenge.map(k=>klangQuellen(KATALOG.melodien[k.melodie],k.fassung||'orchester')).filter(x=>x.length);
  if(P.mute||!L.length)return fertig&&fertig();
  let i=0;const G=gen;
  const naechster=()=>{if(G!==gen)return;if(i>=L.length){mu.onended=null;return fertig&&fertig()}
    const q=L[i++];spieleKlang(q,knopf&&knopf.isConnected?knopf:null);
    mu.onended=()=>{if(!q.some(x=>decodeURI(mu.src).endsWith(x)))return;mu.onended=null;naechster()}}; // nur das natürliche Ende dieses Klangs (Stopp pausiert, ended kommt dann nicht)
  naechster()}
function klaengeKnopf(q){
  const b=document.createElement('button');b.className='btn sm alt';b.id='knochmal';setHTML(b,'<span aria-hidden="true">🔁</span> Noch einmal hören');
  const box=panel();box.insertBefore(b,box.querySelector('.q')?box.querySelector('.q').nextSibling:box.firstChild);
  b.onclick=()=>klaengeFolge(q,b,null);return b}

/* ---------- Vorspiel mit Einzeltönen (A24d, K28b/K28c) ----------
   Jemand spielt eine Melodie auf einem Instrument (vorspiel:{instrument,melodie}): die Töne der Melodie aus audio/spiel in der Lage des Instruments,
   die Dauern aus dem Katalog. Tempo je Einheit: VORSPIEL_MS (der Schneeflockenwalzer langsamer gezupft, Wunsch aus K30). Der Knopf wird zum Stopp,
   ohne Knopf erscheint der eigene. Gibt true zurück, wenn etwas spielt. */
const VORSPIEL_MS={standard:180,schneeflocken:125};
function vorspielen(v,knopf){
  const m=v&&KATALOG.melodien[v.melodie],K=v&&KATALOG.instrumente[v.instrument];
  if(!m||!Array.isArray(m.noten)||!K||P.mute)return false;
  const G=gen,ms=VORSPIEL_MS[v.melodie]||VORSPIEL_MS.standard;let aus=false,uhr=[],bis=0;
  stoppKnopf(knopf,()=>{aus=true;uhr.forEach(clearTimeout);toeneStill()},()=>!aus&&performance.now()<bis);
  stopClip();
  spielIndex().then(I=>{
    if(aus||G!==gen)return;const ins=spielInstrument(I,v.instrument,'gezupft');if(!ins){aus=true;return}
    let t=0;for(const[n,d]of m.noten){const ton=tonFuer(ins,n,K.lage||0);if(ton)uhr.push(later(()=>{if(!aus)tonSpielen(ton)},t));t+=d*ms}
    bis=performance.now()+t+600});
  bis=performance.now()+60000; // bis der Index da ist
  return true}

/* ---------- Zuordnen (A24d, K28c) ----------
   Je Paar (Kulisse) eine Bildkarte mit Text und „▶ Vorspielen“ (der Bühnenbauer zupft die Musik auf dem Kontrabass), dazu eine Auswahl der Antworten
   (gemischt aus WELT.zuordnung). „✔ Passt das so?“ fragt WELT.ordneZu: falsch markiert je Paar, ob es stimmt, richtig wirkt wie gelöst. */
function zuordnen(id){
  const G=gen;let Z;
  try{Z=WELT.zuordnung(W.z,RAEUME,id,Math.random)}catch(e){console.error(e);W.busy=false;return}
  if(Z.geloest){W.busy=false;return sprich(['E|Das hast du schon zugeordnet.'],()=>pruefeEnde())}
  let fertig=false;
  const f=fenster('zuordnen','Zuordnen',()=>{stopVoice();toeneStill();if(G!==gen)return;W.busy=false;zeichneOrte();if(!fertig){const b=$(`#spl [data-id="${id}"]`);if(b)b.focus()}});
  W.busy=true;
  const wahl=p=>`<select class="zwahl" id="zw-${esc(p.id)}" aria-label="${esc(p.text)}: wie klingt die Musik?"><option value="">… bitte wählen</option>${Z.antworten.map(a=>`<option value="${esc(a.id)}">${esc(a.text)}</option>`).join('')}</select>`;
  setHTML(f.ov,`<div class="mbox"><div class="kopf"><div class="q" id="zuordnen-titel">🎭 Zuordnen</div><button class="btn sm alt" id="zzu">✕ Schließen</button></div><div class="rfrage" id="zfrage" aria-live="polite"></div><div class="zpaare">${Z.paare.map(p=>`<div class="zpaar" data-p="${esc(p.id)}">${p.bild?`<img src="${esc(p.bild)}" alt="">`:''}<div class="ztext"><b>${esc(p.text)}</b>${p.vorspiel?`<button class="btn sm alt zhoer" data-v="${esc(p.id)}" aria-label="${esc(p.text)}: vorspielen"><span aria-hidden="true">▶</span><span class="zlang"> Vorspielen</span></button>`:''}${wahl(p)}</div><span class="zok" aria-hidden="true"></span></div>`).join('')}</div><div class="row2"><button class="btn gold" id="zpruef">✔ Passt das so?</button></div></div>`);
  const frage=f.ov.querySelector('#zfrage');
  const zeigeZeilen=L=>{setHTML(frage,(L||[]).map(l=>{const[w,t]=split(l);return bubble(w,t)}).join(''));const T=(L||[]).map(split);let i=0;const lies=()=>{if(!f.offen()||i>=T.length)return;speak(T[i++][1],lies)};lies()};
  f.ov.querySelectorAll('.zhoer').forEach(b=>b.onclick=()=>{const p=Z.paare.find(x=>x.id===b.dataset.v);stopVoice();vorspielen(p&&p.vorspiel,b)});
  f.ov.querySelectorAll('.zwahl').forEach(s=>s.onchange=()=>s.closest('.zpaar').classList.remove('stimmt','stimmtnicht'));
  f.ov.querySelector('#zzu').onclick=()=>f.zu();
  f.ov.querySelector('#zpruef').onclick=()=>{
    if(fertig)return;
    const w=Object.fromEntries(Z.paare.map(p=>[p.id,f.ov.querySelector('#zw-'+CSS.escape(p.id)).value]));
    if(Object.values(w).some(x=>!x)){const leer=Z.paare.find(p=>!w[p.id]);const sel=f.ov.querySelector('#zw-'+CSS.escape(leer.id));if(sel)sel.focus();return zeigeZeilen(['P|Wähl zuerst zu jeder Kulisse eine Musik aus.'])}
    const e=WELT.ordneZu(W.z,RAEUME,id,w);speichere();
    if(e.art==='falsch'){
      for(const p of Z.paare){const row=f.ov.querySelector(`.zpaar[data-p="${CSS.escape(p.id)}"]`);row.classList.toggle('stimmt',!!e.stimmt[p.id]);row.classList.toggle('stimmtnicht',!e.stimmt[p.id])}
      return zeigeZeilen(e.lines)}
    if(e.art!=='richtig'){f.zu();return}
    fertig=true;toeneStill();f.ov.querySelectorAll('button,select').forEach(b=>b.disabled=true);
    later(()=>{f.zu();zeichneOrte();zeichneLeiste();W.busy=true;
      sprich(e.lines,()=>{if(e.wissen)notiereWissen(e.wissen);W.busy=false;speichere();pruefeEnde()})},ruhig()?150:500)};
  zeigeZeilen(Z.frage);
  const b0=f.ov.querySelector('.zhoer,.zwahl');if(b0)b0.focus()}

/* ---------- Dirigentenpult (A24b, K28b) ----------
   Ein Fenster mit dem Auftrag des Dirigenten, zwei Reglern (Tempo und Lautstärke, Stufen als Wörter aus den Daten) und „▶ Spielen“: die Probe klingt
   (Fassung aus den Daten), Tempo und Lautstärke ändern sich beim Schieben hörbar. „🎼 So dirigiere ich!“ fragt WELT.dirigiere: noch (Rückmeldung je
   Abweichung, die passenden Regler bekommen ein Häkchen), weiter (nächster Durchgang) oder richtig (Lohn wie beim Lösen). Kein Scheitern. */
const DIRIGIER_TEMPO=[.7,1.3],DIRIGIER_LAUT=[.2,1];
const reglerWert=(i,n,[a,b])=>n>1?a+(b-a)*i/(n-1):(a+b)/2;
function dirigentenpult(id){
  const G=gen;let d;
  try{d=WELT.dirigieren(W.z,RAEUME,id,KATALOG)}catch(e){console.error(e);W.busy=false;return}
  if(d.geloest){W.busy=false;return sprich(['E|Das Orchester hat schon so gespielt, wie der Dirigent es wollte.'],()=>pruefeEnde())}
  let st={tempo:d.start.tempo,laut:d.start.laut},fertig=false;
  const mel=KATALOG.melodien[d.melodie]||{},quellen=klangQuellen(mel,d.fassung);
  const f=fenster('dirigieren','Dirigentenpult',()=>{stopVoice();stopClip();mu.playbackRate=1;mu.volume=1;if(G!==gen)return;W.busy=false;zeichneOrte();if(!fertig){const b=$(`#spl [data-id="${id}"]`);if(b)b.focus()}});
  W.busy=true;
  const regler=(art,name,stufen)=>`<div class="dregler" data-r="${art}"><label for="dr-${art}">${name}: <b class="dwort" id="dw-${art}"></b><span class="dok" aria-hidden="true"></span></label><input type="range" id="dr-${art}" min="0" max="${stufen.length-1}" step="1"><div class="dstufen" aria-hidden="true">${stufen.map(w=>`<span>${esc(w)}</span>`).join('')}</div></div>`;
  setHTML(f.ov,`<div class="mbox"><div class="kopf"><div class="q" id="dirigieren-titel">🎼 Dirigieren</div><button class="btn sm alt" id="dzu">✕ Schließen</button></div><p class="note" id="ddurch"></p><div class="rfrage" id="dfrage" aria-live="polite"></div><div class="dregs">${regler('tempo','Tempo',d.regler.tempo)}${regler('laut','Lautstärke',d.regler.laut)}</div><div class="row2"><button class="btn sm alt" id="dspiel"><span aria-hidden="true">▶</span> Spielen</button><button class="btn gold" id="dpruef">🎼 So dirigiere ich!</button></div></div>`);
  const frage=f.ov.querySelector('#dfrage'),durch=f.ov.querySelector('#ddurch'),spiel=f.ov.querySelector('#dspiel');
  const zeigeZeilen=L=>{setHTML(frage,(L||[]).map(l=>{const[w,t]=split(l);return bubble(w,t)}).join(''));const T=(L||[]).map(split);let i=0;const lies=()=>{if(!f.offen()||i>=T.length)return;speak(T[i++][1],lies)};lies()};
  const durchText=()=>{durch.textContent=d.durchgaenge>1?`Durchgang ${d.durchgang+1} von ${d.durchgaenge}`:''};
  const klangAnpassen=()=>{mu.playbackRate=reglerWert(st.tempo,d.regler.tempo.length,DIRIGIER_TEMPO);mu.volume=reglerWert(st.laut,d.regler.laut.length,DIRIGIER_LAUT)};
  const zeigeRegler=()=>{for(const art of['tempo','laut']){const i=f.ov.querySelector('#dr-'+art);i.value=String(st[art]);const w=d.regler[art][st[art]];i.setAttribute('aria-valuetext',w);f.ov.querySelector('#dw-'+art).textContent=w}};
  for(const art of['tempo','laut'])f.ov.querySelector('#dr-'+art).addEventListener('input',e=>{st[art]=+e.target.value;f.ov.querySelector(`.dregler[data-r="${art}"]`).classList.remove('passt');zeigeRegler();if(stoppAn&&stoppAn.knopf===spiel)klangAnpassen()});
  spiel.onclick=()=>{if(!quellen.length)return;spieleKlang(quellen,spiel);klangAnpassen()};
  f.ov.querySelector('#dzu').onclick=()=>f.zu();
  f.ov.querySelector('#dpruef').onclick=()=>{
    if(fertig)return;
    const e=WELT.dirigiere(W.z,RAEUME,id,st);speichere();
    if(e.art==='noch'){
      for(const art of['tempo','laut'])f.ov.querySelector(`.dregler[data-r="${art}"]`).classList.toggle('passt',!!(e.passt&&e.passt[art]));
      return zeigeZeilen(e.lines)}
    if(e.art==='weiter'){d=WELT.dirigieren(W.z,RAEUME,id,KATALOG);f.ov.querySelectorAll('.dregler').forEach(x=>x.classList.remove('passt'));durchText();return zeigeZeilen(e.lines)}
    if(e.art!=='richtig'){f.zu();return}
    fertig=true;f.ov.querySelectorAll('button,input').forEach(b=>b.disabled=true);
    later(()=>{f.zu();zeichneOrte();zeichneLeiste();W.busy=true;
      sprich(e.lines,()=>{if(e.wissen)notiereWissen(e.wissen);W.busy=false;speichere();pruefeEnde()})},ruhig()?150:500)};
  zeigeRegler();durchText();zeigeZeilen(d.auftrag);
  f.ov.querySelector('#dr-tempo').focus()}

/* ---------- Notenblatt zusammensetzen (A17c) ----------
   Die Stücke liegen durcheinander auf einem Tisch (WELT.auslage, nie gelöst), einzelne auf dem Kopf. Verschieben: Ziehen (Zeiger und Touch) auf einen anderen Platz,
   oder Stück antippen und dann den Platz antippen; Drehen mit dem Knopf unter dem Stück; Tastatur: Pfeil links und rechts verschiebt das Stück, R dreht es.
   Nach jedem Zug prüft WELT.lageRichtig (kein Knopf „Passt das so?“: Bei zwei Stücken gibt es nur acht Lagen, und Probieren mit Hinsehen ist hier erwünscht;
   ein Lob kommt erst, wenn alles stimmt). Passt es, fügen sich die Stücke sichtbar zusammen (ohne Bewegung bei reduzierter Bewegung), WELT.zusammensetzen,
   das ganze Blatt liegt in der Leiste. Pip hilft im Fenster mit den Stufen aus den Daten (WELT.hinweis). Die Lage wird nicht gespeichert: neu öffnen legt neu aus. */
const lageText=(n,i,s)=>`${GEGENSTAENDE[s.gegenstand]?GEGENSTAENDE[s.gegenstand].name:'Stück'}, Platz ${i+1} von ${n}, ${s.drehung%360?'steht auf dem Kopf':'steht richtig herum'}`;
function legen(id,vonG){
  const k=KOMBI.find(x=>x.id===id&&Array.isArray(x.stuecke));if(!k)return;
  let lage=WELT.auslage(KOMBI,id,Math.random),gewaehlt=-1,fertig=false;
  const n=lage.length,G=gen;
  const f=fenster('legen','Zusammensetzen',()=>{stopVoice();if(fertig)return;const b=$('#tasche');if(b)b.focus()});
  setHTML(f.ov,`<div class="mbox"><div class="kopf"><div class="q" id="legen-titel">🧩 Notenblatt zusammensetzen</div><button class="btn sm alt" id="lzu">✕ Schließen</button></div><p class="note">Schieb die Stücke an ihren Platz und dreh sie richtig herum.</p><div class="tisch" id="tisch" role="group" aria-label="Tisch mit ${n} Stücken"></div><div class="lfuss"><button class="btn sm alt" id="lpip"><img src="img/fig/pip.webp" alt=""> Pip fragen</button><div class="lhilfe" id="lhilfe" role="status" aria-live="polite" aria-atomic="true"></div></div></div>`);
  const tisch=f.ov.querySelector('#tisch');
  const stueckBild=g=>{const a=WELT.gegenstand(W.z,GEGENSTAENDE,KOMBI,KATALOG,g);return a&&a.noten?notenbildVon(a.noten):`<span aria-hidden="true">${GEGENSTAENDE[g].e}</span>`};
  /* Die Knöpfe bleiben dieselben Elemente, nur Inhalt und Zustand wechseln: So bleibt der Fokus stabil, und ein schneller zweiter Tipp auf „Drehen“
     gilt nicht als Doppelklick auf einen verschwundenen Knopf (klickDurchgeklickt) */
  setHTML(tisch,lage.map((s,i)=>`<div class="platz" data-platz="${i}"><button class="stueck" data-i="${i}"></button><button class="btn sm alt dreh" data-d="${i}" aria-label="Stück auf Platz ${i+1} drehen">↻ Drehen</button></div>`).join(''));
  tisch.querySelectorAll('.stueck').forEach(b=>{const i=+b.dataset.i;b.onclick=e=>{if(b.dataset.gezogen){delete b.dataset.gezogen;return}waehleStueck(i)};b.onkeydown=e=>tastatur(e,i);b.onpointerdown=e=>ziehen(e,b,i)});
  tisch.querySelectorAll('.dreh').forEach(b=>b.onclick=()=>drehe(+b.dataset.d));
  const zeichne=fokusAuf=>{
    lage.forEach((s,i)=>{
      const b=tisch.querySelector(`.stueck[data-i="${i}"]`);
      if(b.dataset.g!==s.gegenstand){setHTML(b,stueckBild(s.gegenstand));b.dataset.g=s.gegenstand}
      b.dataset.dreh=String(s.drehung%360);b.classList.toggle('gewaehlt',gewaehlt===i);
      b.setAttribute('aria-pressed',String(gewaehlt===i));b.setAttribute('aria-label',lageText(n,i,s))});
    if(fokusAuf!=null){const b=tisch.querySelector(fokusAuf);if(b)b.focus()}};
  const pruefe=()=>{
    if(fertig||!WELT.lageRichtig(KOMBI,id,lage))return;
    fertig=true;const r=WELT.zusammensetzen(W.z,KOMBI,id,lage);speichere();
    tisch.classList.add('gefuegt');tisch.querySelectorAll('button').forEach(b=>b.disabled=true);
    setHTML(f.ov.querySelector('#lhilfe'),'');
    later(()=>{f.zu();zeichneLeiste();W.busy=false;sprich(r.lines,()=>{const b=$('#tasche');if(b)b.focus()})},ruhig()?150:900)};
  const tausche=(i,j,fokusI=j)=>{if(fertig||i===j||j<0||j>=n)return;[lage[i],lage[j]]=[lage[j],lage[i]];gewaehlt=-1;zeichne(`.stueck[data-i="${fokusI}"]`);pruefe()};
  const drehe=i=>{if(fertig)return;lage[i]={...lage[i],drehung:(lage[i].drehung+180)%360};zeichne(`.dreh[data-d="${i}"]`);pruefe()};
  const waehleStueck=i=>{if(fertig)return;if(gewaehlt<0||gewaehlt===i){gewaehlt=gewaehlt===i?-1:i;return zeichne(`.stueck[data-i="${i}"]`)}tausche(gewaehlt,i,i)};
  const tastatur=(e,i)=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();tausche(i,i+(e.key==='ArrowLeft'?-1:1))}
    else if(e.key==='r'||e.key==='R'){e.preventDefault();e.stopPropagation();drehe(i)}};
  /* Ziehen: das Stück folgt dem Zeiger, losgelassen über einem anderen Platz tauschen beide */
  const ziehen=(e,b,i)=>{
    if(fertig||e.button>0)return;
    const x0=e.clientX,y0=e.clientY;let gezogen=false;
    b.setPointerCapture&&b.setPointerCapture(e.pointerId);
    const weg=ev=>{const dx=ev.clientX-x0,dy=ev.clientY-y0;if(!gezogen&&Math.hypot(dx,dy)<8)return;gezogen=true;b.classList.add('zieht');b.style.transform=`translate(${dx}px,${dy}px)`};
    const los=ev=>{
      b.removeEventListener('pointermove',weg);b.removeEventListener('pointerup',los);b.removeEventListener('pointercancel',los);
      b.classList.remove('zieht');b.style.transform='';
      if(!gezogen)return;
      b.dataset.gezogen='1';
      const unter=document.elementsFromPoint(ev.clientX,ev.clientY).map(x=>x.closest&&x.closest('.platz')).find(x=>x&&x.dataset.platz!==String(i));
      if(unter)tausche(i,+unter.dataset.platz)};
    b.addEventListener('pointermove',weg);b.addEventListener('pointerup',los);b.addEventListener('pointercancel',los)};
  f.ov.querySelector('#lzu').onclick=()=>f.zu();
  f.ov.querySelector('#lpip').onclick=()=>{
    if(fertig||G!==gen)return;
    const h=WELT.hinweis(W.z,RAEUME,KOMBI,Math.random,PIP_WARTE,KARTE);speichere();
    if(!h)return;const[w,t]=split(h.text);setHTML(f.ov.querySelector('#lhilfe'),bubble(w,t));speak(t)};
  zeichne('.stueck[data-i="0"]')}

/* Fokus nach einer Antwort: wieder auf den angetippten Ort, sonst (Ort weg, neuer Raum) auf den ersten; nach dem Stadtplan wieder auf seinen Knopf */
function fokus(){
  if(W.zurueck){const k=$(W.zurueck);W.zurueck=null;if(k)return k.focus()}
  const orte=$$('#spl [data-id]:not(.fort)'),o=orte.find(g=>g.dataset.id===W.zuletzt)||orte[0];
  if(o)o.focus()}

/* Sprechblasen im Raum; danach geht es mit done weiter */
function sprich(lines,done){
  if(!lines||!lines.length){if(done)done();return}
  W.busy=true;
  if($('.ov2.notizbuch'))return later(()=>sprich(lines,done),200); // bei offenem Notizbuch beginnt die Sprechblase erst nach dem Schließen
  dialog(panel(),lines,()=>{setHTML(panel(),'');W.busy=false;if(done)done()})}

/* „Notiert“-Hinweis: Die ersten drei Einträge groß und länger, der Notizbuch-Knopf pulsiert (falls es ihn gibt); danach nur kurz.
   Er erscheint in der festen Live-Region #notizen (liegt seit dem Aufbau der Welt im Dokument, so liest ein Vorlesegerät den neuen Inhalt zuverlässig vor).
   Ein neuer Hinweis ersetzt den alten, sie stapeln sich nie. */
let notizZeit=0,pulsZeit=0;
const notiere=text=>melde('📝 Notiert',esc(text));
/* titel ist Text, inhalt fertiges, schon maskiertes HTML */
function melde(titel,inhalt){
  const gross=WELT.zaehle(W.z,'eintraege')<=3,box=$('#notizen');
  speichere();
  if(box)setHTML(box,`<div class="notiz${gross?' gross':''}"><b>${esc(titel)}</b><span>${inhalt}</span></div>`);
  clearTimeout(notizZeit);clearTimeout(pulsZeit);
  const nb=$('#nbbtn');if(nb){nb.classList.add('puls');pulsZeit=later(()=>nb.classList.remove('puls'),gross?4000:1200)}
  notizZeit=later(()=>{if(box)setHTML(box,'')},gross?4000:1800)}
/* Wissen zu Ende gelesen: Flagge setzen, Eintrag im Notizbuch melden */
function notiereWissen(id){
  WELT.gelesen(W.z,id);speichere();
  const w=KATALOG.wissen[id];if(w)notiere(w.text)}
/* Versteckter Nussknacker: Beim ersten Fund kommt „Nussknacker gefunden: n von N“ in die feste Live-Region, mit dem neuen Instrument (Bild und Name)
   oder dem Wissen, das nach dem Lesen als gelesen gilt (Zusatzwissen oder Tipp). Wurde das Wissen beim ersten Mal abgebrochen, kommt es beim nächsten Antippen
   wie ein gewöhnlicher Eintrag nach. Das zweite Antippen danach (wiederholt) meldet nichts: kein zweiter Zähler, keine zweite Belohnung. */
function fund(r){
  const l=r.lohn||{};
  if(r.wissen)WELT.gelesen(W.z,r.wissen);
  const w=r.wissen&&KATALOG.wissen[r.wissen],i=l.art==='instrument'&&KATALOG.instrumente&&KATALOG.instrumente[l.id];
  if(!r.erstfund){if(w)notiere(w.text);else speichere();return}
  const n=WELT.nussknacker(W.z,RAEUME);
  melde(`Nussknacker gefunden: ${n.gefunden} von ${n.gesamt}`,i?`<span class="neuinstr"><img src="${esc(i.bild)}" alt="">Neues Instrument: ${esc(i.name)}</span>`:w?`📝 Notiert: ${esc(w.text)}`:'')}
/* Ob eine Datei (Summen-Ton) im Projekt liegt, wird einmal je Datei geprüft (ein Byte, nur vom eigenen Server oder aus dem Speicher); fehlt sie, gibt es keinen Knopf.
   Notizbuch und Rätsel „Welches Stück passt?“ teilen die Prüfung: summenPruefungen merkt sich je Datei das Versprechen (Promise auf true, wenn sie da ist). */
const summenPruefungen=new Map();
const summenPruefung=c=>{
  if(!summenPruefungen.has(c))summenPruefungen.set(c,fetch('audio/'+c+'.mp3?v=2',{headers:{Range:'bytes=0-0'}}).then(r=>{if(r.body)r.body.cancel();return r.ok}).catch(()=>false));
  return summenPruefungen.get(c)};
/* In jedem Platzhalter <span data-summen="Datei"> unterhalb von wurzel erscheint der Summen-Knopf, sobald die Datei da ist. */
function summenZeigen(wurzel){
  wurzel.querySelectorAll('[data-summen]').forEach(sp=>{
    const c=sp.dataset.summen;
    summenPruefung(c).then(da=>{if(!sp.isConnected||sp.querySelector('[data-clip]'))return;setHTML(sp,da?clipBtn(esc(c),'🎶 Ich summe es'):'')})})}
/* ---------- Notizbuch ----------
   Aufgeschlagenes Buch (img/ui/notizbuch-offen.jpg): Der Inhalt steht auf den beiden Seiten (querformat) oder auf einer (hochkant), die Reiter sind Lesezeichen
   am Buchrand, vor und zurück blättert. Fenster über dem Spiel mit den Reitern Melodien, Gelernt, Fragen. Immer erreichbar, auch im Rätsel und im Gespräch.
   Die Seite dahinter ist gesperrt (inert), ein laufendes Gespräch wird angehalten, Escape schließt (und geht nie an die Seite weiter),
   die Pfeiltasten wechseln die Reiter, Tab läuft im Kreis. Wird das Spiel verlassen, räumt ein Wächter das Fenster weg. */
function notizbuch(tab='melodien'){
  if($('.ov2.notizbuch'))return;

  const g=gen,nb=WELT.notizbuch(W.z,KATALOG,RAEUME),play=$('.play'),t=talk,pz=$('#pz');
  const pausiert=!!t&&!(pz&&pz.getAttribute('aria-label')==='Fortsetzen'); // eine schon angehaltene Sprechblase bleibt auch danach angehalten
  if(pausiert)t.pause();
  const ov=document.createElement('div');
  ov.className='ov2 notizbuch';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Notizbuch');ov.tabIndex=-1;
  /* Anhören und Summen im Notizbuch: die Marke läuft im Notenbild der Melodie mit (der Klang selbst kommt aus clip in app.js) */
  ov.addEventListener('click',e=>{const b=e.target.closest('[data-clip]'),m=b&&b.closest('.mel');if(m)mitlesen(m.querySelector('svg.noten'),'audio/'+b.dataset.clip+'.mp3')});
  const nbl=typeof WELT.notenblaetter==='function'?(()=>{try{return WELT.notenblaetter(W.z,RAEUME,KOMBI,KATALOG,GEGENSTAENDE)||[]}catch(e){console.error(e);return[]}})():null;
  nb.notenblaetter=nbl||[];if(!Array.isArray(nb.instrumente))nb.instrumente=[];
  const REITER=[['gelernt','📖','Gelernt'],['melodien','🎵','Melodien'],['instrumente','🎻','Instrumente'],...(nbl?[['notenblaetter','📜','Notenblätter']]:[]),['fragen','❓','Fragen']],IDS=REITER.map(r=>r[0]);
  const imRaetsel=!!$('.world.raetsel:not(.nachhoeren)'); // solange ein Rätsel offen ist, gibt es bei den Melodien kein Anhören (Notenbild, Fundort und Summen bleiben); am Notenpult schon (nachhoeren)
  const bild=m=>{try{return notenbild(m.noten,m.takt,m.name)}catch(e){console.error(e);return ''}}; // ein beschädigter Eintrag darf das Notizbuch nicht lahmlegen
  /* Kopf des Reiters „Gelernt“: versteckte Nussknacker (n von N) und die gefundenen Instrumente als kleine Bilder (der Reiter „Orchester“ kommt später) */
  const sammlung=()=>{
    const n=nb.nussknacker;
    return n&&n.gesamt?`<div class="sammlung"><span class="nzahl"><img src="img/fig/nuss.webp" alt="">Nussknacker ${n.gefunden} von ${n.gesamt}</span></div>`:''};
  /* Einträge je Abschnitt (jeder ein Stück HTML) und wie viele auf eine Seite passen; ein leerer Abschnitt hat eine Seite mit einem Satz */
  const eintraege={
    /* K26: Klänge gehören an ihren Ort; im Notizbuch je Melodie nur Notenbild und „Ich summe es“. „Spielen mit …“ (spielbarMit, mittippenMit) zeigt die
       Ansicht erst mit A23, wenn es auch klingt: eine stumme Anzeige verwirrte ein Kind mehr, als sie hilft. */
    melodien:()=>nb.melodien.map(m=>`<div class="mel"><b>${esc(m.titel)}</b><div class="zeile">${bild(m)}<div class="row2">${m.summen?`<span data-summen="${esc(m.summen)}"><span class="btn sm alt platzhalter" aria-hidden="true">🎶 Ich summe es</span></span>`:''}${(m.spielbarMit||[]).map(x=>`<button class="btn sm alt" data-spiel="${esc(x.id)}" data-mel="${esc(m.id)}">🎼 Spielen: ${esc(x.name)}</button>`).join('')}${(m.mittippenMit||[]).map(x=>`<button class="btn sm alt" data-tipp="${esc(x.id)}" data-mel="${esc(m.id)}">🥁 Mittippen: ${esc(x.name)}</button>`).join('')}</div></div></div>`),
    gelernt:()=>nb.gelernt.map(x=>`<li>${esc(x.text)}${x.tipp?' <small class="marke tipp" role="img" aria-label="Tipp">💡 Tipp</small>':x.zusatz?' <small class="marke" role="img" aria-label="Zusatz">Zusatz</small>':''}</li>`),
    instrumente:()=>nb.instrumente.map(x=>`<div class="ins"><img src="${esc(x.bild)}" alt=""><b>${esc(x.name)}</b>${typeof x.klang==='string'&&/^audio\/.+\.mp3$/.test(x.klang)?`<button class="btn sm alt" data-clip="${esc(x.klang.slice(6,-4))}" aria-label="${esc(x.name)} anhören">🔊 Anhören</button>`:''}</div>`),
    notenblaetter:()=>nb.notenblaetter.map(x=>`<div class="mel blatt" data-blatt="${esc(x.id)}"><b>${esc(x.benannt&&KATALOG.melodien[x.melodie]?KATALOG.melodien[x.melodie].name:'Notenblatt')}</b><div class="zeile">${x.noten?notenbildVon(x.noten):''}<div class="row2">${x.summen?`<button class="btn sm alt" data-nbsummen="${esc(x.summen)}">🎶 Ich summe es</button>`:''}</div></div><p class="note wo">${esc(woText(x.wo))}</p></div>`),
    fragen:()=>nb.fragen.map(q=>`<li>${esc(q.text)}</li>`)};
  const LEER={melodien:'Noch keine Melodie notiert. Hör dich in der Stadt um!',gelernt:'Noch nichts notiert.',instrumente:'Noch kein Instrument gefunden. Vielleicht versteckt sich irgendwo ein Nussknacker?',notenblaetter:'Noch kein Notenblatt gefunden.',fragen:'Gerade keine offenen Fragen. Schau dich weiter um!'};
  const LISTE={gelernt:'gel',fragen:'gel'};
  const kopfVon=id=>`<h3 class="abschnitt">${esc(REITER.find(r=>r[0]===id)[2])}</h3>`;
  /* Seiten nach Maß: Die Einträge eines Abschnitts füllen eine Seite, bis sie voll ist (gemessen an einer unsichtbaren Seite in der Größe der echten);
     die erste Seite trägt die Überschrift, bei Gelernt dazu den Nussknacker-Zähler. Ein Eintrag, der allein zu groß ist, bekommt eine eigene Seite. */
  const seiten=messer=>{const out=[];
    const seite=(id,erste,teile)=>(erste?kopfVon(id)+(id==='gelernt'?sammlung():''):'')+(LISTE[id]?`<ul class="${LISTE[id]}">${teile.join('')}</ul>`:teile.join(''));
    const passt=html=>{if(!messer)return true;setHTML(messer,html);return messer.scrollHeight<=messer.clientHeight+1};
    for(const id of IDS){const e=eintraege[id]();
      if(!e.length){out.push({id,html:seite(id,true,[])+`<p class="note">${LEER[id]}</p>`});continue}
      const kopfAllein=!passt(seite(id,true,[e[0]])); // schon der erste Eintrag passt nicht unter die Überschrift: sie bekommt eine eigene Seite
      if(kopfAllein)out.push({id,html:seite(id,true,[])});
      seitenAufteilen(e,(teile,erste)=>passt(seite(id,erste&&!kopfAllein,teile))).forEach((teile,i)=>out.push({id,html:seite(id,i===0&&!kopfAllein,teile)}))}
    if(messer)setHTML(messer,'');
    return out};
  /* Ansichten: im Querformat eine Doppelseite (zwei Seiten desselben Abschnitts), im Hochformat eine Seite */
  const doppel=()=>!(typeof matchMedia==='function'&&matchMedia('(orientation:portrait)').matches);
  const ansichtenAus=S=>{const d=doppel()?2:1,out=[];for(const id of IDS){const a=S.filter(x=>x.id===id);for(let k=0;k<a.length;k+=d)out.push({id,seiten:a.slice(k,k+d)})}return out};
  /* Über der Karte: ihr Knopf #knb hat das Fenster geöffnet, das Fenster darunter ist gesperrt, solange das Notizbuch offen ist */
  const unten=[...document.querySelectorAll('.ov2')],knb=document.querySelector('.ov2.karte #knb'),warInert=!!(play&&play.inert);
  unten.forEach(x=>x.inert=true);
  let wache=0,ab=()=>{},spielte=false;
  const zu=()=>{
    clearInterval(wache);ab();document.removeEventListener('keydown',taste,true);removeEventListener('resize',drehen);ov.remove();
    unten.forEach(x=>x.inert=false);if(play)play.inert=warInert;
    if(g!==gen)return; // das Spiel wurde verlassen: nichts mehr anfassen
    stopClip();
    if(pausiert&&talk===t)spielte?t.replay():t.toggle(); // nach einem Klang im Fenster ist die Stimme weg: die Zeile beginnt neu
    const b=knb&&knb.isConnected?knb:$('#nbbtn');if(b)b.focus()};
  let A=[],pos=0,SEITEN=null;
  /* Spielen und Mittippen mit gesammelten Instrumenten (A23): das Notizbuch schließt, das Spielfenster öffnet */
  ov.addEventListener('click',e=>{const b=e.target.closest('[data-spiel],[data-tipp]');if(!b)return;const art=b.dataset.spiel?'melodie':'takt',ins=b.dataset.spiel||b.dataset.tipp,mel=b.dataset.mel;zu();spielFenster(art,ins,mel)});
  /* Summen eines Notenblatts: die Summen-Fassung, die Marke läuft im Notenbild des Blatts mit */
  ov.addEventListener('click',e=>{const b=e.target.closest('[data-nbsummen]');if(!b)return;spielte=true;const m=b.dataset.nbsummen;melodieKlang(m,'summen',b);mitlesen(b.closest('.mel').querySelector('svg.noten'),klangQuellen(KATALOG.melodien[m],'summen')[0])});
  /* Rahmen (Kopf, Lesezeichen, Blättern) nur einmal; danach wechseln nur Seiten und Zustände. So bleiben die Knöpfe dieselben Elemente, und ein schneller
     zweiter Tipp auf „Seite weiter“ zählt (der Doppelklick-Schutz verwirft sonst Tipps auf eben ersetzte Knöpfe). */
  const zeichne=(n,richtung=0,neuPos=null)=>{
    A=ansichtenAus(SEITEN||seiten(null));pos=neuPos!=null?Math.max(0,Math.min(A.length-1,neuPos)):Math.max(0,A.findIndex(a=>a.id===n));
    const a=A[pos],akt=a.id;
    if(!ov.querySelector('.mbox.buch')){
      setHTML(ov,`<div class="mbox buch"><div class="kopf"><div class="q">Notizbuch</div><button class="btn sm alt stempel" id="nbzu" aria-label="Notizbuch schließen">✕ Schließen</button></div><div class="reiter lesezeichen" role="tablist" aria-label="Teile des Notizbuchs">${REITER.map(([id,e,name])=>`<button class="btn sm lz alt" role="tab" id="nbt-${id}" aria-selected="false" aria-controls="nbp" data-t="${id}"><span aria-hidden="true">${e}</span> <span class="lzname">${name}</span>${nb[id]&&nb[id].length?' ('+nb[id].length+')':''}</button>`).join('')}</div><div class="buchbild"><div class="nbinhalt seiten" role="tabpanel" id="nbp" tabindex="0"></div></div><div class="blaettern"><button class="btn sm alt" id="nbzur" aria-label="Seite zurück">◀</button><span class="seitenzahl" aria-live="polite"></span><button class="btn sm alt" id="nbvor" aria-label="Seite weiter">▶</button></div></div>`);
      ov.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>wechsle(b.dataset.t));
      ov.querySelector('#nbzu').onclick=zu;
      ov.querySelector('#nbzur').onclick=()=>blaettere(-1);
      ov.querySelector('#nbvor').onclick=()=>blaettere(1);
      const p=ov.querySelector('#nbp');let x0=null;
      p.onpointerdown=e=>{x0=e.target.closest('button')?null:e.clientX};
      p.onpointerup=e=>{if(x0==null)return;const dx=e.clientX-x0;x0=null;if(Math.abs(dx)>50)blaettere(dx<0?1:-1)}}
    ov.querySelectorAll('[data-t]').forEach(b=>{const an=b.dataset.t===akt;b.setAttribute('aria-selected',String(an));b.classList.toggle('alt',!an)});
    ov.querySelector('.buchbild').classList.toggle('einzeln',!doppel());
    const p=ov.querySelector('#nbp');
    p.className=`nbinhalt seiten${doppel()?' doppel':''}`;void p.offsetWidth;
    if(richtung&&!ruhig())p.classList.add(richtung>0?'vor':'zurueck');
    p.setAttribute('aria-labelledby','nbt-'+akt);
    setHTML(p,a.seiten.map(x=>`<div class="seite">${x.html}</div>`).join(''));
    ov.querySelector('.seitenzahl').textContent=`Seite ${pos+1} von ${A.length}`;
    ov.querySelector('#nbzur').disabled=pos===0;ov.querySelector('#nbvor').disabled=pos>=A.length-1;
    summenZeigen(ov);
    /* Beim ersten Zeichnen (und nach dem Drehen) die Seiten nach Maß legen: an einer unsichtbaren Seite messen und neu zeichnen */
    if(!SEITEN){const sp=ov.querySelector('#nbp'),s0=sp.querySelector('.seite');
      if(s0&&sp.clientHeight>40){const m=document.createElement('div');m.className='seite messen';m.setAttribute('aria-hidden','true');
        m.style.cssText=`position:absolute;visibility:hidden;left:0;top:0;width:${(doppel()?sp.clientWidth/2-2:sp.clientWidth)}px;height:${Math.min(sp.clientHeight,s0.getBoundingClientRect().height)}px;overflow:hidden`;
        sp.appendChild(m);SEITEN=seiten(m);m.remove();const id=A[pos].id;zeichne(id,0)}}};
  const wechsle=n=>{zeichne(n);ov.querySelector('[data-t="'+n+'"]').focus()};
  /* Umblättern: Pfeile, Wischen, Tastatur (links, rechts, Bild auf und ab); der Fokus bleibt auf dem Knopf oder springt auf die Seite */
  const blaettere=d=>{const ziel=pos+d;if(ziel<0||ziel>=A.length)return;const f=document.activeElement&&document.activeElement.id;zeichne(null,d,ziel);
    const b=f&&ov.querySelector('#'+f);(b&&!b.disabled?b:ov.querySelector('#nbp')).focus()};
  /* Während das Fenster offen ist, erreicht keine Taste die Seite dahinter (Gespräch, Rätsel, Spiele hören auf document.onkeydown); die Pfeiltasten gehören den Reitern */
  function taste(e){
    if(e.key==='Tab'||e.key==='Escape')return; // das macht tabFalle
    const r=e.target.closest&&e.target.closest('[role="tab"]'),n=r&&reiterWeiter(IDS,r.dataset.t,e.key);
    if(n){e.preventDefault();wechsle(n)}
    else if(!r&&(e.key==='ArrowRight'||e.key==='PageDown')){e.preventDefault();blaettere(1)}
    else if(!r&&(e.key==='ArrowLeft'||e.key==='PageUp')){e.preventDefault();blaettere(-1)}
    e.stopPropagation()}
  /* Drehen: die Seiten neu legen (Querformat doppelt, Hochformat einzeln), der Abschnitt bleibt */
  const drehen=()=>{if(ov.isConnected&&A[pos]){SEITEN=null;zeichne(A[pos].id)}};addEventListener('resize',drehen);
  ov.addEventListener('click',e=>{if(e.target.closest('[data-clip]'))spielte=true});
  ab=tabFalle(ov,zu);
  document.addEventListener('keydown',taste,true); // nach tabFalle angemeldet: Tab und Escape sind dort schon erledigt
  if(play)play.inert=true;
  document.body.appendChild(ov);
  wache=setInterval(()=>{if(g!==gen||!ov.isConnected)zu()},250);
  zeichne(IDS.includes(tab)?tab:'melodien');
  ov.querySelector('[aria-selected="true"]').focus()}
/* ---------- Klänge mit Rückfall (A17) ---------- */
/* Klangquellen in Reihenfolge: zuerst die Fassung aus der Klangwerkstatt (KATALOG.melodien[m].klang[fassung], ein Pfad unter audio/), dann die bisherigen Klänge
   (für summen die Summen-Datei, dann der Ausschnitt; sonst der Ausschnitt). Liefert Pfade relativ zur Seite. (rein, in Node testbar) */
function klangQuellen(mel,fassung){
  if(!mel)return[];
  const a=[],k=mel.klang&&typeof mel.klang[fassung]==='string'?mel.klang[fassung]:null;
  if(k)a.push(k);
  if(fassung==='summen'&&mel.summen)a.push('audio/'+mel.summen+'.mp3');
  if(mel.ausschnitt)a.push('audio/'+mel.ausschnitt+'.mp3');
  return[...new Set(a)]}
/* Spielt die erste Quelle, die sich laden lässt; schlägt eine fehl (404, Fehler), kommt ohne Hänger die nächste. Bei Ton aus nichts.
   Gibt die gewählte Quelle zurück (für Tests über mu.src sichtbar). */
let klangNr=0;
function spieleKlang(quellen,knopf){
  if(P.mute||!quellen||!quellen.length)return;
  stopVoice();stopClip();stoppZurueck();
  const nr=++klangNr,g=gen;let i=0,versuch=0;
  /* Fehler und abgelehntes play() melden denselben Fehlschlag: weiter nur einmal je Versuch und nur, solange die Quelle noch gilt */
  const naechste=()=>{
    if(nr!==klangNr||g!==gen||i>=quellen.length){mu.onerror=null;return}
    const q=quellen[i++],v=++versuch,fehl=()=>{if(v===versuch&&nr===klangNr&&decodeURI(mu.src).endsWith(q))naechste()};
    mu.onerror=fehl;
    mu.src=q;const pr=mu.play();if(pr&&pr.catch)pr.catch(e=>{if(e&&e.name!=='AbortError')fehl()})};
  naechste();stoppKnopf(knopf)}
const melodieKlang=(id,fassung,knopf)=>spieleKlang(klangQuellen(KATALOG.melodien[id],fassung),knopf);

/* ---------- Stopp (Wunsch des Auftraggebers: jedes Stück lässt sich beenden) ----------
   Der Knopf, der ein Stück gestartet hat, wird zum „⏹ Stopp“, solange es klingt; ein zweiter Tipp hält es an, danach steht wieder der alte Text da.
   Startet ein Stück ohne Knopf (Hören-Ort, Klavier, Drehorgel, Vorspiel am Pult, Mittippen), erscheint ein eigener Stopp-Knopf dort, wo das Kind gerade
   ist: im obersten Fenster oder in der Szene. Esc hält den Klang an, bevor es ein Fenster schließt. Es klingt immer nur ein Stück (mu, ein Element);
   halt und laeuft erlauben auch andere Klänge (die Einzeltöne beim Nachspielen über Web Audio). */
let stoppAn=null,stoppWache=0;
const STOPP_TEXT='<span aria-hidden="true">⏹</span> Stopp';
function muLaeuft(){return!!mu.src&&!/^data:/.test(mu.src)&&!mu.paused&&!mu.ended}
/* in der Szene steht der eigene Stopp-Knopf in der Kopfleiste (dort verdeckt er keinen Ort) */
function stoppOrt(){const o=[...document.querySelectorAll('.ov2')].pop();return o?o.querySelector('.mbox')||o:$('#pknoepfe')||$('.play .hud')||$('.world')}
function stoppZurueck(){
  if(!stoppAn)return;const s=stoppAn;stoppAn=null;clearInterval(stoppWache);
  if(s.eigen){s.knopf.remove();return}
  if(!s.knopf.isConnected)return;
  setHTML(s.knopf,s.inhalt);s.knopf.classList.remove('stoppt');
  if(s.label===null)s.knopf.removeAttribute('aria-label');else s.knopf.setAttribute('aria-label',s.label)}
function klangStopp(){if(!stoppAn){stopClip();return}const s=stoppAn;stoppZurueck();s.halt()}
function stoppKnopf(knopf,halt=stopClip,laeuft=muLaeuft){
  stoppZurueck();
  if(P.mute)return;
  let eigen=false;
  if(!knopf||!knopf.isConnected||knopf.tagName!=='BUTTON'){ // ohne Startknopf (oder mit einem Behälter als Ort): ein eigener Stopp-Knopf
    const ort=knopf&&knopf.isConnected&&knopf.tagName!=='BUTTON'?knopf:stoppOrt();if(!ort)return;
    knopf=document.createElement('button');knopf.className='btn sm gold klangstopp';knopf.id='klangstopp';eigen=true;
    if(ort.classList.contains('hud')){knopf.className='hb klangstopp';const rp=ort.querySelector('#rp');ort.insertBefore(knopf,rp||null)}else ort.appendChild(knopf)}
  stoppAn={knopf,eigen,halt,laeuft,inhalt:knopf.innerHTML,label:knopf.getAttribute('aria-label')};
  setHTML(knopf,STOPP_TEXT);knopf.setAttribute('aria-label','Musik anhalten');knopf.classList.add('stoppt');
  /* zurück, sobald das Stück vorbei ist; ein eigener Knopf zieht mit, wenn sein Fenster zugeht und der Klang weiterläuft */
  let still=0;const g=gen;
  stoppWache=setInterval(()=>{
    const s=stoppAn;if(!s){clearInterval(stoppWache);return}
    if(g!==gen){stoppZurueck();return}
    if(!s.laeuft()){if(++still>=3)stoppZurueck();return}
    still=0;
    if(s.eigen&&!s.knopf.isConnected){const o=stoppOrt();if(!o)return stoppZurueck();s.knopf.className=o.classList.contains('hud')?'hb klangstopp stoppt':'btn sm gold klangstopp stoppt';o.appendChild(s.knopf)}
    else if(!s.eigen&&!s.knopf.isConnected)stoppZurueck()},200)}
/* ein Tipp auf den Stopp-Knopf hält an, bevor der Knopf seine eigentliche Aufgabe tut; Esc ebenso, bevor ein Fenster zugeht */
if(typeof document!=='undefined'){ // nur im Browser (in Node werden nur die reinen Teile geprüft)
addEventListener('click',e=>{
  const s=stoppAn,b=e.target&&e.target.closest&&e.target.closest('button');
  if(!s||!b||b!==s.knopf)return;
  e.preventDefault();e.stopImmediatePropagation();klangStopp()},true);
addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  const an=stoppAn?stoppAn.laeuft():muLaeuft();if(!an)return;
  e.preventDefault();e.stopImmediatePropagation();klangStopp()},true);
/* die Anhören-Knöpfe (data-clip, Klang aus app.js) werden ebenso zum Stopp */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-clip]');if(b&&!P.mute)stoppKnopf(b)});}

/* ---------- Mitlaufende Noten (A19) ----------
   Während eine Fassung klingt, läuft im Notenbild eine Marke mit und die klingende Note leuchtet. Die Zeiten liefert die Klangwerkstatt je Datei
   (audio/stuecke/zeiten.json: dateien[<pfad ab audio/stuecke/>].melodie[i] mit t und d in Sekunden je Katalognote). Der Takt hängt an mu.currentTime
   (requestAnimationFrame), nicht an einer eigenen Uhr. Vor der ersten Note (Einleitung) steht die Marke am Anfang, nach der letzten (die Melodie geht
   weiter) am Ende mit „… und so geht es weiter“. Pause, Ende, ein anderer Klang oder ein geschlossenes Bild setzen sie zurück. Fehlt die Datei oder ihr
   Eintrag (Rückfallklang), läuft keine Marke. Bei Ton aus läuft die Marke stumm mit derselben Zeitreihe (Uhr ab dem Start), damit die Form der
   Melodie sichtbar bleibt; bei reduzierter Bewegung springt sie von Note zu Note statt zu gleiten. */
let ZEITEN=null,zeitenLaden=null;
function zeitenHolen(){
  if(zeitenLaden)return zeitenLaden;
  zeitenLaden=typeof fetch!=='function'?Promise.resolve(null):fetch('audio/stuecke/zeiten.json').then(x=>x.ok?x.json():null).then(j=>{ZEITEN=j&&j.dateien?j:null;return ZEITEN}).catch(()=>null);
  return zeitenLaden}
const zeitenSchluessel=src=>{const m=/audio\/stuecke\/([^?#]+)/.exec(decodeURI(String(src||'')));return m?m[1]:null};
/* Wo steht die Marke zur Zeit t? (rein, in Node testbar) {phase:'vor'|'in'|'nach', i: Note, anteil: 0..1 bis zur nächsten} */
function markeBei(mel,t){
  if(!Array.isArray(mel)||!mel.length||!Number.isFinite(t))return null;
  if(t<mel[0].t)return{phase:'vor',i:0,anteil:0};
  const letzte=mel[mel.length-1];
  if(t>=letzte.t+letzte.d)return{phase:'nach',i:mel.length-1,anteil:1};
  let i=0;while(i<mel.length-1&&t>=mel[i+1].t)i++;
  const bis=i<mel.length-1?mel[i+1].t:letzte.t+letzte.d;
  return{phase:'in',i,anteil:Math.max(0,Math.min(1,(t-mel[i].t)/((bis-mel[i].t)||1)))}}
let mitNr=0;
function mitlesen(svg,quelle){
  const nr=++mitNr,g=gen;
  if(!svg)return;
  zeitenHolen().then(()=>{
    if(nr!==mitNr||g!==gen||!ZEITEN||!svg.isConnected)return;
    const noten=[...svg.querySelectorAll('ellipse.n')];if(!noten.length)return;
    const xs=noten.map(e=>+e.getAttribute('cx')),vb=svg.viewBox.baseVal;
    let m=svg.querySelector('.marke');
    if(!m){m=document.createElementNS('http://www.w3.org/2000/svg','line');m.setAttribute('class','marke');m.setAttribute('y1','3');m.setAttribute('y2',String((vb&&vb.height||40)-3));svg.appendChild(m)}
    let w=svg.querySelector('.weiter');
    if(!w){w=document.createElementNS('http://www.w3.org/2000/svg','text');w.setAttribute('class','weiter');w.setAttribute('text-anchor','end');w.setAttribute('x',String((vb&&vb.width||100)-3));w.setAttribute('y','39');w.textContent='… und so geht es weiter';svg.appendChild(w)}
    const stumm=!!P.mute,start=performance.now(),key=stumm?zeitenSchluessel(quelle):null;
    const zuruecksetzen=()=>{noten.forEach(e=>e.classList.remove('klingt'));svg.classList.remove('mitlesen','weiterhin');m.setAttribute('x1',xs[0]-4);m.setAttribute('x2',xs[0]-4)};
    const schritt=()=>{
      if(nr!==mitNr||g!==gen||!svg.isConnected){if(svg.isConnected)zuruecksetzen();return}
      const k=stumm?key:zeitenSchluessel(mu.currentSrc||mu.src),e=k&&ZEITEN.dateien[k];
      const laeuft=stumm?true:!mu.paused&&!mu.ended;
      if(!e||!laeuft){zuruecksetzen();if(stumm||!e)return;return requestAnimationFrame(schritt)}
      /* zeiten.json kann mehr oder weniger Noten kennen als das Bild zeigt (der Katalog wächst mit kern): Zuordnung über den Index, nur so viele wie im Bild */
      const mel=e.melodie.slice(0,noten.length),t=stumm?(performance.now()-start)/1000:mu.currentTime,b=markeBei(mel,t);
      if(!mel.length){zuruecksetzen();return}
      if(stumm&&b&&b.phase==='nach'&&t>mel[mel.length-1].t+mel[mel.length-1].d+1.5)return zuruecksetzen();
      svg.classList.add('mitlesen');
      noten.forEach((n,j)=>n.classList.toggle('klingt',!!b&&b.phase==='in'&&j===b.i));
      const x=!b?xs[0]-4:b.phase==='vor'?xs[0]-4:b.phase==='nach'?xs[xs.length-1]+4:ruhig()?xs[b.i]:xs[b.i]+((b.i<xs.length-1?xs[b.i+1]:xs[b.i]+8)-xs[b.i])*b.anteil;
      m.setAttribute('x1',x.toFixed(2));m.setAttribute('x2',x.toFixed(2));
      svg.classList.toggle('weiterhin',!!b&&b.phase==='nach');
      requestAnimationFrame(schritt)};
    requestAnimationFrame(schritt)})}
/* Taktspiel beim Drehorgelspieler (K27, B18): neben dem Gespräch der Zielkreis „Im Takt drehen“ mit Einzählen und laufenden Punkten (taktSpiel); die Musik setzt
   nach dem Einzählen ein, ohne Scheitern. Es verschwindet mit dem Gespräch. */
function taktKnopf(m,quelle){
  const welt=$('.world');if(!welt||$('#taktspiel'))return;
  const klein=matchMedia('(max-height:480px)').matches; // Telefon quer: erst nur ein Knopf, damit das Gespräch frei bleibt
  const el=document.createElement('div');el.id='taktspiel';el.className='tzwelt'+(klein?' klein':'');el.setAttribute('role','group');el.setAttribute('aria-label','Im Takt drehen');welt.appendChild(el);
  const anz=document.createElement('p');anz.id='taktanz';anz.className='note tz-stand';anz.setAttribute('aria-live','polite');
  const host=document.createElement('div');host.className='tz-innen';el.append(host,anz);
  const g=gen,t=taktSpiel(host,{quelle,schluessel:zeitenSchluessel(quelle),takt:m.takt,stand:anz,kreisId:'taktknopf',kreisText:'Im Takt drehen (Leertaste)',kreisZeichen:'🔄',auto:!klein});
  if(klein){
    const auf=document.createElement('button');auf.type='button';auf.className='btn gold tz-oeffne';auf.id='taktoeffne';auf.textContent='🔄 Im Takt drehen';
    const zu=document.createElement('button');zu.type='button';zu.className='btn sm alt tz-zurueck';zu.dataset.tz='zurueck';zu.textContent='↩ Zurück zum Gespräch';
    el.append(auf,zu);
    auf.onclick=()=>{el.classList.add('offen');if(t.erklaert())t.start();else t.los().focus()};
    zu.onclick=()=>{t.stopp();el.classList.remove('offen');auf.focus()}}
  spielIndex();
  const taste=e=>{if(e.key!==' '||!$('#taktspiel')||document.querySelector('.ov2'))return;const z=e.target;if(z&&z.closest&&z.closest('button,input,select,textarea,[role="dialog"]'))return;e.preventDefault();e.stopImmediatePropagation();t.tippe()};
  document.addEventListener('keydown',taste,true);
  el.ende=()=>{t.stopp();document.removeEventListener('keydown',taste,true)};
  const weg=()=>{if(!el.isConnected){t.stopp();document.removeEventListener('keydown',taste,true);return}if(g!==gen||!$('.play[data-mode="talk"], #p.gesp')){t.stopp();document.removeEventListener('keydown',taste,true);el.remove();return}later(weg,400)};later(weg,800)}
function notenzeile(m,quelle){
  const welt=$('.world');if(!welt)return;
  let z=$('#notenzeile');if(!z){z=document.createElement('div');z.id='notenzeile';z.className='notenzeile';z.setAttribute('aria-hidden','true');welt.appendChild(z)}
  setHTML(z,notenbildVon({noten:m.noten,takt:m.takt}));
  const g=gen;mitlesen(z.querySelector('svg.noten'),quelle);const nr=mitNr;
  /* weg, sobald ein anderer Klang mitläuft, das Spiel wechselt oder die Melodie vorbei ist */
  const weg=()=>{if(!z.isConnected)return;
    if(g!==gen||nr!==mitNr||(!P.mute&&(mu.paused||mu.ended))||(P.mute&&!z.querySelector('svg.mitlesen')))return z.remove();
    later(weg,500)};
  later(weg,2000)}
/* Hören-Ort: die Melodie spielt in der Fassung des Orts (bei Ton aus nicht von selbst), beim ersten Mal erzählt die Erzählerin und danach kommt der Hinweis.
   Wird das Spiel mitten in der Erzählung verlassen, läuft die Rückmeldung nicht mehr (gen); der Hörstand (gehoert:) ist schon gespeichert. */
function hoeren(r,weiter,fassung){
  const m=KATALOG.melodien[r.melodie];
  /* Hat das Kind die Melodie schon notiert, zeigt eine kleine Notenzeile, was erklingt (mitlaufend) */
  if(m&&W.z.flaggen['notiert:'+r.melodie]&&Array.isArray(m.noten))notenzeile(m,klangQuellen(m,fassung||'orchester')[0]);
  /* die Fassung des Orts (K22a: Spieluhr und Musikdose spieluhr, sonst orchester); fehlt die Datei, der Ausschnitt */
  if(m&&!P.mute)melodieKlang(r.melodie,fassung||'orchester');
  /* Die Flagge notiert:<id> steht erst beim Hinweis: Wurde das Spiel mitten in der Erzählung verlassen, kommt er beim nächsten Antippen nach. */
  const flagge='notiert:'+r.melodie;
  sprich(r.lines,()=>{
    if(m&&(r.erstmals||!W.z.flaggen[flagge])){W.z.flaggen[flagge]=true;notiere((W.z.flaggen['kennt:'+r.melodie]?m.name+' '+m.fundort:'Eine Melodie '+m.fundort)+'. Die Noten stehen im Notizbuch.')}
    weiter()})}

/* Gespräch: Knoten sprechen, dann die Antworten als Knöpfe. Ziffern wählen, „Gespräch beenden“ geht immer.
   Die gewählte Antwort bleibt kurz stehen, danach folgt der nächste Knoten. Ein Knoten mit Wissen meldet es nach dem letzten Satz. */
function gespraech(r){
  const o=r.ort,g=gen;
  /* Nach dem Gespräch: Auftritte zurücknehmen (wer abbricht, sieht die Figur wieder und kann neu beginnen), Orte, Leiste und Knöpfe nach den Flaggen.
     Die Leiste erst jetzt: Eine Gabe (der Stadtplan) kommt mit der Antwort in die Tasche, erscheint aber erst, wenn die Zeilen dazu gelesen sind. */
  const ende=()=>{
    if(g!==gen)return;
    document.onkeydown=null;panel().classList.remove('gesp');setHTML(panel(),'');cast(null);sprecherZeigen(null);mode('task');W.busy=false;
    W.gespraech=null;W.fort.clear();W.pipSzene=false;zeichneOrte();zeichneLeiste();knoepfe();pruefeEnde()};
  if(!r.knoten)return ende();
  /* Auftritt beim Erreichen eines Knotens: die Figur blendet aus (Überblendung in welt.css), Pip erscheint */
  const auftritt=kid=>{
    const k=WELT.key(W.z.raum,o),a=AUFTRITT[k];
    if(!a||a.knoten!==kid)return;
    if(a.fort){W.fort.add(k);const f=$(`#spl [data-id="${o}"]`);if(f){f.classList.add('fort');f.setAttribute('tabindex','-1');f.setAttribute('aria-hidden','true')}}
    if(a.pip){W.pipSzene=true;knoepfe()}};
  const zeige=kid=>{
    const k=WELT.knoten(W.z,RAEUME,o,kid);
    W.gespraech={ort:o,knoten:kid}; // der laufende Knoten (für Auftritte und Tests)
    auftritt(kid);
    if(Array.isArray(k.leuchtet))aufleuchten(k.leuchtet);
    /* K27: ein Knoten mit takt spielt die Melodie in dieser Fassung (das Taktspiel kommt mit A23); ist sie notiert, läuft die kleine Notenzeile mit.
       zeigt: nach dem Geschenk leuchtet der Notizbuch-Knopf und öffnet die Seite der Instrumente. */
    if(k.takt&&KATALOG.melodien[k.takt.melodie]){const m=KATALOG.melodien[k.takt.melodie];taktKnopf(m,klangQuellen(m,k.takt.fassung)[0])}
    if(k.zeigt==='notizbuch:instrumente'){W.nbSeite='instrumente';aufleuchten(['notizbuch'])}
    if(k.zeigt==='tasche')aufleuchten(['tasche']); // das Geschenk steckt in der Tasche (K33c)
    if(k.vorspiel)vorspielen(k.vorspiel,null); // K28b: jemand spielt die Melodie auf seinem Instrument (eigener Stopp-Knopf)
    sprich(k.lines,()=>{
      if(g!==gen)return;
      if(k.wissen)notiereWissen(k.wissen);
      antworten(kid,k)})};
  const antworten=(kid,k)=>{
    if(g!==gen)return;
    W.busy=true;
    const box=panel(),opt=k.optionen;
    box.classList.add('gesp');
    const [w0,t0]=k.lines&&k.lines.length?split(k.lines[k.lines.length-1]):['',''];
    const frage=t0?`Antworten auf ${(WHO[w0]||['',''])[1]?(WHO[w0][1]+': '):''}„${t0}“`:'Antworten';
    /* Wer zuletzt gesprochen hat, bleibt da, solange die Antworten stehen: rundes Bild und Name im Feld, die Raumfigur leuchtet (A18: keine große Figur in der Welt) */
    /* Geführte Gespräche (gefuehrt:true, die Anfangsszene) haben kein „Gespräch beenden“, und Escape beendet sie nicht (A18 mit K21) */
    const da=!!(w0&&FIG[w0]&&WHO[w0]),gefuehrt=WELT.ort(RAEUME,W.z.raum,o).gefuehrt===true;
    setHTML(box,`${da?`<div class="wer" aria-hidden="true"><img class="av" src="img/fig/${FIG[w0][0]}.webp" alt=""><b>${esc(WHO[w0][1])}</b></div>`:''}<div class="antw" role="group" aria-label="${esc(frage)}">${opt.map((a,n)=>`<button class="opt" data-i="${a.i}">${n+1}. ${esc(a.text)}</button>`).join('')}</div>${gefuehrt?'':'<button class="btn sm alt" id="gend">Gespräch beenden</button>'}<div class="du" id="du" aria-live="polite" aria-atomic="true"></div>`);
    if(da)sprecherZeigen(w0);
    let gewaehlt=false;
    const waehle=i=>{
      if(gewaehlt||g!==gen)return;
      const a=opt.find(x=>x.i===i),w=WELT.waehle(W.z,RAEUME,o,kid,i);
      if(!w.ok)return;
      gewaehlt=true;document.onkeydown=null;
      speichere();zeichneOrte();knoepfe(); // Flaggen der Antwort: Orte erscheinen oder verschwinden, Knöpfe nach pip_da und nb_da (die Leiste erst am Ende)
      box.querySelector('.antw').remove();const ge=$('#gend');if(ge)ge.remove();
      setHTML($('#du'),esc(a.text)); // die Live-Region war schon da: nur ihr Inhalt wechselt
      later(()=>{if(Number.isInteger(w.akt_ende)){ende();return aktEnde(w.akt_ende,()=>{})}if(w.ende||!w.weiter)ende();else zeige(w.weiter)},700)};
    box.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>waehle(+b.dataset.i));
    if($('#gend'))$('#gend').onclick=ende;
    document.onkeydown=e=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return;
      if(/^[1-9]$/.test(e.key)&&+e.key<=opt.length)waehle(opt[+e.key-1].i);
      else if(e.key==='Escape'&&!gefuehrt)ende();
      else if(e.key==='Tab'){ // Fokusfalle: Tab bleibt bei den Antworten, „Gespräch beenden“ und dem Notizbuch (das im Gespräch offen sein darf); das Spiel dahinter ist ohnehin gesperrt (busy)
        const nbk=$('#nbbtn'),k=[...box.querySelectorAll('button'),...(nbk&&!nbk.hidden?[nbk]:[])],n=k.length,i=k.indexOf(document.activeElement);
        if(!n)return;e.preventDefault();k[i<0?0:(i+(e.shiftKey?-1:1)+n)%n].focus()}};
    const erste=box.querySelector('[data-i]');if(erste)erste.focus()};
  /* Tschaikowskis Rat (K22): Kommt das Kind oft ohne Neues, spricht er zuerst seinen Hinweis (rat.lines), dann beginnt das Gespräch wie gewohnt */
  if(r.rat&&Array.isArray(r.rat.lines)&&r.rat.lines.length)sprich(r.rat.lines,()=>{if(g===gen)zeige(r.knoten)});
  else zeige(r.knoten)}

/* Ort und Größe des Kindes: das Sprite ist HELD_BASIS hoch gezeichnet und wird nach der Tiefe (skala) vergrößert */
/* Maßstab des aktuellen Raums (für Kind, Pip, Erwachsene und das Lauftempo) */
const raumMass=()=>massstab(W&&RAEUME[W.z.raum]?RAEUME[W.z.raum].massstab:1);
const heldTransform=(x,y)=>`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${(skala(y,raumMass())/PROPORTION.HELD_BASIS).toFixed(4)})`;
/* Bewegung: Linie entlang laufen, setze(x, y, links) zeichnet jeden Schritt */
function animiere(pts,tempo,setze,fertig){
  const g=gen,L=laenge(pts),ende=pts[pts.length-1];
  if(ruhig()||L<1){setze(ende[0],ende[1],false);return fertig()}
  const dauer=L/tempo*1000,t0=performance.now();let links=false;
  const lauf=t=>{
    if(g!==gen)return;
    const f=Math.min(1,(t-t0)/dauer),[x,y,l]=punktBei(pts,f*L);
    if(l!==null)links=l;
    setze(x,y-Math.abs(Math.sin(f*L*.6))*1.2*(f<1?1:0),links);
    if(f<1)requestAnimationFrame(lauf);else fertig()};
  requestAnimationFrame(lauf)}

/* Pip auf die Seite stellen, auf der er ins Bild passt (samt seinem Schatten) */
function pipStellen(x,y,gespiegelt){
  const p=$('#heldpip'),sch=$('#heldk .schatten');if(!p)return;
  const px=pipX(pipLinks(x,y,raumMass()),!!gespiegelt);
  pipSetzen(p,px);if(sch)sch.setAttribute('cx',px+3.05);
  pipTippStellen()}
/* Wo ein Notenblatt ist (Notizbuch, Seite Notenblätter) */
const woText=w=>!w?'':w.art==='stuecke'?`${w.anzahl} von ${w.gesamt} Stücken gefunden`:w.art==='tasche'?'In deiner Tasche':w.art==='pult'?`Liegt auf dem Notenpult${RAEUME[w.raum]?' ('+RAEUME[w.raum].titel+')':''}`:'';
/* Blickrichtung (A19): Die Bilder in img/fig und img/spieler schauen alle nach rechts (Dreiviertelansicht), der Nussknacker nach vorn (geprüft A19).
   BLICK nennt die Ausnahmen, bis kern oder medien die Blickrichtung als Datum liefern. Pip schaut zum Kind: Steht er (im Bild des Kindes) rechts von ihm,
   wird er gespiegelt. Raumfiguren schauen zum Kind (figurenBlick), das Kind beim Gespräch zur Figur (zurFigurSchauen). */
const BLICK={nuss:'vorn'};
const blickVon=bild=>BLICK[bild]||'rechts';
function pipSetzen(p,px){
  const rechts=px>0,b=+p.getAttribute('width')||6.1;
  p.setAttribute('x',rechts?-(px+b):px);
  if(rechts&&blickVon('pip')==='rechts')p.setAttribute('transform','scale(-1 1)');else p.removeAttribute('transform')}
/* Raumfiguren schauen zum Kind (gespiegelt, wenn sie sonst von ihm weg schauen); bei Figuren, die nach vorn schauen, nichts */
function figurenBlick(){
  if(!W)return;const kx=W.z.pos[0];
  for(const g of $$('#spl .sp.fig')){
    const o=RAEUME[W.z.raum].orte.find(x=>x.id===g.dataset.id),i=g.querySelector('image');if(!o||!i)continue;
    const b=blickVon(o.figur),weg=b==='rechts'?kx<o.x:b==='links'?kx>o.x:false;
    if(weg)i.setAttribute('transform','scale(-1 1)');else i.removeAttribute('transform');
    g.classList.toggle('gespiegelt',weg)}}
/* Pip als Tippziel (A19): eine unsichtbare Fläche über Pip, mindestens so groß wie eine Tippstelle, unter allen Orten und ihren Flächen
   (#piptipp liegt vor #flaechen und #spl: andere Orte gehen vor).
   Sichtbar und erreichbar nur, wenn Pip da ist (pip_da) und das Spiel frei ist; ein Tipp tut dasselbe wie der Pip-Knopf (pipFragt). */
function pipTippStellen(){
  const t=$('#piptipp'),p=$('#heldpip'),sc=$('#sc');if(!t||!p||!sc||!W)return;
  const da=!!W.z.flaggen.pip_da&&p.getAttribute('visibility')!=='hidden';
  t.setAttribute('display',da?'inline':'none');if(!da)return;
  const b=p.getBoundingClientRect(),m=sc.getScreenCTM();if(!m||!b.width)return;
  const inv=m.inverse(),a=new DOMPoint(b.left,b.top).matrixTransform(inv),c=new DOMPoint(b.right,b.bottom).matrixTransform(inv);
  const w=Math.max(tipp,c.x-a.x),h=Math.max(tipp,c.y-a.y),cx=(a.x+c.x)/2,cy=(a.y+c.y)/2,q=t.querySelector('rect');
  q.setAttribute('x',(cx-w/2).toFixed(2));q.setAttribute('y',(cy-h/2).toFixed(2));q.setAttribute('width',w.toFixed(2));q.setAttribute('height',h.toFixed(2))}
function gehe(ziel,fertig){
  const z=W.z,pts=pfad(RAEUME[z.raum].weg,z.pos,ziel);
  animiere(pts,40*raumMass(),(x,y,links)=>{ // eine größer gezeichnete Figur geht im Bild entsprechend schneller (gleiche Schrittzahl)
    const h=$('#held');if(!h)return;
    h.setAttribute('transform',heldTransform(x,y));
    $('#heldk').setAttribute('transform',links?'scale(-1 1)':'');pipStellen(x,y,links)},
  ()=>{z.pos=pts[pts.length-1].slice();figurenBlick();fertig()})}

/* Klick ins Leere (kein Ort getroffen): eine kurze, freundliche Antwort aus LEER (WELT.leer: nie dieselbe zweimal hintereinander, Pip erst ab pip_da)
   in einer kleinen Sprechblase an der Stelle. Die Figur läuft nicht hin, das Spiel bleibt frei (kein busy), die Blase fängt keine Klicks.
   Nicht, solange etwas läuft (busy: Gang, Gespräch, Rätsel) oder ein Fenster offen ist; Knöpfe und Fenster liegen ohnehin nicht in der Szene,
   und den zweiten Klick eines Doppelklicks nach dem Schließen verwirft der Wächter (klickDurchgeklickt). Der Stand wird gespeichert (zaehler.zuletzt.leer). */
let leerNr=0;
function leerWeg(){leerNr++;const b=$('#leer');if(b&&b.firstChild)setHTML(b,'')}
function leerKlick(e){
  if(!W||W.busy||$('.ov2')||$('.world.raetsel'))return;
  const r=WELT.leer(W.z,LEER,W.z.raum);speichere();
  blase(r.lines,e.clientX,e.clientY)}
/* Kleine Sprechblase an einem Bildschirmpunkt in der festen Live-Region #leer (Leerklick, Stadtplan drinnen); sie fängt keine Klicks und verschwindet nach der Lesezeit */
function blase(lines,cx,cy){
  const box=$('#leer'),welt=$('.world');
  if(!box||!welt||!lines||!lines.length)return;
  const nr=++leerNr,zeilen=lines.map(split);
  setHTML(box,`<div class="leerblase${ruhig()?'':' auf'}">${zeilen.map(([w,t])=>bubble(w,t)).join('')}</div>`);
  /* über der Stelle, sonst darunter; seitlich im Bild */
  const bl=box.firstChild,wr=welt.getBoundingClientRect(),br=bl.getBoundingClientRect(),x=cx-wr.left,y=cy-wr.top;
  bl.style.left=Math.max(8,Math.min(wr.width-br.width-8,x-br.width/2))+'px';
  let top=y-br.height-14>=8?y-br.height-14:Math.min(wr.height-br.height-8,y+14);
  /* nicht über dem Hinweis „Notiert“ (#notizen): sonst darunter */
  const nz=$('#notizen .notiz');
  if(nz){const rz=nz.getBoundingClientRect(),o=rz.top-wr.top,u=rz.bottom-wr.top;if(top<u+6&&top+br.height>o-6)top=Math.min(wr.height-br.height-8,u+8)}
  bl.style.top=top+'px';
  const sag=i=>{if(nr!==leerNr||i>=zeilen.length)return;speak(zeilen[i][1],()=>sag(i+1))};
  sag(0);
  later(()=>{if(nr===leerNr)leerWeg()},zeilen.reduce((s,[,t])=>s+readMs(t),0)+400)}
/* Rückmeldung beim Antippen: ein kurzer Schimmer an der Stelle (bei reduzierter Bewegung ohne Animation, nur kurz sichtbar) */
function schimmer(x,y){
  const fx=$('#fx');if(!fx)return;
  setHTML(fx,`<circle class="schimmer" cx="${x}" cy="${y}" r="7"/>`);
  later(()=>{if(fx.isConnected)setHTML(fx,'')},650)}
/* Tippen auf einen Ort: hingehen (laufen, außer beim Auslösen durch eintritt), dann die Regeln fragen. Ein unsichtbarer Ort wird still übergangen. */
/* stelle: der Punkt eines Tipps in die Fläche des Orts (Einheiten der Szene). Die Figur läuft dann zu dem Punkt ihres Wegs, der dieser Stelle am nächsten liegt
   (pfad legt jedes Ziel auf den Laufweg): Wer auf das linke Ende der Straße tippt, geht nach links. Ohne Stelle (Anker, Tastatur) zum Anker. */
function tippe(id,laufen=true,stelle=null){
  if(W.busy)return;
  const z=W.z,o=WELT.ort(RAEUME,z.raum,id),von=z.raum;
  if(!WELT.sichtbar(z,o))return;
  W.busy=true;W.zuletzt=id;leerWeg();
  if(W.zielLeuchten&&W.zielLeuchten.raum===z.raum&&W.zielLeuchten.ort===id)W.zielLeuchten=null; // angekommen: das Leuchten endet
  /* zu einer Figur: neben sie, nicht in sie hinein (auch wenn auf die Figur selbst getippt wurde) */
  const lo=o.figur?lageVon(o):o; // zum Sprechen an die Lage je Zustand (B14)
  const neben=o.figur?nebenFigur(RAEUME[z.raum].weg,z.pos[0],[lo.x,lo.y],abstandZu(o)):null;
  const ziel=neben?[neben.x,neben.y]:stelle&&inFlaeche(o,stelle)?stelle:[o.x,o.y];
  if(laufen)schimmer(...(ziel!==stelle&&o.figur?[lo.x,lo.y-figurHoehe({...o,...lo},raumMass())/2]:ziel));
  const los=()=>{
    /* Ausschnitt (K28d): führt ein Ausgang mit akt_ende:n in einen Akt, der nicht freigegeben ist, zeigt die Ansicht nur den Abschluss von Akt n und bleibt im Raum */
    if(o.art==='ausgang'&&Number.isInteger(o.akt_ende)&&typeof AKTE!=='undefined'){
      const probe=WELT.ausloesen(WELT.klon(z),RAEUME,id,undefined,Math.random,null);
      if(!aktFrei(o.akt_ende+1)&&probe.art==='ausgang')
        return sprich(Array.isArray(o.uebergang)?o.uebergang:[],()=>aktEnde(o.akt_ende,()=>{W.busy=false;pruefeEnde()}))}
    const nuss='nuss:'+z.raum,vorher=!!z.flaggen[nuss],hand=z.hand,r=WELT.ausloesen(z,RAEUME,id,undefined,Math.random,typeof HAND_SAETZE!=='undefined'?HAND_SAETZE:null);
    if(r.art==='versteck')r.erstfund=!vorher&&!!z.flaggen[nuss];
    if(r.art==='unsichtbar'){W.busy=false;return zeichneOrte()}
    if(r.abgelegt)ablegen(r.abgelegt,o); // der Gegenstand fliegt kurz aus der Hand zum Ort
    if(r.art!=='ausgang')zeichneOrte();zeichneLeiste();speichere();
    antwort(r,id,von)};
  const dann=neben?()=>{zurFigurSchauen(neben.figurLinks);los()}:los;
  if(laufen)gehe(ziel,dann);else los()}
/* angekommen bei einer Figur: das Kind schaut zu ihr, Pip steht auf der anderen Seite (wenn er dort ins Bild passt) */
const abstandZu=o=>nebenAbstand(figurHoehe(o,raumMass()),skala(o.y,raumMass())/PROPORTION.HELD_BASIS*20,raumMass());
function zurFigurSchauen(figurLinks){
  const k=$('#heldk');if(!k)return;
  k.setAttribute('transform',figurLinks?'scale(-1 1)':'');
  const p=$('#heldpip'),sch=$('#heldk .schatten');if(!p)return;
  const z=W.z,f=skala(z.pos[1],raumMass())/PROPORTION.HELD_BASIS;
  const links=!figurLinks,passt=links?z.pos[0]-14*f>=0:z.pos[0]+14*f<=160;
  const px=pipX(passt?links:!links,figurLinks);pipSetzen(p,px);if(sch)sch.setAttribute('cx',px+3.05);
  pipTippStellen()}

/* abgelegt (K23): ein kurzer Flug des Zeichens von der Hand zum Ort (ohne bei reduzierter Bewegung) */
function ablegen(g,o){
  const fx=$('#fx'),e=GEGENSTAENDE[g]&&GEGENSTAENDE[g].e,bd=gegenstandBild(GEGENSTAENDE,KATALOG,g);if(!fx||!e||ruhig())return;
  const z=W.z,h=skala(z.pos[1],raumMass()),x0=z.pos[0],y0=z.pos[1]-h*.45,SVGNS='http://www.w3.org/2000/svg',t=document.createElementNS(SVGNS,bd?'image':'text'),gr=h*.25;
  t.setAttribute('class','flug');
  if(bd){t.setAttribute('href',bd.src);t.setAttribute('width',gr.toFixed(2));t.setAttribute('height',gr.toFixed(2));t.setAttribute('preserveAspectRatio','xMidYMid meet')}
  else{t.setAttribute('text-anchor','middle');t.setAttribute('font-size',String(gr.toFixed(2)));t.textContent=e}
  fx.appendChild(t);
  const t0=performance.now(),D=450,y1=o.y-(o.figur?figurHoehe(o,raumMass())/2:4);
  const f=n=>{const k=Math.min(1,(n-t0)/D),x=x0+(o.x-x0)*k,y=y0+(y1-y0)*k-Math.sin(k*Math.PI)*6;t.setAttribute('x',(bd?x-gr/2:x).toFixed(2));t.setAttribute('y',(bd?y-gr/2:y).toFixed(2));if(k<1)requestAnimationFrame(f);else t.remove()};
  requestAnimationFrame(f)}

function antwort(r,id,von){
  if($('.ov2.notizbuch')){W.busy=true;return later(()=>antwort(r,id,von),200)} // das Notizbuch war schon offen, als die Figur ankam: erst danach geht es weiter
  const weiter=()=>{W.busy=false;if(eintrittWeiter(id))return;pruefeEnde()};
  if(r.art==='gespraech'&&W.eintrittVon===id)W.eintrittVon=null;
  switch(r.art){
    case 'gesperrt':{
      /* K23: Würde ein Gegenstand der Tasche helfen, kommen statt des Sperrgrunds die Sätze dazu, und die Tasche wackelt */
      const L=r.hatGegenstand&&Array.isArray(r.lines)&&r.lines.length?r.lines:[r.sperrgrund];
      if(r.hatGegenstand)taschWackeln();
      return sprich(L,weiter)}
    case 'passt_nicht':return sprich(r.lines,weiter);
    case 'pause':return sprich(Array.isArray(r.lines)&&r.lines.length?r.lines:['P|Gerade ist Pause.'],weiter); // Probe außerhalb ihrer Zeit (K28a) // der Gegenstand in der Hand passt hier nicht; er bleibt in der Hand
    case 'ansehen':case 'figur':return sprich(r.lines,()=>{if(r.wissen)notiereWissen(r.wissen);if(r.spielt)melodieKlang(r.spielt,'klavier');if(Number.isInteger(r.akt_ende))return aktEnde(r.akt_ende,weiter);
      const o=WELT.ort(RAEUME,W.z.raum,id);if(typeof o.spielbar==='string')return selbstSpielenAnbieten(id,weiter); // A23: das Klavier bei Tschaikowski
      weiter()});
    case 'gegenstand':{const o=WELT.ort(RAEUME,W.z.raum,id),ende=o.einrollen?einrollenStart(o):null,dann=()=>folgt(r,weiter);return sprich(r.lines,()=>ende?ende(dann):dann())}
    case 'versteck':return sprich(r.lines,()=>{fund(r);zeichneOrte(); // gelesen (gelernt:): jetzt ist der Nussknacker am Fundort fort (B15)
      if(r.zeigt==='notizbuch:instrumente'){W.nbSeite='instrumente';aufleuchten(['notizbuch'])}if(r.zeigt==='tasche')aufleuchten(['tasche']);weiter()});
    case 'hoeren':return hoeren(r,weiter,WELT.ort(RAEUME,W.z.raum,id).fassung);
    case 'gespraech':{
      if(!r.von||r.ort===id)return gespraech(r);
      /* Umleitung (leitet): ein anderer Ort führt ins Gespräch; die Figur geht zum Gesprächspartner */
      const p=WELT.ort(RAEUME,W.z.raum,r.ort);W.zuletzt=r.ort;
      const pl=p.figur?lageVon(p):p,n=nebenFigur(RAEUME[W.z.raum].weg,W.z.pos[0],[pl.x,pl.y],abstandZu(p));
      return gehe([n.x,n.y],()=>{zurFigurSchauen(n.figurLinks);gespraech(r)})}
    case 'raetsel':return loese(r.raetsel,id);
    case 'ausgang':
      /* Ausgang mit akt_ende (beim ersten Durchgehen): erst die Übergangszeilen, dann der Abschluss des Akts, dann der neue Raum */
      if(Number.isInteger(r.akt_ende))return sprich(Array.isArray(r.lines)?r.lines:[],()=>aktEnde(r.akt_ende,()=>wechsle(r,von)));
      return wechsle(r,von);
    case 'karte':return karteOeffnen(r.von);
    case 'leer':return sprich(['P|Das hast du schon erledigt.'],weiter);
    default:return weiter()}}

/* Rätsel aus data.js-Bausteinen: Zahlenschloss, Auswahl, Hörrätsel, Reihenfolge, Zuordnung, Spiel.
   Während eines Rätsels trägt die Welt die Klasse raetsel (Leiste und Pip sind dann ausgeblendet, sie überdeckten die Frage)
   und das Panel einen Knopf zurück in den Raum. */
function loese(q,id){
  const welt=$('.world'),aus=()=>{passtAb();welt.classList.remove('raetsel')};
  /* Der Fokus kommt in die Frage (erster freier Knopf), sonst bliebe er auf body und Tab erreichte zuerst die Orte hinter dem Rätsel */
  const fokusFrage=()=>{const b=panel().querySelector('button:not(:disabled):not(#zurueck)');if(b)b.focus()};
  const ende=()=>{
    aus();
    const g=WELT.geloest(W.z,RAEUME,id);
    mode('task');setHTML(panel(),'');zeichneOrte();zeichneLeiste();speichere();
    document.onkeydown=null; // Rätsel mit Tastensteuerung (Spiele) räumen ihren Handler nicht selbst weg
    sprich(g.lines,()=>folgt(g,()=>{W.busy=false;pruefeEnde()}))};
  /* wird NACH dem Aufbau der Rätselansicht angehängt, denn die Rätselfunktionen ersetzen das Panel */
  const zurueck=()=>{
    addHTML(panel(),'<button class="btn sm alt" id="zurueck">↩ Zurück zum Raum</button>');
    $('#zurueck').onclick=()=>{leave();setHTML(panel(),'');mode('task');W.busy=false;aus();fokus()};
    fokusFrage()};
  if(q.benennen)return pultAblauf(id);
  if(q.reihenfolge)return reihenfolge(id);
  if(q.dirigieren)return dirigentenpult(id);
  if(q.zuordnen)return zuordnen(id);
  welt.classList.add('raetsel');mode('task');
  if(q.code){code(q,ende);return zurueck()}
  if(q.choice&&Array.isArray(q.klaenge)&&q.klaenge.length){choice(panel(),{q:q.choice,a:q.a,why:q.why},()=>{stopClip();mu.onended=null;ende()});const kb=klaengeKnopf(q);zurueck();klaengeFolge(q,kb,null);return}
  if(q.choice){choice(panel(),{q:q.choice,a:q.a,why:q.why},ende);return zurueck()}
  if(q.hear){choice(panel(),{q:q.hear,a:q.a,why:q.why,clip:q.clip},ende);return zurueck()}
  if(q.passt){if(passtRaetsel(q,id,ende))zurueck();return}
  if(q.order){order(q,ende);return zurueck()}
  if(q.pairs){pairs(q,ende);return zurueck()}
  if(q.game){const los=()=>{GAMES[q.game](panel(),q,ende);zurueck()};return q.intro?dialog(panel(),[q.intro],los):los()}
  ende()}

/* ---------- Notenpult: summen, vorspielen, benennen (A17a) ----------
   Schritte aus WELT.pult: 1. Summen (Tschaikowskis Satz, Knopf „Summen“ spielt die Summen-Fassung), 2. Vorspielen (Tschaikowski am Klavier, Klavier-Fassung),
   3. Frage mit den Namen, die das Kind kennt, dazu „Bitte noch einmal vorspielen“ und „Ich weiß es noch nicht“. Das Notenbild des Blatts steht die ganze Zeit groß da
   (ohne Namen). Falsch: das genannte Stück zum Vergleich, dann die Frage wieder, ohne Tadel. Richtig: Lob, Wissen notiert, das Blatt liegt sichtbar auf dem Pult.
   Jederzeit abbrechbar („Zurück zum Raum“, Escape): Es geht nichts verloren, der nächste Tipp aufs Pult beginnt wieder beim Summen.
   Ton aus: Die Sätze stehen ihre Lesezeit lang da, das Notenbild bleibt, ein dezenter Hinweis nennt den Ton-Knopf. Nachhören im Notizbuch ist erlaubt (nachhoeren). */
let pultAb=()=>{};
function pultAblauf(id){
  const welt=$('.world'),box=panel(),g=gen;
  let p=WELT.pult(W.z,RAEUME,id,KATALOG),zeilenNr=0,offen=true;
  pultAb();
  welt.classList.add('raetsel');if(p.nachhoeren)welt.classList.add('nachhoeren');mode('task');
  let bild='';
  try{bild=notenbild(p.noten.noten,p.noten.takt,null,{schluessel:true,taktstriche:true,schluss:true})}catch(e){console.error(e);bild='<p class="note">Das Notenbild fehlt gerade.</p>'}
  setHTML(box,`<div class="pult" data-schritt="summen"><div class="pblatt" role="img" aria-label="Das Notenblatt auf dem Pult">${bild}<span class="pklang" aria-hidden="true">♪</span></div><div class="pfeld" id="pfeld" aria-live="polite"></div><div class="pknoepfe" id="pknoepfe" role="group" aria-label="Am Notenpult"></div>${P.mute?'<p class="note pton">Mit Ton klingt das Blatt: oben 🔇 antippen.</p>':''}</div><button class="btn sm alt" id="zurueck">↩ Zurück zum Raum</button>`);
  const feld=$('#pfeld'),knoepfe=$('#pknoepfe'),pult=box.querySelector('.pult');
  const zu=(dann)=>{
    if(!offen)return;offen=false;pultAb();stopClip();stoppZurueck();stopVoice();
    welt.classList.remove('raetsel','nachhoeren');setHTML(box,'');mode('task');zeichneOrte();zeichneLeiste();speichere();
    if(dann)dann();else{W.busy=false;fokus()}};
  /* Sätze nacheinander im Feld: Weiter-Knopf, mit Ton nach der Aufnahme bzw. Lesezeit von selbst (wie die Sprechblasen), dann fertig() */
  const sage=(lines,fertig)=>{
    const nr=++zeilenNr;let i=0;
    const zeig=()=>{
      if(!offen||nr!==zeilenNr||g!==gen)return;
      if(i>=(lines||[]).length){const b=$('#pnx');if(b)b.remove();return fertig()} // der letzte Satz bleibt stehen (die Frage), ohne Weiter-Knopf
      const[w,t]=split(lines[i]);
      setHTML(feld,bubble(w,t)+'<button class="btn sm gold" id="pnx" aria-label="Weiter">⏭ Weiter</button>');
      setHTML(knoepfe,'');
      const b=$('#pnx'),eins=()=>{if(nr===zeilenNr&&b.isConnected){i++;zeig()}};
      b.onclick=eins;b.focus();
      speak(t,()=>{if(P.auto)eins()})};
    zeig()};
  const knopf=(id2,text,cls='alt')=>`<button class="btn sm ${cls}" data-p="${esc(id2)}">${esc(text)}</button>`;
  const binde=f=>{knoepfe.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>f(b.dataset.p,b));const e=knoepfe.querySelector('[data-p]');if(e)e.focus()};
  const klang=(fassung,mel=p.melodie,knopf)=>{melodieKlang(mel,fassung,knopf);
    if(mel===p.melodie)mitlesen(pult.querySelector('.pblatt svg.noten'),klangQuellen(KATALOG.melodien[mel],fassung)[0]); // der Vergleich (anderes Stück) passt nicht zum Blatt
    if(P.mute)return;pult.classList.add('klingt');later(()=>pult.classList.remove('klingt'),2500)};
  const schritt=n=>{pult.dataset.schritt=n};
  const summen=()=>{schritt('summen');sage(p.summen.lines,()=>{
    setHTML(feld,'');setHTML(knoepfe,knopf('summen','🎶 Ich summe es','gold')+knopf('weiter','Weiter: vorspielen ➜'));
    binde((a,b)=>{if(a==='summen')return klang('summen',p.melodie,b);vorspielen()})})};
  const vorspielen=()=>{schritt('vorspielen');sage(p.vorspielen.lines,()=>{
    pult.classList.add('amklavier');
    setHTML(feld,`<p class="note pspielt"><span aria-hidden="true">🎹</span> Tschaikowski spielt am Klavier.</p>`);
    setHTML(knoepfe,knopf('frage','Weiter ➜','gold'));binde(()=>frage());klang('klavier',p.melodie,knoepfe)})};
  const frage=()=>{schritt('frage');p=WELT.pult(W.z,RAEUME,id,KATALOG);sage(p.frage.lines,()=>{
    setHTML(knoepfe,p.frage.optionen.map((o,n)=>`<button class="opt" data-p="${esc(o.id)}">${n+1}. ${esc(o.text)}</button>`).join(''));
    binde(antworte)})};
  const antworte=a=>{
    const r=WELT.benenne(W.z,RAEUME,id,KATALOG,a);speichere();
    switch(r.art){
      case 'nochmal':return sage(r.lines,()=>{klang('klavier');frage()});
      case 'falsch':return sage(r.lines,()=>{setHTML(knoepfe,knopf('frage','Weiter ➜','gold'));binde(()=>frage());klang('klavier',r.vergleich,knoepfe)});
      case 'spaeter':return sage(r.lines,()=>zu());
      case 'richtig':return sage(r.lines,()=>zu(()=>{if(r.wissen)notiereWissen(r.wissen);W.busy=false;pruefeEnde()}));
      default:return}};
  const taste=e=>{
    if(!offen||g!==gen||!box.isConnected)return pultAb();
    if(e.key==='Escape'&&!$('.ov2')){e.preventDefault();zu()}};
  document.addEventListener('keydown',taste);
  const wache=setInterval(()=>{if(g!==gen||!box.isConnected)pultAb()},250);
  pultAb=()=>{clearInterval(wache);document.removeEventListener('keydown',taste);pultAb=()=>{}};
  $('#zurueck').onclick=()=>zu();
  summen()}

/* „Welches Stück passt?“: links das Blatt mit Notenbild und Summen, rechts drei bis vier Klänge als Nummern, ohne Namen und gemischt.
   Jede Nummer hat zwei Knöpfe: ▶ spielt den Klang, „Das ist Klang n“ wählt ihn. Die Ziffern 1 bis 4 spielen den Klang und setzen den Fokus auf „Das ist Klang n“.
   Die Reihenfolge steht fest, solange das Spiel läuft (passtReihe): Klang 2 bleibt Klang 2, auch nach „Zurück zum Raum“.
   Gibt true zurück, wenn das Rätsel steht; bei kaputten Daten geht es gleich weiter (false), damit das Kind nicht hängen bleibt.
   Die Frage bleibt ungesprochen (neuer Text, ihr Raum ist noch nicht fertig); der Hinweis (why) kommt wie bei den anderen Rätseln als Pips Stimme. */
const passtReihe=new Map();
/* räumt den Tastenhörer des offenen Rätsels „Welches Stück passt?“ weg (es gibt höchstens einen) */
let passtAb=()=>{};
function passtRaetsel(q,id,ende){
  const mel=KATALOG.melodien,box=panel(),g=gen,schluessel=JSON.stringify([W.z.raum,id,q.passt,q.optionen]);
  let ids=passtReihe.get(schluessel);
  if(!ids){
    try{ids=passtOptionen(q,mel,Math.random,id=>!!W.z.flaggen['gehoert:'+id])}catch(e){console.error(e);ende();return false}
    passtReihe.set(schluessel,ids)}
  const ziel=mel[q.passt];
  let bild;
  try{bild=notenbild(ziel.noten,ziel.takt)}catch(e){console.error(e);bild='<p class="note">Das Notenbild fehlt gerade. Hör dir die Klänge an!</p>'}
  setHTML(box,`<div class="q">Welcher Klang passt zu den Noten?</div><div class="passt"><div class="blatt">${bild}${ziel.summen?`<span data-summen="${esc(ziel.summen)}"></span>`:''}</div><div class="klaenge" role="group" aria-label="Die Klänge">${ids.map((m,n)=>`<div class="kl"><button class="btn sm alt" data-clip="${esc(mel[m].ausschnitt)}" aria-label="Klang ${n+1} anhören">▶ ${n+1}</button><button class="opt" data-i="${n}" aria-label="Das ist Klang ${n+1}">Das ist Klang ${n+1}</button></div>`).join('')}</div></div><div id="fb"></div>`);
  const wurzel=box.querySelector('.passt'),spiel=[...wurzel.querySelectorAll('.kl [data-clip]')],wahl=[...wurzel.querySelectorAll('.kl .opt')];
  summenZeigen(wurzel);
  let fertig=false;
  wahl.forEach(b=>b.onclick=()=>{
    if(fertig)return;
    const n=+b.dataset.i;
    if(ids[n]===q.passt){
      fertig=true;stopClip();b.classList.add('ok');b.setAttribute('aria-label',`Klang ${n+1}: richtig`);
      wahl.forEach(x=>x.disabled=true);setHTML($('#fb'),'');solved(box,ende);
      const nx=$('#nx');if(nx)nx.focus()}
    else{
      shake(b);b.classList.add('bad');b.setAttribute('aria-label',`Klang ${n+1}: nicht richtig`);b.disabled=true;stopClip();hintLine(q.why);
      spiel[n].focus()}}); // ein gesperrter Knopf behielte den Fokus nicht
  /* Ziffern: nur solange dieses Rätsel steht und kein Fenster (Notizbuch, Karte) offen ist; das Notizbuch schluckt Tasten schon in der Aufnahmephase.
     Der Hörer geht weg, wenn das Rätsel endet (passtAb: Lösung, „Zurück zum Raum“, neues Spiel) oder das Spiel verlassen wird (der Wächter bemerkt es binnen 250 ms). */
  passtAb();
  let wache=0;
  const taste=e=>{
    if(g!==gen||!wurzel.isConnected)return passtAb();
    if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||!/^[1-9]$/.test(e.key)||$('.ov2'))return;
    const n=+e.key-1;
    if(!spiel[n])return;
    e.preventDefault();clip(spiel[n].dataset.clip);
    (wahl[n].disabled?spiel[n]:wahl[n]).focus()};
  passtAb=()=>{clearInterval(wache);document.removeEventListener('keydown',taste);passtAb=()=>{}};
  document.addEventListener('keydown',taste);
  wache=setInterval(()=>{if(g!==gen||!wurzel.isConnected)passtAb()},250);
  return true}

/* Raumwechsel über Tür oder Platz: eine Überblendung. Die Karte ist ein eigener Weg (karteOeffnen). */
function wechsle(r,von){
  const da=()=>{W.zuletzt=null;zeigeRaum();speichere();W.busy=false;if(!betrete())pruefeEnde()};
  const s=$('#stage');
  if(ruhig())return da();
  s.classList.add('aus');later(()=>{da();later(()=>s.classList.remove('aus'),30)},260)}

/* Karte: alle Stationen sichtbar, Antippen schickt die Figur dorthin. Die Textliste darunter ist der Weg für Tastatur und Vorlesen (die Zeichnung ist aria-hidden). */
function karteOeffnen(von){
  const aktuell=WELT.stationVon(KARTE,von),g=gen,play=$('.play');
  /* K29: nur sichtbare Stationen; eine gesperrte zeigt ein Schloss und gibt Auskunft (lines), statt hinzufahren */
  const ST=typeof WELT.stationen==='function'?WELT.stationen(W.z,KARTE):Object.entries(KARTE.stationen).map(([id,s])=>({id,...s}));
  const KS=sichtbareKarte(KARTE,ST,aktuell),S=KS.stationen;
  const zu2=id=>ST.find(x=>x.id===id&&x.gesperrt);
  const zielSt=W.zielLeuchten?WELT.stationVon(KARTE,W.zielLeuchten.raum):null;
  const geo=karteGeometrie(KS,aktuell);
  const ov=document.createElement('div');
  ov.className='ov2 karte';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Karte');ov.tabIndex=-1;
  const wege=geo.wege.map(w=>`<polyline class="kunter" points="${w}"/><polyline class="kpfad" points="${w}"/>`).join('');
  const pins=geo.pins.map(p=> `<g class="pin${p.hier?' hier':''}${zu2(p.id)?' gesperrt':''}${p.id===zielSt?' ziel':''}" data-st="${p.id}" transform="translate(${p.x} ${p.y})"><circle class="punkt" r="3.4"/><text x="${(p.lx-p.x).toFixed(1)}" y="${(p.ly-p.y).toFixed(1)}" text-anchor="${p.anker}">${esc(p.name)}</text><circle class="treffer" r="7"/></g>`).join('');
  setHTML(ov,`<div class="mbox"><div class="q">🗺️ Karte</div><svg viewBox="0 0 160 100" class="kartesvg" aria-hidden="true"><image href="img/karte.jpg" width="160" height="100" preserveAspectRatio="xMidYMid slice"/>${wege}${pins}<g id="kmarke" transform="translate(${S[aktuell].x} ${S[aktuell].y})"><circle r="2.4"/></g></svg><div class="kfuss"><div class="ziele" role="group" aria-label="Ziele">${Object.entries(S).map(([id,s])=>`<button class="btn sm${id===aktuell?' alt':''}${zu2(id)?' gesperrt':''}" data-st="${id}"${id===aktuell?' aria-label="'+esc(s.name)+' (hier)"':zu2(id)?' aria-label="'+esc(s.name)+' (noch zu)" title="'+esc(s.name)+'"':''}>${id===aktuell?'📍 '+esc(s.name):zu2(id)?'<span aria-hidden="true">🔒</span>':esc(s.name)}</button>`).join('')}</div><button class="btn sm alt" id="knb" aria-label="Notizbuch öffnen"><span aria-hidden="true">📒</span> Notizbuch</button><button class="btn sm alt" id="kzu">↩ Zurück</button></div></div>`);
  let wache=0,unterwegs=false,ab=()=>{};
  const zu=()=>{clearInterval(wache);ab();ov.remove();if(play)play.inert=false};
  const bleibe=()=>{zu();W.busy=false;fokus()};
  const fahre=id=>{
    if(unterwegs)return;
    if(id===aktuell)return bleibe();
    const gs=zu2(id);if(gs){zu();W.busy=true;return sprich(gs.lines||[],()=>{W.busy=false;fokus()})}
    const pts=WELT.karteWeg(KARTE,aktuell,id);if(!pts)return;
    unterwegs=true;ov.querySelectorAll('button').forEach(b=>b.disabled=true);ov.focus(); // der Fokus bleibt im Fenster, auch wenn der angeklickte Knopf gesperrt wird
    animiere(pts,Math.max(60,laenge(pts)/2.5),(x,y)=>{const m=$('#kmarke');if(m)m.setAttribute('transform',`translate(${x.toFixed(2)} ${y.toFixed(2)})`)},
      ()=>{zu();if(g!==gen)return;WELT.reise(W.z,RAEUME,KARTE,id);W.zuletzt=null;zeigeRaum();speichere();W.busy=false;if(!betrete())pruefeEnde()})};
  ov.querySelectorAll('[data-st]').forEach(e=>e.onclick=()=>fahre(e.dataset.st));
  ov.querySelector('#kzu').onclick=bleibe;
  ov.querySelector('#knb').onclick=()=>{if(!unterwegs)notizbuch()}; // während der Fahrt kein Öffnen (die Knöpfe sind dann auch gesperrt)
  /* Escape schließt (nicht mitten in der Fahrt), Tab bleibt im Fenster, auch bei Fokus auf body */
  ab=tabFalle(ov,()=>{if(!unterwegs)bleibe()});
  if(play)play.inert=true;
  document.body.appendChild(ov);
  /* Wächter: Wird das Spiel verlassen (gen ändert sich) oder die Karte aus dem Dokument genommen, räumt er auf. */
  wache=setInterval(()=>{if(g!==gen||!ov.isConnected)zu()},250);
  /* A24e: Die Karte bekommt die Höhe, die Kopf und Ziele übrig lassen (--karte-rest in welt.css), auch wenn die Ziele in mehrere Zeilen umbrechen */
  const mass=()=>{const m=ov.querySelector('.mbox'),s=ov.querySelector('.kartesvg');if(!m||!s||!ov.isConnected)return;
    const st=getComputedStyle(ov),rest=m.getBoundingClientRect().height-s.getBoundingClientRect().height+(parseFloat(st.paddingTop)||0)+(parseFloat(st.paddingBottom)||0);
    ov.style.setProperty('--karte-rest',Math.ceil(rest+1)+'px')};
  mass();addEventListener('resize',mass);const ab0=ab;ab=()=>{removeEventListener('resize',mass);ab0()};
  ov.querySelector('button[data-st]:not(.alt)').focus()}

/* Knöpfe einmal aufleuchten lassen (leuchtet am Gesprächsknoten, K22): pip, notizbuch, karte. Der Pip-Knopf erscheint dafür schon in der Szene
   (vor pip_da), denn Pip sagt dort, dass man ihn antippen kann. Bei reduzierter Bewegung nur der Rahmen (welt.css). */
const LEUCHT_KNOPF={pip:'#pip',notizbuch:'#nbbtn',karte:'#inv .slot.plan',tasche:'#tasche'};
function aufleuchten(liste){
  for(const n of liste){
    if(n==='pip'){W.pipKnopfDa=true;knoepfe()}
    const b=LEUCHT_KNOPF[n]&&$(LEUCHT_KNOPF[n]);if(!b)continue;
    b.classList.remove('leuchtet');void b.offsetWidth;b.classList.add('leuchtet');
    later(()=>b.classList.remove('leuchtet'),2600)}}
/* Pip: nächste Hinweisstufe, oder ein Stupser, solange das Kind nichts Neues getan hat */
function pipFragt(){
  if(!W||W.busy||!W.z.flaggen.pip_da||$('.ov2')||$('.world.raetsel'))return;
  leerWeg();
  /* Hilfe kostet Aufwand: ohne neue Handlung seit der letzten Stufe stupst Pip nur (wartet:true, ein Satz aus PIP_WARTE, die Stufe bleibt).
     Fortschritt, bekannte Handlungen und Stufe stehen im Zustand und werden gleich gespeichert. */
  const h=WELT.hinweis(W.z,RAEUME,KOMBI,Math.random,PIP_WARTE,KARTE);speichere();
  /* K29: nennt Pip den nächsten Raum und ist er bei der dritten Stufe, leuchtet die Stelle dort (und auf dem Stadtplan die Station), bis das Kind sie antippt */
  if(h&&h.weiter&&h.stufe>=2){W.zielLeuchten=h.weiter;zeichneOrte()}
  sprich([h?h.text:'P|Hier gibt es gerade nichts mehr zu tun. Probier einen anderen Raum!'])}

/* Ziel des Prototyps: das erste Notenblatt. Ist die Antwort zu Ende (busy aus), bekommt ein Ort den Fokus. */
/* Abschluss eines Akts (A22, K24): eine kleine Szene in einem Fenster, nach den Zeilen des Orts (dem Ausblick). Was gezeigt wird, kommt aus den Daten:
   die geretteten Notenblätter (WELT.notenblaetter, benannt, mit Notenbild und Namen), was das Kind gelernt hat (WELT.notizbuch), gefundene Nussknacker und
   Instrumente. Danach bleibt das Spiel offen. Die Gesamtzahl der Blätter (acht) steht noch nicht in den Daten (Wunsch an kern). */
function aktEnde(n,weiter,opt){
  /* Der letzte Akt endet mit dem Spielende: Tafel „Ende“, Abspann, dann das ruhige Schlussbild (dieses Fenster mit opt.schluss) */
  if(!opt&&typeof AKTE!=='undefined'&&Array.isArray(AKTE)&&AKTE.length&&n===Math.max(...AKTE.map(a=>a.akt))){
    const lauf=start=>endszene(()=>aktEnde(n,weiter,{schluss:true,nochmal:()=>lauf('abspann')}),start);
    return lauf('tafel')}
  const schluss=!!(opt&&opt.schluss),z=W.z,nb=WELT.notizbuch(z,KATALOG,RAEUME),bl=WELT.notenblaetter(z,RAEUME,KOMBI,KATALOG,GEGENSTAENDE).filter(b=>b.benannt);
  const A=typeof AKTE!=='undefined'&&Array.isArray(AKTE)?AKTE.find(a=>a.akt===n):null,gesamt=typeof BLAETTER_GESAMT==='number'?BLAETTER_GESAMT:null;
  const ZAHL=['null','eins','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn'],zahl=k=>k===1?'ein':ZAHL[k]||String(k);
  let nochmal=false;
  const f=fenster('aktende'+(schluss?' schluss':''),'Ende von Akt '+n,()=>{if(nochmal)return opt.nochmal();W.busy=false;if(weiter)weiter()});
  const nk=nb.nussknacker,ins=(nb.instrumente||[]);
  setHTML(f.ov,`<div class="mbox"><div class="q" id="aktende-titel">${schluss?'🎭 Das Abenteuer ist geschafft':`🎭 Ende von Akt ${n}${A&&A.titel?`: ${esc(A.titel)}`:''}`}</div>
<div class="aeblock"><h3>📜 ${gesamt?`${zahl(bl.length)[0].toUpperCase()+zahl(bl.length).slice(1)} von ${zahl(gesamt)} Notenblättern gerettet`:`${bl.length} ${bl.length===1?'Notenblatt':'Notenblätter'} gerettet`}</h3><div class="aeblaetter">${bl.map(b=>`<div class="aeblatt"><b>${esc(KATALOG.melodien[b.melodie]?KATALOG.melodien[b.melodie].name:'Notenblatt')}</b>${b.noten?notenbildVon(b.noten):''}</div>`).join('')}</div></div>
<div class="aeblock"><h3>📖 Das hast du gelernt</h3><ul class="gel">${nb.gelernt.slice(0,4).map(x=>`<li>${esc(x.text)}</li>`).join('')}</ul>${nb.gelernt.length>4?`<p class="note">… und noch ${nb.gelernt.length-4} mehr im Notizbuch.</p>`:''}</div>
<div class="aeblock aeklein">${nk&&nk.gesamt?`<span>🥜 Nussknacker ${nk.gefunden} von ${nk.gesamt}</span>`:''}${ins.length?`<span>🎻 Instrumente: ${ins.map(i=>esc(i.name)).join(', ')}</span>`:''}</div>
${A&&Array.isArray(A.ausblick)&&A.ausblick.length?`<div class="aeblock aeausblick">${A.ausblick.map(l=>{const[w,t]=split(l);return bubble(w,t)}).join('')}</div>`:''}
<div class="row2"><button class="btn gold" id="aeweiter">Weiter spielen</button>${schluss?'<button class="btn alt" id="aeabspann">🎬 Abspann noch einmal</button>':''}</div></div>`);
  /* der Ausblick wird nacheinander vorgelesen, solange das Fenster offen ist */
  const vor=(L,i)=>{if(i>=L.length||!f.offen())return;speak(split(L[i])[1],()=>vor(L,i+1))};
  if(A&&Array.isArray(A.ausblick))later(()=>vor(A.ausblick,0),300);
  f.ov.querySelector('#aeweiter').onclick=()=>f.zu();
  if(schluss)f.ov.querySelector('#aeabspann').onclick=()=>{nochmal=true;f.zu()};
  f.ov.querySelector('#aeweiter').focus()}
/* ---------- Spielende: Tafel „Ende“, Abspann, Schlussbild ----------
   Am Schluss des letzten Akts (aktEnde) blendet das Bild in eine Tafel wie ein Zwischentitel im Stummfilm (alles als SVG und CSS gezeichnet, keine Datei, keine Schrift
   von außen). Nach einigen Sekunden oder einem Tipp laufen die Endtitel; der Inhalt steht in abspann.js (ABSPANN). Danach das Schlussbild: das Fenster des Aktendes
   mit „Weiter spielen“ und „Abspann noch einmal“. Bei „Bewegung reduzieren“ steht die Tafel still, und der Abspann ist eine Seite zum Blättern. */
/* rein: die Zeilen der Endtitel aus ABSPANN. Ein Abschnitt ohne Überschrift oder ohne Zeilen fällt weg (so bleiben leere Felder unsichtbar). */
function abspannZeilen(A){
  const t=x=>typeof x==='string'?x.trim():'',out=[];
  if(!A)return out;
  out.push({art:'titel',text:t(A.titel)});
  if(t(A.untertitel))out.push({art:'untertitel',text:t(A.untertitel)});
  for(const a of Array.isArray(A.abschnitte)?A.abschnitte:[]){
    const z=(Array.isArray(a&&a.zeilen)?a.zeilen:[]).map(t).filter(Boolean);
    if(!z.length||!t(a.ueberschrift))continue;
    out.push({art:'ornament'},{art:'ueberschrift',text:t(a.ueberschrift)},...z.map(text=>({art:'zeile',text})))}
  out.push({art:'ornament'});
  if(t(A.schluss))out.push({art:'schluss',text:t(A.schluss)});
  if(A.jahr)out.push({art:'jahr',text:String(A.jahr)});
  return out}
/* rein: Länge des Weges in Pixel (das Band beginnt unter dem Bild und endet, wenn sein Ende die Bildmitte erreicht) und Dauer in Sekunden; Tempo in Pixel je Sekunde */
const abspannLaenge=(hoehe,sicht)=>Math.max(0,hoehe+sicht/2);
const abspannTempo=sicht=>Math.max(30,Math.round(sicht*.045));
const abspannDauer=(hoehe,sicht,tempo=abspannTempo(sicht))=>abspannLaenge(hoehe,sicht)/tempo;
const abspannOrnament='<svg class="abornament" viewBox="0 0 120 24" aria-hidden="true" focusable="false"><path d="M6 12H44M76 12H114" /><path d="M60 3L67 12L60 21L53 12Z" /><path d="M44 12C48 4 52 4 53 12M76 12C72 20 68 20 67 12" /></svg>';
const abspannHtml=zeilen=>zeilen.map(z=>{
  const e=esc(z.text||'');
  switch(z.art){
    case'titel':return`<h2 class="abtitel">${e}</h2>`;
    case'untertitel':return`<p class="abuntertitel">${e}</p>`;
    case'ueberschrift':return`<h3 class="abueber">${e}</h3>`;
    case'ornament':return abspannOrnament;
    case'schluss':return`<p class="abschluss">${e}</p>`;
    case'jahr':return`<p class="abjahr">${e}</p>`;
    default:return`<p class="abzeile">${e}</p>`}}).join('');

/* die Zierecke (Ursprung = Ecke des Rahmens, nach rechts und unten): Bogen, Ranken mit Einrollung, Blätter und Perlen; gespiegelt für die vier Ecken */
const TAFEL_ECKE='<path class="et-d" d="M20 150C20 74 74 20 150 20"/><path class="et-d" d="M34 120C34 76 76 34 120 34"/>'
 +'<path class="et-d" d="M150 20C188 20 196 52 232 48C262 44 270 14 300 20C318 24 318 46 302 48C292 50 288 38 296 36"/>'
 +'<path class="et-d" d="M20 150C20 188 52 196 48 232C44 262 14 270 20 300C24 318 46 318 48 302C50 292 38 288 36 296"/>'
 +'<path class="et-d" d="M62 62C62 40 86 36 94 52C102 68 84 82 70 76C60 71 62 58 72 58"/>'
 +'<path class="et-f" d="M196 50C204 30 226 26 240 34C228 52 210 58 196 50Z"/><path class="et-f" d="M50 196C30 204 26 226 34 240C52 228 58 210 50 196Z"/>'
 +'<path class="et-f" d="M120 76C124 60 142 54 152 60C146 74 132 82 120 76Z"/><path class="et-f" d="M76 120C60 124 54 142 60 152C74 146 82 132 76 120Z"/>'
 +'<circle class="et-f" cx="262" cy="30" r="4"/><circle class="et-f" cx="30" cy="262" r="4"/><circle class="et-f" cx="110" cy="110" r="5"/>';
/* rein: die Tafel als SVG für ein Bild der Größe b×h (Pixel). Der Rahmen folgt dem Format (Querformat, Hochformat, Telefon). */
/* bild: das Bild des Schriftzugs (Pfad) oder leer; ohne Bild steht das Wort als Text (Rückfall) */
const TAFEL_BILD='img/ui/ende-schriftzug.webp',TAFEL_BILD_MASS=[862,507];
/* rein: Lage des Schriftzugs für ein Bild b×h: Querformat etwa die halbe Breite, Hochformat drei Viertel, Platz zwischen den Rahmenlinien und dem Knopf „Weiter“ */
function tafelBildLage(b,h){
  const m=Math.min(b,h),c=Math.max(.42,Math.min(1.25,m/860)),r3=Math.round(56*c),v=TAFEL_BILD_MASS[0]/TAFEL_BILD_MASS[1];
  const oben=r3+Math.round(26*c),unten=h-(h<430?122:132),platz=Math.max(40,unten-oben),hoch=h>b;
  let w=b*(hoch?.78:.5),ht=w/v;
  const maxH=platz*(hoch?.5:.86);if(ht>maxH){ht=maxH;w=ht*v}
  const mx=(oben+unten)/2,y=Math.round(mx-ht/2);
  return{x:Math.round((b-w)/2),y,w:Math.round(w),h:Math.round(ht),oben,unten,hoch}}
function tafelSvg(b,h,bild){
  const m=Math.min(b,h),c=Math.max(.42,Math.min(1.25,m/860)),r=Math.round(26*c),r2=Math.round(44*c),r3=Math.round(56*c),cx=b/2,cy=h/2;
  const ecke=(x,y,sx,sy)=>`<g transform="translate(${x} ${y}) scale(${sx*c} ${sy*c})" class="et-ecke">${TAFEL_ECKE}</g>`;
  const fs=Math.round(Math.min(h*.36,b*.25)),zl=Math.min(b*.34,fs*1.6);
  const raute=(x,y,k)=>`<path class="et-f" d="M${x} ${y-9*k}L${x+6*k} ${y}L${x} ${y+9*k}L${x-6*k} ${y}Z"/>`;
  const L=bild?tafelBildLage(b,h):null;
  const zier=(y)=>{const w=Math.min(b*.3,150*c+60);return`<g class="et-mitte"><path class="et-d" d="M${cx-w} ${y}H${cx-14*c}M${cx+14*c} ${y}H${cx+w}"/>${raute(cx,y,c*1.3)}</g>`};
  const wort=L?`<image class="et-bild" href="${bild}" x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" preserveAspectRatio="xMidYMid meet"/>${L.hoch?zier(Math.max(L.oben-4,L.y-Math.round(L.h*.32)))+zier(Math.min(L.unten+4,L.y+L.h+Math.round(L.h*.32))):''}`
  :`<g class="et-schrift" transform="translate(${cx} ${cy+fs*.12})">
<text class="et-wort et-schatten" x="${fs*.05}" y="${fs*.05}" text-anchor="middle" font-size="${fs}">Ende</text>
<text class="et-wort et-haupt" x="0" y="0" text-anchor="middle" font-size="${fs}">Ende</text>
<text class="et-wort et-linie" x="0" y="0" text-anchor="middle" font-size="${fs}">Ende</text>
<g class="et-schwung" transform="translate(0 ${fs*.2})"><path class="et-d et-dick" d="M${-zl} 0C${-zl*.6} ${fs*.12} ${-zl*.3} ${-fs*.08} 0 ${fs*.02}C${zl*.3} ${fs*.12} ${zl*.6} ${-fs*.06} ${zl} ${fs*.02}"/><path class="et-d" d="M${-zl*.78} ${fs*.07}C${-zl*.4} ${fs*.17} ${zl*.4} ${fs*.17} ${zl*.78} ${fs*.07}"/>${raute(0,fs*.1,c*1.3)}</g>
</g>`;
  return`<svg class="etsvg" viewBox="0 0 ${b} ${h}" width="${b}" height="${h}" aria-hidden="true" focusable="false">
<rect class="et-d et-dick" x="${r}" y="${r}" width="${b-2*r}" height="${h-2*r}"/>
<rect class="et-d" x="${r2}" y="${r2}" width="${b-2*r2}" height="${h-2*r2}"/>
<rect class="et-d et-punkt" x="${r3}" y="${r3}" width="${b-2*r3}" height="${h-2*r3}"/>
${ecke(r,r,1,1)}${ecke(b-r,r,-1,1)}${ecke(r,h-r,1,-1)}${ecke(b-r,h-r,-1,-1)}
${[[cx,r2],[cx,h-r2]].map(([x,y])=>`<g class="et-mitte">${raute(x,y,c*1.6)}<path class="et-d" d="M${x-70*c} ${y}H${x-14*c}M${x+14*c} ${y}H${x+70*c}"/></g>`).join('')}
${[[r2,cy],[b-r2,cy]].map(([x,y])=>`<g class="et-mitte">${raute(x,y,c*1.6)}<path class="et-d" d="M${x} ${y-70*c}V${y-14*c}M${x} ${y+14*c}V${y+70*c}"/></g>`).join('')}
${wort}</svg>`}
/* Das Bild des Schriftzugs vorab laden (beim Betreten der Loge und beim Start der Szene); gibt wahr zurück, wenn es lädt, sonst falsch (dann gilt der Text) */
let tafelBildP=null;
function tafelBildLaden(){
  if(tafelBildP)return tafelBildP;
  tafelBildP=new Promise(ok=>{
    if(typeof Image==='undefined'){ok(false);return}
    const i=new Image();i.onload=()=>ok(true);i.onerror=()=>{tafelBildP=null;ok(false)};i.src=TAFEL_BILD;
    setTimeout(()=>ok(false),4000)});
  return tafelBildP}
/* Feinschliff nach dem Einsetzen: Die Schwünge am E und am e gehören an die gemessenen Ränder des Worts (die Schrift der Geräte misst verschieden) */
function tafelSchwuenge(box){
  const t=box.querySelector('.et-haupt'),g=box.querySelector('.et-schrift');if(!t||!g)return;
  let bb;try{bb=t.getBBox()}catch(e){return}
  if(!bb||!bb.width)return;
  const fs=parseFloat(t.getAttribute('font-size'))||bb.height,k=fs/100,NS='http://www.w3.org/2000/svg';
  const sw=(x,dir)=>{const p=document.createElementNS(NS,'path');p.setAttribute('class','et-d et-schwung2');
    p.setAttribute('d',`M${x} ${-fs*.16}C${x+dir*14*k} ${-fs*.32} ${x+dir*34*k} ${-fs*.2} ${x+dir*30*k} ${-fs*.08}C${x+dir*27*k} ${fs*.02} ${x+dir*12*k} ${-fs*.02} ${x+dir*14*k} ${-fs*.1}`);
    g.appendChild(p)};
  g.querySelectorAll('.et-schwung2').forEach(x=>x.remove());
  sw(bb.x-fs*.07,-1);sw(bb.x+bb.width+fs*.07,1)}

/* Die Szene: Tafel, dann Abspann; fertig() läuft nach dem Schließen (ruft das Schlussbild). start: 'tafel' oder 'abspann'. */
function endszene(fertig,start){
  const g=gen,ruhe=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches;
  let bildDa=false,stufe='',aus=false,bereit=false,lauf=0,wechsel=0,rafId=0,taste=null,musik=false,pos=0,pausiert=false,halt=0,sicht=0,hoehe=0,tempo=0;
  const fx=fenster('spielende','Ende. Das Abenteuer ist geschafft.',null,{esc:()=>naechste(),randZu:false});
  const ov=fx.ov,$o=s=>ov.querySelector(s);
  const aufraeumen=()=>{
    if(aus)return;aus=true;cancelAnimationFrame(rafId);clearTimeout(wechsel);removeEventListener('resize',beiGroesse);
    if(taste)document.removeEventListener('keydown',taste,true);
    if(musik){mu.loop=false;stopClip();stoppZurueck()}};
  const schliesse=()=>{aufraeumen();fx.zu();if(g===gen)fertig()};
  const beiGroesse=()=>{
    if(stufe==='tafel'){const box=$o('.etbild');if(box){setHTML(box,tafelSvg(innerWidth,innerHeight,bildDa?TAFEL_BILD:''));tafelSchwuenge(box)}}
    else if(stufe==='abspann')messen()};
  addEventListener('resize',beiGroesse);
  const naechste=()=>{if(!bereit)return;if(stufe==='tafel')zumAbspann();else if(stufe==='abspann')schliesse()};
  const sperre=ms=>{bereit=false;setTimeout(()=>{bereit=true},ms)};
  /* ---- Tafel ---- */
  const zurTafel=()=>{
    stufe='tafel';sperre(ruhe?200:1000);
    setHTML(ov,`<div class="et${ruhe?' ruhig':''}"><h1 id="spielende-titel" class="nurlesen">Ende. Das Abenteuer ist geschafft.</h1>
<div class="etkorn" aria-hidden="true"></div><div class="etbild" aria-hidden="true"></div><div class="etkratz k1" aria-hidden="true"></div><div class="etkratz k2" aria-hidden="true"></div>
<button class="etweiter" id="etweiter" type="button"${ruhe?'':' hidden'}>Weiter</button></div>`);
    const box=$o('.etbild');setHTML(box,tafelSvg(innerWidth,innerHeight,bildDa?TAFEL_BILD:''));tafelSchwuenge(box);
    ov.onclick=e=>{if(stufe==='tafel')naechste()};
    if(!ruhe){later(()=>{const b=$o('#etweiter');if(b&&stufe==='tafel')b.hidden=false},2200);wechsel=setTimeout(()=>{if(g===gen&&stufe==='tafel')zumAbspann()},5400)}
    ov.focus()};
  /* ---- Abspann ---- */
  const messen=()=>{
    const fe=$o('.abfenster'),band=$o('.abband');if(!fe||!band)return;
    sicht=fe.clientHeight;hoehe=band.offsetHeight;tempo=abspannTempo(sicht)};
  const setze=p=>{
    const max=abspannLaenge(hoehe,sicht);pos=Math.max(0,Math.min(max,p));
    const band=$o('.abband');if(band&&!ruhe)band.style.transform=`translate3d(0,${Math.round((sicht-pos)*10)/10}px,0)`;
    return pos>=max};
  const zumAbspann=()=>{
    clearTimeout(wechsel);stufe='abspann';sperre(ruhe?200:500);
    const zeilen=abspannZeilen(typeof ABSPANN!=='undefined'?ABSPANN:null);
    setHTML(ov,`<div class="ab${ruhe?' ruhig':''}"><h1 id="spielende-titel" class="nurlesen">Abspann</h1>
<div class="abfenster" id="abfenster" ${ruhe?'tabindex="0" role="region" aria-label="Abspann, mit den Pfeiltasten blättern"':''}><div class="abband" id="abband">${abspannHtml(zeilen)}</div></div>
<div class="ableiste">${ruhe?'':'<button class="btn sm alt" id="abpause" type="button" aria-pressed="false"><span aria-hidden="true">⏸</span> Anhalten</button>'}<span class="abmusik"></span><button class="btn sm gold" id="abskip" type="button">Überspringen</button></div></div>`);
    ov.onclick=null;
    const pk=$o('#abpause'),pause=an=>{pausiert=an;if(pk){setHTML(pk,an?'<span aria-hidden="true">▶</span> Weiter laufen':'<span aria-hidden="true">⏸</span> Anhalten');pk.setAttribute('aria-pressed',String(an))}};
    if(pk)pk.onclick=()=>pause(!pausiert);
    $o('#abskip').onclick=()=>{bereit=true;naechste()};
    messen();setze(0);
    if(!ruhe){
      const fe=$o('.abfenster');let y0=0,p0=0,bewegt=false,zeiger=null;
      fe.addEventListener('wheel',e=>{e.preventDefault();halt=0;setze(pos+e.deltaY)},{passive:false});
      fe.addEventListener('pointerdown',e=>{zeiger=e.pointerId;y0=e.clientY;p0=pos;bewegt=false;try{fe.setPointerCapture(e.pointerId)}catch(x){}});
      fe.addEventListener('pointermove',e=>{if(e.pointerId!==zeiger)return;if(Math.abs(e.clientY-y0)>8)bewegt=true;if(bewegt){halt=0;setze(p0+(y0-e.clientY))}});
      fe.addEventListener('pointerup',e=>{if(e.pointerId!==zeiger)return;zeiger=null;if(!bewegt)pause(!pausiert)}); // ein Tipp hält an und lässt weiterlaufen
      fe.addEventListener('pointercancel',()=>{zeiger=null});
      let t0=0;const schritt=t=>{
        if(aus||!fx.offen()||g!==gen){aufraeumen();return}
        const dt=t0?Math.min(.1,(t-t0)/1000):0;t0=t;
        if(!pausiert&&setze(pos+tempo*dt)){halt+=dt;if(halt>=3.5&&bereit){schliesse();return}}else if(pos<abspannLaenge(hoehe,sicht))halt=0;
        rafId=requestAnimationFrame(schritt)};
      rafId=requestAnimationFrame(schritt);
      /* Musik: nur bei eingeschaltetem Ton, ein vorhandenes Stück (Blumenwalzer, Orchesterfassung), mit dem vorhandenen Stopp-Knopf */
      if(!P.mute&&KATALOG.melodien.walzer){musik=true;mu.loop=true;spieleKlang(klangQuellen(KATALOG.melodien.walzer,'orchester'),$o('.abmusik'))}
    }
    (ruhe?$o('#abfenster'):ov).focus()};
  /* ---- Tasten: jede Taste auf der Tafel geht weiter; im Abspann Leertaste = Anhalten, Pfeile und Bild-Tasten blättern. Eine Taste auf einem Knopf bleibt dem Knopf. ---- */
  taste=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||['Shift','Control','Alt','Meta','Tab','Escape'].includes(e.key)||e.repeat&&stufe==='tafel')return;
    if(e.target&&e.target.tagName==='BUTTON'&&(e.key==='Enter'||e.key===' '))return;
    if(stufe==='tafel'){e.preventDefault();naechste();return}
    if(stufe!=='abspann'||ruhe)return;
    const k=e.key,s=Math.max(60,sicht*.8);
    if(k===' '){e.preventDefault();const pk=$o('#abpause');if(pk)pk.click()}
    else if(k==='ArrowDown'){e.preventDefault();halt=0;setze(pos+60)}
    else if(k==='ArrowUp'){e.preventDefault();halt=0;setze(pos-60)}
    else if(k==='PageDown'){e.preventDefault();halt=0;setze(pos+s)}
    else if(k==='PageUp'){e.preventDefault();halt=0;setze(pos-s)}
    else if(k==='Home'){e.preventDefault();halt=0;setze(0)}
    else if(k==='End'){e.preventDefault();setze(abspannLaenge(hoehe,sicht))}};
  document.addEventListener('keydown',taste,true);
  if(start==='abspann')zumAbspann();else tafelBildLaden().then(ok=>{bildDa=ok;if(!aus&&g===gen)zurTafel()})}
function pruefeEnde(){
  const z=W.z;
  /* Das Ende eines Akts meldet seit K24 der Ort (akt_ende), nicht mehr diese Stelle: hier nur der Fokus */
  fokus()}
/* Der Wächter hört in der Aufnahmephase, also vor dem Ort-Handler der Szene (sc.onclick). Er schützt die Szene und die Fenster (.ov2: Karte, Notizbuch). */
let letzterKlick=null;
if(typeof document!=='undefined')document.addEventListener('click',e=>{
  if(e.detail===0){letzterKlick=null;return} // über die Tastatur ausgelöst (Enter, Leertaste): nie ein Doppelklick, und kein Bezugspunkt für den nächsten Klick
  const v=letzterKlick,inSzene=!!(e.target.closest&&e.target.closest('#sc')),geschuetzt=inSzene||!!(e.target.closest&&e.target.closest('.ov2'));
  if(geschuetzt&&klickDurchgeklickt(v&&{...v,verbunden:v.ziel.isConnected,inert:!!(v.ziel.closest&&v.ziel.closest('[inert]'))},{t:e.timeStamp,x:e.clientX,y:e.clientY})){e.stopPropagation();e.preventDefault();
    /* Befund der Prüfung: Lag „Los geht’s“ (nach dem Rollen der Startseite) genau über einer Figur der Spielerwahl, ging ein schneller Tipp auf die Figur
       spurlos verloren. Er wählt weiter nicht (es könnte der zweite Tipp eines Doppeltipps sein), aber die Figur wird sichtbar vorgemerkt; der nächste Tipp wählt. */
    const sp=e.target.closest&&e.target.closest('.spielerwahl [data-sp]');
    if(sp){document.querySelectorAll('.spielerwahl [data-sp]').forEach(b=>b.classList.toggle('vorgemerkt',b===sp));sp.focus()}}
  letzterKlick={t:e.timeStamp,x:e.clientX,y:e.clientY,ziel:e.target,inSzene}},true);
if(typeof module!=="undefined")module.exports={Plakat,ortFolgePx,PIP_FOLGE,taktPlan,tippZiel,taktFazit,spielInstrument,sichtbareKarte,noteMidi,tonFuer,zielSchlaege,taktBewertung,naechsterOrt,markeBei,zeitenSchluessel,nebenAbstand,blickVon,beschriftung,capZeilen,szeneAusrichtung,nebenFigur,NEBEN_FIGUR,lageText,klangQuellen,pipLinks,pipX,massstab,flaechen,inFlaeche,tippMass,capAnker,skala,figurHoehe,PROPORTION,SPIELER,gueltigerSpieler,naechster,pfad,laenge,punktBei,tonStufe,notenbild,karteGeometrie,reiterWeiter,gegenstandBild,taschenRaster,seitenAufteilen,mischen,passtOptionen,klickDurchgeklickt,zeigtAnhoeren,buehnenDatei,zettelOrt,zettelZeilen,zettelProBlatt,zettelBlaetter,zettelTeil,zettelWisch,buehnenLage,BUEHNE,abspannZeilen,abspannLaenge,abspannTempo,abspannDauer,tafelSvg,tafelBildLage};
