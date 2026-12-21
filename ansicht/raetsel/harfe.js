"use strict";
/* Harfe stimmen über die Spannung (Einbau am 21.12.2026 nach der Werkstatt werkstatt/harfe/; vorher ordnete das Kind beim Instrumentenbauer vier Saiten nach ihrer Länge, Rätsel reihenfolge „saiten“).
   HARFE_HTML, harfeStimmen.
   Enthält auf oberster Ebene: HARFE_HTML, harfeStimmen.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* ---------- Harfe stimmen ----------
   Das Rätsel „saiten“ im Instrumentenbauer (raeume/instrumentenbauer.js, Flagge harfe_gestimmt) hat instrument:'harfe'; ansicht/raetsel/ordnen.js (reihenfolge) leitet hierher. Das Fenster zeigt die große Harfe
   mit vier verstimmten Saiten; man hält „straffer“ oder „lockerer“ (der Stimmschlüssel dreht), bis die Lichtfigur des Lichtzeichners stillsteht, und bestätigt mit „Die Saite stimmt!“; der Papier-Reiter
   hüpft, wenn sie stimmt. Wer nicht weiterkommt, bekommt vom Instrumentenbauer die Messlatte (Skala, Worte, Zahlen) angeboten; wer zügig ohne sie stimmt, darf „nach Gehör“ versuchen (ansicht/harfe/seite.js,
   Entscheidungen vom 19.12.2026 in docs/entscheidungen.md). Es gibt kein Scheitern: nichts reißt, kein Zähler, keine Zeit; Schließen vorher ändert nichts (Regel 15: immer ein Weg weiter).
   Sind alle Saiten gestimmt, wirkt WELT.lege mit der richtigen Reihenfolge der Karten aus den Daten wie früher das Ordnen (Fund, Lob, Wissen); die Darstellung und Bedienung sind die der Werkstatt.
   Prüfzugang für die Browser-Tests: window.__harfe (nur solange das Fenster offen ist). */
const HARFE_HTML=`<div class="mbox hfbox"><div id="stufen" role="group" aria-label="Weise wählen"><b id="harfe-titel">🎼 Harfe stimmen</b><span id="stufenchips" style="display:contents"></span><span id="stufenhinweis" role="status"></span><button id="hzu" class="knopf" type="button">✕ Schließen</button></div>
<main id="links">
  <div id="sprech" role="status"><img id="bauerbild" src="img/fig/instrumentenbauer.webp" alt="" hidden><p id="sprechtext"><b>Instrumentenbauer:</b> <span id="satz"></span></p><button id="naechste" type="button" hidden></button><button id="angebotJa" type="button" hidden></button><button id="angebotNein" type="button" hidden></button><button id="neu" type="button" hidden>Noch einmal, neu verstimmt</button><div id="antworten"></div></div>
  <div id="buehne">
    <div id="bildrahmen"><svg id="harfe" data-ohne-mass="Szene: die Saiten und die Stimmgabel sind Flächen im Bild, ihre Größe folgt dem Bild" viewBox="0 0 1280 714" preserveAspectRatio="xMidYMid meet" role="radiogroup" aria-label="Saiten der Harfe, wähle eine Saite"></svg></div>
    <div id="panel">
      <div id="lichtrahmen" role="img" aria-label="Lichtzeichner: Lichtfigur aus dem Ton der Saite und dem der Stimmgabel"><canvas id="licht"></canvas><div id="lichtname">Lichtzeichner</div></div>
      <div id="steuer">
        <div id="skalabox"><svg id="skala" viewBox="0 0 92 250" preserveAspectRatio="xMidYMid meet" aria-hidden="true"></svg></div>
        <div id="knoepfe">
          <button id="straffer" class="halt" type="button" aria-label="straffer: gedrückt halten dreht den Stimmschlüssel weiter, kurz tippen stimmt fein"></button>
          <button id="lockerer" class="halt" type="button" aria-label="lockerer: gedrückt halten dreht den Stimmschlüssel weiter, kurz tippen stimmt fein"></button>
        </div>
        <div id="zahlen" hidden></div>
      </div>
      <button id="bestaetigen" class="gross" type="button">Die Saite stimmt!</button>
    </div>
    <div id="notiert" role="status" hidden></div>
  </div>
  <div id="aktion"></div>
  <div id="meldung"><span id="zahlen2" hidden></span><span id="ansage" role="status" aria-live="polite"></span><span id="warn" role="status" aria-live="polite"></span></div>
</main>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><filter id="weich" filterUnits="userSpaceOnUse" x="0" y="0" width="1280" height="714"><feGaussianBlur stdDeviation="9"/></filter><filter id="weichRund" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter></defs></svg></div>`;
function harfeStimmen(id){
  const o=WELT.ort(RAEUME,W.z.raum,id);   // die Prüfung „schon gelöst“ macht reihenfolge() vorher
  const soll=o.raetsel.karten.map(k=>k.id),G=gen;
  let fertig=false,abgeschlossen=false,inst=null;
  const f=fenster('harfe','Harfe stimmen',()=>{
    stopVoice();if(inst)inst.zerstoeren();if(window.__harfe&&window.__harfe.fenster===f)delete window.__harfe;
    if(fertig&&!abgeschlossen)return abschluss(true);
    if(G!==gen)return;W.busy=false;zeichneOrte();const b=$(`#spl [data-id="${id}"]`);if(b)b.focus()},{randZu:false});
  W.busy=true;
  setHTML(f.ov,HARFE_HTML);
  f.ov.querySelector('#hzu').onclick=()=>f.zu();
  /* alle Saiten gestimmt: das Rätsel gilt als gelöst (WELT.lege mit der richtigen Reihenfolge der Daten); das Fenster schließt, sobald der Instrumentenbauer ausgesprochen hat
     (nach der Frage zu „nach Gehör“ erst, wenn das Kind schließt oder antwortet), Schließen vorher legt nichts fest */
  const abschluss=nachSchliessen=>{
    if(abgeschlossen||!fertig)return;abgeschlossen=true;
    const r=WELT.lege(W.z,RAEUME,id,soll);speichere();
    if(!nachSchliessen)f.zu();
    zeichneOrte();zeichneLeiste();W.busy=true;
    sprich(r.lines||[],()=>{if(r.wissen)notiereWissen(r.wissen);W.busy=false;speichere();pruefeEnde()})};
  const beiFertig=e=>{
    fertig=true;
    if(!e.zuegig)later(()=>{if(f.offen())abschluss(false)},ruhig()?1500:5200)};
  inst=HarfeSeite.erzeuge(f.ov,{bilder:'img/',audio:'audio/spiel/',suche:'',stumm:()=>!!P.mute,beiFertig});
  if(P.mute)addHTML(f.ov.querySelector('#meldung'),'<span id="hfton" role="status">Zum Hören den Ton einschalten: oben 🔇 antippen.</span>');
  window.__harfe={fenster:f,seite:inst,soll};
  /* wer die Frage zu „nach Gehör“ beantwortet hat (Ja oder Später), geht weiter: die Wahl bleibt in der Seite, das Fenster schließt */
  f.ov.querySelector('#angebotNein').addEventListener('click',()=>{if(fertig)later(()=>{if(f.offen())abschluss(false)},400)});
  const s=f.ov.querySelector('#harfe g.saite');if(s)s.focus({preventScroll:true})}
