"use strict";
/* Loge (Akt 4): Bühnenfeld und Programmzettel. Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   BUEHNE, buehnenDatei, zettelOrt, zettelZeilen und die Seitenrechnung, buehnePruefen, programmzettel.
   Enthält auf oberster Ebene: BUEHNE, buehnenDatei, zettelOrt, zettelZeilen, zettelProBlatt, zettelBlaetter, zettelTeil, zettelWisch, buehnenLage, buehnePruefen, buehnenTitel, zettelKnopf, programmzettel.
   Beim Laden: nichts; nur Deklarationen (buehnenLage ruft Plakat erst bei Aufruf). Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* ---------- Loge (Akt 4): Bühnenfeld und Programmzettel ----------
   Zu jedem Stück des Programms gibt es ein Bild der Bühne (img/szenen/loge-buehne/<melodie>.webp), das über dem Raumbild liegt; Lage im Bild der Loge in Pixeln
   des Raumbilds (1280×714). Die Zuordnung Melodie → Datei ist eine Regel der Darstellung; fehlt die Datei, bleibt das Raumbild. Die acht Hör-Orte prog1 bis
   prog8 werden nicht als Tippstellen gezeichnet: Sie stehen auf dem Programmzettel (eigene Seite), und jedes „Anhören“ löst genau den Ort aus. */
const BUEHNE={raum:'loge',px:[770,290,445,285],ordner:'img/szenen/loge-buehne/'};
const buehnenDatei=melodie=>/^[a-z0-9_-]+$/i.test(String(melodie||''))?BUEHNE.ordner+melodie+'.webp':null;
const zettelOrt=o=>!!o&&o.art==='hoeren'&&/^prog\d+$/.test(String(o.id));
/* Zeilen des Zettels aus den Orten des Raums (gehört = in der Loge angehört, Merkzeichen prog_gehoert:<melodie>, nicht das frühere gehoert:): Nummer in Reihenfolge der Daten (die des Balletts), Titel ohne die Zahl der Beschriftung, gehört oder nicht */
function zettelZeilen(orte,sichtbar,flaggen){
  return orte.filter(zettelOrt).map((o,i)=>({id:o.id,nr:i+1,titel:String(o.cap||o.id).replace(/^\d+\.\s*/,''),melodie:o.melodie,gehoert:!!(flaggen||{})['prog_gehoert:'+o.melodie],da:sichtbar(o)})).filter(x=>x.da)}
/* Stücke je Blatt: klein und niedrig (Telefon quer) zwei, schmal (Telefon hoch) drei, sonst alle acht auf einer Seite */
const zettelProBlatt=(b,h,n=8)=>Math.max(1,h<430?2:b<560?3:n);
const zettelBlaetter=(n,pro)=>Math.max(1,Math.ceil(n/Math.max(1,pro)));
const zettelTeil=(zeilen,seite,pro)=>zeilen.slice(seite*pro,seite*pro+pro);
/* Wischen: nach links vor, nach rechts zurück; nur ein deutlich waagerechter Zug */
const zettelWisch=(dx,dy)=>Math.abs(dx)>=50&&Math.abs(dx)>Math.abs(dy)*1.5?(dx<0?1:-1):0;
const buehnenLage=()=>Plakat.pxZuSzene(BUEHNE.px);
function buehnePruefen(){
  const sc=$('#sc');if(!sc)return;
  if(W.z.raum===BUEHNE.raum)tafelBildLaden(); /* der Schriftzug der Schlusstafel liegt dann schon im Speicher */
  const m=W.z.raum===BUEHNE.raum?W.buehne:null,datei=m?buehnenDatei(m):null,alt=[...sc.querySelectorAll('image.buehnenfeld:not(.weg)')].pop();
  if(alt&&m&&alt.getAttribute('data-m')===m)return;
  if(!datei){sc.querySelectorAll('image.buehnenfeld').forEach(n=>n.remove());return}
  if(W.buehneLaedt===m)return; // wird schon geladen (zeichneOrte läuft oft)
  W.buehneLaedt=m;
  const bild=new Image();
  bild.onerror=()=>{if(W&&W.buehneLaedt===m)W.buehneLaedt=null;if(W&&W.buehne===m)sc.querySelectorAll('image.buehnenfeld').forEach(n=>n.remove())}; // fehlt die Datei, bleibt das Raumbild
  bild.onload=()=>{
    if(W.buehneLaedt===m)W.buehneLaedt=null;
    if(!sc.isConnected||W.buehne!==m||W.z.raum!==BUEHNE.raum||sc.querySelector(`image.buehnenfeld:not(.weg)[data-m="${m}"]`))return;
    const alte=[...sc.querySelectorAll('image.buehnenfeld')],L=buehnenLage(),n=document.createElementNS(svgNS,'image');
    for(const[k,v]of Object.entries({href:datei,x:L.x.toFixed(2),y:L.y.toFixed(2),width:L.w.toFixed(2),height:L.h.toFixed(2),preserveAspectRatio:'none','data-m':m,class:'buehnenfeld'+(ruhig()||!alte.length?'':' kommt')}))n.setAttribute(k,v);
    (alte[alte.length-1]||sc.querySelector('image.raumbild:not(.weg)')).after(n);
    if(ruhig()||!n.classList.contains('kommt'))alte.forEach(a=>a.remove());
    else{alte.forEach(a=>a.classList.add('weg'));requestAnimationFrame(()=>requestAnimationFrame(()=>n.classList.remove('kommt')));setTimeout(()=>sc.querySelectorAll('image.buehnenfeld.weg').forEach(a=>a.remove()),900)}};
  bild.src=datei}
/* Der zuletzt gewählte Titel steht klein am unteren Rand der Bühne (nur Zierde: der Knopf nennt ihn dem Vorlesen) */
function buehnenTitel(){
  const spl=$('#spl');if(!spl||W.z.raum!==BUEHNE.raum||!W.buehne)return;
  const o=RAEUME[W.z.raum].orte.find(x=>zettelOrt(x)&&x.melodie===W.buehne);if(!o)return;
  const L=buehnenLage(),t='♪ '+String(o.cap).replace(/^\d+\.\s*/,''),b=Math.max(14,t.length*1.5+3);
  spl.append(...fragment(`<g class="buehnentitel" aria-hidden="true" transform="translate(${(L.x+L.w/2).toFixed(2)} ${(L.y+L.h-2.4).toFixed(2)})"><rect x="${(-b/2).toFixed(1)}" y="-2.3" width="${b.toFixed(1)}" height="3.6" rx="1.2"/><text text-anchor="middle" y=".2" font-size="2.3">${esc(t)}</text></g>`,true))}
/* Knopf „Programmzettel“: nur in der Loge und erst, wenn die Stücke zu sehen sind */
function zettelKnopf(){
  const pl=$('#zettelplatz');if(!pl)return;
  const r=RAEUME[W.z.raum],da=r.orte.some(o=>zettelOrt(o)&&WELT.sichtbar(W.z,o));
  if(!da){if(pl.firstChild)setHTML(pl,'');return}
  const o=W.buehne&&r.orte.find(x=>zettelOrt(x)&&x.melodie===W.buehne),ti=o?String(o.cap).replace(/^\d+\.\s*/,''):'';
  const n=(o?ti:'')+'|'+(W.z.raum);
  if(pl.dataset.s===n&&pl.firstChild)return;pl.dataset.s=n;
  setHTML(pl,`<button class="zettelbtn" id="zettelbtn" aria-label="Programmzettel öffnen${ti?'. Zuletzt: '+esc(ti):''}"><span aria-hidden="true">📜</span><span class="zb" aria-hidden="true">Programmzettel</span></button>`);
  $('#zettelbtn').onclick=()=>{if(!W.busy)programmzettel()}}
function programmzettel(){
  const r=RAEUME[W.z.raum];let seite=0,wisch=null;
  const f=fenster('zettelseite','Programmzettel',()=>{removeEventListener('resize',neu);const b=$('#zettelbtn');if(b)b.focus()});
  const zeile=x=>`<li class="zzeile${x.gehoert?' gehoert':''}" data-prog="${esc(x.id)}"><span class="znr" aria-hidden="true">${x.nr}.</span><span class="ztitel">${esc(x.titel)}</span><span class="zfuell" aria-hidden="true"></span><span class="zzust">${x.gehoert?'✔ gehört':'noch nicht'}</span><button class="btn sm zhoer" data-hoer="${esc(x.id)}" aria-label="${esc(x.nr+'. '+x.titel+' anhören'+(x.gehoert?', schon gehört':', noch nicht gehört'))}">🎵 Anhören</button></li>`;
  function zeig(fokus){
    const zl=zettelZeilen(r.orte,o=>WELT.sichtbar(W.z,o),W.z.flaggen),pro=zettelProBlatt(innerWidth,innerHeight,zl.length),n=zettelBlaetter(zl.length,pro);
    seite=Math.min(Math.max(0,seite),n-1);
    const gehoert=zl.filter(x=>x.gehoert).length;
    setHTML(f.ov,`<div class="mbox zettelbox"><div class="zettel" id="zblatt"><div class="zrahmen">
<div class="zkopf"><div class="zorn" aria-hidden="true">❦ ✦ ❦</div><h2 class="q" id="zettelseite-titel">Programmzettel</h2><div class="zsub">Der Nussknacker · Ballett von Pjotr Tschaikowski</div><div class="zsub zklein">Mariinski-Theater, Sankt Petersburg · 1892</div></div>
<ol class="zliste" aria-label="Die acht Stücke des Balletts, in der Reihenfolge der Aufführung">${zettelTeil(zl,seite,pro).map(zeile).join('')}</ol>
<div class="zfuss"><span class="zgehoert">${gehoert} von ${zl.length} gehört</span>${n>1?`<span class="zblatt" role="status" aria-live="polite">Seite ${seite+1} von ${n}</span>`:''}</div>
<div class="znav">${n>1?`<button class="btn sm alt" id="zzurueck" aria-label="Eine Seite zurück"${seite===0?' disabled':''}>◀ Zurück</button><button class="btn sm alt" id="zvor" aria-label="Eine Seite weiter"${seite>=n-1?' disabled':''}>Weiter ▶</button>`:''}<button class="btn sm gold" id="zzu" aria-label="Programmzettel schließen">✕ Schließen</button></div>
</div></div></div>`);
    const blatt=n=>{seite+=n;zeig(n>0?'#zvor':'#zzurueck')};
    f.ov.querySelectorAll('[data-hoer]').forEach(b=>b.onclick=()=>hoer(b.dataset.hoer));
    f.ov.querySelector('#zzu').onclick=()=>f.zu();
    const zu=f.ov.querySelector('#zzurueck'),vor=f.ov.querySelector('#zvor');
    if(zu)zu.onclick=()=>blatt(-1);if(vor)vor.onclick=()=>blatt(1);
    const bl=f.ov.querySelector('#zblatt');
    bl.addEventListener('pointerdown',e=>{wisch=[e.clientX,e.clientY]});
    bl.addEventListener('pointerup',e=>{const w=wisch&&zettelWisch(e.clientX-wisch[0],e.clientY-wisch[1]);wisch=null;if(w&&seite+w>=0&&seite+w<n)blatt(w)});
    bl.onkeydown=e=>{if(e.key==='ArrowRight'&&seite<n-1){e.preventDefault();blatt(1)}else if(e.key==='ArrowLeft'&&seite>0){e.preventDefault();blatt(-1)}};
    let k=fokus&&f.ov.querySelector(fokus);if(k&&k.disabled)k=f.ov.querySelector(fokus==='#zvor'?'#zzurueck':'#zvor');
    (k&&!k.disabled?k:f.ov.querySelector('[data-hoer]')||f.ov.querySelector('#zzu')).focus()}
  /* Anhören: die Seite schließt, die Bühne wechselt ihr Feld, und der Ort löst aus wie beim Antippen (ohne dass das Kind erst auf die Bühne läuft) */
  function hoer(id){W.buehne=WELT.ort(RAEUME,W.z.raum,id).melodie;f.zu();W.zurueck='#zettelbtn';zettelKnopf();zeichneOrte();tippe(id,false)}
  const neu=()=>{if(f.offen())zeig()};
  addEventListener('resize',neu);
  zeig()}
