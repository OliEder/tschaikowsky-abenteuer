"use strict";
/* Werkstatt: Ablauf „Wie im Spiel“ (Nahansicht der Plakattafel mit Kind und Pip). Nutzt window.__api aus video.js.
   Texte aus raeume/plakatwand.js (Ort plakat: lines, hinweise); nur gelesen, abgeschrieben, ungesprochen. */
window.Spiel=(()=>{
const A=()=>window.__api,$=s=>document.querySelector(s);
const LINES=[['E','Du rollst das Plakat vorsichtig ein und steckst es in deine Tasche. Dabei löst sich ein Fetzen Papier und fällt zu Boden.'],['P','Den hebe ich auf! Was stand da denn? „Vom Komponisten von Schwanensee und Dornröschen“ … Hm.']];
const HINWEISE=['Sieh mal, unten rechts!','Die Ecke steht ab. Das Plakat hält kaum noch.','Mit leeren Händen kannst du es einrollen und mitnehmen.'];
const TITEL=['Auftritt von Kind und Pip','Pip gibt Hinweise (Knopf „Hinweis“)','Die lose Ecke antippen','Einrollen: Figur, Video, Figur; der Fetzen fällt','Die Zeilen des Orts','Pip bückt sich nach dem Fetzen (Platzhalter)','Weiter im klassischen Spiel: Pip mit dem Fetzen'];
const PH={gross:42.3,spiel:15};                       // Höhe von Pip in Einheiten
let phase='start',hint=0,wartet=null,pipS=null,pipG=null;
const elementeBauen=()=>{
  const e=A().el,eb=$('#figebene');
  if(!pipS){pipS=e('img',{id:'sPip',class:'fig',alt:'',src:'../../img/fig/pip.webp'});pipS.style.objectFit='fill';pipS.style.transformOrigin='50% 100%';
    pipG=e('div',{id:'sPipGeh',class:'fig'},e('div',{class:'strip lauf'}));pipG.firstChild.style.backgroundImage='url(../../img/anim/fig/pip-lauf-rechts.webp)';
    eb.prepend(pipG);eb.prepend(pipS)}};
const gross=()=>A().Z.gr==='gross';
/* Standplatz von Pip: Fußmitte (x,y) in Einheiten und Höhe */
const pipPlatz=()=>gross()?{cx:80.5,fuss:114.3,h:PH.gross}:{cx:63,fuss:88,h:PH.spiel};
const pipRect=(w=380/620)=>{const p=pipPlatz(),h=p.h/A().EU;return{x:A().u2px(p.cx)-h*w/2,y:p.fuss/A().EU-h,w:h*w,h}};
function pipStellen(){const r=pipRect();A().PCT(pipS,r.x,r.y,r.w,r.h)}
const ruhe=()=>A().reduziert();
function textAnzeige(n){$('#schritt').textContent=`Schritt ${n} von 7: ${TITEL[n-1]}`;for(const b of $('#schrittknoepfe').children)b.setAttribute('aria-pressed',String(+b.dataset.n===n))}
/* Sprechblase: gibt ein Versprechen zurück, das nach „Weiter“ aufgelöst wird */
function sage(wer,text){
  const b=$('#blase');b.hidden=false;b.className=wer==='E'?'e':'p';b.querySelector('.wer').textContent=wer==='E'?'Erzählerin':'Pip';b.querySelector('.satz').textContent=text;$('#blaseweiter').focus({preventScroll:true});
  return new Promise(ok=>{wartet=()=>{b.hidden=true;wartet=null;ok()}})}
const aufBlase=()=>{if(wartet)wartet()};
/* Zustände (sofort), als wären die Schritte davor vorbei */
function zustand(n){
  const a=A();
  a.leer.style.transition='none';a.figV.style.transition='none';a.figN.style.transition='none';
  pipStellen();pipS.style.transition='none';pipS.style.zIndex='';
  if(n>=2){a.figV.style.opacity='1';pipS.style.opacity='1'}
  if(n>=5){a.leer.style.opacity='1';a.figV.style.opacity='0';a.figN.style.opacity='1';
    a.fetzenZeichnen();a.fetz.style.opacity='1';
    a.fetz.style.transform=`translate(${(12/a.FETZ.w*100).toFixed(2)}%,${(150/a.FETZ.h*100).toFixed(2)}%) rotate(16deg)`}}
function pipFolgeZeigen(){const a=A(),r=a.PIPR;a.PCT(a.pipE,r.x,r.y,r.w,r.h);a.pipE.style.transition='none';a.pipE.style.opacity='1'}
function drehen(my,walkEl,standEl){
  const a=A();
  if(a.Z.dreh==='hart'||ruhe()){walkEl.style.opacity='0';standEl.style.opacity='1';return a.warte(60)}
  walkEl.animate([{transform:'scaleX(1)',opacity:1},{transform:'scaleX(.5)',opacity:0}],{duration:260,fill:'forwards'});
  const s=standEl.animate([{transform:'scaleX(.5)',opacity:0},{transform:'scaleX(1)',opacity:1}],{duration:260,delay:90,fill:'both'});
  return s.finished.then(()=>{standEl.style.opacity='1';try{s.cancel()}catch(e){}walkEl.style.opacity='0'})}
async function s1(my){          // Auftritt: Kind läuft von links an ihren Platz, Pip folgt, beide drehen sich zur Wand
  const a=A();textAnzeige(1);zustand(0);
  if(ruhe()){zustand(2);return}
  const kp=a.fp('vor'),kr=a.figRect(kp),Wc=kr.h*296/640;
  const pr=pipRect(360/640),cx=a.u2px(pipPlatz().cx),start=a.RAND-pr.w*.7,stride=8*(PH[a.Z.gr]/10)/a.EU,ms=Math.round((cx-start)/stride*800);
  const kind=a.laufen(my,kp,a.RAND-Wc*.6,a.mitteX(kp),'rechts');
  const pip=a.warte(600).then(()=>{if(!a.lebt(my))return;a.PCT(pipG,start-pr.w/2,pr.y,pr.w,pr.h);pipG.style.transition='none';pipG.style.opacity='1';void pipG.offsetWidth;
    pipG.style.transition=`left ${ms}ms linear`;pipG.style.left=((cx-pr.w/2)/1280*100).toFixed(3)+'%';return a.warte(ms)});
  await Promise.all([kind,pip]);if(!a.lebt(my))return;
  pipStellen();pipS.style.opacity='0';
  await Promise.all([drehen(my,a.geh,a.figV),drehen(my,pipG,pipS)])}
async function s2(my,aus){textAnzeige(2);if(aus!=='ohneblase')await hinweisZeigen(my)}
async function hinweisZeigen(my){const t=HINWEISE[hint%HINWEISE.length];hint++;await sage('P',t)}
function s3(my){textAnzeige(3);phase='warte';const e=$('#ecke');e.hidden=false;
  return new Promise(ok=>{const h=()=>{e.removeEventListener('click',h);e.hidden=true;phase='laeuft';ok()};e.addEventListener('click',h)})}
async function s4(my){          // Einrollen
  textAnzeige(4);const a=A();phase='laeuft';
  try{await a.spielVideo(my)}catch(e){a.logg('FEHLER',e.message);if(!a.lebt(my))return;a.wirken(a.figV,0,300);a.wirken(a.leer,1,300);a.wirken(a.figN,1,300);a.fetzenZeichnen()}}
async function s5(my){textAnzeige(5);for(const [w,t] of LINES){await sage(w,t);if(!A().lebt(my))return}}
async function s6(my){          // Pip bückt sich (Platzhalter)
  textAnzeige(6);const a=A(),B=a.PIP_BUECKEN;$('#platzhalter').hidden=!!B.datei;
  pipS.style.zIndex='5';
  if(ruhe()){a.fetz.style.opacity='0';return}
  if(B.datei){ /* echte Bildfolge hier einhängen: Zelle B.b x B.h, B.takt ms je Bild; Endbild = erstes Bild von pip-fetzen.webp */ }
  const an=pipS.animate([{transform:'none'},{transform:'rotate(16deg) translateY(30%)',offset:.4},{transform:'rotate(16deg) translateY(30%)',offset:.55},{transform:'none'}],{duration:1700,easing:'ease-in-out',fill:'forwards'});
  a.spaeter(700,my,()=>{a.wirken(a.fetz,0,150)});
  await an.finished;if(!a.lebt(my))return;try{an.cancel()}catch(e){}}
async function s7(my){          // Wechsel ins klassische Spiel
  textAnzeige(7);const a=A();$('#platzhalter').hidden=true;a.fetz.style.opacity='0';
  /* Anschluss: stehendes Pip (Höhe 42,3, Fußmitte 80,5) -> erstes Bild der Bildfolge; Versatz gemessen 0,5 Einheiten, deshalb nur kurz blenden */
  pipFolgeZeigen();a.pipE.style.opacity='0';void a.pipE.offsetWidth;
  const ms=ruhe()?0:(gross()?160:300);a.wirken(a.pipE,1,ms);a.wirken(pipS,0,ms);await a.warte(ms+20);
  if(!a.lebt(my))return;phase='ende';$('#spielende').hidden=false}
async function ablauf(n,my){
  const a=A();
  if(n<=1){await s1(my);if(!a.lebt(my))return}
  if(n===2){await hinweisZeigen(my);if(!a.lebt(my))return}
  if(n<=3){await s3(my);if(!a.lebt(my))return}
  if(n<=4){await s4(my);if(!a.lebt(my))return}
  if(n<=5){await s5(my);if(!a.lebt(my))return}
  if(n<=6){await s6(my);if(!a.lebt(my))return}
  await s7(my)}
function springe(n){
  const a=A();hint=0;phase='start';
  const my=a.gen();elementeBauen();
  zustand(n<=1?0:n<=4?2:5);
  a.setM(a.neuM());
  ablauf(n,my).catch(e=>{a.logg('FEHLER',e.message)})}
return{aufbauen(){elementeBauen();pipStellen();pipS.style.opacity='0';pipG.style.opacity='0';phase='start';
    $('#ecke').hidden=true;$('#blase').hidden=true;wartet=null;$('#spielende').hidden=true;
    for(const b of $('#schrittknoepfe').children)b.setAttribute('aria-pressed','false');$('#schritt').textContent='Schritt 0 von 7: bereit'},
  binden(){
    const h=$('#schrittknoepfe');h.replaceChildren(...TITEL.map((t,i)=>{const b=A().el('button',{type:'button',class:'schr','aria-label':'Schritt '+(i+1)+': '+t,title:t},String(i+1));b.dataset.n=i+1;b.addEventListener('click',()=>{A().anwenden(true);springe(i+1)});return b}));
    $('#vonvorn').addEventListener('click',()=>{A().anwenden(true);springe(1)});
    $('#hinweis').addEventListener('click',()=>{if(wartet||phase!=='warte')return;const my=A().gen();textAnzeige(2);hinweisZeigen(my).then(()=>{if(A().lebt(my))textAnzeige(3)})});
    $('#blaseweiter').addEventListener('click',aufBlase);
    document.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&wartet&&document.activeElement===document.body){e.preventDefault();aufBlase()}})},
  springe}
})();
