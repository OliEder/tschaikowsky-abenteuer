"use strict";
/* Notenspiel im Spiel (B18): ersetzt das frühere Mittippen mit Zielkreis. Der Kern des Notenspiels (Uhr, Töne, Zeichnen, Runde, Eingaben) steht in
   ansicht/notenspiel/kern.js und rein.js und wird von der Werkstattseite werkstatt/takt/ genauso benutzt; hier steht das Fenster des Spiels darum:
   Erklärung beim ersten Mal, Einzählen und Runde (im Kern), Ergebnis mit Applaus, Einstellungen. Das Notenspiel gilt für alle Instrumente (Schlagwerk, Drehorgel und Melodieinstrumente);
   die Flöte hat dazu Stufen, in denen man die Tonhöhe drücken muss (nsStufeAngebot). Dazu die Wahl der Melodie an Klavier, Celesta und Kontrabass bei Tschaikowski (selbstSpielenAnbieten).
   Die Drehorgel kurbelt im Takt (vier Knöpfe, Kern: Abschnitt „Kurbeln im Takt“; im Fenster kurbelStart, kurbelEinstellungen, kurbelErgebnis), solange die Aufnahme Zählzeiten hat; o.kurbel:false schaltet auf den einen Knopf zurück.
   Enthält auf oberster Ebene: NS_MITSPIELEN, NS_KREUZE, nsKreuze, nsInstrument, nsDatei, nsEinfachDatei, nsMitspielen, nsEinstellung, nsErklaerung, nsErklaerungToene, nsNaechstesTempo, nsStufeAngebot, nsBestSchluessel, nsErgebnis, notenspielFenster,
   selbstSpielenAnbieten.
   Beim Laden: nichts; nur Deklarationen. Funktionen rufen einander über Dateigrenzen; sie laufen erst, wenn alle Teile geladen sind (Reihenfolge: skripte.json). */

/* ---------- Notenspiel: reine Teile ---------- */
/* Alte Form des Katalogs (ohne takte): Stücke, deren Zeitmarken je Note geprüft sind (Werkstatt, STUECKE): dort kann das Kind zur Aufnahme mitspielen, sonst nur selbst spielen aus den Noten des Katalogs.
   Neue Form (mit takte, den Takten der Partitur): jede Aufnahme, die diese Takte deckt; die Zeiten der Töne rechnet der Kern aus den Taktzeiten. */
const NS_MITSPIELEN=['marsch','walzer'];
/* Kreuze der Tonart am Schlüssel; fehlt ein Stück hier, stehen Vorzeichen an den einzelnen Noten. Hat die Melodie im Katalog eine Tonart (tonart: Zahl der Kreuze, 0 oder mehr), gilt diese. */
const NS_KREUZE={marsch:2,walzer:2};
const nsKreuze=(mel,m)=>m&&Number.isInteger(m.tonart)&&m.tonart>=0?m.tonart:NS_KREUZE[mel]||0;
/* Instrument eines Orts oder Notizbuch-Knopfs (id im Katalog) → Instrument des Kerns; null, wenn der Kern es nicht kennt */
function nsInstrument(id){return id&&Object.prototype.hasOwnProperty.call(Takt.INSTRUMENTE,id)?id:null}
/* Schlüssel der Aufnahme in zeiten.json: die gewünschte (datei), sonst die Fassung Klavier, Orchester, dann jede andere mit Zeitmarken der Takte; null, wenn keine da ist (rein).
   takte (wahlfrei, neue Form des Katalogs): [von, bis] der Fassung; nur eine Aufnahme, die diese Takte deckt, kommt in Frage. */
function nsDatei(m,zeiten,datei,takte){
  const hat=k=>!!(k&&zeiten&&zeiten[k]&&Array.isArray(zeiten[k].takte)&&zeiten[k].takte.length>1&&(!takte||Takt.deckt(zeiten[k],takte[0],takte[1])));
  if(hat(datei))return datei;
  for(const f of['klavier','orchester',...Object.keys((m&&m.klang)||{})]){const k=zeitenSchluessel(klangQuellen(m,f)[0]);if(hat(k))return k}
  return null}
/* Gibt es eine Aufnahme der einfachen Fassung (der Strang medien rendert sie aus der Klangwerkstatt; ihr Name trägt „einfach“, etwa …-einfach-…mp3, und steht unter klang im Katalog)?
   Dann ihr Schlüssel in zeiten.json, wenn sie die Takte deckt; sonst null (rein). Nur eine solche Aufnahme klingt wie das, was auf dem Bildschirm steht. */
function nsEinfachDatei(m,zeiten,takte){
  for(const f of Object.keys((m&&m.klang)||{})){
    if(!/einfach/i.test(f)&&!/einfach/i.test(String(m.klang[f])))continue;
    const k=zeitenSchluessel(klangQuellen(m,f)[0]);
    if(k&&zeiten&&zeiten[k]&&(!takte||Takt.deckt(zeiten[k],takte[0],takte[1])))return k}
  return null}
/* Kann man zu dieser Aufnahme mitspielen? Alte Form: Zeitmarken je Note (nur Marsch und Walzer); neue Form: die Aufnahme deckt die Takte der Fassung (rein) */
const nsMitspielen=(melId,e,m)=>{
  if(!e||!m)return false;
  if(m.takte)return Takt.deckt(e,m.takte[0],m.takte[1]);
  return NS_MITSPIELEN.includes(melId)&&Array.isArray(e.melodie)&&e.melodie.length>=m.noten.length};
/* Einstellungen einer Runde aus Ort bzw. Knopf (rein): mel Melodie-id, m Melodie, ins Instrument des Kerns, e Eintrag aus zeiten.json oder null, gemerkt der Speicher des Notenspiels,
   tempo empfohlenes Tempo, fassung (wahlfrei: sonst die gemerkte Wahl, sonst einfach: im Spiel gilt zuerst immer die einfache Fassung; Profi nur, wenn die Melodie profi hat), ohneAufnahme (wahlfrei: true am Klavier,
   an Celesta und Kontrabass bei Tschaikowski: dort läuft ohne ausdrückliche Wahl keine Aufnahme mit). Die Voreinstellung ist „Selbst spielen“ (nur die eigenen Töne; das Tippen im Takt gibt es nur zum Einzählen und auf Wunsch, g.metronom, gespeichert, Voreinstellung aus, der frühere Schlüssel klick zählt nicht); nur das Schlagwerk, das nur den Takt zeigt,
   spielt wie bisher zur Aufnahme mit, wo es Zeitmarken gibt. „Mit Orchester“ (stufe 'mitspielen') ist bei Melodieinstrumenten eine eigene Wahl; in der einfachen Fassung klingt das Original dann leiser (orchLaut).
   Längenbalken an; die Runde so lang, dass die Fassung einmal ganz erklingt */
function nsEinstellung({mel,m,ins,datei,e,gemerkt,tempo,fassung,ohneAufnahme,zeiten}){
  const g=gemerkt||{},fas=fassung==='profi'&&Takt.hatProfi(m)?'profi':fassung==='einfach'?'einfach':Takt.fassungWahl(g,mel,m),kat=Takt.katalogFassung(m,fas);
  const eigen=fas==='einfach'?nsEinfachDatei(m,zeiten,kat.takte):null;   // Aufnahme der einfachen Fassung: Geschriebenes, Gespieltes und Gehörtes sind dasselbe
  if(eigen){datei=eigen;e=zeiten[eigen]}
  const mit=nsMitspielen(mel,e,kat);
  const stufe=mit&&!ohneAufnahme&&(!Takt.melodisch(ins)||eigen)?'mitspielen':'selbst';
  return{instrument:ins,schwer:Takt.hatTonhoehen(ins)?Takt.stufeWahl((g.schwerWahl||{})[ins]):1,stufe,mitspielenMoeglich:mit,tempo:tempo||'schnecke',balken:g.balken!==false,metronom:Takt.metronomAn(g),halten:false,mitzaehlen:g.mitzaehlen!==false,
    zaehlen:(g.zaehlenWahl||{})[fas],   // Zählen anzeigen: die Wahl des Kindes je Fassung (Wahrheitswert), sonst gilt die Voreinstellung (Profi an, einfach aus; kern.js zaehlenAn)
    fassung:fas,profiMoeglich:Takt.hatProfi(m),eigeneAufnahme:!!eigen,begleitung:stufe==='mitspielen'?Takt.begleitungsStufe(g):'aus',
    stueck:{id:mel,datei,katalog:kat,kreuze:nsKreuze(mel,kat)},o:{fenster:.3,schwelle:100,schritt:.1,takte:99}}}
/* Text der Bedienung vor der ersten Runde, kurz und für Kinder (Kandidaten für die Vertonung: Wunsch an kern in docs/arbeit/ansicht.md; das Tamburin erklärt Pip erst nach dem ersten Spielen) */
function nsErklaerung(ins,stufe){
  const zwei=Takt.INSTRUMENTE[ins]&&Takt.INSTRUMENTE[ins].knoepfe.length>1;
  const spiel=zwei?'Zwei Knöpfe, zwei Kreise: Drück den Knopf, dessen Kreis die Note trifft. Lange Noten hältst du gedrückt.'
    :ins==='drehorgel'?'Die Noten laufen auf den Kreis zu. Sitzt eine im Kreis, dreh die Kurbel: Drück den Knopf. Lange Noten hältst du gedrückt, so lange wie der Balken.'
    :'Die Noten laufen auf den Kreis zu. Sitzt eine im Kreis, drück den Knopf. Lange Noten hältst du gedrückt, so lange wie der Balken.';
  return spiel+' Erst zählt es zwei Takte ein: Zähl mit!'+(stufe==='selbst'?' Es geht im Kreis weiter, immer ein bisschen schneller, bis du „Stopp“ drückst.':'')}
/* Zusatz der Erklärung beim ersten Mal in Stufe 2 (Töne mit Namen); Text der Bedienung, Kandidat für die Vertonung (Wunsch an kern in docs/arbeit/ansicht.md) */
const nsErklaerungToene=()=>'Jede Tonhöhe hat ihren eigenen Knopf, tiefe Töne links, hohe rechts. Über der Note steht ihr Name: Drück diesen Knopf und halte ihn so lange wie der Balken.';
/* Das Angebot nach einer guten Runde: die nächste Stufe der Flöte {nr,frage} oder null (rein). gut: die Runde hat die Aufstiegsschwelle erreicht */
function nsStufeAngebot(ins,schwer,gut,probe){
  const n=Takt.hatTonhoehen(ins)&&gut&&!probe?Takt.naechsteStufe(schwer):null;
  return n?{nr:n,frage:Takt.stufeFrage(schwer)}:null}
/* das nächste schnellere Tempo oder null (rein) */
function nsNaechstesTempo(t){const i=Takt.TEMPO_FOLGE.indexOf(t);return i>=0&&i<Takt.TEMPO_FOLGE.length-1?Takt.TEMPO_FOLGE[i+1]:null}
/* Schlüssel des Bestwerts im Speicher des Notenspiels: je Stück, Instrument, Tempo und Stufe (rein); Stufe 1 trägt keinen Zusatz, so bleiben die alten Bestwerte gültig */
const nsBestSchluessel=(mel,ins,tempo,schwer)=>`${mel}|${ins}|${tempo}`+(schwer>1?`|s${schwer}`:'');
/* Überschrift, Satz und Punkte für das Ergebnis aus der Meldung des Kerns (rein); kein Ergebnis hindert am Weiterkommen */
function nsErgebnis(e){
  if(e.art==='kreis'){
    const L=e.liste,gut=L.some(x=>x.geschafft),beste=L.reduce((a,x)=>Math.max(a,x.wert),0);
    return{titel:gut?'Geschafft! Der Saal klatscht.':'Das war schon ein schöner Applaus.',satz:`${L.length} ${L.length===1?'Durchgang':'Durchgänge'}, bester: ${beste} Punkte.`,punkte:beste,geschafft:gut,serie:0}}
  const g=e.erg;
  return{titel:g.geschafft?'Geschafft! Der Saal klatscht.':g.getroffen===0?'Noch einmal? Der Saal wartet.':'Das war schon ein schöner Applaus.',satz:Takt.ergebnisSatz(g.getroffen,g.gesamt,g.serie),punkte:g.wert,geschafft:g.geschafft,serie:g.serie}}

/* ---------- Notenspiel: das Fenster ---------- */
/* o: mel (Melodie-id), ins (Instrument-id: Drehorgel, Triangel, Tamburin, Kleine Trommel, Becken), datei (wahlfrei: Aufnahme-Schlüssel in zeiten.json, an der Drehorgel die Fassung des Orts),
   selbst (wahlfrei: true = ohne ausdrückliche Wahl keine Aufnahme dazu, so am Klavier bei Tschaikowski),
   beiZu(gespielt) (wahlfrei): nach dem Schließen, gespielt = das Kind hat mindestens einmal gedrückt. Das Spiel setzt dafür keine Merkzeichen: Es gibt kein Scheitern, Punkte sind nur Anreiz. */
function notenspielFenster(o){
  const m=KATALOG.melodien[o.mel],ins=nsInstrument(o.ins);if(!m||!ins)return;
  const iname=Takt.INSTRUMENTE[ins].name;
  stopVoice();stopClip();stoppZurueck();
  let kern=null,gespielt=false,tot=false,einst=null,tempoWahl=null,kurbelOk=false,ueberspringen=false;   // ueberspringen: Kennenlernen und Einstimmen sind in diesem Fenster schon gelaufen (nach einer gespielten Runde: „Noch einmal“ und „Schneller“ beginnen gleich)   // kurbelOk: Drehorgel mit Kurbeln im Takt (vier Knöpfe), sonst ein Knopf
  /* aufräumen auch dann, wenn die Szene wechselt (das Fenster schließt dann ohne beiZu): ein Wächter sieht, dass es aus dem Dokument ist */
  const aufraeumen=()=>{if(tot)return;tot=true;clearInterval(wach);if(kern)kern.zerstoeren()};
  const f=fenster('notenspiel','Notenspiel',()=>{if(kern&&kern.gedrueckt()>0)gespielt=true;aufraeumen();stopVoice();stopClip();stoppZurueck();if(o.beiZu)o.beiZu(gespielt)},{esc:()=>{if(kern&&kern.laeuft())kern.abbrechen();else f.zu()}}); // Escape: erst die Runde anhalten, dann schließen
  const wach=setInterval(()=>{if(!f.ov.isConnected)aufraeumen()},300);
  setHTML(f.ov,`<div class="mbox nsbox"><div class="kopf"><div class="q" id="notenspiel-titel">${Takt.melodisch(ins)||ins==='drehorgel'?'🎶':'🥁'} ${esc(m.name)} mit ${esc(iname)}</div>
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
  /* Wahl der Fassung (nur, wenn die Melodie eine Profi-Fassung hat): Einfach oder Profi, je Stück gemerkt; die einfache gilt zuerst. Ein kurzer Satz sagt, was die gewählte ist. */
  const fassungsZeile=()=>!einst.profiMoeglich?'':`<div class="nszeile nsfassung"><span>Fassung</span><div role="group" aria-label="Fassung">${Takt.FASSUNG_FOLGE.map(f=>chip('f:'+f,esc(Takt.FASSUNGEN[f].name),f===einst.fassung)).join('')}</div></div>
<p class="nshinweis" data-hinweis="fassung">${esc(einst.fassung==='profi'?'Profi: '+Takt.FASSUNGEN.profi.hilfe+'.':'Einfach: '+Takt.FASSUNGEN.einfach.hilfe+'.')}</p>`;
  /* Zählen anzeigen: gilt die Wahl des Kindes, sonst an in der Profi-Fassung, aus in der einfachen (wie bisher nur die Hauptzählzeiten) */
  const zaehlenWert=()=>typeof einst.zaehlen==='boolean'?einst.zaehlen:einst.fassung==='profi';
  const zaehlHinweis=()=>{if(!Takt.melodisch(ins)||!zaehlenWert())return '';const z=Takt.zaehlSatz(einst.stueck.katalog);return z.teile>1||z.triole?`<p class="nshinweis" data-hinweis="zaehlen">${esc(z.text)}</p>`:''};
  const orchesterText=()=>einst.begleitung==='aus'?(einst.metronom?'Nur deine Töne und das Tippen im Takt.':'Nur deine Töne.'):einst.fassung==='profi'||!Takt.melodisch(ins)||einst.eigeneAufnahme?'Das Orchester spielt leise im Hintergrund mit.':'Das Orchester spielt das Original leise im Hintergrund dazu.';
  /* Anfang: beim ersten Mal die Erklärung (Pip), danach nur „Los“ */
  let ansicht='start';
  const zeigeStart=()=>{
    ansicht='start';blatt.classList.remove('nseinst');
    if(kurbelOk)return kurbelStart();
    const erst=!speicher().erklaert,erstTon=einst.schwer===2&&!speicher().erklaertToene,laeufe=einst.fassung==='profi'&&kern.laeufeFuer(einst.stueck,ins,einst.tempo)>0;
    zeigeBlatt(`${erst||erstTon?`<div class="nspip"><img class="av" src="img/fig/pip.webp" alt="Pip"><p class="say nsblase">${esc((erst?nsErklaerung(ins,einst.stufe):'')+(erst&&erstTon?' ':'')+(erstTon?nsErklaerungToene():''))}</p></div>`:`<p class="nstext">${einst.stufe==='selbst'?'Spiel im Kreis, so lange du magst.':'Spiel zur Aufnahme mit.'} Erst zählt es zwei Takte ein.</p>`}
${erst?`<div class="nsmetro"><p class="nstext" data-ns="metro-frage">${esc(Takt.METRONOM_FRAGE)}</p><div class="row2" role="group" aria-label="${esc(Takt.METRONOM_NAME)}">${chip('m:aus',esc(Takt.METRONOM_NEIN),!einst.metronom)}${chip('m:an',esc(Takt.METRONOM_JA),einst.metronom)}</div></div>`:''}
${laeufe?`<div class="nspip nslauf"><img class="av" src="img/fig/pip.webp" alt="Pip"><p class="say nsblase">${esc(Takt.PIP_LAUF)}</p></div>`:''}${fassungsZeile()}${zaehlHinweis()}
<div class="row2">${knopf('los','▶ Los geht’s')}</div>`,'[data-a="los"]')};
  const start=()=>{
    if(kurbelOk)return kurbelLos(false);
    kern.kontext();
    const s=speicher();if(!s.erklaert||(einst.schwer===2&&!s.erklaertToene)){s.erklaert=true;if(einst.schwer===2)s.erklaertToene=true;s.metronomGefragt=true;kern.speicherSchreiben(s)}   // die Frage nach dem Tippen im Takt stand schon im Fenster: das Bereit des Einstimmens fragt nicht noch einmal
    zeigeBlatt(null);
    kern.starten(Object.assign({},einst,{mitzaehlen:false}),false);   // Kennenlernen und Einstimmen messen die Verzögerung des Geräts ein; das Mitzählen im zweiten Takt entfällt
    const k=f.ov.querySelector('.ns-knopf');if(k)k.focus()};
  const ergebnis=e=>{
    if(tot)return;
    if(e.art==='kurbel')return kurbelErgebnis(e);
    if(e.gedrueckt>0)gespielt=true;
    ueberspringen=true;
    const r=nsErgebnis(e),s=kern.speicherLesen();let best=null,neu=false;
    if(e.art==='runde'){const b=Takt.bestAktualisieren(s,nsBestSchluessel(e.stueck.id,e.instr,e.tempo,e.schwer),e.erg.wert);kern.speicherSchreiben(s);best=b.best;neu=b.neu}
    else{best=e.liste.reduce((a,x)=>Math.max(a,x.best||0),0);neu=e.liste.some(x=>x.neuerBest)}
    const schneller=e.art==='runde'&&nsNaechstesTempo(e.tempo),
      stufe=nsStufeAngebot(ins,e.schwer||1,e.art==='runde'?e.erg.geschafft:e.liste.some(x=>x.geschafft),e.probe);
    zeigeBlatt(`<h2 class="nsueber">${esc(r.titel)}</h2><p class="nstext">${esc(r.satz)}</p><p class="nspunkte"><b>${r.punkte}</b> Punkte${r.serie>1?`, Serie ${r.serie}`:''}</p>
${best!=null?`<p class="nstext nsbest">Bestwert: ${best}${neu?'. Neuer Bestwert!':''}</p>`:''}
<div class="row2">${knopf('nochmal','🔁 Noch einmal')}${schneller?knopf('schneller','⏩ Schneller','alt'):''}${knopf('zu','Weiter','alt')}</div>
${stufe?`<p class="nstext nsstufe">${esc(stufe.frage)}</p><div class="row2">${knopf('stufe','🎵 '+Takt.STUFEN[stufe.nr-1].name,'alt')}</div>`:''}`,'[data-a="nochmal"]');
    if(stufe)blatt.querySelector('[data-a="stufe"]').dataset.nr=stufe.nr;
    blatt.querySelector('[data-a="schneller"]')&&(blatt.querySelector('[data-a="schneller"]').dataset.tempo=schneller)};
  const einstellungen=()=>{
    ansicht='einst';blatt.classList.add('nseinst');
    if(kurbelOk)return kurbelEinstellungen();
    const s=speicher(),t=einst.tempo;
    zeigeBlatt(`<h2 class="nsueber">Einstellungen</h2>
<div class="nszeile"><span>Tempo</span><div role="group" aria-label="Tempo">${Takt.TEMPO_FOLGE.map(k=>chip('t:'+k,`${esc(Takt.TEMPI[k].name)} ${Math.round(Takt.TEMPI[k].rate*100)} %`,k===t)).join('')}</div></div>
${fassungsZeile()}${einst.mitspielenMoeglich?`<div class="nszeile"><span>Begleitung</span><div role="group" aria-label="Begleitung">${Takt.BEGLEIT_FOLGE.map(b=>chip('b:'+b,esc(Takt.BEGLEIT_NAME[b]),einst.begleitung===b)).join('')}</div></div>
<p class="nshinweis" data-hinweis="orchester">${esc(orchesterText())}</p>`:''}
${Takt.hatTonhoehen(ins)?`<div class="nszeile"><span>Stufe</span><div role="group" aria-label="Stufe">${Takt.STUFEN.map(x=>chip('s:'+x.nr,esc(x.nr+' '+x.name),x.nr===einst.schwer)).join('')}</div></div>`:''}
<div class="nszeile"><span>Hilfen</span><div role="group" aria-label="Hilfen">${chip('balken','Längenbalken',einst.balken)}${Takt.melodisch(ins)?chip('zaehl',esc(Takt.ZAEHLEN_NAME),zaehlenWert()):''}${chip('metro',esc(Takt.METRONOM_NAME),einst.metronom)}</div></div>
<div class="row2">${knopf('fertig','Fertig')}</div>`,'[data-a="fertig"]');blatt.scrollTop=0};   // oben beginnen: Tempo und Fassung zuerst sehen
  /* Die Fassung wechseln: Noten, Aufnahme, empfohlenes Tempo und Lautstärke des Orchesters richten sich nach ihr; die Wahl wird je Stück gemerkt */
  const fassungSetzen=f=>{
    einst.fassung=Takt.hatProfi(m)&&f==='profi'?'profi':'einfach';einst.zaehlen=(speicher().zaehlenWahl||{})[einst.fassung];
    const kat=Takt.katalogFassung(m,einst.fassung),zt=kern.zeiten();
    einst.stueck.katalog=kat;einst.stueck.kreuze=nsKreuze(o.mel,kat);
    const eigen=einst.fassung==='einfach'?nsEinfachDatei(m,zt,kat.takte):null;
    einst.eigeneAufnahme=!!eigen;
    const datei=eigen||nsDatei(m,zt,o.datei,kat.takte)||einst.stueck.datei,e=zt[datei];
    einst.stueck.datei=datei;einst.mitspielenMoeglich=nsMitspielen(o.mel,e,kat);if(!einst.mitspielenMoeglich){einst.stufe='selbst';einst.begleitung='aus'}else if(einst.stufe==='mitspielen'&&einst.begleitung==='aus')einst.begleitung=Takt.begleitungsStufe(speicher());
    const r=kern.tempoFuer(ins,einst.stueck);if(r)einst.tempo=r.tempo;
    kern.fassungSpeichern(o.mel,einst.fassung)};
  /* ---------- Drehorgel: Kurbeln im Takt (vier Knöpfe, die Musik folgt dem Kurbeln) ----------
     Der Kern führt selbst durch Angebot, Kennenlernen, Einkurbeln und Bereit (ansicht/notenspiel/kern.js, Abschnitt „Kurbeln im Takt“); das Fenster stellt nur Tempo und Hilfe ein und zeigt das Ergebnis.
     Es gibt kein Scheitern: Das Ergebnis nennt nur die Takte im Takt, der zweite Weg ist das Tempo (Schnecke, Spaziergang, Marsch) und die Hilfe (Stufe 1 bis 4), beides in den Einstellungen und am Ende. */
  const kurbelTempo=()=>{const r=kern.tempoFuer('drehorgel',einst.stueck);return(r&&r.wahl)||'spaziergang'};
  const kurbelDaten=()=>{
    const tempo=kurbelTempo(),stufe=kern.stufeFuer('drehorgel');einst.tempo=tempo;einst.schwer=stufe;
    return Object.assign({},einst,{instrument:'drehorgel',tempo,schwer:stufe,stufe:'selbst',stueck:{id:o.mel,datei:einst.stueck.datei,katalog:m,kreuze:nsKreuze(o.mel,m)},o:{takte:4},
      kurbel:{art:'folgt',richtung:'gegen',anordnung:'ecken',hilfe:'punkt',stufe,leiern:.5,toleranz:.25,trepak:'halb',bild:true}})};
  const kurbelLos=probe=>{kern.kontext();zeigeBlatt(null);kern.starten(kurbelDaten(),!!probe)};
  const kurbelStart=()=>{
    ansicht='start';blatt.classList.remove('nseinst');
    zeigeBlatt(`<p class="nstext">Die Drehorgel wartet. Vier Knöpfe sind die Kurbel: einmal rundherum ist ein Takt.</p><div class="row2">${knopf('los','▶ Los geht’s')}</div>`,'[data-a="los"]')};
  const kurbelEinstellungen=()=>{
    const t=kurbelTempo(),st=kern.stufeFuer('drehorgel'),X=Takt.KURBEL_STUFEN;
    zeigeBlatt(`<h2 class="nsueber">Einstellungen</h2>
<div class="nszeile"><span>Tempo</span><div role="group" aria-label="Tempo">${Takt.TEMPO_FOLGE.map(k=>chip('t:'+k,`${esc(Takt.TEMPI[k].name)} ${Math.round(Takt.TEMPI[k].rate*100)} %`,k===t)).join('')}</div></div>
<div class="nszeile"><span>Hilfe</span><div role="group" aria-label="Hilfe">${X.map(x=>chip('s:'+x.nr,esc(x.nr+' '+x.name),x.nr===st)).join('')}</div></div>
<p class="nshinweis" data-hinweis="kurbel">${esc(X[st-1].hilfe)}.</p>
<div class="row2">${knopf('fertig','Fertig')}</div>`,'[data-a="fertig"]');blatt.scrollTop=0};
  const kurbelErgebnis=e=>{
    const g=e.erg,X=Takt.KURBEL_STUFEN,i=Takt.TEMPO_FOLGE.indexOf(e.tempo),
      lichter=Array.from({length:g.nTakte},(_,n)=>`<span class="ns-licht${n<g.beste?' an':''}"></span>`).join(''),
      alle=g.beste>=g.nTakte&&!e.probe,
      schneller=alle&&i>=0&&i<Takt.TEMPO_FOLGE.length-1?Takt.TEMPO_FOLGE[i+1]:null,langsamer=!e.probe&&i>0?Takt.TEMPO_FOLGE[i-1]:null,
      weniger=alle&&e.stufe<X.length?X[e.stufe]:null;
    zeigeBlatt(`<h2 class="nsueber">${e.probe?'Probe geschafft':'Geschafft! Die Drehorgel hat zu Ende gespielt.'}</h2>
<div class="nslichter" aria-hidden="true">${lichter}</div>
<p class="nstext" data-ns="kurbel-satz">${g.beste>0?`${g.beste} ${g.beste===1?'Takt':'Takte'} am Stück im Takt.`:'Die Drehorgel hat gespielt.'}</p>
${g.sauber>0?`<p class="nstext">${g.sauber} saubere ${g.sauber===1?'Takt':'Takte'} insgesamt.</p>`:''}
${!e.probe&&g.best!=null?`<p class="nstext nsbest">Bestwert: ${g.best}${g.neuerBest?'. Neuer Bestwert!':''}</p>`:''}
<div class="row2">${knopf('nochmal',e.probe?'🔁 Jetzt richtig kurbeln':'🔁 Noch einmal')}${schneller?knopf('schneller','⏩ '+esc(Takt.TEMPI[schneller].name),'alt'):''}${langsamer?knopf('langsamer','🐌 '+esc(Takt.TEMPI[langsamer].name),'alt'):''}${knopf('zu','Weiter','alt')}</div>
${weniger?`<p class="nstext nsstufe">Schaffst du es auch mit weniger Hilfe?</p><div class="row2">${knopf('stufe','🎵 '+esc(weniger.name),'alt')}</div>`:''}`,'[data-a="nochmal"]');
    const sb=blatt.querySelector('[data-a="schneller"]');if(sb)sb.dataset.tempo=schneller;
    const lb=blatt.querySelector('[data-a="langsamer"]');if(lb)lb.dataset.tempo=langsamer;
    const nb=blatt.querySelector('[data-a="stufe"]');if(nb&&weniger)nb.dataset.nr=weniger.nr};
  blatt.addEventListener('click',e=>{
    const b=e.target.closest('[data-a]');if(!b||!kern)return;const a=b.dataset.a;
    if(a==='zu')return f.zu();
    if(a==='los'||a==='nochmal')return start();
    if(a==='schneller'||a==='langsamer'){einst.tempo=b.dataset.tempo;kern.tempoMerken(ins,einst.tempo);return start()}
    if(a==='fertig')return kurbelOk?kurbelLos(false):zeigeStart();
    if(a.startsWith('t:')){einst.tempo=a.slice(2);kern.tempoMerken(ins,einst.tempo);return einstellungen()}
    if(a==='stufe'){einst.schwer=+b.dataset.nr;ueberspringen=false;kern.stufeMerken(ins,einst.schwer);return kurbelOk?kurbelLos(false):zeigeStart()}
    if(a.startsWith('s:')){einst.schwer=+a.slice(2);ueberspringen=false;kern.stufeMerken(ins,einst.schwer);return einstellungen()}
    if(a.startsWith('b:')){   // Begleitung: aus (allein spielen), leise oder mittel (die Aufnahme läuft leise mit; die Stärke wird gemerkt); „laut“ gibt es nicht
      const w=a.slice(2);einst.begleitung=Takt.BEGLEITUNG[w]!==undefined?w:'aus';einst.stufe=einst.begleitung==='aus'?'selbst':'mitspielen';
      if(einst.begleitung!=='aus'){const s=speicher();s.begleitungsstufe=einst.begleitung;kern.speicherSchreiben(s)}
      return einstellungen()}
    if(a.startsWith('f:')){fassungSetzen(a.slice(2));return ansicht==='start'?zeigeStart():einstellungen()}
    if(a==='m:aus'||a==='m:an'){   // die Frage beim ersten Start: die Antwort setzt die Einstellung (gemerkt, in den Einstellungen änderbar)
      einst.metronom=a==='m:an';const s=speicher();s.metronom=einst.metronom;kern.speicherSchreiben(s);zeigeStart();const k=blatt.querySelector(`[data-a="${a}"]`);if(k)k.focus();return}
    if(a==='metro'){const s=speicher();einst.metronom=!einst.metronom;s.metronom=einst.metronom;kern.speicherSchreiben(s);return einstellungen()}
    if(a==='zaehl'){const s=speicher();einst.zaehlen=!zaehlenWert();(s.zaehlenWahl=s.zaehlenWahl||{})[einst.fassung]=einst.zaehlen;kern.speicherSchreiben(s);return einstellungen()}
    if(a==='balken'){const s=speicher();einst.balken=!einst.balken;s.balken=einst.balken;kern.speicherSchreiben(s);return einstellungen()}});
  f.ov.querySelector('[data-a="einst"]').onclick=()=>{if(!kern||!einst)return;if(kern.laeuft())kern.abbrechen();einstellungen()};
  kern=Notenspiel.erzeuge({host:bahn,wegSpiel:'audio/spiel/',wegStueck:'audio/stuecke/',instrument:ins,kontext:ktx,stumm:()=>!!P.mute,ruhig,escape:false,kurbel:()=>kurbelOk,einstimmen:()=>kurbelOk||!ueberspringen,drueckeMin:()=>6,beiMetronom:an=>{if(einst)einst.metronom=an},
    bestKey:(i,t,st,sw)=>nsBestSchluessel(st.id,i,t,sw),beiEnde:ergebnis,beiAbbruch:art=>{if(art==='runde')ueberspringen=true;if(!tot&&einst)zeigeStart()}});
  kern.laden().then(()=>{
    if(tot)return;
    const fas=Takt.fassungWahl(kern.speicherLesen(),o.mel,m),takte=Takt.katalogFassung(m,fas).takte;
    const datei=nsDatei(m,kern.zeiten(),o.datei,takte);if(!datei)return fehlt();
    const e=kern.zeiten()[datei];
    einst=nsEinstellung({mel:o.mel,m,ins,datei,e,gemerkt:kern.speicherLesen(),ohneAufnahme:!!o.selbst,zeiten:kern.zeiten()});
    const r=kern.tempoFuer(ins,einst.stueck);if(r)einst.tempo=r.tempo;
    kurbelOk=ins==='drehorgel'&&o.kurbel!==false&&!!(e&&e.zaehlzeiten&&e.takt);   // die Drehorgel kurbelt, wenn die Aufnahme Zählzeiten und Takt hat; sonst bleibt der eine Knopf
    kern.zeichneLeer();if(kurbelOk)kurbelLos(false);else zeigeStart()}).catch(()=>{if(!tot)fehlt()})}
/* Klavier bei Tschaikowski, Celesta und Kontrabass (spielbar): nach der Antwort „Selbst spielen“ mit allen gehörten und benannten Melodien, im Notenspiel */
function selbstSpielenAnbieten(id,weiter){
  const r=WELT.spielen(W.z,RAEUME,id,KATALOG);
  if(!r||r.art!=='spielen'||!r.melodien.length)return weiter();
  const f=fenster('spielwahl','Selbst spielen',()=>{if(!W.naechsteAnsicht)weiter()});
  setHTML(f.ov,`<div class="mbox"><div class="q" id="spielwahl-titel">🎹 Selbst spielen?</div><div class="row2 spwahl">${r.melodien.map(m=>`<button class="btn gold" data-mel="${esc(m.id)}">${esc(m.name)}</button>`).join('')}</div><div class="row2"><button class="btn sm alt" data-a="nein">Nein, danke</button></div></div>`);
  f.ov.querySelector('[data-a="nein"]').onclick=()=>f.zu();
  f.ov.querySelectorAll('[data-mel]').forEach(b=>b.onclick=()=>{const m=r.melodien.find(x=>x.id===b.dataset.mel);W.naechsteAnsicht=true;f.zu();W.naechsteAnsicht=false;
    /* gespielt (mindestens ein Druck): Tschaikowski sagt seinen Satz; sonst ohne Satz weiter. Das Spiel setzt dafür keine Merkzeichen (WELT.spielen ist eine reine Abfrage). */
    if(!nsInstrument(r.instrument))return weiter();
    notenspielFenster({mel:m.id,ins:r.instrument,selbst:true,beiZu:gespielt=>{if(gespielt&&m.lines.length){W.busy=true;sprich(m.lines,weiter)}else weiter()}})});
  f.ov.querySelector('[data-mel]').focus()}
