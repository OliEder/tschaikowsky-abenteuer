"use strict";
/* Leiste und Bilder der Gegenstände (Anzeige). Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   PLAN, istPlan, dingZeichen, zeichneLeiste, handZeigen, taschWackeln, handTipp.
   Enthält auf oberster Ebene: PLAN, istPlan, dingZeichen, zeichneLeiste, handZeigen, taschWackeln, handTipp.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* Der Stadtplan in der Leiste ist ein Knopf „Stadtplan öffnen“ (A16): nicht wählbar und nicht kombinierbar (er steht in keiner KOMBI). */
const PLAN='karte';
const istPlan=g=>g===PLAN&&!KOMBI.some(k=>k.a===g||k.b===g);
/* ---------- Gegenstandsbilder (Anzeige) ----------
   Das gezeichnete Bild eines Gegenstands (Instrument aus dem Katalog oder eigenes Feld bild, gegenstandBild) mit Alternativtext; ohne Bild sein Zeichen auf
   einer Münze (Papierschild), damit es neben den gezeichneten Bildern nicht fremd wirkt. klasse: Größe und Ort (hz Hand, dz Tasche, gz Ansicht). */
function dingZeichen(id,klasse,mitAlt){
  const g=GEGENSTAENDE[id]||{},b=gegenstandBild(GEGENSTAENDE,KATALOG,id);
  return b?`<img class="gbild ${klasse}" src="${esc(b.src)}" alt="${mitAlt?esc(b.alt):''}"${mitAlt?'':' aria-hidden="true"'}>`:`<span class="muenze ${klasse}" aria-hidden="true">${g.e||'❔'}</span>`}

/* ---------- Leiste ---------- */
/* Leiste (A20, K23): der Stadtplan als eigener Knopf, die Tasche (Symbol und Zahl, wackelt kurz, wenn etwas hineinkommt) und die Hand (leer oder der
   Gegenstand darin). Tipp auf die Tasche öffnet ihr Fenster, Tipp auf die volle Hand steckt den Gegenstand zurück, auf die leere öffnet die Tasche. */
function zeichneLeiste(){
  const a=document.activeElement,hatte=a&&a.closest&&a.closest('#inv')?(a.id||a.dataset.g):null; // der Fokus soll beim Neuzeichnen in der Leiste bleiben
  const t=WELT.taschenInhalt(W.z,GEGENSTAENDE,KOMBI,KATALOG),hand=W.z.hand,hg=hand&&GEGENSTAENDE[hand]||null;
  const neu=W.taschenZahl!=null&&t.anzahl>W.taschenZahl;W.taschenZahl=t.anzahl;
  const zeig=t.anzahl>0||!!hand||!!W.z.flaggen.pip_da;
  const plan=W.z.tasche.includes(PLAN)&&GEGENSTAENDE[PLAN]?`<button class="slot plan" data-g="${esc(PLAN)}" aria-label="Stadtplan öffnen">${dingZeichen(PLAN,"pz")}<span class="plancap" aria-hidden="true">Stadtplan</span></button>`:'';
  setHTML($('#inv'),plan+(zeig?`<button class="slot tasche${neu?' neu':''}" id="tasche" aria-label="Tasche, ${t.anzahl} ${t.anzahl===1?'Gegenstand':'Gegenstände'}"><img src="img/ui/tasche-icon.webp" alt=""><span class="zahl" aria-hidden="true">${t.anzahl}</span></button><button class="slot hand${hand?' voll':''}" id="hand" aria-label="${hand?'In der Hand: '+esc(hg?hg.name:hand):'Hand: leer'}">${hand?dingZeichen(hand,'hz'):'<span aria-hidden="true">✋</span>'}</button>`:''));
  const pb=$('#inv .slot.plan');if(pb)pb.onclick=()=>stadtplan(pb);
  const tb=$('#tasche');if(tb)tb.onclick=()=>taschenFenster();
  const hb=$('#hand');if(hb)hb.onclick=()=>handTipp();
  if(neu)later(()=>{const x=$('#tasche');if(x)x.classList.remove('neu')},1200);
  if(hatte){const b=$('#'+CSS.escape(hatte))||$$('#inv .slot').find(x=>x.dataset.g===hatte);if(b)b.focus()}
  handZeigen();
  szeneAusrichten()}
/* Die Spielfigur trägt den Gegenstand der Hand sichtbar (kleines Zeichen an der Hand, wächst mit dem Maßstab, weil es im Kind steckt) */
function handZeigen(){
  const t=$('#handding');if(!t)return;
  const g=W.z.hand,e=g&&GEGENSTAENDE[g]?GEGENSTAENDE[g].e:'',b=g?gegenstandBild(GEGENSTAENDE,KATALOG,g):null,bi=$('#handbild'),bd=$('#handbilddef'),mu=$('#handmuenze');
  t.textContent=e||'';
  if(bi){if(b&&bd)bd.setAttribute('href',b.src);bi.setAttribute('visibility',b?'visible':'hidden')}
  if(mu)mu.setAttribute('visibility',e&&!b?'visible':'hidden');
  t.setAttribute('visibility',e&&!b?'visible':'hidden')}
function taschWackeln(){const b=$('#tasche');if(!b)return;b.classList.remove('neu');void b.offsetWidth;b.classList.add('neu');later(()=>b.classList.remove('neu'),1200)}
function handTipp(){
  if(!W||W.busy||$('.ov2')||$('.world.raetsel'))return;
  if(W.z.hand){WELT.zurueck(W.z);speichere();zeichneLeiste();const b=$('#hand');if(b)b.focus();return}
  taschenFenster()}
