/* KATALOG ist hier der eingefrorene Katalog 0.28 (alte Form, Tests der alten Form); KNEU der Katalog des Spiels.
   Das Notenspiel im Spiel (ansicht/raetsel/mittippen.js, reine Teile): Einstellungen aus Ort und Notizbuch-Knopf, Wahl „Mitspielen“ oder „Selbst spielen“,
   Aufnahme je Stück, Texte und Ergebnis. Der Kern (ansicht/notenspiel/) wird in tests/werkstatt-takt.test.js geprüft, das Fenster in tests/e2e/raetsel/mittippen.spec.js. */
const test=require('node:test'),assert=require('node:assert/strict');
const A=require('../ansicht.js'),{KATALOG:KNEU}=require('../raeume.js'),{KATALOG}=require('./katalog-alt.js'),Z=require('../audio/stuecke/zeiten.json').dateien;
const T=require('../ansicht/notenspiel/rein.js');
const SCHLAG=['triangel','tamburin','kleinetrommel','becken']; // die Schlaginstrumente im Katalog (art schlag): die Knöpfe „Mittippen“ im Notizbuch

test('nsInstrument: Schlagwerk, Drehorgel und alle Melodieinstrumente des Katalogs kennt der Kern, Unbekanntes nicht',()=>{
  for(const i of[...SCHLAG,'drehorgel','klavier','harfe','celesta','floete','glockenspiel','kontrabass'])assert.equal(A.nsInstrument(i),i);
  for(const i of['nichts','toString','__proto__',null,undefined])assert.equal(A.nsInstrument(i),null,String(i));
  for(const[id,i]of Object.entries(KATALOG.instrumente))if(i.art==='schlag'||i.art==='melodie')assert.ok(A.nsInstrument(id),'Instrument '+id+' hat im Notizbuch einen Knopf, den der Kern bedienen muss')});

test('Melodieinstrumente: zu jeder Note jeder Melodie gibt es einen Ton im Index (Umfang, sonst eine Oktave versetzt); nichts fehlt ganz',()=>{
  const SPIEL=require('../audio/spiel/index.json').instrumente;
  for(const[id,i]of Object.entries(KATALOG.instrumente)){
    if(i.art!=='melodie')continue;const K=T.INSTRUMENTE[id],toene=SPIEL[K.klang].toene;
    assert.equal(K.lage,i.lage,id+': Lage wie im Katalog');
    for(const[mid,m]of Object.entries(KNEU.melodien))for(const noten of[m.noten,...(m.profi?[m.profi.noten]:[])])for(const[ton]of noten){
      if(ton==='r')continue;
      const t=T.tonWaehlen(toene,T.tonMidi(ton)+12*K.lage);assert.ok(t,`${id} ${mid} ${ton}`);
      assert.equal(Math.abs((t.midi-T.tonMidi(ton)-12*K.lage)%12),0,`${id} ${mid} ${ton}: höchstens eine Oktave versetzt, nicht ein anderer Ton (auch bei ausserUmfang)`)}}});

test('nsDatei: die Fassung des Orts, sonst Klavier, sonst eine andere mit Zeitmarken; ohne Aufnahme null',()=>{
  const m=KATALOG.melodien.marsch;
  assert.equal(A.nsDatei(m,Z,'marsch/marsch-drehorgel-1-16.mp3'),'marsch/marsch-drehorgel-1-16.mp3');
  assert.equal(A.nsDatei(m,Z),'marsch/marsch-klavier-1-16.mp3');
  assert.equal(A.nsDatei(m,Z,'gibt/es-nicht.mp3'),'marsch/marsch-klavier-1-16.mp3');
  assert.equal(A.nsDatei(KATALOG.melodien.spanisch,Z),'spanisch/spanisch-klavier-1-28.mp3');
  assert.equal(A.nsDatei(KATALOG.melodien.schneeflocken,Z),null); // keine Aufnahme, keine Zeitmarken
  assert.equal(A.nsDatei(m,null),null);assert.equal(A.nsDatei(null,Z),null);
});

test('nsMitspielen: nur Marsch und Walzer mit ihren Zeitmarken je Note',()=>{
  for(const id of Object.keys(KATALOG.melodien)){
    const d=A.nsDatei(KATALOG.melodien[id],Z),mit=A.nsMitspielen(id,d&&Z[d],KATALOG.melodien[id]);
    assert.equal(mit,id==='marsch'||id==='walzer',id)}
  assert.equal(A.nsMitspielen('marsch',null,KATALOG.melodien.marsch),false);
  assert.equal(A.nsMitspielen('marsch',{melodie:[]},KATALOG.melodien.marsch),false); // zu wenig Zeitmarken
});

test('nsEinstellung: Mitspielen mit Aufnahme, wo es Zeitmarken gibt, sonst Selbst spielen; Längenbalken an, die Runde ganz',()=>{
  const e=id=>{const m=KATALOG.melodien[id],d=A.nsDatei(m,Z);return A.nsEinstellung({mel:id,m,ins:'triangel',datei:d,e:Z[d]})};
  const a=e('marsch');
  assert.equal(a.stufe,'mitspielen');assert.equal(a.mitspielenMoeglich,true);assert.equal(a.balken,true);assert.equal(a.mitzaehlen,true);assert.equal(a.halten,false);
  assert.equal(a.o.takte,99);assert.equal(a.stueck.kreuze,2);assert.equal(a.stueck.katalog,KATALOG.melodien.marsch);assert.equal(a.stueck.id,'marsch');assert.equal(a.instrument,'triangel');
  assert.ok(a.o.fenster>0&&a.o.schwelle>0);
  const b=e('zuckerfee');assert.equal(b.stufe,'selbst');assert.equal(b.mitspielenMoeglich,false);assert.equal(b.stueck.kreuze,0);
  assert.equal(e('walzer').stufe,'mitspielen');
  const g=A.nsEinstellung({mel:'marsch',m:KATALOG.melodien.marsch,ins:'becken',datei:'marsch/marsch-klavier-1-16.mp3',e:Z['marsch/marsch-klavier-1-16.mp3'],gemerkt:{balken:false,mitzaehlen:false,klick:false},tempo:'marsch'});
  assert.equal(g.balken,false);assert.equal(g.mitzaehlen,false);assert.equal(g.klick,false);assert.equal(g.tempo,'marsch');assert.equal(g.instrument,'becken');
});

test('jede Melodie mit Zeitmarken lässt sich mit jedem Schlaginstrument und der Drehorgel spielen (Runde und Selbst spielen), ohne dass etwas fehlt',()=>{
  for(const[id,m]of Object.entries(KATALOG.melodien)){
    const d=A.nsDatei(m,Z);if(!d)continue;
    const ein=A.nsEinstellung({mel:id,m,ins:'triangel',datei:d,e:Z[d]});
    for(const ins of[...SCHLAG,'drehorgel']){
      const kat=m,e=Z[d];
      const eK=T.eAusKatalog(e,kat),P=T.rundenNoten(eK,{instrument:ins,takte:99,rate:1,katalog:kat,kreuze:ein.stueck.kreuze});
      assert.ok(P.noten.length>=2,`${id} ${ins}: Noten`);
      const R=T.gesamtRunde(P);assert.ok(R.noten.length>=2&&R.ende>0,`${id} ${ins}: Runde`);
      const F=T.rundenNoten(eK,{instrument:'floete',takte:99,rate:1,katalog:kat,kreuze:ein.stueck.kreuze});
      assert.equal(F.noten.length,kat.noten.length,`${id}: die Begleitmelodie hat alle Noten`);
      assert.ok(T.startTempo(eK,kat,ins,ein.stueck.kreuze)in T.TEMPI,`${id} ${ins}: Starttempo`)}
    if(A.nsMitspielen(id,Z[d],m)){
      for(const ins of SCHLAG){const P=T.rundenNoten(Z[d],{instrument:ins,takte:99,rate:1,katalog:m,kreuze:ein.stueck.kreuze});assert.ok(P.noten.length>=2,`${id} ${ins}: Mitspielen`);
        assert.ok(P.noten.every(n=>n.t>=0&&n.knopf<T.INSTRUMENTE[ins].knoepfe.length),`${id} ${ins}: Knopf`)}}}
});

test('nsErklaerung: kurz, ein Knopf oder zwei Knöpfe, das Tamburin wird vor dem Spielen nicht erklärt; Selbst spielen nennt den Stopp',()=>{
  for(const ins of[...SCHLAG,'drehorgel'])for(const s of['mitspielen','selbst']){const t=A.nsErklaerung(ins,s);assert.ok(t.length<330,ins+' '+t.length);assert.match(t,/zählt es zwei Takte ein/)}
  assert.match(A.nsErklaerung('tamburin','mitspielen'),/Zwei Knöpfe, zwei Kreise/);
  assert.doesNotMatch(A.nsErklaerung('tamburin','mitspielen'),/Rassel|rassel|Schlag/); // Pip erklärt Schlag und Rassel erst nach dem ersten Spielen
  assert.match(A.nsErklaerung('triangel','mitspielen'),/drück den Knopf/);assert.doesNotMatch(A.nsErklaerung('triangel','mitspielen'),/Stopp/);
  assert.match(A.nsErklaerung('triangel','selbst'),/„Stopp“/);
  assert.match(A.nsErklaerung('drehorgel','mitspielen'),/Kurbel/);
});

test('nsNaechstesTempo und nsBestSchluessel',()=>{
  assert.equal(A.nsNaechstesTempo('schnecke'),'spaziergang');assert.equal(A.nsNaechstesTempo('spaziergang'),'marsch');assert.equal(A.nsNaechstesTempo('marsch'),null);assert.equal(A.nsNaechstesTempo('x'),null);
  assert.equal(A.nsBestSchluessel('marsch','triangel','schnecke'),'marsch|triangel|schnecke');
  assert.equal(A.nsBestSchluessel('marsch','floete','schnecke',1),'marsch|floete|schnecke','Stufe 1 bleibt wie bisher');
  assert.equal(A.nsBestSchluessel('marsch','floete','schnecke',2),'marsch|floete|schnecke|s2');
  assert.notEqual(A.nsBestSchluessel('marsch','floete','schnecke',2),A.nsBestSchluessel('marsch','floete','schnecke',3));
  assert.notEqual(A.nsBestSchluessel('marsch','triangel','schnecke'),A.nsBestSchluessel('walzer','triangel','schnecke'));
});

test('nsErgebnis: jede Runde bekommt eine freundliche Überschrift, auch ohne Punkte (kein Scheitern); Durchgänge im Kreis fassen zusammen',()=>{
  const r=(g,ge,w,s=0,gesch=false)=>A.nsErgebnis({art:'runde',erg:{getroffen:g,gesamt:ge,wert:w,serie:s,geschafft:gesch}});
  const a=r(14,14,160,14,true);assert.equal(a.titel,'Geschafft! Der Saal klatscht.');assert.equal(a.punkte,160);assert.match(a.satz,/14 von 14/);assert.equal(a.serie,14);
  assert.equal(r(5,14,60).titel,'Das war schon ein schöner Applaus.');
  const n=r(0,14,0);assert.equal(n.titel,'Noch einmal? Der Saal wartet.');assert.equal(n.punkte,0);
  for(const x of[a,n,r(5,14,60)])assert.doesNotMatch(x.titel+x.satz,/verloren|gescheitert|leider|falsch|durchgefallen/i);
  const k=A.nsErgebnis({art:'kreis',liste:[{wert:80,geschafft:false},{wert:120,geschafft:true}]});
  assert.equal(k.punkte,120);assert.equal(k.titel,'Geschafft! Der Saal klatscht.');assert.match(k.satz,/2 Durchgänge, bester: 120/);
  assert.match(A.nsErgebnis({art:'kreis',liste:[{wert:0,geschafft:false}]}).satz,/1 Durchgang,/);
});

test('der Kern legt auf oberster Ebene nur die Namen Takt und Notenspiel an (keine Kollision mit den Namen des Spiels), und er braucht beim Laden keinen Browser',()=>{
  const vm=require('node:vm'),fs=require('node:fs'),ctx=vm.createContext({}),vorher=new Set(Object.getOwnPropertyNames(ctx));
  for(const f of['ansicht/notenspiel/rein.js','ansicht/notenspiel/kern.js'])new vm.Script(fs.readFileSync(__dirname+'/../'+f,'utf8'),{filename:f}).runInContext(ctx);
  assert.deepEqual(Object.getOwnPropertyNames(ctx).filter(n=>!vorher.has(n)).sort(),['Notenspiel','Takt']);
  assert.equal(typeof ctx.Notenspiel.erzeuge,'function');assert.equal(typeof ctx.Takt.rundenNoten,'function');
  // beide Namen kommen sonst in keinem Skript des Spiels vor (Deklaration auf oberster Ebene)
  const liste=JSON.parse(fs.readFileSync(__dirname+'/../skripte.json','utf8'));
  for(const f of liste.filter(x=>!x.startsWith('ansicht/notenspiel/'))){
    const s=fs.readFileSync(__dirname+'/../'+f,'utf8');
    assert.doesNotMatch(s,/^(?:const|let|var|function|class)\s+(?:Takt|Notenspiel)\b/m,f)}
});

test('Ansagen: nacheinander in einer Warteschlange, jede mindestens 1,2 s, nie zwei zugleich',()=>{
  let q=[];
  q=T.ansageEinreihen(q,'Eingemessen: 12 ms',1000);
  q=T.ansageEinreihen(q,'Durchgang 2: 80 Punkte',1100);
  assert.equal(T.ansageJetzt(q,1000).text,'Eingemessen: 12 ms');
  const e1=q[0],e2=q[1];
  assert.ok(e1.ende-e1.start>=1200&&e2.ende-e2.start>=1200);
  assert.equal(e2.start,e1.ende,'die zweite beginnt, wenn die erste endet');
  assert.equal(T.ansageJetzt(q,e1.ende-1).text,'Eingemessen: 12 ms');
  assert.equal(T.ansageJetzt(q,e1.ende).text,'Durchgang 2: 80 Punkte');
  assert.equal(T.ansageJetzt(q,e2.ende),null);
  for(let t=900;t<e2.ende+50;t+=7)assert.ok(q.filter(k=>k.start<=t&&t<k.ende).length<=1,'zugleich bei '+t)});
test('Ansagen: ein langer Text bleibt länger stehen als ein kurzer',()=>{
  const k=T.ansageEinreihen([],'Ja',0)[0],l=T.ansageEinreihen([],'Durchgang 3: 196 Punkte. Neuer Bestwert!',0)[0];
  assert.equal(k.ende-k.start,1200);assert.ok(l.ende-l.start>k.ende-k.start)});
test('Ansagen: „schneller!“ verschmilzt mit der Durchgangs-Ansage zu einer Zeile, in jeder Reihenfolge',()=>{
  let q=T.ansageEinreihen([],'schneller!',1000,{schneller:true});
  q=T.ansageEinreihen(q,'Durchgang 3: 196 Punkte',1200);
  assert.equal(q.length,1);assert.equal(q[0].text,'Durchgang 3: 196 Punkte · jetzt schneller!');
  q=T.ansageEinreihen([],'Durchgang 3: 196 Punkte',1000);
  q=T.ansageEinreihen(q,'schneller!',1200,{schneller:true});
  assert.equal(q.length,1);assert.equal(q[0].text,'Durchgang 3: 196 Punkte · jetzt schneller!');
  assert.ok(q[0].ende-q[0].start>=1200);
  q=T.ansageEinreihen(q,'schneller!',q[0].ende+10,{schneller:true}); // die erste ist vorbei: eigene Zeile
  assert.equal(q.length,1);assert.equal(q[0].text,'schneller!')});
test('Ansagen: abgelaufene fallen heraus, die Reihe wächst nicht',()=>{
  let q=[];for(let i=0;i<50;i++)q=T.ansageEinreihen(q,'Eingemessen: '+i,i*5000);
  assert.ok(q.length<=2)});

test('nsEinstellung: die Stufe von Flöte, Harfe und Klavier aus dem Gemerkten (je Instrument), bei anderen Instrumenten immer 1',()=>{
  const m=KATALOG.melodien.marsch,d='marsch/marsch-klavier-1-16.mp3',e=Z[d],g=ins=>A.nsEinstellung({mel:'marsch',m,ins,datei:d,e,gemerkt:{schwerWahl:{floete:3,harfe:2,glockenspiel:3}}});
  assert.equal(g('floete').schwer,3);assert.equal(g('harfe').schwer,2);assert.equal(g('klavier').schwer,1);assert.equal(g('glockenspiel').schwer,1);assert.equal(g('triangel').schwer,1);
  assert.equal(A.nsEinstellung({mel:'marsch',m,ins:'floete',datei:d,e}).schwer,1);
  assert.equal(A.nsEinstellung({mel:'marsch',m,ins:'floete',datei:d,e,gemerkt:{schwerWahl:{floete:9}}}).schwer,1);
});
test('nsStufeAngebot: Flöte, Harfe und Klavier, nur nach einer guten Runde, nicht in der Probe, nicht über Stufe 4; jede Frage nennt, was neu ist',()=>{
  assert.deepEqual(A.nsStufeAngebot('floete',1,true,false),{nr:2,frage:'Schaffst du es auch mit Tönen?'});
  assert.equal(A.nsStufeAngebot('floete',2,true,false).nr,3);assert.match(A.nsStufeAngebot('floete',2,true,false).frage,/Namen/);
  assert.equal(A.nsStufeAngebot('floete',3,true,false).nr,4);assert.match(A.nsStufeAngebot('floete',3,true,false).frage,/Farben/);
  assert.equal(A.nsStufeAngebot('floete',4,true,false),null);assert.equal(A.nsStufeAngebot('floete',1,false,false),null);assert.equal(A.nsStufeAngebot('floete',1,true,true),null);
  assert.equal(A.nsStufeAngebot('harfe',1,true,false).nr,2);assert.equal(A.nsStufeAngebot('klavier',3,true,false).nr,4);assert.equal(A.nsStufeAngebot('glockenspiel',1,true,false),null);assert.equal(A.nsStufeAngebot('tamburin',1,true,false),null);
});
test('nsErklaerungToene: kurz, nennt Knopf je Tonhöhe, Namen und Balken',()=>{const t=A.nsErklaerungToene();assert.ok(t.length<260);assert.match(t,/Knopf/);assert.match(t,/Name/);assert.match(t,/Balken/)});

test('Einstimmen und Kennenlernen sind im Spiel aus: das Fenster im Spiel schaltet den Schalter des Kerns nicht ein, nur die Werkstatt tut es',()=>{
  const fs=require('node:fs'),m=fs.readFileSync(__dirname+'/../ansicht/raetsel/mittippen.js','utf8'),w=fs.readFileSync(__dirname+'/../werkstatt/takt/takt.js','utf8');
  assert.doesNotMatch(m,/einstimmen|verzoegerung|frageSekunden|drueckeMin/);
  assert.match(w,/einstimmen:\(\)=>einst\.uebung/);
  const k=fs.readFileSync(__dirname+'/../ansicht/notenspiel/kern.js','utf8');
  assert.match(k,/function einstimmenAn\(\)\{return typeof opt\.einstimmen==='function'\?!!opt\.einstimmen\(\):!!opt\.einstimmen\}/,'ohne die Option bleibt der Schalter aus')});

test('Kurbeln im Takt ist im Spiel aus: das Fenster im Spiel schaltet den Schalter kurbel nicht ein, nur die Werkstatt; die Drehorgel bleibt ein Instrument mit einem Knopf',()=>{
  const fs=require('node:fs'),m=fs.readFileSync(__dirname+'/../ansicht/raetsel/mittippen.js','utf8'),w=fs.readFileSync(__dirname+'/../werkstatt/takt/takt.js','utf8'),k=fs.readFileSync(__dirname+'/../ansicht/notenspiel/kern.js','utf8');
  assert.doesNotMatch(m,/\bkurbel\s*:/,'mittippen.js übergibt die Option kurbel nicht');
  assert.match(w,/kurbel:\(\)=>einst\.kurbelAn/);
  assert.match(k,/const kurbelAn=\(\)=>typeof opt\.kurbel==='function'\?!!opt\.kurbel\(\):!!opt\.kurbel;/,'ohne die Option bleibt der Schalter aus');
  assert.match(k,/starten:\(e0,probe\)=>kurbelAn\(\)&&e0\.instrument==='drehorgel'&&e0\.kurbel\?/,'nur mit Schalter, Drehorgel und Einstellungen');
  assert.equal(T.INSTRUMENTE.drehorgel.knoepfe.length,1);assert.equal(A.nsInstrument('drehorgel'),'drehorgel');
  /* die Stücke der Drehorgel stehen nicht in der Auswahl des Spiels (nur die Werkstatt hat sie) */
  assert.ok(T.STUECKE['marsch-drehorgel'].kurbel&&T.STUECKE['trepak-drehorgel'].kurbel);
  assert.ok(Object.entries(T.STUECKE).filter(([,v])=>!v.kurbel).every(([k2])=>!/drehorgel/.test(k2)))});

/* ---------- Notenschrift im Notenspiel (Zeichnen: ansicht/notenspiel/kern.js) ---------- */
test('Notenspiel: die Zeichen kommen aus der Notenschrift des Notenbilds (eine Quelle), alle genannten Umrisse und Ziffern sind vorhanden, die alten eigenen Pfade sind weg',()=>{
  const fs=require('node:fs'),k=fs.readFileSync(__dirname+'/../ansicht/notenspiel/kern.js','utf8');
  const NB=require('../tools/lade.js').lade(['NOTENSCHRIFT'],{root:require('node:path').join(__dirname,'..'),nur:['ansicht/notenbild.js']}).NOTENSCHRIFT;
  for(const alt of['SCHLUESSEL_PFAD','KREUZ_PFAD','BE_PFAD','AUF_PFAD'])assert.ok(!k.includes(alt),alt+' ist ersetzt');
  assert.ok(!/fillText\(tk\[|\.ellipse\(0,0,form\.kopf/.test(k),'weder Zahlen noch Ellipsen für die Noten');
  const namen=new Set([...k.matchAll(/'((?:gClef|accidental\w+|flag\w+|note\w+|rest\w+|augmentationDot))'/g)].map(m=>m[1]));
  assert.ok(namen.size>=10,[...namen].join());
  for(const n of namen)assert.ok(NB.glyphen[n]||NB.glyphen[n+'Up']&&NB.glyphen[n+'Down'],'Umriss '+n+' fehlt in NOTENSCHRIFT');   // flag8th, flag16th, flag32nd: je mit Up und Down
  for(const n of['flag16thUp','flag16thDown','flag32ndUp','flag32ndDown','rest16th','rest32nd','tuplet3','augmentationDot'])assert.ok(NB.glyphen[n]&&(n.startsWith('flag')?NB.glyphen[n].a:true),n+' für Sechzehntel, Zweiunddreißigstel, Triolen, Pausen und Punkte');
  for(const n of['noteheadBlack','noteheadHalf','noteheadWhole','flag8th','flag16th','flag32nd','tuplet3','restWhole','rest16th','rest32nd','restHalf','restQuarter','rest8th','accidentalSharp','accidentalFlat','accidentalNatural'])assert.ok(namen.has(n)||k.includes(n),n+' wird gezeichnet');
  /* Taktangaben der Stücke: alle Ziffern sind als Umriss da */
  for(const m of Object.values(KNEU.melodien))for(const c of String(m.takt).replace('/',''))assert.ok(NB.glyphen['timeSig'+c],'Ziffer '+c);
  /* Maße: Hälse an den Ankerpunkten der Schrift */
  assert.ok(NB.glyphen.noteheadBlack.a.stemUpSE&&NB.glyphen.noteheadHalf.a.stemDownNW&&NB.glyphen.flag8thUp.a.stemUpNW&&NB.glyphen.flag8thDown.a.stemDownSW);
});
test('balkenGruppen: aufeinanderfolgende Achtel innerhalb einer Zählzeit, Pausen und längere Noten trennen',()=>{
  const n=(pos,achtel,stufe=6)=>({pos,achtel,stufe}),G=(takt,...noten)=>T.balkenGruppen({takt,noten});
  assert.deepEqual(G('4/4',n(0,1),n(1,1),n(2,1),n(3,1),n(4,1),n(5,1)).liste,[[0,1],[2,3],[4,5]]);       // je Viertel
  assert.deepEqual(G('2/2',n(0,1),n(1,1),n(2,1),n(3,1)).liste,[[0,1,2,3]]);                                // 2/2: je Halbe
  assert.deepEqual(G('6/8',n(0,1),n(1,1),n(2,1),n(3,1),n(4,1),n(5,1)).liste,[[0,1,2],[3,4,5]]);         // 6/8: je punktierte Viertel
  assert.deepEqual(G('4/4',n(0,1),n(2,1),n(3,1)).liste,[[1,2]]);                                           // eine Pause dazwischen: die erste Achtel bleibt einzeln
  assert.deepEqual(G('4/4',n(0,1),n(1,2),n(3,1),n(4,1)).liste,[]);                                         // die Viertel trennt, die Achteln stehen in verschiedenen Zählzeiten
  assert.deepEqual(G('4/4',n(0,2),n(2,1),n(3,1)).von,{1:0,2:0});
  assert.deepEqual(G('4/4',{pos:0,achtel:1},{pos:1,achtel:1}).liste,[]);                                  // Schlagzeug: keine Tonhöhe, keine Balken
});

/* ---------- Fassungen (einfach, Profi) und was man hört (Entscheidung vom 18.12.2026) ---------- */
const FAS=(()=>{   // eine Melodie in der neuen Form des Katalogs: einfache Fassung, Profi-Fassung, Takte der Partitur (bis der Katalog sie hat)
  const m=KATALOG.melodien.marsch;
  return Object.assign({},m,{takt:'4/4',noten:[['d5',1],['r',1],['d5',2],['e5',4]],profi:{noten:[['d5',1],['r',1],['d5',2/3],['d5',2/3],['d5',2/3],['e5',4]]},takte:[1,1],tonart:1})})();
const MARSCH_E=Z['marsch/marsch-orchester-1-16.mp3'];
test('fassungWahl: im Spiel gilt zuerst immer „einfach“; „profi“ nur, wenn die Melodie es hat; die Wahl wird je Stück gemerkt',()=>{
  const T=require('../ansicht/notenspiel/rein.js');
  assert.equal(T.hatProfi(FAS),true);assert.equal(T.hatProfi(KATALOG.melodien.marsch),false);assert.equal(T.hatProfi(null),false);assert.equal(T.hatProfi({profi:{noten:[]}}),false);
  assert.equal(T.fassungWahl({},'marsch',FAS),'einfach');assert.equal(T.fassungWahl(undefined,'marsch',FAS),'einfach');
  const sp=T.fassungMerken({},'marsch','profi');assert.equal(T.fassungWahl(sp,'marsch',FAS),'profi');assert.equal(T.fassungWahl(sp,'walzer',FAS),'einfach','je Stück');
  assert.equal(T.fassungWahl(sp,'marsch',KATALOG.melodien.marsch),'einfach','ohne Profi-Fassung bleibt es einfach, auch bei gemerktem Profi');
  assert.equal(T.fassungMerken({},'marsch','quatsch').fassungWahl.marsch,'einfach');
  assert.equal(T.katalogFassung(FAS,'einfach'),FAS);assert.equal(T.katalogFassung(FAS,'profi').noten,FAS.profi.noten);assert.equal(T.katalogFassung(FAS,'profi').takte,FAS.takte);assert.equal(T.katalogFassung(KATALOG.melodien.marsch,'profi'),KATALOG.melodien.marsch);
  for(const f of T.FASSUNG_FOLGE)assert.doesNotMatch(T.FASSUNGEN[f].name+' '+T.FASSUNGEN[f].hilfe,/leicht|schwer|Anfänger|einfacher|besser/i,'Regel 15: keine Fassung heißt leichter oder schwerer');
  assert.deepEqual(T.FASSUNG_FOLGE,['einfach','profi']);assert.match(T.FASSUNGEN.profi.hilfe,/wie in der Partitur, mit schnellen Noten/i)});
test('nsEinstellung: Voreinstellung einfach und Selbst spielen (keine Aufnahme); mit Orchester ist eine eigene Wahl; das Schlagwerk spielt wie bisher zur Aufnahme mit; am Klavier nie ohne ausdrückliche Wahl',()=>{
  const d='marsch/marsch-orchester-1-16.mp3',e=MARSCH_E,T2=require('../ansicht/notenspiel/rein.js');
  const ein=(ins,x)=>A.nsEinstellung(Object.assign({mel:'marsch',m:FAS,ins,datei:d,e},x));
  for(const ins of['floete','klavier','celesta','kontrabass','harfe','glockenspiel']){
    const a=ein(ins);assert.equal(a.stufe,'selbst',ins+': keine Aufnahme ohne Wahl');assert.equal(a.mitspielenMoeglich,true,ins+': mit Orchester ist möglich');assert.equal(a.fassung,'einfach');assert.equal(a.profiMoeglich,true);
    assert.equal(a.stueck.katalog,FAS,'einfach: die Melodie selbst');assert.equal(a.begleitung,'aus',ins+': ohne Begleitung')}
  for(const ins of['triangel','tamburin','kleinetrommel','becken','drehorgel']){const a=ein(ins);assert.equal(a.stufe,'mitspielen',ins+': das Schlagwerk zeigt nur den Takt');assert.equal(a.begleitung,'leise',ins+': die Begleitung ist leise')}
  assert.equal(ein('floete',{ohneAufnahme:true}).stufe,'selbst');assert.equal(ein('triangel',{ohneAufnahme:true}).stufe,'selbst','am Klavier und bei den Schlaginstrumenten, wenn gefordert: ohne Aufnahme');
  /* Profi: gemerkt oder verlangt, nur mit Profi-Fassung; das Orchester spielt dort das, was man sieht: volle Lautstärke */
  const p=ein('floete',{gemerkt:{fassungWahl:{marsch:'profi'}}});assert.equal(p.fassung,'profi');assert.equal(p.stueck.katalog.noten,FAS.profi.noten);assert.equal(p.stufe,'selbst');assert.equal(p.begleitung,'aus');
  assert.equal(ein('floete',{fassung:'profi'}).fassung,'profi');assert.equal(ein('floete',{fassung:'einfach',gemerkt:{fassungWahl:{marsch:'profi'}}}).fassung,'einfach');
  const alt=A.nsEinstellung({mel:'marsch',m:KATALOG.melodien.marsch,ins:'floete',datei:d,e,fassung:'profi'});assert.equal(alt.fassung,'einfach');assert.equal(alt.profiMoeglich,false,'alter Katalog: keine Wahl, alles läuft wie bisher');assert.equal(alt.stufe,'selbst');assert.equal(alt.mitspielenMoeglich,true)});
test('nsMitspielen und nsDatei: neue Form des Katalogs: jede Aufnahme, die die Takte der Fassung deckt, nicht nur Marsch und Walzer',()=>{
  const T2=require('../ansicht/notenspiel/rein.js'),zuck=Z['zuckerfee/zuckerfee-spieluhr-5-16.mp3'];
  assert.equal(A.nsMitspielen('zuckerfee',zuck,{takt:'2/4',noten:[['d5',8]],takte:[5,12]}),true);assert.equal(A.nsMitspielen('zuckerfee',zuck,{takt:'2/4',noten:[['d5',8]],takte:[3,12]}),false,'Takt 3 liegt vor der Aufnahme');
  assert.equal(A.nsMitspielen('zuckerfee',zuck,KATALOG.melodien.zuckerfee),false,'alte Form: nur Marsch und Walzer');assert.equal(A.nsMitspielen('marsch',MARSCH_E,KATALOG.melodien.marsch),true);
  assert.equal(T2.deckt(zuck,5,16),true);assert.equal(T2.deckt(zuck,4,16),false);assert.equal(T2.deckt(zuck,5,17),false);assert.equal(T2.deckt(null,1,2),false);
  const zk=KATALOG.melodien.zuckerfee;
  assert.equal(A.nsDatei(zk,Z,'zuckerfee/zuckerfee-spieluhr-5-16.mp3',[5,12]),'zuckerfee/zuckerfee-spieluhr-5-16.mp3');
  assert.equal(A.nsDatei(zk,Z,'zuckerfee/zuckerfee-spieluhr-5-16.mp3',[1,12]),'zuckerfee/zuckerfee-klavier-1-16.mp3','die gewünschte deckt die Takte nicht: Klavier');
  assert.equal(A.nsDatei(zk,Z,undefined,[1,12]),'zuckerfee/zuckerfee-klavier-1-16.mp3');assert.equal(A.nsDatei(zk,Z,undefined,[1,40]),null,'keine Aufnahme deckt es');
  const{nsKreuze}=require('../tools/lade.js').lade(['nsKreuze'],{root:require('node:path').join(__dirname,'..'),nur:['ansicht/raetsel/mittippen.js']});
  assert.equal(nsKreuze('marsch',null),2);assert.equal(nsKreuze('marsch',{tonart:1}),1,'die Tonart im Katalog gilt');assert.equal(nsKreuze('zuckerfee',{tonart:-2}),0,'Be-Tonarten: Vorzeichen an den Noten');assert.equal(nsKreuze('trepak',KATALOG.melodien.trepak),0)});
test('Das Fenster im Spiel: Wahl der Fassung in Einstellungen und Startblatt, „Selbst spielen“ vor „Mit Orchester“ benannt, am Klavier ohne Aufnahme; kein innerHTML',()=>{
  const fs=require('node:fs'),m=fs.readFileSync(__dirname+'/../ansicht/raetsel/mittippen.js','utf8');
  assert.doesNotMatch(m,/\.innerHTML\s*=|insertAdjacentHTML|document\.write/);
  assert.match(m,/notenspielFenster\(\{mel:m\.id,ins:r\.instrument,selbst:true,/,'Klavier, Celesta und Kontrabass: ohne ausdrückliche Wahl keine Aufnahme');
  assert.match(m,/ohneAufnahme:!!o\.selbst/);assert.match(m,/Das Orchester spielt das Original leise im Hintergrund dazu/);assert.match(m,/BEGLEIT_FOLGE/);assert.match(m,/Begleitung/);assert.doesNotMatch(m,/laut'|'laut/);
  assert.equal((m.match(/fassungsZeile\(\)/g)||[]).length>=2,true,'Einstellungen und Startblatt zeigen die Wahl');
  assert.doesNotMatch(m,/leicht/i)});
test('Pip erklärt die Bögen in einem Satz, ohne Wertung und ohne Fehlerwort',()=>{
  const T2=require('../ansicht/notenspiel/rein.js');
  assert.ok(T2.PIP_LAUF.length<110);assert.match(T2.PIP_LAUF,/Bogen/);assert.match(T2.PIP_LAUF,/erste Note/);assert.match(T2.PIP_LAUF,/von selbst/);assert.doesNotMatch(T2.PIP_LAUF,/falsch|Fehler|leider|leicht|schwer|helfe/i)});

test('notenAnfang: kleine Ansichten zeigen nur die ersten Takte (Feld anfang im Katalog); ohne anfang oder bei kurzen Melodien unverändert; ein Haltebogen am Schnitt fällt weg',()=>{
  const{notenAnfang,melodieAnfang}=require('../tools/lade.js').lade(['notenAnfang','melodieAnfang'],{root:require('node:path').join(__dirname,'..'),nur:['ansicht/notenspiel/rein.js','ansicht/noten.js']});
  const n=[['d5',2],['e5',2],['f#5',2],['g5',2],['a5',2,'b'],['a5',2],['b5',4]];                       // 2/4: vier Achtel je Takt
  assert.deepEqual(notenAnfang(n,'2/4',2),n.slice(0,4));assert.equal(notenAnfang(n,'2/4',1).length,2);
  assert.equal(notenAnfang(n,'2/4',4),n,'nicht länger als anfang Takte: dieselbe Liste');assert.equal(notenAnfang(n,'2/4',undefined),n);assert.equal(notenAnfang(n,'2/4',0),n);assert.equal(notenAnfang(n,'2/4',1.5),n);
  const t=[['d5',2],['e5',2,'b'],['e5',2],['r',2]];assert.deepEqual(notenAnfang(t,'2/4',1),[['d5',2],['e5',2]]);
  assert.deepEqual(notenAnfang([['d5',1],['r',1],['e5',3],['e5',.5],['r',.5],['f5',2,'b'],['f5',2],['g5',8]],'4/4',1),[['d5',1],['r',1],['e5',3],['e5',.5],['r',.5],['f5',2]],'4/4: Pausen zählen, der Haltebogen am Schnitt entfällt');
  assert.equal(n[4][2],'b','die Eingabe bleibt unberührt');
  assert.equal(notenAnfang(n,'quatsch',2),n);assert.equal(notenAnfang(null,'2/4',2),null);
  assert.equal(melodieAnfang({anfang:4}),4);assert.equal(melodieAnfang({id:'x'}),undefined);assert.equal(melodieAnfang(null),undefined);
  const fs=require('node:fs');
  for(const[datei,muster]of[['ansicht/notizbuch.js',/notenAnfang\(m\.noten,m\.takt,melodieAnfang\(m\)\)/],['ansicht/noten.js',/notenAnfang\(m\.noten,m\.takt,melodieAnfang\(m\)\)/],['ansicht/notenpult.js',/notenAnfang\(p\.noten\.noten/],['ansicht/raetsel/stueck.js',/notenAnfang\(ziel\.noten/]])
    assert.match(fs.readFileSync(__dirname+'/../'+datei,'utf8'),muster,datei+': zeigt nur den Anfang')});

test('Aufnahme der einfachen Fassung (vom Strang medien, Name mit „einfach“): wenn sie da ist und die Takte deckt, gilt sie: Mit Orchester in voller Lautstärke und als Voreinstellung für das Schlagwerk und die Melodieinstrumente; sonst nicht gelesen',()=>{
  const L=require('../tools/lade.js').lade(['nsEinfachDatei','nsEinstellung'],{root:require('node:path').join(__dirname,'..'),nur:['ansicht/klang.js','ansicht/noten.js','ansicht/raetsel/mittippen.js']});
  const Tk=require('../ansicht/notenspiel/rein.js');
  const m=Object.assign({},FAS,{klang:Object.assign({},FAS.klang,{'einfach':'audio/stuecke/marsch/marsch-einfach-klavier-1-16.mp3'})});
  const zeiten=Object.assign({},Z,{'marsch/marsch-einfach-klavier-1-16.mp3':Z['marsch/marsch-klavier-1-16.mp3']});
  assert.equal(L.nsEinfachDatei(m,zeiten,[1,1]),'marsch/marsch-einfach-klavier-1-16.mp3');
  assert.equal(L.nsEinfachDatei(m,zeiten,[1,40]),null,'deckt die Takte nicht');assert.equal(L.nsEinfachDatei(FAS,zeiten,[1,1]),null,'es gibt keine');assert.equal(L.nsEinfachDatei(m,Z,[1,1]),null,'ohne Taktzeiten nicht lesen');assert.equal(L.nsEinfachDatei(null,zeiten),null);
  const d='marsch/marsch-orchester-1-16.mp3';
  const a=L.nsEinstellung({mel:'marsch',m,ins:'floete',datei:d,e:Z[d],zeiten});
  assert.equal(a.eigeneAufnahme,true);assert.equal(a.stueck.datei,'marsch/marsch-einfach-klavier-1-16.mp3');assert.equal(a.stufe,'mitspielen');assert.equal(a.begleitung,'leise');
  assert.equal(L.nsEinstellung({mel:'marsch',m,ins:'floete',datei:d,e:Z[d],zeiten,ohneAufnahme:true}).stufe,'selbst','am Klavier bleibt es bei der ausdrücklichen Wahl');
  const p=L.nsEinstellung({mel:'marsch',m,ins:'floete',datei:d,e:Z[d],zeiten,fassung:'profi'});assert.equal(p.eigeneAufnahme,false);assert.equal(p.stueck.datei,d);assert.equal(p.stufe,'selbst');
  const o=L.nsEinstellung({mel:'marsch',m:FAS,ins:'floete',datei:d,e:Z[d],zeiten});assert.equal(o.eigeneAufnahme,false);assert.equal(o.stufe,'selbst')});

test('Katalog des Spiels (neue Form): jede Melodie mit Klang hat eine Aufnahme, die ihre Takte deckt; Voreinstellung einfach, Selbst spielen, Profi wählbar; Kreuze nach der Tonart; die Läufe und Pausen brechen nichts',()=>{
  let n=0;
  for(const[id,m]of Object.entries(KNEU.melodien)){
    if(!m.takte||!m.klang)continue;
    assert.ok(Array.isArray(m.takte)&&m.takte[1]>m.takte[0],id);assert.ok(Z&&A.nsDatei(m,Z,undefined,m.takte),id+': Aufnahme deckt die Takte');
    const d=A.nsDatei(m,Z,undefined,m.takte),e=Z[d];
    const fl=A.nsEinstellung({mel:id,m,ins:'floete',datei:d,e,zeiten:Z}),tr=A.nsEinstellung({mel:id,m,ins:'triangel',datei:d,e,zeiten:Z});
    assert.equal(fl.fassung,'einfach');assert.equal(fl.stufe,'selbst');assert.equal(fl.profiMoeglich,!!m.profi);assert.equal(fl.mitspielenMoeglich,true);assert.equal(tr.stufe,'mitspielen');
    assert.equal(fl.stueck.kreuze,m.tonart>=0?m.tonart:0,id);
    assert.equal(A.nsEinstellung({mel:id,m,ins:'floete',datei:d,e,zeiten:Z,fassung:'profi'}).fassung,m.profi?'profi':'einfach');
    if(m.anfang)assert.ok(m.anfang<=m.takte[1]-m.takte[0]+1,id+': anfang');
    n++}
  assert.ok(n>=8,'geprüft: '+n)});

/* ---------- Begleitung leise im Hintergrund, die eigenen Töne vorn (Vorgabe des Auftraggebers) ---------- */
test('Begleitung: jede Aufnahme bekommt aus ihrem gemessenen Pegel einen eigenen Faktor, sodass sie im Mittel 14 dB (leise) oder 10 dB (mittel) unter den eigenen Tönen liegt; „aus“ ist stumm; nie lauter als die eigenen Töne',()=>{
  const T2=require('../ansicht/notenspiel/rein.js'),P=T2.PEGEL;
  assert.deepEqual(T2.BEGLEIT_FOLGE,['aus','leise','mittel']);assert.equal(T2.BEGLEITUNG.laut,undefined,'es gibt kein „laut“');assert.equal(T2.BEGLEITUNG.aus,null);
  assert.ok(T2.BEGLEITUNG.leise<=-12&&T2.BEGLEITUNG.leise>=-15,'leise: 12 bis 15 dB unter den eigenen Tönen');assert.ok(T2.BEGLEITUNG.mittel>T2.BEGLEITUNG.leise&&T2.BEGLEITUNG.mittel<=-8,'mittel: lauter als leise, aber deutlich unter den eigenen Tönen');
  const db=g=>20*Math.log10(g);
  for(const ins of['floete','klavier','harfe','glockenspiel','celesta','kontrabass','triangel','tamburin','kleinetrommel','becken','drehorgel']){
    const eigen=T2.eigenPegel(ins)+db(T2.EIGEN_GAIN);assert.ok(Number.isFinite(eigen),ins+': Pegel der eigenen Töne aus der Tabelle');
    for(const wahl of['leise','mittel']){
      const abstaende=[];
      for(const[datei,[rms]]of Object.entries(P.aufnahmen)){
        const g=T2.begleitGain(datei,ins,wahl);assert.ok(g>0&&g<=1,`${datei} ${ins} ${wahl}: ${g}`);
        const abstand=eigen-(db(g)+rms);                          // so viele dB liegt die Aufnahme unter den eigenen Tönen
        assert.ok(abstand>=-T2.BEGLEITUNG[wahl]-1e-6&&abstand<=-T2.BEGLEITUNG[wahl]+1e-6||g===1,`${datei} ${ins} ${wahl}: Abstand ${abstand.toFixed(2)} dB`);
        abstaende.push(abstand)}
      const mittel=abstaende.reduce((a,x)=>a+x,0)/abstaende.length;
      assert.ok(Math.abs(mittel+T2.BEGLEITUNG[wahl])<.3,`${ins} ${wahl}: im Mittel ${mittel.toFixed(1)} dB unter den eigenen Tönen`)}
    assert.equal(T2.begleitGain('marsch/marsch-orchester-1-16.mp3',ins,'aus'),0);
    /* der Klick liegt zwischen beiden: lauter als die Begleitung, leiser als die eigenen Töne (Pegel nach Verstärkung) */
    const kl=P.instrumente['tamburin/schuettler'][0]+db(T2.klickGain(false,ins)),be=P.aufnahmen['marsch/marsch-orchester-1-16.mp3'][0]+db(T2.begleitGain('marsch/marsch-orchester-1-16.mp3',ins,'leise'));
    assert.ok(kl>be+3&&kl<eigen+.01,`${ins}: Klick ${kl.toFixed(1)} zwischen Begleitung ${be.toFixed(1)} und eigenen Tönen ${eigen.toFixed(1)}`);
    assert.ok(T2.klickGain(false,ins)<=1&&T2.klickGain(true,ins)<=1&&T2.begleitTonGain(ins)<T2.begleitGain('marsch/marsch-orchester-1-16.mp3',ins,'mittel')*3)}
  assert.equal(T2.begleitungsStufe({}),'leise');assert.equal(T2.begleitungsStufe({begleitungsstufe:'mittel'}),'mittel');assert.equal(T2.begleitungsStufe({begleitungsstufe:'laut'}),'leise');
  assert.ok(T2.EIGEN_GAIN>=.8&&T2.EIGEN_GAIN<=1)});
test('Pegel-Tabelle: jede Aufnahme in audio/stuecke und jedes Instrument in audio/spiel steht darin, die Werte sind plausibel; drei Stichproben stimmen mit einer neuen Messung überein (ffmpeg und python3 mit numpy nötig, sonst übersprungen)',()=>{
  const fs=require('node:fs'),path=require('node:path'),T2=require('../ansicht/notenspiel/rein.js'),wurzel=path.join(__dirname,'..');
  const lies=o=>fs.readdirSync(o,{withFileTypes:true}).flatMap(d=>d.isDirectory()?lies(path.join(o,d.name)):d.name.endsWith('.mp3')?[path.join(o,d.name)]:[]);
  const dateien=lies(path.join(wurzel,'audio/stuecke')).map(f=>path.relative(path.join(wurzel,'audio/stuecke'),f));
  assert.deepEqual(Object.keys(T2.PEGEL.aufnahmen).sort(),dateien.sort(),'die Tabelle kennt genau die Aufnahmen (node werkstatt/takt/pegel.js)');
  const ins=fs.readdirSync(path.join(wurzel,'audio/spiel'),{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>d.name);
  for(const i of ins)assert.ok(T2.PEGEL.instrumente[i],i);
  for(const[k,[rms,spitze]]of[...Object.entries(T2.PEGEL.aufnahmen),...Object.entries(T2.PEGEL.instrumente)]){assert.ok(rms>-40&&rms<-10,k+' RMS '+rms);assert.ok(spitze<=0&&spitze>-20,k+' Spitze '+spitze);assert.ok(spitze>rms,k)}
  let messe;try{messe=require('../werkstatt/takt/pegel.js').messe;require('node:child_process').execFileSync('ffmpeg',['-version'],{stdio:'ignore'});require('node:child_process').execFileSync('python3',['-I','-c','import numpy'],{stdio:'ignore'})}catch(e){return}
  for(const d of['marsch/marsch-orchester-1-16.mp3','walzer/walzer-spieluhr-38-60.mp3','trepak/trepak-klavier-1-48.mp3']){const m=messe(path.join(wurzel,'audio/stuecke',d)),t=T2.PEGEL.aufnahmen[d];assert.ok(Math.abs(m.rms-t[0])<.06&&Math.abs(m.spitze-t[1])<.06,`${d}: ${m.rms} ${m.spitze} gegen ${t}`)}});
