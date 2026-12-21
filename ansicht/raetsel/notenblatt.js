"use strict";
/* Notenblatt zusammensetzen (Notenblatt-Puzzle, Einbau am 21.12.2026 nach der Werkstatt werkstatt/puzzle/; vorher A17c mit Streifen).
   puzzleBlatt (das gesetzte Blatt je Melodie), PUZZLE_STUFEN, legen (das Fenster).
   Enthält auf oberster Ebene: PUZZLE_BLATT, puzzleBlatt, PUZZLE_STUFEN, legen.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* ---------- Notenblatt zusammensetzen ----------
   Die Fundstücke bleiben Gegenstände in der Tasche (WELT.gegenstand zeigt sie mit Risskante). Liegen alle Stücke eines Blatts in der Tasche, öffnet „Zusammensetzen“ das Fenster:
   das ganze Blatt liegt einen Augenblick da und zerfällt in gerissene Teile (je Blatt PUZZLE_STUFEN: teile und stufe), die frei auf dem Tisch liegen (ansicht/raetsel/puzzle-rein.js rechnet,
   puzzle-tisch.js zeichnet und bedient). Stufe 1: nur schieben; Stufe 2: die Teile liegen in Vierteldrehungen verdreht, ein Tipp dreht weiter. Zieht man ein Teil nahe an einen Nachbarn, rastet es ein.
   Die Noten stehen aus dem Katalog (die lange einfache Fassung, wie die Fundstücke), das Notenbild ist das des ganzen Spiels.
   Immer ein Weg weiter (Regel 15): Das Rätsel hängt am Fortschritt nicht als Prüfung, es gibt keine Fehlversuche, nichts läuft ab. Pip hilft mit den Stufen aus den Daten (WELT.hinweis, kein Zähler);
   der zweite Weg ist der Umriss: Ein blasser Rahmen des ganzen Blatts liegt auf dem Tisch, jedes Teil rastet an seinem Platz im Rahmen ein (Knopf „Umriss“, ohne Text, der ihn leichter nennt).
   Ist das Blatt ganz, wirkt WELT.zusammensetzen mit der richtigen Lage (WELT.loesung) wie früher; die Lage der Teile wird nicht gespeichert: neu öffnen legt neu aus.
   Prüfzugang für die Browser-Tests: window.__puzzle (nur solange das Fenster offen ist). */
const PUZZLE_BLATT={};   // gebaute Blätter je Melodie (das Setzen der Noten kostet etwas Zeit)
function puzzleBlatt(mel){
  if(!PUZZLE_BLATT[mel])PUZZLE_BLATT[mel]=Puzzle.blattBauen(KATALOG.melodien[mel],notenbild);
  return PUZZLE_BLATT[mel]}
/* Zahl der Teile und Stufe je Blatt (Entscheidung 18.12.2026: frühe Blätter nur schieben mit sechs Teilen, spätere mit Vierteldrehung und fünf Teilen; die Zuordnung der Blätter zu den Stufen ist ein Vorschlag:
   Blatt 1 bis 3 früh, ab Blatt 4 später). Es steht hier und nicht in KOMBI, damit die Daten in raeume/ unverändert bleiben. */
const PUZZLE_STUFEN={b1:{teile:6,stufe:1},b2:{teile:6,stufe:1},b3:{teile:6,stufe:1},b4:{teile:5,stufe:2},b5:{teile:5,stufe:2},b6:{teile:5,stufe:2},b7:{teile:5,stufe:2},b8:{teile:5,stufe:2}};
function legen(id,vonG){
  const k=KOMBI.find(x=>x.id===id&&Array.isArray(x.stuecke));if(!k||!KATALOG.melodien[k.melodie])return;
  const P=Puzzle,pz=PUZZLE_STUFEN[id]||{},stufe=pz.stufe===2?2:1,teileSoll=Number.isInteger(pz.teile)?pz.teile:stufe===2?5:6,G=gen;
  const seed=Math.floor(Math.random()*100000);
  let fertig=false,tisch=null,art='frei',statusZeit=0,gebaut=0;
  const blatt=puzzleBlatt(k.melodie);
  /* so viele Teile wie verlangt, aber keines ohne Noten: sonst weniger (nicht unter vier) */
  let n=teileSoll,teil;
  do{teil=P.zerreisse(blatt.B,blatt.H,n,seed,{punkte:blatt.punkte});if(!teil.ohneTinte||n<=4)break;n--}while(true);
  const f=fenster('legen','Zusammensetzen',()=>{stopVoice();clearTimeout(statusZeit);if(tisch)tisch.zerstoeren();if(window.__puzzle&&window.__puzzle.fenster===f)delete window.__puzzle;if(fertig)return;const b=$('#tasche');if(b)b.focus()});
  setHTML(f.ov,`<div class="mbox"><div class="kopf"><div class="q" id="legen-titel">🧩 Notenblatt zusammensetzen</div><button class="btn sm alt" id="lzu">✕ Schließen</button></div>
<p class="note">${stufe===2?'Zieh die Stücke zusammen. Ein Tipp dreht ein Stück weiter.':'Zieh die Stücke zusammen: Die Noten und Linien müssen über die Risse passen.'} Mit der Tastatur: Tab, Pfeiltasten, Eingabe.</p>
<div class="ltisch" id="ltisch"><svg id="lsvg" data-ohne-mass="Tisch: die gerissenen Teile sind frei geformte Flächen" role="group" aria-label="Tisch mit den Stücken des Notenblatts" xmlns="http://www.w3.org/2000/svg"></svg><div class="lstatus" id="lstatus" role="status" aria-live="polite" aria-atomic="true"></div></div>
<div class="lfuss"><button class="btn sm alt" id="lpip"><img src="img/fig/pip.webp" alt=""> Pip fragen</button><button class="btn sm alt" id="lumriss" aria-pressed="false" aria-label="Umriss des Blatts auf den Tisch legen">📄 Umriss</button><div class="lhilfe" id="lhilfe" role="status" aria-live="polite" aria-atomic="true"></div></div></div>`);
  const svg=f.ov.querySelector('#lsvg'),status=f.ov.querySelector('#lstatus'),umriss=f.ov.querySelector('#lumriss');
  const ansage=(text,wie)=>{
    status.textContent='';setTimeout(()=>{status.textContent=text},30);status.className='lstatus da'+(wie==='fertig'?' fertig':'');
    clearTimeout(statusZeit);statusZeit=setTimeout(()=>{if(wie!=='fertig')status.className='lstatus'},wie==='fertig'?60000:3200)};
  /* Der Tisch wird nach der Größe des Fensters aufgebaut (Telefon, Tablet, Rechner); art 'rahmen' legt den blassen Umriss in die Mitte */
  const baue=zerfallen=>{
    if(tisch)tisch.zerstoeren();
    const r=svg.getBoundingClientRect(),[WW,WH,sc]=P.weltFuer(teil,Math.max(200,r.width),Math.max(120,r.height),art);
    const sp=P.neuesSpiel(teil,{stufe,art,fang:.12*blatt.H,welt:[WW,WH],seed:seed+gebaut++});
    tisch=PuzzleTisch.erzeuge({svg,blatt,teil,sp,sc,ansage,ruhig,zerfallen,beiFertig:geschafft});
    window.__puzzle={fenster:f,tisch,P,art:()=>art,teil,blatt,stufe,teileSoll}};
  const geschafft=()=>{
    if(fertig)return;
    fertig=true;
    const r=WELT.zusammensetzen(W.z,KOMBI,id,WELT.loesung(KOMBI,id));speichere();
    f.ov.querySelectorAll('button').forEach(b=>{if(b.id!=='lzu')b.disabled=true});
    setHTML(f.ov.querySelector('#lhilfe'),'');
    later(()=>{f.zu();zeichneLeiste();W.busy=false;sprich(r.lines,()=>{const b=$('#tasche');if(b)b.focus()})},ruhig()?150:1800)};
  f.ov.querySelector('#lzu').onclick=()=>f.zu();
  /* zweiter Weg: der Umriss (Art b): neu aufgebaut, die Teile liegen wieder verstreut */
  umriss.onclick=()=>{
    if(fertig)return;
    art=art==='frei'?'rahmen':'frei';umriss.setAttribute('aria-pressed',String(art==='rahmen'));
    baue(false);
    ansage(art==='rahmen'?'Der Umriss des Blatts liegt in der Mitte. Jedes Stück rastet an seinem Platz ein.':'Der Umriss ist wieder weg. Die Stücke rasten aneinander ein.')};
  f.ov.querySelector('#lpip').onclick=()=>{
    if(fertig||G!==gen)return;
    const h=WELT.hinweis(W.z,RAEUME,KOMBI,Math.random,PIP_WARTE,KARTE);speichere();
    if(!h)return;const[w,t]=split(h.text);setHTML(f.ov.querySelector('#lhilfe'),bubble(w,t));speak(t,undefined,w)};
  baue(true);
  const erstes=svg.querySelector('.griff');if(erstes)erstes.focus({preventScroll:true})}
