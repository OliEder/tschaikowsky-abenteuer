"use strict";
/* Notenpult: summen, vorspielen, benennen (A17a). Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   pultAb, pultAblauf.
   Enthält auf oberster Ebene: pultAb, pultAblauf.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* ---------- Notenpult: summen, vorspielen, benennen (A17a) ----------
   Schritte aus WELT.pult: 1. Summen (Tschaikowskis Satz, Knopf „Summen“ spielt die Summen-Fassung), 2. Vorspielen (Tschaikowski am Klavier, Klavier-Fassung),
   3. Frage mit den Namen, die das Kind kennt, dazu „Bitte noch einmal vorspielen“ und „Ich weiß es noch nicht“. Das Notenbild des Blatts steht die ganze Zeit groß da
   (ohne Namen). Falsch: das genannte Stück zum Vergleich, dann die Frage wieder, ohne Tadel. Richtig: Lob, Wissen notiert, das Blatt liegt sichtbar auf dem Pult.
   Jederzeit abbrechbar („Zurück zum Raum“, Escape): Es geht nichts verloren, der nächste Tipp aufs Pult beginnt wieder beim Summen.
   Ton aus: Die Sätze stehen ihre Lesezeit lang da, das Notenbild bleibt, ein dezenter Hinweis nennt den Ton-Knopf. Nachhören im Notizbuch ist erlaubt (nachhoeren). */
let pultAb=()=>{};
function pultAblauf(id){
  const welt=$('.world'),box=panel(),g=gen;
  let p=WELT.pult(W.z,RAEUME,id,KATALOG),zeilenNr=0,offen=true;
  pultAb();
  welt.classList.add('raetsel');if(p.nachhoeren)welt.classList.add('nachhoeren');mode('task');
  let bild='';
  try{bild=notenbild(notenAnfang(p.noten.noten,p.noten.takt,melodieAnfang({id:p.melodie})),p.noten.takt,null,{schluessel:true,taktstriche:true,schluss:true})}catch(e){console.error(e);bild='<p class="note">Das Notenbild fehlt gerade.</p>'}
  setHTML(box,`<div class="pult" data-schritt="summen"><div class="pblatt" role="img" aria-label="Das Notenblatt auf dem Pult">${bild}<span class="pklang" aria-hidden="true">♪</span></div><div class="pfeld" id="pfeld" aria-live="polite"></div><div class="pknoepfe" id="pknoepfe" role="group" aria-label="Am Notenpult"></div>${P.mute?'<p class="note pton">Mit Ton klingt das Blatt: oben 🔇 antippen.</p>':''}</div><button class="btn sm alt" id="zurueck">↩ Zurück zum Raum</button>`);
  const feld=$('#pfeld'),knoepfe=$('#pknoepfe'),pult=box.querySelector('.pult');
  const zu=(dann)=>{
    if(!offen)return;offen=false;pultAb();stopClip();stoppZurueck();stopVoice();
    welt.classList.remove('raetsel','nachhoeren');setHTML(box,'');mode('task');zeichneOrte();zeichneLeiste();speichere();
    if(dann)dann();else{W.busy=false;fokus()}};
  /* Sätze nacheinander im Feld: Weiter-Knopf, mit Ton nach der Aufnahme bzw. Lesezeit von selbst (wie die Sprechblasen), dann fertig() */
  const sage=(lines,fertig)=>{
    const nr=++zeilenNr;let i=0;
    const zeig=()=>{
      if(!offen||nr!==zeilenNr||g!==gen)return;
      if(i>=(lines||[]).length){const b=$('#pnx');if(b)b.remove();return fertig()} // der letzte Satz bleibt stehen (die Frage), ohne Weiter-Knopf
      const[w,t]=split(lines[i]);
      setHTML(feld,bubble(w,t)+'<button class="btn sm gold" id="pnx" aria-label="Weiter">⏭ Weiter</button>');
      setHTML(knoepfe,'');
      const b=$('#pnx'),eins=()=>{if(nr===zeilenNr&&b.isConnected){i++;zeig()}};
      b.onclick=eins;b.focus();
      speak(t,()=>{if(P.auto)eins()},w)};
    zeig()};
  const knopf=(id2,text,cls='alt')=>`<button class="btn sm ${cls}" data-p="${esc(id2)}">${esc(text)}</button>`;
  const binde=f=>{knoepfe.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>f(b.dataset.p,b));const e=knoepfe.querySelector('[data-p]');if(e)e.focus()};
  const klang=(fassung,mel=p.melodie,knopf)=>{melodieKlang(mel,fassung,knopf);
    if(mel===p.melodie)mitlesen(pult.querySelector('.pblatt svg.noten'),klangQuellen(KATALOG.melodien[mel],fassung)[0]); // der Vergleich (anderes Stück) passt nicht zum Blatt
    if(P.mute)return;pult.classList.add('klingt');later(()=>pult.classList.remove('klingt'),2500)};
  const schritt=n=>{pult.dataset.schritt=n};
  const summen=()=>{schritt('summen');sage(p.summen.lines,()=>{
    setHTML(feld,'');setHTML(knoepfe,knopf('summen','🎶 Ich summe es','gold')+knopf('weiter','Weiter: vorspielen ➜'));
    binde((a,b)=>{if(a==='summen')return klang('summen',p.melodie,b);vorspielen()})})};
  const vorspielen=()=>{schritt('vorspielen');sage(p.vorspielen.lines,()=>{
    pult.classList.add('amklavier');
    setHTML(feld,`<p class="note pspielt"><span aria-hidden="true">🎹</span> Tschaikowski spielt am Klavier.</p>`);
    setHTML(knoepfe,knopf('frage','Weiter ➜','gold'));binde(()=>frage());klang('klavier',p.melodie,knoepfe)})};
  const frage=()=>{schritt('frage');p=WELT.pult(W.z,RAEUME,id,KATALOG);sage(p.frage.lines,()=>{
    setHTML(knoepfe,p.frage.optionen.map((o,n)=>`<button class="opt" data-p="${esc(o.id)}">${n+1}. ${esc(o.text)}</button>`).join(''));
    binde(antworte)})};
  const antworte=a=>{
    const r=WELT.benenne(W.z,RAEUME,id,KATALOG,a);speichere();
    switch(r.art){
      case 'nochmal':return sage(r.lines,()=>{klang('klavier');frage()});
      case 'falsch':return sage(r.lines,()=>{setHTML(knoepfe,knopf('frage','Weiter ➜','gold'));binde(()=>frage());klang('klavier',r.vergleich,knoepfe)});
      case 'spaeter':return sage(r.lines,()=>zu());
      case 'richtig':return sage(r.lines,()=>zu(()=>{if(r.wissen)notiereWissen(r.wissen);W.busy=false;pruefeEnde()}));
      default:return}};
  const taste=e=>{
    if(!offen||g!==gen||!box.isConnected)return pultAb();
    if(e.key==='Escape'&&!$('.ov2')){e.preventDefault();zu()}};
  document.addEventListener('keydown',taste);
  const wache=setInterval(()=>{if(g!==gen||!box.isConnected)pultAb()},250);
  pultAb=()=>{clearInterval(wache);document.removeEventListener('keydown',taste);pultAb=()=>{}};
  $('#zurueck').onclick=()=>zu();
  summen()}

