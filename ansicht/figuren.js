"use strict";
/* Laufen, Pip, Blickrichtung. Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   raumMass, heldTransform, animiere, pipStellen, woText, BLICK, pipSetzen, figurenBlick, pipTippStellen, gehe.
   Seit Auftrag A (Laufen): Bildfolgen beim Gehen (LAUF_STREIFEN, laufAnsicht, laufBildNr, standAnsicht, standBild) und der Gang in die Tiefe im Zuschauerraum (Pip folgt dem Kind schräg hinter ihm).
   Enthält auf oberster Ebene: raumMass, heldTransform, GRUND_TEMPO, TIEFE_STRECKUNG, LAUF_STREIFEN, STAND_BILD, laufStreifen, standBild, laufAnsicht, standAnsicht, laufBildNr, LAUF, laufFigur, laufLaden, laufBereit, laufVorladen, laufStehen, zuschauenPlatz, kannLaufen, rueckenRaum, hatRuecken, laufZeigen, laufSchritt, laufStopp, pipLaufLage, PIP_ABSTAND, pipFolgen, pipLageAn, pipAbstand, pipAnfang, laufPip, pipStandAn, pipFremd, pipTiefeStellen, animiere, pipStellen, woText, BLICK, blickVon, pipSetzen, figurenBlick, pipTippStellen, gehe.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* Ort und Größe des Kindes: das Sprite ist HELD_BASIS hoch gezeichnet und wird nach der Tiefe (skala) vergrößert */
/* Maßstab des aktuellen Raums (für Kind, Pip, Erwachsene und das Lauftempo) */
/* Maßstab des Raums; mit y (Fußpunkt) in einem Raum mit Tiefenweg der Maßstab auf dieser Höhe (massBei), sonst der des Raums */
const raumMass=y=>massstab(W&&RAEUME[W.z.raum]?(typeof y==='number'?massBei(RAEUME[W.z.raum],y):RAEUME[W.z.raum].massstab):1);
const heldTransform=(x,y)=>`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${(skala(y,raumMass(y))/PROPORTION.HELD_BASIS).toFixed(4)})`;

/* ---------- Laufen mit Bildfolge (Auftrag A) ----------
   Streifen: je Figur und Ansicht eine Datei mit den Einzelbildern nebeneinander (bilder Stück, je b Pixel breit, h Pixel hoch, die Figur füllt die Höhe wie das Standbild:
   Kind 20 Einheiten hoch, Pip 10). schritt: Bodenstrecke eines ganzen Durchlaufs (zwei Schritte) in Grundmaß-Einheiten (Höhe des Kindes = HELD_BASIS = 20), gemessen an den
   Beinen der Bilder (Kind quer: Spreizung der Füße im größten Schritt 0,39 Körperhöhen, davon rund 0,1 Fußlänge, also zwei Schritte je Durchlauf rund 0,6 Höhen = 12 Einheiten;
   Pip trippelt in so kleinen Schritten, dass genaues Abrollen 8 Durchläufe je Sekunde hieße: er bekommt 8 Einheiten, ein Kompromiss, bei dem die kleinen Füße etwas gleiten): Das Bild wechselt nach der gelaufenen Strecke, nicht nach der Zeit, die Füße rutschen also nicht.
   Nachliefern (eine weitere Figur): vier Streifen img/anim/spieler/<figur>-lauf-<vorn|hinten|links|rechts>.webp ins Spiel legen und hier unter ihrem Namen eintragen
   (Datei, bilder, b = Breite eines Bildes, h = Höhe, schritt); sonst nichts. Fehlt ein Eintrag, gleitet die Figur mit dem Standbild. */
const GRUND_TEMPO=22;        // Grundmaß-Einheiten je Sekunde am Boden (vorher 40 Einheiten der Szene je Sekunde mal Maßstab, also vorn rund 27): beim Kind 22/12 = 1,8 Durchläufe je Sekunde
const TIEFE_STRECKUNG=.5;    // in die Tiefe sieht dieselbe Bodenstrecke nur halb so lang aus wie quer
const LAUF_STREIFEN={
  junge:{
    vorn:{datei:'img/anim/spieler/junge-lauf-vorn.webp',bilder:8,b:284,h:640,schritt:12},
    hinten:{datei:'img/anim/spieler/junge-lauf-hinten.webp',bilder:8,b:268,h:640,schritt:12},
    links:{datei:'img/anim/spieler/junge-lauf-links.webp',bilder:8,b:272,h:640,schritt:12},
    rechts:{datei:'img/anim/spieler/junge-lauf-rechts.webp',bilder:8,b:272,h:640,schritt:12}},
  maedchen:{
    vorn:{datei:'img/anim/spieler/maedchen-lauf-vorn.webp',bilder:8,b:240,h:640,schritt:12},
    hinten:{datei:'img/anim/spieler/maedchen-lauf-hinten.webp',bilder:8,b:244,h:640,schritt:12},
    links:{datei:'img/anim/spieler/maedchen-lauf-links.webp',bilder:8,b:296,h:640,schritt:12},
    rechts:{datei:'img/anim/spieler/maedchen-lauf-rechts.webp',bilder:8,b:296,h:640,schritt:12}},
  pip:{
    vorn:{datei:'img/anim/fig/pip-lauf-vorn.webp',bilder:8,b:424,h:640,schritt:8},
    hinten:{datei:'img/anim/fig/pip-lauf-hinten.webp',bilder:8,b:424,h:640,schritt:8},
    links:{datei:'img/anim/fig/pip-lauf-links.webp',bilder:8,b:360,h:640,schritt:8},
    rechts:{datei:'img/anim/fig/pip-lauf-rechts.webp',bilder:8,b:360,h:640,schritt:8}}};
/* Standbilder je Figur: vorn (Frontansicht, auch das Bild der Seitenansicht wie bisher) und hinten (Rückenansicht); b = gezeichnete Breite bei Höhe 20 (Kind) bzw. 10 (Pip) */
const STAND_BILD={
  junge:{vorn:{bild:'img/spieler/junge.webp',b:12},hinten:{bild:'img/spieler/junge-rueck.webp',b:12}},
  maedchen:{vorn:{bild:'img/spieler/maedchen.webp',b:12},hinten:{bild:'img/spieler/maedchen-rueck.webp',b:12}},
  pip:{vorn:{bild:'img/fig/pip.webp',b:6.1},hinten:{bild:'img/fig/pip-rueck.webp',b:6.63}}};
const eigen=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
/* Der Streifen einer Figur für eine Ansicht (vorn, hinten, links, rechts) oder null (Rückfall: gleiten mit dem Standbild) */
const laufStreifen=(figur,ansicht)=>typeof figur==='string'&&eigen(LAUF_STREIFEN,figur)&&eigen(LAUF_STREIFEN[figur],ansicht)?LAUF_STREIFEN[figur][ansicht]:null;
/* Das Standbild einer Figur: hinten = Rückenansicht, alles andere die Frontansicht; null, wenn es die Figur nicht gibt */
const standBild=(figur,ansicht)=>typeof figur==='string'&&eigen(STAND_BILD,figur)?STAND_BILD[figur][ansicht==='hinten'?'hinten':'vorn']:null;
/* Welche Ansicht zeigt eine Figur, die sich um (dx,dy) bewegt (Bild: x nach rechts, y nach unten)? In Räumen mit Tiefenweg (tiefe) hinten = nach oben im Bild (von der Kamera weg),
   vorn = nach unten (auf die Kamera zu), sobald die Bewegung steiler ist als etwa 31 Grad; sonst links oder rechts nach dem Vorzeichen von dx. Ohne Bewegung: vorher. */
function laufAnsicht(dx,dy,tiefe,vorher=null){
  if(!(Math.hypot(dx,dy)>1e-9))return vorher;
  if(tiefe&&Math.abs(dy)>Math.abs(dx)*.6)return dy<0?'hinten':'vorn';
  if(Math.abs(dx)<1e-9)return vorher==='links'||vorher==='rechts'?vorher:'rechts';
  return dx<0?'links':'rechts'}
/* Welches Standbild nach dem Lauf: im Tiefenraum nach einem Weg hinauf die Rückenansicht, nach einem Weg herunter die Frontansicht; sonst vorn (= das Bild wie bisher) */
const standAnsicht=(tiefe,richtung)=>tiefe&&richtung==='hinauf'?'hinten':'vorn';
/* Nummer des Einzelbilds nach der gelaufenen Bodenstrecke (Grundmaß-Einheiten): ein Durchlauf je schritt, bilder Bilder */
function laufBildNr(strecke,schritt,bilder){
  const u=strecke/schritt,a=u-Math.floor(u);
  return Math.min(bilder-1,Math.floor(a*bilder))}

/* Laufzustand der Figur im Bild. el: das #held, für das er gilt (ein neuer Raum beginnt neu); x,y: letzter Fußpunkt; ansicht: letzte Laufansicht; dist: Bodenstrecke seit dem Start;
   richtung: hinauf oder herunter (nur im Tiefenraum, wirkt auf das Standbild); dir: Gehrichtung auf der Achse (waagrecht x, im Tiefenraum y; -1, 0, 1);
   pipS: Lage von Pip auf dieser Achse in der Welt (undefined: noch nicht gesetzt); pipZ: 'folgt' (läuft hinterher) oder 'wartet' (steht, bis das Kind vorbei ist) */
const LAUF={yBoden:undefined,el:null,x:0,y:0,t:0,ansicht:null,dist:0,richtung:'hinauf',dir:0,pipS:undefined,pipZ:'folgt',stopp:0,nach:0,zeigt:false,pipPx:-14,pip:null,geladen:{}};
/* Pips Platz beim Folgen (rein, in Node testbar; Entscheidung vom 18.12.2026: „Kehrt das Kind um, bleibt Pip zunächst stehen, wartet, bis das Kind an ihm vorbeigegangen ist, dreht sich dann um und folgt ihm“).
   k: Lage des Kindes auf der Achse (waagrecht x, im Tiefenraum y), dir: seine Gehrichtung (-1, 0, 1), p: Lage von Pip, abstand: der Folgeabstand (Mitte zu Mitte).
   Pip folgt, sobald das Kind in seiner Gehrichtung mindestens den Folgeabstand vor ihm ist (er steht dann genau einen Abstand hinter dem Kind); sonst bleibt er, wo er ist (zustand 'wartet'):
   nach der Umkehr, solange das Kind auf ihn zukommt und beim Passieren, und auch wenn das Kind vor dem Passieren stehen bleibt (dir 0). */
const PIP_ABSTAND=10.95; // waagrecht: Mitte von Pip zur Mitte des Kindes im Grundmaß (20 hoch), wie pipX (±7,9 bzw. -14 neben der Mitte der 6,1 breiten Figur)
function pipFolgen(k,dir,p,abstand){
  if(!dir)return{p,zustand:'wartet'};
  if((k-p)*dir>=abstand-1e-9)return{p:k-dir*abstand,zustand:'folgt'};
  return{p,zustand:'wartet'}}
/* Pip im Tiefenraum, wenn er auf der Höhe s steht (statt über v zum Kind): wie pipLageTiefe, seitlich versetzt, im Bild gehalten, so groß wie es seiner Höhe entspricht */
function pipLageAn(r,kx,ky,s){
  const l=pipLageTiefe(r,kx,ky,0),py=Math.max(r.tiefe.yOben-2,Math.min(PIP_VERSATZ.unten,s));
  return{x:l.x,y:py,hoehe:PROPORTION.PIP*kindHoeheBei(r,py),kind:l.kind}}
/* Folgeabstand auf der Achse: waagrecht in Einheiten der Szene (mit dem Maßstab am Fußpunkt), im Tiefenraum in Höhe (PIP_VERSATZ.tief mal Höhe des Kindes) */
const pipAbstand=(r,y)=>r.tiefe?PIP_VERSATZ.tief*kindHoeheBei(r,y):PIP_ABSTAND*skala(y,massBei(r,y))/PROPORTION.HELD_BASIS;
/* Wo Pip anfangs steht (neuer Raum, nach dem Gespräch an einer Figur): waagrecht wie bisher neben dem Kind (pipLinks), im Tiefenraum unterhalb */
function pipAnfang(r,x,y,gespiegelt){
  if(r.tiefe)return y+pipAbstand(r,y);
  const f=skala(y,massBei(r,y))/PROPORTION.HELD_BASIS;
  return x+(gespiegelt?-1:1)*(pipX(pipLinks(x,y,massBei(r,y)),!!gespiegelt)+3.05)*f}
const laufFigur=()=>W&&gueltigerSpieler(W.z.spieler)||null;
function laufLaden(datei){
  if(typeof Image==='undefined'||LAUF.geladen[datei])return;
  const i=new Image();i.src=datei;LAUF.geladen[datei]=i;
  if(i.decode)i.decode().catch(()=>{})}
const laufBereit=datei=>{const i=LAUF.geladen[datei];return !!i&&i.complete&&i.naturalWidth>0};
/* Alle Streifen von Kind und Pip und die Rückenansichten werden beim Betreten des Raums geladen, bevor sie gebraucht werden (kein Aufblitzen) */
function laufVorladen(){
  const f=laufFigur();
  for(const fig of[f,'pip'])if(fig&&eigen(LAUF_STREIFEN,fig))for(const a of Object.keys(LAUF_STREIFEN[fig]))laufLaden(LAUF_STREIFEN[fig][a].datei);
  if(hatRuecken())for(const fig of[f,'pip'])for(const a of['vorn','hinten']){const b=standBild(fig,a);if(b)laufLaden(b.bild)}}
const hatTiefe=()=>!!(W&&RAEUME[W.z.raum]&&RAEUME[W.z.raum].tiefe);
/* Zuschauen (Loge, Akt 4): zuschauen:{platz:[x,y]} im Raum. Kind und Pip laufen dort nicht, sie stehen am Platz und sind nur von hinten zu sehen (Rückenansicht wie im Gang des Zuschauerraums).
   Rein: der Platz des Kindes oder null; ob in diesem Raum gelaufen wird; ob er die Rückenansichten braucht (Tiefenraum oder Zuschauen). nah:true hat gar keine Figuren. */
const zuschauenPlatz=r=>r&&r.zuschauen&&Array.isArray(r.zuschauen.platz)&&r.zuschauen.platz.length===2?r.zuschauen.platz:null;
const kannLaufen=r=>!(r&&(r.nah===true||zuschauenPlatz(r)));
const rueckenRaum=r=>!!(r&&(r.tiefe||zuschauenPlatz(r)));
const hatRuecken=()=>!!(W&&rueckenRaum(RAEUME[W.z.raum]));
const kindFlip=()=>{const k=$('#heldk');return k&&k.getAttribute('transform')==='scale(-1 1)'?-1:1};
const setzeA=(e,o)=>{for(const k in o)if(e.getAttribute(k)!==String(o[k]))e.setAttribute(k,o[k])};
/* Standbilder zeigen, Streifen verbergen. Im Tiefenraum nach richtung (Rücken oder Front), sonst bleiben die Bilder, wie sie gezeichnet wurden. */
function laufStehen(ansicht){
  const tiefe=hatRuecken(),an=ansicht||standAnsicht(tiefe,LAUF.richtung),kind=$('#heldk image:not(#heldpip)'),pip=$('#heldpip');
  const kg=$('#heldlaufg'),pg=$('#piplaufg');
  if(kg)kg.setAttribute('display','none');if(pg)pg.setAttribute('display','none');
  if(kind){kind.removeAttribute('display');const b=tiefe?standBild(laufFigur(),an):null;if(b)kind.setAttribute('href',b.bild)}
  if(pip){pip.removeAttribute('display');const b=tiefe?standBild('pip',pipStandAn(an)):null;if(b){pip.setAttribute('href',b.bild);pip.setAttribute('width',b.b)}}
  LAUF.zeigt=false}
/* Ansicht, in der Pip steht: wartet er auf das Kind, schaut er ihm entgegen (im Tiefenraum nach vorn, wenn das Kind weiter unten im Bild ist), sonst wie das Kind */
const pipStandAn=an=>hatTiefe()&&LAUF.pipZ==='wartet'&&LAUF.pipS!==undefined?(LAUF.y>LAUF.pipS?'vorn':'hinten'):an;
/* Ein Einzelbild der Folge zeigen (Kind und Pip). Hat eine Figur für die Ansicht keinen Streifen oder ist er noch nicht geladen, bleibt sie beim Standbild (gleitet). */
function laufZeigen(ansicht,strecke){
  const tiefe=hatRuecken(),kind=$('#heldk image:not(#heldpip)'),pip=$('#heldpip');
  const rueck=an=>an==='hinten'?'hinten':'vorn';
  const einer=(fig,stand,gr,wrap,svg,hoehe)=>{
    const sk=laufStreifen(fig,ansicht);
    if(sk&&laufBereit(sk.datei)&&wrap&&svg){
      const w=sk.b*hoehe/sk.h,nr=laufBildNr(strecke,sk.schritt,sk.bilder),bild=svg.firstChild;
      setzeA(svg,{x:(-w/2).toFixed(3),y:-hoehe,width:w.toFixed(3),height:hoehe,viewBox:`${nr*sk.b} 0 ${sk.b} ${sk.h}`});
      setzeA(bild,{href:sk.datei,width:sk.bilder*sk.b,height:sk.h});
      wrap.setAttribute('display','inline');stand.setAttribute('display','none');return sk}
    wrap&&wrap.setAttribute('display','none');stand.removeAttribute('display');
    const b=tiefe?standBild(fig,rueck(ansicht)):null;if(b){stand.setAttribute('href',b.bild);if(fig==='pip')stand.setAttribute('width',b.b)}
    return null};
  const kw=$('#heldlaufg'),pw=$('#piplaufg');
  if(kind)einer(laufFigur(),kind,20,kw,$('#heldlauf'),20);
  const pipDa=pip&&pip.getAttribute('visibility')!=='hidden';
  if(pip&&pipDa){
    if(LAUF.pipZ==='wartet'){ // Pip steht und wartet: Standbild, keine Bildfolge
      pw&&pw.setAttribute('display','none');pip.removeAttribute('display');
      const b=tiefe?standBild('pip',pipStandAn(ansicht)):null;if(b){pip.setAttribute('href',b.bild);pip.setAttribute('width',b.b)}}
    else einer('pip',pip,10,pw,$('#piplauf'),10)}
  LAUF.zeigt=true;pipLaufLage()}
/* Lage der Pip-Folge (sie liegt neben #heldk in #held, nicht in der gespiegelten Gruppe des Kindes): dort, wo Pip steht (im Tiefenraum nach pipTiefeStellen,
   sonst neben dem Kind wie sein Standbild, dessen x in #heldk beim Gehen nach links gespiegelt ist) */
function pipLaufLage(){
  const pw=$('#piplaufg');if(!pw||pw.getAttribute('display')==='none')return;
  const g=kindFlip();
  if(LAUF.pip)pw.setAttribute('transform',`translate(${LAUF.pip.wx.toFixed(3)} ${LAUF.pip.ly.toFixed(3)}) scale(${LAUF.pip.s.toFixed(4)})`);
  else pw.setAttribute('transform',`translate(${(g*(LAUF.pipPx+3.05)).toFixed(3)} 0)`)}
/* Pip im Tiefenraum: eigener Fußpunkt und Maßstab (aus pipLageTiefe), in der Gruppe des Kindes umgerechnet (sie ist mit dem Maßstab des Kindes skaliert und beim Gehen nach links gespiegelt) */
function pipTiefeStellen(r,x,y){
  const p=$('#heldpip'),sch=$('#heldk .schatten');if(!p)return;
  if(LAUF.pipS===undefined)LAUF.pipS=pipAnfang(r,x,y,false);
  const g=kindFlip(),l=pipLageAn(r,x,y,LAUF.pipS),fk=l.kind/PROPORTION.HELD_BASIS,s=l.hoehe/10/fk,lx=g*(l.x-x)/fk,ly=(l.y-y)/fk;
  LAUF.pip={lx,ly,s,wx:(l.x-x)/fk}; // lx in der Gruppe des Kindes (gespiegelt), wx in der Welt
  const t=`translate(${lx.toFixed(3)} ${ly.toFixed(3)}) scale(${s.toFixed(4)})`,b=+p.getAttribute('width')||6.1;
  p.setAttribute('x',(-b/2).toFixed(3));p.setAttribute('transform',t);
  if(sch){sch.setAttribute('cx','0');sch.setAttribute('transform',t)}}
/* Jeden Schritt der Figur auswerten (aufgerufen von pipStellen, also vom Gehen per Tipp und per Taste): Bewegungsvektor -> Ansicht -> Bild der Folge.
   Ein Sprung (größer als 8 Einheiten, auch bei reduzierter Bewegung) zeigt nur das Standbild. Bleibt der Aufruf 120 ms aus, steht die Figur wieder. */
function laufSchritt(x,yPos,gespiegelt){
  const y=LAUF.yBoden!==undefined?LAUF.yBoden:yPos; // beim Gehen ohne das Hüpfen: sonst wirkt es wie ein Schritt nach oben oder unten
  const h=$('#held'),r=RAEUME[W.z.raum],tiefe=!!r.tiefe,jetzt=performance.now();
  if(LAUF.el!==h){
    Object.assign(LAUF,{el:h,x,y,t:jetzt,ansicht:null,dist:0,richtung:'hinauf',dir:0,pipS:undefined,pipZ:'folgt',pip:null,zeigt:false});
    clearTimeout(LAUF.stopp);laufVorladen();laufStehen();return}
  LAUF.t=jetzt;
  const dx=x-LAUF.x,dy=y-LAUF.y,d=Math.hypot(dx,dy);LAUF.x=x;LAUF.y=y;
  if(d<1e-4)return;
  const ax=tiefe?dy:dx;if(Math.abs(ax)>1e-3)LAUF.dir=ax>0?1:-1; // Gehrichtung auf der Achse; ein Schritt quer dazu behält sie
  const an=laufAnsicht(dx,dy,tiefe,LAUF.ansicht);
  if(tiefe&&(an==='hinten'||an==='vorn'))LAUF.richtung=an==='hinten'?'hinauf':'herunter';
  const sprung=d>8||ruhig();
  laufPip(r,x,y,gespiegelt,sprung);
  if(sprung){LAUF.ansicht=an;laufStehen();return}
  LAUF.ansicht=an;
  LAUF.dist+=d/(kindHoeheBei(r,y)/PROPORTION.HELD_BASIS*(an==='hinten'||an==='vorn'?TIEFE_STRECKUNG:1));
  laufZeigen(an,LAUF.dist);
  clearTimeout(LAUF.stopp);const el=h;LAUF.stopp=setTimeout(()=>{if(LAUF.el===el&&el.isConnected)laufStopp()},120)}
/* Pips Platz auf der Achse für diesen Schritt (siehe pipFolgen); bei einem Sprung oder bei reduzierter Bewegung steht er gleich hinter dem Kind */
function laufPip(r,x,y,gespiegelt,sprung){
  if(LAUF.pipS===undefined)LAUF.pipS=pipAnfang(r,x,y,gespiegelt);
  if(!LAUF.dir)return;
  const k=r.tiefe?y:x,a=pipAbstand(r,y);
  if(sprung){LAUF.pipS=k-LAUF.dir*a;LAUF.pipZ='folgt';return}
  const e=pipFolgen(k,LAUF.dir,LAUF.pipS,a);LAUF.pipS=e.p;LAUF.pipZ=e.zustand}
/* Die Figur steht: Standbilder (im Tiefenraum nach der Richtung des letzten Wegs); Pip bleibt, wo er ist */
function laufStopp(){
  clearTimeout(LAUF.stopp);
  if(!$('#held'))return;
  laufStehen()}

/* Bewegung: Linie entlang laufen, setze(x, y, links, yBoden) zeichnet jeden Schritt (yBoden: der Fußpunkt ohne das Hüpfen).
   tempo: Einheiten der Szene je Sekunde (Zahl) oder eine Funktion (x, y, ux, uy) -> Einheiten je Sekunde, wenn das Tempo von der Stelle abhängt (Gang in die Tiefe: kleiner im Bild, langsamer).
   huepfen: ohne Bildfolge hüpft die gleitende Figur leicht; mit Bildfolge nicht (die Bilder bringen ihre eigene Bewegung mit). */
function animiere(pts,tempo,setze,fertig,huepfen=true){
  const g=gen,L=laenge(pts),ende=pts[pts.length-1];
  if(ruhig()||L<1){setze(ende[0],ende[1],false);return fertig()}
  const hupf=(d,f)=>huepfen?Math.abs(Math.sin(d*.6))*1.2*(f<1?1:0):0;
  let links=false;
  if(typeof tempo==='function'){
    let d=0,letzt=performance.now();
    const lauf=t=>{
      if(g!==gen)return;
      const dt=Math.min(.1,Math.max(0,(t-letzt)/1000));letzt=t;
      const[x0,y0]=punktBei(pts,d),[x1,y1]=punktBei(pts,Math.min(L,d+.5)),n=Math.hypot(x1-x0,y1-y0)||1;
      d=Math.min(L,d+tempo(x0,y0,(x1-x0)/n,(y1-y0)/n)*dt);
      const[x,y,l]=punktBei(pts,d);
      if(l!==null)links=l;
      setze(x,y-hupf(d,d<L?0:1),links,y);
      if(d<L)requestAnimationFrame(lauf);else fertig()};
    return requestAnimationFrame(lauf)}
  const dauer=L/tempo*1000,t0=performance.now();
  const lauf=t=>{
    if(g!==gen)return;
    const f=Math.min(1,(t-t0)/dauer),[x,y,l]=punktBei(pts,f*L);
    if(l!==null)links=l;
    setze(x,y-hupf(f*L,f),links,y);
    if(f<1)requestAnimationFrame(lauf);else fertig()};
  requestAnimationFrame(lauf)}

/* Hat jemand anderes Pip gesetzt (Gespräch, Hinweis: pipSetzen)? Dann weicht sein Platz im Bild von dem ab, den pipStellen zuletzt gesetzt hat. Nur waagrecht erkennbar. */
function pipFremd(p){
  if(LAUF.pipS===undefined||hatTiefe())return false;
  const b=+p.getAttribute('width')||6.1,xa=+p.getAttribute('x'),px=p.getAttribute('transform')?-xa-b:xa;
  return Math.abs(px-LAUF.pipPx)>1e-3}
/* Pip auf seinen Platz stellen (samt seinem Schatten): er folgt dem Kind in einem Abstand, kehrt das Kind um, wartet er, bis es vorbei ist (pipFolgen) */
function pipStellen(x,y,gespiegelt){
  const p=$('#heldpip'),sch=$('#heldk .schatten');
  if(p&&pipFremd(p))LAUF.pipS=undefined; // ein Gespräch oder Hinweis hat Pip an einen anderen Platz gestellt: er beginnt neu neben dem Kind
  if(W&&$('#held'))laufSchritt(x,y,gespiegelt); // Bewegung auswerten: Bildfolge, Ansicht, Pips Platz
  if(!p)return;
  const r=RAEUME[W.z.raum];
  if(r.tiefe)pipTiefeStellen(r,x,y);
  else{
    if(LAUF.pipS===undefined)LAUF.pipS=pipAnfang(r,x,y,gespiegelt);
    const f=skala(y,massBei(r,y))/PROPORTION.HELD_BASIS,c=(gespiegelt?-1:1)*(Math.max(3,Math.min(157,LAUF.pipS))-x)/f,px=c-3.05; // Mitte von Pip im Bild des Kindes (gespiegelt beim Gehen nach links)
    pipSetzen(p,px);if(sch)sch.setAttribute('cx',px+3.05);LAUF.pipPx=px;LAUF.pip=null}
  pipLaufLage();
  pipTippStellen()}
/* Wo ein Notenblatt ist (Notizbuch, Seite Notenblätter) */
const woText=w=>!w?'':w.art==='stuecke'?`${w.anzahl} von ${w.gesamt} Stücken gefunden`:w.art==='tasche'?'In deiner Tasche':w.art==='pult'?`Liegt auf dem Notenpult${RAEUME[w.raum]?' ('+RAEUME[w.raum].titel+')':''}`:'';
/* Blickrichtung (A19): Die Bilder in img/fig und img/spieler schauen alle nach rechts (Dreiviertelansicht), der Nussknacker nach vorn (geprüft A19).
   BLICK nennt die Ausnahmen, bis kern oder medien die Blickrichtung als Datum liefern. Pip schaut zum Kind: Steht er (im Bild des Kindes) rechts von ihm,
   wird er gespiegelt. Raumfiguren schauen zum Kind (figurenBlick), das Kind beim Gespräch zur Figur (zurFigurSchauen). */
const BLICK={nuss:'vorn'};
const blickVon=bild=>BLICK[bild]||'rechts';
function pipSetzen(p,px){
  const rechts=px>0,b=+p.getAttribute('width')||6.1;
  p.setAttribute('x',rechts?-(px+b):px);
  if(rechts&&blickVon('pip')==='rechts')p.setAttribute('transform','scale(-1 1)');else p.removeAttribute('transform')}
/* Raumfiguren schauen zum Kind (gespiegelt, wenn sie sonst von ihm weg schauen); bei Figuren, die nach vorn schauen, nichts */
function figurenBlick(){
  if(!W)return;const kx=W.z.pos[0];
  for(const g of $$('#spl .sp.fig')){
    const o=RAEUME[W.z.raum].orte.find(x=>x.id===g.dataset.id),i=g.querySelector('image');if(!o||!i)continue;
    const b=blickVon(o.figur),weg=b==='rechts'?kx<o.x:b==='links'?kx>o.x:false;
    if(weg)i.setAttribute('transform','scale(-1 1)');else i.removeAttribute('transform');
    g.classList.toggle('gespiegelt',weg)}}
/* Pip als Tippziel (A19): eine unsichtbare Fläche über Pip, mindestens so groß wie eine Tippstelle, unter allen Orten und ihren Flächen
   (#piptipp liegt vor #flaechen und #spl: andere Orte gehen vor).
   Sichtbar und erreichbar nur, wenn Pip da ist (pip_da) und das Spiel frei ist; ein Tipp tut dasselbe wie der Pip-Knopf (pipFragt). */
function pipTippStellen(){
  const t=$('#piptipp'),p=$('#heldpip'),sc=$('#sc');if(!t||!p||!sc||!W)return;
  const da=!!W.z.flaggen.pip_da&&p.getAttribute('visibility')!=='hidden';
  t.setAttribute('display',da?'inline':'none');if(!da)return;
  const b=p.getBoundingClientRect(),m=sc.getScreenCTM();if(!m||!b.width)return;
  const inv=m.inverse(),a=new DOMPoint(b.left,b.top).matrixTransform(inv),c=new DOMPoint(b.right,b.bottom).matrixTransform(inv);
  const w=Math.max(tipp,c.x-a.x),h=Math.max(tipp,c.y-a.y),cx=(a.x+c.x)/2,cy=(a.y+c.y)/2,q=t.querySelector('rect');
  q.setAttribute('x',(cx-w/2).toFixed(2));q.setAttribute('y',(cy-h/2).toFixed(2));q.setAttribute('width',w.toFixed(2));q.setAttribute('height',h.toFixed(2))}
function gehe(ziel,fertig){
  const z=W.z,r=RAEUME[z.raum],pts=pfad(r.weg,z.pos,ziel);
  if(!kannLaufen(r)){if(r.nah===true)z.pos=pts[pts.length-1].slice();return fertig()} // Nahansicht: kein Kind im Bild; Zuschauen: das Kind bleibt an seinem Platz; beides ohne Laufen
  /* Das Tempo am Boden ist überall gleich (GRUND_TEMPO), im Bild also so groß wie die Figur (eine größer gezeichnete Figur geht entsprechend schneller, gleiche Schrittzahl,
     und weiter oben im Bild ist sie langsamer); im Tiefenraum sieht dieselbe Strecke in die Tiefe kürzer aus (TIEFE_STRECKUNG) */
  const tempo=(x,y,ux,uy)=>GRUND_TEMPO*kindHoeheBei(r,y)/PROPORTION.HELD_BASIS*(r.tiefe?Math.abs(ux)+Math.abs(uy)*TIEFE_STRECKUNG:1);
  const huepfen=!laufStreifen(laufFigur(),'rechts'); // eine Figur mit Bildfolge hüpft nicht zusätzlich
  animiere(pts,tempo,(x,y,links,yBoden)=>{
    const h=$('#held');if(!h)return;
    h.setAttribute('transform',heldTransform(x,y));
    $('#heldk').setAttribute('transform',links?'scale(-1 1)':'');LAUF.yBoden=yBoden;pipStellen(x,y,links);LAUF.yBoden=undefined},
  ()=>{z.pos=pts[pts.length-1].slice();if($('#held'))laufStopp();figurenBlick();fertig()},huepfen)}
