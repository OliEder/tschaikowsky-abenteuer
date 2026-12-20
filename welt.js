"use strict";
/* Regeln der Spielwelt, ohne DOM, damit alles in Node testbar ist.
   Daten (R = Räume, K = Kombinationen) kommen aus raeume.js.
   Zustand z: {raum, pos, tasche, flaggen, erledigt, blaetter, stufe, gesehen, zaehler}
   Ort-Arten: ansehen | gegenstand | figur | raetsel | ausgang | gespraech | hoeren | versteck
   braucht: Flaggen, die gesetzt sein müssen. mit: Gegenstand, der in der Tasche liegt und angetippt (benutzt) werden muss.
   Eine einmal mit "mit" aufgeschlossene Sperre bleibt offen (der Ort steht dann in erledigt).
   Ein Rätsel-Ort mit "mit" wird erst nach geloest erledigt, die Sperre öffnet sich dort also nicht vorzeitig.
   ausloesen, geloest, kombinieren und hinweis ändern z. Eine Kombination mit flagge setzt diese Flagge, wenn sie gelingt. geloest prüft braucht nicht, das macht ausloesen.
   wirkung wird bei den wiederholbaren Arten (ansehen, figur, ausgang, hoeren) bei jedem Antippen erneut angewendet, ist aber idempotent:
   der Gegenstand gibt kommt nur beim ersten Mal in die Tasche, auch wenn er inzwischen verbraucht wurde.
   Das Ergebnis eines Ausgangs trägt gibt und blatt nicht, die Ansicht vergleicht dafür die Tasche.
   hinweis zählt bei jedem Aufruf die Stufe weiter (außer bei Irrweg und Geständnis), also genau einmal pro Antippen von Pip aufrufen; stufe im Ergebnis zählt ab 0.
   hinweis betrachtet nur den aktuellen Raum. Kombinationshinweise haben Vorrang vor Ort-Hinweisen.
   irre:{text,ort,gestaendnis} an einem Ort mit hinweise: mit Chance 0,2 (zufall), nie auf der letzten Stufe, höchstens einmal je Sperre führt hinweis zu ort (irre:true, ort);
   beim nächsten Aufruf kommt das gestaendnis, wo auch immer Pip dann gefragt wird.
   Ein offener Ort ist ein Ort, der nicht erledigt ist; die Reihenfolge von orte bestimmt, welcher zuerst einen Hinweis bekommt.
   Zurückgegebene lines (auch von kombinieren) und raetsel sind Verweise in die Daten und dürfen nicht verändert werden.
   Reaktionen mit Zustand (ansehen, figur): Hat ein Ort sonst oder Reaktionen als Objekte {id,lines,wissen?,verweis?,wenn?,nicht?}, wählt ausloesen:
   1. Wissen, das noch nicht gelesen ist (Flagge gelernt:<wissen>, gesetzt von gelesen() am Ende des Lesens),
   2. gelernt, aber das Rätsel offen (geklaert:<wissen> fehlt, setzt ein Rätsel mit klaert): die ersten VERWEIS_IMMER Verweise im Spiel immer, danach bei zufall()<VERWEIS_CHANCE,
   3. die nächste noch nicht gezeigte Reaktion, deren wenn und nicht stimmen,
   4. eine allgemeine Antwort aus sonst, zufällig und nie dieselbe wie zuletzt.
   gesehen (je Ort die gezeigten ids) und zaehler ({verweise, zuletzt, dazu je Name ein Zähler aus zaehle}) sind reiner Spielstand und fehlen in alten Ständen; sie werden ergänzt.
   Reaktionen als Listen von Listen (figur) laufen wie bisher reihum.
   Gespräch: ausloesen liefert den Startknoten (start: erster Eintrag, dessen wenn und nicht stimmen). knoten zeigt Zeilen und die sichtbaren Antworten
   (braucht und nicht), waehle wendet eine Antwort an (setzt, gibt; ein gibt kommt je Antwort nur einmal in die Tasche). Die Ansicht merkt sich den Knoten.
   Ein Knoten mit wissen meldet es, bis gelesen() es gesetzt hat; danach zeigt er verweis (sonst seine Zeilen) und wiederholt:true.
   Karte: karteWeg liefert den Linienzug zwischen zwei Stationen, stationVon die Station eines Raums, reise setzt Raum und Position an den Einstieg einer Station. Ein Ausgang mit ziel:'karte' meldet {art:'karte',von} und ändert Raum und Position nicht (gibt, flagge, blatt und klaert gelten schon beim Öffnen).
   Hören-Ort (art hoeren, melodie, lines): setzt gehoert:<melodie> und meldet {art:'hoeren',melodie,erstmals,lines}; lines kommen nur beim ersten Hören dieser Melodie
   (an welchem Ort auch immer). erstmals steuert nur, was die Ansicht zeigt, und ändert keinen Zug im Spiel.
   Probe (probe:{wenn,nicht,pause} an einem Hören-Ort): gespielt wird nur, wenn wenn und nicht gelten; sonst meldet der Ort {art:'pause',ort,melodie,lines:pause}
   und setzt nichts (keine Melodie gehört, keine Flagge, nicht erledigt).
   Ausgang mit akt_ende (und uebergang, Zeilen): beim ersten Durchgehen trägt das Ergebnis akt_ende und lines (die Ansicht zeigt den Abschluss des Akts und tritt dann ein).
   eintritt darf auch einen Hören-Ort auslösen (eine Probe beim Betreten); nach einem Ort, der kein Gespräch ist, fragt die Ansicht eintritt noch einmal (Kette Probe, Gespräch).
   notizbuch(z,KAT) ist eine Ansicht auf Flaggen und Katalog, kein eigener Speicher: Melodien (gehoert, erst mit kennt:<id> samt Namen), Gelerntes (gelernt:<id>) und offene Fragen
   (wenn und nicht des Katalogs); ihre Listen und Noten sind Verweise in den Katalog. Die Flaggen, die nur das Notizbuch liest, zählt pruefung.js nicht als wirksam.
   Versteck (art versteck, lines, sonst, lohn {art instrument|wissen|tipp, id}): der kleine Nussknacker eines Raums. Der erste Fund setzt nuss:<raum> (und instrument:<id> bei einem Instrument)
   und meldet {art:'versteck',lines,lohn,wissen,wiederholt:false}; bei wissen und tipp trägt wissen die id, gelernt:<id> setzt wie sonst gelesen() am Ende des Lesens.
   Wer das Wissen noch nicht gelesen hat, bekommt es beim nächsten Antippen noch einmal. Danach ist der Nussknacker am Fundort fort (sichtbar falsch, ausloesen meldet unsichtbar, B15).
   nussknacker(z,R) zählt {gefunden,gesamt} über die Verstecke aller Räume. notizbuch(z,KAT,R) liefert zusätzlich instrumente (gefundene, in Katalogreihenfolge) und nussknacker;
   ohne R ist gesamt null und gefunden zählt alle nuss:-Flaggen.
   Sichtbarkeit: Ein Ort mit zeige:{wenn,nicht} ist nur sichtbar, solange die Bedingung gilt (sichtbar(z,o)). Die Ansicht blendet einen unsichtbaren Ort aus;
   ausloesen auf ihn ist wirkungslos und meldet {art:'unsichtbar'} (noch vor einer Sperre), hinweis übergeht ihn.
   Auslöser beim Betreten: Ein Raum mit eintritt:[{wenn,nicht,ort}] nennt Orte, die die Ansicht beim Betreten des Raums (auch beim Laden eines Spielstands) sofort auslöst.
   eintritt(z,R) liefert die id aus der ersten Regel, deren Bedingung gilt und deren Ort sichtbar ist, sonst null; der Zustand bleibt unverändert.
   Leere Klicks: leer(z,L,raum,zufall) wählt aus L.allgemein und L[raum] (L ist LEER aus raeume.js) eine Antwort {art:'leerklick',lines}, nie dieselbe zweimal hintereinander
   (gemerkt in zaehler.zuletzt.leer, auch über Raumwechsel hinweg; gibt es nur eine, wiederholt sie sich). Vor der Flagge PIP (pip_da) kommen nur Antworten ohne Pip-Zeile.
   Hilfe kostet Aufwand: zaehler.fortschritt zählt neue Handlungen, bekannt merkt sich, was schon zählte (Schlüssel o:<raum.ort> erstes Antippen eines sichtbaren Orts,
   auch gesperrt; r:<raum> erstes Betreten über Ausgang oder Reise; w:<wissen> fertig gelesen; g:<raum.ort>:<knoten> Gespräch mit diesem Startknoten begonnen;
   f:<gegenstand> und b:<blatt> ein Fund, gleich ob aus Ort, Rätsel, Gespräch oder Kombination). Beides ist reiner Spielstand, fehlt in alten Ständen und beginnt dann bei 0.
   hinweis(z,R,K,zufall,warte): Die erste Stufe einer Hinweisreihe kommt immer. Eine höhere Stufe nur, wenn fortschritt seit der letzten Steigerung dieser Reihe
   gestiegen ist (Marke in z.stufe['f:'+Reihe]; ein alter Stand ohne Marke darf steigern), wenn neuesMoeglich(z,R) nichts Neues mehr findet (wer alles
   erkundet hat, bekommt trotzdem Hilfe) oder wenn die Reihe zu einer Kombination mit ohneAufwand:true gehört (eine Bedienhilfe, kein Rätsel). Sonst meldet hinweis {text,stufe,wartet:true} mit einem Satz aus warte
   (PIP_WARTE aus raeume.js, nie zweimal derselbe hintereinander, gemerkt in zaehler.zuletzt.warte) oder ohne Vorrat mit der zuletzt gegebenen Stufe; die Stufe bleibt.
   Die letzte Stufe darf Pip ohne neue Handlung wiederholen. Der Irrweg ist nur bei einer echten Steigerung möglich, das Geständnis kommt immer.
   Der Suchlauf kennt hinweis, fortschritt und bekannt nicht (sie stehen nicht im Zustandsschlüssel).
   Umleitung: Ein Ort mit leitet:{wenn,nicht,ort,knoten} führt, solange die Bedingung gilt, in den Knoten knoten des Gesprächs ort im selben Raum
   ({art:'gespraech',ort,knoten,von}); das geht vor der Sperre und erledigt den Ort nicht.
   Hören-Ort mit nennt:true setzt zusätzlich kennt:<melodie> (dort erfährt das Kind den Namen).
   Reaktion mit immer:true kommt bei jedem Antippen, solange ihre Bedingung gilt; spielt:<melodie> steht dann im Ergebnis (die Ansicht spielt die Klavierfassung).
   Rätsel benennen (am Notenpult): raetsel:{benennen:<melodie>,nachhoeren,wissen,summen,vorspielen,frage,nochmal:{text,lines},spaeter:{text,lines},vergleich:{<melodie>:lines},falsch}.
   pult(z,R,id,KAT) beschreibt die Schritte (summen, vorspielen, frage mit den Namen, die das Kind kennt, dazu nochmal und spaeter), benenne(z,R,id,KAT,antwort)
   wertet aus: nochmal, spaeter und falsch ändern nichts, richtig wirkt wie geloest. geloest löst ein Rätsel benennen nur mit kennt:<melodie> und meldet wissen.
   Blätter aus Stücken (Kombination mit stuecke): kombinieren öffnet das Zusammensetzen (zusammensetzen:<id>), zusammensetzen(z,K,id,lage) prüft Reihenfolge und Drehung
   (lageRichtig), auslage liefert eine nie gelöste Ausgangslage, loesung die richtige Lage (für Tests und den Suchlauf, der das Zusammensetzen als einen Zug zählt).
   gegenstand(z,G,K,KAT,id): die Ansicht eines Gegenstands aus der Leiste (Sätze, Noten eines Stücks oder Blatts, Summen nach dem Zeigen).
   Gegenstand- oder Rätsel-Ort mit nachFund:[{hat,ohne,wenn,nicht,setzt,lines}]: Passen nach dem Fund Tasche und Flaggen, kommen lines an die Zeilen des Funds
   (zweites Stück eines Blatts, erste Erklärung der Tasche). Eine Antwort oder Reaktion mit akt_ende:<n> meldet es im Ergebnis (Ende eines Akts).
   Ein Versteck, das ein Instrument schenkt, meldet beim ersten Fund zeigt:'notizbuch:instrumente' (die Ansicht zeigt das Notizbuch dort oder lässt den Knopf leuchten).
   Ein Gesprächsknoten mit leuchtet:['pip'|'notizbuch'|'karte'] meldet es in knoten (die Ansicht lässt diese Knöpfe einmal aufleuchten).
   Ebenso meldet knoten takt:{melodie,fassung} (die Ansicht spielt die Melodie in dieser Fassung, später mit dem Taktspiel) und zeigt:'notizbuch:instrumente' (nach einem Geschenk). Rat eines Gesprächspartners: ratGeben.
   Hand und Tasche (K23): z.hand, nimm, zurueck, ausloesen benutzt die Hand; nimmt:true behält den Gegenstand; taschenInhalt und notenblaetter für die Ansicht.
   Rätsel „Reihenfolge“ (Bildkarten): karten, lege (siehe dort).
   Tippfläche: Ein Ort kann flaeche:[[x1,y1,x2,y2],…] tragen (ein bis vier Rechtecke der Szene); x,y bleiben Laufziel und Ankerpunkt und liegen in einem davon.
   Regel für die Ansicht: andere Orte gehen vor. Liegt die Tippstelle eines anderen Orts in der Fläche, löst ein Tipp dort den anderen Ort aus.
   welt.js liest flaeche nicht; die Prüfung (Form, keine überdeckten Flächen, kein Ort unerreichbar) steht in pruefung.js.
   Stadtplan in der Leiste: karteHier(R,z) liefert den sichtbaren Ausgang mit ziel:'karte' des aktuellen Raums (gleich ob braucht erfüllt ist) oder null.
   Draußen ruft die Ansicht damit ausloesen auf: Der Tipp auf den Plan tut genau dasselbe wie der Ausgang (die Sperre prüft ausloesen). Drinnen (null) liefert
   karteDrinnen(z,V,zufall) einen Satz aus V (KARTE_DRINNEN aus raeume.js) als {art:'drinnen',lines}, nie zweimal denselben hintereinander (gemerkt in
   zaehler.zuletzt.drinnen); Sätze von Pip erst ab pip_da. Zählt weder als Fortschritt noch als Hilfe; Regeln und Suchlauf kennen beides nicht.
   Alte Spielstände: migriere(z) ergänzt beim Laden, was ein Stand aus der Zeit vor der Anfangsszene, dem Zehn-Uhr-Tor oder der Anlaufstelle braucht (siehe dort).
   Prüfung der Daten und Suchlauf stehen in pruefung.js (nur für Tests, nicht im Browser). */
const WELT=(()=>{
  const VERWEIS_IMMER=3,VERWEIS_CHANCE=0.5,PIP='pip_da'; // PIP: ab dieser Flagge ist Pip dabei (leere Klicks)
  const ANFANG={raum:'foyer',flaggen:['kennt_tsch','hat_karte','pip_da','nb_da','blatt_geklaut','kennt_ballett','gelernt:anfang','gelernt:christbaummarkt'],gibt:'karte'}; // Raum, Flaggen, gelesenes Wissen und Gabe der Anfangsszene (migriere)
  const TOR={flagge:'zehn_uhr',fund:'markt.stand'}; // Zehn-Uhr-Tor: die Flagge und der Ort, dessen Fund sie setzt (migriere)
  const TUER={ort:'buero.tuer',gegenstand:'schluessel'};
  const UEBERGANG={ort:'foyer.zuschauerraum',flagge:'akt1_ende',drinnen:'gehoert:ouverture',alt:'foyer.probensaal'}; // K30: die blau-goldene Tür ist der Übergang in Akt 2 (vorher ein Ansehen-Ort; in K28 die Rundbogentür) // der Schlüssel bleibt seit K23 in der Tür (nimmt)
  const PLAKAT={alt:'theater_aussen.plakat2',orte:['plakatwand.plakat','plakatwand.fetzen'],flaggen:['plakat_ab','plakat_frage'],gibt:'plakat'}; // B11: die alte Frage am losen Plakat und was der neue Ablauf dafür setzt (migriere)
  const BLATT1={gegenstand:'notenblatt',ganz:'blatt_ganz',gespielt:'klavier_gespielt',gezeigt:'tsch_blatt1',benannt:'blatt1_benannt',blatt:'b1',pult:'arbeitszimmer.notenpult',melodie:'walzer'}; // erstes Blatt: Kombination, Klavier (alt), Anlaufstelle und Pult (migriere)
  const key=(raum,id)=>raum+'.'+id;
  const einfach=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
  const eigen=(o,k)=>Object.prototype.hasOwnProperty.call(o,k); // kein Object.hasOwn: ältere iPads
  const klon=z=>JSON.parse(JSON.stringify(z));
  const raumVon=(R,raum)=>{if(!R[raum])throw new Error('Raum fehlt: '+raum);return R[raum]};
  const eingang=(R,raum,e)=>{const p=raumVon(R,raum).eingaenge[e];if(!p)throw new Error('Eingang fehlt: '+key(raum,e));return p.slice()};
  const neu=(R,start)=>({raum:start.raum,pos:eingang(R,start.raum,start.eingang),tasche:[],hand:null,flaggen:{},erledigt:{},blaetter:[],stufe:{},gesehen:{},zaehler:{verweise:0,zuletzt:{}}});
  /* Maßstab der Figuren auf der Höhe y im Raum (B19): mit tiefe linear zwischen massUnten bei yUnten und massOben bei yOben (außerhalb begrenzt), sonst der massstab des Raums (Standard 1) */
  function massstabBei(R,raum,y){
    const r=raumVon(R,raum),t=r.tiefe,m=Number.isFinite(r.massstab)?r.massstab:1;
    if(!einfach(t))return m;
    const f=Math.max(0,Math.min(1,(t.yUnten-y)/(t.yUnten-t.yOben)));return t.massUnten+(t.massOben-t.massUnten)*f}
  const ort=(R,raum,id)=>{const o=raumVon(R,raum).orte.find(x=>x.id===id);if(!o)throw new Error('Ort fehlt: '+key(raum,id));return o};
  /* Bedingung aus wenn (alle gesetzt) und nicht (keine gesetzt); fehlende Listen gelten als erfüllt */
  /* Freigabe-Schnitt (K31): z.frei ist der letzte freigegebene Akt (WELT.freigabe setzt ihn beim Laden aus AKTE; fehlt er, ist alles frei: Tests, Suchlauf, Entwurf).
     Alles, was akt:n trägt (ein Ort, eine Bedingung in zeige, probe oder eintritt, eine Station), gibt es erst, wenn Akt n freigegeben ist. So bleibt ein späterer Akt
     auch in alten Räumen unsichtbar, gleich welche Flaggen ein Stand schon trägt. */
  const frei=(z,x)=>!(einfach(x)&&Number.isInteger(x.akt)&&Number.isInteger(z.frei)&&x.akt>z.frei);
  function freigabe(z,AKTE,opt={}){
    if(opt.entwurf===true){delete z.frei;return z}
    let n=0;for(const a of Array.isArray(AKTE)?AKTE:[]){if(einfach(a)&&a.freigegeben===true&&a.akt===n+1)n=a.akt;else break}
    z.frei=n;return z}
  const gilt=(z,b)=>frei(z,b)&&(b.wenn||[]).every(f=>z.flaggen[f])&&!(b.nicht||[]).some(f=>z.flaggen[f]);
  /* B15 (K32): Ein gefundener Nussknacker (nuss:<raum>, Instrument erhalten oder Wissen gelesen) ist am Fundort fort. raum: der Raum des Orts (Standard der aktuelle). */
  const nussFort=(z,o,raum)=>{const l=einfach(o.lohn)?o.lohn:{};return!!z.flaggen['nuss:'+raum]&&(l.art==='instrument'||!!z.flaggen['gelernt:'+l.id])};
  const sichtbar=(z,o,raum=z.raum)=>frei(z,o)&&(!einfach(o.zeige)||gilt(z,o.zeige))&&!(o.art==='versteck'&&nussFort(z,o,raum));
  /* Versteckte Orte (B8, K32): Nussknacker (art versteck) und Orte mit versteckt:true. Die Ansicht zeigt sie nie an (kein Tippkreis, keine Fläche bei „Tippstellen zeigen“,
     nicht in der Tastaturfolge); antippen lassen sie sich trotzdem. */
  const versteckt=o=>!!o&&(o.art==='versteck'||o.versteckt===true);
  /* Lage einer Figur je Zustand (B14, K32): die erste Zeile aus figurBei, deren wenn und nicht gelten, gibt {x,y} und optional bis (die Figur ist unterhalb von bis verdeckt,
     z. B. hinter einem Tresen); sonst {x,y} des Orts. Laufziel und Ankerpunkt bleiben x und y des Orts nur, wenn keine Zeile gilt. */
  const figurLage=(z,o)=>{const b=(Array.isArray(o.figurBei)?o.figurBei:[]).find(e=>einfach(e)&&gilt(z,e));return b?{x:b.x,y:b.y,...(Number.isFinite(b.bis)?{bis:b.bis}:{})}:{x:o.x,y:o.y}};
  const fehlt=(z,o,k,benutzt)=>{
    const f=(o.braucht||[]).filter(n=>!z.flaggen[n]);
    if(o.mit&&!z.erledigt[k]&&!z.flaggen['abgelegt:'+k]&&!(benutzt===o.mit&&z.tasche.includes(o.mit)))f.push(o.mit); // abgelegt: mit nimmt schon abgegeben
    return f};

  /* Alle gesprochenen Zeilen ("X|Text") eines Orts beziehungsweise einer Kombination */
  const zeilenVon=o=>[o.sperrgrund,...(o.lines||[]),...(o.nach||[]),...(o.hinweise||[]),einfach(o.irre)&&o.irre.text,einfach(o.irre)&&o.irre.gestaendnis,...zeilenDirigieren(o.raetsel),...(einfach(o.raetsel)&&o.raetsel.zuordnen?[...(o.raetsel.frage||[]),...(o.raetsel.falsch||[])]:[]),...(o.reaktionen||[]).flatMap(r=>Array.isArray(r)?r:[...(r.lines||[]),...(r.verweis||[])]),...(o.sonst||[]).flat(),...Object.values(einfach(o.knoten)?o.knoten:{}).filter(einfach).flatMap(n=>[...(n.lines||[]),...(n.verweis||[])]),o.raetsel&&o.raetsel.why,o.raetsel&&o.raetsel.intro,...zeilenBenennen(o.raetsel),...(einfach(o.raetsel)&&o.raetsel.reihenfolge?[...(o.raetsel.frage||[]),...(o.raetsel.falsch||[])]:[]),
    ...(Array.isArray(o.nachFund)?o.nachFund:[]).filter(einfach).flatMap(e=>e.lines||[]),...(einfach(o.probe)&&Array.isArray(o.probe.pause)?o.probe.pause:[]),...(Array.isArray(o.uebergang)?o.uebergang:[]),...Object.values(einfach(o.spielsaetze)?o.spielsaetze:{}).filter(Array.isArray).flat(),...(einfach(o.rat)&&Array.isArray(o.rat.reihen)?o.rat.reihen:[]).filter(einfach).flatMap(r=>r.hinweise||[])].filter(Boolean);
  /* Zeilen eines Dirigentenpults */
  const zeilenDirigieren=q=>{
    if(!einfach(q)||!q.dirigieren)return[];
    const L=x=>Array.isArray(x)?x:[],rm=einfach(q.rueckmeldung)?q.rueckmeldung:{},T=einfach(rm.tempo)?rm.tempo:{},V=einfach(rm.laut)?rm.laut:{};
    return[...L(q.durchgaenge).filter(einfach).flatMap(d=>[...L(d.auftrag),...L(d.geschafft)]),...L(T.zu_langsam),...L(T.zu_schnell),...L(V.zu_leise),...L(V.zu_laut)]};
  /* Zeilen eines Rätsels benennen (am Notenpult) */
  const zeilenBenennen=q=>{
    if(!einfach(q)||!q.benennen)return[];
    const L=x=>Array.isArray(x)?x:[],T=x=>einfach(x)?L(x.lines):[];
    return[...L(q.summen),...L(q.vorspielen),...L(q.frage),...T(q.nochmal),...T(q.spaeter),...Object.values(einfach(q.vergleich)?q.vergleich:{}).flatMap(L),...L(q.falsch)]};
  const zeilenKombi=k=>[...(k.lines||[]),...(k.hinweise||[])];
  /* Vorrat der leeren Klicks: L.allgemein und L[raum] (die Reihenfolge des Vorrats in leer), ohne raum alle Räume */
  const vorrat=(L,raum)=>{
    if(!einfach(L))return[];
    const liste=k=>eigen(L,k)&&Array.isArray(L[k])?L[k]:[];
    return raum===undefined?Object.keys(L).flatMap(liste):[...liste('allgemein'),...(raum==='allgemein'?[]:liste(raum))]};
  const zeilenLeer=(L,raum)=>vorrat(L,raum).flat();

  /* Zeilen nach einem Fund (Gegenstand oder gelöstes Rätsel): nachFund:[{hat,ohne,wenn,nicht,setzt,lines}] hängt lines an, wenn nach dem Fund alle Gegenstände
     aus hat und keiner aus ohne in der Tasche liegen und die Flaggen passen; setzt Flaggen (zum Beispiel: nur einmal). Gibt die Zeilen der Daten zurück, wenn nichts dazukommt. */
  function mitNachFund(z,o,lines){
    const dazu=[];
    for(const e of Array.isArray(o.nachFund)?o.nachFund:[])if(einfach(e)&&gilt(z,e)&&(e.hat||[]).every(g=>z.tasche.includes(g))&&!(e.ohne||[]).some(g=>z.tasche.includes(g))){dazu.push(...(e.lines||[]));for(const f of e.setzt||[])z.flaggen[f]=true}
    return dazu.length?[...lines,...dazu]:lines}
  /* Wirkungen eines erfolgreich ausgelösten Orts */
  function wirkung(z,raum,o){
    if(o.gibt&&!z.erledigt[key(raum,o.id)]&&!z.tasche.includes(o.gibt))z.tasche.push(o.gibt);
    if(o.flagge)z.flaggen[o.flagge]=true;
    if(o.art==='hoeren'&&o.melodie){z.flaggen['gehoert:'+o.melodie]=true;if(o.nennt===true)z.flaggen['kennt:'+o.melodie]=true}
    if(o.blatt&&!z.blaetter.includes(o.blatt))z.blaetter.push(o.blatt);
    for(const w of o.klaert||[])z.flaggen['geklaert:'+w]=true;
    z.erledigt[key(raum,o.id)]=true}

  /* Reaktionen mit Zustand. Alte oder beschädigte Stände ohne gesehen und zaehler werden ergänzt. */
  const zustand=o=>Array.isArray(o.sonst)||(Array.isArray(o.reaktionen)&&o.reaktionen.some(einfach));
  const merke=z=>{
    if(!einfach(z.gesehen))z.gesehen={};
    if(!einfach(z.zaehler))z.zaehler={};
    if(!Number.isFinite(z.zaehler.verweise))z.zaehler.verweise=0;
    if(!einfach(z.zaehler.zuletzt))z.zaehler.zuletzt={}};
  const antwort=(art,lines,reaktion=null,wissen=null,verweis=false)=>({art,lines,reaktion,wissen,verweis});
  /* Zufällige allgemeine Antwort, nie dieselbe wie zuletzt (gibt es nur eine, wiederholt sie sich) */
  function allgemein(z,k,o,art,zufall){
    const S=Array.isArray(o.sonst)?o.sonst:[];
    if(!S.length)return antwort(art,[]);
    const m=z.zaehler.zuletzt,last=Number.isInteger(m[k])&&m[k]<S.length?m[k]:-1,wahl=last>=0&&S.length>1?S.length-1:S.length;
    let i=Math.min(Math.floor(zufall()*wahl),wahl-1);
    if(wahl<S.length&&i>=last)i++;
    m[k]=i;return antwort(art,S[i])}
  function reagiere(z,raum,o,zufall){
    merke(z);
    const k=key(raum,o.id),art=o.art==='figur'?'figur':'ansehen',gelernt=r=>z.flaggen['gelernt:'+r.wissen];
    const da=(Array.isArray(o.reaktionen)?o.reaktionen:[]).filter(r=>einfach(r)&&gilt(z,r));
    if(!Array.isArray(z.gesehen[k]))z.gesehen[k]=[];
    const g=z.gesehen[k],zeige=r=>{if(!g.includes(r.id))g.push(r.id);const a=antwort(art,r.lines,r.id,r.wissen||null);if(r.spielt)a.spielt=r.spielt;if(Number.isInteger(r.akt_ende))a.akt_ende=r.akt_ende;return a};
    const offen=da.find(r=>r.wissen&&!gelernt(r));
    if(offen)return zeige(offen);
    const wartet=da.find(r=>r.wissen&&r.verweis&&gelernt(r)&&!z.flaggen['geklaert:'+r.wissen]);
    if(wartet){
      if(z.zaehler.verweise<VERWEIS_IMMER||zufall()<VERWEIS_CHANCE){z.zaehler.verweise++;return antwort(art,wartet.verweis,null,null,true)}
      return allgemein(z,k,o,art,zufall)}
    const neue=da.find(r=>r.immer===true||!g.includes(r.id));
    return neue?zeige(neue):allgemein(z,k,o,art,zufall)}
  /* Gespräche */
  const antwortDa=(z,a)=>gilt(z,{wenn:a.braucht,nicht:a.nicht});
  const startKnoten=(z,o)=>(o.start.find(s=>gilt(z,s))||{}).knoten;
  const knotenVon=(o,kid)=>einfach(o.knoten)&&eigen(o.knoten,kid)?o.knoten[kid]:null;
  const keyAntwort=(raum,id,kid,i)=>key(raum,id)+':'+kid+':'+i;
  /* Schon gestellte Fragen (B4, K32): Ein Knoten gilt als gehört, sobald das Kind darin eine Antwort wählt (gesehen[raum.ort] enthält 'k:<knoten>').
     Eine Antwort ist ausgeschöpft, wenn sie nichts Neues setzt oder gibt, kein Akt endet, sie nicht immer:true trägt (Wiederhol-Wunsch) und ihr Zielknoten gehört ist,
     sein Wissen gelesen, ohne takt und vorspiel, und jede seiner Antworten wieder ausgeschöpft ist (ein Abschied mit ende, der Weg zurück zu einem Startknoten und ein
     Knoten auf dem eigenen Weg zählen als ausgeschöpft). knoten() lässt ausgeschöpfte Fragen weg: Abschiede und der Weg zurück zum Startknoten bleiben immer;
     bliebe gar nichts übrig (auch kein Abschied), bleibt die erste der Form halber; sonst verschwindet jede erledigte Frage (Entscheidung 18.12.2026, Grundregel 5; Durchsicht 19.12.2026).
     Die Fragen ändern keinen Zustand, darum ändert das weder Suchlauf noch Fortschritt.
     Ein Gespräch beginnt nach dem Schluss nicht wieder bei der Begrüßung: Eine Antwort, die zum Start-Knoten zurückführen würde, ist ein Schluss (ende:true; pruefung.js lehnt den Rückweg ab).
     Ein Start-Knoten mit verweis (und ohne wissen) spricht beim nächsten Ansprechen, nachdem das Kind darin eine Antwort gewählt hat, den verweis statt seiner Zeilen: eine kurze, neutrale Anrede. */
  const gehoertK=(z,id,kid)=>einfach(z.gesehen)&&Array.isArray(z.gesehen[key(z.raum,id)])&&z.gesehen[key(z.raum,id)].includes('k:'+kid);
  const startKnotenVon=o=>new Set((Array.isArray(o.start)?o.start:[]).map(s=>s&&s.knoten));
  function ausgeschoepft(z,o,id,kid,i,a,starts,weg){
    if(a.immer===true||Number.isInteger(a.akt_ende))return false;
    if((a.setzt||[]).some(f=>!z.flaggen[f]))return false;
    if(a.gibt&&!z.erledigt[keyAntwort(z.raum,id,kid,i)])return false;
    if(!a.weiter||starts.has(a.weiter)||weg.has(a.weiter))return true;
    const n=knotenVon(o,a.weiter);
    if(!n||!gehoertK(z,id,a.weiter))return false;
    if((n.wissen&&!z.flaggen['gelernt:'+n.wissen])||n.takt||n.vorspiel)return false;
    const w=new Set(weg).add(a.weiter);
    return n.optionen.every((b,j)=>!antwortDa(z,b)||ausgeschoepft(z,o,id,a.weiter,j,b,starts,w))}
  function offeneAntworten(z,o,id,kid,n){
    const starts=startKnotenVon(o),da=n.optionen.map((a,i)=>[a,i]).filter(([a])=>antwortDa(z,a));
    const frage=a=>!!a.weiter&&!starts.has(a.weiter),weg=new Set([kid]);
    const raus=new Set(da.filter(([a,i])=>frage(a)&&ausgeschoepft(z,o,id,kid,i,a,starts,weg)).map(([,i])=>i));
    const rest=da.filter(([,i])=>!raus.has(i));
    if(raus.size&&!rest.length){const erste=da.find(([,i])=>raus.has(i));rest.push(erste);rest.sort((x,y)=>x[1]-y[1])}
    return rest.map(([a,i])=>({i,text:a.text,...(Number.isInteger(a.akt_ende)?{akt_ende:a.akt_ende}:{})}))} // akt_ende (K31): die Ansicht entscheidet vor dem Wählen, ob der nächste Akt freigegeben ist
  function knoten(z,R,id,kid){
    const o=ort(R,z.raum,id),n=knotenVon(o,kid);
    if(!n)throw new Error('Knoten fehlt: '+key(z.raum,id)+'.'+kid);
    const bekannt=(!!n.wissen&&!!z.flaggen['gelernt:'+n.wissen])||(!n.wissen&&Array.isArray(n.verweis)&&startKnotenVon(o).has(kid)&&gehoertK(z,id,kid)); // Wissen gelesen, oder die Anrede eines Start-Knotens, auf die das Kind schon geantwortet hat
    return{art:'knoten',id:kid,lines:bekannt&&n.verweis?n.verweis:n.lines,wissen:bekannt?null:n.wissen||null,wiederholt:bekannt,
      optionen:offeneAntworten(z,o,id,kid,n),...(Array.isArray(n.leuchtet)?{leuchtet:n.leuchtet}:{}),
      ...(einfach(n.takt)?{takt:n.takt}:{}),...(einfach(n.vorspiel)?{vorspiel:n.vorspiel}:{}),...(typeof n.zeigt==='string'?{zeigt:n.zeigt}:{})}}
  function waehle(z,R,id,kid,i){
    const n=knotenVon(ort(R,z.raum,id),kid),a=n&&Number.isInteger(i)?n.optionen[i]:null;
    if(!a||!antwortDa(z,a))return{ok:false};
    merke(z);const gk=key(z.raum,id);if(!Array.isArray(z.gesehen[gk]))z.gesehen[gk]=[];if(!z.gesehen[gk].includes('k:'+kid))z.gesehen[gk].push('k:'+kid); // der Knoten ist gehört (B4)
    for(const f of a.setzt||[])z.flaggen[f]=true;
    const k=keyAntwort(z.raum,id,kid,i);
    if(a.gibt&&!z.erledigt[k]&&!z.tasche.includes(a.gibt)){z.tasche.push(a.gibt);neuGetan(z,'f:'+a.gibt)}
    if(a.gibt)z.erledigt[k]=true;
    return{ok:true,weiter:a.weiter||null,ende:!!a.ende,...(Number.isInteger(a.akt_ende)?{akt_ende:a.akt_ende}:{})}} // akt_ende: hier endet ein Akt (die Ansicht zeigt den Abschluss)
  /* Das Kind hat das Wissen bis zum Ende gelesen (die Ansicht ruft das nach der letzten Zeile auf). */
  const gelesen=(z,wissen)=>{z.flaggen['gelernt:'+wissen]=true;neuGetan(z,'w:'+wissen)};
  /* Zähler im Spielstand (zaehler); fehlende oder kaputte Werte beginnen bei 0 */
  const zaehle=(z,name)=>{merke(z);z.zaehler[name]=(Number.isFinite(z.zaehler[name])?z.zaehler[name]:0)+1;return z.zaehler[name]};
  /* Fortschritt: eine neue Handlung zählt einmal (Schlüssel in bekannt), fehlende oder kaputte Werte beginnen bei 0 */
  const fortschritt=z=>einfach(z.zaehler)&&Number.isFinite(z.zaehler.fortschritt)?z.zaehler.fortschritt:0;
  function neuGetan(z,s){
    if(!einfach(z.bekannt))z.bekannt={};
    if(z.bekannt[s])return;
    merke(z);z.bekannt[s]=true;z.zaehler.fortschritt=fortschritt(z)+1}
  /* Funde: was seit vorher neu in Tasche oder Blättern liegt */
  const funde=(z,tasche,blaetter)=>{
    for(const g of z.tasche)if(!tasche.includes(g))neuGetan(z,'f:'+g);
    for(const b of z.blaetter)if(!blaetter.includes(b))neuGetan(z,'b:'+b)};
  /* Notizbuch: eine Ansicht auf Flaggen und Katalog, kein eigener Speicher.
     Klänge gehören an ihren Ort (Entwurf Klangwerkstatt, Auftraggeber 16.12.2026): Je Melodie liefert das Notizbuch nur das Notenbild (takt, noten) und
     summen (Weg der Summen-Fassung, ohne audio/ und .mp3), keinen ausschnitt und keine Fassung eines Orts (Drehorgel, Spieluhr, Klavier, Orchester).
     Ist die Melodie gehört und benannt (kennt), nennt spielbarMit die gesammelten Melodieinstrumente (art melodie) und mittippenMit das gesammelte
     Schlagwerk (art schlag), je [{id,name}]; gesammelt heißt instrument:<id>. Ein Instrument mit ort (das Klavier bei Tschaikowski) bleibt dort und fehlt im Notizbuch. */
  function notizbuch(z,KAT,R){
    const f=n=>!!z.flaggen[n],ok=x=>(x.wenn||[]).every(f)&&!(x.nicht||[]).some(f);
    const gesammelt=art=>Object.entries(KAT.instrumente||{}).filter(([id,i])=>einfach(i)&&i.art===art&&!i.ort&&f('instrument:'+id)).map(([id,i])=>({id,name:i.name}));
    const melodien=Object.entries(KAT.melodien||{}).filter(([id])=>f('gehoert:'+id)).map(([id,m])=>{
      const benannt=f('kennt:'+id);
      return{id,name:benannt?m.name:null,titel:benannt?m.name:'Eine Melodie '+(m.fundort||'unterwegs'),summen:m.summen,takt:m.takt,noten:m.noten,
        spielbarMit:benannt?gesammelt('melodie'):[],mittippenMit:benannt?gesammelt('schlag'):[]}});
    const gelernt=Object.entries(KAT.wissen||{}).filter(([id])=>f('gelernt:'+id)).map(([id,w])=>({id,text:w.text,zusatz:!!w.zusatz,tipp:!!w.tipp}));
    const fragen=(KAT.fragen||[]).filter(ok).map(q=>({id:q.id,text:q.text}));
    const instrumente=Object.entries(KAT.instrumente||{}).filter(([id,i])=>f('instrument:'+id)&&!(einfach(i)&&i.ort)).map(([id,i])=>({id,name:i.name,familie:i.familie,art:i.art||null,bild:i.bild,text:i.text,klang:i.klang||null}));
    return{melodien,gelernt,fragen,instrumente,nussknacker:R?nussknacker(z,R):{gefunden:Object.keys(z.flaggen).filter(n=>n.startsWith('nuss:')&&z.flaggen[n]).length,gesamt:null}}}
  /* Aufgabenbuch (B16, K33): aufgaben(z,R,K,KAT,AKTE,{entwurf,alle}) ist eine Ansicht auf den Stand wie notizbuch, kein Speicher. Es zählen nur freigegebene Akte
     (mit entwurf:true auch die übrigen, für die Entwicklung; mit alle:true auch noch unbekannte Aufgaben, für die Prüfung).
     haupt: [{id,akt,text,status:'offen'|'erledigt',teil?:{hat,von},ende?}] in der Reihenfolge von KAT.aufgaben.haupt; nur Aufgaben, die bekannt oder erledigt sind.
       Ein Eintrag mit blatt ergibt die Schritte <blatt>_finden (teil: gefundene Stücke, die Stücke aus KOMBI), _zusammen (Flagge der Kombination), _zeigen (braucht des
       Notenpults) und _benennen (flagge des Notenpults); jeder Schritt wird mit dem vorigen erledigten bekannt, der erste mit bekannt.
     neben: {nussknacker,instrumente,stuecke}, je {gefunden,vorhanden,je:{<akt>:{gefunden,vorhanden}},liste}; vorhanden zählt, was es in den Räumen der Akte gibt
       (AKTE[i].raeume): Verstecke; Instrumente aus Verstecken, Antworten (setzt instrument:<id>) und Gegenständen mit instrument; Melodien der Hören-Orte.
     fortschritt: {anteil (0 bis 1), haupt:{erledigt,gesamt}, gewichte}: gewichteter Anteil aus allen Hauptaufgaben der Akte (auch noch unbekannten) und den drei Nebenaufgaben. */
  function aufgaben(z,R,K,KAT,AKTE,opt={}){
    const A=einfach(KAT.aufgaben)?KAT.aufgaben:{},f=n=>!!z.flaggen[n],alle=l=>(Array.isArray(l)?l:[]).every(f);
    const akte=(Array.isArray(AKTE)?AKTE:[]).filter(a=>einfach(a)&&(a.freigegeben===true||opt.entwurf===true)),nr=new Set(akte.map(a=>a.akt));
    const M=einfach(A.muster)?A.muster:{},fuell=(t,akk,gen)=>String(t||'').replace('{akk}',akk).replace('{gen}',gen);
    const pultVon=b=>{for(const r of Object.values(R))for(const o of r.orte||[])if(o.blatt===b)return o;return null};
    const schritte=e=>{
      if(!e.blatt)return[{id:e.id,akt:e.akt,text:e.text,bekannt:alle(e.bekannt),erledigt:alle(e.erledigt),...(e.ende===true?{ende:true}:{})}];
      const p=pultVon(e.blatt),mel=p&&einfach(p.raetsel)?p.raetsel.benennen:null,k=(K||[]).find(x=>x.melodie===mel)||{},st=(k.stuecke||[]).map(x=>x.gegenstand);
      const gezeigt=(p.braucht||[])[0],benannt=p.flagge,ganz=k.flagge,m=(KAT.melodien||{})[mel]||{};
      const name=f(benannt)&&m.name?'„'+m.name+'“':null,akk=name?'das Notenblatt '+name:'das '+e.ordnung+' Notenblatt',gen=name?'des Notenblatts '+name:'des '+e.ordnung+'n Notenblatts';
      const von=st.length,hat=f(ganz)||f(benannt)?von:st.filter(g=>z.tasche.includes(g)||z.hand===g).length;
      const fertig=[hat===von,f(ganz),f(gezeigt),f(benannt)],bek=[alle(e.bekannt),fertig[0],fertig[1],fertig[2]];
      return['finden','zusammen','zeigen','benennen'].map((s,i)=>({id:e.blatt+'_'+s,akt:e.akt,text:fuell(M[s],akk,gen),bekannt:bek[i]||fertig[i],erledigt:fertig[i],...(i===0?{teil:{hat,von}}:{})}))};
    const alleHaupt=(Array.isArray(A.haupt)?A.haupt:[]).filter(e=>einfach(e)&&nr.has(e.akt)).flatMap(schritte);
    const haupt=alleHaupt.filter(x=>opt.alle===true||x.bekannt||x.erledigt).map(({bekannt,erledigt,...x})=>({...x,status:erledigt?'erledigt':'offen'}));
    /* Ein Ort zählt zu dem Akt seines Raums (AKTE[i].raeume), außer er trägt selbst akt (ein Ort von Akt 3 in einem Raum von Akt 1, etwa die neue Walze der Drehorgel):
       sonst wäre die Sammlung eines Akts erst in einem späteren Akt vollständig. */
    const aktVon={};for(const a of Array.isArray(AKTE)?AKTE:[])if(einfach(a))for(const rid of a.raeume||[])aktVon[rid]=a.akt;
    const ortAkt=(rid,o)=>Number.isInteger(o.akt)?o.akt:einfach(o.probe)&&Number.isInteger(o.probe.akt)?o.probe.akt:aktVon[rid]; // eine Probe eines späteren Akts (der Pianist im Ballettsaal)
    const orteVon=a=>Object.entries(R).flatMap(([rid,r])=>(r.orte||[]).filter(o=>ortAkt(rid,o)===a.akt).map(o=>[rid,o]));
    const zaehl=(vorhanden,gefunden,eintrag)=>{const je={},liste=[],schon=new Set();let g=0,v=0; // schon: ein Stück zählt im ersten Akt, in dem es zu hören ist (Akt 4 spielt im Finale alle noch einmal)
      for(const a of akte){const ids=[...new Set(orteVon(a).flatMap(([rid,o])=>vorhanden(rid,o)))].filter(id=>!schon.has(id)),gef=ids.filter(gefunden);ids.forEach(id=>schon.add(id));
        je[a.akt]={gefunden:gef.length,vorhanden:ids.length};g+=gef.length;v+=ids.length;for(const id of gef)liste.push({...eintrag(id),akt:a.akt})}
      return{gefunden:g,vorhanden:v,je,liste}};
    const I=KAT.instrumente||{};
    const nussknacker=zaehl((rid,o)=>o.art==='versteck'?[rid]:[],rid=>f('nuss:'+rid),rid=>({raum:rid,fundort:R[rid].titel}));
    const instrumente=zaehl((rid,o)=>[...(o.art==='versteck'&&einfach(o.lohn)&&o.lohn.art==='instrument'?[o.lohn.id]:[]),
        ...Object.values(einfach(o.knoten)?o.knoten:{}).flatMap(n=>(n.optionen||[]).flatMap(x=>(x.setzt||[]).filter(t=>t.startsWith('instrument:')).map(t=>t.slice(11))))].filter(id=>einfach(I[id])&&!I[id].ort),
      id=>f('instrument:'+id),id=>({id,name:I[id].name}));
    const stuecke=zaehl((rid,o)=>o.art==='hoeren'&&o.melodie?[o.melodie]:[],id=>f('gehoert:'+id),id=>({id,name:f('kennt:'+id)&&(KAT.melodien||{})[id]?KAT.melodien[id].name:null}));
    const G=einfach(A.gewichte)?A.gewichte:{haupt:1},erl=alleHaupt.filter(x=>x.erledigt).length;
    const teile=[['haupt',erl,alleHaupt.length],['nussknacker',nussknacker.gefunden,nussknacker.vorhanden],['instrumente',instrumente.gefunden,instrumente.vorhanden],['stuecke',stuecke.gefunden,stuecke.vorhanden]].filter(([n,,v])=>v>0&&Number(G[n])>0);
    const summe=teile.reduce((s,[n])=>s+G[n],0),anteil=summe?teile.reduce((s,[n,g,v])=>s+G[n]*g/v,0)/summe:0;
    return{haupt,neben:{nussknacker,instrumente,stuecke},fortschritt:{anteil:Math.round(anteil*1000)/1000,haupt:{erledigt:erl,gesamt:alleHaupt.length},gewichte:{...G}}}}
  /* Verstecke aller Räume und wie viele davon gefunden sind (Flagge nuss:<raum>); gibt jedes Mal ein neues Objekt zurück */
  function nussknacker(z,R){
    let gefunden=0,gesamt=0;
    for(const[rid,r]of Object.entries(R))if((r.orte||[]).some(o=>o.art==='versteck')){gesamt++;if(z.flaggen['nuss:'+rid])gefunden++}
    return{gefunden,gesamt}}

  /* Tippen auf einen Ort. benutzt: der benutzte Gegenstand; fehlt er (undefined), gilt der in der Hand (z.hand), null heißt ohne Gegenstand (Tests, Suchlauf).
     V (optional, HAND_SAETZE aus raeume.js) liefert die Sätze passt (Gegenstand passt nicht) und tasche (ein Gegenstand aus der Tasche würde helfen).
     Mit einem Gegenstand in der Hand: Braucht der Ort genau ihn (mit), wird er benutzt; Ausgänge (auch einer, der einen anderen Gegenstand braucht: er bleibt dann gesperrt) und Gespräche verhalten sich wie sonst;
     an allen anderen Orten passt er nicht ({art:'passt_nicht',gegenstand,lines}, der Gegenstand bleibt in der Hand, kein Fortschritt).
     Ein Ort mit nimmt:true behält seinen Gegenstand (mit) beim ersten erfolgreichen Benutzen: er verlässt Tasche und Hand, abgelegt:<raum.ort> gilt danach als mit,
     das Ergebnis trägt abgelegt. Zählt danach den Fortschritt (wirft ausloesen, zählt nichts). */
  function ausloesen(z,R,id,benutzt,zufall=Math.random,V=null){
    const b=benutzt===undefined?(z.hand===undefined?null:z.hand):benutzt,o=ort(R,z.raum,id),k=key(z.raum,id);
    if(b!==null&&o.mit!==b&&!['ausgang','gespraech'].includes(o.art)&&sichtbar(z,o))return{art:'passt_nicht',gegenstand:b,lines:satz(z,einfach(V)?V.passt:null,'passt',zufall)};
    const raum=z.raum,tasche=z.tasche.slice(),blaetter=z.blaetter.slice(),f0=fortschritt(z),r=tippe(z,R,id,b,zufall);
    if(r.art==='unsichtbar')return r;
    if(r.art==='gesperrt'&&r.hatGegenstand&&einfach(V))r.lines=satz(z,V.tasche,'tasche',zufall);
    if(o.nimmt===true&&o.mit&&b===o.mit&&!z.flaggen['abgelegt:'+k]&&!['gesperrt','unsichtbar'].includes(r.art)&&!r.von){
      z.tasche=z.tasche.filter(g=>g!==o.mit);z.flaggen['abgelegt:'+k]=true;r.abgelegt=o.mit}
    handPruefen(z);
    neuGetan(z,'o:'+key(raum,id));
    if(r.art==='ausgang')neuGetan(z,'r:'+r.raum);
    if(r.art==='gespraech'&&r.knoten)neuGetan(z,'g:'+key(raum,r.ort)+':'+r.knoten);
    funde(z,tasche,blaetter);
    if(r.art==='gespraech'&&!r.von){const rat=ratGeben(z,R,raum,r.ort,f0);if(rat)r.rat=rat}
    return r}
  /* Rat eines Gesprächspartners (rat:{ab,reihen:[{id,wenn,nicht,hat,ohne,hinweise}]}): Jeder Gesprächsbeginn (nicht über leitet) ist ein Besuch. Ist seit dem
     letzten Besuch nichts Neues geschehen (fortschritt), zählt zaehler['besuch:<raum.ort>'].ohne weiter, sonst beginnt er bei 0. Ab dem ab-ten Besuch ohne Neues
     gibt die erste Reihe, deren Flaggen (wenn, nicht) und Tasche (hat, ohne) passen, ihre nächste Stufe (zaehler['rat:<raum.ort>:<reihe>'], bleibt auf der letzten);
     das Ergebnis des Gesprächs trägt dann rat:{reihe,stufe,lines}, die die Ansicht vor dem Startknoten spricht. Pips Stufen und der Fortschritt bleiben unberührt. */
  function ratGeben(z,R,raum,id,f0){
    const o=ort(R,raum,id);if(!einfach(o.rat)||!Array.isArray(o.rat.reihen))return null;
    merke(z);
    const k='besuch:'+key(raum,id),alt=einfach(z.zaehler[k])?z.zaehler[k]:null;
    const ohne=alt&&Number.isFinite(alt.f)&&f0<=alt.f?(Number.isFinite(alt.ohne)?alt.ohne:0)+1:0;
    z.zaehler[k]={f:fortschritt(z),ohne};
    if(ohne<o.rat.ab-1)return null;
    const passt=x=>einfach(x)&&gilt(z,x)&&(x.hat||[]).every(g=>z.tasche.includes(g))&&!(x.ohne||[]).some(g=>z.tasche.includes(g));
    const reihe=o.rat.reihen.find(passt);if(!reihe)return null;
    const s='rat:'+key(raum,id)+':'+reihe.id,n=Number.isFinite(z.zaehler[s])?z.zaehler[s]:0,st=Math.min(n,reihe.hinweise.length-1);
    z.zaehler[s]=n+1;
    return{reihe:reihe.id,stufe:st,lines:[reihe.hinweise[st]]}}
  function tippe(z,R,id,benutzt,zufall){
    const raum=z.raum,o=ort(R,raum,id),k=key(raum,id);
    if(!sichtbar(z,o))return{art:'unsichtbar'};
    if(einfach(o.leitet)&&gilt(z,o.leitet)){const g=ort(R,raum,o.leitet.ort);return{art:'gespraech',ort:g.id,knoten:o.leitet.knoten,von:id}}
    const fe=fehlt(z,o,k,benutzt);
    if(fe.length)return{art:'gesperrt',sperrgrund:o.sperrgrund||'P|Das geht noch nicht.',fehlt:fe,hatGegenstand:fe.length===1&&fe[0]===o.mit&&z.tasche.includes(o.mit)};
    if((o.art==='ansehen'||o.art==='figur')&&zustand(o)){wirkung(z,raum,o);return reagiere(z,raum,o,zufall)}
    switch(o.art){
      case 'ausgang':{
        if(o.ziel==='karte'){wirkung(z,raum,o);return{art:'karte',von:raum}}
        const[r,e]=o.ziel,p=eingang(R,r,e),erst=!z.erledigt[k];wirkung(z,raum,o);z.raum=r;z.pos=p;
        return{art:'ausgang',raum:r,eingang:e,darstellung:o.darstellung||'platz',...(erst&&Number.isInteger(o.akt_ende)?{akt_ende:o.akt_ende,lines:o.uebergang||[]}:{})}}
      case 'gespraech':wirkung(z,raum,o);return{art:'gespraech',ort:id,knoten:startKnoten(z,o)};
      case 'hoeren':{
        if(einfach(o.probe)&&!gilt(z,o.probe))return{art:'pause',ort:id,melodie:o.melodie,lines:o.probe.pause||[]};
        const erstmals=!z.flaggen['gehoert:'+o.melodie];wirkung(z,raum,o);return{art:'hoeren',melodie:o.melodie,erstmals,lines:erstmals?(o.lines||[]):[]}}
      case 'gegenstand':
        if(z.erledigt[k])return{art:'leer'};
        wirkung(z,raum,o);
        return{art:'gegenstand',gibt:o.gibt||null,blatt:o.blatt||null,lines:mitNachFund(z,o,o.lines||[]),...(typeof o.folgt==='string'?{folgt:o.folgt}:{})}; // folgt: den genannten Ort löst die Ansicht gleich danach aus (B11: Pips Frage nach dem Einrollen)
      case 'versteck':{
        merke(z);
        const l=einfach(o.lohn)?o.lohn:{},nf='nuss:'+raum,neu=!z.flaggen[nf],offen=l.art!=='instrument'&&!z.flaggen['gelernt:'+l.id];
        if(neu||offen){
          if(neu){wirkung(z,raum,o);z.flaggen[nf]=true;if(l.art==='instrument'){z.flaggen['instrument:'+l.id]=true;if(!z.tasche.includes(l.id)&&z.hand!==l.id)z.tasche.push(l.id)}} // B1: das kleine Instrument kommt in die Tasche
          return{...antwort('versteck',o.lines||[],null,l.art==='instrument'?null:l.id||null),lohn:l,wiederholt:false,...(neu&&l.art==='instrument'?{zeigt:'tasche'}:{})}}
        return{art:'unsichtbar'}} // nicht erreichbar: sichtbar() blendet den gefundenen Nussknacker vorher aus
      case 'raetsel':
        if(z.erledigt[k])return{art:'leer'};
        return{art:'raetsel',raetsel:o.raetsel,ort:id};
      case 'figur':{const n=z.stufe['r:'+k]||0,L=o.reaktionen;z.stufe['r:'+k]=n+1;wirkung(z,raum,o);
        return{art:'figur',lines:L[n%L.length]}}
      default:wirkung(z,raum,o);return{art:'ansehen',lines:o.lines||[]}}}

  /* Ein Rätsel-Ort wurde gelöst. */
  function geloest(z,R,id){
    const o=ort(R,z.raum,id);
    const q=einfach(o.raetsel)?o.raetsel:{};
    if(o.art!=='raetsel'||z.erledigt[key(z.raum,id)]||(q.benennen&&!z.flaggen['kennt:'+q.benennen]))return{art:'geloest',gibt:null,blatt:null,lines:[],wissen:null};
    const tasche=z.tasche.slice(),blaetter=z.blaetter.slice();
    wirkung(z,z.raum,o);funde(z,tasche,blaetter);
    return{art:'geloest',gibt:o.gibt||null,blatt:o.blatt||null,lines:mitNachFund(z,o,o.nach||[]),wissen:q.wissen||null,...(typeof o.folgt==='string'?{folgt:o.folgt}:{})}} // folgt wie beim Gegenstand (B11: nach Pips Frage zurück auf den Platz)

  /* Rückmeldung nach einem Fehler bei Reihenfolge und Zuordnen (Entscheidung 20.12.2026, Nr. 12): falsch ist eine Liste von Stufen. Jeder Fehler zeigt die nächste Zeile,
     die letzte wiederholt sich; keine Stufe nennt die ganze Lösung. Der Zähler gehört nicht zum Spielstand (ein Fehler ändert den Stand nicht, nach dem Laden beginnt er neu)
     und wird dem Kind nicht gezeigt. */
  const FEHLER=new WeakMap();
  const fehlStufe=(z,k,F)=>{let m=FEHLER.get(z);if(!m){m={};FEHLER.set(z,m)}
    const n=m[k]||0;m[k]=n+1;return[F[Math.min(n,F.length-1)]]};
  /* Rätsel „Reihenfolge“ (Bildkarten ordnen): raetsel:{reihenfolge:<name>,frage,karten:[{id,bild,text}],falsch}, karten in der richtigen Reihenfolge.
     karten(z,R,id,zufall) liefert Frage und Karten gemischt (nie schon richtig: wäre die Mischung richtig, rückt die erste Karte ans Ende).
     lege(z,R,id,ordnung) prüft eine Liste von Karten-ids: falsch ändert nichts ({art:'falsch',lines,stimmt:[je Platz true/false]}), richtig wirkt wie geloest. */
  const reihenOrt=(R,z,id)=>{const o=raumVon(R,z.raum).orte.find(x=>x.id===id);return o&&o.art==='raetsel'&&einfach(o.raetsel)&&o.raetsel.reihenfolge?o:null};
  function karten(z,R,id,zufall=Math.random){
    const o=reihenOrt(R,z,id);if(!o)throw new Error('keine Reihenfolge: '+key(z.raum,id));
    const K=o.raetsel.karten.map(k=>({id:k.id,text:k.text,...(k.bild?{bild:k.bild}:{}),...(k.ton?{ton:k.ton,klang:k.klang,laenge:k.laenge}:{})})),a=K.slice();
    for(let i=a.length-1;i>0;i--){const j=Math.min(Math.floor(zufall()*(i+1)),i);[a[i],a[j]]=[a[j],a[i]]}
    if(a.every((k,i)=>k.id===K[i].id))a.push(a.shift());
    return{art:'reihenfolge',ort:id,frage:o.raetsel.frage,karten:a,geloest:!!z.erledigt[key(z.raum,id)]}}
  function lege(z,R,id,ordnung){
    const o=reihenOrt(R,z,id);if(!o)return{art:'ungueltig'};
    const k=key(z.raum,id),soll=o.raetsel.karten.map(x=>x.id);
    if(!sichtbar(z,o)||fehlt(z,o,k,null).length)return{art:'gesperrt'};
    if(z.erledigt[k])return{art:'leer'};
    if(!Array.isArray(ordnung)||ordnung.length!==soll.length||new Set(ordnung).size!==soll.length||!ordnung.every(x=>soll.includes(x)))return{art:'ungueltig'};
    if(ordnung.some((x,i)=>x!==soll[i]))return{art:'falsch',lines:fehlStufe(z,k,o.raetsel.falsch),stimmt:ordnung.map((x,i)=>x===soll[i])};
    const r=geloest(z,R,id);return{art:'richtig',lines:r.lines,gibt:r.gibt,blatt:r.blatt,wissen:r.wissen}}

  /* Dirigentenpult (Rätsel dirigieren): raetsel:{dirigieren:<melodie>,fassung,regler:{tempo:[Stufen],laut:[Stufen]},start:{tempo,laut},
     durchgaenge:[{auftrag,ziel:{tempo:[von,bis],laut:[von,bis]},geschafft}],rueckmeldung:{tempo:{zu_langsam,zu_schnell},laut:{zu_leise,zu_laut}}}.
     dirigieren beschreibt den aktuellen Durchgang (der Zähler liegt in z.zaehler, nicht im Zustand); dirigiere prüft eine Einstellung {tempo,laut}:
     außerhalb des Ziels {art:'noch',lines,passt:{tempo,laut}} (je Abweichung ein Satz, ändert nichts), im Ziel der nächste Durchgang {art:'weiter',lines,durchgang}
     oder nach dem letzten wie geloest {art:'richtig',lines,gibt,blatt,wissen}. Kein Scheitern. */
  const dirigentOrt=(R,z,id)=>{const o=raumVon(R,z.raum).orte.find(x=>x.id===id);return o&&o.art==='raetsel'&&einfach(o.raetsel)&&o.raetsel.dirigieren?o:null};
  const durchgang=(z,k)=>{const n=einfach(z.zaehler)&&Number.isInteger(z.zaehler['dirigent:'+k])?z.zaehler['dirigent:'+k]:0;return n};
  function dirigieren(z,R,id,KAT){
    const o=dirigentOrt(R,z,id);if(!o)throw new Error('kein Dirigentenpult: '+key(z.raum,id));
    const q=o.raetsel,k=key(z.raum,id),i=Math.min(durchgang(z,k),q.durchgaenge.length-1);
    return{art:'dirigieren',ort:id,melodie:q.dirigieren,fassung:q.fassung,klang:fassung(KAT,q.dirigieren,q.fassung),regler:q.regler,start:q.start,
      durchgang:i,durchgaenge:q.durchgaenge.length,auftrag:q.durchgaenge[i].auftrag,geloest:!!z.erledigt[k]}}
  function dirigiere(z,R,id,stellung){
    const o=dirigentOrt(R,z,id);if(!o)return{art:'ungueltig'};
    const q=o.raetsel,k=key(z.raum,id);
    if(!sichtbar(z,o)||fehlt(z,o,k,null).length)return{art:'gesperrt'};
    if(z.erledigt[k])return{art:'leer'};
    const st=einfach(stellung)?stellung:{},ok=n=>Number.isInteger(st[n])&&st[n]>=0&&st[n]<q.regler[n].length;
    if(!ok('tempo')||!ok('laut'))return{art:'ungueltig'};
    const i=Math.min(durchgang(z,k),q.durchgaenge.length-1),d=q.durchgaenge[i],rm=q.rueckmeldung;
    const lines=[];
    if(st.tempo<d.ziel.tempo[0])lines.push(...rm.tempo.zu_langsam);else if(st.tempo>d.ziel.tempo[1])lines.push(...rm.tempo.zu_schnell);
    if(st.laut<d.ziel.laut[0])lines.push(...rm.laut.zu_leise);else if(st.laut>d.ziel.laut[1])lines.push(...rm.laut.zu_laut);
    if(lines.length)return{art:'noch',lines,passt:{tempo:st.tempo>=d.ziel.tempo[0]&&st.tempo<=d.ziel.tempo[1],laut:st.laut>=d.ziel.laut[0]&&st.laut<=d.ziel.laut[1]}};
    if(i<q.durchgaenge.length-1){merke(z);z.zaehler['dirigent:'+k]=i+1;return{art:'weiter',lines:[...d.geschafft,...q.durchgaenge[i+1].auftrag],durchgang:i+1}}
    const r=geloest(z,R,id);return{art:'richtig',lines:[...d.geschafft,...r.lines],gibt:r.gibt,blatt:r.blatt,wissen:r.wissen}}

  /* Rätsel „Zuordnen“: raetsel:{zuordnen:<name>,frage,paare:[{id,text,bild?,vorspiel?,passt}],antworten:[{id,text}],falsch}; jede Antwort passt zu genau einem Paar.
     zuordnung beschreibt das Rätsel (die Antworten gemischt, nie in der Reihenfolge der Paare), ordneZu prüft {paarId:antwortId}: falsch ändert nichts
     ({art:'falsch',lines,stimmt:{paarId:true/false}}), richtig wirkt wie geloest. */
  const zuordOrt=(R,z,id)=>{const o=raumVon(R,z.raum).orte.find(x=>x.id===id);return o&&o.art==='raetsel'&&einfach(o.raetsel)&&o.raetsel.zuordnen?o:null};
  function zuordnung(z,R,id,zufall=Math.random){
    const o=zuordOrt(R,z,id);if(!o)throw new Error('kein Zuordnen: '+key(z.raum,id));
    const q=o.raetsel,A=q.antworten.map(a=>({id:a.id,text:a.text})),a=A.slice(),soll=q.paare.map(p=>p.passt);
    for(let i=a.length-1;i>0;i--){const j=Math.min(Math.floor(zufall()*(i+1)),i);[a[i],a[j]]=[a[j],a[i]]}
    if(a.every((x,i)=>x.id===soll[i]))a.push(a.shift());
    return{art:'zuordnen',ort:id,frage:q.frage,paare:q.paare.map(p=>({id:p.id,text:p.text,...(p.bild?{bild:p.bild}:{}),...(einfach(p.vorspiel)?{vorspiel:p.vorspiel}:{})})),antworten:a,geloest:!!z.erledigt[key(z.raum,id)]}}
  function ordneZu(z,R,id,wahl){
    const o=zuordOrt(R,z,id);if(!o)return{art:'ungueltig'};
    const k=key(z.raum,id),q=o.raetsel;
    if(!sichtbar(z,o)||fehlt(z,o,k,null).length)return{art:'gesperrt'};
    if(z.erledigt[k])return{art:'leer'};
    const ids=q.antworten.map(a=>a.id);
    if(!einfach(wahl)||!q.paare.every(p=>eigen(wahl,p.id)&&ids.includes(wahl[p.id]))||Object.keys(wahl).length!==q.paare.length)return{art:'ungueltig'};
    const stimmt=Object.fromEntries(q.paare.map(p=>[p.id,wahl[p.id]===p.passt]));
    if(Object.values(stimmt).some(x=>!x))return{art:'falsch',lines:fehlStufe(z,k,q.falsch),stimmt};
    const r=geloest(z,R,id);return{art:'richtig',lines:r.lines,gibt:r.gibt,blatt:r.blatt,wissen:r.wissen}}

  /* Selbst spielen an einem Ort mit spielbar (zum Beispiel das Klavier bei Tschaikowski): alle gehörten und benannten Melodien mit Noten, in der Reihenfolge
     des Katalogs, je mit Name, Takt, Noten und dem Satz nach dem Spielen (spielsaetze[<melodie>] des Orts). Eine reine Abfrage: Spielen ändert den Zustand nicht,
     zählt nicht als Fortschritt und hat im Suchlauf keine Wirkung. Ohne spielbar oder unsichtbar: {art:'ungueltig'}. */
  function spielen(z,R,id,KAT){
    const r=raumVon(R,z.raum),o=Array.isArray(r.orte)?r.orte.find(x=>einfach(x)&&x.id===id):null;
    if(!o||typeof o.spielbar!=='string'||!sichtbar(z,o))return{art:'ungueltig'};
    const S=einfach(o.spielsaetze)?o.spielsaetze:{},M=einfach(KAT)&&einfach(KAT.melodien)?KAT.melodien:{};
    const melodien=Object.entries(M).filter(([m,x])=>z.flaggen['gehoert:'+m]&&z.flaggen['kennt:'+m]&&einfach(x)&&Array.isArray(x.noten))
      .map(([m,x])=>({id:m,name:x.name,takt:x.takt,noten:x.noten,lines:eigen(S,m)&&Array.isArray(S[m])?S[m]:[]}));
    return{art:'spielen',ort:id,instrument:o.spielbar,melodien}}

  /* Vorspiel (jemand spielt eine Melodie auf einem Instrument, vorspiel:{instrument,melodie,tempo}): tempo in Millisekunden je Einheit der Katalognoten, ohne Angabe 180.
     figurBild: das Bild, das ein Ort mit Figur zeigt; solange im Raum ein Vorspiel v klingt und der Ort für dessen Instrument eine eigene Figur hat (figurVorspiel), diese (B17). */
  const VORSPIEL_TEMPO=180;
  const vorspielTempo=v=>einfach(v)&&Number.isInteger(v.tempo)&&v.tempo>0?v.tempo:VORSPIEL_TEMPO;
  const figurBild=(o,v=null)=>{if(!einfach(o)||typeof o.figur!=='string')return null;
    const F=einfach(o.figurVorspiel)?o.figurVorspiel:{};return einfach(v)&&typeof v.instrument==='string'&&eigen(F,v.instrument)?F[v.instrument]:o.figur};

  /* Instrumente in der Tasche (B1, K33): Ein kleines Instrument (im Katalog ohne gross und ohne ort) ist ein Gegenstand gleichen Namens; liegt es in der Hand,
     liefert spieleMit, was sich damit spielen lässt: ein Melodieinstrument die gehörten und benannten Melodien (spielart melodie), Schlagwerk alle gehörten
     Melodien zum Mittippen (spielart mittippen, Name erst, wenn bekannt). Große Instrumente spielt das Kind an ihrem Ort (spielbar, WELT.spielen). */
  const kleinesInstrument=i=>einfach(i)&&i.gross!==true&&!i.ort;
  function spieleMit(z,KAT){
    const I=einfach(KAT)&&einfach(KAT.instrumente)?KAT.instrumente:{},id=z.hand,i=typeof id==='string'&&eigen(I,id)?I[id]:null;
    if(!i||!kleinesInstrument(i)||!z.flaggen['instrument:'+id])return{art:'ungueltig'};
    const M=einfach(KAT.melodien)?KAT.melodien:{},kennt=m=>!!z.flaggen['kennt:'+m],melodie=i.art==='melodie';
    const melodien=Object.entries(M).filter(([m,x])=>einfach(x)&&Array.isArray(x.noten)&&z.flaggen['gehoert:'+m]&&(!melodie||kennt(m)))
      .map(([m,x])=>({id:m,name:kennt(m)?x.name:null,takt:x.takt,noten:x.noten}));
    return{art:'spielen',instrument:id,spielart:melodie?'melodie':'mittippen',melodien}}

  /* Notenpult (Rätsel benennen): pult beschreibt die Schritte für die Ansicht, benenne wertet eine Antwort aus. KAT ist der Katalog (Namen, Noten, Klänge). */
  const pultOrt=(R,z,id)=>{const o=raumVon(R,z.raum).orte.find(x=>x.id===id);return o&&o.art==='raetsel'&&einfach(o.raetsel)&&o.raetsel.benennen?o:null};
  const fassung=(KAT,m,f)=>{const M=einfach(KAT)&&einfach(KAT.melodien)?KAT.melodien:{},x=eigen(M,m)?M[m]:null;return x&&einfach(x.klang)&&typeof x.klang[f]==='string'?x.klang[f]:null};
  function pult(z,R,id,KAT){
    const o=pultOrt(R,z,id);if(!o)throw new Error('kein Pult: '+key(z.raum,id));
    const q=o.raetsel,M=einfach(KAT)&&einfach(KAT.melodien)?KAT.melodien:{},m=eigen(M,q.benennen)?M[q.benennen]:{};
    const namen=Object.keys(M).filter(x=>z.flaggen['kennt:'+x]).map(x=>({id:x,text:M[x].name}));
    return{art:'pult',ort:id,melodie:q.benennen,nachhoeren:q.nachhoeren===true,geloest:!!z.erledigt[key(z.raum,id)],
      summen:{lines:q.summen,klang:fassung(KAT,q.benennen,'summen')},vorspielen:{lines:q.vorspielen,klang:fassung(KAT,q.benennen,'klavier')},
      frage:{lines:q.frage,optionen:[...namen,{id:'nochmal',text:q.nochmal.text},{id:'spaeter',text:q.spaeter.text}]},
      noten:{takt:m.takt,noten:m.noten}}}
  function benenne(z,R,id,KAT,antwort){
    const o=pultOrt(R,z,id);if(!o)return{art:'ungueltig'};
    const k=key(z.raum,id),q=o.raetsel,M=einfach(KAT)&&einfach(KAT.melodien)?KAT.melodien:{};
    if(!sichtbar(z,o)||fehlt(z,o,k,null).length)return{art:'gesperrt'};
    if(z.erledigt[k])return{art:'leer'};
    if(antwort==='nochmal')return{art:'nochmal',lines:q.nochmal.lines,klang:fassung(KAT,q.benennen,'klavier')};
    if(antwort==='spaeter')return{art:'spaeter',lines:q.spaeter.lines};
    if(typeof antwort!=='string'||!eigen(M,antwort)||!z.flaggen['kennt:'+antwort])return{art:'ungueltig'};
    if(antwort!==q.benennen)return{art:'falsch',vergleich:antwort,klang:fassung(KAT,antwort,'klavier'),lines:(einfach(q.vergleich)&&eigen(q.vergleich,antwort)?q.vergleich[antwort]:q.falsch)||[]};
    const r=geloest(z,R,id);return{art:'richtig',lines:r.lines,blatt:r.blatt,wissen:r.wissen}}

  /* Zwei Gegenstände aus der Tasche zusammenfügen. Der neue ersetzt beide. Eine Kombination mit flagge setzt diese Flagge (nur beim Gelingen).
     Sind beide Stücke desselben Blatts (Kombination mit stuecke), fügt kombinieren nichts zusammen, sondern meldet {ok:false,zusammensetzen:<id>,vollstaendig}:
     die Ansicht öffnet dann das Zusammensetzen. */
  function kombinieren(z,K,a,b){
    if(a===b||!z.tasche.includes(a)||!z.tasche.includes(b))return{ok:false};
    const s=K.find(k=>Array.isArray(k.stuecke)&&teile(k).includes(a)&&teile(k).includes(b));
    if(s)return{ok:false,zusammensetzen:s.id,vollstaendig:teile(s).every(t=>z.tasche.includes(t))};
    const e=K.find(k=>!Array.isArray(k.stuecke)&&((k.a===a&&k.b===b)||(k.a===b&&k.b===a)));
    if(!e)return{ok:false};
    z.tasche=z.tasche.filter(n=>n!==a&&n!==b);if(!z.tasche.includes(e.ergibt))z.tasche.push(e.ergibt);
    if(e.flagge)z.flaggen[e.flagge]=true;
    handPruefen(z);neuGetan(z,'f:'+e.ergibt);
    return{ok:true,ergibt:e.ergibt,lines:e.lines||[]}}

  /* Blätter aus Stücken: eine Kombination {id,ergibt,flagge,melodie,lines,hinweise,stuecke:[{gegenstand,takte:[von,bis],schluessel,taktangabe,schluss}]},
     stuecke in der richtigen Reihenfolge von links nach rechts. Eine Lage ist eine Liste {gegenstand,drehung} von links nach rechts, drehung 0 oder 180 Grad.
     Richtig ist sie, wenn die Reihenfolge stimmt und kein Stück auf dem Kopf liegt. Die Lage wird nicht gespeichert. */
  const teile=k=>Array.isArray(k.stuecke)?k.stuecke.map(s=>s.gegenstand):[k.a,k.b];
  const blattVon=(K,id)=>(Array.isArray(K)?K:[]).find(k=>Array.isArray(k.stuecke)&&k.id===id)||null;
  const loesung=(K,id)=>{const k=blattVon(K,id);return k?k.stuecke.map(s=>({gegenstand:s.gegenstand,drehung:0})):null};
  function lageRichtig(K,id,lage){
    const k=blattVon(K,id);
    if(!k||!Array.isArray(lage)||lage.length!==k.stuecke.length)return false;
    return lage.every((s,i)=>einfach(s)&&s.gegenstand===k.stuecke[i].gegenstand&&Number.isFinite(s.drehung)&&((s.drehung%360)+360)%360===0)}
  /* Ausgangslage: Stücke gemischt (Fisher-Yates mit zufall), jedes zufällig richtig herum oder auf dem Kopf; wäre das schon gelöst, liegt das erste Stück auf dem Kopf */
  function auslage(K,id,zufall=Math.random){
    const k=blattVon(K,id);if(!k)return null;
    const a=teile(k);
    for(let i=a.length-1;i>0;i--){const j=Math.min(Math.floor(zufall()*(i+1)),i);[a[i],a[j]]=[a[j],a[i]]}
    const l=a.map(g=>({gegenstand:g,drehung:zufall()<0.5?0:180}));
    if(lageRichtig(K,id,l))l[0].drehung=180;
    return l}
  /* Zusammensetzen: mit allen Stücken in der Tasche und richtiger Lage wirkt es wie eine Kombination (ergibt, flagge, Fortschritt), sonst ändert es nichts */
  function zusammensetzen(z,K,id,lage){
    const k=blattVon(K,id);
    if(!k||!teile(k).every(t=>z.tasche.includes(t))||!lageRichtig(K,id,lage))return{ok:false};
    z.tasche=z.tasche.filter(n=>!teile(k).includes(n));if(!z.tasche.includes(k.ergibt))z.tasche.push(k.ergibt);
    if(k.flagge)z.flaggen[k.flagge]=true;
    handPruefen(z);neuGetan(z,'f:'+k.ergibt);
    return{ok:true,ergibt:k.ergibt,lines:k.lines||[]}}
  /* Gegenstand groß ansehen: G ist GEGENSTAENDE (name, e, ansehen, summen), K die Kombinationen, KAT der Katalog. null bei einem Gegenstand ohne ansehen
     (der Stadtplan öffnet die Karte). Ein Stück oder ganzes Blatt zeigt seine Noten (Takte von bis), Schlüssel, Taktangabe, Schlussstrich und Risskanten;
     summen nennt die Melodie, sobald die Bedingung summen gilt (ein ganzes Blatt, das Tschaikowski gesehen hat). */
  const achtelJeTakt=t=>{const m=/^(\d+)\/(\d+)$/.exec(typeof t==='string'?t:'');return m?(+m[1])*8/(+m[2]):0};
  function notenbild(KAT,mel,von,bis,schluessel,taktangabe,schluss,riss){
    const M=einfach(KAT)&&einfach(KAT.melodien)?KAT.melodien:{},m=eigen(M,mel)?M[mel]:null;
    if(!m)return null;
    const j=achtelJeTakt(m.takt),noten=[];let pos=0;
    for(const n of m.noten){const t=j?Math.floor(pos/j)+1:1;if(t>=von&&t<=bis)noten.push(n);pos+=n[1]}
    return{melodie:mel,takt:m.takt,takte:[von,bis],noten,schluessel,taktangabe,schluss,riss}}
  function gegenstand(z,G,K,KAT,id){
    const g=einfach(G)&&eigen(G,id)&&einfach(G[id])?G[id]:null;
    if(!g||!Array.isArray(g.ansehen))return null;
    let noten=null,summen=null;
    for(const k of Array.isArray(K)?K:[])if(Array.isArray(k.stuecke)){
      const S=k.stuecke,n=S.length,i=S.findIndex(s=>s.gegenstand===id);
      if(i>=0)noten=notenbild(KAT,k.melodie,S[i].takte[0],S[i].takte[1],!!S[i].schluessel,!!S[i].taktangabe,!!S[i].schluss,{links:i>0,rechts:i<n-1});
      else if(k.ergibt===id){
        noten=notenbild(KAT,k.melodie,S[0].takte[0],S[n-1].takte[1],!!S[0].schluessel,!!S[0].taktangabe,!!S[n-1].schluss,{links:false,rechts:false});
        if(einfach(g.summen)&&gilt(z,g.summen))summen=k.melodie}}
    return{art:'gegenstand',id,name:g.name,e:g.e,lines:g.ansehen,noten,summen,...(einfach(g.schau)?{schau:g.schau}:{})}} // schau: großes Bild mit gesetztem Text (das Plakat, B11)

  /* Fenster der Tasche: die Gegenstände der Tasche ohne die mit eigenem Knopf (Stadtplan), je mit den Aktionen, die die Ansicht anbietet:
     ansehen (es gibt eine Ansicht), hand oder zurueck, zusammensetzen (ab zwei Stücken desselben Blatts; vollstaendig, wenn alle da sind), summen (ganzes Blatt, gezeigt). */
  function taschenInhalt(z,G,K,KAT){
    const g=id=>einfach(G)&&eigen(G,id)&&einfach(G[id])?G[id]:{};
    const liste=z.tasche.filter(id=>!g(id).knopf).map(id=>{
      const a=[],ans=gegenstand(z,G,K,KAT,id);
      if(ans)a.push({art:'ansehen'});
      a.push(z.hand===id?{art:'zurueck'}:{art:'hand'});
      const b=(Array.isArray(K)?K:[]).find(k=>Array.isArray(k.stuecke)&&teile(k).includes(id));
      if(b){const n=teile(b).filter(t=>z.tasche.includes(t)).length;if(n>=2)a.push({art:'zusammensetzen',blatt:b.id,vollstaendig:n===teile(b).length})}
      if(ans&&ans.summen)a.push({art:'summen',melodie:ans.summen});
      return{id,name:g(id).name||id,e:g(id).e||null,bild:g(id).bild||null,inHand:z.hand===id,aktionen:a}});
    return{anzahl:liste.length,hand:z.hand||null,gegenstaende:liste}}
  /* Seite „Notenblätter“ im Notizbuch: jedes Blatt (Kombination mit stuecke), von dem das Kind etwas gefunden hat, mit seinem Ort
     (stuecke: anzahl von gesamt in der Tasche; tasche: ganz in der Tasche; pult: abgelegt oder benannt am Ort mit blatt:<id>), Noten und Summen des ganzen Blatts. */
  function notenblaetter(z,R,K,KAT,G){
    const aus=[];
    for(const k of Array.isArray(K)?K:[])if(Array.isArray(k.stuecke)){
      let pult=null;for(const[rid,r]of Object.entries(R))for(const o of r.orte||[])if(o.blatt===k.id&&!pult)pult={raum:rid,ort:o.id};
      const n=teile(k).filter(t=>z.tasche.includes(t)).length,ganz=gegenstand(z,G,K,KAT,k.ergibt);
      const liegt=pult&&(z.blaetter.includes(k.id)||z.flaggen['abgelegt:'+key(pult.raum,pult.ort)]);
      const wo=liegt?{art:'pult',raum:pult.raum,ort:pult.ort}:z.tasche.includes(k.ergibt)?{art:'tasche'}:n?{art:'stuecke',anzahl:n,gesamt:k.stuecke.length}:null;
      if(!wo)continue;
      const voll=wo.art!=='stuecke';
      aus.push({id:k.id,melodie:k.melodie,wo,noten:voll&&ganz?ganz.noten:null,summen:voll&&ganz?ganz.summen:null,benannt:z.blaetter.includes(k.id)})}
    return aus}

  /* Pip: nächste Hinweisstufe für das, was gerade offen ist. Zählt je Sperre, bleibt auf Stufe 3.
     Ein Ort mit irre kann Pip (selten, nie auf der letzten Stufe, einmal je Sperre) in die Irre führen; beim nächsten Antippen gesteht er es,
     an jeder Sperre und in jedem Raum, vor allem anderen. Stand in z.stufe['i:'+Schlüssel der Sperre]: 1 Irrweg gegeben, Geständnis offen, 2 gestanden.
     Ein Kombinationshinweis führt nie in die Irre. */
  const IRRE_CHANCE=0.2;
  /* Gibt es im Raum nichts mehr zu tun: das nächste Ziel in einem erreichbaren Raum (Breitensuche über offene Ausgänge, mit KA auch über die Karte:
     sichtbare, nicht gesperrte Stationen; ohne KA gilt jeder Raum mit Kartenausgang als erreichbar). Ziel ist der erste offene Ort mit hinweise (nicht erledigt,
     sichtbar), der sich jetzt auslösen lässt, sonst der erste offene überhaupt, sonst die Anlaufstelle (ein Gespräch mit rat). Ergebnis {raum,ort} oder null. */
  function weiterZiel(z,R,KA){
    const offenOrt=(rid,o)=>sichtbar(z,o,rid)&&(!fehlt(z,o,key(rid,o.id),null).length||(o.mit&&z.tasche.includes(o.mit)&&!fehlt(z,o,key(rid,o.id),o.mit).length));
    const kartenRaeume=()=>einfach(KA)&&einfach(KA.stationen)?Object.values(KA.stationen).filter(st=>einfach(st)&&Array.isArray(st.einstieg)&&stationSichtbar(z,st)&&!stationSperre(z,st)).map(st=>st.einstieg[0])
      :Object.keys(R).filter(rid=>(R[rid].orte||[]).some(o=>o.art==='ausgang'&&o.ziel==='karte'));
    const reihe=[z.raum],da=new Set(reihe);
    for(let i=0;i<reihe.length;i++){const rid=reihe[i];
      for(const o of R[rid].orte||[])if(o.art==='ausgang'&&offenOrt(rid,o))for(const n of o.ziel==='karte'?kartenRaeume():[o.ziel[0]])if(eigen(R,n)&&!da.has(n)){da.add(n);reihe.push(n)}}
    const offen=(rid,o)=>o.hinweise&&!z.erledigt[key(rid,o.id)]&&sichtbar(z,o,rid);
    for(const nur of[true,false])for(const rid of reihe)for(const o of R[rid].orte||[])if(offen(rid,o)&&(!nur||offenOrt(rid,o)))return{raum:rid,ort:o.id};
    for(const rid of reihe)for(const o of R[rid].orte||[])if(o.art==='gespraech'&&einfach(o.rat)&&sichtbar(z,o,rid))return{raum:rid,ort:o.id};
    return null}
  /* hinweis: KA (optional) ist die Karte; mit ihr kennt Pips Weg-Hinweis auch gesperrte Stationen. Ist im Raum nichts offen, gibt Pip die Zeilen weiter des Zielraums
     (Stufe 1 fertig hier, Stufe 2 Richtung, Stufe 3 der Raum) und meldet das Ziel in weiter:{raum,ort}. */
  function hinweis(z,R,K,zufall=Math.random,warte=null,KA=null){
    for(const[rid,r]of Object.entries(R))for(const x of r.orte||[])if(x.irre&&x.hinweise&&z.stufe['i:h:'+key(rid,x.id)]===1){
      z.stufe['i:h:'+key(rid,x.id)]=2;
      return{text:x.irre.gestaendnis,stufe:Math.min(z.stufe['h:'+key(rid,x.id)]||0,x.hinweise.length-1),gestaendnis:true}}
    let h=null,kk=null,o=null;
    const kb=K.find(k=>k.hinweise&&teile(k).every(t=>z.tasche.includes(t)));
    if(kb){h=kb.hinweise;kk='h:k:'+(Array.isArray(kb.stuecke)?kb.id:kb.a+'+'+kb.b)}
    else{o=raumVon(R,z.raum).orte.find(x=>x.hinweise&&!z.erledigt[key(z.raum,x.id)]&&sichtbar(z,x));if(o){h=o.hinweise;kk='h:'+key(z.raum,o.id)}}
    let ziel=null;
    if(!h){ziel=weiterZiel(z,R,KA);if(ziel&&Array.isArray(R[ziel.raum].weiter)){h=R[ziel.raum].weiter;kk='h:w:'+key(ziel.raum,ziel.ort)}else ziel=null}
    if(!h)return null;
    const mitZiel=x=>ziel?{...x,weiter:ziel}:x;
    const gegeben=z.stufe[kk]||0,n=Math.min(gegeben,h.length-1),fk='f:'+kk;
    if(gegeben>0&&gegeben<h.length&&Number.isFinite(z.stufe[fk])&&fortschritt(z)<=z.stufe[fk]&&!(kb&&kb.ohneAufwand===true)&&neuesMoeglich(z,R)){ // keine neue Handlung seit der letzten Steigerung, aber eine wäre möglich: Pip wartet
      merke(z);
      const W=Array.isArray(warte)?warte:[],last=z.zaehler.zuletzt.warte,da=W.map((_,i)=>i),wahl=da.length>1?da.filter(i=>i!==last):da;
      if(!wahl.length)return mitZiel({text:h[gegeben-1],stufe:gegeben-1,wartet:true});
      const i=wahl[Math.min(Math.floor(zufall()*wahl.length),wahl.length-1)];
      z.zaehler.zuletzt.warte=i;return mitZiel({text:W[i],stufe:gegeben-1,wartet:true})}
    if(o&&o.irre){
      const ik='i:'+kk;
      if(!z.stufe[ik]&&n<h.length-1&&zufall()<IRRE_CHANCE){z.stufe[ik]=1;return{text:o.irre.text,stufe:n,irre:true,ort:o.irre.ort}}}
    z.stufe[kk]=n+1;z.stufe[fk]=fortschritt(z);
    return mitZiel({text:h[n],stufe:n})}

  /* Ist noch eine Handlung möglich, die als Fortschritt zählt? Ändert z nicht. Betrachtet die erreichbaren Räume: den aktuellen, alle hinter einem Ausgang,
     der jetzt offen ist (eine Tür mit mit gilt als offen, wenn der Gegenstand in der Tasche liegt), und über einen offenen Kartenausgang jeden Raum mit Kartenausgang
     (die Einstiege der Stationen haben einen). Neu ist dort: ein nie betretener Raum, ein sichtbarer, nie angetippter Ort, ein Gespräch mit einem nie begonnenen
     Startknoten, ungelesenes Wissen (Reaktion, deren Bedingung gilt; Knoten, den man mit den jetzigen Flaggen erreicht; gefundenes Versteck) und ein Fund an einem Ort,
     der beim Antippen gesperrt war und jetzt offen ist. Rätsel zählen nicht als möglicher Fund: an ihnen hängt die Hilfe. */
  function neuesMoeglich(z,R){
    const b=einfach(z.bekannt)?z.bekannt:{},gelernt=w=>!!z.flaggen['gelernt:'+w];
    const offen=(o,k)=>!fehlt(z,o,k,o.mit).length;
    const karte=Object.keys(R).filter(rid=>(R[rid].orte||[]).some(o=>o.art==='ausgang'&&o.ziel==='karte'));
    const erreicht=new Set([z.raum]),warte=[z.raum];
    while(warte.length){const rid=warte.shift();
      for(const o of R[rid].orte||[])if(o.art==='ausgang'&&sichtbar(z,o,rid)&&offen(o,key(rid,o.id)))
        for(const ziel of o.ziel==='karte'?karte:Array.isArray(o.ziel)&&R[o.ziel[0]]?[o.ziel[0]]:[])if(!erreicht.has(ziel)){erreicht.add(ziel);warte.push(ziel)}}
    for(const rid of erreicht){
      if(rid!==z.raum&&!b['r:'+rid])return true;
      for(const o of R[rid].orte||[]){
        const k=key(rid,o.id);
        if(!sichtbar(z,o,rid))continue;
        if(!b['o:'+k])return true;
        if((o.art==='ansehen'||o.art==='figur')&&Array.isArray(o.reaktionen)&&o.reaktionen.some(r=>einfach(r)&&r.wissen&&gilt(z,r)&&!gelernt(r.wissen)))return true;
        if(o.art==='versteck'&&z.flaggen['nuss:'+rid]&&einfach(o.lohn)&&o.lohn.art!=='instrument'&&o.lohn.id&&!gelernt(o.lohn.id))return true;
        if(o.art!=='raetsel'&&o.art!=='ausgang'&&(o.gibt||o.blatt)&&!z.erledigt[k]&&offen(o,k))return true;
        if(o.art==='gespraech'){
          const s=startKnoten(z,o);
          if(s===undefined)continue;
          if(!b['g:'+k+':'+s])return true;
          const da=new Set([s]),w=[s];
          while(w.length){const n=knotenVon(o,w.shift());if(!n)continue;
            if(n.wissen&&!gelernt(n.wissen))return true;
            for(const a of n.optionen||[])if(antwortDa(z,a)&&a.weiter&&!da.has(a.weiter)){da.add(a.weiter);w.push(a.weiter)}}}}}
    return false}

  /* Alte Spielstände, gibt immer ein neues Objekt zurück und ändert z nicht; die Ansicht ruft es beim Laden auf. Jede Regel erkennt einen alten Stand an einem
     Zustand, den die heutigen Regeln nicht erzeugen, und ändert nichts an einem Stand, der heute entstanden ist:
     1. Aus der Zeit, als das Spiel auf dem Markt begann (außerhalb des Foyers ohne pip_da), käme ein Stand nie aus seinem Raum. Er bekommt das Vorwissen
        der Anfangsszene samt ihrem Notizbuch-Eintrag (ANFANG.flaggen), den Stadtplan und das offene Zehn-Uhr-Tor. Im Foyer ohne pip_da läuft die Szene ohnehin.
     2. Ein geleerter Marktstand (TOR.fund erledigt) ohne zehn_uhr stammt aus der Zeit vor dem Zehn-Uhr-Tor; die Turmuhr schlägt nur beim ersten Fund,
        der Stand käme nie mehr ins Büro. Er bekommt zehn_uhr.
     3. Das ganze Notenblatt ohne blatt_ganz oder klavier_gespielt ohne tsch_blatt1 stammt aus der Zeit vor der Anlaufstelle (heute setzt die Kombination
        blatt_ganz, und das Klavier braucht tsch_blatt1). Der Stand bekommt beides, das Klavier ist offen. Wer heute das Blatt hat, zeigt es erst Tschaikowski.
     4. Seit K30 ist die blau-goldene Tür im Foyer der Übergang in Akt 2 (in K28 die Rundbogentür), ein Ausgang, der beim ersten Durchgehen den Abschluss von Akt 1
        zeigt (erledigt noch nicht gesetzt). Ein Stand, der eine der beiden Türen schon angetippt hat (erledigt) und noch nie im Orchestergraben war (ohne
        gehoert:ouverture), bekommt den Übergang wieder.
     5. K30: Den Probensaal gibt es nicht mehr (Ballettsaal, Zuschauerraum, Orchestergraben); Dev-Stände aus K28 werden umgehängt (Raum, Platz, erledigt, nuss).
     6. B11 (K33d): Das lose Plakat war ein Rätsel vor dem Theater (theater_aussen.plakat2), heute ist es eine Nahansicht mit Einrollen und Pips Frage. Wer die alte
        Frage beantwortet hat (erledigt des alten Orts, den es nicht mehr gibt), hat Stück C schon bekommen: Er bekommt das Plakat in die Tasche, die Merker des
        neuen Ablaufs und dessen Orte als erledigt (kein zweites Stück C); der alte Eintrag verschwindet.
     Was die Anfangsszene setzt und lehrt, prüft tests/raeume.test.js gegen ANFANG, ebenso TOR, BLATT1, UEBERGANG und PLAKAT gegen den Inhalt. */
  function migriere(z,KAT){
    if(!einfach(z))return z;
    const m=klon(z);
    if(!einfach(m.flaggen))m.flaggen={};
    if(!Array.isArray(m.tasche))m.tasche=[];
    const f=m.flaggen,erledigt=einfach(m.erledigt)?m.erledigt:{};
    if(!f[PIP]&&m.raum!==ANFANG.raum){
      for(const n of ANFANG.flaggen)f[n]=true;
      if(!m.tasche.includes(ANFANG.gibt))m.tasche.push(ANFANG.gibt);
      f[TOR.flagge]=true}
    if(erledigt[TOR.fund]===true)f[TOR.flagge]=true;
    if((m.tasche.includes(BLATT1.gegenstand)&&!f[BLATT1.ganz])||(f[BLATT1.gespielt]&&!f[BLATT1.gezeigt])){f[BLATT1.ganz]=true;f[BLATT1.gezeigt]=true}
    for(const n of Object.keys(f))if(n.startsWith('gehoert:')&&f[n])f['kennt:'+n.slice(8)]=true;
    const b=Array.isArray(m.blaetter)?m.blaetter:[];
    if((f[BLATT1.gespielt]||b.includes(BLATT1.blatt))&&!f[BLATT1.benannt]){
      for(const n of[BLATT1.benannt,BLATT1.ganz,BLATT1.gezeigt,'kennt:'+BLATT1.melodie])f[n]=true;
      if(!b.includes(BLATT1.blatt))m.blaetter=[...b,BLATT1.blatt];
      m.erledigt={...erledigt,[BLATT1.pult]:true}}
    if(f[BLATT1.benannt]){f['abgelegt:'+BLATT1.pult]=true;m.tasche=m.tasche.filter(g=>g!==BLATT1.gegenstand)} // K23: das Blatt liegt auf dem Pult
    if((einfach(m.erledigt)?m.erledigt:{})[TUER.ort]===true){f['abgelegt:'+TUER.ort]=true;m.tasche=m.tasche.filter(g=>g!==TUER.gegenstand)}
    if(einfach(m.erledigt)&&!f[UEBERGANG.drinnen]&&(m.erledigt[UEBERGANG.ort]===true||m.erledigt[UEBERGANG.alt]===true)){const e={...m.erledigt};delete e[UEBERGANG.ort];delete e[UEBERGANG.alt];m.erledigt=e}
    if(m.raum==='probensaal'||(einfach(m.erledigt)&&Object.keys(m.erledigt).some(k=>k.startsWith('probensaal.')))){ // K30: der Probensaal aus Dev-Ständen von K28 ist geteilt
      const wohin=id=>['orchester','floeten','dirigent_auftakt','dirigent','pult'].includes(id)?'orchestergraben':id==='probe2'?'zuschauerraum':'ballettsaal';
      if(einfach(m.erledigt)){const e={};for(const[k,v]of Object.entries(m.erledigt)){const t=k.startsWith('probensaal.')?wohin(k.slice(11))+'.'+k.slice(11):k==='foyer.probensaal'?null:k;if(t)e[t]=v}m.erledigt=e}
      if(f['nuss:probensaal']){delete f['nuss:probensaal'];f['nuss:orchestergraben']=true}
      if(m.raum==='probensaal'){m.raum=f.auftrag2?'ballettsaal':'orchestergraben';m.pos=f.auftrag2?[46,92]:[24,93]}} // die Eingänge tuer und treppe
    if(einfach(m.erledigt)&&m.erledigt[PLAKAT.alt]===true){ // B11: die alte Frage am losen Plakat ist beantwortet
      const e={...m.erledigt};delete e[PLAKAT.alt];for(const k of PLAKAT.orte)e[k]=true;m.erledigt=e;
      for(const n of PLAKAT.flaggen)f[n]=true;if(!m.tasche.includes(PLAKAT.gibt))m.tasche.push(PLAKAT.gibt)}
    handPruefen(m);if(m.hand===undefined)m.hand=null;
    if(einfach(KAT)&&einfach(KAT.instrumente)) // B1: gesammelte kleine Instrumente liegen in der Tasche (große stehen an ihrem Spielort)
      for(const[id,i]of Object.entries(KAT.instrumente))if(f['instrument:'+id]&&kleinesInstrument(i)&&!m.tasche.includes(id)&&m.hand!==id)m.tasche.push(id);
    return m}

  /* Beim Betreten eines Raums: der Ort, den die Ansicht sofort auslöst, oder null */
  function eintritt(z,R){
    const r=raumVon(R,z.raum),regeln=Array.isArray(r.eintritt)?r.eintritt:[];
    for(const e of regeln){
      if(!einfach(e)||!gilt(z,e))continue;
      const o=r.orte.find(x=>x.id===e.ort);
      if(o&&sichtbar(z,o))return e.ort}
    return null}
  /* Leerer Klick: Antwort aus dem Vorrat, nie dieselbe wie zuletzt (Index in vorrat(L,raum); der allgemeine Vorrat steht vorn und hat in jedem Raum dieselben Indizes) */
  function leer(z,L,raum=z.raum,zufall=Math.random){
    merke(z);
    const S=vorrat(L,raum),pip=!!z.flaggen[PIP];
    const da=S.flatMap((l,i)=>Array.isArray(l)&&l.length&&(pip||!l.some(x=>typeof x==='string'&&x.startsWith('P|')))?[i]:[]);
    if(!da.length)return{art:'leerklick',lines:[]};
    const last=z.zaehler.zuletzt.leer,wahl=da.length>1?da.filter(i=>i!==last):da;
    const i=wahl[Math.min(Math.floor(zufall()*wahl.length),wahl.length-1)];
    z.zaehler.zuletzt.leer=i;return{art:'leerklick',lines:S[i]}}

  /* Stadtplan in der Leiste: der Ausgang zur Stadt hier (oder null) und die Antwort drinnen */
  const karteHier=(R,z)=>{const r=raumVon(R,z.raum); // in einer Nahansicht (nah:true) führt der Stadtplan erst einmal zurück: ihr Ausgang
    return r.orte.find(o=>o.art==='ausgang'&&o.ziel==='karte'&&sichtbar(z,o))||(r.nah===true?r.orte.find(o=>o.art==='ausgang'&&sichtbar(z,o)):null)||null};
  /* Ein Satz aus einem Vorrat V (Liste von Zeilen), nie derselbe zweimal hintereinander (gemerkt in zaehler.zuletzt[name]); Pip erst ab pip_da. [] ohne passenden Satz. */
  function satz(z,V,name,zufall=Math.random){
    merke(z);
    const S=Array.isArray(V)?V:[],pip=!!z.flaggen[PIP];
    const dieP=S.flatMap((t,i)=>typeof t==='string'&&t.startsWith('P|')?[i]:[]);
    /* ab pip_da sprechen Pips Sätze, wenn es welche gibt: Die Sätze der Erzählerin sind der Rückfall für die Zeit davor (dort kann das Kind noch nichts in der Hand haben) */
    const da=pip&&dieP.length?dieP:S.flatMap((t,i)=>typeof t==='string'&&(pip||!t.startsWith('P|'))?[i]:[]);
    if(!da.length)return[];
    const last=z.zaehler.zuletzt[name],wahl=da.length>1?da.filter(i=>i!==last):da;
    const i=wahl[Math.min(Math.floor(zufall()*wahl.length),wahl.length-1)];
    z.zaehler.zuletzt[name]=i;return[S[i]]}
  const karteDrinnen=(z,V,zufall=Math.random)=>({art:'drinnen',lines:satz(z,V,'drinnen',zufall)});
  /* Hand: höchstens ein Gegenstand aus der Tasche. Ein Gegenstand mit knopf (der Stadtplan) hat einen eigenen Knopf und kommt nicht in die Hand. */
  function nimm(z,g,G){
    if(!z.tasche.includes(g)||(einfach(G)&&eigen(G,g)&&einfach(G[g])&&G[g].knopf))return{ok:false};
    z.hand=g;return{ok:true,hand:g}}
  const zurueck=z=>{z.hand=null};
  const handPruefen=z=>{if(z.hand!==undefined&&z.hand!==null&&!(Array.isArray(z.tasche)&&z.tasche.includes(z.hand)))z.hand=null}; // verbraucht oder abgegeben: die Hand wird leer

  /* Karte: Stationen mit Wegen */
  const istStation=(K,s)=>eigen(K.stationen,s);
  /* Kürzester Weg heißt: die wenigsten Stationen (Breitensuche), nicht die kürzeste Linie. Bei gleich vielen entscheidet die Reihenfolge in K.wege,
     auch bei zwei Wegen zwischen denselben Stationen. Die Punkte sind Kopien, die Ansicht darf sie ändern. null: Station unbekannt oder nicht verbunden. */
  function karteWeg(K,von,nach){
    if(!istStation(K,von)||!istStation(K,nach))return null;
    const S=K.stationen,pkt=s=>[S[s].x,S[s].y];
    if(von===nach)return[pkt(von)];
    const nachbarn=s=>K.wege.flatMap(([a,b,via])=>a===s?[[b,via]]:b===s?[[a,[...via].reverse()]]:[]);
    const vor=new Map([[von,null]]),warte=[von];
    while(warte.length){const s=warte.shift();
      for(const[t,via]of nachbarn(s))if(!vor.has(t)){vor.set(t,[s,via]);warte.push(t)}}
    if(!vor.has(nach))return null;
    const kette=[];
    for(let s=nach;vor.get(s);s=vor.get(s)[0])kette.unshift([vor.get(s)[1],s]);
    return kette.reduce((pts,[via,s])=>[...pts,...via,pkt(s)],[pkt(von)]).map(p=>[...p])}
  const stationVon=(K,raum)=>eigen(K.raumStation,raum)?K.raumStation[raum]:null;
  /* Bild eines Raums je Zustand: bilder:[{wenn,nicht,bild}], die erste passende Zeile gilt, sonst bild (zum Beispiel der Orchestergraben während einer Probe mit Musikern). */
  function raumBild(z,R,raum=z.raum){
    const r=raumVon(R,raum);
    for(const b of Array.isArray(r.bilder)?r.bilder:[])if(einfach(b)&&gilt(z,b)&&typeof b.bild==='string')return b.bild;
    return r.bild}
  /* Stationen eines späteren Akts: zeige (wann sie auf der Karte erscheint) und gesperrt (Zeile mit Auskunft, solange der Akt nicht gebaut ist; dann ohne einstieg).
     stationen liefert die sichtbaren Stationen für die Karte; reise zu einer gesperrten oder unsichtbaren Station gelingt nicht und meldet die Auskunft.
     Eine Station mit braucht (Flaggen) und sperrgrund ist gesperrt, bis alle Flaggen gesetzt sind (Stationen eines Akts, der erst mit dem Auftrag beginnt). */
  const stationSichtbar=(z,s)=>!einfach(s.zeige)||gilt(z,s.zeige);
  const stationSperre=(z,s)=>!frei(z,s)?(typeof s.spaeter==='string'?s.spaeter:'E|Dieser Teil des Abenteuers kommt noch.'):typeof s.gesperrt==='string'?s.gesperrt:Array.isArray(s.braucht)&&!s.braucht.every(f=>z.flaggen[f])?s.sperrgrund:null;
  function stationen(z,K){
    return Object.entries(K.stationen).filter(([,s])=>einfach(s)&&stationSichtbar(z,s)).map(([id,s])=>{const g=stationSperre(z,s);return{id,name:s.name,x:s.x,y:s.y,gesperrt:!!g,...(g?{lines:[g]}:{})}})}
  function reise(z,R,K,station){
    if(!istStation(K,station))return{ok:false};
    const st=K.stationen[station];
    if(!stationSichtbar(z,st))return{ok:false};
    const g=stationSperre(z,st);if(g)return{ok:false,gesperrt:true,lines:[g]};
    const[r,e]=K.stationen[station].einstieg;z.pos=eingang(R,r,e);z.raum=r;neuGetan(z,'r:'+r);
    return{ok:true,raum:r,eingang:e}}

  return{neu,klon,freigabe,massstabBei,migriere,ort,sichtbar,versteckt,figurLage,figurBild,VORSPIEL_TEMPO,vorspielTempo,aufgaben,spieleMit,eintritt,neuesMoeglich,leer,karteHier,karteDrinnen,satz,nimm,zurueck,raumBild,stationen,spielen,dirigieren,dirigiere,zuordnung,ordneZu,pult,benenne,karten,lege,teile,loesung,lageRichtig,auslage,zusammensetzen,gegenstand,taschenInhalt,notenblaetter,ausloesen,geloest,gelesen,zaehle,fortschritt,notizbuch,nussknacker,knoten,waehle,kombinieren,hinweis,karteWeg,stationVon,reise,key,keyAntwort,zeilenVon,zeilenKombi,zeilenLeer,zustand};
})();
if(typeof module!=='undefined')module.exports=WELT;
