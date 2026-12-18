"use strict";
/* Notenbild (rein). Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   Das Notenbild als SVG aus Tonhöhen und Dauern (tonStufe, notenbild).
   Enthält auf oberster Ebene: TONSTUFE, E4, DAUERN, tonStufe, SCHLUESSEL_PFAD, KREUZ_PFAD, BE_PFAD, notenbild.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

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

