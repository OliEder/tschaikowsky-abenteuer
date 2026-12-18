"use strict";
/* Werkstatt: Video in der Szene. Übergänge, Auslieferungsformen, Messleiste. Kein HTML-String, nur DOM-Methoden. */
(()=>{
const $=s=>document.querySelector(s);
const el=(tag,attr,...kids)=>{const e=document.createElement(tag);for(const k in attr||{})e.setAttribute(k,attr[k]);for(const c of kids)e.append(c);return e};
const FPS=12,N=61,SW=800,SH=448;           // Einzelbilder: 12 Bilder/s, 61 Bilder, 800x448
/* Bildfolge „Pip bückt sich“: gibt es noch nicht (datei:null = Platzhalter). Später eintragen: Streifen mit bilder Zellen b x h px, takt ms je Bild.
   Sie muss im Rahmen des Pip mit dem Fetzen enden (Zelle 360x640 = 23,8 x 42,3 Einheiten, Fußmitte bei x 80,5 / y 114,3) und im letzten Bild gleich aussehen wie das erste Bild von img/anim/pip-fetzen.webp. */
const PIP_BUECKEN={datei:null,bilder:8,b:360,h:640,takt:110};
const AUSG={s:.9899,tx:2.5,ty:3.2};          // gemessen (messe-versatz.py), Video -> Szene
const ABC='abcfgs';
const VARIANTEN={
  s:['Wie im Spiel','Ganzer Ablauf der Plakattafel: Auftritt von Kind und Pip, Hinweise, Tippen auf die lose Ecke, Einrollen, Texte, Pip hebt den Fetzen auf, Weiter im Spiel.'],
  a:['a Harter Schnitt','Szene, Schnitt zum Video, Schnitt zur leeren Szene.'],
  b:['b Überblenden','Video blendet über der Szene ein, am Ende blendet es zur leeren Szene aus.'],
  c:['c Kind tritt ins Bild','Startbild blenden, kurz halten, abspielen, auf dem letzten Bild stehen bleiben, erst bei „Weitergehen“ zur leeren Szene blenden.'],
  d:['d Fenster','Gerahmter Ausschnitt über der Außenansicht des Theaters (Zwischensequenz im Fenster); danach Theater ohne Plakat.'],
  f:['f Figur, Video, Figur','Die Spielfigur steht (Ruhebewegung), blendet ins erste Videobild, Video läuft, das letzte Bild blendet in die Spielfigur vor der leeren Tafel.'],
  g:['g Figur läuft ein','Wie f, aber die Figur läuft zuerst von links an ihren Platz, dreht den Rücken zu und geht am Ende nach rechts ab.'],
  e:['e Abgedunkelt','Rand der Szene dunkel, Video fast bildfüllend in der Mitte, danach leere Szene.']};
const FORMEN={video:'Video',webp:'Animiertes WebP',streifen:'Einzelbilder (Canvas)'};
const QUELLEN=[['mp4-1280','clip-1280.mp4','video/mp4','MP4 H.264 1280'],['mp4-960','clip-960.mp4','video/mp4','MP4 H.264 960'],['webm-1280','clip-1280.webm','video/webm','WebM VP9 1280'],['webm-960','clip-960.webm','video/webm','WebM VP9 960']];
const P=new URLSearchParams(location.search);
const Z={v:VARIANTEN[P.get('v')]?P.get('v'):'s',dauer:+P.get('dauer')||300,form:FORMEN[P.get('form')]?P.get('form'):'video',quelle:QUELLEN.some(q=>q[0]===P.get('quelle'))?P.get('quelle'):'mp4-1280',
  ausg:P.get('ausg')!=='0',gr:P.get('gr')==='spiel'?'spiel':'gross',dreh:P.get('dreh')==='blende'?'blende':'hart',tafel:P.get('tafel')!=='0',fig:['aus','vor','nach','beide'].includes(P.get('fig'))?P.get('fig'):'beide',pip:P.get('pip')!=='0',fetzen:P.get('fetzen')!=='0',reihe:[1,2,3].includes(+P.get('reihe'))?+P.get('reihe'):1,fz:P.get('fz')!==null&&!isNaN(+P.get('fz'))?+P.get('fz'):2.6,red:P.get('red')==='1',fehlt:P.get('fehlt')==='1',kalt:P.get('kalt')==='1',ue:false};
const merke=()=>{const u=new URLSearchParams({v:Z.v,dauer:Z.dauer,form:Z.form,quelle:Z.quelle,ausg:+Z.ausg,gr:Z.gr,dreh:Z.dreh,tafel:+Z.tafel,fig:Z.fig,pip:+Z.pip,fetzen:+Z.fetzen,reihe:Z.reihe,fz:Z.fz,...figUrl(),red:+Z.red,fehlt:+Z.fehlt,kalt:+Z.kalt});try{history.replaceState(null,'','?'+u)}catch(e){}};

/* ---------- Spielfigur, Pip, Fetzen (Pixel der Szene 1280x714 = Ebene; Einheiten der Bühne 160x100) ---------- */
const EU=100/714,RAND=(1280-714*1.6)/2,B=300/500;     // Einheiten je Pixel, linker Rand bei 16:10, Seitenverhältnis des Sprites
const px2u=(p,y)=>y?p*EU:(p-RAND)*EU,u2px=(u,y)=>y?u/EU:u/EU+RAND;
/* gemessen (messe-figur.py): linke obere Ecke und Maßstab der Figur gegen das Kind im ersten und im letzten Videobild */
const GEMESSEN={vor:{px:300.9,py:315.0,s:1.56},nach:{px:215.7,py:323.8,s:1.525}};
const gemessen=k=>{const g=GEMESSEN[k];return{x:+px2u(g.px).toFixed(1),y:+px2u(g.py,1).toFixed(1),k:+(500*g.s*EU/30).toFixed(2)}};
const FIG={vor:gemessen('vor'),nach:gemessen('nach')};
const PI=new URLSearchParams(location.search);
for(const k of['vor','nach'])for(const c of['x','y','k']){const w=PI.get('f'+k[0]+c);if(w!==null&&!isNaN(+w))FIG[k][c]=+w}
const figUrl=()=>({fvx:FIG.vor.x,fvy:FIG.vor.y,fvk:FIG.vor.k,fnx:FIG.nach.x,fny:FIG.nach.y,fnk:FIG.nach.k});
/* Pip mit dem Fetzen und der Fetzen: wie im Spiel (raeume/plakatwand.js, ansicht/raum/plakat.js), Pixel der Szene 1280x714 */
const PIPR={x:555,y:514,w:170,h:302,anstieg:200};   // PIP_FOLGE 23,8 x 42,3 Einheiten, Oberkante 14 unter dem Ort (80|86)
const FETZ={x:645,y:408,w:86,h:60,fall:1300};
const FALL=[[0,0,0,0],[-16,110,-24,.35],[12,230,16,.68],[-4,400,-12,1]];
const PCT=(e,x,y,w,h)=>{e.style.left=(x/1280*100).toFixed(3)+'%';e.style.top=(y/714*100).toFixed(3)+'%';e.style.width=(w/1280*100).toFixed(3)+'%';e.style.height=(h/714*100).toFixed(3)+'%'};
const figRect=p=>{const H=p.k*30/EU;return{x:u2px(p.x),y:p.y/EU,w:H*B,h:H}};

/* ---------- Messung ---------- */
let t0=performance.now(),M=null,gen=0,laeuft=false;
const neuM=()=>({form:Z.form,variante:Z.v,quelle:Z.quelle,dauer:Z.dauer,ausg:Z.ausg,ereignisse:[],erst:null,fps:null,gespielt:null,ausgelassen:null,ladeMs:null,extra:{}});
const logg=(n,x)=>{const t=Math.round(performance.now()-t0);if(M)M.ereignisse.push({t,n:x?n+' '+x:n});zeigeMess()};
const reduziert=()=>Z.red||(matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
const dateiGroessen={};
function geraet(){
  const u=navigator.userAgent,b=/Edg\//.test(u)?'Edge':/Chrome\//.test(u)?'Chrome/Chromium':/Version\/[\d.]+.*Safari/.test(u)?'Safari/WebKit':/Firefox\//.test(u)?'Firefox':'?';
  const o=/iPhone|iPad/.test(u)?'iOS':/Mac OS X/.test(u)?'macOS':/Android/.test(u)?'Android':/Windows/.test(u)?'Windows':'?';
  return `${b} auf ${o}; ${u.slice(0,90)}`}
function messText(){
  const l=[];l.push('Video-Werkstatt Messwerte');
  l.push('Gerät: '+geraet());
  l.push(`Fenster: ${innerWidth}x${innerHeight}, Pixelverhältnis ${devicePixelRatio}, Bühne ${Math.round($('#buehne').getBoundingClientRect().width)}x${Math.round($('#buehne').getBoundingClientRect().height)}`);
  l.push(`Bewegung reduzieren (System): ${matchMedia('(prefers-reduced-motion: reduce)').matches}; Test-Schalter: ${Z.red}`);
  l.push(`Einstellung: Form ${Z.form}, Datei ${Z.quelle}, Variante ${Z.v}, Blenden ${Z.dauer} ms, ausgerichtet ${Z.ausg}, Datei fehlt ${Z.fehlt}, kalt laden ${Z.kalt}`);
  l.push(`Ablauf ${Z.v==='s'?'Wie im Spiel, Größe '+Z.gr+', Drehung '+Z.dreh:Z.v}; Tafel länger blenden: ${Z.tafel}; ausgerichtet: ${Z.ausg}`);
  l.push(`Spielfigur zeigen: ${Z.fig} (f und g immer beide)`);
  for(const k of['vor','nach']){const p=FIG[k],r=figRect(p);l.push(`Figur ${k==='vor'?'vorher':'nachher'}: x ${p.x}, y ${p.y} (linke obere Ecke, Einheiten 160x100), Maßstab ${p.k} (Höhe ${(p.k*30).toFixed(1)} Einheiten, ${Math.round(r.h)} px der Szene), gemessen ${JSON.stringify(gemessen(k))}`)}
  l.push(`Pip ${Z.pip?'an':'aus'}, Fetzen ${Z.fetzen?'an':'aus'}, Reihenfolge ${Z.reihe}, Fetzen ab ${Z.fz} s`);
  if(M){
    l.push(`Lauf: ${M.form} / ${M.variante} / ${M.quelle}`);
    l.push(`Tippen bis erstes bewegtes Bild: ${M.erst==null?'-':M.erst+' ms'}`);
    l.push(`Laden (Dateien bereit): ${M.ladeMs==null?'-':M.ladeMs+' ms'}`);
    l.push(`Bildrate erreicht: ${M.fps==null?'-':M.fps.toFixed(1)+' Bilder/s'}`);
    l.push(`Abgespielte / ausgelassene Bilder: ${M.gespielt==null?'-':M.gespielt} / ${M.ausgelassen==null?'-':M.ausgelassen}`);
    for(const k in M.extra)l.push(k+': '+M.extra[k]);
    l.push('Ereignisse (ms seit Tippen):');for(const e of M.ereignisse)l.push(`  ${e.t}  ${e.n}`)}
  return l.join('\n')}
function zeigeMess(){const p=$('#mess');if(p&&$('#messd').open)p.textContent=messText()}
window.__video={FIG,figStellen,get M(){return M},messText,Z,zustand:()=>({szene:$('#szene').style.opacity,leer:+getComputedStyle($('#leer')).opacity,clip:+getComputedStyle(clipbox).opacity,fenster:+getComputedStyle($('#fenster')).opacity,dunkel:+getComputedStyle($('#dunkel')).opacity,mitte:+getComputedStyle($('#mitte')).opacity,weiter:!$('#weiter').hidden,laeuft,videoElemente:document.querySelectorAll('video').length,spielt:[...document.querySelectorAll('video')].some(v=>!v.paused)}),fertig:()=>!laeuft&&M&&M.ende===true};

/* ---------- Ebenen ---------- */
const buehne=$('#buehne'),clipbox=el('div',{class:'clipbox'}),leer=$('#leer'),szene=$('#szene'),aOhne=$('#aussenOhne'),fenster=$('#fenster'),mitte=$('#mitte'),dunkel=$('#dunkel'),weiter=$('#weiter');
function wirken(e,o,ms){e.style.transition=ms?`opacity ${ms}ms linear`:'none';void e.offsetWidth;e.style.opacity=o}
const warte=ms=>new Promise(r=>setTimeout(r,ms));
const blende=(e,o,ms)=>{wirken(e,o,ms);return warte(ms)};
function host(){return Z.v==='d'?fenster:Z.v==='e'?mitte:$('#hostA')}
function aufbauen(){
  buehne.className='v-'+Z.v;
  const h=host();h.append(clipbox);if(h.id==='hostA')h.append(tafelU);tafelU.style.transition='none';tafelU.style.opacity='0';tafelU.style.transform=Z.ausg?Video.ausgleich(AUSG.s,AUSG.tx,AUSG.ty):'';
  clipbox.classList.toggle('ausg',Z.ausg&&ABC.includes(Z.v));
  clipbox.style.transform=Z.ausg&&ABC.includes(Z.v)?Video.ausgleich(AUSG.s,AUSG.tx,AUSG.ty):'';
  clipbox.style.transition='none';clipbox.style.opacity=ABC.includes(Z.v)?'0':'1';
  for(const e of[leer,aOhne,fenster,mitte,dunkel]){e.style.transition='none';e.style.opacity='0'}
  weiter.hidden=true;figAufbauen()}

/* ---------- Figuren ---------- */
const tafelU=el('div',{class:'clipbox'},el('img',{src:'medien/ende.jpg',alt:''}));
tafelU.style.clipPath='polygon(34.4% 20.4%,65.6% 20.4%,65.6% 91.9%,53.9% 91.9%,53.9% 46.2%,34.4% 46.2%)';
const figV=$('#figV'),figN=$('#figN'),geh=$('#geh'),fetz=$('#fetz'),pipE=$('#pip');
let timer=[];
const spaeter=(ms,my,fn)=>{const t=setTimeout(()=>{if(lebt(my))fn()},ms);timer.push(t)};
const imRaum=()=>'abcfgs'.includes(Z.v);
const zeigeV=()=>imRaum()&&Z.v!=='s'&&(Z.v==='f'||Z.v==='g'||Z.fig==='vor'||Z.fig==='beide');
const zeigeN=()=>imRaum()&&Z.v!=='s'&&(Z.v==='f'||Z.v==='g'||Z.fig==='nach'||Z.fig==='beide');
const mitPip=()=>imRaum()&&Z.v!=='s'&&Z.pip,mitFetzen=()=>imRaum()&&Z.v!=='s'&&Z.fetzen;
const SPIEL={vor:{x:42,y:62,k:1},nach:{x:42,y:62,k:1}};   // Spielgröße: Kind 30 Einheiten hoch (HELD_VORN), Füße bei y 92
const fp=k=>Z.v==='s'&&Z.gr==='spiel'?SPIEL[k]:FIG[k];
function figStellen(){for(const [e,k] of[[figV,'vor'],[figN,'nach']]){const r=figRect(fp(k));PCT(e,r.x,r.y,r.w,r.h)}
  PCT(pipE,PIPR.x,PIPR.y,PIPR.w,PIPR.h);PCT(fetz,FETZ.x,FETZ.y,FETZ.w,FETZ.h);reglerWerte()}
const SVGNS='http://www.w3.org/2000/svg';
function fetzenZeichnen(){
  const sv=n=>document.createElementNS(SVGNS,n),a=(e,o)=>{for(const k in o)e.setAttribute(k,o[k]);return e};
  const svg=a(sv('svg'),{viewBox:'0 0 86 60',width:'100%',height:'100%',overflow:'visible'});
  const g=a(sv('g'),{style:'transform-box:fill-box;transform-origin:50% 40%'});
  g.append(a(sv('path'),{d:'M4 7 L20 3 L33 8 L49 2 L66 6 L82 4 L80 22 L84 38 L78 55 L61 51 L47 57 L30 52 L14 56 L3 50 L7 33 L2 19 Z',fill:'#fbf3df',stroke:'#3a2a20','stroke-width':1.2}));
  const l=a(sv('g'),{stroke:'#3a2a20','stroke-width':.8});for(const y of[19,25,31,37,43])l.append(a(sv('path'),{d:`M9 ${y} H76`}));
  const n=a(sv('g'),{fill:'#3a2a20'});[[18,37],[30,31],[42,34],[54,28]].forEach(([x,y])=>n.append(a(sv('ellipse'),{cx:x,cy:y,rx:3.6,ry:2.6,transform:`rotate(-20 ${x} ${y})`})));
  n.append(a(sv('path'),{d:'M21 37 V17 M33 31 V11 M45 34 V14 M57 28 V9',stroke:'#3a2a20','stroke-width':1.1}),a(sv('path'),{d:'M67 19 V43',stroke:'#3a2a20','stroke-width':1}),a(sv('path'),{d:'M71.5 19 V43',stroke:'#3a2a20','stroke-width':3}));
  g.append(l,n);svg.append(g);fetz.replaceChildren(svg);fetz.fall=g}
function tafelBlenden(T){if(!Z.tafel)return;wirken(tafelU,1,0);wirken(tafelU,0,Math.max(1600,Math.round(3*T)));logg('Tafel blendet länger ('+Math.max(1600,Math.round(3*T))+' ms)')}
function figAufbauen(){
  timer.forEach(clearTimeout);timer=[];
  for(const e of[figV,figN,geh,fetz,pipE]){try{e.getAnimations({subtree:true}).forEach(x=>x.cancel())}catch(x){}e.style.transition='none';e.style.opacity='0';e.style.transform=''}
  fetz.replaceChildren();
  geh.firstChild.style.backgroundImage='';
  document.body.classList.toggle('stillfig',reduziert());
  figStellen();
  figV.style.opacity=zeigeV()&&Z.v!=='g'?'1':'0';if(window.Spiel&&Z.v==='s')window.Spiel.aufbauen()}
/* Fetzen fällt ab dem Zeitpunkt der Freigabe, Pip steigt danach auf (wie im Spiel: 700 ms, 500 ms Verzug) */
function fetzenFall(my){
  fetzenZeichnen();fetz.style.opacity='1';M&&logg('Fetzen fällt');
  const kf=FALL.map(([x,y,w,o])=>({transform:`translate(${(x/FETZ.w*100).toFixed(2)}%,${(y/FETZ.h*100).toFixed(2)}%) rotate(${w}deg)`,offset:o,easing:o===0?'cubic-bezier(.45,0,.9,.6)':'linear'}));
  const an=fetz.fall.animate(kf,{duration:FETZ.fall,fill:'forwards'});
  an.finished.then(()=>{fetz.style.opacity='0'}).catch(()=>{})}
function pipKommt(my,sofort){
  if(!mitPip())return;
  logg('Pip kommt');pipE.style.opacity='1';
  if(sofort||reduziert()){return}
  const h=PIPR.anstieg/PIPR.h*100;
  pipE.animate([{transform:`translateY(${h}%)`},{transform:'translateY(0)'}],{duration:700,delay:500,fill:'both',easing:'ease-out'})}
/* Figur läuft von x0 nach x1 (Mittelpunkt in Pixeln der Szene), Platz und Höhe wie die stehende Figur p */
function laufen(my,p,x0,x1,richtung){
  const r=figRect(p),Wc=r.h*296/640;
  geh.firstChild.style.backgroundImage=`url(../../img/anim/spieler/maedchen-lauf-${richtung}.webp)`;
  PCT(geh,x0-Wc/2,r.y,Wc,r.h);geh.style.transition='none';geh.style.opacity='1';
  const stride=12*(p.k*30/20)/EU,dist=Math.abs(x1-x0),ms=Math.round(dist/stride*800);
  void geh.offsetWidth;geh.style.transition=`left ${ms}ms linear`;geh.style.left=((x1-Wc/2)/1280*100).toFixed(3)+'%';
  logg('Figur läuft '+richtung+' ('+ms+' ms)');return warte(ms)}
const mitteX=p=>{const r=figRect(p);return r.x+r.w*.497};
function meldung(t){const m=$('#meldung');m.textContent=t;m.style.display=t?'block':'none'}

/* ---------- Formen ---------- */
function quelleDatei(){const q=QUELLEN.find(x=>x[0]===Z.quelle);return Z.fehlt?'medien/fehlt-'+q[1]:'medien/'+q[1]}
const EREIGNISSE=['loadstart','loadedmetadata','loadeddata','canplay','canplaythrough','playing','waiting','stalled','ended','error','abort'];
function formVideo(){
  let v=null,erstR,endeR,zeiten=[],bereit=null;
  return{
    laden(){
      const q=QUELLEN.find(x=>x[0]===Z.quelle),ts=performance.now();
      v=el('video',{muted:'',playsinline:'','webkit-playsinline':'',preload:'auto',poster:'medien/start.jpg','aria-hidden':'true',disablepictureinpicture:''});
      v.muted=true;v.playsInline=true;
      const src=el('source',{src:quelleDatei(),type:q[2]});v.append(src);
      for(const n of EREIGNISSE)v.addEventListener(n,()=>logg('video',n+(n==='error'&&v.error?' ('+v.error.code+')':'')));
      src.addEventListener('error',()=>logg('video','source error'));
      clipbox.replaceChildren(v);
      return new Promise((ok,nein)=>{
        const to=setTimeout(()=>nein(new Error('Laden dauert zu lang (6 s)')),6000);
        v.addEventListener('loadeddata',()=>{clearTimeout(to);M.ladeMs=Math.round(performance.now()-ts);ok()},{once:true});
        src.addEventListener('error',()=>{clearTimeout(to);nein(new Error('Datei nicht ladbar'))},{once:true});
        v.addEventListener('error',()=>{clearTimeout(to);nein(new Error('Videofehler'))},{once:true});
        v.load()})},
    zeigeErstes(){},
    spiele(){
      zeiten=[];
      const erst=new Promise((ok,nein)=>{
        let fertig=false;const f=()=>{if(!fertig){fertig=true;M.erst=Math.round(performance.now()-t0);logg('erstes bewegtes Bild');ok()}};
        if(v.requestVideoFrameCallback){
          const cb=(now,md)=>{zeiten.push(now);if(md.mediaTime>0.001)f();if(v&&!v.ended)v.requestVideoFrameCallback(cb)};
          v.requestVideoFrameCallback(cb)}
        else v.addEventListener('timeupdate',()=>{if(v.currentTime>0)f()});
        const to=setTimeout(()=>nein(new Error('Kein bewegtes Bild nach 5 s')),5000);v.addEventListener('playing',()=>clearTimeout(to),{once:true})});
      const ende=new Promise(ok=>v.addEventListener('ended',ok,{once:true}));
      const p=v.play();if(p&&p.catch)p.catch(e=>{logg('play abgelehnt',e.name);erst.catch(()=>{})});
      return{erst:Promise.race([erst,p?p.then(()=>erst):erst]),ende};
    },
    messen(){
      if(zeiten.length>2)M.fps=Video.rate(zeiten);
      if(v&&v.getVideoPlaybackQuality){const q=v.getVideoPlaybackQuality();M.gespielt=q.totalVideoFrames;M.ausgelassen=q.droppedVideoFrames}
      if(v)M.extra['Videogröße (Quelle)']=v.videoWidth+'x'+v.videoHeight},
    stop(){if(v){try{v.pause();v.removeAttribute('src');v.load()}catch(e){}}clipbox.replaceChildren();v=null}}}
let webpUrl=null;
function formWebp(){
  let img=null,ti=0;
  return{
    async laden(){
      const ts=performance.now();
      if(Z.fehlt)throw new Error('Datei fehlt (Test)');
      if(!webpUrl){const r=await fetch('medien/anim-800.webp');if(!r.ok)throw new Error('WebP '+r.status);webpUrl=URL.createObjectURL(await r.blob());logg('webp geladen')}
      M.ladeMs=Math.round(performance.now()-ts);
      img=el('img',{alt:'',src:'medien/start.jpg'});clipbox.replaceChildren(img)},
    zeigeErstes(){},
    spiele(){
      const n=new Image();n.alt='';
      const erst=new Promise((ok,nein)=>{n.onerror=()=>nein(new Error('WebP nicht darstellbar'));
        n.src=webpUrl;n.decode().then(()=>{img.replaceWith(n);img=n;ti=performance.now();M.erst=Math.round(ti-t0);logg('erstes Bild (decode fertig, Näherung)');ok()}).catch(nein)});
      const ende=erst.then(()=>warte(Video.dauer(FPS,N)+120)).then(()=>{logg('webp Ende (nach Zeit, nicht gemeldet)');M.extra['Bildrate']='nicht messbar, nominell 12/s'});
      return{erst,ende}},
    messen(){M.extra['Speicher entpackt (Rechnung)']=Video.kb(Video.speicher(SW,SH,N))+' (61 Bilder 800x448 RGBA, falls der Browser alle behält)'},
    stop(){clipbox.replaceChildren();img=null}}}
let bilder=null;
function formStreifen(){
  let cv=null,cx=null,raf=0,gez=[],gaps=[],letzt=0;
  const zeichne=i=>{const s=Math.floor(i/16),k=i%16;cx.drawImage(bilder[s],(k%4)*SW,Math.floor(k/4)*SH,SW,SH,0,0,SW,SH)};
  return{
    async laden(){
      const ts=performance.now();
      if(Z.fehlt)throw new Error('Datei fehlt (Test)');
      if(!bilder){
        bilder=await Promise.all([0,1,2,3].map(async i=>{const b=new Image();b.src='medien/streifen-'+i+'.webp';await b.decode();return b}));logg('Streifen geladen (4 Blätter)')}
      M.ladeMs=Math.round(performance.now()-ts);
      cv=el('canvas',{width:SW,height:SH,'aria-hidden':'true'});cx=cv.getContext('2d');clipbox.replaceChildren(cv);zeichne(0)},
    zeigeErstes(){},
    spiele(){
      gez=[];gaps=[];letzt=0;let t1=0,last=-1;
      let okE,okEnde;const erst=new Promise(r=>okE=r),ende=new Promise(r=>okEnde=r);
      const schritt=now=>{
        if(!cv)return;
        if(!t1)t1=now;
        if(letzt)gaps.push(now-letzt);letzt=now;
        const ms=now-t1,i=Video.bildNr(ms,FPS,N);
        if(i!==last){zeichne(i);last=i;gez.push(now);if(gez.length===2){M.erst=Math.round(performance.now()-t0);logg('erstes bewegtes Bild (Bild 2 gezeichnet)');okE()}}
        if(Video.fertig(ms,FPS,N)){logg('Streifen Ende');okEnde();return}
        raf=requestAnimationFrame(schritt)};
      raf=requestAnimationFrame(schritt);
      return{erst,ende}},
    messen(){
      M.fps=Video.rate(gez);M.gespielt=gez.length;M.ausgelassen=Math.max(0,N-gez.length);
      if(gaps.length){const s=[...gaps].sort((a,b)=>a-b);M.extra['rAF-Abstand Median/größter']=s[s.length>>1].toFixed(1)+' / '+s[s.length-1].toFixed(1)+' ms'}
      M.extra['Speicher entpackt (Rechnung)']=Video.kb(Video.speicher(3200,1792,4))+' (4 Blätter 3200x1792 RGBA)'},
    stop(){cancelAnimationFrame(raf);clipbox.replaceChildren();cv=null}}}
const FORMFABRIK={video:formVideo,webp:formWebp,streifen:formStreifen};
let F=null;

/* ---------- Ablauf „Wie im Spiel“, Schritt 4: Einrollen (Figur -> Video, Fetzen fällt und bleibt liegen, Video -> Figur) ---------- */
function fetzenFallS(my){
  fetzenZeichnen();fetz.style.opacity='1';logg('Fetzen fällt');
  const k=[[0,0,0],[-16,70,-24],[12,150,16]].map(([x,y,w],i)=>({transform:`translate(${(x/FETZ.w*100).toFixed(2)}%,${(y/FETZ.h*100).toFixed(2)}%) rotate(${w}deg)`,offset:[0,.45,1][i],easing:i===0?'cubic-bezier(.45,0,.9,.6)':'linear'}));
  fetz.animate(k,{duration:Math.round(FETZ.fall*.6),fill:'forwards'})}
async function spielVideo(my){
  const T=Z.dauer;
  if(!F){F=FORMFABRIK[Z.form]();ladeP=F.laden()}
  await ladeP;if(!lebt(my))return false;
  if(!M)M=neuM();t0=performance.now();
  wirken(figV,0,T);const r=F.spiele();wirken(clipbox,1,T);
  await r.erst;if(!lebt(my))return false;
  spaeter(Z.fz*1000,my,()=>fetzenFallS(my));
  await r.ende;if(!lebt(my))return false;F.messen();logg('letztes Bild steht');
  wirken(leer,1,0);wirken(figN,1,T);tafelBlenden(T);await blende(clipbox,0,T);
  if(F){try{F.stop()}catch(e){}F=null}
  return lebt(my)}
window.__api={anwenden,Z,FIG,SPIEL,fp,el,wirken,blende,warte,PCT,figRect,figStellen,mitteX,laufen,u2px,px2u,RAND,EU,PIPR,FETZ,PIP_BUECKEN,figV,figN,geh,fetz,pipE,clipbox,leer,tafelU,logg,lebt,gen:()=>gen,spaeter,reduziert,spielVideo,fetzenZeichnen,merke,neuM,setM:m=>{M=m},getM:()=>M,B};

/* ---------- Ablauf ---------- */
function lebt(my){return my===gen}
function ruecksetzen(){
  gen++;laeuft=false;
  if(F){try{F.stop()}catch(e){}F=null}
  aufbauen();meldung('');
  $('#los').disabled=false;$('#zurueck').disabled=true}
async function endzustand(my,ms){
  /* Endzustand ohne Video: die leere Szene (oder Theater ohne Plakat) blendet kurz ein */
  const unten=Z.v==='d'?aOhne:leer;
  await blende(unten,1,ms);if(!lebt(my))return;
  clipbox.style.opacity=ABC.includes(Z.v)?'0':'1';fenster.style.opacity='0';mitte.style.opacity='0';dunkel.style.opacity='0'}
async function einrollen(){
  if(laeuft)return;
  const my=gen,pre=M;laeuft=true;t0=performance.now();M=neuM();
  if(pre&&pre.ladeMs!=null){M.ladeMs=pre.ladeMs;M.extra['Laden']='vor dem Tippen erledigt'}
  $('#los').disabled=true;$('#zurueck').disabled=false;
  const T=Z.dauer,v=Z.v;logg('Tippen');
  try{
    if(reduziert()){logg('Bewegung reduzieren: kein Video, nur Endzustand');await endzustand(my,200);if(!lebt(my))return;if(zeigeV())wirken(figV,0,0);if(zeigeN())wirken(figN,1,0);pipKommt(my,true);if(!lebt(my))return;return ende(my)}
    if(!F){F=FORMFABRIK[Z.form]();ladeP=F.laden()}
    await ladeP;if(!lebt(my))return;
    if(imRaum()){
      const ft=v==='f'||v==='g'?'b':v,zV=zeigeV(),zN=zeigeN(),pip=mitPip(),fz=mitFetzen();
      if(v==='g'){                       // Figur läuft von links an ihren Platz, dreht den Rücken zu
        const r0=figRect(FIG.vor),Wc=r0.h*296/640;
        await laufen(my,FIG.vor,RAND-Wc*.6,mitteX(FIG.vor),'rechts');if(!lebt(my))return;
        wirken(figV,1,0);geh.style.opacity='0';logg('Figur dreht den Rücken zu');await warte(500);if(!lebt(my))return}
      const aus=()=>{if(zV)wirken(figV,0,ft==='a'?0:T)};
      let r;
      if(ft==='a'){wirken(clipbox,1,0);aus();r=F.spiele()}
      else if(ft==='b'){r=F.spiele();aus();wirken(clipbox,1,T)}
      else{aus();await blende(clipbox,1,T);if(!lebt(my))return;await warte(600);if(!lebt(my))return;r=F.spiele()}
      await r.erst;if(!lebt(my))return;
      if(fz)spaeter(Z.fz*1000,my,()=>fetzenFall(my));
      if(pip&&Z.reihe===3)spaeter(Math.max(0,5042-1000),my,()=>pipKommt(my));
      await r.ende;if(!lebt(my))return;F.messen();logg('letztes Bild steht');
      if(pip&&Z.reihe===2){pipKommt(my);await warte(1400);if(!lebt(my))return}
      if(ft==='c'){
        weiter.hidden=false;weiter.focus({preventScroll:true});
        await new Promise(ok=>{const h=()=>{weiter.removeEventListener('click',h);ok()};weiter.addEventListener('click',h)});if(!lebt(my))return;weiter.hidden=true}
      wirken(leer,1,0);
      if(ft==='a'){wirken(clipbox,0,0);if(zN)wirken(figN,1,0)}
      else{if(zN)wirken(figN,1,T);tafelBlenden(T);await blende(clipbox,0,T)}
      if(!lebt(my))return;logg('Wechsel zur Spielfigur fertig');
      if(pip&&Z.reihe===1){await warte(300);if(!lebt(my))return;pipKommt(my);await warte(1400);if(!lebt(my))return}
      if(v==='g'){
        await warte(600);if(!lebt(my))return;
        const r1=figRect(FIG.nach),Wc=r1.h*296/640;
        wirken(figN,0,0);await laufen(my,FIG.nach,mitteX(FIG.nach),RAND+1142.4+Wc*.6,'rechts')}}
    else if(v==='d'){
      const r=F.spiele();await blende(fenster,1,T);await r.erst;if(!lebt(my))return;await r.ende;if(!lebt(my))return;
      F.messen();wirken(aOhne,1,0);await blende(fenster,0,T)}
    else{
      const r=F.spiele();wirken(dunkel,.7,T);wirken(mitte,1,T);await r.erst;if(!lebt(my))return;await r.ende;if(!lebt(my))return;
      F.messen();wirken(leer,1,0);wirken(mitte,0,T);await blende(dunkel,0,T)}
    if(!lebt(my))return;ende(my)
  }catch(e){
    if(!lebt(my))return;
    logg('FEHLER',e.message);meldung('Video nicht verfügbar, weiter mit dem Endzustand');
    if(F){try{F.stop()}catch(x){}}
    await endzustand(my,300);if(!lebt(my))return;if(zeigeV())wirken(figV,0,0);if(zeigeN())wirken(figN,1,0);pipKommt(my,true);ende(my,true)}}
function ende(my,rueckfall){
  if(!lebt(my))return;
  M.ende=true;M.rueckfall=!!rueckfall;logg(rueckfall?'Ende (Rückfall)':'Ende');
  if(F&&!rueckfall){try{F.messen()}catch(e){}}
  laeuft=false;$('#los').disabled=true;$('#zurueck').disabled=true;zeigeMess()}
function abbrechen(){if(!laeuft&&!M)return;const m=M;ruecksetzen();if(m){logg('Abbruch (Zurück), Zustand zurückgesetzt')}}

/* ---------- Bedienung ---------- */
function chips(host,liste,wert,fn,gruppe){
  host.replaceChildren(...liste.map(([k,txt])=>{const b=el('button',{type:'button',class:'chip','aria-pressed':String(k==wert)},txt);b.dataset.k=k;
    b.addEventListener('click',()=>{fn(k);for(const c of host.children)c.setAttribute('aria-pressed',String(c.dataset.k==k))});return b}))}
function anwenden(keinStart){
  merke();ruecksetzen();M=null;$('#v-text').textContent=VARIANTEN[Z.v][1];
  $('#spielpanel').hidden=Z.v!=='s';$('#los').parentElement.hidden=Z.v==='s';$('#ecke').hidden=true;$('#blase').hidden=true;$('#platzhalter').hidden=true;$('#spielende').hidden=true;
  for(const g of['#w-s','#w-v'])for(const c of $(g).children)c.setAttribute('aria-pressed',String(c.dataset.k===Z.v));
  $('#z-dauer').hidden=Z.v==='a';
  $('#z-quelle').hidden=Z.form!=='video';
  $('#ausg').disabled=!ABC.includes(Z.v);
  /* nicht kalt: schon vor dem Tippen laden */
  if(!Z.kalt&&!reduziert()){M=neuM();t0=performance.now();F=FORMFABRIK[Z.form]();const my=gen;ladeP=F.laden();ladeP.then(()=>{if(lebt(my))logg('vorgeladen')},e=>{if(lebt(my))logg('Vorladen fehlgeschlagen',e.message)})}
  zeigeMess();if(Z.v==='s'&&!keinStart&&window.Spiel)window.Spiel.springe(1)}
let ladeP=null;
async function groessen(){
  const t=$('#dateien');t.replaceChildren(el('tr',{},el('th',{},'Datei'),el('th',{},'Größe'),el('th',{},'Bitrate (5,04 s)')));
  const liste=[['clip-1280.mp4','MP4 H.264, 1280x716, crf 21, 24 B/s'],['clip-960.mp4','MP4 H.264, 960x536, crf 28, 24 B/s'],['clip-1280.webm','WebM VP9, 1280x716, crf 28'],['clip-960.webm','WebM VP9, 960x536, crf 38'],
    ['anim-800.webp','Animiertes WebP, 800x448, 12 B/s, 61 Bilder, q45, einmal'],['streifen-0.webp','Streifen 1 von 4 (3200x1792, 16 Bilder, q60)'],['streifen-1.webp','Streifen 2'],['streifen-2.webp','Streifen 3'],['streifen-3.webp','Streifen 4 (13 Bilder)'],['start.jpg','Startbild 1280x716'],['ende.jpg','Endbild 1280x716']];
  let sumStreifen=0;
  for(const [f,b] of liste){
    let n=null;try{const r=await fetch('medien/'+f,{method:'HEAD'});n=+r.headers.get('content-length')||null;if(!n){const g=await fetch('medien/'+f);n=(await g.arrayBuffer()).byteLength}}catch(e){}
    dateiGroessen[f]=n;if(f.startsWith('streifen'))sumStreifen+=n||0;
    t.append(el('tr',{},el('td',{title:b},f+' – '+b),el('td',{},n?Video.kb(n):'?'),el('td',{},n&&/\.(mp4|webm)$/.test(f)?Video.bitrate(n,5.042)+' kbit/s':'')))}
  t.append(el('tr',{},el('td',{},'Streifen zusammen (Form 3)'),el('td',{},Video.kb(sumStreifen)),el('td',{},'')));
  window.__video.groessen=dateiGroessen}
function befunde(){
  const b=$('#befunde');
  const absatz=(k,t)=>el('p',{},el('b',{},k+' '),t);
  b.replaceChildren(
    absatz('Versatz Szene/Video (gemessen).','Video auf die Szene (1280x714) gelegt, SIFT-Merkmale mit Ausgleichsrechnung. Unausgeglichen liegen die Bilder im Mittel 5 bis 8 px auseinander (Rahmen links oben etwa 2, Mitte 4, Laterne rechts oben etwa 8 px, rechts unten 9 bis 10 px; Szenenbreite 1280). Ursache: Das Video ist 1 Prozent kleiner (Maßstab 0,990) und liegt um etwa +2,5 px nach rechts und +3,2 px nach unten. Mit Maßstab 0,990 und dieser Verschiebung bleibt ein Rest von 0,6 px im Median (90 Prozent unter 1,7 px). „ausgerichtet“ gleicht das aus. Messwerte vom Ende (leere Tafel) sind gleich bis auf 0,3 px. Skript: messe-versatz.py.'),
    absatz('Range.','python3 -m http.server liefert keine Bereichsantworten (Antwort immer 200, kein Accept-Ranges). Safari verlangt sie für Video. Darum liegt server.js bei: node werkstatt/video/server.js (Port 8005, 0.0.0.0).'),
    absatz('Offline-Paket.','Der Service Worker (sw.js, bedienen) schneidet Range-Anfragen aus dem Speicher (206, Content-Range); er liest dafür die ganze Datei als Puffer (arrayBuffer). Ein Clip aus dem Paket würde also in Safari laufen. Offen: Der Puffer wird bei jeder Anfrage neu gelesen (bei 0,8 MB kein Problem). Zu ändern wäre nur: Videodatei in paket.json aufnehmen (tools/paket.js), sonst nichts. Der Zuwachs je Clip steht in der Tabelle der Dateien: MP4 960 etwa 0,23 MB, MP4 1280 0,8 MB, WebP einzeln 0,4 MB, Streifen 1,4 MB.'),
    absatz('Spielfigur gegen das Kind im Video (gemessen, messe-figur.py).','Schal und Haar per Farbmaske, Suche nach Maßstab und Lage mit der größten Überdeckung. Erstes Bild: linke obere Ecke x 32,5 / y 44,1 Einheiten (Bühne 160x100), Höhe 109,2 Einheiten, also Maßstab 3,64 gegenüber der Spielgröße 30 (5,46 gegenüber der Grundgröße 20); Füße bei y 153, weit unter dem Bühnenrand, es bleibt sichtbar, was oberhalb von 100 liegt (rund 56 Einheiten). Letztes Bild: x 20,6 / y 45,4, Höhe 106,8, Maßstab 3,56. Das Kind rückt im Video also 12 Einheiten nach links, darum haben vorher und nachher eigene Regler. Rest nach der Anpassung: im ersten Bild liegt der Scheitel des Videos 21 px (3 Einheiten) höher, die Kopfmitte weicht 20 px, der Schal 49 px ab (Kopf und Schal sind im Video schräg, das Kind greift nach dem Plakat); im letzten Bild 0 px am Scheitel, 7 px an der Kopfmitte. Beim Wechsel springt die Figur also um 3 bis 7 Einheiten, im Bild schwer zu sehen, weil der Wechsel blendet.'),
    absatz('Passt die Spielfigur zum Kind im Video?','Größe, Haltung und Farben (grüner Mantel, roter Schal, Tasche) stimmen, auch die Strichstärke ist ähnlich. Unterschiede: Der Zopf der Spielfigur ist kürzer, die Spielfigur ist streng von hinten, das Kind im Video ist im ersten Bild dreiviertel gedreht und greift zum Plakat; die Spielfigur hat keine Haltung dazu. Der gravierende Unterschied ist die Größe im Bild: In der Nahansicht füllt das Kind im Video mehr als die halbe Bühnenhöhe (Spielfigur im Spiel höchstens 30 Einheiten); eine Spielfigur in dieser Größe wird zur großen Figur mit sichtbaren Pixeln (Quelle 300x500 wird 1,56fach vergrößert dargestellt, auf einem Telefon im Querformat nicht schlimm). Die Tafel am Ende des Videos ist nackt braunes Holz, die „leere Tafel“ des Spiels (plakatwand-leer.jpg) eine beige Fläche mit Linien und Ösen: Beim Blenden wechselt die Tafel sichtbar, das fällt mehr auf als die Figur. Empfehlung: ein zweites Video sollte mit dem Startbild der Szene und dem Endbild der leeren Tafel gerechnet werden (Start und Ende aus plakatwand.jpg und plakatwand-leer.jpg, Kind als Spielfigur von hinten im Bild, ganz sichtbar und kleiner), oder die Szene bekommt ein Nahbild mit der braunen Tafel.'),
    absatz('Wo sieht man den Wechsel?','Hinein (f): Der Maßstab ist gleich, der Kopf ist 3 Einheiten verschoben, bei 300 bis 600 ms Blende sieht man ein kurzes Doppelbild des Kopfes, kaum mehr. Heraus: Die Tafel wechselt von braunem Holz zur beigen Fläche, dazu kommt der Wechsel des Zopfes. Bei (g) fällt auf, dass die Figur beim Gehen von der Seite deutlich kleiner wirkt als die große Rückenfigur davor (gleiche Höhe, aber die Seitenansicht hat die schmalere Silhouette) und dass das Drehen nur ein Wechsel des Bildes ist.'),
    absatz('Pip und Fetzen.','Der Fetzen wird ab 2,6 s im Video gezeichnet fallen gelassen (dort gibt die Plakatfläche an der Stelle (645|408) frei, gemessen an Einzelbildern des Videos); Pip steigt danach auf wie im Spiel (Stelle 80|86, Bild 23,8 x 42,3 Einheiten). Größenverhältnis Pip zu Kind: Pip 42,3 Einheiten hoch, davon 28 sichtbar; das Kind im Video 109 Einheiten (Verhältnis 0,39), die Spielfigur in Spielgröße 30 (1,41). Pips Kopf ist etwa 0,6 mal so hoch wie der Kopf des Kindes im Video; er passt, solange nichts daneben steht. Reihenfolge 3 (in der letzten Sekunde) wirkt am natürlichsten: Das Kind steht, Pip kommt hinzu, danach blendet die Figur über. Reihenfolge 2 lässt das Bild 1,4 s stehen, Reihenfolge 1 lässt Pip erst nach dem Wechsel kommen und wirkt wie ein neuer Auftritt. Pip steht vor dem Kind (nicht verdeckt) und am unteren Rand angeschnitten, wie im Spiel; er bleibt bei 844x390 und im Hochformat sichtbar. Bei „Bewegung reduzieren“ steht Pip sofort da, ohne Fetzen. Für (d) und (e) ist Pip nicht eingebaut: (d) zeigt das Theater von außen, (e) legt eine Abdunklung über die Ebene.'),
    absatz('Ablauf „Wie im Spiel“ (Voreinstellung).','Sieben Schritte, jeder einzeln anzuspringen: 1 Auftritt (Kind läuft von links an den Platz, Pip folgt und steht schräg hinter ihm, beide drehen sich zur Wand), 2 Hinweise (Knopf, die drei Sätze des Orts), 3 die lose Ecke antippen (nötiger Klick, Tab und Enter gehen auch), 4 Einrollen (Figur, Video, Figur; der Fetzen fällt und bleibt liegen), 5 die zwei Zeilen des Orts (Erzählerin, Pip; Weiter mit Tippen, Leertaste oder Enter), 6 Pip bückt sich (PLATZHALTER), 7 klassisches Spiel mit Pip und dem Fetzen, Hinweis „Hier geht das Spiel weiter (Pips Frage)“. Texte aus raeume/plakatwand.js abgeschrieben, ungesprochen.'),
    absatz('Lagekorrektur Standard, Restversatz (messe-diff.py).','Mit Maßstab 0,9899 und +2,5/+3,2 px: Laterne 8,1 px auf 0,05 px (x) und 1,2 auf 0,1 px (y), Rahmen oben 4,3/3,1 px auf 0,14/0,22 px, Wandfugen links 0,1 auf 0,1 px (dort war der Versatz ohnehin klein). Gleich im ersten und im letzten Bild. Restversatz unter 0,25 px auf 1280 px Breite, nicht mehr sichtbar. Die mittlere Grauwert-Abweichung des Wandstreifens links halbiert sich (11,2 auf 5,2), der Rest sind gemalte Unterschiede der Wandfläche.'),
    absatz('Tafel am Ende gemildert.','Die Tafelfläche des letzten Videobilds (ohne den Bereich, in dem das Kind steht) blendet 1,6 s lang aus (mindestens das Dreifache der Blendzeit), der Rest in der Blendzeit. Der Wechsel von braunem Holz zur beigen Fläche wird dadurch zu einem langsamen Aufhellen statt einem Wechsel in 0,3 s. Er bleibt sichtbar, weil Farbe und Maserung der Tafel sich wirklich unterscheiden. Ehrlich: mildert, trägt aber nicht; die Lösung ist ein Endbild, das zur leeren Tafel passt (neues Video).'),
    absatz('Groß gegen Spielgröße.','Groß (Kind 109 Einheiten, deckungsgleich mit dem Video) macht den Wechsel Figur-Video-Figur unauffällig, die Figur füllt die Bühne und Pip steht daneben. Spielgröße (Kind 30 Einheiten, Pip 15) wirkt nach dem Spielbild vertraut, aber der Sprung zum riesigen Video-Kind ist deutlich und Pip springt von 15 auf die 42 Einheiten der Bildfolge des Spiels (Faktor 2,8). Urteil: für diese Szene trägt nur „groß“.'),
    absatz('Pip bückt sich und der Anschluss (Platzhalter).','Platzhalter: Pip (Standbild) neigt sich 30 % nach unten und kippt 16 Grad, der Fetzen verschwindet auf halber Strecke. Anschluss an die Bildfolge des Spiels: Das stehende Pip, auf die Höhe der Bildfolge (42,3 Einheiten) skaliert, deckt sich mit deren erstem Bild zu 92 % (IoU); der Schwerpunkt liegt 0,5 Einheiten (7 px der Zelle) links, deshalb wird nur kurz überblendet. Eine echte Bildfolge „bücken“ muss im letzten Bild gleich wie das erste Bild von pip-fetzen.webp stehen (Zelle 360x640 = 23,8 x 42,3 Einheiten, linke obere Ecke bei x 68,1 / y 72, Fußmitte x 80,5 / y 114,3, Raumbild 1280x714: x 555 / y 514 / 170 x 302 px) und im ersten Bild wie pip.webp (380x620 Standbild, gleiche Fußmitte und Höhe). Einhängen: PIP_BUECKEN in video.js.'),
    absatz('Lauf mit Drehung.','Behelf hart (Wechsel Seitenansicht zu Rückenansicht) und Behelf blenden (260 ms, Stauchen auf halbe Breite) sind umschaltbar. Echte Fassung braucht Bildfolgen Drehung Seite zu Rücken (8 bis 10 Bilder): Mädchen, Junge, Pip. Größe: Das Kind in „groß“ misst 780 px Höhe auf einer 1280 breiten Szene (nur etwa die obere Hälfte, 399 px, liegt im Bild); auf einem iPad (2048 px Bildschirmbreite, die Bühne füllt die Breite, Zuschnitt 1142 px der Szene, Faktor 1,79) 1398 px, sichtbar 714 px. Die Laufstreifen (640 hoch) werden dort 2,2fach, das Standbild (500 hoch) 2,8fach vergrößert: unscharf. Für 1:1 auf dem iPad bräuchte man für „groß“ Quellen von etwa 1280 px Höhe (Zelle 768 x 1280 für Ruhe und Drehung, 592 x 1280 für das Laufen), bei Beschränkung auf den sichtbaren Oberkörper reichen etwa 760 px Höhe. Für Spielgröße (30 Einheiten = 214 px, auf dem iPad 383 px) genügen die vorhandenen 640 px. Pip (groß 42 Einheiten = 302 px, iPad 540 px) braucht die vorhandenen 640 px.'),
    absatz('Messungen am Rechner (Playwright, 18.12.2026).','Video: vom Tippen bis zum ersten bewegten Bild 58 bis 80 ms (Datei vorher geladen), 23,3 bis 24,1 Bilder/s. Animiertes WebP: Bild nach 7 bis 70 ms, Bildrate nicht messbar. Einzelbilder im Canvas: 97 bis 150 ms, genau 12,0 Bilder/s, größter Abstand zwischen zwei Bildschirmbildern 33 bis 50 ms. Chromium unter Playwright kann kein H.264 (MP4 fällt auf den Endzustand zurück, WebM läuft); WebKit spielt MP4. Die Zahl ausgelassener Bilder in WebKit (0 bis 45 von 121) ist unter Playwright nicht verlässlich.'),
    absatz('Nur auf einem echten Gerät klärbar.','Start aus der Berührung und stummes Autoplay auf iOS, Verhalten bei Telefonsperre und Wechsel der App, Hardware-Dekodierung und verpasste Bilder auf schwachen Geräten, Speicherdruck mit den Streifen (92 MB entpackt), Verhalten des Vollbilds und der Adressleiste.'))}

const REIHE=[[1,'1 nach dem Wechsel'],[2,'2 vor dem Wechsel'],[3,'3 letzte Sekunde']];
const REIHE_T={1:'Video endet, Wechsel zur Spielfigur, dann kommt Pip.',2:'Pip kommt, während das letzte Videobild steht, dann der Wechsel.',3:'Pip steigt in der letzten Sekunde des Videos auf (der Fetzen fällt ab dem eingestellten Zeitpunkt).'};
const REGLER=[['x',-40,140,.5,'x'],['y',-20,100,.5,'y'],['k',.5,6,.01,'Maßstab']];
function reglerBauen(){
  const h=$('#regler');h.replaceChildren();
  for(const k of['vor','nach']){
    h.append(el('div',{class:'klein'},el('b',{},k==='vor'?'Figur vorher':'Figur nachher')));
    const g=el('div',{class:'sl'});
    for(const [c,mi,ma,st,n] of REGLER){
      const id='r-'+k+c,i=el('input',{type:'range',id,min:mi,max:ma,step:st,'aria-label':(k==='vor'?'vorher ':'nachher ')+n}),o=el('output',{id:id+'-w'});
      i.addEventListener('input',()=>{FIG[k][c]=+i.value;figStellen();figV.style.opacity=figV.style.opacity;merke()});
      g.append(el('label',{for:id},n),i,o)}
    h.append(g)}
  reglerWerte()}
function reglerWerte(){
  for(const k of['vor','nach'])for(const [c] of REGLER){const i=$('#r-'+k+c);if(!i)continue;i.value=FIG[k][c];$('#r-'+k+c+'-w').textContent=c==='k'?FIG[k][c]+' ('+(FIG[k][c]*30).toFixed(0)+')':FIG[k][c]}}
function binden(){
  reglerBauen();
  chips($('#w-fig'),[['aus','aus'],['vor','nur vorher'],['nach','nur nachher'],['beide','beides']],Z.fig,k=>{Z.fig=k;anwenden()});
  chips($('#w-pip'),[[1,'an'],[0,'aus']],+Z.pip,k=>{Z.pip=!!+k;anwenden()});
  chips($('#w-fetzen'),[[1,'an'],[0,'aus']],+Z.fetzen,k=>{Z.fetzen=!!+k;anwenden()});
  chips($('#w-reihe'),REIHE,Z.reihe,k=>{Z.reihe=+k;$('#reihe-text').textContent=REIHE_T[Z.reihe];anwenden()});
  $('#reihe-text').textContent=REIHE_T[Z.reihe];
  const fz=$('#fz');fz.value=Z.fz;$('#fz-w').textContent=Z.fz+' s';fz.addEventListener('input',()=>{Z.fz=+fz.value;$('#fz-w').textContent=Z.fz+' s';merke()});
  $('#gemessen').addEventListener('click',()=>{FIG.vor=gemessen('vor');FIG.nach=gemessen('nach');figStellen();merke()});
  chips($('#w-s'),[['s',VARIANTEN.s[0]]],Z.v,k=>{Z.v=k;anwenden()});
  chips($('#w-v'),Object.keys(VARIANTEN).filter(k=>k!=='s').map(k=>[k,VARIANTEN[k][0]]),Z.v,k=>{Z.v=k;anwenden()});
  chips($('#w-gr'),[['gross','groß (wie im Video)'],['spiel','Spielgröße']],Z.gr,k=>{Z.gr=k;anwenden()});
  chips($('#w-dreh'),[['hart','hart'],['blende','blenden + stauchen']],Z.dreh,k=>{Z.dreh=k;anwenden()});
  if(window.Spiel)window.Spiel.binden();
  chips($('#w-dauer'),[150,300,600].map(n=>[n,n+' ms']),Z.dauer,k=>{Z.dauer=+k;anwenden()});
  chips($('#w-form'),Object.entries(FORMEN),Z.form,k=>{Z.form=k;anwenden()});
  const q=$('#quelle');q.replaceChildren(...QUELLEN.map(x=>{const o=el('option',{value:x[0]},x[3]);if(x[0]===Z.quelle)o.selected=true;return o}));q.addEventListener('change',()=>{Z.quelle=q.value;anwenden()});
  for(const [id,k] of [['ausg','ausg'],['red','red'],['fehlt','fehlt'],['kalt','kalt']]){const c=$('#'+id);c.checked=Z[k];c.addEventListener('change',()=>{Z[k]=c.checked;anwenden()})}
  $('#los').addEventListener('click',einrollen);
  $('#nochmal').addEventListener('click',()=>anwenden());
  $('#zurueck').addEventListener('click',abbrechen);
  addEventListener('keydown',e=>{if(e.key==='Escape'&&laeuft)abbrechen()});
  $('#ueberlagern').addEventListener('click',()=>{
    const b=$('#ueberlagern');Z.ue=!Z.ue;b.setAttribute('aria-pressed',String(Z.ue));
    if(Z.ue){aufbauen();const i=el('img',{src:'medien/start.jpg',alt:''});clipbox.replaceChildren(i);clipbox.style.opacity='.5'}
    else anwenden()});
  $('#messd').addEventListener('toggle',zeigeMess);
  $('#kopieren').addEventListener('click',async()=>{
    const t=messText();let ok=false;
    try{await navigator.clipboard.writeText(t);ok=true}catch(e){}
    if(!ok){const a=el('textarea',{'aria-hidden':'true'});a.value=t;a.style.cssText='position:fixed;left:-999px';document.body.append(a);a.select();try{ok=document.execCommand('copy')}catch(e){}a.remove()}
    $('#kopiert').textContent=ok?'kopiert':'Kopieren nicht möglich, Text unten markieren'});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&laeuft)logg('Seite verborgen')});
}
binden();befunde();groessen();anwenden();
})();
