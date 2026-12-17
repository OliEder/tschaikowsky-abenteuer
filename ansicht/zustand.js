"use strict";
/* Gemeinsamer Zustand und Einstieg. Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   SYMBOL, SPIELER, das laufende Spiel W (let), Spielstand prüfen (weltZustand), speichere, ruhig, weltKnopf (Einhängestelle für app.js), startWelt, Schalter „Tippstellen zeigen“.
   Enthält auf oberster Ebene: SYMBOL, SPIELER, gueltigerSpieler, heldBild, W, einfach, weltZustand, speichere, ruhig, weltKnopf, startWelt, tippstellenZeigen, tippstellenSchalter.
   Beim Laden: nichts; nur Deklarationen. W steht hier, vor allen Dateien, die es benutzen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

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

