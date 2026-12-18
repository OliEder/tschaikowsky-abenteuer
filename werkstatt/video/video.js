"use strict";
/* Werkstatt: Video in der Szene. Übergänge, Auslieferungsformen, Messleiste. Kein HTML-String, nur DOM-Methoden. */
(()=>{
const $=s=>document.querySelector(s);
const el=(tag,attr,...kids)=>{const e=document.createElement(tag);for(const k in attr||{})e.setAttribute(k,attr[k]);for(const c of kids)e.append(c);return e};
const FPS=12,N=61,SW=800,SH=448;           // Einzelbilder: 12 Bilder/s, 61 Bilder, 800x448
const AUSG={s:.9899,tx:2.5,ty:3.2};          // gemessen (messe-versatz.py), Video -> Szene
const VARIANTEN={
  a:['a Harter Schnitt','Szene, Schnitt zum Video, Schnitt zur leeren Szene.'],
  b:['b Überblenden','Video blendet über der Szene ein, am Ende blendet es zur leeren Szene aus.'],
  c:['c Kind tritt ins Bild','Startbild blenden, kurz halten, abspielen, auf dem letzten Bild stehen bleiben, erst bei „Weitergehen“ zur leeren Szene blenden.'],
  d:['d Fenster','Gerahmter Ausschnitt über der Außenansicht des Theaters (Zwischensequenz im Fenster); danach Theater ohne Plakat.'],
  e:['e Abgedunkelt','Rand der Szene dunkel, Video fast bildfüllend in der Mitte, danach leere Szene.']};
const FORMEN={video:'Video',webp:'Animiertes WebP',streifen:'Einzelbilder (Canvas)'};
const QUELLEN=[['mp4-1280','clip-1280.mp4','video/mp4','MP4 H.264 1280'],['mp4-960','clip-960.mp4','video/mp4','MP4 H.264 960'],['webm-1280','clip-1280.webm','video/webm','WebM VP9 1280'],['webm-960','clip-960.webm','video/webm','WebM VP9 960']];
const P=new URLSearchParams(location.search);
const Z={v:VARIANTEN[P.get('v')]?P.get('v'):'a',dauer:+P.get('dauer')||300,form:FORMEN[P.get('form')]?P.get('form'):'video',quelle:QUELLEN.some(q=>q[0]===P.get('quelle'))?P.get('quelle'):'mp4-1280',
  ausg:P.get('ausg')==='1',red:P.get('red')==='1',fehlt:P.get('fehlt')==='1',kalt:P.get('kalt')==='1',ue:false};
const merke=()=>{const u=new URLSearchParams({v:Z.v,dauer:Z.dauer,form:Z.form,quelle:Z.quelle,ausg:+Z.ausg,red:+Z.red,fehlt:+Z.fehlt,kalt:+Z.kalt});try{history.replaceState(null,'','?'+u)}catch(e){}};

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
window.__video={get M(){return M},messText,Z,zustand:()=>({szene:$('#szene').style.opacity,leer:+getComputedStyle($('#leer')).opacity,clip:+getComputedStyle(clipbox).opacity,fenster:+getComputedStyle($('#fenster')).opacity,dunkel:+getComputedStyle($('#dunkel')).opacity,mitte:+getComputedStyle($('#mitte')).opacity,weiter:!$('#weiter').hidden,laeuft,videoElemente:document.querySelectorAll('video').length,spielt:[...document.querySelectorAll('video')].some(v=>!v.paused)}),fertig:()=>!laeuft&&M&&M.ende===true};

/* ---------- Ebenen ---------- */
const buehne=$('#buehne'),clipbox=el('div',{class:'clipbox'}),leer=$('#leer'),szene=$('#szene'),aOhne=$('#aussenOhne'),fenster=$('#fenster'),mitte=$('#mitte'),dunkel=$('#dunkel'),weiter=$('#weiter');
function wirken(e,o,ms){e.style.transition=ms?`opacity ${ms}ms linear`:'none';void e.offsetWidth;e.style.opacity=o}
const warte=ms=>new Promise(r=>setTimeout(r,ms));
const blende=(e,o,ms)=>{wirken(e,o,ms);return warte(ms)};
function host(){return Z.v==='d'?fenster:Z.v==='e'?mitte:$('#hostA')}
function aufbauen(){
  buehne.className='v-'+Z.v;
  const h=host();h.append(clipbox);
  clipbox.classList.toggle('ausg',Z.ausg&&'abc'.includes(Z.v));
  clipbox.style.transform=Z.ausg&&'abc'.includes(Z.v)?Video.ausgleich(AUSG.s,AUSG.tx,AUSG.ty):'';
  clipbox.style.transition='none';clipbox.style.opacity='abc'.includes(Z.v)?'0':'1';
  for(const e of[leer,aOhne,fenster,mitte,dunkel]){e.style.transition='none';e.style.opacity='0'}
  weiter.hidden=true}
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
          const cb=(now,md)=>{zeiten.push(now);if(md.mediaTime>0.001)f();if(!v.ended)v.requestVideoFrameCallback(cb)};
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
  clipbox.style.opacity='abc'.includes(Z.v)?'0':'1';fenster.style.opacity='0';mitte.style.opacity='0';dunkel.style.opacity='0'}
async function einrollen(){
  if(laeuft)return;
  const my=gen,pre=M;laeuft=true;t0=performance.now();M=neuM();
  if(pre&&pre.ladeMs!=null){M.ladeMs=pre.ladeMs;M.extra['Laden']='vor dem Tippen erledigt'}
  $('#los').disabled=true;$('#zurueck').disabled=false;
  const T=Z.dauer,v=Z.v;logg('Tippen');
  try{
    if(reduziert()){logg('Bewegung reduzieren: kein Video, nur Endzustand');await endzustand(my,200);if(!lebt(my))return;return ende(my)}
    if(!F){F=FORMFABRIK[Z.form]();ladeP=F.laden()}
    await ladeP;if(!lebt(my))return;
    if(v==='a'){
      wirken(clipbox,1,0);const r=F.spiele();await r.erst;if(!lebt(my))return;await r.ende;if(!lebt(my))return;
      F.messen();wirken(leer,1,0);wirken(clipbox,0,0)}
    else if(v==='b'){
      const r=F.spiele();wirken(clipbox,1,T);await r.erst;if(!lebt(my))return;await r.ende;if(!lebt(my))return;
      F.messen();wirken(leer,1,0);await blende(clipbox,0,T)}
    else if(v==='c'){
      await blende(clipbox,1,T);if(!lebt(my))return;await warte(600);if(!lebt(my))return;
      const r=F.spiele();await r.erst;if(!lebt(my))return;await r.ende;if(!lebt(my))return;
      F.messen();logg('letztes Bild steht');weiter.hidden=false;weiter.focus({preventScroll:true});
      await new Promise(ok=>{const h=()=>{weiter.removeEventListener('click',h);ok()};weiter.addEventListener('click',h)});if(!lebt(my))return;
      weiter.hidden=true;wirken(leer,1,0);await blende(clipbox,0,T)}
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
    await endzustand(my,300);if(!lebt(my))return;ende(my,true)}}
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
function anwenden(){
  merke();ruecksetzen();M=null;$('#v-text').textContent=VARIANTEN[Z.v][1];
  $('#z-dauer').hidden=Z.v==='a';
  $('#z-quelle').hidden=Z.form!=='video';
  $('#ausg').disabled=!'abc'.includes(Z.v);
  /* nicht kalt: schon vor dem Tippen laden */
  if(!Z.kalt&&!reduziert()){M=neuM();t0=performance.now();F=FORMFABRIK[Z.form]();const my=gen;ladeP=F.laden();ladeP.then(()=>{if(lebt(my))logg('vorgeladen')},e=>{if(lebt(my))logg('Vorladen fehlgeschlagen',e.message)})}
  zeigeMess()}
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
    absatz('Messungen am Rechner (Playwright, 18.12.2026).','Video: vom Tippen bis zum ersten bewegten Bild 58 bis 80 ms (Datei vorher geladen), 23,3 bis 24,1 Bilder/s. Animiertes WebP: Bild nach 7 bis 70 ms, Bildrate nicht messbar. Einzelbilder im Canvas: 97 bis 150 ms, genau 12,0 Bilder/s, größter Abstand zwischen zwei Bildschirmbildern 33 bis 50 ms. Chromium unter Playwright kann kein H.264 (MP4 fällt auf den Endzustand zurück, WebM läuft); WebKit spielt MP4. Die Zahl ausgelassener Bilder in WebKit (0 bis 45 von 121) ist unter Playwright nicht verlässlich.'),
    absatz('Nur auf einem echten Gerät klärbar.','Start aus der Berührung und stummes Autoplay auf iOS, Verhalten bei Telefonsperre und Wechsel der App, Hardware-Dekodierung und verpasste Bilder auf schwachen Geräten, Speicherdruck mit den Streifen (92 MB entpackt), Verhalten des Vollbilds und der Adressleiste.'))}

function binden(){
  chips($('#w-v'),Object.keys(VARIANTEN).map(k=>[k,VARIANTEN[k][0]]),Z.v,k=>{Z.v=k;anwenden()});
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
