"use strict";
/* Fokus, Sprechblasen im Raum, Meldungen. Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   fokus, sprich, notiere, melde, notiereWissen, fund, Prüfung der Summen-Töne (summenPruefung, summenZeigen).
   Enthält auf oberster Ebene: fokus, sprich, notizZeit, notiere, melde, notiereWissen, fund, summenPruefungen, summenPruefung, summenZeigen.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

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
