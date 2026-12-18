"use strict";
/* Steuerung mit der Tastatur am Rechner (A21). Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   Laufen und Benutzen mit den Tasten, Hinweis, Fassung zeigen.
   Enthält auf oberster Ebene: TASTEN, tastLauf, TAST_RUHE_MS, tastRuhe, tastGesperrt, tastFrei, REICH, naechsterOrt, nahZeigen, tastSchritt, tastLos, tastStop, tastHinweis, tastHinweisWeg, fassungZeigen.
   Beim Laden: Auf oberster Ebene: if(typeof document!=='undefined'){…} hängt zwei keydown-Hörer an; sie benutzen W, TASTEN, tastRuhe erst beim Tastendruck. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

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
  if(!dir||W.busy||$('.ov2')||$('.world.raetsel')||!kannLaufen(RAEUME[z.raum])){tastLauf.id=0;speichere();nahZeigen();return}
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
