"use strict";
/* Tippen auf Orte. Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   Klick ins Leere (leerKlick, blase), schimmer, tippe, zurFigurSchauen, ablegen, antwort.
   Enthält auf oberster Ebene: leerNr, leerWeg, leerKlick, blase, schimmer, tippe, abstandZu, zurFigurSchauen, ablegen, antwort.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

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
  const sag=i=>{if(nr!==leerNr||i>=zeilen.length)return;speak(zeilen[i][1],()=>sag(i+1),zeilen[i][0])};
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
  if(RAEUME[W.z.raum].tiefe)return pipStellen(W.z.pos[0],W.z.pos[1],figurLinks); // Tiefenraum: Pip steht schräg hinter dem Kind (figuren.js)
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

