"use strict";
/* Notenspiel im Spiel (B18): ersetzt das frühere Mittippen mit Zielkreis. Der Kern des Notenspiels (Uhr, Töne, Zeichnen, Runde, Eingaben) steht in
   ansicht/notenspiel/kern.js und rein.js und wird von der Werkstattseite werkstatt/takt/ genauso benutzt; hier steht das Fenster des Spiels darum:
   Erklärung beim ersten Mal, Einzählen und Runde (im Kern), Ergebnis mit Applaus, Einstellungen. Dazu das Fenster „Spielen“ der Melodieinstrumente
   (spielFenster, Klavier bei Tschaikowski mit selbstSpielenAnbieten).
   Enthält auf oberster Ebene: NS_MITSPIELEN, NS_KREUZE, nsInstrument, nsDatei, nsMitspielen, nsEinstellung, nsErklaerung, nsNaechstesTempo, nsBestSchluessel, nsErgebnis, notenspielFenster,
   spielFenster, selbstSpielenAnbieten.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* ---------- Notenspiel: reine Teile ---------- */
/* Stücke, deren Zeitmarken je Note geprüft sind (Werkstatt, STUECKE): dort spielt das Kind zur Aufnahme mit („Mitspielen“), sonst „Selbst spielen“ aus den Noten des Katalogs */
const NS_MITSPIELEN=['marsch','walzer'];
/* Kreuze der Tonart am Schlüssel; fehlt ein Stück hier, stehen Vorzeichen an den einzelnen Noten */
const NS_KREUZE={marsch:2,walzer:2};
/* Instrument eines Orts oder Notizbuch-Knopfs (id im Katalog) → Instrument des Kerns; null, wenn der Kern es nicht kennt */
function nsInstrument(id){return id&&Object.prototype.hasOwnProperty.call(Takt.INSTRUMENTE,id)?id:null}
/* Schlüssel der Aufnahme in zeiten.json: die gewünschte (datei), sonst die Fassung Klavier, Orchester, dann jede andere mit Zeitmarken der Takte; null, wenn keine da ist (rein) */
function nsDatei(m,zeiten,datei){
  const hat=k=>!!(k&&zeiten&&zeiten[k]&&Array.isArray(zeiten[k].takte)&&zeiten[k].takte.length>1);
  if(hat(datei))return datei;
  for(const f of['klavier','orchester',...Object.keys((m&&m.klang)||{})]){const k=zeitenSchluessel(klangQuellen(m,f)[0]);if(hat(k))return k}
  return null}
/* Gibt es zu diesem Stück Zeitmarken je Note, mit denen man zur Aufnahme mitspielen kann? (rein) */
const nsMitspielen=(melId,e,m)=>NS_MITSPIELEN.includes(melId)&&!!e&&Array.isArray(e.melodie)&&!!m&&e.melodie.length>=m.noten.length;
/* Einstellungen einer Runde aus Ort bzw. Knopf (rein): mel Melodie-id, m Melodie, ins Instrument des Kerns, e Eintrag aus zeiten.json oder null, gemerkt der Speicher des Notenspiels,
   tempo empfohlenes Tempo; Mitspielen mit Aufnahme, wo es Zeitmarken gibt, sonst Selbst spielen; Längenbalken an; die Runde so lang, dass das Stück einmal ganz erklingt */
function nsEinstellung({mel,m,ins,datei,e,gemerkt,tempo}){
  const g=gemerkt||{},mit=nsMitspielen(mel,e,m);
  return{instrument:ins,stufe:mit?'mitspielen':'selbst',mitspielenMoeglich:mit,tempo:tempo||'schnecke',balken:g.balken!==false,klick:g.klick!==false,halten:false,mitzaehlen:g.mitzaehlen!==false,
    stueck:{id:mel,datei,katalog:m,kreuze:NS_KREUZE[mel]||0},o:{fenster:.3,schwelle:100,schritt:.1,takte:99}}}
/* Text der Bedienung vor der ersten Runde, kurz und für Kinder (Kandidaten für die Vertonung: Wunsch an kern in docs/arbeit/ansicht.md; das Tamburin erklärt Pip erst nach dem ersten Spielen) */
function nsErklaerung(ins,stufe){
  const zwei=Takt.INSTRUMENTE[ins]&&Takt.INSTRUMENTE[ins].knoepfe.length>1;
  const spiel=zwei?'Zwei Knöpfe, zwei Kreise: Drück den Knopf, dessen Kreis die Note trifft. Lange Noten hältst du gedrückt.'
    :ins==='drehorgel'?'Die Noten laufen auf den Kreis zu. Sitzt eine im Kreis, dreh die Kurbel: Drück den Knopf. Lange Noten hältst du gedrückt, so lange wie der Balken.'
    :'Die Noten laufen auf den Kreis zu. Sitzt eine im Kreis, drück den Knopf. Lange Noten hältst du gedrückt, so lange wie der Balken.';
  return spiel+' Erst zählt es zwei Takte ein: Zähl mit!'+(stufe==='selbst'?' Es geht im Kreis weiter, immer ein bisschen schneller, bis du „Stopp“ drückst.':'')}
/* das nächste schnellere Tempo oder null (rein) */
function nsNaechstesTempo(t){const i=Takt.TEMPO_FOLGE.indexOf(t);return i>=0&&i<Takt.TEMPO_FOLGE.length-1?Takt.TEMPO_FOLGE[i+1]:null}
/* Schlüssel des Bestwerts im Speicher des Notenspiels: je Stück, Instrument und Tempo (rein) */
const nsBestSchluessel=(mel,ins,tempo)=>`${mel}|${ins}|${tempo}`;
/* Überschrift, Satz und Punkte für das Ergebnis aus der Meldung des Kerns (rein); kein Ergebnis hindert am Weiterkommen */
function nsErgebnis(e){
  if(e.art==='kreis'){
    const L=e.liste,gut=L.some(x=>x.geschafft),beste=L.reduce((a,x)=>Math.max(a,x.wert),0);
    return{titel:gut?'Geschafft! Der Saal klatscht.':'Das war schon ein schöner Applaus.',satz:`${L.length} ${L.length===1?'Durchgang':'Durchgänge'}, bester: ${beste} Punkte.`,punkte:beste,geschafft:gut,serie:0}}
  const g=e.erg;
  return{titel:g.geschafft?'Geschafft! Der Saal klatscht.':g.getroffen===0?'Noch einmal? Der Saal wartet.':'Das war schon ein schöner Applaus.',satz:Takt.ergebnisSatz(g.getroffen,g.gesamt,g.serie),punkte:g.wert,geschafft:g.geschafft,serie:g.serie}}

/* ---------- Notenspiel: das Fenster ---------- */
/* o: mel (Melodie-id), ins (Instrument-id: Drehorgel, Triangel, Tamburin, Kleine Trommel, Becken), datei (wahlfrei: Aufnahme-Schlüssel in zeiten.json, an der Drehorgel die Fassung des Orts),
   beiZu(gespielt) (wahlfrei): nach dem Schließen, gespielt = das Kind hat mindestens einmal gedrückt. Das Spiel setzt dafür keine Merkzeichen: Es gibt kein Scheitern, Punkte sind nur Anreiz. */
function notenspielFenster(o){
  const m=KATALOG.melodien[o.mel],ins=nsInstrument(o.ins);if(!m||!ins)return;
  const iname=Takt.INSTRUMENTE[ins].name;
  stopVoice();stopClip();stoppZurueck();
  let kern=null,gespielt=false,tot=false,einst=null,tempoWahl=null;
  /* aufräumen auch dann, wenn die Szene wechselt (das Fenster schließt dann ohne beiZu): ein Wächter sieht, dass es aus dem Dokument ist */
  const aufraeumen=()=>{if(tot)return;tot=true;clearInterval(wach);if(kern)kern.zerstoeren()};
  const f=fenster('notenspiel','Notenspiel',()=>{if(kern&&kern.gedrueckt()>0)gespielt=true;aufraeumen();stopVoice();stopClip();stoppZurueck();if(o.beiZu)o.beiZu(gespielt)},{esc:()=>{if(kern&&kern.laeuft())kern.abbrechen();else f.zu()}}); // Escape: erst die Runde anhalten, dann schließen
  const wach=setInterval(()=>{if(!f.ov.isConnected)aufraeumen()},300);
  setHTML(f.ov,`<div class="mbox nsbox"><div class="kopf"><div class="q" id="notenspiel-titel">${ins==='floete'?'🎶':'🥁'} ${esc(m.name)} mit ${esc(iname)}</div>
<div class="nsknoepfe"><button type="button" class="btn sm alt stempel nsrad" data-a="einst" aria-label="Einstellungen" title="Einstellungen">⚙</button><button type="button" class="btn sm alt stempel" data-a="zu">✕ Schließen</button></div></div>
${P.mute?'<p class="note pton">Zum Spielen den Ton einschalten: oben 🔇 antippen.</p>':''}
<div class="nsspiel"><div class="nsbahn"></div><div class="nsblatt" role="group" aria-label="Notenspiel" hidden></div></div></div>`);
  const blatt=f.ov.querySelector('.nsblatt'),bahn=f.ov.querySelector('.nsbahn');
  const zeigeBlatt=(html,fokus)=>{if(html==null){blatt.hidden=true;setHTML(blatt,'');return}setHTML(blatt,html);blatt.hidden=false;const b=fokus&&blatt.querySelector(fokus);if(b)b.focus()};
  f.ov.querySelector('[data-a="zu"]').onclick=()=>f.zu();
  const speicher=()=>kern.speicherLesen();
  const knopf=(a,text,klasse='gold')=>`<button type="button" class="btn ${klasse} nsb" data-a="${a}">${text}</button>`;
  const chip=(a,text,an)=>`<button type="button" class="btn sm nschip ${an?'gold':'alt'}" data-a="${a}" aria-pressed="${an}">${text}</button>`;
  const fehlt=()=>zeigeBlatt(`<p class="nstext">Zu diesem Stück gibt es noch keine Zeitmarken.</p><div class="row2">${knopf('zu','Schließen','alt')}</div>`,'[data-a="zu"]');
  /* Anfang: beim ersten Mal die Erklärung (Pip), danach nur „Los“ */
  const zeigeStart=()=>{
    const erst=!speicher().erklaert;
    zeigeBlatt(`${erst?`<div class="nspip"><img class="av" src="img/fig/pip.webp" alt="Pip"><p class="say nsblase">${esc(nsErklaerung(ins,einst.stufe))}</p></div>`:`<p class="nstext">${einst.stufe==='selbst'?'Spiel im Kreis, so lange du magst.':'Spiel zur Aufnahme mit.'} Erst zählt es zwei Takte ein.</p>`}
<div class="row2">${knopf('los','▶ Los geht’s')}</div>`,'[data-a="los"]')};
  const start=()=>{
    kern.kontext();
    const s=speicher();if(!s.erklaert){s.erklaert=true;kern.speicherSchreiben(s)}
    zeigeBlatt(null);
    kern.starten(Object.assign({},einst),false);
    const k=f.ov.querySelector('.ns-knopf');if(k)k.focus()};
  const ergebnis=e=>{
    if(tot)return;
    if(e.gedrueckt>0)gespielt=true;
    const r=nsErgebnis(e),s=kern.speicherLesen();let best=null,neu=false;
    if(e.art==='runde'){const b=Takt.bestAktualisieren(s,nsBestSchluessel(e.stueck.id,e.instr,e.tempo),e.erg.wert);kern.speicherSchreiben(s);best=b.best;neu=b.neu}
    else{best=e.liste.reduce((a,x)=>Math.max(a,x.best||0),0);neu=e.liste.some(x=>x.neuerBest)}
    const schneller=e.art==='runde'&&nsNaechstesTempo(e.tempo);
    zeigeBlatt(`<h2 class="nsueber">${esc(r.titel)}</h2><p class="nstext">${esc(r.satz)}</p><p class="nspunkte"><b>${r.punkte}</b> Punkte${r.serie>1?`, Serie ${r.serie}`:''}</p>
${best!=null?`<p class="nstext nsbest">Bestwert: ${best}${neu?'. Neuer Bestwert!':''}</p>`:''}
<div class="row2">${knopf('nochmal','🔁 Noch einmal')}${schneller?knopf('schneller','⏩ Schneller','alt'):''}${knopf('zu','Weiter','alt')}</div>`,'[data-a="nochmal"]');
    blatt.querySelector('[data-a="schneller"]')&&(blatt.querySelector('[data-a="schneller"]').dataset.tempo=schneller)};
  const einstellungen=()=>{
    const s=speicher(),t=einst.tempo;
    zeigeBlatt(`<h2 class="nsueber">Einstellungen</h2>
<div class="nszeile"><span>Tempo</span><div role="group" aria-label="Tempo">${Takt.TEMPO_FOLGE.map(k=>chip('t:'+k,`${esc(Takt.TEMPI[k].name)} ${Math.round(Takt.TEMPI[k].rate*100)} %`,k===t)).join('')}</div></div>
${einst.mitspielenMoeglich?`<div class="nszeile"><span>Spielen</span><div role="group" aria-label="Spielart">${chip('m:mitspielen','Mitspielen',einst.stufe==='mitspielen')}${chip('m:selbst','Selbst spielen',einst.stufe==='selbst')}</div></div>`:''}
<div class="nszeile"><span>Hilfen</span><div role="group" aria-label="Hilfen">${chip('balken','Längenbalken',einst.balken)}${chip('mitz','Mitzählen',einst.mitzaehlen)}</div></div>
<div class="row2">${knopf('fertig','Fertig')}</div>`,'[data-a="fertig"]')};
  blatt.addEventListener('click',e=>{
    const b=e.target.closest('[data-a]');if(!b||!kern)return;const a=b.dataset.a;
    if(a==='zu')return f.zu();
    if(a==='los'||a==='nochmal')return start();
    if(a==='schneller'){einst.tempo=b.dataset.tempo;kern.tempoMerken(ins,einst.tempo);return start()}
    if(a==='fertig')return zeigeStart();
    if(a.startsWith('t:')){einst.tempo=a.slice(2);kern.tempoMerken(ins,einst.tempo);return einstellungen()}
    if(a.startsWith('m:')){einst.stufe=a.slice(2);return einstellungen()}
    if(a==='balken'||a==='mitz'){const s=speicher(),feld=a==='balken'?'balken':'mitzaehlen';einst[feld]=!einst[feld];s[feld]=einst[feld];kern.speicherSchreiben(s);return einstellungen()}});
  f.ov.querySelector('[data-a="einst"]').onclick=()=>{if(!kern||!einst)return;if(kern.laeuft())kern.abbrechen();einstellungen()};
  kern=Notenspiel.erzeuge({host:bahn,wegSpiel:'audio/spiel/',wegStueck:'audio/stuecke/',instrument:ins,kontext:ktx,stumm:()=>!!P.mute,ruhig,escape:false,
    bestKey:(i,t,st)=>nsBestSchluessel(st.id,i,t),beiEnde:ergebnis,beiAbbruch:()=>{if(!tot&&einst)zeigeStart()}});
  kern.laden().then(()=>{
    if(tot)return;
    const datei=nsDatei(m,kern.zeiten(),o.datei);if(!datei)return fehlt();
    const e=kern.zeiten()[datei];
    einst=nsEinstellung({mel:o.mel,m,ins,datei,e,gemerkt:kern.speicherLesen()});
    const r=kern.tempoFuer(ins,einst.stueck);if(r)einst.tempo=r.tempo;
    kern.zeichneLeer();zeigeStart()}).catch(()=>{if(!tot)fehlt()})}
/* Das Fenster zum Spielen eines Melodieinstruments (Flöte, Klavier, Harfe …): art 'melodie' (ins: Instrument-id mit Tönen, mel: Melodie-id). Schlagwerk öffnet notenspielFenster. nachher: nach dem Ende (Klavier: Tschaikowskis Satz). */
function spielFenster(art,insId,melId,nachher,abbruch){ // art bleibt 'melodie' (Aufrufer: Notizbuch, Klavier bei Tschaikowski)
  const m=KATALOG.melodien[melId],K=KATALOG.instrumente[insId]||{};if(!m)return;
  const f=fenster('spielen','Spielen',()=>{stopVoice();stopClip();stoppZurueck();toeneStill();document.removeEventListener('keydown',taste,true);if(fertig&&nachher)nachher();else if(abbruch)abbruch()});
  let fertig=false,modus='gefuehrt',i=0,start=0,aufnahme=[],treffer=0,schlaege=0;
  const noten=m.noten,titel=`🎶 ${esc(m.name)} auf ${insId==='klavier'?'dem Klavier':'der '+esc(K.name||insId)}`;
  setHTML(f.ov,`<div class="mbox"><div class="kopf"><div class="q" id="spielen-titel">${titel}</div><button class="btn sm alt" data-a="zu">✕ Schließen</button></div>
${P.mute?'<p class="note pton">Zum Spielen den Ton einschalten: oben 🔇 antippen.</p>':''}
<div class="spblatt">${notenbildVon({noten,takt:m.takt,schluessel:true,taktangabe:true,schluss:true})}</div>
<div class="row2 spmodus" role="group" aria-label="Wie spielen?"><button class="btn sm gold" data-m="gefuehrt" aria-pressed="true">Mit Hilfe</button><button class="btn sm alt" data-m="frei" aria-pressed="false">Frei</button></div>
<div class="sptasten" id="sptasten"></div><button class="btn gold sptipp" id="sptipp">👆 Nächste Note</button>
<p class="note spstand" id="spstand" aria-live="polite"></p><div class="row2"><button class="btn sm alt" data-a="nochmal" hidden>🔁 Anhören</button></div></div>`);
  const svg=f.ov.querySelector('.spblatt svg.noten'),ellipsen=[...svg.querySelectorAll('ellipse.n')],stand=f.ov.querySelector('#spstand');
  const leuchte=j=>ellipsen.forEach((e,k)=>{e.classList.toggle('klingt',k===j);e.classList.toggle('gespielt',k<j)});
  f.ov.querySelector('[data-a="zu"]').onclick=()=>f.zu();
  spielIndex().then(()=>{
    const I=spielInstrument(SPIEL,insId,'gestrichen');
    {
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
      zeigeModus();f.ov.querySelector('#sptipp').focus()}});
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
