/* Tests der Datenprüfung und des Suchlaufs (pruefung.js). */
const test=require('node:test'),assert=require('node:assert/strict');
const WELT=require('../welt.js'),PRUEFUNG=require('../pruefung.js');
const{welt,KOMBI,START}=require('./beispielwelt.js');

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

test('Suchlauf: lösbar, ohne Sackgasse, besucht alle Räume',()=>{
  const r=PRUEFUNG.loesbar(welt(),KOMBI,START,z=>z.flaggen.offen===true);
  assert.equal(r.loesbar,true);assert.deepEqual(r.sackgassen,[]);assert.deepEqual(r.raeume.sort(),['a','b']);
});

test('Suchlauf: ohne Schlüsselquelle nicht lösbar',()=>{
  const R=welt();R.a.orte.shift();
  assert.equal(PRUEFUNG.loesbar(R,KOMBI,START,z=>z.flaggen.offen===true).loesbar,false);
});

test('Suchlauf: findet eine Sackgasse (Raum ohne Rückweg)',()=>{
  const R=welt();
  R.a.orte.push({id:'falle',art:'ausgang',x:50,y:50,cap:'Falle',ziel:['c','start']});
  R.c={titel:'C',bild:'z.jpg',weg:[[0,50],[100,50]],eingaenge:{start:[5,50]},orte:[]};
  const r=PRUEFUNG.loesbar(R,KOMBI,START,z=>z.flaggen.offen===true);
  assert.equal(r.loesbar,true);
  assert.ok(r.sackgassen.length>0&&r.sackgassen.every(s=>s.raum==='c'));
});

test('prüfen: erkennt ungültige Sprecherzeilen',()=>{
  const R=welt();
  R.a.orte[0].lines=['Z|falscher Sprecher','ohne Trennstrich'];
  KOMBI[0].lines=['X|auch falsch'];
  const f=PRUEFUNG.pruefen(R,KOMBI,START).join('\n');
  KOMBI[0].lines=['E|Zusammen.'];
  assert.ok(f.includes('Zeile ohne gültigen Sprecher: Z|falscher Sprecher'),f);
  assert.ok(f.includes('Zeile ohne gültigen Sprecher: ohne Trennstrich'),f);
  assert.ok(f.includes('Kombination stein+schluessel: Zeile ohne gültigen Sprecher: X|auch falsch'),f);
});

test('texte: sammelt gesprochene Sätze ohne Sprecherkürzel, samt Rätselfrage',()=>{
  const R=welt();
  const a=PRUEFUNG.texte(R.a),b=PRUEFUNG.texte(R.b);
  for(const t of['Zu.','Eine Dose.','d1','d3','t1','t3'])assert.ok(a.includes(t),'fehlt: '+t+' in '+a);
  for(const t of['?','Klick.','Eins','Zwei'])assert.ok(b.includes(t),'fehlt: '+t+' in '+b);
  assert.ok(!a.some(t=>/^[ETPK]\|/.test(t)),'Sprecherkürzel nicht entfernt');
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
