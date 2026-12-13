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
  assert.deepEqual(r,{art:'gegenstand',gibt:'schluessel',blatt:null,lines:['E|Eine Dose.']});
  assert.deepEqual(z.tasche,['schluessel']);
  assert.deepEqual(WELT.ausloesen(z,R,'dose'),{art:'leer'});
  assert.deepEqual(z.tasche,['schluessel']);
});

test('Tür ohne Schlüssel ist gesperrt und nennt den Grund',()=>{
  const{R,z}=spiel();
  const r=WELT.ausloesen(z,R,'tuer');
  assert.deepEqual(r,{art:'gesperrt',sperrgrund:'P|Zu.',fehlt:['schluessel'],hatGegenstand:false});
  assert.equal(z.raum,'a');
});

test('Schlüssel in der Tasche, aber nicht benutzt: gesperrt mit Hinweis auf das Benutzen',()=>{
  const{R,z}=spiel();WELT.ausloesen(z,R,'dose');
  const r=WELT.ausloesen(z,R,'tuer');
  assert.deepEqual(r,{art:'gesperrt',sperrgrund:'P|Zu.',fehlt:['schluessel'],hatGegenstand:true});
  assert.equal(WELT.ausloesen(z,R,'tuer','stein').art,'gesperrt');
});

test('Schlüssel benutzt: Raumwechsel, Position am Eingang, Schlüssel bleibt',()=>{
  const{R,z}=spiel();WELT.ausloesen(z,R,'dose');
  const r=WELT.ausloesen(z,R,'tuer','schluessel');
  assert.deepEqual(r,{art:'ausgang',raum:'b',eingang:'tuer',darstellung:'platz'});
  assert.equal(z.raum,'b');assert.deepEqual(z.pos,[5,50]);assert.deepEqual(z.tasche,['schluessel']);
});

test('Rätsel: erst auslösen, dann lösen setzt Flagge und gibt Gegenstand und Blatt; danach leer',()=>{
  const{R,z}=spiel();z.raum='b';R.b.orte.find(o=>o.id==='raetsel').blatt='b2';
  assert.equal(WELT.ausloesen(z,R,'tor').art,'gesperrt');
  assert.deepEqual(WELT.ausloesen(z,R,'raetsel'),{art:'raetsel',raetsel:{code:'?',ans:'1234'},ort:'raetsel'});
  assert.equal(z.flaggen.offen,undefined);assert.deepEqual(z.erledigt,{});
  assert.deepEqual(WELT.geloest(z,R,'raetsel'),{art:'geloest',gibt:'stein',blatt:'b2',lines:['E|Klick.']});
  assert.equal(z.flaggen.offen,true);assert.deepEqual(z.tasche,['stein']);assert.deepEqual(z.blaetter,['b2']);
  assert.deepEqual(WELT.ausloesen(z,R,'raetsel'),{art:'leer'});
  assert.deepEqual(WELT.ausloesen(z,R,'tor'),{art:'ausgang',raum:'a',eingang:'von_b',darstellung:'karte'});
});

test('Figur: Reaktionen wechseln reihum',()=>{
  const{R,z}=spiel();z.raum='b';
  assert.deepEqual(WELT.ausloesen(z,R,'hans'),{art:'figur',lines:['T|Eins']});
  const t=()=>WELT.ausloesen(z,R,'hans').lines[0];
  assert.deepEqual([t(),t()],['T|Zwei','T|Eins']);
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
  WELT.ausloesen(z,R,'tuer','schluessel');WELT.ausloesen(z,R,'zurueck');
  assert.equal(z.raum,'a');assert.equal(h(),null);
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
  assert.deepEqual(WELT.ausloesen(z,R,'blatt'),{art:'gegenstand',gibt:null,blatt:'b1',lines:['E|Ein Blatt.']});
  assert.deepEqual(z.blaetter,['b1']);
  assert.deepEqual(WELT.ausloesen(z,R,'blatt'),{art:'leer'});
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
  Object.assign(R.b.orte.find(o=>o.id==='zurueck'),{flagge:'gegangen',gibt:'kompass',blatt:'b3'});
  assert.deepEqual(WELT.ausloesen(z,R,'zurueck'),{art:'ausgang',raum:'a',eingang:'von_b',darstellung:'platz'});
  assert.equal(z.raum,'a');assert.equal(z.erledigt['b.zurueck'],true);assert.equal(z.flaggen.gegangen,true);
  assert.deepEqual(z.tasche,['kompass']);assert.deepEqual(z.blaetter,['b3']);
  z.pos[0]=0;assert.deepEqual(R.a.eingaenge.von_b,[95,50]);
});

test('Unbekannter Raum oder Eingang wirft eine klare Meldung und lässt den Zustand unverändert',()=>{
  const{R,z}=spiel();
  R.a.orte.push({id:'x',art:'ausgang',x:0,y:0,cap:'x',ziel:['nirgends','start'],gibt:'luft'},{id:'y',art:'ausgang',x:0,y:0,cap:'y',ziel:['b','kein_eingang'],gibt:'luft'});
  const vorher=WELT.klon(z);
  assert.throws(()=>WELT.ausloesen(z,R,'x'),/Raum fehlt: nirgends/);assert.deepEqual(z,vorher);
  assert.throws(()=>WELT.ausloesen(z,R,'y'),/Eingang fehlt: b\.kein_eingang/);assert.deepEqual(z,vorher);
  assert.throws(()=>WELT.neu(R,{raum:'nirgends',eingang:'start'}),/Raum fehlt: nirgends/);
  assert.throws(()=>WELT.neu(R,{raum:'a',eingang:'x'}),/Eingang fehlt: a\.x/);
  z.raum='nirgends';
  assert.throws(()=>WELT.ausloesen(z,R,'dose'),/Raum fehlt: nirgends/);
  assert.throws(()=>WELT.geloest(z,R,'dose'),/Raum fehlt: nirgends/);
  assert.throws(()=>WELT.hinweis(z,R,[]),/Raum fehlt: nirgends/);
});

test('Sperre ohne eigenen Grund: Standardsatz',()=>{
  const{R,z}=spiel();z.raum='b';
  delete R.b.orte.find(o=>o.id==='tor').sperrgrund;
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
  const{R,z}=spiel(),K0=WELT.klon(KOMBI);
  WELT.ausloesen(z,R,'dose');WELT.hinweis(z,R,[]);WELT.ausloesen(z,R,'tuer','schluessel');
  WELT.ausloesen(z,R,'hans');WELT.ausloesen(z,R,'raetsel');WELT.geloest(z,R,'raetsel');
  WELT.hinweis(z,R,KOMBI);WELT.kombinieren(z,KOMBI,'stein','schluessel');WELT.ausloesen(z,R,'tor');
  assert.equal(z.raum,'a');assert.deepEqual(z.tasche,['zauberstein']);
  assert.deepEqual(R,welt());assert.deepEqual(KOMBI,K0);
});

for(const art of['ansehen','figur','ausgang'])test('Gegenstand eines '+art+'-Orts wird nicht noch einmal geschenkt, wenn er verbraucht wurde',()=>{
  const{R,z}=spiel();
  R.a.orte.push({id:'q',art,x:0,y:0,cap:'q',gibt:'stein',lines:['E|Q.'],reaktionen:[['T|Q']],ziel:['b','tuer']});
  WELT.ausloesen(z,R,'dose');WELT.ausloesen(z,R,'q');z.raum='a';
  assert.deepEqual(z.tasche,['schluessel','stein']);
  WELT.kombinieren(z,KOMBI,'stein','schluessel');
  WELT.ausloesen(z,R,'q');
  assert.deepEqual(z.tasche,['zauberstein']);
});

test('Ansehen mit Blatt und Gegenstand, zweimal angetippt: je genau ein Eintrag',()=>{
  const{R,z}=spiel();
  R.a.orte.push({id:'brief',art:'ansehen',x:0,y:0,cap:'Brief',blatt:'b1',gibt:'siegel',lines:['E|Ein Brief.']});
  WELT.ausloesen(z,R,'brief');WELT.ausloesen(z,R,'brief');
  assert.deepEqual(z.blaetter,['b1']);assert.deepEqual(z.tasche,['siegel']);
});

test('Kombinieren: mit nur einem der beiden Gegenstände geht es nicht',()=>{
  const{z}=spiel();z.tasche=['stein'];
  assert.deepEqual(WELT.kombinieren(z,KOMBI,'stein','schluessel'),{ok:false});assert.deepEqual(z.tasche,['stein']);
  assert.deepEqual(WELT.kombinieren(z,KOMBI,'schluessel','stein'),{ok:false});assert.deepEqual(z.tasche,['stein']);
});

test('Kombinieren: liegt das Ergebnis schon in der Tasche, kommt es nicht doppelt hinein',()=>{
  const{z}=spiel();z.tasche=['stein','schluessel','zauberstein'];
  assert.equal(WELT.kombinieren(z,KOMBI,'stein','schluessel').ok,true);
  assert.deepEqual(z.tasche,['zauberstein']);
});

test('Hinweise: der Kombinationshinweis kommt erst, wenn beide Gegenstände in der Tasche sind',()=>{
  for(const t of[['stein'],['schluessel']]){const{R,z}=spiel();z.tasche=t;assert.equal(WELT.hinweis(z,R,KOMBI).text,'P|d1')}
  const{R,z}=spiel();z.tasche=['stein','schluessel'];
  assert.deepEqual(WELT.hinweis(z,R,KOMBI),{text:'P|k1',stufe:0});
});

test('Hinweise: der Zähler läuft je Raum eigenständig, auch bei gleicher Ort-ID',()=>{
  const{R,z}=spiel();
  R.a.orte=[{id:'x',art:'ansehen',x:0,y:0,cap:'x',hinweise:['P|a1','P|a2','P|a3']}];
  R.b.orte.push({id:'x',art:'ansehen',x:0,y:0,cap:'x',hinweise:['P|b1','P|b2','P|b3']});
  const h=()=>WELT.hinweis(z,R,[]);
  assert.deepEqual(folge(2,h),['P|a1','P|a2']);
  z.raum='b';assert.deepEqual(h(),{text:'P|b1',stufe:0});
  z.raum='a';assert.deepEqual(h(),{text:'P|a3',stufe:2});
});

test('Rätsel-Ort mit Gegenstand: die Sperre öffnet sich erst nach dem Lösen',()=>{
  const{R,z}=spiel();z.raum='b';z.tasche=['schluessel'];
  R.b.orte.find(o=>o.id==='raetsel').mit='schluessel';
  assert.equal(WELT.ausloesen(z,R,'raetsel').art,'gesperrt');
  assert.equal(WELT.ausloesen(z,R,'raetsel','schluessel').art,'raetsel');
  assert.equal(WELT.ausloesen(z,R,'raetsel').art,'gesperrt');
  WELT.geloest(z,R,'raetsel');
  assert.equal(WELT.ausloesen(z,R,'raetsel').art,'leer');
});

test('zeilenVon und zeilenKombi liefern jede gesprochene Zeile',()=>{
  const o={id:'o',sperrgrund:'P|sperre',lines:['E|l1','E|l2'],nach:['E|n1'],hinweise:['P|h1','P|h2','P|h3'],reaktionen:[['T|r1','T|r2'],['T|r3']],raetsel:{why:'E|why',intro:'E|intro'}};
  const alle=['P|sperre','E|l1','E|l2','E|n1','P|h1','P|h2','P|h3','T|r1','T|r2','T|r3','E|why','E|intro'];
  assert.deepEqual(WELT.zeilenVon(o).sort(),alle.sort());
  assert.deepEqual(WELT.zeilenVon({id:'leer',raetsel:{code:'?'}}),[]);
  assert.deepEqual(WELT.zeilenKombi({lines:['E|z'],hinweise:['P|k1','P|k2','P|k3']}).sort(),['E|z','P|k1','P|k2','P|k3']);
  assert.deepEqual(WELT.zeilenKombi({}),[]);
});
