"use strict";
/* Prüfung der Spielwelt-Daten und Suchlauf auf Lösbarkeit. Nur für Tests in Node, wird nicht im Browser geladen.
   Reihenfolge: zuerst pruefen (Form, Typen, Verweise), dann loesbar (setzt fehlerfreie Daten voraus).
   Große Welten werden je Akt mit eigenem Start und Ziel geprüft, damit der Suchlauf unter der Grenze max bleibt. */
const WELT=require('./welt.js');
const{AUFNAHME_ERZAEHLERIN}=require('./aufnahme.js');

const ARTEN=['ansehen','gegenstand','figur','raetsel','ausgang','gespraech','hoeren','versteck'];
const LOEHNE=['instrument','wissen','tipp']; // Belohnung eines versteckten Nussknackers
const DARSTELLUNGEN=['platz','tuer','karte'];
const RAETSEL=['code','choice','hear','order','pairs','game','passt','benennen','reihenfolge','dirigieren','zuordnen']; // order: Texte in Reihenfolge (alte Reise), reihenfolge: Bildkarten (welt.js)
const LEUCHTET=['pip','notizbuch','karte']; // Knöpfe, die ein Gesprächsknoten einmal aufleuchten lassen kann
const FASSUNGEN=['summen','klavier','spieluhr','orchester','celesta','drehorgel','streicher','floeten','klarinette','floete','floete-pizzicato','hafen']; // streicher: Probe der Streicher (Ouvertüre im Auftakt von Akt 2) // Klangfassungen einer Melodie im Katalog (klang), Dateien unter audio/stuecke/
const ORCHESTER_FASSUNGEN=['orchester','streicher','floeten']; // nur in Räumen mit musik:'orchester' (Orchestergraben, Zuschauerraum)
/* Wo eine einzelne Figur spielt (Hören-Ort mit figur: Musiker, Matrose, Pianist), klingt nur ihr Instrument (Hörurteil des Auftraggebers 17.12.2026): eine Solofassung, nie Orchester, Streicher, Flötengruppe oder die Mischung floete-pizzicato */
const SOLO_FASSUNGEN=['floete','klarinette','hafen','klavier','spieluhr','drehorgel','summen','celesta'];
const SPIELE=['mice','catch','conduct','melody','sort','klang','orchestra','memory','duel']; // spiegelt GAMES in app.js; art fehlt mit Absicht: in app.js ein eigener Schritt, ansicht.js startet nur GAMES
const ZEILE=/^[ETPKBDGHZWNSIRLMFCOJUYXA]\|\S/; // Sprecher E Erzählerin, T Tschaikowski, P Pip, K Mäusekönig, B Buchhändler, D Drehorgelspieler, G Dirigent, H Händlerin, Z Bühnenbauer, W Warja, N Kolja, S Sonja;
// Akt 3: I Iwanow, R Kaffeehauswirt, L Teedame, M Matrose, F Hafenarbeiter, C Instrumentenbauer, O Kaffeehausmusiker, J Schiffsjunge, U Wirtssohn, Y Tochter der Teedame; X der kleine Nussknacker (spricht selbst, wenn das Kind ihn findet), A Pianist; dann "|" und Text
const tempoOk=t=>t===undefined||(Number.isInteger(t)&&t>=60&&t<=400); // tempo eines vorspiel: Millisekunden je Einheit der Katalognoten (Vorgabe WELT.VORSPIEL_TEMPO)
const FIGURNAME=/^[a-z0-9]+(-[a-z0-9]+)*$/; // Name einer Figur (Bild img/fig/<name>.webp)
const BREITE=160,HOEHE=100; // Bereich der Koordinaten in einem Raum, zugleich der sichtbare Ausschnitt des Bilds (slice): ein Ankerpunkt in 0 bis 160 ist sichtbar
const MASSSTAB_MIN=0.6,MASSSTAB_MAX=2.2; // Faktor für die Größe der Figuren eines Raums (Standard 1)
const FLAECHE_MAX=4,TIPPKREIS=9; // höchstens vier Rechtecke je Fläche; Radius der kleinsten Tippstelle eines Orts in der Ansicht (TIPP_MIN 18 in ansicht.js)
const TONLAGE=/^([a-g])([#b]?)([0-8])$/; // Töne eines Instrumentenumfangs, a0 bis c8
const tonHoehe=t=>{const m=typeof t==='string'?t.match(TONLAGE):null;return m?12*(+m[3]+1)+{c:0,d:2,e:4,f:5,g:7,a:9,b:11}[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0):null}; // MIDI-Nummer, c4 = 60
const INSTRUMENT_ARTEN=['schlag','melodie'];
const tonDatei=t=>t.replace('#','is'); // Dateiname eines Einzeltons: cis5 statt c#5 (audio/spiel/<instrument>/<ton>.mp3) // Schlagwerk tippt mit, ein Melodieinstrument spielt die Melodie
const TON=/^[a-g][#b]?[3-6]$/,TON_MIN=57,TON_MAX=88; // Bereich a3 bis e6: so weit reicht das Notenbild (ansicht/notenbild.js, tonStufe); Ton r ist eine Pause
const DAUERN=[1,1.5,2,3,4,6,8]; // Dauer in Achteln, vereinfachte Fassung (noten): Achtel und länger, auch punktierte Werte
const DAUERN_PROFI=[0.25,0.5,0.75,1,1.5,2,3,4,6,8,1/3,2/3,4/3]; // das Original (profi.noten): dazu Zweiunddreißigstel, Sechzehntel, punktierte Sechzehntel und Triolen (drei Noten im Platz von zweien)
const NOTENZEICHEN=/^[bs]{1,2}$/; // b = Haltebogen zur nächsten Note, s = Staccato
const TAKT=/^([1-9]\d?)\/(2|4|8)$/; // Nenner 2, 4 oder 8: dann ist ein Schlag eine ganze Zahl von Achteln
const FIGUR=/^[a-z0-9_-]+$/; // Name eines Figurenbilds img/fig/<name>.webp (ob die Datei da ist, prüft tests/raeume.test.js)
const FIGUR_ARTEN=['gespraech','hoeren','figur'],EINTRITT_ARTEN=['gespraech','ansehen','figur','hoeren']; // Orte mit Figurenbild; Orte, die eintritt beim Betreten auslösen darf

const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const text=s=>typeof s==='string'&&s.trim()!=='';
const zahl=(n,max)=>Number.isFinite(n)&&n>=0&&n<=max;
const hat=(o,k)=>obj(o)&&Object.hasOwn(o,k);
const paar=p=>Array.isArray(p)&&p.length===2&&p.every(text);
const distSeg=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l)):0;return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)}; // Abstand eines Punkts von einer Strecke
const punkt=p=>Array.isArray(p)&&p.length===2&&zahl(p[0],BREITE)&&zahl(p[1],HOEHE);
const orteOk=r=>obj(r)&&Array.isArray(r.orte); // mehr setzen Quellen und Ortprüfung nicht voraus: ein Formfehler im Raum erzeugt keine Folgefehler
const name=(rid,o,i)=>WELT.key(rid,obj(o)&&text(o.id)?o.id:'#'+(i+1));
const alle=R=>Object.entries(R).flatMap(([rid,r])=>orteOk(r)?r.orte.flatMap((o,i)=>obj(o)?[[rid,o,name(rid,o,i)]]:[]):[]); // [Raum, Ort, "raum.ort"]
/* Rohe Zeilen aus Listenfeldern (ein Feld, das keine Liste ist, wird über fe gemeldet) und ihre Prüfung */
const sammle=(o,namen,fe)=>namen.flatMap(n=>o[n]===undefined?[]:Array.isArray(o[n])?o[n]:(fe(n+' muss eine Liste sein'),[]));
const zeilen=(zl,fe)=>{for(const z of zl)if(!(typeof z==='string'&&ZEILE.test(z)))fe('Zeile ohne gültigen Sprecher: '+z)};
const flaggenListe=x=>Array.isArray(x)&&x.every(text);

/* Aufbau eines Rätsels: genau eine Art, dazu ihre Pflichtfelder */
function pruefeRaetsel(q,fe){
  const arten=RAETSEL.filter(a=>q[a]!==undefined),a=arten[0];
  if(arten.length!==1)return fe('Rätsel braucht genau eine Art von '+RAETSEL.join(', ')+', hat aber '+(arten.join(', ')||'keine'));
  if(a==='game'){if(!SPIELE.includes(q.game))fe('unbekanntes Spiel '+q.game)}
  else if(!text(q[a]))fe(a==='passt'?'passt braucht die id der richtigen Melodie':a==='benennen'?'benennen braucht die id der richtigen Melodie':a==='reihenfolge'?'reihenfolge braucht einen Namen':a+' braucht einen Fragetext');
  if(a==='reihenfolge'){ // Bildkarten img/karten/<id>.webp mit Kurztext, in der richtigen Reihenfolge
    const zl=x=>Array.isArray(x)&&x.length>0;
    if(!zl(q.frage)||!zl(q.falsch))fe('reihenfolge braucht frage und falsch (Listen von Zeilen)');
    if(!(Array.isArray(q.karten)&&q.karten.length>=3&&q.karten.length<=6&&q.karten.every(obj)))fe('reihenfolge braucht drei bis sechs Karten');
    else{const ids=new Set();
      for(const k of q.karten){const n=text(k.id)?k.id:'?';
        if(ids.has(n))fe('reihenfolge: Karte '+n+' doppelt');ids.add(n);
        if(k.ton!==undefined){ // Klangstab: Ton, Länge und Klang statt Bild (die Ansicht zeichnet den Stab und spielt den Ton)
          if(tonHoehe(k.ton)===null)fe('reihenfolge: Karte '+n+' hat einen ungültigen Ton '+k.ton);
          else if(k.klang!=='audio/spiel/'+q.instrument+'/'+tonDatei(k.ton)+'.mp3')fe('reihenfolge: Karte '+n+' braucht klang audio/spiel/'+q.instrument+'/'+tonDatei(k.ton)+'.mp3');
          if(!(typeof k.laenge==='number'&&k.laenge>0))fe('reihenfolge: Karte '+n+' braucht eine Länge')}
        else if(k.bild!=='img/karten/'+n+'.webp')fe('reihenfolge: Karte '+n+' braucht bild img/karten/'+n+'.webp');
        if(!text(k.text))fe('reihenfolge: Karte '+n+' braucht text (Bildbeschreibung)')}
      const stabe=q.karten.filter(k=>k.ton!==undefined);
      if(stabe.length&&stabe.length!==q.karten.length)fe('reihenfolge: entweder alle Karten mit ton oder keine');
      if(stabe.length===q.karten.length){
        if(!text(q.instrument))fe('reihenfolge mit Tönen braucht instrument');
        const h=stabe.map(k=>tonHoehe(k.ton));
        if(h.every(x=>x!==null)&&!h.every((x,i)=>!i||x>h[i-1]))fe('reihenfolge: die Stäbe müssen von tief nach hoch liegen');
        if(stabe.every(k=>typeof k.laenge==='number')&&!stabe.every((k,i)=>!i||k.laenge<stabe[i-1].laenge))fe('reihenfolge: ein höherer Stab muss kürzer sein')}}}
  if(a==='zuordnen'){ // Paare (Kulisse, Süßigkeit …) und Antworten, jede Antwort passt zu genau einem Paar; vorspiel prüft pruefeVerweise
    const zl=x=>Array.isArray(x)&&x.length>0;
    if(!zl(q.frage)||!zl(q.falsch))fe('zuordnen braucht frage und falsch (Listen von Zeilen)');
    const P=Array.isArray(q.paare)&&q.paare.length>=3&&q.paare.length<=6&&q.paare.every(obj)?q.paare:null,A=Array.isArray(q.antworten)&&q.antworten.every(obj)?q.antworten:null;
    if(!P)fe('zuordnen braucht drei bis sechs Paare');
    if(!A||(P&&A.length!==P.length))fe('zuordnen braucht so viele Antworten wie Paare');
    if(P&&A){const ids=new Set(),aids=A.map(x=>x.id);
      for(const x of A)if(!text(x.id)||!text(x.text))fe('zuordnen: jede Antwort braucht id und text');
      for(const p of P){const n=text(p.id)?p.id:'?';
        if(ids.has(n))fe('zuordnen: Paar '+n+' doppelt');ids.add(n);
        if(!text(p.text))fe('zuordnen: Paar '+n+' braucht text');
        if(p.bild!==undefined&&p.bild!=='img/karten/'+n+'.webp')fe('zuordnen: Paar '+n+' braucht bild img/karten/'+n+'.webp');
        if(p.vorspiel!==undefined&&!(obj(p.vorspiel)&&text(p.vorspiel.instrument)&&text(p.vorspiel.melodie)))fe('zuordnen: Paar '+n+': vorspiel braucht instrument und melodie');
        else if(obj(p.vorspiel)&&!tempoOk(p.vorspiel.tempo))fe('zuordnen: Paar '+n+': vorspiel: tempo muss eine ganze Zahl von 60 bis 400 sein (Millisekunden je Einheit)');
        if(!aids.includes(p.passt))fe('zuordnen: Paar '+n+' passt zu keiner Antwort')}
      if(new Set(P.map(p=>p.passt)).size!==P.length)fe('zuordnen: jede Antwort passt zu genau einem Paar')}}
  if(a==='dirigieren'){ // Tempo und Lautstärke in Stufen, Ziele je Durchgang, Rückmeldung je Abweichung; Melodie und Fassung prüft pruefeVerweise
    const zl=x=>Array.isArray(x)&&x.length>0,R=obj(q.regler)?q.regler:{},stufen=n=>Array.isArray(R[n])&&R[n].length>=3&&R[n].every(text);
    if(!text(q.fassung))fe('dirigieren braucht fassung');
    if(!stufen('tempo')||!stufen('laut'))fe('dirigieren braucht regler tempo und laut mit mindestens drei Stufen');
    else{
      const in_=(n,v)=>Number.isInteger(v)&&v>=0&&v<R[n].length;
      if(!(obj(q.start)&&in_('tempo',q.start.tempo)&&in_('laut',q.start.laut)))fe('dirigieren: start braucht tempo und laut innerhalb der Stufen');
      if(!(Array.isArray(q.durchgaenge)&&q.durchgaenge.length>=1))fe('dirigieren braucht durchgaenge');
      else q.durchgaenge.forEach((d,i)=>{const m=t=>fe('dirigieren: Durchgang '+(i+1)+': '+t);
        if(!obj(d))return m('ist kein Objekt');
        if(!zl(d.auftrag)||!zl(d.geschafft))m('braucht auftrag und geschafft (Listen von Zeilen)');
        const z=obj(d.ziel)?d.ziel:{},b=n=>Array.isArray(z[n])&&z[n].length===2&&in_(n,z[n][0])&&in_(n,z[n][1])&&z[n][0]<=z[n][1];
        if(!b('tempo')||!b('laut'))m('ziel braucht tempo und laut als [von,bis] innerhalb der Stufen');
        else if(i===0&&obj(q.start)&&q.start.tempo>=z.tempo[0]&&q.start.tempo<=z.tempo[1]&&q.start.laut>=z.laut[0]&&q.start.laut<=z.laut[1])m('der Start liegt schon im Ziel')})}
    const rm=obj(q.rueckmeldung)?q.rueckmeldung:{};
    if(!(obj(rm.tempo)&&zl(rm.tempo.zu_langsam)&&zl(rm.tempo.zu_schnell)&&obj(rm.laut)&&zl(rm.laut.zu_leise)&&zl(rm.laut.zu_laut)))fe('dirigieren braucht rueckmeldung für tempo (zu_langsam, zu_schnell) und laut (zu_leise, zu_laut)')}
  if(q.nachhoeren!==undefined&&typeof q.nachhoeren!=='boolean')fe('nachhoeren muss true oder false sein'); // die Ansicht erlaubt das Nachhören im Notizbuch während der Frage
  if(a==='benennen'){ // die Melodie, den Ort, der den Namen nennt, und das Wissen prüft pruefeVerweise
    const zl=x=>Array.isArray(x)&&x.length>0,tl=x=>obj(x)&&text(x.text)&&zl(x.lines);
    if(!['summen','vorspielen','frage'].every(n=>zl(q[n])))fe('benennen braucht summen, vorspielen und frage (Listen von Zeilen)');
    if(!tl(q.nochmal)||!tl(q.spaeter))fe('benennen braucht nochmal und spaeter mit text und lines');
    if(q.vergleich!==undefined){if(!obj(q.vergleich))fe('benennen: vergleich muss ein Objekt sein');else for(const[m,l]of Object.entries(q.vergleich))if(!zl(l))fe('benennen: vergleich '+m+' braucht Zeilen')}
    if(q.falsch!==undefined&&!zl(q.falsch))fe('benennen: falsch braucht Zeilen');
    if(q.wissen!==undefined&&!text(q.wissen))fe('benennen: wissen muss ein Text sein')}
  if(a==='code'&&!(typeof q.ans==='string'&&/^\d{4}$/.test(q.ans)))fe('ans muss ein String aus genau vier Ziffern sein');
  if((a==='choice'||a==='hear')&&!(Array.isArray(q.a)&&q.a.length>=2&&q.a.every(text)&&new Set(q.a).size===q.a.length))fe('a braucht mindestens zwei verschiedene Antworten (die richtige zuerst)');
  if(a==='hear'&&!text(q.clip))fe('hear braucht clip');
  if(a==='order'&&!(Array.isArray(q.items)&&q.items.length>=2&&q.items.every(text)))fe('order braucht items mit mindestens zwei Einträgen');
  if(a==='pairs'&&!(Array.isArray(q.p)&&q.p.length&&q.p.every(paar)))fe('pairs braucht p als Liste von Paaren [links, rechts]');
  if(a==='passt'){ // Katalog, Hören und Benennen prüft pruefeVerweise
    const o=q.optionen;
    if(!(Array.isArray(o)&&o.length>=3&&Array.from(o).every(text)&&new Set(o).size===o.length&&o.includes(q.passt)))fe('passt braucht mindestens drei verschiedene optionen, die richtige dabei');
    else if(o.length>4)fe('passt erlaubt höchstens vier optionen')}} // die Ansicht zeigt Knöpfe 1 bis 4

/* Ein Raum für sich: Form, Laufbahn, Eingänge */
function pruefeRaum(rid,r){
  if(!obj(r))return[rid+': Raum ist kein Objekt'];
  const f=[],fe=m=>f.push(rid+': '+m);
  if(!Array.isArray(r.orte))fe('orte muss eine Liste sein');
  if(!obj(r.eingaenge))fe('eingaenge muss ein Objekt sein');
  else for(const[n,p]of Object.entries(r.eingaenge))if(!punkt(p))fe('Eingang '+n+' muss [x,y] im Bereich sein');
  if(r.massstab!==undefined&&!(typeof r.massstab==='number'&&r.massstab>=MASSSTAB_MIN&&r.massstab<=MASSSTAB_MAX))fe('massstab muss eine Zahl von '+MASSSTAB_MIN+' bis '+MASSSTAB_MAX+' sein');
  if(!Array.isArray(r.weg))fe('weg muss eine Liste sein');
  else{if(r.weg.length<2)fe('Laufbahn braucht mindestens 2 Punkte');
    r.weg.forEach((p,i)=>{if(!punkt(p))fe('weg-Punkt '+(i+1)+' muss [x,y] im Bereich sein')})}
  if(r.tiefe!==undefined){ // Weg in die Tiefe (B19): ein Gang von unten nach oben, auf dem die Figuren nach oben kleiner werden; die Ansicht zeigt dabei die Rückansicht
    const t=r.tiefe;
    if(!obj(t))fe('tiefe muss ein Objekt sein');
    else{
      if(r.nah===true)fe('eine Nahansicht hat keine tiefe');
      const g=t.gang,gutG=Array.isArray(g)&&g.length>=2&&g.every(punkt);
      if(!gutG)fe('tiefe.gang braucht mindestens 2 Punkte im Bereich');
      else if(!g.slice(1).every((p,i)=>p[1]<g[i][1]))fe('tiefe.gang muss von unten nach oben führen (y wird kleiner)');
      else if(Array.isArray(r.weg)&&r.weg.length>=2&&r.weg.every(punkt)&&Math.min(...r.weg.slice(1).map((b,i)=>distSeg(g[0],r.weg[i],b)))>0.5)fe('tiefe.gang beginnt nicht auf dem Weg des Raums');
      if(!(zahl(t.yUnten,HOEHE)&&zahl(t.yOben,HOEHE)&&t.yUnten>t.yOben&&(!gutG||(g[0][1]===t.yUnten&&g[g.length-1][1]===t.yOben))))fe('tiefe.yUnten und yOben müssen Zahlen sein, yUnten größer als yOben, und der Gang beginnt bei yUnten und endet bei yOben');
      const ms=m=>typeof m==='number'&&m>=MASSSTAB_MIN&&m<=MASSSTAB_MAX;
      if(!(ms(t.massUnten)&&ms(t.massOben)))fe('tiefe.massUnten und massOben müssen Zahlen von '+MASSSTAB_MIN+' bis '+MASSSTAB_MAX+' sein');
      else{if(!(t.massOben<t.massUnten))fe('tiefe.massOben muss kleiner sein als massUnten');
        if(t.massUnten!==(r.massstab===undefined?1:r.massstab))fe('tiefe.massUnten muss der massstab des Raums sein (ohne massstab 1)')}}}
  if(r.weiter!==undefined&&!(Array.isArray(r.weiter)&&r.weiter.length===3&&r.weiter.every(z=>typeof z==='string'&&/^P\|\S/.test(z))))fe('weiter braucht drei Zeilen von Pip'); // Weg-Hinweis zu diesem Raum (WELT.hinweis)
  if(r.nah!==undefined){ // Nahansicht (B11): ein Raum ohne Figuren und ohne Laufen; die Ansicht zeigt Bild und Orte, ein Ausgang führt zurück in einen Raum
    if(r.nah!==true)fe('nah muss true sein oder fehlen');
    else if(Array.isArray(r.orte)){
      if(!r.orte.some(o=>obj(o)&&o.art==='ausgang'&&paar(o.ziel)&&o.zeige===undefined&&o.braucht===undefined&&o.mit===undefined))fe('eine Nahansicht braucht einen Ausgang zurück, der immer offen ist');
      for(const o of r.orte.filter(obj))if(o.figur!==undefined||o.art==='gespraech'||o.art==='figur'||o.art==='versteck')fe(o.id+': in einer Nahansicht steht keine Figur, kein Gespräch und kein Versteck')}}
  if(r.musik!==undefined&&!['orchester','klavier'].includes(r.musik))fe("musik muss 'orchester' oder 'klavier' sein");
  else if(Array.isArray(r.orte))for(const o of r.orte.filter(obj)){ // Orchester nur an Orchester-Orten; im Raum mit musik:'klavier' (Ballettsaal) nur das Klavier
    const om=t=>fe(o.id+': '+t),q=obj(o.raetsel)?o.raetsel:{},kn=obj(o.knoten)?Object.values(o.knoten).filter(obj):[];
    const fassungen=[o.art==='hoeren'?(text(o.fassung)?o.fassung:o.probe!==undefined?'orchester':null):null, // eine Probe ohne fassung spielt das Orchester
      ...(Array.isArray(q.klaenge)?q.klaenge.filter(obj).map(x=>x.fassung):[]),q.fassung,...kn.map(n=>obj(n.takt)?n.takt.fassung:null)].filter(text);
    const vorspiele=[...kn.map(n=>n.vorspiel),...(Array.isArray(q.paare)?q.paare.filter(obj).map(x=>x.vorspiel):[])].filter(v=>obj(v)&&text(v.instrument)).map(v=>v.instrument);
    for(const fa of new Set(fassungen)){
      if(ORCHESTER_FASSUNGEN.includes(fa)&&r.musik!=='orchester')om('Fassung '+fa+" nur in einem Raum mit Orchester (musik:'orchester')");
      else if(r.musik==='klavier'&&fa!=='klavier')om('Fassung '+fa+': in diesem Raum spielt nur das Klavier')}
    if(r.musik==='klavier'){
      if(o.art==='hoeren'&&!text(o.fassung)&&o.probe===undefined)om('Hören-Ort braucht fassung klavier: in diesem Raum spielt nur das Klavier');
      for(const i of new Set(vorspiele))if(i!=='klavier')om('Vorspiel auf '+i+': in diesem Raum spielt nur das Klavier')}}
  if(r.bilder!==undefined){ // Bild je Zustand (WELT.raumBild); die Flaggen prüft pruefeVerweise
    if(!Array.isArray(r.bilder))fe('bilder muss eine Liste sein');
    else Array.from(r.bilder).forEach((b,i)=>{const m=t=>fe('bilder Nr. '+(i+1)+': '+t);
      if(!obj(b))return m('ist kein Objekt');
      if(!(text(b.bild)&&/^img\/szenen\/[^\s]+\.jpg$/.test(b.bild)))m('bild muss unter img/szenen/ liegen und auf .jpg enden');
      if(b.wenn===undefined&&b.nicht===undefined)m('braucht wenn oder nicht');
      for(const n of['wenn','nicht'])if(b[n]!==undefined&&!flaggenListe(b[n]))m(n+' muss eine Liste von Flaggen sein');
      if(b.bildfolge!==undefined)pruefeBildfolge(b.bildfolge,m,true)})}
  if(r.eintritt!==undefined){ // Orte, die die Ansicht beim Betreten auslöst; die Flaggen prüft pruefeVerweise
    if(!Array.isArray(r.eintritt))fe('eintritt muss eine Liste sein');
    else Array.from(r.eintritt).forEach((e,i)=>{
      const m=t=>fe('eintritt Nr. '+(i+1)+t);
      if(!obj(e))return m(' ist kein Objekt');
      for(const n of['wenn','nicht'])if(e[n]!==undefined&&!flaggenListe(e[n]))m(': '+n+' muss eine Liste von Flaggen sein');
      if(!Array.isArray(r.orte))return; // der Fehler steht schon da
      const o=Array.from(r.orte).find(x=>obj(x)&&text(e.ort)&&x.id===e.ort);
      if(!o)return m(' nennt unbekannten Ort '+e.ort);
      if(!EINTRITT_ARTEN.includes(o.art))m(': Ort '+e.ort+' muss '+EINTRITT_ARTEN.slice(0,-1).join(', ')+' oder '+EINTRITT_ARTEN[EINTRITT_ARTEN.length-1]+' sein');
      if(o.mit!==undefined)m(': Ort '+e.ort+' darf kein mit tragen')})} // beim Betreten ist kein Gegenstand gewählt
  return f}

/* Reaktionen als Objekte und sonst eines Orts mit Zustand. Gibt die Zeilen zurück, die noch auf ihren Sprecher zu prüfen sind. */
function pruefeZustand(o,fe){
  const zl=[],re=o.reaktionen===undefined?[]:o.reaktionen;
  if(!Array.isArray(re))fe('reaktionen muss eine Liste sein');
  else if(!re.every(obj))fe('Reaktionen: entweder Listen von Listen oder Objekte');
  else{
    const ids=new Set();
    re.forEach((r,i)=>{
      const m=t=>fe('Reaktion '+(text(r.id)?r.id:'Nr. '+(i+1))+': '+t);
      if(!text(r.id))m('id fehlt');else{if(ids.has(r.id))fe('doppelte Reaktions-id '+r.id);ids.add(r.id)}
      if(Array.isArray(r.lines)&&r.lines.length)zl.push(...r.lines);else m('lines fehlt (Liste nichtleerer Zeilen)');
      if(r.wissen!==undefined&&!text(r.wissen))m('wissen muss ein Text sein');
      if(r.immer!==undefined&&typeof r.immer!=='boolean')m('immer muss true oder false sein');
      if(r.spielt!==undefined&&!text(r.spielt))m('spielt muss die id einer Melodie sein'); // ob es sie gibt, prüft pruefeVerweise
      if(r.akt_ende!==undefined&&!(Number.isInteger(r.akt_ende)&&r.akt_ende>=1))m('akt_ende muss eine ganze Zahl ab 1 sein');
      for(const n of['wenn','nicht'])if(r[n]!==undefined&&!(Array.isArray(r[n])&&r[n].every(text)))m(n+' muss eine Liste von Flaggen sein');
      if(r.verweis!==undefined){
        if(!text(r.wissen))m('verweis braucht wissen');
        if(Array.isArray(r.verweis)&&r.verweis.length)zl.push(...r.verweis);else m('verweis muss eine nichtleere Liste sein')}})}
  if(o.sonst!==undefined){
    if(Array.isArray(o.sonst)&&o.sonst.every(l=>Array.isArray(l)&&l.length))zl.push(...o.sonst.flat());else fe('sonst muss eine Liste nichtleerer Listen sein')}
  return zl}

/* Gespräch eines Orts: start, Knoten mit ein bis zwei Zeilen (nie ein Monolog) und ein bis vier Antworten, jeder Knoten erreichbar.
   Gibt die gesprochenen Zeilen zurück. Flaggen, Gegenstände und Verweise prüft pruefeVerweise. */
function pruefeGespraech(o,fe){
  const zl=[],K=o.knoten,liste=x=>Array.isArray(x)?x:[],flaggen=x=>Array.isArray(x)&&x.every(text);
  if(!(obj(K)&&Object.keys(K).length)){fe('knoten muss ein Objekt mit mindestens einem Knoten sein');return zl}
  const hatK=n=>text(n)&&hat(K,n);
  if(!(Array.isArray(o.start)&&o.start.length))fe('start muss eine nichtleere Liste sein');
  else{
    o.start.forEach((e,i)=>{
      if(!obj(e))return fe('start-Eintrag Nr. '+(i+1)+' ist kein Objekt');
      if(!hatK(e.knoten))fe('start nennt unbekannten Knoten '+e.knoten);
      for(const n of['wenn','nicht'])if(e[n]!==undefined&&!flaggen(e[n]))fe('start-Eintrag Nr. '+(i+1)+': '+n+' muss eine Liste von Flaggen sein')});
    const l=o.start[o.start.length-1];
    if(obj(l)&&(l.wenn!==undefined||l.nicht!==undefined))fe('start braucht als letzten Eintrag einen ohne Bedingung')}
  const startKnoten=new Set((Array.isArray(o.start)?o.start:[]).filter(obj).map(e=>e.knoten)),letzter=Array.isArray(o.start)&&o.start.length&&obj(o.start[o.start.length-1])?o.start[o.start.length-1].knoten:null;
  /* Begrüßung: der Start-Knoten ohne Bedingung und jeder Start-Knoten, der hallo… oder wieder… heißt. Ein Gespräch, das endet, endet: Keine Antwort führt dorthin zurück (ende:true). */
  const begruessung=kid=>startKnoten.has(kid)&&(kid===letzter||/^(hallo|wieder)/.test(kid));
  for(const[kid,n]of Object.entries(K)){
    const m=t=>fe('Knoten '+kid+': '+t);
    if(!obj(n)){fe('Knoten '+kid+' ist kein Objekt');continue}
    if(Array.isArray(n.lines)&&n.lines.length){if(n.lines.length>2)m('höchstens zwei Zeilen am Stück');zl.push(...n.lines)}else m('lines fehlt (ein bis zwei Zeilen)');
    if(n.wissen!==undefined&&!text(n.wissen))m('wissen muss ein Text sein');
    if(n.leuchtet!==undefined&&!(Array.isArray(n.leuchtet)&&n.leuchtet.length&&n.leuchtet.every(x=>LEUCHTET.includes(x))))m('leuchtet kennt nur pip, notizbuch und karte');
    if(n.zeigt!==undefined&&!['tasche','notizbuch:instrumente'].includes(n.zeigt))m('zeigt kennt nur tasche und notizbuch:instrumente'); // nach einem Geschenk zeigt die Ansicht die Tasche (B1; notizbuch:instrumente bis zur Umstellung der Ansicht)
    if(n.takt!==undefined&&!(obj(n.takt)&&text(n.takt.melodie)&&text(n.takt.fassung)))m('takt braucht melodie und fassung');
    if(n.vorspiel!==undefined&&!(obj(n.vorspiel)&&text(n.vorspiel.instrument)&&text(n.vorspiel.melodie)))m('vorspiel braucht instrument und melodie');
    else if(obj(n.vorspiel)&&!tempoOk(n.vorspiel.tempo))m('vorspiel: tempo muss eine ganze Zahl von 60 bis 400 sein (Millisekunden je Einheit)'); // jemand spielt eine Melodie auf einem Instrument (Einzeltöne) // Taktspiel der Ansicht; den Katalog prüft pruefeVerweise
    if(n.verweis!==undefined){
      if(!text(n.wissen)&&!startKnoten.has(kid))m('verweis braucht wissen (oder ist die Anrede eines Start-Knotens für spätere Besuche)');
      if(Array.isArray(n.verweis)&&n.verweis.length)zl.push(...n.verweis);else m('verweis muss eine nichtleere Liste sein')}
    if(!(Array.isArray(n.optionen)&&n.optionen.length>=1&&n.optionen.length<=4)){m('optionen müssen 1 bis 4 Antworten sein');continue}
    n.optionen.forEach((a,i)=>{
      const ma=t=>m('Antwort Nr. '+(i+1)+': '+t);
      if(!obj(a))return ma('ist kein Objekt');
      if(!text(a.text))ma('text fehlt');
      if((a.weiter!==undefined)===(a.ende===true))ma('genau eines von weiter und ende:true');
      if(a.weiter!==undefined&&!hatK(a.weiter))ma('weiter nennt unbekannten Knoten '+a.weiter);
      else if(a.weiter!==undefined&&a.weiter!==kid&&begruessung(a.weiter))ma('führt zur Begrüßung '+a.weiter+' zurück (ein Schluss ist ende:true; die Anrede für spätere Besuche steht als verweis im Start-Knoten)');
      for(const f of['braucht','nicht','setzt'])if(a[f]!==undefined&&!flaggen(a[f]))ma(f+' muss eine Liste von Flaggen sein');
      if(a.gibt!==undefined&&!text(a.gibt))ma('gibt muss ein Text sein');
      if(a.akt_ende!==undefined&&!(Number.isInteger(a.akt_ende)&&a.akt_ende>=1))ma('akt_ende muss eine ganze Zahl ab 1 sein');
      if(a.immer!==undefined&&a.immer!==true)ma('immer muss true sein oder fehlen')}); // immer: ein Wiederhol-Wunsch, den knoten nie als schon gestellt weglässt (B4)
    if(!n.optionen.some(a=>obj(a)&&!liste(a.braucht).length&&!liste(a.nicht).length))m('braucht eine Antwort ohne Bedingung')}
  if(o.gefuehrt===true){ // keine Sackgasse: von jedem Knoten führen Antworten ohne Bedingung zu einem gewollten Ende
    const offen=a=>obj(a)&&!liste(a.braucht).length&&!liste(a.nicht).length,zumEnde=new Set();
    for(let neu=true;neu;){neu=false;
      for(const[kid,n]of Object.entries(K))if(!zumEnde.has(kid)&&obj(n)&&liste(n.optionen).some(a=>offen(a)&&(a.ende===true||zumEnde.has(a.weiter)))){zumEnde.add(kid);neu=true}}
    for(const kid of Object.keys(K))if(!zumEnde.has(kid))fe('geführtes Gespräch: Knoten '+kid+' führt zu keinem Ende')}
  if(Array.isArray(o.start)&&o.start.length){
    const erreicht=new Set(),stapel=o.start.filter(obj).map(e=>e.knoten).filter(hatK);
    while(stapel.length){const k=stapel.pop();if(erreicht.has(k))continue;erreicht.add(k);
      for(const a of obj(K[k])?liste(K[k].optionen):[])if(obj(a)&&hatK(a.weiter))stapel.push(a.weiter)}
    for(const kid of Object.keys(K))if(!erreicht.has(kid))fe('Knoten '+kid+' ist von keinem start erreichbar')}
  return zl}

/* Tippfläche eines Orts: ein bis vier Rechtecke [x1,y1,x2,y2] in der Szene mit x1<x2, y1<y2; der Ankerpunkt x,y liegt in einem davon.
   Was die Fläche für andere Orte desselben Raums bedeutet, prüft pruefeFlaechen. */
const rechteckOk=q=>Array.isArray(q)&&q.length===4&&q.every(n=>Number.isFinite(n));
const imRechteck=([x1,y1,x2,y2],x,y)=>x>=x1&&x<=x2&&y>=y1&&y<=y2;
function pruefeFlaeche(o,fe){
  const F=o.flaeche;
  if(!(Array.isArray(F)&&F.length>=1&&F.length<=FLAECHE_MAX))return fe('flaeche muss eine Liste von ein bis vier Rechtecken sein');
  let gut=true;
  Array.from(F).forEach((q,i)=>{
    const m=t=>{gut=false;fe('Rechteck '+(i+1)+' der flaeche '+t)};
    if(!rechteckOk(q))return m('muss [x1,y1,x2,y2] aus Zahlen sein');
    const[x1,y1,x2,y2]=q;
    if(!(x1<x2&&y1<y2))return m('braucht x1<x2 und y1<y2');
    if(x1<0||y1<0||x2>BREITE||y2>HOEHE)m('liegt außerhalb der Szene (x 0 bis '+BREITE+', y 0 bis '+HOEHE+')')});
  if(gut&&zahl(o.x,BREITE)&&zahl(o.y,HOEHE)&&!F.some(q=>imRechteck(q,o.x,o.y)))fe('der Ankerpunkt x,y liegt in keinem Rechteck der flaeche')}
/* Flächen im Raum. Beim Tippen gehen die Ankerpunkte (Tippkreise) aller Orte vor jeder Fläche: Ein Ort ohne Fläche bleibt an seinem Ankerpunkt erreichbar,
   auch wenn er in der Fläche eines anderen liegt. Damit auch kein Ort mit Fläche unerreichbar wird, dürfen sich zwei Flächen nicht überdecken (berühren
   ist erlaubt), und jede Fläche behält einen Punkt, der weiter als TIPPKREIS von jedem anderen Ankerpunkt des Raums entfernt ist (Raster 0,5).
   Nur Orte, deren Fläche pruefeFlaeche besteht. */
function pruefeFlaechen(rid,r){
  const f=[],orte=Array.from(r.orte).filter(o=>obj(o)&&text(o.id)),gueltig=o=>{const n=[];if(o.flaeche!==undefined)pruefeFlaeche(o,t=>n.push(t));return o.flaeche!==undefined&&!n.length};
  const mit=orte.filter(gueltig),ueber=(a,b)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3];
  const nieZugleich=(a,b)=>[[a,b],[b,a]].some(([x,y])=>obj(x.zeige)&&obj(y.zeige)&&Array.isArray(x.zeige.nicht)&&Array.isArray(y.zeige.wenn)&&x.zeige.nicht.some(n=>y.zeige.wenn.includes(n))); // dieselbe Stelle, nie zugleich sichtbar (vorher, nachher)
  mit.forEach((a,i)=>mit.slice(i+1).forEach(b=>{
    if(!nieZugleich(a,b)&&a.flaeche.some(p=>b.flaeche.some(q=>ueber(p,q))))f.push(rid+': die Flächen von '+[a.id,b.id].sort().join(' und ')+' überdecken sich')}));
  for(const o of mit){
    const andere=orte.filter(x=>x!==o&&Number.isFinite(x.x)&&Number.isFinite(x.y)),frei=(x,y)=>andere.every(a=>Math.hypot(a.x-x,a.y-y)>TIPPKREIS);
    const da=o.flaeche.some(([x1,y1,x2,y2])=>{for(let x=x1;x<=x2;x+=0.5)for(let y=y1;y<=y2;y+=0.5)if(frei(x,y))return true;return frei(x2,y2)});
    if(!da)f.push(rid+'.'+o.id+': die flaeche liegt ganz unter den Tippkreisen anderer Orte')}
  return f}

/* Gesprochene Zeilen eines Rätsels benennen (Listen, die keine sind, meldet pruefeRaetsel) */
const zeilenDirigieren=q=>{if(!(obj(q)&&q.dirigieren!==undefined))return[];const L=x=>Array.isArray(x)?x:[],rm=obj(q.rueckmeldung)?q.rueckmeldung:{},T=obj(rm.tempo)?rm.tempo:{},V=obj(rm.laut)?rm.laut:{};
  return[...L(q.durchgaenge).filter(obj).flatMap(d=>[...L(d.auftrag),...L(d.geschafft)]),...L(T.zu_langsam),...L(T.zu_schnell),...L(V.zu_leise),...L(V.zu_laut)]};
const zeilenZuordnen=q=>obj(q)&&q.zuordnen!==undefined?[...(Array.isArray(q.frage)?q.frage:[]),...(Array.isArray(q.falsch)?q.falsch:[])]:[];
const zeilenReihenfolge=q=>obj(q)&&q.reihenfolge!==undefined?[...(Array.isArray(q.frage)?q.frage:[]),...(Array.isArray(q.falsch)?q.falsch:[])]:[];
const zeilenBenennen=q=>{
  if(!obj(q)||q.benennen===undefined)return[];
  const L=x=>Array.isArray(x)?x:[],T=x=>obj(x)?L(x.lines):[];
  return[...L(q.summen),...L(q.vorspielen),...L(q.frage),...T(q.nochmal),...T(q.spaeter),...(obj(q.vergleich)?Object.values(q.vergleich).flatMap(L):[]),...L(q.falsch)]};

/* Ein Ort für sich: Pflichtfelder, Typen, Bereiche, Zeilen. Verweise auf anderes prüft pruefeVerweise. */
/* Bildfolge (Plakat, Version 0.20): Streifen aus gleich großen Einzelbildern unter img/anim/ (.webp), Folge der Bildnummern, Takt je Bild und Pause nach der Folge in
   Millisekunden. px (Pixel des Raumbilds 1280×714: links, oben, Breite, Höhe) braucht nur die Bildfolge an einem Raumzustand. Die Datei prüft der Test, nicht diese Form. */
function pruefeBildfolge(b,m,mitPx){
  if(!obj(b))return m('bildfolge ist kein Objekt');
  const ganz=(x,a,z)=>Number.isInteger(x)&&x>=a&&x<=z;
  if(!(text(b.bild)&&/^img\/anim\/[a-z0-9-]+\.webp$/.test(b.bild)))m('bildfolge: bild muss unter img/anim/ liegen und auf .webp enden');
  if(!ganz(b.bilder,2,64))m('bildfolge: bilder muss eine ganze Zahl von 2 bis 64 sein');
  if(!(Array.isArray(b.folge)&&b.folge.length>=1&&b.folge.every(i=>ganz(i,0,ganz(b.bilder,2,64)?b.bilder-1:-1))))m('bildfolge: folge muss eine Liste von Bildnummern von 0 bis bilder-1 sein');
  if(!ganz(b.takt,40,2000))m('bildfolge: takt muss eine ganze Zahl von 40 bis 2000 sein (Millisekunden je Bild)');
  if(!ganz(b.pause,0,20000))m('bildfolge: pause muss eine ganze Zahl von 0 bis 20000 sein (Millisekunden)');
  if(b.px===undefined){if(mitPx)m('bildfolge am Raumbild braucht px')}
  else if(!(Array.isArray(b.px)&&b.px.length===4&&b.px.every(x=>typeof x==='number'&&Number.isFinite(x))&&b.px[2]>0&&b.px[3]>0))m('bildfolge: px muss [links, oben, Breite, Höhe] sein (Breite und Höhe größer 0)')}

function pruefeOrt(k,o){
  if(!obj(o))return[k+': Ort ist kein Objekt'];
  const f=[],fe=m=>f.push(k+': '+m),zl=sammle(o,['lines','nach','hinweise'],fe);
  if(!text(o.id))fe('id fehlt');
  if(!text(o.cap))fe('cap fehlt');
  for(const[n,max]of[['x',BREITE],['y',HOEHE]])if(!zahl(o[n],max))fe(n+' muss eine Zahl von 0 bis '+max+' sein');
  if(!ARTEN.includes(o.art))fe('unbekannte Art '+o.art);
  for(const n of['gibt','flagge','blatt','mit'])if(o[n]!==undefined&&!text(o[n]))fe(n+' muss ein Text sein');
  if(o.braucht!==undefined&&!(Array.isArray(o.braucht)&&o.braucht.every(text)))fe('braucht muss eine Liste von Flaggen sein');
  if(Array.isArray(o.hinweise)&&o.hinweise.length!==3)fe('Hinweise brauchen genau 3 Stufen');
  if(o.zeige!==undefined){ // Sichtbarkeit; die Flaggen prüft pruefeVerweise
    if(!obj(o.zeige))fe('zeige muss ein Objekt mit wenn und nicht sein');
    else for(const n of['wenn','nicht'])if(o.zeige[n]!==undefined&&!flaggenListe(o.zeige[n]))fe('zeige: '+n+' muss eine Liste von Flaggen sein')}
  if(o.figur!==undefined){
    if(!FIGUR_ARTEN.includes(o.art))fe('figur nur bei '+FIGUR_ARTEN.join(' und '));
    if(!(typeof o.figur==='string'&&FIGUR.test(o.figur)))fe('figur muss ein einfacher Name sein (Bild img/fig/<name>.webp)')}
  if(o.flaeche!==undefined)pruefeFlaeche(o,fe);
  if(o.akt!==undefined&&!(Number.isInteger(o.akt)&&o.akt>=1))fe('akt muss eine ganze Zahl ab 1 sein'); // der Ort gehört zu einem späteren Akt als sein Raum (Aufgabenbuch); gegen AKTE prüft pruefen
  if(o.versteckt!==undefined&&o.versteckt!==true)fe('versteckt muss true sein oder fehlen'); // versteckt (B8): die Ansicht zeigt den Ort nie an, ebenso jeden Nussknacker (art versteck)
  if((o.versteckt===true||o.art==='versteck')&&o.flaeche!==undefined)fe('ein versteckter Ort hat keine Fläche');
  if(o.figurBei!==undefined){ // Lage der Figur je Zustand (B14, WELT.figurLage); die Flaggen prüft pruefeVerweise
    if(o.figur===undefined)fe('figurBei nur mit figur');
    if(!Array.isArray(o.figurBei))fe('figurBei muss eine Liste sein');
    else Array.from(o.figurBei).forEach((e,i)=>{const m=t=>fe('figurBei Nr. '+(i+1)+': '+t);
      if(!obj(e))return m('ist kein Objekt');
      if(e.wenn===undefined&&e.nicht===undefined)m('braucht wenn oder nicht');
      for(const n of['wenn','nicht'])if(e[n]!==undefined&&!flaggenListe(e[n]))m(n+' muss eine Liste von Flaggen sein');
      if(!punkt([e.x,e.y]))m('x und y müssen im Bild liegen');
      if(e.bis!==undefined&&!(typeof e.bis==='number'&&e.bis>0&&e.bis<e.y))m('bis muss eine Zahl über 0 und unter y sein')})}
  if(o.bildfolge!==undefined)pruefeBildfolge(o.bildfolge,fe,false);
  if(o.einrollen!==undefined){ // das Plakat der Nahansicht: Fläche des Papiers (px) und Stelle des Notenstücks dahinter (fetzen) in Bildpixeln
    const e=o.einrollen,p=obj(e)&&e.px,q=obj(e)&&e.fetzen,zz=l=>Array.isArray(l)&&l.every(x=>typeof x==='number'&&Number.isFinite(x));
    if(o.art!=='gegenstand')fe('einrollen nur an einem Gegenstand');
    else if(!(zz(p)&&p.length===4&&p[2]>0&&p[3]>0&&zz(q)&&q.length===2&&q[0]>=p[0]&&q[0]<=p[0]+p[2]&&q[1]>=p[1]&&q[1]<=p[1]+p[3]))fe('einrollen braucht px [links, oben, Breite, Höhe] und fetzen [x, y] innerhalb von px')}
  if(o.figurVorspiel!==undefined){ // B17: die Figur, die der Ort zeigt, solange im Raum jemand auf diesem Instrument vorspielt (Bild img/fig/<name>.webp); den Katalog prüft pruefeVerweise
    if(o.figur===undefined)fe('figurVorspiel nur mit figur');
    if(!(obj(o.figurVorspiel)&&Object.keys(o.figurVorspiel).length&&Object.values(o.figurVorspiel).every(n=>text(n)&&FIGURNAME.test(n))))fe('figurVorspiel muss je Instrument den Namen einer Figur nennen')}
  if(o.folgt!==undefined&&!(text(o.folgt)&&(o.art==='gegenstand'||(o.art==='raetsel'&&obj(o.raetsel)&&['code','choice','hear'].some(a=>o.raetsel[a]!==undefined)))))fe('folgt nennt einen Ort und steht nur an einem Gegenstand oder einem Rätsel mit code, choice oder hear'); // den Ort löst die Ansicht gleich nach dem Fund oder der Lösung aus (WELT.ausloesen, WELT.geloest); dass es ihn gibt, prüft pruefeVerweise
  if(o.hoehe!==undefined){
    if(o.figur===undefined)fe('hoehe nur mit figur');
    if(!(Number.isFinite(o.hoehe)&&o.hoehe>0&&o.hoehe<=HOEHE))fe('hoehe muss eine Zahl über 0 bis '+HOEHE+' sein')}
  if(o.irre!==undefined){ // Pips Irrweg: das Ziel (ort im selben Raum) prüft pruefeVerweise
    const ir=o.irre;
    if(!(obj(ir)&&text(ir.text)&&text(ir.gestaendnis)&&text(ir.ort)))fe('irre braucht text, gestaendnis und ort');
    else zl.push(ir.text,ir.gestaendnis);
    if(!Array.isArray(o.hinweise))fe('irre braucht hinweise')}
  if((o.mit||(o.braucht&&o.braucht.length))&&o.sperrgrund===undefined)fe('braucht einen sperrgrund, weil er mit/braucht hat');
  if(o.sperrgrund!==undefined)zl.push(o.sperrgrund);
  const mitZustand=['ansehen','figur'].includes(o.art)&&WELT.zustand(o);
  if(mitZustand)zl.push(...pruefeZustand(o,fe));
  if(o.art==='gespraech')zl.push(...pruefeGespraech(o,fe));
  if(o.art==='hoeren'){ // die Melodie im Katalog prüft pruefeVerweise
    if(!text(o.melodie))fe('melodie fehlt');
    if(!(Array.isArray(o.lines)&&o.lines.length))fe('lines fehlt (Pflicht bei hoeren)')}
  if(['ansehen','gegenstand'].includes(o.art)&&!mitZustand&&!(Array.isArray(o.lines)&&o.lines.length))fe('lines fehlt (Pflicht bei ansehen und gegenstand)');
  if(o.art==='figur'&&!mitZustand){const re=o.reaktionen;
    if(Array.isArray(re)&&re.length&&re.every(l=>Array.isArray(l)&&l.length))zl.push(...re.flat());else fe('Figur ohne Reaktionen (Liste nichtleerer Listen)')}
  if(o.art==='versteck'){ // ein Versteck ist freiwillig: kein Ort des Hauptwegs, nichts davon hängt an ihm
    for(const n of['braucht','gibt','flagge','blatt','mit','klaert','nach'])if(o[n]!==undefined)fe('ein Versteck darf kein '+n+' tragen');
  }
  if(o.art==='versteck'){ // der Katalog zu lohn.id: pruefeVerweise; höchstens ein Versteck je Raum: pruefen
    const l=o.lohn;
    if(!(obj(l)&&text(l.art)&&text(l.id)))fe('lohn braucht art und id');
    else if(!LOEHNE.includes(l.art))fe('lohn art muss '+LOEHNE.slice(0,-1).join(', ')+' oder '+LOEHNE[LOEHNE.length-1]+' sein');
    if(!(Array.isArray(o.lines)&&o.lines.length))fe('lines fehlt (Pflicht bei versteck)');
    if(o.sonst!==undefined)fe('ein Versteck hat kein sonst mehr: ein gefundener Nussknacker ist fort (B15)')}
  if(o.art==='ausgang'){
    if(o.ziel!=='karte'&&!paar(o.ziel))fe('ziel fehlt oder ist kein Paar [Raum, Eingang] (oder "karte")');
    if(o.darstellung!==undefined&&!DARSTELLUNGEN.includes(o.darstellung))fe('unbekannte darstellung '+o.darstellung)}
  if(o.art==='raetsel'){
    if(!obj(o.raetsel))fe('Rätsel fehlt');
    else{pruefeRaetsel(o.raetsel,fe);zl.push(...[o.raetsel.why,o.raetsel.intro].filter(x=>x!==undefined),...zeilenBenennen(o.raetsel),...zeilenReihenfolge(o.raetsel),...zeilenDirigieren(o.raetsel),...zeilenZuordnen(o.raetsel))}}
  if(o.leitet!==undefined){ // Umleitung in ein Gespräch desselben Raums; Ziel und Flaggen prüft pruefeVerweise
    if(!(obj(o.leitet)&&text(o.leitet.ort)&&text(o.leitet.knoten)))fe('leitet braucht ort und knoten');
    else for(const n of['wenn','nicht'])if(o.leitet[n]!==undefined&&!flaggenListe(o.leitet[n]))fe('leitet: '+n+' muss eine Liste von Flaggen sein')}
  if(o.gefuehrt!==undefined){ // geführtes Gespräch: die Ansicht bietet kein Beenden, also muss jeder Knoten ohne Bedingung zu einem Ende führen (pruefeGespraech)
    if(typeof o.gefuehrt!=='boolean')fe('gefuehrt muss true oder false sein');
    if(o.art!=='gespraech')fe('gefuehrt nur bei gespraech')}
  if(o.rat!==undefined){ // Rat eines Gesprächspartners bei Besuchen ohne Neues (welt.js, ratGeben); Flaggen und Gegenstände prüft pruefeVerweise
    const r=o.rat;
    if(o.art!=='gespraech')fe('rat nur bei gespraech');
    if(!(obj(r)&&Number.isInteger(r.ab)&&r.ab>=2&&Array.isArray(r.reihen)&&r.reihen.length))fe('rat braucht ab (ganze Zahl ab 2) und reihen');
    else{const ids=new Set();
      r.reihen.forEach((x,i)=>{
        if(!(obj(x)&&text(x.id)))return fe('rat: Reihe Nr. '+(i+1)+' braucht id');
        const m=t=>fe('rat: Reihe '+x.id+' '+t);
        if(ids.has(x.id))fe('rat: Reihe '+x.id+' doppelt');ids.add(x.id);
        if(!(Array.isArray(x.hinweise)&&x.hinweise.length>=1&&x.hinweise.length<=3))m('braucht ein bis drei hinweise');else zl.push(...x.hinweise);
        for(const n of['wenn','nicht','hat','ohne'])if(x[n]!==undefined&&!flaggenListe(x[n]))m(n+' muss eine Liste sein')})}}
  if(o.nachFund!==undefined){ // Zeilen am Fund, wenn Gegenstände (hat) in der Tasche liegen und die Flaggen (wenn, nicht) passen; setzt Flaggen (zum Beispiel: nur einmal)
    if(!['gegenstand','raetsel'].includes(o.art))fe('nachFund nur bei gegenstand oder raetsel');
    const ok=e=>obj(e)&&Array.isArray(e.lines)&&e.lines.length&&['hat','ohne','wenn','nicht','setzt'].every(n=>e[n]===undefined||flaggenListe(e[n]))&&['hat','wenn','nicht'].some(n=>Array.isArray(e[n])&&e[n].length);
    if(!(Array.isArray(o.nachFund)&&o.nachFund.length&&o.nachFund.every(ok)))fe('nachFund braucht lines und eine Bedingung (hat, wenn oder nicht)');
    else for(const e of o.nachFund)zl.push(...e.lines)}
  if(o.nimmt!==undefined){ // der Ort behält seinen Gegenstand (mit) beim ersten Benutzen
    if(typeof o.nimmt!=='boolean')fe('nimmt muss true oder false sein');
    else if(o.nimmt&&!text(o.mit))fe('nimmt braucht mit (der Gegenstand, der abgegeben wird)')}
  if(o.fuehrt!==undefined){ // wohin ein Ausgang oder eine (verschlossene) Tür führt; jeder Sperrgrund und jede Antwort einer verschlossenen Tür nennt es
    if(!text(o.fuehrt))fe('fuehrt muss ein Text sein (wohin es geht)');
    else{
      if(!['ausgang','ansehen'].includes(o.art))fe('fuehrt nur bei ausgang oder ansehen');
      if(typeof o.sperrgrund==='string'&&!o.sperrgrund.includes(o.fuehrt))fe('sperrgrund nennt nicht, wohin es geht ('+o.fuehrt+')');
      if(o.art==='ansehen'){
        for(const r of Array.isArray(o.reaktionen)?o.reaktionen:[])if(obj(r)&&Array.isArray(r.lines)&&!r.lines.join(' ').includes(o.fuehrt))fe('Reaktion '+r.id+' nennt nicht, wohin die Tür führt ('+o.fuehrt+')');
        (Array.isArray(o.sonst)?o.sonst:[]).forEach((l,i)=>{if(Array.isArray(l)&&!l.join(' ').includes(o.fuehrt))fe('sonst Nr. '+(i+1)+' nennt nicht, wohin die Tür führt ('+o.fuehrt+')')})}}}
  if(o.fassung!==undefined){ // Klangfassung des Hören-Orts (Schlüssel von klang der Melodie, Standard orchester); den Katalog prüft pruefeVerweise
    if(!text(o.fassung))fe('fassung muss ein Text sein');
    if(o.art!=='hoeren')fe('fassung nur bei hoeren')}
  if(o.spielbar!==undefined){ // selbst spielen an diesem Ort (WELT.spielen); das Instrument im Katalog prüft pruefeVerweise
    if(!text(o.spielbar))fe('spielbar muss ein Text sein');
    if(o.art!=='ansehen')fe('spielbar nur bei ansehen');
    if(!obj(o.spielsaetze))fe('spielbar braucht spielsaetze (je Melodie ein Satz nach dem Spielen)')}
  if(o.spielsaetze!==undefined){
    if(o.spielbar===undefined)fe('spielsaetze nur mit spielbar');
    if(obj(o.spielsaetze))for(const[m,l]of Object.entries(o.spielsaetze)){if(Array.isArray(l)&&l.length)zl.push(...l);else fe('spielsaetze: '+m+' braucht eine Liste von Zeilen')}}
  if(o.akt_ende!==undefined){ // eine Tür, die einen Akt beendet: beim ersten Durchgehen meldet sie akt_ende und spricht uebergang
    if(o.art!=='ausgang')fe('akt_ende nur an einem Ausgang');
    if(!(Number.isInteger(o.akt_ende)&&o.akt_ende>=1))fe('akt_ende muss eine ganze Zahl ab 1 sein')}
  if(o.uebergang!==undefined){
    if(o.akt_ende===undefined)fe('uebergang nur mit akt_ende');
    if(Array.isArray(o.uebergang)&&o.uebergang.length)zl.push(...o.uebergang);else fe('uebergang muss eine Liste von Zeilen sein')}
  if(o.probe!==undefined){ // Hören-Ort als Probe: spielt nur, wenn wenn und nicht gelten, sonst die Pausen-Zeilen; die Flaggen prüft pruefeVerweise
    if(o.art!=='hoeren')fe('probe nur bei hoeren');
    if(!obj(o.probe))fe('probe muss ein Objekt mit wenn, nicht und pause sein');
    else{
      for(const n of['wenn','nicht'])if(o.probe[n]!==undefined&&!flaggenListe(o.probe[n]))fe('probe: '+n+' muss eine Liste von Flaggen sein');
      if(![o.probe.wenn,o.probe.nicht].some(x=>Array.isArray(x)&&x.length))fe('probe braucht eine Bedingung (wenn oder nicht)');
      if(Array.isArray(o.probe.pause)&&o.probe.pause.length)zl.push(...o.probe.pause);else fe('probe braucht pause (Liste von Zeilen)')}}
  if(o.nennt!==undefined){
    if(typeof o.nennt!=='boolean')fe('nennt muss true oder false sein');
    if(o.art!=='hoeren')fe('nennt nur bei hoeren')}
  zeilen(zl,fe);
  return f}

/* Verweise zwischen den Daten: Ziele, Flaggen, Gegenstände. Räume ohne orte-Liste und Orte, die kein Objekt sind, fehlen hier (siehe pruefeRaum, pruefeOrt). */
function pruefeVerweise(R,K,extra={}){
  const f=[],orte=alle(R),ks=K.filter(obj),liste=x=>Array.isArray(x)?x:[],reaktionen=o=>liste(o.reaktionen).filter(obj);
  const knoten=o=>obj(o.knoten)?Object.entries(o.knoten).filter(([,n])=>obj(n)):[],antworten=o=>knoten(o).flatMap(([,n])=>liste(n.optionen).filter(obj));
  const lohn=o=>obj(o.art==='versteck'?o.lohn:null)?o.lohn:{}; // Belohnung eines Verstecks (leer bei anderen Orten)
  const raetselWissen=o=>obj(o.raetsel)&&text(o.raetsel.wissen)?o.raetsel.wissen:null; // Wissen, das ein Rätsel beim Lösen lehrt (benennen)
  const nennt=new Set(orte.filter(([,o])=>o.art==='hoeren'&&o.nennt===true&&text(o.melodie)).map(([,o])=>'kennt:'+o.melodie)); // kennt:<melodie> von einem Hören-Ort, der den Namen nennt
  const wissen=new Set(orte.flatMap(([,o])=>[...reaktionen(o).map(r=>r.wissen),...knoten(o).map(([,n])=>n.wissen),['wissen','tipp'].includes(lohn(o).art)?lohn(o).id:null,raetselWissen(o)].filter(text))),klaert=new Set(orte.flatMap(([,o])=>liste(o.klaert).filter(text)));
  /* gelernt:<wissen> setzt gelesen() nach einer Reaktion oder einem Knoten mit wissen, geklaert:<wissen> ein Rätsel mit klaert, gehoert:<melodie> ein Hören-Ort,
     setzt eine Antwort im Gespräch, die flagge einer Kombination setzt kombinieren */
  const gesetzt=new Set([...orte.flatMap(([,o])=>antworten(o).flatMap(a=>liste(a.setzt).filter(text))),...orte.flatMap(([,o])=>liste(o.nachFund).filter(obj).flatMap(e=>liste(e.setzt).filter(text)))]); // was eine Antwort im Gespräch setzt (kennt:<melodie> kommt nur von dort)
  const gibt=new Set([...orte.map(([,o])=>o.gibt),...orte.flatMap(([,o])=>antworten(o).map(a=>a.gibt)),...ks.map(c=>c.ergibt)].filter(Boolean)),
    flaggen=new Set([...orte.map(([,o])=>o.flagge).filter(Boolean),...ks.map(c=>c.flagge).filter(text),...gesetzt,...nennt,...[...wissen].map(w=>'gelernt:'+w),...[...klaert].map(w=>'geklaert:'+w),
      ...orte.filter(([,o])=>o.art==='hoeren'&&text(o.melodie)).map(([,o])=>'gehoert:'+o.melodie),
      ...orte.filter(([,o])=>o.art==='versteck').map(([rid])=>'nuss:'+rid),
      ...orte.filter(([,o])=>o.nimmt===true&&text(o.mit)).map(([,,k])=>'abgelegt:'+k), // ein Ort mit nimmt behält seinen Gegenstand (welt.js setzt abgelegt:<raum.ort>)
      ...orte.filter(([,o])=>lohn(o).art==='instrument'&&text(lohn(o).id)).map(([,o])=>'instrument:'+lohn(o).id)]);
  /* Flaggen, die nur ein Versteck setzt: nuss:<raum>, instrument:<id> und das Wissen eines Verstecks, soweit es sonst nirgends gelehrt wird.
     Keine Bedingung des Hauptwegs darf sie lesen (Verstecke sind freiwillig); nur die Katalogfragen dürfen sie zur Anzeige lesen. */
  const gelehrt=new Set(orte.flatMap(([,o])=>[...reaktionen(o).map(r=>r.wissen),...knoten(o).map(([,n])=>n.wissen),raetselWissen(o)].filter(text)));
  const nurVersteck=new Set([...orte.filter(([,o])=>o.art==='versteck').map(([rid])=>'nuss:'+rid),
    ...orte.filter(([,o])=>lohn(o).art==='instrument'&&text(lohn(o).id)).map(([,o])=>'instrument:'+lohn(o).id),
    ...orte.filter(([,o])=>['wissen','tipp'].includes(lohn(o).art)&&text(lohn(o).id)&&!gelehrt.has(lohn(o).id)).map(([,o])=>'gelernt:'+lohn(o).id)]);
  /* Instrumente sind freiwillig: instrument:<id> darf nur im nicht eines start-Eintrags stehen (ein Geschenk kommt nur einmal), in keiner anderen Bedingung,
     die einen Zug lenkt. Dort zählt es nicht zum Zustand (wirksameFlaggen), denn der Knoten bietet immer den Weg zum übrigen Gespräch. */
  const instrumentLesen=o=>[...liste(o.braucht),...(obj(o.zeige)?[...liste(o.zeige.wenn),...liste(o.zeige.nicht)]:[]),...reaktionen(o).flatMap(r=>[...liste(r.wenn),...liste(r.nicht)]),
    ...antworten(o).flatMap(a=>[...liste(a.braucht),...liste(a.nicht)]),...liste(o.start).filter(obj).flatMap(e=>liste(e.wenn)),...(obj(o.leitet)?[...liste(o.leitet.wenn),...liste(o.leitet.nicht)]:[]),
    ...(obj(o.probe)?[...liste(o.probe.wenn),...liste(o.probe.nicht)]:[])].filter(n=>text(n)&&n.startsWith('instrument:'));
  /* Ausnahme (B1): Ein Spielort (spielbar, der Kontrabass im Graben) erscheint mit seinem eigenen Instrument, und nur so: zeige.wenn mit instrument:<spielbar>.
     Das ist monoton (mit dem Instrument kommt nur ein Ort dazu, der nichts ändert); der Suchlauf führt diese Flagge neben dem Zustandsschlüssel mit (nebenFlaggen). */
  const ohneEigenes=o=>text(o.spielbar)&&obj(o.zeige)?{...o,zeige:{...o.zeige,wenn:liste(o.zeige.wenn).filter(n=>n!=='instrument:'+o.spielbar)}}:o;
  for(const[,o,k]of orte)for(const n of new Set(instrumentLesen(ohneEigenes(o))))f.push(k+': Hauptweg darf nicht vom Instrument abhängen: '+n);
  for(const[rid,r]of Object.entries(R))if(obj(r))for(const e of liste(r.eintritt).filter(obj))for(const n of[...liste(e.wenn),...liste(e.nicht)])if(text(n)&&n.startsWith('instrument:'))f.push(rid+': eintritt: Hauptweg darf nicht vom Instrument abhängen: '+n);
  for(const[rid,o,k]of orte){
    if(o.art==='ausgang'&&paar(o.ziel)){const[zr,ze]=o.ziel;
      if(!hat(R,zr))f.push(k+': Zielraum fehlt: '+zr);else if(!hat((R[zr]||{}).eingaenge,ze))f.push(k+': Eingang fehlt: '+zr+'.'+ze)}
    if(o.art==='ausgang'&&o.ziel==='karte'&&!extra.karte)f.push(k+': ziel karte, aber keine Karte übergeben');
    for(const n of[...liste(o.braucht),...(obj(o.zeige)?[...liste(o.zeige.wenn),...liste(o.zeige.nicht)]:[]),...reaktionen(o).flatMap(r=>[...liste(r.wenn),...liste(r.nicht)]),...antworten(o).flatMap(a=>[...liste(a.braucht),...liste(a.nicht)]),...liste(o.start).filter(obj).flatMap(e=>[...liste(e.wenn),...liste(e.nicht)]),...(obj(o.leitet)?[...liste(o.leitet.wenn),...liste(o.leitet.nicht)]:[]),...(obj(o.rat)?liste(o.rat.reihen).filter(obj).flatMap(x=>[...liste(x.wenn),...liste(x.nicht)]):[]),...liste(o.nachFund).filter(obj).flatMap(e=>[...liste(e.wenn),...liste(e.nicht)]),...(obj(o.probe)?[...liste(o.probe.wenn),...liste(o.probe.nicht)]:[]),...liste(o.figurBei).filter(obj).flatMap(e=>[...liste(e.wenn),...liste(e.nicht)])])if(!flaggen.has(n))f.push(k+': unbekannte Flagge '+n);else if(nurVersteck.has(n))f.push(k+': '+'Hauptweg darf nicht vom Versteck abhängen: '+n);
    if(o.klaert!==undefined){
      if(!(Array.isArray(o.klaert)&&o.klaert.every(text)))f.push(k+': klaert muss eine Liste von Texten sein');
      else for(const w of o.klaert)if(!wissen.has(w))f.push(k+': klaert nennt unbekanntes Wissen '+w)}
    /* Eine Reaktion verweist aufs Notizbuch, solange ein Rätsel offen ist (braucht also eines mit klaert). Ein Gesprächsknoten zeigt seinen verweis
       statt der vollen Wiederholung, sobald das Wissen gelesen ist, und braucht kein Rätsel. */
    for(const r of reaktionen(o))if(r.verweis!==undefined&&text(r.wissen)&&!klaert.has(r.wissen))f.push(k+': Reaktion '+r.id+': verweis, aber kein Rätsel mit klaert '+r.wissen);
    if(obj(o.irre)&&text(o.irre.ort)){
      const ziel=liste(R[rid].orte).find(x=>obj(x)&&x.id===o.irre.ort); // der Irrweg bleibt im Raum und führt zu einer Reaktion
      if(o.irre.ort===o.id)f.push(k+': irre darf nicht auf den eigenen Ort zeigen');
      else if(!ziel)f.push(k+': irre nennt unbekannten Ort '+o.irre.ort);
      else if(!liste(ziel.reaktionen).some(obj))f.push(k+': irre führt zu einem Ort ohne Reaktion '+o.irre.ort)}
    if(o.mit&&!gibt.has(o.mit))f.push(k+': unbekannter Gegenstand '+o.mit);
    if(obj(o.rat))for(const x of liste(o.rat.reihen).filter(obj))for(const g of[...liste(x.hat),...liste(x.ohne)])if(text(g)&&!gibt.has(g))f.push(k+': rat: unbekannter Gegenstand '+g);
    for(const e of liste(o.nachFund).filter(obj))for(const g of[...liste(e.hat),...liste(e.ohne)])if(text(g)&&!gibt.has(g))f.push(k+': nachFund: unbekannter Gegenstand '+g);
    if(obj(o.leitet)&&text(o.leitet.ort)&&text(o.leitet.knoten)){
      const g=liste(R[rid].orte).find(x=>obj(x)&&x.id===o.leitet.ort);
      if(!g)f.push(k+': leitet nennt unbekannten Ort '+o.leitet.ort);
      else if(g.art!=='gespraech'||g===o)f.push(k+': leitet führt zu '+o.leitet.ort+', das ist kein Gespräch');
      else if(!(obj(g.knoten)&&hat(g.knoten,o.leitet.knoten)))f.push(k+': leitet nennt unbekannten Knoten '+o.leitet.ort+'.'+o.leitet.knoten)}}
  for(const[rid,r]of Object.entries(R))if(obj(r)&&Array.isArray(r.bilder))Array.from(r.bilder).forEach((b,i)=>{
    if(obj(b))for(const n of[...liste(b.wenn),...liste(b.nicht)].filter(text))if(!flaggen.has(n))f.push(rid+': bilder Nr. '+(i+1)+': unbekannte Flagge '+n)});
  for(const[rid,r]of Object.entries(R))if(obj(r)&&Array.isArray(r.eintritt))Array.from(r.eintritt).forEach((e,i)=>{
    if(obj(e))for(const n of[...liste(e.wenn),...liste(e.nicht)].filter(text))
      if(!flaggen.has(n))f.push(rid+': eintritt Nr. '+(i+1)+': unbekannte Flagge '+n);else if(nurVersteck.has(n))f.push(rid+': eintritt Nr. '+(i+1)+': Hauptweg darf nicht vom Versteck abhängen: '+n)});
  if(obj(extra.karte)&&obj(extra.karte.stationen))for(const[id,s]of Object.entries(extra.karte.stationen))if(obj(s))for(const n of[...(flaggenListe(s.braucht)?s.braucht:[]),...(obj(s.zeige)?[...liste(s.zeige.wenn),...liste(s.zeige.nicht)]:[])].filter(text))
    if(!flaggen.has(n))f.push('Karte: Station '+id+': unbekannte Flagge '+n);
  const KAT=extra.katalog; // Hören-Orte und Fragen des Notizbuchs; den Katalog selbst prüft pruefeKatalog
  for(const[,o,k]of orte)if(o.art==='hoeren'){
    if(!KAT)f.push(k+': art hoeren, aber kein Katalog übergeben');
    else if(obj(KAT.melodien)&&text(o.melodie)&&!hat(KAT.melodien,o.melodie))f.push(k+': unbekannte Melodie '+o.melodie);
    else if(text(o.fassung)&&obj(KAT.melodien)){const m=KAT.melodien[o.melodie];
      if(text(o.figur)&&!SOLO_FASSUNGEN.includes(o.fassung))f.push(k+': an einem Hören-Ort mit Figur spielt nur ihr Instrument: fassung '+o.fassung+' ist keine Solofassung ('+SOLO_FASSUNGEN.join(', ')+')');
      if(obj(m)&&m.vorlaeufig===true){if(!FASSUNGEN.includes(o.fassung))f.push(k+': fassung '+o.fassung+' ist keine Fassung')} // vorläufig: der Klang kommt mit der Melodie aus der Klangwerkstatt
      else if(!(obj(m)&&obj(m.klang)&&hat(m.klang,o.fassung)))f.push(k+': fassung '+o.fassung+' gibt es für '+o.melodie+' nicht (klang)')}
    if(KAT&&obj(KAT.melodien)&&text(o.melodie)&&hat(KAT.melodien,o.melodie)&&o.probe===undefined){ // außerhalb einer Probe: kein Orchester, und es klingt wie im Notizbuch
      const m=obj(KAT.melodien[o.melodie])?KAT.melodien[o.melodie]:{},fa=text(o.fassung)?o.fassung:'orchester';
      if(o.fassung==='orchester'||(o.fassung===undefined&&obj(m.klang)&&hat(m.klang,'orchester')))f.push(k+': Orchester nur bei einer Probe (probe)');
      if(text(m.gehoertAls)&&fa!==m.gehoertAls)f.push(k+': spielt '+fa+', im Notizbuch steht '+o.melodie+' aber als '+m.gehoertAls+' (gehoertAls)')}}
  const instr=KAT&&obj(KAT.instrumente)?KAT.instrumente:{};
  /* Melodieinstrumente bekommt das Kind von Menschen (Entwurf, Drehbuch-Gerüst, Auftraggeber 16.12.2026): ein Gespräch setzt instrument:<id>, kein Versteck;
     ein Instrument mit ort (das Klavier) wird nie verschenkt. Ein Knoten mit takt nennt eine Melodie und eine ihrer Fassungen. */
  if(KAT)for(const[,o,k]of orte){
    if(o.art==='versteck'&&obj(o.lohn)&&o.lohn.art==='instrument'&&hat(instr,o.lohn.id)&&obj(instr[o.lohn.id])&&instr[o.lohn.id].art==='melodie'&&!instr[o.lohn.id].ort)
      f.push(k+': das Melodieinstrument '+o.lohn.id+' schenkt ein Mensch (Gespräch), kein Versteck');
    for(const a of antworten(o))for(const n of liste(a.setzt).filter(x=>text(x)&&x.startsWith('instrument:'))){const id=n.slice(11);
      if(!hat(instr,id))f.push(k+': Antwort setzt '+n+', das Instrument gibt es nicht im Katalog');
      else if(obj(instr[id])&&instr[id].ort)f.push(k+': '+id+' steht an seinem Ort und wird nicht verschenkt')}
    if(obj(o.raetsel)&&Array.isArray(o.raetsel.paare))for(const p of o.raetsel.paare.filter(obj))if(obj(p.vorspiel)&&text(p.vorspiel.instrument)&&text(p.vorspiel.melodie)){
      if(!(hat(instr,p.vorspiel.instrument)&&obj(instr[p.vorspiel.instrument])&&instr[p.vorspiel.instrument].art==='melodie'))f.push(k+': zuordnen: Paar '+p.id+': vorspiel '+p.vorspiel.instrument+' ist kein Melodieinstrument im Katalog');
      if(!(obj(KAT.melodien)&&hat(KAT.melodien,p.vorspiel.melodie)))f.push(k+': zuordnen: Paar '+p.id+': vorspiel nennt unbekannte Melodie '+p.vorspiel.melodie)}
    if(obj(o.raetsel)&&o.raetsel.klaenge!==undefined){ // eine Auswahlfrage mit Klängen, die die Ansicht nacheinander spielt (Probe)
      if(!(Array.isArray(o.raetsel.klaenge)&&o.raetsel.klaenge.length))f.push(k+': klaenge muss eine Liste von {melodie,fassung} sein');
      else for(const x of o.raetsel.klaenge){const m=obj(x)&&obj(KAT.melodien)&&hat(KAT.melodien,x.melodie)?KAT.melodien[x.melodie]:null;
        if(!m)f.push(k+': klaenge nennt unbekannte Melodie '+(obj(x)?x.melodie:x));else if(!(m.vorlaeufig===true&&FASSUNGEN.includes(x.fassung))&&!(obj(m.klang)&&hat(m.klang,x.fassung)))f.push(k+': klaenge: fassung '+x.fassung+' gibt es für '+x.melodie+' nicht (klang)')}}
    if(obj(o.raetsel)&&text(o.raetsel.dirigieren)){const q=o.raetsel,m=obj(KAT.melodien)&&hat(KAT.melodien,q.dirigieren)?KAT.melodien[q.dirigieren]:null;
      if(!m)f.push(k+': dirigieren nennt unbekannte Melodie '+q.dirigieren);
      else if(text(q.fassung)&&!(obj(m.klang)&&hat(m.klang,q.fassung)))f.push(k+': dirigieren: fassung '+q.fassung+' gibt es für '+q.dirigieren+' nicht (klang)')}
    for(const[kid,n]of knoten(o))if(obj(n.vorspiel)&&text(n.vorspiel.instrument)&&text(n.vorspiel.melodie)){
      if(!(hat(instr,n.vorspiel.instrument)&&obj(instr[n.vorspiel.instrument])&&instr[n.vorspiel.instrument].art==='melodie'))f.push(k+': Knoten '+kid+': vorspiel '+n.vorspiel.instrument+' ist kein Melodieinstrument im Katalog');
      if(!(obj(KAT.melodien)&&hat(KAT.melodien,n.vorspiel.melodie)))f.push(k+': Knoten '+kid+': vorspiel nennt unbekannte Melodie '+n.vorspiel.melodie)}
    for(const[kid,n]of knoten(o))if(obj(n.takt)&&text(n.takt.melodie)&&text(n.takt.fassung)){const m=obj(KAT.melodien)&&hat(KAT.melodien,n.takt.melodie)?KAT.melodien[n.takt.melodie]:null;
      if(!m)f.push(k+': Knoten '+kid+': takt nennt unbekannte Melodie '+n.takt.melodie);
      else if(!(m.vorlaeufig===true&&FASSUNGEN.includes(n.takt.fassung))&&!(obj(m.klang)&&hat(m.klang,n.takt.fassung)))f.push(k+': Knoten '+kid+': takt: fassung '+n.takt.fassung+' gibt es für '+n.takt.melodie+' nicht (klang)')}}
  /* B1 (K33): Jedes Instrument, das das Kind bekommt (Versteck oder Antwort mit setzt instrument:<id>), ist entweder klein und liegt dann als Gegenstand gleichen
     Namens in der Tasche (GEGENSTAENDE.<id>.instrument, die Antwort gibt ihn; das Versteck legt ihn selbst hinein), oder groß (gross:true) und steht dann an einem
     Spielort (spielbar <id>, zeige wenn instrument:<id>). Die Gegenstände zählen nur, wenn extra.gegenstaende übergeben ist. */
  if(KAT){
    const G=obj(extra.gegenstaende)?extra.gegenstaende:null,frei=id=>hat(instr,id)&&obj(instr[id])&&!instr[id].ort?instr[id]:null,bekommt=new Set();
    for(const[,o,k]of orte){
      if(o.art==='versteck'&&lohn(o).art==='instrument'&&text(lohn(o).id))bekommt.add(lohn(o).id);
      for(const a of antworten(o))for(const n of liste(a.setzt).filter(x=>text(x)&&x.startsWith('instrument:'))){const id=n.slice(11),i=frei(id);bekommt.add(id);
        if(i&&i.gross===true&&a.gibt===id)f.push(k+': das große Instrument '+id+' passt nicht in die Tasche (kein gibt)');
        if(i&&i.gross!==true&&G&&a.gibt!==id)f.push(k+': Antwort schenkt '+id+' ohne gibt '+id+' (kleine Instrumente kommen in die Tasche)')}}
    for(const id of bekommt){const i=frei(id);if(!i)continue;
      if(i.gross===true){if(!orte.some(([,o])=>o.spielbar===id&&obj(o.zeige)&&liste(o.zeige.wenn).includes('instrument:'+id)))f.push('Katalog: Instrument '+id+': ein großes Instrument braucht einen Spielort (spielbar '+id+', zeige wenn instrument:'+id+')')}
      else if(G&&!(hat(G,id)&&obj(G[id])&&G[id].instrument===id))f.push('Katalog: Instrument '+id+': ein kleines Instrument braucht den Gegenstand '+id+' mit instrument '+id+' (Tasche)')}
    if(G)for(const[id,g]of Object.entries(G))if(obj(g)&&g.instrument!==undefined&&!(g.instrument===id&&frei(id)&&frei(id).gross!==true))f.push('Gegenstand '+id+': instrument muss das kleine Instrument '+id+' des Katalogs sein')}
  for(const[rid,o,k]of orte)if(text(o.folgt)&&(o.folgt===o.id||!orte.some(([r2,v])=>r2===rid&&v.id===o.folgt)))f.push(k+': folgt nennt keinen anderen Ort des Raums: '+o.folgt);
  if(KAT)for(const[rid,o,k]of orte)if(obj(o.figurVorspiel))for(const id of Object.keys(o.figurVorspiel)){ // B17: das Instrument gibt es, und im selben Raum spielt jemand darauf vor (Knoten oder Paar)
    if(!(hat(instr,id)&&obj(instr[id])&&instr[id].art==='melodie'))f.push(k+': figurVorspiel: '+id+' ist kein Melodieinstrument im Katalog');
    else if(!orte.some(([r2,v])=>r2===rid&&[...knoten(v).map(([,n])=>n.vorspiel),...(obj(v.raetsel)?liste(v.raetsel.paare).filter(obj).map(p=>p.vorspiel):[])].some(x=>obj(x)&&x.instrument===id)))f.push(k+': figurVorspiel: im Raum '+rid+' spielt niemand '+id+' vor')}
  for(const[rid,o,k]of orte)if(text(o.spielbar)&&KAT){ // spielbar nennt ein Melodieinstrument des Katalogs; je Melodie des Katalogs ein Satz
    const i=hat(instr,o.spielbar)&&obj(instr[o.spielbar])?instr[o.spielbar]:null;
    if(!i||i.art!=='melodie')f.push(k+': spielbar '+o.spielbar+' ist kein Melodieinstrument im Katalog');
    if(obj(o.spielsaetze)&&obj(KAT.melodien)){
      for(const[m,x]of Object.entries(KAT.melodien))if(!(obj(x)&&(x.vorlaeufig===true||x.ohneBlatt===true))&&!hat(o.spielsaetze,m))f.push(k+': spielsaetze: Satz fehlt für '+m); // eine vorläufige Melodie hat noch keine Noten, eine ohne Blatt lernt das Kind nie kennen
      for(const m of Object.keys(o.spielsaetze))if(!hat(KAT.melodien,m))f.push(k+': spielsaetze: unbekannte Melodie '+m)}}
  for(const[id,i]of Object.entries(instr))if(obj(i)&&text(i.ort)){ // ein Instrument mit ort steht dort und wird nicht gefunden
    const[r,oid]=i.ort.split('.'),o=hat(R,r)&&obj(R[r])&&Array.isArray(R[r].orte)?R[r].orte.find(x=>obj(x)&&x.id===oid):null;
    if(!o||o.spielbar!==id)f.push('Katalog: Instrument '+id+': am Ort '+i.ort+' ist es nicht spielbar');
    for(const[,v,k]of orte)if(v.art==='versteck'&&obj(v.lohn)&&v.lohn.art==='instrument'&&v.lohn.id===id)f.push(k+': '+id+' steht an seinem Ort und wird nicht gefunden')}
  if(KAT&&obj(KAT.melodien))for(const[id,m]of Object.entries(KAT.melodien))if(obj(m)&&text(m.gehoertAls)&&!orte.some(([,o])=>o.art==='hoeren'&&o.melodie===id&&o.probe===undefined&&(text(o.fassung)?o.fassung:'orchester')===m.gehoertAls))
    f.push('Katalog: Melodie '+id+': kein Hören-Ort außerhalb einer Probe spielt '+m.gehoertAls+' (gehoertAls)');
  for(const[,o,k]of orte)if(o.art==='versteck'&&obj(o.lohn)&&LOEHNE.includes(o.lohn.art)&&text(o.lohn.id)){ // Belohnung im Katalog
    const l=o.lohn;
    if(!KAT)f.push(k+': art versteck, aber kein Katalog übergeben');
    else if(l.art==='instrument'){if(!(obj(KAT.instrumente)&&hat(KAT.instrumente,l.id)))f.push(k+': unbekanntes Instrument '+l.id)}
    else if(!(obj(KAT.wissen)&&hat(KAT.wissen,l.id)))f.push(k+': unbekanntes Wissen '+l.id);
    else if(!(obj(KAT.wissen[l.id])&&KAT.wissen[l.id][l.art==='tipp'?'tipp':'zusatz']===true))f.push(k+': '+(l.art==='tipp'?'Tipp '+l.id+' braucht tipp:true':'Wissen '+l.id+' braucht zusatz:true'))}
  for(const[,o,k]of orte)if(obj(o.raetsel)&&text(o.raetsel.passt)&&Array.isArray(o.raetsel.optionen)){ // Rätsel passt: jede Option gehört (gehoert:<id> im braucht des Orts, so zählt es der Suchlauf), ist im Katalog und kann benannt werden
    const q=o.raetsel,fehler=t=>f.push(k+': Rätsel passt: '+t);
    if(!KAT){fehler('kein Katalog übergeben');continue}
    if(!obj(KAT.melodien))continue;
    const m=KAT.melodien;
    for(const id of q.optionen){
      if(!hat(m,id))fehler('unbekannte Melodie '+id);
      if(!liste(o.braucht).includes('gehoert:'+id))fehler('braucht gehoert:'+id);
      if(!gesetzt.has('kennt:'+id)&&!nennt.has('kennt:'+id))fehler('kein Gespräch benennt '+id)}
    if(obj(m[q.passt])&&!q.optionen.some(id=>id!==q.passt&&liste(m[q.passt].aehnlich).includes(id)))fehler('kein ähnliches Stück unter den Optionen')}
  for(const[,o,k]of orte)if(obj(o.raetsel)&&text(o.raetsel.benennen)){ // Rätsel benennen: Melodie im Katalog, ein Ort nennt ihren Namen, Vergleiche nur mit anderen Melodien
    const q=o.raetsel,fehler=t=>f.push(k+': Rätsel benennen: '+t);
    if(!KAT){fehler('kein Katalog übergeben');continue}
    const M=obj(KAT.melodien)?KAT.melodien:{};
    if(!hat(M,q.benennen))fehler('unbekannte Melodie '+q.benennen);
    else if(!nennt.has('kennt:'+q.benennen))fehler('kein Ort nennt '+q.benennen);
    if(obj(q.vergleich))for(const m of Object.keys(q.vergleich)){if(m===q.benennen)fehler('vergleich nennt die Lösung '+m);else if(!hat(M,m))fehler('vergleich nennt unbekannte Melodie '+m)}
    if(text(q.wissen)&&!(obj(KAT.wissen)&&hat(KAT.wissen,q.wissen)))f.push(k+': unbekanntes Wissen '+q.wissen)}
  if(KAT)for(const[,o,k]of orte)for(const r of reaktionen(o))if(text(r.spielt)&&!(obj(KAT.melodien)&&hat(KAT.melodien,r.spielt)))f.push(k+': Reaktion '+r.id+': spielt nennt unbekannte Melodie '+r.spielt);
  if(KAT)liste(KAT.fragen).forEach((q,i)=>{
    if(obj(q))for(const n of[...liste(q.wenn),...liste(q.nicht)].filter(text))if(!flaggen.has(n))f.push('Katalog: Frage '+(text(q.id)?q.id:'Nr. '+(i+1))+': unbekannte Flagge '+n)});
  if(KAT&&obj(KAT.aufgaben))liste(KAT.aufgaben.haupt).forEach((e,i)=>{ // Aufgabenbuch (B16): Flaggen und Blätter
    if(!obj(e))return;const wer='Aufgabe '+(text(e.id)?e.id:text(e.blatt)?e.blatt:'Nr. '+(i+1));
    for(const n of[...liste(e.bekannt),...liste(e.erledigt)].filter(text))if(!flaggen.has(n))f.push(wer+': unbekannte Flagge '+n);
    if(text(e.blatt)){const p=orte.map(([,o])=>o).find(o=>o.blatt===e.blatt);
      if(!p)f.push(wer+': kein Notenpult für '+e.blatt);
      else if(!(obj(p.raetsel)&&ks.some(c=>c.melodie===p.raetsel.benennen&&Array.isArray(c.stuecke))&&liste(p.braucht).length&&text(p.flagge)))f.push(wer+': das Notenpult braucht benennen, braucht und flagge, die Melodie Stücke in KOMBI')}});
  for(const c of ks)if(!Array.isArray(c.stuecke)){if(!gibt.has(c.a)||!gibt.has(c.b))f.push('Kombination '+c.a+'+'+c.b+': unbekannter Gegenstand')}
    else{ // Stücke eines Blatts: jedes Stück hat eine Quelle, die Melodie steht im Katalog, die Stücke reichen bis zum letzten Takt der Melodie
      const fe=m=>f.push('Kombination '+kombiName(c)+': '+m),S=c.stuecke.filter(obj);
      for(const s of S)if(text(s.gegenstand)&&!gibt.has(s.gegenstand))fe('unbekannter Gegenstand '+s.gegenstand);
      if(KAT&&obj(KAT.melodien)&&text(c.melodie)){
        if(!hat(KAT.melodien,c.melodie))fe('unbekannte Melodie '+c.melodie);
        else{const m=KAT.melodien[c.melodie],t=typeof m.takt==='string'?m.takt.match(TAKT):null,l=S.length?S[S.length-1].takte:null;
          if(t&&Array.isArray(m.noten)&&Array.isArray(l)){const n=Math.ceil(m.noten.reduce((a,x)=>a+(Array.isArray(x)&&Number.isFinite(x[1])?x[1]:0),0)/((+t[1])*8/(+t[2])));
            if(l[1]!==n)fe('die Stücke enden mit Takt '+l[1]+', die Melodie '+c.melodie+' hat '+n+' Takte')}}}}
  return f}

/* Stücke eines Blatts (Kombination mit stuecke): zwei bis vier, von links nach rechts, Takte lückenlos ab 1, Schlüssel und Taktangabe am ersten, Schlussstrich am letzten */
const STUECK_FLAGGEN=['schluessel','taktangabe','schluss'];
const kombiName=c=>Array.isArray(c.stuecke)?(text(c.id)?c.id:c.stuecke.map(s=>obj(s)?s.gegenstand:'?').join('+')):c.a+'+'+c.b;
function pruefeStuecke(c,fe){
  if(c.a!==undefined||c.b!==undefined)fe('entweder a und b oder stuecke');
  if(!text(c.id)||!text(c.ergibt)||!text(c.melodie))fe('Blatt braucht id, ergibt und melodie');
  const S=c.stuecke;
  if(!(S.length>=2&&S.length<=4&&S.every(obj)))return fe('stuecke braucht zwei bis vier Stücke');
  const ids=new Set();let ende=0;
  S.forEach((s,i)=>{
    const m=t=>fe('Stück '+s.gegenstand+': '+t);
    if(!text(s.gegenstand))return fe('Stück Nr. '+(i+1)+': gegenstand fehlt');
    if(ids.has(s.gegenstand))fe('Stück '+s.gegenstand+' doppelt');ids.add(s.gegenstand);
    const t=s.takte;
    if(!(Array.isArray(t)&&t.length===2&&t.every(Number.isInteger)&&t[0]>=1&&t[0]<=t[1]))m('takte muss [von,bis] mit 1 ≤ von ≤ bis sein');
    else{if(t[0]!==ende+1)fe('Stück '+s.gegenstand+' beginnt nicht mit Takt '+(ende+1));ende=t[1]}
    for(const n of STUECK_FLAGGEN)if(s[n]!==undefined&&typeof s[n]!=='boolean')m(n+' muss true oder false sein');
    if(i>0&&i<S.length-1&&STUECK_FLAGGEN.some(n=>s[n]===true)||i===0&&s.schluss===true&&S.length>1||i===S.length-1&&(s.schluessel===true||s.taktangabe===true))m('schluessel, taktangabe und schluss nur am ersten beziehungsweise letzten Stück')});
  if(!(S[0].schluessel===true&&S[0].taktangabe===true))fe('das erste Stück braucht schluessel und taktangabe');
  if(S[S.length-1].schluss!==true)fe('das letzte Stück braucht schluss')}
/* Die Kombinationen für sich: Felder, Paare (auch vertauscht nur einmal), Zeilen */
function pruefeKombi(K){
  const f=[],paare=new Set();
  K.forEach((c,i)=>{
    if(!obj(c))return f.push('Kombination Nr. '+(i+1)+': kein Objekt');
    const blatt=Array.isArray(c.stuecke),fe=m=>f.push('Kombination '+kombiName(c)+': '+m),zl=sammle(c,['lines','hinweise'],fe);
    const p=(blatt?c.stuecke.map(s=>obj(s)?String(s.gegenstand):''):[c.a,c.b].map(String)).sort().join('|');
    if(blatt)pruefeStuecke(c,fe);
    else{
      if(!text(c.a)||!text(c.b)||!text(c.ergibt))fe('a, b und ergibt müssen Texte sein');
      if(c.a===c.b)fe('a und b müssen verschieden sein')}
    if(paare.has(p))fe('doppeltes Paar');paare.add(p);
    if(Array.isArray(c.hinweise)&&c.hinweise.length!==3)fe('Hinweise brauchen genau 3 Stufen');
    if(c.ohneAufwand!==undefined&&typeof c.ohneAufwand!=='boolean')fe('ohneAufwand muss true oder false sein'); // Pip steigert diese Reihe auch ohne neue Handlung
    if(c.flagge!==undefined&&!text(c.flagge))fe('flagge muss ein Text sein'); // kombinieren setzt sie; bekannt macht sie pruefeVerweise
    zeilen(zl,fe)});
  return f}

/* Die Karte: Stationen, Wege, Zuordnung der Räume; jede Station ist von der ersten aus erreichbar */
function pruefeKarte(K,R){
  const f=[],fe=m=>f.push('Karte: '+m);
  if(!(obj(K)&&obj(K.stationen)&&Array.isArray(K.wege)&&obj(K.raumStation)))return['Karte: stationen, wege und raumStation fehlen'];
  const ids=Object.keys(K.stationen);
  for(const[id,s]of Object.entries(K.stationen)){
    const m=t=>fe('Station '+id+': '+t);
    if(!obj(s)){m('kein Objekt');continue}
    if(!text(s.name))m('name fehlt');
    for(const[n,max]of[['x',BREITE],['y',HOEHE]])if(!zahl(s[n],max))m(n+' muss eine Zahl von 0 bis '+max+' sein');
    if(s.akt!==undefined||s.spaeter!==undefined){ // Freigabe-Schnitt (K31): eine Station eines späteren Akts; ist der Akt nicht freigegeben, ist sie gesperrt mit der Auskunft spaeter
      if(!(Number.isInteger(s.akt)&&s.akt>=2))m('akt muss eine ganze Zahl ab 2 sein');
      if(!(typeof s.spaeter==='string'&&ZEILE.test(s.spaeter)))m('eine Station mit akt braucht spaeter (Zeile mit Sprecher, solange der Akt nicht freigegeben ist)')}
    if(s.gesperrt!==undefined){ // Station eines späteren Akts: gesperrt mit Auskunft, ohne einstieg
      if(!(typeof s.gesperrt==='string'&&ZEILE.test(s.gesperrt)))m('gesperrt muss eine Zeile mit Sprecher sein');
      if(s.einstieg!==undefined)m('eine gesperrte Station hat keinen einstieg')}
    if(s.zeige!==undefined&&!(obj(s.zeige)&&['wenn','nicht'].every(n=>s.zeige[n]===undefined||flaggenListe(s.zeige[n]))))m('zeige muss wenn und nicht als Listen von Flaggen haben');
    if(s.braucht!==undefined){ // gesperrt, bis die Flaggen gesetzt sind; die Flaggen prüft pruefeVerweise
      if(!flaggenListe(s.braucht))m('braucht muss eine Liste von Flaggen sein');
      if(!(typeof s.sperrgrund==='string'&&ZEILE.test(s.sperrgrund)))m('braucht einen sperrgrund (Zeile mit Sprecher)')}
    if(s.gesperrt!==undefined);
    else if(!paar(s.einstieg)||!hat((R[s.einstieg[0]]||{}).eingaenge,s.einstieg[1]))m('einstieg '+(Array.isArray(s.einstieg)?s.einstieg.join('.'):s.einstieg)+' fehlt');
    else if(hat(K.raumStation,s.einstieg[0])&&K.raumStation[s.einstieg[0]]!==id)m('einstieg '+s.einstieg.join('.')+' gehört laut raumStation zu '+K.raumStation[s.einstieg[0]])}
  const vorWegen=f.length;
  K.wege.forEach((w,i)=>{
    if(!(Array.isArray(w)&&w.length===3&&Array.isArray(w[2])))return fe('Weg Nr. '+(i+1)+' muss [von, nach, [Wegpunkte]] sein');
    const[a,b,via]=w,m=t=>fe('Weg '+a+'-'+b+': '+t);
    for(const s of[a,b])if(!hat(K.stationen,s))m('unbekannte Station '+s);
    Array.from(via).forEach((p,j)=>{if(!punkt(p))m('Wegpunkt '+(j+1)+' muss [x,y] im Bereich sein')})}); // Array.from macht Lücken ([a,,b]) sichtbar, forEach würde sie überspringen
  const wegeGueltig=f.length===vorWegen&&Object.values(K.stationen).every(obj); // sonst kann karteWeg nicht rechnen (die Fehler sind schon gemeldet); raumStation liest es nicht
  for(const[raum,s]of Object.entries(K.raumStation)){
    if(!hat(R,raum))fe('raumStation nennt unbekannten Raum '+raum);
    if(!hat(K.stationen,s))fe('raumStation nennt unbekannte Station '+s)}
  for(const raum of Object.keys(R))if(!hat(K.raumStation,raum))fe('Raum '+raum+' gehört zu keiner Station');
  if(ids.length&&wegeGueltig)for(const id of ids)if(!WELT.karteWeg(K,ids[0],id))fe('Station '+id+' ist von '+ids[0]+' aus nicht erreichbar');
  return f}

/* Katalog: Melodien (Noten füllen ganze Takte), Wissen, Fragen. Die Flaggen der Fragen und die Melodien der Hören-Orte prüft pruefeVerweise.
   Katalogtexte stehen nur im Notizbuch und werden nicht gesprochen, brauchen also weder Sprecher noch Aufnahme. */
function pruefeKatalog(KAT){
  const f=[];
  if(!(obj(KAT)&&obj(KAT.melodien)&&obj(KAT.wissen)&&Array.isArray(KAT.fragen)))return['Katalog: melodien, wissen und fragen fehlen'];
  for(const[id,m]of Object.entries(KAT.melodien)){
    const fe=t=>f.push('Katalog: Melodie '+id+': '+t);
    if(!obj(m)){fe('kein Objekt');continue}
    if(m.vorlaeufig!==undefined&&m.vorlaeufig!==true)fe('vorlaeufig muss true sein oder fehlen');
    if(m.ohneBlatt!==undefined&&m.ohneBlatt!==true)fe('ohneBlatt muss true sein oder fehlen'); // eine Melodie nur als Stimmung, ohne Notenblatt
    if(m.vorlaeufig===true){ // Noten und Klänge kommen später (Klangwerkstatt): nur Name, Fundort und aehnlich
      for(const n of['name','fundort'])if(!text(m[n]))fe(n+' fehlt');
      if(!Array.isArray(m.aehnlich))fe('aehnlich muss eine Liste sein');
      if(m.takt===undefined&&m.noten===undefined)continue} // mit takt und noten (Blatt 5 vor den Klängen): sie werden wie sonst geprüft, ausschnitt und summen fehlen noch
    for(const n of m.vorlaeufig===true||m.ohneBlatt===true?['name','fundort']:['name','fundort','ausschnitt','summen'])if(!text(m[n]))fe(n+' fehlt'); // ohne Blatt: nur Noten für ein Vorspiel, kein Ausschnitt, kein Summen
    const t=typeof m.takt==='string'?m.takt.match(TAKT):null;
    if(!t)fe('takt muss wie 4/4 aussehen (Nenner 2, 4 oder 8)');
    const takt=t?(+t[1])*8/(+t[2]):0,gleich=(a,b)=>Math.abs(a-b)<1e-6;
    /* eine Fassung (noten oder profi.noten): [Ton, Dauer] oder [Ton, Dauer, Zeichen]; liefert die Summe der Dauern in Achteln (null, wenn eine Note fehlerhaft ist) */
    const fassung=(liste,wer,dauern,ganz)=>{
      let summe=0,schlecht=0,toene=0,pos=0;const ueber=[]; // Noten ohne gültige Form oder Dauer ergeben keine Summe, ihr Fehler steht schon da
      Array.from(liste).forEach((n,i)=>{ // Array.from macht Lücken sichtbar, forEach würde sie überspringen
        const w=wer+'Note '+(i+1);
        if(!(Array.isArray(n)&&(n.length===2||(n.length===3&&typeof n[2]==='string'&&NOTENZEICHEN.test(n[2]))))){schlecht++;return fe(w+' muss [Ton, Dauer] sein')}
        const pause=n[0]==='r';
        if(!(typeof n[0]==='string'&&(pause||(TON.test(n[0])&&tonHoehe(n[0])>=TON_MIN&&tonHoehe(n[0])<=TON_MAX))))fe(w+' hat einen ungültigen Ton '+n[0]);
        else if(!pause)toene++;
        if(pause&&n.length===3&&n[2].includes('b'))fe(w+': eine Pause hat keinen Haltebogen');
        if(dauern.some(d=>typeof n[1]==='number'&&gleich(d,n[1]))||(m.ohneBlatt===true&&n[1]===12)){
          if(takt&&((pos%takt>takt-1e-6)?0:pos%takt)+n[1]>takt+1e-6&&!(m.ohneBlatt===true&&n[1]===12))ueber.push(w);
          summe+=n[1];pos+=n[1]}
        else{schlecht++;fe(w+' hat eine ungültige Dauer '+n[1])}});
      if(t&&!schlecht&&Math.abs(summe/takt-Math.round(summe/takt))>1e-6)fe(wer+'Noten füllen keine ganzen Takte ('+summe+' Achtel, Takt '+m.takt+')');
      else if(!schlecht)for(const w of ueber)fe(w+' läuft über den Taktstrich'); // keine Note überschreitet einen Taktstrich (ein Haltebogen teilt sie)
      if(ganz&&t&&!schlecht&&toene===0)fe(wer+'Noten ohne einen Ton');
      return schlecht?null:summe};
    let summe=null;
    if(!Array.isArray(m.noten)||m.noten.length<4)fe('noten brauchen mindestens 4 Töne');
    else summe=fassung(m.noten,'',DAUERN,true);
    if(m.profi!==undefined){ // das Original derselben Takte (K43): dieselbe Taktart, dieselben Takte, dazu kürzere Werte und Triolen
      if(!(obj(m.profi)&&Array.isArray(m.profi.noten)&&m.profi.noten.length>=4))fe('profi.noten brauchen mindestens 4 Töne');
      else{const p=fassung(m.profi.noten,'profi: ',DAUERN_PROFI,true);
        if(p!==null&&summe!==null&&!gleich(p,summe))fe('profi hat '+p+' Achtel, noten haben '+summe+': sie decken nicht dieselben Takte')}}
    const takte=summe!==null&&takt?Math.round(summe/takt):0;
    if(m.takte!==undefined){ // welche Takte der Partitur das sind (für die Aufnahmen und ihre Zeiten)
      if(!(Array.isArray(m.takte)&&m.takte.length===2&&m.takte.every(Number.isInteger)&&m.takte[0]>=1&&m.takte[0]<=m.takte[1]))fe('takte muss [von, bis] mit 1 ≤ von ≤ bis sein');
      else if(takte&&m.takte[1]-m.takte[0]+1!==takte)fe('takte nennt '+(m.takte[1]-m.takte[0]+1)+' Takte, die Noten füllen '+takte)}
    if(m.anfang!==undefined&&!(Number.isInteger(m.anfang)&&m.anfang>=1&&m.anfang<=4&&(!takte||m.anfang<=takte)))fe('anfang muss die Zahl der Takte für kleine Ansichten sein (1 bis 4, höchstens die Zahl der Takte)');
    if(m.ausserUmfang!==undefined&&m.ausserUmfang!==true)fe('ausserUmfang muss true sein oder fehlen');
    if(m.tonart!==undefined&&!(Number.isInteger(m.tonart)&&Math.abs(m.tonart)<=7))fe('tonart muss eine ganze Zahl von -7 bis 7 sein (Vorzeichen der Partitur)');
    if(m.klang!==undefined){
      if(!obj(m.klang))fe('klang muss ein Objekt sein');
      else for(const[n,d]of Object.entries(m.klang)){
        if(!FASSUNGEN.includes(n))fe('klang '+n+' ist keine Fassung');
        else if(!(typeof d==='string'&&/^audio\/stuecke\/[^\s]+\.mp3$/.test(d)))fe('klang '+n+' muss unter audio/stuecke/ liegen und auf .mp3 enden')}}
    if(m.gehoertAls!==undefined){ // so hat das Kind die Melodie gehört; das Notizbuch spielt sie so nach, ausschnitt ist diese Datei (ohne audio/ und .mp3)
      const g=m.gehoertAls,d=obj(m.klang)&&text(g)&&hat(m.klang,g)?m.klang[g]:null;
      if(!text(g))fe('gehoertAls muss ein Text sein');
      else if(!FASSUNGEN.includes(g))fe('gehoertAls '+g+' ist keine Fassung');
      else if(g==='orchester')fe('gehoertAls darf nicht orchester sein (Orchester nur bei Proben und im Finale)');
      else if(typeof d!=='string')fe('gehoertAls '+g+' fehlt in klang');
      else if(m.ausschnitt!==d.replace(/^audio\//,'').replace(/\.mp3$/,''))fe('ausschnitt muss die gehörte Fassung sein ('+d.replace(/^audio\//,'').replace(/\.mp3$/,'')+')')}
    if(!Array.isArray(m.aehnlich))fe('aehnlich muss eine Liste sein');
    else for(const a of m.aehnlich){
      if(a===id)fe('aehnlich nennt die Melodie selbst');
      else if(!hat(KAT.melodien,a))fe('aehnlich nennt unbekannte Melodie '+a)}}
  for(const[id,w]of Object.entries(KAT.wissen)){
    const fe=t=>f.push('Katalog: Wissen '+id+': '+t);
    if(!(obj(w)&&text(w.text)))fe('text fehlt');
    if(obj(w)&&w.zusatz!==undefined&&typeof w.zusatz!=='boolean')fe('zusatz muss true oder false sein');
    if(obj(w)&&w.tipp!==undefined&&typeof w.tipp!=='boolean')fe('tipp muss true oder false sein')}
  if(KAT.instrumente!==undefined){
    if(!obj(KAT.instrumente))f.push('Katalog: instrumente muss ein Objekt sein');
    else for(const[id,i]of Object.entries(KAT.instrumente)){
      const fe=t=>f.push('Katalog: Instrument '+id+': '+t);
      if(!obj(i)){fe('kein Objekt');continue}
      for(const n of['name','familie','text'])if(!text(i[n]))fe(n+' fehlt');
      if(i.ort!==undefined&&!(text(i.ort)&&/^[^.\s]+\.[^.\s]+$/.test(i.ort)))fe('ort muss <raum>.<ort> sein');
      if(i.ort===undefined&&!(text(i.bild)&&i.bild.startsWith('img/instrumente/')))fe('bild muss unter img/instrumente/ liegen'); // ein Instrument mit ort bleibt dort und erscheint nicht im Notizbuch
      if(i.gross!==undefined&&i.gross!==true)fe('gross ist true oder fehlt'); // passt nicht in die Tasche (der Kontrabass): die Ansicht zeigt ihn neben der Tasche
      if(!INSTRUMENT_ARTEN.includes(i.art))fe('art muss schlag oder melodie sein');
      else if(i.art==='schlag'){if(i.lage!==undefined||i.umfang!==undefined)fe('lage und umfang nur bei art melodie')}
      else{ // lage: Oktavversatz gegen die Noten des Katalogs; umfang: tiefster und höchster Ton, den das Spiel nutzt
        const u=Array.isArray(i.umfang)&&i.umfang.length===2?i.umfang.map(tonHoehe):null;
        if(!(Number.isInteger(i.lage)&&Math.abs(i.lage)<=3))fe('lage muss eine ganze Zahl von -3 bis 3 sein');
        if(!(u&&u[0]!==null&&u[1]!==null&&u[0]<u[1]))fe('umfang muss [tiefster, höchster Ton] sein, zum Beispiel [\'c5\',\'c7\']');
        else if(Number.isInteger(i.lage))for(const[mid,m]of Object.entries(KAT.melodien))if(obj(m)&&Array.isArray(m.noten)){
          const alle=[...m.noten,...(obj(m.profi)&&Array.isArray(m.profi.noten)?m.profi.noten:[])],rand=m.ausserUmfang===true?12:0; // ausserUmfang: Töne der Partitur liegen höchstens eine Oktave außerhalb (das Notenspiel setzt sie um eine Oktave)
          const h=alle.map(n=>Array.isArray(n)?tonHoehe(n[0]):null).filter(x=>x!==null).map(x=>x+12*i.lage);
          if(h.some(x=>x<u[0]-rand||x>u[1]+rand))fe('Melodie '+mid+' liegt mit lage '+i.lage+' nicht im Umfang '+i.umfang[0]+' bis '+i.umfang[1])}}
      if(i.klang!==undefined&&!(typeof i.klang==='string'&&/^audio\/instr\/[^\s]+\.mp3$/.test(i.klang)))fe('klang muss unter audio/instr/ liegen und auf .mp3 enden')}}
  const ids=new Set();
  Array.from(KAT.fragen).forEach((q,i)=>{
    if(!(obj(q)&&text(q.id)))return f.push('Katalog: Frage Nr. '+(i+1)+': id fehlt');
    const fe=t=>f.push('Katalog: Frage '+q.id+': '+t);
    if(ids.has(q.id))fe('doppelte id');ids.add(q.id);
    if(!text(q.text))fe('text fehlt');
    for(const n of['wenn','nicht'])if(q[n]!==undefined&&!(Array.isArray(q[n])&&Array.from(q[n]).every(text)))fe(n+' muss eine Liste von Flaggen sein')});
  return f}

/* Vorrat der Antworten auf leere Klicks (LEER): allgemein und je Raum eine nichtleere Liste nichtleerer Antworten mit gültigen Zeilen */
function pruefeLeer(L,R){
  if(!obj(L))return['Leer: muss ein Objekt sein'];
  const f=[],fe=m=>f.push('Leer: '+m);
  if(!hat(L,'allgemein'))fe('allgemein fehlt');
  for(const[k,v]of Object.entries(L)){
    if(k!=='allgemein'&&!hat(R,k)){fe('unbekannter Raum '+k);continue}
    if(!(Array.isArray(v)&&v.length&&Array.from(v).every(a=>Array.isArray(a)&&a.length))){fe(k+' muss eine nichtleere Liste nichtleerer Antworten sein');continue}
    zeilen(v.flat(),m=>fe(k+': '+m))}
  return f}

/* Sätze, mit denen Pip wartet (PIP_WARTE): eine nichtleere Liste gültiger Zeilen, nur Pip spricht */
function pruefeWarte(W){
  if(!(Array.isArray(W)&&W.length))return['Pip wartet: muss eine nichtleere Liste von Zeilen sein'];
  const f=[],fe=m=>f.push('Pip wartet: '+m);
  const zl=Array.from(W);zeilen(zl,fe);
  for(const z of zl)if(typeof z==='string'&&ZEILE.test(z)&&!z.startsWith('P|'))fe('nur Pip spricht: '+z);
  return f}

/* Gegenstände (GEGENSTAENDE): name und e; ansehen sind ein bis zwei Sätze der Erzählerin oder Pips (fehlt es, gibt es keine Ansicht, wie beim Stadtplan);
   jedes Stück und jedes ganze Blatt einer Kombination mit stuecke steht hier und hat ansehen; summen (Bedingung) nur an einem ganzen Blatt */
function pruefeGegenstaende(G,K){
  if(!obj(G))return['Gegenstände: muss ein Objekt sein'];
  const f=[],blaetter=(Array.isArray(K)?K:[]).filter(c=>obj(c)&&Array.isArray(c.stuecke)),ganz=new Set(blaetter.map(c=>c.ergibt));
  const stuecke=new Set([...blaetter.flatMap(c=>c.stuecke.filter(obj).map(s=>s.gegenstand)),...ganz]);
  for(const[id,g]of Object.entries(G)){
    const fe=m=>f.push('Gegenstand '+id+': '+m);
    if(!obj(g)){fe('kein Objekt');continue}
    if(!text(g.name)||!text(g.e))fe('name und e fehlen');
    if(g.ansehen!==undefined){
      if(!(Array.isArray(g.ansehen)&&g.ansehen.length>=1&&g.ansehen.length<=2))fe('ansehen braucht ein bis zwei Zeilen');
      else{zeilen(g.ansehen,fe);for(const z of g.ansehen)if(typeof z==='string'&&ZEILE.test(z)&&!/^[EP]\|/.test(z))fe('ansehen spricht nur Erzählerin oder Pip: '+z)}}
    else if(stuecke.has(id))fe('ein Stück oder Blatt braucht ansehen');
    const imOrdner=b=>text(b)&&/^img\/gegenstaende\/[a-z0-9-]+\.(webp|jpg|png)$/.test(b);
    if(g.bild!==undefined&&!imOrdner(g.bild))fe('bild muss unter img/gegenstaende/ liegen'); // das Zeichen in der Tasche (sonst e)
    if(g.schau!==undefined){ // großes Bild zum Ansehen mit gesetztem Text in den Bändern oben und unten (das Plakat, B11)
      const band=l=>Array.isArray(l)&&l.length>=1&&l.length<=2&&l.every(t=>text(t)&&t.length<=60);
      if(g.ansehen===undefined)fe('schau nur mit ansehen');
      if(!(obj(g.schau)&&imOrdner(g.schau.bild)&&(g.schau.oben===undefined||band(g.schau.oben))&&(g.schau.unten===undefined||band(g.schau.unten))))fe('schau braucht bild unter img/gegenstaende/; oben und unten sind frei (der Text steht im Bild), je ein bis zwei kurze Zeilen (höchstens 60 Zeichen)')}
    if(g.summen!==undefined){
      if(!ganz.has(id))fe('summen nur an einem ganzen Blatt');
      if(!obj(g.summen))fe('summen muss ein Objekt mit wenn und nicht sein');
      else for(const n of['wenn','nicht'])if(g.summen[n]!==undefined&&!flaggenListe(g.summen[n]))fe('summen: '+n+' muss eine Liste von Flaggen sein')}}
  for(const id of stuecke)if(!hat(G,id))f.push('Gegenstand '+id+' fehlt');
  return f}

/* Größe der Figuren (FIGUREN aus raeume.js): je Figur (Bild img/fig/<name>.webp) groesse als Faktor gegen einen stehenden Erwachsenen (0,3 bis 1,5; ohne Eintrag 1).
   Die Größe gehört zum Bild, nicht zum Ort: dieselbe Figur kann an mehreren Orten stehen (figur, figurVorspiel). Jeder Eintrag kommt in den Räumen vor. */
function pruefeFiguren(F,R){
  if(!obj(F))return['Figuren: muss ein Objekt sein'];
  const f=[],da=new Set();
  for(const r of Object.values(R))if(obj(r)&&Array.isArray(r.orte))for(const o of r.orte)if(obj(o)){if(text(o.figur))da.add(o.figur);if(obj(o.figurVorspiel))for(const n of Object.values(o.figurVorspiel))da.add(n)}
  for(const[id,e]of Object.entries(F)){
    if(!(obj(e)&&typeof e.groesse==='number'&&e.groesse>=0.3&&e.groesse<=1.5))f.push('Figuren: '+id+': groesse muss eine Zahl von 0.3 bis 1.5 sein');
    if(!da.has(id))f.push('Figuren: '+id+' kommt in keinem Raum vor')}
  return f}

/* Sätze der Hand (HAND_SAETZE): passt (Gegenstand in der Hand passt nicht) und tasche (ein Gegenstand aus der Tasche würde helfen), je eine nichtleere Liste,
   nur Erzählerin und Pip, mindestens ein Satz der Erzählerin (vor pip_da) */
function pruefeHand(H){
  const f=[],fe=m=>f.push('Hand: '+m);
  if(!(obj(H)&&['passt','tasche'].every(n=>Array.isArray(H[n])&&H[n].length)))return['Hand: passt und tasche müssen nichtleere Listen von Zeilen sein'];
  for(const n of['passt','tasche']){const zl=Array.from(H[n]);zeilen(zl,fe);
    for(const z of zl)if(typeof z==='string'&&ZEILE.test(z)&&!/^[EP]\|/.test(z))fe('nur Erzählerin und Pip: '+z);
    if(!zl.some(z=>typeof z==='string'&&/^E\|\S/.test(z)))fe(n+' braucht einen Satz der Erzählerin (vor pip_da)')}
  return f}

/* Sätze zum Stadtplan im Innenraum (KARTE_DRINNEN): nichtleere Liste gültiger Zeilen, nur Erzählerin und Pip, mindestens ein Satz der Erzählerin
   (karteDrinnen zeigt Pip erst ab pip_da) */
function pruefeDrinnen(V){
  if(!(Array.isArray(V)&&V.length))return['Stadtplan drinnen: muss eine nichtleere Liste von Zeilen sein'];
  const f=[],fe=m=>f.push('Stadtplan drinnen: '+m),zl=Array.from(V);zeilen(zl,fe);
  for(const z of zl)if(typeof z==='string'&&ZEILE.test(z)&&!/^[EP]\|/.test(z))fe('nur Erzählerin und Pip: '+z);
  if(!zl.some(z=>typeof z==='string'&&/^E\|\S/.test(z)))fe('braucht einen Satz der Erzählerin (vor pip_da)');
  return f}

/* Strukturfehler in den Daten, als Liste von Sätzen. Leer heißt: in Ordnung. extra.karte: die Karte, sonst gilt ein Ausgang mit ziel karte als Fehler.
   extra.katalog: der Katalog, sonst gilt ein Hören-Ort als Fehler. extra.leer: der Vorrat für leere Klicks, wird geprüft, wenn er übergeben ist.
   extra.warte: Pips Sätze beim Warten, ebenso; extra.drinnen: die Sätze zum Stadtplan im Innenraum, ebenso; extra.gegenstaende: GEGENSTAENDE mit ihren Ansichten, ebenso. */
/* Akte (AKTE aus raeume.js): fortlaufend nummeriert, je titel, ziel (Funktion), freigegeben, ausblick (ein bis zwei Zeilen für die Szene „Ende von Akt n“);
   freigegeben ist ein Anfang der Liste (kein freigegebener Akt nach einem gesperrten). blaetterGesamt: Zahl der Blätter im ganzen Spiel. */
/* Aufgabenbuch (B16, WELT.aufgaben): Form der Einträge; Flaggen und Blätter prüft pruefeVerweise, Erreichbarkeit pruefeAufgabenLauf */
function pruefeAufgaben(A,akte){
  const liste=x=>Array.isArray(x)?x:[],f=[],fe=t=>f.push('Aufgaben: '+t);
  if(!obj(A))return['Aufgaben: aufgaben muss ein Objekt sein'];
  const M=obj(A.muster)?A.muster:{};
  for(const n of['finden','zusammen','zeigen','benennen'])if(!(text(M[n])&&/\{(akk|gen)\}/.test(M[n])))fe('muster '+n+' fehlt oder nennt weder {akk} noch {gen}');
  const G=obj(A.gewichte)?A.gewichte:null;
  if(!G||!['haupt','nussknacker','instrumente','stuecke'].every(n=>typeof G[n]==='number'&&G[n]>=0)||Math.abs(Object.values(G).reduce((x,y)=>x+y,0)-1)>1e-9)fe('gewichte braucht haupt, nussknacker, instrumente und stuecke, zusammen 1');
  const akt=new Set(liste(akte).filter(obj).map(a=>a.akt)),ids=new Set();
  if(!Array.isArray(A.haupt)||!A.haupt.length)return[...f,'Aufgaben: haupt muss eine nichtleere Liste sein'];
  Array.from(A.haupt).forEach((e,i)=>{const m=t=>fe('Nr. '+(i+1)+': '+t);
    if(!obj(e))return m('kein Objekt');
    const id=text(e.blatt)?e.blatt:e.id;if(!text(id))m('braucht id oder blatt');else if(ids.has(id))m('doppelte id '+id);else ids.add(id);
    if(!(Number.isInteger(e.akt)&&(!akt.size||akt.has(e.akt))))m('akt muss ein Akt aus AKTE sein');
    if(!flaggenListe(e.bekannt)||!e.bekannt.length)m('bekannt braucht eine Liste von Flaggen (wann das Kind davon weiß)');
    if(text(e.blatt)){if(!text(e.ordnung))m('ordnung fehlt (z. B. zweite)');for(const n of['text','erledigt','ende'])if(e[n]!==undefined)m('ein Blatt hat kein '+n)}
    else{if(!text(e.text))m('text fehlt');else if(/\?$/.test(e.text.trim()))m('text ist eine Aufgabe, keine Frage');
      if(!flaggenListe(e.erledigt)||!e.erledigt.length)m('erledigt braucht eine Liste von Flaggen');
      if(e.ende!==undefined&&e.ende!==true)m('ende muss true sein oder fehlen')}});
  return f}
/* Aufgaben im Suchlauf (B16): jede Hauptaufgabe ist in einem erreichbaren Stand erledigt, und jede außer dem Auftrag (ende) ist erledigt, sobald das Ziel ihres Akts gilt.
   zustaende: alle Stände eines Laufs (loesbar mit alle:true), aufgabenVon(z): WELT.aufgaben(...,{entwurf:true}).haupt, akte: AKTE,
   alle: die Hauptaufgaben ohne Rücksicht auf bekannt (WELT.aufgaben(...,{entwurf:true,alle:true}).haupt). */
function pruefeAufgabenLauf(zustaende,aufgabenVon,akte,alle){
  const liste=x=>Array.isArray(x)?x:[],f=[],erledigt=new Set(),gesehen=new Set(),zuSpaet=new Set();
  for(const z of zustaende){const H=aufgabenVon(z);
    for(const a of H){gesehen.add(a.id);if(a.status==='erledigt')erledigt.add(a.id)}
    for(const ak of liste(akte))if(obj(ak)&&typeof ak.ziel==='function'&&ak.ziel(z))for(const a of H)if(a.akt===ak.akt&&!a.ende&&a.status!=='erledigt')zuSpaet.add(a.id)}
  for(const a of liste(alle)){if(!erledigt.has(a.id))f.push('Aufgabe '+a.id+': im Suchlauf nie erledigt');if(zuSpaet.has(a.id))f.push('Aufgabe '+a.id+': das Ziel des Akts gilt, die Aufgabe ist noch offen')}
  return f}
function pruefeAkte(A,gesamt){
  const f=[],fe=t=>f.push('Akte: '+t);
  if(!Array.isArray(A))return['Akte: akte muss eine Liste sein'];
  A.forEach((a,i)=>{const m=t=>fe('Akt '+(i+1)+': '+t);
    if(!obj(a))return m('kein Objekt');
    if(a.akt!==i+1)fe('Akt Nr. '+(i+1)+' muss akt '+(i+1)+' haben');
    if(!text(a.titel))m('titel fehlt');
    if(a.raeume!==undefined&&!(Array.isArray(a.raeume)&&a.raeume.length&&a.raeume.every(text)))m('raeume muss eine Liste von Raum-ids sein');
    if(typeof a.ziel!=='function')m('ziel muss eine Funktion sein');
    if(typeof a.freigegeben!=='boolean')m('freigegeben muss true oder false sein');
    if(!(Array.isArray(a.ausblick)&&a.ausblick.length>=1&&a.ausblick.length<=2))m('ausblick braucht ein bis zwei Zeilen');
    else for(const z of a.ausblick)if(!(typeof z==='string'&&ZEILE.test(z)))m('Zeile ohne gültigen Sprecher: '+z);
    if(i&&a.freigegeben===true&&obj(A[i-1])&&A[i-1].freigegeben!==true)fe('Akt '+(i+1)+' ist freigegeben, Akt '+i+' aber nicht')});
  if(gesamt!==undefined&&!(Number.isInteger(gesamt)&&gesamt>=1))fe('blaetterGesamt muss eine ganze Zahl ab 1 sein');
  return f}
function pruefen(R,K,start,extra){
  extra=extra||{};
  if(!obj(R))return['Räume fehlen (R muss ein Objekt sein)'];
  const f=[];
  if(extra.akte!==undefined||extra.blaetterGesamt!==undefined)f.push(...pruefeAkte(extra.akte===undefined?[]:extra.akte,extra.blaetterGesamt));
  if(Array.isArray(extra.akte)&&extra.akte.some(a=>obj(a)&&a.raeume!==undefined)){ // Räume je Akt (Aufgabenbuch): jeder Raum in genau einem Akt
    const wo={};for(const a of extra.akte.filter(obj))for(const rid of(Array.isArray(a.raeume)?a.raeume:[])){if(!hat(R,rid))f.push('Akte: Akt '+a.akt+': unbekannter Raum '+rid);if(wo[rid])f.push('Akte: Raum '+rid+' steht in Akt '+wo[rid]+' und '+a.akt);wo[rid]=a.akt}
    for(const rid of Object.keys(R))if(!wo[rid])f.push('Akte: Raum '+rid+' gehört zu keinem Akt');
    for(const[rid,r]of Object.entries(R))if(obj(r)&&Array.isArray(r.orte))for(const o of r.orte)if(obj(o)&&Number.isInteger(o.akt)&&wo[rid]&&!(o.akt>wo[rid]&&extra.akte.some(a=>obj(a)&&a.akt===o.akt)))
      f.push(rid+'.'+o.id+': akt '+o.akt+' muss ein späterer Akt aus AKTE sein als der des Raums ('+wo[rid]+')')}
  if(obj(extra.katalog)&&extra.katalog.aufgaben!==undefined)f.push(...pruefeAufgaben(extra.katalog.aufgaben,extra.akte));
  if(!Array.isArray(K)){f.push('Kombinationen fehlen (K muss eine Liste sein)');K=[]}
  for(const[rid,r]of Object.entries(R)){
    f.push(...pruefeRaum(rid,r));
    if(!orteOk(r))continue;
    const ids=new Set(); // Array.from macht Lücken ([a,,b]) sichtbar, forEach würde sie überspringen
    Array.from(r.orte).forEach((o,i)=>{const k=name(rid,o,i);f.push(...pruefeOrt(k,o));
      if(obj(o)&&text(o.id)){if(ids.has(o.id))f.push(k+': doppelte Ort-ID');ids.add(o.id)}});
    if(Array.from(r.orte).filter(o=>obj(o)&&o.art==='versteck').length>1)f.push(rid+': höchstens ein Versteck je Raum');
    f.push(...pruefeFlaechen(rid,r))}
  f.push(...pruefeVerweise(R,K,extra),...pruefeKombi(K));
  if(!(obj(start)&&hat(R,start.raum)&&hat((R[start.raum]||{}).eingaenge,start.eingang)))f.push('Start fehlt');
  if(extra.karte)f.push(...pruefeKarte(extra.karte,R));
  if(extra.katalog)f.push(...pruefeKatalog(extra.katalog));
  if(extra.leer!==undefined)f.push(...pruefeLeer(extra.leer,R));
  if(extra.warte!==undefined)f.push(...pruefeWarte(extra.warte));
  if(extra.drinnen!==undefined)f.push(...pruefeDrinnen(extra.drinnen));
  if(extra.gegenstaende!==undefined)f.push(...pruefeGegenstaende(extra.gegenstaende,K));
  if(extra.hand!==undefined)f.push(...pruefeHand(extra.hand));
  if(extra.figuren!==undefined)f.push(...pruefeFiguren(extra.figuren,R));
  return f}

/* Gesprochene Sätze als [Sprecher, Text]: Der Schlüssel der Aufnahme folgt aus beidem (aufnahme.js), deshalb braucht eine Prüfung „vertont?“ den Sprecher.
   Die Funktionen texte… unten geben nur den Text zurück (ohne Sprecherkürzel), wie bisher. */
const zeilePaar=z=>{const i=z.indexOf('|');return[z.slice(0,i),z.slice(i+1)]};
const frageZeile=f=>ZEILE.test(f)?zeilePaar(f):[AUFNAHME_ERZAEHLERIN,f]; // eine Frage ohne Kürzel spricht die Erzählerin
/* Alle Sätze eines Raums, die gesprochen werden, samt Rätselfragen.
   Die hear-Frage zählt mit, obwohl app.js nur den Klang abspielt (entspricht tests/check.js). */
function saetze(r){
  const aus=[];
  for(const z of Array.isArray(r.weiter)?r.weiter:[])if(typeof z==='string')aus.push(zeilePaar(z)); // Pips Weg-Hinweis zu diesem Raum
  for(const o of r.orte){
    for(const z of WELT.zeilenVon(o))aus.push(zeilePaar(z));
    const q=o.raetsel,frage=q&&(q.code||q.choice||q.hear||q.order||q.pairs);
    if(frage)aus.push(frageZeile(frage))}
  return aus}
/* Die gesprochenen Sätze des Vorrats für leere Klicks: für einen Raum samt allgemeinem Vorrat, ohne raum alle */
const saetzeLeer=(L,raum)=>WELT.zeilenLeer(L,raum).map(zeilePaar);
/* Pips Sätze beim Warten */
const saetzeWarte=W=>(Array.isArray(W)?W:[]).filter(z=>typeof z==='string').map(zeilePaar);
/* Sätze zum Stadtplan im Innenraum */
const saetzeDrinnen=saetzeWarte;
/* Sätze der Hand */
const saetzeHand=H=>obj(H)?[...saetzeWarte(H.passt),...saetzeWarte(H.tasche)]:[];
/* Die gesprochenen Sätze der Ansichten von Gegenständen, in der Reihenfolge der Gegenstände */
const saetzeGegenstaende=G=>obj(G)?Object.values(G).flatMap(g=>obj(g)&&Array.isArray(g.ansehen)?saetzeWarte(g.ansehen):[]):[];
const nurText=l=>l.map(p=>p[1]);
/* Alle Texte eines Raums, die gesprochen werden (ohne Sprecherkürzel), samt Rätselfragen */
const texte=r=>nurText(saetze(r));
/* Die gesprochenen Sätze des Vorrats für leere Klicks (ohne Sprecherkürzel) */
const texteLeer=(L,raum)=>nurText(saetzeLeer(L,raum));
/* Pips Sätze beim Warten (ohne Sprecherkürzel) */
const texteWarte=W=>nurText(saetzeWarte(W));
/* Sätze zum Stadtplan im Innenraum (ohne Sprecherkürzel) */
const texteDrinnen=texteWarte;
/* Sätze der Hand (ohne Sprecherkürzel) */
const texteHand=H=>nurText(saetzeHand(H));
/* Die gesprochenen Sätze der Ansichten von Gegenständen (ohne Sprecherkürzel), in der Reihenfolge der Gegenstände */
const texteGegenstaende=G=>nurText(saetzeGegenstaende(G));

/* Flaggen, die irgendwo in einer Bedingung stehen. Nur sie gehören in den Zustandsschlüssel, die übrigen verdoppelten ihn nur.
   Lesestellen: braucht der Orte, wenn und nicht der Reaktionen, wenn und nicht der start-Einträge, braucht und nicht der Antworten,
   wenn und nicht von zeige an Orten (sichtbar sperrt ausloesen) und von eintritt der Räume (der Suchlauf löst den Ort beim Betreten aus),
   dazu gelernt:<wissen> bei mehreren Wissen an einem Ort (reagiere zeigt die erste Reaktion mit noch ungelesenem Wissen, diese Flaggen steuern die Reihenfolge;
   ein einzelnes Wissen je Ort bleibt frei). Frei bleiben Flaggen, die welt.js nur für die Anzeige liest, ohne dass ein Zug davon abhängt:
   gehoert:<melodie> für erstmals bei einem Hören-Ort, nuss:<raum> und instrument:<id> der Verstecke (nur Anzeige und Zähler; das Versteck liest gelernt:<wissen> nur, um das Wissen beim nächsten Antippen noch einmal zu zeigen) und alles, was notizbuch liest (gehoert, kennt, gelernt, wenn und nicht der Katalogfragen).
   Steht eine davon zugleich in einer der Bedingungen oben (zum Beispiel braucht eines Tors), zählt sie dort. Nur eine Abkürzung für den Suchlauf: sie ändert nichts an den Spielregeln, nur daran, welche Zustände er unterscheidet.
   Seit K20 auch leitet (wenn, nicht: Umleitung ins Gespräch vor der Sperre) und kennt:<lösung> eines Rätsels benennen (geloest und benenne lesen es).
   Seit K23 auch abgelegt:<raum.ort> eines Orts mit nimmt (fehlt liest es). Seit K26 auch wenn und nicht einer Probe an einem Hören-Ort.
   Seit K27 nicht instrument:<id> im nicht eines start-Eintrags: pruefen lässt Instrumente nur dort zu, und der Startknoten des Geschenks führt immer auch zum übrigen
   Gespräch (Test in raeume.test.js); ein Zustand mit und einer ohne Instrument unterscheiden sich in keinem Zug außer dem Geschenk selbst. Die Hand (z.hand) zählt nicht zum Zustand: Der Suchlauf übergibt den benutzten
   Gegenstand selbst (jeder Gegenstand der Tasche, der zum mit eines Orts passt), die Hand wählt ihn in der Ansicht nur aus.
   Keine Lesestelle sind nachFund (Bedingungen nur für Zeilen) und rat (Reihen mit wenn, nicht, hat, ohne): Der Rat ändert nur gesprochene Zeilen und Zähler außerhalb des Zustandsschlüssels, keinen Zug.
   Keine Lesestelle sind die flagge einer Kombination (kombinieren setzt sie nur) und migriere (liest Flaggen beim Laden eines Spielstands, nie im Suchlauf).
   Wer in welt.js eine neue Stelle einführt, die Flaggen liest, ergänzt sie hier, sonst meldet der Suchlauf falsche Sackgassen oder unlösbare Orte. */
function wirksameFlaggen(R){
  const s=new Set(),liste=x=>Array.isArray(x)?x:[],nimm=x=>liste(x).forEach(f=>s.add(f));
  for(const r of Object.values(R))for(const e of liste(r.eintritt))if(obj(e)){nimm(e.wenn);nimm(e.nicht)}
  for(const[rid,r]of Object.entries(R))for(const o of r.orte){
    nimm(o.braucht);
    if(obj(o.zeige)){nimm(liste(o.zeige.wenn).filter(n=>!(text(o.spielbar)&&n==='instrument:'+o.spielbar)));nimm(o.zeige.nicht)} // das Instrument eines Spielorts läuft neben dem Schlüssel mit (nebenFlaggen)
    if(obj(o.leitet)){nimm(o.leitet.wenn);nimm(o.leitet.nicht)}
    if(obj(o.probe)){nimm(o.probe.wenn);nimm(o.probe.nicht)} // eine Probe in der Pause setzt gehoert und kennt nicht
    if(o.nimmt===true&&o.mit)s.add('abgelegt:'+WELT.key(rid,o.id)); // fehlt liest es: der abgegebene Gegenstand gilt als mit
    if(obj(o.raetsel)&&text(o.raetsel.benennen))s.add('kennt:'+o.raetsel.benennen); // geloest löst ein Rätsel benennen nur mit dem Namen
    for(const x of liste(o.reaktionen))if(obj(x)){nimm(x.wenn);nimm(x.nicht)}
    const mitWissen=liste(o.reaktionen).filter(x=>obj(x)&&x.wissen);
    if(mitWissen.length>1)for(const x of mitWissen)s.add('gelernt:'+x.wissen);
    for(const e of liste(o.start))if(obj(e)){nimm(e.wenn);nimm(liste(e.nicht).filter(n=>!(typeof n==='string'&&n.startsWith('instrument:'))))} // ein Geschenk (instrument:<id>) lenkt keinen Zug, pruefen sichert das
    if(obj(o.knoten))for(const n of Object.values(o.knoten))for(const a of liste(n.optionen)){nimm(a.braucht);nimm(a.nicht)}}
  return s}
/* Flaggen neben dem Zustandsschlüssel (B1): das Instrument eines Spielorts (zeige.wenn mit instrument:<spielbar>). Es lenkt keinen Zug (pruefen sichert das), es lässt nur
   den Spielort erscheinen, und der ändert nichts. Zählte es zum Schlüssel, verdoppelte jedes große Instrument einen Teil des Suchraums (K33c: 9486 statt 8770 Zustände).
   Der Suchlauf führt es darum je Schlüssel mit: Erreicht ein Stand einen bekannten Schlüssel mit einer Nebenflagge, die dort noch fehlt, wird der Schlüssel noch einmal
   mit ihr durchsucht (höchstens einmal je Nebenflagge). So ist der Spielort als erreichbar bewiesen, ohne dass der Suchraum wächst. Je Flagge ist das genau; für mehrere
   zugleich gilt die Vereinigung (ein Ort, der zwei große Instrumente zugleich verlangte, wäre zu großzügig bewiesen; so einen Ort verbietet pruefen). */
function nebenFlaggen(R){
  const s=new Set();
  for(const r of Object.values(R))for(const o of r.orte)if(text(o.spielbar)&&obj(o.zeige)&&Array.isArray(o.zeige.wenn)&&o.zeige.wenn.includes('instrument:'+o.spielbar))s.add('instrument:'+o.spielbar);
  return s}
const mehrNeben=(a,b,ctx)=>{for(const f of ctx.neben||[])if(b.flaggen[f]&&!a.flaggen[f])return true;return false};
const nimmNeben=(a,b,ctx)=>{for(const f of ctx.neben||[])if(b.flaggen[f])a.flaggen[f]=true;return a};
/* Suchlauf über alle Zustände. Ein Zustand ohne Weg zum Ziel ist eine Sackgasse.
   Zustandsschlüssel: erledigt zählt nur für Orte mit gibt oder mit (wichtig), nur diese lesen es in welt.js;
   so verdoppelt ein bloß angesehener Ort die Zustände nicht. Ebenso zählen nur die Flaggen, die irgendwo in einer Bedingung stehen (wirksam).
   Ob das Ziel erreicht ist, zählt ebenfalls (ziel). Liest das Ziel eine solche Größe (eine Flagge ohne Bedingung oder das erledigt eines Orts
   ohne gibt und mit), dann nur diese und sonst nichts aus dem Zustand: keine zweite solche Größe, nicht Raum, Tasche, Blätter, auch keine Flagge aus einer Bedingung.
   Sonst kann der Suchlauf ein erreichbares Ziel übersehen (Fehlbild: falsch „unlösbar“). Eine weitere Größe gehört in eine Bedingung, die wirksam sieht.
   Alles steht im Kontext ctx={wichtig,wirksam,ziel}. */
const zk=(z,ctx)=>JSON.stringify([z.raum,[...z.tasche].filter(g=>!z.flaggen['instrument:'+g]).sort(),Object.keys(z.flaggen).filter(f=>ctx.wirksam.has(f)).sort(),Object.keys(z.erledigt).filter(k=>ctx.wichtig.has(k)).sort(),[...z.blaetter].sort(),!!ctx.ziel(z)]);
/* Gespräch als Folge von Zuständen: Von jedem Knoten aus ist jede sichtbare Antwort ein Zug, danach geht es im selben Gespräch beim nächsten Knoten weiter,
   mit den Flaggen, die die Antwort gesetzt hat. Wissen eines Knotens gilt als gelesen, sobald man ihn besucht. Ergebnis: alle Zustände, in denen das Kind
   das Gespräch an irgendeiner Stelle verlassen kann. */
function gespraechZustaende(z,R,o,b,ctx){
  const c0=WELT.klon(z),r=WELT.ausloesen(c0,R,o.id,b);
  if(r.art!=='gespraech')return[];
  o=WELT.ort(R,z.raum,r.ort); // ein Ort mit leitet führt in das Gespräch eines anderen Orts
  const aus=[],gesehen=new Set(),warte=[[r.knoten,c0]];
  while(warte.length){
    const[kid,c]=warte.pop(),sch=kid+'|'+zk(c,ctx);
    if(gesehen.has(sch))continue;gesehen.add(sch);
    const c1=WELT.klon(c),w=WELT.knoten(c1,R,o.id,kid).wissen;
    if(w)WELT.gelesen(c1,w);
    aus.push(c1);
    for(const{i}of WELT.knoten(c1,R,o.id,kid).optionen){
      const c2=WELT.klon(c1),a=WELT.waehle(c2,R,o.id,kid,i);
      aus.push(c2);
      if(a.weiter)warte.push([a.weiter,c2])}}
  return aus}
/* Alle Folgezustände von z (Schlüssel kz) als Map Schlüssel -> Zustand. erreicht sammelt die Orte, die sich auslösen ließen (nicht gesperrt, nicht unsichtbar).
   Wissen aus einer Reaktion gilt als bis zum Ende gelesen; gesehen und zaehler zählen nicht zum Zustandsschlüssel.
   Wer einen Raum betritt (Ausgang in einen Raum, Reise über die Karte), für den löst die Ansicht sofort den Ort aus eintritt aus:
   Statt des bloßen Raumwechsels zählen dann die Zustände danach (bei einem Gespräch jede Stelle, an der man es verlassen kann).
   Ist der Ort gesperrt, bleibt es beim Raumwechsel. Eine Probe in der Pause zählt nicht als erreicht (nie nennt eine Probe, die nie spielt). Der Startzustand selbst bleibt unberührt, der Ort lässt sich dort ja antippen. */
function schritte(z,kz,R,K,ctx,erreicht,karte){
  const aus=new Map();
  const nimm=c=>{delete c.bekannt;const k=zk(c,ctx),alt=aus.get(k); // bekannt (Fortschritt) lenkt keinen Zug und machte jede Kopie nur größer
    if(alt){if(mehrNeben(alt,c,ctx))aus.set(k,nimmNeben(c,alt,ctx))} // derselbe Schlüssel zweimal: der Stand mit mehr Nebenflaggen zählt
    else if(k!==kz||mehrNeben(z,c,ctx))aus.set(k,c)}; // gleicher Schlüssel wie der Ausgangsstand: nur, wenn ein großes Instrument dazugekommen ist
  const betrete=c=>{
    const id=WELT.eintritt(c,R);
    if(!id)return nimm(c);
    const o=WELT.ort(R,c.raum,id);
    if(o.art==='gespraech'){const g=gespraechZustaende(c,R,o,null,ctx);if(!g.length)return nimm(c);erreicht.add(WELT.key(c.raum,id));return g.forEach(nimm)}
    const c2=WELT.klon(c),r=WELT.ausloesen(c2,R,id);
    if(['gesperrt','unsichtbar'].includes(r.art))return nimm(c);
    erreicht.add(WELT.key(c.raum,id));if(r.wissen)WELT.gelesen(c2,r.wissen);nimm(c2)};
  const probiere=f=>{const c=WELT.klon(z);if(f(c))betrete(c);else nimm(c)}; // f meldet true, wenn ein Raum betreten wurde
  for(const o of R[z.raum].orte)
    for(const b of[null,...(o.mit&&z.tasche.includes(o.mit)?[o.mit]:[])]){
      probiere(c=>{const r=WELT.ausloesen(c,R,o.id,b);if(!['gesperrt','unsichtbar','pause'].includes(r.art))erreicht.add(WELT.key(z.raum,o.id));if(r.art==='raetsel'){const g=WELT.geloest(c,R,o.id);if(g.wissen)WELT.gelesen(c,g.wissen)}if(r.wissen)WELT.gelesen(c,r.wissen);return r.art==='ausgang'});
      if(o.art==='gespraech'||obj(o.leitet))for(const c of gespraechZustaende(z,R,o,b,ctx))nimm(c);
      if(o.art==='ausgang'&&o.ziel==='karte'&&karte)for(const s of Object.keys(karte.stationen))
        probiere(c=>WELT.ausloesen(c,R,o.id,b).art==='karte'&&WELT.reise(c,R,karte,s).ok)}
  for(const a of z.tasche)for(const b of z.tasche)if(a<b)probiere(c=>WELT.kombinieren(c,K,a,b));
  for(const k of K)if(Array.isArray(k.stuecke)&&WELT.teile(k).every(t=>z.tasche.includes(t)))probiere(c=>{WELT.zusammensetzen(c,K,k.id,WELT.loesung(K,k.id));return false}); // ein Zug: richtig gelegt
  return aus}
/* Setzt voraus, dass pruefen keine Fehler meldet (zuerst pruefen, dann loesbar).
   opt: eine Zahl ist die Obergrenze max der Zustände, ein Objekt {max,karte} gibt zusätzlich die Karte an (der Suchlauf reist dann über sie); ohne Angabe gilt max 50000.
   start ist ein Eingang {raum,eingang} oder ein ganzer Spielstand (dann beginnt der Suchlauf dort, zum Beispiel am Anfang eines Akts).
   Mit alle:true liefert das Ergebnis zusätzlich alle erreichten Zustände (je Schlüssel der zuerst gefundene) in alle, damit Tests mehrere Fragen an einem Lauf prüfen.
   Mehr als max Zustände: Fehler, nie ein Ergebnis. nie: Orte, die in keinem erreichten Zustand auslösbar waren.
   sackgassen: Tasche und alle Flaggen (auch die ohne Bedingung) des zuerst gefundenen Zustands je Schlüssel; zwei Wege, die sich nur in solchen Flaggen unterscheiden, erscheinen als eine Sackgasse. */
function loesbar(R,K,start,ziel,opt=50000){
  const an=opt!==null&&typeof opt==='object'?opt:{max:opt},karte=an.karte||null;
  if(an.max!==undefined&&an.max!==null&&!(typeof an.max==='number'&&an.max>=0))throw new Error('loesbar: max muss eine Zahl ab 0 sein');
  const max=an.max==null?50000:an.max;
  if(an.halt!==undefined&&typeof an.halt!=='function')throw new Error('loesbar: halt muss eine Funktion sein');
  const halt=an.halt||null; // halt(z): an diesem Stand endet der Suchlauf (Ende eines Akts; der nächste Akt hat einen eigenen Suchlauf ab einem Stand)
  const orte=Object.entries(R).flatMap(([rid,r])=>r.orte.map(o=>[WELT.key(rid,o.id),o]));
  const wichtig=new Set(orte.filter(([,o])=>o.gibt||o.mit).map(([k])=>k)),erreicht=new Set();
  for(const[rid,r]of Object.entries(R))for(const o of r.orte)if(o.art==='gespraech')
    for(const[kid,n]of Object.entries(o.knoten))n.optionen.forEach((a,i)=>{if(a.gibt&&!(Array.isArray(a.setzt)&&a.setzt.includes('instrument:'+a.gibt)))wichtig.add(WELT.keyAntwort(rid,o.id,kid,i))}); // ein gibt aus einem Gespräch kommt nur einmal; ein geschenktes Instrument (B1) öffnet nichts
  const ctx={wichtig,wirksam:wirksameFlaggen(R),neben:nebenFlaggen(R),ziel};
  if(karte)for(const s of Object.values(karte.stationen||{}))for(const f of Array.isArray(s&&s.braucht)?s.braucht:[])ctx.wirksam.add(f); // eine Station mit braucht lenkt die Reise
  const z0=start&&typeof start==='object'&&start.flaggen?WELT.klon(start):WELT.neu(R,start), // start: Eingang {raum,eingang} oder ein Spielstand (Suchlauf ab einem Akt)
    k0=zk(z0,ctx),zust=new Map([[k0,z0]]),vor=new Map(),warte=[[k0,z0]];
  while(warte.length){
    const[kz,z]=warte.pop();
    if(halt&&halt(z))continue;
    for(const[kc,c]of schritte(z,kz,R,K,ctx,erreicht,karte)){
      if(!vor.has(kc))vor.set(kc,[]);vor.get(kc).push(kz);
      if(!zust.has(kc)){
        if(zust.size>=max)throw new Error('Suchlauf abgebrochen: mehr als '+max+' Zustände');
        zust.set(kc,c);warte.push([kc,c])}
      else if(mehrNeben(zust.get(kc),c,ctx)){const m=nimmNeben(WELT.klon(zust.get(kc)),c,ctx);zust.set(kc,m);warte.push([kc,m])}}} // ein großes Instrument ist dazugekommen: den Schlüssel mit ihm noch einmal durchsuchen
  const gut=new Set(),stapel=[...zust].filter(([,z])=>ziel(z)).map(([k])=>k);
  while(stapel.length){const k=stapel.pop();if(gut.has(k))continue;gut.add(k);for(const v of vor.get(k)||[])stapel.push(v)}
  const sack=new Map();
  for(const[k,z]of zust)if(!gut.has(k)){const t=[...z.tasche].sort(),fl=Object.keys(z.flaggen).sort();sack.set(JSON.stringify([z.raum,t,fl]),{raum:z.raum,tasche:t,flaggen:fl})}
  return{
    loesbar:gut.has(k0),zustaende:zust.size,sackgassen:[...sack.values()],...(an.alle===true?{alle:[...zust.values()]}:{}),
    raeume:[...new Set([...zust.values()].map(z=>z.raum))],
    nie:orte.map(([k])=>k).filter(k=>!erreicht.has(k))}}

module.exports={pruefeAufgabenLauf,pruefen,texte,texteLeer,texteWarte,texteDrinnen,texteGegenstaende,texteHand,saetze,saetzeLeer,saetzeWarte,saetzeDrinnen,saetzeGegenstaende,saetzeHand,loesbar,wirksameFlaggen,nebenFlaggen,SPIELE};
