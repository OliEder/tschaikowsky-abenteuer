"use strict";
/* Mitlaufende Noten (A19). Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   Zeiten der Stücke (zeitenHolen, markeBei), mitlesen, taktKnopf, notenzeile.
   Enthält auf oberster Ebene: ZEITEN, zeitenHolen, zeitenSchluessel, markeBei, markenFuer, mitNr, mitlesen, taktKnopf, notenzeile, notenAnfang, melodieAnfang.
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
/* Zeit und Dauer je Kopf im Bild: bei Melodien mit Takten der Partitur (neuer Katalog) aus den Taktzeiten der Aufnahme (Takt.kopfZeiten, der Anfang der einfachen Fassung, so wie ihn die kleinen Ansichten zeigen),
   sonst die Zeitmarken je Note aus zeiten.json (alte Form). Nur so viele wie Köpfe im Bild. Der Schlüssel k der Aufnahme beginnt mit der Melodie (marsch/marsch-klavier-1-16.mp3). */
function markenFuer(k,e,n){
  const m=typeof KATALOG!=='undefined'&&k&&KATALOG.melodien[String(k).split('/')[0]];
  const z=m&&Array.isArray(m.takte)?Takt.kopfZeiten(e,{takt:m.takt,noten:m.noten,takte:m.takte}):null;
  return(z||e.melodie||[]).slice(0,n)}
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
    const klingt=(e,an)=>{e.classList.toggle('klingt',an);const k=e.nextElementSibling;if(k&&k.classList.contains('kopf'))k.classList.toggle('klingt',an)}; // der Kopf der Notenschrift liegt hinter dem Marker und leuchtet mit
    const zuruecksetzen=()=>{noten.forEach(e=>klingt(e,false));svg.classList.remove('mitlesen','weiterhin');m.setAttribute('x1',xs[0]-4);m.setAttribute('x2',xs[0]-4)};
    const schritt=()=>{
      if(nr!==mitNr||g!==gen||!svg.isConnected){if(svg.isConnected)zuruecksetzen();return}
      const k=stumm?key:zeitenSchluessel(mu.currentSrc||mu.src),e=k&&ZEITEN.dateien[k];
      const laeuft=stumm?true:!mu.paused&&!mu.ended;
      if(!e||!laeuft){zuruecksetzen();if(stumm||!e)return;return requestAnimationFrame(schritt)}
      /* zeiten.json kann mehr oder weniger Noten kennen als das Bild zeigt (der Katalog wächst mit kern): Zuordnung über den Index, nur so viele wie im Bild */
      const mel=markenFuer(k,e,noten.length),t=stumm?(performance.now()-start)/1000:mu.currentTime,b=markeBei(mel,t);
      if(!mel.length){zuruecksetzen();return}
      if(stumm&&b&&b.phase==='nach'&&t>mel[mel.length-1].t+mel[mel.length-1].d+1.5)return zuruecksetzen();
      svg.classList.add('mitlesen');
      noten.forEach((n,j)=>klingt(n,!!b&&b.phase==='in'&&j===b.i));
      const x=!b?xs[0]-4:b.phase==='vor'?xs[0]-4:b.phase==='nach'?xs[xs.length-1]+4:ruhig()?xs[b.i]:xs[b.i]+((b.i<xs.length-1?xs[b.i+1]:xs[b.i]+8)-xs[b.i])*b.anteil;
      m.setAttribute('x1',x.toFixed(2));m.setAttribute('x2',x.toFixed(2));
      svg.classList.toggle('weiterhin',!!b&&b.phase==='nach');
      requestAnimationFrame(schritt)};
    requestAnimationFrame(schritt)})}
/* Knoten mit takt (K27, B18; Drehorgelspieler): neben dem Gespräch ein Knopf „Im Takt drehen“ (bei takt.instrument anderer Art „Im Takt mitspielen“); er öffnet das Notenspiel (notenspielFenster)
   mit dem Stück und der Fassung des Knotens und dem Instrument des Knotens (Standard Drehorgel, ein Knopf). Der Knopf verschwindet mit dem Gespräch. Ohne Scheitern: Das Gespräch geht danach weiter wie bisher. */
function taktKnopf(m,quelle){
  const welt=$('.world');if(!welt||$('#taktspiel'))return;
  const mel=Object.keys(KATALOG.melodien).find(k=>KATALOG.melodien[k]===m);if(!mel)return;
  /* das Instrument steht am Knoten (takt.instrument, Standard Drehorgel); der Knoten läuft, W.gespraech zeigt auf ihn */
  const kn=W.gespraech&&WELT.knoten(W.z,RAEUME,W.gespraech.ort,W.gespraech.knoten),ins=nsInstrument(kn&&kn.takt&&kn.takt.instrument)||'drehorgel',text=ins==='drehorgel'?'🔄 Im Takt drehen':'🥁 Im Takt mitspielen';
  const el=document.createElement('div');el.id='taktspiel';el.className='tzwelt';el.setAttribute('role','group');el.setAttribute('aria-label',text.slice(2));welt.appendChild(el);
  const auf=document.createElement('button');auf.type='button';auf.className='btn gold tz-oeffne';auf.id='taktoeffne';auf.textContent=text;el.append(auf);
  const g=gen;
  auf.onclick=()=>notenspielFenster({mel,ins,datei:zeitenSchluessel(quelle),beiZu:()=>{if(auf.isConnected)auf.focus()}});
  el.ende=()=>{};
  const weg=()=>{if(!el.isConnected)return;if(g!==gen||!$('.play[data-mode="talk"], #p.gesp')){el.remove();return}later(weg,400)};later(weg,800)}
/* Kleine Ansichten (Notizbuch, Notenpult, „Welches Stück passt?“, Notenzeile im Gespräch) zeigen nur den Anfang einer Melodie: die ersten `anfang` Takte (Zahl der Takte im Katalog, Feld anfang),
   an der Taktgrenze abgeschnitten; ein Haltebogen am Schnitt fällt weg. Ohne anfang (alte Form des Katalogs) oder wenn die Melodie nicht länger ist: unverändert (rein). */
function notenAnfang(noten,takt,anfang){return Takt.notenAnfang(noten,takt,anfang)}   // die Rechnung steht im Kern (ansicht/notenspiel/rein.js)
/* anfang einer Melodie: am Eintrag selbst (Katalog) oder, wo die Welt nur Namen, Takt und Noten weitergibt, im Katalog unter der id */
const melodieAnfang=m=>m&&Number.isInteger(m.anfang)?m.anfang:((m&&typeof KATALOG!=='undefined'&&KATALOG.melodien[m.id])||{}).anfang;
function notenzeile(m,quelle){
  const welt=$('.world');if(!welt)return;
  let z=$('#notenzeile');if(!z){z=document.createElement('div');z.id='notenzeile';z.className='notenzeile';z.setAttribute('aria-hidden','true');welt.appendChild(z)}
  setHTML(z,notenbildVon({noten:notenAnfang(m.noten,m.takt,melodieAnfang(m)),takt:m.takt}));
  const g=gen;mitlesen(z.querySelector('svg.noten'),quelle);const nr=mitNr;
  /* weg, sobald ein anderer Klang mitläuft, das Spiel wechselt oder die Melodie vorbei ist */
  const weg=()=>{if(!z.isConnected)return;
    if(g!==gen||nr!==mitNr||(!P.mute&&(mu.paused||mu.ended))||(P.mute&&!z.querySelector('svg.mitlesen')))return z.remove();
    later(weg,500)};
  later(weg,2000)}
