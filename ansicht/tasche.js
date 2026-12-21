"use strict";
/* Tasche und Gegenstand ansehen (A17b). Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   taschenFenster, planAusgang, stadtplan, blattMit, brauchbar, notenbildVon, fenster, ansichtBild, ansehen.
   Enthält auf oberster Ebene: taschenFenster, planAusgang, stadtplan, blattMit, brauchbar, notenbildVon, fenster, ansichtBild, ansehen.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* ---------- Tasche ----------
   Fenster der Tasche: die offene Tasche von oben (img/ui/tasche-innen.jpg), die Gegenstände liegen auf der grünen Fläche. Das Raster passt sich der Zahl an
   (taschenRaster, gemessen an der Fläche); bei sehr vielen Gegenständen rollt die Fläche. Ein Tipp öffnet die Ansicht des Gegenstands mit seinen Aktionen (taschenInhalt). */
function taschenFenster(){
  if(!W||W.busy||$('.ov2'))return;
  const t=WELT.taschenInhalt(W.z,GEGENSTAENDE,KOMBI,KATALOG);
  const f=fenster('tasche','Tasche',()=>{removeEventListener('resize',passe);if(!W.naechsteAnsicht){const b=$('#tasche');if(b)b.focus()}});
  const ding=x=>`<button class="ding${x.inHand?' inhand':''}" role="listitem" data-g="${esc(x.id)}" aria-label="${esc(x.name)}${x.inHand?' (in der Hand)':''}">${dingZeichen(x.id,'dz',true)}<span class="dname">${esc(x.name)}</span>${x.inHand?'<span class="dhand" aria-hidden="true">✋</span>':''}</button>`;
  setHTML(f.ov,`<div class="mbox tbox"><div class="kopf"><div class="q" id="tasche-titel"><img class="tkopf" src="img/ui/tasche.webp" alt=""> Tasche</div><button class="btn sm alt stempel" data-a="zu">✕ Schließen</button></div><div class="taschenbild"><div class="taschen">${t.gegenstaende.length?`<div class="traster" role="list" aria-label="Gegenstände in der Tasche">${t.gegenstaende.map(ding).join('')}</div>`:'<p class="leertasche">Die Tasche ist leer.</p>'}</div></div></div>`);
  /* Raster nach Maß: Spalten und Zellgröße aus der Fläche (CSS-Variablen), neu beim Drehen */
  function passe(){
    if(!f.ov.isConnected)return removeEventListener('resize',passe);
    const fl=f.ov.querySelector('.taschen'),r=f.ov.querySelector('.traster');if(!fl||!r)return;
    const R=taschenRaster(t.gegenstaende.length,fl.clientWidth-8,fl.clientHeight-8,{min:92,max:220});
    r.style.setProperty('--sp',R.spalten);r.style.setProperty('--zelle',R.zelle+'px')}
  addEventListener('resize',passe);passe();
  f.ov.querySelector('[data-a="zu"]').onclick=()=>f.zu();
  f.ov.querySelectorAll('.ding').forEach(b=>b.onclick=()=>{W.naechsteAnsicht=true;f.zu();W.naechsteAnsicht=false;ansehen(b.dataset.g)});
  (f.ov.querySelector('.ding')||f.ov.querySelector('[data-a="zu"]')).focus()}

/* Stadtplan öffnen: Draußen (der Raum hat einen Ausgang zur Stadt) genau wie ein Tipp auf diesen Ausgang, ohne Hinlaufen: die Karte öffnet sich,
   oder die Sperre des Ausgangs mit seinem Sperrgrund. Drinnen öffnet sich die Karte nicht, es kommt eine kurze Antwort wie beim Leerklick.
   Während Gespräch, Szene, Rätsel, Gang (busy) oder bei offenem Fenster tut der Knopf nichts. Eine Auswahl in der Leiste wird aufgehoben.
   Danach kehrt der Fokus auf den Knopf zurück. */
const planAusgang=()=>WELT.karteHier(RAEUME,W.z);
function stadtplan(b){
  if(!W||W.busy||$('.ov2')||$('.world.raetsel'))return;
  W.zurueck='#inv [data-g="'+PLAN+'"]';
  const o=planAusgang();
  if(o)return tippe(o.id,false);
  const r=WELT.karteDrinnen(W.z,KARTE_DRINNEN);
  speichere();
  W.zurueck=null; // der Fokus bleibt ohnehin auf dem Knopf
  const k=(b&&b.isConnected?b:$('#inv [data-g="'+PLAN+'"]')).getBoundingClientRect();
  blase(r.lines,k.left+k.width/2,k.bottom)}
/* ---------- Gegenstand ansehen (A17b) ----------
   Fenster über dem Spiel (wie Notizbuch und Karte: gesperrte Seite, Fokusfalle, Escape, Wächter): großes Zeichen oder das Notenbild des Stücks mit Schlüssel,
   Taktangabe, Taktstrichen, Schlussstrich und Risskanten aus WELT.gegenstand, darunter die Sätze. Knöpfe: „Summen“ (wenn WELT.gegenstand es meldet),
   „Zusammensetzen“ (Stück eines Blatts, von dem mehr als ein Stück in der Leiste liegt), „In die Hand nehmen“ (der Gegenstand öffnet irgendwo etwas), „Schließen“.
   Schließen auch mit Tipp neben den Kasten; danach liegt der Fokus wieder auf dem Gegenstand in der Leiste. */
const blattMit=g=>KOMBI.find(k=>Array.isArray(k.stuecke)&&k.stuecke.some(x=>x.gegenstand===g))||null;
const brauchbar=g=>Object.values(RAEUME).some(r=>r.orte.some(o=>o.mit===g))||KOMBI.some(k=>!Array.isArray(k.stuecke)&&(k.a===g||k.b===g));
const notenbildVon=n=>{try{return notenbild(n.noten,n.takt,null,{schluessel:n.schluessel,taktangabe:n.taktangabe,taktstriche:true,schluss:n.schluss,riss:n.riss})}catch(e){console.error(e);return '<p class="note">Das Notenbild fehlt gerade.</p>'}};
function fenster(klasse,label,beiZu,opt){
  const g=gen,play=$('.play'),ov=document.createElement('div'),o=opt||{}; // o.esc: eigene Wirkung für Escape; o.randZu===false: ein Tipp neben den Kasten schließt nicht
  ov.className='ov2 '+klasse;ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-labelledby',klasse+'-titel');ov.tabIndex=-1;
  let wache=0,ab=()=>{},offen=true;
  const zu=()=>{if(!offen)return;offen=false;clearInterval(wache);ab();ov.remove();if(play)play.inert=false;if(g===gen&&beiZu)beiZu()};
  ab=tabFalle(ov,o.esc||zu);
  if(o.randZu!==false)ov.addEventListener('click',e=>{if(e.target===ov)zu()}); // Tipp neben den Kasten
  if(play)play.inert=true;
  document.body.appendChild(ov);
  wache=setInterval(()=>{if(g!==gen||!ov.isConnected)zu()},250);
  return{ov,zu,offen:()=>offen}}
/* Bild in der Ansicht „Gegenstand ansehen“: das gezeichnete Bild (mit Alternativtext) oder das Zeichen auf einer großen Münze */
function ansichtBild(g,a){
  const b=gegenstandBild(GEGENSTAENDE,KATALOG,g);
  return b?`<img class="gbild gz" src="${esc(b.src)}" alt="${esc(a.name)}">`:`<div class="anzeichen muenze gz" aria-hidden="true">${a.e}</div>`}
function ansehen(g){
  const a=WELT.gegenstand(W.z,GEGENSTAENDE,KOMBI,KATALOG,g);if(!a)return;
  const t=WELT.taschenInhalt(W.z,GEGENSTAENDE,KOMBI,KATALOG),eintrag=t.gegenstaende.find(x=>x.id===g),akt=eintrag?eintrag.aktionen:[];
  const hat=art=>akt.find(x=>x.art===art);
  const zurueckAuf=()=>{const b=$('#tasche');if(b)b.focus()};
  const f=fenster('ansicht','Gegenstand',()=>{stopVoice();zurueckAuf()});
  const zs=hat('zusammensetzen'),su=hat('summen');
  const knoepfe=[zs?'<button class="btn gold haupt" data-a="legen">🧩 Zusammensetzen</button>':'',su?'<button class="btn sm gold" data-a="summen">🎶 Ich summe es</button>':'',
    hat('hand')?'<button class="btn sm alt" data-a="nehmen">✋ In die Hand nehmen</button>':'',hat('zurueck')?'<button class="btn sm alt" data-a="weglegen">↩ Zurück in die Tasche</button>':'','<button class="btn sm alt" data-a="zu">✕ Schließen</button>'].join('');
  setHTML(f.ov,`<div class="mbox ansbox"><div class="anfutter"><div class="anbild">${a.noten?notenbildVon(Object.assign({},a.noten,{noten:notenAnfang(a.noten.noten,a.noten.takt,melodieAnfang({id:a.noten.melodie}))})):a.schau&&a.schau.bild?`<img class="schaubild" src="${esc(a.schau.bild)}" alt="${esc(a.name)}: ${esc(a.schau.alt||'das Bild des Gegenstands')}">`:ansichtBild(g,a)}</div></div><div class="anschild"><div class="q" id="ansicht-titel">${esc(a.name)}</div>${a.noten&&(a.noten.riss.links||a.noten.riss.rechts)?'<p class="note anhinweis">Die gezackte Kante ist die Risskante.</p>':''}<div class="ansaetze">${(a.lines||[]).map(l=>{const[w,x]=split(l);return bubble(w,x)}).join('')}</div></div><div class="row2 anknoepfe">${knoepfe}</div></div>`);
  f.ov.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{
    const was=b.dataset.a;
    if(was==='summen'){melodieKlang(su.melodie,'summen',b);return mitlesen(f.ov.querySelector('.anbild svg.noten'),klangQuellen(KATALOG.melodien[su.melodie],'summen')[0])}
    if(was==='zu')return f.zu();
    if(was==='nehmen'){WELT.nimm(W.z,g,GEGENSTAENDE);speichere();f.zu();zeichneLeiste();const h=$('#hand');if(h)h.focus();return}
    if(was==='weglegen'){WELT.zurueck(W.z);speichere();f.zu();zeichneLeiste();return}
    if(was==='legen'){f.zu();return zs.vollstaendig?legen(zs.blatt,g):sprich(['P|Da fehlt noch ein Stück. Such weiter!'])}});
  /* die Sätze vorlesen (mit Ton), nacheinander */
  const L=(a.lines||[]).map(split);let i=0;const lies=()=>{if(!f.offen()||i>=L.length)return;const[w,t]=L[i++];speak(t,lies,w)};lies();
  (f.ov.querySelector('[data-a]')||f.ov).focus()}

