"use strict";
/* Dirigentenpult (A24b, K28b). Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   DIRIGIER_TEMPO, DIRIGIER_LAUT, reglerWert, dirigentenpult.
   Enthält auf oberster Ebene: DIRIGIER_TEMPO, reglerWert, dirigentenpult.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* ---------- Dirigentenpult (A24b, K28b) ----------
   Ein Fenster mit dem Auftrag des Dirigenten, zwei Reglern (Tempo und Lautstärke, Stufen als Wörter aus den Daten) und „▶ Spielen“: die Probe klingt
   (Fassung aus den Daten), Tempo und Lautstärke ändern sich beim Schieben hörbar. „🎼 So dirigiere ich!“ fragt WELT.dirigiere: noch (Rückmeldung je
   Abweichung, die passenden Regler bekommen ein Häkchen), weiter (nächster Durchgang) oder richtig (Lohn wie beim Lösen). Kein Scheitern. */
const DIRIGIER_TEMPO=[.7,1.3],DIRIGIER_LAUT=[.2,1];
const reglerWert=(i,n,[a,b])=>n>1?a+(b-a)*i/(n-1):(a+b)/2;
function dirigentenpult(id){
  const G=gen;let d;
  try{d=WELT.dirigieren(W.z,RAEUME,id,KATALOG)}catch(e){console.error(e);W.busy=false;return}
  if(d.geloest){W.busy=false;return sprich(['E|Das Orchester hat schon so gespielt, wie der Dirigent es wollte.'],()=>pruefeEnde())}
  let st={tempo:d.start.tempo,laut:d.start.laut},fertig=false;
  const mel=KATALOG.melodien[d.melodie]||{},quellen=klangQuellen(mel,d.fassung);
  const f=fenster('dirigieren','Dirigentenpult',()=>{stopVoice();stopClip();mu.playbackRate=1;mu.volume=1;if(G!==gen)return;W.busy=false;zeichneOrte();if(!fertig){const b=$(`#spl [data-id="${id}"]`);if(b)b.focus()}});
  W.busy=true;
  const regler=(art,name,stufen)=>`<div class="dregler" data-r="${art}"><label for="dr-${art}">${name}: <b class="dwort" id="dw-${art}"></b><span class="dok" aria-hidden="true"></span></label><input type="range" id="dr-${art}" min="0" max="${stufen.length-1}" step="1"><div class="dstufen" aria-hidden="true">${stufen.map(w=>`<span>${esc(w)}</span>`).join('')}</div></div>`;
  setHTML(f.ov,`<div class="mbox"><div class="kopf"><div class="q" id="dirigieren-titel">🎼 Dirigieren</div><button class="btn sm alt" id="dzu">✕ Schließen</button></div><p class="note" id="ddurch"></p><div class="rfrage" id="dfrage" aria-live="polite"></div><div class="dregs">${regler('tempo','Tempo',d.regler.tempo)}${regler('laut','Lautstärke',d.regler.laut)}</div><div class="row2"><button class="btn sm alt" id="dspiel"><span aria-hidden="true">▶</span> Spielen</button><button class="btn gold" id="dpruef">🎼 So dirigiere ich!</button></div></div>`);
  const frage=f.ov.querySelector('#dfrage'),durch=f.ov.querySelector('#ddurch'),spiel=f.ov.querySelector('#dspiel');
  const zeigeZeilen=L=>{setHTML(frage,(L||[]).map(l=>{const[w,t]=split(l);return bubble(w,t)}).join(''));const T=(L||[]).map(split);let i=0;const lies=()=>{if(!f.offen()||i>=T.length)return;const[w,t]=T[i++];speak(t,lies,w)};lies()};
  const durchText=()=>{durch.textContent=d.durchgaenge>1?`Durchgang ${d.durchgang+1} von ${d.durchgaenge}`:''};
  const klangAnpassen=()=>{mu.playbackRate=reglerWert(st.tempo,d.regler.tempo.length,DIRIGIER_TEMPO);mu.volume=reglerWert(st.laut,d.regler.laut.length,DIRIGIER_LAUT)};
  const zeigeRegler=()=>{for(const art of['tempo','laut']){const i=f.ov.querySelector('#dr-'+art);i.value=String(st[art]);const w=d.regler[art][st[art]];i.setAttribute('aria-valuetext',w);f.ov.querySelector('#dw-'+art).textContent=w}};
  for(const art of['tempo','laut'])f.ov.querySelector('#dr-'+art).addEventListener('input',e=>{st[art]=+e.target.value;f.ov.querySelector(`.dregler[data-r="${art}"]`).classList.remove('passt');zeigeRegler();if(stoppAn&&stoppAn.knopf===spiel)klangAnpassen()});
  spiel.onclick=()=>{if(!quellen.length)return;spieleKlang(quellen,spiel);klangAnpassen()};
  f.ov.querySelector('#dzu').onclick=()=>f.zu();
  f.ov.querySelector('#dpruef').onclick=()=>{
    if(fertig)return;
    const e=WELT.dirigiere(W.z,RAEUME,id,st);speichere();
    if(e.art==='noch'){
      for(const art of['tempo','laut'])f.ov.querySelector(`.dregler[data-r="${art}"]`).classList.toggle('passt',!!(e.passt&&e.passt[art]));
      return zeigeZeilen(e.lines)}
    if(e.art==='weiter'){d=WELT.dirigieren(W.z,RAEUME,id,KATALOG);f.ov.querySelectorAll('.dregler').forEach(x=>x.classList.remove('passt'));durchText();return zeigeZeilen(e.lines)}
    if(e.art!=='richtig'){f.zu();return}
    fertig=true;f.ov.querySelectorAll('button,input').forEach(b=>b.disabled=true);
    later(()=>{f.zu();zeichneOrte();zeichneLeiste();W.busy=true;
      sprich(e.lines,()=>{if(e.wissen)notiereWissen(e.wissen);W.busy=false;speichere();pruefeEnde()})},ruhig()?150:500)};
  zeigeRegler();durchText();zeigeZeilen(d.auftrag);
  f.ov.querySelector('#dr-tempo').focus()}

