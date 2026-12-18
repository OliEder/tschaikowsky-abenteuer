"use strict";
/* Rätsel „Welches Stück passt?“. Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   passtReihe, passtAb, passtRaetsel.
   Enthält auf oberster Ebene: passtReihe, passtAb, passtRaetsel.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* „Welches Stück passt?“: links das Blatt mit Notenbild und Summen, rechts drei bis vier Klänge als Nummern, ohne Namen und gemischt.
   Jede Nummer hat zwei Knöpfe: ▶ spielt den Klang, „Das ist Klang n“ wählt ihn. Die Ziffern 1 bis 4 spielen den Klang und setzen den Fokus auf „Das ist Klang n“.
   Die Reihenfolge steht fest, solange das Spiel läuft (passtReihe): Klang 2 bleibt Klang 2, auch nach „Zurück zum Raum“.
   Gibt true zurück, wenn das Rätsel steht; bei kaputten Daten geht es gleich weiter (false), damit das Kind nicht hängen bleibt.
   Die Frage bleibt ungesprochen (neuer Text, ihr Raum ist noch nicht fertig); der Hinweis (why) kommt wie bei den anderen Rätseln als Pips Stimme. */
const passtReihe=new Map();
/* räumt den Tastenhörer des offenen Rätsels „Welches Stück passt?“ weg (es gibt höchstens einen) */
let passtAb=()=>{};
function passtRaetsel(q,id,ende){
  const mel=KATALOG.melodien,box=panel(),g=gen,schluessel=JSON.stringify([W.z.raum,id,q.passt,q.optionen]);
  let ids=passtReihe.get(schluessel);
  if(!ids){
    try{ids=passtOptionen(q,mel,Math.random,id=>!!W.z.flaggen['gehoert:'+id])}catch(e){console.error(e);ende();return false}
    passtReihe.set(schluessel,ids)}
  const ziel=mel[q.passt];
  let bild;
  try{bild=notenbild(notenAnfang(ziel.noten,ziel.takt,melodieAnfang(ziel)),ziel.takt)}catch(e){console.error(e);bild='<p class="note">Das Notenbild fehlt gerade. Hör dir die Klänge an!</p>'}
  setHTML(box,`<div class="q">Welcher Klang passt zu den Noten?</div><div class="passt"><div class="blatt">${bild}${ziel.summen?`<span data-summen="${esc(ziel.summen)}"></span>`:''}</div><div class="klaenge" role="group" aria-label="Die Klänge">${ids.map((m,n)=>`<div class="kl"><button class="btn sm alt" data-clip="${esc(mel[m].ausschnitt)}" aria-label="Klang ${n+1} anhören">▶ ${n+1}</button><button class="opt" data-i="${n}" aria-label="Das ist Klang ${n+1}">Das ist Klang ${n+1}</button></div>`).join('')}</div></div><div id="fb"></div>`);
  const wurzel=box.querySelector('.passt'),spiel=[...wurzel.querySelectorAll('.kl [data-clip]')],wahl=[...wurzel.querySelectorAll('.kl .opt')];
  summenZeigen(wurzel);
  let fertig=false;
  wahl.forEach(b=>b.onclick=()=>{
    if(fertig)return;
    const n=+b.dataset.i;
    if(ids[n]===q.passt){
      fertig=true;stopClip();b.classList.add('ok');b.setAttribute('aria-label',`Klang ${n+1}: richtig`);
      wahl.forEach(x=>x.disabled=true);setHTML($('#fb'),'');solved(box,ende);
      const nx=$('#nx');if(nx)nx.focus()}
    else{
      shake(b);b.classList.add('bad');b.setAttribute('aria-label',`Klang ${n+1}: nicht richtig`);b.disabled=true;stopClip();hintLine(q.why);
      spiel[n].focus()}}); // ein gesperrter Knopf behielte den Fokus nicht
  /* Ziffern: nur solange dieses Rätsel steht und kein Fenster (Notizbuch, Karte) offen ist; das Notizbuch schluckt Tasten schon in der Aufnahmephase.
     Der Hörer geht weg, wenn das Rätsel endet (passtAb: Lösung, „Zurück zum Raum“, neues Spiel) oder das Spiel verlassen wird (der Wächter bemerkt es binnen 250 ms). */
  passtAb();
  let wache=0;
  const taste=e=>{
    if(g!==gen||!wurzel.isConnected)return passtAb();
    if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||!/^[1-9]$/.test(e.key)||$('.ov2'))return;
    const n=+e.key-1;
    if(!spiel[n])return;
    e.preventDefault();clip(spiel[n].dataset.clip);
    (wahl[n].disabled?spiel[n]:wahl[n]).focus()};
  passtAb=()=>{clearInterval(wache);document.removeEventListener('keydown',taste);passtAb=()=>{}};
  document.addEventListener('keydown',taste);
  wache=setInterval(()=>{if(g!==gen||!wurzel.isConnected)passtAb()},250);
  return true}

