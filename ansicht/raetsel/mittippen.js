"use strict";
/* Mittippen mit Zielkreis (B18). Aus ansicht.js unverändert hierher verschoben (Umbau Schritt 1).
   klickSpielen, taktSpiel, spielFenster, selbstSpielenAnbieten.
   Enthält auf oberster Ebene: tzErklaert, klickSpielen, taktSpiel, spielFenster, selbstSpielenAnbieten.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* ---------- Mittippen mit Zielkreis (B18) ----------
   Ein fester Kreis ist die Tippfläche (mindestens 64 Pixel); die Zählzeiten laufen als Punkte von rechts auf ihn zu, die Eins groß. Das Kind tippt, wenn ein Punkt
   in der Mitte liegt (Maus, Finger, Leertaste). Eine Runde: ein ganzer Takt Klicks im Tempo des Stücks mit großen Zahlen, dann setzt die Musik ein, vier Takte
   (bei Zweivierteln acht); danach der Fazit-Satz, eine kurze Pause und die nächste Runde, bis das Kind stoppt. Anfangs zählt nur die Eins, das Kind kann auf alle
   Zählzeiten umschalten. Die Punkte hängen an der Zeit der Musik (mu.currentTime), solange sie klingt, sonst an einer eigenen Uhr (Einzählen, Ton aus).
   Bei „Bewegung reduzieren“ rücken die Punkte in ganzen Zählzeiten vor. Zustand zum Prüfen in window.__takt, Klicks in window.__klicks.
   Wo die Daten keine Zählzeiten haben, wird das Mittippen nicht angeboten (taktPlan liefert null). */
let tzErklaert=false;
function klickSpielen(betont){
  const T=SPIEL&&SPIEL.instrumente,ton=T&&(betont?T.triangel&&T.triangel.toene.gedaempft:T.tamburin&&T.tamburin.toene.schuettler);
  if(!ton)return;(window.__klicks=window.__klicks||[]).push(ton.datei);
  if(P.mute)return;
  tonPuffer(ton.datei).then(buf=>{const c=ktx();if(!buf||!c)return;const q=c.createBufferSource();q.buffer=buf;q.connect(c.destination);q.start(0,Math.max(0,(ton.vorlauf_ms||0)/1000));TOENE_AN.add(q);q.onended=()=>TOENE_AN.delete(q)})}
function taktSpiel(host,o){
  host.classList.add('tz');
  const g=gen,S={phase:'bereit',runde:0,modus:'eins',klicks:0,tipps:0,genau:0,fast:0,verpasst:0,ziele:0,rGenau:0,rFast:0,rZiele:0,aktiv:false,zahl:0};
  window.__takt=S;
  setHTML(host,`<div class="tz-erkl"><p>Tippe auf den Kreis, wenn ein Punkt genau in der Mitte ist. Der große Punkt ist die Eins. Vorher zählt es einen Takt ein.</p></div>
<div class="tz-bahn"><span class="tz-demo" aria-hidden="true"></span><span class="tz-zahl" aria-hidden="true"></span><button type="button" class="tz-kreis" id="${o.kreisId}" aria-label="${esc(o.kreisText||'Im Takt tippen')}"><span aria-hidden="true">${o.kreisZeichen||''}</span></button></div>
<div class="row2 tz-knoepfe"><button type="button" class="btn sm gold tz-los" data-tz="los">▶ Los</button><div class="row2 tz-modus" role="group" aria-label="Welche Zählzeiten?"><button type="button" class="btn sm gold" data-tzm="eins" aria-pressed="true">Nur die Eins</button><button type="button" class="btn sm alt" data-tzm="alle" aria-pressed="false">Alle Zählzeiten</button></div><button type="button" class="btn sm alt" data-tz="hilfe">❔ Wie geht das?</button></div>`);
  const bahn=host.querySelector('.tz-bahn'),kreis=host.querySelector('.tz-kreis'),zahl=host.querySelector('.tz-zahl'),los=host.querySelector('[data-tz="los"]'),stand=o.stand;
  let plan=null,punkte=[],benutzt=new Set(),zeit=[],raf=0,vStart=0,spaet=0;
  const sag=t=>{if(stand)stand.textContent=t},phase=p=>{S.phase=p;host.dataset.phase=p};
  host.dataset.phase='bereit';
  const modus=m=>{S.modus=m;host.querySelectorAll('[data-tzm]').forEach(b=>{const an=b.dataset.tzm===m;b.classList.toggle('gold',an);b.classList.toggle('alt',!an);b.setAttribute('aria-pressed',String(an))});punkte.forEach(p=>p.el.classList.toggle('nebenher',m==='eins'&&p.b.gewicht!=='stark'))};
  host.querySelectorAll('[data-tzm]').forEach(b=>b.onclick=()=>modus(b.dataset.tzm));
  const istZiel=p=>S.modus==='alle'||p.b.gewicht==='stark';
  /* die Zeit der Musik: die Datei, solange sie klingt, sonst die eigene Uhr (negativ während des Einzählens) */
  const jetzt=()=>{
    if(!P.mute&&S.phase==='spielt'&&!mu.paused&&mu.currentTime>0&&zeitenSchluessel(mu.currentSrc||mu.src)===o.schluessel)return mu.currentTime;
    return(performance.now()-vStart)/1000-plan.z*plan.p+plan.t0};
  const frame=()=>{
    raf=0;if(g!==gen||!host.isConnected||!S.aktiv)return;
    const t=jetzt(),br=bahn.clientWidth,kx=kreis.offsetLeft+kreis.offsetWidth/2,pps=Math.max(60,(br-kx-14)/2.2),stufen=ruhig();
    punkte.forEach(p=>{
      let dt=p.b.t-t;
      if(stufen)dt=dt>0?Math.ceil(dt/plan.p-1e-9)*plan.p:(dt>-.25?0:-plan.p);
      const sicht=dt>-.6&&dt<2.3,r=p.r;
      if(sicht!==p.sicht){p.sicht=sicht;p.el.hidden=!sicht}
      if(sicht)p.el.style.transform=`translate(${(kx+dt*pps-r).toFixed(1)}px,-50%)`;
      if(!p.fertig&&p.b.t-t<-.25){p.fertig=true;if(istZiel(p)&&!benutzt.has(p.i)){S.verpasst++;S.ziele++;S.rZiele++;p.el.classList.add('verpasst')}}});
    if(S.phase==='spielt'&&(t>=plan.tEnde||(!P.mute&&mu.ended&&performance.now()-spaet>600)))return rundeEnde();
    raf=requestAnimationFrame(frame)};
  const rundeStart=()=>{
    S.runde++;S.rGenau=S.rFast=S.rZiele=0;benutzt=new Set();
    punkte.forEach(p=>{p.fertig=false;p.sicht=null;p.el.className='tz-p '+p.b.gewicht+((S.modus==='eins'&&p.b.gewicht!=='stark')?' nebenher':'');p.el.hidden=true});
    phase('einzaehlen');vStart=performance.now();S.zahl=0;sag(S.runde>1?'Noch eine Runde: zähl mit!':'Zähl mit: gleich geht es los.');
    for(let k=0;k<plan.z;k++)zeit.push(later(()=>{S.zahl=k+1;S.klicks++;zahl.textContent=String(k+1);zahl.classList.remove('puls');void zahl.offsetWidth;zahl.classList.add('puls');klickSpielen(k===0)},k*plan.p*1000));
    zeit.push(later(()=>{zahl.textContent='';phase('spielt');spaet=performance.now();
      if(!P.mute){mu.onerror=null;mu.src=o.quelle;const pr=mu.play();if(pr&&pr.catch)pr.catch(()=>{})}
      sag('Tipp auf den Kreis, wenn ein Punkt in der Mitte ist.')},Math.max(0,(plan.z*plan.p-plan.t0)*1000)));
    if(!raf)raf=requestAnimationFrame(frame)};
  const rundeEnde=()=>{
    stopClip();phase('pause');
    S.fazit=taktFazit(S.rGenau,S.rFast,S.rZiele);sag(S.fazit+' Gleich geht es weiter.');
    zeit.push(later(()=>{if(S.aktiv&&S.phase==='pause')rundeStart()},2800))};
  const stopp=()=>{
    if(!S.aktiv)return;S.aktiv=false;zeit.forEach(clearTimeout);zeit=[];cancelAnimationFrame(raf);raf=0;stopClip();toeneStill();zahl.textContent='';
    punkte.forEach(p=>{p.el.hidden=true});phase('bereit');if(stoppAn&&stoppAn.knopf===los)stoppZurueck();
    sag(S.tipps?`${S.runde} Runde${S.runde===1?'':'n'} geübt: ${S.genau} ganz genau, ${S.fast} fast. Gut gemacht!`:'Tipp beim nächsten Mal mit!');
    los.innerHTML='▶ Los';if(host.contains(document.activeElement))los.focus()};
  const start=()=>{
    if(!plan||S.aktiv)return;tzErklaert=true;host.classList.add('erklaert');S.aktiv=true;S.runde=0;S.genau=S.fast=S.verpasst=S.ziele=S.tipps=0;
    stoppKnopf(los,stopp,()=>S.aktiv);if(P.mute)los.innerHTML='⏹ Stopp';kreis.focus();rundeStart()};
  los.onclick=()=>{if(S.aktiv)stopp();else start()}; // mit Ton klickt der Stopp-Hörer des Fensters zuerst (klangStopp), bei Ton aus dieser Zweig
  host.querySelector('[data-tz="hilfe"]').onclick=()=>{stopp();host.classList.remove('erklaert');sag('');los.focus()};
  const tippe=()=>{
    if(g!==gen)return;
    if(o.schlag)tonSpielen(o.schlag);
    if(!S.aktiv||(S.phase!=='spielt'&&S.phase!=='einzaehlen')){if(!S.aktiv)sag('Drück erst auf „Los“, dann zählt es ein.');return}
    S.tipps++;const t=jetzt(),r=tippZiel(t,plan.beats,benutzt,S.modus);
    if(r.art==='nichts'){kreis.classList.remove('genau','fast');return}
    benutzt.add(r.i);const p=punkte[r.i];p.fertig=true;p.el.classList.add(r.art);S.ziele++;S.rZiele++;
    if(r.art==='genau'){S.genau++;S.rGenau++}else{S.fast++;S.rFast++}
    kreis.classList.remove('genau','fast');void kreis.offsetWidth;kreis.classList.add(r.art);
    sag(r.art==='genau'?'Genau!':'Fast!');
    later(()=>kreis.classList.remove('genau','fast'),ruhig()?500:320)};
  /* pointerdown tippt ohne Verzug; der folgende click (Maus, Finger) zählt nicht noch einmal, ein click ohne vorheriges pointerdown (Tastatur, Hilfstechnik) schon */
  let pd=0;
  kreis.addEventListener('pointerdown',e=>{if(e.button>0)return;pd=performance.now();tippe()});
  kreis.addEventListener('click',()=>{if(pd&&performance.now()-pd<700){pd=0;return}tippe()});
  /* Tastatur auf dem Kreis: Leertaste und Eingabe tippen beim Drücken (nicht erst beim Loslassen) */
  kreis.addEventListener('keydown',e=>{if(e.key!==' '&&e.key!=='Enter')return;e.preventDefault();if(!e.repeat)tippe()});
  kreis.addEventListener('keyup',e=>{if(e.key===' ')e.preventDefault()});
  S.tippe=tippe;
  Promise.all([zeitenHolen(),spielIndex()]).then(()=>{
    if(g!==gen||!host.isConnected)return;
    const e=ZEITEN&&o.schluessel&&ZEITEN.dateien[o.schluessel];plan=taktPlan(e,o.takt);
    if(!plan){phase('fehlt');host.querySelector('.tz-erkl').textContent='Zu diesem Stück gibt es noch keine Zählzeiten.';return}
    S.plan=plan;
    const r={stark:17,mittel:13,leicht:10};
    plan.beats.forEach((b,i)=>{const el=document.createElement('span');el.className='tz-p '+b.gewicht;el.setAttribute('aria-hidden','true');el.hidden=true;bahn.appendChild(el);punkte.push({el,b,i,r:r[b.gewicht],fertig:false,sicht:null})});
    modus('eins');
    if(tzErklaert){host.classList.add('erklaert');if(o.auto)start()}
    else if(o.fokus)los.focus()});
  S.stopp=stopp;
  return{stopp,start,tippe,zustand:S,los:()=>los,kreis:()=>kreis,erklaert:()=>tzErklaert}}
/* Das Fenster zum Spielen. art 'melodie' (ins: Instrument-id mit Tönen, mel: Melodie-id) oder 'takt' (ins: Schlaginstrument). nachher: nach dem Ende (Klavier: Tschaikowskis Satz). */
function spielFenster(art,insId,melId,nachher,abbruch){
  const m=KATALOG.melodien[melId],K=KATALOG.instrumente[insId]||{};if(!m)return;
  let takt=null;
  const f=fenster('spielen','Spielen',()=>{if(takt)takt.stopp();stopVoice();stopClip();stoppZurueck();toeneStill();document.removeEventListener('keydown',taste,true);if(fertig&&nachher)nachher();else if(abbruch)abbruch()});
  let fertig=false,modus='gefuehrt',i=0,start=0,aufnahme=[],treffer=0,schlaege=0;
  const noten=m.noten,titel=art==='takt'?`🥁 Mittippen: ${esc(m.name)} mit ${esc(K.name||insId)}`:`🎶 ${esc(m.name)} auf ${insId==='klavier'?'dem Klavier':'der '+esc(K.name||insId)}`;
  setHTML(f.ov,`<div class="mbox"><div class="kopf"><div class="q" id="spielen-titel">${titel}</div><button class="btn sm alt" data-a="zu">✕ Schließen</button></div>
${P.mute?'<p class="note pton">Zum Spielen den Ton einschalten: oben 🔇 antippen.</p>':''}
<div class="spblatt">${notenbildVon({noten,takt:m.takt,schluessel:true,taktangabe:true,schluss:true})}</div>
${art==='melodie'?`<div class="row2 spmodus" role="group" aria-label="Wie spielen?"><button class="btn sm gold" data-m="gefuehrt" aria-pressed="true">Mit Hilfe</button><button class="btn sm alt" data-m="frei" aria-pressed="false">Frei</button></div>
<div class="sptasten" id="sptasten"></div><button class="btn gold sptipp" id="sptipp">👆 Nächste Note</button>`:`<div id="tz"></div>`}
<p class="note spstand" id="spstand" aria-live="polite"></p><div class="row2"><button class="btn sm alt" data-a="nochmal" hidden>🔁 Anhören</button></div></div>`);
  const svg=f.ov.querySelector('.spblatt svg.noten'),ellipsen=[...svg.querySelectorAll('ellipse.n')],stand=f.ov.querySelector('#spstand');
  const leuchte=j=>ellipsen.forEach((e,k)=>{e.classList.toggle('klingt',k===j);e.classList.toggle('gespielt',k<j)});
  f.ov.querySelector('[data-a="zu"]').onclick=()=>f.zu();
  spielIndex().then(()=>{
    const I=spielInstrument(SPIEL,insId,'gestrichen');
    if(art==='melodie'){
      const toene=noten.map(([n])=>tonFuer(I,n,K.lage||0));
      const tasten=[...new Set(noten.map(([n])=>noteMidi(n)))].sort((a,b)=>a-b);
      const nameVon=mi=>{const n=noten.find(([x])=>noteMidi(x)===mi);return n?n[0].replace(/\d/,'').replace('#','is').replace(/^(.)b$/,'$1es'):''};
      setHTML(f.ov.querySelector('#sptasten'),tasten.map((mi,k)=>`<button class="btn sm sptaste" data-midi="${mi}" style="--hoehe:${k}" aria-label="Ton ${esc(nameVon(mi))}">${esc(nameVon(mi))}</button>`).join(''));
      const zeigeModus=()=>{f.ov.querySelectorAll('[data-m]').forEach(b=>{const an=b.dataset.m===modus;b.classList.toggle('gold',an);b.classList.toggle('alt',!an);b.setAttribute('aria-pressed',String(an))});
        f.ov.querySelector('#sptasten').hidden=modus!=='frei';f.ov.querySelector('#sptipp').hidden=modus!=='gefuehrt';markiere()};
      const markiere=()=>{leuchte(fertig?-1:i);f.ov.querySelectorAll('.sptaste').forEach(b=>b.classList.toggle('naechste',!fertig&&+b.dataset.midi===noteMidi(noten[i]&&noten[i][0])))};
      const spiele=(k,mi)=>{if(fertig)return;if(!aufnahme.length)start=performance.now();
        const t=mi!=null&&mi!==noteMidi(noten[i][0])?tonFuer(I,noten.find(([n])=>noteMidi(n)===mi)[0],K.lage||0):toene[i];
        tonSpielen(t);aufnahme.push([performance.now()-start,t]);
        if(mi!=null&&mi!==noteMidi(noten[i][0])){stand.textContent='Hör genau: Welcher Ton kommt jetzt?';return}
        i++;stand.textContent=i<noten.length?`${i} von ${noten.length} Noten`:'';
        if(i>=noten.length){fertig=true;stand.textContent='Geschafft! Du hast die Melodie gespielt.';f.ov.querySelector('[data-a="nochmal"]').hidden=false;f.ov.querySelector('[data-a="nochmal"]').focus()}
        markiere()};
      f.ov.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{modus=b.dataset.m;zeigeModus()});
      f.ov.querySelector('#sptipp').onclick=()=>spiele(i,null);
      f.ov.querySelectorAll('.sptaste').forEach(b=>b.onclick=()=>spiele(i,+b.dataset.midi));
      /* Anhören: die gespielte Melodie in derselben Zeit; der Knopf wird zum Stopp (halt: geplante Töne verwerfen, klingende anhalten) */
      f.ov.querySelector('[data-a="nochmal"]').onclick=e=>{const b=e.currentTarget,a=aufnahme.slice();let aus=false;
        const uhr=a.map(([t,ton])=>later(()=>{if(!aus)tonSpielen(ton)},t)),bis=performance.now()+(a.length?a[a.length-1][0]:0)+1200;
        stoppKnopf(b,()=>{aus=true;uhr.forEach(clearTimeout);toeneStill()},()=>!aus&&performance.now()<bis)};
      zeigeModus();f.ov.querySelector('#sptipp').focus()}
    else{
      /* Mittippen mit Zielkreis (B18): Erklärung, Einzählen, Punkte laufen auf den Kreis zu; die Summen-Fassung (Klänge an ihrem Ort: das Kind summt selbst) */
      const schlag=I&&I.toene?Object.values(I.toene)[0]:null,quelle=klangQuellen(m,'summen')[0];
      mitlesen(svg,quelle);
      takt=taktSpiel(f.ov.querySelector('#tz'),{quelle,schluessel:zeitenSchluessel(quelle),takt:m.takt,schlag,stand,kreisId:'sptipp',kreisText:'Im Takt tippen (Leertaste)',kreisZeichen:'👆',auto:true,fokus:true})}});
  /* Leertaste spielt die nächste Note bzw. tippt; Ziffern nicht */
  function taste(e){if(e.key===' '&&!(e.target.closest&&e.target.closest('button'))){e.preventDefault();const b=f.ov.querySelector('#sptipp');if(b&&!b.hidden)b.click()}}
  document.addEventListener('keydown',taste,true)}
/* Klavier bei Tschaikowski (spielbar): nach seiner Antwort „Selbst spielen“ mit allen gehörten und benannten Melodien */
function selbstSpielenAnbieten(id,weiter){
  const r=WELT.spielen(W.z,RAEUME,id,KATALOG);
  if(!r||r.art!=='spielen'||!r.melodien.length)return weiter();
  const f=fenster('spielwahl','Selbst spielen',()=>{if(!W.naechsteAnsicht)weiter()});
  setHTML(f.ov,`<div class="mbox"><div class="q" id="spielwahl-titel">🎹 Selbst spielen?</div><div class="row2 spwahl">${r.melodien.map(m=>`<button class="btn gold" data-mel="${esc(m.id)}">${esc(m.name)}</button>`).join('')}</div><div class="row2"><button class="btn sm alt" data-a="nein">Nein, danke</button></div></div>`);
  f.ov.querySelector('[data-a="nein"]').onclick=()=>f.zu();
  f.ov.querySelectorAll('[data-mel]').forEach(b=>b.onclick=()=>{const m=r.melodien.find(x=>x.id===b.dataset.mel);W.naechsteAnsicht=true;f.zu();W.naechsteAnsicht=false;
    /* zu Ende gespielt: Tschaikowski sagt seinen Satz; vorher geschlossen: ohne Satz weiter */
    spielFenster('melodie',r.instrument,m.id,()=>{W.busy=true;sprich(m.lines,weiter)},weiter)});
  f.ov.querySelector('[data-mel]').focus()}
