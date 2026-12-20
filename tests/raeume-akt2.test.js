/* Raum-Tests: Akt 2 (K28) und die Auflagen K29 (aufgeteilt in K29, damit node --test die Dateien parallel ausführt; gemeinsame Hilfen in tests/raeume-hilfen.js) */
const{spaeterOrt,AKT4,RAUM_IDS,MELODIEN,test,assert,fs,path,PRUEFUNG,WELT,RAEUME,KOMBI,GEGENSTAENDE,KATALOG,KARTE,LEER,PIP_WARTE,KARTE_DRINNEN,HAND_SAETZE,START,ZIEL,ZIEL_AKT1,AKTE,extra,laeufe,lauf,hauptlauf,hauptAlle,irgendwo,wurzel,da,alleOrte,AKT1,AKT2,akt1Orte,AKT1_MELODIEN,knoten,antworten,nieZugleich,ort,zeilen,kopie,HAUPTWEG_KNOTEN,ohneGespraeche,loesbarOhne,verstecke,SZENE,gespraech,abschluss,garantiert,SZENE_LEHRT,szeneSchluss,zeilenMitWissen,VORAUS,fehlerWissen,ZUSTAENDE,reihe,allesErkundet,knotenText,REGEL,skala,kind,MASSSTAB,HELD_BASIS,PIP_NAH,PIP_FERN,PIP_HOCH,TIPPKREIS,kastenKreis,figurenAm,pultSoll,imZimmer,TUEREN,nachBlatt1,alleFlaggen,amMarkt,nachAkt1,imAkt2,nachBlatt3,erreichbareRaeume,AKT3,AKT3_ALT,akt3Ort}=require('./raeume-hilfen.js');
/* Suchläufe über eine veränderte Welt beginnen bei einem echten Stand aus dem Hauptlauf am Anfang des Blatts (Suchlauf je Abschnitt, schneller) */
const ab=(n,R,start,ziel)=>PRUEFUNG.loesbar(R,KOMBI,start,ziel,{karte:KARTE,max:50000});
const start3=()=>hauptAlle().find(z=>z.flaggen.auftrag2&&z.raum==='orchestergraben'&&!z.tasche.some(g=>/^blatt3_|^requisiten$/.test(g))&&!z.flaggen.staebe_geordnet);
const ziel3=z=>z.blaetter.includes('b3');
const start4=()=>hauptAlle().find(z=>z.flaggen.blatt3_benannt&&!z.flaggen['gelernt:handlung2']&&!z.tasche.some(g=>/^blatt4_/.test(g))&&!z.flaggen['gelernt:suessigkeiten']);

/* ---- K28 Etappe a: Akt 2, Räume und Auftakt ---- */
test('Akt 2: fünf neue Räume, alle noch ohne Aufnahmen; zwei neue Stationen auf der Karte mit Wegen',()=>{
  for(const rid of AKT2){assert.equal(RAEUME[rid].fertig,false,rid);assert.ok(RAEUME[rid].massstab,rid)}
  assert.deepEqual(KARTE.stationen.suesswaren.einstieg,['suesswaren_aussen','strasse']);assert.deepEqual(KARTE.stationen.buehnenbau.einstieg,['buehnenbau_aussen','strasse']);
  for(const s of['suesswaren','buehnenbau'])assert.ok(WELT.karteWeg(KARTE,'markt',s),s+' ohne Weg');
  for(const r of['ballettsaal','zuschauerraum','orchestergraben'])assert.equal(KARTE.raumStation[r],'theater',r);
});
test('Akt 2: Laden und Werkstatt sind vor dem Auftrag des Dirigenten zu und sagen, wohin und wann; danach offen',()=>{
  for(const[rid,id]of[['suesswaren_aussen','tuer'],['buehnenbau_aussen','tor']]){
    const z=WELT.neu(RAEUME,START);for(const f of SZENE)z.flaggen[f]=true;z.raum=rid;
    const r=WELT.ausloesen(z,RAEUME,id,null);assert.equal(r.art,'gesperrt',rid);assert.ok(r.sperrgrund.includes(ort(rid,id).fuehrt),rid);
    const y=nachAkt1();y.raum=rid;const u=WELT.klon(y);assert.equal(WELT.ausloesen(u,RAEUME,id,rid==='buehnenbau_aussen'?'requisiten':null).art==='ausgang',false,rid+': nicht schon mit dem Ende von Akt 1');
    y.flaggen.auftrag2=true;if(rid==='buehnenbau_aussen')y.tasche.push('requisiten'); // K28b: die Werkstatt öffnet mit den Requisiten der Händlerin
    assert.equal(WELT.ausloesen(y,RAEUME,id,rid==='buehnenbau_aussen'?'requisiten':null).art,'ausgang',rid)}
});
test('Auftakt: beim ersten Betreten probt das Orchester (Streicher, Probe), dann gibt der Dirigent den Auftrag und erklärt die drei Wortpaare',()=>{
  const z=nachAkt1();z.raum='foyer';WELT.ausloesen(z,RAEUME,'zuschauerraum',null);assert.equal(z.raum,'zuschauerraum');
  WELT.ausloesen(z,RAEUME,'graben',null);assert.equal(z.raum,'orchestergraben');assert.equal(WELT.eintritt(z,RAEUME),'orchester');
  assert.equal(WELT.raumBild(z,RAEUME),'img/szenen/orchestergraben-probe.jpg','während der Probe sitzen Musiker im Bild');
  const o=ort('orchestergraben','orchester');assert.equal(o.fassung,'streicher');assert.ok(o.probe);assert.equal(o.nennt,true);
  const h=WELT.ausloesen(z,RAEUME,'orchester',null);assert.equal(h.art,'hoeren');assert.match(h.lines.join(' '),/Ouvertüre/);assert.ok(z.flaggen['kennt:ouverture']);
  assert.equal(WELT.eintritt(z,RAEUME),'dirigent_auftakt');
  const d=ort('orchestergraben','dirigent_auftakt');assert.equal(d.gefuehrt,true);
  let k='abbruch',schritte=0;
  while(k&&schritte++<10){const n=WELT.knoten(z,RAEUME,'dirigent_auftakt',k);if(n.wissen)WELT.gelesen(z,n.wissen);const a=WELT.waehle(z,RAEUME,'dirigent_auftakt',k,0);k=a.weiter}
  assert.ok(z.flaggen.auftrag2&&z.flaggen['gelernt:beschreiben']&&z.flaggen['gelernt:ouverture']);
  assert.equal(WELT.raumBild(z,RAEUME),'img/szenen/orchestergraben.jpg','in der Pause liegen die Instrumente auf den Stühlen');
  assert.equal(WELT.eintritt(z,RAEUME),null);
  assert.equal(WELT.ausloesen(z,RAEUME,'orchester',null).art,'pause','zwischen den Proben stimmen die Musiker');
  assert.match(KATALOG.wissen.ouverture.text,/Celli und die Kontrabässe/);
  assert.match(ort('orchestergraben','dirigent_auftakt').knoten.hell.lines.join(' '),/Streicher sind die Instrumente mit Saiten.*tiefsten von ihnen Pause: die Celli und die Kontrabässe/,'der Dirigent erklärt die Streicher und begründet den hellen Klang');
});
test('Auftakt: die Frage nach der Ouvertüre hat drei Antworten, jede führt weiter, ohne Tadel',()=>{
  const n=ort('orchestergraben','dirigent_auftakt').knoten.frage;
  assert.equal(n.optionen.length,3);assert.ok(n.optionen.every(a=>a.weiter));
  assert.ok(!/falsch|nein/i.test(ort('orchestergraben','dirigent_auftakt').knoten.anders.lines.join(' ')));
});
test('Kinder der Tanzgruppe: Warja, Kolja und Sonja mit Bild und eigenem Sprecher; Sonja tanzt die Clara, Kolja träumt',()=>{
  const k={warja:'W',kolja:'N',sonja:'S'};
  for(const[id,sp]of Object.entries(k)){const o=ort('ballettsaal',id);assert.equal(o.figur,id);da('img/fig/'+id+'.webp');
    for(const n of Object.values(o.knoten))for(const l of n.lines)assert.ok(l.startsWith(sp+'|'),id+': '+l)}
  assert.match(zeilen(ort('ballettsaal','sonja')),/tanze die Clara/);assert.match(zeilen(ort('ballettsaal','kolja')),/geträumt/);
  assert.match(zeilen(ort('ballettsaal','warja')),/Tante hat den Süßwarenladen/);
});
test('Akt 2 beginnt nicht vor Akt 1: kein Ort im Theater von Akt 2, im Laden oder in der Werkstatt ist vor akt1_ende erreichbar',()=>{
  assert.equal(irgendwo(z=>!z.flaggen.akt1_ende&&['ballettsaal','zuschauerraum','orchestergraben','suesswaren','buehnenbau'].includes(z.raum)),false);
});

/* ---- K28 Etappe b: Blatt 3, die Ouvertüre ---- */
test('Blatt 3, Stück A: am Dirigentenpult zwei Durchgänge (leise und schnell, dann langsam und laut) mit Rückmeldung je Abweichung',()=>{
  const z=imAkt2();z.raum='orchestergraben';
  const d=WELT.dirigieren(z,RAEUME,'pult',KATALOG);assert.equal(d.fassung,'orchester');assert.equal(d.durchgaenge,2);da(d.klang);
  assert.equal(WELT.dirigiere(z,RAEUME,'pult',d.start).art,'noch','der Start passt nie');
  assert.match(WELT.dirigiere(z,RAEUME,'pult',{tempo:4,laut:4}).lines.join(' '),/Donnerwetter/);
  assert.equal(WELT.dirigiere(z,RAEUME,'pult',{tempo:4,laut:0}).art,'weiter');
  const r=WELT.dirigiere(z,RAEUME,'pult',{tempo:0,laut:4});assert.equal(r.art,'richtig');assert.equal(r.gibt,'blatt3_a');
});
test('Blatt 3, Stück B: Klangstäbe von tief nach hoch (Töne c6, e6, g6, c7 des Glockenspiels), danach schenkt die Händlerin das Glockenspiel',()=>{
  const o=ort('suesswaren','ladentisch');assert.deepEqual(o.raetsel.karten.map(k=>k.ton),['c6','e6','g6','c7']);
  for(const k of o.raetsel.karten)da(k.klang);
  assert.deepEqual(o.braucht,['gelernt:beschreiben']);
  const z=imAkt2();z.raum='suesswaren';
  assert.equal(WELT.lege(z,RAEUME,'ladentisch',['stab_c7','stab_g6','stab_e6','stab_c6']).art,'falsch');
  const r=WELT.lege(z,RAEUME,'ladentisch',['stab_c6','stab_e6','stab_g6','stab_c7']);assert.equal(r.art,'richtig');assert.equal(r.gibt,'blatt3_b');
  assert.equal(WELT.ausloesen(z,RAEUME,'haendlerin').knoten,'glocken');
  assert.equal(WELT.waehle(z,RAEUME,'haendlerin','glocken',0).weiter,'glocken2');assert.ok(z.flaggen['instrument:glockenspiel']);
  assert.equal(WELT.knoten(z,RAEUME,'haendlerin','glocken2').zeigt,'tasche');
  assert.equal(WELT.ausloesen(z,RAEUME,'haendlerin').knoten,'hallo','das Geschenk kommt nur einmal');
  const g=KATALOG.instrumente.glockenspiel;assert.deepEqual([g.art,g.lage],['melodie',1]);
});
test('Blatt 3, Stück C: Botengang mit den Requisiten (Hand, Tor nimmt sie), dann die Beschreibungsfrage beim Bühnenbauer',()=>{
  const z=imAkt2();z.raum='suesswaren';
  const h=WELT.knoten(z,RAEUME,'haendlerin','hallo');assert.ok(h.optionen.some(a=>a.text==='Brauchen Sie Hilfe?'));
  const i=WELT.knoten(z,RAEUME,'haendlerin','hilfe').optionen.find(a=>/Mach ich/.test(a.text)).i;WELT.waehle(z,RAEUME,'haendlerin','hilfe',i);
  assert.ok(z.tasche.includes('requisiten'));
  z.raum='buehnenbau_aussen';
  assert.equal(WELT.ausloesen(z,RAEUME,'tor',null).art,'gesperrt','ohne die Requisiten in der Hand bleibt das Tor zu');
  const r=WELT.ausloesen(z,RAEUME,'tor','requisiten');assert.equal(r.art,'ausgang');assert.equal(r.abgelegt,'requisiten');assert.ok(!z.tasche.includes('requisiten'));
  const b=ort('buehnenbau','buehnenbauer').knoten.brummen;
  assert.deepEqual(b.vorspiel,{instrument:'kontrabass',melodie:'walzer'});
  const rich=b.optionen.find(a=>a.gibt==='blatt3_c');assert.equal(rich.text,'Tief und langsam');
  assert.ok(b.optionen.filter(a=>!a.gibt).every(a=>a.weiter==='nochmal'),'eine andere Antwort führt freundlich zurück');
  assert.equal(KATALOG.instrumente.kontrabass.gross,true);
});
test('Blatt 3: drei Stücke ergeben das Notenblatt, Tschaikowski erkennt es sofort (start), das Pult fragt nach der Ouvertüre',()=>{
  const t=ort('arbeitszimmer','tsch');
  const s=t.start.findIndex(e=>e.knoten==='gefunden3');assert.ok(s>=0);
  assert.deepEqual(t.start[s],{wenn:['blatt3_ganz'],nicht:['tsch_blatt3'],knoten:'gefunden3'});
  assert.ok(s<t.start.findIndex(e=>e.knoten==='wieder'),'vor der gewöhnlichen Begrüßung');
  const z=imAkt2();z.tasche=['blatt3_a','blatt3_b','blatt3_c'];z.raum='arbeitszimmer';
  WELT.zusammensetzen(z,KOMBI,'b3',WELT.loesung(KOMBI,'b3'));assert.ok(z.tasche.includes('notenblatt3')&&z.flaggen.blatt3_ganz);
  assert.equal(WELT.ausloesen(z,RAEUME,'tsch').knoten,'gefunden3');
  WELT.waehle(z,RAEUME,'tsch','gefunden3',0);assert.ok(z.flaggen.tsch_blatt3);
  const p=ort('arbeitszimmer','notenpult3');assert.equal(p.raetsel.benennen,'ouverture');assert.deepEqual(Object.keys(p.raetsel.vergleich).sort(),['marsch','walzer']);
  assert.match(p.nach.join(' '),/ganz am Anfang/);assert.match(p.nach.join(' '),/tiefen Streicher/);
  assert.equal(WELT.ausloesen(z,RAEUME,'notenpult3','notenblatt3').art,'raetsel');
  assert.equal(WELT.benenne(z,RAEUME,'notenpult3',KATALOG,'ouverture').art,'richtig');assert.ok(z.blaetter.includes('b3'));
});
test('Blatt 3: Tschaikowski rät mit losen Stücken, mit dem ganzen Blatt und am Pult; die start-Einträge sind eindeutig geordnet',()=>{
  const t=ort('arbeitszimmer','tsch'),ids=t.rat.reihen.map(r=>r.id);
  for(const id of['b3_nennen','b3_zeigen','b3_zusammen','b3_suchen'])assert.ok(ids.includes(id),id);
  assert.ok(ids.indexOf('b3_zusammen')<ids.indexOf('b3_suchen'));
  const knoten=t.start.map(e=>e.knoten);assert.equal(new Set(knoten).size,knoten.length,'jeder Startknoten einmal');
  assert.equal(t.start[t.start.length-1].knoten,'hallo');
});
test('Suchläufe Blatt 3: jedes Stück ist nötig (ab dem Auftrag des Dirigenten), jedes kann als erstes kommen, Blatt 3 geht nicht vor Akt 2',()=>{
  assert.ok(start3()&&ziel3(start3())===false,'Startstand für Blatt 3');
  assert.equal(ab('k28b:mit',RAEUME,start3(),ziel3).loesbar,true,'vom Startstand aus ist Blatt 3 erreichbar');
  const ziel=z=>z.blaetter.includes('b3');
  assert.equal(irgendwo(ziel),true);
  for(const[rid,id,feld]of[['orchestergraben','pult','gibt'],['suesswaren','ladentisch','gibt']]){const R=kopie(RAEUME);delete R[rid].orte.find(o=>o.id===id)[feld];assert.equal(ab('k28b:ohne:'+id,R,start3(),ziel).loesbar,false,id)}
  const R=kopie(RAEUME);for(const a of R.buehnenbau.orte.find(o=>o.id==='buehnenbauer').knoten.brummen.optionen)delete a.gibt;assert.equal(ab('k28b:ohne:brummen',R,start3(),ziel).loesbar,false,'brummen');
  const S=['blatt3_a','blatt3_b','blatt3_c'];
  for(const s of S)assert.equal(irgendwo(z=>z.tasche.includes(s)&&S.filter(x=>x!==s).every(x=>!z.tasche.includes(x))),true,s+' als erstes Stück');
  assert.equal(irgendwo(z=>S.some(x=>z.tasche.includes(x))&&!z.flaggen.akt1_ende),false);
});

/* ---- K28 Etappe c: die Katastrophe und Blatt 4, der Tanz der Rohrflöten ---- */
test('Katastrophe: nach Blatt 3 ist in der Werkstatt ein Seil gerissen; der Bühnenbauer erzählt die zweite Hälfte (Schluss vorsichtig)',()=>{
  const z=nachBlatt3();z.raum='buehnenbau';
  assert.equal(WELT.ausloesen(z,RAEUME,'buehnenbauer').knoten,'unglueck');
  const k=ort('buehnenbau','buehnenbauer').knoten;
  assert.match(k.unglueck.lines.join(' '),/Seil ist gerissen/);assert.equal(k.handlung2b.wissen,'handlung2');
  assert.match(k.handlung2b.lines.join(' '),/Clara wieder zu Hause/);assert.doesNotMatch(k.handlung2b.lines.join(' '),/Aufführung/,'kein Zeitbruch: Der Blick von heute steht nur im Notizbuch');assert.match(KATALOG.wissen.handlung2.text,/jede Aufführung zeigt das ein wenig anders/);
  assert.equal(WELT.sichtbar(z,ort('buehnenbau','kulissen')),false);assert.equal(WELT.sichtbar(z,ort('buehnenbau','stimmung')),true);
  const v=imAkt2();assert.equal(WELT.sichtbar(v,ort('buehnenbau','stimmung')),false,'vor Blatt 3 steht alles');
});
test('Katastrophe: Kulissen ordnen (vier Bildkarten in der Reihenfolge der Geschichte), dann die Stimmung zuordnen; Lohn Stück und Kontrabass',()=>{
  const o=ort('buehnenbau','modell_ordnen');assert.deepEqual(o.raetsel.karten.map(k=>k.id),['k_wald','k_schloss','k_fest','k_blumen']);
  for(const k of o.raetsel.karten)da(k.bild);
  const z=nachBlatt3({'gelernt:handlung2':true});z.raum='buehnenbau';
  assert.equal(WELT.ordneZu(z,RAEUME,'stimmung',{}).art,'gesperrt','erst ordnen');
  assert.equal(WELT.lege(z,RAEUME,'modell_ordnen',['k_wald','k_schloss','k_fest','k_blumen']).art,'richtig');
  const zu=WELT.zuordnung(z,RAEUME,'stimmung',()=>0);assert.equal(zu.paare.length,4);assert.ok(zu.paare.every(p=>p.vorspiel.instrument==='kontrabass'));
  assert.equal(WELT.ordneZu(z,RAEUME,'stimmung',{k_wald:'leicht',k_schloss:'zart',k_fest:'wirbelnd',k_blumen:'schwingend'}).art,'falsch');
  const r=WELT.ordneZu(z,RAEUME,'stimmung',{k_wald:'wirbelnd',k_schloss:'zart',k_fest:'leicht',k_blumen:'schwingend'});
  assert.equal(r.art,'richtig');assert.equal(r.gibt,'blatt4_a');assert.ok(z.flaggen.buehnenbild_steht);
  assert.equal(WELT.ausloesen(z,RAEUME,'buehnenbauer').knoten,'bass');
  assert.equal(WELT.waehle(z,RAEUME,'buehnenbauer','bass',0).weiter,'bass2');assert.ok(z.flaggen['instrument:kontrabass']);
  assert.equal(WELT.knoten(z,RAEUME,'buehnenbauer','bass2').zeigt,undefined);assert.match(zeilen(ort('buehnenbau','buehnenbauer')),/in den Orchestergraben bringen/);
  const k=ort('orchestergraben','kontrabass');assert.deepEqual([k.spielbar,k.zeige],['kontrabass',{wenn:['instrument:kontrabass']}]);assert.match(zeilen(ort('buehnenbau','buehnenbauer')),/passt nie im Leben in die Tasche/);
  assert.ok(!/Süskind/.test(zeilen(ort('buehnenbau','buehnenbauer'))));
});
test('Blatt 4, Stück B: nach der Katastrophe proben die Flöten (Ortsfassung, nennt den Tanz der Rohrflöten), die Probe mit Bühnenbild spielt zwei Ausschnitte',()=>{
  const z=nachBlatt3({buehnenbild_steht:true,'gelernt:handlung2':true,kulissen_geordnet:true});z.raum='orchestergraben';
  assert.equal(WELT.eintritt(z,RAEUME),'floeten');
  const h=WELT.ausloesen(z,RAEUME,'floeten',null);assert.equal(h.art,'hoeren');assert.ok(z.flaggen['kennt:rohrfloeten']);assert.equal(ort('orchestergraben','floeten').fassung,'floeten');
  const p=ort('zuschauerraum','probe2');assert.deepEqual(p.raetsel.klaenge.map(k=>k.fassung),['orchester','orchester']);
  for(const k of p.raetsel.klaenge)da(KATALOG.melodien[k.melodie].klang[k.fassung]);
  assert.match(h.lines.join(' '),/Zuschauerraum/,'der Dirigent schickt das Kind hinauf');z.raum='zuschauerraum';
  assert.equal(WELT.raumBild(z,RAEUME),'img/szenen/zuschauerraum-probe.jpg','der Vorhang ist offen');
  assert.equal(WELT.ausloesen(z,RAEUME,'probe2',null).art,'raetsel');assert.equal(WELT.geloest(z,RAEUME,'probe2').gibt,'blatt4_b');
});
test('Blatt 4, Stück C: die Händlerin erzählt von den Süßigkeiten der Tänze, in der Marzipanschachtel liegt das Stück',()=>{
  const z=nachBlatt3();z.raum='suesswaren';
  const n=WELT.knoten(z,RAEUME,'haendlerin','hallo');assert.ok(n.optionen.some(a=>/Süßes mit dem Ballett/.test(a.text)));
  const t=ort('suesswaren','haendlerin').knoten.taenze;assert.match(t.lines.join(' '),/beim Tanz der Rohrflöten tanzt das Marzipan/);assert.doesNotMatch(t.lines.join(' '),/Aufführung/,'kein Zeitbruch: 1892 gibt es noch keine vielen Aufführungen');
  const s=ort('suesswaren','schachtel');assert.equal(s.raetsel.a[0],'Marzipan');assert.deepEqual(s.braucht,['gelernt:suessigkeiten']);
  const v=imAkt2();v.raum='suesswaren';assert.equal(WELT.ausloesen(v,RAEUME,'schachtel',null).art,'unsichtbar','vor Blatt 3 nicht da');
});
test('Blatt 4: Rohrflöten im Katalog (Takte 3 bis 18, 2/4, eine Oktave tiefer notiert), Notenpult, Tschaikowski erkennt das Blatt, Lernkern',()=>{
  const m=KATALOG.melodien.rohrfloeten;assert.equal(m.takt,'2/4');assert.deepEqual(m.takte,[3,18]);assert.equal(m.noten.length,58);assert.equal(m.profi.noten.length,101);for(const f of Object.values(m.klang))da(f);
  const p=ort('arbeitszimmer','notenpult4');assert.equal(p.raetsel.benennen,'rohrfloeten');assert.match(p.nach.join(' '),/Drei Flöten/);assert.match(p.nach.join(' '),/hell und hüpfend/);
  const t=ort('arbeitszimmer','tsch');const i=t.start.findIndex(e=>e.knoten==='gefunden4');assert.deepEqual(t.start[i],{wenn:['blatt4_ganz'],nicht:['tsch_blatt4'],knoten:'gefunden4'});
  for(const id of['b4_nennen','b4_zeigen','b4_zusammen','unglueck','b4_suchen'])assert.ok(t.rat.reihen.some(r=>r.id===id),id);
  const z=nachBlatt3({tsch_blatt4:true,'kennt:rohrfloeten':true,'gehoert:rohrfloeten':true});z.tasche.push('notenblatt4');z.raum='arbeitszimmer';
  assert.equal(WELT.ausloesen(z,RAEUME,'notenpult4','notenblatt4').art,'raetsel');assert.equal(WELT.benenne(z,RAEUME,'notenpult4',KATALOG,'rohrfloeten').art,'richtig');
});
test('Suchläufe Blatt 4: jedes Stück nötig (ab Blatt 3), Reihenfolge frei, kein Stück vor der Katastrophe, das Kulissenrätsel vor dem Bühnenbild',()=>{
  assert.ok(start4(),'Startstand für Blatt 4');
  assert.equal(ab('k28c:mit',RAEUME,start4(),z=>z.blaetter.includes('b4')).loesbar,true,'vom Startstand aus ist Blatt 4 erreichbar');
  const ziel=z=>z.blaetter.includes('b4');
  assert.equal(irgendwo(ziel),true);
  for(const[rid,id]of[['buehnenbau','stimmung'],['zuschauerraum','probe2'],['suesswaren','schachtel']]){const R=kopie(RAEUME);delete R[rid].orte.find(o=>o.id===id).gibt;assert.equal(ab('k28c:ohne:'+id,R,start4(),ziel).loesbar,false,id)}
  const S=['blatt4_a','blatt4_b','blatt4_c'];
  for(const s of S)if(s!=='blatt4_b')assert.equal(irgendwo(z=>z.tasche.includes(s)&&S.filter(x=>x!==s).every(x=>!z.tasche.includes(x))),true,s+' als erstes Stück');
  assert.equal(irgendwo(z=>S.some(x=>z.tasche.includes(x))&&!z.flaggen.blatt3_benannt),false);
  assert.equal(irgendwo(z=>z.tasche.includes('blatt4_b')&&!z.flaggen.buehnenbild_steht),false);
});

/* ---- K28 Etappe d: Ende von Akt 2 ---- */
test('Ende von Akt 2: mit vier Blättern fasst Tschaikowski zusammen, schickt zum Hafen und meldet akt_ende 2',()=>{
  const z=nachBlatt3({blatt4_benannt:true,tsch_blatt4:true,blatt4_ganz:true,buehnenbild_steht:true});z.blaetter.push('b4');z.raum='arbeitszimmer';
  assert.ok(ZIEL(z)&&ZIEL_AKT1(z));
  assert.equal(WELT.ausloesen(z,RAEUME,'tsch').knoten,'ende2');
  const n=ort('arbeitszimmer','tsch').knoten.ende2;assert.equal(n.wissen,'akt2');assert.match(n.lines.join(' '),/Hafen/);assert.match(n.lines.join(' '),/Paris/);
  const a=WELT.waehle(z,RAEUME,'tsch','ende2',0);assert.equal(a.akt_ende,2);assert.ok(z.flaggen.akt2_ende);
  assert.notEqual(WELT.ausloesen(z,RAEUME,'tsch').knoten,'ende2','danach wie gewohnt');
});
test('Ende von Akt 2: Hafen und Instrumentenbauer erscheinen auf der Karte, gesperrt mit Auskunft',()=>{
  const z=nachBlatt3();
  assert.ok(!WELT.stationen(z,KARTE).some(s=>['hafen','instrumentenbauer'].includes(s.id)),'vorher unsichtbar');
  z.flaggen.akt2_ende=true;
  const s=WELT.stationen(z,KARTE).filter(x=>['hafen','instrumentenbauer'].includes(x.id));
  assert.equal(s.length,2);assert.ok(s.every(x=>x.gesperrt&&x.lines.length));
  assert.equal(WELT.reise(z,RAEUME,KARTE,'hafen').gesperrt,true);
  for(const id of['hafen','instrumentenbauer'])assert.ok(WELT.karteWeg(KARTE,'markt',id),id+' ohne Weg');
});
test('Die Akte: Ziel je Akt, Akt 1 und Akt 2 sind freigegeben (Akt 2 seit Version 0.17.0-alpha, Entscheidung des Auftraggebers vom 16.12.2026), Akt 3 seit 0.20.0-alpha, Akt 4 seit 0.21.0-alpha',()=>{
  assert.deepEqual(AKTE.map(a=>[a.akt,a.freigegeben]),[[1,true],[2,true],[3,true],[4,true]]);
  assert.equal(AKTE[0].ziel,ZIEL_AKT1);assert.equal(AKTE[1].ziel,ZIEL);assert.equal(AKTE[2].ziel,require('../raeume.js').ZIEL_AKT3);assert.equal(typeof AKTE[3].ziel,'function');
  assert.equal(ort('foyer','zuschauerraum').akt_ende,1,'die Tür in Akt 2 trägt das Ende von Akt 1');
});
test('Suchlauf Akt 2: vier Blätter sind erreichbar, ohne Sackgasse; kein Ort bleibt unerreicht',()=>{
  const r=hauptlauf();assert.equal(r.loesbar,true);assert.deepEqual(r.sackgassen,[]);assert.deepEqual(r.nie.filter(k=>!spaeterOrt(k)),[]);
  assert.ok(r.alle.some(z=>z.flaggen.akt2_ende),'das Ende von Akt 2 wird erreicht');assert.ok(!r.alle.some(z=>z.flaggen.auftrag3),'der Hauptlauf hält am Ende von Akt 2');
});
test('Alte Stände am Ende von Akt 1 (Rundbogentür schon als Ansehen-Ort angetippt) bekommen den Übergang in Akt 2',()=>{
  const alt={raum:'foyer',pos:[60,88],tasche:['karte'],blaetter:['b1','b2'],flaggen:{pip_da:true,hat_karte:true,akt1_ende:true,blatt1_benannt:true,blatt2_benannt:true},erledigt:{'foyer.zuschauerraum':true,'foyer.probensaal':true},stufe:{}};
  const m=WELT.migriere(alt);assert.equal(m.erledigt['foyer.zuschauerraum'],undefined);assert.equal(m.erledigt['foyer.probensaal'],undefined);assert.equal(alt.erledigt['foyer.zuschauerraum'],true,'migriere ändert den alten Stand nicht');
  assert.equal(WELT.ausloesen(m,RAEUME,'zuschauerraum',null).akt_ende,1);
  const drin=WELT.migriere({...alt,flaggen:{...alt.flaggen,'gehoert:ouverture':true}});assert.equal(drin.erledigt['foyer.zuschauerraum'],true,'wer schon im Orchestergraben war, behält den Stand');
});
test('ZIEL von Akt 2 braucht alle vier Blätter, ZIEL_AKT1 die ersten zwei',()=>{
  const z=WELT.neu(RAEUME,START);
  for(const[b,akt1,akt2]of[[['b1'],false,false],[['b1','b2'],true,false],[['b1','b2','b3'],true,false],[['b1','b2','b4'],true,false],[['b1','b2','b3','b4'],true,true]]){
    z.blaetter=b;assert.equal(ZIEL_AKT1(z),akt1,b.join());assert.equal(ZIEL(z),akt2,b.join())}
});

/* ---- K29 B1: Freigabe-Schnitt nach Akt 1 ---- */
test('Solange Akt 2 nicht freigegeben ist (die Rundbogentür führt nicht hinein), ist kein Ort eines Raums von Akt 2 auslösbar',()=>{
  const R=kopie(RAEUME);R.foyer.orte.find(o=>o.id==='zuschauerraum').braucht=['akt2_freigegeben']; // die Ansicht tritt nicht ein
  const r=PRUEFUNG.loesbar(R,KOMBI,START,ZIEL_AKT1,{karte:KARTE,max:300000});
  assert.equal(r.loesbar,true,'Akt 1 bleibt lösbar');
  const akt2=AKT2.flatMap(rid=>RAEUME[rid].orte.map(o=>rid+'.'+o.id));
  assert.deepEqual(akt2.filter(k=>!r.nie.includes(k)),[],'auslösbar, obwohl Akt 2 nicht freigegeben ist');
  for(const id of['hafen','instrumentenbauer','suesswaren','buehnenbau'])assert.ok(KARTE.stationen[id].gesperrt||KARTE.stationen[id].braucht,id+' ist nicht gesperrt');
});
test('Ohne den Auftrag des Dirigenten ist kein Raum von Akt 2 außer Zuschauerraum und Orchestergraben betretbar; Laden und Werkstatt sind auf der Karte gesperrt mit Auskunft',()=>{
  assert.ok(!hauptAlle().some(z=>!z.flaggen.auftrag2&&AKT2.filter(r=>!['zuschauerraum','orchestergraben'].includes(r)).includes(z.raum)));
  for(const s of['suesswaren','buehnenbau']){assert.deepEqual(KARTE.stationen[s].braucht,['auftrag2'],s);assert.match(KARTE.stationen[s].sperrgrund,/^P\|/)}
  for(const[rid,id]of[['suesswaren_aussen','tuer'],['buehnenbau_aussen','tor']])assert.ok(ort(rid,id).braucht.includes('auftrag2'),rid+'.'+id);
  const z=nachAkt1();const s=WELT.reise(z,RAEUME,KARTE,'suesswaren');assert.equal(s.gesperrt,true);
  z.flaggen.auftrag2=true;assert.equal(WELT.reise(z,RAEUME,KARTE,'suesswaren').ok,true);
});

/* ---- K29 B3: Pips Hilfe kennt jeden Stand ---- */
test('Pips Hilfe: in keinem Zustand vor dem Ziel ist der Hinweis leer; ein Weg-Hinweis nennt einen erreichbaren Raum mit sichtbarem Ziel',()=>{
  for(const rid of Object.keys(RAEUME))assert.equal(RAEUME[rid].weiter.length,3,rid+' ohne weiter');
  let weg=0;
  for(const z of hauptAlle()){if(ZIEL(z))continue;
    const h=WELT.hinweis(WELT.klon(z),RAEUME,KOMBI,()=>0.5,null,KARTE);
    assert.ok(h&&h.text,'kein Hinweis in '+z.raum+' '+Object.keys(z.flaggen).join(','));
    if(h.weiter){weg++;
      assert.ok(erreichbareRaeume(z).has(h.weiter.raum),h.weiter.raum+' ist von '+z.raum+' aus nicht erreichbar');
      assert.ok(WELT.sichtbar(z,ort(h.weiter.raum,h.weiter.ort)),h.weiter.raum+'.'+h.weiter.ort+' ist nicht sichtbar')}}
  assert.ok(weg>1000,'der Weg-Hinweis wird geprüft ('+weg+')');
});
test('Pips Weg-Hinweis: drei Stufen, die erste sagt nur, dass es hier nichts mehr gibt; keine Stufe nennt eine Lösung',()=>{
  for(const[rid,r]of Object.entries(RAEUME)){assert.match(r.weiter[0],/Hier bist du fertig/);assert.match(r.weiter[1],/Ich glaube, es geht/,rid);
    assert.ok(!/\d|Schlüssel|Zahl|heißt/.test(r.weiter.join(' ')),rid)}
});

/* ---- K29 B5: Sachtests statt Zustandszahl ---- */
test('Voraussetzungen von Akt 2 halten in jedem Zustand des Hauptlaufs (Pult, Klangstäbe, Kulissen, Schachtel)',()=>{
  const Z=hauptAlle(),nie=(p,was)=>assert.ok(!Z.some(p),was);
  assert.ok(ort('orchestergraben','pult').braucht.includes('auftrag2'),'das Dirigentenpult braucht den Auftrag');
  nie(z=>z.erledigt['orchestergraben.pult']&&!z.flaggen.auftrag2,'Dirigentenpult ohne Auftrag gelöst');
  nie(z=>z.flaggen.staebe_geordnet&&!z.flaggen['gelernt:beschreiben'],'Klangstäbe ohne die Wortpaare');
  nie(z=>z.flaggen.buehnenbild_steht&&!z.flaggen.kulissen_geordnet,'Stimmung ohne geordnete Kulissen');
  nie(z=>z.flaggen.kulissen_geordnet&&!z.flaggen['gelernt:handlung2'],'Kulissen ohne die zweite Hälfte der Geschichte');
  nie(z=>z.tasche.includes('blatt4_c')&&!z.flaggen['gelernt:suessigkeiten'],'Marzipanstück ohne das Wissen der Händlerin');
  nie(z=>['suesswaren','buehnenbau','suesswaren_aussen','buehnenbau_aussen'].includes(z.raum)&&!z.flaggen.akt1_ende,'Laden oder Werkstatt in Akt 1');
  assert.ok(Z.some(z=>z.erledigt['orchestergraben.pult'])&&Z.some(z=>z.flaggen.buehnenbild_steht),'die Rätsel werden im Lauf gelöst');
});
test('Die Akte tragen Titel und Ausblick; das ganze Spiel hat acht Blätter; der Ausblick nach Akt 1 verspricht nichts, solange Akt 2 nicht freigegeben ist',()=>{
  const{BLAETTER_GESAMT}=require('../raeume.js');assert.equal(BLAETTER_GESAMT,8);
  assert.deepEqual(AKTE.map(a=>a.titel),['Ankunft und Auftrag','Durch den Schnee ins Süßigkeitenreich','Im Reich der Süßigkeiten','Orchester und Uraufführung']);
  for(const a of AKTE)assert.ok(a.ausblick.length>=1&&a.ausblick.length<=2,a.akt);
  if(!AKTE[1].freigegeben)assert.ok(!/Probe|Akt 2|Süßwaren|Werkstatt|geht es weiter|gleich/i.test(AKTE[0].ausblick.join(' ')),'Ausblick verspricht Akt 2: '+AKTE[0].ausblick);
  assert.deepEqual(PRUEFUNG.pruefen(RAEUME,KOMBI,START,{...extra,akte:AKTE,blaetterGesamt:BLAETTER_GESAMT}),[]);
});
test('K30: Dev-Stände aus dem Probensaal (K28) werden auf Ballettsaal, Orchestergraben und Zuschauerraum umgehängt',()=>{
  const alt={raum:'probensaal',pos:[46,92],tasche:['karte'],blaetter:['b1','b2'],flaggen:{pip_da:true,hat_karte:true,akt1_ende:true,auftrag2:true,'gehoert:ouverture':true,'nuss:probensaal':true},
    erledigt:{'probensaal.pult':true,'probensaal.probe2':true,'probensaal.bank':true,'foyer.probensaal':true,'markt.stand':true},stufe:{}};
  const m=WELT.migriere(alt);
  assert.equal(m.raum,'ballettsaal');assert.deepEqual(m.pos,RAEUME.ballettsaal.eingaenge.tuer);
  assert.deepEqual(Object.keys(m.erledigt).filter(k=>!k.startsWith('arbeitszimmer.')).sort(),['ballettsaal.bank','markt.stand','orchestergraben.pult','zuschauerraum.probe2']);
  assert.ok(m.flaggen['nuss:orchestergraben']&&!m.flaggen['nuss:probensaal']);
  const g=WELT.migriere({...alt,flaggen:{pip_da:true,akt1_ende:true}});assert.equal(g.raum,'orchestergraben');assert.deepEqual(g.pos,RAEUME.orchestergraben.eingaenge.treppe);
  for(const z of[m,g])assert.ok(RAEUME[z.raum],'der Raum gibt es');
});

/* ---- K30b: Musik zu den Kulissen ---- */
test('Kulissen und ihre Musik (Entscheidung des Auftraggebers): Wald Schneeflockenwalzer, Schloss Zuckerfee, Festsaal Rohrflöten, Blumengarten Blumenwalzer',()=>{
  const q=ort('buehnenbau','stimmung').raetsel,A=Object.fromEntries(q.antworten.map(a=>[a.id,a.text]));
  assert.deepEqual(Object.fromEntries(q.paare.map(p=>[p.id,[p.vorspiel.melodie,A[p.passt]]])),{k_wald:['schneeflocken','wirbelnd und leise'],k_schloss:['zuckerfee','zart und geheimnisvoll'],k_fest:['rohrfloeten','tänzerisch und leicht'],k_blumen:['walzer','weit und schwingend']});
  assert.match(q.frage.join(' '),/Schneeflocken einen Walzer/);
  const s=KATALOG.melodien.schneeflocken;assert.equal(s.ohneBlatt,true);assert.ok(!KOMBI.some(k=>k.melodie==='schneeflocken'),'kein Blatt');
});
test('Schneeflockenwalzer: leggiero-Thema der Klangwerkstatt (Tanejew S. 77, Takte 37 bis 44), 3/4 wie im Original, ganz im Umfang des gezupften Kontrabasses',()=>{
  const s=KATALOG.melodien.schneeflocken;assert.equal(s.vorlaeufig,undefined);assert.equal(s.takt,'3/4');assert.deepEqual(s.takte,[1,8]);
  assert.equal(s.noten.reduce((a,[,d])=>a+d,0),48,'acht Takte zu sechs Achteln');assert.deepEqual(s.noten[0],['g5',1]);assert.deepEqual(s.noten.at(-1),['r',2]);
  assert.deepEqual([...new Set(s.noten.filter(([t])=>t!=='r').map(([t])=>t))].sort(),['b4','c5','e5','f#5','g4','g5'],'sechs Töne der vereinfachten Fassung (e4 steht nur im Original)');
  assert.ok(s.profi.noten.some(([t])=>t==='c#5')&&s.profi.noten.some(([t])=>t==='bb4'),'im Original auch cis″ und das b′ (so geschrieben in der Abschrift)');
  assert.equal(s.klang,undefined,'nur Vorspiel, kein Hören-Ort');assert.equal(s.ausschnitt,undefined);
  const k=KATALOG.instrumente.kontrabass,mid=t=>{const m=t.match(/^([a-g])(#|b)?(\d)$/);return 12*(+m[3]+1)+{c:0,d:2,e:4,f:5,g:7,a:9,b:11}[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)};
  for(const[t]of [...s.noten,...s.profi.noten].filter(([t])=>t!=='r')){const x=mid(t)+12*k.lage;assert.ok(x>=mid(k.umfang[0])&&x<=mid(k.umfang[1]),t)}
});

/* ---- K30: Musik je Raum, Korrepetitor, Bild des Zuschauerraums, alte Stände ---- */
test("Im Ballettsaal steht nur ein Klavier (musik:'klavier'), der Pianist sitzt daran; Orchester gibt es nur im Orchestergraben und im Zuschauerraum",()=>{
  assert.equal(RAEUME.ballettsaal.musik,'klavier');assert.equal(RAEUME.orchestergraben.musik,'orchester');assert.equal(RAEUME.zuschauerraum.musik,'orchester');
  for(const[rid,r]of Object.entries(RAEUME))if(!['ballettsaal','orchestergraben','zuschauerraum','loge'].includes(rid))assert.equal(r.musik,undefined,rid);
  const k=ort('ballettsaal','korrepetitor');assert.deepEqual([k.art,k.fassung,k.figur],['hoeren','klavier','korrepetitor']);da('img/fig/korrepetitor.webp'); // K31: er spielt im Auftakt von Akt 3 (Probe), sonst hat er Pause
  const zk=imAkt2();zk.raum='ballettsaal';assert.equal(WELT.ausloesen(zk,RAEUME,'korrepetitor').art,'pause','in Akt 2 spielt er nicht');
  assert.ok(k.x<ort('ballettsaal','klavier').flaeche[0][0],'links vor dem Klavier am rechten Bildrand');
  const R=kopie(RAEUME);R.ballettsaal.orte.push({id:'probe',art:'hoeren',x:100,y:60,cap:'Probe',melodie:'walzer',fassung:'orchester',probe:{wenn:['auftrag2']},lines:['E|Das Orchester spielt.']});
  assert.ok(PRUEFUNG.pruefen(R,KOMBI,START,extra).some(m=>m.includes("ballettsaal: probe: Fassung orchester nur in einem Raum mit Orchester")));
});
test('Zuschauerraum: der Vorhang ist nur bei der Probe mit Bühnenbild offen, vorher und nach Akt 2 zeigt das Bild ihn zu',()=>{
  const z=imAkt2();z.raum='zuschauerraum';assert.equal(WELT.raumBild(z,RAEUME),'img/szenen/zuschauerraum.jpg','vor dem Bühnenbild ist der Vorhang zu');
  z.flaggen.buehnenbild_steht=true;assert.equal(WELT.raumBild(z,RAEUME),'img/szenen/zuschauerraum-probe.jpg');
  z.flaggen.akt2_ende=true;assert.equal(WELT.raumBild(z,RAEUME),'img/szenen/zuschauerraum.jpg');
});
test('Ganz alte Stände (die blau-goldene Tür nur als Ansehen-Ort angetippt, ohne Rundbogentür) bekommen den Übergang in Akt 2',()=>{
  const alt={raum:'foyer',pos:[60,88],tasche:['karte'],blaetter:['b1','b2'],flaggen:{pip_da:true,hat_karte:true,akt1_ende:true,blatt1_benannt:true,blatt2_benannt:true},erledigt:{'foyer.zuschauerraum':true},stufe:{}};
  const m=WELT.migriere(alt);assert.equal(m.erledigt['foyer.zuschauerraum'],undefined);assert.equal(WELT.ausloesen(m,RAEUME,'zuschauerraum',null).akt_ende,1);
});

/* ---- K33 (Rest): Instrumente und Suchlauf ---- */
test('B1 im Suchlauf: kein Instrument zählt zum Zustandsschlüssel; der Kontrabass läuft als Nebenflagge mit, sein Spielort im Graben wird erreicht',()=>{
  assert.deepEqual([...PRUEFUNG.wirksameFlaggen(RAEUME)].filter(f=>f.startsWith('instrument:')),[]);
  assert.deepEqual([...PRUEFUNG.nebenFlaggen(RAEUME)],['instrument:kontrabass']);
  assert.ok(!hauptlauf().nie.includes('orchestergraben.kontrabass'));
  assert.ok(irgendwo(z=>z.raum==='orchestergraben'&&z.flaggen['instrument:kontrabass']&&WELT.sichtbar(z,ort('orchestergraben','kontrabass'))));
  assert.ok(irgendwo(z=>z.raum==='orchestergraben'&&!z.flaggen['instrument:kontrabass']),'vor dem Geschenk steht er nicht im Graben');
});
test('B1 in den Daten: jedes Instrument, das das Kind bekommt, ist ein Gegenstand der Tasche (klein) oder hat einen Spielort (groß)',()=>{
  const I=KATALOG.instrumente,klein=Object.keys(GEGENSTAENDE).filter(g=>GEGENSTAENDE[g].instrument);
  assert.deepEqual(klein.sort(),['becken','floete','glockenspiel','harfe','kleinetrommel','tamburin','triangel']);
  for(const g of klein){assert.equal(GEGENSTAENDE[g].instrument,g);assert.ok(I[g]&&!I[g].gross&&!I[g].ort,g)}
  assert.deepEqual(Object.keys(I).filter(i=>I[i].gross),['kontrabass']);
});

/* ---- Wünsche der Darstellung (A24): Bank frei, Tempo des Vorspiels, Größe der Figuren, Bühnenbauer am Kontrabass (B17) ---- */
const{FIGUREN}=require('../raeume.js');
const groesse=f=>(FIGUREN[f]||{}).groesse??1,ERWACHSEN=1.22; // PROPORTION.ERWACHSEN in ansicht.js
const figurKasten=(rid,o)=>{const h=kind(rid,o.y)*ERWACHSEN*groesse(o.figur),b=0.2*h;return[o.x-b,o.y-h,o.x+b,o.y]};
test('Ballettsaal: keine Figur steht vor der Bank (weder vor ihrem Anker noch vor ihrer Fläche); die drei Kinder stehen vor dem Spiegel',()=>{
  const bank=ort('ballettsaal','bank'),[bx1,by1,bx2,by2]=bank.flaeche[0];
  for(const o of RAEUME.ballettsaal.orte.filter(o=>o.figur&&!nieZugleich(o,bank))){const[x1,y1,x2,y2]=figurKasten('ballettsaal',o); // Akt 3: Kolja sitzt auf der Bank, die dann (kolja_aus) nicht mehr zu sehen ist
    assert.ok(!kastenKreis([x1,y1,x2,y2],bank),o.id+' verdeckt den Anker der Bank');
    assert.ok(x2<bx1||x1>bx2||y2<by1||y1>by2,o.id+' steht vor der Fläche der Bank')}
  for(const id of['warja','kolja','sonja']){const o=ort('ballettsaal',id);assert.ok(o.x>bx2+6&&o.x<130,id)}
});
test('In keinem Raum verdeckt eine Figur den Anker eines Orts, der zugleich zu sehen ist (Figuren stehen vorn und fangen den Tipp)',()=>{
  for(const[rid,r]of Object.entries(RAEUME))for(const f of r.orte.filter(o=>o.figur))for(const o of r.orte)if(o!==f&&!o.figur&&!nieZugleich(f,o)&&o.art!=='versteck'){
    const[x1,y1,x2,y2]=figurKasten(rid,f);assert.ok(!(o.x>x1&&o.x<x2&&o.y>y1&&o.y<y2),rid+': '+f.id+' steht vor dem Anker von '+o.id)}
});
test('Größe der Figuren (FIGUREN): der sitzende Pianist 0,85, die Kinder so groß wie das Spielkind, Kolja auf der Bank 0,8 davon, der Bühnenbauer am Bass 1,07; jede Datei liegt vor',()=>{
  assert.equal(FIGUREN.korrepetitor.groesse,0.85);assert.equal(FIGUREN['buehnenbauer-bass'].groesse,1.07);
  for(const k of['warja','kolja','sonja'])assert.equal(FIGUREN[k].groesse,0.82,k);
  assert.equal(FIGUREN['kolja-bank'].groesse,0.66,'Akt 3: Kolja sitzt, 0,8 eines stehenden Kindes (0,82)');for(const k of['wirtssohn','teetochter','schiffsjunge'])assert.equal(FIGUREN[k].groesse,0.82,k);
  for(const f of Object.keys(FIGUREN))da('img/fig/'+f+'.webp');
  assert.deepEqual(PRUEFUNG.pruefen(RAEUME,KOMBI,START,{...extra,figuren:FIGUREN}),[]);
});
test('B17: Beim Vorspielen steht der Bühnenbauer mit dem Kontrabass da (figurVorspiel); der Schneeflockenwalzer wird langsamer gezupft (125 ms je Einheit, sonst 180)',()=>{
  const b=ort('buehnenbau','buehnenbauer');assert.deepEqual(b.figurVorspiel,{kontrabass:'buehnenbauer-bass'});da('img/fig/buehnenbauer-bass.webp');
  assert.equal(WELT.figurBild(b,b.knoten.brummen.vorspiel),'buehnenbauer-bass');assert.equal(WELT.figurBild(b),'buehnenbauer');
  const paare=ort('buehnenbau','stimmung').raetsel.paare;
  assert.deepEqual(paare.map(p=>[p.id,WELT.vorspielTempo(p.vorspiel)]),[['k_wald',125],['k_schloss',180],['k_fest',180],['k_blumen',180]]);
  for(const p of paare)assert.equal(WELT.figurBild(b,p.vorspiel),'buehnenbauer-bass',p.id);
  const z=imAkt2({buehnenbild_steht:true});z.raum='buehnenbau';
  assert.equal(WELT.zuordnung(z,RAEUME,'stimmung',()=>0.5).paare.find(p=>p.id==='k_wald').vorspiel.tempo,125,'zuordnung reicht das Tempo durch');
});
test('Zuschauerraum: Bild und Satz passen zusammen: steht das Bühnenbild (Vorhang offen), spricht die gesperrte Bühne nicht von einem geschlossenen Vorhang; der Ort Vorhang gibt es nur zum Bild mit geschlossenem Vorhang',()=>{
  const z=imAkt2({buehnenbild_steht:true});z.raum='zuschauerraum';delete z.flaggen['kennt:rohrfloeten'];
  assert.equal(WELT.raumBild(z,RAEUME),'img/szenen/zuschauerraum-probe.jpg');
  const r=WELT.ausloesen(WELT.klon(z),RAEUME,'probe2',null);assert.equal(r.art,'gesperrt');
  assert.ok(!/Vorhang/.test(r.sperrgrund),'der Vorhang ist im Bild offen: '+r.sperrgrund);assert.match(r.sperrgrund,/Bühnenbild/);assert.match(r.sperrgrund,/Orchestergraben/);
  assert.equal(WELT.sichtbar(z,ort('zuschauerraum','vorhang')),false);
  const y=imAkt2();y.raum='zuschauerraum';assert.equal(WELT.raumBild(y,RAEUME),'img/szenen/zuschauerraum.jpg');
  assert.equal(WELT.sichtbar(y,ort('zuschauerraum','vorhang')),true);assert.match(zeilen(ort('zuschauerraum','vorhang')),/Vorhang ist zu/);assert.equal(WELT.sichtbar(y,ort('zuschauerraum','probe2')),false);
});
test('Zuschauerraum (B19): der Mittelgang ist ein Weg in die Tiefe, nach oben werden die Figuren kleiner; sonst hat kein Raum eine tiefe',()=>{
  const t=RAEUME.zuschauerraum.tiefe;assert.ok(t);assert.equal(t.massUnten,RAEUME.zuschauerraum.massstab);
  assert.deepEqual(t.gang[0],[80,95],'der Gang beginnt auf dem Weg');assert.ok(t.gang[t.gang.length-1][1]>77,'er endet unterhalb der Fläche des Grabens (y 70 bis 77)');
  assert.equal(WELT.massstabBei(RAEUME,'zuschauerraum',95),0.85);assert.equal(WELT.massstabBei(RAEUME,'zuschauerraum',80),0.6);
  assert.ok(WELT.massstabBei(RAEUME,'zuschauerraum',88)<0.85&&WELT.massstabBei(RAEUME,'zuschauerraum',88)>0.6);
  assert.deepEqual(Object.keys(RAEUME).filter(r=>RAEUME[r].tiefe),['zuschauerraum']);
});

/* Entscheidung 20.12.2026, Nr. 12: Nach einem Fehler gibt die Figur Stufen, nie die ganze Lösung auf einmal (Rückmeldung je Fehler eine Stufe, die letzte wiederholt sich: tests/raeume-akt1.test.js) */
test('Rückmeldung nach einem Fehler: jedes Ordnen- und Zuordnen-Rätsel hat mindestens zwei Stufen; ausgenommen das Kulissen-Rätsel, das auf seinen Umbau wartet',()=>{
  const alle=alleOrte().filter(([,o])=>o.art==='raetsel'&&o.raetsel&&(o.raetsel.reihenfolge||o.raetsel.zuordnen));
  assert.ok(alle.length>=14,alle.length);
  for(const[rid,o]of alle){if(rid==='buehnenbau'&&o.id==='stimmung')continue;
    const F=o.raetsel.falsch;assert.ok(F.length>=2,rid+'.'+o.id+': mindestens zwei Stufen');assert.ok(F.every(z=>/^[A-Z]\|\S/.test(z)),rid+'.'+o.id);
    assert.equal(new Set(F).size,F.length,rid+'.'+o.id+': jede Stufe ist neu');
    assert.ok(!F.some(z=>/helf|Fehlversuch|\d/.test(z)),rid+'.'+o.id+': kein Zähler, kein „Ich helfe dir“')}
});
