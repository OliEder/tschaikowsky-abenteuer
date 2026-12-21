"use strict";
/* Bildkarten ordnen (A22, K24/K25). Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   Rätselart „ordnen“ (reihenfolge); mit instrument:'harfe' am Rätsel öffnet statt der Karten das Stimmen der Harfe (ansicht/raetsel/harfe.js).
   Enthält auf oberster Ebene: reihenfolge.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* ---------- Bildkarten ordnen (A22, K24/K25) ----------
   Ein Fenster mit großen Bildkarten (WELT.karten: gemischt, nie schon richtig), die das Kind in eine Reihe legt: Ziehen auf einen anderen Platz, Antippen und dann
   den Platz antippen, Tastatur (Pfeil links und rechts verschiebt die Karte). Geprüft wird erst mit dem Knopf „So ist es richtig?“ (WELT.lege): Bei vier Karten gibt
   es 24 Lagen, eine Prüfung nach jedem Zug lohnte das Durchprobieren ohne Hinsehen. Falsch: die Figur sagt ihre Zeilen (kein Tadel), die Karten bleiben liegen;
   richtig: Fenster zu, die Zeilen, Fund und Wissen wie bei jedem gelösten Rätsel. Die Bilder tragen ihren Kurztext als alt. */
function reihenfolge(id){
  const welt=$('.world'),G=gen;
  let K=WELT.karten(W.z,RAEUME,id,Math.random),lage=K.karten.slice(),gewaehlt=-1,fertig=false;
  if(K.geloest){W.busy=false;return sprich(['E|Das hast du schon geordnet.'],()=>pruefeEnde())}
  if(((WELT.ort(RAEUME,W.z.raum,id)||{}).raetsel||{}).instrument==='harfe')return harfeStimmen(id);   // die große Harfe (Rätsel saiten, instrument harfe) wird gestimmt statt geordnet (ansicht/raetsel/harfe.js); gelöst wird mit derselben richtigen Reihenfolge
  const n=lage.length,zu=f2=>{};
  const f=fenster('reihe',K.karten.some(k=>Number.isFinite(k.laenge))?'Klangstäbe ordnen':'Bilder ordnen',()=>{stopVoice();if(G!==gen)return;W.busy=false;zeichneOrte();if(!fertig){const b=$(`#spl [data-id="${id}"]`);if(b)b.focus()}});
  W.busy=true;
  setHTML(f.ov,`<div class="mbox"><div class="kopf"><div class="q" id="reihe-titel">${K.karten.some(k=>Number.isFinite(k.laenge))?'🔔 Klangstäbe ordnen':'🖼️ Bilder ordnen'}</div><button class="btn sm alt" id="rzu">✕ Schließen</button></div><div class="rfrage" id="rfrage" aria-live="polite">${(K.frage||[]).map(l=>{const[w,t]=split(l);return bubble(w,t)}).join('')}</div><div class="kartenreihe" id="kreihe" role="list" aria-label="Bilder in einer Reihe, von links nach rechts">${lage.map((k,i)=>`<div class="kplatz" role="listitem" data-platz="${i}"><span class="knr" aria-hidden="true">${i+1}</span><button class="karte" data-i="${i}"></button></div>`).join('')}</div><div class="row2"><button class="btn gold" id="rpruef">✔ So ist es richtig?</button></div></div>`);
  const reihe=f.ov.querySelector('#kreihe');
  /* Klangstäbe (K28b): statt eines Bilds ein Stab nach seiner Länge; Antippen spielt seinen Ton (Einzelton über Web Audio) */
  const maxL=Math.max(...K.karten.map(k=>Number.isFinite(k.laenge)?k.laenge:0),1);
  const bildVon=k=>Number.isFinite(k.laenge)?`<svg class="stab" viewBox="0 10 40 24" aria-hidden="true"><rect x="${(20-18*k.laenge/maxL).toFixed(1)}" y="16" width="${(36*k.laenge/maxL).toFixed(1)}" height="12" rx="2"/><circle cx="${(20-18*k.laenge/maxL+3).toFixed(1)}" cy="22" r="1.3"/><circle cx="${(20+18*k.laenge/maxL-3).toFixed(1)}" cy="22" r="1.3"/></svg><span class="stabtext">${esc(k.text)}</span>`
    :k.bild?`<img src="${esc(k.bild)}" alt="${esc(k.text)}">`:`<span class="kplatzhalter">${esc(k.text)}</span>`;
  const stabTon=k=>{if(!k||typeof k.klang!=='string')return;const datei=k.klang.replace(/^audio\/spiel\//,'');
    spielIndex().then(I=>{let v=0;if(I)for(const ins of Object.values(I.instrumente||{}))for(const t of Object.values(ins.toene||{}))if(t.datei===datei)v=t.vorlauf_ms||0;tonSpielen({datei,vorlauf_ms:v})})};
  const zeichne=fokusAuf=>{
    lage.forEach((k,i)=>{const b=reihe.querySelector(`.karte[data-i="${i}"]`);
      if(b.dataset.k!==k.id){setHTML(b,bildVon(k));b.dataset.k=k.id}
      b.classList.toggle('gewaehlt',gewaehlt===i);b.setAttribute('aria-pressed',String(gewaehlt===i));
      b.setAttribute('aria-label',`Platz ${i+1} von ${n}: ${k.text}`)});
    if(fokusAuf!=null){const b=reihe.querySelector(fokusAuf);if(b)b.focus()}};
  const tausche=(i,j,fokusI=j)=>{if(fertig||i===j||j<0||j>=n)return;[lage[i],lage[j]]=[lage[j],lage[i]];gewaehlt=-1;zeichne(`.karte[data-i="${fokusI}"]`)};
  const waehle=i=>{if(fertig)return;stabTon(lage[i]);if(gewaehlt<0||gewaehlt===i){gewaehlt=gewaehlt===i?-1:i;return zeichne(`.karte[data-i="${i}"]`)}tausche(gewaehlt,i,i)};
  const ziehen=(e,b,i)=>{
    if(fertig||e.button>0)return;
    const x0=e.clientX,y0=e.clientY;let gezogen=false;
    b.setPointerCapture&&b.setPointerCapture(e.pointerId);
    const weg=ev=>{const dx=ev.clientX-x0,dy=ev.clientY-y0;if(!gezogen&&Math.hypot(dx,dy)<8)return;gezogen=true;b.classList.add('zieht');b.style.transform=`translate(${dx}px,${dy}px)`};
    const los=ev=>{
      b.removeEventListener('pointermove',weg);b.removeEventListener('pointerup',los);b.removeEventListener('pointercancel',los);
      b.classList.remove('zieht');b.style.transform='';
      if(!gezogen)return;b.dataset.gezogen='1';
      const unter=document.elementsFromPoint(ev.clientX,ev.clientY).map(x=>x.closest&&x.closest('.kplatz')).find(x=>x&&x.dataset.platz!==String(i));
      if(unter)tausche(i,+unter.dataset.platz)};
    b.addEventListener('pointermove',weg);b.addEventListener('pointerup',los);b.addEventListener('pointercancel',los)};
  reihe.querySelectorAll('.karte').forEach(b=>{const i=+b.dataset.i;
    b.onclick=()=>{if(b.dataset.gezogen){delete b.dataset.gezogen;return}waehle(i)};
    b.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();tausche(i,i+(e.key==='ArrowLeft'?-1:1))}};
    b.onpointerdown=e=>ziehen(e,b,i)});
  f.ov.querySelector('#rzu').onclick=()=>f.zu();
  const frageFeld=f.ov.querySelector('#rfrage');
  f.ov.querySelector('#rpruef').onclick=()=>{
    if(fertig)return;
    const r=WELT.lege(W.z,RAEUME,id,lage.map(k=>k.id));speichere();
    if(r.art==='falsch'){
      setHTML(frageFeld,(r.lines||[]).map(l=>{const[w,t]=split(l);return bubble(w,t)}).join(''));
      reihe.classList.remove('falsch');void reihe.offsetWidth;reihe.classList.add('falsch');
      const L=(r.lines||[]).map(split);let i=0;const lies=()=>{if(!f.offen()||i>=L.length)return;const[w,t]=L[i++];speak(t,lies,w)};lies();return}
    if(r.art!=='richtig'){f.zu();return}
    fertig=true;reihe.classList.add('geordnet');f.ov.querySelectorAll('button').forEach(b=>b.disabled=true);
    later(()=>{f.zu();zeichneOrte();zeichneLeiste();W.busy=true;
      sprich(r.lines,()=>{if(r.wissen)notiereWissen(r.wissen);W.busy=false;speichere();pruefeEnde()})},ruhig()?150:700)};
  zeichne();
  /* die Frage vorlesen */
  const L=(K.frage||[]).map(split);let i=0;const lies=()=>{if(!f.offen()||i>=L.length)return;const[w,t]=L[i++];speak(t,lies,w)};lies();
  reihe.querySelector('.karte').focus()}

