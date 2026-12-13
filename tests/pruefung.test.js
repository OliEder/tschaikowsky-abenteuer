/* Tests der Datenprüfung und des Suchlaufs (pruefung.js). */
const test=require('node:test'),assert=require('node:assert/strict');
const PRUEFUNG=require('../pruefung.js');
const{welt:beispiel,KOMBI,START}=require('./beispielwelt.js');

/* Die Beispielwelt hat für welt.test.js ein Zahlenschloss mit ans:'1'; die Prüfung verlangt vier Ziffern. */
const welt=()=>{const R=beispiel();R.b.orte[1].raetsel.ans='1234';return R};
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
 ['orte ist keine Liste',R=>{R.b.orte='x'},'b: orte muss eine Liste sein'],
 ['eingaenge ist keine Tabelle',R=>{R.b.eingaenge=[]},'b: eingaenge muss ein Objekt sein'],
 ['weg fehlt',R=>{delete R.b.weg},'b: weg muss eine Liste sein'],
 ['Raum ist null',R=>{R.b=null},'b: Raum ist kein Objekt'],
 ['Ausgang ohne ziel',R=>{delete R.a.orte[1].ziel},'a.tuer: ziel fehlt'],
 ['ziel mit nur einem Eintrag',R=>{R.a.orte[1].ziel=['b']},'a.tuer: ziel fehlt oder ist kein Paar'],
 ['ziel ist ein geerbter Name',R=>{R.a.orte[1].ziel=['constructor','x']},'a.tuer: Zielraum fehlt: constructor'],
 ['Ort ist null',R=>{R.b.orte.push(null)},'b.#5: Ort ist kein Objekt'],
];
for(const[wer,aendere,meldung]of FAELLE)test('prüfen: '+wer,()=>{
  const R=welt(),K=kopie(KOMBI);aendere(R,K);
  hat(PRUEFUNG.pruefen(R,K,START),meldung)});

test('prüfen: fehlende Kombinationen und fehlender Start werden gemeldet, ohne Absturz',()=>{
  hat(PRUEFUNG.pruefen(welt(),undefined,START),'K muss eine Liste sein');
  hat(PRUEFUNG.pruefen(welt(),KOMBI,undefined),'Start fehlt');
  hat(PRUEFUNG.pruefen(welt(),KOMBI,{raum:'a',eingang:'nirgends'}),'Start fehlt');
  hat(PRUEFUNG.pruefen(null,KOMBI,START),'R muss ein Objekt sein');
});

test('prüfen: ein Formfehler bricht nicht ab, übrige Räume und Orte werden weiter geprüft',()=>{
  const R=welt();R.b.orte=null;R.a.orte[0].hinweise=['nur eine'];
  const f=PRUEFUNG.pruefen(R,KOMBI,START);
  hat(f,'b: orte muss eine Liste sein');hat(f,'a.dose: Hinweise brauchen genau 3 Stufen');
  for(const R2 of[{a:5},{a:{}},{a:{orte:[],weg:[],eingaenge:null}},{a:{orte:[null,3],weg:[[0,0],[1,1]],eingaenge:{}}}])
    assert.ok(PRUEFUNG.pruefen(R2,[5,null],START).length>0);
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
  assert.throws(()=>PRUEFUNG.loesbar(welt(),KOMBI,START,ziel,5),/Suchlauf abgebrochen: mehr als 5 Zustände/);
  assert.equal(PRUEFUNG.loesbar(welt(),KOMBI,START,ziel,8).zustaende,8);
});

test('Suchlauf: nie meldet Orte, die sich nie auslösen lassen',()=>{
  const R=welt();
  R.a.orte.push({id:'henne',art:'ansehen',x:1,y:1,cap:'Henne',flagge:'ei',braucht:['ei'],sperrgrund:'P|Erst das Ei.',lines:['E|Gackern.']}); // verlangt eine Flagge, die nur sie selbst setzt
  R.c={titel:'C',bild:'z.jpg',weg:[[0,50],[100,50]],eingaenge:{start:[5,50]},orte:[{id:'stein',art:'ansehen',x:5,y:5,cap:'Stein',lines:['E|Ein Stein.']}]}; // nie betreten
  assert.deepEqual(PRUEFUNG.pruefen(R,KOMBI,START),[]);
  assert.deepEqual(PRUEFUNG.loesbar(R,KOMBI,START,ziel).nie,['a.henne','c.stein']);
});

test('prüfen: erkennt ungültige Sprecherzeilen',()=>{
  const R=welt(),K=[{...KOMBI[0],lines:['X|auch falsch']}];
  R.a.orte[0].lines=['Z|falscher Sprecher','ohne Trennstrich'];
  const f=PRUEFUNG.pruefen(R,K,START);
  hat(f,'Zeile ohne gültigen Sprecher: Z|falscher Sprecher');
  hat(f,'Zeile ohne gültigen Sprecher: ohne Trennstrich');
  hat(f,'Kombination stein+schluessel: Zeile ohne gültigen Sprecher: X|auch falsch');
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
