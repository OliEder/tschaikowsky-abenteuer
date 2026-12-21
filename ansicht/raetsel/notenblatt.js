"use strict";
/* Notenblatt zusammensetzen (A17c). Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   lageText, legen.
   Enthält auf oberster Ebene: lageText, legen.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* ---------- Notenblatt zusammensetzen (A17c) ----------
   Die Stücke liegen durcheinander auf einem Tisch (WELT.auslage, nie gelöst), einzelne auf dem Kopf. Verschieben: Ziehen (Zeiger und Touch) auf einen anderen Platz,
   oder Stück antippen und dann den Platz antippen; Drehen mit dem Knopf unter dem Stück; Tastatur: Pfeil links und rechts verschiebt das Stück, R dreht es.
   Nach jedem Zug prüft WELT.lageRichtig (kein Knopf „Passt das so?“: Bei zwei Stücken gibt es nur acht Lagen, und Probieren mit Hinsehen ist hier erwünscht;
   ein Lob kommt erst, wenn alles stimmt). Passt es, fügen sich die Stücke sichtbar zusammen (ohne Bewegung bei reduzierter Bewegung), WELT.zusammensetzen,
   das ganze Blatt liegt in der Leiste. Pip hilft im Fenster mit den Stufen aus den Daten (WELT.hinweis). Die Lage wird nicht gespeichert: neu öffnen legt neu aus. */
const lageText=(n,i,s)=>`${GEGENSTAENDE[s.gegenstand]?GEGENSTAENDE[s.gegenstand].name:'Stück'}, Platz ${i+1} von ${n}, ${s.drehung%360?'steht auf dem Kopf':'steht richtig herum'}`;
function legen(id,vonG){
  const k=KOMBI.find(x=>x.id===id&&Array.isArray(x.stuecke));if(!k)return;
  let lage=WELT.auslage(KOMBI,id,Math.random),gewaehlt=-1,fertig=false;
  const n=lage.length,G=gen;
  const f=fenster('legen','Zusammensetzen',()=>{stopVoice();if(fertig)return;const b=$('#tasche');if(b)b.focus()});
  setHTML(f.ov,`<div class="mbox"><div class="kopf"><div class="q" id="legen-titel">🧩 Notenblatt zusammensetzen</div><button class="btn sm alt" id="lzu">✕ Schließen</button></div><p class="note">Schieb die Stücke an ihren Platz und dreh sie richtig herum.</p><div class="tisch" id="tisch" role="group" aria-label="Tisch mit ${n} Stücken"></div><div class="lfuss"><button class="btn sm alt" id="lpip"><img src="img/fig/pip.webp" alt=""> Pip fragen</button><div class="lhilfe" id="lhilfe" role="status" aria-live="polite" aria-atomic="true"></div></div></div>`);
  const tisch=f.ov.querySelector('#tisch');
  const stueckBild=g=>{const a=WELT.gegenstand(W.z,GEGENSTAENDE,KOMBI,KATALOG,g);return a&&a.noten?notenbildVon(a.noten):`<span aria-hidden="true">${GEGENSTAENDE[g].e}</span>`};
  /* Die Knöpfe bleiben dieselben Elemente, nur Inhalt und Zustand wechseln: So bleibt der Fokus stabil, und ein schneller zweiter Tipp auf „Drehen“
     gilt nicht als Doppelklick auf einen verschwundenen Knopf (klickDurchgeklickt) */
  setHTML(tisch,lage.map((s,i)=>`<div class="platz" data-platz="${i}"><button class="stueck" data-i="${i}"></button><button class="btn sm alt dreh" data-d="${i}" aria-label="Stück auf Platz ${i+1} drehen">↻ Drehen</button></div>`).join(''));
  tisch.querySelectorAll('.stueck').forEach(b=>{const i=+b.dataset.i;b.onclick=e=>{if(b.dataset.gezogen){delete b.dataset.gezogen;return}waehleStueck(i)};b.onkeydown=e=>tastatur(e,i);b.onpointerdown=e=>ziehen(e,b,i)});
  tisch.querySelectorAll('.dreh').forEach(b=>b.onclick=()=>drehe(+b.dataset.d));
  const zeichne=fokusAuf=>{
    lage.forEach((s,i)=>{
      const b=tisch.querySelector(`.stueck[data-i="${i}"]`);
      if(b.dataset.g!==s.gegenstand){setHTML(b,stueckBild(s.gegenstand));b.dataset.g=s.gegenstand}
      b.dataset.dreh=String(s.drehung%360);b.classList.toggle('gewaehlt',gewaehlt===i);
      b.setAttribute('aria-pressed',String(gewaehlt===i));b.setAttribute('aria-label',lageText(n,i,s))});
    if(fokusAuf!=null){const b=tisch.querySelector(fokusAuf);if(b)b.focus()}};
  const pruefe=()=>{
    if(fertig||!WELT.lageRichtig(KOMBI,id,lage))return;
    fertig=true;const r=WELT.zusammensetzen(W.z,KOMBI,id,lage);speichere();
    tisch.classList.add('gefuegt');tisch.querySelectorAll('button').forEach(b=>b.disabled=true);
    setHTML(f.ov.querySelector('#lhilfe'),'');
    later(()=>{f.zu();zeichneLeiste();W.busy=false;sprich(r.lines,()=>{const b=$('#tasche');if(b)b.focus()})},ruhig()?150:900)};
  const tausche=(i,j,fokusI=j)=>{if(fertig||i===j||j<0||j>=n)return;[lage[i],lage[j]]=[lage[j],lage[i]];gewaehlt=-1;zeichne(`.stueck[data-i="${fokusI}"]`);pruefe()};
  const drehe=i=>{if(fertig)return;lage[i]={...lage[i],drehung:(lage[i].drehung+180)%360};zeichne(`.dreh[data-d="${i}"]`);pruefe()};
  const waehleStueck=i=>{if(fertig)return;if(gewaehlt<0||gewaehlt===i){gewaehlt=gewaehlt===i?-1:i;return zeichne(`.stueck[data-i="${i}"]`)}tausche(gewaehlt,i,i)};
  const tastatur=(e,i)=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();tausche(i,i+(e.key==='ArrowLeft'?-1:1))}
    else if(e.key==='r'||e.key==='R'){e.preventDefault();e.stopPropagation();drehe(i)}};
  /* Ziehen: das Stück folgt dem Zeiger, losgelassen über einem anderen Platz tauschen beide */
  const ziehen=(e,b,i)=>{
    if(fertig||e.button>0)return;
    const x0=e.clientX,y0=e.clientY;let gezogen=false;
    b.setPointerCapture&&b.setPointerCapture(e.pointerId);
    const weg=ev=>{const dx=ev.clientX-x0,dy=ev.clientY-y0;if(!gezogen&&Math.hypot(dx,dy)<8)return;gezogen=true;b.classList.add('zieht');b.style.transform=`translate(${dx}px,${dy}px)`};
    const los=ev=>{
      b.removeEventListener('pointermove',weg);b.removeEventListener('pointerup',los);b.removeEventListener('pointercancel',los);
      b.classList.remove('zieht');b.style.transform='';
      if(!gezogen)return;
      b.dataset.gezogen='1';
      const unter=document.elementsFromPoint(ev.clientX,ev.clientY).map(x=>x.closest&&x.closest('.platz')).find(x=>x&&x.dataset.platz!==String(i));
      if(unter)tausche(i,+unter.dataset.platz)};
    b.addEventListener('pointermove',weg);b.addEventListener('pointerup',los);b.addEventListener('pointercancel',los)};
  f.ov.querySelector('#lzu').onclick=()=>f.zu();
  f.ov.querySelector('#lpip').onclick=()=>{
    if(fertig||G!==gen)return;
    const h=WELT.hinweis(W.z,RAEUME,KOMBI,Math.random,PIP_WARTE,KARTE);speichere();
    if(!h)return;const[w,t]=split(h.text);setHTML(f.ov.querySelector('#lhilfe'),bubble(w,t));speak(t,undefined,w)};
  zeichne('.stueck[data-i="0"]')}

