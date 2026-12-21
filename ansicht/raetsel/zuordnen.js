"use strict";
/* Rätselart „Zuordnen“ (A24d, K28c): Kulissen und Musik einander zuordnen, aus ansicht.js unverändert hierher verschoben.
   Enthält: zuordnen(id), aufgerufen von loese() in ansicht/raetsel/loese.js (q.zuordnen), erst zur Laufzeit; auf oberster Ebene läuft hier nichts.
   Braucht aus den anderen Teilen unter ansicht/ und aus app.js: gen, W, WELT, RAEUME, fenster, stopVoice, toeneStill, zeichneOrte, zeichneLeiste, sprich, speak, bubble, split, vorspielen,
   speichere, pruefeEnde, notiereWissen, later, ruhig, setHTML, esc, $. Steht in skripte.json zwischen auswahl.js und dirigent.js, wo früher die Marke stand. */

/* ---------- Zuordnen (A24d, K28c) ----------
   Je Paar (Kulisse) eine Bildkarte mit Text und „▶ Vorspielen“ (der Bühnenbauer zupft die Musik auf dem Kontrabass), dazu eine Auswahl der Antworten
   (gemischt aus WELT.zuordnung). „✔ Passt das so?“ fragt WELT.ordneZu: falsch markiert je Paar, ob es stimmt, richtig wirkt wie gelöst. */
function zuordnen(id){
  const G=gen;let Z;
  try{Z=WELT.zuordnung(W.z,RAEUME,id,Math.random)}catch(e){console.error(e);W.busy=false;return}
  if(Z.geloest){W.busy=false;return sprich(['E|Das hast du schon zugeordnet.'],()=>pruefeEnde())}
  let fertig=false;
  const f=fenster('zuordnen','Zuordnen',()=>{stopVoice();toeneStill();if(G!==gen)return;W.busy=false;zeichneOrte();if(!fertig){const b=$(`#spl [data-id="${id}"]`);if(b)b.focus()}});
  W.busy=true;
  const wahl=p=>`<select class="zwahl" id="zw-${esc(p.id)}" aria-label="${esc(p.text)}: wie klingt die Musik?"><option value="">… bitte wählen</option>${Z.antworten.map(a=>`<option value="${esc(a.id)}">${esc(a.text)}</option>`).join('')}</select>`;
  setHTML(f.ov,`<div class="mbox"><div class="kopf"><div class="q" id="zuordnen-titel">🎭 Zuordnen</div><button class="btn sm alt" id="zzu">✕ Schließen</button></div><div class="rfrage" id="zfrage" aria-live="polite"></div><div class="zpaare">${Z.paare.map(p=>`<div class="zpaar" data-p="${esc(p.id)}">${p.bild?`<img src="${esc(p.bild)}" alt="">`:''}<div class="ztext"><b>${esc(p.text)}</b>${p.vorspiel?`<button class="btn sm alt zhoer" data-v="${esc(p.id)}" aria-label="${esc(p.text)}: vorspielen"><span aria-hidden="true">▶</span><span class="zlang"> Vorspielen</span></button>`:''}${wahl(p)}</div><span class="zok" aria-hidden="true"></span></div>`).join('')}</div><div class="row2"><button class="btn gold" id="zpruef">✔ Passt das so?</button></div></div>`);
  const frage=f.ov.querySelector('#zfrage');
  const zeigeZeilen=L=>{setHTML(frage,(L||[]).map(l=>{const[w,t]=split(l);return bubble(w,t)}).join(''));const T=(L||[]).map(split);let i=0;const lies=()=>{if(!f.offen()||i>=T.length)return;const[w,t]=T[i++];speak(t,lies,w)};lies()};
  f.ov.querySelectorAll('.zhoer').forEach(b=>b.onclick=()=>{const p=Z.paare.find(x=>x.id===b.dataset.v);stopVoice();vorspielen(p&&p.vorspiel,b)});
  f.ov.querySelectorAll('.zwahl').forEach(s=>s.onchange=()=>s.closest('.zpaar').classList.remove('stimmt','stimmtnicht'));
  f.ov.querySelector('#zzu').onclick=()=>f.zu();
  f.ov.querySelector('#zpruef').onclick=()=>{
    if(fertig)return;
    const w=Object.fromEntries(Z.paare.map(p=>[p.id,f.ov.querySelector('#zw-'+CSS.escape(p.id)).value]));
    if(Object.values(w).some(x=>!x)){const leer=Z.paare.find(p=>!w[p.id]);const sel=f.ov.querySelector('#zw-'+CSS.escape(leer.id));if(sel)sel.focus();return zeigeZeilen(['P|Wähl zuerst zu jeder Kulisse eine Musik aus.'])}
    const e=WELT.ordneZu(W.z,RAEUME,id,w);speichere();
    if(e.art==='falsch'){
      for(const p of Z.paare){const row=f.ov.querySelector(`.zpaar[data-p="${CSS.escape(p.id)}"]`);row.classList.toggle('stimmt',!!e.stimmt[p.id]);row.classList.toggle('stimmtnicht',!e.stimmt[p.id])}
      return zeigeZeilen(e.lines)}
    if(e.art!=='richtig'){f.zu();return}
    fertig=true;toeneStill();f.ov.querySelectorAll('button,select').forEach(b=>b.disabled=true);
    later(()=>{f.zu();zeichneOrte();zeichneLeiste();W.busy=true;
      sprich(e.lines,()=>{if(e.wissen)notiereWissen(e.wissen);W.busy=false;speichere();pruefeEnde()})},ruhig()?150:500)};
  zeigeZeilen(Z.frage);
  const b0=f.ov.querySelector('.zhoer,.zwahl');if(b0)b0.focus()}

