/* Tests der Datenprüfung und des Suchlaufs (pruefung.js). */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const PRUEFUNG=require('../pruefung.js');
const{welt,KOMBI,START}=require('./beispielwelt.js');

const kopie=x=>JSON.parse(JSON.stringify(x));
const ziel=z=>z.flaggen.offen===true;
const hat=(f,s)=>assert.ok(f.some(m=>m.includes(s)),'fehlt: '+s+'\n'+f.join('\n'));

test('prüfen: gültige Daten ergeben keine Fehler',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(welt(),KOMBI,START),[]);
});

test('prüfen: findet kaputte Daten',()=>{
  const R=welt();
  R.a.orte[1].ziel=['nirgends','x'];
  R.b.orte[3].braucht=['gibt_es_nicht'];
  R.a.orte[0].hinweise=['nur eine'];
  R.b.orte.push({id:'hans',art:'ansehen',x:0,y:0,cap:'doppelt'});
  R.b.orte.push({id:'neu',art:'unsinn',x:0,y:0,cap:'?'});
  R.a.orte.push({id:'x',art:'ausgang',x:0,y:0,cap:'x',ziel:['b','kein_eingang'],mit:'luftschloss'});
  const f=PRUEFUNG.pruefen(R,KOMBI,START).join('\n');
  for(const s of['Zielraum fehlt: nirgends','unbekannte Flagge gibt_es_nicht','genau 3 Stufen','doppelte Ort-ID','unbekannte Art unsinn','Eingang fehlt: b.kein_eingang','unbekannter Gegenstand luftschloss'])
    assert.ok(f.includes(s),'fehlt: '+s+'\n'+f);
});

/* Je Fall: Name, Änderung an den Räumen R und Kombinationen K, erwartete Meldung.
   Orte in R.a: dose, tuer. In R.b: zurueck, raetsel, hans, tor. */
const FAELLE=[
 ['Rätsel ohne Art',R=>{R.b.orte[1].raetsel={}},'b.raetsel: Rätsel braucht genau eine Art'],
 ['Rätsel mit zwei Arten',R=>{R.b.orte[1].raetsel={code:'?',ans:'1234',order:'?',items:['x','y']}},'hat aber code, order'],
 ['Rätsel fehlt',R=>{delete R.b.orte[1].raetsel},'b.raetsel: Rätsel fehlt'],
 ['Rätsel ohne Fragetext',R=>{R.b.orte[1].raetsel={choice:'',a:['x','y']}},'choice braucht einen Fragetext'],
 ['code mit drei Ziffern',R=>{R.b.orte[1].raetsel.ans='123'},'ans muss ein String aus genau vier Ziffern sein'],
 ['code mit Zahl statt String',R=>{R.b.orte[1].raetsel.ans=1234},'ans muss ein String aus genau vier Ziffern sein'],
 ['code mit Buchstaben',R=>{R.b.orte[1].raetsel.ans='12a4'},'ans muss ein String aus genau vier Ziffern sein'],
 ['choice mit einer Antwort',R=>{R.b.orte[1].raetsel={choice:'?',a:['x']}},'a braucht mindestens zwei verschiedene Antworten'],
 ['choice mit gleichen Antworten',R=>{R.b.orte[1].raetsel={choice:'?',a:['x','x']}},'a braucht mindestens zwei verschiedene Antworten'],
 ['hear ohne clip',R=>{R.b.orte[1].raetsel={hear:'?',a:['x','y']}},'hear braucht clip'],
 ['order mit einem Eintrag',R=>{R.b.orte[1].raetsel={order:'?',items:['x']}},'order braucht items'],
 ['pairs mit unvollständigem Paar',R=>{R.b.orte[1].raetsel={pairs:'?',p:[['a']]}},'pairs braucht p'],
 ['game unbekannt',R=>{R.b.orte[1].raetsel={game:'tetris'}},'unbekanntes Spiel tetris'],
 ['Ort ohne id',R=>{delete R.b.orte[2].id},'b.#3: id fehlt'],
 ['Ort ohne cap',R=>{R.b.orte[2].cap=''},'b.hans: cap fehlt'],
 ['x zu groß',R=>{R.b.orte[2].x=161},'b.hans: x muss eine Zahl von 0 bis 160 sein'],
 ['x negativ',R=>{R.b.orte[2].x=-1},'b.hans: x muss eine Zahl von 0 bis 160 sein'],
 ['y als Text',R=>{R.b.orte[2].y='50'},'b.hans: y muss eine Zahl von 0 bis 100 sein'],
 ['y ist NaN',R=>{R.b.orte[2].y=NaN},'b.hans: y muss eine Zahl von 0 bis 100 sein'],
 ['weg-Punkt außerhalb',R=>{R.a.weg=[[0,50],[100,101]]},'a: weg-Punkt 2 muss [x,y] im Bereich sein'],
 ['Laufbahn mit einem Punkt',R=>{R.a.weg=[[0,50]]},'a: Laufbahn braucht mindestens 2 Punkte'],
 ['Eingang kaputt',R=>{R.a.eingaenge.start=[5]},'a: Eingang start muss [x,y] im Bereich sein'],
 ['Gegenstand ohne lines',R=>{delete R.a.orte[0].lines},'a.dose: lines fehlt'],
 ['Gegenstand mit leeren lines',R=>{R.a.orte[0].lines=[]},'a.dose: lines fehlt'],
 ['nach ist keine Liste',R=>{R.b.orte[1].nach='E|Klick.'},'b.raetsel: nach muss eine Liste sein'],
 ['hinweise ist keine Liste',R=>{R.a.orte[0].hinweise='P|d1'},'a.dose: hinweise muss eine Liste sein'],
 ['leere Zeile',R=>{R.a.orte[0].lines=['E|Eine Dose.','']},'a.dose: Zeile ohne gültigen Sprecher: '],
 ['Zeile ist kein Text',R=>{R.a.orte[0].lines=[5]},'a.dose: Zeile ohne gültigen Sprecher: 5'],
 ['reaktionen flach',R=>{R.b.orte[2].reaktionen=['T|Eins','T|Zwei']},'b.hans: Figur ohne Reaktionen'],
 ['sperrgrund leer',R=>{R.a.orte[1].sperrgrund=''},'a.tuer: Zeile ohne gültigen Sprecher: '],
 ['sperrgrund ohne Sprecher',R=>{R.a.orte[1].sperrgrund='Zu.'},'a.tuer: Zeile ohne gültigen Sprecher: Zu.'],
 ['darstellung unbekannt',R=>{R.b.orte[0].darstellung='hubschrauber'},'b.zurueck: unbekannte darstellung hubschrauber'],
 ['gibt ist kein Text',R=>{R.a.orte[0].gibt=5},'a.dose: gibt muss ein Text sein'],
 ['braucht ist keine Liste',R=>{R.b.orte[3].braucht='offen'},'b.tor: braucht muss eine Liste von Flaggen sein'],
 ['Kombination ohne ergibt',(R,K)=>{K[0].ergibt=''},'Kombination stein+schluessel: a, b und ergibt müssen Texte sein'],
 ['Kombination mit a gleich b',(R,K)=>{K[0].b='stein'},'Kombination stein+stein: a und b müssen verschieden sein'],
 ['Kombination doppelt, vertauscht',(R,K)=>{K.push({a:'schluessel',b:'stein',ergibt:'anderes',lines:['E|x']})},'Kombination schluessel+stein: doppeltes Paar'],
 ['Kombination mit lines als Text',(R,K)=>{K[0].lines='E|Zusammen.'},'Kombination stein+schluessel: lines muss eine Liste sein'],
 ['Kombination ist kein Objekt',(R,K)=>{K.push(null)},'Kombination Nr. 2: kein Objekt'],
 ['Kombination mit ohneAufwand als Text',(R,K)=>{K[0].ohneAufwand='ja'},'Kombination stein+schluessel: ohneAufwand muss true oder false sein'],
 ['massstab als Text',R=>{R.a.massstab='1.2'},'a: massstab muss eine Zahl von 0.6 bis 2.2 sein'],
 ['massstab zu klein',R=>{R.a.massstab=0.59},'a: massstab muss eine Zahl von 0.6 bis 2.2 sein'],
 ['massstab zu groß',R=>{R.a.massstab=2.21},'a: massstab muss eine Zahl von 0.6 bis 2.2 sein'],
 ['massstab NaN',R=>{R.a.massstab=NaN},'a: massstab muss eine Zahl von 0.6 bis 2.2 sein'],
 ['massstab null',R=>{R.a.massstab=null},'a: massstab muss eine Zahl von 0.6 bis 2.2 sein'],
 ['flaeche ist keine Liste',R=>{R.b.orte[3].flaeche='x'},'b.tor: flaeche muss eine Liste von ein bis vier Rechtecken sein'],
 ['flaeche ist leer',R=>{R.b.orte[3].flaeche=[]},'b.tor: flaeche muss eine Liste von ein bis vier Rechtecken sein'],
 ['flaeche mit fünf Rechtecken',R=>{R.b.orte[3].flaeche=Array.from({length:5},()=>[80,40,100,60])},'b.tor: flaeche muss eine Liste von ein bis vier Rechtecken sein'],
 ['Rechteck mit drei Zahlen',R=>{R.b.orte[3].flaeche=[[80,40,100]]},'b.tor: Rechteck 1 der flaeche muss [x1,y1,x2,y2] aus Zahlen sein'],
 ['Rechteck mit Text',R=>{R.b.orte[3].flaeche=[[80,40,100,60],[80,'40',100,60]]},'b.tor: Rechteck 2 der flaeche muss [x1,y1,x2,y2] aus Zahlen sein'],
 ['Rechteck mit NaN',R=>{R.b.orte[3].flaeche=[[80,NaN,100,60]]},'b.tor: Rechteck 1 der flaeche muss [x1,y1,x2,y2] aus Zahlen sein'],
 ['Rechteck verkehrt herum',R=>{R.b.orte[3].flaeche=[[100,40,80,60]]},'b.tor: Rechteck 1 der flaeche braucht x1<x2 und y1<y2'],
 ['Rechteck ohne Höhe',R=>{R.b.orte[3].flaeche=[[80,50,100,50]]},'b.tor: Rechteck 1 der flaeche braucht x1<x2 und y1<y2'],
 ['Rechteck rechts außerhalb',R=>{R.b.orte[3].flaeche=[[80,40,161,60]]},'b.tor: Rechteck 1 der flaeche liegt außerhalb der Szene (x 0 bis 160, y 0 bis 100)'],
 ['Rechteck oben außerhalb',R=>{R.b.orte[3].flaeche=[[80,-1,100,60]]},'b.tor: Rechteck 1 der flaeche liegt außerhalb der Szene (x 0 bis 160, y 0 bis 100)'],
 ['Ankerpunkt außerhalb der flaeche',R=>{R.b.orte[3].flaeche=[[100,0,160,100]]},'b.tor: der Ankerpunkt x,y liegt in keinem Rechteck der flaeche'],
 ['zwei Flächen überdecken sich',R=>{R.b.orte[3].flaeche=[[80,40,100,60]];R.b.orte[2].flaeche=[[60,40,85,60]]},'b: die Flächen von hans und tor überdecken sich'],
 ['flaeche ganz unter einem anderen Tippkreis',R=>{R.b.orte[3].flaeche=[[85,45,95,55]];R.b.orte.push({id:'stein',art:'ansehen',x:90,y:50,cap:'Stein',lines:['E|Ein Stein.']})},'b.tor: die flaeche liegt ganz unter den Tippkreisen anderer Orte'],
 ['Kombination mit flagge als Zahl',(R,K)=>{K[0].flagge=5},'Kombination stein+schluessel: flagge muss ein Text sein'],
 ['Kombination mit leerer flagge',(R,K)=>{K[0].flagge=' '},'Kombination stein+schluessel: flagge muss ein Text sein'],
 ['orte ist keine Liste',R=>{R.b.orte='x'},'b: orte muss eine Liste sein'],
 ['eingaenge ist keine Tabelle',R=>{R.b.eingaenge=[]},'b: eingaenge muss ein Objekt sein'],
 ['weg fehlt',R=>{delete R.b.weg},'b: weg muss eine Liste sein'],
 ['Raum ist null',R=>{R.b=null},'b: Raum ist kein Objekt'],
 ['Ausgang ohne ziel',R=>{delete R.a.orte[1].ziel},'a.tuer: ziel fehlt'],
 ['ziel mit nur einem Eintrag',R=>{R.a.orte[1].ziel=['b']},'a.tuer: ziel fehlt oder ist kein Paar'],
 ['ziel ist ein geerbter Name',R=>{R.a.orte[1].ziel=['constructor','x']},'a.tuer: Zielraum fehlt: constructor'],
 ['Ort ist null',R=>{R.b.orte.push(null)},'b.#5: Ort ist kein Objekt'],
 ['Kombination mit unbekanntem a',(R,K)=>{K[0].a='nix'},'Kombination nix+schluessel: unbekannter Gegenstand'],
 ['Kombination mit unbekanntem b',(R,K)=>{K[0].b='nix'},'Kombination stein+nix: unbekannter Gegenstand'],
 ['Zeile nur aus Leerzeichen',R=>{R.a.orte[0].lines=['E| ']},'a.dose: Zeile ohne gültigen Sprecher: E| '],
 ['Sprecher Q',R=>{R.a.orte[0].lines=['Q|x']},'a.dose: Zeile ohne gültigen Sprecher: Q|x'],
 ['Sprecher XE',R=>{R.a.orte[0].lines=['XE|x']},'a.dose: Zeile ohne gültigen Sprecher: XE|x'],
 ['why ohne gültigen Sprecher',R=>{R.b.orte[1].raetsel.why='Q|falsch'},'b.raetsel: Zeile ohne gültigen Sprecher: Q|falsch'],
 ['intro ohne gültigen Sprecher',R=>{R.b.orte[1].raetsel.intro='falsch'},'b.raetsel: Zeile ohne gültigen Sprecher: falsch'],
 ['hear mit nur einer Antwort',R=>{R.b.orte[1].raetsel={hear:'?',clip:'c',a:['x']}},'a braucht mindestens zwei verschiedene Antworten'],
 ['hear mit Nicht-Text in a',R=>{R.b.orte[1].raetsel={hear:'?',clip:'c',a:['x',5]}},'a braucht mindestens zwei verschiedene Antworten'],
 ['order mit Nicht-Text in items',R=>{R.b.orte[1].raetsel={order:'?',items:['x',5]}},'order braucht items'],
 ['pairs mit leerer Liste',R=>{R.b.orte[1].raetsel={pairs:'?',p:[]}},'pairs braucht p'],
 ['ansehen ohne lines',R=>{R.a.orte.push({id:'sicht',art:'ansehen',x:1,y:1,cap:'Sicht'})},'a.sicht: lines fehlt'],
 ['reaktionen leer',R=>{R.b.orte[2].reaktionen=[]},'b.hans: Figur ohne Reaktionen'],
 ['reaktionen mit leerer Liste',R=>{R.b.orte[2].reaktionen=[[]]},'b.hans: Figur ohne Reaktionen'],
 ['weg-Punkt mit x außerhalb',R=>{R.a.weg=[[0,50],[161,50]]},'a: weg-Punkt 2 muss [x,y] im Bereich sein'],
 ['weg-Punkt mit drei Einträgen',R=>{R.a.weg=[[0,50],[10,10,10]]},'a: weg-Punkt 2 muss [x,y] im Bereich sein'],
];
for(const[wer,aendere,meldung]of FAELLE)test('prüfen: '+wer,()=>{
  const R=welt(),K=kopie(KOMBI);aendere(R,K);
  hat(PRUEFUNG.pruefen(R,K,START),meldung)});

test('prüfen: fehlende Kombinationen und fehlender Start werden gemeldet, ohne Absturz',()=>{
  hat(PRUEFUNG.pruefen(welt(),undefined,START),'K muss eine Liste sein');
  hat(PRUEFUNG.pruefen(welt(),KOMBI,undefined),'Start fehlt');
  hat(PRUEFUNG.pruefen(welt(),KOMBI,{raum:'a',eingang:'nirgends'}),'Start fehlt');
  hat(PRUEFUNG.pruefen(welt(),KOMBI,{raum:'nirgends',eingang:'start'}),'Start fehlt');
  hat(PRUEFUNG.pruefen(null,KOMBI,START),'R muss ein Objekt sein');
});

test('prüfen: ein Formfehler bricht nicht ab, übrige Räume und Orte werden weiter geprüft',()=>{
  const R=welt();R.b.orte=null;R.a.orte[0].hinweise=['nur eine'];
  const f=PRUEFUNG.pruefen(R,KOMBI,START);
  hat(f,'b: orte muss eine Liste sein');hat(f,'a.dose: Hinweise brauchen genau 3 Stufen');
  for(const R2 of[{a:5},{a:{}},{a:{orte:[],weg:[],eingaenge:null}},{a:{orte:[null,3],weg:[[0,0],[1,1]],eingaenge:{}}}])
    assert.ok(PRUEFUNG.pruefen(R2,[5,null],START).length>0);
});

test('prüfen: ein Formfehler im Raum erzeugt keine Folgefehler, die Orte werden weiter geprüft',()=>{
  const R=welt();delete R.b.weg;R.b.orte[2].cap='';
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),['b: weg muss eine Liste sein','b.hans: cap fehlt']); // gibt und flagge aus b zählen weiter als Quellen
});

test('prüfen: eine Lücke in orte wird gemeldet, danach wirft nichts',()=>{
  const R=welt();delete R.b.orte[2];
  assert.ok(!(2 in R.b.orte)&&R.b.orte.length===4); // ein Loch, kein undefined-Eintrag
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),['b.#3: Ort ist kein Objekt']); // nie [] bei Lücken, also erreicht loesbar sie nicht
});

test('SPIELE: genau die Spiele aus GAMES in app.js (art ist dort ein eigener Schritt)',()=>{
  const app=fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8');
  const block=app.match(/const GAMES=\{([\s\S]*?)\n\};/);
  assert.ok(block,'Block const GAMES={…} nicht gefunden');
  const namen=[...block[1].matchAll(/^ (\w+)\(box,s,next\)/gm)].map(m=>m[1]);
  assert.ok(namen.length>0);
  assert.deepEqual([...PRUEFUNG.SPIELE].sort(),namen.sort());
});

test('prüfen: das Ergebnis einer Kombination ist als mit-Quelle gültig',()=>{
  const R=welt();
  R.a.orte.push({id:'zauber',art:'ausgang',x:50,y:50,cap:'Zauber',ziel:['b','tuer'],mit:'zauberstein',sperrgrund:'P|Zu.'});
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[]);
  hat(PRUEFUNG.pruefen(R,[],START),'a.zauber: unbekannter Gegenstand zauberstein');
});

test('Suchlauf: lösbar, ohne Sackgasse, besucht alle Räume und alle Orte',()=>{
  const r=PRUEFUNG.loesbar(welt(),KOMBI,START,ziel);
  assert.equal(r.loesbar,true);assert.deepEqual(r.sackgassen,[]);assert.deepEqual(r.raeume.sort(),['a','b']);
  assert.deepEqual(r.nie,[]);
  assert.equal(r.zustaende,8); // a leer; a mit Schlüssel, Tür zu und auf; b mit Schlüssel; b und a mit Stein und Flagge, je mit Schlüssel+Stein oder Zauberstein
});

test('Suchlauf: ohne Schlüsselquelle nicht lösbar',()=>{
  const R=welt();R.a.orte.shift();
  assert.equal(PRUEFUNG.loesbar(R,KOMBI,START,ziel).loesbar,false);
});

test('Suchlauf: findet eine Sackgasse (Raum ohne Rückweg), jede nur einmal',()=>{
  const R=welt();
  R.a.orte.push({id:'falle',art:'ausgang',x:50,y:50,cap:'Falle',ziel:['c','start']});
  R.c={titel:'C',bild:'z.jpg',weg:[[0,50],[100,50]],eingaenge:{start:[5,50]},orte:[]};
  const r=PRUEFUNG.loesbar(R,KOMBI,START,ziel);
  assert.equal(r.loesbar,true);
  assert.deepEqual(r.sackgassen.map(s=>JSON.stringify(s)).sort(),[
    {raum:'c',tasche:[],flaggen:[]},{raum:'c',tasche:['schluessel'],flaggen:[]}].map(s=>JSON.stringify(s)).sort());
});

test('Suchlauf: Falle 1, eine Kombination verbraucht den Schlüssel und führt in die Sackgasse',()=>{
  const R=welt();
  R.a.orte.push({id:'kiesel',art:'gegenstand',x:30,y:50,cap:'Kiesel',gibt:'stein',lines:['E|Ein Stein.']});
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[]);
  const r=PRUEFUNG.loesbar(R,KOMBI,START,ziel);
  assert.equal(r.loesbar,true); // Kombinieren ist freiwillig, die Tür lässt sich auch mit dem Schlüssel öffnen
  assert.deepEqual(r.sackgassen,[{raum:'a',tasche:['zauberstein'],flaggen:[]}]); // nur wer vor der Tür kombiniert, kommt nicht mehr weiter
});

test('Suchlauf: Falle 2, eine Flagge ohne Gegenstand schaltet ein Blatt frei',()=>{
  const R=welt();
  R.a.orte.push({id:'glocke',art:'ansehen',x:20,y:50,cap:'Glocke',flagge:'laeutet',lines:['E|Bimm.']},
    {id:'notenblatt',art:'gegenstand',x:30,y:50,cap:'Blatt',braucht:['laeutet'],sperrgrund:'P|Erst läuten.',blatt:'b1',lines:['E|Ein Notenblatt.']});
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[]);
  const blatt=z=>z.blaetter.includes('b1');
  const r=PRUEFUNG.loesbar(R,KOMBI,START,blatt);
  assert.equal(r.loesbar,true);assert.deepEqual(r.sackgassen,[]);assert.deepEqual(r.nie,[]);
  R.a.orte.splice(2,1); // ohne Glocke ist die Flagge nicht zu bekommen
  const o=PRUEFUNG.loesbar(R,KOMBI,START,blatt);
  assert.equal(o.loesbar,false);assert.deepEqual(o.nie,['a.notenblatt']);
});

test('Suchlauf: harmlose Orte lassen die Zustandszahl nicht wachsen',()=>{
  const R=welt(),vorher=PRUEFUNG.loesbar(R,KOMBI,START,ziel).zustaende;
  for(let i=0;i<12;i++)R.a.orte.push({id:'h'+i,art:'ansehen',x:i,y:10,cap:'H',lines:['E|Hm.']});
  const t=Date.now(),r=PRUEFUNG.loesbar(R,KOMBI,START,ziel),ms=Date.now()-t;
  assert.ok(ms<1000,'dauerte '+ms+' ms');
  assert.equal(r.zustaende,vorher);assert.deepEqual(r.nie,[]);
});

test('Suchlauf: mehr Zustände als max wirft, genau max ist erlaubt',()=>{
  assert.throws(()=>PRUEFUNG.loesbar(welt(),KOMBI,START,ziel,7),/Suchlauf abgebrochen: mehr als 7 Zustände/); // die Welt hat genau 8
  assert.equal(PRUEFUNG.loesbar(welt(),KOMBI,START,ziel,8).zustaende,8);
});

test('Suchlauf: Gegenstände mit mehreren Quellen zählen im Zustand, eine Kombination kann sie aufbrauchen',()=>{
  const geg=(id,x,gibt)=>({id,art:'gegenstand',x,y:50,cap:id,gibt,lines:['E|Ein '+id+'.']});
  const R={
    a:{titel:'A',bild:'x.jpg',weg:[[0,50],[100,50]],eingaenge:{start:[5,50]},orte:[geg('x',10,'i0'),geg('y',30,'i0'),geg('z',50,'i1'),
      {id:'tuer',art:'ausgang',x:90,y:50,cap:'Tür',ziel:['b','tuer'],mit:'i0',sperrgrund:'P|Zu.'}]},
    b:{titel:'B',bild:'y.jpg',weg:[[0,50],[100,50]],eingaenge:{tuer:[5,50]},orte:[{id:'ende',art:'ansehen',x:50,y:50,cap:'Ende',flagge:'fertig',lines:['E|Fertig.']}]}};
  const K=[{a:'i0',b:'i1',ergibt:'k0',lines:['E|Zusammen.']}];
  assert.deepEqual(PRUEFUNG.pruefen(R,K,START),[]);
  const r=PRUEFUNG.loesbar(R,K,START,z=>z.flaggen.fertig===true);
  assert.equal(r.loesbar,true);assert.equal(r.zustaende,32);
  assert.deepEqual(r.sackgassen,[{raum:'a',tasche:['k0'],flaggen:[]}]); // x und y verbraucht, i0 nicht mehr zu bekommen
});

test('Suchlauf: sackgassen führen die Tasche sortiert und die Flaggen auf',()=>{
  const R=welt(),an=(id,x,e)=>({id,art:'ansehen',x,y:50,cap:id,lines:['E|Hm.'],...e});
  R.a.orte.push(an('brief',20,{art:'gegenstand',gibt:'brief',mit:'schluessel',sperrgrund:'P|Zu.'}),an('glocke',30,{flagge:'glocke'}), // brief erst nach schluessel, alarm erst nach glocke:
    an('alarm',40,{flagge:'alarm',braucht:['glocke'],sperrgrund:'P|Erst läuten.'}), // so entstehen Tasche und Flaggen nie in sortierter Reihenfolge
    an('sirene',50,{braucht:['alarm'],sperrgrund:'P|Erst der Alarm.'})); // liest alarm: nur eine Flagge in einer Bedingung gehört zum Zustand (K8), sonst fehlte alarm in der Sackgasse
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[]);
  const r=PRUEFUNG.loesbar(R,KOMBI,START,()=>false); // Ziel nie erreicht: jeder Zustand ist eine Sackgasse
  assert.ok(r.sackgassen.some(s=>JSON.stringify(s)===JSON.stringify({raum:'a',tasche:['brief','schluessel'],flaggen:['alarm','glocke']})),JSON.stringify(r.sackgassen));
  for(const s of r.sackgassen){assert.deepEqual(s.tasche,[...s.tasche].sort());assert.deepEqual(s.flaggen,[...s.flaggen].sort())}
});

test('Suchlauf: nie meldet Orte, die sich nie auslösen lassen',()=>{
  const R=welt();
  R.a.orte.push({id:'henne',art:'ansehen',x:1,y:1,cap:'Henne',flagge:'ei',braucht:['ei'],sperrgrund:'P|Erst das Ei.',lines:['E|Gackern.']}); // verlangt eine Flagge, die nur sie selbst setzt
  R.c={titel:'C',bild:'z.jpg',weg:[[0,50],[100,50]],eingaenge:{start:[5,50]},orte:[{id:'stein',art:'ansehen',x:5,y:5,cap:'Stein',lines:['E|Ein Stein.']}]}; // nie betreten
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[]);
  assert.deepEqual(PRUEFUNG.loesbar(R,KOMBI,START,ziel).nie,['a.henne','c.stein']);
});

test('prüfen: erkennt ungültige Sprecherzeilen',()=>{
  const R=welt(),K=[{...KOMBI[0],lines:['Q|auch falsch']}];
  R.a.orte[0].lines=['Q|falscher Sprecher','ohne Trennstrich'];
  const f=PRUEFUNG.pruefen(R,K,START);
  hat(f,'Zeile ohne gültigen Sprecher: Q|falscher Sprecher');
  hat(f,'Zeile ohne gültigen Sprecher: ohne Trennstrich');
  hat(f,'Kombination stein+schluessel: Zeile ohne gültigen Sprecher: Q|auch falsch');
  assert.equal(KOMBI[0].lines[0],'E|Zusammen.'); // die gemeinsame Kombination bleibt unverändert
});

test('texte: sammelt gesprochene Sätze ohne Sprecherkürzel, samt Rätselfrage',()=>{
  const R=welt();
  const a=PRUEFUNG.texte(R.a),b=PRUEFUNG.texte(R.b);
  for(const t of['Zu.','Eine Dose.','d1','d3','t1','t3'])assert.ok(a.includes(t),'fehlt: '+t+' in '+a);
  for(const t of['?','Klick.','Eins','Zwei'])assert.ok(b.includes(t),'fehlt: '+t+' in '+b);
  assert.ok(!a.some(t=>/^[ETPK]\|/.test(t)),'Sprecherkürzel nicht entfernt');
});

test('texte: nimmt die Frage jeder Rätselart auf',()=>{
  const r={orte:[{raetsel:{choice:'Frage C',a:['x','y']}},{raetsel:{hear:'Frage H',clip:'c',a:['x','y']}},{raetsel:{order:'Frage O',items:['x','y']}},{raetsel:{pairs:'Frage P',p:[['a','b']]}}]};
  assert.deepEqual(PRUEFUNG.texte(r),['Frage C','Frage H','Frage O','Frage P']);
});

test('prüfen: Orte mit mit/braucht brauchen einen sperrgrund, Kombinationen genau drei Hinweisstufen',()=>{
  const R=welt(),K=[{...KOMBI[0],hinweise:['P|nur','P|zwei']}];
  delete R.a.orte[1].sperrgrund;
  delete R.b.orte[3].sperrgrund;
  const f=PRUEFUNG.pruefen(R,K,START).join('\n');
  assert.ok(f.includes('a.tuer: braucht einen sperrgrund'),f);
  assert.ok(f.includes('b.tor: braucht einen sperrgrund'),f);
  assert.ok(f.includes('Kombination stein+schluessel: Hinweise brauchen genau 3 Stufen'),f);
});

/* Reaktionen mit Zustand (Entwurf 2026-12-14) */
const zustandsWelt=()=>{
  const R=welt(),hans=R.b.orte.find(o=>o.id==='hans');
  Object.assign(hans,{reaktionen:[
    {id:'hallo',lines:['T|Hallo']},
    {id:'jahr',wissen:'jahr1892',verweis:['P|Steht das im Notizbuch?'],lines:['T|Das Jahr ist 1892.']},
    {id:'danach',wenn:['gelernt:jahr1892'],nicht:['offen'],lines:['T|Gut.']}],sonst:[['T|Mhm']]});
  R.b.orte.find(o=>o.id==='raetsel').klaert=['jahr1892'];
  R.b.orte.push({id:'uhr',art:'ansehen',x:20,y:50,cap:'Uhr',reaktionen:[{id:'tick',lines:['E|Tick.']}],sonst:[['E|Tack.']]});
  return R};
const hansIn=R=>R.b.orte.find(o=>o.id==='hans');
const ZUSTANDSFAELLE=[
 ['Reaktion ohne id',R=>{delete hansIn(R).reaktionen[0].id},'b.hans: Reaktion Nr. 1: id fehlt'],
 ['doppelte Reaktions-id',R=>{hansIn(R).reaktionen[1].id='hallo'},'b.hans: doppelte Reaktions-id hallo'],
 ['Reaktion ohne lines',R=>{delete hansIn(R).reaktionen[0].lines},'b.hans: Reaktion hallo: lines fehlt'],
 ['Reaktion mit leeren lines',R=>{hansIn(R).reaktionen[0].lines=[]},'b.hans: Reaktion hallo: lines fehlt'],
 ['Zeile in einer Reaktion ohne Sprecher',R=>{hansIn(R).reaktionen[0].lines=['Hallo']},'b.hans: Zeile ohne gültigen Sprecher: Hallo'],
 ['wissen kein Text',R=>{hansIn(R).reaktionen[1].wissen=5},'b.hans: Reaktion jahr: wissen muss ein Text sein'],
 ['wenn keine Liste',R=>{hansIn(R).reaktionen[2].wenn='offen'},'b.hans: Reaktion danach: wenn muss eine Liste von Flaggen sein'],
 ['nicht keine Liste',R=>{hansIn(R).reaktionen[2].nicht=[5]},'b.hans: Reaktion danach: nicht muss eine Liste von Flaggen sein'],
 ['verweis ohne wissen',R=>{hansIn(R).reaktionen[0].verweis=['P|x']},'b.hans: Reaktion hallo: verweis braucht wissen'],
 ['verweis leer',R=>{hansIn(R).reaktionen[1].verweis=[]},'b.hans: Reaktion jahr: verweis muss eine nichtleere Liste sein'],
 ['Zeile im verweis ohne Sprecher',R=>{hansIn(R).reaktionen[1].verweis=['x']},'b.hans: Zeile ohne gültigen Sprecher: x'],
 ['sonst keine Liste',R=>{hansIn(R).sonst='Mhm'},'b.hans: sonst muss eine Liste nichtleerer Listen sein'],
 ['sonst mit leerer Liste',R=>{hansIn(R).sonst=[[]]},'b.hans: sonst muss eine Liste nichtleerer Listen sein'],
 ['Zeile in sonst ohne Sprecher',R=>{hansIn(R).sonst=[['x']]},'b.hans: Zeile ohne gültigen Sprecher: x'],
 ['Reaktionen gemischt aus Listen und Objekten',R=>{hansIn(R).reaktionen=[['T|a'],{id:'b',lines:['T|b']}]},'b.hans: Reaktionen: entweder Listen von Listen oder Objekte'],
 ['reaktionen keine Liste',R=>{hansIn(R).reaktionen='x'},'b.hans: reaktionen muss eine Liste sein'],
 ['gelernt ohne Quelle',R=>{hansIn(R).reaktionen[2].wenn=['gelernt:gibt_es_nicht']},'b.hans: unbekannte Flagge gelernt:gibt_es_nicht'],
 ['unbekannte Flagge in nicht',R=>{hansIn(R).reaktionen[2].nicht=['nirgends']},'b.hans: unbekannte Flagge nirgends'],
 ['braucht gelernt ohne Quelle',R=>{R.b.orte[3].braucht=['gelernt:tippfehler']},'b.tor: unbekannte Flagge gelernt:tippfehler'],
 ['verweis ohne Rätsel mit klaert',R=>{delete R.b.orte.find(o=>o.id==='raetsel').klaert},'b.hans: Reaktion jahr: verweis, aber kein Rätsel mit klaert jahr1892'],
 ['klaert mit unbekanntem Wissen',R=>{R.b.orte.find(o=>o.id==='raetsel').klaert=['jahr1892','tippfehler']},'b.raetsel: klaert nennt unbekanntes Wissen tippfehler'],
 ['klaert keine Liste',R=>{R.b.orte.find(o=>o.id==='raetsel').klaert='jahr1892'},'b.raetsel: klaert muss eine Liste von Texten sein'],
 ['Ansehen ohne lines und ohne Reaktionen',R=>{R.b.orte.push({id:'leer',art:'ansehen',x:1,y:1,cap:'x'})},'b.leer: lines fehlt'],
];

test('prüfen: Orte mit Reaktionen als Objekte und sonst sind gültig, auch ohne lines',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(zustandsWelt(),KOMBI,START),[]);
});
for(const[wer,aendere,meldung]of ZUSTANDSFAELLE)test('prüfen: '+wer,()=>{
  const R=zustandsWelt();aendere(R);
  hat(PRUEFUNG.pruefen(R,KOMBI,START),meldung)});

test('texte: nimmt Zeilen neuer Reaktionen, Verweise und allgemeine Antworten auf',()=>{
  const t=PRUEFUNG.texte(zustandsWelt().b);
  for(const s of['Hallo','Das Jahr ist 1892.','Steht das im Notizbuch?','Gut.','Mhm','Tick.','Tack.'])assert.ok(t.includes(s),'fehlt: '+s);
});

test('Suchlauf: ein Rätsel, das gelerntes Wissen braucht, ist lösbar, wenn eine Reaktion das Wissen gibt',()=>{
  const R=zustandsWelt();Object.assign(R.b.orte.find(o=>o.id==='raetsel'),{braucht:['gelernt:jahr1892'],sperrgrund:'P|Erst nachdenken.'});
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[]);
  const r=PRUEFUNG.loesbar(R,KOMBI,START,ziel);
  assert.equal(r.loesbar,true);assert.deepEqual(r.sackgassen,[]);assert.deepEqual(r.nie,[]);
});

/* Gespräche (Entwurf 2026-12-14) */
const gespraechsWelt=()=>{
  const R=welt();
  R.b.orte.push({id:'g',art:'gespraech',x:30,y:50,cap:'Tschaikowski',
    start:[{wenn:['bekannt'],knoten:'wieder'},{knoten:'hallo'}],
    knoten:{
      hallo:{lines:['T|Guten Tag!'],optionen:[{text:'Was lesen Sie?',weiter:'buch'},{text:'Tschüs.',ende:true}]},
      wieder:{lines:['T|Schön, dass du wieder da bist.'],optionen:[{text:'Tschüs.',ende:true}]},
      buch:{lines:['T|Nussknacker.','T|Von Hoffmann.'],wissen:'hoffmann',verweis:['T|Steht im Notizbuch.'],optionen:[{text:'Danke.',setzt:['bekannt'],gibt:'zettel',ende:true}]}}});
  R.b.orte.find(o=>o.id==='raetsel').klaert=['hoffmann'];
  return R};
const gIn=R=>R.b.orte.find(o=>o.id==='g');
const GESPRAECHSFAELLE=[
 ['Gespräch ohne knoten',R=>{delete gIn(R).knoten},'b.g: knoten muss ein Objekt mit mindestens einem Knoten sein'],
 ['Gespräch mit leerem knoten',R=>{gIn(R).knoten={}},'b.g: knoten muss ein Objekt mit mindestens einem Knoten sein'],
 ['Gespräch ohne start',R=>{delete gIn(R).start},'b.g: start muss eine nichtleere Liste sein'],
 ['start ohne Rückfall',R=>{gIn(R).start=[{wenn:['bekannt'],knoten:'wieder'}]},'b.g: start braucht als letzten Eintrag einen ohne Bedingung'],
 ['start nennt unbekannten Knoten',R=>{gIn(R).start[1].knoten='nirgends'},'b.g: start nennt unbekannten Knoten nirgends'],
 ['start-Eintrag ist kein Objekt',R=>{gIn(R).start=[5]},'b.g: start-Eintrag Nr. 1 ist kein Objekt'],
 ['Knoten ist kein Objekt',R=>{gIn(R).knoten.hallo=5},'b.g: Knoten hallo ist kein Objekt'],
 ['Knoten ohne lines',R=>{delete gIn(R).knoten.hallo.lines},'b.g: Knoten hallo: lines fehlt (ein bis zwei Zeilen)'],
 ['Knoten mit drei Zeilen',R=>{gIn(R).knoten.hallo.lines=['T|a','T|b','T|c']},'b.g: Knoten hallo: höchstens zwei Zeilen am Stück'],
 ['Knoten, Zeile ohne Sprecher',R=>{gIn(R).knoten.hallo.lines=['Guten Tag']},'b.g: Zeile ohne gültigen Sprecher: Guten Tag'],
 ['Knoten ohne optionen',R=>{delete gIn(R).knoten.hallo.optionen},'b.g: Knoten hallo: optionen müssen 1 bis 4 Antworten sein'],
 ['Knoten mit fünf Antworten',R=>{gIn(R).knoten.hallo.optionen=Array.from({length:5},(_,i)=>({text:'x'+i,ende:true}))},'b.g: Knoten hallo: optionen müssen 1 bis 4 Antworten sein'],
 ['Antwort ohne text',R=>{gIn(R).knoten.hallo.optionen[0].text=''},'b.g: Knoten hallo: Antwort Nr. 1: text fehlt'],
 ['Antwort mit weiter und ende',R=>{gIn(R).knoten.hallo.optionen[0].ende=true},'b.g: Knoten hallo: Antwort Nr. 1: genau eines von weiter und ende:true'],
 ['Antwort ohne weiter und ende',R=>{delete gIn(R).knoten.hallo.optionen[1].ende},'b.g: Knoten hallo: Antwort Nr. 2: genau eines von weiter und ende:true'],
 ['weiter nennt unbekannten Knoten',R=>{gIn(R).knoten.hallo.optionen[0].weiter='nirgends'},'b.g: Knoten hallo: Antwort Nr. 1: weiter nennt unbekannten Knoten nirgends'],
 ['braucht der Antwort keine Liste',R=>{gIn(R).knoten.hallo.optionen[0].braucht='offen'},'b.g: Knoten hallo: Antwort Nr. 1: braucht muss eine Liste von Flaggen sein'],
 ['nicht der Antwort mit Zahl',R=>{gIn(R).knoten.hallo.optionen[0].nicht=[5]},'b.g: Knoten hallo: Antwort Nr. 1: nicht muss eine Liste von Flaggen sein'],
 ['setzt keine Liste',R=>{gIn(R).knoten.buch.optionen[0].setzt='bekannt'},'b.g: Knoten buch: Antwort Nr. 1: setzt muss eine Liste von Flaggen sein'],
 ['gibt kein Text',R=>{gIn(R).knoten.buch.optionen[0].gibt=5},'b.g: Knoten buch: Antwort Nr. 1: gibt muss ein Text sein'],
 ['alle Antworten bedingt',R=>{for(const a of gIn(R).knoten.hallo.optionen)a.braucht=['offen']},'b.g: Knoten hallo: braucht eine Antwort ohne Bedingung'],
 ['Knoten, den kein start erreicht',R=>{gIn(R).knoten.weg={lines:['T|x'],optionen:[{text:'ok',ende:true}]}},'b.g: Knoten weg ist von keinem start erreichbar'],
 ['unbekannte Flagge in einer Antwort',R=>{gIn(R).knoten.hallo.optionen[0].braucht=['gibt_es_nicht']},'b.g: unbekannte Flagge gibt_es_nicht'],
 ['unbekannte Flagge im start',R=>{gIn(R).start[0].wenn=['gibt_es_nicht']},'b.g: unbekannte Flagge gibt_es_nicht'],
 ['wissen kein Text',R=>{gIn(R).knoten.buch.wissen=5},'b.g: Knoten buch: wissen muss ein Text sein'],
 ['verweis ohne wissen',R=>{delete gIn(R).knoten.buch.wissen},'b.g: Knoten buch: verweis braucht wissen'],
 ['klaert nennt Wissen aus einem Knoten nicht',R=>{R.b.orte.find(o=>o.id==='raetsel').klaert=['hoffmann','anderes']},'b.raetsel: klaert nennt unbekanntes Wissen anderes'],
];

test('prüfen: ein gültiges Gespräch ergibt keine Fehler; seine Antworten zählen nicht als gesprochene Texte',()=>{
  const R=gespraechsWelt();
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[]);
  const t=PRUEFUNG.texte(R.b);
  for(const s of['Guten Tag!','Schön, dass du wieder da bist.','Nussknacker.','Von Hoffmann.','Steht im Notizbuch.'])assert.ok(t.includes(s),'fehlt: '+s);
  assert.ok(!t.includes('Was lesen Sie?'));
});
for(const[wer,aendere,meldung]of GESPRAECHSFAELLE)test('prüfen: '+wer,()=>{
  const R=gespraechsWelt();aendere(R);
  hat(PRUEFUNG.pruefen(R,KOMBI,START),meldung)});

test('prüfen: die Flagge einer Antwort (setzt) und ihr Gegenstand (gibt) sind gültige Quellen',()=>{
  const R=gespraechsWelt();
  R.b.orte.push({id:'tuer2',art:'ausgang',x:1,y:1,cap:'T2',ziel:['a','von_b'],braucht:['bekannt'],mit:'zettel',sperrgrund:'P|Zu.'});
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[]);
});

test('Suchlauf: ein Weg, der ein Gespräch braucht (Flagge und Wissen auf dem Pfad), ist lösbar',()=>{
  const R=gespraechsWelt();
  R.b.orte.push({id:'tuer2',art:'ausgang',x:1,y:1,cap:'T2',ziel:['a','von_b'],braucht:['bekannt','gelernt:hoffmann'],sperrgrund:'P|Zu.'});
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[]);
  const r=PRUEFUNG.loesbar(R,KOMBI,START,ziel);
  assert.equal(r.loesbar,true);assert.deepEqual(r.sackgassen,[]);assert.deepEqual(r.nie,[]);
});

test('Suchlauf: eine Antwort, die erst nach einer anderen sichtbar wird, ist erreichbar',()=>{
  const R=gespraechsWelt();
  gIn(R).knoten.wieder.optionen.splice(0,0,{text:'Zweite Frage',braucht:['bekannt'],setzt:['zweite'],ende:true}); // nach dem Schluss beginnt das Gespräch beim nächsten Ansprechen in wieder
  R.b.orte.push({id:'tuer2',art:'ausgang',x:1,y:1,cap:'T2',ziel:['a','von_b'],braucht:['zweite'],sperrgrund:'P|Zu.'});
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[]);
  assert.deepEqual(PRUEFUNG.loesbar(R,KOMBI,START,ziel).nie,[]);
});

test('Suchlauf: ein Gegenstand aus einem Gespräch kommt nicht wieder, wenn eine Kombination ihn verbraucht',()=>{
  const bild=(id,o)=>({id,x:10,y:50,cap:id,...o});
  const R={
    a:{titel:'A',bild:'x.jpg',weg:[[0,50],[100,50]],eingaenge:{start:[5,50]},orte:[
      bild('g',{art:'gespraech',start:[{knoten:'k'}],knoten:{k:{lines:['T|Hier.'],optionen:[{text:'Nimm',gibt:'zettel',ende:true},{text:'Tschüs',ende:true}]}}}),
      bild('muenze',{art:'gegenstand',gibt:'muenze',lines:['E|Eine Münze.']}),
      bild('tor',{art:'ausgang',mit:'zettel',ziel:['b','e'],sperrgrund:'P|Zu.'})]},
    b:{titel:'B',bild:'y.jpg',weg:[[0,50],[100,50]],eingaenge:{e:[5,50]},orte:[bild('da',{art:'ansehen',lines:['E|Geschafft.']})]}};
  const K=[{a:'zettel',b:'muenze',ergibt:'bonbon',lines:['E|Gekaut.'],hinweise:['P|1','P|2','P|3']}];
  const S={raum:'a',eingang:'start'};
  assert.deepEqual(PRUEFUNG.pruefen(R,K,S),[]);
  const r=PRUEFUNG.loesbar(R,K,S,z=>z.raum==='b');
  assert.equal(r.loesbar,true);assert.ok(r.sackgassen.length>0,'die Falle (Zettel gekaut) muss eine Sackgasse sein');
});

/* K7 Karte */
const karteT=()=>({stationen:{sa:{name:'Anfang',x:20,y:50,einstieg:['a','start']},sb:{name:'Ende',x:120,y:50,einstieg:['b','tuer']}},wege:[['sa','sb',[[70,40]]]],raumStation:{a:'sa',b:'sb'}});
const mitKarte=()=>{const R=welt();R.a.orte.push({id:'karte',art:'ausgang',x:50,y:20,cap:'Karte',darstellung:'karte',ziel:'karte'});return R};
const KARTENFAELLE=[
 ['Ausgang karte ohne Karte',(R,E)=>{delete E.karte},'a.karte: ziel karte, aber keine Karte übergeben'],
 ['Station ohne name',(R,E)=>{E.karte.stationen.sa.name=''},'Karte: Station sa: name fehlt'],
 ['Station x außerhalb',(R,E)=>{E.karte.stationen.sa.x=161},'Karte: Station sa: x muss eine Zahl von 0 bis 160 sein'],
 ['einstieg mit unbekanntem Raum',(R,E)=>{E.karte.stationen.sa.einstieg=['zz','start']},'Karte: Station sa: einstieg zz.start fehlt'],
 ['einstieg mit unbekanntem Eingang',(R,E)=>{E.karte.stationen.sa.einstieg=['a','nirgends']},'Karte: Station sa: einstieg a.nirgends fehlt'],
 ['Weg nennt unbekannte Station',(R,E)=>{E.karte.wege[0][1]='sx'},'Karte: Weg sa-sx: unbekannte Station sx'],
 ['Wegpunkt außerhalb',(R,E)=>{E.karte.wege[0][2]=[[200,40]]},'Karte: Weg sa-sb: Wegpunkt 1 muss [x,y] im Bereich sein'],
 ['raumStation mit unbekanntem Raum',(R,E)=>{E.karte.raumStation.zz='sa'},'Karte: raumStation nennt unbekannten Raum zz'],
 ['raumStation mit unbekannter Station',(R,E)=>{E.karte.raumStation.a='sx'},'Karte: raumStation nennt unbekannte Station sx'],
 ['Raum ohne Station',(R,E)=>{delete E.karte.raumStation.b},'Karte: Raum b gehört zu keiner Station'],
 ['Station ohne Verbindung',(R,E)=>{E.karte.stationen.sc={name:'C',x:5,y:5,einstieg:['a','start']}},'Karte: Station sc ist von sa aus nicht erreichbar'],
 ['Station kein Objekt',(R,E)=>{E.karte.stationen.sa=null},'Karte: Station sa: kein Objekt'],
 ['Station y außerhalb',(R,E)=>{E.karte.stationen.sa.y=101},'Karte: Station sa: y muss eine Zahl von 0 bis 100 sein'],
 ['Weg falsch gebaut',(R,E)=>{E.karte.wege[0]=['sa','sb']},'Karte: Weg Nr. 1 muss [von, nach, [Wegpunkte]] sein'],
 ['stationen, wege und raumStation fehlen',(R,E)=>{E.karte={}},'Karte: stationen, wege und raumStation fehlen'],
 ['Wegpunkt mit Lücke',(R,E)=>{E.karte.wege[0][2]=[[70,40],,[80,40]]},'Karte: Weg sa-sb: Wegpunkt 2 muss [x,y] im Bereich sein'],
 ['einstieg im Raum einer anderen Station',(R,E)=>{E.karte.stationen.sa.einstieg=['b','tuer']},'Karte: Station sa: einstieg b.tuer gehört laut raumStation zu sb'],
];
test('prüfen: eine gültige Karte und Ausgänge mit ziel karte ergeben keine Fehler',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(mitKarte(),KOMBI,START,{karte:karteT()}),[]);
});
for(const[wer,aendere,meldung]of KARTENFAELLE)test('prüfen: '+wer,()=>{
  const R=mitKarte(),E={karte:karteT()};aendere(R,E);
  hat(PRUEFUNG.pruefen(R,KOMBI,START,E),meldung)});

/* Zwei Räume, in a ein Ausgang zur Karte, in b das Ziel. Die Karte verbindet beide Stationen. */
const karteSuche=()=>{
  const bild=(id,o)=>({id,x:10,y:50,cap:id,...o});
  const R={
    a:{titel:'A',bild:'x.jpg',weg:[[0,50],[100,50]],eingaenge:{start:[5,50]},orte:[bild('raus',{art:'ausgang',darstellung:'karte',ziel:'karte'})]},
    b:{titel:'B',bild:'y.jpg',weg:[[0,50],[100,50]],eingaenge:{e:[5,50]},orte:[bild('da',{art:'ansehen',lines:['E|Angekommen.']})]}};
  const S={raum:'a',eingang:'start'},karte={stationen:{sa:{name:'A',x:10,y:10,einstieg:['a','start']},sb:{name:'B',x:50,y:10,einstieg:['b','e']}},wege:[['sa','sb',[]]],raumStation:{a:'sa',b:'sb'}};
  return{R,S,karte}};
const imB=z=>z.raum==='b';

test('Suchlauf: ein Weg über die Karte ist lösbar, ohne Karte nicht',()=>{
  const{R,S,karte}=karteSuche();
  assert.deepEqual(PRUEFUNG.pruefen(R,[],S,{karte}),[]);
  const mit=PRUEFUNG.loesbar(R,[],S,imB,{karte});
  assert.equal(mit.loesbar,true);assert.deepEqual(mit.nie,[]);
  assert.equal(PRUEFUNG.loesbar(R,[],S,imB).loesbar,false);
});

test('Suchlauf: ein gesperrter Karten-Ausgang führt nicht auf die Karte',()=>{
  const{R,S,karte}=karteSuche();
  Object.assign(R.a.orte[0],{braucht:['f'],sperrgrund:'P|Zu.'}); // die Flagge f setzt nichts
  hat(PRUEFUNG.pruefen(R,[],S,{karte}),'a.raus: unbekannte Flagge f');
  const r=PRUEFUNG.loesbar(R,[],S,imB,{karte});
  assert.equal(r.loesbar,false);assert.deepEqual(r.nie,['a.raus','b.da']);
});

test('Suchlauf: Obergrenze max gilt auch mit Karte, auch max 0',()=>{
  const{R,S,karte}=karteSuche();
  assert.throws(()=>PRUEFUNG.loesbar(R,[],S,imB,{karte,max:1}),/Suchlauf abgebrochen: mehr als 1 Zustände/);
  assert.throws(()=>PRUEFUNG.loesbar(R,[],S,imB,{karte,max:0}),/Suchlauf abgebrochen: mehr als 0 Zustände/);
  assert.equal(PRUEFUNG.loesbar(R,[],S,imB,{karte,max:2}).loesbar,true); // genau zwei Zustände
});

test('Suchlauf: ein ungültiges max wirft, statt still auf 50000 zu fallen',()=>{
  const{R,S,karte}=karteSuche();
  for(const max of[-1,NaN,'5',-Infinity])for(const opt of[max,{karte,max}])
    assert.throws(()=>PRUEFUNG.loesbar(R,[],S,imB,opt),/^Error: loesbar: max muss eine Zahl ab 0 sein$/,String(max));
  assert.equal(PRUEFUNG.loesbar(R,[],S,imB,{karte,max:Infinity}).loesbar,true);
});

test('Suchlauf: opt null, undefined und ein Objekt ohne Angaben rechnen mit 50000 und ohne Karte',()=>{
  const{R,S}=karteSuche();
  for(const opt of[null,undefined,{}]){
    const r=PRUEFUNG.loesbar(R,[],S,imB,opt);
    assert.equal(r.loesbar,false);assert.equal(r.zustaende,1)}
});

test('prüfen: extra null oder undefined ist wie keine Karte',()=>{
  for(const extra of[null,undefined,{}]){
    assert.deepEqual(PRUEFUNG.pruefen(welt(),KOMBI,START,extra),[]);
    hat(PRUEFUNG.pruefen(mitKarte(),KOMBI,START,extra),'a.karte: ziel karte, aber keine Karte übergeben')}
});

test('prüfen: die Erreichbarkeit der Stationen wird auch bei anderen Kartenfehlern geprüft',()=>{
  const R=mitKarte(),E={karte:karteT()};
  E.karte.stationen.sb.name='';E.karte.stationen.sc={name:'C',x:5,y:5,einstieg:['b','tuer']};
  const f=PRUEFUNG.pruefen(R,KOMBI,START,E);
  hat(f,'Karte: Station sb: name fehlt');hat(f,'Karte: Station sc ist von sa aus nicht erreichbar');
});

test('prüfen: die Erreichbarkeit wird auch geprüft, wenn ein Raum zu keiner Station gehört',()=>{
  const E={karte:karteT()};
  delete E.karte.raumStation.b;E.karte.stationen.sc={name:'C',x:5,y:5,einstieg:['a','start']};
  const f=PRUEFUNG.pruefen(mitKarte(),KOMBI,START,E);
  hat(f,'Karte: Raum b gehört zu keiner Station');hat(f,'Karte: Station sc ist von sa aus nicht erreichbar');
});

test('prüfen: bei ungültigen Wegen gibt es keine Folgemeldung zur Erreichbarkeit und keinen Absturz',()=>{
  for(const[wer,aendere]of[['unbekannte Station',E=>{E.karte.wege[0][1]='sx'}],['Wegpunkt außerhalb',E=>{E.karte.wege[0][2]=[[200,40]]}],['Wegpunkt mit Lücke',E=>{E.karte.wege[0][2]=[[70,40],,[80,40]]}],['falsch gebaut',E=>{E.karte.wege[0]=['sa','sb']}],['Station kein Objekt',E=>{E.karte.stationen.sa=null}]]){
    const E={karte:karteT()};aendere(E);
    const f=PRUEFUNG.pruefen(mitKarte(),KOMBI,START,E);
    assert.ok(f.length&&!f.some(m=>m.includes('nicht erreichbar')),wer+'\n'+f.join('\n'))}
});

test('Suchlauf: Flaggen ohne Bedingung bleiben aus dem Zustandsschlüssel',()=>{
  const info=Array.from({length:12},(_,i)=>({id:'i'+i,art:'ansehen',x:10+i*10,y:50,cap:'I'+i,lines:['E|x'],flagge:'info'+i}));
  const R={
    a:{titel:'A',bild:'x.jpg',weg:[[0,50],[100,50]],eingaenge:{start:[5,50]},orte:[...info,{id:'tor',art:'ausgang',x:5,y:5,cap:'Tor',ziel:['b','e']}]},
    b:{titel:'B',bild:'y.jpg',weg:[[0,50],[100,50]],eingaenge:{e:[5,50]},orte:[{id:'da',art:'ansehen',x:10,y:50,cap:'Da',lines:['E|Da.']}]}};
  const S={raum:'a',eingang:'start'};
  assert.deepEqual(PRUEFUNG.pruefen(R,[],S),[]);
  const r=PRUEFUNG.loesbar(R,[],S,z=>z.raum==='b');
  assert.equal(r.loesbar,true);assert.ok(r.zustaende<=4,'Zustände: '+r.zustaende);
});

test('Suchlauf: eine Flagge zählt zum Zustand, wenn sie nur in einer Reaktion, einem Gesprächsstart oder einer Antwort gelesen wird (K8)',()=>{
  const hebel={id:'hebel',art:'ansehen',x:10,y:50,cap:'Hebel',lines:['E|Klack.'],flagge:'f'}; // f steht nur in der Bedingung, die der Fall prüft
  const reaktion=r=>({id:'wache',art:'ansehen',x:50,y:50,cap:'Wache',reaktionen:[{id:'r',lines:['E|Hm.'],wissen:'w',...r}]});
  const gespraech=(start,optionen)=>({id:'wache',art:'gespraech',x:50,y:50,cap:'Wache',start,
    knoten:{k0:{lines:['E|Hm.'],optionen:optionen[0]},...optionen[1]&&{k1:{lines:['E|Ja.'],optionen:optionen[1]}}}});
  const ende={text:'Tschüss',ende:true},setzt={text:'Danke',ende:true,setzt:['g']};
  const FAELLE=[ // [Fall, Leser, was das Tor braucht, wirkt f: frei = schaltet etwas frei, falle = f sperrt den Weg danach]
    ['Reaktion wenn',reaktion({wenn:['f']}),'gelernt:w','frei'],
    ['Reaktion nicht',reaktion({nicht:['f']}),'gelernt:w','falle'],
    ['Start wenn',gespraech([{wenn:['f'],knoten:'k1'},{knoten:'k0'}],[[ende],[setzt]]),'g','frei'],
    ['Start nicht',gespraech([{nicht:['f'],knoten:'k1'},{knoten:'k0'}],[[ende],[setzt]]),'g','falle'],
    ['Antwort braucht',gespraech([{knoten:'k0'}],[[ende,{...setzt,braucht:['f']}]]),'g','frei'],
    ['Antwort nicht',gespraech([{knoten:'k0'}],[[ende,{...setzt,nicht:['f']}]]),'g','falle']];
  for(const[fall,leser,braucht,wirkt]of FAELLE){
    const R={
      a:{titel:'A',bild:'x.jpg',weg:[[0,50],[100,50]],eingaenge:{start:[5,50]},orte:[hebel,leser,
        {id:'tor',art:'ausgang',x:90,y:50,cap:'Tor',ziel:['b','e'],braucht:[braucht],sperrgrund:'P|Zu.'}]},
      b:{titel:'B',bild:'y.jpg',weg:[[0,50],[100,50]],eingaenge:{e:[5,50]},orte:[{id:'da',art:'ansehen',x:10,y:50,cap:'Da',lines:['E|Da.']}]}};
    const S={raum:'a',eingang:'start'};
    assert.deepEqual(PRUEFUNG.pruefen(R,[],S),[],fall);
    const r=PRUEFUNG.loesbar(R,[],S,z=>z.raum==='b');
    assert.equal(r.loesbar,true,fall);assert.deepEqual(r.nie,[],fall);
    // frei: ohne f kommt man nicht durchs Tor, es gibt keine Falle. falle: wer f setzt, bevor er das Wissen oder die Flagge g holt, steckt fest.
    assert.deepEqual(r.sackgassen,wirkt==='falle'?[{raum:'a',tasche:[],flaggen:['f']}]:[],fall)}
});

/* Kleine Welten: raumAB baut Raum a aus den gegebenen Orten und einen Raum b mit einem Ort, tor ist ein Ausgang von a nach b, der die Flaggen braucht,
   wacheMit(n) ein Ort mit n Reaktionen, die je ein Wissen w1 bis wn geben. */
const raumAB=orte=>({
  a:{titel:'A',bild:'x.jpg',weg:[[0,50],[100,50]],eingaenge:{start:[5,50]},orte},
  b:{titel:'B',bild:'y.jpg',weg:[[0,50],[100,50]],eingaenge:{e:[5,50]},orte:[{id:'da',art:'ansehen',x:10,y:50,cap:'Da',lines:['E|Da.']}]}});
const tor=braucht=>({id:'tor',art:'ausgang',x:90,y:50,cap:'Tor',ziel:['b','e'],braucht,sperrgrund:'P|Zu.'});
const wacheMit=n=>({id:'wache',art:'ansehen',x:50,y:50,cap:'Wache',reaktionen:Array.from({length:n},(_,i)=>({id:'r'+(i+1),lines:['E|Nummer '+(i+1)+'.'],wissen:'w'+(i+1)}))});

test('Suchlauf: mehrere Wissen an einem Ort, jedes gibt es erst nach dem vorigen (gelernt: steuert die Reihenfolge, K8)',()=>{
  const S={raum:'a',eingang:'start'},A=raumAB([wacheMit(3),tor(['gelernt:w3'])]); // das Tor braucht das dritte Wissen, w2 steht in keiner Bedingung
  assert.deepEqual(PRUEFUNG.pruefen(A,[],S),[]);
  const r=PRUEFUNG.loesbar(A,[],S,z=>z.raum==='b');
  assert.equal(r.loesbar,true);assert.deepEqual(r.nie,[]);assert.deepEqual(r.sackgassen,[]);
});

test('Suchlauf: eine Falle hinter der Reihenfolge der Wissen bleibt eine Sackgasse (K8)',()=>{
  const S={raum:'a',eingang:'start'};
  // der Hebel (nach w2) setzt f, danach ist die Antwort 'Danke' (setzt g für das Tor) weg
  const F=raumAB([wacheMit(2),
    {id:'hebel',art:'ansehen',x:20,y:50,cap:'Hebel',lines:['E|Klack.'],flagge:'f',braucht:['gelernt:w2'],sperrgrund:'P|Zu.'},
    {id:'helfer',art:'gespraech',x:30,y:50,cap:'Helfer',start:[{knoten:'k0'}],knoten:{k0:{lines:['E|Hi.'],optionen:[{text:'Danke',ende:true,setzt:['g'],nicht:['f']},{text:'Tschüss',ende:true}]}}},
    tor(['g'])]);
  assert.deepEqual(PRUEFUNG.pruefen(F,[],S),[]);
  const f=PRUEFUNG.loesbar(F,[],S,z=>z.raum==='b');
  assert.equal(f.loesbar,true);assert.deepEqual(f.nie,[]);
  assert.deepEqual(f.sackgassen,[{raum:'a',tasche:[],flaggen:['f','gelernt:w1','gelernt:w2']}]);
});

test('Suchlauf: ein einzelnes Wissen je Ort bleibt aus dem Zustandsschlüssel (K8)',()=>{
  const wiss=Array.from({length:12},(_,i)=>({id:'w'+i,art:'ansehen',x:10+i*5,y:50,cap:'W'+i,reaktionen:[{id:'r',lines:['E|x'],wissen:'wissen'+i}]})); // gelernt:wissen0 bis 11 steht in keiner Bedingung
  const S={raum:'a',eingang:'start'},R=raumAB([...wiss,{id:'tor',art:'ausgang',x:90,y:50,cap:'Tor',ziel:['b','e']}]);
  assert.deepEqual(PRUEFUNG.pruefen(R,[],S),[]);
  const r=PRUEFUNG.loesbar(R,[],S,z=>z.raum==='b');
  assert.equal(r.loesbar,true);assert.equal(r.zustaende,2);
});

test('Suchlauf: ein Ziel, das eine freie Flagge allein liest, wird erreicht (K8)',()=>{
  const S={raum:'a',eingang:'start'};
  const R=raumAB([{id:'oa',art:'ansehen',x:20,y:50,cap:'Oa',lines:['E|x'],flagge:'a'},{id:'ob',art:'ansehen',x:30,y:50,cap:'Ob',lines:['E|x'],flagge:'b'}]); // a und b stehen in keiner Bedingung
  assert.deepEqual(PRUEFUNG.pruefen(R,[],S),[]);
  const r=PRUEFUNG.loesbar(R,[],S,z=>!!z.flaggen.a);
  assert.equal(r.loesbar,true);assert.equal(r.zustaende,2); // vorher und nachher; b zählt nicht
});

test('Suchlauf: ein Ziel, das erledigt eines Orts ohne gibt und mit liest, wird erreicht (K8)',()=>{
  const S={raum:'a',eingang:'start'};
  const R=raumAB([{id:'stumm',art:'ansehen',x:20,y:50,cap:'Stumm',lines:['E|x']}]);
  assert.deepEqual(PRUEFUNG.pruefen(R,[],S),[]);
  const r=PRUEFUNG.loesbar(R,[],S,z=>!!z.erledigt['a.stumm']);
  assert.equal(r.loesbar,true);assert.equal(r.zustaende,2);
});

test('Suchlauf: die Sackgassen führen auch Flaggen auf, die in keiner Bedingung stehen (K8)',()=>{
  const S={raum:'a',eingang:'start'};
  const R=raumAB([{id:'truhe',art:'gegenstand',x:20,y:50,cap:'Truhe',gibt:'muenze',flagge:'frei',lines:['E|Eine Münze.']}]); // frei steht in keiner Bedingung, kommt aber mit der Münze
  assert.deepEqual(PRUEFUNG.pruefen(R,[],S),[]);
  const r=PRUEFUNG.loesbar(R,[],S,()=>false); // Ziel nie erreicht: jeder Zustand ist eine Sackgasse
  assert.deepEqual(r.sackgassen,[{raum:'a',tasche:[],flaggen:[]},{raum:'a',tasche:['muenze'],flaggen:['frei']}]);
});

/* K10 irre */
const irreOk=()=>{const R=welt();R.a.orte.push({id:'bild',art:'ansehen',x:40,y:50,cap:'Bild',reaktionen:[{id:'r1',lines:['E|Ein Bild.']}]});
  R.a.orte[0].irre={text:'P|Schau mal aufs Bild!',ort:'bild',gestaendnis:'P|Das war ein Scherz.'};return R};
const IRREFAELLE=[
  ['irre ohne Geständnis',R=>{delete R.a.orte[0].irre.gestaendnis},'a.dose: irre braucht text, gestaendnis und ort'],
  ['irre ohne Ort',R=>{delete R.a.orte[0].irre.ort},'a.dose: irre braucht text, gestaendnis und ort'],
  ['irre ohne Text',R=>{R.a.orte[0].irre.text=' '},'a.dose: irre braucht text, gestaendnis und ort'],
  ['irre kein Objekt',R=>{R.a.orte[0].irre='Schau mal an der Tür!'},'a.dose: irre braucht text, gestaendnis und ort'],
  ['irre null',R=>{R.a.orte[0].irre=null},'a.dose: irre braucht text, gestaendnis und ort'],
  ['irre ohne Hinweise',R=>{delete R.a.orte[0].hinweise},'a.dose: irre braucht hinweise'],
  ['irre mit Zeile ohne Sprecher',R=>{R.a.orte[0].irre.text='Schau mal!'},'a.dose: Zeile ohne gültigen Sprecher: Schau mal!'],
  ['irre mit Geständnis ohne Sprecher',R=>{R.a.orte[0].irre.gestaendnis='Scherz.'},'a.dose: Zeile ohne gültigen Sprecher: Scherz.'],
  ['irre zeigt auf einen unbekannten Ort',R=>{R.a.orte[0].irre.ort='nirgends'},'a.dose: irre nennt unbekannten Ort nirgends'],
  ['irre zeigt auf einen Ort in einem anderen Raum',R=>{R.a.orte[0].irre.ort='zurueck'},'a.dose: irre nennt unbekannten Ort zurueck'],
  ['irre zeigt auf einen Ort ohne reaktionen',R=>{delete R.a.orte[2].reaktionen},'a.dose: irre führt zu einem Ort ohne Reaktion bild'],
  ['irre zeigt auf einen Ort mit leeren reaktionen',R=>{R.a.orte[2].reaktionen=[]},'a.dose: irre führt zu einem Ort ohne Reaktion bild'],
  ['irre zeigt auf einen Ort mit Reaktionen nur als Listen',R=>{R.a.orte[2].reaktionen=[['E|Ein Bild.']]},'a.dose: irre führt zu einem Ort ohne Reaktion bild'],
  ['irre zeigt auf einen Ausgang ohne Reaktion',R=>{R.a.orte[0].irre.ort='tuer'},'a.dose: irre führt zu einem Ort ohne Reaktion tuer'],
  ['irre zeigt auf den eigenen Ort',R=>{R.a.orte[0].irre.ort='dose'},'a.dose: irre darf nicht auf den eigenen Ort zeigen']];
test('prüfen: ein gültiger Irrweg ergibt keine Fehler',()=>{assert.deepEqual(PRUEFUNG.pruefen(irreOk(),KOMBI,START),[])});
for(const[wer,aendere,meldung]of IRREFAELLE)test('prüfen: '+wer,()=>{const R=irreOk();aendere(R);hat(PRUEFUNG.pruefen(R,KOMBI,START),meldung)});
test('prüfen: eine Lücke in orte macht beim Irrweg keinen Absturz',()=>{const R=irreOk();R.a.orte.push(null);assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),['a.#4: Ort ist kein Objekt'])});
test('texte: Irrweg und Geständnis sind gesprochene Sätze, die eine Aufnahme brauchen',()=>{
  const t=PRUEFUNG.texte(irreOk().a);
  assert.ok(t.includes('Schau mal aufs Bild!')&&t.includes('Das war ein Scherz.'),t.join('|'));
});

/* K9 Hören-Orte und Katalog. Die Noten sind Testdaten, nicht die echten Melodien. */
const katOk=()=>({
  melodien:{
    marsch:{name:'Marsch',fundort:'vom Weihnachtsmarkt',ausschnitt:'nk/marsch',summen:'mel/marsch-summen',takt:'4/4',noten:[['c5',2],['e5',2],['g5',2],['e5',2]],aehnlich:[]},
    walzer:{name:'Blumenwalzer',fundort:'aus der Spieluhr',ausschnitt:'nk/walzer',summen:'mel/walzer-summen',takt:'3/4',noten:[['g4',1],['a4',1],['b4',2],['d5',2]],aehnlich:['marsch']}},
  wissen:{jahr:{text:'Es ist das Jahr 1892.'},zar:{text:'Bis 1917 gab es einen Zaren.',zusatz:true}},
  fragen:[{id:'f1',text:'Was war das für eine Melodie?',wenn:['gehoert:marsch'],nicht:['offen']}]});
const hoerWelt=()=>{const R=welt();R.a.orte.push({id:'orgel',art:'hoeren',x:50,y:50,cap:'Drehorgel',melodie:'marsch',lines:['E|Eine Drehorgel spielt.']});return R};
const orgelIn=R=>R.a.orte.find(o=>o.id==='orgel');
const marschIn=E=>E.katalog.melodien.marsch;
const HOERFAELLE=[
 ['Hören-Ort ohne melodie',(R,E)=>{delete orgelIn(R).melodie},'a.orgel: melodie fehlt'],
 ['Hören-Ort ohne lines',(R,E)=>{delete orgelIn(R).lines},'a.orgel: lines fehlt (Pflicht bei hoeren)'],
 ['Hören-Ort mit unbekannter Melodie',(R,E)=>{orgelIn(R).melodie='nirgends'},'a.orgel: unbekannte Melodie nirgends'],
 ['Melodie ohne name',(R,E)=>{E.katalog.melodien.marsch.name=''},'Katalog: Melodie marsch: name fehlt'],
 ['Melodie ohne summen',(R,E)=>{delete E.katalog.melodien.marsch.summen},'Katalog: Melodie marsch: summen fehlt'],
 ['takt kaputt',(R,E)=>{E.katalog.melodien.marsch.takt='vier'},'Katalog: Melodie marsch: takt muss wie 4/4 aussehen'],
 ['zu wenige Noten',(R,E)=>{E.katalog.melodien.marsch.noten=[['c5',2]]},'Katalog: Melodie marsch: noten brauchen mindestens 4 Töne'],
 ['Ton ungültig',(R,E)=>{E.katalog.melodien.marsch.noten[1]=['h5',2]},'Katalog: Melodie marsch: Note 2 hat einen ungültigen Ton h5'],
 ['Ton zu hoch (nur bis e6)',(R,E)=>{E.katalog.melodien.marsch.noten[1]=['f6',2]},'Katalog: Melodie marsch: Note 2 hat einen ungültigen Ton f6'],
 ['Ton zu tief (ab a3)',(R,E)=>{E.katalog.melodien.marsch.noten[1]=['g3',2]},'Katalog: Melodie marsch: Note 2 hat einen ungültigen Ton g3'],
 ['Dauer ungültig',(R,E)=>{E.katalog.melodien.marsch.noten[1]=['e5',5]},'Katalog: Melodie marsch: Note 2 hat eine ungültige Dauer 5'],
 ['Noten füllen keine ganzen Takte',(R,E)=>{E.katalog.melodien.marsch.noten[0]=['c5',1]},'Katalog: Melodie marsch: Noten füllen keine ganzen Takte (7 Achtel, Takt 4/4)'],
 ['aehnlich unbekannt',(R,E)=>{E.katalog.melodien.marsch.aehnlich=['x']},'Katalog: Melodie marsch: aehnlich nennt unbekannte Melodie x'],
 ['Wissen ohne text',(R,E)=>{E.katalog.wissen.jahr.text=''},'Katalog: Wissen jahr: text fehlt'],
 ['Frage ohne text',(R,E)=>{E.katalog.fragen[0].text=''},'Katalog: Frage f1: text fehlt'],
 ['Frage mit unbekannter Flagge',(R,E)=>{E.katalog.fragen[0].wenn=['gibt_es_nicht']},'Katalog: Frage f1: unbekannte Flagge gibt_es_nicht'],
];
test('prüfen: ein Hören-Ort und ein gültiger Katalog ergeben keine Fehler',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(hoerWelt(),KOMBI,START,{katalog:katOk()}),[]);
});
for(const[wer,aendere,meldung]of HOERFAELLE)test('prüfen: '+wer,()=>{
  const R=hoerWelt(),E={katalog:katOk()};aendere(R,E);
  hat(PRUEFUNG.pruefen(R,KOMBI,START,E),meldung)});

/* Randfälle: fehlende Felder, falsche Typen, Lücken, unbekannte Verweise */
const RANDFAELLE=[
 ['Hören-Ort mit leerer lines-Liste',(R,E)=>{orgelIn(R).lines=[]},'a.orgel: lines fehlt (Pflicht bei hoeren)'],
 ['Hören-Ort mit lines als Text',(R,E)=>{orgelIn(R).lines='E|Eine Drehorgel spielt.'},'a.orgel: lines muss eine Liste sein'],
 ['Hören-Ort mit melodie als Zahl',(R,E)=>{orgelIn(R).melodie=5},'a.orgel: melodie fehlt'],
 ['Hören-Ort mit leerer melodie',(R,E)=>{orgelIn(R).melodie='  '},'a.orgel: melodie fehlt'],
 ['Hören-Ort mit Zeile ohne Sprecher',(R,E)=>{orgelIn(R).lines=['Eine Drehorgel spielt.']},'a.orgel: Zeile ohne gültigen Sprecher: Eine Drehorgel spielt.'],
 ['Hören-Ort mit unbekanntem Sprecher',(R,E)=>{orgelIn(R).lines=['Q|Eine Drehorgel spielt.']},'a.orgel: Zeile ohne gültigen Sprecher: Q|Eine Drehorgel spielt.'],
 ['Katalog ohne Abschnitte',(R,E)=>{E.katalog={}},'Katalog: melodien, wissen und fragen fehlen'],
 ['Katalog ohne fragen',(R,E)=>{delete E.katalog.fragen},'Katalog: melodien, wissen und fragen fehlen'],
 ['Katalog mit fragen als Objekt',(R,E)=>{E.katalog.fragen={}},'Katalog: melodien, wissen und fragen fehlen'],
 ['Katalog als Text',(R,E)=>{E.katalog='Katalog'},'Katalog: melodien, wissen und fragen fehlen'],
 ['Melodie null',(R,E)=>{E.katalog.melodien.marsch=null},'Katalog: Melodie marsch: kein Objekt'],
 ['Melodie als Text',(R,E)=>{E.katalog.melodien.marsch='Marsch'},'Katalog: Melodie marsch: kein Objekt'],
 ['Melodie ohne fundort',(R,E)=>{delete marschIn(E).fundort},'Katalog: Melodie marsch: fundort fehlt'],
 ['Melodie ohne ausschnitt',(R,E)=>{marschIn(E).ausschnitt=7},'Katalog: Melodie marsch: ausschnitt fehlt'],
 ['Melodie ohne takt',(R,E)=>{delete marschIn(E).takt},'Katalog: Melodie marsch: takt muss wie 4/4 aussehen'],
 ['takt mit Nenner 0',(R,E)=>{marschIn(E).takt='4/0'},'Katalog: Melodie marsch: takt muss wie 4/4 aussehen'],
 ['takt mit Zähler 0',(R,E)=>{marschIn(E).takt='0/4'},'Katalog: Melodie marsch: takt muss wie 4/4 aussehen'],
 ['takt mit Nenner 1',(R,E)=>{marschIn(E).takt='4/1'},'Katalog: Melodie marsch: takt muss wie 4/4 aussehen'],
 ['takt mit Nenner 16',(R,E)=>{marschIn(E).takt='4/16'},'Katalog: Melodie marsch: takt muss wie 4/4 aussehen'],
 ['takt mit Nenner 3',(R,E)=>{marschIn(E).takt='4/3'},'Katalog: Melodie marsch: takt muss wie 4/4 aussehen'],
 ['takt als Zahl',(R,E)=>{marschIn(E).takt=4},'Katalog: Melodie marsch: takt muss wie 4/4 aussehen'],
 ['takt mit Text davor',(R,E)=>{marschIn(E).takt='Takt 4/4'},'Katalog: Melodie marsch: takt muss wie 4/4 aussehen'],
 ['takt mit Text dahinter',(R,E)=>{marschIn(E).takt='4/4 Takt'},'Katalog: Melodie marsch: takt muss wie 4/4 aussehen'],
 ['noten fehlen',(R,E)=>{delete marschIn(E).noten},'Katalog: Melodie marsch: noten brauchen mindestens 4 Töne'],
 ['noten als Text',(R,E)=>{marschIn(E).noten='c5 e5 g5 e5'},'Katalog: Melodie marsch: noten brauchen mindestens 4 Töne'],
 ['drei Noten genügen nicht',(R,E)=>{marschIn(E).noten.pop()},'Katalog: Melodie marsch: noten brauchen mindestens 4 Töne'],
 ['Note null (Lücke)',(R,E)=>{marschIn(E).noten[1]=null},'Katalog: Melodie marsch: Note 2 muss [Ton, Dauer] sein'],
 ['Note als Text',(R,E)=>{marschIn(E).noten[1]='e5'},'Katalog: Melodie marsch: Note 2 muss [Ton, Dauer] sein'],
 ['Note mit nur einem Wert',(R,E)=>{marschIn(E).noten[1]=['e5']},'Katalog: Melodie marsch: Note 2 muss [Ton, Dauer] sein'],
 ['Note mit drei Werten',(R,E)=>{marschIn(E).noten[1]=['e5',2,1]},'Katalog: Melodie marsch: Note 2 muss [Ton, Dauer] sein'],
 ['Lücke in noten (kein Eintrag)',(R,E)=>{delete marschIn(E).noten[2]},'Katalog: Melodie marsch: Note 3 muss [Ton, Dauer] sein'],
 ['Ton als Zahl',(R,E)=>{marschIn(E).noten[1]=[5,2]},'Katalog: Melodie marsch: Note 2 hat einen ungültigen Ton 5'],
 ['Ton mit Großbuchstaben',(R,E)=>{marschIn(E).noten[1]=['E5',2]},'Katalog: Melodie marsch: Note 2 hat einen ungültigen Ton E5'],
 ['Ton mit Kreuz über e6',(R,E)=>{marschIn(E).noten[1]=['e#6',2]},'Katalog: Melodie marsch: Note 2 hat einen ungültigen Ton e#6'],
 ['Ton in der Oktave 3',(R,E)=>{marschIn(E).noten[1]=['c3',2]},'Katalog: Melodie marsch: Note 2 hat einen ungültigen Ton c3'],
 ['Ton in der Oktave 7',(R,E)=>{marschIn(E).noten[1]=['c7',2]},'Katalog: Melodie marsch: Note 2 hat einen ungültigen Ton c7'],
 ['Ton mit Text davor',(R,E)=>{marschIn(E).noten[1]=['xe5',2]},'Katalog: Melodie marsch: Note 2 hat einen ungültigen Ton xe5'],
 ['Ton mit Text dahinter',(R,E)=>{marschIn(E).noten[1]=['e5x',2]},'Katalog: Melodie marsch: Note 2 hat einen ungültigen Ton e5x'],
 ['Ton mit zwei Oktavziffern',(R,E)=>{marschIn(E).noten[1]=['e45',2]},'Katalog: Melodie marsch: Note 2 hat einen ungültigen Ton e45'],
 ['Ton als Liste',(R,E)=>{marschIn(E).noten[1]=[['e5'],2]},'Katalog: Melodie marsch: Note 2 hat einen ungültigen Ton e5'],
 ['Ton ohne Oktave',(R,E)=>{marschIn(E).noten[1]=['e',2]},'Katalog: Melodie marsch: Note 2 hat einen ungültigen Ton e'],
 ['Dauer als Text',(R,E)=>{marschIn(E).noten[1]=['e5','2']},'Katalog: Melodie marsch: Note 2 hat eine ungültige Dauer 2'],
 ['Dauer 0',(R,E)=>{marschIn(E).noten[1]=['e5',0]},'Katalog: Melodie marsch: Note 2 hat eine ungültige Dauer 0'],
 ['Dauer 7',(R,E)=>{marschIn(E).noten[1]=['e5',7]},'Katalog: Melodie marsch: Note 2 hat eine ungültige Dauer 7'],
 ['Dauer 16',(R,E)=>{marschIn(E).noten[1]=['e5',16]},'Katalog: Melodie marsch: Note 2 hat eine ungültige Dauer 16'],
 ['Dauer fehlt (undefined)',(R,E)=>{marschIn(E).noten[1]=['e5',undefined]},'Katalog: Melodie marsch: Note 2 hat eine ungültige Dauer undefined'],
 ['halber 4/4-Takt',(R,E)=>{marschIn(E).noten=[['c5',1],['d5',1],['e5',1],['f5',1]]},'Katalog: Melodie marsch: Noten füllen keine ganzen Takte (4 Achtel, Takt 4/4)'],
 ['anderthalb 4/4-Takte',(R,E)=>{marschIn(E).noten=[['c5',4],['d5',4],['e5',2],['f5',2]]},'Katalog: Melodie marsch: Noten füllen keine ganzen Takte (12 Achtel, Takt 4/4)'],
 ['Walzer füllt keinen ganzen 3/4-Takt',(R,E)=>{E.katalog.melodien.walzer.noten[0]=['g4',2]},'Katalog: Melodie walzer: Noten füllen keine ganzen Takte (7 Achtel, Takt 3/4)'],
 ['Marsch mit zu langer Dauer füllt keine ganzen Takte',(R,E)=>{marschIn(E).noten[0]=['c5',3]},'Katalog: Melodie marsch: Noten füllen keine ganzen Takte (9 Achtel, Takt 4/4)'],
 ['Pause mit Haltebogen',(R,E)=>{marschIn(E).noten[1]=['r',2,'b']},'Katalog: Melodie marsch: Note 2: eine Pause hat keinen Haltebogen'],
 ['Zeichen ungültig',(R,E)=>{marschIn(E).noten[1]=['e5',2,'x']},'Katalog: Melodie marsch: Note 2 muss [Ton, Dauer] sein'],
 ['Sechzehntel in der vereinfachten Fassung',(R,E)=>{marschIn(E).noten=[['c5',2],['e5',1],['g5',0.5],['g5',0.5],['e5',4]]},'Katalog: Melodie marsch: Note 3 hat eine ungültige Dauer 0.5'],
 ['Note läuft über den Taktstrich',(R,E)=>{marschIn(E).noten=[['c5',6],['e5',4],['g5',2],['a5',4]]},'Katalog: Melodie marsch: Note 2 läuft über den Taktstrich'],
 ['profi deckt andere Takte',(R,E)=>{marschIn(E).profi={noten:[['c5',4],['e5',4],['g5',4],['e5',4]]}},'Katalog: Melodie marsch: profi hat 16 Achtel, noten haben 8: sie decken nicht dieselben Takte'],
 ['profi mit ungültiger Dauer',(R,E)=>{marschIn(E).profi={noten:[['c5',2],['e5',2],['g5',3.5],['e5',0.5]]}},'Katalog: Melodie marsch: profi: Note 3 hat eine ungültige Dauer 3.5'],
 ['profi mit zu wenigen Noten',(R,E)=>{marschIn(E).profi={noten:[['c5',8]]}},'Katalog: Melodie marsch: profi.noten brauchen mindestens 4 Töne'],
 ['takte nennt zu viele Takte',(R,E)=>{marschIn(E).takte=[1,3]},'Katalog: Melodie marsch: takte nennt 3 Takte, die Noten füllen 1'],
 ['takte verkehrt herum',(R,E)=>{marschIn(E).takte=[3,1]},'Katalog: Melodie marsch: takte muss [von, bis] mit 1 ≤ von ≤ bis sein'],
 ['anfang größer als die Zahl der Takte',(R,E)=>{marschIn(E).anfang=2},'Katalog: Melodie marsch: anfang muss die Zahl der Takte für kleine Ansichten sein'],
 ['ausserUmfang falsch',(R,E)=>{marschIn(E).ausserUmfang=false},'Katalog: Melodie marsch: ausserUmfang muss true sein oder fehlen'],
 ['tonart keine ganze Zahl',(R,E)=>{marschIn(E).tonart=1.5},'Katalog: Melodie marsch: tonart muss eine ganze Zahl von -7 bis 7 sein'],
 ['aehnlich fehlt',(R,E)=>{delete marschIn(E).aehnlich},'Katalog: Melodie marsch: aehnlich muss eine Liste sein'],
 ['aehnlich als Text',(R,E)=>{marschIn(E).aehnlich='walzer'},'Katalog: Melodie marsch: aehnlich muss eine Liste sein'],
 ['aehnlich nennt eine Zahl',(R,E)=>{marschIn(E).aehnlich=[5]},'Katalog: Melodie marsch: aehnlich nennt unbekannte Melodie 5'],
 ['aehnlich nennt die Melodie selbst',(R,E)=>{marschIn(E).aehnlich=['marsch']},'Katalog: Melodie marsch: aehnlich nennt die Melodie selbst'],
 ['aehnlich nennt eine Eigenschaft von Object (toString)',(R,E)=>{marschIn(E).aehnlich=['toString']},'Katalog: Melodie marsch: aehnlich nennt unbekannte Melodie toString'],
 ['Hören-Ort nennt eine Eigenschaft von Object (constructor)',(R,E)=>{orgelIn(R).melodie='constructor'},'a.orgel: unbekannte Melodie constructor'],
 ['aehnlich mit Lücke',(R,E)=>{marschIn(E).aehnlich=[undefined]},'Katalog: Melodie marsch: aehnlich nennt unbekannte Melodie undefined'],
 ['Wissen null',(R,E)=>{E.katalog.wissen.jahr=null},'Katalog: Wissen jahr: text fehlt'],
 ['Wissen mit text als Zahl',(R,E)=>{E.katalog.wissen.jahr.text=1892},'Katalog: Wissen jahr: text fehlt'],
 ['Wissen mit zusatz als Text',(R,E)=>{E.katalog.wissen.zar.zusatz='ja'},'Katalog: Wissen zar: zusatz muss true oder false sein'],
 ['Frage null (Lücke)',(R,E)=>{E.katalog.fragen.unshift(null)},'Katalog: Frage Nr. 1: id fehlt'],
 ['Frage ohne id',(R,E)=>{delete E.katalog.fragen[0].id},'Katalog: Frage Nr. 1: id fehlt'],
 ['Frage mit doppelter id',(R,E)=>{E.katalog.fragen.push({...E.katalog.fragen[0]})},'Katalog: Frage f1: doppelte id'],
 ['Frage mit wenn als Text',(R,E)=>{E.katalog.fragen[0].wenn='gehoert:marsch'},'Katalog: Frage f1: wenn muss eine Liste von Flaggen sein'],
 ['Frage als Lücke (kein Eintrag)',(R,E)=>{E.katalog.fragen=[,]},'Katalog: Frage Nr. 1: id fehlt'],
 ['Frage mit Lücke in wenn',(R,E)=>{E.katalog.fragen[0].wenn=[,'gehoert:marsch']},'Katalog: Frage f1: wenn muss eine Liste von Flaggen sein'],
 ['Frage ohne id mit unbekannter Flagge',(R,E)=>{const q=E.katalog.fragen[0];delete q.id;q.wenn=['gibt_es_nicht']},'Katalog: Frage Nr. 1: unbekannte Flagge gibt_es_nicht'],
 ['Katalog ohne melodien',(R,E)=>{delete E.katalog.melodien},'Katalog: melodien, wissen und fragen fehlen'],
 ['Katalog ohne wissen',(R,E)=>{delete E.katalog.wissen},'Katalog: melodien, wissen und fragen fehlen'],
 ['Frage mit nicht als Text',(R,E)=>{E.katalog.fragen[0].nicht='offen'},'Katalog: Frage f1: nicht muss eine Liste von Flaggen sein'],
 ['Frage mit Zahl in wenn',(R,E)=>{E.katalog.fragen[0].wenn=['gehoert:marsch',5]},'Katalog: Frage f1: wenn muss eine Liste von Flaggen sein'],
 ['Frage mit unbekannter Flagge in nicht',(R,E)=>{E.katalog.fragen[0].nicht=['gibt_es_nicht']},'Katalog: Frage f1: unbekannte Flagge gibt_es_nicht'],
 ['gehoert gibt es nur für Melodien mit Hören-Ort',(R,E)=>{E.katalog.fragen[0].wenn=['gehoert:walzer']},'Katalog: Frage f1: unbekannte Flagge gehoert:walzer'],
 ['gehoert gibt es nicht durch ein bloßes Feld melodie an einem anderen Ort',(R,E)=>{R.a.orte=R.a.orte.filter(o=>o.id!=='orgel');R.a.orte.push({id:'bild',art:'ansehen',x:1,y:1,cap:'Bild',melodie:'marsch',lines:['E|Ein Bild.']})},'Katalog: Frage f1: unbekannte Flagge gehoert:marsch'],
 ['gehoert:undefined gibt es nicht, auch wenn ein Hören-Ort keine melodie hat',(R,E)=>{delete orgelIn(R).melodie;E.katalog.fragen[0].wenn=['gehoert:undefined']},'Katalog: Frage f1: unbekannte Flagge gehoert:undefined'],
 ['Frage braucht gehoert, aber der Hören-Ort fehlt',(R,E)=>{R.a.orte=R.a.orte.filter(o=>o.id!=='orgel')},'Katalog: Frage f1: unbekannte Flagge gehoert:marsch'],
];
for(const[wer,aendere,meldung]of RANDFAELLE)test('prüfen: Randfall, '+wer,()=>{
  const R=hoerWelt(),E={katalog:katOk()};aendere(R,E);
  hat(PRUEFUNG.pruefen(R,KOMBI,START,E),meldung)});

test('prüfen: ein Hören-Ort ohne übergebenen Katalog ist ein Fehler, ohne Hören-Ort braucht es keinen',()=>{
  hat(PRUEFUNG.pruefen(hoerWelt(),KOMBI,START),'a.orgel: art hoeren, aber kein Katalog übergeben');
  hat(PRUEFUNG.pruefen(hoerWelt(),KOMBI,START,{katalog:null}),'a.orgel: art hoeren, aber kein Katalog übergeben');
  assert.deepEqual(PRUEFUNG.pruefen(welt(),KOMBI,START),[]);
});

test('prüfen: zwei Hören-Orte mit gleicher id in verschiedenen Räumen prüft jeder für sich',()=>{
  const R=hoerWelt(),E={katalog:katOk()};
  R.b.orte.push({id:'orgel',art:'hoeren',x:20,y:20,cap:'Spieluhr',melodie:'walzer',lines:['E|Eine Spieluhr.']});
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,E),[]);
  R.b.orte.find(o=>o.id==='orgel').melodie='nirgends';
  const f=PRUEFUNG.pruefen(R,KOMBI,START,E);
  hat(f,'b.orgel: unbekannte Melodie nirgends');
  assert.ok(!f.some(m=>m.startsWith('a.orgel')),f.join('\n'));
});

test('prüfen: ein zweiter Hören-Ort derselben Melodie ist in Ordnung, gehoert:<melodie> ist dann bekannt',()=>{
  const R=hoerWelt(),E={katalog:katOk()};
  R.b.orte.push({id:'spieluhr',art:'hoeren',x:20,y:20,cap:'Spieluhr',melodie:'walzer',lines:['E|Eine Spieluhr.']});
  E.katalog.fragen.push({id:'f2',text:'Wie heißt die Spieluhr-Melodie?',wenn:['gehoert:walzer'],nicht:[]});
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,E),[]);
});

test('prüfen: gültige Töne von c4 bis c6 samt Vorzeichen und gültige Takte',()=>{
  const E={katalog:katOk()};
  E.katalog.melodien.marsch.noten=[['c4',2],['f#5',2],['bb4',2],['c6',2]];
  assert.deepEqual(PRUEFUNG.pruefen(hoerWelt(),KOMBI,START,E),[]);
  E.katalog.melodien.marsch.noten=[['c4',4],['d4',4],['e4',2],['f4',2],['g4',4]]; // zwei 4/4-Takte
  assert.deepEqual(PRUEFUNG.pruefen(hoerWelt(),KOMBI,START,E),[]);
  Object.assign(E.katalog.melodien.marsch,{takt:'6/8',noten:[['c5',3],['d5',3],['e5',6],['c5',6]]}); // zwei 6/8-Takte (je 6 Achtel)
  assert.deepEqual(PRUEFUNG.pruefen(hoerWelt(),KOMBI,START,E),[]);
  Object.assign(E.katalog.melodien.marsch,{takt:'2/4',noten:[['c5',2],['d5',2],['e5',2],['f5',2]]}); // zwei 2/4-Takte
  assert.deepEqual(PRUEFUNG.pruefen(hoerWelt(),KOMBI,START,E),[]);
});

test('prüfen: eine Frage ohne Bedingung ist erlaubt, ebenso ein Katalog ohne Wissen und Fragen',()=>{
  const E={katalog:katOk()};
  delete E.katalog.fragen[0].wenn;delete E.katalog.fragen[0].nicht;
  assert.deepEqual(PRUEFUNG.pruefen(hoerWelt(),KOMBI,START,E),[]);
  E.katalog.wissen={};E.katalog.fragen=[];
  assert.deepEqual(PRUEFUNG.pruefen(hoerWelt(),KOMBI,START,E),[]);
});

test('prüfen: ein falscher Ton oder eine falsche Dauer erzeugt keine Folgefehler zu den Takten',()=>{
  const E={katalog:katOk()};
  E.katalog.melodien.marsch.noten[1]=['e5',5];
  const f=PRUEFUNG.pruefen(hoerWelt(),KOMBI,START,E);
  assert.deepEqual(f,['Katalog: Melodie marsch: Note 2 hat eine ungültige Dauer 5']);
});

test('prüfen: Fehler im Katalog erscheinen alle, nicht nur der erste',()=>{
  const E={katalog:katOk()};
  marschIn(E).name='';marschIn(E).noten[0]=null;E.katalog.wissen.jahr.text='';E.katalog.fragen[0].text='';
  const f=PRUEFUNG.pruefen(hoerWelt(),KOMBI,START,E);
  for(const m of['Melodie marsch: name fehlt','Melodie marsch: Note 1 muss [Ton, Dauer] sein','Wissen jahr: text fehlt','Frage f1: text fehlt'])
    assert.ok(f.some(x=>x.includes(m)),'fehlt: '+m+'\n'+f.join('\n'));
});

test('prüfen: eine Lücke in orte macht beim Hören-Ort keinen Absturz',()=>{
  const R=hoerWelt();R.a.orte.push(null);
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:katOk()}),['a.#4: Ort ist kein Objekt']);
});

test('texte: die Zeilen eines Hören-Orts sind gesprochene Sätze, die eine Aufnahme brauchen',()=>{
  assert.ok(PRUEFUNG.texte(hoerWelt().a).includes('Eine Drehorgel spielt.'));
});

/* K9 Suchlauf: gehoert:<melodie> ist wirksam, wenn eine Bedingung es liest, und sonst frei */
test('Suchlauf: ein Tor, das gehoert:<melodie> braucht, öffnet sich erst nach dem Hören',()=>{
  const S={raum:'a',eingang:'start'},E={katalog:katOk()};E.katalog.fragen[0].nicht=[]; // die Flagge offen gibt es in dieser kleinen Welt nicht
  const hoeren={id:'orgel',art:'hoeren',x:20,y:50,cap:'Drehorgel',melodie:'marsch',lines:['E|Eine Drehorgel spielt.']};
  const R=raumAB([hoeren,tor(['gehoert:marsch'])]);
  assert.deepEqual(PRUEFUNG.pruefen(R,[],S,E),[]);
  const r=PRUEFUNG.loesbar(R,[],S,z=>z.raum==='b');
  assert.equal(r.loesbar,true);assert.deepEqual(r.nie,[]);assert.deepEqual(r.sackgassen,[]);
  assert.equal(r.zustaende,3); // vorm Hören, nach dem Hören (gehoert zählt, weil das Tor es braucht), in b
});

test('Suchlauf: ein Tor, das gehoert:<melodie> braucht, ohne Hören-Ort ist ein Datenfehler',()=>{
  const S={raum:'a',eingang:'start'};
  hat(PRUEFUNG.pruefen(raumAB([tor(['gehoert:marsch'])]),[],S,{katalog:katOk()}),'a.tor: unbekannte Flagge gehoert:marsch');
});

test('Suchlauf: gehoert:<melodie> ohne Bedingung vermehrt die Zustände nicht, auch nicht mit einer Katalogfrage dazu (frei, K9)',()=>{
  const S={raum:'a',eingang:'start'},E={katalog:katOk()};E.katalog.fragen[0].nicht=[]; // die Flagge offen gibt es in dieser kleinen Welt nicht
  const hoeren={id:'orgel',art:'hoeren',x:20,y:50,cap:'Drehorgel',melodie:'marsch',lines:['E|Eine Drehorgel spielt.']};
  const mit=raumAB([hoeren,tor([])]),ohne=raumAB([tor([])]);
  assert.deepEqual(PRUEFUNG.pruefen(mit,[],S,E),[]);
  const a=PRUEFUNG.loesbar(mit,[],S,z=>z.raum==='b'),b=PRUEFUNG.loesbar(ohne,[],S,z=>z.raum==='b');
  assert.equal(a.zustaende,b.zustaende);assert.deepEqual(a.nie,[]);
  assert.deepEqual(a.sackgassen,[]);
});

/* Genau diese Meldungen und keine Folgefehler */
const GENAU=[
 ['Hören-Ort ohne melodie',(R,E)=>{delete orgelIn(R).melodie;E.katalog.fragen=[]},['a.orgel: melodie fehlt']],
 ['Hören-Ort mit melodie als Zahl',(R,E)=>{orgelIn(R).melodie=7;E.katalog.fragen=[]},['a.orgel: melodie fehlt']],
 ['Katalog ohne Abschnitte',(R,E)=>{E.katalog={}},['Katalog: melodien, wissen und fragen fehlen']],
 ['Katalog ohne melodien',(R,E)=>{delete E.katalog.melodien},['Katalog: melodien, wissen und fragen fehlen']],
 ['Note als null',(R,E)=>{marschIn(E).noten[1]=null},['Katalog: Melodie marsch: Note 2 muss [Ton, Dauer] sein']],
 ['Ton ungültig',(R,E)=>{marschIn(E).noten[1]=['h5',2]},['Katalog: Melodie marsch: Note 2 hat einen ungültigen Ton h5']],
 ['Frage mit Zahl in wenn',(R,E)=>{E.katalog.fragen[0].wenn=['gehoert:marsch',5]},['Katalog: Frage f1: wenn muss eine Liste von Flaggen sein']],
 ['Frage mit Lücke in nicht',(R,E)=>{E.katalog.fragen[0].nicht=[,'offen']},['Katalog: Frage f1: nicht muss eine Liste von Flaggen sein']],
];
for(const[wer,aendere,erwartet]of GENAU)test('prüfen: genau eine Meldung, '+wer,()=>{
  const R=hoerWelt(),E={katalog:katOk()};aendere(R,E);
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,E),erwartet)});

test('prüfen: das Original darf Sechzehntel, Triolen, Pausen, Haltebögen und punktierte Werte haben, wenn es dieselben Takte füllt wie die vereinfachte Fassung',()=>{
  const E={katalog:katOk()},m=marschIn(E);
  m.noten=[['c5',2],['r',2],['e5',3],['g5',1]];
  m.profi={noten:[['c5',1],['d5',0.5],['e5',0.5],['r',2],['e5',1.5,'b'],['e5',1.5,'s'],['g5',1/3],['g5',1/3],['g5',1/3]]};
  m.takte=[1,1];m.anfang=1;m.tonart=1;
  assert.deepEqual(PRUEFUNG.pruefen(hoerWelt(),KOMBI,START,E),[]);
});
test('prüfen: alle erlaubten Dauern und Takte, auch zweistellige Zähler',()=>{
  const E={katalog:katOk()};
  for(const d of[1,2,3,4,6,8]){ // jede Dauer gilt (ob die vier Noten ganze Takte füllen, prüfen die Fälle darunter)
    marschIn(E).noten=Array.from({length:4},()=>['c5',d]);
    assert.deepEqual(PRUEFUNG.pruefen(hoerWelt(),KOMBI,START,E).filter(m=>m.includes('ungültige Dauer')),[],'Dauer '+d)}
  Object.assign(E.katalog.melodien.marsch,{takt:'4/4',noten:[['c5',8],['d5',8],['e5',8],['f5',8]]});
  assert.deepEqual(PRUEFUNG.pruefen(hoerWelt(),KOMBI,START,E),[]);
  Object.assign(E.katalog.melodien.marsch,{takt:'12/8',noten:[['c5',6],['d5',6],['e5',6],['f5',6]]});
  assert.deepEqual(PRUEFUNG.pruefen(hoerWelt(),KOMBI,START,E),[]);
  Object.assign(E.katalog.melodien.marsch,{takt:'3/2',noten:[['c5',4],['d5',4],['e5',4],['f5',4],['g5',4],['a5',4]]});
  assert.deepEqual(PRUEFUNG.pruefen(hoerWelt(),KOMBI,START,E),[]);
});

/* K11 Rätselart passt */
const passtWelt=()=>{
  const R=welt(),kat=katOk();
  kat.melodien.zuckerfee={name:'Tanz der Zuckerfee',fundort:'aus der Musikdose',ausschnitt:'nk/zuckerfee',summen:'mel/zuckerfee-summen',takt:'4/4',noten:[['g5',2],['f5',2],['e5',2],['c5',2]],aehnlich:['walzer']};
  kat.melodien.walzer.aehnlich=['zuckerfee'];
  const o=R.b.orte.find(x=>x.id==='raetsel');
  o.raetsel={passt:'walzer',optionen:['marsch','walzer','zuckerfee'],why:'P|Hör genau hin.'};
  o.braucht=['gehoert:marsch','gehoert:walzer','gehoert:zuckerfee'];o.sperrgrund='P|Erst hören.';
  for(const m of['marsch','walzer','zuckerfee'])R.a.orte.push({id:'h_'+m,art:'hoeren',x:1,y:1,cap:m,melodie:m,lines:['E|Musik.']});
  R.b.orte.push({id:'g2',art:'gespraech',x:2,y:2,cap:'G',start:[{knoten:'k'}],knoten:{k:{lines:['T|Hallo.'],optionen:[
    {text:'Marsch?',setzt:['kennt:marsch'],ende:true},{text:'Walzer?',setzt:['kennt:walzer'],ende:true},{text:'Zuckerfee?',setzt:['kennt:zuckerfee'],ende:true}]}}});
  return{R,kat}};
const raetselIn=R=>R.b.orte.find(x=>x.id==='raetsel');
const PASSTFAELLE=[
 ['passt ohne optionen',(R,E)=>{delete raetselIn(R).raetsel.optionen},'b.raetsel: passt braucht mindestens drei verschiedene optionen, die richtige dabei'],
 ['passt mit zwei Optionen',(R,E)=>{raetselIn(R).raetsel.optionen=['marsch','walzer']},'b.raetsel: passt braucht mindestens drei verschiedene optionen, die richtige dabei'],
 ['passt ohne die richtige Option',(R,E)=>{raetselIn(R).raetsel.optionen=['marsch','zuckerfee','x']},'b.raetsel: passt braucht mindestens drei verschiedene optionen, die richtige dabei'],
 ['passt mit unbekannter Melodie',(R,E)=>{raetselIn(R).raetsel.optionen=['marsch','walzer','x']},'b.raetsel: Rätsel passt: unbekannte Melodie x'],
 ['passt ohne ähnliches Stück',(R,E)=>{E.katalog.melodien.walzer.aehnlich=[]},'b.raetsel: Rätsel passt: kein ähnliches Stück unter den Optionen'],
 ['passt ohne gehoert in braucht',(R,E)=>{raetselIn(R).braucht=['gehoert:marsch','gehoert:walzer']},'b.raetsel: Rätsel passt: braucht gehoert:zuckerfee'],
 ['passt ohne Gespräch, das benennt',(R,E)=>{R.b.orte=R.b.orte.filter(x=>x.id!=='g2')},'b.raetsel: Rätsel passt: kein Gespräch benennt marsch'],
];
test('prüfen: ein gültiges Rätsel passt ergibt keine Fehler',()=>{
  const{R,kat}=passtWelt();assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:kat}),[]);
});
for(const[wer,aendere,meldung]of PASSTFAELLE)test('prüfen: '+wer,()=>{
  const{R,kat}=passtWelt(),E={katalog:kat};aendere(R,E);
  hat(PRUEFUNG.pruefen(R,KOMBI,START,E),meldung)});

/* Randfälle: Form des Rätsels, Verweise, Katalog, mehrere Rätsel */
const PASSTRAND=[
 ['passt als Zahl',(R,E)=>{raetselIn(R).raetsel.passt=5},'b.raetsel: passt braucht die id der richtigen Melodie'],
 ['passt leer',(R,E)=>{raetselIn(R).raetsel.passt=' '},'b.raetsel: passt braucht die id der richtigen Melodie'],
 ['passt neben einer zweiten Art',(R,E)=>{raetselIn(R).raetsel.code='Wie viele?'},'b.raetsel: Rätsel braucht genau eine Art von'],
 ['optionen als Text',(R,E)=>{raetselIn(R).raetsel.optionen='marsch walzer zuckerfee'},'b.raetsel: passt braucht mindestens drei verschiedene optionen, die richtige dabei'],
 ['optionen mit doppeltem Eintrag',(R,E)=>{raetselIn(R).raetsel.optionen=['marsch','walzer','walzer']},'b.raetsel: passt braucht mindestens drei verschiedene optionen, die richtige dabei'],
 ['optionen mit null',(R,E)=>{raetselIn(R).raetsel.optionen=['marsch','walzer',null]},'b.raetsel: passt braucht mindestens drei verschiedene optionen, die richtige dabei'],
 ['optionen mit Zahl',(R,E)=>{raetselIn(R).raetsel.optionen=['marsch','walzer',3]},'b.raetsel: passt braucht mindestens drei verschiedene optionen, die richtige dabei'],
 ['optionen mit Lücke',(R,E)=>{raetselIn(R).raetsel.optionen=['marsch','walzer',,'zuckerfee']},'b.raetsel: passt braucht mindestens drei verschiedene optionen, die richtige dabei'],
 ['fünf optionen',(R,E)=>{E.katalog.melodien.trepak={...E.katalog.melodien.marsch};E.katalog.melodien.polka={...E.katalog.melodien.marsch};raetselIn(R).raetsel.optionen=['marsch','walzer','zuckerfee','trepak','polka']},'b.raetsel: passt erlaubt höchstens vier optionen'],
 ['why ohne Sprecher',(R,E)=>{raetselIn(R).raetsel.why='Hör genau hin.'},'b.raetsel: Zeile ohne gültigen Sprecher: Hör genau hin.'],
 ['Rätsel passt ohne Katalog',(R,E)=>{E.katalog=undefined},'b.raetsel: Rätsel passt: kein Katalog übergeben'],
 ['Rätsel passt mit Katalog null',(R,E)=>{E.katalog=null},'b.raetsel: Rätsel passt: kein Katalog übergeben'],
 ['die richtige Melodie ist im Katalog null',(R,E)=>{E.katalog.melodien.walzer=null},'Katalog: Melodie walzer: kein Objekt'],
 ['eine falsche Option ist im Katalog null',(R,E)=>{E.katalog.melodien.marsch=null},'Katalog: Melodie marsch: kein Objekt'],
 ['braucht fehlt ganz',(R,E)=>{delete raetselIn(R).braucht;delete raetselIn(R).sperrgrund},'b.raetsel: Rätsel passt: braucht gehoert:walzer'],
 ['braucht nennt nur die richtige Melodie',(R,E)=>{raetselIn(R).braucht=['gehoert:walzer']},'b.raetsel: Rätsel passt: braucht gehoert:marsch'],
 ['braucht nennt gehoert einer anderen Melodie statt der Option',(R,E)=>{raetselIn(R).braucht=['gehoert:marsch','gehoert:walzer','kennt:zuckerfee']},'b.raetsel: Rätsel passt: braucht gehoert:zuckerfee'],
 ['Hören-Ort einer Option fehlt',(R,E)=>{R.a.orte=R.a.orte.filter(x=>x.id!=='h_zuckerfee')},'b.raetsel: unbekannte Flagge gehoert:zuckerfee'],
 ['kennt nur durch einen Ort, nicht durch ein Gespräch',(R,E)=>{
   R.b.orte=R.b.orte.filter(x=>x.id!=='g2');R.b.orte.push({id:'flagge',art:'ansehen',x:3,y:3,cap:'F',lines:['E|Hm.'],flagge:'kennt:marsch'})},'b.raetsel: Rätsel passt: kein Gespräch benennt marsch'],
 ['kennt nur für eine Option',(R,E)=>{R.b.orte.find(x=>x.id==='g2').knoten.k.optionen.splice(2,1)},'b.raetsel: Rätsel passt: kein Gespräch benennt zuckerfee'],
 ['ähnlich nur in der anderen Richtung',(R,E)=>{E.katalog.melodien.walzer.aehnlich=[];E.katalog.melodien.zuckerfee.aehnlich=['walzer']},'b.raetsel: Rätsel passt: kein ähnliches Stück unter den Optionen'],
 ['ähnlich nur zu einem Stück außerhalb der Optionen',(R,E)=>{E.katalog.melodien.trepak={...E.katalog.melodien.marsch,aehnlich:[]};E.katalog.melodien.walzer.aehnlich=['trepak']},'b.raetsel: Rätsel passt: kein ähnliches Stück unter den Optionen'],
];
for(const[wer,aendere,meldung]of PASSTRAND)test('prüfen: Randfall passt, '+wer,()=>{
  const{R,kat}=passtWelt(),E={katalog:kat};aendere(R,E);
  hat(PRUEFUNG.pruefen(R,KOMBI,START,E),meldung)});

test('prüfen: ein Rätsel ohne passt wird nicht als Rätsel passt geprüft, auch wenn es ein Feld optionen hat',()=>{
  const{R,kat}=passtWelt();
  raetselIn(R).raetsel={choice:'Welche Farbe?',a:['rot','blau'],optionen:['x','y'],why:'P|Denk nach.'};
  raetselIn(R).braucht=[];delete raetselIn(R).sperrgrund;
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:kat}),[]);
});

test('prüfen: eine Melodie, die sich selbst ähnlich ist, zählt für das Rätsel nicht als ähnliches Stück',()=>{
  const{R,kat}=passtWelt();kat.melodien.walzer.aehnlich=['walzer'];
  const f=PRUEFUNG.pruefen(R,KOMBI,START,{katalog:kat});
  hat(f,'Katalog: Melodie walzer: aehnlich nennt die Melodie selbst');
  hat(f,'b.raetsel: Rätsel passt: kein ähnliches Stück unter den Optionen');
});

test('prüfen: Rätsel passt mit Katalog ohne Abschnitte meldet nur den Katalog',()=>{
  const{R}=passtWelt();
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:{}}),['Katalog: melodien, wissen und fragen fehlen']);
});

test('prüfen: passt mit vier Optionen ist erlaubt, die falsche Option darf auch einer anderen ähneln',()=>{
  const{R,kat}=passtWelt();
  kat.melodien.trepak={...kat.melodien.marsch,name:'Trepak',aehnlich:['marsch']};
  R.a.orte.push({id:'h_trepak',art:'hoeren',x:1,y:1,cap:'t',melodie:'trepak',lines:['E|Musik.']});
  R.b.orte.find(x=>x.id==='g2').knoten.k.optionen.push({text:'Trepak?',setzt:['kennt:trepak'],ende:true});
  const o=raetselIn(R);o.raetsel.optionen=['marsch','walzer','zuckerfee','trepak'];o.braucht.push('gehoert:trepak');
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:kat}),[]);
});

test('prüfen: zwei Rätsel passt mit gleicher id in verschiedenen Räumen prüft jedes für sich',()=>{
  const{R,kat}=passtWelt(),E={katalog:kat};
  R.a.orte.unshift({id:'raetsel',art:'raetsel',x:30,y:30,cap:'Rätsel A',braucht:['gehoert:marsch','gehoert:walzer','gehoert:zuckerfee'],sperrgrund:'P|Erst hören.',
    raetsel:{passt:'marsch',optionen:['marsch','walzer','zuckerfee']}});
  const f=PRUEFUNG.pruefen(R,KOMBI,START,E);
  hat(f,'a.raetsel: Rätsel passt: kein ähnliches Stück unter den Optionen'); // marsch hat in katOk keine ähnlichen Stücke
  assert.ok(!f.some(m=>m.startsWith('b.raetsel')),f.join('\n'));
  kat.melodien.marsch.aehnlich=['walzer']; // jetzt ist es in Ordnung
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,E),[]);
});

test('prüfen: eine Lücke in orte macht beim Rätsel passt keinen Absturz',()=>{
  const{R,kat}=passtWelt();R.b.orte.push(null);
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:kat}),['b.#6: Ort ist kein Objekt']);
});

test('texte: die Hilfe why des Rätsels passt ist ein gesprochener Satz mit Aufnahme',()=>{
  const{R}=passtWelt();
  assert.ok(PRUEFUNG.texte(R.b).includes('Hör genau hin.'));
});

/* K11 Suchlauf: das Rätsel passt braucht gehoert:<id> jeder Option, die Hören-Orte müssen vorher erreichbar sein */
test('Suchlauf: ein Rätsel passt ist lösbar, wenn alle Melodien erreichbar zu hören sind',()=>{
  const{R,kat}=passtWelt();
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:kat}),[]);
  const r=PRUEFUNG.loesbar(R,KOMBI,START,ziel);
  assert.equal(r.loesbar,true);assert.deepEqual(r.sackgassen,[]);assert.deepEqual(r.nie,[]);
});

test('Suchlauf: liegt ein Hören-Ort hinter dem Rätsel passt selbst, ist es unlösbar und der Suchlauf meldet es',()=>{
  const{R,kat}=passtWelt();
  const h=R.a.orte.find(x=>x.id==='h_zuckerfee');R.a.orte=R.a.orte.filter(x=>x!==h);
  R.b.orte.push({...h,braucht:['offen'],sperrgrund:'P|Noch nicht.'}); // offen setzt erst das Rätsel
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:kat}),[]);
  const r=PRUEFUNG.loesbar(R,KOMBI,START,ziel);
  assert.equal(r.loesbar,false);
  assert.ok(r.nie.includes('b.raetsel')&&r.nie.includes('b.h_zuckerfee'),r.nie.join(','));
});

test('prüfen: der Sprecher B (Buchhändler) ist gültig',()=>{
  const R=welt();R.a.orte[0].lines=['B|Willkommen im Buchladen!'];
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[]);
});

/* K14 Versteckte Nussknacker: Orte der Art versteck, Katalog der Instrumente */
const nussKat=()=>({...katOk(),
  wissen:{...katOk().wissen,kutsche:{text:'Kutschen fuhren im Winter auf Kufen.',zusatz:true},tippbuero:{text:'Schau an die Wand.',tipp:true}},
  instrumente:{triangel:{name:'Triangel',familie:'Schlagwerk',art:'schlag',bild:'img/instrumente/triangel.webp',text:'Ein Dreieck aus Stahl.'}}});
const nussWelt=()=>{const R=hoerWelt();R.a.orte.push({id:'nuss',art:'versteck',x:60,y:20,cap:'Versteckter Nussknacker',lines:['E|Ein winziger Nussknacker!'],lohn:{art:'instrument',id:'triangel'}});return R};
const nussIn=R=>R.a.orte.find(o=>o.id==='nuss');
const NUSSFAELLE=[
 ['lohn fehlt',(R,E)=>{delete nussIn(R).lohn},'a.nuss: lohn braucht art und id'],
 ['lohn kein Objekt',(R,E)=>{nussIn(R).lohn='triangel'},'a.nuss: lohn braucht art und id'],
 ['lohn ohne id',(R,E)=>{delete nussIn(R).lohn.id},'a.nuss: lohn braucht art und id'],
 ['lohn mit unbekannter art',(R,E)=>{nussIn(R).lohn.art='gold'},'a.nuss: lohn art muss instrument, wissen oder tipp sein'],
 ['Instrument nicht im Katalog',(R,E)=>{nussIn(R).lohn.id='tuba'},'a.nuss: unbekanntes Instrument tuba'],
 ['Instrument aus Object (toString)',(R,E)=>{nussIn(R).lohn.id='toString'},'a.nuss: unbekanntes Instrument toString'],
 ['Katalog ohne instrumente',(R,E)=>{delete E.katalog.instrumente},'a.nuss: unbekanntes Instrument triangel'],
 ['Wissen nicht im Katalog',(R,E)=>{nussIn(R).lohn={art:'wissen',id:'nirgends'}},'a.nuss: unbekanntes Wissen nirgends'],
 ['Wissen ohne zusatz',(R,E)=>{nussIn(R).lohn={art:'wissen',id:'jahr'}},'a.nuss: Wissen jahr braucht zusatz:true'],
 ['Wissen ist ein Tipp',(R,E)=>{nussIn(R).lohn={art:'wissen',id:'tippbuero'}},'a.nuss: Wissen tippbuero braucht zusatz:true'],
 ['Tipp ohne tipp:true',(R,E)=>{nussIn(R).lohn={art:'tipp',id:'kutsche'}},'a.nuss: Tipp kutsche braucht tipp:true'],
 ['Tipp nicht im Katalog',(R,E)=>{nussIn(R).lohn={art:'tipp',id:'nirgends'}},'a.nuss: unbekanntes Wissen nirgends'],
 ['lines fehlen',(R,E)=>{delete nussIn(R).lines},'a.nuss: lines fehlt (Pflicht bei versteck)'],
 ['lines leer',(R,E)=>{nussIn(R).lines=[]},'a.nuss: lines fehlt (Pflicht bei versteck)'],
 ['lines ohne Sprecher',(R,E)=>{nussIn(R).lines=['Ein Nussknacker']},'a.nuss: Zeile ohne gültigen Sprecher: Ein Nussknacker'],
 ['sonst an einem Versteck (B15: gefunden ist er fort)',(R,E)=>{nussIn(R).sonst=[['E|a'],['E|b']]},'a.nuss: ein Versteck hat kein sonst mehr'],
 ['zwei Verstecke in einem Raum',(R,E)=>{R.a.orte.push({...nussIn(R),id:'nuss2',x:90,y:20})},'a: höchstens ein Versteck je Raum'],
 ['Katalog fehlt',(R,E)=>{delete E.katalog},'a.nuss: art versteck, aber kein Katalog übergeben'],
 ['Koordinate außerhalb',(R,E)=>{nussIn(R).x=200},'a.nuss: x muss eine Zahl von 0 bis 160 sein'],
 ['Katalog: instrumente kein Objekt',(R,E)=>{E.katalog.instrumente=['triangel']},'Katalog: instrumente muss ein Objekt sein'],
 ['Katalog: Instrument ohne name',(R,E)=>{delete E.katalog.instrumente.triangel.name},'Katalog: Instrument triangel: name fehlt'],
 ['Katalog: Instrument ohne familie',(R,E)=>{E.katalog.instrumente.triangel.familie=''},'Katalog: Instrument triangel: familie fehlt'],
 ['Katalog: Instrument ohne text',(R,E)=>{delete E.katalog.instrumente.triangel.text},'Katalog: Instrument triangel: text fehlt'],
 ['Katalog: Instrument mit Bild außerhalb von img/instrumente',(R,E)=>{E.katalog.instrumente.triangel.bild='img/fig/pip.webp'},'Katalog: Instrument triangel: bild muss unter img/instrumente/ liegen'],
 ['Katalog: Instrument ohne Bild',(R,E)=>{delete E.katalog.instrumente.triangel.bild},'Katalog: Instrument triangel: bild muss unter img/instrumente/ liegen'],
 ['Katalog: Instrument null',(R,E)=>{E.katalog.instrumente.triangel=null},'Katalog: Instrument triangel: kein Objekt'],
 ['Katalog: Wissen mit tipp als Text',(R,E)=>{E.katalog.wissen.tippbuero.tipp='ja'},'Katalog: Wissen tippbuero: tipp muss true oder false sein'],
];
test('prüfen: ein gültiges Versteck mit Katalog ergibt keine Fehler',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(nussWelt(),KOMBI,START,{katalog:nussKat()}),[]);
  for(const lohn of[{art:'wissen',id:'kutsche'},{art:'tipp',id:'tippbuero'}]){
    const R=nussWelt();nussIn(R).lohn=lohn;
    assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:nussKat()}),[]);
  }
});
for(const[wer,aendere,meldung]of NUSSFAELLE)test('prüfen: Versteck, '+wer,()=>{
  const R=nussWelt(),E={katalog:nussKat()};aendere(R,E);
  hat(PRUEFUNG.pruefen(R,KOMBI,START,E),meldung)});

test('prüfen: nuss:<raum>, instrument:<id> und gelernt:<wissen> des Verstecks sind bekannte Flaggen (für Katalogfragen)',()=>{
  const R=nussWelt(),kat=nussKat();
  kat.fragen.push({id:'f_nuss',text:'Wo ist der Nussknacker?',wenn:['nuss:a','instrument:triangel'],nicht:['gelernt:kutsche']});
  nussIn(R).lohn={art:'wissen',id:'kutsche'};
  hat(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:kat}),'Frage f_nuss: unbekannte Flagge instrument:triangel');
  nussIn(R).lohn={art:'instrument',id:'triangel'};
  hat(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:kat}),'Frage f_nuss: unbekannte Flagge gelernt:kutsche');
  kat.fragen.pop();kat.fragen.push({id:'f_nuss',text:'Wo ist der Nussknacker?',wenn:['nuss:a','instrument:triangel']});
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:kat}),[]);
  kat.fragen[kat.fragen.length-1].wenn=['nuss:b'];
  hat(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:kat}),'Frage f_nuss: unbekannte Flagge nuss:b');
});

test('texte: die Zeilen des Verstecks sind gesprochene Sätze (Aufnahme nötig)',()=>{
  const t=PRUEFUNG.texte(nussWelt().a);
  for(const s of['Ein winziger Nussknacker!'])assert.ok(t.includes(s),'fehlt: '+s);
});

test('loesbar: ein Versteck ist erreichbar, ändert nichts am Zustandsraum und blockiert das Ziel nicht',()=>{
  const ohne=PRUEFUNG.loesbar(hoerWelt(),KOMBI,START,ziel);
  const R=nussWelt();
  const mit=PRUEFUNG.loesbar(R,KOMBI,START,ziel);
  assert.equal(mit.loesbar,true);assert.deepEqual(mit.nie,[]);assert.deepEqual(mit.sackgassen,[]);
  assert.equal(mit.zustaende,ohne.zustaende);
  nussIn(R).lohn={art:'wissen',id:'kutsche'};
  assert.equal(PRUEFUNG.loesbar(R,KOMBI,START,ziel).zustaende,ohne.zustaende);
});

/* K14b: der Hauptweg darf nicht von den Verstecken abhängen */
const HAUPTWEG='Hauptweg darf nicht vom Versteck abhängen';
const gespraechNuss=R=>{R.a.orte.push({id:'g',art:'gespraech',x:20,y:20,cap:'Gast',start:[{wenn:[],knoten:'k'}],knoten:{k:{lines:['T|Hallo.'],optionen:[{text:'Ja',ende:true}]}}});return R.a.orte.find(o=>o.id==='g')};
const ABHAENGIG=[
 ['Ort braucht nuss:a',(R,E)=>{R.a.orte.find(o=>o.id==='tuer').braucht=['nuss:a']},'a.tuer: '+HAUPTWEG+': nuss:a'],
 ['Ort braucht instrument:triangel',(R,E)=>{R.a.orte.find(o=>o.id==='tuer').braucht=['instrument:triangel']},'a.tuer: '+HAUPTWEG+': instrument:triangel'],
 ['Ort braucht das Wissen eines Verstecks (nur als Lohn)',(R,E)=>{nussIn(R).lohn={art:'wissen',id:'kutsche'};R.a.orte.find(o=>o.id==='tuer').braucht=['gelernt:kutsche']},'a.tuer: '+HAUPTWEG+': gelernt:kutsche'],
 ['Ort braucht den Tipp eines Verstecks',(R,E)=>{nussIn(R).lohn={art:'tipp',id:'tippbuero'};R.a.orte.find(o=>o.id==='tuer').braucht=['gelernt:tippbuero']},'a.tuer: '+HAUPTWEG+': gelernt:tippbuero'],
 ['Reaktion wenn nuss:a',(R,E)=>{R.a.orte.push({id:'fenster',art:'ansehen',x:30,y:30,cap:'Fenster',reaktionen:[{id:'r',lines:['E|Fenster.'],wenn:['nuss:a']}]})},'a.fenster: '+HAUPTWEG+': nuss:a'],
 ['Reaktion nicht instrument:triangel',(R,E)=>{R.a.orte.push({id:'fenster',art:'ansehen',x:30,y:30,cap:'Fenster',reaktionen:[{id:'r',lines:['E|Fenster.'],nicht:['instrument:triangel']}]})},'a.fenster: '+HAUPTWEG+': instrument:triangel'],
 ['Gesprächsstart wenn nuss:a',(R,E)=>{const g=gespraechNuss(R);g.start.unshift({wenn:['nuss:a'],knoten:'k'})},'a.g: '+HAUPTWEG+': nuss:a'],
 ['Gesprächsantwort braucht nuss:a',(R,E)=>{gespraechNuss(R).knoten.k.optionen.push({text:'Nein',braucht:['nuss:a'],ende:true})},'a.g: '+HAUPTWEG+': nuss:a'],
 ['Gesprächsantwort nicht instrument:triangel',(R,E)=>{gespraechNuss(R).knoten.k.optionen.push({text:'Nein',nicht:['instrument:triangel'],ende:true})},'a.g: '+HAUPTWEG+': instrument:triangel'],
 ['Versteck braucht etwas',(R,E)=>{nussIn(R).braucht=['offen'];nussIn(R).sperrgrund='P|Noch nicht.'},'a.nuss: ein Versteck darf kein braucht tragen'],
 ['Versteck gibt etwas',(R,E)=>{nussIn(R).gibt='schluessel'},'a.nuss: ein Versteck darf kein gibt tragen'],
 ['Versteck setzt eine Flagge',(R,E)=>{nussIn(R).flagge='offen'},'a.nuss: ein Versteck darf kein flagge tragen'],
 ['Versteck legt ein Blatt ab',(R,E)=>{nussIn(R).blatt='b1'},'a.nuss: ein Versteck darf kein blatt tragen'],
 ['Versteck verlangt einen Gegenstand',(R,E)=>{nussIn(R).mit='schluessel';nussIn(R).sperrgrund='P|Noch nicht.'},'a.nuss: ein Versteck darf kein mit tragen'],
 ['Versteck klärt Wissen',(R,E)=>{nussIn(R).klaert=['jahr']},'a.nuss: ein Versteck darf kein klaert tragen'],
 ['Versteck mit nach',(R,E)=>{nussIn(R).nach=['E|Klick.']},'a.nuss: ein Versteck darf kein nach tragen'],
 ['zeige liest nuss:a',(R,E)=>{R.a.orte.find(o=>o.id==='dose').zeige={wenn:['nuss:a']}},'a.dose: '+HAUPTWEG+': nuss:a'],
 ['zeige liest instrument:triangel',(R,E)=>{R.a.orte.find(o=>o.id==='dose').zeige={nicht:['instrument:triangel']}},'a.dose: '+HAUPTWEG+': instrument:triangel'],
 ['eintritt liest nuss:a',(R,E)=>{R.a.eintritt=[{wenn:['nuss:a'],ort:'nuss'}]},'a: eintritt Nr. 1: '+HAUPTWEG+': nuss:a'],
];
for(const[wer,aendere,meldung]of ABHAENGIG)test('prüfen: Hauptweg und Versteck, '+wer,()=>{
  const R=nussWelt(),E={katalog:nussKat()};aendere(R,E);
  hat(PRUEFUNG.pruefen(R,KOMBI,START,E),meldung)});

test('prüfen: ein Wissen, das auch anderswo gelehrt wird, darf eine Bedingung sein; Katalogfragen dürfen Verstecke lesen (nur Anzeige)',()=>{
  const R=nussWelt(),E={katalog:nussKat()};
  nussIn(R).lohn={art:'wissen',id:'kutsche'};
  R.a.orte.push({id:'fenster',art:'ansehen',x:30,y:30,cap:'Fenster',reaktionen:[{id:'r',wissen:'kutsche',lines:['E|Fenster.']}]});
  R.a.orte.find(o=>o.id==='tuer').braucht=['gelernt:kutsche'];
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,E),[]);
  E.katalog.fragen.push({id:'f_nuss',text:'Wo steckt der Nussknacker?',nicht:['nuss:a']});
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,E),[]);
});

test('loesbar: ohne alle Verstecke bleibt die Welt lösbar',()=>{
  const R=nussWelt();
  for(const r of Object.values(R))r.orte=r.orte.filter(o=>o.art!=='versteck');
  assert.equal(PRUEFUNG.loesbar(R,KOMBI,START,ziel).loesbar,true);
});

/* ---- K16: Sichtbarkeit (zeige), Auslöser beim Betreten (eintritt), Figuren im Raum (figur, hoehe), Antworten auf leere Klicks (LEER) ---- */
const k16Welt=()=>{const R=welt();
  R.a.eintritt=[{nicht:['offen'],ort:'gast'}];
  R.a.orte.push({id:'gast',art:'gespraech',x:40,y:20,cap:'Gast',figur:'tsch',hoehe:30,zeige:{nicht:['offen']},start:[{knoten:'k'}],knoten:{k:{lines:['T|Hallo.'],optionen:[{text:'Hallo.',ende:true}]}}});
  return R};
const gastIn=R=>R.a.orte.find(o=>o.id==='gast');
const leerOk=()=>({allgemein:[['E|Hier ist nichts.'],['P|Nicht mal Krümel.']],a:[['E|Nur Staub.']],b:[['P|Leer.','E|Ganz leer.']]});
test('prüfen: zeige, eintritt, figur, hoehe und ein gültiger Vorrat für leere Klicks ergeben keine Fehler',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(k16Welt(),KOMBI,START,{leer:leerOk()}),[]);
  const R=k16Welt();R.a.eintritt.unshift({wenn:['offen'],ort:'gast'},{ort:'gast'});R.b.eintritt=[{ort:'hans'}];R.a.eintritt.push({});
  hat(PRUEFUNG.pruefen(R,KOMBI,START),'a: eintritt Nr. 4 nennt unbekannten Ort undefined');R.a.eintritt.pop();
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[],'mehrere Regeln, eine Figur mit Reaktionen als Listen, ohne Vorrat');
});
test('prüfen: eintritt darf auf Gespräch, ansehen und figur zeigen, figur auf Hören-Orte',()=>{
  const R=hoerWelt();orgelIn(R).figur='drehorgel';
  R.b.eintritt=[{ort:'hans'}];
  R.a.orte.push({id:'bild',art:'ansehen',x:30,y:30,cap:'Bild',lines:['E|Ein Bild.']});R.a.eintritt=[{ort:'bild'}];
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:katOk()}),[]);
});
const K16FAELLE=[
 ['zeige ist kein Objekt',(R,E)=>{gastIn(R).zeige='offen'},'a.gast: zeige muss ein Objekt mit wenn und nicht sein'],
 ['zeige ist eine Liste',(R,E)=>{gastIn(R).zeige=['offen']},'a.gast: zeige muss ein Objekt mit wenn und nicht sein'],
 ['zeige: wenn keine Liste',(R,E)=>{gastIn(R).zeige={wenn:'offen'}},'a.gast: zeige: wenn muss eine Liste von Flaggen sein'],
 ['zeige: nicht mit Zahl',(R,E)=>{gastIn(R).zeige={nicht:[5]}},'a.gast: zeige: nicht muss eine Liste von Flaggen sein'],
 ['zeige mit unbekannter Flagge',(R,E)=>{gastIn(R).zeige={wenn:['nirgends']}},'a.gast: unbekannte Flagge nirgends'],
 ['eintritt keine Liste',(R,E)=>{R.a.eintritt={ort:'gast'}},'a: eintritt muss eine Liste sein'],
 ['eintritt-Regel kein Objekt',(R,E)=>{R.a.eintritt=['gast']},'a: eintritt Nr. 1 ist kein Objekt'],
 ['eintritt ohne ort',(R,E)=>{delete R.a.eintritt[0].ort},'a: eintritt Nr. 1 nennt unbekannten Ort undefined'],
 ['eintritt mit unbekanntem Ort',(R,E)=>{R.a.eintritt[0].ort='nirgends'},'a: eintritt Nr. 1 nennt unbekannten Ort nirgends'],
 ['eintritt mit Ort aus einem anderen Raum',(R,E)=>{R.a.eintritt[0].ort='hans'},'a: eintritt Nr. 1 nennt unbekannten Ort hans'],
 ['eintritt mit geerbtem Namen',(R,E)=>{R.a.eintritt[0].ort='constructor'},'a: eintritt Nr. 1 nennt unbekannten Ort constructor'],
 ['eintritt auf einen Ausgang',(R,E)=>{R.a.eintritt[0].ort='tuer'},'a: eintritt Nr. 1: Ort tuer muss gespraech, ansehen, figur oder hoeren sein'],
 ['eintritt auf einen Gegenstand',(R,E)=>{R.a.eintritt[0].ort='dose'},'a: eintritt Nr. 1: Ort dose muss gespraech, ansehen, figur oder hoeren sein'],
 ['eintritt auf einen Ort mit mit',(R,E)=>{gastIn(R).mit='schluessel';gastIn(R).sperrgrund='P|Zu.'},'a: eintritt Nr. 1: Ort gast darf kein mit tragen'],
 ['eintritt: wenn keine Liste',(R,E)=>{R.a.eintritt[0].wenn='offen'},'a: eintritt Nr. 1: wenn muss eine Liste von Flaggen sein'],
 ['eintritt: nicht mit Zahl',(R,E)=>{R.a.eintritt[0].nicht=[1]},'a: eintritt Nr. 1: nicht muss eine Liste von Flaggen sein'],
 ['eintritt mit unbekannter Flagge',(R,E)=>{R.a.eintritt[0].wenn=['nirgends']},'a: eintritt Nr. 1: unbekannte Flagge nirgends'],
 ['eintritt in einem Raum ohne orte-Liste',(R,E)=>{R.b.orte='x';R.b.eintritt=[{ort:'hans'}]},'b: orte muss eine Liste sein'],
 ['figur an einem Gegenstand',(R,E)=>{R.a.orte[0].figur='tsch'},'a.dose: figur nur bei gespraech und hoeren und figur'],
 ['figur als Zahl',(R,E)=>{gastIn(R).figur=5},'a.gast: figur muss ein einfacher Name sein (Bild img/fig/<name>.webp)'],
 ['figur mit Pfad',(R,E)=>{gastIn(R).figur='../tsch'},'a.gast: figur muss ein einfacher Name sein (Bild img/fig/<name>.webp)'],
 ['figur mit Endung',(R,E)=>{gastIn(R).figur='tsch.webp'},'a.gast: figur muss ein einfacher Name sein (Bild img/fig/<name>.webp)'],
 ['figur leer',(R,E)=>{gastIn(R).figur=''},'a.gast: figur muss ein einfacher Name sein (Bild img/fig/<name>.webp)'],
 ['hoehe 0',(R,E)=>{gastIn(R).hoehe=0},'a.gast: hoehe muss eine Zahl über 0 bis 100 sein'],
 ['hoehe negativ',(R,E)=>{gastIn(R).hoehe=-5},'a.gast: hoehe muss eine Zahl über 0 bis 100 sein'],
 ['hoehe zu groß',(R,E)=>{gastIn(R).hoehe=101},'a.gast: hoehe muss eine Zahl über 0 bis 100 sein'],
 ['hoehe als Text',(R,E)=>{gastIn(R).hoehe='30'},'a.gast: hoehe muss eine Zahl über 0 bis 100 sein'],
 ['hoehe ohne figur',(R,E)=>{delete gastIn(R).figur},'a.gast: hoehe nur mit figur'],
 ['Leer ist kein Objekt',(R,E)=>{E.leer=[['E|x']]},'Leer: muss ein Objekt sein'],
 ['Leer ohne allgemein',(R,E)=>{delete E.leer.allgemein},'Leer: allgemein fehlt'],
 ['Leer mit unbekanntem Raum',(R,E)=>{E.leer.nirgends=[['E|x']]},'Leer: unbekannter Raum nirgends'],
 ['Leer mit geerbtem Namen',(R,E)=>{E.leer.constructor=[['E|x']]},'Leer: unbekannter Raum constructor'],
 ['Leer: Raum mit leerer Liste',(R,E)=>{E.leer.a=[]},'Leer: a muss eine nichtleere Liste nichtleerer Antworten sein'],
 ['Leer: Antwort ist leer',(R,E)=>{E.leer.allgemein.push([])},'Leer: allgemein muss eine nichtleere Liste nichtleerer Antworten sein'],
 ['Leer: Antwort ist keine Liste',(R,E)=>{E.leer.b=['P|Leer.']},'Leer: b muss eine nichtleere Liste nichtleerer Antworten sein'],
 ['Leer: Zeile ohne Sprecher',(R,E)=>{E.leer.a=[['Nur Staub.']]},'Leer: a: Zeile ohne gültigen Sprecher: Nur Staub.'],
 ['Leer: Zeile mit Zahl',(R,E)=>{E.leer.allgemein[0]=[5]},'Leer: allgemein: Zeile ohne gültigen Sprecher: 5'],
];
for(const[wer,aendere,meldung]of K16FAELLE)test('prüfen: '+wer,()=>{
  const R=k16Welt(),E={leer:leerOk()};aendere(R,E);
  hat(PRUEFUNG.pruefen(R,KOMBI,START,E),meldung)});

test('texteLeer: gesprochene Sätze des Vorrats ohne Sprecherkürzel, für einen Raum samt allgemeinem Vorrat oder alle',()=>{
  assert.deepEqual(PRUEFUNG.texteLeer(leerOk(),'b'),['Hier ist nichts.','Nicht mal Krümel.','Leer.','Ganz leer.']);
  assert.deepEqual(PRUEFUNG.texteLeer(leerOk()).sort(),['Ganz leer.','Hier ist nichts.','Leer.','Nicht mal Krümel.','Nur Staub.']);
});

test('wirksameFlaggen: die Flaggen aus zeige und eintritt zählen zum Zustand (Lesestellen K16)',()=>{
  const R=k16Welt();R.b.eintritt=[{wenn:['nur_eintritt'],nicht:['nur_eintritt_nicht'],ort:'hans'}];
  gastIn(R).zeige={wenn:['nur_zeige'],nicht:['nur_zeige_nicht']};
  const w=PRUEFUNG.wirksameFlaggen(R);
  for(const f of['nur_eintritt','nur_eintritt_nicht','nur_zeige','nur_zeige_nicht','offen'])assert.ok(w.has(f),f);
});

test('Suchlauf: eine Flagge, die nur in zeige steht, schaltet frei oder wird zur Falle (Lesestelle K16)',()=>{
  const hebel={id:'hebel',art:'ansehen',x:10,y:50,cap:'Hebel',lines:['E|Klack.'],flagge:'f'};
  for(const[fall,zeige,sack]of[['wenn',{wenn:['f']},[]],['nicht',{nicht:['f']},[{raum:'a',tasche:[],flaggen:['f']}]]]){
    const R=raumAB([hebel,{id:'wache',art:'ansehen',x:50,y:50,cap:'Wache',zeige,reaktionen:[{id:'r',lines:['E|Hm.'],wissen:'w'}]},tor(['gelernt:w'])]);
    const S={raum:'a',eingang:'start'};
    assert.deepEqual(PRUEFUNG.pruefen(R,[],S),[],fall);
    const r=PRUEFUNG.loesbar(R,[],S,z=>z.raum==='b');
    assert.equal(r.loesbar,true,fall);assert.deepEqual(r.nie,[],fall);assert.deepEqual(r.sackgassen,sack,fall);
  }
});

/* Welt für eintritt im Suchlauf: von a durch eine Tür nach b; beim Betreten von b löst die Ansicht die wache aus */
const eintrittWelt=wache=>({
  a:{titel:'A',bild:'x.jpg',weg:[[0,50],[100,50]],eingaenge:{start:[5,50],zurueck:[90,50]},orte:[{id:'tuer',art:'ausgang',x:90,y:50,cap:'Tür',ziel:['b','e']}]},
  b:{titel:'B',bild:'y.jpg',weg:[[0,50],[100,50]],eingaenge:{e:[5,50]},eintritt:[{ort:'wache'}],orte:[
    {id:'wache',x:50,y:50,cap:'Wache',...wache},
    {id:'schleichen',art:'ansehen',x:20,y:50,cap:'Schleichen',lines:['E|Leise.'],zeige:{nicht:['erwischt']}},
    {id:'zurueck',art:'ausgang',x:5,y:50,cap:'Zurück',ziel:['a','zurueck']}]}});
test('Suchlauf: was beim Betreten ausgelöst wird, geschieht sofort (eintritt); ein unsichtbarer Ort zählt nicht als erreicht',()=>{
  const S={raum:'a',eingang:'start'};
  const R=eintrittWelt({art:'ansehen',lines:['E|Halt!'],flagge:'erwischt'});
  assert.deepEqual(PRUEFUNG.pruefen(R,[],S),[]);
  const r=PRUEFUNG.loesbar(R,[],S,z=>z.raum==='b');
  assert.equal(r.loesbar,true);
  assert.deepEqual(r.nie,['b.schleichen'],'wer b betritt, ist schon erwischt');
  delete R.b.eintritt;
  assert.deepEqual(PRUEFUNG.loesbar(R,[],S,z=>z.raum==='b').nie,[],'ohne eintritt kann man vorher schleichen');
});
test('Suchlauf: ein Gespräch beim Betreten lässt sich durchlaufen oder gleich verlassen, ein gesperrtes lässt den Raum betreten',()=>{
  const S={raum:'a',eingang:'start'};
  const g={art:'gespraech',start:[{knoten:'k'}],knoten:{k:{lines:['T|Halt!'],optionen:[{text:'Ja.',setzt:['erwischt'],ende:true},{text:'Tschüs.',ende:true}]}}};
  const R=eintrittWelt(g);
  assert.deepEqual(PRUEFUNG.pruefen(R,[],S),[]);
  const r=PRUEFUNG.loesbar(R,[],S,z=>z.flaggen.erwischt===true);
  assert.equal(r.loesbar,true);assert.deepEqual(r.nie,[]);assert.deepEqual(r.sackgassen,[]);
  const G=eintrittWelt({...g,braucht:['erwischt'],sperrgrund:'P|Er schläft.'});
  const t=PRUEFUNG.loesbar(G,[],S,z=>z.raum==='b');
  assert.equal(t.loesbar,true,'ein gesperrter Auslöser verschluckt den Raumwechsel nicht');
  assert.deepEqual(t.nie,['b.wache']);
});

test('prüfen: der Sprecher D (Drehorgelspieler) ist gültig, andere Buchstaben nicht',()=>{
  const R=welt();R.a.orte[0].lines=['D|Frohe Weihnachten!'];
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[]);
  R.a.orte[0].lines=['Q|Frohe Weihnachten!'];
  hat(PRUEFUNG.pruefen(R,KOMBI,START),'a.dose: Zeile ohne gültigen Sprecher: Q|Frohe Weihnachten!');
});

/* K16c: Sätze, mit denen Pip wartet (PIP_WARTE) */
test('prüfen: ein gültiger Vorrat für Pips Warten ergibt keine Fehler, texteWarte sammelt die Sätze ohne Kürzel',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(welt(),KOMBI,START,{warte:['P|Schau dich erst um.','P|Frag doch mal jemanden.']}),[]);
  assert.deepEqual(PRUEFUNG.texteWarte(['P|Schau dich erst um.','P|Frag doch mal jemanden.']),['Schau dich erst um.','Frag doch mal jemanden.']);
  assert.deepEqual(PRUEFUNG.texteWarte(null),[]);
});
const WARTEFAELLE=[
 ['keine Liste','P|Hm.','Pip wartet: muss eine nichtleere Liste von Zeilen sein'],
 ['leere Liste',[],'Pip wartet: muss eine nichtleere Liste von Zeilen sein'],
 ['Zeile ohne Sprecher',['Hm.'],'Pip wartet: Zeile ohne gültigen Sprecher: Hm.'],
 ['Zeile als Zahl',[5],'Pip wartet: Zeile ohne gültigen Sprecher: 5'],
 ['Erzählerin statt Pip',['P|Hm.','E|Pip denkt nach.'],'Pip wartet: nur Pip spricht: E|Pip denkt nach.'],
];
for(const[wer,W,meldung]of WARTEFAELLE)test('prüfen: Pip wartet, '+wer,()=>{hat(PRUEFUNG.pruefen(welt(),KOMBI,START,{warte:W}),meldung)});

/* Hilfe ohne Aufwand an Kombinationen; Verweis an Gesprächsknoten auch ohne Rätsel */
/* Tippfläche (K19): Ankerpunkte gehen vor Flächen */
test('prüfen: eine gültige flaeche ergibt keine Fehler, auch wenn der Ankerpunkt eines anderen Orts darin liegt',()=>{
  const R=welt();R.b.orte[3].flaeche=[[60,0,160,100]]; // hans (70,50) liegt darin, er geht vor
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[]);
  R.b.orte[3].flaeche=[[0,0,160,100]];R.a.orte[0].flaeche=[[0,0,20,100]];
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[],'zwei Flächen in verschiedenen Räumen und eine Fläche über allen Ankerpunkten');
  R.b.orte[3].flaeche=[[86,0,100,100],[60,0,86,10]];R.b.orte[2].flaeche=[[60,10,86,100]];
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[],'Flächen, die sich nur berühren, überdecken sich nicht');
});
test('prüfen: eine flaeche, die nur zum Teil unter einem anderen Tippkreis liegt, ist gültig; eine, die ganz darunter liegt, nicht',()=>{
  const R=welt();R.b.orte.push({id:'stein',art:'ansehen',x:90,y:50,cap:'Stein',lines:['E|Ein Stein.']});
  R.b.orte[3].flaeche=[[85,45,100,55]];
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[],'rechts bleibt ein Rand frei');
  R.b.orte[3].flaeche=[[85,45,96,55]]; // die fernste Ecke (96,55) liegt 7,8 vom Stein entfernt
  hat(PRUEFUNG.pruefen(R,KOMBI,START),'b.tor: die flaeche liegt ganz unter den Tippkreisen anderer Orte');
});
test('Suchlauf: eine flaeche ändert nichts an Zuständen und wirksamen Flaggen',()=>{
  const R=welt();R.b.orte[3].flaeche=[[60,0,160,100]];
  assert.equal(PRUEFUNG.loesbar(R,KOMBI,START,ziel).zustaende,PRUEFUNG.loesbar(welt(),KOMBI,START,ziel).zustaende);
  assert.deepEqual([...PRUEFUNG.wirksameFlaggen(R)],[...PRUEFUNG.wirksameFlaggen(welt())]);
});
/* Eine Kombination mit flagge (K18): die Flagge ist bekannt, der Suchlauf setzt sie beim Kombinieren */
test('prüfen: die flagge einer Kombination ist bekannt und darf in einer Bedingung stehen; ohne die Kombination ist sie unbekannt',()=>{
  const R=welt();R.b.orte[3].braucht=['offen','ganz'];
  const K=kopie(KOMBI);K[0].flagge='ganz';
  assert.deepEqual(PRUEFUNG.pruefen(R,K,START),[]);
  hat(PRUEFUNG.pruefen(R,KOMBI,START),'b.tor: unbekannte Flagge ganz');
});
test('Suchlauf: ein Tor, das die flagge einer Kombination braucht, öffnet sich erst nach dem Kombinieren; wirksam ist sie nur durch die Bedingung',()=>{
  const R=welt();R.b.orte[3].braucht=['offen','ganz'];
  const K=kopie(KOMBI);K[0].flagge='ganz';
  const r=PRUEFUNG.loesbar(R,K,START,z=>z.raum==='a'&&z.flaggen.ganz===true&&z.flaggen.offen===true&&z.tasche.includes('zauberstein'));
  assert.equal(r.loesbar,true);assert.deepEqual(r.nie,[]);
  assert.ok(PRUEFUNG.wirksameFlaggen(R).has('ganz'));
  const ohne=PRUEFUNG.loesbar(R,KOMBI,START,z=>z.raum==='a'&&z.tasche.includes('zauberstein'));
  assert.deepEqual(ohne.nie,['b.tor'],'ohne flagge an der Kombination bleibt das Tor zu');
  assert.ok(!PRUEFUNG.wirksameFlaggen(welt()).has('ganz'),'eine flagge, die keine Bedingung liest, ist nicht wirksam');
});
test('prüfen: ohneAufwand an einer Kombination ist mit true und false gültig',()=>{
  for(const w of[true,false]){const K=kopie(KOMBI);K[0].ohneAufwand=w;assert.deepEqual(PRUEFUNG.pruefen(welt(),K,START),[],String(w))}
});
test('prüfen: ein Gesprächsknoten darf einen verweis tragen, auch wenn kein Rätsel sein Wissen klärt; eine Reaktion nicht',()=>{
  const R=gespraechsWelt();delete R.b.orte.find(o=>o.id==='raetsel').klaert;
  const f=PRUEFUNG.pruefen(R,KOMBI,START);
  assert.ok(!f.some(m=>m.includes('Knoten buch')),f.join('\n'));
  const Z=gespraechsWelt();Z.b.orte.push({id:'frau',art:'ansehen',x:1,y:1,cap:'Frau',reaktionen:[{id:'r',wissen:'hoffmann',lines:['T|a'],verweis:['T|b']}]});
  delete Z.b.orte.find(o=>o.id==='raetsel').klaert;
  hat(PRUEFUNG.pruefen(Z,KOMBI,START),'b.frau: Reaktion r: verweis, aber kein Rätsel mit klaert hoffmann');
});

/* K19: Antworten auf den Stadtplan im Innenraum (KARTE_DRINNEN) */
test('prüfen: ein gültiger Vorrat für den Stadtplan drinnen ergibt keine Fehler, texteDrinnen sammelt die Sätze ohne Kürzel',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(welt(),KOMBI,START,{drinnen:['E|Geh erst hinaus.','P|Draußen!']}),[]);
  assert.deepEqual(PRUEFUNG.texteDrinnen(['E|Geh erst hinaus.','P|Draußen!']),['Geh erst hinaus.','Draußen!']);
  assert.deepEqual(PRUEFUNG.texteDrinnen(undefined),[]);
});
const DRINNENFAELLE=[
 ['keine Liste','E|Hm.','Stadtplan drinnen: muss eine nichtleere Liste von Zeilen sein'],
 ['leere Liste',[],'Stadtplan drinnen: muss eine nichtleere Liste von Zeilen sein'],
 ['Zeile ohne Sprecher',['E|Hm.','Hm.'],'Stadtplan drinnen: Zeile ohne gültigen Sprecher: Hm.'],
 ['fremder Sprecher',['E|Hm.','T|Geh hinaus.'],'Stadtplan drinnen: nur Erzählerin und Pip: T|Geh hinaus.'],
 ['nur Pip',['P|Hm.'],'Stadtplan drinnen: braucht einen Satz der Erzählerin (vor pip_da)'],
];
for(const[wer,V,meldung]of DRINNENFAELLE)test('prüfen: Stadtplan drinnen, '+wer,()=>{hat(PRUEFUNG.pruefen(welt(),KOMBI,START,{drinnen:V}),meldung)});

/* K19c: Maßstab je Raum für die Figuren */
test('prüfen: massstab ist optional, die Grenzen 0.6 und 2.2 sind gültig',()=>{
  for(const m of[undefined,0.6,1,1.45,2.2]){const R=welt();if(m!==undefined)R.a.massstab=m;assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[],String(m))}
});

/* ---- K20 Teil A: Prüfung von leitet, benennen, nennt, immer, spielt, klang; Suchlauf am Pult ---- */
const{katPult,pultWelt}=require('./beispielwelt.js');
const pultIn=R=>R.b.orte.find(o=>o.id==='pult'),klavierIn=R=>R.b.orte.find(o=>o.id==='klavier');
test('prüfen: die Pult-Welt ist gültig',()=>{assert.deepEqual(PRUEFUNG.pruefen(pultWelt(),KOMBI,START,{katalog:katPult()}),[])});
const PULTFAELLE=[
 ['leitet ohne Knoten',(R,E)=>{delete pultIn(R).leitet.knoten},'b.pult: leitet braucht ort und knoten'],
 ['leitet als Text',(R,E)=>{pultIn(R).leitet='tsch'},'b.pult: leitet braucht ort und knoten'],
 ['leitet mit wenn als Text',(R,E)=>{pultIn(R).leitet.wenn='ganz'},'b.pult: leitet: wenn muss eine Liste von Flaggen sein'],
 ['leitet zu unbekanntem Ort',(R,E)=>{pultIn(R).leitet.ort='niemand'},'b.pult: leitet nennt unbekannten Ort niemand'],
 ['leitet zu einem Ort ohne Gespräch',(R,E)=>{pultIn(R).leitet.ort='hans'},'b.pult: leitet führt zu hans, das ist kein Gespräch'],
 ['leitet zu unbekanntem Knoten',(R,E)=>{pultIn(R).leitet.knoten='weg'},'b.pult: leitet nennt unbekannten Knoten tsch.weg'],
 ['leitet auf sich selbst',(R,E)=>{pultIn(R).leitet.ort='pult'},'b.pult: leitet führt zu pult, das ist kein Gespräch'],
 ['leitet mit unbekannter Flagge',(R,E)=>{pultIn(R).leitet.nicht=['nirgends']},'b.pult: unbekannte Flagge nirgends'],
 ['benennen ohne summen',(R,E)=>{delete pultIn(R).raetsel.summen},'b.pult: benennen braucht summen, vorspielen und frage (Listen von Zeilen)'],
 ['benennen ohne nochmal-Text',(R,E)=>{pultIn(R).raetsel.nochmal.text=''},'b.pult: benennen braucht nochmal und spaeter mit text und lines'],
 ['benennen ohne spaeter',(R,E)=>{delete pultIn(R).raetsel.spaeter},'b.pult: benennen braucht nochmal und spaeter mit text und lines'],
 ['benennen mit falscher Zeile',(R,E)=>{pultIn(R).raetsel.frage=['Wie heißt es?']},'b.pult: Zeile ohne gültigen Sprecher: Wie heißt es?'],
 ['benennen mit Vergleich ohne Zeilen',(R,E)=>{pultIn(R).raetsel.vergleich.marsch=[]},'b.pult: benennen: vergleich marsch braucht Zeilen'],
 ['benennen mit nachhoeren als Text',(R,E)=>{pultIn(R).raetsel.nachhoeren='ja'},'b.pult: nachhoeren muss true oder false sein'],
 ['benennen mit unbekannter Melodie',(R,E)=>{pultIn(R).raetsel.benennen='trepak'},'b.pult: Rätsel benennen: unbekannte Melodie trepak'],
 ['benennen ohne Ort, der den Namen nennt',(R,E)=>{R.a.orte.find(o=>o.id==='h_walzer').nennt=false},'b.pult: Rätsel benennen: kein Ort nennt walzer'],
 ['Vergleich mit der Lösung',(R,E)=>{pultIn(R).raetsel.vergleich.walzer=['T|x']},'b.pult: Rätsel benennen: vergleich nennt die Lösung walzer'],
 ['Vergleich mit unbekannter Melodie',(R,E)=>{pultIn(R).raetsel.vergleich.trepak=['T|x']},'b.pult: Rätsel benennen: vergleich nennt unbekannte Melodie trepak'],
 ['benennen mit unbekanntem Wissen',(R,E)=>{pultIn(R).raetsel.wissen='nix'},'b.pult: unbekanntes Wissen nix'],
 ['benennen ohne Katalog',(R,E)=>{E.katalog=undefined},'b.pult: Rätsel benennen: kein Katalog übergeben'],
 ['nennt als Text',(R,E)=>{R.a.orte.find(o=>o.id==='h_marsch').nennt='ja'},'a.h_marsch: nennt muss true oder false sein'],
 ['nennt an einem Ort, der nicht hört',(R,E)=>{R.a.orte[0].nennt=true},'a.dose: nennt nur bei hoeren'],
 ['immer als Text',(R,E)=>{klavierIn(R).reaktionen[0].immer='ja'},'b.klavier: Reaktion nochmal: immer muss true oder false sein'],
 ['spielt unbekannt',(R,E)=>{klavierIn(R).reaktionen[0].spielt='trepak'},'b.klavier: Reaktion nochmal: spielt nennt unbekannte Melodie trepak'],
 ['klang als Text',(R,E)=>{E.katalog.melodien.marsch.klang='x.mp3'},'Katalog: Melodie marsch: klang muss ein Objekt sein'],
 ['klang mit fremder Fassung',(R,E)=>{E.katalog.melodien.marsch.klang.trommel='audio/stuecke/x.mp3'},'Katalog: Melodie marsch: klang trommel ist keine Fassung'],
 ['klang außerhalb von audio/stuecke',(R,E)=>{E.katalog.melodien.marsch.klang.klavier='audio/nk/marsch.mp3'},'Katalog: Melodie marsch: klang klavier muss unter audio/stuecke/ liegen und auf .mp3 enden'],
];
for(const[wer,aendere,meldung]of PULTFAELLE)test('prüfen: '+wer,()=>{const R=pultWelt(),E={katalog:katPult()};aendere(R,E);hat(PRUEFUNG.pruefen(R,KOMBI,START,E),meldung)});
test('wirksameFlaggen: leitet (wenn, nicht) und der Name der Lösung eines Rätsels benennen zählen zum Zustand',()=>{
  const w=PRUEFUNG.wirksameFlaggen(pultWelt());
  for(const f of['ganz','gezeigt','kennt:walzer','benannt'])assert.ok(w.has(f),f);
  assert.ok(!w.has('kennt:marsch')&&!w.has('kennt:polka'),'falsche Namen ändern nichts');
  const R=pultWelt();pultIn(R).leitet.nicht=['gezeigt','nur_leitet'];
  assert.ok(PRUEFUNG.wirksameFlaggen(R).has('nur_leitet'),'eine Flagge, die nur leitet liest, zählt auch');
});
test('Suchlauf: Pult über das Gespräch oder die Umleitung, die Lösung braucht genau den Ort, der den Namen nennt',()=>{
  const ganz=R=>{R.a.orte[0].flagge='ganz';return R}; // die Dose gibt hier auch das ganze Blatt
  const ziel=z=>z.blaetter.includes('p1');
  const r=PRUEFUNG.loesbar(ganz(pultWelt()),KOMBI,START,ziel);
  assert.equal(r.loesbar,true);assert.deepEqual(r.sackgassen,[]);assert.deepEqual(r.nie,[]);
  const ohneWalzer=ganz(pultWelt());ohneWalzer.a.orte=ohneWalzer.a.orte.filter(o=>o.id!=='h_walzer');
  assert.equal(PRUEFUNG.loesbar(ohneWalzer,KOMBI,START,ziel).loesbar,false,'ohne den Ort mit dem Namen');
  const nurWalzer=ganz(pultWelt());nurWalzer.a.orte=nurWalzer.a.orte.filter(o=>!['h_marsch','h_polka'].includes(o.id));
  assert.equal(PRUEFUNG.loesbar(nurWalzer,KOMBI,START,ziel).loesbar,true,'die anderen Hören-Orte sind nicht nötig');
  const nurUmleitung=ganz(pultWelt());nurUmleitung.b.orte.find(o=>o.id==='tsch').knoten.hallo.optionen.shift();
  assert.equal(PRUEFUNG.loesbar(nurUmleitung,KOMBI,START,ziel).loesbar,true,'auch nur über die Umleitung am Pult');
});

/* ---- K20 Teil B: Stücke eines Blatts und Gegenstände zum Ansehen ---- */
const{KOMBI_STUECKE,gegenstaende}=require('./beispielwelt.js');
const stueckWelt=()=>{const R=pultWelt();for(const[i,g]of['st1','st2','st3'].entries())R.a.orte.push({id:'f'+i,art:'gegenstand',x:5,y:5,cap:'F',gibt:g,lines:['E|Ein Stück.']});return R};
const stE=(mehr={})=>({katalog:katPult(),gegenstaende:gegenstaende(),...mehr});
test('prüfen: ein Blatt aus Stücken und gültige Gegenstände ergeben keine Fehler',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(stueckWelt(),[...KOMBI,...kopie(KOMBI_STUECKE)],START,stE()),[]);
});
const STUECKFAELLE=[
 ['Blatt ohne id',K=>{delete K[1].id},'Kombination st1+st2+st3: Blatt braucht id, ergibt und melodie'],
 ['nur ein Stück',K=>{K[1].stuecke=K[1].stuecke.slice(0,1)},'Kombination bx: stuecke braucht zwei bis vier Stücke'],
 ['fünf Stücke',K=>{for(let i=4;i<=5;i++)K[1].stuecke.push({gegenstand:'st'+i,takte:[2,2]})},'Kombination bx: stuecke braucht zwei bis vier Stücke'],
 ['Stück doppelt',K=>{K[1].stuecke[1].gegenstand='st1'},'Kombination bx: Stück st1 doppelt'],
 ['Takte verkehrt',K=>{K[1].stuecke[1].takte=[3,2]},'Kombination bx: Stück st2: takte muss [von,bis] mit 1 ≤ von ≤ bis sein'],
 ['Takte mit Lücke',K=>{K[1].stuecke[2].takte=[4,4]},'Kombination bx: Stück st3 beginnt nicht mit Takt 3'],
 ['erstes Stück ohne Schlüssel',K=>{delete K[1].stuecke[0].schluessel},'Kombination bx: das erste Stück braucht schluessel und taktangabe'],
 ['letztes Stück ohne Schlussstrich',K=>{delete K[1].stuecke[2].schluss},'Kombination bx: das letzte Stück braucht schluss'],
 ['Schlüssel in der Mitte',K=>{K[1].stuecke[1].schluessel=true},'Kombination bx: Stück st2: schluessel, taktangabe und schluss nur am ersten beziehungsweise letzten Stück'],
 ['schluss als Text',K=>{K[1].stuecke[2].schluss='ja'},'Kombination bx: Stück st3: schluss muss true oder false sein'],
 ['Stück unbekannt',K=>{K[1].stuecke[2].gegenstand='nix'},'Kombination bx: unbekannter Gegenstand nix'],
 ['Melodie unbekannt',K=>{K[1].melodie='trepak'},'Kombination bx: unbekannte Melodie trepak'],
 ['Takte passen nicht zur Melodie',K=>{K[1].stuecke[2].takte=[3,4]},'Kombination bx: die Stücke enden mit Takt 4, die Melodie walzer hat 3 Takte'],
 ['a und b neben stuecke',K=>{K[1].a='st1'},'Kombination bx: entweder a und b oder stuecke'],
];
for(const[wer,aendere,meldung]of STUECKFAELLE)test('prüfen: Stücke, '+wer,()=>{
  const K=[...kopie(KOMBI),...kopie(KOMBI_STUECKE)];aendere(K);hat(PRUEFUNG.pruefen(stueckWelt(),K,START,stE()),meldung)});
const GEGENSTANDFAELLE=[
 ['kein Objekt',G=>{G.st1='x'},'Gegenstand st1: kein Objekt'],
 ['ohne Namen',G=>{G.st1.name=''},'Gegenstand st1: name und e fehlen'],
 ['ansehen mit drei Zeilen',G=>{G.st1.ansehen=['E|a','E|b','E|c']},'Gegenstand st1: ansehen braucht ein bis zwei Zeilen'],
 ['ansehen mit Tschaikowski',G=>{G.st1.ansehen=['T|Hallo.']},'Gegenstand st1: ansehen spricht nur Erzählerin oder Pip: T|Hallo.'],
 ['ansehen ohne Sprecher',G=>{G.st1.ansehen=['Hallo.']},'Gegenstand st1: Zeile ohne gültigen Sprecher: Hallo.'],
 ['Stück ohne ansehen',G=>{delete G.st2.ansehen},'Gegenstand st2: ein Stück oder Blatt braucht ansehen'],
 ['summen mit wenn als Text',G=>{G.blatt_ganz_x.summen={wenn:'gezeigt'}},'Gegenstand blatt_ganz_x: summen: wenn muss eine Liste von Flaggen sein'],
 ['summen an einem Gegenstand ohne Noten',G=>{G.schluessel.summen={wenn:['gezeigt']}},'Gegenstand schluessel: summen nur an einem ganzen Blatt'],
 ['Gegenstand fehlt',G=>{delete G.st3},'Gegenstand st3 fehlt'],
];
for(const[wer,aendere,meldung]of GEGENSTANDFAELLE)test('prüfen: Gegenstände, '+wer,()=>{
  const E=stE();aendere(E.gegenstaende);hat(PRUEFUNG.pruefen(stueckWelt(),[...KOMBI,...kopie(KOMBI_STUECKE)],START,E),meldung)});
test('texteGegenstaende: die gesprochenen Sätze der Ansichten ohne Kürzel',()=>{
  assert.deepEqual(PRUEFUNG.texteGegenstaende(gegenstaende()),['Vorn ein Schlüssel.','Ein Stück.','Ein Doppelstrich.','Ganz.','Schön!','Ein Schlüssel.']);
  assert.deepEqual(PRUEFUNG.texteGegenstaende(undefined),[]);
});
test('Suchlauf: Zusammensetzen ist ein Zug; ohne ein Stück bleibt das Blatt unerreichbar',()=>{
  const K=[...KOMBI,...kopie(KOMBI_STUECKE)],ziel=z=>z.flaggen.ganz_x===true;
  assert.equal(PRUEFUNG.loesbar(stueckWelt(),K,START,ziel).loesbar,true);
  const R=stueckWelt();R.a.orte=R.a.orte.filter(o=>o.id!=='f2');
  assert.equal(PRUEFUNG.loesbar(R,K,START,ziel).loesbar,false);
  assert.ok(PRUEFUNG.wirksameFlaggen(stueckWelt()).has('gezeigt'),'die Flaggen des Gesprächs bleiben');
});

/* ---- K21: geführte Gespräche ---- */
const fuehrWelt=()=>{const R=pultWelt();R.b.orte.find(o=>o.id==='tsch').gefuehrt=true;return R};
test('prüfen: ein geführtes Gespräch, aus dem jeder Knoten zu einem Ende führt, ist gültig',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(fuehrWelt(),KOMBI,START,{katalog:katPult()}),[]);
});
const FUEHRFAELLE=[
 ['gefuehrt als Text',R=>{R.b.orte.find(o=>o.id==='tsch').gefuehrt='ja'},'b.tsch: gefuehrt muss true oder false sein'],
 ['gefuehrt an einem Ort ohne Gespräch',R=>{R.b.orte.find(o=>o.id==='hans').gefuehrt=true},'b.hans: gefuehrt nur bei gespraech'],
 ['Kreis ohne Ende',R=>{const k=R.b.orte.find(o=>o.id==='tsch').knoten;k.fund.optionen=[{text:'Zurück.',setzt:['gezeigt'],weiter:'hallo'}];k.hallo.optionen=[{text:'Weiter.',weiter:'fund'}]},'b.tsch: geführtes Gespräch: Knoten fund führt zu keinem Ende'],
 ['Ende nur unter einer Bedingung',R=>{const k=R.b.orte.find(o=>o.id==='tsch').knoten;k.fund.optionen=[{text:'Ja.',braucht:['ganz'],setzt:['gezeigt'],ende:true},{text:'Zurück.',weiter:'fund'}]},'b.tsch: geführtes Gespräch: Knoten fund führt zu keinem Ende'],
];
for(const[wer,aendere,meldung]of FUEHRFAELLE)test('prüfen: '+wer,()=>{const R=fuehrWelt();aendere(R);hat(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:katPult()}),meldung)});
test('prüfen: ein ungeführtes Gespräch darf Knoten ohne Ende haben (Beenden geht immer)',()=>{
  const R=pultWelt(),k=R.b.orte.find(o=>o.id==='tsch').knoten;k.fund.optionen=[{text:'Noch einmal.',setzt:['gezeigt'],weiter:'fund'}];
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:katPult()}),[]);
});

/* ---- K22a: Fassung eines Hören-Orts ---- */
const fassungWelt=f=>{const R=hoerWelt();orgelIn(R).fassung=f;return R};
const katFassung=()=>{const k=katOk();k.melodien.marsch.klang={orchester:'audio/stuecke/marsch/m-orchester-1-2.mp3',spieluhr:'audio/stuecke/marsch/m-spieluhr-1-2.mp3'};return k};
test('prüfen: ein Hören-Ort mit einer Fassung seiner Melodie ist gültig (das Orchester seit K26 nur bei einer Probe)',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(fassungWelt('spieluhr'),KOMBI,START,{katalog:katFassung()}),[]);
  const R=fassungWelt('orchester');orgelIn(R).probe={wenn:['offen'],pause:['E|Die Musiker stimmen gerade. Komm später wieder.']};R.a.musik='orchester';
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:katFassung()}),[]);
});
for(const[wer,R,meldung]of[
 ['Fassung, die die Melodie nicht hat',()=>fassungWelt('klavier'),'a.orgel: fassung klavier gibt es für marsch nicht (klang)'],
 ['Fassung als Zahl',()=>fassungWelt(3),'a.orgel: fassung muss ein Text sein'],
 ['Fassung an einem Ort, der nicht hört',()=>{const R=hoerWelt();R.a.orte[0].fassung='spieluhr';return R},'a.dose: fassung nur bei hoeren'],
])test('prüfen: '+wer,()=>{hat(PRUEFUNG.pruefen(R(),KOMBI,START,{katalog:katFassung()}),meldung)});

/* ---- K22 Teil B1: Türen sagen, wohin sie führen (fuehrt) ---- */
const tuerWelt=()=>{const R=welt();R.a.orte[1].fuehrt='Saal B';R.a.orte[1].sperrgrund='P|Hier geht es in den Saal B. Erst mit dem Schlüssel.';
  R.b.orte.push({id:'zu',art:'ansehen',x:20,y:20,cap:'Tür',fuehrt:'Keller',reaktionen:[{id:'r',lines:['E|Hier geht es in den Keller.','P|Heute nicht.']}],sonst:[['E|Der Keller bleibt zu.']]});return R};
test('prüfen: Türen mit fuehrt, deren Sätze das Ziel nennen, sind gültig',()=>{assert.deepEqual(PRUEFUNG.pruefen(tuerWelt(),KOMBI,START),[])});
for(const[wer,aendere,meldung]of[
 ['fuehrt als Zahl',R=>{R.a.orte[1].fuehrt=3},'a.tuer: fuehrt muss ein Text sein (wohin es geht)'],
 ['fuehrt an einem Gegenstand',R=>{R.a.orte[0].fuehrt='Dose'},'a.dose: fuehrt nur bei ausgang oder ansehen'],
 ['Sperrgrund ohne Ziel',R=>{R.a.orte[1].sperrgrund='P|Zu.'},'a.tuer: sperrgrund nennt nicht, wohin es geht (Saal B)'],
 ['Reaktion ohne Ziel',R=>{R.b.orte.find(o=>o.id==='zu').reaktionen[0].lines=['E|Verschlossen.']},'b.zu: Reaktion r nennt nicht, wohin die Tür führt (Keller)'],
 ['sonst ohne Ziel',R=>{R.b.orte.find(o=>o.id==='zu').sonst.push(['P|Zu.'])},'b.zu: sonst Nr. 2 nennt nicht, wohin die Tür führt (Keller)'],
])test('prüfen: '+wer,()=>{const R=tuerWelt();aendere(R);hat(PRUEFUNG.pruefen(R,KOMBI,START),meldung)});


/* ---- K22 Teil B2 bis B6: Prüfung von leuchtet, rat, nachFund, Instrumentenklang ---- */
const ratW=()=>{const R=pultWelt();R.b.orte.find(o=>o.id==='tsch').rat={ab:3,reihen:[{id:'z',wenn:['ganz'],hinweise:['T|Eins.','T|Zwei.']},{id:'s',ohne:['schluessel'],hinweise:['T|Such.']}]};
  R.b.orte.find(o=>o.id==='tsch').knoten.fund.leuchtet=['pip'];R.a.orte[0].nachFund=[{hat:['stein'],lines:['P|Passt!']}];return R};
test('prüfen: rat, leuchtet und nachFund in gültiger Form ergeben keine Fehler; wirksameFlaggen bleibt',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(ratW(),KOMBI,START,{katalog:katPult()}),[]);
  const R=ratW();R.b.orte.find(o=>o.id==='tsch').rat.reihen[0].wenn=['nur_rat'];R.a.orte[0].flagge='nur_rat';
  assert.ok(!PRUEFUNG.wirksameFlaggen(R).has('nur_rat'),'der Rat ändert nur Zeilen und Zähler, keinen Zug');
});
for(const[wer,aendere,meldung]of[
 ['rat ab zu klein',R=>{R.b.orte.find(o=>o.id==='tsch').rat.ab=1},'b.tsch: rat braucht ab (ganze Zahl ab 2) und reihen'],
 ['rat ohne Reihen',R=>{R.b.orte.find(o=>o.id==='tsch').rat.reihen=[]},'b.tsch: rat braucht ab (ganze Zahl ab 2) und reihen'],
 ['rat an einem Ort ohne Gespräch',R=>{R.b.orte.find(o=>o.id==='hans').rat={ab:3,reihen:[{id:'x',hinweise:['T|x']}]}},'b.hans: rat nur bei gespraech'],
 ['Reihe ohne Hinweise',R=>{R.b.orte.find(o=>o.id==='tsch').rat.reihen[1].hinweise=[]},'b.tsch: rat: Reihe s braucht ein bis drei hinweise'],
 ['Reihe doppelt',R=>{R.b.orte.find(o=>o.id==='tsch').rat.reihen[1].id='z'},'b.tsch: rat: Reihe z doppelt'],
 ['Reihe mit unbekannter Flagge',R=>{R.b.orte.find(o=>o.id==='tsch').rat.reihen[0].nicht=['nirgends']},'b.tsch: unbekannte Flagge nirgends'],
 ['Reihe mit unbekanntem Gegenstand',R=>{R.b.orte.find(o=>o.id==='tsch').rat.reihen[1].hat=['nix']},'b.tsch: rat: unbekannter Gegenstand nix'],
 ['Hinweis ohne Sprecher',R=>{R.b.orte.find(o=>o.id==='tsch').rat.reihen[1].hinweise=['Such.']},'b.tsch: Zeile ohne gültigen Sprecher: Such.'],
 ['leuchtet unbekannt',R=>{R.b.orte.find(o=>o.id==='tsch').knoten.fund.leuchtet=['blitz']},'b.tsch: Knoten fund: leuchtet kennt nur pip, notizbuch und karte'],
 ['nachFund ohne Zeilen',R=>{R.a.orte[0].nachFund=[{hat:['stein'],lines:[]}]},'a.dose: nachFund braucht lines und eine Bedingung (hat, wenn oder nicht)'],
 ['nachFund an einem Ausgang',R=>{R.a.orte[1].nachFund=[{hat:['stein'],lines:['P|x']}]},'a.tuer: nachFund nur bei gegenstand oder raetsel'],
 ['nachFund mit unbekanntem Gegenstand',R=>{R.a.orte[0].nachFund=[{hat:['nix'],lines:['P|x']}]},'a.dose: nachFund: unbekannter Gegenstand nix'],
])test('prüfen: '+wer,()=>{const R=ratW();aendere(R);hat(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:katPult()}),meldung)});
test('prüfen: ein Instrument darf einen Klang unter audio/instr/ haben',()=>{
  const k={melodien:{},wissen:{},fragen:[]};k.instrumente={triangel:{name:'Triangel',familie:'Schlagwerk',art:'schlag',bild:'img/instrumente/triangel.webp',text:'Ting.',klang:'audio/instr/triangel.mp3'}};
  assert.deepEqual(PRUEFUNG.pruefen(welt(),KOMBI,START,{katalog:k}),[]);
  k.instrumente.triangel.klang='audio/nk/x.mp3';hat(PRUEFUNG.pruefen(welt(),KOMBI,START,{katalog:k}),'Katalog: Instrument triangel: klang muss unter audio/instr/ liegen und auf .mp3 enden');
});

/* ---- K23: nimmt, Vorrat der Hand-Sätze, nachFund mit Flaggen ---- */
test('prüfen: nimmt an einem Ort mit mit ist gültig, die Hand-Sätze werden geprüft',()=>{
  const R=welt();R.a.orte[1].nimmt=true;
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{hand:{passt:['E|Passt nicht.'],tasche:['E|Tasche!']}}),[]);
  assert.deepEqual(PRUEFUNG.texteHand({passt:['E|Passt nicht.','P|Nö.'],tasche:['E|Tasche!']}),['Passt nicht.','Nö.','Tasche!']);
});
for(const[wer,aendere,E,meldung]of[
 ['nimmt ohne mit',R=>{R.a.orte[0].nimmt=true},{},'a.dose: nimmt braucht mit (der Gegenstand, der abgegeben wird)'],
 ['nimmt als Text',R=>{R.a.orte[1].nimmt='ja'},{},'a.tuer: nimmt muss true oder false sein'],
 ['Hand-Sätze ohne passt',R=>{},{hand:{tasche:['E|T.']}},'Hand: passt und tasche müssen nichtleere Listen von Zeilen sein'],
 ['Hand-Sätze nur von Pip',R=>{},{hand:{passt:['P|Nö.'],tasche:['E|T.']}},'Hand: passt braucht einen Satz der Erzählerin (vor pip_da)'],
 ['Hand-Satz von Tschaikowski',R=>{},{hand:{passt:['E|Nö.','T|Nein.'],tasche:['E|T.']}},'Hand: nur Erzählerin und Pip: T|Nein.'],
 ['nachFund ohne Bedingung',R=>{R.a.orte[0].nachFund=[{lines:['P|x']}]},{},'a.dose: nachFund braucht lines und eine Bedingung (hat, wenn oder nicht)'],
 ['nachFund mit unbekannter Flagge',R=>{R.a.orte[0].nachFund=[{wenn:['nirgends'],lines:['P|x']}]},{},'a.dose: unbekannte Flagge nirgends'],
])test('prüfen: '+wer,()=>{const R=welt();aendere(R);hat(PRUEFUNG.pruefen(R,KOMBI,START,E),meldung)});
test('wirksameFlaggen: abgelegt:<ort> eines Orts mit nimmt zählt; Suchlauf: ohne abgegebenen Schlüssel bleibt die Welt lösbar',()=>{
  const R=welt();R.a.orte[1].nimmt=true;
  assert.ok(PRUEFUNG.wirksameFlaggen(R).has('abgelegt:a.tuer'));
  const r=PRUEFUNG.loesbar(R,KOMBI,START,ziel);assert.equal(r.loesbar,true);assert.deepEqual(r.sackgassen,[]);
});

/* ---- K24a ---- */
for(const[wer,aendere,meldung]of[
 ['akt_ende an einer Antwort als Text',R=>{R.b.orte.find(o=>o.id==='tsch').knoten.hallo.optionen[1].akt_ende='eins'},'b.tsch: Knoten hallo: Antwort Nr. 2: akt_ende muss eine ganze Zahl ab 1 sein'],
 ['akt_ende an einer Reaktion als 0',R=>{R.b.orte.find(o=>o.id==='klavier').reaktionen[1].akt_ende=0},'b.klavier: Reaktion pult: akt_ende muss eine ganze Zahl ab 1 sein'],
 ['nachFund ohne mit unbekanntem Gegenstand',R=>{R.a.orte[0].nachFund=[{hat:['schluessel'],ohne:['nix'],lines:['P|x']}]},'a.dose: nachFund: unbekannter Gegenstand nix'],
])test('prüfen: '+wer,()=>{const R=pultWelt();aendere(R);hat(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:katPult()}),meldung)});
test('prüfen: nachFund an einem Rätsel ist gültig',()=>{
  const R=pultWelt();R.b.orte.find(o=>o.id==='raetsel').nachFund=[{hat:['schluessel'],ohne:['stein'],lines:['P|x']}];
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:katPult()}),[]);
});

/* ---- K24b: Rätsel „Reihenfolge“ ---- */
const{reihenWelt}=require('./beispielwelt.js');
const reihIn=R=>R.b.orte[1].raetsel;
test('prüfen: ein gültiges Rätsel Reihenfolge ergibt keine Fehler',()=>{assert.deepEqual(PRUEFUNG.pruefen(reihenWelt(),KOMBI,START),[])});
for(const[wer,aendere,meldung]of[
 ['ohne Frage',R=>{delete reihIn(R).frage},'b.raetsel: reihenfolge braucht frage und falsch (Listen von Zeilen)'],
 ['ohne falsch',R=>{reihIn(R).falsch=[]},'b.raetsel: reihenfolge braucht frage und falsch (Listen von Zeilen)'],
 ['zwei Karten',R=>{reihIn(R).karten.pop()},'b.raetsel: reihenfolge braucht drei bis sechs Karten'],
 ['Karte doppelt',R=>{reihIn(R).karten[1].id='morgen';reihIn(R).karten[1].bild='img/karten/morgen.webp'},'b.raetsel: reihenfolge: Karte morgen doppelt'],
 ['Bild am falschen Ort',R=>{reihIn(R).karten[0].bild='img/morgen.webp'},'b.raetsel: reihenfolge: Karte morgen braucht bild img/karten/morgen.webp'],
 ['Karte ohne Text',R=>{reihIn(R).karten[2].text=''},'b.raetsel: reihenfolge: Karte abend braucht text (Bildbeschreibung)'],
 ['Frage ohne Sprecher',R=>{reihIn(R).frage=['Leg sie.']},'b.raetsel: Zeile ohne gültigen Sprecher: Leg sie.'],
 ['neben einer zweiten Art',R=>{reihIn(R).code='?'},'b.raetsel: Rätsel braucht genau eine Art'],
])test('prüfen: Reihenfolge '+wer,()=>{const R=reihenWelt();aendere(R);hat(PRUEFUNG.pruefen(R,KOMBI,START),meldung)});
test('Suchlauf: ein Rätsel Reihenfolge ist ein Zug',()=>{assert.equal(PRUEFUNG.loesbar(reihenWelt(),KOMBI,START,ziel).loesbar,true)});

/* ---- K26: gehörte Fassung (gehoertAls), Namen der Fassungen, Orchester nur bei Proben, Hören-Ort als Probe ---- */
const{katGehoert,gehoertWelt,probeWelt,PAUSE}=require('./beispielwelt.js');
const walzerIn=E=>E.katalog.melodien.walzer,hWalzer=R=>R.a.orte.find(o=>o.id==='h_walzer');
test('prüfen: gehörte Fassung, Instrumente mit Art, Selbst spielen und eine Probe in gültiger Form ergeben keine Fehler',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(gehoertWelt(),KOMBI,START,{katalog:katGehoert()}),[]);
  assert.deepEqual(PRUEFUNG.pruefen(probeWelt(),KOMBI,START,{katalog:katPult()}),[]);
  const R=probeWelt([]);hWalzer(R).probe.nicht=['ganz'];
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:katPult()}),[],'nicht allein genügt als Bedingung');
});
for(const[wer,aendere,meldung]of[
 ['gehoertAls ist keine Fassung',(R,E)=>{walzerIn(E).gehoertAls='geige'},'Katalog: Melodie walzer: gehoertAls geige ist keine Fassung'],
 ['gehoertAls als Zahl',(R,E)=>{walzerIn(E).gehoertAls=3},'Katalog: Melodie walzer: gehoertAls muss ein Text sein'],
 ['gehoertAls Orchester',(R,E)=>{walzerIn(E).gehoertAls='orchester';walzerIn(E).ausschnitt='stuecke/walzer/walzer-orchester'},'Katalog: Melodie walzer: gehoertAls darf nicht orchester sein (Orchester nur bei Proben und im Finale)'],
 ['gehoertAls ohne Datei in klang',(R,E)=>{walzerIn(E).gehoertAls='celesta'},'Katalog: Melodie walzer: gehoertAls celesta fehlt in klang'],
 ['ausschnitt ist nicht die gehörte Fassung',(R,E)=>{walzerIn(E).ausschnitt='stuecke/walzer/walzer-orchester'},'Katalog: Melodie walzer: ausschnitt muss die gehörte Fassung sein (stuecke/walzer/walzer-spieluhr)'],
 ['Hören-Ort spielt eine andere Fassung als gehoertAls',(R,E)=>{hWalzer(R).fassung='summen'},'a.h_walzer: spielt summen, im Notizbuch steht walzer aber als spieluhr (gehoertAls)'],
 ['kein Hören-Ort außerhalb einer Probe spielt gehoertAls',(R,E)=>{hWalzer(R).fassung='orchester';hWalzer(R).probe={wenn:['ganz'],pause:PAUSE.slice()}},'Katalog: Melodie walzer: kein Hören-Ort außerhalb einer Probe spielt spieluhr (gehoertAls)'],
 ['Orchester ohne Probe',(R,E)=>{hWalzer(R).fassung='orchester'},'a.h_walzer: Orchester nur bei einer Probe (probe)'],
 ['Orchester als Standardfassung ohne Probe',(R,E)=>{delete hWalzer(R).fassung},'a.h_walzer: Orchester nur bei einer Probe (probe)'],
 ['eine Probe, die die gehörte Fassung spielt, zählt nicht',(R,E)=>{hWalzer(R).probe={wenn:['ganz'],pause:PAUSE.slice()}},'Katalog: Melodie walzer: kein Hören-Ort außerhalb einer Probe spielt spieluhr (gehoertAls)'],
 ['Instrument ohne art',(R,E)=>{delete E.katalog.instrumente.triangel.art},'Katalog: Instrument triangel: art muss schlag oder melodie sein'],
 ['Instrument mit unbekannter art',(R,E)=>{E.katalog.instrumente.triangel.art='blasen'},'Katalog: Instrument triangel: art muss schlag oder melodie sein'],
 ['Schlagwerk mit lage',(R,E)=>{E.katalog.instrumente.triangel.lage=0},'Katalog: Instrument triangel: lage und umfang nur bei art melodie'],
 ['Melodieinstrument ohne lage',(R,E)=>{delete E.katalog.instrumente.glockenspiel.lage},'Katalog: Instrument glockenspiel: lage muss eine ganze Zahl von -3 bis 3 sein'],
 ['Melodieinstrument mit lage 4',(R,E)=>{E.katalog.instrumente.glockenspiel.lage=4},'Katalog: Instrument glockenspiel: lage muss eine ganze Zahl von -3 bis 3 sein'],
 ['Melodieinstrument ohne umfang',(R,E)=>{delete E.katalog.instrumente.glockenspiel.umfang},"Katalog: Instrument glockenspiel: umfang muss [tiefster, höchster Ton] sein"],
 ['umfang verkehrt herum',(R,E)=>{E.katalog.instrumente.glockenspiel.umfang=['c8','g5']},"Katalog: Instrument glockenspiel: umfang muss [tiefster, höchster Ton] sein"],
 ['umfang mit ungültigem Ton',(R,E)=>{E.katalog.instrumente.glockenspiel.umfang=['g5','h7']},"Katalog: Instrument glockenspiel: umfang muss [tiefster, höchster Ton] sein"],
 ['Melodie unter dem Umfang',(R,E)=>{E.katalog.instrumente.glockenspiel.lage=0},'Katalog: Instrument glockenspiel: Melodie marsch liegt mit lage 0 nicht im Umfang g5 bis c8'],
 ['Melodie über dem Umfang',(R,E)=>{E.katalog.instrumente.glockenspiel.umfang=['g5','e6']},'Katalog: Instrument glockenspiel: Melodie marsch liegt mit lage 1 nicht im Umfang g5 bis e6'],
 ['Kreuz zählt im Umfang',(R,E)=>{E.katalog.instrumente.glockenspiel.umfang=['g#5','c8']},'Katalog: Instrument glockenspiel: Melodie walzer liegt mit lage 1 nicht im Umfang g#5 bis c8'],
 ['Instrument ohne Bild und ohne ort',(R,E)=>{delete E.katalog.instrumente.klavier.ort},'Katalog: Instrument klavier: bild muss unter img/instrumente/ liegen'],
 ['Instrument mit ort ohne Punkt',(R,E)=>{E.katalog.instrumente.klavier.ort='klavier'},'Katalog: Instrument klavier: ort muss <raum>.<ort> sein'],
 ['Instrument an einem Ort, der es nicht spielt',(R,E)=>{E.katalog.instrumente.klavier.ort='b.hans'},'Katalog: Instrument klavier: am Ort b.hans ist es nicht spielbar'],
 ['spielbar ohne Melodieinstrument',(R,E)=>{R.b.orte.find(o=>o.id==='klavier').spielbar='triangel'},'b.klavier: spielbar triangel ist kein Melodieinstrument im Katalog'],
 ['spielbar mit unbekanntem Instrument',(R,E)=>{R.b.orte.find(o=>o.id==='klavier').spielbar='orgel'},'b.klavier: spielbar orgel ist kein Melodieinstrument im Katalog'],
 ['spielbar ohne spielsaetze',(R,E)=>{delete R.b.orte.find(o=>o.id==='klavier').spielsaetze},'b.klavier: spielbar braucht spielsaetze'],
 ['spielsaetze ohne spielbar',(R,E)=>{R.b.orte.find(o=>o.id==='hans').spielsaetze={}},'b.hans: spielsaetze nur mit spielbar'],
 ['spielbar an einer Figur',(R,E)=>{Object.assign(R.b.orte.find(o=>o.id==='hans'),{spielbar:'klavier',spielsaetze:{}})},'b.hans: spielbar nur bei ansehen'],
 ['Satz fehlt für eine Melodie',(R,E)=>{delete R.b.orte.find(o=>o.id==='klavier').spielsaetze.polka},'b.klavier: spielsaetze: Satz fehlt für polka'],
 ['Satz für eine unbekannte Melodie',(R,E)=>{R.b.orte.find(o=>o.id==='klavier').spielsaetze.tango=['T|Olé!']},'b.klavier: spielsaetze: unbekannte Melodie tango'],
 ['leerer Satz',(R,E)=>{R.b.orte.find(o=>o.id==='klavier').spielsaetze.polka=[]},'b.klavier: spielsaetze: polka braucht eine Liste von Zeilen'],
 ['Satz ohne Sprecher',(R,E)=>{R.b.orte.find(o=>o.id==='klavier').spielsaetze.polka=['Lustig!']},'b.klavier: Zeile ohne gültigen Sprecher: Lustig!'],
 ['ein Instrument mit ort als Fund',(R,E)=>{R.a.orte.push({id:'nuss',art:'versteck',x:3,y:3,cap:'N',lines:['E|Ein Nussknacker.'],lohn:{art:'instrument',id:'klavier'}})},'a.nuss: klavier steht an seinem Ort und wird nicht gefunden'],
])test('prüfen: '+wer,()=>{const R=gehoertWelt(),E={katalog:katGehoert()};aendere(R,E);hat(PRUEFUNG.pruefen(R,KOMBI,START,E),meldung)});
for(const[wer,aendere,meldung]of[
 ['Probe an einem Ort, der nicht hört',R=>{R.a.orte[0].probe={wenn:['ganz'],pause:PAUSE.slice()}},'a.dose: probe nur bei hoeren'],
 ['Probe als Text',R=>{hWalzer(R).probe='ja'},'a.h_walzer: probe muss ein Objekt mit wenn, nicht und pause sein'],
 ['Probe ohne pause',R=>{delete hWalzer(R).probe.pause},'a.h_walzer: probe braucht pause (Liste von Zeilen)'],
 ['Probe mit leerer pause',R=>{hWalzer(R).probe.pause=[]},'a.h_walzer: probe braucht pause (Liste von Zeilen)'],
 ['Pausen-Zeile ohne Sprecher',R=>{hWalzer(R).probe.pause=['Pause.']},'a.h_walzer: Zeile ohne gültigen Sprecher: Pause.'],
 ['Probe ohne Bedingung',R=>{hWalzer(R).probe.wenn=[]},'a.h_walzer: probe braucht eine Bedingung (wenn oder nicht)'],
 ['Probe mit wenn als Text',R=>{hWalzer(R).probe.wenn='ganz'},'a.h_walzer: probe: wenn muss eine Liste von Flaggen sein'],
 ['Probe mit unbekannter Flagge',R=>{hWalzer(R).probe.wenn=['gibts_nicht']},'a.h_walzer: unbekannte Flagge gibts_nicht'],
 ['Probe hängt am Versteck',R=>{R.a.orte.push({id:'nuss',art:'versteck',x:3,y:3,cap:'N',lines:['E|Ein Nussknacker.'],lohn:{art:'wissen',id:'w'}});hWalzer(R).probe.wenn=['nuss:a']},'a.h_walzer: Hauptweg darf nicht vom Versteck abhängen: nuss:a'],
])test('prüfen: '+wer,()=>{const R=probeWelt();aendere(R);hat(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:katPult()}),meldung)});
test('texte: die Pausen-Zeile einer Probe und die Sätze nach dem Spielen sind gesprochene Sätze',()=>{
  assert.ok(PRUEFUNG.texte(probeWelt().a).includes('Die Musiker stimmen gerade. Komm später wieder.'));
  assert.ok(PRUEFUNG.texte(gehoertWelt().b).includes('Eins, zwei, drei!'));
});
test('wirksameFlaggen: wenn und nicht einer Probe zählen zum Zustand',()=>{
  const R=probeWelt(['probe_an']);hWalzer(R).probe.nicht=['probe_aus'];
  const w=PRUEFUNG.wirksameFlaggen(R);assert.ok(w.has('probe_an')&&w.has('probe_aus'));
  assert.ok(!PRUEFUNG.wirksameFlaggen(pultWelt()).has('probe_an'));
});
test('Suchlauf: ein Stück aus einer Probe bleibt erreichbar, wenn die Probe spielen kann; spielt sie nie, ist das Rätsel nicht lösbar und der Ort nie erreicht',()=>{
  const ziel=z=>z.blaetter.includes('p1');
  const r=PRUEFUNG.loesbar(probeWelt(['ganz']),KOMBI,START,ziel);
  assert.equal(r.loesbar,true);assert.deepEqual(r.sackgassen,[]);assert.deepEqual(r.nie,[]);
  const nie=PRUEFUNG.loesbar(probeWelt(['benannt']),KOMBI,START,ziel); // benannt kommt erst nach dem Pult, das den Walzer braucht
  assert.equal(nie.loesbar,false);assert.ok(nie.nie.includes('a.h_walzer'),nie.nie.join(','));
  const frei=probeWelt(['benannt']);frei.a.orte.find(o=>o.id==='h_polka').probe={wenn:['benannt'],pause:PAUSE.slice()};hWalzer(frei).probe={wenn:['ganz'],pause:PAUSE.slice()};
  const p=PRUEFUNG.loesbar(frei,KOMBI,START,ziel);
  assert.equal(p.loesbar,true);assert.ok(!p.nie.includes('a.h_polka'),'nach dem Ziel spielt auch die Polka-Probe');
});

/* ---- K27: Melodieinstrumente bekommt das Kind von Menschen; Knoten mit takt und zeigt ---- */
const tschIn=R=>R.b.orte.find(o=>o.id==='tsch');
const schenkWelt=()=>{const R=gehoertWelt(),k=tschIn(R).knoten;
  k.fund.optionen[0].setzt=['gezeigt','instrument:glockenspiel'];Object.assign(k.fund,{zeigt:'notizbuch:instrumente',takt:{melodie:'walzer',fassung:'spieluhr'}});return R};
test('prüfen: ein Gespräch schenkt ein Melodieinstrument, ein Knoten mit takt und zeigt ist gültig',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(schenkWelt(),KOMBI,START,{katalog:katGehoert()}),[]);
});
for(const[wer,aendere,meldung]of[
 ['Melodieinstrument aus einem Versteck',R=>{R.a.orte.push({id:'nuss',art:'versteck',x:3,y:3,cap:'N',lines:['E|Ein Nussknacker.'],lohn:{art:'instrument',id:'glockenspiel'}})},'a.nuss: das Melodieinstrument glockenspiel schenkt ein Mensch (Gespräch), kein Versteck'],
 ['Antwort schenkt ein unbekanntes Instrument',R=>{tschIn(R).knoten.fund.optionen[0].setzt=['gezeigt','instrument:geige']},'b.tsch: Antwort setzt instrument:geige, das Instrument gibt es nicht im Katalog'],
 ['Antwort schenkt das Klavier, das an seinem Ort bleibt',R=>{tschIn(R).knoten.fund.optionen[0].setzt=['gezeigt','instrument:klavier']},'b.tsch: klavier steht an seinem Ort und wird nicht verschenkt'],
 ['zeigt mit unbekanntem Ziel',R=>{tschIn(R).knoten.fund.zeigt='karte'},"b.tsch: Knoten fund: zeigt kennt nur tasche und notizbuch:instrumente"],
 ['takt ohne fassung',R=>{delete tschIn(R).knoten.fund.takt.fassung},'b.tsch: Knoten fund: takt braucht melodie und fassung'],
 ['takt als Text',R=>{tschIn(R).knoten.fund.takt='walzer'},'b.tsch: Knoten fund: takt braucht melodie und fassung'],
 ['takt mit unbekannter Melodie',R=>{tschIn(R).knoten.fund.takt.melodie='tango'},'b.tsch: Knoten fund: takt nennt unbekannte Melodie tango'],
 ['takt mit einer Fassung, die die Melodie nicht hat',R=>{tschIn(R).knoten.fund.takt.fassung='drehorgel'},'b.tsch: Knoten fund: takt: fassung drehorgel gibt es für walzer nicht (klang)'],
])test('prüfen: '+wer,()=>{const R=schenkWelt();aendere(R);hat(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:katGehoert()}),meldung)});
test('prüfen: ein Instrument steht in keiner Bedingung außer im nicht eines start-Eintrags (das Geschenk kommt nur einmal); dort zählt es nicht zum Zustand',()=>{
  const R=schenkWelt(),t=tschIn(R);t.start.unshift({nicht:['instrument:glockenspiel'],knoten:'fund'});
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:katGehoert()}),[]);
  assert.ok(!PRUEFUNG.wirksameFlaggen(R).has('instrument:glockenspiel'),'ein Instrument lenkt keinen Zug des Hauptwegs');
  for(const aendere of[R=>{tschIn(R).knoten.hallo.optionen[0].braucht=['ganz','instrument:glockenspiel']},R=>{tschIn(R).start.unshift({wenn:['instrument:glockenspiel'],knoten:'fund'})},
    R=>{R.b.orte.find(o=>o.id==='pult').zeige={nicht:['instrument:glockenspiel']}}]){
    const S=schenkWelt();aendere(S);hat(PRUEFUNG.pruefen(S,KOMBI,START,{katalog:katGehoert()}),'Hauptweg darf nicht vom Instrument abhängen: instrument:glockenspiel')}
});

/* ---- K28: Tür mit Aktende, Probe beim Betreten, Suchlauf mit eintritt-Kette ---- */
const{aktWelt}=require('./beispielwelt.js');
test('prüfen: eine Tür mit akt_ende und Übergang und eine Probe beim Betreten sind gültig; die Zeilen des Übergangs werden gesprochen',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(aktWelt(),KOMBI,START,{katalog:katPult()}),[]);
  assert.ok(PRUEFUNG.texte(aktWelt().a).includes('Der erste Akt ist geschafft.'));
});
for(const[wer,aendere,meldung]of[
 ['akt_ende an einem Ort, der kein Ausgang ist',R=>{R.a.orte[0].akt_ende=1},'a.dose: akt_ende nur an einem Ausgang'],
 ['akt_ende 0',R=>{R.a.orte[1].akt_ende=0},'a.tuer: akt_ende muss eine ganze Zahl ab 1 sein'],
 ['uebergang ohne akt_ende',R=>{delete R.a.orte[1].akt_ende},'a.tuer: uebergang nur mit akt_ende'],
 ['uebergang ohne Sprecher',R=>{R.a.orte[1].uebergang=['Geschafft.']},'a.tuer: Zeile ohne gültigen Sprecher: Geschafft.'],
 ['eintritt auf einen Ausgang',R=>{R.b.eintritt[0].ort='tor'},'b: eintritt Nr. 1: Ort tor muss gespraech, ansehen, figur oder hoeren sein'],
])test('prüfen: '+wer,()=>{const R=aktWelt();aendere(R);hat(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:katPult()}),meldung)});
test('Suchlauf: nach einer Probe beim Betreten folgt das Gespräch der nächsten eintritt-Regel; der Auftrag ist erreichbar',()=>{
  const R=aktWelt();R.a.orte[0].flagge='ganz';
  const r=PRUEFUNG.loesbar(R,KOMBI,START,z=>z.flaggen.auftrag===true);
  assert.equal(r.loesbar,true);assert.deepEqual(r.sackgassen,[]);
  assert.ok(!r.nie.includes('b.chef'),'das Gespräch nach der Probe ist erreicht');
});

/* ---- K28b: Dirigentenpult, Klangstäbe, vorspiel, großes Instrument ---- */
const{dirigentWelt,stabWelt}=require('./beispielwelt.js');
const dirIn=R=>R.b.orte.find(o=>o.id==='dir').raetsel;
test('prüfen: Dirigentenpult und Klangstäbe in gültiger Form; ihre Zeilen werden gesprochen',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(dirigentWelt(),KOMBI,START,{katalog:katPult()}),[]);
  assert.deepEqual(PRUEFUNG.pruefen(stabWelt(),KOMBI,START),[]);
  const t=PRUEFUNG.texte(dirigentWelt().b);for(const x of['Leise und schnell!','Genau so!','Schneller!','Leiser!'])assert.ok(t.includes(x),x);
});
for(const[wer,aendere,meldung]of[
 ['dirigieren ohne fassung',R=>{delete dirIn(R).fassung},'b.dir: dirigieren braucht fassung'],
 ['dirigieren mit zwei Stufen',R=>{dirIn(R).regler.tempo=['langsam','schnell']},'b.dir: dirigieren braucht regler tempo und laut mit mindestens drei Stufen'],
 ['Start außerhalb der Stufen',R=>{dirIn(R).start.laut=3},'b.dir: dirigieren: start braucht tempo und laut innerhalb der Stufen'],
 ['ohne Durchgänge',R=>{dirIn(R).durchgaenge=[]},'b.dir: dirigieren braucht durchgaenge'],
 ['Durchgang ohne geschafft',R=>{delete dirIn(R).durchgaenge[1].geschafft},'b.dir: dirigieren: Durchgang 2: braucht auftrag und geschafft'],
 ['Ziel verkehrt',R=>{dirIn(R).durchgaenge[0].ziel.tempo=[2,1]},'b.dir: dirigieren: Durchgang 1: ziel braucht tempo und laut'],
 ['Ziel außerhalb',R=>{dirIn(R).durchgaenge[0].ziel.laut=[0,3]},'b.dir: dirigieren: Durchgang 1: ziel braucht tempo und laut'],
 ['Start im ersten Ziel',R=>{dirIn(R).start={tempo:2,laut:0}},'b.dir: dirigieren: Durchgang 1: der Start liegt schon im Ziel'],
 ['Rückmeldung fehlt',R=>{delete dirIn(R).rueckmeldung.laut.zu_laut},'b.dir: dirigieren braucht rueckmeldung'],
 ['Rückmeldung ohne Sprecher',R=>{dirIn(R).rueckmeldung.tempo.zu_langsam=['Schneller!']},'b.dir: Zeile ohne gültigen Sprecher: Schneller!'],
 ['unbekannte Melodie',R=>{dirIn(R).dirigieren='tango'},'b.dir: dirigieren nennt unbekannte Melodie tango'],
 ['Fassung, die die Melodie nicht hat',R=>{dirIn(R).fassung='orchester'},'b.dir: dirigieren: fassung orchester gibt es für walzer nicht (klang)'],
])test('prüfen: '+wer,()=>{const R=dirigentWelt();aendere(R);hat(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:katPult()}),meldung)});
const stabIn=R=>R.b.orte[1].raetsel;
for(const[wer,aendere,meldung]of[
 ['Stab mit ungültigem Ton',R=>{stabIn(R).karten[0].ton='h6'},'b.raetsel: reihenfolge: Karte s1 hat einen ungültigen Ton h6'],
 ['Stab mit falschem Klang',R=>{stabIn(R).karten[1].klang='audio/spiel/glockenspiel/f#6.mp3'},'b.raetsel: reihenfolge: Karte s2 braucht klang audio/spiel/glockenspiel/fis6.mp3'],
 ['Stab ohne Länge',R=>{delete stabIn(R).karten[2].laenge},'b.raetsel: reihenfolge: Karte s3 braucht eine Länge'],
 ['Stäbe nicht von tief nach hoch',R=>{const k=stabIn(R).karten;[k[0].ton,k[0].klang]=['c#7','audio/spiel/glockenspiel/cis7.mp3']},'b.raetsel: reihenfolge: die Stäbe müssen von tief nach hoch liegen'],
 ['ein höherer Stab ist länger',R=>{stabIn(R).karten[2].laenge=12},'b.raetsel: reihenfolge: ein höherer Stab muss kürzer sein'],
 ['Stäbe ohne Instrument',R=>{delete stabIn(R).instrument},'b.raetsel: reihenfolge mit Tönen braucht instrument'],
 ['gemischt Stab und Bild',R=>{const k=stabIn(R).karten[0];delete k.ton;k.bild='img/karten/s1.webp'},'b.raetsel: reihenfolge: entweder alle Karten mit ton oder keine'],
])test('prüfen: '+wer,()=>{const R=stabWelt();aendere(R);hat(PRUEFUNG.pruefen(R,KOMBI,START),meldung)});
test('prüfen: vorspiel an einem Knoten und ein großes Instrument',()=>{
  const R=gehoertWelt(),K=katGehoert();R.b.orte.find(o=>o.id==='tsch').knoten.hallo.vorspiel={instrument:'glockenspiel',melodie:'walzer'};K.instrumente.glockenspiel.gross=true;
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:K}),[]);
  const T=tschIn(R).knoten.hallo;
  for(const[aendere,meldung]of[[()=>{T.vorspiel={instrument:'glockenspiel'}},'b.tsch: Knoten hallo: vorspiel braucht instrument und melodie'],
    [()=>{T.vorspiel={instrument:'triangel',melodie:'walzer'}},'b.tsch: Knoten hallo: vorspiel triangel ist kein Melodieinstrument im Katalog'],
    [()=>{T.vorspiel={instrument:'glockenspiel',melodie:'tango'}},'b.tsch: Knoten hallo: vorspiel nennt unbekannte Melodie tango'],
    [()=>{K.instrumente.glockenspiel.gross='ja'},'Katalog: Instrument glockenspiel: gross ist true oder fehlt']]){
    const alt=JSON.stringify([T.vorspiel,K.instrumente.glockenspiel.gross]);aendere();hat(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:K}),meldung);
    [T.vorspiel,K.instrumente.glockenspiel.gross]=JSON.parse(alt)}
});

/* ---- K28c: Zuordnen, Auswahl mit Klängen ---- */
const{zuordWelt}=require('./beispielwelt.js');
const zuIn=R=>R.b.orte.find(o=>o.id==='zu').raetsel;
test('prüfen: ein Rätsel Zuordnen und eine Auswahl mit Klängen in gültiger Form; die Zeilen werden gesprochen',()=>{
  const R=zuordWelt();R.b.orte[1].raetsel={choice:'Was hörst du?',a:['Marsch','Walzer'],klaenge:[{melodie:'walzer',fassung:'klavier'}]};
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:katGehoert()}),[]);
  assert.ok(PRUEFUNG.texte(zuordWelt().b).includes('Welche Musik passt wozu?'));
});
for(const[wer,aendere,meldung]of[
 ['zu wenige Paare',R=>{zuIn(R).paare.pop();zuIn(R).antworten.pop()},'b.zu: zuordnen braucht drei bis sechs Paare'],
 ['eine Antwort zu viel',R=>{zuIn(R).antworten.push({id:'x',text:'x'})},'b.zu: zuordnen braucht so viele Antworten wie Paare'],
 ['Paar passt zu keiner Antwort',R=>{zuIn(R).paare[0].passt='nix'},'b.zu: zuordnen: Paar wald passt zu keiner Antwort'],
 ['zwei Paare zur selben Antwort',R=>{zuIn(R).paare[1].passt='leise'},'b.zu: zuordnen: jede Antwort passt zu genau einem Paar'],
 ['Paar doppelt',R=>{zuIn(R).paare[1].id='wald'},'b.zu: zuordnen: Paar wald doppelt'],
 ['Paar ohne Text',R=>{zuIn(R).paare[2].text=''},'b.zu: zuordnen: Paar garten braucht text'],
 ['Paar mit falschem Bild',R=>{zuIn(R).paare[0].bild='img/wald.webp'},'b.zu: zuordnen: Paar wald braucht bild img/karten/wald.webp'],
 ['vorspiel ohne Melodie',R=>{zuIn(R).paare[0].vorspiel={instrument:'glockenspiel'}},'b.zu: zuordnen: Paar wald: vorspiel braucht instrument und melodie'],
 ['vorspiel mit Schlagwerk',R=>{zuIn(R).paare[0].vorspiel={instrument:'triangel',melodie:'walzer'}},'b.zu: zuordnen: Paar wald: vorspiel triangel ist kein Melodieinstrument im Katalog'],
 ['ohne frage',R=>{delete zuIn(R).frage},'b.zu: zuordnen braucht frage und falsch'],
 ['falsch ohne Sprecher',R=>{zuIn(R).falsch=['Nein.']},'b.zu: Zeile ohne gültigen Sprecher: Nein.'],
 ['Klänge mit unbekannter Melodie',R=>{R.b.orte[1].raetsel={choice:'?',a:['x','y'],klaenge:[{melodie:'tango',fassung:'klavier'}]}},'b.raetsel: klaenge nennt unbekannte Melodie tango'],
 ['Klänge mit fehlender Fassung',R=>{R.b.orte[1].raetsel={choice:'?',a:['x','y'],klaenge:[{melodie:'walzer',fassung:'drehorgel'}]}},'b.raetsel: klaenge: fassung drehorgel gibt es für walzer nicht (klang)'],
])test('prüfen: '+wer,()=>{const R=zuordWelt();aendere(R);hat(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:katGehoert()}),meldung)});
test('prüfen: zwei Orte an derselben Stelle, die nie zugleich sichtbar sind (zeige), dürfen dieselbe Fläche haben',()=>{
  const R=welt();R.b.orte.push({id:'vor',art:'ansehen',x:60,y:60,cap:'Vorher',zeige:{nicht:['offen']},flaeche:[[50,50,70,70]],lines:['E|Vorher.']},
    {id:'nach',art:'ansehen',x:60,y:60,cap:'Nachher',zeige:{wenn:['offen']},flaeche:[[50,50,70,70]],lines:['E|Nachher.']});
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[]);
  delete R.b.orte.find(o=>o.id==='nach').zeige;hat(PRUEFUNG.pruefen(R,KOMBI,START),'b: die Flächen von nach und vor überdecken sich');
});

/* ---- K28d: gesperrte Stationen ---- */
const karteMit=s=>({stationen:{a:{name:'A',x:1,y:1,einstieg:['a','start']},b:Object.assign({name:'B',x:2,y:2},s)},wege:[['a','b',[]]],raumStation:{a:'a',b:'a'}});
test('prüfen: eine gesperrte Station mit Auskunft und zeige ist gültig, ohne einstieg',()=>{
  const R=welt();R.a.orte[0].flagge='offen2';
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{karte:karteMit({zeige:{wenn:['offen2']},gesperrt:'E|Kommt noch.'})}),[]);
  hat(PRUEFUNG.pruefen(R,KOMBI,START,{karte:karteMit({gesperrt:'Kommt noch.'})}),'Karte: Station b: gesperrt muss eine Zeile mit Sprecher sein');
  hat(PRUEFUNG.pruefen(R,KOMBI,START,{karte:karteMit({gesperrt:'E|x',einstieg:['a','start']})}),'Karte: Station b: eine gesperrte Station hat keinen einstieg');
  hat(PRUEFUNG.pruefen(R,KOMBI,START,{karte:karteMit({zeige:{wenn:'x'},gesperrt:'E|x'})}),'Karte: Station b: zeige muss wenn und nicht als Listen von Flaggen haben');
  hat(PRUEFUNG.pruefen(R,KOMBI,START,{karte:karteMit({})}),'Karte: Station b: einstieg');
});
test('prüfen: zwei Orte mit zeige, die zugleich sichtbar sein können, dürfen sich die Fläche nicht teilen',()=>{
  const R=welt();R.b.orte.push({id:'vor',art:'ansehen',x:60,y:60,cap:'Vorher',zeige:{nicht:['offen']},flaeche:[[50,50,70,70]],lines:['E|Vorher.']},
    {id:'nach',art:'ansehen',x:60,y:60,cap:'Nachher',zeige:{wenn:['nacht'],nicht:['tag']},flaeche:[[50,50,70,70]],lines:['E|Nachher.']});
  R.a.orte[0].flagge='nacht';R.a.orte[1].flagge='tag';
  hat(PRUEFUNG.pruefen(R,KOMBI,START),'b: die Flächen von nach und vor überdecken sich');
});

/* ---- K29: Station mit braucht ---- */
test('prüfen: eine Station mit braucht braucht einen Sperrgrund und bekannte Flaggen; braucht zählt zum Zustand des Suchlaufs',()=>{
  const R=welt(),K=s=>({stationen:{a:{name:'A',x:1,y:1,einstieg:['a','start']},b:Object.assign({name:'B',x:2,y:2,einstieg:['b','tuer']},s)},wege:[['a','b',[]]],raumStation:{a:'a',b:'b'}});
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{karte:K({braucht:['offen'],sperrgrund:'E|Erst später.'})}),[]);
  hat(PRUEFUNG.pruefen(R,KOMBI,START,{karte:K({braucht:['offen']})}),'Karte: Station b: braucht einen sperrgrund (Zeile mit Sprecher)');
  hat(PRUEFUNG.pruefen(R,KOMBI,START,{karte:K({braucht:'offen',sperrgrund:'E|x'})}),'Karte: Station b: braucht muss eine Liste von Flaggen sein');
  hat(PRUEFUNG.pruefen(R,KOMBI,START,{karte:K({braucht:['gibts_nicht'],sperrgrund:'E|x'})}),'Karte: Station b: unbekannte Flagge gibts_nicht');
  const r=PRUEFUNG.loesbar(R,KOMBI,START,z=>z.raum==='b'&&z.flaggen.offen===true,{karte:K({braucht:['offen'],sperrgrund:'E|x'})});
  assert.equal(r.loesbar,true,'der Suchlauf unterscheidet vor und nach offen');
});
test('loesbar: mit alle:true liefert der Suchlauf alle erreichten Zustände',()=>{
  const r=PRUEFUNG.loesbar(welt(),KOMBI,START,z=>z.raum==='b',{alle:true});
  assert.ok(Array.isArray(r.alle)&&r.alle.length===r.zustaende);assert.ok(r.alle.some(z=>z.raum==='b'));
});

/* ---- K29 B3: Zeilen weiter eines Raums ---- */
test('prüfen: weiter eines Raums sind drei Zeilen von Pip; sie werden gesprochen',()=>{
  const R=welt();R.a.weiter=['P|Hier bist du fertig.','P|Es geht in A weiter.','P|Geh nach A.'];
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[]);assert.ok(PRUEFUNG.texte(R.a).includes('Geh nach A.'));
  R.a.weiter=['P|x','P|y'];hat(PRUEFUNG.pruefen(R,KOMBI,START),'a: weiter braucht drei Zeilen von Pip');
  R.a.weiter=['P|x','E|y','P|z'];hat(PRUEFUNG.pruefen(R,KOMBI,START),'a: weiter braucht drei Zeilen von Pip');
});
test('loesbar: der Suchlauf kann bei einem Spielstand beginnen (zum Beispiel am Anfang eines Akts)',()=>{
  const R=welt(),z=require('../welt.js').neu(R,START);z.tasche=['schluessel'];
  const r=PRUEFUNG.loesbar(R,KOMBI,z,y=>y.raum==='b');assert.equal(r.loesbar,true);
  assert.deepEqual(z.tasche,['schluessel'],'der Stand selbst bleibt unverändert');
});
test('loesbar: eine Flagge, die nur eine Station liest (braucht), zählt zum Zustand; sonst fände der Suchlauf den Weg nicht',()=>{
  const R=welt();R.a.orte=[{id:'schild',art:'ansehen',x:20,y:50,cap:'Schild',flagge:'frei',lines:['E|Ein Schild.']},{id:'weg',art:'ausgang',x:90,y:50,cap:'Stadt',ziel:'karte',fuehrt:'Stadt'}];
  const K={stationen:{a:{name:'A',x:1,y:1,einstieg:['a','start']},b:{name:'B',x:2,y:2,einstieg:['b','tuer'],braucht:['frei'],sperrgrund:'E|Erst später.'}},wege:[['a','b',[]]],raumStation:{a:'a',b:'b'}};
  assert.equal(PRUEFUNG.loesbar(R,KOMBI,START,z=>z.raum==='b',{karte:K}).loesbar,true);
});

/* ---- K29 Zusatz: Akte mit Titel und Ausblick, Zahl der Blätter im ganzen Spiel ---- */
const akteOk=()=>[{akt:1,titel:'Eins',ziel:z=>true,freigegeben:true,ausblick:['E|Bald geht es weiter.']},{akt:2,titel:'Zwei',ziel:z=>true,freigegeben:false,ausblick:['E|Mehr kommt noch.','P|Ich freu mich!']}];
test('prüfen: Akte mit Titel, Ziel, Freigabe und Ausblick und die Zahl der Blätter sind gültig',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(welt(),KOMBI,START,{akte:akteOk(),blaetterGesamt:8}),[]);
});
for(const[wer,aendere,meldung]of[
 ['Akt ohne Titel',(A,E)=>{A[0].titel=''},'Akte: Akt 1: titel fehlt'],
 ['Akt ohne Ziel',(A,E)=>{delete A[1].ziel},'Akte: Akt 2: ziel muss eine Funktion sein'],
 ['Nummern nicht fortlaufend',(A,E)=>{A[1].akt=3},'Akte: Akt Nr. 2 muss akt 2 haben'],
 ['Ausblick zu lang',(A,E)=>{A[0].ausblick=['E|a','E|b','E|c']},'Akte: Akt 1: ausblick braucht ein bis zwei Zeilen'],
 ['Ausblick ohne Sprecher',(A,E)=>{A[0].ausblick=['Bald.']},'Akte: Akt 1: Zeile ohne gültigen Sprecher: Bald.'],
 ['freigegeben nach einem gesperrten Akt',(A,E)=>{A[0].freigegeben=false;A[1].freigegeben=true},'Akte: Akt 2 ist freigegeben, Akt 1 aber nicht'],
 ['Blätter keine Zahl',(A,E)=>{E.blaetterGesamt='acht'},'Akte: blaetterGesamt muss eine ganze Zahl ab 1 sein'],
])test('prüfen: '+wer,()=>{const A=akteOk(),E={akte:A,blaetterGesamt:8};aendere(A,E);hat(PRUEFUNG.pruefen(welt(),KOMBI,START,E),meldung)});

/* ---- K30: bilder eines Raums ---- */
test('prüfen: bilder eines Raums sind Zeilen mit Bild unter img/szenen/ und bekannten Flaggen',()=>{
  const R=welt();R.b.bilder=[{wenn:['offen'],bild:'img/szenen/b-probe.jpg'}];
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[]);
  R.b.bilder=[{wenn:['offen'],bild:'b.png'}];hat(PRUEFUNG.pruefen(R,KOMBI,START),'b: bilder Nr. 1: bild muss unter img/szenen/ liegen und auf .jpg enden');
  R.b.bilder=[{bild:'img/szenen/b.jpg'}];hat(PRUEFUNG.pruefen(R,KOMBI,START),'b: bilder Nr. 1: braucht wenn oder nicht');
  R.b.bilder=[{wenn:['gibtsnicht'],bild:'img/szenen/b.jpg'}];hat(PRUEFUNG.pruefen(R,KOMBI,START),'b: bilder Nr. 1: unbekannte Flagge gibtsnicht');
  R.b.bilder='x';hat(PRUEFUNG.pruefen(R,KOMBI,START),'b: bilder muss eine Liste sein');
});

/* ---- K30b: vorläufige Melodie ohne Noten ---- */
/* ---- Plakat: bildfolge (Raumzustand und Ort) und einrollen (Ort) ---- */
const FOLGE=()=>({bild:'img/anim/plakat-ecke-theater.webp',bilder:8,px:[750,451.67,44,44],folge:[0,1,0,1,0],takt:160,pause:2200});
test('prüfen: bildfolge an einem Raumzustand und an einem Ort, einrollen an einem Gegenstand sind gültig',()=>{
  const R=welt();R.b.bilder=[{wenn:['offen'],bild:'img/szenen/b-probe.jpg',bildfolge:FOLGE()}];
  R.a.orte[0].einrollen={px:[440,146,400,510],fetzen:[645,408]};
  R.b.orte[3].bildfolge={bild:'img/anim/pip-fetzen.webp',bilder:8,folge:[0,1,2,3,4,5,6,7],takt:125,pause:0};
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[]);
});
for(const[wer,aendere,meldung]of[
 ['Raumzustand ohne px',R=>{delete R.b.bilder[0].bildfolge.px},'b: bilder Nr. 1: bildfolge am Raumbild braucht px'],
 ['Bild nicht unter img/anim',R=>{R.b.bilder[0].bildfolge.bild='img/szenen/x.webp'},'b: bilder Nr. 1: bildfolge: bild muss unter img/anim/ liegen und auf .webp enden'],
 ['bilder keine Zahl',R=>{R.b.bilder[0].bildfolge.bilder='8'},'b: bilder Nr. 1: bildfolge: bilder muss eine ganze Zahl von 2 bis 64 sein'],
 ['folge über das Ende',R=>{R.b.bilder[0].bildfolge.folge=[0,8]},'b: bilder Nr. 1: bildfolge: folge muss eine Liste von Bildnummern von 0 bis bilder-1 sein'],
 ['folge leer',R=>{R.b.bilder[0].bildfolge.folge=[]},'b: bilder Nr. 1: bildfolge: folge muss eine Liste von Bildnummern von 0 bis bilder-1 sein'],
 ['takt zu klein',R=>{R.b.bilder[0].bildfolge.takt=5},'b: bilder Nr. 1: bildfolge: takt muss eine ganze Zahl von 40 bis 2000 sein (Millisekunden je Bild)'],
 ['pause negativ',R=>{R.b.bilder[0].bildfolge.pause=-1},'b: bilder Nr. 1: bildfolge: pause muss eine ganze Zahl von 0 bis 20000 sein (Millisekunden)'],
 ['px mit drei Zahlen',R=>{R.b.bilder[0].bildfolge.px=[1,2,3]},'b: bilder Nr. 1: bildfolge: px muss [links, oben, Breite, Höhe] sein (Breite und Höhe größer 0)'],
 ['Ort: Bild fehlt',R=>{R.b.orte[3].bildfolge=FOLGE();delete R.b.orte[3].bildfolge.bild},'b.tor: bildfolge: bild muss unter img/anim/ liegen und auf .webp enden'],
 ['einrollen ohne fetzen',R=>{R.a.orte[0].einrollen={px:[1,2,3,4]}},'a.dose: einrollen braucht px [links, oben, Breite, Höhe] und fetzen [x, y] innerhalb von px'],
 ['fetzen außerhalb',R=>{R.a.orte[0].einrollen={px:[440,146,400,510],fetzen:[100,100]}},'a.dose: einrollen braucht px [links, oben, Breite, Höhe] und fetzen [x, y] innerhalb von px'],
 ['einrollen an einer Figur',R=>{R.b.orte[3].einrollen={px:[440,146,400,510],fetzen:[645,408]}},'b.tor: einrollen nur an einem Gegenstand'],
]){test('prüfen: Plakat-Felder: '+wer,()=>{const R=welt();R.b.bilder=[{wenn:['offen'],bild:'img/szenen/b-probe.jpg',bildfolge:FOLGE()}];aendere(R);hat(PRUEFUNG.pruefen(R,KOMBI,START),meldung)})}
test('prüfen: eine vorläufige Melodie (vorlaeufig:true) braucht nur Namen und Fundort; Noten, Takt und Klänge kommen später',()=>{
  const k=katOk();k.melodien.schnee={name:'Schneeflockenwalzer',fundort:'aus der Werkstatt',vorlaeufig:true,ohneBlatt:true,aehnlich:[]};
  assert.deepEqual(PRUEFUNG.pruefen(hoerWelt(),KOMBI,START,{katalog:k}),[]);
  k.melodien.schnee.vorlaeufig='ja';hat(PRUEFUNG.pruefen(hoerWelt(),KOMBI,START,{katalog:k}),'Katalog: Melodie schnee: vorlaeufig muss true sein oder fehlen');
  k.melodien.schnee.vorlaeufig=true;k.melodien.schnee.ohneBlatt=1;hat(PRUEFUNG.pruefen(hoerWelt(),KOMBI,START,{katalog:k}),'Katalog: Melodie schnee: ohneBlatt muss true sein oder fehlen');
});
test('prüfen: eine Melodie ohne Blatt (ohneBlatt:true) mit Noten braucht weder ausschnitt noch summen; Takt und Noten werden geprüft',()=>{
  const k=katOk();k.melodien.schnee={name:'Schneeflockenwalzer',fundort:'aus der Werkstatt',ohneBlatt:true,takt:'3/2',noten:[['g5',2],['g5',1],['e5',1],['g5',8]],aehnlich:[]};
  assert.deepEqual(PRUEFUNG.pruefen(hoerWelt(),KOMBI,START,{katalog:k}),[]);
  k.melodien.schnee.takt='3';hat(PRUEFUNG.pruefen(hoerWelt(),KOMBI,START,{katalog:k}),'Katalog: Melodie schnee: takt muss wie 4/4 aussehen');
  k.melodien.schnee.takt='3/2';k.melodien.schnee.noten=[['g5',12],['e5',6],['g5',6],['b4',12]];assert.deepEqual(PRUEFUNG.pruefen(hoerWelt(),KOMBI,START,{katalog:k}),[],'punktierte Ganze im 3/2 ohne Notenbild');
  delete k.melodien.schnee.ohneBlatt;const f=PRUEFUNG.pruefen(hoerWelt(),KOMBI,START,{katalog:k});hat(f,'Katalog: Melodie schnee: ausschnitt fehlt');hat(f,'Katalog: Melodie schnee: Note 1 hat eine ungültige Dauer 12');
});

/* ---- K30: im Ballettsaal spielt nur das Klavier, Orchester nur an Orchester-Orten ---- */

/* ---- K31: Hören-Ort mit vorläufiger Melodie ---- */
test('prüfen: ein Hören-Ort mit vorläufiger Melodie nennt eine bekannte Fassung; der Klang kommt mit der Melodie',()=>{
  const k=katOk();k.melodien.tanz={name:'Tanz',fundort:'aus der Teestube',vorlaeufig:true,aehnlich:[]};
  const R=hoerWelt();R.a.orte.push({id:'teedose',art:'hoeren',x:20,y:50,cap:'Spieluhr',melodie:'tanz',fassung:'spieluhr',lines:['E|Eine Spieluhr spielt.']});
  const dose=R.a.orte.find(o=>o.id==='teedose');
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:k}),[]);
  dose.fassung='hafen';assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:k}),[]);
  dose.fassung='kazoo';hat(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:k}),'a.teedose: fassung kazoo ist keine Fassung');
  dose.fassung='hafen';delete k.melodien.tanz.vorlaeufig;hat(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:k}),'a.teedose: fassung hafen gibt es für tanz nicht (klang)');
});

/* ---- K31: Suchlauf je Akt (halt) ---- */
test('Suchlauf: an einem Stand mit halt endet der Suchlauf (Ende eines Akts); der Stand selbst zählt, weiter geht es nicht',()=>{
  const R=welt();
  const voll=PRUEFUNG.loesbar(R,KOMBI,START,imB,{max:1000,alle:true});
  const r=PRUEFUNG.loesbar(R,KOMBI,START,imB,{max:1000,alle:true,halt:imB});
  assert.equal(r.loesbar,true);assert.ok(r.zustaende<voll.zustaende,'hinter b geht es nicht weiter');
  assert.ok(r.alle.some(imB));assert.ok(r.nie.includes('b.raetsel'),'in b wird nichts mehr ausgelöst');
  assert.throws(()=>PRUEFUNG.loesbar(R,KOMBI,START,imB,{halt:true}),/halt muss eine Funktion sein/);
});

/* ---- K31: im Ballettsaal spielt nur das Klavier, Orchester nur an Orchester-Orten ---- */
const musikWelt=()=>{const R=hoerWelt();Object.assign(orgelIn(R),{fassung:'klavier'});return R};
const katMusik=()=>{const k=katOk();k.melodien.marsch.klang=Object.fromEntries(['klavier','drehorgel','spieluhr','orchester','streicher','floeten'].map(f=>[f,'audio/stuecke/marsch/marsch-'+f+'.mp3']));return k};
const pm=R=>PRUEFUNG.pruefen(R,KOMBI,START,{katalog:katMusik()});
test("prüfen: musik am Raum ist 'orchester' oder 'klavier'; Orchesterfassungen nur in einem Raum mit musik:'orchester'",()=>{
  const R=musikWelt();assert.deepEqual(pm(R),[]);
  R.a.musik='laut';hat(pm(R),"a: musik muss 'orchester' oder 'klavier' sein");
  for(const fa of['orchester','streicher','floeten']){
    const W=musikWelt();Object.assign(orgelIn(W),{fassung:fa,probe:{wenn:['offen']}});
    hat(pm(W),"a: orgel: Fassung "+fa+" nur in einem Raum mit Orchester (musik:'orchester')");
    W.a.musik='orchester';assert.ok(!pm(W).some(m=>/nur in einem Raum mit Orchester/.test(m)),fa)}
  const P=musikWelt();Object.assign(orgelIn(P),{probe:{wenn:['offen']}});delete orgelIn(P).fassung;
  hat(pm(P),"a: orgel: Fassung orchester nur in einem Raum mit Orchester (musik:'orchester')"); // eine Probe ohne fassung spielt das Orchester
});
test("prüfen: in einem Raum mit musik:'klavier' klingt jede Fassung, jedes Rätsel, jeder Takt und jedes Vorspiel auf dem Klavier",()=>{
  const R=musikWelt();R.a.musik='klavier';assert.deepEqual(pm(R),[]);
  orgelIn(R).fassung='drehorgel';hat(pm(R),'a: orgel: Fassung drehorgel: in diesem Raum spielt nur das Klavier');
  delete orgelIn(R).fassung;hat(pm(R),'a: orgel: Hören-Ort braucht fassung klavier: in diesem Raum spielt nur das Klavier');
  const Q=musikWelt();Q.a.musik='klavier';Q.a.orte.push({id:'quiz',art:'raetsel',x:30,y:30,cap:'Quiz',raetsel:{choice:'?',a:['x','y'],klaenge:[{melodie:'marsch',fassung:'spieluhr'}]},flagge:'quiz',nach:['E|Gut.']});
  hat(pm(Q),'a: quiz: Fassung spieluhr: in diesem Raum spielt nur das Klavier');
  const T=musikWelt();T.a.musik='klavier';T.a.orte.push({id:'mann',art:'gespraech',x:30,y:30,cap:'Mann',start:[{knoten:'k'}],knoten:{k:{lines:['T|Hör mal.'],takt:{melodie:'marsch',fassung:'drehorgel'},vorspiel:{instrument:'floete',melodie:'marsch'},optionen:[{text:'Tschüs.',ende:true}]}}});
  const m=pm(T);hat(m,'a: mann: Fassung drehorgel: in diesem Raum spielt nur das Klavier');hat(m,'a: mann: Vorspiel auf floete: in diesem Raum spielt nur das Klavier');
  const D=musikWelt();D.a.musik='klavier';D.a.orte.push({id:'pult',art:'raetsel',x:30,y:30,cap:'Pult',raetsel:{dirigieren:'marsch',fassung:'orchester'},flagge:'dir',nach:['E|Gut.']});
  hat(pm(D),"a: pult: Fassung orchester nur in einem Raum mit Orchester (musik:'orchester')");
});

/* ---- K32: immer an Antworten (B4), versteckte Orte (B8), Lage der Figur je Zustand (B14) ---- */
const k32Welt=()=>{const R=welt();R.b.orte.push({id:'mann',art:'gespraech',x:30,y:80,cap:'Mann',figur:'buch',start:[{knoten:'k'}],knoten:{k:{lines:['T|Hallo.'],optionen:[{text:'Noch einmal!',immer:true,weiter:'k'},{text:'Tschüs.',ende:true}]}}});return R};
const mannIn=R=>R.b.orte.find(o=>o.id==='mann');
test('prüfen (K32): immer an einer Antwort ist true; versteckt ist true und ohne Fläche; figurBei braucht figur und Zeilen mit Bedingung, x, y und bis über y',()=>{
  const R=k32Welt();assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[]);
  mannIn(R).knoten.k.optionen[0].immer='ja';hat(PRUEFUNG.pruefen(R,KOMBI,START),'b.mann: Knoten k: Antwort Nr. 1: immer muss true sein oder fehlen');
  const V=welt();V.a.orte[0].versteckt=true;assert.deepEqual(PRUEFUNG.pruefen(V,KOMBI,START),[]);
  V.a.orte[0].versteckt='ja';hat(PRUEFUNG.pruefen(V,KOMBI,START),'a.dose: versteckt muss true sein oder fehlen');
  V.a.orte[0].versteckt=true;V.a.orte[0].flaeche=[[0,40,20,60]];hat(PRUEFUNG.pruefen(V,KOMBI,START),'a.dose: ein versteckter Ort hat keine Fläche');
  const F=k32Welt();mannIn(F).figurBei=[{wenn:['offen'],x:40,y:70,bis:60}];assert.deepEqual(PRUEFUNG.pruefen(F,KOMBI,START),[]);
  mannIn(F).figurBei=[{x:40,y:70}];hat(PRUEFUNG.pruefen(F,KOMBI,START),'b.mann: figurBei Nr. 1: braucht wenn oder nicht');
  mannIn(F).figurBei=[{wenn:['offen'],x:400,y:70}];hat(PRUEFUNG.pruefen(F,KOMBI,START),'b.mann: figurBei Nr. 1: x und y müssen im Bild liegen');
  mannIn(F).figurBei=[{wenn:['offen'],x:40,y:70,bis:75}];hat(PRUEFUNG.pruefen(F,KOMBI,START),'b.mann: figurBei Nr. 1: bis muss eine Zahl über 0 und unter y sein');
  mannIn(F).figurBei=[{wenn:['gibtsnicht'],x:40,y:70}];hat(PRUEFUNG.pruefen(F,KOMBI,START),'b.mann: unbekannte Flagge gibtsnicht');
  mannIn(F).figurBei='x';hat(PRUEFUNG.pruefen(F,KOMBI,START),'b.mann: figurBei muss eine Liste sein');
  const O=welt();O.a.orte[0].figurBei=[{wenn:['offen'],x:40,y:70}];hat(PRUEFUNG.pruefen(O,KOMBI,START),'a.dose: figurBei nur mit figur');
});

/* ---- K33b: Aufgabenbuch und Räume je Akt ---- */
const aufgOk=()=>({muster:{finden:'Finde die Stücke {gen}.',zusammen:'Setze {akk} zusammen.',zeigen:'Zeig {akk} her.',benennen:'Benenne {akk}.'},gewichte:{haupt:0.7,nussknacker:0.1,instrumente:0.1,stuecke:0.1},
  haupt:[{id:'a1',akt:1,ende:true,text:'Hilf mir.',bekannt:['offen'],erledigt:['offen']}]});
const mitAufg=A=>{const k=katOk();k.aufgaben=A;return PRUEFUNG.pruefen(hoerWelt(),KOMBI,START,{katalog:k})};
test('prüfen (B16): Aufgaben brauchen Muster, Gewichte mit Summe 1 und je Eintrag id, akt, bekannt und erledigt (oder ein Blatt mit Notenpult)',()=>{
  assert.deepEqual(mitAufg(aufgOk()),[]);
  let A=aufgOk();delete A.muster.zeigen;hat(mitAufg(A),'Aufgaben: muster zeigen fehlt');
  A=aufgOk();A.gewichte.haupt=0.5;hat(mitAufg(A),'Aufgaben: gewichte braucht haupt, nussknacker, instrumente und stuecke, zusammen 1');
  A=aufgOk();A.haupt[0].bekannt=[];hat(mitAufg(A),'Aufgaben: Nr. 1: bekannt braucht eine Liste von Flaggen');
  A=aufgOk();delete A.haupt[0].erledigt;hat(mitAufg(A),'Aufgaben: Nr. 1: erledigt braucht eine Liste von Flaggen');
  A=aufgOk();A.haupt[0].text='Was ist los?';hat(mitAufg(A),'Aufgaben: Nr. 1: text ist eine Aufgabe, keine Frage');
  A=aufgOk();A.haupt.push({...A.haupt[0]});hat(mitAufg(A),'Aufgaben: Nr. 2: doppelte id a1');
  A=aufgOk();A.haupt[0].bekannt=['gibtsnicht'];hat(mitAufg(A),'Aufgabe a1: unbekannte Flagge gibtsnicht');
  A=aufgOk();A.haupt.push({blatt:'b9',akt:1,ordnung:'neunte',bekannt:['offen']});hat(mitAufg(A),'Aufgabe b9: kein Notenpult für b9');
  A=aufgOk();A.haupt.push({blatt:'b9',akt:1,bekannt:['offen'],text:'x'});const f=mitAufg(A);hat(f,'Aufgaben: Nr. 2: ordnung fehlt');hat(f,'Aufgaben: Nr. 2: ein Blatt hat kein text');
});
test('prüfen (B16): Räume je Akt sind bekannte Räume, jeder in genau einem Akt',()=>{
  const ak=r=>[{akt:1,titel:'A',raeume:r,ziel:()=>true,freigegeben:true,ausblick:['E|Ende.']}];
  assert.deepEqual(PRUEFUNG.pruefen(welt(),KOMBI,START,{akte:ak(['a','b'])}),[]);
  hat(PRUEFUNG.pruefen(welt(),KOMBI,START,{akte:ak(['a'])}),'Akte: Raum b gehört zu keinem Akt');
  hat(PRUEFUNG.pruefen(welt(),KOMBI,START,{akte:ak(['a','b','c'])}),'Akte: Akt 1: unbekannter Raum c');
  hat(PRUEFUNG.pruefen(welt(),KOMBI,START,{akte:[...ak(['a','b']),{akt:2,titel:'B',raeume:['b'],ziel:()=>true,freigegeben:false,ausblick:['E|x']}]}),'Akte: Raum b steht in Akt 1 und 2');
  hat(PRUEFUNG.pruefen(welt(),KOMBI,START,{akte:ak('a')}),'Akte: Akt 1: raeume muss eine Liste von Raum-ids sein');
});

/* ---- K33 (Rest): Spielort eines großen Instruments im Suchlauf, Prüfregel „kleines Instrument: Gegenstand, großes: Spielort“ ---- */
const SPIELORT=()=>({id:'gs',art:'ansehen',x:60,y:60,cap:'Glockenspiel',zeige:{wenn:['instrument:glockenspiel']},spielbar:'glockenspiel',spielsaetze:JSON.parse(JSON.stringify(require('./beispielwelt.js').SPIELSAETZE)),reaktionen:[{id:'r',immer:true,lines:['E|Da steht es.']}]});
/* das Geschenk kommt im Raum b, sonst ändert die Antwort nichts; der Spielort steht im Raum a */
const grossWelt=(geschenk=true,spielort=true)=>{const R=gehoertWelt();
  if(geschenk)tschIn(R).knoten.hallo.optionen.unshift({text:'Darf ich es haben?',setzt:['instrument:glockenspiel'],ende:true});
  if(spielort)R.a.orte.push(SPIELORT());return R};
const katGross=()=>{const K=katGehoert();K.instrumente.glockenspiel.gross=true;return K};
test('prüfen: ein großes Instrument mit Spielort (zeige wenn instrument:<id>) ist gültig; der Spielort liest nur sein eigenes Instrument und nur in zeige.wenn',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(grossWelt(),KOMBI,START,{katalog:katGross()}),[]);
  let R=grossWelt();R.a.orte.find(o=>o.id==='gs').zeige={nicht:['instrument:glockenspiel']};
  hat(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:katGross()}),'a.gs: Hauptweg darf nicht vom Instrument abhängen: instrument:glockenspiel');
  R=grossWelt();R.a.orte.find(o=>o.id==='gs').zeige={wenn:['instrument:glockenspiel','instrument:triangel']};
  hat(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:katGross()}),'a.gs: Hauptweg darf nicht vom Instrument abhängen: instrument:triangel');
  R=grossWelt();R.a.orte.find(o=>o.id==='gs').braucht=['instrument:glockenspiel'];
  hat(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:katGross()}),'a.gs: Hauptweg darf nicht vom Instrument abhängen: instrument:glockenspiel');
});
test('Suchlauf: das Instrument eines Spielorts zählt nicht zum Zustandsschlüssel; der Spielort ist trotzdem als erreichbar bewiesen (das Geschenk wandert mit)',()=>{
  const ohne=PRUEFUNG.loesbar(grossWelt(true,false),KOMBI,START,ziel),mit=PRUEFUNG.loesbar(grossWelt(),KOMBI,START,ziel,{alle:true});
  assert.ok(!PRUEFUNG.wirksameFlaggen(grossWelt()).has('instrument:glockenspiel'));
  assert.equal(mit.zustaende,ohne.zustaende,'der Spielort vergrößert den Suchraum nicht');
  assert.deepEqual([mit.loesbar,mit.sackgassen,mit.nie],[true,ohne.sackgassen,ohne.nie],'der Spielort im anderen Raum wird erreicht');
  assert.ok(mit.alle.some(z=>z.raum==='a'&&z.flaggen['instrument:glockenspiel']),'ein Stand im Raum des Spielorts trägt das Instrument');
  assert.ok(mit.alle.some(z=>!z.flaggen['instrument:glockenspiel']),'der Start trägt es nicht');
});
test('Suchlauf: ohne das Geschenk ist der Spielort nie erreichbar (nie nennt ihn)',()=>{
  assert.ok(PRUEFUNG.loesbar(grossWelt(false),KOMBI,START,ziel).nie.includes('a.gs'));
  assert.ok(!PRUEFUNG.loesbar(grossWelt(),KOMBI,START,ziel).nie.includes('a.gs'));
});
/* B1: kleine Instrumente sind Gegenstände gleichen Namens, große stehen an einem Spielort */
const gegInstr=()=>({schluessel:{name:'Schlüssel',e:'🔑',ansehen:['E|Ein Schlüssel.']},stein:{name:'Stein',e:'🪨'},zauberstein:{name:'Zauberstein',e:'✨'},glockenspiel:{name:'Glockenspiel',e:'🎼',instrument:'glockenspiel',ansehen:['E|Ein Glockenspiel.']},triangel:{name:'Triangel',e:'🔺',instrument:'triangel',ansehen:['E|Eine Triangel.']}});
const kleinWelt=()=>{const R=schenkWelt();tschIn(R).knoten.fund.optionen[0].gibt='glockenspiel';
  R.a.orte.push({id:'nuss',art:'versteck',x:3,y:3,cap:'N',lines:['E|Ein Nussknacker.'],lohn:{art:'instrument',id:'triangel'}});return R};
const pruefInstr=(R,K,G)=>PRUEFUNG.pruefen(R,KOMBI,START,{katalog:K,gegenstaende:G});
test('prüfen (B1): jedes kleine Instrument, das das Kind bekommt, hat einen Gegenstand gleichen Namens, und die Antwort gibt ihn; jedes große hat einen Spielort',()=>{
  assert.deepEqual(pruefInstr(kleinWelt(),katGehoert(),gegInstr()),[]);
  assert.deepEqual(pruefInstr(grossWelt(),katGross(),gegInstr0()),[]);
});
const gegInstr0=()=>{const G=gegInstr();delete G.glockenspiel;return G};
for(const[wer,baue,meldung]of[
 ['kleines Instrument aus dem Versteck ohne Gegenstand',()=>{const G=gegInstr();delete G.triangel;return[kleinWelt(),katGehoert(),G]},'Katalog: Instrument triangel: ein kleines Instrument braucht den Gegenstand triangel mit instrument triangel (Tasche)'],
 ['geschenktes kleines Instrument ohne Gegenstand',()=>[kleinWelt(),katGehoert(),gegInstr0()],'Katalog: Instrument glockenspiel: ein kleines Instrument braucht den Gegenstand glockenspiel mit instrument glockenspiel (Tasche)'],
 ['Gegenstand ohne das Kennzeichen instrument',()=>{const G=gegInstr();delete G.triangel.instrument;return[kleinWelt(),katGehoert(),G]},'Katalog: Instrument triangel: ein kleines Instrument braucht den Gegenstand triangel mit instrument triangel (Tasche)'],
 ['Antwort schenkt ein kleines Instrument ohne gibt',()=>{const R=kleinWelt();delete tschIn(R).knoten.fund.optionen[0].gibt;return[R,katGehoert(),gegInstr()]},'b.tsch: Antwort schenkt glockenspiel ohne gibt glockenspiel (kleine Instrumente kommen in die Tasche)'],
 ['Gegenstand nennt ein anderes Instrument',()=>{const G=gegInstr();G.triangel.instrument='glockenspiel';return[kleinWelt(),katGehoert(),G]},'Gegenstand triangel: instrument muss das kleine Instrument triangel des Katalogs sein'],
 ['Gegenstand nennt ein Instrument, das es nicht gibt',()=>{const G=gegInstr();G.stein.instrument='stein';return[kleinWelt(),katGehoert(),G]},'Gegenstand stein: instrument muss das kleine Instrument stein des Katalogs sein'],
 ['großes Instrument als Gegenstand',()=>[grossWelt(),katGross(),gegInstr()],'Gegenstand glockenspiel: instrument muss das kleine Instrument glockenspiel des Katalogs sein'],
 ['großes Instrument ohne Spielort',()=>[grossWelt(true,false),katGross(),gegInstr0()],'Katalog: Instrument glockenspiel: ein großes Instrument braucht einen Spielort (spielbar glockenspiel, zeige wenn instrument:glockenspiel)'],
 ['Spielort des großen Instruments ohne zeige',()=>{const R=grossWelt();delete R.a.orte.find(o=>o.id==='gs').zeige;return[R,katGross(),gegInstr0()]},'Katalog: Instrument glockenspiel: ein großes Instrument braucht einen Spielort (spielbar glockenspiel, zeige wenn instrument:glockenspiel)'],
 ['Antwort gibt ein großes Instrument in die Tasche',()=>{const R=grossWelt();tschIn(R).knoten.hallo.optionen[0].gibt='glockenspiel';return[R,katGross(),gegInstr()]},'b.tsch: das große Instrument glockenspiel passt nicht in die Tasche (kein gibt)'],
])test('prüfen (B1): '+wer,()=>{const[R,K,G]=baue();hat(pruefInstr(R,K,G),meldung)});

/* ---- Wünsche der Darstellung: tempo am vorspiel, Größe je Figur (FIGUREN), Figur beim Vorspielen (figurVorspiel, B17) ---- */
const vorspielWelt=()=>{const R=gehoertWelt(),t=tschIn(R);t.figur='tsch';t.knoten.hallo.vorspiel={instrument:'glockenspiel',melodie:'walzer',tempo:125};t.figurVorspiel={glockenspiel:'tsch-glocken'};return R};
const FIG=()=>({tsch:{groesse:1},'tsch-glocken':{groesse:1.07}});
const pruefVorspiel=(R,F=FIG())=>PRUEFUNG.pruefen(R,KOMBI,START,{katalog:katGehoert(),figuren:F});
test('prüfen: vorspiel mit tempo, eine Figur beim Vorspielen und die Größen der Figuren sind gültig',()=>{assert.deepEqual(pruefVorspiel(vorspielWelt()),[])});
for(const[wer,aendere,meldung]of[
 ['tempo als Text',R=>{tschIn(R).knoten.hallo.vorspiel.tempo='schnell'},'b.tsch: Knoten hallo: vorspiel: tempo muss eine ganze Zahl von 60 bis 400 sein (Millisekunden je Einheit)'],
 ['tempo zu schnell',R=>{tschIn(R).knoten.hallo.vorspiel.tempo=20},'b.tsch: Knoten hallo: vorspiel: tempo muss eine ganze Zahl von 60 bis 400 sein (Millisekunden je Einheit)'],
 ['tempo mit Komma',R=>{tschIn(R).knoten.hallo.vorspiel.tempo=125.5},'b.tsch: Knoten hallo: vorspiel: tempo muss eine ganze Zahl von 60 bis 400 sein (Millisekunden je Einheit)'],
 ['figurVorspiel ohne figur',R=>{delete tschIn(R).figur},'b.tsch: figurVorspiel nur mit figur'],
 ['figurVorspiel als Text',R=>{tschIn(R).figurVorspiel='tsch-glocken'},'b.tsch: figurVorspiel muss je Instrument den Namen einer Figur nennen'],
 ['figurVorspiel mit Pfad statt Name',R=>{tschIn(R).figurVorspiel={glockenspiel:'img/fig/x.webp'}},'b.tsch: figurVorspiel muss je Instrument den Namen einer Figur nennen'],
 ['figurVorspiel für ein Instrument, das es nicht gibt',R=>{tschIn(R).figurVorspiel={geige:'tsch-glocken'}},'b.tsch: figurVorspiel: geige ist kein Melodieinstrument im Katalog'],
 ['figurVorspiel für ein Instrument, das im Raum niemand vorspielt',R=>{delete tschIn(R).knoten.hallo.vorspiel},'b.tsch: figurVorspiel: im Raum b spielt niemand glockenspiel vor'],
 ['figurVorspiel, wenn nur in einem anderen Raum jemand vorspielt',R=>{const v=tschIn(R).knoten.hallo.vorspiel;delete tschIn(R).knoten.hallo.vorspiel;R.a.orte.push({id:'mann',art:'gespraech',x:30,y:30,cap:'Mann',start:[{knoten:'k'}],knoten:{k:{lines:['T|Hör mal.'],vorspiel:v,optionen:[{text:'Tschüs.',ende:true}]}}})},'b.tsch: figurVorspiel: im Raum b spielt niemand glockenspiel vor'],
])test('prüfen: '+wer,()=>{const R=vorspielWelt();aendere(R);hat(pruefVorspiel(R),meldung)});
test('prüfen: tempo auch am vorspiel eines Paars (zuordnen)',()=>{
  const R=zuordWelt();zuIn(R).paare[0].vorspiel.tempo=125;assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:katGehoert()}),[]);
  zuIn(R).paare[0].vorspiel.tempo=0;hat(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:katGehoert()}),'b.zu: zuordnen: Paar wald: vorspiel: tempo muss eine ganze Zahl von 60 bis 400 sein (Millisekunden je Einheit)');
});
test('prüfen: FIGUREN nennt je Figur eine Größe (0,3 bis 1,5) und nur Figuren, die in den Räumen vorkommen',()=>{
  hat(pruefVorspiel(vorspielWelt(),{...FIG(),tsch:{groesse:2}}),'Figuren: tsch: groesse muss eine Zahl von 0.3 bis 1.5 sein');
  hat(pruefVorspiel(vorspielWelt(),{...FIG(),tsch:{}}),'Figuren: tsch: groesse muss eine Zahl von 0.3 bis 1.5 sein');
  hat(pruefVorspiel(vorspielWelt(),{...FIG(),geist:{groesse:1}}),'Figuren: geist kommt in keinem Raum vor');
  hat(pruefVorspiel(vorspielWelt(),['tsch']),'Figuren: muss ein Objekt sein');
  const F=FIG();delete F['tsch-glocken'];assert.deepEqual(pruefVorspiel(vorspielWelt(),F),[],'eine Figur ohne Eintrag hat die Größe 1');
});

/* ---- K33d (B11): Nahansicht (nah), folgt am Gegenstand, Bild und Schaubild eines Gegenstands ---- */
const nahWelt=()=>{const R=welt();
  R.nah={nah:true,titel:'Nah',bild:'n.jpg',weg:[[70,96],[90,96]],eingaenge:{nah:[80,96]},orte:[
    {id:'zurueck',art:'ausgang',x:10,y:50,cap:'Zurück',darstellung:'platz',ziel:['a','start']},
    {id:'zettel',art:'gegenstand',x:80,y:50,cap:'Zettel',gibt:'zettel',folgt:'bild',lines:['E|Ein Zettel.']},
    {id:'bild',art:'ansehen',x:120,y:50,cap:'Bild',lines:['E|Ein Bild.']}]};
  R.a.orte.push({id:'lupe',art:'ausgang',x:50,y:20,cap:'Näher',darstellung:'platz',ziel:['nah','nah']});return R};
const nahIn=R=>R.nah;
test('prüfen: eine Nahansicht (nah:true) mit Ausgang zurück und ein Gegenstand mit folgt sind gültig; folgt auch an einem Rätsel mit code',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(nahWelt(),KOMBI,START),[]);const R=nahWelt();R.b.orte[1].folgt='hans';assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[]);
});
for(const[wer,aendere,meldung]of[
 ['nah als Text',R=>{nahIn(R).nah='ja'},'nah: nah muss true sein oder fehlen'],
 ['Nahansicht ohne Ausgang zurück',R=>{nahIn(R).orte.shift();nahIn(R).orte[0].folgt='bild'},'nah: eine Nahansicht braucht einen Ausgang zurück, der immer offen ist'],
 ['Nahansicht, deren Ausgang gesperrt sein kann',R=>{Object.assign(nahIn(R).orte[0],{braucht:['offen'],sperrgrund:'E|Zu.'})},'nah: eine Nahansicht braucht einen Ausgang zurück, der immer offen ist'],
 ['Nahansicht, deren Ausgang nur zur Karte führt',R=>{nahIn(R).orte[0].ziel='karte'},'nah: eine Nahansicht braucht einen Ausgang zurück, der immer offen ist'],
 ['Figur in der Nahansicht',R=>{nahIn(R).orte[2].figur='tsch'},'nah: bild: in einer Nahansicht steht keine Figur, kein Gespräch und kein Versteck'],
 ['folgt an einem Ort, der kein Gegenstand ist',R=>{nahIn(R).orte[2].folgt='zettel'},'nah.bild: folgt nennt einen Ort und steht nur an einem Gegenstand oder einem Rätsel mit code, choice oder hear'],
 ['folgt an einem Rätsel, das nicht über geloest endet',R=>{Object.assign(R.b.orte[1],{folgt:'hans',raetsel:require('./beispielwelt.js').reihenWelt().b.orte[1].raetsel})},'b.raetsel: folgt nennt einen Ort und steht nur an einem Gegenstand oder einem Rätsel mit code, choice oder hear'],
 ['folgt nennt einen Ort, den es im Raum nicht gibt',R=>{nahIn(R).orte[1].folgt='dose'},'nah.zettel: folgt nennt keinen anderen Ort des Raums: dose'],
 ['folgt nennt sich selbst',R=>{nahIn(R).orte[1].folgt='zettel'},'nah.zettel: folgt nennt keinen anderen Ort des Raums: zettel'],
])test('prüfen: '+wer,()=>{const R=nahWelt();aendere(R);hat(PRUEFUNG.pruefen(R,KOMBI,START),meldung)});
const gegSchau=()=>({rolle:{name:'Rolle',e:'📜',bild:'img/gegenstaende/rolle.webp',ansehen:['E|Eine Rolle.'],schau:{bild:'img/gegenstaende/flach.jpg',oben:['Titel'],unten:['Zeile eins','Zeile zwei']}}});
const pruefGeg=G=>PRUEFUNG.pruefen(welt(),KOMBI,START,{gegenstaende:G});
test('prüfen: ein Gegenstand mit Bild und Schaubild (gesetzter Text oben und unten) ist gültig',()=>{assert.deepEqual(pruefGeg(gegSchau()),[])});
for(const[wer,aendere,meldung]of[
 ['Bild außerhalb von img/gegenstaende',G=>{G.rolle.bild='img/fig/pip.webp'},'Gegenstand rolle: bild muss unter img/gegenstaende/ liegen'],
 ['Schaubild ohne ansehen',G=>{delete G.rolle.ansehen},'Gegenstand rolle: schau nur mit ansehen'],
 ['Schaubild ohne Bild',G=>{delete G.rolle.schau.bild},'Gegenstand rolle: schau braucht bild unter img/gegenstaende/'],
 ['Schaubild mit drei Zeilen oben',G=>{G.rolle.schau.oben=['a','b','c']},'Gegenstand rolle: schau braucht bild unter img/gegenstaende/'],
 ['Schaubild ohne Text unten',G=>{G.rolle.schau.unten=[]},'Gegenstand rolle: schau braucht bild unter img/gegenstaende/'],
 ['Schaubild mit zu langer Zeile',G=>{G.rolle.schau.unten=['x'.repeat(61)]},'Gegenstand rolle: schau braucht bild unter img/gegenstaende/'],
])test('prüfen: '+wer,()=>{const G=gegSchau();aendere(G);hat(pruefGeg(G),meldung)});
test('Suchlauf: eine Nahansicht ist ein Raum wie jeder andere (betreten, Fund, zurück)',()=>{
  const l=PRUEFUNG.loesbar(nahWelt(),KOMBI,START,z=>z.tasche.includes('zettel')&&z.raum==='a');assert.deepEqual([l.loesbar,l.nie],[true,[]]);
});
test('Suchlauf: kommt das große Instrument nur auf einem einmaligen Weg in einem Gespräch (derselbe Schlüssel, erst ohne, dann mit), zählt der Stand mit dem Instrument',()=>{
  const R=grossWelt(false),k=tschIn(R).knoten; // „Bitte!“ geht nur einmal (setzt bitte); nur danach bietet der Knoten danke das Instrument an
  k.hallo.optionen.unshift({text:'Bitte!',setzt:['bitte'],nicht:['bitte'],weiter:'danke'});
  k.danke={lines:['T|Nimm es.'],optionen:[{text:'Danke!',setzt:['instrument:glockenspiel'],ende:true},{text:'Lieber nicht.',ende:true}]};
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{katalog:katGross()}),[]);
  const l=PRUEFUNG.loesbar(R,KOMBI,START,ziel);assert.ok(!l.nie.includes('a.gs'),'der Spielort ist erreichbar: '+l.nie);
});

test('prüfen (K31): ein Ort mit akt gehört zu einem späteren Akt als sein Raum; der Akt steht in AKTE',()=>{
  const ak=[{akt:1,titel:'A',raeume:['a','b'],ziel:()=>true,freigegeben:true,ausblick:['E|Ende.']},{akt:2,titel:'B',raeume:[],ziel:()=>true,freigegeben:false,ausblick:['E|Ende.']}];
  delete ak[1].raeume;const R=welt();R.b.orte[2].akt=2;assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START,{akte:ak}),[]);
  R.b.orte[2].akt=1;hat(PRUEFUNG.pruefen(R,KOMBI,START,{akte:ak}),'b.hans: akt 1 muss ein späterer Akt aus AKTE sein als der des Raums (1)');
  R.b.orte[2].akt=3;hat(PRUEFUNG.pruefen(R,KOMBI,START,{akte:ak}),'b.hans: akt 3 muss ein späterer Akt aus AKTE sein als der des Raums (1)');
  R.b.orte[2].akt='zwei';hat(PRUEFUNG.pruefen(R,KOMBI,START,{akte:ak}),'b.hans: akt muss eine ganze Zahl ab 1 sein');
});

test('prüfen (K31): eine Station eines späteren Akts trägt akt und die Auskunft spaeter für die Zeit vor der Freigabe',()=>{
  const karte=()=>({bild:'k.jpg',stationen:{a:{name:'A',x:10,y:10,einstieg:['a','start']},b:{name:'B',x:90,y:10,einstieg:['b','tuer'],akt:2,spaeter:'E|Dieser Teil kommt noch.'}},wege:[['a','b',[[20,10],[80,10]]]],raumStation:{a:'a',b:'b'}});
  const fehler=K=>PRUEFUNG.pruefen(welt(),KOMBI,START,{karte:K}).filter(m=>/akt|spaeter/.test(m));
  assert.deepEqual(fehler(karte()),[]);
  let K=karte();delete K.stationen.b.spaeter;hat(fehler(K),'eine Station mit akt braucht spaeter');
  K=karte();delete K.stationen.b.akt;hat(fehler(K),'akt muss eine ganze Zahl ab 2 sein');
  K=karte();K.stationen.b.akt=1;hat(fehler(K),'akt muss eine ganze Zahl ab 2 sein');
});

/* B19 (K31): Weg in die Tiefe, ein Gang von unten nach oben, in dem die Figuren kleiner werden */
test('prüfen: tiefe (B19) ist optional; ein Gang auf dem Weg, nach oben kleiner, im Maßstab des Raums',()=>{
  const gut=()=>({gang:[[50,90],[50,70]],yUnten:90,massUnten:1.2,yOben:70,massOben:0.6});
  const mit=(f,t)=>{const R=welt();R.a.massstab=1.2;R.a.weg=[[10,90],[50,90],[90,90]];R.a.tiefe=gut();f&&f(R.a.tiefe,R.a);return PRUEFUNG.pruefen(R,KOMBI,START)};
  assert.deepEqual(mit(),[]);
  const hat=(f,t)=>assert.ok(mit(f).includes(t),t+' in '+mit(f).join(' | '));
  hat(t=>{t.gang=[[50,90]]},'a: tiefe.gang braucht mindestens 2 Punkte im Bereich');
  hat(t=>{t.gang=[[50,90],[50,101]]},'a: tiefe.gang braucht mindestens 2 Punkte im Bereich');
  hat(t=>{t.gang=[[50,90],[50,80],[50,85]]},'a: tiefe.gang muss von unten nach oben führen (y wird kleiner)');
  hat(t=>{t.gang=[[20,85],[50,70]]},'a: tiefe.gang beginnt nicht auf dem Weg des Raums');
  hat(t=>{t.yUnten=80},'a: tiefe.yUnten und yOben müssen Zahlen sein, yUnten größer als yOben, und der Gang beginnt bei yUnten und endet bei yOben');
  hat(t=>{t.yOben='70'},'a: tiefe.yUnten und yOben müssen Zahlen sein, yUnten größer als yOben, und der Gang beginnt bei yUnten und endet bei yOben');
  hat(t=>{t.gang[1][1]=60},'a: tiefe.yUnten und yOben müssen Zahlen sein, yUnten größer als yOben, und der Gang beginnt bei yUnten und endet bei yOben');
  hat(t=>{t.massOben=0.59},'a: tiefe.massUnten und massOben müssen Zahlen von 0.6 bis 2.2 sein');
  hat(t=>{t.massUnten=2.3},'a: tiefe.massUnten und massOben müssen Zahlen von 0.6 bis 2.2 sein');
  hat(t=>{t.massOben=1.2},'a: tiefe.massOben muss kleiner sein als massUnten');
  hat((t,a)=>{a.massstab=1},'a: tiefe.massUnten muss der massstab des Raums sein (ohne massstab 1)');
  hat((t,a)=>{a.tiefe='ja'},'a: tiefe muss ein Objekt sein');
  hat((t,a)=>{a.nah=true},'a: eine Nahansicht hat keine tiefe');
});
