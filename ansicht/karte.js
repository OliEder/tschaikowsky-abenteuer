"use strict";
/* Raumwechsel, Karte, Aufleuchten, Pip fragt. Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   wechsle, karteOeffnen, LEUCHT_KNOPF, aufleuchten, pipFragt.
   Enthält auf oberster Ebene: wechsle, karteOeffnen, LEUCHT_KNOPF, aufleuchten, pipFragt.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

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
  setHTML(ov,`<div class="mbox"><div class="q"><img class="kbild" src="img/gegenstaende/stadtplan.webp" alt=""> Karte</div><svg viewBox="0 0 160 100" class="kartesvg" aria-hidden="true"><image href="img/karte.jpg" width="160" height="100" preserveAspectRatio="xMidYMid slice"/>${wege}${pins}<g id="kmarke" transform="translate(${S[aktuell].x} ${S[aktuell].y})"><circle r="2.4"/></g></svg><div class="kfuss"><div class="ziele" role="group" aria-label="Ziele">${Object.entries(S).map(([id,s])=>`<button class="btn sm${id===aktuell?' alt':''}${zu2(id)?' gesperrt':''}" data-st="${id}"${id===aktuell?' aria-label="'+esc(s.name)+' (hier)"':zu2(id)?' aria-label="'+esc(s.name)+' (noch zu)" title="'+esc(s.name)+'"':''}>${id===aktuell?'📍 '+esc(s.name):zu2(id)?'<span aria-hidden="true">🔒</span>':esc(s.name)}</button>`).join('')}</div><button class="btn sm alt" id="knb" aria-label="Notizbuch öffnen"><img class="kbild" src="img/ui/notizbuch-icon.webp" alt=""> Notizbuch</button><button class="btn sm alt" id="kzu">↩ Zurück</button></div></div>`);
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

