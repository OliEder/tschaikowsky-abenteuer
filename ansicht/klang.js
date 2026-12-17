"use strict";
/* Klänge mit Rückfall (A17) und Stopp. Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   klangQuellen, spieleKlang, melodieKlang; Stopp-Knopf (stoppAn, klangStopp, stoppKnopf).
   Enthält auf oberster Ebene: klangQuellen, klangNr, spieleKlang, melodieKlang, stoppAn, STOPP_TEXT, muLaeuft, stoppOrt, stoppZurueck, klangStopp, stoppKnopf.
   Beim Laden: Auf oberster Ebene: if(typeof document!=='undefined'){…} hängt Hörer für click und keydown (Esc) an; sie benutzen stoppAn, muLaeuft, klangStopp, stoppKnopf, P erst beim Auslösen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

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

