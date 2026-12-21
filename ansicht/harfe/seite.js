"use strict";
/* Oberfläche „Harfe stimmen über die Spannung“ (Werkstatt werkstatt/harfe/ und Spiel ansicht/raetsel/harfe.js). Reine Teile: rein.js (Objekt Harfe), Klang: ton.js (HarfeTon).
   Kein HTML als Text: alles über createElement(NS) und textContent. Die Seite sucht ihre Elemente über die id im Behälter (HarfeSeite.erzeuge(wurzel, opt)); Elemente, die der Behälter nicht hat
   (die Schublade mit den Einstellungen der Werkstatt, die Wahl der Weise), bekommen eine lose Attrappe, die alles annimmt.
   Ablauf: Start immer mit dem Lichtzeichner (Lissajous-Figur aus Saite und Stimmgabel); die Messlatte (Skala, Worte, Zahlen) wird angeboten, wenn das Kind nicht weiterkommt;
   wer zügig ohne Messlatte stimmt, darf „nach Gehör“ versuchen. Papier-Reiter auf den Saiten zeigen „gestimmt“.
   HarfeSeite.erzeuge(wurzel, opt): opt.bilder (Pfad zu img/), opt.audio (Pfad zu audio/spiel/), opt.suche (Einstellungen wie die Adresse der Werkstatt, Standard: leer im Spiel, location.search in der Werkstatt),
   opt.werkstatt (true: schreibt die Einstellungen in die Adresse), opt.speicher ({lies,schreib,loesch} für die Freischaltung „nach Gehör“ und die einmal gezeigten Wissenssätze), opt.stumm() (true: kein Ton),
   opt.beiFertig({zuegig}) (alle Saiten sind gestimmt). Rückgabe: Prüfzugang für die Browser-Tests und zerstoeren().
   Enthält auf oberster Ebene: HarfeSeite.
   Beim Laden: nichts; nur Deklarationen. */
const HarfeSeite=(()=>{
function erzeuge(wurzel,opt){
  opt=opt||{};
  const lose={},weg=[],lausche=(ziel,art,fn,o)=>{ziel.addEventListener(art,fn,o);weg.push(()=>ziel.removeEventListener(art,fn,o))};
  let tot=false;

  const H=Harfe, NS='http://www.w3.org/2000/svg';
  const $=id=>wurzel.querySelector('#'+id)||lose[id]||(lose[id]=document.createElement('div'));
  const sv=(n,a,p,t)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);if(t!=null)e.textContent=t;return e};
  const ht=(n,a,p,t)=>{const e=document.createElement(n);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);if(t!=null)e.textContent=t;return e};
  const svg=$('harfe'), T=HarfeTon.neu(opt.kontext||null,{basis:opt.audio||'../../audio/spiel/',stumm:opt.stumm});
  const mq=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
  const ruhig=()=>mq.matches;
  /* Speicher der Werkstatt (nur dieser Browser): „nach Gehör“ freigeschaltet, zuletzt gewählte Weise; Wissenssätze einmal gesehen */
  const KEY='nuss-harfe-stufen', KEY_WISSEN='nuss-harfe-wissen';
  const sp=opt.speicher||{lies:k=>{try{return localStorage.getItem(k)}catch(e){return null}},schreib:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},loesch:k=>{try{localStorage.removeItem(k)}catch(e){}}};
  let stand=H.standLesen(sp.lies(KEY));
  const roh=new URLSearchParams(opt.suche!==undefined?opt.suche:location.search);
  if(!roh.has('modus')&&stand.zuletzt==='gehoer')roh.set('modus','gehoer');
  let w=H.werteLesen('?'+roh.toString());
  if(w.modus==='gehoer'&&!H.gehoerFrei(stand,w)){roh.delete('modus');w=H.werteLesen('?'+roh.toString())}
  let wissen=(()=>{try{return JSON.parse(sp.lies(KEY_WISSEN)||'{}')||{}}catch(e){return{}}})();
  let S=[], sel=0, halt=null, fertig=false, refVoice=null, refFuer=-1, rafId=0, letzt=0, sprechNr=0, warnAn=false, namen={};
  let latteAn=w.modus==='latte', latteBenutzt=latteAn, aktionen=0, angebotOffen=false, frageOffen=false, sonder=null, hupfe=0, probe=null, dlg='start', notizWarte=0;
  let skalaZeiger=null, skalaZone=null, skalaNote=null, wellenG=null, gabelG=null, wellenAus=false, phone=false, uhrVersatz=0;
  const lz={theta:0,rate:0,zerfliesst:0,zustand:'weit',richtung:null,kl:0};
  const TAU_VIS=1800;                                  // Abklingen der sichtbaren Schwingung (ms)
  const A0=13;                                         // sichtbare Schwingweite bei s = 1 (Bildpunkte)
  const BW=1280, BH=714, IMG=opt.bilder||'../../img/', SK=.55;     // Bildgröße; Maßstab des Stimmschlüssels (Bild 480 x 267, Drehpunkt 39,2 / 136,7)
  /* Messpunkte im Bild (Bildpunkte): Saitenanfang unter dem Knopf, Öse unten, Mitte des Knopfs */
  const PUNKTE=[{x1:372,y1:392,x2:375,y2:638,kx:372,ky:347},{x1:572,y1:355,x2:575,y2:638,kx:572,ky:312},{x1:786,y1:355,x2:785,y2:638,kx:786,ky:312},{x1:990,y1:380,x2:993,y2:638,kx:990,ky:335}];
  const U_REITER=.34;                                  // Lage des Papier-Reiters auf der Saite (Anteil der Länge von oben)
  const jetztMs=()=>performance.now()+uhrVersatz;
  const figurAn=()=>w.modus!=='gehoer';
  const tolC=sa=>H.tolCent(sa.f0,w.tolHz);              // Zielbereich der Probe je Saite: erlaubte Drift in Hz als Cent (bei 0,1 Hz: c 0,66, e 0,53, g 0,44, c′ 0,33 Cent)
  const tolL=sa=>Math.max(tolC(sa),4);                  // Zielfeld der Messlatte: mindestens 4 Cent (feiner kann man mit Halten und der Skala nicht zielen; die Probe ist strenger)
  const autoBewertung=()=>latteAn&&figurAn()&&!w.latteBest;   // mit Messlatte gilt die Saite beim Loslassen im Feld als gestimmt; sonst erst nach der Bestätigung (Probe)
  const hellDb=s=>14*H.schrill(s)-8*H.durchhang(s);
  const freq=sa=>H.frequenz(sa.f0,sa.s);
  const STERN=null;

  /* ---- Zeichnung: das Bild, Wellenfenster, Stimmgabel ---- */
  function zeichneRahmen(){
    sv('image',{href:IMG+'szenen/harfe-nah.jpg',x:0,y:0,width:BW,height:BH,preserveAspectRatio:'none'},svg);
    // Wellenbild (nur auf Wunsch, zum Vergleich): Welle der Saite (gold) über der Welle der Stimmgabel (blau)
    wellenG=sv('g',{id:'wellen'},svg);
    wellenG.rahmen=sv('rect',{x:330,y:650,width:700,height:56,rx:10,fill:'#1b0f08',opacity:.92,stroke:'#e0a82e','stroke-width':3},wellenG);
    wellenG.gabel=sv('path',{fill:'none',stroke:'#8fd4ff','stroke-width':6,'stroke-linejoin':'round'},wellenG);
    wellenG.saite=sv('path',{fill:'none',stroke:'#ffd36b','stroke-width':3.6,'stroke-linejoin':'round'},wellenG);
    sv('text',{x:344,y:674,'font-size':23,'font-weight':700,fill:'#ffd36b'},wellenG,'Saite');
    sv('text',{x:344,y:698,'font-size':23,'font-weight':700,fill:'#8fd4ff'},wellenG,'Gabel');
    // ruhende Stimmgabel links im dunklen Bereich; anschlagen: tippen, sie schwingt leicht
    gabelG=sv('g',{id:'gabelbild',role:'button',tabindex:0,'aria-label':'Stimmgabel anschlagen',style:'cursor:pointer'},svg);
    gabelG.glanz=sv('ellipse',{cx:236,cy:490,rx:60,ry:150,fill:'#bfe6ff',opacity:0,filter:'url(#weichRund)'},gabelG);
    gabelG.bild=sv('g',{},gabelG);
    sv('image',{href:IMG+'gegenstaende/stimmgabel.webp',x:205,y:352,width:62,height:272},gabelG.bild);
    sv('rect',{x:190,y:340,width:92,height:300,fill:'transparent'},gabelG);
    gabelG.addEventListener('pointerdown',ev=>{ev.preventDefault();referenz(sel,'gabel')});
    gabelG.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();ev.stopPropagation();referenz(sel,'gabel')}});
  }
  function zeichneGabel(dt,t){
    if(!gabelG)return false;
    const a=pegel(refVoice&&refVoice.art==='gabel'?refVoice:null,3.2), ruhigAn=ruhig();
    const w0=ruhigAn?0:2.4*a*Math.sin(2*Math.PI*9*t/1000);
    gabelG.bild.setAttribute('transform','rotate('+w0.toFixed(2)+' 236 624)');
    gabelG.glanz.setAttribute('opacity',(a*.45).toFixed(3));
    return a>.02;
  }
  function zeichneWellen(){
    if(!wellenG)return;
    wellenG.setAttribute('display',w.wellen&&!wellenAus?'':'none');
    const sa=S[sel];if(!w.wellen||wellenAus||!sa)return;
    const ziel=H.imZiel(H.cent(sa.s),tolC(sa)), N=H.WELLEN_N, per=ziel?N:H.wellenPerioden(sa.s);
    const x0=470,x1=1010,ym=678,amp=17,P=140;
    const pf=p=>{let d='';for(let k=0;k<=P;k++){const t=k/P;d+=(k?'L':'M')+(x0+(x1-x0)*t).toFixed(1)+' '+(ym-amp*Math.sin(2*Math.PI*p*t)).toFixed(1)}return d};
    wellenG.saite.setAttribute('d',pf(per));wellenG.gabel.setAttribute('d',pf(N));
    wellenG.gabel.setAttribute('display',ziel?'none':'');
    wellenG.saite.setAttribute('stroke',ziel?'#fff1a8':'#ffd36b');wellenG.saite.setAttribute('stroke-width',ziel?6:3.6);
    wellenG.rahmen.setAttribute('stroke',ziel?'#7dffb4':'#e0a82e');
  }

  /* ---- Saiten, Knöpfe, Papier-Reiter, Stimmschlüssel ---- */
  function baue(){
    while(svg.lastChild)svg.removeChild(svg.lastChild);
    zeichneRahmen();
    const liste=H.saiten(w.n,w.kammer), start=H.startSpannungen(w.start,liste.length,w.max,false);
    namen=H.notenNamen(liste.map(e=>e.id));
    const breite=[4.2,3.8,3.4,3.0];
    S=liste.map((e,i)=>{
      const P=PUNKTE[i], g=sv('g',{class:'saite',role:'radio',tabindex:0,'aria-checked':'false'},svg);
      const sa={i,id:e.id,midi:e.midi,f0:e.f0,s:start[i],ok:false,P,g,amp:0,tPluck:0,ph:0,zph:0,wAnz:H.schluesselWinkel(start[i]),voice:null,ang:H.angebotNeu(),zeitS:null,reiter:{z:'oben',t0:0}};
      sa.ghostA=sv('path',{fill:'none',stroke:'#ffe9b0','stroke-width':2.4,opacity:.45,display:'none'},g);
      sa.ghostB=sv('path',{fill:'none',stroke:'#ffe9b0','stroke-width':2.4,opacity:.45,display:'none'},g);
      sa.halo=sv('path',{fill:'none',stroke:'#140a05','stroke-width':breite[i]+4.5,'stroke-linecap':'round','stroke-linejoin':'round',opacity:.6},g);
      sa.pfad=sv('path',{fill:'none',stroke:'#ffeec4','stroke-width':breite[i],'stroke-linecap':'round','stroke-linejoin':'round'},g);
      // Papier-Reiter: kleiner gefalteter Papierstreifen, der rittlings auf der Saite sitzt
      sa.reiterG=sv('g',{class:'reiter'},g);
      sa.reiterK=sv('g',{},sa.reiterG);
      sv('rect',{x:-19,y:-7,width:38,height:20,rx:3,fill:'#000',opacity:.28,transform:'translate(3 4)'},sa.reiterK);
      sv('rect',{x:-19,y:-9,width:38,height:20,rx:3,fill:'#fffaf0',stroke:'#5d4b2a','stroke-width':3,'stroke-linejoin':'round'},sa.reiterK);
      sv('path',{d:'M0 -9 L0 11',stroke:'#b9a877','stroke-width':3},sa.reiterK);
      sv('path',{d:'M-19 -9 L-8 11M19 -9 L8 11',stroke:'#d9ccaa','stroke-width':2},sa.reiterK);
      // Markierungen am Knopf: Auswahl (kühler Ring), im Zielbereich der Messlatte oder gestimmt (dezenter grüner Ring)
      sa.glanz=sv('circle',{cx:P.kx,cy:P.ky,r:58,fill:'none',stroke:'#35e08a','stroke-width':14,opacity:0,filter:'url(#weichRund)'},g);
      sa.gruen=sv('circle',{cx:P.kx,cy:P.ky,r:54,fill:'none',stroke:'#2fe28a','stroke-width':6,opacity:0},g);
      sa.rahmenDunkel=sv('circle',{cx:P.kx,cy:P.ky,r:62,fill:'none',stroke:'#08202e','stroke-width':12,opacity:0},g);
      sa.rahmen=sv('circle',{class:'rahmen',cx:P.kx,cy:P.ky,r:62,fill:'#bfeeff','fill-opacity':0,stroke:'#6ee7ff','stroke-width':6,opacity:0},g);
      sa.name=sv('text',{x:P.kx+56,y:P.ky+12,'font-size':34,'font-weight':800,fill:'#fff3c0',stroke:'#2b1a08','stroke-width':6,'paint-order':'stroke','pointer-events':'none'},g,namen[e.id]);
      // Trefferflächen: Saite (breit) und Knopf
      sv('rect',{x:P.x1-42,y:P.y1-10,width:84,height:P.y2-P.y1+30,fill:'transparent'},g);
      sv('circle',{cx:P.kx,cy:P.ky,r:62,fill:'transparent'},g);
      g.addEventListener('pointerdown',ev=>{ev.preventDefault();waehle(i,true);g.focus({preventScroll:true});zupfen(i,figurAn()&&w.auto===2?'gabel':null)});
      g.addEventListener('focus',()=>waehle(i,false));
      return sa;
    });
    // Stimmschlüssel (Bild): Drehpunkt auf dem Knopf der gewählten Saite, dreht mit der Spannung
    const k=sv('g',{id:'schluessel','pointer-events':'none'},svg);
    sv('image',{href:IMG+'gegenstaende/stimmschluessel.webp',x:(-39.2*SK).toFixed(1),y:(-136.7*SK).toFixed(1),width:480*SK,height:267*SK,style:'filter:drop-shadow(0 4px 5px #000b)'},k);
    sel=H.klemme(sel,0,S.length-1);
    S.forEach(a=>{aktualisiereAria(a)});
    waehle(sel,false);zeichneAlles(0);layout();
  }

  function zeichneSaite(sa,dt){
    const s=sa.s, N=22, P=sa.P;
    const rv=ruhig();
    sa.amp=sa.tPluck?Math.exp(-(jetztMs()-sa.tPluck)/TAU_VIS):0;if(sa.amp<.02)sa.amp=0;
    if(!rv&&sa.amp>0)sa.ph+=2*Math.PI*H.schwingFrequenz(s)*dt;
    if(!rv&&H.zittern(s)>0)sa.zph+=2*Math.PI*21*dt;
    const sag=H.durchhang(s)*30, ampPx=sa.amp*A0*H.schwingAmplitude(s), zit=H.zittern(s)*4.6;
    const zc=rv?1:Math.cos(sa.zph), vc=rv?0:Math.cos(sa.ph);
    const pt=(u,vib)=>{const e=Math.sin(Math.PI*u);return[P.x1+(P.x2-P.x1)*u+sag*(e+.25*Math.sin(2*Math.PI*u))+vib*e+zit*Math.sin(2*Math.PI*6*u)*zc,P.y1+u*(P.y2-P.y1)]};
    const bau=(vib)=>{let d='';for(let k=0;k<=N;k++){const p=pt(k/N,vib);d+=(k?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)}return d};
    const d=bau(ampPx*vc);
    sa.pfad.setAttribute('d',d);sa.halo.setAttribute('d',d);
    if(rv&&ampPx>.6){sa.ghostA.setAttribute('d',bau(ampPx));sa.ghostB.setAttribute('d',bau(-ampPx));sa.ghostA.setAttribute('display','');sa.ghostB.setAttribute('display','')}
    else{sa.ghostA.setAttribute('display','none');sa.ghostB.setAttribute('display','none')}
    // Papier-Reiter: sitzt auf der Saite, zittert, wenn der Ton fast stimmt und die Gabel klingt, hüpft herunter, wenn sie stimmt
    const rp=pt(U_REITER,ampPx*vc), rz=sa.reiter, fall=(P.y2-5)-rp[1];
    let dx=0,dy=0,rot=0;
    if(rz.z==='huepft'){const h=H.reiterHupf((jetztMs()-rz.t0)/1000,fall);if(rv){dx=h.fertig?30:0;dy=h.fertig?fall:0;rot=h.fertig?80:0}else{dx=h.dx;dy=h.dy;rot=h.rot}if(h.fertig)rz.z='unten'}
    else if(rz.z==='unten'){dx=30;dy=fall;rot=80}
    else if(probe&&probe.i===sa.i&&!rv){const a=probe.zittern*Math.min(1,(jetztMs()-probe.t0)/500);dx=3*a*Math.sin(jetztMs()/1000*2*Math.PI*21);dy=-2*a*Math.abs(Math.sin(jetztMs()/1000*2*Math.PI*17))}   // nur während der Probe, nie beim Stimmen
    sa.reiterG.setAttribute('transform','translate('+(rp[0]+dx).toFixed(1)+' '+(rp[1]+dy).toFixed(1)+')');
    sa.reiterK.setAttribute('transform','rotate('+rot.toFixed(1)+')');
    // Schlüsselwinkel (weich nachgeführt)
    const ziel=H.schluesselWinkel(s);
    if(rv||Math.abs(sa.wAnz-ziel)<.05)sa.wAnz=ziel;else sa.wAnz+=(ziel-sa.wAnz)*Math.min(1,dt*14);
    const imZ=latteAn&&sa.i===sel&&H.imZiel(H.cent(s),tolL(sa));
    sa.glanz.setAttribute('opacity',imZ?.9:0);sa.gruen.setAttribute('opacity',imZ||sa.ok?1:0);
    sa.g.setAttribute('aria-checked',sa.i===sel?'true':'false');
    const ist=sa.i===sel;
    sa.rahmen.setAttribute('opacity',ist?1:0);sa.rahmenDunkel.setAttribute('opacity',ist?.65:0);
    sa.rahmen.setAttribute('fill-opacity',ist?.14:0);
  }
  const pegel=(v,tau)=>{if(!v||!T.ctx)return 0;const t=T.jetzt();if(t>=v.ende)return 0;return Math.exp(-Math.max(0,t-v.t0)/tau)};
  const tauVon=v=>!v?1:v.art==='gabel'?3.2:v.art==='harfe'?7:v.klang==='sample'?.5:3;
  const forkKlingt=sa=>refFuer===sa.i&&refVoice&&refVoice.art!=='harfe'&&pegel(refVoice,tauVon(refVoice))>.08;
  const beideKlingen=sa=>sa.voice&&forkKlingt(sa)?Math.sqrt(pegel(sa.voice,tauVon(sa.voice))*pegel(refVoice,tauVon(refVoice))):0;

  /* ---- Lichtzeichner: Lissajous-Figur aus Saite (waagerecht) und Stimmgabel (senkrecht) ---- */
  const cv=$('licht');let cx2=null,cvPx=0;
  function zeichneLicht(dt,now){
    const sa=S[sel];if(!sa||!figurAn()||!cv.width)return false;
    if(!cx2)cx2=cv.getContext('2d');
    const c=cx2, Sz=cv.width, m=Sz/2, Rr=.455*Sz, R=.3*Sz, rv=ruhig();
    const delta=H.drift(freq(sa),sa.f0), da=H.driftAnzeige(delta,w.driftMax), kl=H.klemme(beideKlingen(sa)*3,0,1);
    const zustand=H.figurZustand(delta,w.tolHz,w.driftMax);
    lz.rate=da.rate;lz.zerfliesst=da.zerfliesst;lz.zustand=zustand;lz.richtung=H.drehrichtung(delta);lz.kl=kl;
    if(!rv&&dt>0)lz.theta+=2*Math.PI*da.rate*dt;
    const phi=H.figurPhi(rv?0:lz.theta);
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,Sz,Sz);
    c.fillStyle='#0c0705';c.fillRect(0,0,Sz,Sz);
    // Gitter
    c.strokeStyle='rgba(224,168,46,.13)';c.lineWidth=1;
    for(let k=-3;k<=3;k++){c.beginPath();c.moveTo(m+k*R/3,m-Rr);c.lineTo(m+k*R/3,m+Rr);c.moveTo(m-Rr,m+k*R/3);c.lineTo(m+Rr,m+k*R/3);c.stroke()}
    // Ring mit Marken (Phase der Drift: ein heller Läufer läuft rechts herum, wenn die Saite zu hoch ist, links herum, wenn sie zu tief ist)
    c.strokeStyle=zustand==='steht'&&kl>.05?'rgba(255,241,168,.75)':'rgba(224,168,46,.4)';c.lineWidth=Sz*.012;
    c.beginPath();c.arc(m,m,Rr,0,2*Math.PI);c.stroke();
    c.lineWidth=Sz*.008;
    for(let k=0;k<12;k++){const a=k*Math.PI/6, r1=Rr*(k%3?1.03:1.07);c.beginPath();c.moveTo(m+Rr*.97*Math.sin(a),m-Rr*.97*Math.cos(a));c.lineTo(m+r1*Math.sin(a),m-r1*Math.cos(a));c.stroke()}
    const hell=kl>.02?H.klemme(.25+kl*.75,0,1):.22;
    const punkte=(p,Rf)=>{c.beginPath();const pts=H.lissajousPunkte(p,160);pts.forEach((q,k)=>{const x=m+Rf*q[0],y=m-Rf*q[1];if(k)c.lineTo(x,y);else c.moveTo(x,y)})};
    c.lineCap='round';c.lineJoin='round';
    if(kl>.02&&!rv){
      // Figur(en): bei großem Abstand „zerfließt“ sie zu einem flimmernden Rechteck (viele Phasen übereinander)
      const K=1+Math.round(da.zerfliesst*11);
      c.shadowColor='#ffcf5a';c.shadowBlur=Sz*.04;c.lineWidth=Sz*.016;
      for(let k=0;k<K;k++){
        const off=K>1?((k+.5)/K-.5)*2*Math.PI*da.zerfliesst+(da.zerfliesst>.5?Math.sin(now/90+k)*.15:0):0;
        c.strokeStyle='rgba(255,226,140,'+(hell*(K>1?.42:.95)).toFixed(3)+')';punkte(phi+off,R);c.stroke();
      }
      c.shadowBlur=0;
      if(da.zerfliesst<.6){
        // Lichtpunkt mit Schweif läuft über die Figur
        const th=2*Math.PI*.8*now/1000;
        for(let k=0;k<26;k++){const t1=th-k*.07,t2=th-(k+1)*.07, a=(1-k/26);
          c.strokeStyle='rgba(255,252,225,'+(a*.9*hell).toFixed(3)+')';c.lineWidth=Sz*.018*a+1;c.beginPath();c.moveTo(m+R*Math.sin(t1),m-R*Math.sin(t1+phi));c.lineTo(m+R*Math.sin(t2),m-R*Math.sin(t2+phi));c.stroke()}
        c.fillStyle='#fffbe8';c.shadowColor='#fff';c.shadowBlur=Sz*.05;c.beginPath();c.arc(m+R*Math.sin(th),m-R*Math.sin(th+phi),Sz*.022,0,2*Math.PI);c.fill();c.shadowBlur=0;
      }
      // Läufer am Ring: Richtung und Tempo der Drift
      if(Math.abs(da.rate)>.02){
        const sg=Math.sign(da.rate), th=lz.theta;
        for(let k=0;k<22;k++){const a=th-sg*k*.045;c.strokeStyle='rgba(255,226,140,'+((1-k/22)*.8*hell).toFixed(3)+')';c.lineWidth=Sz*.02*(1-k/30);c.beginPath();c.moveTo(m+Rr*Math.sin(a),m-Rr*Math.cos(a));const b=th-sg*(k+1)*.045;c.lineTo(m+Rr*Math.sin(b),m-Rr*Math.cos(b));c.stroke()}
        c.fillStyle='#fff';c.shadowColor='#ffd36b';c.shadowBlur=Sz*.05;c.beginPath();c.arc(m+Rr*Math.sin(th),m-Rr*Math.cos(th),Sz*.026,0,2*Math.PI);c.fill();c.shadowBlur=0;
      }else{c.fillStyle='rgba(255,255,255,.9)';c.beginPath();c.arc(m+Rr*Math.sin(lz.theta),m-Rr*Math.cos(lz.theta),Sz*.022,0,2*Math.PI);c.fill()}
    }else if(kl>.02&&rv){
      // Bewegung reduzieren: drei ruhige Zustände (weit, nah, steht) mit Pfeil der Drehrichtung
      c.lineWidth=Sz*.016;c.strokeStyle='rgba(255,226,140,'+hell.toFixed(2)+')';
      if(zustand==='weit'){for(let k=0;k<9;k++){c.strokeStyle='rgba(255,226,140,'+(hell*.3).toFixed(2)+')';punkte(H.PHI_RUHE+(k/9-.5)*2*Math.PI,R);c.stroke()}}
      else{punkte(H.PHI_RUHE,R);c.stroke()}
      if(zustand!=='steht'){
        const sg=lz.richtung==='links'?-1:1, a0=-Math.PI/2-sg*.7, a1=-Math.PI/2+sg*.7;
        c.strokeStyle='#fff';c.lineWidth=Sz*.03;c.beginPath();c.arc(m,m,Rr,a0,a1,sg<0);c.stroke();
        const ex=m+Rr*Math.cos(a1), ey=m+Rr*Math.sin(a1), tx=-Math.sin(a1)*sg, ty=Math.cos(a1)*sg, q=Sz*.06;
        c.fillStyle='#fff';c.beginPath();c.moveTo(ex+tx*q,ey+ty*q);c.lineTo(ex-ty*q*.7,ey+tx*q*.7);c.lineTo(ex+ty*q*.7,ey-tx*q*.7);c.closePath();c.fill();
      }else{c.strokeStyle='#7dffb4';c.lineWidth=Sz*.02;c.beginPath();c.arc(m,m,Rr,0,2*Math.PI);c.stroke()}
    }else{
      // es klingt nichts: die Figur ruht gedämpft
      c.lineWidth=Sz*.012;c.strokeStyle='rgba(255,226,140,.2)';punkte(H.PHI_RUHE,R);c.stroke();
    }
    $('lichtrahmen').setAttribute('aria-label','Lichtzeichner: '+(kl<=.02?'es klingt gerade nichts':zustand==='steht'?'die Figur steht still':zustand==='nah'?'die Figur wandert langsam':'die Figur ist weit weg und zerfließt'));
    return kl>.02||Math.abs(lz.rate)>.02;
  }

  function zeichneAlles(dt){
    let aktiv=false;const jetzt=jetztMs();
    for(const sa of S){
      zeichneSaite(sa,dt);
      if(sa.amp>0||H.zittern(sa.s)>0&&!ruhig()||sa.reiter.z==='huepft'||Math.abs(sa.wAnz-H.schluesselWinkel(sa.s))>.05)aktiv=true;
      // gestimmt und die Gabel klingt: der Reiter hüpft herunter
      if(!sa.ok&&sa.reiter.z!=='oben')sa.reiter={z:'oben',t0:0};
    }
    const sa=S[sel];
    if(sa)$('schluessel').setAttribute('transform','translate('+sa.P.kx+' '+sa.P.ky+') rotate('+sa.wAnz.toFixed(1)+')');
    if(zeichneGabel(dt,jetzt))aktiv=true;
    if(zeichneLicht(dt,jetzt))aktiv=true;
    zeichneSkala();zeichneWellen();zahlenAktualisieren();
    if(halt)aktiv=true;
    return aktiv;
  }
  function schleife(now){
    rafId=0;if(tot)return;const dt=letzt?Math.min(.1,(now-letzt)/1000):.016;letzt=now;
    if(halt){
      const sa=S[halt.i],el=(jetztMs()-halt.t0)/1000;
      if(el>=H.HALTE_SCHWELLE){
        const s=H.haltenSchritt(sa.s,halt.r,halt.tLast-H.HALTE_SCHWELLE,el-halt.tLast,{...w,nah:latteAn?w.nah:0,tol:tolL(sa)});halt.tLast=el;
        if(s!==sa.s){sa.s=s;aenderung(sa)}
        // Saite und Gabel klingen von selbst, solange man hält (und werden erneuert, wenn sie verklingen)
        if(w.auto&&(!halt.geklungen||jetztMs()-halt.tKlang>2500&&(beideKlingen(sa)<.3&&w.auto===2||pegel(sa.voice,tauVon(sa.voice))<.3))){halt.geklungen=true;halt.tKlang=jetztMs();zupfen(halt.i,w.auto===2?'gabel':null,true)}
      }
    }
    if(probe&&jetztMs()-probe.t0>=PROBE_MS)probeAuswerten();
    const aktiv=zeichneAlles(dt);
    messwerte();
    if(aktiv||halt||probe)anstossen();else if(!rafId)letzt=0;
  }
  const anstossen=()=>{if(!rafId&&!tot)rafId=requestAnimationFrame(schleife)};

  /* ---- Papier-Reiter und Wissenssätze ---- */
  function reiterErfolg(sa){
    hupfe++;
    const n=(wissen.hupfe||0)+1;wissen.hupfe=n;sp.schreib(KEY_WISSEN,JSON.stringify(wissen));
    notieren('reiter');if(figurAn())notieren('lichtzeichner');
    const text=n===1?H.TEXTE.reiterErstes:n===2?H.WISSEN_LISSAJOUS:n===3?H.WISSEN_RESONANZ:null;
    if(text)sonderSetzen(text,7000,3600);
  }
  /* Notizbuch: kleine Meldung „Notiert“, jeder Eintrag einmal (die Probe merkt es sich im Speicher der Werkstatt) */
  function notieren(key){
    wissen.notiert=wissen.notiert||{};if(wissen.notiert[key])return;wissen.notiert[key]=true;sp.schreib(KEY_WISSEN,JSON.stringify(wissen));
    const e=H.NOTIZBUCH[key], el=$('notiert'), warte=notizWarte;notizWarte+=3800;
    setTimeout(()=>{el.textContent='Notiert: '+e.titel;el.hidden=false;setTimeout(()=>{el.hidden=true;notizWarte=Math.max(0,notizWarte-3800)},3400)},warte);
  }
  function sonderSetzen(text,ms,verzoegerung){
    setTimeout(()=>{sonder={text,bis:jetztMs()+ms};sprechAktualisieren();setTimeout(()=>{if(sonder&&jetztMs()>=sonder.bis-50){sonder=null;sprechAktualisieren()}},ms+100)},verzoegerung||0);
  }

  /* ---- Bedienung ---- */
  function waehle(i,sage){
    sel=i;S.forEach(a=>{a.g.setAttribute('aria-checked',a.i===i?'true':'false')});
    if(sage)meldung(ansageText(S[i]));
    pruefeWarnung();zeichneAlles(0);anstossen();messwerte();sprechAktualisieren();
  }
  function ansageText(sa){return H.ansage(sa.i+1,S.length,sa.ok)}
  function aktualisiereAria(sa){sa.g.setAttribute('aria-label',ansageText(sa))}
  function meldung(t){$('ansage').textContent=t}
  function pruefeWarnung(){
    const sa=S[sel],an=!!sa&&H.zustand(sa.s)==='zu_straff';
    if(an!==warnAn){warnAn=an;$('warn').textContent=an?H.TEXTE.warnung:''}
  }
  function aenderung(sa){
    if(sa.voice&&T.ctx&&T.jetzt()<sa.voice.ende){sa.voice.setzeF(freq(sa));sa.voice.setzeHell(hellDb(sa.s))}
    if(sa.i===sel){pruefeWarnung();sprechAktualisieren()}
    anstossen();
  }
  /* Mit Messlatte (ohne „auch bestätigen“) gilt die Saite beim Loslassen im Feld als gestimmt; sonst ändert sich beim Stimmen nichts: erst die Bestätigung bringt die Probe. */
  function pruefe(i,immer){
    const sa=S[i];
    if(autoBewertung()){
      const ok=H.gestimmt(sa.s,tolL(sa));
      if(ok!==sa.ok)setzeOk(sa,ok);
    }
    if(immer&&!autoBewertung())bestaetigen();
    aktualisiereAria(sa);
    zeichneAlles(0);anstossen();sprechAktualisieren();
  }
  function setzeOk(sa,ok){
    const war=sa.ok;sa.ok=ok;aktualisiereAria(sa);
    if(ok&&!war){sa.zeitS=sa.ang.t0==null?0:(jetztMs()-sa.ang.t0)/1000;angebotOffen=false;if(sa.i===sel||true){sa.reiter={z:'huepft',t0:jetztMs()};reiterErfolg(sa)}}
    if(!ok&&war){sa.zeitS=null;sa.reiter={z:'oben',t0:0}}
    meldung(ansageText(sa));
    const alle=S.every(a=>a.ok);
    if(alle&&!fertig){fertig=true;rundeFertig()}
    else if(!alle&&fertig){fertig=false;frageOffen=false}
  }
  /* Die Bestätigung: „Die Saite stimmt!“ Der Instrumentenbauer schlägt die Gabel an (Saite und Gabel klingen), der Papierreiter zittert, die Probe dauert eine gute Sekunde. */
  const PROBE_MS=1700;
  function bestaetigen(){
    if(probe||fertig||halt)return;
    const sa=S[sel];if(!sa||sa.ok)return;
    zupfen(sel,'gabel',true);
    const dh=Math.abs(H.drift(freq(sa),sa.f0)), ok=dh<=w.tolHz;
    probe={i:sel,t0:jetztMs(),ok,zittern:ok?1:(dh<=6*w.tolHz?.3*H.klemme(1-dh/(6*w.tolHz),0,1):0)};   // stimmt es nicht, zittert der Reiter nur schwach oder bleibt sitzen
    sonder=null;sonderSetzen(H.TEXTE.probe.start,PROBE_MS,0);
    anstossen();
  }
  function probeAuswerten(){
    const p=probe;probe=null;const sa=S[p.i];
    if(p.ok){setzeOk(sa,true);sonderSetzen(H.TEXTE.probe.gestimmt,3500,0)}
    else{H.angebotFalsch(sa.ang,jetztMs());sonderSetzen(w.modus==='gehoer'?H.TEXTE.probe.nochGehoer:H.TEXTE.probe.noch,5000,0)}
    sprechAktualisieren();zeichneAlles(0);anstossen();
  }
  function zupfen(i,mitRef,ohnePruefen){
    const sa=S[i];T.entsperren();T.laden();
    if(sa.voice)sa.voice.halt();
    const t0=T.ctx?T.ctx.currentTime+.03:undefined;
    sa.voice=T.saite(freq(sa),{klang:w.klang,hellDb:hellDb(sa.s),t0});
    sa.tPluck=jetztMs();
    if(mitRef)referenz(i,mitRef,t0);
    if(!ohnePruefen)pruefe(i,false);
  }
  function referenz(i,art,t0){
    const sa=S[i];T.entsperren();
    if(refVoice)refVoice.halt();
    if(t0==null&&T.ctx)t0=T.ctx.currentTime+.03;
    refVoice=art==='harfe'?T.kleineHarfe(sa.f0,{t0}):T.gabel(sa.f0,{t0});refFuer=i;
    const knopf=$(art==='harfe'?'b-harfe':'b-gabel');if(knopf){knopf.classList.add('klingt');setTimeout(()=>knopf.classList.remove('klingt'),art==='harfe'?3000:2500)}
    anstossen();
  }
  const beide=(i,art)=>{zupfen(i,art)};

  function haltStart(r,quelle){
    if(halt||probe)return;T.entsperren();T.laden();
    const sa=S[sel];
    H.angebotAktion(sa.ang,r,jetztMs());aktionen++;dlg=null;
    halt={r,t0:jetztMs(),s0:sa.s,i:sel,quelle,tLast:H.HALTE_SCHWELLE,geklungen:false,tKlang:0};
    $(r>0?'straffer':'lockerer').classList.add('gedrueckt');
    anstossen();sprechAktualisieren();
  }
  function haltEnde(){
    if(!halt)return;
    const h=halt;halt=null;const sa=S[h.i],el=(jetztMs()-h.t0)/1000;
    if(el<H.HALTE_SCHWELLE)sa.s=H.klemme(h.s0+h.r*w.fein,H.S_MIN,H.S_MAX);                                // Tipp: ein kleiner Schritt
    else sa.s=H.haltenSchritt(sa.s,h.r,h.tLast-H.HALTE_SCHWELLE,Math.max(0,el-h.tLast),{...w,nah:latteAn?w.nah:0,tol:tolL(sa)});
    if(sa.ok&&!autoBewertung())setzeOk(sa,false);                                                          // wer an einer gestimmten Saite weiterdreht, muss neu bestätigen
    if(el>=1)notieren('spannung');
    $('straffer').classList.remove('gedrueckt');$('lockerer').classList.remove('gedrueckt');
    aenderung(sa);
    if(w.auto)zupfen(h.i,w.auto===2?'gabel':null);else pruefe(h.i,false);
    messwerte();anstossen();
  }

  /* ---- Runde fertig, Lob, Frage nach „nach Gehör“ ---- */
  let zuegig=false;
  function rundeFertig(){
    zuegig=figurAn()&&H.schnellGeschafft(S.map(a=>a.zeitS==null?0:a.zeitS),latteBenutzt,w);
    if(zuegig&&!H.gehoerFrei(stand,{frei:0})){stand=H.standGehoer(stand);sp.schreib(KEY,JSON.stringify(stand));baueModi()}
    frageOffen=zuegig;
    meldung(H.TEXTE.schluss);
    if(opt.beiFertig)setTimeout(()=>{if(!tot)opt.beiFertig({zuegig})},0);
    sprechAktualisieren();
    T.entsperren();
    const reihe=[...S].sort((a,b)=>a.f0-b.f0), t0=T.ctx?T.ctx.currentTime+.4:undefined;           // ruhiger Lauf über die Saiten, von tief nach hoch
    reihe.forEach((sa,k)=>{
      const dt=.34*k;
      if(T.ctx)T.saite(sa.f0,{klang:w.klang,t0:t0+dt});
      setTimeout(()=>{sa.tPluck=jetztMs();anstossen()},400+dt*1000);
    });
  }
  function baueModi(){
    const c=$('stufenchips');while(c.firstChild)c.removeChild(c.firstChild);
    const frei=H.gehoerFrei(stand,w);
    const b1=ht('button',{type:'button',class:'chip',id:'modus-licht','aria-pressed':String(w.modus!=='gehoer')},c,'Lichtzeichner');
    b1.addEventListener('click',()=>{if(w.modus==='gehoer')setzeModus('licht')});
    const b2=ht('button',{type:'button',class:'chip',id:'modus-gehoer','aria-pressed':String(w.modus==='gehoer')},c,'Nach Gehör');
    if(!frei){
      b2.setAttribute('aria-disabled','true');b2.setAttribute('aria-describedby','stufenhinweis');
      const l=sv('svg',{viewBox:'0 0 14 16',width:12,height:14,'aria-hidden':'true',style:'margin-left:5px;vertical-align:-2px'},b2);
      sv('rect',{x:2,y:7,width:10,height:8,rx:1.5,fill:'currentColor'},l);sv('path',{d:'M4.5 7V5a2.5 2.5 0 0 1 5 0v2',fill:'none',stroke:'currentColor','stroke-width':1.6},l);
    }
    b2.addEventListener('click',()=>{if(!frei){meldung(H.SPERRSATZ);return}if(w.modus!=='gehoer')setzeModus('gehoer')});
    $('stufenhinweis').textContent=frei?'':H.SPERRSATZ;
  }
  function setzeModus(m){
    if(m==='gehoer'&&!H.gehoerFrei(stand,w))return;
    const a=w, n=H.GRUND(m);
    for(const k of ['n','tolHz','tempo','fein','klang','weg2','start','kammer','zahlen','wellen','frei','driftMax','wartS','wechsel','schnellS'])n[k]=a[k];
    w=n;stand=H.standWahl(stand,m==='gehoer'?'gehoer':'licht');sp.schreib(KEY,JSON.stringify(stand));
    neueRunde(true);
  }
  function neueRunde(neuVerstimmen){
    sel=0;fertig=false;frageOffen=false;angebotOffen=false;sonder=null;aktionen=0;halt=null;probe=null;dlg='start';
    latteAn=w.modus==='latte';latteBenutzt=latteAn;
    schreibe();baue();einstellungen();baueModi();layout();sprechAktualisieren();
  }
  function layout(){
    const skala=latteAn&&figurAn();
    $('steuer').classList.toggle('mitskala',skala);$('steuer').classList.toggle('ohneskala',!skala);
    $('zahlen').hidden=!(skala&&w.zahlen);
    $('lichtrahmen').hidden=!figurAn();
    const bl=$('b-latte');if(bl){bl.hidden=!figurAn();bl.setAttribute('aria-pressed',String(latteAn));bl.classList.toggle('an',latteAn)}
    passe();
    zeichneAlles(0);
  }
  /* Größe: Das Bild behält sein Seitenverhältnis (1280 x 714); rechts daneben steht die Tafel mit dem Lichtzeichner (mindestens ein Fünftel der Bildbreite) und den Knöpfen.
     Telefon quer (niedrig): schmalere Tafel. Die Maße der Bedienelemente folgen dem Maßstab u. */
  function passe(){
    const b=$('buehne'), W=b.clientWidth, Hh=b.clientHeight;if(!W||!Hh)return;
    phone=innerHeight<=480;
    const gap=phone?6:12, pw=H.klemme(W*(phone?.42:.2),phone?170:200,phone?360:300);   // Telefon quer: die Tafel ist breiter und ordnet Lichtzeichner und Knöpfe nebeneinander an (welt.css)
    const u=Math.min((W-pw-gap)/BW,Hh/BH), bw=BW*u, bh=BH*u;
    const l=Math.max(0,(W-(bw+gap+pw))/2), t=Math.max(0,(Hh-bh)/2), r=$('bildrahmen'), p=$('panel');
    Object.assign(r.style,{left:l+'px',top:t+'px',width:bw+'px',height:bh+'px'});
    Object.assign(p.style,{left:(l+bw+gap)+'px',top:t+'px',width:pw+'px',height:bh+'px'});
    b.style.setProperty('--u',u.toFixed(4));p.style.setProperty('--u',u.toFixed(4));
    const fig=figurAn()?(phone?Math.min(pw*.45,bh):Math.min(pw,bh*.5)):0, lr=$('lichtrahmen');
    lr.style.width=fig+'px';lr.style.height=fig+'px';
    const dpr=Math.min(2,window.devicePixelRatio||1), px=Math.max(1,Math.round(fig*dpr));
    if(figurAn()&&cv.width!==px){cv.width=px;cv.height=px;cx2=null}
    wellenAus=phone;
    zeichneWellen();
    if(figurAn())zeichneLicht(0,jetztMs());
  }

  /* ---- Sprechfeld: Einführung, Messlatte-Worte, Angebot, Lob und Frage ---- */
  function sprechAktualisieren(){
    const sa=S[sel];if(!sa)return;
    let text,neu=false,ja=null,nein=null,optionen=null;
    if(fertig){
      neu=true;
      if(frageOffen){text=H.FREISCHALT_SATZ;ja='Ja!';nein='Später vielleicht'}
      else text=H.TEXTE.schluss;
    }else if(sonder&&jetztMs()<sonder.bis)text=sonder.text;
    else if(angebotOffen){text=H.TEXTE.angebot;ja=H.TEXTE.angebotJa;nein=H.TEXTE.angebotNein}
    else if(w.modus==='gehoer')text=H.TEXTE.gehoer;
    else if(dlg&&aktionen===0){const k=H.DIALOG[dlg];text=k.text;optionen=k.optionen}
    else if(latteAn)text=H.richtungsWort(H.cent(sa.s),tolL(sa)).text;
    else text=H.TEXTE.hinweis;
    if($('satz').textContent!==text)$('satz').textContent=text;
    $('neu').hidden=!neu;
    $('angebotJa').hidden=!ja;$('angebotNein').hidden=!nein;if(ja)$('angebotJa').textContent=ja;if(nein)$('angebotNein').textContent=nein;
    // Antworten des Kindes (Dialog): nur neu aufbauen, wenn sich der Knoten ändert
    const an=$('antworten'), schluessel=optionen?dlg:'';
    if(an.dataset.knoten!==schluessel){
      while(an.firstChild)an.removeChild(an.firstChild);an.dataset.knoten=schluessel;
      if(optionen)optionen.forEach((o,k)=>{const b=ht('button',{type:'button',class:'antwort'},an,o.text);b.addEventListener('click',()=>{if(o.ende){dlg=null;sprechNr=1}else dlg=o.weiter;sprechAktualisieren()})});
    }
    $('sprech').classList.toggle('schluss',fertig);
    const bb=$('bestaetigen');bb.hidden=!(figurAn()||w.modus==='gehoer')||autoBewertung()||fertig;
    hilfeZeigen();
  }
  /* Das Angebot: wird alle halbe Sekunde geprüft (auch wenn das Kind nichts tut) */
  function angebotPruefen(){
    const sa=S[sel];if(!sa||fertig||angebotOffen||latteAn||!figurAn())return;
    if(H.angebotFaellig(sa.ang,jetztMs(),w,sa.ok,latteAn)){H.angebotGemacht(sa.ang);angebotOffen=true;sprechAktualisieren()}
  }
  function angebotAntwort(ja){
    const sa=S[sel];angebotOffen=false;
    if(ja){latteAn=true;latteBenutzt=true;if(sa)sa.ang.angenommen=true;layout()}
    else if(sa)H.angebotAbgelehnt(sa.ang,jetztMs(),w);
    sprechAktualisieren();
  }
  function frageAntwort(ja){
    frageOffen=false;
    if(ja)setzeModus('gehoer');else sprechAktualisieren();
  }
  function latteUmschalten(){
    latteAn=!latteAn;if(latteAn)latteBenutzt=true;angebotOffen=false;layout();sprechAktualisieren();
  }

  /* ---- Messlatte: Skala ---- */
  const SK_MID=130, SK_HALB=104;
  function baueSkala(){
    const k=$('skala');while(k.lastChild)k.removeChild(k.lastChild);
    sv('rect',{x:36,y:SK_MID-SK_HALB,width:14,height:2*SK_HALB,rx:7,fill:'#2b1a08',stroke:'#f3dc9c','stroke-width':1.8},k);
    skalaZone=sv('rect',{id:'sk-zone',x:31,rx:5,width:24,fill:'#3fbf6a',stroke:'#fff','stroke-width':2},k);
    sv('text',{x:46,y:21,'text-anchor':'middle','font-size':21,'font-weight':800,fill:'#fff'},k,'straff');
    sv('text',{x:46,y:247,'text-anchor':'middle','font-size':21,'font-weight':800,fill:'#fff'},k,'locker');
    skalaNote=sv('text',{x:60,'font-size':32,'font-weight':800,fill:'#fff',stroke:'#2b1a08','stroke-width':4,'paint-order':'stroke'},k,'');
    skalaZeiger=sv('g',{id:'sk-zeiger'},k);
    sv('rect',{x:30,y:-1.8,width:26,height:3.6,rx:1.8,fill:'#fff'},skalaZeiger);
    skalaZeiger.dreieck=sv('path',{d:'M1 -12 L28 0 L1 12Z',fill:'#fff',stroke:'#2b1a08','stroke-width':2,'stroke-linejoin':'round'},skalaZeiger);
  }
  function zeichneSkala(){
    if(!skalaZeiger||!latteAn||!figurAn())return;
    const sa=S[sel];if(!sa)return;
    const tc=tolL(sa), c=H.cent(sa.s), y=SK_MID-H.skalaPos(c)*SK_HALB, z=Math.max(H.skalaPos(tc)*SK_HALB,7), im=H.imZiel(c,tc);
    skalaZone.setAttribute('y',(SK_MID-z).toFixed(1));skalaZone.setAttribute('height',(2*z).toFixed(1));
    skalaZone.setAttribute('stroke',im?'#ffd24a':'#fff');skalaZone.setAttribute('stroke-width',im?4:2);
    skalaZeiger.setAttribute('transform','translate(0 '+y.toFixed(1)+')');
    skalaZeiger.dreieck.setAttribute('fill',im?'#ffd24a':'#fff');
    skalaNote.setAttribute('y',(SK_MID+9).toFixed(1));skalaNote.textContent=namen[sa.id];
    skalaZone.setAttribute('data-im-ziel',im?'1':'0');
  }
  /* Zahlen gehören zur Messlatte: Notenname, Ziel und jetzige Frequenz */
  function zahlenAktualisieren(){
    if(!w.zahlen||!latteAn)return;
    const sa=S[sel];if(!sa)return;
    const z=H.anzeigeZahlen(sa,sa.s,namen), t=z.note+': Ziel '+z.ziel+' Hz\njetzt: '+z.jetzt+' Hz', el=$('zahlen');
    if(el.textContent!==t)el.textContent=t;
  }
  function hilfeZeigen(){
    for(const id of['straffer','lockerer'])$(id).classList.remove('tipp','puls');
    const sa=S[sel];if(!sa||!latteAn||!figurAn())return;
    const r=H.richtung(sa.s,tolL(sa));
    if(r){$(r).classList.add('tipp','puls')}
  }

  /* ---- Bedienelemente aufbauen ---- */
  function grosserPfeil(auf){
    const a=sv('svg',{viewBox:'0 0 44 44','aria-hidden':'true'});
    sv('path',{d:auf?'M22 6L6 24h9v14h14V24h9z':'M22 38L6 20h9V6h14v14h9z',fill:'#2b1a08'},a);
    return a;
  }
  function gabelIcon(){return ht('img',{src:IMG+'gegenstaende/stimmgabel.webp',alt:'',draggable:'false'})}
  function kleineHarfeIcon(){const a=sv('svg',{viewBox:'0 0 26 26','aria-hidden':'true'});sv('path',{d:'M5 23V5M5 5Q15 0 21 10L8 23M10 20V9M14 16V7M18 13V9',fill:'none',stroke:'#f3dc9c','stroke-width':2,'stroke-linecap':'round'},a);return a}
  function zupfIcon(){const a=sv('svg',{viewBox:'0 0 26 26','aria-hidden':'true'});sv('path',{d:'M13 2v22M13 8q5 2 0 6t0 8',fill:'none',stroke:'#f3dc9c','stroke-width':2,'stroke-linecap':'round'},a);return a}
  function latteIcon(){const a=sv('svg',{viewBox:'0 0 26 26','aria-hidden':'true'});sv('path',{d:'M13 2v22M8 5h5M8 10h8M8 15h5M8 20h8',fill:'none',stroke:'#f3dc9c','stroke-width':2,'stroke-linecap':'round'},a);return a}

  function baueSteuerung(){
    const l=$('lockerer'),s=$('straffer');
    for(const [b,r,t] of [[l,-1,'lockerer'],[s,1,'straffer']]){
      b.appendChild(grosserPfeil(r>0));b.appendChild(document.createTextNode(t));
      b.addEventListener('pointerdown',ev=>{ev.preventDefault();try{b.setPointerCapture(ev.pointerId)}catch(e){}haltStart(r,'zeiger')});
      b.addEventListener('keydown',ev=>{if(ev.key===' '||ev.key==='Enter'){ev.preventDefault();if(!ev.repeat)haltStart(r,'taste:'+ev.key)}});
      b.addEventListener('keyup',ev=>{if(ev.key===' '||ev.key==='Enter'){ev.preventDefault();haltEnde()}});
      b.addEventListener('click',ev=>ev.preventDefault());
      b.addEventListener('blur',haltEnde);
    }
    lausche(window,'pointerup',haltEnde);lausche(window,'pointercancel',haltEnde);lausche(window,'blur',haltEnde);
    lausche(document,'contextmenu',ev=>{if($('buehne').contains(ev.target))ev.preventDefault()});
    const a=$('aktion');
    const kn=(id,text,icon,fn)=>{const b=ht('button',{id,type:'button'},a);b.appendChild(icon);b.appendChild(document.createTextNode(text));b.addEventListener('click',fn);return b};
    kn('b-zupf','Zupfen',zupfIcon(),()=>zupfen(sel));
    kn('b-gabel','Stimmgabel',gabelIcon(),()=>referenz(sel,'gabel'));
    kn('b-beide','Beide zusammen',gabelIcon(),()=>beide(sel,'gabel'));
    kn('b-harfe','Kleine Harfe',kleineHarfeIcon(),()=>referenz(sel,'harfe'));
    kn('b-beide-harfe','Saite und kleine Harfe',kleineHarfeIcon(),()=>beide(sel,'harfe'));
    const bl=kn('b-latte','Messlatte',latteIcon(),latteUmschalten);bl.setAttribute('aria-pressed','false');
    $('b-harfe').hidden=$('b-beide-harfe').hidden=!w.weg2;
    $('bestaetigen').addEventListener('click',bestaetigen);
    $('neu').addEventListener('click',()=>{w.start=w.start%9999+1;neueRunde(true)});
    $('bestaetigen').textContent=H.TEXTE.bestaetigen;
    $('angebotJa').addEventListener('click',()=>{if(fertig)frageAntwort(true);else angebotAntwort(true)});
    $('angebotNein').addEventListener('click',()=>{if(fertig)frageAntwort(false);else angebotAntwort(false)});
    lausche(document,'keydown',tasten);lausche(document,'keyup',tastenHoch);
  }
  const inEingabe=ev=>ev.target&&/^(INPUT|SELECT|TEXTAREA)$/.test(ev.target.tagName);
  const aufKnopf=ev=>ev.target&&ev.target.tagName==='BUTTON';
  function tasten(ev){
    if(ev.ctrlKey||ev.metaKey||ev.altKey||inEingabe(ev))return;
    const k=ev.key;
    if(k==='ArrowUp'||k==='ArrowDown'){ev.preventDefault();if(!ev.repeat)haltStart(k==='ArrowUp'?1:-1,'pfeil:'+k)}
    else if(k==='ArrowLeft'||k==='ArrowRight'){ev.preventDefault();S[H.klemme(sel+(k==='ArrowRight'?1:-1),0,S.length-1)].g.focus()}
    else if((k===' '||k==='Enter')&&!aufKnopf(ev)){ev.preventDefault();if(ev.repeat)return;if(k===' ')zupfen(sel);else pruefe(sel,true)}
    else if(k==='g'||k==='G'){if(!ev.repeat)referenz(sel,'gabel')}
    else if(k==='b'||k==='B'){if(!ev.repeat)beide(sel,'gabel')}
  }
  function tastenHoch(ev){
    if((ev.key==='ArrowUp'||ev.key==='ArrowDown')&&halt&&String(halt.quelle).startsWith('pfeil'))haltEnde();
  }

  /* ---- Einstellungen, Adresse, Messwerte ---- */
  function schreibe(){
    const q=H.werteSchreiben(w);
    if(opt.werkstatt)try{history.replaceState(null,'',location.pathname+(q?'?'+q:''))}catch(e){}
    $('kopie').textContent=H.werteText(w)+'\nAdresse: '+location.href;
  }
  function einstellungen(){
    const e=$('einst');while(e.firstChild)e.removeChild(e.firstChild);
    const regler=(text,k,min,max,step,fmt,wirkt)=>{
      const z=ht('div',{class:'sl'},e);ht('label',{for:'r-'+k},z,text);
      const i=ht('input',{type:'range',id:'r-'+k,min,max,step,value:w[k]},z);const o=ht('output',{for:'r-'+k},z,fmt(w[k]));
      i.addEventListener('input',()=>{w[k]=Number(i.value);o.textContent=fmt(w[k]);schreibe();wirkt&&wirkt()});
    };
    const waehler=(text,k,opts,wirkt)=>{
      const z=ht('div',{class:'zeile'},e);ht('b',{},z,text);
      opts.forEach(([v,t])=>{const c=ht('button',{type:'button',class:'chip','aria-pressed':String(w[k]===v)},z,t);
        c.addEventListener('click',()=>{w[k]=v;[...z.querySelectorAll('.chip')].forEach(x=>x.setAttribute('aria-pressed','false'));c.setAttribute('aria-pressed','true');schreibe();wirkt&&wirkt()})});
    };
    const an=[[0,'aus'],[1,'an']], wirk=()=>{layout();sprechAktualisieren()};
    ht('h2',{},e,'Ablauf');
    const zm=ht('div',{class:'zeile'},e);ht('b',{},zm,'Beginnen mit');
    for(const [m,t] of [['licht','Lichtzeichner'],['latte','Lichtzeichner und Messlatte'],['gehoer','nach Gehör']]){
      const c=ht('button',{type:'button',class:'chip',id:'start-'+m,'aria-pressed':String(w.modus===m)},zm,t);
      c.addEventListener('click',()=>{if(m==='gehoer'&&!H.gehoerFrei(stand,w))return;setzeModus(m);if(m==='latte'){latteAn=true;latteBenutzt=true;layout()}});
    }
    regler('Messlatte anbieten nach','wartS',10,300,5,v=>v+' s');
    regler('… oder nach Richtungswechseln','wechsel',2,20,1,v=>'mehr als '+v);
    regler('… oder nach falschen Bestätigungen','falsch',1,6,1,v=>v+'');
    regler('„Schnell“ unter','schnellS',5,120,1,v=>v+' s je Saite');
    ht('h2',{},e,'Lichtzeichner');
    regler('Größte sichtbare Drift','driftMax',1,6,.5,v=>v+' Hz');
    regler('Stillstand (Probe) bis','tolHz',.05,1.5,.05,v=>v.toFixed(2)+' Hz');
    waehler('Wellenbild zum Vergleich','wellen',an,wirk);
    waehler('Auch mit Messlatte erst bestätigen','latteBest',an,()=>{S.forEach(a=>{a.ok=false;a.reiter={z:'oben',t0:0}});fertig=false;layout();sprechAktualisieren()});
    ht('h2',{},e,'Messlatte und Klang');
    waehler('Zahlen zeigen','zahlen',an,wirk);
    waehler('Feiner nahe am Ziel','nah',an);
    waehler('Klang beim Halten','auto',[[0,'aus'],[1,'Saite'],[2,'Saite und Gabel']]);
    waehler('Klang','klang',[['synth','Saite (Web Audio)'],['sample','Harfentöne des Spiels']],()=>{if(w.klang==='sample'){T.entsperren();T.laden()}});
    waehler('Kammerton','kammer',[[440,'a¹ = 440 Hz'],[435,'a¹ = 435 Hz']],()=>{T.setzeKammer(w.kammer);baue();pruefeAlle()});
    waehler('Zweiter Weg','weg2',[[0,'aus'],[1,'kleine Harfe']],()=>{$('b-harfe').hidden=$('b-beide-harfe').hidden=!w.weg2});
    ht('h2',{},e,'Aufgabe');
    const z0=ht('div',{class:'zeile'},e);ht('b',{},z0,'Saiten');
    const sl=ht('select',{id:'s-n','aria-label':'Zahl der Saiten'},z0);[2,3,4].forEach(n=>{const o=ht('option',{value:n},sl,String(n));if(n===w.n)o.selected=true});
    sl.addEventListener('change',()=>{w.n=Number(sl.value);schreibe();sel=0;baue();pruefeAlle()});
    regler('Verstimmung','max',40,400,10,v=>'bis '+v+' Cent',()=>{baue();pruefeAlle()});
    regler('Tempo','tempo',.05,.5,.01,v=>v.toFixed(2)+'/s');
    regler('Feinschritt','fein',.0003,.01,.0001,v=>v.toFixed(4));
    const z1=ht('div',{class:'zeile'},e);ht('label',{for:'startzahl'},z1,'Startzahl');
    const st=ht('input',{type:'number',id:'startzahl',min:1,max:9999,value:w.start,style:'width:5.5rem'},z1);
    st.addEventListener('change',()=>{w.start=Math.round(H.klemme(Number(st.value)||1,1,9999));st.value=w.start;schreibe();baue();pruefeAlle()});
    ht('h2',{},e,'Freischaltung („nach Gehör“)');
    waehler('Alles freischalten','frei',an,()=>baueModi());
    const z2=ht('div',{class:'zeile'},e);
    const b2=ht('button',{type:'button',class:'knopf',id:'frei-zurueck'},z2,'Freischaltung zurücksetzen');
    b2.addEventListener('click',()=>{sp.loesch(KEY);sp.loesch(KEY_WISSEN);wissen={};stand=H.standLesen(null);if(w.modus==='gehoer'&&!H.gehoerFrei(stand,w))setzeModus('licht');else baueModi();sprechAktualisieren()});
    ht('p',{class:'klein'},e,'„Nach Gehör“ geht auf, wenn alle Saiten zügig und ohne Messlatte gestimmt sind. Mit „frei=1“ in der Adresse ist alles frei, ohne den Speicher zu ändern. Der Knopf löscht auch die einmal gezeigten Wissenssätze.');
    schreibe();
  }
  function pruefeAlle(){if(autoBewertung())S.forEach(a=>{const ok=H.gestimmt(a.s,tolL(a));if(ok!==a.ok){a.ok=ok;aktualisiereAria(a)}});fertig=S.length>0&&S.every(a=>a.ok);zeichneAlles(0);anstossen();sprechAktualisieren()}
  let messT=-1e9;
  function messwerte(){
    const n=jetztMs();if(n-messT<200)return;messT=n;
    $('mess').textContent=S.map(a=>'Saite '+(a.i+1)+' ('+a.id+'): Spannung '+a.s.toFixed(3)+', '+H.cent(a.s).toFixed(1)+' Cent, '+freq(a).toFixed(2)+' Hz (Soll '+a.f0.toFixed(2)+'), Drift '+H.drift(freq(a),a.f0).toFixed(2)+' Hz, Zielbereich ±'+tolC(a).toFixed(2)+' Cent'+(a.ok?', gestimmt':'')).join('\n');
  }

  function schublade(auf){$('rechts').classList.toggle('offen',auf);$('einsttaste').setAttribute('aria-expanded',String(auf))}
  /* ---- Start ---- */
  function start(){
    const t=$('texte');
    H.TEXTE.einfuehrung.forEach(x=>ht('p',{},t,'Einführung: „'+x+'“'));
    ht('p',{},t,'Erster Papierreiter: „'+H.TEXTE.reiterErstes+'“');
    ht('p',{},t,'Angebot: „'+H.TEXTE.angebot+'“ – „'+H.TEXTE.angebotJa+'“ / „'+H.TEXTE.angebotNein+'“');
    ht('p',{},t,'Messlatte (Worte): '+Object.values(H.TEXTE.bauer).map(x=>'„'+x+'“').join(' '));
    ht('p',{},t,'Zu straff: „'+H.TEXTE.warnung+'“');ht('p',{},t,'Zum Schluss: „'+H.TEXTE.schluss+'“');
    ht('p',{},t,'Frage nach „nach Gehör“: „'+H.FREISCHALT_SATZ+'“ – „Ja!“ / „Später vielleicht“. Gesperrt: „'+H.SPERRSATZ+'“. Nach Gehör: „'+H.TEXTE.gehoer+'“');
    ht('p',{},t,'Wissen (einmal): „'+H.WISSEN_LISSAJOUS+'“ „'+H.WISSEN_RESONANZ+'“ „'+H.WISSEN_HZ+'“');
    baueSkala();baueSteuerung();einstellungen();baue();baueModi();layout();
    $('einsttaste').addEventListener('click',()=>schublade(!$('rechts').classList.contains('offen')));
    $('schliessen').addEventListener('click',()=>schublade(false));
    if(roh.get('einst')==='1')schublade(true);
    if(window.ResizeObserver){const ro=new ResizeObserver(()=>passe());ro.observe($('buehne'));weg.push(()=>ro.disconnect())}lausche(window,'resize',passe);
    T.setzeKammer(w.kammer);
    sprechAktualisieren();
    const iv=setInterval(angebotPruefen,500);weg.push(()=>clearInterval(iv));
    $('kopieren').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('kopie').textContent);$('kopieren').textContent='Kopiert'}catch(e){const r=document.createRange();r.selectNodeContents($('kopie'));const s=getSelection();s.removeAllRanges();s.addRange(r);$('kopieren').textContent='Markiert, bitte kopieren'}});
    for(const e of ['pointerup','touchend','click','keydown'])lausche(document,e,()=>T.entsperren(),{passive:true});   // iOS schaltet Audio erst bei Loslassen oder Klick frei
    if(mq.addEventListener)lausche(mq,'change',()=>{zeichneAlles(0)});
  }
  start();
  /* Zugriff für die Browser-Tests (ohne Ohr) und für die Fotos */
  return{
    stand:()=>({sel,w:{...w},fertig,latte:latteAn,latteBenutzt,probe:!!probe,dialog:dlg,angebot:angebotOffen,frage:frageOffen,zuegig,speicher:{...stand},hupfe,saiten:S.map(a=>({id:a.id,s:a.s,f0:a.f0,f:freq(a),cent:H.cent(a.s),tolC:tolC(a),ok:a.ok,reiter:a.reiter.z,zeitS:a.zeitS,amp:a.amp}))}),
    licht:()=>({...lz}),
    setze:(i,s)=>{S[i].s=H.klemme(s,H.S_MIN,H.S_MAX);S[i].wAnz=H.schluesselWinkel(S[i].s);aenderung(S[i]);zeichneAlles(0);anstossen();messwerte()},
    uhrVor:ms=>{uhrVersatz+=ms;angebotPruefen()},
    waehle:i=>S[i].g.focus(),pruefe:i=>pruefe(i,true),zupfen,referenz,beide,T,protokoll:T.protokoll,
    zeitlupe:()=>zeichneAlles(0),
    zerstoeren:()=>{tot=true;weg.forEach(f=>f());for(const sa of S)if(sa.voice)sa.voice.halt();if(refVoice)refVoice.halt();if(T.ctx&&!opt.kontext&&T.ctx.close)T.ctx.close().catch(()=>{})}};
}
  return{erzeuge}})();
