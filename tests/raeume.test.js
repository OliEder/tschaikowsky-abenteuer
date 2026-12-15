/* Tests für den Inhalt in raeume.js (Akt-1-Ausschnitt): Struktur, Lösbarkeit, Dateien, Karte, Katalog. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const PRUEFUNG=require('../pruefung.js');
const{RAEUME,KOMBI,GEGENSTAENDE,KATALOG,KARTE,START,ZIEL}=require('../raeume.js');
const extra={karte:KARTE,katalog:KATALOG};
const wurzel=path.join(__dirname,'..');
const da=f=>assert.ok(fs.existsSync(path.join(wurzel,f)),'Datei fehlt: '+f);
const alleOrte=()=>Object.entries(RAEUME).flatMap(([rid,r])=>r.orte.map(o=>[rid,o]));
const knoten=o=>Object.values(o.knoten||{});
const antworten=o=>knoten(o).flatMap(n=>n.optionen);

test('Struktur der Räume, der Karte und des Katalogs ist in Ordnung',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(RAEUME,KOMBI,START,extra),[]);
});

test('Der Ausschnitt ist lösbar, ohne Sackgasse, jeder Ort erreichbar, alle Räume besucht',()=>{
  const r=PRUEFUNG.loesbar(RAEUME,KOMBI,START,ZIEL,{karte:KARTE});
  assert.equal(r.loesbar,true);
  assert.deepEqual(r.sackgassen,[]);
  assert.deepEqual(r.nie,[]);
  assert.deepEqual(r.raeume.sort(),Object.keys(RAEUME).sort());
  assert.ok(r.zustaende<20000,'Zustände: '+r.zustaende);
});

test('Die kennt:-Antworten sind im Suchlauf erreichbar, jede Melodie lässt sich benennen',()=>{
  for(const id of Object.keys(KATALOG.melodien)){
    const r=PRUEFUNG.loesbar(RAEUME,KOMBI,START,z=>z.flaggen['kennt:'+id]===true,{karte:KARTE});
    assert.equal(r.loesbar,true,'kennt:'+id+' nicht erreichbar');
  }
});

test('Zu jeder Melodie gibt es eine Antwort, die kennt:<id> setzt, und gehoert:<id> kommt von einem Hören-Ort',()=>{
  const gesetzt=new Set(alleOrte().flatMap(([,o])=>antworten(o).flatMap(a=>a.setzt||[])));
  const hoeren=alleOrte().filter(([,o])=>o.art==='hoeren').map(([,o])=>o.melodie);
  for(const id of Object.keys(KATALOG.melodien)){
    assert.ok(gesetzt.has('kennt:'+id),'keine Antwort setzt kennt:'+id);
    assert.ok(hoeren.includes(id),'kein Hören-Ort für '+id);
  }
});

test('Jedes Wissen des Katalogs kommt vor, und jedes vorkommende Wissen steht im Katalog',()=>{
  const benutzt=new Set(alleOrte().flatMap(([,o])=>[
    ...(o.reaktionen||[]).filter(r=>!Array.isArray(r)).map(r=>r.wissen),
    ...knoten(o).map(n=>n.wissen)].filter(Boolean)));
  for(const id of Object.keys(KATALOG.wissen))assert.ok(benutzt.has(id),'Wissen ohne Ort: '+id);
  for(const id of benutzt)assert.ok(KATALOG.wissen[id],'Wissen nicht im Katalog: '+id);
});

test('Katalog-Ids sind nicht numerisch (die Reihenfolge der Schlüssel bliebe sonst nicht erhalten)',()=>{
  const ids=[...Object.keys(KATALOG.melodien),...Object.keys(KATALOG.wissen),...KATALOG.fragen.map(q=>q.id)];
  for(const id of ids)assert.ok(!/^\d+$/.test(id),'numerische Katalog-id: '+id);
});

test('Bilder, Ausschnitte und Figuren existieren',()=>{
  for(const r of Object.values(RAEUME))da(r.bild);
  for(const m of Object.values(KATALOG.melodien))da('audio/'+m.ausschnitt+'.mp3');
  for(const f of['pip','tsch','erz','koenig','buch','drehorgel'])da('img/fig/'+f+'.webp');
  da('img/karte.jpg');
});

test('Die Räume zeigen die neuen Bilder unter img/szenen',()=>{
  const bild={markt:'markt',buero:'buero',arbeitszimmer:'arbeitszimmer',buchladen:'buchladen',theater_aussen:'aussen-theater',buchladen_aussen:'aussen-buchladen'};
  assert.deepEqual(Object.keys(RAEUME).sort(),Object.keys(bild).sort());
  for(const[rid,n]of Object.entries(bild))assert.equal(RAEUME[rid].bild,'img/szenen/'+n+'.jpg');
});

test('Summen-Dateien existieren (medien liefert sie mit M2)',{todo:'bis der Strang medien die Summen liefert; danach todo entfernen'},()=>{
  for(const m of Object.values(KATALOG.melodien))da('audio/'+m.summen+'.mp3');
});

test('Jeder Raum gehört zu einer Station, und mindestens drei Stationen sind betretbar',()=>{
  for(const raum of Object.keys(RAEUME))assert.ok(KARTE.stationen[KARTE.raumStation[raum]],'Raum ohne Station: '+raum);
  assert.ok(Object.keys(KARTE.stationen).length>=3);
});

test('Die Karte betritt Theater und Buchladen von draußen',()=>{
  assert.deepEqual(KARTE.stationen.theater.einstieg,['theater_aussen','strasse']);
  assert.deepEqual(KARTE.stationen.buchladen.einstieg,['buchladen_aussen','strasse']);
  assert.equal(KARTE.raumStation.theater_aussen,'theater');
  assert.equal(KARTE.raumStation.buchladen_aussen,'buchladen');
});

test('Kein Innenraum springt auf die Karte, nur Markt und die beiden Außenansichten',()=>{
  const aussen=['markt','theater_aussen','buchladen_aussen'];
  for(const[rid,o]of alleOrte())if(o.art==='ausgang'&&o.ziel==='karte')
    assert.ok(aussen.includes(rid),rid+'.'+o.id+' springt aus einem Innenraum auf die Karte');
  for(const rid of aussen)assert.ok(RAEUME[rid].orte.some(o=>o.art==='ausgang'&&o.ziel==='karte'),rid+' ohne Kartenausgang');
  assert.deepEqual(RAEUME.buero.orte.find(o=>o.id==='strasse').ziel,['theater_aussen','tuer']);
  assert.deepEqual(RAEUME.buchladen.orte.find(o=>o.id==='tuer_raus').ziel,['buchladen_aussen','tuer']);
  assert.deepEqual(RAEUME.theater_aussen.orte.find(o=>o.id==='tuer').ziel,['buero','strasse']);
  assert.deepEqual(RAEUME.buchladen_aussen.orte.find(o=>o.id==='tuer').ziel,['buchladen','tuer']);
});

test('Die Außenansichten haben ihr Wissen: Theater (Mariinski) und Schaufenster (Erzgebirge)',()=>{
  const wissen=rid=>RAEUME[rid].orte.flatMap(o=>(o.reaktionen||[]).map(r=>r.wissen)).filter(Boolean);
  assert.deepEqual(wissen('theater_aussen'),['mariinski']);
  assert.deepEqual(wissen('buchladen_aussen'),['erzgebirge']);
  assert.ok(RAEUME.buchladen.orte.find(o=>o.id==='regal').sonst.length>=2,'Regal behält eine eigene Reaktion mit sonst');
});

test('Alle drei Darstellungen von Ausgängen kommen vor',()=>{
  const d=new Set();
  for(const r of Object.values(RAEUME))for(const o of r.orte)if(o.art==='ausgang')d.add(o.darstellung);
  assert.deepEqual([...d].sort(),['karte','platz','tuer']);
});

test('Jeder Gegenstand, den ein Ort oder eine Kombination liefert oder verlangt, hat einen Namen und ein Zeichen',()=>{
  const ids=new Set();
  for(const r of Object.values(RAEUME))for(const o of r.orte){if(o.gibt)ids.add(o.gibt);if(o.mit)ids.add(o.mit)}
  for(const k of KOMBI){ids.add(k.a);ids.add(k.b);ids.add(k.ergibt)}
  for(const i of ids)assert.ok(GEGENSTAENDE[i]&&GEGENSTAENDE[i].name&&GEGENSTAENDE[i].e,'Gegenstand ohne Eintrag: '+i);
});

test('Das Klavier verlangt alle drei gehörten Stücke, jedes hat einen Hören-Ort',()=>{
  const klavier=RAEUME.arbeitszimmer.orte.find(o=>o.id==='klavier');
  assert.deepEqual([...klavier.braucht].sort(),['gehoert:marsch','gehoert:walzer','gehoert:zuckerfee']);
  const hoeren=Object.values(RAEUME).flatMap(x=>x.orte.filter(o=>o.art==='hoeren').map(o=>o.melodie));
  assert.deepEqual(hoeren.sort(),['marsch','walzer','zuckerfee']);
});

test('Tippstellen liegen mindestens 20 Einheiten auseinander',()=>{
  for(const[id,r]of Object.entries(RAEUME))r.orte.forEach((a,i)=>r.orte.slice(i+1).forEach(b=>
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=20,id+': Beschriftungen von '+a.id+' und '+b.id+' überdecken sich (Abstand '+Math.hypot(a.x-b.x,a.y-b.y).toFixed(1)+')')));
});
