"use strict";
/* Mitlaufende Noten (A19). Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   Zeiten der Stücke (zeitenHolen, markeBei), mitlesen, taktKnopf, notenzeile.
   Enthält auf oberster Ebene: ZEITEN, zeitenHolen, zeitenSchluessel, markeBei, mitNr, mitlesen, taktKnopf, notenzeile.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* ---------- Mitlaufende Noten (A19) ----------
   Während eine Fassung klingt, läuft im Notenbild eine Marke mit und die klingende Note leuchtet. Die Zeiten liefert die Klangwerkstatt je Datei
   (audio/stuecke/zeiten.json: dateien[<pfad ab audio/stuecke/>].melodie[i] mit t und d in Sekunden je Katalognote). Der Takt hängt an mu.currentTime
   (requestAnimationFrame), nicht an einer eigenen Uhr. Vor der ersten Note (Einleitung) steht die Marke am Anfang, nach der letzten (die Melodie geht
   weiter) am Ende mit „… und so geht es weiter“. Pause, Ende, ein anderer Klang oder ein geschlossenes Bild setzen sie zurück. Fehlt die Datei oder ihr
   Eintrag (Rückfallklang), läuft keine Marke. Bei Ton aus läuft die Marke stumm mit derselben Zeitreihe (Uhr ab dem Start), damit die Form der
   Melodie sichtbar bleibt; bei reduzierter Bewegung springt sie von Note zu Note statt zu gleiten. */
let ZEITEN=null,zeitenLaden=null;
function zeitenHolen(){
  if(zeitenLaden)return zeitenLaden;
  zeitenLaden=typeof fetch!=='function'?Promise.resolve(null):fetch('audio/stuecke/zeiten.json').then(x=>x.ok?x.json():null).then(j=>{ZEITEN=j&&j.dateien?j:null;return ZEITEN}).catch(()=>null);
  return zeitenLaden}
const zeitenSchluessel=src=>{const m=/audio\/stuecke\/([^?#]+)/.exec(decodeURI(String(src||'')));return m?m[1]:null};
/* Wo steht die Marke zur Zeit t? (rein, in Node testbar) {phase:'vor'|'in'|'nach', i: Note, anteil: 0..1 bis zur nächsten} */
function markeBei(mel,t){
  if(!Array.isArray(mel)||!mel.length||!Number.isFinite(t))return null;
  if(t<mel[0].t)return{phase:'vor',i:0,anteil:0};
  const letzte=mel[mel.length-1];
  if(t>=letzte.t+letzte.d)return{phase:'nach',i:mel.length-1,anteil:1};
  let i=0;while(i<mel.length-1&&t>=mel[i+1].t)i++;
  const bis=i<mel.length-1?mel[i+1].t:letzte.t+letzte.d;
  return{phase:'in',i,anteil:Math.max(0,Math.min(1,(t-mel[i].t)/((bis-mel[i].t)||1)))}}
let mitNr=0;
function mitlesen(svg,quelle){
  const nr=++mitNr,g=gen;
  if(!svg)return;
  zeitenHolen().then(()=>{
    if(nr!==mitNr||g!==gen||!ZEITEN||!svg.isConnected)return;
    const noten=[...svg.querySelectorAll('ellipse.n')];if(!noten.length)return;
    const xs=noten.map(e=>+e.getAttribute('cx')),vb=svg.viewBox.baseVal;
    let m=svg.querySelector('.marke');
    if(!m){m=document.createElementNS('http://www.w3.org/2000/svg','line');m.setAttribute('class','marke');m.setAttribute('y1','3');m.setAttribute('y2',String((vb&&vb.height||40)-3));svg.appendChild(m)}
    let w=svg.querySelector('.weiter');
    if(!w){w=document.createElementNS('http://www.w3.org/2000/svg','text');w.setAttribute('class','weiter');w.setAttribute('text-anchor','end');w.setAttribute('x',String((vb&&vb.width||100)-3));w.setAttribute('y','39');w.textContent='… und so geht es weiter';svg.appendChild(w)}
    const stumm=!!P.mute,start=performance.now(),key=stumm?zeitenSchluessel(quelle):null;
    const zuruecksetzen=()=>{noten.forEach(e=>e.classList.remove('klingt'));svg.classList.remove('mitlesen','weiterhin');m.setAttribute('x1',xs[0]-4);m.setAttribute('x2',xs[0]-4)};
    const schritt=()=>{
      if(nr!==mitNr||g!==gen||!svg.isConnected){if(svg.isConnected)zuruecksetzen();return}
      const k=stumm?key:zeitenSchluessel(mu.currentSrc||mu.src),e=k&&ZEITEN.dateien[k];
      const laeuft=stumm?true:!mu.paused&&!mu.ended;
      if(!e||!laeuft){zuruecksetzen();if(stumm||!e)return;return requestAnimationFrame(schritt)}
      /* zeiten.json kann mehr oder weniger Noten kennen als das Bild zeigt (der Katalog wächst mit kern): Zuordnung über den Index, nur so viele wie im Bild */
      const mel=e.melodie.slice(0,noten.length),t=stumm?(performance.now()-start)/1000:mu.currentTime,b=markeBei(mel,t);
      if(!mel.length){zuruecksetzen();return}
      if(stumm&&b&&b.phase==='nach'&&t>mel[mel.length-1].t+mel[mel.length-1].d+1.5)return zuruecksetzen();
      svg.classList.add('mitlesen');
      noten.forEach((n,j)=>n.classList.toggle('klingt',!!b&&b.phase==='in'&&j===b.i));
      const x=!b?xs[0]-4:b.phase==='vor'?xs[0]-4:b.phase==='nach'?xs[xs.length-1]+4:ruhig()?xs[b.i]:xs[b.i]+((b.i<xs.length-1?xs[b.i+1]:xs[b.i]+8)-xs[b.i])*b.anteil;
      m.setAttribute('x1',x.toFixed(2));m.setAttribute('x2',x.toFixed(2));
      svg.classList.toggle('weiterhin',!!b&&b.phase==='nach');
      requestAnimationFrame(schritt)};
    requestAnimationFrame(schritt)})}
/* Taktspiel beim Drehorgelspieler (K27, B18): neben dem Gespräch der Zielkreis „Im Takt drehen“ mit Einzählen und laufenden Punkten (taktSpiel); die Musik setzt
   nach dem Einzählen ein, ohne Scheitern. Es verschwindet mit dem Gespräch. */
function taktKnopf(m,quelle){
  const welt=$('.world');if(!welt||$('#taktspiel'))return;
  const klein=matchMedia('(max-height:480px)').matches; // Telefon quer: erst nur ein Knopf, damit das Gespräch frei bleibt
  const el=document.createElement('div');el.id='taktspiel';el.className='tzwelt'+(klein?' klein':'');el.setAttribute('role','group');el.setAttribute('aria-label','Im Takt drehen');welt.appendChild(el);
  const anz=document.createElement('p');anz.id='taktanz';anz.className='note tz-stand';anz.setAttribute('aria-live','polite');
  const host=document.createElement('div');host.className='tz-innen';el.append(host,anz);
  const g=gen,t=taktSpiel(host,{quelle,schluessel:zeitenSchluessel(quelle),takt:m.takt,stand:anz,kreisId:'taktknopf',kreisText:'Im Takt drehen (Leertaste)',kreisZeichen:'🔄',auto:!klein});
  if(klein){
    const auf=document.createElement('button');auf.type='button';auf.className='btn gold tz-oeffne';auf.id='taktoeffne';auf.textContent='🔄 Im Takt drehen';
    const zu=document.createElement('button');zu.type='button';zu.className='btn sm alt tz-zurueck';zu.dataset.tz='zurueck';zu.textContent='↩ Zurück zum Gespräch';
    el.append(auf,zu);
    auf.onclick=()=>{el.classList.add('offen');if(t.erklaert())t.start();else t.los().focus()};
    zu.onclick=()=>{t.stopp();el.classList.remove('offen');auf.focus()}}
  spielIndex();
  const taste=e=>{if(e.key!==' '||!$('#taktspiel')||document.querySelector('.ov2'))return;const z=e.target;if(z&&z.closest&&z.closest('button,input,select,textarea,[role="dialog"]'))return;e.preventDefault();e.stopImmediatePropagation();t.tippe()};
  document.addEventListener('keydown',taste,true);
  el.ende=()=>{t.stopp();document.removeEventListener('keydown',taste,true)};
  const weg=()=>{if(!el.isConnected){t.stopp();document.removeEventListener('keydown',taste,true);return}if(g!==gen||!$('.play[data-mode="talk"], #p.gesp')){t.stopp();document.removeEventListener('keydown',taste,true);el.remove();return}later(weg,400)};later(weg,800)}
function notenzeile(m,quelle){
  const welt=$('.world');if(!welt)return;
  let z=$('#notenzeile');if(!z){z=document.createElement('div');z.id='notenzeile';z.className='notenzeile';z.setAttribute('aria-hidden','true');welt.appendChild(z)}
  setHTML(z,notenbildVon({noten:m.noten,takt:m.takt}));
  const g=gen;mitlesen(z.querySelector('svg.noten'),quelle);const nr=mitNr;
  /* weg, sobald ein anderer Klang mitläuft, das Spiel wechselt oder die Melodie vorbei ist */
  const weg=()=>{if(!z.isConnected)return;
    if(g!==gen||nr!==mitNr||(!P.mute&&(mu.paused||mu.ended))||(P.mute&&!z.querySelector('svg.mitlesen')))return z.remove();
    later(weg,500)};
  later(weg,2000)}
