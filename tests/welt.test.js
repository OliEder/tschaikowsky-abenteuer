/* Tests der Spielwelt-Regeln mit einer kleinen eigenen Beispielwelt (unabhängig vom Inhalt in raeume.js). */
const test=require('node:test'),assert=require('node:assert/strict');
const WELT=require('../welt.js');

const{welt,KOMBI,START}=require('./beispielwelt.js');
const spiel=()=>{const R=welt();return{R,z:WELT.neu(R,START)}};

test('neu: Startraum, Position als Kopie, leere Tasche',()=>{
  const{R,z}=spiel();
  assert.equal(z.raum,'a');assert.deepEqual(z.pos,[5,50]);assert.deepEqual(z.tasche,[]);
  z.pos[0]=99;assert.deepEqual(R.a.eingaenge.start,[5,50]);
});

test('Gegenstand wandert in die Tasche und ist danach leer',()=>{
  const{R,z}=spiel();
  const r=WELT.ausloesen(z,R,'dose');
  assert.equal(r.art,'gegenstand');assert.equal(r.gibt,'schluessel');assert.deepEqual(r.lines,['E|Eine Dose.']);
  assert.deepEqual(z.tasche,['schluessel']);
  assert.equal(WELT.ausloesen(z,R,'dose').art,'leer');
  assert.deepEqual(z.tasche,['schluessel']);
});

test('Tür ohne Schlüssel ist gesperrt und nennt den Grund',()=>{
  const{R,z}=spiel();
  const r=WELT.ausloesen(z,R,'tuer');
  assert.equal(r.art,'gesperrt');assert.equal(r.sperrgrund,'P|Zu.');assert.deepEqual(r.fehlt,['schluessel']);
  assert.equal(r.hatGegenstand,false);assert.equal(z.raum,'a');
});

test('Schlüssel in der Tasche, aber nicht benutzt: gesperrt mit Hinweis auf das Benutzen',()=>{
  const{R,z}=spiel();WELT.ausloesen(z,R,'dose');
  const r=WELT.ausloesen(z,R,'tuer');
  assert.equal(r.art,'gesperrt');assert.equal(r.hatGegenstand,true);
  assert.equal(WELT.ausloesen(z,R,'tuer','stein').art,'gesperrt');
});

test('Schlüssel benutzt: Raumwechsel, Position am Eingang, Schlüssel bleibt',()=>{
  const{R,z}=spiel();WELT.ausloesen(z,R,'dose');
  const r=WELT.ausloesen(z,R,'tuer','schluessel');
  assert.deepEqual(r,{art:'ausgang',raum:'b',eingang:'tuer',darstellung:'platz'});
  assert.equal(z.raum,'b');assert.deepEqual(z.pos,[5,50]);assert.deepEqual(z.tasche,['schluessel']);
});

test('Rätsel: erst auslösen, dann lösen setzt Flagge und gibt Gegenstand; danach leer',()=>{
  const{R,z}=spiel();z.raum='b';
  assert.equal(WELT.ausloesen(z,R,'tor').art,'gesperrt');
  const r=WELT.ausloesen(z,R,'raetsel');
  assert.equal(r.art,'raetsel');assert.equal(r.raetsel.ans,'1');assert.equal(z.flaggen.offen,undefined);
  const g=WELT.geloest(z,R,'raetsel');
  assert.deepEqual(g.lines,['E|Klick.']);assert.equal(z.flaggen.offen,true);assert.deepEqual(z.tasche,['stein']);
  assert.equal(WELT.ausloesen(z,R,'raetsel').art,'leer');
  assert.equal(WELT.ausloesen(z,R,'tor').art,'ausgang');
});

test('Figur: Reaktionen wechseln reihum',()=>{
  const{R,z}=spiel();z.raum='b';
  const t=()=>WELT.ausloesen(z,R,'hans').lines[0];
  assert.deepEqual([t(),t(),t()],['T|Eins','T|Zwei','T|Eins']);
});

test('Kombinieren: beide Reihenfolgen, ersetzt beide, sonst nichts',()=>{
  const z=WELT.neu(welt(),START);z.tasche=['stein','schluessel'];
  assert.equal(WELT.kombinieren(z,KOMBI,'stein','stein').ok,false);
  assert.equal(WELT.kombinieren(z,KOMBI,'stein','fehlt').ok,false);
  const r=WELT.kombinieren(z,KOMBI,'schluessel','stein');
  assert.deepEqual(r,{ok:true,ergibt:'zauberstein',lines:['E|Zusammen.']});
  assert.deepEqual(z.tasche,['zauberstein']);
  z.tasche=['x','y'];assert.equal(WELT.kombinieren(z,KOMBI,'x','y').ok,false);assert.deepEqual(z.tasche,['x','y']);
});

test('Hinweise: drei Stufen je Sperre, bleibt auf der letzten, nächste Sperre beginnt neu',()=>{
  const{R,z}=spiel();
  const h=()=>WELT.hinweis(z,R,[]);
  assert.deepEqual([h().text,h().text,h().text,h().text],['P|d1','P|d2','P|d3','P|d3']);
  WELT.ausloesen(z,R,'dose');
  assert.deepEqual([h().text,h().stufe],['P|t1',1]);
  WELT.ausloesen(z,R,'tuer','schluessel');
  assert.equal(h(),null);
});

test('Hinweise: eine mögliche Kombination hat Vorrang',()=>{
  const{R,z}=spiel();z.tasche=['stein','schluessel'];
  assert.equal(WELT.hinweis(z,R,KOMBI).text,'P|k1');
  assert.equal(WELT.hinweis(z,R,[]).text,'P|d1');
});
