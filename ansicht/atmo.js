"use strict";
/* Atmo-Töne für die Straßen und den Markt (Entscheidungen vom 19. und 20.12.2026: Stimmung entsteht im Ton und im Bild, nicht über Sätze).
   Eine leise Schleife trägt den gleichmäßigen Grund (Wind, Gemurmel); einzelne Ereignisse (ferne Glocke, Schlittenglöckchen) mischt das Spiel in unregelmäßigen
   Abständen dazu, nie zwei zugleich. Musik und Sprache haben Vorrang: Bei Musik, Hörbeispiel, Rätsel mit Ton, Notenspiel und Einzeltönen ist die Atmo aus, bei
   einer Sprachaufnahme auf ein Drittel, und kein Einzelgeräusch startet. Stumm, im Hintergrund und vor der ersten Bedienung (Autoplay-Sperre) bleibt es still.
   Die Atmo trägt keine Information und zeigt nichts an; sie hängt sich nirgends in die Abläufe ein, sondern liest alle 50 ms nur den Zustand (W.z.raum, P.mute, mu, vo,
   Fenster, __takt) und stellt ihre eigenen Audio-Elemente nach. Musik und Sprache laufen unverändert.
   Enthält auf oberster Ebene: Einstellungen ATMO_* (Lautstärken, Zeiten, Tabelle ATMO_RAEUME), reine Teile atmoFuer, atmoAbstandS, atmoWahl, atmoVorrangFaktor,
   atmoLaut, atmoG, atmoWert, atmoZiel, dann die Steuerung ATMO, atmoZustand und die Schleife atmoTick.
   Beim Laden: Auf oberster Ebene: if(typeof document!=='undefined'){…} hängt Hörer für pointerdown, keydown, visibilitychange an und startet einen Zeitgeber (50 ms);
   er tut nichts, bis das Kind das Spiel bedient hat. Funktionen rufen einander über Dateigrenzen (P, W, mu, vo, muLaeuft, TOENE_AN, $); sie laufen erst, wenn alle Teile
   geladen sind (Reihenfolge: skripte.json). */

/* ---------- Einstellungen (zum Ändern: nur hier; danach npm run paket und npm run doku) ---------- */
/* Gesamtfaktor auf alle Lautstärken der Atmo: 1 wie abgenommen (20.12.2026), 0,5 halb so laut, 0 stumm. */
const ATMO_PEGEL=1;
/* Die Aufnahmen sind von Haus aus sehr leise (mittlerer Pegel rund −43 dB); die Anteile unten sind Anteile der Lautstärke eines Audio-Elements (0 bis 1), wie die Regler
   der Mischseite beim Hörversuch. */
const ATMO_DATEI={wind:'audio/atmo/wind.mp3',gemurmel:'audio/atmo/gemurmel.mp3',glocke:'audio/atmo/glocke.mp3',schlitten:'audio/atmo/schlitten.mp3',kutsche:'audio/atmo/kutsche.mp3'}; // kutsche: noch unbenutzt
/* Je Raum: grund (Schleifen mit Anteil), einzel (Ereignisse mit Anteil), abstand (mittlerer Abstand der Ereignisse in Sekunden; der echte liegt zwischen der Hälfte
   und dem Anderthalbfachen). Räume, die hier fehlen (innen, Hafen), haben keine Atmo. */
const ATMO_STRASSE={grund:{wind:.45},einzel:{glocke:.25},abstand:70};
const ATMO_MARKT={grund:{wind:.25,gemurmel:.35},einzel:{schlitten:.30},abstand:35};
const ATMO_RAEUME={markt:ATMO_MARKT,theater_aussen:ATMO_STRASSE,plakatwand:ATMO_STRASSE,buchladen_aussen:ATMO_STRASSE,suesswaren_aussen:ATMO_STRASSE,buehnenbau_aussen:ATMO_STRASSE,kaffeehaus_aussen:ATMO_STRASSE,instrumentenbauer_aussen:ATMO_STRASSE};
/* Überblendzeiten in Sekunden */
const ATMO_EIN_S=1.5,ATMO_AUS_S=1.5;     // Raum betreten, Raum verlassen (gleiche Schleife im nächsten Raum: nur die Lautstärke gleitet)
const ATMO_VORRANG_AB_S=.4,ATMO_VORRANG_AUF_S=1.5; // Musik oder Sprache beginnt (schnell leise), sie endet (sanft zurück)
const ATMO_NACHLAUF_S=1.2;               // so lange nach dem Ende von Musik oder Sprache bleibt der Vorrang (Pausen zwischen zwei Zeilen lassen die Atmo nicht pumpen)
const ATMO_SPRACHE_FAKTOR=1/3;           // Sprache: Atmo auf ein Drittel
const ATMO_ERSTES_FRUEHESTENS_S=8;       // das erste Einzelgeräusch frühestens so lange nach dem Betreten
const ATMO_NACH_VORRANG_S=3;             // nach dem Vorrang kommt ein Einzelgeräusch frühestens nach so langer Pause
/* Fenster mit Ton (Rätsel): solange eines offen ist, ist die Atmo aus (Notenspiel, Selbst spielen, Dirigentenpult, Hören und Zuordnen, Klangstäbe ordnen) */
const ATMO_TON_FENSTER='.ov2.notenspiel,.ov2.spielwahl,.ov2.dirigieren,.ov2.zuordnen,.ov2.reihe';

/* ---------- Reine Teile (in Node testbar) ---------- */
/* Die Atmo eines Raums oder null. */
function atmoFuer(raum){return Object.prototype.hasOwnProperty.call(ATMO_RAEUME,raum)?ATMO_RAEUME[raum]:null}
/* Abstand bis zum nächsten Einzelgeräusch in Sekunden: zwischen der Hälfte und dem Anderthalbfachen des Mittels (zufall in [0,1]) */
function atmoAbstandS(mittel,zufall){return mittel*(.5+Math.max(0,Math.min(1,zufall)))}
/* Welches Einzelgeräusch (Name) kommt dran; ausser: Namen, die fehlen (404) und nicht mehr versucht werden. */
function atmoWahl(einzel,zufall,ausser){
  const n=Object.keys(einzel||{}).filter(x=>!(ausser&&ausser[x]));
  return n.length?n[Math.min(n.length-1,Math.floor(Math.max(0,zufall)*n.length))]:null}
/* Faktor auf die Atmo: Musik (auch Hörbeispiel, Rätsel mit Ton, Notenspiel) aus, Sprache ein Drittel, sonst 1 */
function atmoVorrangFaktor(z){return z&&z.musik?0:z&&z.sprache?ATMO_SPRACHE_FAKTOR:1}
/* Lautstärke eines Audio-Elements aus Anteil, Vorrangfaktor und Stummschaltung; immer in [0,1] */
function atmoLaut(anteil,vorrang,stumm){return stumm?0:Math.max(0,Math.min(1,anteil*ATMO_PEGEL*vorrang))}
/* Ein Verlauf: g={von,ziel,t0,dauer}, Zeit in Millisekunden. atmoG(start) beginnt ruhend bei start. */
function atmoG(start=0){return{von:start,ziel:start,t0:0,dauer:0}}
function atmoWert(g,jetzt){return g.dauer<=0||jetzt>=g.t0+g.dauer?g.ziel:g.von+(g.ziel-g.von)*Math.max(0,jetzt-g.t0)/g.dauer}
/* neues Ziel (Anteil), ab dem jetzigen Wert linear in auf Sekunden (wenn es steigt) oder ab Sekunden (wenn es fällt); gleiches Ziel ändert nichts */
function atmoZiel(g,ziel,jetzt,auf,ab){
  if(g.ziel===ziel)return;
  const w=atmoWert(g,jetzt);g.von=w;g.t0=jetzt;g.ziel=ziel;g.dauer=(ziel>w?auf:ab)*1000}

/* ---------- Steuerung (nur im Browser) ---------- */
/* Zustand: raum (Raum der Szene oder null), bedient (Kind hat das Spiel bedient), kanal (name → {el,g,einzel,defekt,wartet}), vorrang (Verlauf des Faktors),
   vorrangBis (Zeit, bis zu der der Vorrang nach Musik oder Sprache noch gilt), einzel (laufendes Einzelgeräusch oder null), naechster (Zeit des nächsten),
   plan (Schlüssel der Einzelgeräusche des Raums, damit ein Wechsel zwischen gleichen Straßen den Takt nicht neu setzt), fehlt (Dateien, die sich nicht laden ließen). */
const ATMO={raum:null,bedient:false,versteckt:false,kanal:{},vorrang:atmoG(1),vorrangBis:0,vorrangZiel:1,einzel:null,naechster:0,plan:'',fehlt:{},ticker:0};
function atmoLesen(){ // was gerade Vorrang hat: {musik, sprache}
  const z={musik:false,sprache:false};
  try{
    if(typeof muLaeuft==='function'&&muLaeuft())z.musik=true;
    if(typeof window!=='undefined'&&window.__takt)z.musik=true; // das Notenspiel lebt, solange sein Fenster offen ist
    if(typeof TOENE_AN!=='undefined'&&TOENE_AN.size>0)z.musik=true; // Einzeltöne beim Selberspielen
    if(document.querySelector(ATMO_TON_FENSTER))z.musik=true;
    if(typeof vo!=='undefined'&&vo.src&&!vo.paused&&!vo.ended)z.sprache=true}catch(e){}
  return z}
function atmoSollRaum(){return typeof W!=='undefined'&&W&&W.z&&document.querySelector('#sc')?W.z.raum:null}
const atmoZufall=()=>Math.random();
function atmoKanal(name,einzel){
  const el=new Audio(ATMO_DATEI[name]),k={name,el,g:atmoG(0),einzel:!!einzel,defekt:false,wartet:false};
  el.loop=!einzel;el.preload='auto';el.volume=0;
  el.addEventListener('error',()=>{k.defekt=true;ATMO.fehlt[name]=true;if(ATMO.einzel===k)ATMO.einzel=null});
  return k}
function atmoSpiele(k){ // play() mit allen Ausgängen: Sperre durch die Autoplay-Regel (später wieder), anderer Fehler (still bleiben), Abbruch durch pause() (kein Fehler)
  if(k.wartet||k.defekt)return;
  k.wartet=true;let p=null;
  try{p=k.el.play()}catch(e){k.wartet=false;k.defekt=true;return}
  if(p&&typeof p.then==='function')p.then(()=>{k.wartet=false},e=>{
    k.wartet=false;
    if(e&&e.name==='NotAllowedError')ATMO.bedient=false; // noch keine Bedienung gilt: bis zum nächsten Tipp still
    else if(!e||e.name!=='AbortError')k.defekt=true})
  else k.wartet=false}
function atmoAus(k){if(!k.el.paused)try{k.el.pause()}catch(e){}}
/* Raum gewechselt: Ziele der Schleifen setzen (gleiche Schleife läuft weiter, nur ihr Anteil gleitet), den Takt der Einzelgeräusche planen */
function atmoRaumWechsel(raum,jetzt){
  ATMO.raum=raum;
  const t=raum?atmoFuer(raum):null,grund=t?t.grund:{},einzel=t?t.einzel:{};
  for(const[n,k]of Object.entries(ATMO.kanal))atmoZiel(k.g,k.einzel?(einzel[n]||0):(grund[n]||0),jetzt,ATMO_EIN_S,ATMO_AUS_S);
  const plan=t?Object.keys(einzel).join(',')+'@'+t.abstand:'';
  if(plan!==ATMO.plan){ATMO.plan=plan;if(t)ATMO.naechster=jetzt+Math.max(ATMO_ERSTES_FRUEHESTENS_S,atmoAbstandS(t.abstand,atmoZufall()))*1000}}
function atmoTick(){
  if(!ATMO.bedient)return;
  const jetzt=performance.now(),stumm=typeof P!=='undefined'&&!!P.mute,still=stumm||ATMO.versteckt;
  const raum=atmoSollRaum();
  if(raum!==ATMO.raum)atmoRaumWechsel(raum,jetzt);
  // die Schleifen des Raums anlegen, sobald es klingen darf (stumm oder im Hintergrund wird nichts geladen)
  const t=raum?atmoFuer(raum):null;
  if(t&&!still){const g=t.grund;for(const n of Object.keys(g))if(!ATMO.kanal[n]&&!ATMO.fehlt[n]){const k=atmoKanal(n,false);ATMO.kanal[n]=k;atmoZiel(k.g,g[n],jetzt,ATMO_EIN_S,ATMO_AUS_S)}}
  // Vorrang: Musik, Sprache; nach ihrem Ende noch ATMO_NACHLAUF_S
  const z=atmoLesen();
  if(z.musik||z.sprache){ATMO.vorrangBis=jetzt+ATMO_NACHLAUF_S*1000;ATMO.vorrangZiel=atmoVorrangFaktor(z)}
  else if(jetzt>=ATMO.vorrangBis)ATMO.vorrangZiel=1;
  atmoZiel(ATMO.vorrang,ATMO.vorrangZiel,jetzt,ATMO_VORRANG_AUF_S,ATMO_VORRANG_AB_S);
  const vf=atmoWert(ATMO.vorrang,jetzt);
  // Schleifen und das laufende Einzelgeräusch nachstellen
  for(const[n,k]of Object.entries(ATMO.kanal)){
    const w=atmoWert(k.g,jetzt),v=atmoLaut(w,vf,still);
    if(k.einzel){ // läuft ein Ereignis, bleibt es, bis es endet; Vorrang, Stumm oder ein Raum ohne es beenden es
      if(k.defekt||k.el.ended||v<.0005||(k.g.ziel===0&&w===0)){atmoAus(k);delete ATMO.kanal[n];if(ATMO.einzel===k)ATMO.einzel=null;continue}
      k.el.volume=v;continue}
    if(k.defekt){atmoAus(k);continue} // Datei fehlt: still bleiben
    k.el.volume=v;if(v<.0005){atmoAus(k);continue}
    if(k.el.paused)atmoSpiele(k)}
  // Einzelgeräusch: nie zwei zugleich, nicht bei Vorrang, nicht stumm, nicht im Hintergrund
  if(t&&jetzt>=ATMO.naechster){
    if(still||ATMO.vorrangZiel!==1||vf<.999)ATMO.naechster=jetzt+(still?500:ATMO_NACH_VORRANG_S*1000);
    else if(ATMO.einzel)ATMO.naechster=jetzt+2000; // fällig, aber eines läuft noch: nie zwei zugleich
    else{
      const n=atmoWahl(t.einzel,atmoZufall(),ATMO.fehlt);
      ATMO.naechster=jetzt+atmoAbstandS(t.abstand,atmoZufall())*1000;
      if(n){const k=atmoKanal(n,true);k.g=atmoG(t.einzel[n]);k.el.volume=atmoLaut(k.g.ziel,vf,false);ATMO.kanal[n]=k;ATMO.einzel=k;atmoSpiele(k)}}}}
/* Zum Prüfen: Zustand der Atmo (Raum, Vorrang, je Kanal Lautstärke und ob er klingt) */
function atmoZustand(){
  const jetzt=performance.now(),k={};
  for(const[n,c]of Object.entries(ATMO.kanal))k[n]={lautstaerke:c.el.volume,spielt:!c.defekt&&!c.el.paused&&!c.el.ended,anteil:atmoWert(c.g,jetzt),ziel:c.g.ziel,defekt:c.defekt,einzel:c.einzel};
  return{raum:ATMO.raum,bedient:ATMO.bedient,versteckt:ATMO.versteckt,vorrang:atmoWert(ATMO.vorrang,jetzt),vorrangZiel:ATMO.vorrang.ziel,einzel:ATMO.einzel?ATMO.einzel.name:null,
    naechsteInS:Math.round((ATMO.naechster-jetzt)/100)/10,fehlt:Object.keys(ATMO.fehlt),kanal:k}}
/* Zum Prüfen: das nächste Einzelgeräusch jetzt fällig machen */
function atmoFaellig(){ATMO.naechster=performance.now()}

if(typeof document!=='undefined'){ // nur im Browser
  const bedient=()=>{ATMO.bedient=true;atmoTick()};
  // erst nach einer Bedienung durch das Kind (Autoplay-Sperre); nach einer Ablehnung wartet sie auf die nächste
  for(const e of['pointerdown','keydown','touchend'])document.addEventListener(e,()=>{if(!ATMO.bedient)bedient()},{capture:true,passive:true});
  document.addEventListener('visibilitychange',()=>{ATMO.versteckt=document.hidden;atmoTick()});
  ATMO.versteckt=!!document.hidden;
  ATMO.ticker=setInterval(()=>{try{atmoTick()}catch(e){}},50); // die Atmo darf nie das Spiel stören
  // Musik und Sprache melden ihren Beginn sofort; so sinkt die Atmo ohne die 50 ms Wartezeit
  for(const n of['playing','pause','ended','emptied'])for(const el of[typeof mu!=='undefined'?mu:null,typeof vo!=='undefined'?vo:null])if(el)el.addEventListener(n,()=>{try{atmoTick()}catch(e){}})}
