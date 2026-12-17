"use strict";
/* Laufen, Pip, Blickrichtung. Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   raumMass, heldTransform, animiere, pipStellen, woText, BLICK, pipSetzen, figurenBlick, pipTippStellen, gehe.
   Enthält auf oberster Ebene: raumMass, heldTransform, animiere, pipStellen, woText, BLICK, blickVon, pipSetzen, figurenBlick, pipTippStellen, gehe.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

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

