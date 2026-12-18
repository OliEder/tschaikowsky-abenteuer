"use strict";
/* Rätsel aus den Bausteinen der Daten. Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   loese(q,id): wählt die Rätselart (Zahlenschloss, Auswahl, Hörrätsel, Reihenfolge, Zuordnung, Spiel).
   Enthält auf oberster Ebene: loese.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* Rätsel aus data.js-Bausteinen: Zahlenschloss, Auswahl, Hörrätsel, Reihenfolge, Zuordnung, Spiel.
   Während eines Rätsels trägt die Welt die Klasse raetsel (Leiste und Pip sind dann ausgeblendet, sie überdeckten die Frage)
   und das Panel einen Knopf zurück in den Raum. */
function loese(q,id){
  const welt=$('.world'),aus=()=>{passtAb();welt.classList.remove('raetsel')};
  /* Der Fokus kommt in die Frage (erster freier Knopf), sonst bliebe er auf body und Tab erreichte zuerst die Orte hinter dem Rätsel */
  const fokusFrage=()=>{const b=panel().querySelector('button:not(:disabled):not(#zurueck)');if(b)b.focus()};
  const ende=()=>{
    aus();
    const g=WELT.geloest(W.z,RAEUME,id);
    mode('task');setHTML(panel(),'');zeichneOrte();zeichneLeiste();speichere();
    document.onkeydown=null; // Rätsel mit Tastensteuerung (Spiele) räumen ihren Handler nicht selbst weg
    sprich(g.lines,()=>folgt(g,()=>{W.busy=false;pruefeEnde()}))};
  /* wird NACH dem Aufbau der Rätselansicht angehängt, denn die Rätselfunktionen ersetzen das Panel */
  const zurueck=()=>{
    addHTML(panel(),'<button class="btn sm alt" id="zurueck">↩ Zurück zum Raum</button>');
    $('#zurueck').onclick=()=>{leave();setHTML(panel(),'');mode('task');W.busy=false;aus();fokus()};
    fokusFrage()};
  /* Notenspiel (B18): q.notenspiel={melodie,instrument,datei?}; gelöst, sobald das Kind mindestens einmal gespielt hat und das Fenster schließt (Punkte zählen nicht, es gibt kein Scheitern);
     schließt es vorher, bleibt alles wie es war und es steht wieder im Raum */
  if(q.notenspiel){const n=q.notenspiel;return notenspielFenster({mel:n.melodie,ins:n.instrument,datei:n.datei,beiZu:gespielt=>{if(gespielt)return ende();leave();setHTML(panel(),'');mode('task');W.busy=false;aus();fokus()}})}
  if(q.benennen)return pultAblauf(id);
  if(q.reihenfolge)return reihenfolge(id);
  if(q.dirigieren)return dirigentenpult(id);
  if(q.zuordnen)return zuordnen(id);
  welt.classList.add('raetsel');mode('task');
  if(q.code){code(q,ende);return zurueck()}
  if(q.choice&&Array.isArray(q.klaenge)&&q.klaenge.length){choice(panel(),{q:q.choice,a:q.a,why:q.why},()=>{stopClip();mu.onended=null;ende()});const kb=klaengeKnopf(q);zurueck();klaengeFolge(q,kb,null);return}
  if(q.choice){choice(panel(),{q:q.choice,a:q.a,why:q.why},ende);return zurueck()}
  if(q.hear){choice(panel(),{q:q.hear,a:q.a,why:q.why,clip:q.clip},ende);return zurueck()}
  if(q.passt){if(passtRaetsel(q,id,ende))zurueck();return}
  if(q.order){order(q,ende);return zurueck()}
  if(q.pairs){pairs(q,ende);return zurueck()}
  if(q.game){const los=()=>{GAMES[q.game](panel(),q,ende);zurueck()};return q.intro?dialog(panel(),[q.intro],los):los()}
  ende()}

