/* Tests für den Inhalt in raeume.js (Prototyp): Struktur, Lösbarkeit, Dateien. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const PRUEFUNG=require('../pruefung.js');
const{RAEUME,KOMBI,GEGENSTAENDE,KARTE,START,ZIEL}=require('../raeume.js');
const wurzel=path.join(__dirname,'..');
const da=f=>assert.ok(fs.existsSync(path.join(wurzel,f)),'Datei fehlt: '+f);

test('Struktur der Räume ist in Ordnung',()=>{
  assert.deepEqual(PRUEFUNG.pruefen(RAEUME,KOMBI,START),[]);
});

test('Der Prototyp ist lösbar, ohne Sackgasse, und führt durch alle Räume',()=>{
  const r=PRUEFUNG.loesbar(RAEUME,KOMBI,START,ZIEL);
  assert.equal(r.loesbar,true);
  assert.deepEqual(r.sackgassen,[]);
  assert.deepEqual(r.nie,[]);
  assert.deepEqual(r.raeume.sort(),Object.keys(RAEUME).sort());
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

test('Bilder, Klänge und Figuren existieren',()=>{
  for(const r of Object.values(RAEUME)){
    da(r.bild);
    for(const o of r.orte)if(o.raetsel&&o.raetsel.clip)da('audio/'+o.raetsel.clip+'.mp3');
  }
  for(const f of['pip','tsch','erz','koenig'])da('img/fig/'+f+'.webp');
});

test('Die Karte kennt jeden Raum und jeder Kartenpunkt liegt auf dem Pfad',()=>{
  for(const raum of Object.keys(RAEUME))assert.ok(KARTE.punkte[KARTE.raumPunkt[raum]],'Raum ohne Kartenpunkt: '+raum);
  for(const[x,y]of Object.values(KARTE.punkte).map(p=>p.slice(0,2)))
    assert.ok(KARTE.pfad.some(([px,py])=>px===x&&py===y),'Kartenpunkt nicht auf dem Pfad: '+x+','+y);
});

test('Tippstellen liegen mindestens 20 Einheiten auseinander',()=>{
  for(const[id,r]of Object.entries(RAEUME))r.orte.forEach((a,i)=>r.orte.slice(i+1).forEach(b=>
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=20,id+': Beschriftungen von '+a.id+' und '+b.id+' überdecken sich (Abstand '+Math.hypot(a.x-b.x,a.y-b.y).toFixed(1)+')')));
});
