"use strict";
/* Oberfläche der Werkstatt „Harfe stimmen über die Spannung“. Reine Teile: rein.js, Klang: ton.js. Kein HTML als Text: alles über createElement(NS) und textContent. */
const HarfeSeite=(()=>{
  const H=Harfe, NS='http://www.w3.org/2000/svg';
  const $=id=>document.getElementById(id);
  const sv=(n,a,p,t)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);if(t!=null)e.textContent=t;return e};
  const ht=(n,a,p,t)=>{const e=document.createElement(n);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);if(t!=null)e.textContent=t;return e};
  const svg=$('harfe'), T=HarfeTon.neu(null);
  const mq=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
  const ruhig=()=>mq.matches;
  /* Speicher der Werkstatt (nur dieser Browser): erreichte Stufen und zuletzt gewählte Stufe; Einführung und Wissenssatz einmal gesehen */
  const KEY='nuss-harfe-stufen', KEY_INTRO='nuss-harfe-intro', KEY_WISSEN='nuss-harfe-wissen';
  const sp={lies:k=>{try{return localStorage.getItem(k)}catch(e){return null}},schreib:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},loesch:k=>{try{localStorage.removeItem(k)}catch(e){}}};
  let stand=H.standLesen(sp.lies(KEY));
  const roh=new URLSearchParams(location.search);let introAus=roh.get('intro')==='0';
  if(!roh.has('stufe')&&stand.zuletzt)roh.set('stufe',String(stand.zuletzt));
  let w=H.werteLesen('?'+roh.toString());
  if(!H.stufeFrei(w.stufe,stand,w))w=H.werteLesen('?stufe=1');
  let S=[], sel=0, halt=null, fertig=false, refVoice=null, refT=0, refArt='gabel', rafId=0, letzt=0, sprechNr=0, warnAn=false;
  let intro=null, wissenAn=false, neuFrei=false, namen={}, skalaZeiger=null, skalaZone=null, skalaNote=null, wellenG=null, gabelG=null, wellenAus=false, phone=false;
  const TAU_VIS=1800;                                  // Abklingen der sichtbaren Schwingung (ms)
  const A0=13;                                         // sichtbare Schwingweite bei s = 1 (Bildpunkte)
  const BW=1280, BH=714, IMG='../../img/', SK=.55;     // Bildgröße; Maßstab des Stimmschlüssels (Bild 480 x 267, Drehpunkt 39,2 / 136,7)
  /* Messpunkte im Bild (Bildpunkte): Saitenanfang unter dem Knopf, Öse unten, Mitte des Knopfs */
  const PUNKTE=[{x1:372,y1:392,x2:375,y2:638,kx:372,ky:347},{x1:572,y1:355,x2:575,y2:638,kx:572,ky:312},{x1:786,y1:355,x2:785,y2:638,kx:786,ky:312},{x1:990,y1:380,x2:993,y2:638,kx:990,ky:335}];
  const STERN='M0 -13 L3.6 -4.2 L13 -4 L5.6 2.2 L8 11.4 L0 6.2 L-8 11.4 L-5.6 2.2 L-13 -4 L-3.6 -4.2Z';

  /* ---- Zeichnung: das Bild, Wellenfenster, Stimmgabel ---- */
  function zeichneRahmen(){
    sv('image',{href:IMG+'szenen/harfe-nah.jpg',x:0,y:0,width:BW,height:BH,preserveAspectRatio:'none'},svg);
    // Wellenfenster auf der Auflage unten: Welle der Saite (gold) über der Welle der Stimmgabel (blau)
    wellenG=sv('g',{id:'wellen'},svg);
    wellenG.rahmen=sv('rect',{x:330,y:650,width:700,height:56,rx:10,fill:'#1b0f08',opacity:.92,stroke:'#e0a82e','stroke-width':3},wellenG);
    wellenG.gabel=sv('path',{fill:'none',stroke:'#8fd4ff','stroke-width':6,'stroke-linejoin':'round'},wellenG);
    wellenG.saite=sv('path',{fill:'none',stroke:'#ffd36b','stroke-width':3.6,'stroke-linejoin':'round'},wellenG);
    sv('text',{x:344,y:674,'font-size':23,'font-weight':700,fill:'#ffd36b'},wellenG,'Saite');
    sv('text',{x:344,y:698,'font-size':23,'font-weight':700,fill:'#8fd4ff'},wellenG,'Gabel');
    // ruhende Stimmgabel links im dunklen Bereich; anklingen: tippen, sie schwingt leicht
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
    const a=pegel(refVoice&&refVoice.art==='gabel'?refVoice:null,2.2), ruhigAn=ruhig();
    const w0=ruhigAn?0:2.4*a*Math.sin(2*Math.PI*9*t/1000);
    gabelG.bild.setAttribute('transform','rotate('+w0.toFixed(2)+' 236 624)');
    gabelG.glanz.setAttribute('opacity',(a*.45).toFixed(3));
    return a>.02;
  }
  function zeichneWellen(){
    if(!wellenG)return;
    wellenG.setAttribute('display',w.wellen&&!wellenAus?'':'none');
    const sa=S[sel];if(!w.wellen||wellenAus||!sa)return;
    const ziel=H.imZiel(H.cent(sa.s),w.tol), N=H.WELLEN_N, per=ziel?N:H.wellenPerioden(sa.s);
    const x0=470,x1=1010,ym=678,amp=17,P=140;
    const pf=p=>{let d='';for(let k=0;k<=P;k++){const t=k/P;d+=(k?'L':'M')+(x0+(x1-x0)*t).toFixed(1)+' '+(ym-amp*Math.sin(2*Math.PI*p*t)).toFixed(1)}return d};
    wellenG.saite.setAttribute('d',pf(per));
    wellenG.gabel.setAttribute('d',pf(N));
    wellenG.gabel.setAttribute('display',ziel?'none':'');
    wellenG.saite.setAttribute('stroke',ziel?'#fff1a8':'#ffd36b');wellenG.saite.setAttribute('stroke-width',ziel?6:3.6);
    wellenG.rahmen.setAttribute('stroke',ziel?'#7dffb4':'#e0a82e');
  }

  /* ---- Saiten, Knöpfe, Markierungen, Stimmschlüssel ---- */
  function baue(){
    while(svg.lastChild)svg.removeChild(svg.lastChild);
    zeichneRahmen();
    const liste=H.saiten(w.n,w.kammer), start=H.startSpannungen(w.start,liste.length,w.max,!!(w.skala||w.bauer));
    namen=H.notenNamen(liste.map(e=>e.id));
    const breite=[4.2,3.8,3.4,3.0];
    S=liste.map((e,i)=>{
      const P=PUNKTE[i], g=sv('g',{class:'saite',role:'radio',tabindex:0,'aria-checked':'false'},svg);
      const sa={i,id:e.id,midi:e.midi,f0:e.f0,s:start[i],ok:false,P,g,amp:0,tPluck:0,ph:0,zph:0,wAnz:H.schluesselWinkel(start[i]),voice:null,glow:0,scheinPh:0};
      sa.schein=sv('path',{fill:'none',stroke:'#fff3c0','stroke-width':34,'stroke-linecap':'round',opacity:0,filter:'url(#weich)'},g);
      sa.ghostA=sv('path',{fill:'none',stroke:'#ffe9b0','stroke-width':2.4,opacity:.45,display:'none'},g);
      sa.ghostB=sv('path',{fill:'none',stroke:'#ffe9b0','stroke-width':2.4,opacity:.45,display:'none'},g);
      sa.halo=sv('path',{fill:'none',stroke:'#140a05','stroke-width':breite[i]+4.5,'stroke-linecap':'round','stroke-linejoin':'round',opacity:.6},g);
      sa.pfad=sv('path',{fill:'none',stroke:'#ffeec4','stroke-width':breite[i],'stroke-linecap':'round','stroke-linejoin':'round'},g);
      // Markierungen am Knopf: Auswahl (kühler Ring), im Ziel/gestimmt (grüner Schein), Stern
      sa.glanz=sv('circle',{cx:P.kx,cy:P.ky,r:58,fill:'none',stroke:'#35e08a','stroke-width':16,opacity:0,filter:'url(#weichRund)'},g);
      sa.gruen=sv('circle',{cx:P.kx,cy:P.ky,r:54,fill:'none',stroke:'#2fe28a','stroke-width':7,opacity:0},g);
      sa.rahmenDunkel=sv('circle',{cx:P.kx,cy:P.ky,r:62,fill:'none',stroke:'#08202e','stroke-width':12,opacity:0},g);
      sa.rahmen=sv('circle',{class:'rahmen',cx:P.kx,cy:P.ky,r:62,fill:'#bfeeff','fill-opacity':0,stroke:'#6ee7ff','stroke-width':6,opacity:0},g);
      sa.stern=sv('g',{transform:'translate('+(P.kx+52)+' '+(P.ky-56)+')',display:'none'},g);
      sv('circle',{r:25,fill:'#0f9a52',stroke:'#fff','stroke-width':4},sa.stern);sv('path',{d:STERN,fill:'#fff'},sa.stern);
      sa.name=sv('text',{x:P.kx+56,y:P.ky+12,'font-size':34,'font-weight':800,fill:'#fff3c0',stroke:'#2b1a08','stroke-width':6,'paint-order':'stroke','pointer-events':'none',display:'none'},g,namen[e.id]);
      // Trefferflächen: Saite (breit) und Knopf
      sv('rect',{x:P.x1-42,y:P.y1-10,width:84,height:P.y2-P.y1+30,fill:'transparent'},g);
      sv('circle',{cx:P.kx,cy:P.ky,r:62,fill:'transparent'},g);
      g.addEventListener('pointerdown',ev=>{ev.preventDefault();waehle(i,true);g.focus({preventScroll:true});zupfen(i)});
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

  const hellDb=s=>14*H.schrill(s)-8*H.durchhang(s);
  const freq=sa=>H.frequenz(sa.f0,sa.s);
  const jetztMs=()=>performance.now();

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
    sa.pfad.setAttribute('d',d);sa.halo.setAttribute('d',d);sa.schein.setAttribute('d',bau(0));
    if(rv&&ampPx>.6){sa.ghostA.setAttribute('d',bau(ampPx));sa.ghostB.setAttribute('d',bau(-ampPx));sa.ghostA.setAttribute('display','');sa.ghostB.setAttribute('display','')}
    else{sa.ghostA.setAttribute('display','none');sa.ghostB.setAttribute('display','none')}
    // Schlüsselwinkel (weich nachgeführt)
    const ziel=H.schluesselWinkel(s);
    if(rv||Math.abs(sa.wAnz-ziel)<.05)sa.wAnz=ziel;else sa.wAnz+=(ziel-sa.wAnz)*Math.min(1,dt*14);
    const imZ=w.skala&&sa.i===sel&&H.imZiel(H.cent(s),w.tol), gr=sa.ok||imZ;
    sa.glanz.setAttribute('opacity',gr?.9:0);sa.gruen.setAttribute('opacity',gr?1:0);
    sa.stern.setAttribute('display',sa.ok?'':'none');
    sa.name.setAttribute('display',w.zahlen?'':'none');
    sa.g.setAttribute('aria-checked',sa.i===sel?'true':'false');
    const naechst=intro&&intro.schritt===2&&sa.i===(sel+1)%S.length, ist=sa.i===sel;
    sa.rahmen.setAttribute('opacity',ist||naechst?1:0);sa.rahmenDunkel.setAttribute('opacity',ist||naechst?.65:0);
    sa.rahmen.setAttribute('fill-opacity',ist?.14:0);
    sa.rahmen.setAttribute('stroke',naechst?'#ffb347':'#6ee7ff');
  }

  /* Schein an der Saite: nur wenn Saite und Vergleichston zugleich klingen. */
  const pegel=(v,tau)=>{if(!v||!T.ctx)return 0;const t=T.jetzt();if(t>=v.ende)return 0;return Math.exp(-Math.max(0,t-v.t0)/tau)};
  const tauVon=v=>!v?1:v.art==='gabel'?2.2:v.art==='harfe'?7:v.klang==='sample'?.5:2.4;
  function schein(sa,dt){
    if(!w.schein){sa.schein.setAttribute('opacity',0);sa.scheinArt='aus';sa.glow=0;return false}
    const gl=sa.i===sel?Math.sqrt(pegel(sa.voice,tauVon(sa.voice))*pegel(refVoice,tauVon(refVoice))):0;
    sa.glow=gl;
    let o=0;
    if(gl>.03){
      const art=H.scheinArt(freq(sa),sa.f0,w.tol), delta=H.schwebung(freq(sa),sa.f0);
      if(art==='puls'&&!ruhig()){sa.scheinPh+=2*Math.PI*delta*dt;o=gl*(.3+.6*H.scheinWert(sa.scheinPh))}
      else if(art==='ruhig')o=gl*.55;
      else o=gl*.4;
      sa.scheinArt=art;
    }else sa.scheinArt='aus';
    sa.schein.setAttribute('opacity',o.toFixed(3));
    return gl>.03;
  }

  function zeichneAlles(dt){
    let aktiv=false;
    for(const sa of S){
      zeichneSaite(sa,dt);const sch=schein(sa,dt);
      if(sa.amp>0||sch||H.zittern(sa.s)>0&&!ruhig()||Math.abs(sa.wAnz-H.schluesselWinkel(sa.s))>.05)aktiv=true;
    }
    const sa=S[sel];
    if(sa)$('schluessel').setAttribute('transform','translate('+sa.P.kx+' '+sa.P.ky+') rotate('+sa.wAnz.toFixed(1)+')');
    if(zeichneGabel(dt,jetztMs()))aktiv=true;
    zeichneSkala();zeichneWellen();zahlenAktualisieren();
    if(halt)aktiv=true;
    return aktiv;
  }
  function schleife(now){
    rafId=0;const dt=letzt?Math.min(.1,(now-letzt)/1000):.016;letzt=now;
    if(halt){
      const sa=S[halt.i],el=(jetztMs()-halt.t0)/1000;
      if(el>=H.HALTE_SCHWELLE){
        const s=H.haltenSchritt(sa.s,halt.r,halt.tLast-H.HALTE_SCHWELLE,el-halt.tLast,w);halt.tLast=el;
        if(s!==sa.s){sa.s=s;aenderung(sa)}
        if(w.auto&&!halt.geklungen){halt.geklungen=true;zupfen(halt.i,w.auto===2?'gabel':null,true)}   // der Ton steigt mit dem Drehen
      }
    }
    const aktiv=zeichneAlles(dt);
    messwerte();
    if(aktiv)anstossen();else if(!rafId)letzt=0;
  }
  const anstossen=()=>{if(!rafId)rafId=requestAnimationFrame(schleife)};

  /* ---- Bedienung ---- */
  function waehle(i,sage){
    if(wissenAn){wissenAn=false}
    sel=i;S.forEach(a=>{a.g.setAttribute('aria-checked',a.i===i?'true':'false')});
    if(sage)meldung(ansageText(S[i]));
    if(intro&&intro.schritt===2&&i!==0)introEnde();
    pruefeWarnung();zeichneAlles(0);anstossen();messwerte();sprechAktualisieren();
  }
  function ansageText(sa){return H.ansage(sa.i+1,S.length,sa.ok,w,sa.s)}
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
  function pruefe(i,immer){
    const sa=S[i],ok=H.gestimmt(sa.s,w.tol),war=sa.ok;
    sa.ok=ok;aktualisiereAria(sa);
    if(ok!==war||immer)meldung(ansageText(sa));
    if(ok&&!war&&intro&&intro.schritt===1&&i===sel)introSchritt(2);
    if(ok&&!war&&w.zahlen&&!intro&&sp.lies(KEY_WISSEN)!=='1'){sp.schreib(KEY_WISSEN,'1');setTimeout(()=>{wissenAn=true;sprechAktualisieren()},2200)}
    const alle=S.every(a=>a.ok);
    if(alle&&!fertig){fertig=true;stufeGeschafft();zeigeSchluss()}
    else if(!alle&&fertig){fertig=false;neuFrei=false;sprechAktualisieren()}
    zeichneAlles(0);anstossen();sprechAktualisieren();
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
    refVoice=art==='harfe'?T.kleineHarfe(sa.f0,{t0}):T.gabel(sa.f0,{t0});refArt=art;refT=jetztMs();
    const knopf=$(art==='harfe'?'b-harfe':'b-gabel');if(knopf){knopf.classList.add('klingt');setTimeout(()=>knopf.classList.remove('klingt'),art==='harfe'?3000:2500)}
    anstossen();
  }
  const beide=(i,art)=>{zupfen(i,art)};

  function haltStart(r,quelle){
    if(halt)return;T.entsperren();T.laden();
    wissenAn=false;
    halt={r,t0:jetztMs(),s0:S[sel].s,i:sel,quelle,tLast:H.HALTE_SCHWELLE,geklungen:false};
    $(r>0?'straffer':'lockerer').classList.add('gedrueckt');
    anstossen();sprechAktualisieren();
  }
  function haltEnde(){
    if(!halt)return;
    const h=halt;halt=null;const sa=S[h.i],el=(jetztMs()-h.t0)/1000;
    if(el<H.HALTE_SCHWELLE)sa.s=H.klemme(h.s0+h.r*w.fein,H.S_MIN,H.S_MAX);                                // Tipp: ein kleiner Schritt
    else sa.s=H.haltenSchritt(sa.s,h.r,h.tLast-H.HALTE_SCHWELLE,Math.max(0,el-h.tLast),w);
    $('straffer').classList.remove('gedrueckt');$('lockerer').classList.remove('gedrueckt');
    aenderung(sa);
    if(el>=H.HALTE_SCHWELLE&&intro&&intro.schritt===0&&h.i===sel){introSchritt(H.gestimmt(sa.s,w.tol)?2:1)}
    if(w.auto)zupfen(h.i,w.auto===2?'gabel':null);else pruefe(h.i,false);
    messwerte();anstossen();
  }

  /* ---- Schluss, Stufen, Freischaltung ---- */
  function zeigeSchluss(){
    meldung(neuFrei?H.FREISCHALT_SATZ:H.TEXTE.schluss);
    sprechAktualisieren();
    // ruhiger Lauf über die Saiten, von tief nach hoch
    T.entsperren();
    const reihe=[...S].sort((a,b)=>a.f0-b.f0), t0=T.ctx?T.ctx.currentTime+.4:undefined;
    reihe.forEach((sa,k)=>{
      const dt=.34*k;
      if(T.ctx)T.saite(sa.f0,{klang:w.klang,t0:t0+dt});
      setTimeout(()=>{sa.tPluck=jetztMs();anstossen()},400+dt*1000);
    });
  }
  /* Eine Stufe ganz gestimmt: merken; Stufe 3 geht auf, wenn Stufe 2 zum ersten Mal ganz gestimmt ist (Stufe 2 nach Stufe 1, wenn der Schalter an ist). */
  function stufeGeschafft(){
    const vor=[2,3].map(st=>H.stufeFrei(st,stand,{...w,frei:0}));
    stand=H.standFertig(stand,w.stufe);sp.schreib(KEY,JSON.stringify(stand));
    const nach=[2,3].map(st=>H.stufeFrei(st,stand,{...w,frei:0}));
    neuFrei=(vor[0]!==nach[0]&&w.stufe===1)||(vor[1]!==nach[1]&&w.stufe===2);
    baueStufen();
  }
  function baueStufen(){
    const c=$('stufenchips');while(c.firstChild)c.removeChild(c.firstChild);
    const hinweise=[];
    for(const st of [1,2,3]){
      const frei=H.stufeFrei(st,stand,w);
      const b=ht('button',{type:'button',class:'chip',id:'stufe-'+st,'aria-pressed':String(w.stufe===st)},c);
      b.appendChild(document.createTextNode('Stufe '+st+': '+H.STUFEN[st].name));
      if(!frei){
        b.setAttribute('aria-disabled','true');b.setAttribute('aria-describedby','stufenhinweis');
        const l=sv('svg',{viewBox:'0 0 14 16',width:12,height:14,'aria-hidden':'true',style:'margin-left:5px;vertical-align:-2px'},b);
        sv('rect',{x:2,y:7,width:10,height:8,rx:1.5,fill:'currentColor'},l);sv('path',{d:'M4.5 7V5a2.5 2.5 0 0 1 5 0v2',fill:'none',stroke:'currentColor','stroke-width':1.6},l);
        hinweise.push(H.SPERRSATZ[st]);
      }
      if(neuFrei&&frei&&((st===3&&w.stufe===2)||(st===2&&w.stufe===1)))b.classList.add('neu');
      b.addEventListener('click',()=>{if(!frei){meldung(H.SPERRSATZ[st]);return}setzeStufe(st)});
    }
    $('stufenhinweis').textContent=hinweise.join(' ');
  }
  function setzeStufe(st){
    if(!H.stufeFrei(st,stand,w))return;
    const a=w;
    w={...H.GRUND(st),tempo:a.tempo,fein:a.fein,klang:a.klang,kammer:a.kammer,weg2:a.weg2,start:a.start,sperre2:a.sperre2,frei:a.frei};
    stand=H.standWahl(stand,st);sp.schreib(KEY,JSON.stringify(stand));
    sel=0;fertig=false;neuFrei=false;wissenAn=false;
    schreibe();baue();einstellungen();baueStufen();layout();
    introStart();
    sprechAktualisieren();
  }
  function layout(){
    $('steuer').classList.toggle('mitskala',!!w.skala);$('steuer').classList.toggle('ohneskala',!w.skala);
    $('zahlen').hidden=!w.zahlen;
    $('bauerbild').hidden=!w.bauer;
    passe();
    zeichneAlles(0);
  }
  /* Größe: Das Bild behält sein Seitenverhältnis (1280 x 714) und nimmt die Bühne so groß wie möglich ein; Skala und Knöpfe liegen im dunklen Bereich rechts im Bild,
     auf dem Telefon quer (niedrig) rechts neben dem Bild; die Maße der Bedienelemente folgen dem Maßstab u. */
  function passe(){
    const b=$('buehne'), W=b.clientWidth, Hh=b.clientHeight;if(!W||!Hh)return;
    phone=innerHeight<=480;
    const reserve=phone?152:0, u=Math.min((W-reserve)/BW,Hh/BH), bw=BW*u, bh=BH*u;
    const l=Math.max(0,(W-reserve-bw)/2), t=Math.max(0,(Hh-bh)/2), r=$('bildrahmen'), s=$('steuer');
    Object.assign(r.style,{left:l+'px',top:t+'px',width:bw+'px',height:bh+'px'});
    b.style.setProperty('--u',u.toFixed(4));s.style.setProperty('--u',u.toFixed(4));
    if(phone)Object.assign(s.style,{left:(l+bw+8)+'px',top:t+'px',width:(reserve-14)+'px',height:bh+'px'});
    else Object.assign(s.style,{left:(l+1052*u)+'px',top:(t+372*u)+'px',width:(222*u)+'px',height:(336*u)+'px'});
    wellenAus=phone;                                       // auf dem Telefon darf das Wellenbild entfallen
    zeichneWellen();
  }

  /* ---- Sprechfeld: Einführung, Worte des Instrumentenbauers, Schluss ---- */
  function sprechAktualisieren(){
    const sa=S[sel];if(!sa)return;
    let text,zeigeWeiter=false,zeigeNeu=false,naechste=null,skip=false;
    $('bauerbild').hidden=!w.bauer;
    if(fertig){
      text=neuFrei?H.FREISCHALT_SATZ:H.TEXTE.schluss;zeigeNeu=true;
      const nx=w.stufe+1;
      if(neuFrei&&nx<=3&&H.stufeFrei(nx,stand,w))naechste={st:nx,text:nx===3?'Nach Gehör versuchen':'Mit Lichtschein versuchen'};
    }else if(intro){
      const k=intro.schritt;
      const loser=sa.s>=1;
      text='Schritt '+(k+1)+' von 3: '+(k===0?(loser?H.TEXTE.intro0Locker:H.TEXTE.intro[0]):H.TEXTE.intro[k]);
      skip=sp.lies(KEY_INTRO)==='1';
    }else if(wissenAn&&w.zahlen){
      text=H.WISSEN_HZ;
    }else if(w.bauer){
      text=H.richtungsWort(H.cent(sa.s),w.tol).text;
    }else{
      text=H.TEXTE.einfuehrung[sprechNr];zeigeWeiter=true;
    }
    if($('satz').textContent!==text)$('satz').textContent=text;
    $('weiter').hidden=!zeigeWeiter;$('neu').hidden=!zeigeNeu;$('ueberspringen').hidden=!skip;
    const nb=$('naechste');nb.hidden=!naechste;if(naechste){nb.textContent=naechste.text;nb.dataset.stufe=naechste.st}
    $('sprech').classList.toggle('schluss',fertig);
    hilfeZeigen();hervorAnwenden();
  }
  function introStart(){
    intro=null;
    if(w.stufe===1&&w.skala&&!introAus)intro={schritt:0};
  }
  function introSchritt(k){if(intro){intro.schritt=Math.max(intro.schritt,k);sprechAktualisieren()}}
  function introEnde(){if(!intro)return;intro=null;sp.schreib(KEY_INTRO,'1');sprechAktualisieren()}
  function hervorAnwenden(){
    for(const e of document.querySelectorAll('.hervor'))e.classList.remove('hervor');
    S.forEach(a=>a.rahmen.classList.remove('hervorSvg'));
    if(!intro)return;
    const sa=S[sel];
    if(intro.schritt===0)$(sa.s>=1?'lockerer':'straffer').classList.add('hervor');
    else if(intro.schritt===1)$('skalabox').classList.add('hervor');
    else zeichneAlles(0);
  }

  /* ---- Skala der Hilfe ---- */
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
    if(!skalaZeiger||!w.skala)return;
    const sa=S[sel];if(!sa)return;
    const c=H.cent(sa.s), y=SK_MID-H.skalaPos(c)*SK_HALB, z=H.skalaPos(w.tol)*SK_HALB, im=H.imZiel(c,w.tol);
    skalaZone.setAttribute('y',(SK_MID-z).toFixed(1));skalaZone.setAttribute('height',(2*z).toFixed(1));
    skalaZone.setAttribute('stroke',im?'#ffd24a':'#fff');skalaZone.setAttribute('stroke-width',im?4:2);
    skalaZeiger.setAttribute('transform','translate(0 '+y.toFixed(1)+')');
    skalaZeiger.dreieck.setAttribute('fill',im?'#ffd24a':'#fff');
    skalaNote.setAttribute('y',(SK_MID+9).toFixed(1));skalaNote.textContent=w.zahlen?namen[sa.id]:'';
    skalaZone.setAttribute('data-im-ziel',im?'1':'0');skalaZone.setAttribute('stroke',im?'#ffd24a':'#fff');
  }
  /* Zahlen als Zusatzwissen: Notenname, Ziel und jetzige Frequenz */
  function zahlenAktualisieren(){
    if(!w.zahlen)return;
    const sa=S[sel];if(!sa)return;
    const z=H.anzeigeZahlen(sa,sa.s,namen), t=z.note+': Ziel '+z.ziel+' Hz\njetzt: '+z.jetzt+' Hz', el=$('zahlen');
    if(el.textContent!==t)el.textContent=t;
  }

  /* ---- Bedienelemente aufbauen ---- */
  function grosserPfeil(auf){
    const a=sv('svg',{viewBox:'0 0 44 44','aria-hidden':'true'});
    sv('path',{d:auf?'M22 6L6 24h9v14h14V24h9z':'M22 38L6 20h9V6h14v14h9z',fill:'#2b1a08'},a);
    return a;
  }
  function gabelIcon(){const a=ht('img',{src:IMG+'gegenstaende/stimmgabel.webp',alt:'',draggable:'false'});return a}
  function kleineHarfeIcon(){const a=sv('svg',{viewBox:'0 0 26 26','aria-hidden':'true'});sv('path',{d:'M5 23V5M5 5Q15 0 21 10L8 23M10 20V9M14 16V7M18 13V9',fill:'none',stroke:'#f3dc9c','stroke-width':2,'stroke-linecap':'round'},a);return a}
  function zupfIcon(){const a=sv('svg',{viewBox:'0 0 26 26','aria-hidden':'true'});sv('path',{d:'M13 2v22M13 8q5 2 0 6t0 8',fill:'none',stroke:'#f3dc9c','stroke-width':2,'stroke-linecap':'round'},a);return a}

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
    addEventListener('pointerup',haltEnde);addEventListener('pointercancel',haltEnde);addEventListener('blur',haltEnde);
    document.addEventListener('contextmenu',ev=>{if($('buehne').contains(ev.target))ev.preventDefault()});
    const a=$('aktion');
    const kn=(id,text,icon,fn)=>{const b=ht('button',{id,type:'button'},a);b.appendChild(icon);b.appendChild(document.createTextNode(text));b.addEventListener('click',fn);return b};
    kn('b-zupf','Zupfen',zupfIcon(),()=>zupfen(sel));
    kn('b-gabel','Stimmgabel',gabelIcon(),()=>referenz(sel,'gabel'));
    kn('b-beide','Beide zusammen',gabelIcon(),()=>beide(sel,'gabel'));
    kn('b-harfe','Kleine Harfe',kleineHarfeIcon(),()=>referenz(sel,'harfe'));
    kn('b-beide-harfe','Saite und kleine Harfe',kleineHarfeIcon(),()=>beide(sel,'harfe'));
    $('b-harfe').hidden=$('b-beide-harfe').hidden=!w.weg2;
    $('weiter').addEventListener('click',sprich);
    $('neu').addEventListener('click',()=>{w.start=w.start%9999+1;fertig=false;neuFrei=false;schreibe();baue();einstellungen();sprechAktualisieren()});
    $('naechste').addEventListener('click',()=>setzeStufe(Number($('naechste').dataset.stufe)));
    $('ueberspringen').addEventListener('click',()=>introEnde());
    document.addEventListener('keydown',tasten);document.addEventListener('keyup',tastenHoch);
  }
  const sprich=()=>{const t=H.TEXTE.einfuehrung;sprechNr=(sprechNr+1)%t.length;sprechAktualisieren()};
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
    try{history.replaceState(null,'',location.pathname+(q?'?'+q:''))}catch(e){}
    $('kopie').textContent=H.werteText(w)+'\nAdresse: '+location.href;
  }
  function einstellungen(){
    const e=$('einst');while(e.firstChild)e.removeChild(e.firstChild);
    const regler=(name,text,k,min,max,step,fmt,wirkt)=>{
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
    ht('h2',{},e,'Hilfen (Stufe 1: alle an)');
    waehler('Zahlen zeigen','zahlen',an,wirk);
    waehler('Skala','skala',an,wirk);
    waehler('Instrumentenbauer','bauer',an,wirk);
    waehler('Wellenbild','wellen',an,wirk);
    waehler('Feiner am Ziel','nah',an);
    waehler('Klang beim Loslassen','auto',[[0,'aus'],[1,'Saite'],[2,'Saite und Gabel']]);
    waehler('Lichtschein','schein',an);
    waehler('Richtung zeigen','hilfe',an,()=>{S.forEach(aktualisiereAria);hilfeZeigen()});
    ht('h2',{},e,'Aufgabe');
    const z0=ht('div',{class:'zeile'},e);ht('b',{},z0,'Saiten');
    const sl=ht('select',{id:'s-n','aria-label':'Zahl der Saiten'},z0);[2,3,4].forEach(n=>{const o=ht('option',{value:n},sl,String(n));if(n===w.n)o.selected=true});
    sl.addEventListener('change',()=>{w.n=Number(sl.value);schreibe();sel=0;baue();pruefeAlle()});
    regler('tol','Toleranz','tol',2,30,1,v=>'±'+v+' Cent',()=>{S.forEach(a=>{a.ok=false});pruefeAlle(true)});
    regler('max','Verstimmung','max',100,400,25,v=>'bis '+v+' Cent',()=>{baue();pruefeAlle()});
    regler('tempo','Tempo','tempo',.05,.5,.01,v=>v.toFixed(2)+'/s');
    regler('fein','Feinschritt','fein',.001,.02,.001,v=>v.toFixed(3));
    waehler('Klang','klang',[['synth','Saite (Web Audio)'],['sample','Harfentöne des Spiels']],()=>{if(w.klang==='sample'){T.entsperren();T.laden()}});
    waehler('Kammerton','kammer',[[440,'a¹ = 440 Hz'],[435,'a¹ = 435 Hz']],()=>{T.setzeKammer(w.kammer);baue();pruefeAlle()});
    waehler('Zweiter Weg','weg2',[[0,'aus'],[1,'kleine Harfe']],()=>{$('b-harfe').hidden=$('b-beide-harfe').hidden=!w.weg2});
    const z1=ht('div',{class:'zeile'},e);ht('label',{for:'startzahl'},z1,'Startzahl');
    const st=ht('input',{type:'number',id:'startzahl',min:1,max:9999,value:w.start,style:'width:5.5rem'},z1);
    st.addEventListener('change',()=>{w.start=Math.round(H.klemme(Number(st.value)||1,1,9999));st.value=w.start;schreibe();baue();pruefeAlle()});
    ht('h2',{},e,'Stufen und Freischaltung');
    waehler('Stufe 2','sperre2',[[0,'von Anfang an'],[1,'erst nach Stufe 1']],()=>baueStufen());
    const z2=ht('div',{class:'zeile'},e);
    const b1=ht('button',{type:'button',class:'knopf',id:'intro-neu'},z2,'Einführung noch einmal');
    b1.addEventListener('click',()=>{sp.loesch(KEY_INTRO);sp.loesch(KEY_WISSEN);if(w.skala){sel=0;introAus=false;intro={schritt:0};sprechAktualisieren()}});
    const b2=ht('button',{type:'button',class:'knopf',id:'frei-zurueck'},z2,'Freischaltung zurücksetzen');
    b2.addEventListener('click',()=>{sp.loesch(KEY);stand=H.standLesen(null);neuFrei=false;if(!H.stufeFrei(w.stufe,stand,w))setzeStufe(1);else baueStufen();sprechAktualisieren()});
    ht('p',{class:'klein'},e,'Stufe 3 geht auf, wenn Stufe 2 einmal ganz gestimmt ist. Mit „frei=1“ in der Adresse ist alles frei (dann bleibt der Speicher unberührt).');
    schreibe();
  }
  function hilfeZeigen(){
    for(const id of['straffer','lockerer'])$(id).classList.remove('tipp','puls');
    const sa=S[sel];if(!sa||!(w.hilfe||w.bauer))return;
    const r=H.richtung(sa.s,w.tol);
    if(r){$(r).classList.add('tipp');if(w.bauer)$(r).classList.add('puls')}
  }
  function pruefeAlle(still){S.forEach(a=>{const ok=H.gestimmt(a.s,w.tol);if(ok!==a.ok){a.ok=ok;aktualisiereAria(a)}});fertig=false;if(S.length&&S.every(a=>a.ok)){fertig=true;stufeGeschafft();zeigeSchluss()}zeichneAlles(0);anstossen();sprechAktualisieren()}
  let messT=-1e9;
  function messwerte(){
    const n=jetztMs();if(n-messT<200)return;messT=n;
    $('mess').textContent=S.map(a=>'Saite '+(a.i+1)+' ('+a.id+'): Spannung '+a.s.toFixed(3)+', '+H.cent(a.s).toFixed(1)+' Cent, '+freq(a).toFixed(2)+' Hz (Soll '+a.f0.toFixed(2)+'), Schwebung '+H.schwebung(freq(a),a.f0).toFixed(2)+'/s, '+H.zustand(a.s)+(a.ok?', gestimmt':'')).join('\n');
  }

  function schublade(auf){$('rechts').classList.toggle('offen',auf);$('einsttaste').setAttribute('aria-expanded',String(auf))}
  /* ---- Start ---- */
  function start(){
    const t=$('texte');
    for(const x of H.TEXTE.einfuehrung)ht('p',{},t,'„'+x+'“');
    ht('p',{},t,'Stufe 1, Einführung: '+H.TEXTE.intro.map((x,i)=>(i+1)+'. „'+x+'“').join(' '));
    ht('p',{},t,'Instrumentenbauer, Stufe 1: '+Object.values(H.TEXTE.bauer).map(x=>'„'+x+'“').join(' '));
    ht('p',{},t,'Zu straff: „'+H.TEXTE.warnung+'“');ht('p',{},t,'Zum Schluss: „'+H.TEXTE.schluss+'“');
    ht('p',{},t,'Stufe 3 gesperrt: „'+H.SPERRSATZ[3]+'“ (Stufe 2, falls gesperrt: „'+H.SPERRSATZ[2]+'“) Freigeschaltet: „'+H.FREISCHALT_SATZ+'“');
    ht('p',{},t,'Wissen zu den Zahlen: „'+H.WISSEN_HZ+'“');
    baueSkala();baueSteuerung();einstellungen();baue();baueStufen();layout();
    $('einsttaste').addEventListener('click',()=>schublade(!$('rechts').classList.contains('offen')));
    $('schliessen').addEventListener('click',()=>schublade(false));
    if(roh.get('einst')==='1')schublade(true);
    if(window.ResizeObserver)new ResizeObserver(()=>passe()).observe($('buehne'));addEventListener('resize',passe);
    T.setzeKammer(w.kammer);
    introStart();sprechAktualisieren();
    $('kopieren').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('kopie').textContent);$('kopieren').textContent='Kopiert'}catch(e){const r=document.createRange();r.selectNodeContents($('kopie'));const s=getSelection();s.removeAllRanges();s.addRange(r);$('kopieren').textContent='Markiert, bitte kopieren'}});
    for(const e of ['pointerup','touchend','click','keydown'])document.addEventListener(e,()=>T.entsperren(),{passive:true});   // iOS schaltet Audio erst bei Loslassen oder Klick frei
    mq.addEventListener&&mq.addEventListener('change',()=>{zeichneAlles(0)});
  }
  start();
  /* Zugriff für die Browser-Tests (ohne Ohr) und für die Fotos */
  return{
    stand:()=>({sel,w:{...w},fertig,intro:intro?intro.schritt:null,speicher:{...stand},neuFrei,saiten:S.map(a=>({id:a.id,s:a.s,f0:a.f0,f:freq(a),cent:H.cent(a.s),ok:a.ok,zustand:H.zustand(a.s),schein:a.scheinArt||'aus',glow:a.glow,amp:a.amp}))}),
    setze:(i,s)=>{S[i].s=H.klemme(s,H.S_MIN,H.S_MAX);S[i].wAnz=H.schluesselWinkel(S[i].s);aenderung(S[i]);zeichneAlles(0);anstossen();messwerte()},
    waehle:i=>S[i].g.focus(),pruefe:i=>pruefe(i,true),zupfen,referenz,beide,T,protokoll:T.protokoll,
    zeitlupe:()=>zeichneAlles(0)};
})();
