"use strict";
/* Ansicht der Spielwelt: Raum zeichnen, Figur laufen lassen, Leiste, Karte, Hinweise.
   Die Regeln stehen in welt.js, der Inhalt in raeume.js. Hier gibt es nur Darstellung und Bedienung.
   Von app.js kommen $, setHTML, dialog, speak, hud, hudWire, mode, panel, code, choice, GAMES, gen, P, save, draw, leave. */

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

if(typeof module!=='undefined')module.exports={naechster,pfad,laenge,punktBei};
