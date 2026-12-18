"use strict";
/* Auswahl mit Klängen und Vorspiel mit Einzeltönen (A24c, A24d). Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   klaengeFolge, klaengeKnopf, VORSPIEL_MS, vorspielen.
   Enthält auf oberster Ebene: klaengeFolge, klaengeKnopf, VORSPIEL_MS, vorspielen.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* ---------- Auswahl mit Klängen (A24c, K28c) ----------
   Mit der Frage spielen die Klänge nacheinander (etwa erst der Marsch, dann die Rohrflöten); „🔁 Noch einmal hören“ ist dabei der Stopp-Knopf
   und spielt die Folge danach wieder. Bei Ton aus klingt nichts. */
function klaengeFolge(q,knopf,fertig){
  const L=q.klaenge.map(k=>klangQuellen(KATALOG.melodien[k.melodie],k.fassung||'orchester')).filter(x=>x.length);
  if(P.mute||!L.length)return fertig&&fertig();
  let i=0;const G=gen;
  const naechster=()=>{if(G!==gen)return;if(i>=L.length){mu.onended=null;return fertig&&fertig()}
    const q=L[i++];spieleKlang(q,knopf&&knopf.isConnected?knopf:null);
    mu.onended=()=>{if(!q.some(x=>decodeURI(mu.src).endsWith(x)))return;mu.onended=null;naechster()}}; // nur das natürliche Ende dieses Klangs (Stopp pausiert, ended kommt dann nicht)
  naechster()}
function klaengeKnopf(q){
  const b=document.createElement('button');b.className='btn sm alt';b.id='knochmal';setHTML(b,'<span aria-hidden="true">🔁</span> Noch einmal hören');
  const box=panel();box.insertBefore(b,box.querySelector('.q')?box.querySelector('.q').nextSibling:box.firstChild);
  b.onclick=()=>klaengeFolge(q,b,null);return b}

/* ---------- Vorspiel mit Einzeltönen (A24d, K28b/K28c) ----------
   Jemand spielt eine Melodie auf einem Instrument (vorspiel:{instrument,melodie}): die Töne der Melodie aus audio/spiel in der Lage des Instruments,
   die Dauern aus dem Katalog. Tempo je Einheit: VORSPIEL_MS (der Schneeflockenwalzer langsamer gezupft, Wunsch aus K30). Der Knopf wird zum Stopp,
   ohne Knopf erscheint der eigene. Gibt true zurück, wenn etwas spielt. */
const VORSPIEL_MS={standard:180,schneeflocken:125};
function vorspielen(v,knopf){
  const m=v&&KATALOG.melodien[v.melodie],K=v&&KATALOG.instrumente[v.instrument];
  if(!m||!Array.isArray(m.noten)||!K||P.mute)return false;
  const G=gen,ms=VORSPIEL_MS[v.melodie]||VORSPIEL_MS.standard;let aus=false,uhr=[],bis=0;
  stoppKnopf(knopf,()=>{aus=true;uhr.forEach(clearTimeout);toeneStill()},()=>!aus&&performance.now()<bis);
  stopClip();
  spielIndex().then(I=>{
    if(aus||G!==gen)return;const ins=spielInstrument(I,v.instrument,'gezupft');if(!ins){aus=true;return}
    /* gespielt wird der Anfang, den die kleinen Ansichten zeigen (anfang Takte); Pausen ('r') haben keinen Ton und zählen für die Zeit */
    let t=0;for(const[n,d]of notenAnfang(m.noten,m.takt,melodieAnfang(m))){const ton=tonFuer(ins,n,K.lage||0);if(ton)uhr.push(later(()=>{if(!aus)tonSpielen(ton)},t));t+=d*ms}
    bis=performance.now()+t+600});
  bis=performance.now()+60000; // bis der Index da ist
  return true}

