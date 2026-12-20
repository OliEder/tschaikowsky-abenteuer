/* Tests der reinen Teile der Atmo-Töne (ansicht/atmo.js), ohne Browser. Der Browser-Test steht in tests/e2e/atmo.spec.js. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const{atmoFuer,atmoAbstandS,atmoWahl,atmoVorrangFaktor,atmoLaut,atmoG,atmoWert,atmoZiel,ATMO_PEGEL,ATMO_DATEI,ATMO_RAEUME,ATMO_SPRACHE_FAKTOR,ATMO_ERSTES_FRUEHESTENS_S}=require('../ansicht.js');
const{RAEUME}=require('../raeume.js');
const ROOT=path.join(__dirname,'..');
const nah=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<=e,a+' ≠ '+b);

test('Tabelle: jeder genannte Raum gibt es, jede Datei liegt unter audio/atmo/ und ist da',()=>{
  const dateien=new Set();
  for(const[id,t]of Object.entries(ATMO_RAEUME)){
    assert.ok(RAEUME[id],'Raum fehlt: '+id);
    assert.ok(Object.keys(t.grund).length>0,id+': ohne Grund');
    for(const n of[...Object.keys(t.grund),...Object.keys(t.einzel)]){assert.ok(ATMO_DATEI[n],id+': Datei unbekannt '+n);dateien.add(n)}
    for(const a of[...Object.values(t.grund),...Object.values(t.einzel)])assert.ok(a>0&&a<=1,id+': Anteil außerhalb von 0 bis 1');
    assert.ok(t.abstand>=ATMO_ERSTES_FRUEHESTENS_S,id+': mittlerer Abstand');
  }
  for(const[n,d]of Object.entries(ATMO_DATEI)){assert.match(d,/^audio\/atmo\/[a-z]+\.mp3$/,n);assert.ok(fs.existsSync(path.join(ROOT,d)),'Datei fehlt: '+d)}
  assert.ok(!dateien.has('kutsche'),'die Kutsche ist heute nicht eingebaut');
});
test('Tabelle: Markt und Straßen wie am 20.12.2026 abgenommen; Innenräume und Hafen ohne Atmo',()=>{
  assert.deepEqual(JSON.parse(JSON.stringify(atmoFuer('markt'))),{grund:{wind:.25,gemurmel:.35},einzel:{schlitten:.30},abstand:35});
  const strassen=['theater_aussen','plakatwand','buchladen_aussen','suesswaren_aussen','buehnenbau_aussen','kaffeehaus_aussen','instrumentenbauer_aussen'];
  for(const r of strassen)assert.deepEqual(JSON.parse(JSON.stringify(atmoFuer(r))),{grund:{wind:.45},einzel:{glocke:.25},abstand:70},r);
  assert.equal(Object.keys(ATMO_RAEUME).length,1+strassen.length);
  for(const r of['foyer','buero','hafen','kaffeehaus','teestube','ballettsaal','loge','constructor','toString'])assert.equal(atmoFuer(r),null,r);
  assert.equal(atmoFuer(null),null);assert.equal(ATMO_PEGEL,1);
});
test('Abstand der Einzelgeräusche: zwischen der Hälfte und dem Anderthalbfachen des Mittels',()=>{
  nah(atmoAbstandS(35,0),17.5);nah(atmoAbstandS(35,1),52.5);nah(atmoAbstandS(70,.5),70);
  nah(atmoAbstandS(70,-3),35);nah(atmoAbstandS(70,9),105); // außerhalb von 0 bis 1 wird begrenzt
  for(let i=0;i<=100;i++){const a=atmoAbstandS(70,i/100);assert.ok(a>=35&&a<=105)}
});
test('Auswahl des Einzelgeräuschs: aus den vorhandenen, ohne die fehlenden',()=>{
  assert.equal(atmoWahl({glocke:.25},.7),'glocke');assert.equal(atmoWahl({},.3),null);assert.equal(atmoWahl(null,.3),null);
  assert.equal(atmoWahl({a:1,b:1},0),'a');assert.equal(atmoWahl({a:1,b:1},.99),'b');assert.equal(atmoWahl({a:1,b:1},1),'b');
  assert.equal(atmoWahl({glocke:.25},.5,{glocke:true}),null);assert.equal(atmoWahl({a:1,b:1},0,{a:true}),'b');
});
test('Vorrang: bei Musik aus, bei Sprache ein Drittel, sonst voll; Musik geht vor Sprache',()=>{
  assert.equal(atmoVorrangFaktor({musik:true,sprache:false}),0);
  assert.equal(atmoVorrangFaktor({musik:true,sprache:true}),0);
  nah(atmoVorrangFaktor({musik:false,sprache:true}),1/3);nah(ATMO_SPRACHE_FAKTOR,1/3);
  assert.equal(atmoVorrangFaktor({musik:false,sprache:false}),1);assert.equal(atmoVorrangFaktor(null),1);
});
test('Lautstärke: Anteil mal Pegel mal Vorrang, stumm ist 0, immer in 0 bis 1',()=>{
  nah(atmoLaut(.45,1,false),.45*ATMO_PEGEL);nah(atmoLaut(.45,1/3,false),.15*ATMO_PEGEL);
  assert.equal(atmoLaut(.45,0,false),0);assert.equal(atmoLaut(.45,1,true),0);assert.equal(atmoLaut(3,1,false),ATMO_PEGEL>=1?1:3*ATMO_PEGEL);
  assert.equal(atmoLaut(-1,1,false),0);
});
test('Verlauf: linear in der Einblendzeit, gleiches Ziel ändert nichts, Richtung wählt die Dauer',()=>{
  const g=atmoG(0);assert.equal(atmoWert(g,500),0);
  atmoZiel(g,.4,1000,1.5,1);
  nah(atmoWert(g,1000),0);nah(atmoWert(g,1750),.2);nah(atmoWert(g,2500),.4);nah(atmoWert(g,9000),.4);
  atmoZiel(g,.4,1800,9,9);assert.equal(g.t0,1000); // gleiches Ziel: kein Neustart
  atmoZiel(g,0,1750,1.5,1);nah(atmoWert(g,1750),.2);nah(atmoWert(g,2250),.1);nah(atmoWert(g,2750),0); // mitten im Einblenden zurück: ab dem jetzigen Wert, in 1 Sekunde
  const h=atmoG(1);atmoZiel(h,0,0,1.5,.4);nah(atmoWert(h,200),.5);nah(atmoWert(h,400),0);
});
