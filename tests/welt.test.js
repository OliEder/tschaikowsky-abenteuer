/* Tests der Spielwelt-Regeln mit einer kleinen eigenen Beispielwelt (unabhängig vom Inhalt in raeume.js). */
const test=require('node:test'),assert=require('node:assert/strict');
const WELT=require('../welt.js');

const{welt,KOMBI,START}=require('./beispielwelt.js');
const spiel=()=>{const R=welt();return{R,z:WELT.neu(R,START)}};
const folge=(n,h)=>Array.from({length:n},()=>h().text);
/* Pip nach einer neuen Handlung des Kindes (K16c: ohne neue Handlung steigert Pip die Stufe nicht); die Tests bis K10 prüfen die Stufen, nicht das Warten */
const tat=z=>{if(!z.zaehler||typeof z.zaehler!=='object')z.zaehler={verweise:0,zuletzt:{}};z.zaehler.fortschritt=(Number.isFinite(z.zaehler.fortschritt)?z.zaehler.fortschritt:0)+1};
const pip=(z,...a)=>{tat(z);return WELT.hinweis(z,...a)};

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
  assert.deepEqual(WELT.geloest(z,R,'raetsel'),{art:'geloest',gibt:'stein',blatt:'b2',lines:['E|Klick.'],wissen:null});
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

test('Kombinieren: eine Kombination mit flagge setzt sie beim Gelingen, sonst nicht; ohne flagge bleibt flaggen leer',()=>{
  const K=[{...KOMBI[0],flagge:'ganz'}],z=WELT.neu(welt(),START);z.tasche=['stein'];
  assert.equal(WELT.kombinieren(z,K,'stein','schluessel').ok,false);assert.deepEqual(z.flaggen,{},'ohne beide Teile keine Flagge');
  z.tasche=['stein','schluessel'];
  assert.deepEqual(WELT.kombinieren(z,K,'stein','schluessel'),{ok:true,ergibt:'zauberstein',lines:['E|Zusammen.']});
  assert.deepEqual(z.flaggen,{ganz:true});
  const y=WELT.neu(welt(),START);y.tasche=['stein','schluessel'];WELT.kombinieren(y,KOMBI,'stein','schluessel');
  assert.deepEqual(y.flaggen,{});
});

test('Hinweise: drei Stufen je Sperre, bleibt auf der letzten, nächste Sperre beginnt neu',()=>{
  const{R,z}=spiel();
  const h=()=>pip(z,R,[]);
  assert.deepEqual(folge(4,h),['P|d1','P|d2','P|d3','P|d3']);
  assert.deepEqual(h(),{text:'P|d3',stufe:2});
  WELT.ausloesen(z,R,'dose');
  assert.deepEqual(h(),{text:'P|t1',stufe:0});
  WELT.ausloesen(z,R,'tuer','schluessel');WELT.ausloesen(z,R,'zurueck');
  assert.equal(z.raum,'a');assert.equal(h(),null);
});

test('Hinweise: eine mögliche Kombination hat Vorrang',()=>{
  const{R,z}=spiel();z.tasche=['stein','schluessel'];
  assert.equal(pip(z,R,KOMBI).text,'P|k1');
  assert.equal(pip(z,R,[]).text,'P|d1');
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
  assert.throws(()=>pip(z,R,[]),/Raum fehlt: nirgends/);
});

test('Sperre ohne eigenen Grund: Standardsatz',()=>{
  const{R,z}=spiel();z.raum='b';
  delete R.b.orte.find(o=>o.id==='tor').sperrgrund;
  const r=WELT.ausloesen(z,R,'tor');
  assert.equal(r.sperrgrund,'P|Das geht noch nicht.');assert.deepEqual(r.fehlt,['offen']);assert.equal(r.hatGegenstand,false);
});

test('Hinweise: Kombinationshinweise zählen eigens weiter, die Ort-Hinweise bleiben unberührt',()=>{
  const{R,z}=spiel();z.tasche=['stein','schluessel'];
  assert.deepEqual(folge(4,()=>pip(z,R,KOMBI)),['P|k1','P|k2','P|k3','P|k3']);
  assert.equal(pip(z,R,[]).text,'P|d1');
});

test('Rätsel zweimal als gelöst gemeldet: das zweite Mal bewirkt nichts',()=>{
  const{R,z}=spiel();z.raum='b';
  WELT.ausloesen(z,R,'raetsel');WELT.geloest(z,R,'raetsel');
  const vorher=WELT.klon(z);
  assert.deepEqual(WELT.geloest(z,R,'raetsel'),{art:'geloest',gibt:null,blatt:null,lines:[],wissen:null});
  assert.deepEqual(z,vorher);assert.deepEqual(z.tasche,['stein']);
});

test('geloest an einem Ort, der kein Rätsel ist, bewirkt nichts',()=>{
  const{R,z}=spiel();
  assert.deepEqual(WELT.geloest(z,R,'dose'),{art:'geloest',gibt:null,blatt:null,lines:[],wissen:null});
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
  WELT.ausloesen(z,R,'dose');pip(z,R,[]);WELT.ausloesen(z,R,'tuer','schluessel');
  WELT.ausloesen(z,R,'hans');WELT.ausloesen(z,R,'raetsel');WELT.geloest(z,R,'raetsel');
  pip(z,R,KOMBI);WELT.kombinieren(z,KOMBI,'stein','schluessel');WELT.ausloesen(z,R,'tor');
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
  for(const t of[['stein'],['schluessel']]){const{R,z}=spiel();z.tasche=t;assert.equal(pip(z,R,KOMBI).text,'P|d1')}
  const{R,z}=spiel();z.tasche=['stein','schluessel'];
  assert.deepEqual(pip(z,R,KOMBI),{text:'P|k1',stufe:0});
});

test('Hinweise: der Zähler läuft je Raum eigenständig, auch bei gleicher Ort-ID',()=>{
  const{R,z}=spiel();
  R.a.orte=[{id:'x',art:'ansehen',x:0,y:0,cap:'x',hinweise:['P|a1','P|a2','P|a3']}];
  R.b.orte.push({id:'x',art:'ansehen',x:0,y:0,cap:'x',hinweise:['P|b1','P|b2','P|b3']});
  const h=()=>pip(z,R,[]);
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

/* Reaktionen mit Zustand (Entwurf 2026-12-14, „Zustandsabhängige Reaktionen“) */
const START_A={raum:'a',eingang:'start'};
const ortWelt=(o,mehr=[])=>{
  const R={a:{titel:'A',bild:'x.jpg',weg:[[0,50],[100,50]],eingaenge:{start:[5,50]},orte:[{id:'k',art:'ansehen',x:10,y:50,cap:'Kalender',...o},...mehr]}};
  return{R,z:WELT.neu(R,START_A)};
};
const zuf=(...w)=>{let i=0;return()=>w[i++%w.length]};
const tipp=(z,R,zufall)=>WELT.ausloesen(z,R,'k',null,zufall);
const ergebnis=(lines,reaktion=null,wissen=null,verweis=false,art='ansehen')=>({art,lines,reaktion,wissen,verweis});
const S3=[['E|s0'],['E|s1'],['E|s2']];

test('neu: Zustand für gesehene Reaktionen und Verweise',()=>{
  const{z}=ortWelt({reaktionen:[{id:'a',lines:['E|a']}]});
  assert.deepEqual(z.gesehen,{});assert.deepEqual(z.zaehler,{verweise:0,zuletzt:{}});
});

test('Reaktionen: jede neue einmal der Reihe nach, danach allgemeine Antworten',()=>{
  const{R,z}=ortWelt({reaktionen:[{id:'a',lines:['E|a']},{id:'b',lines:['E|b']}],sonst:S3});
  assert.deepEqual(tipp(z,R,zuf(0)),ergebnis(['E|a'],'a'));
  assert.deepEqual(tipp(z,R,zuf(0)),ergebnis(['E|b'],'b'));
  assert.deepEqual(tipp(z,R,zuf(0)),ergebnis(['E|s0']));
});

test('Allgemeine Antworten: nie dieselbe zweimal hintereinander, auch bei Zufallswerten an den Rändern',()=>{
  const{R,z}=ortWelt({reaktionen:[{id:'a',lines:['E|a']}],sonst:S3});
  tipp(z,R,zuf(0));
  const f=zuf(0,0.3,0.6,0.999),zeilen=Array.from({length:60},()=>tipp(z,R,f).lines[0]);
  zeilen.forEach((l,i)=>{assert.ok(['E|s0','E|s1','E|s2'].includes(l));if(i)assert.notEqual(l,zeilen[i-1])});
  assert.equal(new Set(zeilen).size,3);
});

test('Allgemeine Antworten: eine einzige darf sich wiederholen, ohne sonst bleibt die Zeilenliste leer',()=>{
  const eine=ortWelt({reaktionen:[],sonst:[['E|nur']]});
  assert.deepEqual([tipp(eine.z,eine.R,zuf(0.9)).lines,tipp(eine.z,eine.R,zuf(0.9)).lines],[['E|nur'],['E|nur']]);
  const keine=ortWelt({reaktionen:[{id:'a',lines:['E|a']}]});
  tipp(keine.z,keine.R);
  assert.deepEqual(tipp(keine.z,keine.R),ergebnis([]));
});

test('Reaktionen: wenn und nicht prüfen Flaggen',()=>{
  const{R,z}=ortWelt({reaktionen:[{id:'nachts',wenn:['nacht'],lines:['E|Nacht.']},{id:'tags',nicht:['nacht'],lines:['E|Tag.']}],sonst:S3});
  assert.equal(tipp(z,R,zuf(0)).reaktion,'tags');
  z.flaggen.nacht=true;
  assert.equal(tipp(z,R,zuf(0)).reaktion,'nachts');
  assert.equal(tipp(z,R,zuf(0)).reaktion,null);
});

test('Wissen: kommt wieder, bis es zu Ende gelesen ist',()=>{
  const{R,z}=ortWelt({reaktionen:[{id:'jahr',wissen:'jahr1892',lines:['E|1892.']},{id:'x',lines:['E|x']}],sonst:S3});
  assert.deepEqual(tipp(z,R,zuf(0)),ergebnis(['E|1892.'],'jahr','jahr1892'));
  assert.deepEqual(tipp(z,R,zuf(0)),ergebnis(['E|1892.'],'jahr','jahr1892'));
  assert.equal(z.flaggen['gelernt:jahr1892'],undefined);
  WELT.gelesen(z,'jahr1892');
  assert.equal(z.flaggen['gelernt:jahr1892'],true);
  assert.equal(tipp(z,R,zuf(0)).reaktion,'x');
});

test('Verweis: gelernt, aber das Rätsel offen: die ersten drei immer, danach nur bei Zufall unter 0,5',()=>{
  const{R,z}=ortWelt({reaktionen:[{id:'jahr',wissen:'jahr1892',verweis:['P|Steht das nicht im Notizbuch?'],lines:['E|1892.']}],sonst:S3});
  tipp(z,R);WELT.gelesen(z,'jahr1892');
  const v=ergebnis(['P|Steht das nicht im Notizbuch?'],null,null,true);
  for(let i=0;i<3;i++)assert.deepEqual(tipp(z,R,zuf(0.99)),v);
  assert.equal(z.zaehler.verweise,3);
  assert.deepEqual(tipp(z,R,zuf(0.9,0)),ergebnis(['E|s0']));
  assert.deepEqual(tipp(z,R,zuf(0.1)),v);
  assert.equal(z.zaehler.verweise,4);
});

test('Verweis: der Zähler gilt für das ganze Spiel, nicht je Ort',()=>{
  const{R,z}=ortWelt({reaktionen:[{id:'j',wissen:'w1',verweis:['P|v']},{id:'k2',wissen:'w2',verweis:['P|v']}].map(r=>({lines:['E|l'],...r})),sonst:S3});
  z.flaggen['gelernt:w1']=true;z.flaggen['gelernt:w2']=true;z.zaehler.verweise=2;
  assert.equal(tipp(z,R,zuf(0.99)).verweis,true);
  assert.equal(tipp(z,R,zuf(0.99,0)).verweis,false);
});

test('Wissen geklärt: kein Verweis mehr, wieder neue Reaktionen und allgemeine Antworten',()=>{
  const{R,z}=ortWelt({reaktionen:[{id:'jahr',wissen:'jahr1892',verweis:['P|v'],lines:['E|1892.']},{id:'x',lines:['E|x']}],sonst:S3});
  tipp(z,R);WELT.gelesen(z,'jahr1892');
  assert.equal(tipp(z,R,zuf(0.99)).verweis,true);
  z.flaggen['geklaert:jahr1892']=true;
  assert.deepEqual(tipp(z,R,zuf(0)),ergebnis(['E|x'],'x'));
  assert.deepEqual(tipp(z,R,zuf(0)),ergebnis(['E|s0']));
});

test('Wissen ohne verweis-Zeilen: nach dem Lesen wie jede andere Reaktion',()=>{
  const{R,z}=ortWelt({reaktionen:[{id:'jahr',wissen:'jahr1892',lines:['E|1892.']}],sonst:S3});
  tipp(z,R);WELT.gelesen(z,'jahr1892');
  assert.deepEqual(tipp(z,R,zuf(0)),ergebnis(['E|s0']));
});

test('Rätsel mit klaert setzt beim Lösen die Flagge geklaert',()=>{
  const{R,z}=ortWelt({reaktionen:[{id:'a',lines:['E|a']}]},[{id:'r',art:'raetsel',x:20,y:50,cap:'R',raetsel:{code:'?',ans:'1892'},klaert:['jahr1892','anderes']}]);
  WELT.ausloesen(z,R,'r');WELT.geloest(z,R,'r');
  assert.equal(z.flaggen['geklaert:jahr1892'],true);assert.equal(z.flaggen['geklaert:anderes'],true);
});

test('Figur mit Reaktionen als Objekte: art bleibt figur',()=>{
  const R={a:{titel:'A',bild:'x.jpg',weg:[[0,50],[100,50]],eingaenge:{start:[5,50]},orte:[{id:'k',art:'figur',x:10,y:50,cap:'Hans',reaktionen:[{id:'hallo',lines:['T|Hallo']}],sonst:S3}]}};
  const z=WELT.neu(R,START_A);
  assert.deepEqual(tipp(z,R,zuf(0)),ergebnis(['T|Hallo'],'hallo',null,false,'figur'));
  assert.deepEqual(tipp(z,R,zuf(0)),ergebnis(['E|s0'],null,null,false,'figur'));
});

test('Alter oder beschädigter Spielstand ohne die neuen Felder funktioniert weiter',()=>{
  const{R,z}=ortWelt({reaktionen:[{id:'a',lines:['E|a']}],sonst:S3});
  delete z.gesehen;delete z.zaehler;
  assert.equal(tipp(z,R,zuf(0)).reaktion,'a');
  z.gesehen=5;z.zaehler=null;
  assert.equal(tipp(z,R,zuf(0)).reaktion,'a');
  z.gesehen={'a.k':'kaputt'};z.zaehler={verweise:'x',zuletzt:7};
  assert.equal(tipp(z,R,zuf(0)).reaktion,'a');
  assert.equal(tipp(z,R,zuf(0)).lines[0],'E|s0');
});

test('Reaktionen als Listen von Listen verhalten sich wie bisher',()=>{
  const{R,z}=spiel();z.raum='b';
  assert.deepEqual(WELT.ausloesen(z,R,'hans'),{art:'figur',lines:['T|Eins']});
});

test('zeilenVon: Zeilen neuer Reaktionen, ihrer Verweise und der allgemeinen Antworten',()=>{
  const o={id:'o',reaktionen:[{id:'r',lines:['E|l1'],verweis:['P|v1']},{id:'s',lines:['E|l2']}],sonst:[['E|s1','E|s2'],['E|s3']]};
  assert.deepEqual(WELT.zeilenVon(o).sort(),['E|l1','E|l2','E|s1','E|s2','E|s3','P|v1']);
});

/* Gespräche (Entwurf 2026-12-14, „Gespräche“): Knoten mit höchstens zwei Sätzen, dann Antworten zur Wahl */
const gespraechWelt=()=>{
  const R={a:{titel:'A',bild:'x.jpg',weg:[[0,50],[100,50]],eingaenge:{start:[5,50]},orte:[
    {id:'g',art:'gespraech',x:10,y:50,cap:'Tschaikowski',
     start:[{wenn:['bekannt'],knoten:'wieder'},{knoten:'hallo'}],
     knoten:{
      hallo:{lines:['T|Guten Tag!'],optionen:[
        {text:'Was lesen Sie da?',weiter:'buch'},
        {text:'Kennen Sie diese Melodie?',braucht:['gehoert'],weiter:'melodie'},
        {text:'Noch nichts gewusst.',nicht:['bekannt'],setzt:['gefragt'],ende:true},
        {text:'Ich muss weiter.',ende:true}]},
      wieder:{lines:['T|Schön, dass du wieder da bist.'],optionen:[{text:'Tschüs.',ende:true}]},
      buch:{lines:['T|Nussknacker und Mausekönig.','T|Von Hoffmann, 1816.'],wissen:'hoffmann',verweis:['T|Das stand doch in deinem Notizbuch.'],optionen:[
        {text:'Danke.',setzt:['bekannt','zweite'],gibt:'zettel',weiter:'hallo'}]},
      melodie:{lines:['T|Das ist der Marsch!'],optionen:[{text:'Danke.',ende:true}]}}}]}};
  return{R,z:WELT.neu(R,START_A)};
};

test('Gespräch: ausloesen nennt den Startknoten nach den Bedingungen und ist beliebig oft möglich',()=>{
  const{R,z}=gespraechWelt();
  assert.deepEqual(WELT.ausloesen(z,R,'g'),{art:'gespraech',ort:'g',knoten:'hallo'});
  z.flaggen.bekannt=true;
  assert.deepEqual(WELT.ausloesen(z,R,'g'),{art:'gespraech',ort:'g',knoten:'wieder'});
  assert.equal(z.erledigt['a.g'],true);
});

test('Gespräch: ein Gespräch mit mit oder braucht ist wie jeder Ort gesperrt',()=>{
  const{R,z}=gespraechWelt();R.a.orte[0].braucht=['offen'];R.a.orte[0].sperrgrund='P|Er schläft.';
  assert.equal(WELT.ausloesen(z,R,'g').art,'gesperrt');
});

test('Gespräch: knoten zeigt Zeilen und nur die sichtbaren Antworten mit ihrem Index',()=>{
  const{R,z}=gespraechWelt();
  assert.deepEqual(WELT.knoten(z,R,'g','hallo'),{art:'knoten',id:'hallo',lines:['T|Guten Tag!'],wissen:null,wiederholt:false,
    optionen:[{i:0,text:'Was lesen Sie da?'},{i:2,text:'Noch nichts gewusst.'},{i:3,text:'Ich muss weiter.'}]});
  z.flaggen.gehoert=true;z.flaggen.bekannt=true;
  assert.deepEqual(WELT.knoten(z,R,'g','hallo').optionen.map(o=>o.i),[0,1,3]);
});

test('Gespräch: waehle setzt Flaggen, gibt Gegenstände und nennt den nächsten Knoten oder das Ende',()=>{
  const{R,z}=gespraechWelt();
  assert.deepEqual(WELT.waehle(z,R,'g','hallo',0),{ok:true,weiter:'buch',ende:false});
  assert.deepEqual(z.flaggen,{});
  assert.deepEqual(WELT.waehle(z,R,'g','buch',0),{ok:true,weiter:'hallo',ende:false});
  assert.equal(z.flaggen.bekannt,true);assert.equal(z.flaggen.zweite,true);assert.deepEqual(z.tasche,['zettel']);
  assert.deepEqual(WELT.waehle(z,R,'g','hallo',3),{ok:true,weiter:null,ende:true});
  WELT.waehle(z,R,'g','buch',0);assert.deepEqual(z.tasche,['zettel']);
});

test('Gespräch: eine verborgene oder unbekannte Antwort wird nicht angenommen',()=>{
  const{R,z}=gespraechWelt();
  assert.deepEqual(WELT.waehle(z,R,'g','hallo',1),{ok:false});
  z.flaggen.bekannt=true;assert.deepEqual(WELT.waehle(z,R,'g','hallo',2),{ok:false});
  for(const[k,i]of[['hallo',9],['hallo',-1],['nirgends',0]])assert.deepEqual(WELT.waehle(z,R,'g',k,i),{ok:false});
  assert.deepEqual(z.flaggen,{bekannt:true});assert.deepEqual(z.tasche,[]);
});

test('Gespräch: Wissen wird gemeldet, nach dem Lesen kommt beim Wiederfragen der Verweis',()=>{
  const{R,z}=gespraechWelt();
  const r=WELT.knoten(z,R,'g','buch');
  assert.deepEqual([r.lines,r.wissen,r.wiederholt],[['T|Nussknacker und Mausekönig.','T|Von Hoffmann, 1816.'],'hoffmann',false]);
  assert.equal(WELT.knoten(z,R,'g','buch').wissen,'hoffmann');
  WELT.gelesen(z,'hoffmann');
  const w=WELT.knoten(z,R,'g','buch');
  assert.deepEqual([w.lines,w.wissen,w.wiederholt],[['T|Das stand doch in deinem Notizbuch.'],null,true]);
});

test('Gespräch: ohne verweis-Zeilen wiederholt sich der Knoten nach dem Lesen',()=>{
  const{R,z}=gespraechWelt();delete R.a.orte[0].knoten.buch.verweis;WELT.gelesen(z,'hoffmann');
  const w=WELT.knoten(z,R,'g','buch');
  assert.deepEqual([w.lines.length,w.wissen,w.wiederholt],[2,null,true]);
});

/* K7 Karte */
const KT={stationen:{a:{name:'A',x:10,y:10,einstieg:['r1','e']},b:{name:'B',x:50,y:10,einstieg:['r2','e']},c:{name:'C',x:90,y:10,einstieg:['r3','e']},d:{name:'D',x:90,y:60,einstieg:['r3','e']}},
  wege:[['a','b',[[30,14]]],['b','c',[]],['c','d',[[96,30],[92,45]]]],raumStation:{r1:'a',r2:'b',r3:'c'}};
const kartenWelt=()=>{
  const raum=p=>({titel:'R',bild:'x.jpg',weg:[[0,50],[100,50]],eingaenge:{e:p},orte:[]});
  const R={r1:raum([5,50]),r2:raum([6,50]),r3:raum([7,50])};
  R.r1.orte.push({id:'raus',art:'ausgang',x:90,y:50,cap:'Hinaus',darstellung:'karte',ziel:'karte'});
  return R};

test('karteWeg: kürzester Weg über die Wegpunkte, in beide Richtungen',()=>{
  assert.deepEqual(WELT.karteWeg(KT,'a','d'),[[10,10],[30,14],[50,10],[90,10],[96,30],[92,45],[90,60]]);
  assert.deepEqual(WELT.karteWeg(KT,'d','a'),[[90,60],[92,45],[96,30],[90,10],[50,10],[30,14],[10,10]]);
  assert.deepEqual(WELT.karteWeg(KT,'b','b'),[[50,10]]);
});

test('karteWeg: unbekannte oder nicht verbundene Station gibt null',()=>{
  assert.equal(WELT.karteWeg(KT,'a','x'),null);
  assert.equal(WELT.karteWeg(KT,'constructor','a'),null);
  assert.equal(WELT.karteWeg({...KT,wege:[]},'a','b'),null);
});

test('stationVon: Station eines Raums, sonst null',()=>{
  assert.equal(WELT.stationVon(KT,'r2'),'b');
  assert.equal(WELT.stationVon(KT,'zz'),null);
  assert.equal(WELT.stationVon(KT,'constructor'),null);
});

test('Ausgang mit ziel karte: meldet die Karte und ändert den Raum nicht',()=>{
  const R=kartenWelt(),z=WELT.neu(R,{raum:'r1',eingang:'e'});
  assert.deepEqual(WELT.ausloesen(z,R,'raus'),{art:'karte',von:'r1'});
  assert.equal(z.raum,'r1');
});

test('reise: Raum und Position am Einstieg der Station, eine unbekannte Station ändert nichts',()=>{
  const R=kartenWelt(),z=WELT.neu(R,{raum:'r1',eingang:'e'});
  assert.deepEqual(WELT.reise(z,R,KT,'b'),{ok:true,raum:'r2',eingang:'e'});
  assert.equal(z.raum,'r2');assert.deepEqual(z.pos,[6,50]);
  assert.deepEqual(WELT.reise(z,R,KT,'x'),{ok:false});assert.equal(z.raum,'r2');
});

/* K7 Karte, Nachbesserung: Kreis, parallele Wege, "kürzester" heißt wenigste Stationen, Kopien */
const stationen=(...s)=>Object.fromEntries(s.map(([id,x,y])=>[id,{name:id,x,y,einstieg:['r1','e']}]));

test('karteWeg: bei einem Kreis mit Nebenroute gewinnt der Weg mit den wenigsten Stationen',()=>{
  const K={stationen:stationen(['a',0,0],['b',1,0],['x',2,0],['y',3,0],['c',4,0]),
    wege:[['a','b',[]],['a','x',[]],['x','y',[]],['y','c',[]],['b','c',[]]],raumStation:{}};
  assert.deepEqual(WELT.karteWeg(K,'a','c'),[[0,0],[1,0],[4,0]]);
  assert.deepEqual(WELT.karteWeg(K,'c','a'),[[4,0],[1,0],[0,0]]);
});

test('karteWeg: bei zwei parallelen Wegen zwischen denselben Stationen gewinnt der erste in wege',()=>{
  const K={stationen:stationen(['a',0,0],['b',10,0]),wege:[['a','b',[[5,5]]],['a','b',[[6,6]]]],raumStation:{}};
  assert.deepEqual(WELT.karteWeg(K,'a','b'),[[0,0],[5,5],[10,0]]);
  assert.deepEqual(WELT.karteWeg(K,'b','a'),[[10,0],[5,5],[0,0]]);
});

test('karteWeg: kürzester heißt wenigste Stationen, nicht kürzeste Linie',()=>{
  const K={stationen:stationen(['a',0,0],['m',5,0],['b',10,0]),
    wege:[['a','m',[]],['m','b',[]],['a','b',[[5,90]]]],raumStation:{}};
  assert.deepEqual(WELT.karteWeg(K,'a','b'),[[0,0],[5,90],[10,0]]); // der Umweg über m wäre als Linie viel kürzer
});

test('karteWeg: gibt Kopien der Wegpunkte zurück, die Kartendaten bleiben unverändert',()=>{
  const r=WELT.karteWeg(KT,'a','d');
  assert.notEqual(r[1],KT.wege[0][2][0]);
  r[1][0]=99;r[3][1]=99;
  assert.deepEqual(KT.wege[0][2],[[30,14]]);assert.deepEqual(KT.stationen.b,{name:'B',x:50,y:10,einstieg:['r2','e']});
});

/* K10 Pips Irrweg */
const irreWelt=()=>{
  const R={a:{titel:'A',bild:'x.jpg',weg:[[0,50],[100,50]],eingaenge:{start:[5,50]},orte:[
    {id:'schloss',art:'raetsel',x:10,y:50,cap:'Schloss',raetsel:{code:'?',ans:'1892'},hinweise:['P|h1','P|h2','P|h3'],irre:{text:'P|Es steht auf dem Bild!',ort:'bild',gestaendnis:'P|Das war ein Scherz.'}},
    {id:'bild',art:'ansehen',x:40,y:50,cap:'Bild',lines:['E|Ein Bild.']}]}};
  return{R,z:WELT.neu(R,START_A)}};

test('Irrweg: selten, nie auf der letzten Stufe, mit Geständnis, je Sperre nur einmal',()=>{
  const{R,z}=irreWelt(),h=zufall=>pip(z,R,[],zufall);
  assert.deepEqual(h(()=>0.5),{text:'P|h1',stufe:0});
  assert.deepEqual(h(()=>0.1),{text:'P|Es steht auf dem Bild!',stufe:1,irre:true,ort:'bild'});
  assert.deepEqual(h(()=>0.1),{text:'P|Das war ein Scherz.',stufe:1,gestaendnis:true});
  assert.deepEqual(h(()=>0.1),{text:'P|h2',stufe:1});
  assert.deepEqual(h(()=>0.1),{text:'P|h3',stufe:2});
});

test('Irrweg: ohne irre bleibt alles wie bisher, auch bei kleinem Zufallswert',()=>{
  const{R,z}=irreWelt();delete R.a.orte[0].irre;
  assert.deepEqual([pip(z,R,[],()=>0).text,pip(z,R,[],()=>0).text],['P|h1','P|h2']);
});

test('Irrweg: auf der letzten Stufe nie, auch wenn vorher keiner kam',()=>{
  const{R,z}=irreWelt(),h=zufall=>pip(z,R,[],zufall);
  assert.deepEqual([h(()=>0.5).text,h(()=>0.5).text],['P|h1','P|h2']);
  assert.deepEqual(h(()=>0),{text:'P|h3',stufe:2}); // Stufe 3 von 3: kein Irrweg, auch bei Zufallswert 0
  assert.deepEqual(h(()=>0),{text:'P|h3',stufe:2});
});

test('Irrweg: die Chance ist 0,2, erst darunter gilt der Irrweg',()=>{
  for(const[w,irre]of[[0.2,false],[0.19,true],[0,true],[0.99,false]]){
    const{R,z}=irreWelt(),r=pip(z,R,[],()=>w);
    assert.equal(!!r.irre,irre,'Zufallswert '+w);assert.equal(r.text,irre?'P|Es steht auf dem Bild!':'P|h1');
    assert.equal(r.stufe,0)}
});

test('Irrweg: ein Kombinationshinweis hat Vorrang und führt nie in die Irre',()=>{
  const{R,z}=irreWelt();z.tasche=['stein','schluessel'];
  assert.deepEqual(pip(z,R,KOMBI,()=>0),{text:'P|k1',stufe:0});
  assert.deepEqual(pip(z,R,[],()=>0.1),{text:'P|Es steht auf dem Bild!',stufe:0,irre:true,ort:'bild'}); // der Ort-Hinweis hat seine Stufe und seinen Irrweg für sich
});

test('Irrweg: je Sperre einmal, die nächste Sperre darf wieder in die Irre führen',()=>{
  const{R,z}=irreWelt();
  R.a.orte.push({id:'tuer',art:'ausgang',x:90,y:50,cap:'Tür',ziel:['a','start'],hinweise:['P|t1','P|t2','P|t3'],irre:{text:'P|Hinter dem Bild!',ort:'bild',gestaendnis:'P|Das stimmte nicht.'}});
  const h=zufall=>pip(z,R,[],zufall);
  assert.equal(h(()=>0.1).irre,true);assert.equal(h(()=>0.1).gestaendnis,true);assert.equal(h(()=>0.1).irre,undefined);
  z.erledigt['a.schloss']=true; // das Schloss ist gelöst, jetzt ist die Tür die offene Sperre
  assert.deepEqual(h(()=>0.1),{text:'P|Hinter dem Bild!',stufe:0,irre:true,ort:'bild'});
  assert.deepEqual(h(()=>0.1),{text:'P|Das stimmte nicht.',stufe:0,gestaendnis:true});
});

test('Irrweg: zeilenVon führt Irrweg und Geständnis als gesprochene Zeilen auf',()=>{
  const{R}=irreWelt();
  assert.deepEqual(WELT.zeilenVon(R.a.orte[0]).sort(),['P|Das war ein Scherz.','P|Es steht auf dem Bild!','P|h1','P|h2','P|h3']);
});

test('Irrweg: das Geständnis kommt beim nächsten Antippen von Pip, auch wenn die Sperre inzwischen gelöst ist',()=>{
  const{R,z}=irreWelt();
  R.a.orte.push({id:'tuer',art:'ausgang',x:90,y:50,cap:'Tür',ziel:['a','start'],hinweise:['P|t1','P|t2','P|t3']});
  const h=()=>pip(z,R,[],()=>0.1);
  assert.equal(h().irre,true);
  z.erledigt['a.schloss']=true; // die Sperre ist gelöst, jetzt ist die Tür offen
  assert.deepEqual(h(),{text:'P|Das war ein Scherz.',stufe:0,gestaendnis:true});
  assert.deepEqual([h().text,h().text,h().text],['P|t1','P|t2','P|t3']); // nur einmal, danach der Hinweis der Tür
});

test('Irrweg: das Geständnis kommt vor einem Kombinationshinweis',()=>{
  const{R,z}=irreWelt();
  assert.equal(pip(z,R,KOMBI,()=>0.1).irre,true);
  z.tasche=['stein','schluessel'];
  assert.deepEqual(pip(z,R,KOMBI,()=>0.1),{text:'P|Das war ein Scherz.',stufe:0,gestaendnis:true});
  assert.deepEqual(pip(z,R,KOMBI,()=>0.1),{text:'P|k1',stufe:0});
});

test('Irrweg: das Geständnis kommt auch in einem anderen Raum',()=>{
  const{R,z}=irreWelt();
  R.b={titel:'B',bild:'y.jpg',weg:[[0,50],[100,50]],eingaenge:{e:[5,50]},orte:[{id:'x',art:'ansehen',x:10,y:50,cap:'X',lines:['E|x'],hinweise:['P|x1','P|x2','P|x3']}]};
  assert.equal(pip(z,R,[],()=>0.1).irre,true);
  z.raum='b';
  assert.deepEqual(pip(z,R,[],()=>0.1),{text:'P|Das war ein Scherz.',stufe:0,gestaendnis:true});
  assert.deepEqual(pip(z,R,[],()=>0.1),{text:'P|x1',stufe:0});
  z.raum='a';assert.equal(pip(z,R,[],()=>0.1).text,'P|h1'); // zurück im Raum a: Irrweg und Geständnis haben keine Stufe verbraucht, kein zweites Geständnis
});

/* K9 Hören, Zähler, Notizbuch */
const KAT_T={
  melodien:{marsch:{name:'Marsch',fundort:'vom Weihnachtsmarkt',ausschnitt:'nk/marsch',summen:'mel/marsch-summen',takt:'4/4',noten:[['c5',2]],aehnlich:[]}},
  wissen:{jahr1892:{text:'Es ist das Jahr 1892.'},zar:{text:'Bis 1917 gab es einen Zaren.',zusatz:true}},
  fragen:[{id:'f1',text:'Was war das für eine Melodie?',wenn:['gehoert:marsch'],nicht:['kennt:marsch']}]};

test('Hören-Ort: setzt gehoert, meldet die Melodie, Zeilen nur beim ersten Mal',()=>{
  const{R,z}=ortWelt({art:'hoeren',melodie:'marsch',lines:['E|Eine Drehorgel.']});
  assert.deepEqual(tipp(z,R),{art:'hoeren',melodie:'marsch',erstmals:true,lines:['E|Eine Drehorgel.']});
  assert.equal(z.flaggen['gehoert:marsch'],true);
  assert.deepEqual(tipp(z,R),{art:'hoeren',melodie:'marsch',erstmals:false,lines:[]});
});

test('Hören-Ort: gesperrt bleibt gesperrt, ohne gehoert und ohne erstmals zu verbrauchen',()=>{
  const{R,z}=ortWelt({art:'hoeren',melodie:'marsch',lines:['E|Eine Drehorgel.'],braucht:['offen'],sperrgrund:'P|Noch nicht.'});
  assert.equal(tipp(z,R).art,'gesperrt');
  assert.equal(z.flaggen['gehoert:marsch'],undefined);
  z.flaggen.offen=true;
  assert.equal(tipp(z,R).erstmals,true);
});

test('Hören-Ort: gehoert gilt je Melodie, ein zweiter Ort derselben Melodie ist nicht mehr der erste',()=>{
  const{R,z}=ortWelt({art:'hoeren',melodie:'marsch',lines:['E|Eine Drehorgel.']},[{id:'spieluhr',art:'hoeren',x:50,y:50,cap:'Spieluhr',melodie:'marsch',lines:['E|Eine Spieluhr.']},{id:'dose',art:'hoeren',x:60,y:50,cap:'Dose',melodie:'walzer',lines:['E|Eine Dose.']}]);
  tipp(z,R);
  assert.equal(WELT.ausloesen(z,R,'spieluhr').erstmals,false);
  assert.deepEqual(WELT.ausloesen(z,R,'dose'),{art:'hoeren',melodie:'walzer',erstmals:true,lines:['E|Eine Dose.']});
  assert.equal(z.flaggen['gehoert:walzer'],true);
});

test('Hören-Ort: flagge und gibt gelten wie bei anderen Orten, der Gegenstand kommt nur einmal',()=>{
  const{R,z}=ortWelt({art:'hoeren',melodie:'marsch',lines:['E|Eine Drehorgel.'],flagge:'orgel',gibt:'kurbel'});
  tipp(z,R);tipp(z,R);
  assert.equal(z.flaggen.orgel,true);assert.deepEqual(z.tasche,['kurbel']);assert.equal(z.erledigt['a.k'],true);
  z.tasche=[];tipp(z,R);assert.deepEqual(z.tasche,[]); // verbraucht und erledigt: kommt nicht wieder
});

test('Hören-Ort: zeilenVon führt die Zeilen des Orts auf (sie brauchen eine Aufnahme)',()=>{
  assert.deepEqual(WELT.zeilenVon({id:'orgel',art:'hoeren',melodie:'marsch',lines:['E|Eine Drehorgel.','P|Hör mal!']}),['E|Eine Drehorgel.','P|Hör mal!']);
});

test('zaehle: zählt je Name und ergänzt fehlende oder kaputte Zähler',()=>{
  const{z}=ortWelt({});
  assert.deepEqual([WELT.zaehle(z,'eintraege'),WELT.zaehle(z,'eintraege'),WELT.zaehle(z,'andere')],[1,2,1]);
  z.zaehler=null;assert.equal(WELT.zaehle(z,'eintraege'),1);
  z.zaehler={verweise:'x',zuletzt:{},eintraege:'viele'};assert.equal(WELT.zaehle(z,'eintraege'),1);
});

test('zaehle: alte Stände ohne zaehler laufen weiter, die übrigen Zähler bleiben heil',()=>{
  const{z}=ortWelt({});
  delete z.zaehler;
  assert.equal(WELT.zaehle(z,'eintraege'),1);
  assert.deepEqual(z.zaehler,{verweise:0,zuletzt:{},eintraege:1});
  z.zaehler.verweise=2;z.zaehler.zuletzt={'a.k':1};
  WELT.zaehle(z,'eintraege');
  assert.deepEqual(z.zaehler,{verweise:2,zuletzt:{'a.k':1},eintraege:2}); // zählt nur den genannten Zähler
  z.zaehler={eintraege:null};assert.equal(WELT.zaehle(z,'eintraege'),1);
  z.zaehler={eintraege:undefined};assert.equal(WELT.zaehle(z,'eintraege'),1);
  z.zaehler={eintraege:NaN};assert.equal(WELT.zaehle(z,'eintraege'),1);
  z.zaehler={eintraege:Infinity};assert.equal(WELT.zaehle(z,'eintraege'),1);
});

test('notizbuch: Melodien erst ohne Namen, dann mit Namen; Gelerntes; offene Fragen verschwinden',()=>{
  const{z}=ortWelt({});
  assert.deepEqual(WELT.notizbuch(z,KAT_T),{melodien:[],gelernt:[],fragen:[],instrumente:[],nussknacker:{gefunden:0,gesamt:null}});
  z.flaggen['gehoert:marsch']=true;
  let n=WELT.notizbuch(z,KAT_T);
  assert.deepEqual(n.melodien.map(m=>[m.id,m.name,m.titel]),[['marsch',null,'Eine Melodie vom Weihnachtsmarkt']]);
  assert.deepEqual(n.fragen,[{id:'f1',text:'Was war das für eine Melodie?'}]);
  z.flaggen['kennt:marsch']=true;z.flaggen['gelernt:jahr1892']=true;z.flaggen['gelernt:zar']=true;
  n=WELT.notizbuch(z,KAT_T);
  assert.deepEqual(n.melodien.map(m=>[m.name,m.titel]),[['Marsch','Marsch']]);
  assert.deepEqual(n.gelernt,[{id:'jahr1892',text:'Es ist das Jahr 1892.',zusatz:false,tipp:false},{id:'zar',text:'Bis 1917 gab es einen Zaren.',zusatz:true,tipp:false}]);
  assert.deepEqual(n.fragen,[]);
});

test('notizbuch: eine Melodie trägt Summen, Takt und Noten für die Ansicht, keinen Ausschnitt (K26: Klänge gehören an ihren Ort)',()=>{
  const{z}=ortWelt({});z.flaggen['gehoert:marsch']=true;
  const m=WELT.notizbuch(z,KAT_T).melodien[0];
  assert.deepEqual(m,{id:'marsch',name:null,titel:'Eine Melodie vom Weihnachtsmarkt',summen:'mel/marsch-summen',takt:'4/4',noten:[['c5',2]],spielbarMit:[],mittippenMit:[]});
});

test('notizbuch: der Name allein genügt nicht, die Melodie muss auch gehört sein',()=>{
  const{z}=ortWelt({});z.flaggen['kennt:marsch']=true;
  assert.deepEqual(WELT.notizbuch(z,KAT_T).melodien,[]);
});

test('notizbuch: Wissen ohne gelernt fehlt, gelernt ohne Katalogeintrag ist kein Eintrag',()=>{
  const{z}=ortWelt({});
  z.flaggen['gelernt:zar']=true;z.flaggen['gelernt:unbekannt']=true;
  assert.deepEqual(WELT.notizbuch(z,KAT_T).gelernt.map(w=>w.id),['zar']);
});

test('notizbuch: Melodien und Wissen stehen in der Reihenfolge des Katalogs',()=>{
  const{z}=ortWelt({});
  const kat={melodien:{b:{name:'B',fundort:'x'},a:{name:'A',fundort:'y'}},wissen:{w2:{text:'zwei'},w1:{text:'eins'}},fragen:[]};
  for(const f of['gehoert:a','gehoert:b','gelernt:w1','gelernt:w2'])z.flaggen[f]=true;
  const n=WELT.notizbuch(z,kat);
  assert.deepEqual(n.melodien.map(m=>m.id),['b','a']);assert.deepEqual(n.gelernt.map(w=>w.id),['w2','w1']);
});

test('notizbuch: Fragen brauchen alle wenn, keine nicht-Flagge, und ohne Bedingung stehen sie immer da',()=>{
  const{z}=ortWelt({});
  const kat={melodien:{},wissen:{},fragen:[{id:'immer',text:'Immer?'},{id:'zwei',text:'Zwei?',wenn:['a','b']},{id:'ohne',text:'Ohne?',wenn:['a'],nicht:['x','y']}]};
  assert.deepEqual(WELT.notizbuch(z,kat).fragen.map(q=>q.id),['immer']);
  z.flaggen.a=true;
  assert.deepEqual(WELT.notizbuch(z,kat).fragen.map(q=>q.id),['immer','ohne']); // zwei braucht noch b
  z.flaggen.b=true;
  assert.deepEqual(WELT.notizbuch(z,kat).fragen.map(q=>q.id),['immer','zwei','ohne']);
  z.flaggen.y=true; // eine einzige nicht-Flagge genügt
  assert.deepEqual(WELT.notizbuch(z,kat).fragen.map(q=>q.id),['immer','zwei']);
});

test('notizbuch: ohne Abschnitte im Katalog ist es leer, die Melodie ohne fundort heißt „unterwegs“, der Zustand bleibt unverändert',()=>{
  const{z}=ortWelt({});z.flaggen['gehoert:x']=true;
  const vorher=JSON.stringify(z);
  assert.deepEqual(WELT.notizbuch(z,{}),{melodien:[],gelernt:[],fragen:[],instrumente:[],nussknacker:{gefunden:0,gesamt:null}});
  assert.equal(WELT.notizbuch(z,{melodien:{x:{name:'X'}}}).melodien[0].titel,'Eine Melodie unterwegs');
  assert.equal(JSON.stringify(z),vorher);
});

test('Hören-Ort: nur ein Ort der Art hoeren setzt gehoert, ein Feld melodie an einem anderen Ort ändert nichts',()=>{
  const{R,z}=ortWelt({art:'ansehen',melodie:'marsch',lines:['E|Ein Bild.']});
  assert.equal(tipp(z,R).art,'ansehen');
  assert.deepEqual(z.flaggen,{});
});

/* K14 Versteckte Nussknacker */
const KAT_N={melodien:{},wissen:{kutsche:{text:'Kutschen fuhren im Winter auf Kufen.',zusatz:true},tippbuero:{text:'Schau an die Wand.',tipp:true}},
  instrumente:{triangel:{name:'Triangel',familie:'Schlagwerk',art:'schlag',bild:'img/instrumente/triangel.webp',text:'Ein Dreieck aus Stahl.'},tamburin:{name:'Tamburin',familie:'Schlagwerk',art:'schlag',bild:'img/instrumente/tamburin.webp',text:'Ein Fell mit Schellen.'}},fragen:[]};
const nuss=(lohn,mehr={})=>ortWelt({art:'versteck',cap:'Versteckter Nussknacker',lines:['E|Ein winziger Nussknacker!'],lohn,...mehr});
const IN={art:'instrument',id:'triangel'},WI={art:'wissen',id:'kutsche'},TI={art:'tipp',id:'tippbuero'};
const versteckErgebnis=(lines,lohn,wissen=null,wiederholt=false)=>({art:'versteck',lines,reaktion:null,wissen,verweis:false,lohn,wiederholt});

test('Versteck, Instrument (B1): der erste Fund setzt nuss:<raum> und instrument:<id> und legt das Instrument in die Tasche; die Ansicht zeigt die Tasche',()=>{
  const{R,z}=nuss(IN);
  assert.deepEqual(tipp(z,R),{...versteckErgebnis(['E|Ein winziger Nussknacker!'],IN),zeigt:'tasche'});
  assert.equal(z.flaggen['nuss:a'],true);assert.equal(z.flaggen['instrument:triangel'],true);
  assert.deepEqual(z.tasche,['triangel']);assert.deepEqual(Object.keys(z.flaggen).sort(),['instrument:triangel','nuss:a']);
});

test('Versteck, Wissen und Tipp: der Fund meldet das Wissen, gelernt: setzt erst gelesen()',()=>{
  for(const lohn of[WI,TI]){
    const{R,z}=nuss(lohn);
    assert.deepEqual(tipp(z,R),versteckErgebnis(['E|Ein winziger Nussknacker!'],lohn,lohn.id));
    assert.equal(z.flaggen['nuss:a'],true);
    assert.equal(z.flaggen['gelernt:'+lohn.id],undefined);
    assert.equal(z.flaggen['instrument:'+lohn.id],undefined);
  }
});

test('Versteck: wer das Wissen noch nicht zu Ende gelesen hat, bekommt es beim nächsten Antippen noch einmal; danach ist der Nussknacker fort (B15)',()=>{
  const{R,z}=nuss(WI);
  tipp(z,R);
  assert.deepEqual(tipp(z,R),versteckErgebnis(['E|Ein winziger Nussknacker!'],WI,'kutsche'));assert.equal(WELT.sichtbar(z,R.a.orte.find(o=>o.id==='k')),true);
  WELT.gelesen(z,'kutsche');
  assert.deepEqual(tipp(z,R),{art:'unsichtbar'});assert.equal(WELT.sichtbar(z,R.a.orte.find(o=>o.id==='k')),false);
});

test('Versteck (B15): ein gefundener Nussknacker ist am Fundort fort: unsichtbar, ohne zweite Antwort und ohne zweite Belohnung; in einem anderen Raum zählt dessen eigener Fund',()=>{
  const{R,z}=nuss(IN);
  tipp(z,R);
  const vorher=JSON.stringify([z.flaggen,z.tasche,z.blaetter]);
  assert.deepEqual(tipp(z,R),{art:'unsichtbar'});assert.equal(WELT.sichtbar(z,R.a.orte.find(o=>o.id==='k')),false);
  assert.equal(JSON.stringify([z.flaggen,z.tasche,z.blaetter]),vorher);
  const b={id:'n',art:'versteck',x:20,y:20,cap:'Nussknacker',lines:['E|x'],lohn:IN};
  assert.equal(WELT.sichtbar(z,b,'b'),true,'der Nussknacker in Raum b ist noch da');assert.equal(WELT.sichtbar(z,b),false,'ohne Raum gilt der aktuelle Raum a');
  const{R:R2,z:z2}=nuss(IN,{sonst:undefined});delete R2.a.orte.find(o=>o.id==='k').sonst;assert.deepEqual(require('../pruefung.js').pruefen(R2,KOMBI,START,{katalog:KAT_N}).filter(m=>/sonst/.test(m)),[],'ein Versteck braucht kein sonst mehr');
});

test('Versteck: Zähler nussknacker zählt Verstecke aller Räume und gefundene Flaggen, gibt frische Objekte zurück',()=>{
  const{R,z}=nuss(IN);
  R.b={titel:'B',bild:'y.jpg',weg:[[0,50],[100,50]],eingaenge:{e:[5,50]},orte:[{id:'n',art:'versteck',x:20,y:20,cap:'Nussknacker',lines:['E|x'],lohn:WI}]};
  assert.deepEqual(WELT.nussknacker(z,R),{gefunden:0,gesamt:2});
  tipp(z,R);
  assert.deepEqual(WELT.nussknacker(z,R),{gefunden:1,gesamt:2});
  const n=WELT.nussknacker(z,R);n.gefunden=99;
  assert.deepEqual(WELT.nussknacker(z,R),{gefunden:1,gesamt:2});
  z.raum='b';WELT.ausloesen(z,R,'n');
  assert.deepEqual(WELT.nussknacker(z,R),{gefunden:2,gesamt:2});
  z.flaggen['nuss:c']=true; // ein Fund in einem Raum ohne Versteck zählt nicht
  assert.deepEqual(WELT.nussknacker(z,R),{gefunden:2,gesamt:2});
});

test('notizbuch: gefundene Instrumente in Katalogreihenfolge, Zähler, Tipp-Marke',()=>{
  const{R,z}=nuss(IN);
  assert.deepEqual(WELT.notizbuch(z,KAT_N,R).instrumente,[]);
  assert.deepEqual(WELT.notizbuch(z,KAT_N,R).nussknacker,{gefunden:0,gesamt:1});
  z.flaggen['instrument:tamburin']=true;z.flaggen['instrument:triangel']=true;z.flaggen['nuss:a']=true;
  const n=WELT.notizbuch(z,KAT_N,R);
  assert.deepEqual(n.instrumente.map(i=>i.id),['triangel','tamburin']);
  assert.deepEqual(n.instrumente[0],{id:'triangel',name:'Triangel',familie:'Schlagwerk',art:'schlag',bild:'img/instrumente/triangel.webp',text:'Ein Dreieck aus Stahl.',klang:null}); // klang seit K22 (audio/instr/), art seit K26
  assert.deepEqual(n.nussknacker,{gefunden:1,gesamt:1});
  z.flaggen['gelernt:tippbuero']=true;z.flaggen['gelernt:kutsche']=true;
  assert.deepEqual(WELT.notizbuch(z,KAT_N,R).gelernt.map(w=>[w.id,w.zusatz,w.tipp]),[['kutsche',true,false],['tippbuero',false,true]]);
  z.flaggen['instrument:unbekannt']=true; // ohne Katalogeintrag kein Eintrag
  assert.equal(WELT.notizbuch(z,KAT_N,R).instrumente.length,2);
});

test('notizbuch ohne Räume: der Zähler zählt nuss:-Flaggen, gesamt ist unbekannt (null)',()=>{
  const{z}=nuss(IN);z.flaggen['nuss:a']=true;z.flaggen['nuss:b']=true;
  assert.deepEqual(WELT.notizbuch(z,KAT_N).nussknacker,{gefunden:2,gesamt:null});
});

test('Versteck: die gesprochenen Zeilen stehen in zeilenVon (jede braucht eine Aufnahme)',()=>{
  const{R}=nuss(IN);
  assert.deepEqual(WELT.zeilenVon(R.a.orte[0]),['E|Ein winziger Nussknacker!']);
});

/* ---- K16: Sichtbarkeit von Orten (zeige), Auslöser beim Betreten (eintritt), Antworten auf leere Klicks (leer) ---- */
const sichtWelt=()=>{
  const R={a:{titel:'A',bild:'x.jpg',weg:[[0,50],[100,50]],eingaenge:{start:[5,50]},
    eintritt:[{wenn:['nacht'],nicht:['gruss'],ort:'eule'},{nicht:['gruss'],ort:'g'}],
    orte:[
     {id:'g',art:'gespraech',x:10,y:50,cap:'Tschaikowski',zeige:{nicht:['gruss']},start:[{knoten:'k'}],knoten:{k:{lines:['T|Hallo!'],optionen:[{text:'Hallo!',setzt:['gruss'],ende:true}]}}},
     {id:'tuer',art:'ausgang',x:90,y:50,cap:'Tür',ziel:['b','e'],hinweise:['P|h1','P|h2','P|h3'],zeige:{wenn:['gruss']}},
     {id:'eule',art:'ansehen',x:40,y:50,cap:'Eule',lines:['E|Uhu!'],zeige:{wenn:['nacht']}},
     {id:'bank',art:'ansehen',x:70,y:50,cap:'Bank',lines:['E|Eine Bank.'],hinweise:['P|b1','P|b2','P|b3']}]},
   b:{titel:'B',bild:'y.jpg',weg:[[0,50],[100,50]],eingaenge:{e:[5,50]},orte:[{id:'zurueck',art:'ausgang',x:5,y:50,cap:'Zurück',ziel:['a','start']}]}};
  return{R,z:WELT.neu(R,START_A)}};
const ortIn=(R,id)=>R.a.orte.find(o=>o.id===id);

test('sichtbar: ohne zeige immer, sonst nach wenn und nicht',()=>{
  const{R,z}=sichtWelt();
  assert.equal(WELT.sichtbar(z,ortIn(R,'bank')),true);
  assert.equal(WELT.sichtbar(z,ortIn(R,'g')),true);
  assert.equal(WELT.sichtbar(z,ortIn(R,'tuer')),false);
  z.flaggen.gruss=true;
  assert.equal(WELT.sichtbar(z,ortIn(R,'g')),false);
  assert.equal(WELT.sichtbar(z,ortIn(R,'tuer')),true);
  assert.equal(WELT.sichtbar(z,{id:'x',zeige:{}}),true,'zeige ohne Bedingung: sichtbar');
  assert.equal(WELT.sichtbar(z,{id:'x',zeige:{wenn:['gruss'],nicht:['nacht']}}),true);
  z.flaggen.nacht=true;
  assert.equal(WELT.sichtbar(z,{id:'x',zeige:{wenn:['gruss'],nicht:['nacht']}}),false);
});

test('ausloesen: ein unsichtbarer Ort ist wirkungslos und meldet unsichtbar, vor jeder Sperre',()=>{
  const{R,z}=sichtWelt();
  const vorher=WELT.klon(z);
  assert.deepEqual(WELT.ausloesen(z,R,'tuer'),{art:'unsichtbar'});
  assert.deepEqual(z,vorher);
  ortIn(R,'tuer').braucht=['schluessel_da'];ortIn(R,'tuer').sperrgrund='P|Zu.';
  assert.deepEqual(WELT.ausloesen(z,R,'tuer'),{art:'unsichtbar'},'unsichtbar geht vor gesperrt');
  z.flaggen.gruss=true;
  assert.equal(WELT.ausloesen(z,R,'tuer').art,'gesperrt');
  const nachher=WELT.klon(z);
  assert.deepEqual(WELT.ausloesen(z,R,'g'),{art:'unsichtbar'});
  assert.deepEqual(z,nachher,'das Gespräch setzt nichts, wenn es unsichtbar ist');
});

test('eintritt: erste Regel, deren Bedingung gilt und deren Ort sichtbar ist; ändert den Zustand nicht',()=>{
  const{R,z}=sichtWelt();
  const vorher=WELT.klon(z);
  assert.equal(WELT.eintritt(z,R),'g');
  assert.deepEqual(z,vorher);
  z.flaggen.nacht=true;
  assert.equal(WELT.eintritt(z,R),'eule');
  z.flaggen.gruss=true;
  assert.equal(WELT.eintritt(z,R),null);
  z.raum='b';z.flaggen={};
  assert.equal(WELT.eintritt(z,R),null,'Raum ohne eintritt');
});

test('eintritt: eine Regel mit unsichtbarem Ort wird übersprungen, ohne Regeln oder bei leerer Liste null',()=>{
  const{R,z}=sichtWelt();
  R.a.eintritt=[{ort:'eule'},{ort:'bank'}];
  assert.equal(WELT.eintritt(z,R),'bank','eule ist ohne nacht unsichtbar');
  R.a.eintritt=[];
  assert.equal(WELT.eintritt(z,R),null);
  delete R.a.eintritt;
  assert.equal(WELT.eintritt(z,R),null);
});

test('hinweis: ein unsichtbarer Ort bekommt keinen Hinweis',()=>{
  const{R,z}=sichtWelt();
  assert.equal(WELT.hinweis(z,R,[]).text,'P|b1','die Tür ist noch unsichtbar');
  const s=sichtWelt();s.z.flaggen.gruss=true;
  assert.equal(WELT.hinweis(s.z,s.R,[]).text,'P|h1');
});

const LEER_T={allgemein:[['E|a0'],['P|a1'],['E|a2']],a:[['E|r0'],['P|r1']],b:[['E|b0']]};
test('leer: eine Antwort aus dem allgemeinen Vorrat und dem des Raums, nie zweimal dieselbe hintereinander',()=>{
  const{z}=sichtWelt();z.flaggen.pip_da=true;
  const f=zuf(0,0.3,0.6,0.999,0.5,0.1),zeilen=Array.from({length:80},()=>WELT.leer(z,LEER_T,'a',f));
  for(const r of zeilen)assert.equal(r.art,'leerklick');
  const l=zeilen.map(r=>r.lines[0]);
  l.forEach((x,i)=>{if(i)assert.notEqual(x,l[i-1],'zweimal '+x)});
  assert.deepEqual([...new Set(l)].sort(),['E|a0','E|a2','E|r0','P|a1','P|r1']);
});

test('leer: der Raum ist nach dem Vorrat des Raums gewählt, ohne Raum gilt z.raum, ein unbekannter Raum hat nur den allgemeinen',()=>{
  const{z}=sichtWelt();z.flaggen.pip_da=true;
  const alle=(raum,n=60)=>{const f=zuf(0,0.2,0.4,0.6,0.8,0.99);return new Set(Array.from({length:n},()=>WELT.leer(z,LEER_T,raum,f).lines[0]))};
  assert.deepEqual([...alle('b')].sort(),['E|a0','E|a2','E|b0','P|a1']);
  assert.deepEqual([...alle(undefined)].sort(),['E|a0','E|a2','E|r0','P|a1','P|r1'],'z.raum ist a');
  assert.deepEqual([...alle('nirgends')].sort(),['E|a0','E|a2','P|a1']);
  assert.deepEqual([...alle('constructor')].sort(),['E|a0','E|a2','P|a1'],'geerbte Namen sind keine Räume');
  assert.deepEqual([...alle('allgemein')].sort(),['E|a0','E|a2','P|a1'],'allgemein zählt nicht doppelt');
});

test('leer: vor pip_da spricht Pip nicht, nur die Erzählerin',()=>{
  const{z}=sichtWelt();
  const f=zuf(0,0.3,0.6,0.999),l=new Set(Array.from({length:40},()=>WELT.leer(z,LEER_T,'a',f).lines[0]));
  assert.deepEqual([...l].sort(),['E|a0','E|a2','E|r0']);
});

test('leer: auch nach einem Raumwechsel nie zweimal dieselbe allgemeine Antwort hintereinander',()=>{
  const{z}=sichtWelt();z.flaggen.pip_da=true;
  for(let i=0;i<30;i++){
    const r1=WELT.leer(z,LEER_T,'a',zuf(i/30)),r2=WELT.leer(z,LEER_T,'b',zuf(i/30));
    assert.notEqual(r1.lines[0],r2.lines[0]);
  }
});

test('leer: leerer oder fehlender Vorrat, eine einzige Antwort, alter Spielstand ohne zaehler',()=>{
  const{z}=sichtWelt();z.flaggen.pip_da=true;
  assert.deepEqual(WELT.leer(z,{},'a',zuf(0)),{art:'leerklick',lines:[]});
  assert.deepEqual(WELT.leer(z,null,'a',zuf(0)),{art:'leerklick',lines:[]});
  assert.deepEqual(WELT.leer(z,{allgemein:[['P|nur']]},'a',zuf(0.5)).lines,['P|nur']);
  assert.deepEqual(WELT.leer(z,{allgemein:[['P|nur']]},'a',zuf(0.5)).lines,['P|nur'],'eine einzige darf sich wiederholen');
  assert.deepEqual(WELT.leer({...z,flaggen:{}},{allgemein:[['P|nur']]},'a',zuf(0.5)).lines,[],'nur Pip und Pip noch nicht da');
  delete z.zaehler;
  assert.equal(WELT.leer(z,LEER_T,'a',zuf(0)).art,'leerklick');
  z.zaehler={zuletzt:{leer:'kaputt'}};
  assert.equal(WELT.leer(z,LEER_T,'a',zuf(0)).lines.length,1);
});

test('zeilenLeer: alle gesprochenen Zeilen des Vorrats, je Raum oder alle',()=>{
  assert.deepEqual(WELT.zeilenLeer(LEER_T).sort(),['E|a0','E|a2','E|b0','E|r0','P|a1','P|r1']);
  assert.deepEqual(WELT.zeilenLeer(LEER_T,'b').sort(),['E|a0','E|a2','E|b0','P|a1']);
  assert.deepEqual(WELT.zeilenLeer(null),[]);
});

test('leer: nur eigene Einträge des Vorrats zählen, keine geerbten',()=>{
  const{z}=sichtWelt();z.flaggen.pip_da=true;
  const L=Object.assign(Object.create({a:[['E|geerbt']]}),{allgemein:[['E|eigen']]});
  for(let i=0;i<5;i++)assert.deepEqual(WELT.leer(z,L,'a',zuf(i/5)).lines,['E|eigen']);
  assert.deepEqual(WELT.zeilenLeer(L),['E|eigen']);
});


/* ---- K16c: Hilfe kostet Aufwand. Fortschritt zählt neue Handlungen, Pip steigert nur danach ---- */
const fs_=z=>(z.zaehler&&z.zaehler.fortschritt)||0;
const WARTE=['P|w0','P|w1','P|w2'];
test('Fortschritt: das erste Antippen eines Orts zählt, auch gesperrt; das zweite nicht, ein unsichtbarer Ort nie',()=>{
  const{R,z}=spiel();
  assert.equal(fs_(z),0);
  WELT.ausloesen(z,R,'tuer');assert.equal(fs_(z),1,'gesperrte Tür, zum ersten Mal');
  WELT.ausloesen(z,R,'tuer');assert.equal(fs_(z),1);
  WELT.ausloesen(z,R,'dose');assert.equal(fs_(z),3,'Ort und Fund (Schlüssel)');
  WELT.ausloesen(z,R,'dose');assert.equal(fs_(z),3);
  const s=sichtWelt();WELT.ausloesen(s.z,s.R,'tuer');assert.equal(fs_(s.z),0,'unsichtbar');
});
test('Fortschritt: Tür zum ersten Mal und neuer Raum zählen je einmal, der Rückweg in einen bekannten Raum nicht doppelt',()=>{
  const{R,z}=spiel();z.tasche=['schluessel'];
  WELT.ausloesen(z,R,'tuer','schluessel');assert.equal(fs_(z),2,'Ort tuer und Raum b');
  WELT.ausloesen(z,R,'zurueck');assert.equal(fs_(z),4,'Ort zurueck und Raum a');
  WELT.ausloesen(z,R,'tuer');WELT.ausloesen(z,R,'zurueck');assert.equal(fs_(z),4);
  const KR=kartenWelt(),kz=WELT.neu(KR,{raum:'r1',eingang:'e'});
  WELT.reise(kz,KR,KT,'b');assert.equal(fs_(kz),1,'Reise in einen neuen Raum');
  WELT.reise(kz,KR,KT,'b');WELT.reise(kz,KR,KT,'x');assert.equal(fs_(kz),1);
});
test('Fortschritt: Wissen zählt, wenn es fertig gelesen ist, einmal je Wissen',()=>{
  const{z}=spiel();
  WELT.gelesen(z,'w1');assert.equal(fs_(z),1);WELT.gelesen(z,'w1');assert.equal(fs_(z),1);WELT.gelesen(z,'w2');assert.equal(fs_(z),2);
});
test('Fortschritt: ein Gespräch zählt beim Beginnen, ein neuer Startknoten noch einmal',()=>{
  const{R,z}=gespraechWelt();
  WELT.ausloesen(z,R,'g');assert.equal(fs_(z),2,'Ort und Gespräch');
  WELT.ausloesen(z,R,'g');assert.equal(fs_(z),2);
  z.flaggen.bekannt=true;WELT.ausloesen(z,R,'g');assert.equal(fs_(z),3,'neuer Startknoten wieder');
});
test('Fortschritt: Funde zählen (Rätsel gelöst, Gegenstand aus dem Gespräch, Kombination)',()=>{
  const{R,z}=spiel();z.raum='b';
  WELT.ausloesen(z,R,'raetsel');assert.equal(fs_(z),1);
  WELT.geloest(z,R,'raetsel');assert.equal(fs_(z),2,'Stein');
  z.tasche.push('schluessel');WELT.kombinieren(z,KOMBI,'stein','schluessel');assert.equal(fs_(z),3,'Zauberstein');
  const g=gespraechWelt();WELT.waehle(g.z,g.R,'g','buch',0);assert.equal(fs_(g.z),1,'Zettel');
  WELT.waehle(g.z,g.R,'g','buch',0);assert.equal(fs_(g.z),1);
  const b=spiel();b.R.a.orte.push({id:'brief',art:'ansehen',x:0,y:0,cap:'Brief',blatt:'b1',lines:['E|Ein Brief.']});
  WELT.ausloesen(b.z,b.R,'brief');assert.equal(fs_(b.z),2,'Ort und Blatt');
});
test('Fortschritt: alte Stände ohne Zähler und Merkliste beginnen bei 0',()=>{
  const{R,z}=spiel();delete z.zaehler;delete z.bekannt;
  WELT.ausloesen(z,R,'tuer');assert.equal(z.zaehler.fortschritt,1);
  z.zaehler.fortschritt='kaputt';z.bekannt=7;WELT.ausloesen(z,R,'dose');assert.equal(z.zaehler.fortschritt,2,'kaputte Werte: neu ab 0, Ort und Fund');
  assert.equal(WELT.fortschritt(z),2);assert.equal(WELT.fortschritt({}),0);
});
test('Hinweis: die erste Stufe kommt immer, höhere nur nach einer neuen Handlung; sonst wartet Pip und die Stufe bleibt',()=>{
  const{R,z}=spiel();
  assert.deepEqual(WELT.hinweis(z,R,[],zuf(0),WARTE),{text:'P|d1',stufe:0});
  const w=WELT.hinweis(z,R,[],zuf(0),WARTE);
  assert.equal(w.wartet,true);assert.ok(WARTE.includes(w.text));assert.equal(w.stufe,0);
  assert.equal(WELT.hinweis(z,R,[],zuf(0.5),WARTE).wartet,true);
  WELT.ausloesen(z,R,'tuer'); // neue Handlung
  assert.deepEqual(WELT.hinweis(z,R,[],zuf(0),WARTE),{text:'P|d2',stufe:1});
  assert.equal(WELT.hinweis(z,R,[],zuf(0),WARTE).wartet,true);
  WELT.ausloesen(z,R,'tuer');assert.equal(WELT.hinweis(z,R,[],zuf(0),WARTE).wartet,true,'die Tür ist nichts Neues mehr');
  WELT.gelesen(z,'w');assert.deepEqual(WELT.hinweis(z,R,[],zuf(0),WARTE),{text:'P|d3',stufe:2});
  assert.deepEqual(WELT.hinweis(z,R,[],zuf(0),WARTE),{text:'P|d3',stufe:2},'die letzte Stufe darf Pip wiederholen');
});
test('Hinweis: die erste Stufe einer neuen Reihe kommt auch ohne neue Handlung',()=>{
  const{R,z}=spiel();
  WELT.hinweis(z,R,[],zuf(0),WARTE);z.erledigt['a.dose']=true; // ohne Zähler: die Dose ist erledigt, die Tür ist die nächste Reihe
  assert.deepEqual(WELT.hinweis(z,R,[],zuf(0),WARTE),{text:'P|t1',stufe:0});
  z.tasche=['stein','schluessel'];
  assert.deepEqual(WELT.hinweis(z,R,KOMBI,zuf(0),WARTE),{text:'P|k1',stufe:0});
  assert.equal(WELT.hinweis(z,R,KOMBI,zuf(0),WARTE).wartet,true,'auch die Kombination wartet');
});
test('Hinweis: die Sätze beim Warten wiederholen sich nie direkt, ohne Vorrat wiederholt Pip die letzte Stufe',()=>{
  const{R,z}=spiel();WELT.hinweis(z,R,[],zuf(0),WARTE);
  const f=zuf(0,0.4,0.99,0.6,0.2),t=Array.from({length:40},()=>WELT.hinweis(z,R,[],f,WARTE).text);
  t.forEach((x,i)=>{if(i)assert.notEqual(x,t[i-1])});
  assert.deepEqual([...new Set(t)].sort(),WARTE);
  assert.deepEqual(WELT.hinweis(z,R,[],zuf(0)),{text:'P|d1',stufe:0,wartet:true});
  assert.deepEqual(WELT.hinweis(z,R,[],zuf(0),[]),{text:'P|d1',stufe:0,wartet:true});
  assert.deepEqual(WELT.hinweis(z,R,[],zuf(0),['P|nur']).text,'P|nur');
  assert.deepEqual(WELT.hinweis(z,R,[],zuf(0),['P|nur']).text,'P|nur','ein einziger Satz darf sich wiederholen');
});
test('Hinweis: Speichern und Laden behalten Zählerstand und Marken',()=>{
  const{R,z}=spiel();WELT.hinweis(z,R,[],zuf(0),WARTE);
  const y=JSON.parse(JSON.stringify(z));
  assert.equal(WELT.hinweis(y,R,[],zuf(0),WARTE).wartet,true);
  WELT.ausloesen(y,R,'tuer');const x=JSON.parse(JSON.stringify(y));
  assert.equal(WELT.hinweis(x,R,[],zuf(0),WARTE).text,'P|d2');
});
test('Hinweis: ein alter Stand mit Stufe, aber ohne Marke, darf weiter steigern',()=>{
  const{R,z}=spiel();z.stufe['h:a.dose']=1;
  assert.deepEqual(WELT.hinweis(z,R,[],zuf(0),WARTE),{text:'P|d2',stufe:1});
});
test('Hinweis: der Irrweg kommt nur bei einer echten Steigerung, das Geständnis kommt immer',()=>{
  const{R,z}=irreWelt();
  assert.equal(WELT.hinweis(z,R,[],()=>0.5,WARTE).text,'P|h1');
  const w=WELT.hinweis(z,R,[],()=>0,WARTE);
  assert.equal(w.wartet,true);assert.equal(w.irre,undefined);assert.equal(z.stufe['i:h:a.schloss'],undefined,'kein Irrweg beim Warten verbraucht');
  WELT.ausloesen(z,R,'bild');
  assert.deepEqual(WELT.hinweis(z,R,[],()=>0.1,WARTE),{text:'P|Es steht auf dem Bild!',stufe:1,irre:true,ort:'bild'});
  assert.deepEqual(WELT.hinweis(z,R,[],()=>0.1,WARTE),{text:'P|Das war ein Scherz.',stufe:1,gestaendnis:true},'Geständnis ohne neue Handlung');
  assert.deepEqual(WELT.hinweis(z,R,[],()=>0.1,WARTE),{text:'P|h2',stufe:1},'der Irrweg war keine Steigerung, die Handlung davor zählt');
  assert.equal(WELT.hinweis(z,R,[],()=>0.1,WARTE).wartet,true);
});

/* ---- Hilfe darf nicht blockieren: Kombinationen ohne Aufwand; ist nichts Neues mehr möglich, steigert Pip auch ohne neue Handlung ---- */
const fertigWelt=()=>{ // Raum a: ein Schloss, ein Bild mit Wissen, ein Tor nach b, das (ohne offen) zu bleibt
  const R={a:{titel:'A',bild:'x.jpg',weg:[[0,50],[100,50]],eingaenge:{start:[5,50]},orte:[
    {id:'schloss',art:'raetsel',x:10,y:50,cap:'Schloss',raetsel:{code:'?',ans:'1892'},gibt:'stein',hinweise:['P|h1','P|h2','P|h3']},
    {id:'bild',art:'ansehen',x:40,y:50,cap:'Bild',reaktionen:[{id:'r',wissen:'w',lines:['E|Ein Bild.']}]},
    {id:'tor',art:'ausgang',x:90,y:50,cap:'Tor',ziel:['b','e'],braucht:['offen'],sperrgrund:'P|Zu.'}]},
   b:{titel:'B',bild:'y.jpg',weg:[[0,50],[100,50]],eingaenge:{e:[5,50]},orte:[{id:'zurueck',art:'ausgang',x:5,y:50,cap:'Zurück',ziel:['a','start']}]}};
  return{R,z:WELT.neu(R,START_A)}};
const erkunde=(z,R,ids=['schloss','bild','tor'])=>{for(const id of ids)WELT.ausloesen(z,R,id)};

test('neuesMoeglich: alles angetippt und gelesen, das Tor zu: nichts Neues mehr; ungelesenes Wissen ist noch neu',()=>{
  const{R,z}=fertigWelt();
  assert.equal(WELT.neuesMoeglich(z,R),true,'nichts angetippt');
  erkunde(z,R);
  assert.equal(WELT.neuesMoeglich(z,R),true,'das Wissen am Bild ist noch nicht gelesen');
  WELT.gelesen(z,'w');
  assert.equal(WELT.neuesMoeglich(z,R),false);
  const vorher=JSON.stringify(z);WELT.neuesMoeglich(z,R);assert.equal(JSON.stringify(z),vorher,'ändert den Zustand nicht');
});
test('Hinweis: ist nichts Neues mehr möglich, steigert Pip ohne neue Handlung bis zur letzten Stufe',()=>{
  const{R,z}=fertigWelt();erkunde(z,R);WELT.gelesen(z,'w');
  assert.deepEqual(folge(4,()=>WELT.hinweis(z,R,[],zuf(0.5),WARTE)),['P|h1','P|h2','P|h3','P|h3']);
  const y=fertigWelt();erkunde(y.z,y.R); // Wissen ungelesen: Pip wartet
  assert.equal(WELT.hinweis(y.z,y.R,[],zuf(0.5),WARTE).text,'P|h1');
  assert.equal(WELT.hinweis(y.z,y.R,[],zuf(0.5),WARTE).wartet,true);
});
test('neuesMoeglich: ein sichtbarer, nie angetippter Ort ist neu, ein unsichtbarer nicht',()=>{
  const{R,z}=fertigWelt();R.a.orte.push({id:'geist',art:'ansehen',x:60,y:20,cap:'Geist',lines:['E|Huh!'],zeige:{wenn:['nacht']}});
  erkunde(z,R);WELT.gelesen(z,'w');
  assert.equal(WELT.neuesMoeglich(z,R),false,'unsichtbar');
  z.flaggen.nacht=true;assert.equal(WELT.neuesMoeglich(z,R),true,'jetzt sichtbar und nie angetippt');
  WELT.ausloesen(z,R,'geist');assert.equal(WELT.neuesMoeglich(z,R),false);
});
test('neuesMoeglich: ein erreichbarer, nie betretener Raum ist neu; ein Raum hinter einer Sperre nicht; Orte dort zählen erst, wenn er erreichbar ist',()=>{
  const{R,z}=fertigWelt();erkunde(z,R);WELT.gelesen(z,'w');
  assert.equal(WELT.neuesMoeglich(z,R),false,'b ist zu, sein Ort zurueck zählt nicht');
  z.flaggen.offen=true;assert.equal(WELT.neuesMoeglich(z,R),true,'b ist offen und nie betreten');
  WELT.ausloesen(z,R,'tor');assert.equal(WELT.neuesMoeglich(z,R),true,'in b: zurueck nie angetippt, a über zurueck nie betreten');
  WELT.ausloesen(z,R,'zurueck');assert.equal(WELT.neuesMoeglich(z,R),false);
});
test('neuesMoeglich: eine Tür mit mit führt in einen erreichbaren Raum, sobald der Gegenstand in der Tasche liegt',()=>{
  const{R,z}=fertigWelt(),tor=R.a.orte[2];delete tor.braucht;tor.mit='stein';
  erkunde(z,R);WELT.gelesen(z,'w');
  assert.equal(WELT.neuesMoeglich(z,R),false);
  z.tasche.push('stein');assert.equal(WELT.neuesMoeglich(z,R),true);
});
test('neuesMoeglich: über einen offenen Kartenausgang ist jeder Raum mit Kartenausgang erreichbar, ein Raum ohne Verbindung nicht',()=>{
  const{R,z}=fertigWelt();erkunde(z,R);WELT.gelesen(z,'w');
  const raum=orte=>({titel:'R',bild:'x.jpg',weg:[[0,50],[100,50]],eingaenge:{e:[5,50]},orte});
  R.c=raum([{id:'raus',art:'ausgang',x:5,y:50,cap:'Stadt',darstellung:'karte',ziel:'karte'}]);
  R.d=raum([{id:'stein',art:'ansehen',x:5,y:50,cap:'Stein',lines:['E|Ein Stein.']}]);
  assert.equal(WELT.neuesMoeglich(z,R),false,'a hat keinen Kartenausgang');
  R.a.orte.push({id:'karte',art:'ausgang',x:60,y:80,cap:'Stadt',darstellung:'karte',ziel:'karte',braucht:['plan'],sperrgrund:'E|Ohne Plan nicht.'});
  WELT.ausloesen(z,R,'karte');
  assert.equal(WELT.neuesMoeglich(z,R),false,'der Kartenausgang ist zu');
  z.flaggen.plan=true;assert.equal(WELT.neuesMoeglich(z,R),true,'c ist über die Karte erreichbar');
  z.bekannt['r:c']=true;z.bekannt['o:c.raus']=true;assert.equal(WELT.neuesMoeglich(z,R),false,'d hängt an nichts');
});
test('neuesMoeglich: ein neuer Startknoten und ungelesenes Wissen in einem erreichbaren Knoten sind neu, ein Knoten hinter braucht nicht',()=>{
  const{R,z}=gespraechWelt(); // hallo -> buch (Wissen hoffmann), melodie nur mit gehoert
  WELT.ausloesen(z,R,'g');
  assert.equal(WELT.neuesMoeglich(z,R),true,'das Wissen im Knoten buch ist ungelesen');
  WELT.gelesen(z,'hoffmann');
  assert.equal(WELT.neuesMoeglich(z,R),false);
  R.a.orte[0].knoten.melodie.wissen='marsch';
  assert.equal(WELT.neuesMoeglich(z,R),false,'melodie braucht gehoert');
  z.flaggen.gehoert=true;assert.equal(WELT.neuesMoeglich(z,R),true);
  delete R.a.orte[0].knoten.melodie.wissen;
  z.flaggen.bekannt=true;assert.equal(WELT.neuesMoeglich(z,R),true,'der Startknoten wieder ist neu');
  WELT.ausloesen(z,R,'g');assert.equal(WELT.neuesMoeglich(z,R),false);
});
test('neuesMoeglich: ein gefundenes Versteck mit ungelesenem Wissen ist neu; ein Gegenstand, der beim Antippen gesperrt war und jetzt offen ist, auch',()=>{
  const{R,z}=fertigWelt();erkunde(z,R);WELT.gelesen(z,'w');
  R.a.orte.push({id:'nuss',art:'versteck',x:70,y:20,cap:'Nussknacker',lohn:{art:'wissen',id:'nw'},lines:['P|Psst.'],sonst:[['E|a'],['E|b']]});
  WELT.ausloesen(z,R,'nuss');
  assert.equal(WELT.neuesMoeglich(z,R),true,'Wissen des Verstecks ungelesen');
  WELT.gelesen(z,'nw');assert.equal(WELT.neuesMoeglich(z,R),false);
  R.a.orte.push({id:'kiste',art:'gegenstand',x:30,y:80,cap:'Kiste',gibt:'muenze',braucht:['hell'],sperrgrund:'E|Zu dunkel.',lines:['E|Eine Münze.']});
  WELT.ausloesen(z,R,'kiste');
  assert.equal(WELT.neuesMoeglich(z,R),false,'gesperrt');
  z.flaggen.hell=true;assert.equal(WELT.neuesMoeglich(z,R),true,'jetzt offen, der Fund ist neu');
  WELT.ausloesen(z,R,'kiste');assert.equal(WELT.neuesMoeglich(z,R),false);
});
test('neuesMoeglich: alte Stände ohne bekannt zählen alles als neu',()=>{
  const{R,z}=fertigWelt();delete z.bekannt;
  assert.equal(WELT.neuesMoeglich(z,R),true);
});
test('Hinweis: eine Kombination mit ohneAufwand steigert auch ohne neue Handlung, eine ohne wartet',()=>{
  const{R,z}=spiel();z.tasche=['stein','schluessel'];
  const K=[{...KOMBI[0],ohneAufwand:true}];
  assert.deepEqual(folge(4,()=>WELT.hinweis(z,R,K,zuf(0.5),WARTE)),['P|k1','P|k2','P|k3','P|k3']);
  const y=spiel();y.z.tasche=['stein','schluessel'];
  assert.equal(WELT.hinweis(y.z,y.R,KOMBI,zuf(0.5),WARTE).text,'P|k1');
  assert.equal(WELT.hinweis(y.z,y.R,KOMBI,zuf(0.5),WARTE).wartet,true);
  assert.equal(WELT.hinweis(y.z,y.R,[{...KOMBI[0],ohneAufwand:'ja'}],zuf(0.5),WARTE).wartet,true,'nur true zählt');
});

/* ---- Alte Spielstände: wer vor der Anfangsszene außerhalb des Foyers stand, bekommt das Vorwissen ---- */
const ANFANG=['hat_karte','pip_da','nb_da','kennt_tsch','blatt_geklaut','kennt_ballett'];
const alt=(raum,mehr={})=>({raum,pos:[60,88],tasche:['blatt_a'],hand:null,flaggen:{hat_gehoert:true,'gehoert:marsch':true},erledigt:{'markt.stand':true},blaetter:[],stufe:{},...mehr}); // hand:null ergänzt migriere seit K23
test('migriere: ein alter Stand außerhalb des Foyers ohne pip_da bekommt das Vorwissen und den Stadtplan, nichts geht verloren',()=>{
  const z=alt('markt'),vorher=JSON.stringify(z),m=WELT.migriere(z);
  assert.equal(JSON.stringify(z),vorher,'z bleibt unverändert');
  assert.notEqual(m,z);
  for(const f of ANFANG)assert.equal(m.flaggen[f],true,f);
  assert.equal(m.flaggen.hat_gehoert,true);assert.equal(m.flaggen['gehoert:marsch'],true);
  assert.deepEqual(m.tasche,['blatt_a','karte']);
  assert.deepEqual(m.erledigt,{'markt.stand':true});assert.equal(m.raum,'markt');assert.deepEqual(m.pos,[60,88]);
  assert.deepEqual(WELT.migriere(m),m,'zweimal migrieren ändert nichts mehr');
});
test('migriere: der Stadtplan kommt nicht doppelt; im Foyer ohne pip_da und mit pip_da bleibt alles, wie es ist (bis auf das Zehn-Uhr-Tor nach dem Fund am Marktstand)',()=>{
  assert.deepEqual(WELT.migriere(alt('buero',{tasche:['karte']})).tasche,['karte']);
  const benannt=z=>({...z,flaggen:{...z.flaggen,...(z.flaggen['gehoert:marsch']?{'kennt:marsch':true}:{})}}); // seit K20: gehörte Melodien sind beim Namen bekannt
  const mitTor=z=>benannt({...z,flaggen:{...z.flaggen,zehn_uhr:true}});
  const f=alt('foyer');assert.deepEqual(WELT.migriere(f),mitTor(f),'im Foyer läuft die Szene');
  const p=alt('markt',{flaggen:{pip_da:true}});assert.deepEqual(WELT.migriere(p),mitTor(p),'ein Stand nach der Szene');
  const n=alt('markt',{flaggen:{pip_da:true},tasche:[],erledigt:{}});assert.deepEqual(WELT.migriere(n),n,'ein neuer Stand vor dem Marktstand bleibt, wie er ist');
  assert.notEqual(WELT.migriere(n),n,'auch dann ein neues Objekt');
  const g=alt('foyer',{erledigt:{}});assert.deepEqual(WELT.migriere(g),benannt(g),'im Foyer vor dem Marktstand');
});
/* Zehn-Uhr-Tor und Anlaufstelle (K18): alte Stände werden nicht ausgesperrt, neue Stände umgehen nichts */
test('migriere: ein Stand von vor der Anfangsszene bekommt das Zehn-Uhr-Tor offen und den Notizbuch-Eintrag der Szene, auch ohne Fund',()=>{
  const m=WELT.migriere(alt('markt',{tasche:[],erledigt:{}}));
  assert.equal(m.flaggen.zehn_uhr,true);assert.equal(m.flaggen['gelernt:anfang'],true);
  assert.equal(m.flaggen.tsch_blatt1,undefined,'ohne Blatt kein Rätsel frei');assert.equal(m.flaggen.blatt_ganz,undefined);
});
test('migriere: wer den Marktstand vor dem Zehn-Uhr-Tor geleert hat, bekommt zehn_uhr; wer noch nicht dort war, wartet auf die Turmuhr',()=>{
  const z=alt('foyer',{flaggen:{pip_da:true,hat_karte:true}});
  assert.equal(WELT.migriere(z).flaggen.zehn_uhr,true);
  assert.equal(WELT.migriere({...z,erledigt:{}}).flaggen.zehn_uhr,undefined);
  assert.equal(WELT.migriere({...z,erledigt:null}).flaggen.zehn_uhr,undefined,'kaputtes erledigt');
  assert.equal(WELT.migriere({...z,erledigt:{'markt.stand':false}}).flaggen.zehn_uhr,undefined);
  assert.equal(WELT.migriere(z).flaggen['gelernt:anfang'],undefined,'nach der Szene hat ein Stand sein Wissen schon selbst gelesen');
});
test('migriere: das zusammengesetzte Blatt aus der Zeit vor der Anlaufstelle schaltet das Klavier frei, ein neues nicht',()=>{
  const base={pip_da:true,zehn_uhr:true};
  const alt1=WELT.migriere(alt('arbeitszimmer',{flaggen:{...base},tasche:['karte','notenblatt']}));
  assert.equal(alt1.flaggen.blatt_ganz,true);assert.equal(alt1.flaggen.tsch_blatt1,true);
  const neu1=WELT.migriere(alt('arbeitszimmer',{flaggen:{...base,blatt_ganz:true},tasche:['karte','notenblatt']}));
  assert.equal(neu1.flaggen.tsch_blatt1,undefined,'ein neuer Stand zeigt das Blatt erst Tschaikowski');
  const gespielt=WELT.migriere(alt('arbeitszimmer',{flaggen:{...base,klavier_gespielt:true},tasche:['karte']}));
  assert.equal(gespielt.flaggen.tsch_blatt1,true);assert.equal(gespielt.flaggen.blatt_ganz,true);
  const halb=WELT.migriere(alt('arbeitszimmer',{flaggen:{...base},tasche:['karte','blatt_a','blatt_b']}));
  assert.equal(halb.flaggen.tsch_blatt1,undefined,'zwei Hälften sind noch kein ganzes Blatt');assert.equal(halb.flaggen.blatt_ganz,undefined);
  for(const m of[alt1,neu1,gespielt,halb])assert.deepEqual(WELT.migriere(m),m,'zweimal migrieren ändert nichts mehr');
});
test('migriere: kaputte Stände ohne flaggen oder tasche werden ergänzt, kein Objekt bleibt, wie es ist',()=>{
  const m=WELT.migriere({raum:'markt'});
  assert.deepEqual(m.tasche,['karte']);for(const f of ANFANG)assert.equal(m.flaggen[f],true);
  const n=WELT.migriere({raum:'markt',flaggen:null,tasche:'x'});
  assert.deepEqual(n.tasche,['karte']);assert.equal(n.flaggen.pip_da,true);
  assert.equal(WELT.migriere(null),null);assert.equal(WELT.migriere(7),7);
});
test('neuesMoeglich: auch der Startraum zählt als nie betreten, bis man über einen Ausgang hineinkommt',()=>{
  const{R,z}=fertigWelt();R.b.orte[0].braucht=['heim'];R.b.orte[0].sperrgrund='P|Noch nicht.';
  erkunde(z,R);WELT.gelesen(z,'w');z.flaggen.offen=true;
  WELT.ausloesen(z,R,'tor');WELT.ausloesen(z,R,'zurueck'); // zurueck gesperrt, aber angetippt
  assert.equal(z.raum,'b');assert.equal(WELT.neuesMoeglich(z,R),false,'a ist von b aus nicht erreichbar');
  z.flaggen.heim=true;assert.equal(WELT.neuesMoeglich(z,R),true,'a ist erreichbar und wurde nie über einen Ausgang betreten');
  WELT.ausloesen(z,R,'zurueck');assert.equal(WELT.neuesMoeglich(z,R),false);
});

/* ---- K19: der Stadtplan in der Leiste ---- */
const mitStrasse=()=>{const R=welt();R.a.orte.push({id:'strasse',art:'ausgang',x:50,y:50,cap:'Straße',ziel:'karte',braucht:['plan'],sperrgrund:'P|Ohne Plan nicht.'});return R};
test('karteHier: der Ausgang zur Stadt des Raums (auch gesperrt), drinnen null, ein unsichtbarer zählt nicht',()=>{
  const R=mitStrasse(),z=WELT.neu(R,START);
  assert.equal(WELT.karteHier(R,z),R.a.orte[2],'der Ort selbst, auch ohne plan');
  assert.equal(WELT.ausloesen(z,R,WELT.karteHier(R,z).id).art,'gesperrt','die Sperre prüft ausloesen');
  z.flaggen.plan=true;assert.deepEqual(WELT.ausloesen(z,R,WELT.karteHier(R,z).id),{art:'karte',von:'a'});
  z.raum='b';assert.equal(WELT.karteHier(R,z),null);
  const y=WELT.neu(R,START);R.a.orte[2].zeige={wenn:['sichtbar']};assert.equal(WELT.karteHier(R,y),null);
  y.flaggen.sichtbar=true;assert.equal(WELT.karteHier(R,y).id,'strasse');
  const vorher=JSON.stringify(y);WELT.karteHier(R,y);assert.equal(JSON.stringify(y),vorher,'ändert z nicht');
});
test('karteDrinnen: nie zweimal derselbe Satz hintereinander, Pip erst ab pip_da, eigener Zähler, kein Fortschritt, keine Hilfe',()=>{
  const V=['E|Eins.','P|Zwei.','E|Drei.','P|Vier.'],z=WELT.neu(welt(),START);
  const ohnePip=Array.from({length:30},(_,i)=>WELT.karteDrinnen(z,V,()=>(i*0.37)%1));
  for(const r of ohnePip){assert.equal(r.art,'drinnen');assert.equal(r.lines.length,1);assert.ok(/^E\|/.test(r.lines[0]),'Pip vor pip_da')}
  ohnePip.forEach((r,i)=>{if(i)assert.notEqual(r.lines[0],ohnePip[i-1].lines[0])});
  z.flaggen.pip_da=true;const mit=Array.from({length:60},(_,i)=>WELT.karteDrinnen(z,V,()=>(i*0.61)%1).lines[0]);
  assert.deepEqual([...new Set(mit)].sort(),['P|Vier.','P|Zwei.'],'ab pip_da kommen nur Pips Sätze vor, solange es welche gibt');
  mit.forEach((t,i)=>{if(i)assert.notEqual(t,mit[i-1])});
  const nurE=WELT.karteDrinnen(z,['E|Nur ich.'],()=>0);assert.deepEqual(nurE.lines,['E|Nur ich.'],'gibt es keinen Satz von Pip, spricht die Erzählerin auch nach pip_da');
  assert.ok(Number.isInteger(z.zaehler.zuletzt.drinnen));assert.equal(z.zaehler.zuletzt.leer,undefined,'nicht der Zähler der Leerklicks');
  assert.equal(WELT.fortschritt(z),0);assert.equal(z.bekannt,undefined);assert.deepEqual(z.stufe,{});
});
test('karteDrinnen: ein Satz wiederholt sich, ein leerer oder fehlender Vorrat gibt keine Zeile, ein alter Stand ohne zaehler geht',()=>{
  const z=WELT.neu(welt(),START);
  assert.deepEqual([WELT.karteDrinnen(z,['E|Nur.']).lines,WELT.karteDrinnen(z,['E|Nur.']).lines],[['E|Nur.'],['E|Nur.']]);
  assert.deepEqual(WELT.karteDrinnen(z,[]),{art:'drinnen',lines:[]});
  assert.deepEqual(WELT.karteDrinnen(z,undefined),{art:'drinnen',lines:[]});
  assert.deepEqual(WELT.karteDrinnen(z,['P|Nur Pip.']).lines,[],'vor pip_da kein Satz von Pip');
  const alt={raum:'a',flaggen:{},tasche:[]};
  assert.deepEqual(WELT.karteDrinnen(alt,['E|Eins.']).lines,['E|Eins.']);assert.equal(alt.zaehler.zuletzt.drinnen,0);
  const kaputt={raum:'a',flaggen:{},tasche:[],zaehler:{zuletzt:{drinnen:'x'}}};
  assert.equal(WELT.karteDrinnen(kaputt,['E|Eins.','E|Zwei.'],()=>0).lines.length,1);
});

/* ---- K20 Teil A: Notenpult (benennen), Umleitung ins Gespräch, Namen an den Hören-Orten, Klavier ---- */
const{katPult,pultWelt}=require('./beispielwelt.js');
const pultSpiel=(flaggen={})=>{const R=pultWelt(),z=WELT.neu(R,START);z.raum='b';Object.assign(z.flaggen,flaggen);return{R,z,K:katPult()}};
test('leitet: mit ganzem Blatt und ungezeigt führt der Tipp aufs Pult in Tschaikowskis Knoten, sonst Sperre mit Grund oder Rätsel',()=>{
  let{R,z}=pultSpiel({ganz:true});
  assert.deepEqual(WELT.ausloesen(z,R,'pult'),{art:'gespraech',ort:'tsch',knoten:'fund',von:'pult'});
  assert.equal(z.erledigt['b.pult'],undefined,'die Umleitung erledigt das Pult nicht');
  assert.equal(z.bekannt['g:b.tsch:fund'],true,'als Gespräch mit Tschaikowski gezählt');
  const w=WELT.waehle(z,R,'tsch','fund',0);assert.equal(w.ok,true);assert.equal(z.flaggen.gezeigt,true);
  assert.equal(WELT.ausloesen(z,R,'pult').art,'raetsel');
  ({R,z}=pultSpiel());const r=WELT.ausloesen(z,R,'pult');
  assert.equal(r.art,'gesperrt');assert.equal(r.sperrgrund,'E|Auf das Pult gehört ein ganzes Blatt.');
  ({R,z}=pultSpiel({ganz:true}));R.b.orte.find(o=>o.id==='pult').zeige={wenn:['nie']};
  assert.equal(WELT.ausloesen(z,R,'pult').art,'unsichtbar','ein unsichtbarer Ort leitet nicht um');
});
test('Hören-Ort mit nennt setzt kennt:<melodie>, ohne nennt nicht',()=>{
  const R=pultWelt(),z=WELT.neu(R,START);
  WELT.ausloesen(z,R,'h_marsch');assert.equal(z.flaggen['kennt:marsch'],true);assert.equal(z.flaggen['gehoert:marsch'],true);
  R.a.orte.find(o=>o.id==='h_walzer').nennt=false;WELT.ausloesen(z,R,'h_walzer');
  assert.equal(z.flaggen['gehoert:walzer'],true);assert.equal(z.flaggen['kennt:walzer'],undefined);
});
test('pult: Schritte Summen, Vorspielen, Frage mit den Namen, die das Kind kennt (Katalogreihenfolge), dazu noch einmal und weiß nicht',()=>{
  const{R,z,K}=pultSpiel({gezeigt:true,'kennt:polka':true,'kennt:walzer':true});
  const p=WELT.pult(z,R,'pult',K);
  assert.equal(p.art,'pult');assert.equal(p.melodie,'walzer');assert.equal(p.nachhoeren,true);assert.equal(p.geloest,false);
  assert.deepEqual(p.summen,{lines:['T|Summ.'],klang:'audio/stuecke/walzer/walzer-summen.mp3'});
  assert.deepEqual(p.vorspielen,{lines:['T|Hör zu.'],klang:'audio/stuecke/walzer/walzer-klavier.mp3'});
  assert.deepEqual(p.frage.lines,['T|Wie heißt es?']);
  assert.deepEqual(p.frage.optionen,[{id:'walzer',text:'Blumenwalzer'},{id:'polka',text:'Polka'},{id:'nochmal',text:'Noch einmal.'},{id:'spaeter',text:'Weiß nicht.'}]);
  assert.deepEqual(p.noten,{takt:'3/4',noten:K.melodien.walzer.noten});
  const leer=pultSpiel({gezeigt:true});
  assert.deepEqual(WELT.pult(leer.z,leer.R,'pult',leer.K).frage.optionen.map(o=>o.id),['nochmal','spaeter'],'ohne bekannte Namen nur noch einmal und weiß nicht');
  const ohneKlang=pultSpiel({gezeigt:true});delete ohneKlang.K.melodien.walzer.klang;
  assert.equal(WELT.pult(ohneKlang.z,ohneKlang.R,'pult',ohneKlang.K).summen.klang,null,'ohne Fassung fällt die Ansicht zurück');
  assert.throws(()=>WELT.pult(z,R,'raetsel',K),/kein Pult/);
});
test('benenne: noch einmal und weiß nicht ändern nichts, falsch vergleicht ohne Tadel, richtig legt das Blatt aufs Pult',()=>{
  const{R,z,K}=pultSpiel({gezeigt:true,'kennt:marsch':true,'kennt:walzer':true,'kennt:polka':true});
  const vorher=JSON.stringify(z);
  assert.deepEqual(WELT.benenne(z,R,'pult',K,'nochmal'),{art:'nochmal',lines:['T|Gern.'],klang:'audio/stuecke/walzer/walzer-klavier.mp3'});
  assert.deepEqual(WELT.benenne(z,R,'pult',K,'spaeter'),{art:'spaeter',lines:['T|Hör dich um.']});
  assert.deepEqual(WELT.benenne(z,R,'pult',K,'marsch'),{art:'falsch',vergleich:'marsch',klang:'audio/stuecke/marsch/marsch-klavier.mp3',lines:['T|Das war der Marsch.']});
  assert.deepEqual(WELT.benenne(z,R,'pult',K,'polka'),{art:'falsch',vergleich:'polka',klang:null,lines:['T|Das klingt anders.']});
  assert.deepEqual(WELT.benenne(z,R,'pult',K,'gibtsnicht'),{art:'ungueltig'});
  assert.equal(JSON.stringify(z),vorher,'nichts davon ändert den Zustand');
  const r=WELT.benenne(z,R,'pult',K,'walzer');
  assert.deepEqual(r,{art:'richtig',lines:['T|Richtig!'],blatt:'p1',wissen:'w'});
  assert.deepEqual(z.blaetter,['p1']);assert.equal(z.flaggen.benannt,true);assert.equal(z.erledigt['b.pult'],true);
  assert.equal(WELT.fortschritt(z),1,'das Blatt zählt als Fund');
  assert.deepEqual(WELT.benenne(z,R,'pult',K,'walzer'),{art:'leer'});
  assert.equal(WELT.pult(z,R,'pult',K).geloest,true);
});
test('benenne: nur bekannte Namen gelten, gesperrt ohne Gespräch, kein Pult an einem anderen Ort',()=>{
  let{R,z,K}=pultSpiel({gezeigt:true});
  assert.deepEqual(WELT.benenne(z,R,'pult',K,'walzer'),{art:'ungueltig'},'den Namen hat das Kind noch nicht erfahren');
  ({R,z,K}=pultSpiel({'kennt:walzer':true}));
  assert.deepEqual(WELT.benenne(z,R,'pult',K,'walzer'),{art:'gesperrt'});assert.deepEqual(z.blaetter,[]);
  assert.deepEqual(WELT.benenne(z,R,'raetsel',K,'walzer'),{art:'ungueltig'});
});
test('geloest: ein Rätsel benennen löst nur, wer den Namen kennt; das Ergebnis meldet das Wissen',()=>{
  let{R,z}=pultSpiel({gezeigt:true});
  assert.deepEqual(WELT.geloest(z,R,'pult'),{art:'geloest',gibt:null,blatt:null,lines:[],wissen:null});assert.deepEqual(z.blaetter,[]);
  ({R,z}=pultSpiel({gezeigt:true,'kennt:walzer':true}));
  assert.deepEqual(WELT.geloest(z,R,'pult'),{art:'geloest',gibt:null,blatt:'p1',lines:['T|Richtig!'],wissen:'w'});
});
test('Reaktion mit immer kommt bei jedem Antippen, solange ihre Bedingung gilt; spielt nennt die Melodie für die Ansicht',()=>{
  const{R,z}=pultSpiel();
  for(let i=0;i<3;i++)assert.deepEqual(WELT.ausloesen(z,R,'klavier',null,()=>0).lines,['T|Leg dein Blatt aufs Pult.']);
  z.flaggen.benannt=true;
  const r=WELT.ausloesen(z,R,'klavier',null,()=>0);
  assert.deepEqual(r,{art:'ansehen',lines:['T|Noch einmal!'],reaktion:'nochmal',wissen:null,verweis:false,spielt:'walzer'});
  assert.equal(WELT.ausloesen(z,R,'klavier',null,()=>0).spielt,'walzer');
  assert.equal(WELT.ausloesen(z,R,'hans').spielt,undefined);
});
test('migriere: gehörte Melodien sind beim Namen bekannt; gespieltes Klavier oder Blatt auf dem Pult heißt: das erste Blatt ist benannt',()=>{
  const m=WELT.migriere({raum:'buero',flaggen:{pip_da:true,'gehoert:walzer':true,'gehoert:marsch':true},tasche:[],erledigt:{},blaetter:[]});
  assert.equal(m.flaggen['kennt:walzer'],true);assert.equal(m.flaggen['kennt:marsch'],true);assert.equal(m.flaggen['kennt:zuckerfee'],undefined);
  const k=WELT.migriere({raum:'arbeitszimmer',flaggen:{pip_da:true,zehn_uhr:true,klavier_gespielt:true},tasche:['notenblatt'],erledigt:{},blaetter:[]});
  assert.equal(k.flaggen.blatt1_benannt,true);assert.equal(k.flaggen['kennt:walzer'],true);assert.equal(k.flaggen.tsch_blatt1,true);
  assert.deepEqual(k.blaetter,['b1']);assert.equal(k.erledigt['arbeitszimmer.notenpult'],true);assert.deepEqual(k.tasche,[],'das Blatt liegt auf dem Pult (K23)');
  const b=WELT.migriere({raum:'arbeitszimmer',flaggen:{pip_da:true,zehn_uhr:true,blatt_ganz:true,tsch_blatt1:true},tasche:['notenblatt'],erledigt:{},blaetter:['b1']});
  assert.equal(b.flaggen.blatt1_benannt,true);assert.deepEqual(b.blaetter,['b1']);
  const neu={raum:'arbeitszimmer',hand:null,flaggen:{pip_da:true,zehn_uhr:true,blatt_ganz:true,tsch_blatt1:true},tasche:['notenblatt'],erledigt:{},blaetter:[]};
  assert.deepEqual(WELT.migriere(neu),neu,'ein heutiger Stand vor der Antwort am Pult bleibt, wie er ist');
  for(const x of[m,k,b])assert.deepEqual(WELT.migriere(x),x,'zweimal migrieren ändert nichts mehr');
});

/* ---- K20 Teil B: Blätter selbst zusammensetzen, Gegenstände ansehen ---- */
const{KOMBI_STUECKE,gegenstaende}=require('./beispielwelt.js');
const KS=KOMBI_STUECKE,stueckeIn=z=>{z.tasche=['st3','schluessel','st1','st2'];return z};
test('Zusammensetzen: die Lösung ist die Reihenfolge der Stücke, alle richtig herum; lageRichtig prüft Reihenfolge und Drehung',()=>{
  const l=WELT.loesung(KS,'bx');
  assert.deepEqual(l,[{gegenstand:'st1',drehung:0},{gegenstand:'st2',drehung:0},{gegenstand:'st3',drehung:0}]);
  assert.equal(WELT.lageRichtig(KS,'bx',l),true);
  assert.equal(WELT.lageRichtig(KS,'bx',[l[1],l[0],l[2]]),false,'vertauscht');
  assert.equal(WELT.lageRichtig(KS,'bx',[{...l[0],drehung:180},l[1],l[2]]),false,'verdreht');
  assert.equal(WELT.lageRichtig(KS,'bx',[{...l[0],drehung:360},l[1],l[2]]),true,'eine volle Drehung ist richtig herum');
  assert.equal(WELT.lageRichtig(KS,'bx',l.slice(0,2)),false,'ein Stück fehlt');
  assert.equal(WELT.lageRichtig(KS,'bx',[l[0],l[0],l[2]]),false,'ein Stück doppelt');
  assert.equal(WELT.lageRichtig(KS,'bx',[l[0],l[1],{gegenstand:'st3',drehung:90}]),false,'nur 0 oder 180');
  assert.equal(WELT.lageRichtig(KS,'bx','quatsch'),false);assert.equal(WELT.lageRichtig(KS,'nix',l),false);
  assert.equal(WELT.loesung(KS,'nix'),null);
});
test('Zusammensetzen: die Ausgangslage ist durcheinander, nie gelöst, und hängt nur vom eingespeisten Zufall ab',()=>{
  const folge=werte=>{let i=0;return()=>werte[i++%werte.length]};
  for(const werte of[[0],[0.99],[0.1,0.7,0.3],[0.5,0.5,0.2,0.9],[0,0,0,0,0,0],[0.9,0.9,0.1,0.1,0.1]]){ // die letzte Folge ergäbe ohne Schutz die gelöste Lage
    const a=WELT.auslage(KS,'bx',folge(werte));
    assert.equal(a.length,3);assert.deepEqual(a.map(s=>s.gegenstand).sort(),['st1','st2','st3']);
    assert.ok(a.every(s=>s.drehung===0||s.drehung===180));
    assert.equal(WELT.lageRichtig(KS,'bx',a),false,'nie schon gelöst: '+JSON.stringify(a));
    assert.deepEqual(WELT.auslage(KS,'bx',folge(werte)),a,'derselbe Zufall, dieselbe Lage');
  }
  assert.equal(WELT.auslage(KS,'nix',Math.random),null);
});
test('Zusammensetzen: richtig wirkt wie die Kombination (Gegenstand, Flagge, Fortschritt), falsch ändert nichts; Antippen zweier Stücke öffnet das Rätsel',()=>{
  const z=stueckeIn(WELT.neu(welt(),START)),vorher=JSON.stringify(z);
  assert.deepEqual(WELT.zusammensetzen(z,KS,'bx',[...WELT.loesung(KS,'bx')].reverse()),{ok:false});
  assert.equal(JSON.stringify(z),vorher);
  assert.deepEqual(WELT.kombinieren(z,KS,'st1','st3'),{ok:false,zusammensetzen:'bx',vollstaendig:true});
  assert.equal(JSON.stringify(z),vorher,'Antippen ändert nichts');
  assert.deepEqual(WELT.zusammensetzen(z,KS,'bx',WELT.loesung(KS,'bx')),{ok:true,ergibt:'blatt_ganz_x',lines:['E|Passt!']});
  assert.deepEqual(z.tasche,['schluessel','blatt_ganz_x']);assert.equal(z.flaggen.ganz_x,true);assert.equal(WELT.fortschritt(z),1);
  assert.deepEqual(WELT.zusammensetzen(z,KS,'bx',WELT.loesung(KS,'bx')),{ok:false},'die Stücke sind verbraucht');
});
test('Zusammensetzen: fehlt ein Stück, geht es nicht; das Antippen meldet, dass das Blatt noch nicht vollständig ist',()=>{
  const z=WELT.neu(welt(),START);z.tasche=['st1','st2'];
  assert.deepEqual(WELT.kombinieren(z,KS,'st2','st1'),{ok:false,zusammensetzen:'bx',vollstaendig:false});
  assert.deepEqual(WELT.zusammensetzen(z,KS,'bx',WELT.loesung(KS,'bx')),{ok:false});
  assert.deepEqual(z.tasche,['st1','st2']);
  assert.deepEqual(WELT.kombinieren(z,KS,'st1','schluessel'),{ok:false},'ein Stück und etwas anderes');
});
test('Hinweise: ein Blatt aus Stücken bekommt seine Hinweisreihe, sobald alle Stücke in der Tasche sind',()=>{
  const R=welt(),z=WELT.neu(R,START);z.tasche=['st1','st2'];
  assert.notEqual(WELT.hinweis(z,R,KS,()=>0.5,[]).text,'P|s1');
  z.tasche.push('st3');assert.deepEqual(Array.from({length:4},()=>WELT.hinweis(z,R,KS,()=>0.5,[]).text),['P|s1','P|s2','P|s3','P|s3']);
});
test('ansehen: Beschreibung, Noten eines Stücks mit Takten, Schlüssel, Taktangabe, Schlussstrich und Risskanten; Summen erst nach dem Zeigen; der Plan hat keine Ansicht',()=>{
  const G=gegenstaende(),K=katPult(),z=WELT.neu(welt(),START);
  assert.equal(WELT.gegenstand(z,G,KS,K,'plan'),null,'der Stadtplan öffnet die Karte, keine Ansicht');
  assert.equal(WELT.gegenstand(z,G,KS,K,'gibtsnicht'),null);
  assert.deepEqual(WELT.gegenstand(z,G,KS,K,'schluessel'),{art:'gegenstand',id:'schluessel',name:'Schlüssel',e:'🔑',lines:['E|Ein Schlüssel.'],noten:null,summen:null});
  const a=WELT.gegenstand(z,G,KS,K,'st1');
  assert.deepEqual(a.noten,{melodie:'walzer',takt:'3/4',takte:[1,1],noten:[['g4',2],['a4',2],['b4',2]],schluessel:true,taktangabe:true,schluss:false,riss:{links:false,rechts:true}});
  assert.deepEqual(WELT.gegenstand(z,G,KS,K,'st2').noten.riss,{links:true,rechts:true});
  const c=WELT.gegenstand(z,G,KS,K,'st3').noten;
  assert.deepEqual([c.takte,c.noten,c.schluss,c.schluessel,c.riss],[[3,3],[['c5',6]],true,false,{links:true,rechts:false}]);
  const g=WELT.gegenstand(z,G,KS,K,'blatt_ganz_x');
  assert.deepEqual(g.noten,{melodie:'walzer',takt:'3/4',takte:[1,3],noten:K.melodien.walzer.noten,schluessel:true,taktangabe:true,schluss:true,riss:{links:false,rechts:false}});
  assert.equal(g.summen,null,'Summen erst, wenn das Kind das Blatt gezeigt hat');
  z.flaggen.gezeigt=true;assert.equal(WELT.gegenstand(z,G,KS,K,'blatt_ganz_x').summen,'walzer');
});


/* ---- K22 Teil B2 bis B6: Instrument zeigt das Notizbuch, Knoten mit leuchtet, Tschaikowskis Rat, Zeile beim zweiten Stück ---- */
test('Versteck: nur ein geschenktes Instrument zeigt die Tasche (zeigt, B1), Wissen und Tipp nicht, das zweite Antippen auch nicht',()=>{
  let{R,z}=nuss(IN);assert.equal(tipp(z,R).zeigt,'tasche');assert.equal(tipp(z,R).zeigt,undefined);
  ({R,z}=nuss(WI));assert.equal(tipp(z,R).zeigt,undefined);
});
test('knoten: ein Knoten mit leuchtet meldet es (die Ansicht lässt diese Knöpfe einmal aufleuchten), andere nicht',()=>{
  const R=pultWelt(),z=WELT.neu(R,START);z.raum='b';R.b.orte.find(o=>o.id==='tsch').knoten.fund.leuchtet=['pip'];
  assert.deepEqual(WELT.knoten(z,R,'tsch','fund').leuchtet,['pip']);assert.equal(WELT.knoten(z,R,'tsch','hallo').leuchtet,undefined);
});
/* Tschaikowskis Rat: rat:{ab,reihen:[{id,wenn,nicht,hat,ohne,hinweise}]} am Gespräch */
const ratWelt=()=>{const R=pultWelt(),t=R.b.orte.find(o=>o.id==='tsch');
  t.rat={ab:3,reihen:[{id:'zeigen',wenn:['ganz'],nicht:['gezeigt'],hinweise:['T|Zeigen 1.','T|Zeigen 2.']},{id:'suchen',ohne:['schluessel'],hinweise:['T|Such 1.','T|Such 2.','T|Such 3.']},{id:'sonst',hinweise:['T|Sonst.']}]};
  const z=WELT.neu(R,START);z.raum='b';return{R,z}};
const besuch=(z,R)=>WELT.ausloesen(z,R,'tsch').rat;
test('Rat: beim dritten Besuch ohne Neues gibt Tschaikowski einen Hinweis, beim nächsten Mal den genaueren; Neues setzt zurück',()=>{
  const{R,z}=ratWelt();z.tasche=['schluessel'];z.flaggen.ganz=true;
  assert.equal(besuch(z,R),undefined,'erster Besuch');assert.equal(besuch(z,R),undefined,'zweiter Besuch ohne Neues');
  assert.deepEqual(besuch(z,R),{reihe:'zeigen',stufe:0,lines:['T|Zeigen 1.']},'dritter Besuch ohne Neues');
  assert.deepEqual(besuch(z,R),{reihe:'zeigen',stufe:1,lines:['T|Zeigen 2.']});
  assert.deepEqual(besuch(z,R),{reihe:'zeigen',stufe:1,lines:['T|Zeigen 2.']},'bleibt auf der letzten Stufe');
  WELT.ausloesen(z,R,'hans');assert.equal(besuch(z,R),undefined,'nach etwas Neuem beginnt die Zählung neu');
  assert.equal(besuch(z,R),undefined);assert.equal(besuch(z,R).stufe,1,'die Stufe der Reihe bleibt');
});
test('Rat: die erste Reihe, deren Bedingung (Flaggen und Tasche) gilt; Pips Stufen und der Fortschritt bleiben unberührt; ohne rat nie',()=>{
  const{R,z}=ratWelt();
  for(let i=0;i<2;i++)besuch(z,R);
  const f=WELT.fortschritt(z),stufe=JSON.stringify(z.stufe);
  assert.equal(besuch(z,R).reihe,'suchen','ohne Schlüssel in der Tasche');
  assert.equal(WELT.fortschritt(z),f);assert.equal(JSON.stringify(z.stufe),stufe,'Pips Stufen bleiben');
  z.tasche=['schluessel'];assert.equal(besuch(z,R).reihe,'sonst');
  const y=WELT.neu(R,START);y.raum='b';delete R.b.orte.find(o=>o.id==='tsch').rat;
  for(let i=0;i<5;i++)assert.equal(besuch(y,R),undefined);
});
test('Rat: über die Umleitung am Pult gibt es keinen Rat; alte Stände ohne Zähler gehen',()=>{
  const{R,z}=ratWelt();z.flaggen.ganz=true;
  for(let i=0;i<4;i++)assert.equal(WELT.ausloesen(z,R,'pult').rat,undefined);
  const alt={raum:'b',pos:[5,50],tasche:[],flaggen:{},erledigt:{},blaetter:[],stufe:{}};
  for(let i=0;i<3;i++)WELT.ausloesen(alt,R,'tsch');assert.ok(alt.zaehler&&alt.zaehler['besuch:b.tsch']);
});
test('nachFund: eine Zeile am Fund, wenn die anderen genannten Gegenstände schon in der Tasche liegen',()=>{
  const R=welt();R.a.orte[0].nachFund=[{hat:['stein'],lines:['P|Das passt zum Stein!']}];
  let z=WELT.neu(R,START);assert.deepEqual(WELT.ausloesen(z,R,'dose').lines,['E|Eine Dose.']);
  z=WELT.neu(R,START);z.tasche=['stein'];assert.deepEqual(WELT.ausloesen(z,R,'dose').lines,['E|Eine Dose.','P|Das passt zum Stein!']);
  assert.deepEqual(R.a.orte[0].lines,['E|Eine Dose.'],'die Daten bleiben unverändert');
});

/* ---- K23: Hand, nimmt, Antworten aus Vorräten ---- */
const HS={passt:['E|Das passt hier nicht.','P|Damit kommen wir hier nicht weiter.','P|Das gehört woandershin.'],tasche:['E|Vielleicht hilft etwas aus deiner Tasche.','P|Schau mal in deine Tasche!','P|Vielleicht hilft uns etwas aus deiner Tasche.']}; // ab pip_da sprechen nur Pips Sätze (Entscheidung 20.12.2026: Figuren statt Erzählerin), der Satz der Erzählerin ist der Rückfall davor
const handSpiel=()=>{const R=welt();R.a.orte[1].nimmt=true;const z=WELT.neu(R,START);return{R,z}};
test('neu: die Hand ist leer; nimm und zurueck legen einen Gegenstand aus der Tasche in die Hand und zurück',()=>{
  const{z}=handSpiel();assert.equal(z.hand,null);
  assert.deepEqual(WELT.nimm(z,'schluessel'),{ok:false},'nicht in der Tasche');
  z.tasche=['schluessel','plan'];
  assert.deepEqual(WELT.nimm(z,'schluessel'),{ok:true,hand:'schluessel'});assert.equal(z.hand,'schluessel');
  assert.deepEqual(WELT.nimm(z,'plan',{plan:{name:'Plan',e:'🗺️',knopf:'karte'}}),{ok:false},'der Stadtplan hat einen eigenen Knopf');
  assert.equal(z.hand,'schluessel');
  WELT.zurueck(z);assert.equal(z.hand,null);assert.deepEqual(z.tasche,['schluessel','plan'],'zurückstecken ändert die Tasche nicht');
});
test('ausloesen nimmt den Gegenstand in der Hand; nimmt:true entfernt ihn nach dem Benutzen aus Tasche und Hand, die Tür bleibt offen',()=>{
  const{R,z}=handSpiel();WELT.ausloesen(z,R,'dose');WELT.nimm(z,'schluessel');
  const r=WELT.ausloesen(z,R,'tuer');
  assert.equal(r.art,'ausgang');assert.equal(r.abgelegt,'schluessel');assert.deepEqual(z.tasche,[]);assert.equal(z.hand,null);
  assert.equal(z.flaggen['abgelegt:a.tuer'],true);
  z.raum='a';assert.equal(WELT.ausloesen(z,R,'tuer').art,'ausgang','ohne Schlüssel offen');
});
test('Ohne Gegenstand in der Hand: gesperrt mit hatGegenstand und einem Satz aus dem Vorrat tasche; nichts wird von selbst benutzt',()=>{
  const{R,z}=handSpiel();WELT.ausloesen(z,R,'dose');
  const r=WELT.ausloesen(z,R,'tuer',undefined,()=>0,HS);
  assert.equal(r.art,'gesperrt');assert.equal(r.hatGegenstand,true);assert.deepEqual(r.lines,['E|Vielleicht hilft etwas aus deiner Tasche.'],'vor pip_da nur die Erzählerin');
  assert.deepEqual(z.tasche,['schluessel']);assert.equal(z.raum,'a');
  assert.equal(WELT.ausloesen(z,R,'tuer').lines,undefined,'ohne Vorrat keine Zeile (Suchlauf)');
});
test('Passt der Gegenstand in der Hand nicht, bleibt er dort: passt_nicht mit einem Satz, nie zweimal derselbe, kein Fortschritt',()=>{
  const{R,z}=handSpiel();WELT.ausloesen(z,R,'dose');z.flaggen.pip_da=true;WELT.nimm(z,'schluessel');
  z.raum='b';const f=WELT.fortschritt(z);
  const a=WELT.ausloesen(z,R,'raetsel',undefined,()=>0,HS),b=WELT.ausloesen(z,R,'raetsel',undefined,()=>0,HS);
  assert.equal(a.art,'passt_nicht');assert.equal(a.gegenstand,'schluessel');assert.notDeepEqual(a.lines,b.lines);
  assert.equal(z.hand,'schluessel');assert.equal(WELT.fortschritt(z),f);assert.equal(z.erledigt['b.raetsel'],undefined);
  assert.equal(WELT.ausloesen(z,R,'zurueck').art,'ausgang','ein Ausgang ohne mit lässt einen durch, die Hand bleibt');assert.equal(z.hand,'schluessel');
  z.raum='b';assert.equal(WELT.ausloesen(z,R,'raetsel',null).art,'raetsel','benutzt null übergeht die Hand (Tests, Suchlauf)');
});
test('nimmt an einem Rätsel: Ablegen beim ersten Benutzen vor der Lösung; danach ist das mit erfüllt, auch für benenne',()=>{
  const R=pultWelt(),p=R.b.orte.find(o=>o.id==='pult');p.mit='blatt';p.nimmt=true;R.a.orte[0].gibt='blatt';R.b.orte[0].mit=undefined;
  const z=WELT.neu(R,START);z.raum='b';z.tasche=['blatt'];Object.assign(z.flaggen,{gezeigt:true,'kennt:walzer':true});
  const K=katPult();
  assert.equal(WELT.ausloesen(z,R,'pult').art,'gesperrt');assert.deepEqual(WELT.benenne(z,R,'pult',K,'walzer'),{art:'gesperrt'},'erst ablegen');
  WELT.nimm(z,'blatt');const r=WELT.ausloesen(z,R,'pult');
  assert.equal(r.art,'raetsel');assert.equal(r.abgelegt,'blatt');assert.deepEqual(z.tasche,[]);assert.equal(z.hand,null);assert.deepEqual(z.blaetter,[],'noch nicht benannt');
  assert.equal(WELT.ausloesen(z,R,'pult').art,'raetsel','liegt auf dem Pult');
  assert.equal(WELT.benenne(z,R,'pult',K,'walzer').art,'richtig');assert.deepEqual(z.blaetter,['p1']);
  const y=WELT.neu(R,START);y.raum='b';y.tasche=['blatt'];WELT.nimm(y,'blatt');
  assert.equal(WELT.ausloesen(y,R,'pult').art,'gesperrt','ohne Gespräch gesperrt');assert.deepEqual(y.tasche,['blatt'],'gesperrt: nichts wird abgegeben');assert.equal(y.hand,'blatt');
});
test('Die Hand wird leer, wenn ihr Gegenstand verbraucht ist (Kombination, Zusammensetzen)',()=>{
  const z=WELT.neu(welt(),START);z.tasche=['stein','schluessel'];WELT.nimm(z,'stein');
  WELT.kombinieren(z,KOMBI,'stein','schluessel');assert.equal(z.hand,null);
  const y=WELT.neu(welt(),START);y.tasche=['st1','st2','st3'];WELT.nimm(y,'st2');
  WELT.zusammensetzen(y,KOMBI_STUECKE,'bx',WELT.loesung(KOMBI_STUECKE,'bx'));assert.equal(y.hand,null);
});
test('nachFund mit Flaggenbedingung und setzt: eine Zeile nur beim ersten Mal',()=>{
  const R=welt();R.a.orte[0].nachFund=[{nicht:['erklaert'],setzt:['erklaert'],lines:['P|Das kommt in die Tasche.']}];
  R.b.orte[1].nachFund=undefined;
  let z=WELT.neu(R,START);assert.deepEqual(WELT.ausloesen(z,R,'dose').lines,['E|Eine Dose.','P|Das kommt in die Tasche.']);assert.equal(z.flaggen.erklaert,true);
  z=WELT.neu(R,START);z.flaggen.erklaert=true;assert.deepEqual(WELT.ausloesen(z,R,'dose').lines,['E|Eine Dose.']);
});
test('migriere: Hand ergänzt, abgegebenes Blatt und verbrauchter Schlüssel verlassen die Tasche, Stände mitten im Ablauf bleiben',()=>{
  const a=WELT.migriere({raum:'arbeitszimmer',flaggen:{pip_da:true,zehn_uhr:true,blatt1_benannt:true,tsch_blatt1:true,blatt_ganz:true},tasche:['karte','notenblatt','schluessel'],erledigt:{'buero.tuer':true,'arbeitszimmer.notenpult':true},blaetter:['b1']});
  assert.equal(a.hand,null);assert.deepEqual(a.tasche,['karte']);assert.equal(a.flaggen['abgelegt:arbeitszimmer.notenpult'],true);assert.equal(a.flaggen['abgelegt:buero.tuer'],true);
  const mitten={raum:'arbeitszimmer',hand:'notenblatt',flaggen:{pip_da:true,zehn_uhr:true,tsch_blatt1:true,blatt_ganz:true},tasche:['karte','notenblatt'],erledigt:{},blaetter:[]};
  assert.deepEqual(WELT.migriere(mitten),mitten,'ein Stand vor dem Ablegen bleibt, wie er ist');
  const kaputt=WELT.migriere({raum:'markt',hand:'nichts',flaggen:{pip_da:true},tasche:['karte'],erledigt:{},blaetter:[]});
  assert.equal(kaputt.hand,null,'eine Hand mit etwas, das nicht in der Tasche liegt, wird leer');
  for(const m of[a,kaputt])assert.deepEqual(WELT.migriere(m),m);
});

/* ---- K23b: Tasche und Notenblätter für die Ansicht ---- */
test('taschenInhalt: Gegenstände der Tasche ohne den Stadtplan, mit Aktionen (ansehen, Hand, zusammensetzen, summen)',()=>{
  const G=gegenstaende(),K=katPult(),z=WELT.neu(welt(),START);
  z.tasche=['plan','st1','schluessel','st2'];WELT.nimm(z,'st1');
  const t=WELT.taschenInhalt(z,G,KOMBI_STUECKE,K);
  assert.equal(t.anzahl,3);assert.equal(t.hand,'st1');
  assert.deepEqual(t.gegenstaende.map(g=>g.id),['st1','schluessel','st2'],'der Stadtplan hat einen eigenen Knopf');
  assert.deepEqual(t.gegenstaende[0],{id:'st1',name:'Stück eins',e:'📄',bild:null,inHand:true,aktionen:[{art:'ansehen'},{art:'zurueck'},{art:'zusammensetzen',blatt:'bx',vollstaendig:false}]});
  assert.deepEqual(t.gegenstaende[1].aktionen,[{art:'ansehen'},{art:'hand'}]);
  z.tasche=['blatt_ganz_x'];z.hand=null;
  assert.deepEqual(WELT.taschenInhalt(z,G,KOMBI_STUECKE,K).gegenstaende[0].aktionen,[{art:'ansehen'},{art:'hand'}],'summen erst nach dem Zeigen');
  z.flaggen.gezeigt=true;assert.deepEqual(WELT.taschenInhalt(z,G,KOMBI_STUECKE,K).gegenstaende[0].aktionen.at(-1),{art:'summen',melodie:'walzer'});
  z.tasche=['st1','st2','st3'];assert.deepEqual(WELT.taschenInhalt(z,G,KOMBI_STUECKE,K).gegenstaende[2].aktionen.at(-1),{art:'zusammensetzen',blatt:'bx',vollstaendig:true});
  z.tasche=['st1'];assert.deepEqual(WELT.taschenInhalt(z,G,KOMBI_STUECKE,K).gegenstaende[0].aktionen,[{art:'ansehen'},{art:'hand'}],'mit einem Stück nichts zusammenzusetzen');
});
test('notenblaetter: jedes gefundene Blatt mit seinem Ort (Stücke, Tasche, Pult), Noten und Summen; nicht gefundene fehlen',()=>{
  const G=gegenstaende(),K=katPult(),R=pultWelt(),KS=[{...KOMBI_STUECKE[0],id:'p1'}],z=WELT.neu(R,START);
  assert.deepEqual(WELT.notenblaetter(z,R,KS,K,G),[]);
  z.tasche=['st2'];assert.deepEqual(WELT.notenblaetter(z,R,KS,K,G),[{id:'p1',melodie:'walzer',wo:{art:'stuecke',anzahl:1,gesamt:3},noten:null,summen:null,benannt:false}]);
  z.tasche=['blatt_ganz_x'];let b=WELT.notenblaetter(z,R,KS,K,G)[0];
  assert.deepEqual(b.wo,{art:'tasche'});assert.deepEqual(b.noten.takte,[1,3]);assert.equal(b.summen,null);
  z.flaggen.gezeigt=true;z.tasche=[];z.flaggen['abgelegt:b.pult']=true;b=WELT.notenblaetter(z,R,KS,K,G)[0];
  assert.deepEqual(b.wo,{art:'pult',raum:'b',ort:'pult'});assert.equal(b.summen,'walzer','am Pult und im Notizbuch weiter summen');assert.equal(b.benannt,false);
  z.blaetter=['p1'];assert.equal(WELT.notenblaetter(z,R,KS,K,G)[0].benannt,true);
});

/* ---- K24a: nachFund mit ohne und an Rätseln, Ende eines Akts ---- */
test('nachFund: ohne (diese Gegenstände nicht in der Tasche) und auch beim Lösen eines Rätsels',()=>{
  const R=welt(),r=R.b.orte[1];r.nachFund=[{hat:['schluessel'],ohne:['plan'],lines:['P|Zwei!']},{hat:['schluessel','plan'],lines:['P|Alle!']}];
  let z=WELT.neu(R,START);z.raum='b';z.tasche=['schluessel'];
  assert.deepEqual(WELT.geloest(z,R,'raetsel').lines,['E|Klick.','P|Zwei!']);
  z=WELT.neu(R,START);z.raum='b';z.tasche=['schluessel','plan'];assert.deepEqual(WELT.geloest(z,R,'raetsel').lines,['E|Klick.','P|Alle!']);
  z=WELT.neu(R,START);z.raum='b';assert.deepEqual(WELT.geloest(z,R,'raetsel').lines,['E|Klick.']);
  assert.deepEqual(r.nach,['E|Klick.'],'die Daten bleiben unverändert');
});
test('akt_ende: eine Antwort und eine Reaktion können das Ende eines Akts melden',()=>{
  const R=pultWelt(),t=R.b.orte.find(o=>o.id==='tsch');t.knoten.hallo.optionen[1].akt_ende=1;
  R.b.orte.find(o=>o.id==='klavier').reaktionen[1].akt_ende=1;
  const z=WELT.neu(R,START);z.raum='b';
  assert.deepEqual(WELT.waehle(z,R,'tsch','hallo',1),{ok:true,weiter:null,ende:true,akt_ende:1});
  assert.deepEqual(WELT.waehle(z,R,'tsch','fund',0).akt_ende,undefined);
  assert.equal(WELT.ausloesen(z,R,'klavier',null,()=>0).akt_ende,1);
});

/* ---- K24b: Rätsel „Reihenfolge“ ---- */
const{reihenWelt}=require('./beispielwelt.js');
const reihenSpiel=()=>{const R=reihenWelt(),z=WELT.neu(R,START);z.raum='b';return{R,z}};
test('karten: Frage und Bildkarten gemischt, nie schon richtig, der Zufall ist einspeisbar',()=>{
  const{R,z}=reihenSpiel();
  const folge=w=>{let i=0;return()=>w[i++%w.length]};
  for(const w of[[0],[0.99],[0.5,0.2],[0.9,0.9,0.1],[0.7]]){
    const k=WELT.karten(z,R,'raetsel',folge(w));
    assert.equal(k.art,'reihenfolge');assert.deepEqual(k.frage,['E|Leg die Bilder in die richtige Reihenfolge.']);assert.equal(k.geloest,false);
    assert.deepEqual(k.karten.map(x=>x.id).sort(),['abend','mittag','morgen']);
    assert.notDeepEqual(k.karten.map(x=>x.id),['morgen','mittag','abend'],'nie schon richtig: '+w);
    assert.deepEqual(WELT.karten(z,R,'raetsel',folge(w)).karten,k.karten,'derselbe Zufall, dieselbe Lage');
    assert.deepEqual(k.karten.find(x=>x.id==='abend'),{id:'abend',bild:'img/karten/abend.webp',text:'Abend: schlafen'});
  }
  assert.throws(()=>WELT.karten(z,R,'hans'),/keine Reihenfolge/);
});
test('lege: falsch ändert nichts und sagt, welche Plätze stimmen; richtig löst das Rätsel; ungültige Lagen werden abgewiesen',()=>{
  const{R,z}=reihenSpiel(),vorher=JSON.stringify(z);
  assert.deepEqual(WELT.lege(z,R,'raetsel',['morgen','abend','mittag']),{art:'falsch',lines:['E|Hör noch einmal: erst der Morgen, dann der Mittag, dann der Abend.'],stimmt:[true,false,false]});
  assert.deepEqual(WELT.lege(z,R,'raetsel',['morgen','mittag']),{art:'ungueltig'},'eine Karte fehlt');
  assert.deepEqual(WELT.lege(z,R,'raetsel',['morgen','morgen','abend']),{art:'ungueltig'},'doppelt');
  assert.deepEqual(WELT.lege(z,R,'raetsel',['morgen','mittag','abend','abend']),{art:'ungueltig'},'eine Karte zu viel');
  assert.deepEqual(WELT.lege(z,R,'raetsel','quatsch'),{art:'ungueltig'});
  assert.deepEqual(WELT.lege(z,R,'hans',['morgen']),{art:'ungueltig'});
  assert.equal(JSON.stringify(z),vorher);
  const r=WELT.lege(z,R,'raetsel',['morgen','mittag','abend']);
  assert.deepEqual(r,{art:'richtig',lines:['E|Klick.'],gibt:'stein',blatt:null,wissen:null});
  assert.ok(z.tasche.includes('stein'));assert.equal(z.flaggen.offen,true);
  assert.deepEqual(WELT.lege(z,R,'raetsel',['morgen','mittag','abend']),{art:'leer'});assert.equal(WELT.karten(z,R,'raetsel').geloest,true);
});
test('lege: ein gesperrtes Rätsel Reihenfolge gibt nichts',()=>{
  const{R,z}=reihenSpiel();const o=R.b.orte[1];o.braucht=['erzaehlt'];o.sperrgrund='E|Erst erzählen.';
  assert.deepEqual(WELT.lege(z,R,'raetsel',['morgen','mittag','abend']),{art:'gesperrt'});assert.deepEqual(z.tasche,[]);
});

/* ---- K26: Das Notizbuch spielt die gehörte Fassung; Hören-Ort als Probe ---- */
const{katGehoert,gehoertWelt,probeWelt,PAUSE,SPIELSAETZE}=require('./beispielwelt.js');
test('notizbuch: je Melodie nur Notenbild und Summen, kein Klang eines Orts; gesammelte Instrumente nach Art, erst wenn die Melodie benannt ist',()=>{
  const R=gehoertWelt(),K=katGehoert(),z=WELT.neu(R,START);z.flaggen['gehoert:walzer']=true;z.flaggen['instrument:triangel']=true;z.flaggen['instrument:glockenspiel']=true;
  let m=WELT.notizbuch(z,K,R).melodien[0];
  assert.deepEqual(Object.keys(m).sort(),['id','mittippenMit','name','noten','spielbarMit','summen','takt','titel']);
  assert.deepEqual([m.spielbarMit,m.mittippenMit],[[],[]],'noch nicht benannt');
  z.flaggen['kennt:walzer']=true;m=WELT.notizbuch(z,K,R).melodien[0];
  assert.deepEqual(m.spielbarMit,[{id:'glockenspiel',name:'Glockenspiel'}]);
  assert.deepEqual(m.mittippenMit,[{id:'triangel',name:'Triangel'}]);
  delete z.flaggen['instrument:glockenspiel'];
  assert.deepEqual(WELT.notizbuch(z,K,R).melodien[0].spielbarMit,[],'nur gesammelte Instrumente');
  assert.deepEqual(WELT.notizbuch(z,K,R).instrumente.map(i=>[i.id,i.art]),[['triangel','schlag']]);
});
test('spielen: am Klavier alle gehörten und benannten Melodien mit Noten, Takt, Name und Tschaikowskis Satz; der Zustand bleibt gleich',()=>{
  const R=gehoertWelt(),K=katGehoert(),z=WELT.neu(R,START);z.raum='b';
  assert.deepEqual(WELT.spielen(z,R,'klavier',K),{art:'spielen',ort:'klavier',instrument:'klavier',melodien:[]});
  z.flaggen['gehoert:walzer']=true;z.flaggen['kennt:walzer']=true;z.flaggen['gehoert:marsch']=true; // der Marsch ist gehört, aber nicht benannt
  const vorher=JSON.stringify(z),r=WELT.spielen(z,R,'klavier',K);
  assert.deepEqual(r.melodien,[{id:'walzer',name:'Blumenwalzer',takt:'3/4',noten:K.melodien.walzer.noten,lines:SPIELSAETZE.walzer}]);
  assert.equal(JSON.stringify(z),vorher,'Spielen ändert nichts');
  z.flaggen['kennt:marsch']=true;
  assert.deepEqual(WELT.spielen(z,R,'klavier',K).melodien.map(m=>m.id),['marsch','walzer'],'Reihenfolge des Katalogs');
  delete R.b.orte.find(o=>o.id==='klavier').spielsaetze.marsch;
  assert.deepEqual(WELT.spielen(z,R,'klavier',K).melodien[0].lines,[],'ohne Satz bleibt Tschaikowski still');
});
test('spielen: ein Ort ohne spielbar oder ein unsichtbarer Ort bietet nichts an',()=>{
  const R=gehoertWelt(),K=katGehoert(),z=WELT.neu(R,START);z.raum='b';
  assert.deepEqual(WELT.spielen(z,R,'hans',K),{art:'ungueltig'});
  assert.deepEqual(WELT.spielen(z,R,'gibtsnicht',K),{art:'ungueltig'});
  R.b.orte.find(o=>o.id==='klavier').zeige={wenn:['offen']};
  assert.deepEqual(WELT.spielen(z,R,'klavier',K),{art:'ungueltig'});
});
test('Klavier: die bisherigen Reaktionen bleiben neben dem Spielmodus',()=>{
  const R=gehoertWelt(),z=WELT.neu(R,START);z.raum='b';
  assert.deepEqual(WELT.ausloesen(z,R,'klavier',null).lines,['T|Leg dein Blatt aufs Pult.']);
  z.flaggen.benannt=true;z.flaggen['kennt:walzer']=true;
  const r=WELT.ausloesen(z,R,'klavier',null);assert.equal(r.spielt,'walzer');
});
test('Probe: ein Hören-Ort mit probe spielt nur, wenn die Bedingung gilt; sonst kommt die Pausen-Zeile und nichts wird gehört',()=>{
  const R=probeWelt(),z=WELT.neu(R,START);
  const r=WELT.ausloesen(z,R,'h_walzer',null);
  assert.deepEqual(r,{art:'pause',ort:'h_walzer',melodie:'walzer',lines:PAUSE});
  assert.ok(!z.flaggen['gehoert:walzer']&&!z.flaggen['kennt:walzer']&&!z.erledigt['a.h_walzer'],'in der Pause wird nichts gehört');
  z.flaggen.ganz=true;
  const s=WELT.ausloesen(z,R,'h_walzer',null);
  assert.equal(s.art,'hoeren');assert.equal(s.erstmals,true);assert.ok(z.flaggen['gehoert:walzer']&&z.flaggen['kennt:walzer']);
});
test('Probe: nicht in der Bedingung sperrt das Spielen ebenfalls; ein Hören-Ort ohne probe spielt immer',()=>{
  const R=probeWelt([]);R.a.orte.find(o=>o.id==='h_walzer').probe.nicht=['ganz'];
  const z=WELT.neu(R,START);
  assert.equal(WELT.ausloesen(z,R,'h_walzer',null).art,'hoeren');
  const y=WELT.neu(R,START);y.flaggen.ganz=true;
  assert.equal(WELT.ausloesen(y,R,'h_walzer',null).art,'pause');
  assert.equal(WELT.ausloesen(y,R,'h_marsch',null).art,'hoeren');
});

/* ---- K27: Knoten mit takt (Taktspiel der Ansicht) und zeigt ---- */
test('knoten: takt und zeigt eines Knotens gehen an die Ansicht, sonst fehlen sie',()=>{
  const R=gehoertWelt(),z=WELT.neu(R,START);z.raum='b';z.flaggen.ganz=true;
  const t=R.b.orte.find(o=>o.id==='tsch');Object.assign(t.knoten.fund,{takt:{melodie:'walzer',fassung:'spieluhr'},zeigt:'notizbuch:instrumente'});
  const k=WELT.knoten(z,R,'tsch','fund');
  assert.deepEqual(k.takt,{melodie:'walzer',fassung:'spieluhr'});assert.equal(k.zeigt,'notizbuch:instrumente');
  const h=WELT.knoten(z,R,'tsch','hallo');assert.ok(!('takt' in h)&&!('zeigt' in h));
});

/* ---- K28: Tür mit Aktende, Probe beim Betreten ---- */
const{aktWelt}=require('./beispielwelt.js');
test('Tür mit akt_ende: beim ersten Durchgehen meldet sie das Ende des Akts mit den Zeilen des Übergangs, danach nicht mehr',()=>{
  const R=aktWelt(),z=WELT.neu(R,START);z.tasche=['schluessel'];
  const r=WELT.ausloesen(z,R,'tuer','schluessel');
  assert.equal(r.art,'ausgang');assert.equal(r.raum,'b');assert.equal(r.akt_ende,1);assert.deepEqual(r.lines,['E|Der erste Akt ist geschafft.','P|Weiter geht’s!']);
  z.raum='a';const s=WELT.ausloesen(z,R,'tuer',null);
  assert.equal(s.art,'ausgang');assert.ok(!('akt_ende' in s)&&!('lines' in s),'nur beim ersten Mal');
});
test('eintritt: auch ein Hören-Ort kann beim Betreten auslösen; danach gilt die nächste Regel (Kette Probe, Gespräch)',()=>{
  const R=aktWelt(),z=WELT.neu(R,START);z.raum='b';
  assert.equal(WELT.eintritt(z,R),'probe');
  assert.equal(WELT.ausloesen(z,R,'probe',null).art,'hoeren');
  assert.equal(WELT.eintritt(z,R),'chef');
  WELT.waehle(z,R,'chef','a',0);assert.equal(WELT.eintritt(z,R),null);
  assert.equal(WELT.ausloesen(z,R,'probe',null).art,'pause','nach dem Auftrag stimmen die Musiker');
});

/* ---- K28b: Dirigentenpult, Klangstäbe, vorspiel ---- */
const{dirigentWelt,stabWelt}=require('./beispielwelt.js');
test('dirigieren: beschreibt den Durchgang (Auftrag, Regler, Start, Klang der Fassung), ohne den Zustand zu ändern',()=>{
  const R=dirigentWelt(),z=WELT.neu(R,START);z.raum='b';const vor=JSON.stringify(z);
  const d=WELT.dirigieren(z,R,'dir',katPult());
  assert.deepEqual([d.art,d.melodie,d.fassung,d.klang,d.durchgang,d.durchgaenge,d.auftrag,d.geloest],['dirigieren','walzer','klavier','audio/stuecke/walzer/walzer-klavier.mp3',0,2,['T|Leise und schnell!'],false]);
  assert.deepEqual(d.start,{tempo:1,laut:1});assert.equal(JSON.stringify(z),vor);
});
test('dirigiere: je Abweichung ein Satz des Dirigenten, kein Scheitern; im Ziel der nächste Durchgang, nach dem letzten gelöst mit Lohn',()=>{
  const R=dirigentWelt(),z=WELT.neu(R,START);z.raum='b';
  assert.deepEqual(WELT.dirigiere(z,R,'dir',{tempo:1,laut:1}),{art:'noch',lines:['T|Schneller!','T|Leiser!'],passt:{tempo:false,laut:false}});
  assert.deepEqual(WELT.dirigiere(z,R,'dir',{tempo:2,laut:2}).lines,['T|Leiser!']);
  assert.equal(WELT.dirigiere(z,R,'dir',{tempo:5,laut:0}).art,'ungueltig');
  const w=WELT.dirigiere(z,R,'dir',{tempo:2,laut:0});
  assert.deepEqual(w,{art:'weiter',lines:['T|Genau so!','T|Jetzt langsam und laut!'],durchgang:1});
  assert.deepEqual(z.tasche,[],'noch kein Lohn');assert.equal(WELT.dirigieren(z,R,'dir',katPult()).durchgang,1);
  assert.deepEqual(WELT.dirigiere(z,R,'dir',{tempo:2,laut:0}).lines,['T|Langsamer!','T|Lauter!'],'zweites Ziel gilt jetzt');
  const r=WELT.dirigiere(z,R,'dir',{tempo:0,laut:2});
  assert.equal(r.art,'richtig');assert.deepEqual(r.lines,['T|Bravo!','T|Hier, für dich.']);assert.equal(r.gibt,'stueckchen');assert.deepEqual(z.tasche,['stueckchen']);
  assert.deepEqual(WELT.dirigiere(z,R,'dir',{tempo:0,laut:2}),{art:'leer'});
});
test('karten: Klangstäbe tragen Ton, Klang und Länge statt eines Bilds',()=>{
  const R=stabWelt(),z=WELT.neu(R,START);z.raum='b';
  const k=WELT.karten(z,R,'raetsel',()=>0);
  assert.ok(k.karten.every(c=>c.ton&&c.klang&&c.laenge&&!('bild' in c)));
  assert.equal(WELT.lege(z,R,'raetsel',['s1','s2','s3']).art,'richtig');
});
test('knoten: vorspiel (jemand spielt eine Melodie auf einem Instrument) geht an die Ansicht',()=>{
  const R=gehoertWelt(),z=WELT.neu(R,START);z.raum='b';R.b.orte.find(o=>o.id==='tsch').knoten.hallo.vorspiel={instrument:'glockenspiel',melodie:'walzer'};
  assert.deepEqual(WELT.knoten(z,R,'tsch','hallo').vorspiel,{instrument:'glockenspiel',melodie:'walzer'});
});
test('dirigiere: ein gesperrtes Dirigentenpult (braucht) nimmt keine Einstellung an und gibt nichts',()=>{
  const R=dirigentWelt(),z=WELT.neu(R,START);z.raum='b';const o=R.b.orte.find(x=>x.id==='dir');o.braucht=['offen'];o.sperrgrund='T|Noch nicht.';
  assert.deepEqual(WELT.dirigiere(z,R,'dir',{tempo:2,laut:0}),{art:'gesperrt'});assert.deepEqual(z.tasche,[]);
});

/* ---- K28c: Zuordnen, Stationen späterer Akte ---- */
const{zuordWelt}=require('./beispielwelt.js');
test('zuordnung: Paare mit Vorspiel, Antworten gemischt (nie schon richtig); ordneZu meldet je Paar, ob es stimmt, richtig wirkt wie gelöst',()=>{
  const R=zuordWelt(),z=WELT.neu(R,START);z.raum='b';
  const d=WELT.zuordnung(z,R,'zu',()=>0.99);
  assert.deepEqual(d.paare.map(p=>p.id),['wald','fest','garten']);assert.deepEqual(d.paare[0].vorspiel,{instrument:'glockenspiel',melodie:'walzer'});
  assert.notDeepEqual(d.antworten.map(a=>a.id),['leise','laut','schwingend']);
  assert.deepEqual(WELT.ordneZu(z,R,'zu',{wald:'laut',fest:'leise',garten:'schwingend'}),{art:'falsch',lines:['E|Hör noch einmal.'],stimmt:{wald:false,fest:false,garten:true}});
  assert.equal(WELT.ordneZu(z,R,'zu',{wald:'leise',fest:'laut'}).art,'ungueltig');
  assert.equal(WELT.ordneZu(z,R,'zu',{wald:'leise',fest:'laut',garten:'nix'}).art,'ungueltig');
  const r=WELT.ordneZu(z,R,'zu',{wald:'leise',fest:'laut',garten:'schwingend'});
  assert.equal(r.art,'richtig');assert.equal(r.gibt,'stueckchen');assert.ok(z.flaggen.steht);
  assert.deepEqual(WELT.ordneZu(z,R,'zu',{wald:'leise',fest:'laut',garten:'schwingend'}),{art:'leer'});
});

/* ---- K28d: Stationen späterer Akte ---- */
test('stationen: eine Station erscheint erst mit zeige; gesperrt meldet die Auskunft, die Reise gelingt nicht',()=>{
  const K={stationen:{a:{name:'A',x:1,y:1,einstieg:['a','start']},b:{name:'B',x:2,y:2,zeige:{wenn:['akt2_ende']},gesperrt:'E|Kommt noch.'}},wege:[['a','b',[]]],raumStation:{a:'a',b:'a'}};
  const R=welt(),z=WELT.neu(R,START);
  assert.deepEqual(WELT.stationen(z,K).map(s=>s.id),['a']);
  assert.deepEqual(WELT.reise(z,R,K,'b'),{ok:false});
  z.flaggen.akt2_ende=true;
  assert.deepEqual(WELT.stationen(z,K)[1],{id:'b',name:'B',x:2,y:2,gesperrt:true,lines:['E|Kommt noch.']});
  assert.deepEqual(WELT.reise(z,R,K,'b'),{ok:false,gesperrt:true,lines:['E|Kommt noch.']});assert.equal(z.raum,'a');
  assert.equal(WELT.reise(z,R,K,'a').ok,true);
});
test('ordneZu: eine Wahl mit zusätzlichen Schlüsseln ist ungültig',()=>{
  const R=zuordWelt(),z=WELT.neu(R,START);z.raum='b';
  assert.equal(WELT.ordneZu(z,R,'zu',{wald:'leise',fest:'laut',garten:'schwingend',extra:'leise'}).art,'ungueltig');assert.ok(!z.flaggen.steht);
});

/* ---- K29: Station, die erst mit einer Flagge aufgeht (braucht, sperrgrund) ---- */
test('reise: eine Station mit braucht ist bis dahin gesperrt und nennt ihren Sperrgrund; danach geht die Reise',()=>{
  const K={stationen:{a:{name:'A',x:1,y:1,einstieg:['a','start']},b:{name:'B',x:2,y:2,einstieg:['b','tuer'],braucht:['offen'],sperrgrund:'E|Erst später.'}},wege:[['a','b',[]]],raumStation:{a:'a',b:'b'}};
  const R=welt(),z=WELT.neu(R,START);
  assert.deepEqual(WELT.stationen(z,K)[1],{id:'b',name:'B',x:2,y:2,gesperrt:true,lines:['E|Erst später.']});
  assert.deepEqual(WELT.reise(z,R,K,'b'),{ok:false,gesperrt:true,lines:['E|Erst später.']});assert.equal(z.raum,'a');
  z.flaggen.offen=true;
  assert.equal(WELT.stationen(z,K)[1].gesperrt,false);assert.equal(WELT.reise(z,R,K,'b').ok,true);assert.equal(z.raum,'b');
});

/* ---- K29 B3: Pip kennt jeden Stand: Gibt es im Raum nichts zu tun, weist er zum nächsten offenen Ort ---- */
test('hinweis: im Raum ist nichts mehr offen: Pip weist in drei Stufen zum nächsten erreichbaren Raum mit offenem Ort (weiter)',()=>{
  const R=welt();
  R.a.weiter=['P|Hier bist du fertig.','P|Es geht in A weiter.','P|Geh nach A.'];R.b.weiter=['P|Hier bist du fertig.','P|Es geht in B weiter.','P|Geh nach B.'];
  const z=WELT.neu(R,START);z.raum='b';z.flaggen.offen=true;z.erledigt['b.raetsel']=true;z.erledigt['b.tor']=true;
  const ers=[];for(let i=0;i<3;i++){tat(z);ers.push(WELT.hinweis(z,R,KOMBI))}
  assert.deepEqual(ers.map(h=>h.text),['P|Hier bist du fertig.','P|Es geht in A weiter.','P|Geh nach A.']);
  assert.deepEqual(ers[2].weiter,{raum:'a',ort:'dose'});
});
test('hinweis: ein Raum hinter einer verschlossenen Tür ist kein Ziel; ohne offenen Ort führt Pip zur Anlaufstelle (Ort mit rat)',()=>{
  const R=welt();R.a.weiter=['P|a1','P|a2','P|a3'];R.b.weiter=['P|b1','P|b2','P|b3'];
  R.a.orte.push({id:'rat',art:'gespraech',x:50,y:20,cap:'Rat',rat:{ab:3,reihen:[{id:'r',hinweise:['T|x','T|y']}]},start:[{knoten:'h'}],knoten:{h:{lines:['T|Hallo.'],optionen:[{text:'Tschüs.',ende:true}]}}});
  const z=WELT.neu(R,START);z.raum='a';z.erledigt['a.dose']=true;z.erledigt['a.tuer']=true; // Tür ohne Schlüssel zu, b nicht erreichbar
  const h=WELT.hinweis(z,R,KOMBI);assert.equal(h.text,'P|a1');assert.deepEqual(h.weiter,{raum:'a',ort:'rat'});
});
test('hinweis: der Weg-Hinweis zieht einen Ort vor, der sich jetzt auslösen lässt, vor einem gesperrten',()=>{
  const R=welt();R.a.weiter=['P|a1','P|a2','P|a3'];R.b.weiter=['P|b1','P|b2','P|b3'];R.a.orte.reverse(); // die Tür (gesperrt) steht vor der Dose
  const z=WELT.neu(R,START);z.raum='b';z.erledigt['b.raetsel']=true;z.erledigt['b.tor']=true;
  assert.deepEqual(WELT.hinweis(z,R,KOMBI).weiter,{raum:'a',ort:'dose'});
});

/* ---- K30: Bild eines Raums je Zustand ---- */
test('raumBild: die erste passende Zeile aus bilder gilt, sonst bild',()=>{
  const R=welt();R.b.bilder=[{wenn:['offen'],nicht:['pause'],bild:'img/szenen/b-probe.jpg'},{wenn:['nacht'],bild:'img/szenen/b-nacht.jpg'}];
  const z=WELT.neu(R,START);
  assert.equal(WELT.raumBild(z,R,'b'),'y.jpg');assert.equal(WELT.raumBild(z,R,'a'),'x.jpg');
  z.flaggen.nacht=true;assert.equal(WELT.raumBild(z,R,'b'),'img/szenen/b-nacht.jpg');
  z.flaggen.offen=true;assert.equal(WELT.raumBild(z,R,'b'),'img/szenen/b-probe.jpg');
  z.flaggen.pause=true;assert.equal(WELT.raumBild(z,R,'b'),'img/szenen/b-nacht.jpg');
  z.raum='b';assert.equal(WELT.raumBild(z,R),'img/szenen/b-nacht.jpg','ohne Raum der aktuelle');
});

/* ---- K32 B4: schon gestellte Fragen verschwinden ---- */
const fragWelt=(mitImmer=true)=>{const R=welt();R.a.orte.push({id:'g',art:'gespraech',x:40,y:50,cap:'G',start:[{knoten:'hallo'}],knoten:{
  hallo:{lines:['T|Hallo.'],optionen:[{text:'Wer bist du?',weiter:'wer'},{text:'Was machst du?',weiter:'was'},...(mitImmer?[{text:'Spiel mir vor!',immer:true,weiter:'lied'}]:[]),{text:'Tschüs.',ende:true}]},
  wer:{lines:['T|Ich bin G.'],optionen:[{text:'Danke!',weiter:'hallo'}]},
  was:{lines:['T|Ich arbeite.'],optionen:[{text:'Und dann?',weiter:'dann'},{text:'Danke!',weiter:'hallo'}]},
  dann:{lines:['T|Dann ruhe ich.'],optionen:[{text:'Danke!',weiter:'was'}]},
  lied:{lines:['T|La la.'],optionen:[{text:'Danke!',weiter:'hallo'}]}}});return R};
const texte=(z,R,kid)=>WELT.knoten(z,R,'g',kid).optionen.map(o=>o.text);
test('knoten (B4): eine Frage, deren Antwort das Kind ganz gehört hat und die nichts Neues setzt oder öffnet, verschwindet; Wiederhol-Wünsche (immer) und Abschied bleiben',()=>{
  const R=fragWelt(),z=WELT.neu(R,START);
  assert.deepEqual(texte(z,R,'hallo'),['Wer bist du?','Was machst du?','Spiel mir vor!','Tschüs.']);
  WELT.waehle(z,R,'g','hallo',0);WELT.waehle(z,R,'g','wer',0);
  assert.deepEqual(texte(z,R,'hallo'),['Was machst du?','Spiel mir vor!','Tschüs.'],'„Wer bist du?“ ist beantwortet');
  WELT.waehle(z,R,'g','hallo',1);WELT.waehle(z,R,'g','was',1);
  assert.deepEqual(texte(z,R,'hallo'),['Was machst du?','Spiel mir vor!','Tschüs.'],'unter „Was machst du?“ ist „Und dann?“ noch offen');
  WELT.waehle(z,R,'g','was',0);WELT.waehle(z,R,'g','dann',0);
  assert.deepEqual(texte(z,R,'hallo'),['Spiel mir vor!','Tschüs.']);
  WELT.waehle(z,R,'g','hallo',2);WELT.waehle(z,R,'g','lied',0);assert.deepEqual(texte(z,R,'hallo'),['Spiel mir vor!','Tschüs.'],'Vorspielen lässt sich immer wünschen');
  assert.deepEqual(texte(z,R,'dann'),['Danke!'],'ein Knoten behält immer einen Weg zurück');assert.deepEqual(texte(z,R,'wer'),['Danke!'],'zurück zum Startknoten bleibt');
});
test('knoten (B4): bleibt nur der Abschied übrig, bleibt es beim Abschied (keine erledigte Frage steht der Form halber da); bliebe gar nichts, bleibt die erste Frage; Antworten mit neuen Flaggen, Gaben oder ungelesenem Wissen bleiben',()=>{
  const R=fragWelt(false),z=WELT.neu(R,START);
  for(const[k,i]of[['hallo',0],['wer',0],['hallo',1],['was',0],['dann',0],['was',1]])WELT.waehle(z,R,'g',k,i);
  assert.deepEqual(texte(z,R,'hallo'),['Tschüs.'],'Durchsicht 19.12.2026: erledigte Fragen verschwinden, sobald ein Abschied bleibt');
  const N=fragWelt(false),n=WELT.neu(N,START);N.a.orte.at(-1).knoten.hallo.optionen=N.a.orte.at(-1).knoten.hallo.optionen.slice(0,1);
  WELT.waehle(n,N,'g','hallo',0);WELT.waehle(n,N,'g','wer',0);
  assert.deepEqual(texte(n,N,'hallo'),['Wer bist du?'],'ohne Abschied bleibt die erste Frage, damit der Knoten nicht leer ist');
  const S=fragWelt(false),y=WELT.neu(S,START);S.a.orte.at(-1).knoten.hallo.optionen[0].setzt=['neu'];
  WELT.waehle(y,S,'g','wer',0);assert.ok(texte(y,S,'hallo').includes('Wer bist du?'),'setzt noch etwas Neues');
  WELT.waehle(y,S,'g','hallo',0);assert.ok(y.flaggen.neu);
  const T=fragWelt(false),x=WELT.neu(T,START);T.a.orte.at(-1).knoten.wer.wissen='w';T.a.orte.at(-1).knoten.wer.verweis=['T|Steht im Notizbuch.'];
  WELT.waehle(x,T,'g','wer',0);assert.ok(texte(x,T,'hallo').includes('Wer bist du?'),'das Wissen ist noch nicht gelesen');
  WELT.gelesen(x,'w');assert.ok(!texte(x,T,'hallo').includes('Wer bist du?'));
  const G=fragWelt(false),g=WELT.neu(G,START);G.a.orte.at(-1).knoten.hallo.optionen[0].gibt='brief';
  WELT.waehle(g,G,'g','wer',0);assert.ok(texte(g,G,'hallo').includes('Wer bist du?'),'gibt noch etwas');
  WELT.waehle(g,G,'g','hallo',0);g.tasche=[];assert.ok(!texte(g,G,'hallo').includes('Wer bist du?'),'gegeben ist gegeben, auch wenn der Brief nicht mehr in der Tasche ist');
  const V=fragWelt(false),v=WELT.neu(V,START);V.a.orte.at(-1).knoten.wer.vorspiel={instrument:'floete',melodie:'marsch'};
  WELT.waehle(v,V,'g','wer',0);assert.ok(texte(v,V,'hallo').includes('Wer bist du?'),'ein Vorspiel lässt sich wieder hören');
});
test('knoten (B4): gehört ist ein Knoten, sobald das Kind darin eine Antwort wählt; das steht in gesehen und ändert keine Flagge; alte Stände ohne gesehen gehen',()=>{
  const R=fragWelt(),z=WELT.neu(R,START);delete z.gesehen;
  WELT.waehle(z,R,'g','wer',0);assert.deepEqual(z.gesehen['a.g'],['k:wer']);assert.deepEqual(z.flaggen,{});
  WELT.waehle(z,R,'g','wer',0);assert.deepEqual(z.gesehen['a.g'],['k:wer'],'einmal');
});

/* ---- Durchsicht 19.12.2026: Schleifen, Anrede beim nächsten Ansprechen ---- */
test('knoten: ein Start-Knoten mit verweis (ohne wissen) spricht erst die Zeilen, nach einer gewählten Antwort beim nächsten Ansprechen den verweis (kurze Anrede)',()=>{
  const R=welt();R.a.orte.push({id:'g',art:'gespraech',x:40,y:50,cap:'G',start:[{knoten:'hallo'}],knoten:{
    hallo:{lines:['T|Willkommen! Schön, dich zu sehen.'],verweis:['T|Ja, bitte?'],optionen:[{text:'Wer bist du?',weiter:'wer'},{text:'Tschüs.',ende:true}]},
    wer:{lines:['T|Ich bin G.'],optionen:[{text:'Danke!',ende:true}]}}});
  const z=WELT.neu(R,START);
  let k=WELT.knoten(z,R,'g','hallo');assert.deepEqual(k.lines,['T|Willkommen! Schön, dich zu sehen.']);assert.equal(k.wiederholt,false);
  assert.deepEqual(WELT.knoten(z,R,'g','hallo').lines,['T|Willkommen! Schön, dich zu sehen.'],'ohne gewählte Antwort bleibt es die erste Begrüßung');
  assert.deepEqual(WELT.waehle(z,R,'g','hallo',0),{ok:true,weiter:'wer',ende:false});
  assert.deepEqual(WELT.waehle(z,R,'g','wer',0),{ok:true,weiter:null,ende:true},'ein Schluss beendet das Gespräch');
  k=WELT.knoten(z,R,'g','hallo');assert.deepEqual(k.lines,['T|Ja, bitte?']);assert.equal(k.wiederholt,true);assert.equal(k.wissen,null);
  assert.deepEqual(k.optionen.map(o=>o.text),['Tschüs.'],'die beantwortete Frage verschwindet');
  const Q=welt();Q.a.orte.push({id:'g',art:'gespraech',x:40,y:50,cap:'G',start:[{knoten:'hallo'}],knoten:{hallo:{lines:['T|Hallo.'],optionen:[{text:'Tschüs.',ende:true}]},wer:{lines:['T|x'],verweis:['T|y'],optionen:[{text:'Ok.',ende:true}]}}});
  const y=WELT.neu(Q,START);WELT.waehle(y,Q,'g','wer',0);assert.deepEqual(WELT.knoten(y,Q,'g','wer').lines,['T|x'],'nur ein Start-Knoten wechselt zur Anrede');
});

/* ---- K32 B8: versteckte Orte ---- */
test('versteckt (B8): Nussknacker (art versteck) und Orte mit versteckt:true sind versteckt, alle anderen nicht',()=>{
  assert.equal(WELT.versteckt({art:'versteck'}),true);assert.equal(WELT.versteckt({art:'gegenstand',versteckt:true}),true);
  assert.equal(WELT.versteckt({art:'gegenstand'}),false);assert.equal(WELT.versteckt({art:'ansehen',versteckt:false}),false);
});

/* ---- K32 B14: Lage einer Figur je Zustand ---- */
test('figurLage (B14): die erste passende Zeile aus figurBei gibt x, y und bis (Unterkante, darunter verdeckt); sonst x und y des Orts',()=>{
  const o={id:'b',art:'gespraech',x:54,y:88,figur:'buch',figurBei:[{wenn:['f'],x:84,y:84,bis:71},{nicht:['f'],wenn:['g'],x:10,y:90}]};
  const z=WELT.neu(welt(),START);
  assert.deepEqual(WELT.figurLage(z,o),{x:54,y:88});
  z.flaggen.g=true;assert.deepEqual(WELT.figurLage(z,o),{x:10,y:90});
  z.flaggen.f=true;assert.deepEqual(WELT.figurLage(z,o),{x:84,y:84,bis:71});
  assert.deepEqual(WELT.figurLage(z,{x:1,y:2}),{x:1,y:2});
});
test('knoten (B4): der Weg zurück zu einem Startknoten zählt beim Ausschöpfen nicht, auch wenn dort noch ein Wiederhol-Wunsch steht',()=>{
  const R=welt();R.a.orte.push({id:'g',art:'gespraech',x:40,y:50,cap:'G',start:[{wenn:['gruss'],knoten:'wieder'},{knoten:'hallo'}],knoten:{
    hallo:{lines:['T|Hallo.'],optionen:[{text:'Spiel mir vor!',immer:true,weiter:'hallo'},{text:'Tschüs.',setzt:['gruss'],ende:true}]},
    wieder:{lines:['T|Wieder da?'],optionen:[{text:'Wer bist du?',weiter:'wer'},{text:'Was gibt es Neues?',weiter:'neu'},{text:'Tschüs.',ende:true}]},
    wer:{lines:['T|Ich bin G.'],optionen:[{text:'Danke!',weiter:'hallo'}]},
    neu:{lines:['T|Nichts.'],optionen:[{text:'Danke!',weiter:'wieder'}]}}});
  const z=WELT.neu(R,START);z.flaggen.gruss=true;WELT.waehle(z,R,'g','wer',0);
  assert.deepEqual(WELT.knoten(z,R,'g','wieder').optionen.map(o=>o.text),['Was gibt es Neues?','Tschüs.']);
});

/* ---- K33c: Instrumente in der Tasche (B1) ---- */
const KAT_S={melodien:{marsch:{name:'Marsch',takt:'4/4',noten:[['c5',2],['e5',2],['g5',2],['e5',2]]},walzer:{name:'Walzer',takt:'3/4',noten:[['g4',2],['a4',2],['b4',2]]}},wissen:{},
  instrumente:{triangel:{name:'Triangel',art:'schlag'},floete:{name:'Querflöte',art:'melodie',lage:0,umfang:['c4','c7']},kontrabass:{name:'Kontrabass',art:'melodie',gross:true},klavier:{name:'Klavier',art:'melodie',ort:'a.klavier'}}};
test('spieleMit (B1): mit einem Instrument in der Hand: Melodieinstrument spielt benannte Melodien, Schlagwerk tippt zu gehörten mit; sonst ungueltig',()=>{
  const z=WELT.neu(welt(),START);
  assert.deepEqual(WELT.spieleMit(z,KAT_S),{art:'ungueltig'});
  z.flaggen['gehoert:marsch']=true;z.flaggen['gehoert:walzer']=true;z.flaggen['kennt:marsch']=true;
  z.tasche=['triangel'];z.flaggen['instrument:triangel']=true;z.hand='triangel';
  assert.deepEqual(WELT.spieleMit(z,KAT_S),{art:'spielen',instrument:'triangel',spielart:'mittippen',melodien:[{id:'marsch',name:'Marsch',takt:'4/4',noten:KAT_S.melodien.marsch.noten},{id:'walzer',name:null,takt:'3/4',noten:KAT_S.melodien.walzer.noten}]});
  z.flaggen['instrument:floete']=true;z.hand='floete';
  assert.deepEqual(WELT.spieleMit(z,KAT_S),{art:'spielen',instrument:'floete',spielart:'melodie',melodien:[{id:'marsch',name:'Marsch',takt:'4/4',noten:KAT_S.melodien.marsch.noten}]});
  delete z.flaggen['instrument:floete'];assert.deepEqual(WELT.spieleMit(z,KAT_S),{art:'ungueltig'},'nur gesammelte Instrumente');
  z.hand='karte';assert.deepEqual(WELT.spieleMit(z,KAT_S),{art:'ungueltig'});
});
test('migriere (B1): mit Katalog kommen gesammelte kleine Instrumente in die Tasche (nicht große, nicht solche mit Ort, nicht doppelt); ohne Katalog bleibt alles',()=>{
  const alt={raum:'a',pos:[5,50],tasche:['karte','triangel'],hand:'triangel',blaetter:[],flaggen:{pip_da:true,'instrument:triangel':true,'instrument:floete':true,'instrument:kontrabass':true,'instrument:klavier':true},erledigt:{},stufe:{}};
  assert.deepEqual(WELT.migriere(alt,KAT_S).tasche,['karte','triangel','floete']);assert.equal(WELT.migriere(alt,KAT_S).hand,'triangel');
  assert.deepEqual(WELT.migriere(alt).tasche,['karte','triangel']);assert.deepEqual(alt.tasche,['karte','triangel'],'der alte Stand bleibt');
  const n=WELT.migriere(WELT.migriere(alt,KAT_S),KAT_S);assert.deepEqual(n.tasche,['karte','triangel','floete']);
  const ohne=JSON.parse(JSON.stringify(alt));delete ohne.flaggen['instrument:floete'];assert.deepEqual(WELT.migriere(ohne,KAT_S).tasche,['karte','triangel'],'ein Instrument, das das Kind nie bekommen hat, kommt nicht in die Tasche');
});

/* ---- K33 (Rest): Gegenversuche zu B15 und B16 ---- */
const zweiNuesse=()=>{const{R,z}=fertigWelt(); // Raum a: Nussknacker mit Instrument; Raum b: eine gesperrte Kiste und ein Nussknacker, beide mit Hinweisen
  R.a.orte.push({id:'n',art:'versteck',x:60,y:20,cap:'Nussknacker',lines:['E|Ein Nussknacker!'],lohn:{art:'instrument',id:'triangel'}});
  R.b.weiter=['P|Hier bist du fertig.','P|Drüben wartet noch etwas.','P|Geh in Raum B.'];
  R.b.orte.push({id:'kiste',art:'gegenstand',x:40,y:50,cap:'Kiste',gibt:'seil',braucht:['nie'],sperrgrund:'E|Zu.',lines:['E|Ein Seil.'],hinweise:['P|k1','P|k2','P|k3']},
    {id:'n',art:'versteck',x:60,y:20,cap:'Nussknacker',lines:['E|Noch einer!'],lohn:{art:'instrument',id:'tamburin'},hinweise:['P|n1','P|n2','P|n3']});
  z.flaggen.offen=true;return{R,z}};
test('neuesMoeglich (B15): der gefundene Nussknacker im eigenen Raum verdeckt nicht den ungefundenen im Nachbarraum (sichtbar mit dem Raum des Orts)',()=>{
  const{R,z}=zweiNuesse();erkunde(z,R,['schloss','bild','n']);WELT.geloest(z,R,'schloss');WELT.gelesen(z,'w');
  WELT.ausloesen(z,R,'tor');assert.equal(z.raum,'b');WELT.ausloesen(z,R,'kiste');WELT.ausloesen(z,R,'zurueck');assert.equal(z.raum,'a');
  assert.ok(z.flaggen['nuss:a']&&!z.flaggen['nuss:b']);
  assert.equal(WELT.neuesMoeglich(z,R),true,'der Nussknacker in b ist nie angetippt');
  WELT.ausloesen(z,R,'tor');WELT.ausloesen(z,R,'n');WELT.ausloesen(z,R,'zurueck');
  assert.equal(WELT.neuesMoeglich(z,R),false,'jetzt sind beide gefunden und fort');
});
test('Weg-Hinweis (B15): Pips Ziel im Nachbarraum ist der offene, sichtbare Ort (der Nussknacker dort), nicht der gesperrte; der Fund im eigenen Raum zählt dafür nicht',()=>{
  const{R,z}=zweiNuesse();erkunde(z,R,['schloss','bild','n']);WELT.geloest(z,R,'schloss');WELT.gelesen(z,'w');
  assert.deepEqual(WELT.hinweis(z,R,[],zuf(0.5),WARTE).weiter,{raum:'b',ort:'n'});
  z.flaggen['nuss:b']=true;assert.deepEqual(WELT.hinweis(z,R,[],zuf(0.5),WARTE).weiter,{raum:'b',ort:'kiste'},'ist auch der gefunden, bleibt die gesperrte Kiste');
});

/* ---- Wünsche der Darstellung: Tempo eines Vorspiels, Figur beim Vorspielen (B17) ---- */
test('vorspielTempo: Millisekunden je Einheit aus dem vorspiel, sonst die Vorgabe 180',()=>{
  assert.equal(WELT.VORSPIEL_TEMPO,180);
  assert.equal(WELT.vorspielTempo({instrument:'kontrabass',melodie:'walzer'}),180);assert.equal(WELT.vorspielTempo({instrument:'kontrabass',melodie:'schneeflocken',tempo:125}),125);
  assert.equal(WELT.vorspielTempo(null),180);assert.equal(WELT.vorspielTempo({tempo:'x'}),180);
});
test('figurBild (B17): beim Vorspielen auf einem Instrument zeigt der Ort seine Figur dafür (figurVorspiel), sonst die gewöhnliche; ein Ort ohne Figur null',()=>{
  const o={id:'bb',figur:'buehnenbauer',figurVorspiel:{kontrabass:'buehnenbauer-bass'}};
  assert.equal(WELT.figurBild(o),'buehnenbauer');assert.equal(WELT.figurBild(o,null),'buehnenbauer');
  assert.equal(WELT.figurBild(o,{instrument:'kontrabass',melodie:'walzer'}),'buehnenbauer-bass');
  assert.equal(WELT.figurBild(o,{instrument:'floete',melodie:'walzer'}),'buehnenbauer','ein anderes Instrument: die gewöhnliche Figur');
  assert.equal(WELT.figurBild({id:'x',figur:'tsch'},{instrument:'kontrabass'}),'tsch');assert.equal(WELT.figurBild({id:'x'}),null);
});

/* ---- K33d (B11): folgt am Gegenstand, Stadtplan in der Nahansicht, alte Stände am losen Plakat ---- */
const nahR=()=>({a:{titel:'A',bild:'x.jpg',weg:[[0,50],[100,50]],eingaenge:{start:[5,50]},orte:[{id:'lupe',art:'ausgang',x:50,y:20,cap:'Näher',ziel:['n','nah']},{id:'stadt',art:'ausgang',x:90,y:50,cap:'Stadt',ziel:'karte'}]},
  n:{nah:true,titel:'Nah',bild:'n.jpg',weg:[[70,96],[90,96]],eingaenge:{nah:[80,96]},orte:[
    {id:'zettel',art:'gegenstand',x:80,y:50,cap:'Zettel',gibt:'zettel',folgt:'bild',lines:['E|Ein Zettel.']},{id:'bild',art:'ansehen',x:120,y:50,cap:'Bild',lines:['E|Ein Bild.']},
    {id:'zurueck',art:'ausgang',x:10,y:50,cap:'Zurück',ziel:['a','start']}]}});
test('folgt (B11): der Fund eines Gegenstands nennt den Ort, den die Ansicht gleich danach auslöst; beim zweiten Antippen (leer) nicht mehr, ohne folgt nie',()=>{
  const R=nahR(),z=WELT.neu(R,START_A);WELT.ausloesen(z,R,'lupe');assert.equal(z.raum,'n');
  assert.deepEqual(WELT.ausloesen(z,R,'zettel'),{art:'gegenstand',gibt:'zettel',blatt:null,lines:['E|Ein Zettel.'],folgt:'bild'});
  assert.deepEqual(WELT.ausloesen(z,R,'zettel'),{art:'leer'});
  const S=nahR();delete S.n.orte[0].folgt;const y=WELT.neu(S,START_A);y.raum='n';assert.equal('folgt' in WELT.ausloesen(y,S,'zettel'),false);
  const T=nahR();T.n.orte[1]={id:'bild',art:'raetsel',x:120,y:50,cap:'Schloss',raetsel:{code:'?',ans:'1234'},folgt:'zurueck',nach:['E|Klick.']};const x=WELT.neu(T,START_A);x.raum='n';
  assert.equal(WELT.geloest(x,T,'bild').folgt,'zurueck','auch die Lösung eines Rätsels nennt den Ort danach');assert.equal('folgt' in WELT.geloest(x,T,'bild'),false,'ein gelöstes Rätsel löst nichts mehr aus');
});
test('karteHier (B11): in einer Nahansicht führt der Stadtplan zum Ausgang zurück; draußen zum Kartenausgang, in einem gewöhnlichen Raum ohne Kartenausgang zu nichts',()=>{
  const R=nahR(),z=WELT.neu(R,START_A);assert.equal(WELT.karteHier(R,z).id,'stadt');
  z.raum='n';assert.equal(WELT.karteHier(R,z).id,'zurueck');
  delete R.n.nah;assert.equal(WELT.karteHier(R,z),null);
});
test('migriere (B11): die beantwortete alte Frage am losen Plakat wird zum neuen Ablauf (Plakat in der Tasche, Merker, Orte erledigt), genau einmal; andere Stände bleiben',()=>{
  const alt={raum:'theater_aussen',pos:[37,90],tasche:['karte','blatt2_c'],hand:null,blaetter:[],flaggen:{pip_da:true,zehn_uhr:true,blatt2_suche:true},erledigt:{'theater_aussen.plakat2':true,'markt.stand':true},stufe:{}};
  const m=WELT.migriere(alt);
  assert.deepEqual(m.tasche,['karte','blatt2_c','plakat']);assert.deepEqual([m.flaggen.plakat_ab,m.flaggen.plakat_frage],[true,true]);
  assert.deepEqual(Object.keys(m.erledigt).sort(),['markt.stand','plakatwand.fetzen','plakatwand.plakat']);
  assert.deepEqual(alt.tasche,['karte','blatt2_c'],'der alte Stand bleibt');assert.deepEqual(WELT.migriere(m),m,'ein zweites Laden ändert nichts');
  const neu={...alt,tasche:['karte'],erledigt:{'theater_aussen.plakat_lose':true}};const n=WELT.migriere(neu);
  assert.ok(!n.flaggen.plakat_ab&&!n.tasche.includes('plakat')&&n.erledigt['theater_aussen.plakat_lose']);
  const hat={...alt,tasche:['karte','plakat','blatt2_c']};assert.equal(WELT.migriere(hat).tasche.filter(g=>g==='plakat').length,1,'kein zweites Plakat');
});
/* ---- K31: eine Antwort, die einen Akt beendet, zeigt das schon in knoten ---- */
test('knoten: eine Antwort mit akt_ende trägt es in der Liste der Antworten (die Ansicht kann vorher entscheiden, ob der nächste Akt freigegeben ist)',()=>{
  const R=gehoertWelt(),z=WELT.neu(R,START);z.raum='b';R.b.orte.find(o=>o.id==='tsch').knoten.hallo.optionen[1].akt_ende=2;
  const k=WELT.knoten(z,R,'tsch','hallo');
  assert.equal(k.optionen.find(o=>o.i===1).akt_ende,2);assert.ok(k.optionen.filter(o=>o.i!==1).every(o=>!('akt_ende' in o)));
});

/* ---- K31: Freigabe-Schnitt (z.frei, akt an Orten, Bedingungen und Stationen) ---- */
test('freigabe: z.frei ist der letzte Akt einer lückenlosen Reihe freigegebener Akte; mit entwurf fällt die Grenze weg',()=>{
  const A=n=>[1,2,3].map(a=>({akt:a,freigegeben:a<=n})),z=WELT.neu(welt(),START);
  assert.equal(WELT.freigabe(z,A(1)).frei,1);assert.equal(WELT.freigabe(z,A(3)).frei,3);assert.equal(WELT.freigabe(z,[{akt:1,freigegeben:true},{akt:2,freigegeben:false},{akt:3,freigegeben:true}]).frei,1);
  assert.equal(WELT.freigabe(z,A(2),{entwurf:true}).frei,undefined);assert.equal(WELT.freigabe(z,null).frei,0);
});
test('Freigabe-Schnitt: ein Ort mit akt über z.frei ist unsichtbar, eine Bedingung (zeige, eintritt, probe) mit akt gilt nicht; ohne z.frei oder mit freiem Akt gilt alles wie sonst',()=>{
  const R=welt();R.b.eintritt=[{akt:2,ort:'hans'}];R.b.orte[2].akt=2;R.b.orte.push({id:'bild',art:'ansehen',x:120,y:50,cap:'Bild',lines:['E|Ein Bild.'],zeige:{akt:2}});
  const z=WELT.neu(R,START);z.raum='b';
  assert.deepEqual([WELT.sichtbar(z,R.b.orte[2]),WELT.sichtbar(z,R.b.orte[4]),WELT.eintritt(z,R)],[true,true,'hans']);
  z.frei=1;assert.deepEqual([WELT.sichtbar(z,R.b.orte[2]),WELT.sichtbar(z,R.b.orte[4]),WELT.eintritt(z,R)],[false,false,null]);
  assert.deepEqual(WELT.ausloesen(z,R,'hans',null),{art:'unsichtbar'});
  z.frei=2;assert.deepEqual([WELT.sichtbar(z,R.b.orte[2]),WELT.sichtbar(z,R.b.orte[4]),WELT.eintritt(z,R)],[true,true,'hans']);
  assert.equal(WELT.sichtbar(Object.assign(WELT.klon(z),{frei:1}),R.b.orte[1]),true,'Orte ohne akt bleiben');
});

test('massstabBei (B19): ohne tiefe der Maßstab des Raums (Standard 1); mit tiefe linear zwischen unten und oben, außerhalb des Gangs begrenzt',()=>{
  const R=welt();R.a.massstab=1.2;
  assert.equal(WELT.massstabBei(R,'a',50),1.2);delete R.a.massstab;assert.equal(WELT.massstabBei(R,'a',50),1);
  R.a.massstab=1.2;R.a.tiefe={gang:[[50,90],[50,70]],yUnten:90,massUnten:1.2,yOben:70,massOben:0.6};
  assert.equal(WELT.massstabBei(R,'a',90),1.2);assert.equal(WELT.massstabBei(R,'a',70),0.6);
  assert.ok(Math.abs(WELT.massstabBei(R,'a',80)-0.9)<1e-9);
  assert.equal(WELT.massstabBei(R,'a',99),1.2);assert.equal(WELT.massstabBei(R,'a',10),0.6);
});
