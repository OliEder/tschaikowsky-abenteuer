"use strict";
/* Klick-Schutz am Dateiende. Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   letzterKlick (let) und der Hörer, der Doppelklicks auf Szene und Fenster verwirft (klickDurchgeklickt steht in rein_bedienung.js).
   Enthält auf oberster Ebene: letzterKlick.
   Beim Laden: Auf oberster Ebene: let letzterKlick=null und document.addEventListener('click',…) (nur im Browser); der Hörer benutzt klickDurchgeklickt erst beim Klick. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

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
