"use strict";
/* Orte zeichnen und Szene ausrichten. Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   lageVon, verborgen, zeichneOrte (Tippflächen, Symbole), Ausrichtung der Szene, Anpassen bei Größenänderung.
   Enthält auf oberster Ebene: lageVon, verborgen, VERSTECK_NAH, zeichneOrte, SZENE_QUER, szeneAusrichtung, szeneAusrichten, groesseZeit.
   Beim Laden: Auf oberster Ebene: let groesseZeit und addEventListener('resize',…) (nur im Browser); der Hörer benutzt W, zeichneOrte, tipp erst beim Auslösen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* Lage einer Figur je Zustand (B14): {x,y} oder {x,y,bis}; unterhalb von bis verdeckt der Tresen die Figur */
const lageVon=o=>{const L=typeof WELT.figurLage==='function'&&W?WELT.figurLage(W.z,o):null;return L&&Number.isFinite(L.x)&&Number.isFinite(L.y)?L:{x:o.x,y:o.y}};
/* versteckte Orte (B8): nie einblenden, nicht in der Tab-Folge, nie „nächster Ort“; mit der Tastatur findet man sie, wenn das Kind darauf steht */
const verborgen=o=>typeof WELT.versteckt==='function'?!!WELT.versteckt(o):o.art==='versteck';
const VERSTECK_NAH=4;
function zeichneOrte(){
  raumBildPruefen();raumFolgePruefen();buehnePruefen();zettelKnopf();
  const z=W.z,r=RAEUME[z.raum],zeigen=tippstellenZeigen(),sc=$('#sc');
  if(sc){sc.classList.toggle('zeigen',zeigen);const b=sc.getBoundingClientRect();tipp=tippMass(b.width,b.height)}
  const da=r.orte.filter(o=>WELT.sichtbar(z,o)&&!(o.art==='gegenstand'&&z.erledigt[WELT.key(z.raum,o.id)]));
  /* Flächen in einer eigenen Ebene unter allen Tippflächen (#flaechen vor #spl): Türen, Figuren und Gegenstände darin bleiben treffbar.
     Sie sind kein eigenes Fokusziel (aria-hidden); die Tastatur erreicht den Ort an seinem Anker wie jeden anderen. */
  const fl=$('#flaechen');
  if(fl)setHTML(fl,da.filter(o=>!verborgen(o)).flatMap(o=>flaechen(o).map(q=>`<rect class="flaeche" data-fl="${esc(o.id)}" x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}"/>`)).join(''));
  /* Figuren stehen vor den Dingen: sie kommen zuletzt (oben), damit ein Ort dahinter (Bank, Tür) sie nicht verdeckt */
  const reihe=[...da.filter(o=>!o.figur&&!zettelOrt(o)),...da.filter(o=>o.figur)]; // die Stücke der Loge stehen auf dem Programmzettel
  setHTML($('#spl'),reihe.map(o=>{
    const fertig=o.art==='raetsel'&&z.erledigt[WELT.key(z.raum,o.id)];
    if(o.figur){const L=lageVon(o);return figurSvg({...o,x:L.x,y:L.y},'',W.fort.has(WELT.key(z.raum,o.id)),L.bis)}
    if(o.art==='versteck'||verborgen(o))return versteckSvg(o,!!z.flaggen['nuss:'+z.raum]);
    const e=o.e||SYMBOL[o.art==='ausgang'?o.darstellung||'platz':o.art];
    /* Standard: nur eine unsichtbare Tippfläche, die Beschriftung erscheint im Tastaturfokus. Mit „Tippstellen zeigen“ wie früher Ring, Symbol und Häkchen. */
    const zeichen=zeigen?`<circle class="halo" r="9"/><text class="em" font-size="13" text-anchor="middle" dominant-baseline="central">${e}</text>${fertig?'<text class="ck" x="4" y="-5">✅</text>':''}`:'';
    return `<g class="sp${o.art==='gegenstand'?'':' obj'}${fertig?' done':''}" data-id="${esc(o.id)}" tabindex="0" role="button" aria-label="${esc(beschriftung(o))}" transform="translate(${o.x} ${o.y})"><circle class="treffer" r="${(tipp/2).toFixed(2)}"/>${zeichen}${capSvg(o,12)}</g>`}).join(''));
  /* Blätter auf dem Pult (A22, K24): was WELT.notenblaetter dort meldet, sichtbar gestapelt an seinem Pult-Ort, auch wenn dieser Ort gerade unsichtbar ist
     (je Blatt ein Pult-Ort an derselben Stelle, nur einer zugleich sichtbar) */
  const auf=WELT.notenblaetter(z,RAEUME,KOMBI,KATALOG,GEGENSTAENDE).filter(b=>b.wo&&b.wo.art==='pult'&&b.wo.raum===z.raum);
  if(auf.length)$('#spl').append(...fragment(auf.map((b,k)=>{const o=r.orte.find(x=>x.id===b.wo.ort);if(!o)return'';
    const oy=zeigen?-11:0; // mit „Tippstellen zeigen“ über dem Ring, damit er die Blätter nicht verdeckt
    return `<g class="aufpult" data-blatt="${esc(b.id)}" aria-hidden="true" transform="translate(${(o.x+k*1.6).toFixed(2)} ${(o.y+oy-k*1.1).toFixed(2)})"><rect x="-4.2" y="-5.6" width="8.4" height="6" rx=".4"/><path d="M-3.2 -4.2h6.4M-3.2 -3h6.4M-3.2 -1.8h6.4M-3.2 -.6h6.4"/></g>`}).join(''),true)); // im SVG-Namensraum
  const zl=W.zielLeuchten;if(zl&&zl.raum===z.raum&&zl.ort){const g=$(`#spl [data-id="${CSS.escape(zl.ort)}"]`);if(g)g.classList.add('zielort')}
  ortFolgenZeichnen();buehnenTitel();figurenBlick();if(tastLauf.nah)nahZeigen();
  sprecherZeigen(sprecherVonBlase())} // neu gezeichnet: wer gerade spricht, leuchtet weiter
/* Ausrichtung der Szene (A18): auf dem Telefon quer links (rechts bleibt der Streifen für das Gesprächsfeld), hoch oben (das Feld liegt darunter), sonst mittig.
   Dazu zwei Maße für welt.css: --frei (Breite rechts neben der Szene) und --szeneh (Höhe der Szene). Die Tippflächen folgen von selbst (getScreenCTM). */
const SZENE_QUER='(orientation:landscape) and (max-height:430px)',SZENE_HOCH='(orientation:portrait)';
const szeneAusrichtung=()=>typeof matchMedia!=='function'?'xMidYMid meet':matchMedia(SZENE_QUER).matches?'xMinYMid meet':matchMedia(SZENE_HOCH).matches?'xMidYMin meet':'xMidYMid meet';
function szeneAusrichten(){
  const sc=$('#sc'),w=$('.world'),st=$('#stage');if(!sc||!w||!st)return;
  const par=szeneAusrichtung();
  sc.setAttribute('preserveAspectRatio',par);
  /* hoch: die Szene beginnt unter Leiste, Pip und Notizbuch (sonst lägen Orte oben im Bild unter diesen Knöpfen) */
  const b=w.getBoundingClientRect();let oben=0;
  if(par.startsWith('xMidYMin'))for(const e of $$('#inv, #pip, #nbbtn')){const r=e.getBoundingClientRect();if(r.height&&getComputedStyle(e).display!=='none')oben=Math.max(oben,r.bottom-b.top+6)}
  st.style.top=oben?Math.min(oben,b.height-b.width/1.6).toFixed(0)+'px':'';
  const sb=sc.getBoundingClientRect(),s=Math.min(sb.width/160,sb.height/100);
  w.style.setProperty('--frei',Math.max(0,b.width-160*s).toFixed(0)+'px');
  w.style.setProperty('--szeneh',(sb.top-b.top+100*s).toFixed(0)+'px');
  pipTippStellen()}
/* Ändert sich die Größe (Drehen, Adressleiste), passen die Tippflächen ihr Maß an; der Fokus bleibt auf seinem Ort */
let groesseZeit=0;
if(typeof window!=='undefined')addEventListener('resize',()=>{clearTimeout(groesseZeit);groesseZeit=setTimeout(()=>{
  const sc=$('#sc');if(!W||!sc||!$('#spl'))return;
  szeneAusrichten();
  const r=sc.getBoundingClientRect();if(Math.abs(tippMass(r.width,r.height)-tipp)<.01)return;
  const a=document.activeElement,id=a&&a.closest&&a.closest('#spl [data-id]')?a.closest('[data-id]').dataset.id:null;
  zeichneOrte();
  if(id){const g=$(`#spl [data-id="${id}"]`);if(g)g.focus()}},120)});

