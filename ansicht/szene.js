"use strict";
/* Raum betreten und zeigen. Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   Wer spricht (Sprecher, Gesprächsfeld), Betreten, Knöpfe, Fokusfalle, Wahl der Spielerfigur, zeigeRaum, Tippmaß, Beschriftung der Orte, Figuren und versteckter Nussknacker zeichnen, Freigabe eines Akts (aktFrei).
   Enthält auf oberster Ebene: sprecherZeigen, feldSeite, sprecherVonBlase, sprecherBeobachter, sprecherBeobachten, betrete, eintrittWeiter, erscheinZeit, knoepfe, tabFalle, waehleSpieler, zeigeRaum, TIPP_MIN, tippMass, tipp, CAP_VERSATZ, capAnker, WEIBLICH, beschriftung, capZeilen, capSvg, AUFTRITT, figurSvg, NUSS_HOEHE, versteckSvg, szenenPunkt, entwicklungsAkt, aktFrei.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* ---------- Wer spricht (A18) ----------
   Eine Regel für die ganze Welt: keine große Sprecherfigur (#cast ist in der Welt ausgeblendet, welt.css), sondern im Feld immer das runde Bild mit dem Namen.
   Steht der Sprecher als Figur im Raum (nicht fort), leuchtet diese Figur (Klasse spricht); spricht Pip, leuchtet Pip neben dem Kind; die Erzählerin hat keine Figur.
   So ist niemand doppelt zu sehen und nichts verdeckt das Kind. Der Sprecher kommt aus der Sprechblase (ihr Bild img/fig/<name>.webp) oder aus den Antworten. */
function sprecherZeigen(w){
  feldSeite(w);
  $$('#spl .spricht').forEach(e=>e.classList.remove('spricht'));
  const pip=$('#heldpip');if(pip)pip.classList.remove('spricht');
  if(!w||!FIG[w])return;
  if(w==='P'){if(pip)pip.classList.add('spricht');return}
  const bild='img/fig/'+FIG[w][0]+'.webp';
  const f=$$('#spl .sp.fig:not(.fort)').find(g=>{const i=g.querySelector('image');return i&&i.getAttribute('href')===bild});
  if(f)f.classList.add('spricht')}
/* Auf großen Bildschirmen im Querformat steht das Gesprächsfeld auf der Seite, auf der weder das Kind noch die sprechende Figur steht (data-feld an .play,
   welt.css); auf dem Telefon gilt die feste Aufteilung (szeneAusrichten). */
function feldSeite(w){
  const play=$('.play.welt'),kind=$('#heldk image:not(#heldpip)'),welt=$('.world');if(!play||!kind||!welt)return;
  const mitte=e=>{const b=e.getBoundingClientRect();return b.left+b.width/2};
  const bild=w&&FIG[w]?'img/fig/'+FIG[w][0]+'.webp':null;
  const fig=bild?$$('#spl .sp.fig:not(.fort)').find(g=>{const i=g.querySelector('image');return i&&i.getAttribute('href')===bild}):null;
  const xs=[mitte(kind),...(fig?[mitte(fig.querySelector('.treffer')||fig)]:[])],x=xs.reduce((a,b)=>a+b,0)/xs.length,wb=welt.getBoundingClientRect();
  play.dataset.feld=x<wb.left+wb.width/2?'r':'l'}
const sprecherVonBlase=()=>{
  const av=$('#p .bub .av, #p .wer .av');if(!av)return null;
  const m=/img\/fig\/([^/.]+)\.webp/.exec(av.getAttribute('src')||'');
  return m?Object.keys(FIG).find(k=>FIG[k][0]===m[1])||null:null};
let sprecherBeobachter=null;
function sprecherBeobachten(){
  if(sprecherBeobachter)sprecherBeobachter.disconnect();
  const p=$('#p');if(!p||typeof MutationObserver==='undefined')return;
  sprecherBeobachter=new MutationObserver(()=>sprecherZeigen(sprecherVonBlase()));
  sprecherBeobachter.observe(p,{childList:true,subtree:true})}

/* Beim Betreten eines Raums, nach dem Laden und nach der Reise: Nennen die Daten einen Ort (eintritt, im Foyer die Anfangsszene), wird er sofort ausgelöst,
   wie ein Antippen, aber ohne dass die Figur hinläuft. Gibt true zurück, wenn ein Ort ausgelöst wurde (dann setzt dieser später den Fokus). */
function betrete(){
  const id=WELT.eintritt(W.z,RAEUME);
  if(!id)return false;
  W.eintrittVon=id;W.busy=false;tippe(id,false);return true}
/* Kette beim Betreten (K28a): nach einem ausgelösten Ort, der kein Gespräch ist, fragt die Ansicht WELT.eintritt noch einmal (nur ein anderer Ort) */
function eintrittWeiter(id){
  if(W.eintrittVon!==id)return false;W.eintrittVon=null;
  const n=WELT.eintritt(W.z,RAEUME);if(!n||n===id)return false;
  W.eintrittVon=n;W.busy=false;tippe(n,false);return true}

/* Pip-Knopf erst ab pip_da, Notizbuch-Knopf erst ab nb_da (beim ersten Erscheinen pulsiert er einmal), Pip neben der Figur ab pip_da
   oder ab dem Stolpern in der Anfangsszene (W.pipSzene). */
let erscheinZeit=0;
function knoepfe(){
  const f=W.z.flaggen,pip=$('#pip'),nb=$('#nbbtn'),bild=$('#heldpip');
  if(pip)pip.hidden=!(f.pip_da||W.pipKnopfDa);
  if(nb){
    nb.hidden=!f.nb_da;
    if(f.nb_da&&!W.nbDa){clearTimeout(erscheinZeit);nb.classList.add('neu');erscheinZeit=later(()=>nb.classList.remove('neu'),2600)}}
  W.nbDa=!!f.nb_da;
  if(bild)bild.setAttribute('visibility',f.pip_da||W.pipSzene?'visible':'hidden');
  szeneAusrichten();pipTippStellen()} // Pip und Notizbuch kommen oder gehen: hoch beginnt die Szene unter ihnen

/* Fokusfalle für ein Fenster (Spielerwahl, Karte). Tab und Shift+Tab laufen im Kreis durch die freien Schaltflächen, auch wenn der Fokus
   auf der gesperrten Seite oder auf body liegt (nach einem Klick auf eine nicht fokussierbare Stelle). Escape wird nie an die Seite weitergegeben;
   beiEscape entscheidet, ob das Fenster schließt. Gibt die Funktion zurück, die die Falle wieder entfernt. */
function tabFalle(ov,beiEscape){
  const h=e=>{
    const fenster=document.querySelectorAll('.ov2');
    if(fenster.length&&fenster[fenster.length-1]!==ov)return; // liegt ein anderes Fenster darüber (Notizbuch über der Karte), gehört die Taste ihm
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(beiEscape)beiEscape();return}
    if(e.key!=='Tab')return;
    e.preventDefault();
    const k=[...ov.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),[tabindex="0"]')],n=k.length,i=k.indexOf(document.activeElement); // auch Regler und Auswahlfelder (Dirigentenpult, Zuordnen)
    if(!n)return ov.focus();
    k[i<0?(e.shiftKey?n-1:0):(i+(e.shiftKey?-1:1)+n)%n].focus()};
  document.addEventListener('keydown',h,true);
  return()=>document.removeEventListener('keydown',h,true)}

/* Wahl am Anfang: zwei Figuren zur Auswahl, die Wahl bleibt im Spielstand.
   Die Seite dahinter ist gesperrt (inert, wie bei der Karte), Escape schließt nicht (die Wahl ist nötig),
   Tab läuft im Kreis zwischen den zwei Schaltflächen. Wird das Spiel verlassen, räumt ein Wächter das Fenster weg. */
function waehleSpieler(fertig){
  const g=gen,play=$('.play'),ov=document.createElement('div');
  ov.className='ov2 spielerwahl';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-labelledby','spq');ov.tabIndex=-1; // ein Klick ins Fenster legt den Fokus auf das Fenster selbst, nicht auf die gesperrte Seite
  setHTML(ov,`<div class="mbox"><div class="q" id="spq">Wer tanzt am Theater?</div><div class="sp2">${Object.entries(SPIELER).map(([id,s])=>`<button class="btn" data-sp="${id}"><img src="${s.portrait}" alt="">${esc(s.name)}</button>`).join('')}</div></div>`);
  let wache=0,ab=()=>{};
  const zu=()=>{clearInterval(wache);ab();ov.remove();if(play)play.inert=false};
  const knoepfe=[...ov.querySelectorAll('[data-sp]')];
  knoepfe.forEach(b=>b.onclick=()=>{zu();if(g!==gen)return;W.z.spieler=b.dataset.sp;speichere();fertig()});
  ab=tabFalle(ov); // Escape tut hier nichts: die Wahl ist nötig
  if(play)play.inert=true;
  document.body.appendChild(ov);
  wache=setInterval(()=>{if(g!==gen||!ov.isConnected)zu()},250);
  knoepfe[0].focus()}

function zeigeRaum(){
  const z=W.z,r=RAEUME[z.raum],bild=raumBildJetzt();
  if(zuschauenPlatz(r))z.pos=zuschauenPlatz(r).slice(); // Zuschauen (zuschauen:{platz}): das Kind steht immer an seinem Platz
  const tz=$('#taktspiel');if(tz){if(tz.ende)tz.ende();tz.remove()} // ein Taktspiel gehört zum Gespräch im alten Raum (sein Wächter räumt sonst erst nach bis zu 400 ms ab)
  leerWeg();
  $('.hud b').textContent='🧭 '+r.titel;
  $('.world').style.setProperty('--raumbild',`url(${bild})`); // nur weichgezeichnet hinter der Szene (welt.css), nie als zweites scharfes Bild (Safari kennt backdrop-filter nicht überall)
  setHTML($('#stage'),`<svg id="sc" viewBox="0 0 160 100" role="group" aria-label="${esc(r.titel)}"><defs><radialGradient id="schattenverlauf"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset=".6" stop-color="#000" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs><image class="raumbild" href="${esc(bild)}" width="160" height="100" preserveAspectRatio="xMidYMid slice"/>${r.snow?flakes(r.snow):''}<g id="piptipp" class="sp pipfig" tabindex="0" role="button" aria-label="Pip um Hilfe bitten" display="none"><rect class="treffer"/></g><g id="flaechen" aria-hidden="true"></g><g id="spl"></g><g id="fx"></g><g id="held" transform="${heldTransform(z.pos[0],z.pos[1])}"><ellipse class="schatten" rx="4.6" ry="1"/><g id="heldlaufg" display="none" aria-hidden="true"><svg id="heldlauf" overflow="hidden"><image/></svg></g><g id="piplaufg" display="none" aria-hidden="true"><svg id="piplauf" overflow="hidden"><image/></svg></g><g id="heldk"><ellipse class="schatten" cx="-11" rx="3" ry=".7"/><image id="heldpip" href="img/fig/pip.webp" x="-14" y="-10" width="6.1" height="10"/><image href="${heldBild()}" x="-6" y="-20" width="12" height="20"/><circle id="handmuenze" class="muenze-svg" cx="4.6" cy="-8.4" r="2.9" visibility="hidden"/><use id="handbild" href="#handbilddef" x="1.8" y="-11.6" visibility="hidden" aria-hidden="true"/><text id="handding" x="4.6" y="-7" font-size="4.6" text-anchor="middle" visibility="hidden" aria-hidden="true"></text></g></g><text id="nahcap" class="nahcap" text-anchor="middle" aria-hidden="true"></text><defs><image id="handbilddef" width="5.6" height="5.6" preserveAspectRatio="xMidYMid meet"/></defs></svg>`);
  const sc=$('#sc');
  if(r.nah===true){const h=$('#held');if(h)h.remove()} // Nahansicht (nah:true): nur Bild und Orte, weder Kind noch Pip (der Pip mit dem Fetzen ist ein Ort und bleibt)
  szeneAusrichten();
  /* Ein Tipp in die Fläche eines Orts löst ihn aus (die Figur läuft zur Stelle des Tipps auf ihrem Weg); andere Orte liegen darüber und gehen vor */
  sc.onclick=e=>{const g=e.target.closest('[data-id]'),f=e.target.closest('[data-fl]');if(g)tippe(g.dataset.id);else if(e.target.closest('#piptipp'))pipFragt();else if(f)tippe(f.dataset.fl,true,szenenPunkt(e));else leerKlick(e)};
  sc.onkeydown=e=>{if(W.busy||e.repeat)return; // läuft ein Gespräch, schaltet Enter oder Leertaste es weiter (document.onkeydown in dialog); eine gehaltene Taste löst nichts erneut aus
    const g=e.target.closest('[data-id]');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();if(!tastGesperrt(g.dataset.id))tippe(g.dataset.id)}
    else if(e.target.closest('#piptipp')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();pipFragt()}};
  zeichneOrte();zeichneLeiste();knoepfe();pipStellen(z.pos[0],z.pos[1],false)}

/* Menschen stehen als Figur im Raum (figur: Bild img/fig/<figur>.webp, Fußpunkt x,y, Höhe hoehe oder nach figurHoehe), mit weichem Bodenschatten.
   Getippt wird auf eine unsichtbare Fläche, die mindestens TIPP_MIN Einheiten breit und hoch ist (bei 568×320 sind das mindestens 44 px). */
const TIPP_MIN=18,TIPP_PX=44;
/* Tippfläche in Einheiten der Szene: mindestens TIPP_MIN, und so groß, dass sie bei der gezeichneten Größe (viewBox 160×100, meet) mindestens TIPP_PX Pixel misst.
   Auf dem Smartphone im Hochformat (320 px breit) sind 18 Einheiten nur 36 px. (rein, in Node testbar) */
function tippMass(breite,hoehe){
  const s=Math.min(breite/160,hoehe/100);
  return Number.isFinite(s)&&s>0?Math.max(TIPP_MIN,TIPP_PX/s):TIPP_MIN}
let tipp=TIPP_MIN; // aktuelles Maß, gesetzt in zeichneOrte
/* Beschriftung am Rand: zur Bildmitte verschoben statt abgeschnitten (Text etwa 2,3 Einheiten je Zeichen). Höchstens CAP_VERSATZ, damit die Mitte
   des ganzen Orts (Tippfläche und Beschriftung) in der Tippfläche bleibt: Wer auf die Mitte eines Orts tippt, trifft ihn. */
const CAP_VERSATZ=12; // seit A19 12 (vorher 7): Türbeschriftungen stehen in kurzen Zeilen und dürfen weiter zur Mitte rücken
const capAnker=(x,text)=>{const h=String(text).length*1.15,d=x-h<1?1-(x-h):x+h>159?159-(x+h):0;return['middle',Math.max(-CAP_VERSATZ,Math.min(CAP_VERSATZ,d))]};
/* Beschriftung eines Orts (A19): Türen und Ausgänge nennen, wohin sie führen (fuehrt, K22), zum Beispiel „Tür zum Probensaal“, „Weg zur Stadt“;
   sonst die Beschriftung der Daten (cap). Gilt für den Fokus, den Schalter „Tippstellen zeigen“ und das aria-label. (rein, in Node testbar) */
const WEIBLICH=/(e|Stadt|Straße|Halle|Bühne)$/;
function beschriftung(o){
  if(!o||typeof o.fuehrt!=='string'||!o.fuehrt.trim())return o&&o.cap||'';
  const f=o.fuehrt.trim(),art=o.darstellung==='karte'||o.darstellung==='platz'?'Weg':'Tür';
  return `${art} ${WEIBLICH.test(f.split(' ')[0])?'zur':'zum'} ${f}`}
/* Zeilen einer Beschriftung: Türen zweizeilig („Tür zum“ / Ziel), ein langes Ziel nach Wörtern umbrochen (höchstens etwa 13 Zeichen je Zeile) */
function capZeilen(o){
  const t=beschriftung(o);if(!o||!o.fuehrt||!o.fuehrt.trim())return[t];
  const w=t.split(' '),z=[w.slice(0,2).join(' ')];let akt='';
  for(const x of w.slice(2)){if(akt&&(akt+' '+x).length>13){z.push(akt);akt=x}else akt=akt?akt+' '+x:x}
  if(akt)z.push(akt);return z}
const capSvg=(o,y)=>{const z=capZeilen(o),[a,dx]=capAnker(o.x,z.reduce((m,l)=>l.length>m.length?l:m,''));
  return `<text class="cap" x="${dx.toFixed(1)}" y="${y}" text-anchor="${a}">${z.map((l,i)=>`<tspan x="${dx.toFixed(1)}"${i?' dy="4.2"':''}>${esc(l)}</tspan>`).join('')}</text>`};
/* Auftritte in Gesprächen: Erreicht das Gespräch dieses Orts den Knoten, blendet die Figur aus (fort) und Pip erscheint neben dem Kind (pip).
   Anfangsszene: Tschaikowski eilt davon, das Kind stolpert über Pip (die Flagge pip_da kommt erst mit der letzten Antwort). */
const AUFTRITT={'foyer.tsch_anfang':{knoten:'stolpern',fort:true,pip:true}};
function figurSvg(o,klasse,fort,bis){
  const h=figurHoehe(o,raumMass()),bw=Math.max(tipp,h*.45),bh=Math.max(tipp,h);
  /* bis (B14): unterhalb dieser Höhe verdeckt der Tresen die Figur; dann ohne Schatten und nur der Teil darüber */
  const deckt=Number.isFinite(bis)&&bis<o.y,cid='fl-'+String(o.id).replace(/[^\w-]/g,'');
  const clip=deckt?`<clipPath id="${cid}"><rect x="${(-h).toFixed(2)}" y="${(-h-2).toFixed(2)}" width="${(2*h).toFixed(2)}" height="${(h+2+bis-o.y).toFixed(2)}"/></clipPath>`:'';
  return `<g class="sp fig${klasse}${fort?' fort':''}" data-id="${esc(o.id)}" tabindex="${fort?-1:0}" role="button" aria-label="${esc(o.cap)}"${fort?' aria-hidden="true"':''} transform="translate(${o.x} ${o.y})">${clip}${deckt?'':`<ellipse class="schatten" rx="${(h*.2).toFixed(2)}" ry="${(h*.045).toFixed(2)}"/>`}<image href="img/fig/${esc(o.figur)}.webp" x="${-h/2}" y="${-h}" width="${h}" height="${h}" preserveAspectRatio="xMidYMax meet"${deckt?` clip-path="url(#${cid})"`:''}/><rect class="treffer" x="${(-bw/2).toFixed(2)}" y="${(-bh).toFixed(2)}" width="${bw.toFixed(2)}" height="${bh.toFixed(2)}"/>${capSvg(o,4.5)}</g>`}

/* Versteckter Nussknacker: kleine Figur (NUSS_HOEHE Einheiten) am Fußpunkt mit weichem Schatten, ohne Ring und Beschriftung (auch nicht mit „Tippstellen zeigen“),
   Tippfläche wie bei allen Orten. Nach dem Fund bleibt er sichtbar, ruhig, mit einem kleinen Häkchen. */
const NUSS_HOEHE=5;
function versteckSvg(o,gefunden){
  const h=NUSS_HOEHE;
 return `<g class="sp versteck${gefunden?' gefunden':''}" data-id="${esc(o.id)}" tabindex="${gefunden?0:-1}" role="button" aria-label="${esc(o.cap||'Versteckter Nussknacker')}" transform="translate(${o.x} ${o.y})"><ellipse class="schatten" rx="${h*.32}" ry="${h*.09}"/><image href="img/fig/nuss.webp" x="${-h/2}" y="${-h}" width="${h}" height="${h}" preserveAspectRatio="xMidYMax meet"/><circle class="treffer" cy="${-h/2}" r="${(tipp/2).toFixed(2)}"/>${gefunden?`<text class="nck" x="1.4" y="${-h+.6}" aria-hidden="true">✓</text>`:''}</g>`}

/* Bildschirmpunkt eines Klicks in Einheiten der Szene, oder null */
function szenenPunkt(e){
  const sc=$('#sc'),m=sc&&sc.getScreenCTM&&sc.getScreenCTM();
  if(!m||!Number.isFinite(e.clientX))return null;
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());
  return[p.x,p.y]}
/* Freigabe eines Akts (AKTE); zum Testen von Entwicklungsständen gilt mit ?akt=n an der Adresse Akt n als freigegeben, nie auf github.io */
function entwicklungsAkt(){
  try{if(typeof location==='undefined'||/(^|\.)github\.io$/i.test(location.hostname))return 0;const a=Number(new URLSearchParams(location.search).get('akt'));return Number.isInteger(a)&&a>0?a:0}catch(e){return 0}}
function aktFrei(n){const a=typeof AKTE!=='undefined'&&Array.isArray(AKTE)?AKTE.find(x=>x.akt===n):null;return!a||a.freigegeben!==false||entwicklungsAkt()>=n}
