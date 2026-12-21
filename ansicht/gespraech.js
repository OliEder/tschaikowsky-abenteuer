"use strict";
/* Hören-Orte und Gespräche. Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   hoeren, gespraech.
   Enthält auf oberster Ebene: hoeren, gespraech.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* Hören-Ort: die Melodie spielt in der Fassung des Orts (bei Ton aus nicht von selbst), beim ersten Mal erzählt die Erzählerin und danach kommt der Hinweis.
   Wird das Spiel mitten in der Erzählung verlassen, läuft die Rückmeldung nicht mehr (gen); der Hörstand (gehoert:) ist schon gespeichert. */
function hoeren(r,weiter,fassung){
  const m=KATALOG.melodien[r.melodie];
  /* Hat das Kind die Melodie schon notiert, zeigt eine kleine Notenzeile, was erklingt (mitlaufend) */
  if(m&&W.z.flaggen['notiert:'+r.melodie]&&Array.isArray(m.noten))notenzeile(m,klangQuellen(m,fassung||'orchester')[0]);
  /* die Fassung des Orts (K22a: Spieluhr und Musikdose spieluhr, sonst orchester); fehlt die Datei, der Ausschnitt */
  if(m&&!P.mute)melodieKlang(r.melodie,fassung||'orchester');
  /* Die Flagge notiert:<id> steht erst beim Hinweis: Wurde das Spiel mitten in der Erzählung verlassen, kommt er beim nächsten Antippen nach. */
  const flagge='notiert:'+r.melodie;
  sprich(r.lines,()=>{
    if(m&&(r.erstmals||!W.z.flaggen[flagge])){W.z.flaggen[flagge]=true;notiere((W.z.flaggen['kennt:'+r.melodie]?m.name+' '+m.fundort:'Eine Melodie '+m.fundort)+'. Die Noten stehen im Notizbuch.')}
    weiter()})}

/* Gespräch: Knoten sprechen, dann die Antworten als Knöpfe. Ziffern wählen, „Gespräch beenden“ geht immer.
   Die gewählte Antwort bleibt kurz stehen, danach folgt der nächste Knoten. Ein Knoten mit Wissen meldet es nach dem letzten Satz. */
function gespraech(r){
  const o=r.ort,g=gen;
  /* Nach dem Gespräch: Auftritte zurücknehmen (wer abbricht, sieht die Figur wieder und kann neu beginnen), Orte, Leiste und Knöpfe nach den Flaggen.
     Die Leiste erst jetzt: Eine Gabe (der Stadtplan) kommt mit der Antwort in die Tasche, erscheint aber erst, wenn die Zeilen dazu gelesen sind. */
  const ende=()=>{
    if(g!==gen)return;
    document.onkeydown=null;panel().classList.remove('gesp');setHTML(panel(),'');cast(null);sprecherZeigen(null);mode('task');W.busy=false;
    W.gespraech=null;W.fort.clear();W.pipSzene=false;zeichneOrte();zeichneLeiste();knoepfe();pruefeEnde()};
  if(!r.knoten)return ende();
  /* Auftritt beim Erreichen eines Knotens: die Figur blendet aus (Überblendung in welt.css), Pip erscheint */
  const auftritt=kid=>{
    const k=WELT.key(W.z.raum,o),a=AUFTRITT[k];
    if(!a||a.knoten!==kid)return;
    if(a.fort){W.fort.add(k);const f=$(`#spl [data-id="${o}"]`);if(f){f.classList.add('fort');f.setAttribute('tabindex','-1');f.setAttribute('aria-hidden','true')}}
    if(a.pip){W.pipSzene=true;knoepfe()}};
  const zeige=kid=>{
    const k=WELT.knoten(W.z,RAEUME,o,kid);
    W.gespraech={ort:o,knoten:kid}; // der laufende Knoten (für Auftritte und Tests)
    auftritt(kid);
    if(Array.isArray(k.leuchtet))aufleuchten(k.leuchtet);
    /* K27: ein Knoten mit takt spielt die Melodie in dieser Fassung (der Knopf „Im Takt drehen“ öffnet das Kurbeln im Takt, ansicht/noten.js taktKnopf); ist sie notiert, läuft die kleine Notenzeile mit.
       zeigt: nach dem Geschenk leuchtet der Notizbuch-Knopf und öffnet die Seite der Instrumente. */
    if(k.takt&&KATALOG.melodien[k.takt.melodie]){const m=KATALOG.melodien[k.takt.melodie];taktKnopf(m,klangQuellen(m,k.takt.fassung)[0])}
    if(k.zeigt==='notizbuch:instrumente'){W.nbSeite='instrumente';aufleuchten(['notizbuch'])}
    if(k.zeigt==='tasche')aufleuchten(['tasche']); // das Geschenk steckt in der Tasche (K33c)
    if(k.vorspiel)vorspielen(k.vorspiel,null); // K28b: jemand spielt die Melodie auf seinem Instrument (eigener Stopp-Knopf)
    sprich(k.lines,()=>{
      if(g!==gen)return;
      if(k.wissen)notiereWissen(k.wissen);
      antworten(kid,k)})};
  const antworten=(kid,k)=>{
    if(g!==gen)return;
    W.busy=true;
    const box=panel(),opt=k.optionen;
    box.classList.add('gesp');
    const [w0,t0]=k.lines&&k.lines.length?split(k.lines[k.lines.length-1]):['',''];
    const frage=t0?`Antworten auf ${(WHO[w0]||['',''])[1]?(WHO[w0][1]+': '):''}„${t0}“`:'Antworten';
    /* Wer zuletzt gesprochen hat, bleibt da, solange die Antworten stehen: rundes Bild und Name im Feld, die Raumfigur leuchtet (A18: keine große Figur in der Welt) */
    /* Geführte Gespräche (gefuehrt:true, die Anfangsszene) haben kein „Gespräch beenden“, und Escape beendet sie nicht (A18 mit K21) */
    const da=!!(w0&&FIG[w0]&&WHO[w0]),gefuehrt=WELT.ort(RAEUME,W.z.raum,o).gefuehrt===true;
    setHTML(box,`${da?`<div class="wer" aria-hidden="true"><img class="av" src="img/fig/${FIG[w0][0]}.webp" alt=""><b>${esc(WHO[w0][1])}</b></div>`:''}<div class="antw" role="group" aria-label="${esc(frage)}">${opt.map((a,n)=>`<button class="opt" data-i="${a.i}">${n+1}. ${esc(a.text)}</button>`).join('')}</div>${gefuehrt?'':'<button class="btn sm alt" id="gend">Gespräch beenden</button>'}<div class="du" id="du" aria-live="polite" aria-atomic="true"></div>`);
    if(da)sprecherZeigen(w0);
    let gewaehlt=false;
    const waehle=i=>{
      if(gewaehlt||g!==gen)return;
      const a=opt.find(x=>x.i===i),w=WELT.waehle(W.z,RAEUME,o,kid,i);
      if(!w.ok)return;
      gewaehlt=true;document.onkeydown=null;
      speichere();zeichneOrte();knoepfe(); // Flaggen der Antwort: Orte erscheinen oder verschwinden, Knöpfe nach pip_da und nb_da (die Leiste erst am Ende)
      box.querySelector('.antw').remove();const ge=$('#gend');if(ge)ge.remove();
      setHTML($('#du'),esc(a.text)); // die Live-Region war schon da: nur ihr Inhalt wechselt
      later(()=>{if(Number.isInteger(w.akt_ende)){ende();return aktEnde(w.akt_ende,()=>{})}if(w.ende||!w.weiter)ende();else zeige(w.weiter)},700)};
    box.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>waehle(+b.dataset.i));
    if($('#gend'))$('#gend').onclick=ende;
    document.onkeydown=e=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return;
      if(/^[1-9]$/.test(e.key)&&+e.key<=opt.length)waehle(opt[+e.key-1].i);
      else if(e.key==='Escape'&&!gefuehrt)ende();
      else if(e.key==='Tab'){ // Fokusfalle: Tab bleibt bei den Antworten, „Gespräch beenden“ und dem Notizbuch (das im Gespräch offen sein darf); das Spiel dahinter ist ohnehin gesperrt (busy)
        const nbk=$('#nbbtn'),k=[...box.querySelectorAll('button'),...(nbk&&!nbk.hidden?[nbk]:[])],n=k.length,i=k.indexOf(document.activeElement);
        if(!n)return;e.preventDefault();k[i<0?0:(i+(e.shiftKey?-1:1)+n)%n].focus()}};
    const erste=box.querySelector('[data-i]');if(erste)erste.focus()};
  /* Tschaikowskis Rat (K22): Kommt das Kind oft ohne Neues, spricht er zuerst seinen Hinweis (rat.lines), dann beginnt das Gespräch wie gewohnt */
  if(r.rat&&Array.isArray(r.rat.lines)&&r.rat.lines.length)sprich(r.rat.lines,()=>{if(g===gen)zeige(r.knoten)});
  else zeige(r.knoten)}

