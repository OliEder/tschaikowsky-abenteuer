/* Tests der Spielwelt-Regeln mit einer kleinen eigenen Beispielwelt (unabhängig vom Inhalt in raeume.js). */
const test=require('node:test'),assert=require('node:assert/strict');
const WELT=require('../welt.js');

const{welt,KOMBI,START}=require('./beispielwelt.js');
const spiel=()=>{const R=welt();return{R,z:WELT.neu(R,START)}};
const folge=(n,h)=>Array.from({length:n},()=>h().text);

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
  assert.deepEqual(folge(4,h),['P|d1','P|d2','P|d3','P|d3']);
  assert.deepEqual(h(),{text:'P|d3',stufe:2});
  WELT.ausloesen(z,R,'dose');
  assert.deepEqual(h(),{text:'P|t1',stufe:0});
  WELT.ausloesen(z,R,'tuer','schluessel');
  assert.equal(h(),null);
});

test('Hinweise: eine mögliche Kombination hat Vorrang',()=>{
  const{R,z}=spiel();z.tasche=['stein','schluessel'];
  assert.equal(WELT.hinweis(z,R,KOMBI).text,'P|k1');
  assert.equal(WELT.hinweis(z,R,[]).text,'P|d1');
});

test('Gegenstand benutzt, aber nicht in der Tasche: die Tür bleibt zu',()=>{
  const{R,z}=spiel();
  const r=WELT.ausloesen(z,R,'tuer','schluessel');
  assert.equal(r.art,'gesperrt');assert.deepEqual(r.fehlt,['schluessel']);assert.equal(r.hatGegenstand,false);assert.equal(z.raum,'a');
});

test('Aufgeschlossene Tür bleibt offen, auch ohne erneutes Benutzen',()=>{
  const{R,z}=spiel();WELT.ausloesen(z,R,'dose');WELT.ausloesen(z,R,'tuer','schluessel');
  assert.equal(WELT.ausloesen(z,R,'zurueck').art,'ausgang');assert.equal(z.raum,'a');
  assert.equal(WELT.ausloesen(z,R,'tuer').art,'ausgang');assert.equal(z.raum,'b');
});

test('Notenblatt: kommt genau einmal in die Blätter, auch beim zweiten Antippen',()=>{
  const{R,z}=spiel();
  R.a.orte.push({id:'blatt',art:'gegenstand',x:30,y:50,cap:'Blatt',blatt:'b1',lines:['E|Ein Blatt.']});
  assert.equal(WELT.ausloesen(z,R,'blatt').blatt,'b1');assert.deepEqual(z.blaetter,['b1']);
  assert.equal(WELT.ausloesen(z,R,'blatt').art,'leer');
  assert.deepEqual(z.blaetter,['b1']);assert.deepEqual(z.tasche,[]);
});

test('Ansehen: liefert die Zeilen, setzt Flagge und erledigt, lässt sich wiederholen',()=>{
  const{R,z}=spiel();
  R.a.orte.push({id:'schild',art:'ansehen',x:20,y:50,cap:'Schild',flagge:'gelesen',lines:['E|Ein Schild.']});
  const r=WELT.ausloesen(z,R,'schild');
  assert.deepEqual(r,{art:'ansehen',lines:['E|Ein Schild.']});
  assert.equal(z.flaggen.gelesen,true);assert.equal(z.erledigt['a.schild'],true);
  assert.deepEqual(WELT.ausloesen(z,R,'schild'),r);
});

test('Figur mit Flagge setzt die Flagge',()=>{
  const{R,z}=spiel();z.raum='b';
  R.b.orte.find(o=>o.id==='hans').flagge='gegruesst';
  assert.equal(z.flaggen.gegruesst,undefined);
  WELT.ausloesen(z,R,'hans');
  assert.equal(z.flaggen.gegruesst,true);assert.equal(z.erledigt['b.hans'],true);
});

test('Ausgang: gilt als erledigt, wirkt wie jeder Ort, Position ist eine Kopie',()=>{
  const{R,z}=spiel();z.raum='b';
  R.b.orte.find(o=>o.id==='zurueck').flagge='gegangen';
  WELT.ausloesen(z,R,'zurueck');
  assert.equal(z.raum,'a');assert.equal(z.erledigt['b.zurueck'],true);assert.equal(z.flaggen.gegangen,true);
  z.pos[0]=0;assert.deepEqual(R.a.eingaenge.von_b,[95,50]);
});

test('Ausgang mit unbekanntem Ziel wirft und lässt den Zustand unverändert',()=>{
  const{R,z}=spiel();
  R.a.orte.push({id:'x',art:'ausgang',x:0,y:0,cap:'x',ziel:['nirgends','start'],gibt:'luft'},{id:'y',art:'ausgang',x:0,y:0,cap:'y',ziel:['b','kein_eingang'],gibt:'luft'});
  const vorher=WELT.klon(z);
  assert.throws(()=>WELT.ausloesen(z,R,'x'));assert.deepEqual(z,vorher);
  assert.throws(()=>WELT.ausloesen(z,R,'y'));assert.deepEqual(z,vorher);
});

test('Sperre ohne eigenen Grund: Standardsatz',()=>{
  const{R,z}=spiel();z.raum='b';
  const r=WELT.ausloesen(z,R,'tor');
  assert.equal(r.sperrgrund,'P|Das geht noch nicht.');assert.deepEqual(r.fehlt,['offen']);assert.equal(r.hatGegenstand,false);
});

test('Hinweise: Kombinationshinweise zählen eigens weiter, die Ort-Hinweise bleiben unberührt',()=>{
  const{R,z}=spiel();z.tasche=['stein','schluessel'];
  assert.deepEqual(folge(4,()=>WELT.hinweis(z,R,KOMBI)),['P|k1','P|k2','P|k3','P|k3']);
  assert.equal(WELT.hinweis(z,R,[]).text,'P|d1');
});

test('Rätsel zweimal als gelöst gemeldet: das zweite Mal bewirkt nichts',()=>{
  const{R,z}=spiel();z.raum='b';
  WELT.ausloesen(z,R,'raetsel');WELT.geloest(z,R,'raetsel');
  const vorher=WELT.klon(z);
  assert.deepEqual(WELT.geloest(z,R,'raetsel'),{art:'geloest',gibt:null,blatt:null,lines:[]});
  assert.deepEqual(z,vorher);assert.deepEqual(z.tasche,['stein']);
});

test('geloest an einem Ort, der kein Rätsel ist, bewirkt nichts',()=>{
  const{R,z}=spiel();
  assert.deepEqual(WELT.geloest(z,R,'dose'),{art:'geloest',gibt:null,blatt:null,lines:[]});
  assert.deepEqual(z.tasche,[]);assert.deepEqual(z.erledigt,{});
});

test('Sperre mit Flagge und Gegenstand: hatGegenstand nur, wenn allein das Benutzen fehlt',()=>{
  const{R,z}=spiel();z.raum='b';
  R.b.orte.push({id:'kiste',art:'ansehen',x:60,y:50,cap:'Kiste',braucht:['offen'],mit:'schluessel',lines:['E|Auf.']});
  const kiste=benutzt=>WELT.ausloesen(z,R,'kiste',benutzt);
  let r=kiste();assert.deepEqual(r.fehlt,['offen','schluessel']);assert.equal(r.hatGegenstand,false);
  z.tasche=['schluessel'];
  r=kiste();assert.deepEqual(r.fehlt,['offen','schluessel']);assert.equal(r.hatGegenstand,false);
  r=kiste('schluessel');assert.deepEqual(r.fehlt,['offen']);assert.equal(r.hatGegenstand,false);
  z.flaggen.offen=true;
  r=kiste();assert.deepEqual(r.fehlt,['schluessel']);assert.equal(r.hatGegenstand,true);
  assert.equal(kiste('schluessel').art,'ansehen');
});

test('Unbekannter Ort wirft einen Fehler',()=>{
  const{R,z}=spiel();
  assert.throws(()=>WELT.ausloesen(z,R,'gibt_es_nicht'),/Ort fehlt: a\.gibt_es_nicht/);
  assert.throws(()=>WELT.ort(R,'b','dose'),/Ort fehlt: b\.dose/);
});

test('Durchspiel: die Daten bleiben unverändert',()=>{
  const{R,z}=spiel();
  WELT.ausloesen(z,R,'dose');WELT.hinweis(z,R,[]);WELT.ausloesen(z,R,'tuer','schluessel');
  WELT.ausloesen(z,R,'hans');WELT.ausloesen(z,R,'raetsel');WELT.geloest(z,R,'raetsel');
  WELT.hinweis(z,R,KOMBI);WELT.kombinieren(z,KOMBI,'stein','schluessel');WELT.ausloesen(z,R,'tor');
  assert.equal(z.raum,'a');assert.deepEqual(z.tasche,['zauberstein']);
  assert.deepEqual(R,welt());
});
