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
  assert.equal(a.stufe,'mitspielen');assert.equal(a.mitspielenMoeglich,true);assert.equal(a.balken,true);assert.equal(a.mitzaehlen,true);assert.equal(a.metronom,false,'das Metronom ist aus, solange das Kind es nicht einschaltet');assert.equal(a.halten,false);
  assert.equal(a.o.takte,99);assert.equal(a.stueck.kreuze,2);assert.equal(a.stueck.katalog,KATALOG.melodien.marsch);assert.equal(a.stueck.id,'marsch');assert.equal(a.instrument,'triangel');
  assert.ok(a.o.fenster>0&&a.o.schwelle>0);
  const b=e('zuckerfee');assert.equal(b.stufe,'selbst');assert.equal(b.mitspielenMoeglich,false);assert.equal(b.stueck.kreuze,0);
  assert.equal(e('walzer').stufe,'mitspielen');
  const g=A.nsEinstellung({mel:'marsch',m:KATALOG.melodien.marsch,ins:'becken',datei:'marsch/marsch-klavier-1-16.mp3',e:Z['marsch/marsch-klavier-1-16.mp3'],gemerkt:{balken:false,mitzaehlen:false,metronom:true},tempo:'marsch'});
  assert.equal(g.balken,false);assert.equal(g.mitzaehlen,false);assert.equal(g.metronom,true);assert.equal(g.tempo,'marsch');assert.equal(g.instrument,'becken');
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

test('Einstimmen und Kennenlernen: der Schalter des Kerns ist ohne Option aus; das Fenster im Spiel schaltet ihn ein (mindestens sechs Drücke, bis eine Runde gespielt wurde), die Werkstatt nach ihrem Chip',()=>{
  const fs=require('node:fs'),m=fs.readFileSync(__dirname+'/../ansicht/raetsel/mittippen.js','utf8'),w=fs.readFileSync(__dirname+'/../werkstatt/takt/takt.js','utf8');
  assert.match(m,/einstimmen:\(\)=>kurbelOk\|\|!ueberspringen/,'im Spiel läuft das Einstimmen, bis eine Runde gespielt wurde');
  assert.match(m,/drueckeMin:\(\)=>6/,'Entscheidung 21.12.2026: mindestens sechs Drücke beim Einstimmen');
  assert.doesNotMatch(m,/verzoegerung|frageSekunden/,'künstliche Verzögerung und Dauer der Frage sind nur Sache der Werkstatt');
  assert.match(m,/mitzaehlen:false/,'das Einstimmen misst die Verzögerung ein, das Mitzählen im zweiten Takt entfällt');
  assert.match(w,/einstimmen:\(\)=>einst\.uebung/);
  const k=fs.readFileSync(__dirname+'/../ansicht/notenspiel/kern.js','utf8');
  assert.match(k,/function einstimmenAn\(\)\{return typeof opt\.einstimmen==='function'\?!!opt\.einstimmen\(\):!!opt\.einstimmen\}/,'ohne die Option bleibt der Schalter aus')});

test('Kurbeln im Takt im Spiel: das Fenster schaltet den Schalter kurbel nur für die Drehorgel ein, deren Aufnahme Zählzeiten und Takt hat (o.kurbel:false: der eine Knopf); der Kern bleibt ohne Option aus',()=>{
  const fs=require('node:fs'),m=fs.readFileSync(__dirname+'/../ansicht/raetsel/mittippen.js','utf8'),w=fs.readFileSync(__dirname+'/../werkstatt/takt/takt.js','utf8'),k=fs.readFileSync(__dirname+'/../ansicht/notenspiel/kern.js','utf8');
  assert.match(m,/kurbel:\(\)=>kurbelOk/,'mittippen.js schaltet die Option kurbel ein');
  assert.match(m,/kurbelOk=ins==='drehorgel'&&o\.kurbel!==false&&!!\(e&&e\.zaehlzeiten&&e\.takt\)/,'nur die Drehorgel, nur mit Zählzeiten und Takt der Aufnahme');
  assert.match(w,/kurbel:\(\)=>einst\.kurbelAn/);
  assert.match(k,/const kurbelAn=\(\)=>typeof opt\.kurbel==='function'\?!!opt\.kurbel\(\):!!opt\.kurbel;/,'ohne die Option bleibt der Schalter aus');
  assert.match(k,/starten:\(e0,probe\)=>kurbelAn\(\)&&e0\.instrument==='drehorgel'&&e0\.kurbel\?/,'nur mit Schalter, Drehorgel und Einstellungen');
  assert.equal(T.INSTRUMENTE.drehorgel.knoepfe.length,1);assert.equal(A.nsInstrument('drehorgel'),'drehorgel');
  /* die Stücke der Drehorgel stehen nicht in der Auswahl der anderen Instrumente */
  assert.ok(T.STUECKE['marsch-drehorgel'].kurbel&&T.STUECKE['trepak-drehorgel'].kurbel);
  assert.ok(Object.entries(T.STUECKE).filter(([,v])=>!v.kurbel).every(([k2])=>!/drehorgel/.test(k2)));
  /* die Aufnahmen der Drehorgel haben Zählzeiten und Takt (sonst bleibt es beim einen Knopf) */
  const Z=JSON.parse(fs.readFileSync(__dirname+'/../audio/stuecke/zeiten.json','utf8')).dateien;
  for(const d of['marsch/marsch-drehorgel-1-16.mp3','trepak/trepak-drehorgel-1-48.mp3'])assert.ok(Z[d]&&Z[d].zaehlzeiten&&Z[d].takt,d)});

/* ---------- Notenschrift im Notenspiel (Zeichnen: ansicht/notenspiel/kern.js) ---------- */
test('Notenspiel: die Zeichen kommen aus der Notenschrift des Notenbilds (eine Quelle), alle genannten Umrisse und Ziffern sind vorhanden, die alten eigenen Pfade sind weg',()=>{
  const fs=require('node:fs'),k=fs.readFileSync(__dirname+'/../ansicht/notenspiel/kern.js','utf8')+fs.readFileSync(__dirname+'/../ansicht/notenspiel/rein.js','utf8');   // Zeichnen (kern.js) und Maße der Bahn (rein.js: Pausen, Köpfe, Vorzeichen)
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
test('Begleitung: jede Aufnahme bekommt aus ihrem gemessenen Pegel einen eigenen Faktor, sodass sie im Mittel 9 dB (leise) oder 5 dB (mittel) unter den eigenen Tönen liegt; „aus“ ist stumm; nie lauter als die eigenen Töne',()=>{
  const T2=require('../ansicht/notenspiel/rein.js'),P=T2.PEGEL;
  assert.deepEqual(T2.BEGLEIT_FOLGE,['aus','leise','mittel']);assert.equal(T2.BEGLEITUNG.laut,undefined,'es gibt kein „laut“');assert.equal(T2.BEGLEITUNG.aus,null);
  assert.equal(T2.BEGLEITUNG.leise,-9,'leise: 9 dB unter den eigenen Tönen (vorher 14: zu leise)');assert.equal(T2.BEGLEITUNG.mittel,-5,'mittel: 5 dB unter den eigenen Tönen (vorher 10)');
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
    /* das Metronom (nur auf Wunsch) liegt deutlich unter den eigenen Tönen und unter der Begleitung „mittel“, das Einzählen davor liegt darüber, aber unter den eigenen Tönen (Pegel nach Verstärkung, je Klangvariante) */
    const mittelBeg=P.aufnahmen['marsch/marsch-orchester-1-16.mp3'][0]+db(T2.begleitGain('marsch/marsch-orchester-1-16.mp3',ins,'mittel'));
    for(const v of T2.KLICK_FOLGE)for(const stark of[false,true]){
      const pegel=T2.klickPegel(T2.klickForm(v,stark)),metro=pegel+db(T2.klickGain(stark,ins,0,v)),vor=pegel+db(T2.klickGain(stark,ins,T2.VORZAEHL_DB-T2.KLICK_DB,v));
      assert.ok(T2.klickGain(stark,ins,0,v)<1,`${ins} ${v}: nicht begrenzt`);
      assert.ok(Math.abs(metro-(eigen+T2.KLICK_DB+(stark?T2.EINS_DB:0)))<.01,`${ins} ${v}: Metronom ${metro.toFixed(1)} dB, ${(eigen-metro).toFixed(1)} unter den eigenen Tönen`);
      assert.ok(eigen-metro>=9.9,`${ins} ${v}: Metronom mindestens 10 dB unter den eigenen Tönen`);assert.ok(mittelBeg-metro>=1.5,`${ins} ${v}: Metronom unter der Begleitung „mittel“ (${mittelBeg.toFixed(1)} gegen ${metro.toFixed(1)})`);
      assert.ok(vor>metro+8&&vor<eigen,`${ins} ${v}: Einzählen ${vor.toFixed(1)} über dem Metronom ${metro.toFixed(1)}, unter den eigenen Tönen ${eigen.toFixed(1)}`)}
    assert.ok(T2.begleitTonGain(ins)<T2.begleitGain('marsch/marsch-orchester-1-16.mp3',ins,'mittel')*3)}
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

test('Begleitung: Summenpegel mit den eigenen Tönen (Flöte, Klavier; Marsch und Trepak; leise und mittel): die Begleitung liegt mindestens 5 dB darunter, die Summe steigt höchstens um 1,3 dB, der Begrenzer (Schwelle −3 dB) greift bei der Flöte nie, beim Klavier höchstens an einzelnen Spitzen',()=>{
  const P=T.PEGEL,db=g=>20*Math.log10(g),lin=d=>Math.pow(10,d/10);
  for(const ins of['floete','klavier'])for(const datei of['marsch/marsch-orchester-1-16.mp3','marsch/marsch-klavier-1-16.mp3','trepak/trepak-orchester-1-48.mp3','trepak/trepak-klavier-1-48.mp3'])for(const wahl of['leise','mittel']){
    const eigen=T.eigenPegel(ins)+db(T.EIGEN_GAIN),g=T.begleitGain(datei,ins,wahl),beg=P.aufnahmen[datei][0]+db(g),tag=`${ins} ${datei} ${wahl}`;
    assert.ok(eigen-beg>=5-1e-6,tag+': Begleitung mindestens 5 dB unter den eigenen Tönen');
    assert.ok(10*Math.log10(lin(eigen)+lin(beg))-eigen<=1.3,tag+': Summe höchstens 1,3 dB über den eigenen Tönen');
    const eigenSp=P.instrumente[ins][1]+db(T.EIGEN_GAIN),begSp=P.aufnahmen[datei][1]+db(g),summeSp=20*Math.log10(Math.pow(10,eigenSp/20)+Math.pow(10,begSp/20));
    if(ins==='floete')assert.ok(summeSp<-3,tag+': Spitzen zusammen '+summeSp.toFixed(1)+' dBFS, unter der Schwelle des Begrenzers');
    else assert.ok(summeSp<=.1,tag+': Spitzen zusammen höchstens '+summeSp.toFixed(1)+' dBFS')}});

test('Begleitung mit Abstand (Regler der Takt-Werkstatt): ersetzt die Stufe, 3 bis 15 dB, „aus“ bleibt stumm',()=>{
  const d='marsch/marsch-orchester-1-16.mp3',db=g=>20*Math.log10(g);
  assert.equal(T.begleitGain(d,'floete','leise',null),T.begleitGain(d,'floete','leise'));assert.equal(T.begleitGain(d,'floete','leise','x'),T.begleitGain(d,'floete','leise'));
  const eigen=T.eigenPegel('floete')+db(T.EIGEN_GAIN);
  for(const a of[3,7,12,15]){const g=T.begleitGain(d,'floete','mittel',a);assert.ok(Math.abs(eigen-(T.PEGEL.aufnahmen[d][0]+db(g))-a)<1e-6,'Abstand '+a)}
  assert.equal(T.begleitGain(d,'floete','leise',1),T.begleitGain(d,'floete','leise',3),'nicht lauter als 3 dB unter den eigenen Tönen');assert.equal(T.begleitGain(d,'floete','leise',40),T.begleitGain(d,'floete','leise',15));
  assert.equal(T.begleitGain(d,'floete','aus',9),0);assert.equal(T.begleitAbstand('leise'),-9);assert.equal(T.begleitAbstand('mittel',5),-5);assert.equal(T.abstandWert(''),null);assert.equal(T.abstandWert(null),null);assert.equal(T.abstandWert('7'),7)});

test('Metronom: nur auf Wunsch; gespeichert unter metronom, Voreinstellung aus; ein alter Stand mit klick:true (frühere Voreinstellung „an“) zählt nicht als Wahl',()=>{
  assert.equal(T.metronomAn({}),false);assert.equal(T.metronomAn(null),false);assert.equal(T.metronomAn(undefined),false);
  assert.equal(T.metronomAn({klick:true}),false,'alter Stand: der Schlüssel klick wird nicht gelesen');assert.equal(T.metronomAn({klick:true,mitzaehlen:true,balken:true}),false);
  assert.equal(T.metronomAn({metronom:true}),true);assert.equal(T.metronomAn({metronom:false,klick:true}),false);assert.equal(T.metronomAn({metronom:'ja'}),false,'nur ein Wahrheitswert zählt');
  const m=KNEU.melodien.marsch,d=A.nsDatei(m,Z,undefined,m.takte),e=Z[d];
  for(const[gemerkt,soll]of[[undefined,false],[{},false],[{klick:true},false],[{klick:true,begleitungsstufe:'mittel'},false],[{metronom:true},true],[{metronom:true,klick:false},true]])
    for(const ins of['floete','triangel','tamburin','drehorgel'])assert.equal(A.nsEinstellung({mel:'marsch',m,ins,datei:d,e,zeiten:Z,gemerkt}).metronom,soll,ins+' '+JSON.stringify(gemerkt));
  assert.equal(T.METRONOM_NAME,'Tippen im Takt');assert.ok(T.METRONOM_FRAGE.length<80&&T.METRONOM_FRAGE.endsWith('?'));assert.deepEqual([T.METRONOM_NEIN,T.METRONOM_JA],['Nein, nur einzählen','Ja, mitzählen']);
  for(const t of[T.METRONOM_FRAGE,T.METRONOM_NEIN,T.METRONOM_JA,T.METRONOM_NAME])assert.ok(!/leicht|einfach|schwer|Hilfe/i.test(t),'keine Wahl heißt leichter: '+t)});

test('Einzählen bleibt: zwei Takte nach der Taktart, die Eins betont, in jeder Taktart (unabhängig vom Metronom)',()=>{
  for(const[id,m]of Object.entries(KNEU.melodien)){
    if(!m.takte||!m.klang)continue;const d=A.nsDatei(m,Z,undefined,m.takte),R=T.rundenNoten(Z[d],{instrument:'triangel',takte:99,rate:1,katalog:m,kreuze:0}),n=R.zaehler;
    assert.equal(R.vorTicks.length,2*n,id);assert.deepEqual(R.vorTicks.map(k=>k.stark),[...Array(2*n).keys()].map(k=>k%n===0),id+': die Eins ist betont');assert.ok(R.vorTicks.every(k=>k.t<0))}});

test('Tippen im Takt: drei Klangvarianten, kurz (30 ms), tief genug (höchstens 800 Hz), die Eins höher und kräftiger, weich ein- und ausgeblendet; Voreinstellung weich',()=>{
  assert.deepEqual(T.KLICK_FOLGE,['holz','tippen','weich']);assert.equal(T.KLICK_STANDARD,'weich');assert.equal(T.klickVariante('unsinn'),'weich');assert.equal(T.klickVariante('holz'),'holz');assert.equal(T.klickVariante(undefined),'weich');
  assert.equal(T.KLICK_DB,-12);assert.equal(T.VORZAEHL_DB,-3);assert.equal(T.EINS_DB,2);
  for(const v of T.KLICK_FOLGE){
    const n=T.klickForm(v,false),e=T.klickForm(v,true);
    for(const f of[n,e]){assert.ok(f.dauer>=.015&&f.dauer<=.03+1e-9,v+': Dauer 15 bis 30 ms');assert.ok(f.f0<=800&&f.f1>=100&&f.f1<=f.f0,v+': tief genug, nicht spitz');
      assert.equal(T.klickHuelle(f,0),0,v+': beginnt bei 0');assert.ok(T.klickHuelle(f,f.dauer*.9999)<.02,v+': läuft auf 0 aus');assert.equal(T.klickHuelle(f,f.dauer+.001),0);assert.equal(T.klickHuelle(f,-.001),0);
      let max=0,spruenge=0,alt=0;for(let t=0;t<f.dauer;t+=.0001){const h=T.klickHuelle(f,t);max=Math.max(max,h);spruenge=Math.max(spruenge,Math.abs(h-alt));alt=h}
      assert.ok(max<=1+1e-9&&max>.9,v+': Spitze der Hülle 1');assert.ok(spruenge<.2,v+': kein Sprung in der Hülle (kein Knacken): '+spruenge.toFixed(3));
      const k=T.klickKurve(f,.5);assert.equal(k.length,64);assert.ok(Math.abs(k[0])<.01&&Math.abs(k[63])<.01&&Math.max(...k)<=.5+1e-6,v+': Kurve für den Verstärker')}
    assert.ok(e.f0>n.f0&&e.f1>=n.f1,v+': die Eins ist höher');
    const pegel=T.klickPegel(n);assert.ok(pegel<-8&&pegel>-16,v+': Pegel '+pegel+' dBFS bei Verstärkung 1');
    assert.ok(T.klickGain(true,'floete',0,v)/T.klickGain(false,'floete',0,v)-Math.pow(10,T.EINS_DB/20)<1e-9,v+': die Eins ist 2 dB lauter');
    assert.ok(Math.abs(20*Math.log10(T.klickGain(false,'floete',T.VORZAEHL_DB-T.KLICK_DB,v)/T.klickGain(false,'floete',0,v))-9)<1e-6,v+': das Einzählen 9 dB über dem Metronom (3 gegen 12 dB unter den eigenen Tönen)')}
  assert.equal(T.klickForm('weich',false).form,'hann');assert.equal(T.klickForm('holz',false).f0,620);assert.equal(T.klickForm('holz',true).f0,740);assert.equal(T.klickForm('tippen',false).f1,150)});

test('klickSpielen: eine Sinusschwingung im Takt der Uhr mit der Hüllkurve im Verstärker; „tippen“ mit fallender Tonhöhe; ein Klick in der Vergangenheit beginnt sofort',()=>{
  const log=[];
  const par=(n)=>({value:0,setValueAtTime:(v,t)=>log.push([n,'set',v,t]),exponentialRampToValueAtTime:(v,t)=>log.push([n,'ramp',v,t]),setValueCurveAtTime:(k,t,d)=>log.push([n,'kurve',k.length,t,d])});
  const c={currentTime:10,createOscillator:()=>({type:'',frequency:par('f'),connect:x=>log.push(['o','verbunden']),start:t=>log.push(['o','start',t]),stop:t=>log.push(['o','stop',t])}),createGain:()=>({gain:par('g'),connect:x=>log.push(['g','verbunden',x])})};
  let r=T.klickSpielen(c,'ziel',true,.2,12,'tippen');
  assert.equal(r.wann,12);assert.equal(r.gain,.2);assert.deepEqual(log.find(x=>x[0]==='f'&&x[1]==='set'),['f','set',340,12]);assert.deepEqual(log.find(x=>x[0]==='f'&&x[1]==='ramp'),['f','ramp',170,12+.03]);
  const kv=log.find(x=>x[1]==='kurve');assert.equal(kv[2],64);assert.equal(kv[3],12);assert.equal(kv[4],.03);assert.ok(log.some(x=>x[0]==='o'&&x[1]==='start'&&x[2]===12));assert.ok(log.some(x=>x[0]==='g'&&x[2]==='ziel'));
  log.length=0;r=T.klickSpielen(c,'ziel',false,.1,9,'weich');assert.equal(r.wann,10,'vergangen: jetzt');assert.ok(!log.some(x=>x[1]==='ramp'),'weich: gleichbleibende Tonhöhe');assert.deepEqual(log.find(x=>x[0]==='f'&&x[1]==='set'),['f','set',330,10])});

test('Tippen im Takt (Metronom) zählt nach der Taktart wie das Einzählen: Schläge je Takt = Zähler der Taktart, die Eins betont, gleichmäßig geteilt; alle Stücke, beide Fassungen, Melodie- und Schlaginstrumente',()=>{
  let n=0;
  for(const[id,m]of Object.entries(KNEU.melodien)){
    if(!m.takte||!m.klang)continue;
    for(const fas of['einfach','profi']){
      if(fas==='profi'&&!T.hatProfi(m))continue;
      const kat=T.katalogFassung(m,fas),d=A.nsDatei(m,Z,undefined,kat.takte);if(!d)continue;
      const e=Z[d];
      for(const ins of['floete','triangel','tamburin','kleinetrommel']){
        const R=T.rundenNoten(e,{instrument:ins,takte:99,rate:1,katalog:kat,kreuze:0}),zahl=T.zaehlPlan(e.takt||kat.takt).schlaege,tag=`${id} ${fas} ${ins}`;
        assert.equal(R.zaehler,zahl,tag);assert.ok(R.ticks.length>0&&R.ticks.length%zahl===0,tag+': '+R.ticks.length+' Schläge');
        assert.equal(R.ticks.length,zahl*(R.takt1-R.takt0+1),tag+': Zähler der Taktart je Takt');
        for(let b=0;b<R.ticks.length/zahl;b++){
          const bar=R.ticks.slice(b*zahl,(b+1)*zahl);
          assert.deepEqual(bar.map(k=>k.zahl),[...Array(zahl).keys()].map(k=>k+1),tag);assert.deepEqual(bar.map(k=>k.stark),bar.map((k,i)=>i===0),tag+': die Eins betont');
          const ab=bar.slice(1).map((k,i)=>k.t-bar[i].t);for(const a of ab)assert.ok(Math.abs(a-ab[0])<2e-3,tag+': gleichmäßig geteilt');
          if(b>0)assert.ok(R.ticks[b*zahl].t>R.ticks[b*zahl-1].t,tag)}
        assert.ok(R.ticks.every((k,i,l)=>!i||l[i-1].t<k.t),tag+': aufsteigend');
        /* dieselben Schläge wie beim Einzählen: derselbe Abstand der Schläge im Takt */
        const dv=R.vorTicks[1].t-R.vorTicks[0].t;assert.ok(Math.abs((R.ticks[1].t-R.ticks[0].t)-dv)<.02,tag+': Abstand wie beim Einzählen '+dv)}
      n++}}
  assert.ok(n>=10,'geprüft: '+n+' Fassungen');
  /* Marsch 4/4: vier je Takt; die Aufnahme zählt 1 2 1 2, das Tippen nicht */
  const m=KNEU.melodien.marsch,kat=T.katalogFassung(m,'einfach'),d=A.nsDatei(m,Z,undefined,kat.takte),R=T.rundenNoten(Z[d],{instrument:'floete',takte:99,rate:1,katalog:kat,kreuze:2});
  assert.deepEqual(R.ticks.slice(0,8).map(k=>k.stark),[true,false,false,false,true,false,false,false]);assert.equal(R.zaehler,4)});

/* ---------- Breite der Bahn nach der kürzesten Note, Zeichenkästen, Zählen mit Unterteilung (Entscheidung vom 19.12.2026 „Notenspiel, Platz und Zählen“) ---------- */
const NSG=require('../tools/lade.js').lade(['NOTENSCHRIFT'],{root:require('node:path').join(__dirname,'..'),nur:['ansicht/notenbild.js']}).NOTENSCHRIFT.glyphen;
/* Zeichenfläche des Notenspiels: Tablet quer 1180×820 (Kasten 1164, Fläche 1132×365,9) und 1024×768 (976×365,9), Rechner 1440×900 (Kasten bis 1360, Fläche 1328×365,9) im Browser gemessen bzw. aus
   Kasten minus 32 Pixel; Telefon quer 844×390 (812×189,6; das Telefon ist nachrangig: es muss funktionieren, darf aber kleiner und enger sein, Vorgabe des Auftraggebers vom 19.12.2026) */
const BILDER=[{name:'1180×820',w:1132,h:365.90625},{name:'1024×768',w:976,h:365.90625},{name:'1440×900',w:1328,h:365.90625},{name:'844×390 (Telefon)',w:812,h:189.609375}];
const istTelefon=b=>b.h<T.TELEFON_HOEHE;
const nahe=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<=e,`${a} != ${b}`);
/* eine Aufnahme für jedes Stück (Schneeflocken hat keine: ein gedachter Takt von zwei Sekunden) */
const aufnahmeFuer=(m,kat)=>{const d=A.nsDatei(m,Z,undefined,kat.takte);if(d)return Z[d];
  const n=kat.takte[1]-kat.takte[0]+1;return{takt:m.takt,dauer:2*n,erster_takt:kat.takte[0],letzter_takt:kat.takte[1],takte:Array.from({length:n+1},(_,k)=>[kat.takte[0]+k,k*2]),zaehlzeiten:[],betont:{1:'stark'},melodie:[],stimme:[]}};
/* die Noten einer Runde der Flöte in Stufe 1 bis 4 wie im Kern (rundeStarten): Stufe 2 bis 4 ein Ausschnitt mit höchstens fünf Tonhöhen; namen: Stufe 2 schreibt den Namen über die Note */
function bahnRunde(m,art,rate,stufe){
  const kat0=T.katalogFassung(m,art),e=aufnahmeFuer(m,kat0),kr=Math.max(0,m.tonart);
  if(stufe===1)return{R:T.rundenNoten(e,{instrument:'floete',takte:99,rate,katalog:kat0,kreuze:kr}),namen:null,kat:kat0};
  const P0=T.rundenNoten(e,{instrument:'floete',takte:99,rate,katalog:kat0,kreuze:kr}),selbst=new Set(P0.noten.filter(n=>n.nur==='lauf').map(n=>n.nr));
  const a=T.ausschnittFuenf(kat0.noten,kat0.takt,0,5,nr=>!selbst.has(nr));
  const kat=Object.assign({},kat0,{noten:T.ausschnittNoten(kat0.noten,a),takte:[kat0.takte[0]+a.takt0,kat0.takte[0]+a.takt1]}),kn=T.tonKnoepfe(a.toene);
  return{R:T.rundenNoten(e,{instrument:'floete',takte:99,rate,katalog:kat,kreuze:kr,knoepfe:kn}),namen:stufe===2?n=>{const k=kn[n.knopf];return k?k.name:null}:null,kat}}
const bahnO=(b,R,extra)=>Object.assign({w:b.w,h:b.h,G:NSG,perk:false,knoepfe:1,namen:null},extra||{});
/* Breite wie früher (Auftrag G), zum Vergleich */
const bahnAlt=(R,w,h,kr)=>{const Az=Math.max(10,Math.min(h*.09,26)),kopfB=Az*1.6,links=8+Az*2.7+kr*Az+Az*1.7,xk=links+Az*4.2;
  return{A:Az,pps:Math.max(1.8*kopfB/R.dtMin,Math.min(1.5*kopfB/(R.dtAlle||R.dtMin),14*kopfB),(w-xk)/6.2)}};

test('zaehlSilben: die Unterteilung richtet sich nach der kürzesten Note; alle Taktarten des Katalogs (2/4, 3/4, 4/4, 3/8), dazu 2/2 und 6/8',()=>{
  const S=(t,k,o)=>T.zaehlSilben(t,k,o).text;
  for(const[takt,n]of[['2/4',2],['3/4',3],['4/4',4]]){
    const z=a=>Array.from({length:n},(_,k)=>a(k+1)).join(' ');
    assert.equal(S(takt,2),z(k=>k),takt+': nur Viertel und länger');assert.equal(S(takt,4),z(k=>k));assert.equal(S(takt,null),z(k=>k));
    assert.equal(S(takt,1),z(k=>k+' und'),takt+': mit Achteln „1 und 2 und“');assert.equal(S(takt,1.5),z(k=>k+' und'),'das punktierte Achtel liegt auf dem Achtelraster');
    assert.equal(S(takt,.5),z(k=>k+' te und te'),takt+': mit Sechzehnteln „1 te und te 2 te und te“');
    assert.equal(S(takt,.75),z(k=>k+' te und te'));assert.equal(S(takt,.25),z(k=>k+' te und te'),'Zweiunddreißigstel zählen nicht eigens: die Unterteilung endet bei den Sechzehnteln')}
  assert.equal(S('3/8',1),'1 2 3','3/8: die Zählzeit ist ein Achtel');assert.equal(S('3/8',2),'1 2 3');assert.equal(S('3/8',.5),'1 te 2 te 3 te','3/8 mit Sechzehnteln: „1 te 2 te 3 te“');assert.equal(S('3/8',.25),'1 te 2 te 3 te');
  assert.equal(S('2/2',4),'1 2');assert.equal(S('2/2',2),'1 und 2 und');assert.equal(S('2/2',1),'1 te und te 2 te und te');
  assert.equal(S('6/8',3),'1 2');assert.equal(S('6/8',1),'1 tri o 2 tri o','zusammengesetzte Taktart: die Zählzeit teilt sich in drei Achtel');
  /* Triolen: Vorschlag A „1 tri o“ (die Zahl bleibt), Vorschlag B „tri o le“ (das Wort ersetzt die Zahl) */
  const z=T.zaehlSilben('4/4',.5);
  assert.deepEqual(z.beat(1,3).map(s=>s.text),['2','tri','o']);assert.deepEqual(z.beat(1,3).map(s=>s.gross),[true,false,false]);
  assert.deepEqual(T.zaehlSilben('4/4',.5,{triole:'wort'}).beat(1,3).map(s=>s.text),['tri','o','le']);assert.deepEqual(T.zaehlSilben('4/4',.5,{triole:'wort'}).beat(1,3).map(s=>s.gross),[true,false,false]);
  assert.equal(T.TRIOLE_WAHL,'zahl');
  /* Hauptzählzeiten groß, Unterteilungen klein; die Eins ist die erste Zahl */
  for(const s of T.zaehlSilben('4/4',.5).beat(0,4))assert.equal(s.gross,/^\d$/.test(s.text));
  assert.equal(T.zaehlTeile('4/4',1),2);assert.equal(T.zaehlTeile('4/4',.5),4);assert.equal(T.zaehlTeile('4/4',2),1)});

test('kuerzesterWert und silbenListe: Pausen und Triolen zählen nicht; die Silben stehen gleichmäßig im Takt, die Zahlen auf den Zählzeiten',()=>{
  assert.equal(T.kuerzesterWert([{achtel:2},{achtel:1}],[{achtel:.5}]),1,'eine Pause ist keine Einheit: nur Noten zählen');
  assert.equal(T.kuerzesterWert([{achtel:2/3},{achtel:2}],[]),2,'Triolen zählen nicht (sie teilen ihre Zählzeit in drei)');
  assert.equal(T.kuerzesterWert([{achtel:.5,nur:'bindung'},{achtel:2}],[{achtel:8,ganz:true}]),2,'ein zweiter Kopf einer Bindung und die ganze Pause zählen nicht');
  assert.equal(T.kuerzesterWert([],[]),null);
  const l=T.silbenListe('4/4',.5,[0,4],[new Set([1])]);
  assert.deepEqual(l.map(s=>s.text),['1','te','und','te','2','tri','o','3','te','und','te','4','te','und','te']);
  nahe(l[0].t,0);nahe(l[4].t,1);nahe(l[5].t,1+1/3,1e-3);nahe(l[6].t,1+2/3,1e-3);nahe(l[7].t,2);nahe(l[1].t,.25);
  assert.deepEqual(l.filter(s=>s.stark).map(s=>s.t),[0],'nur die Eins des Takts ist betont');assert.deepEqual(l.filter(s=>s.gross).map(s=>s.text),['1','2','3','4']);
  /* eine Runde: die großen Zahlen stehen genau auf den Zählzeiten der Runde (R.ticks) und des Einzählens (R.vorTicks) */
  for(const[id,m]of Object.entries(KNEU.melodien)){
    if(!m.takte||!m.klang||!T.hatProfi(m))continue;
    for(const art of['einfach','profi']){
      const kat=T.katalogFassung(m,art),d=A.nsDatei(m,Z,undefined,kat.takte);if(!d)continue;
      const R=T.rundenNoten(Z[d],{instrument:'floete',takte:99,rate:.8,katalog:kat,kreuze:0}),tag=id+' '+art;
      const gross=R.silben.filter(s=>s.gross&&!(s.text==='tri'));
      assert.equal(R.silben.filter(s=>s.gross).length,R.ticks.length,tag+': so viele Hauptzählzeiten wie Schläge');
      R.ticks.forEach((k,i)=>{const s=R.silben.filter(x=>x.gross)[i];nahe(s.t,k.t,2e-3);assert.equal(s.zahl,k.zahl)});
      R.vorTicks.forEach((k,i)=>{const s=R.vorSilben.filter(x=>x.gross)[i];nahe(s.t,k.t,2e-3);assert.equal(s.text,String(k.zahl))});
      assert.ok(R.silben.every((s,i,a)=>!i||a[i-1].t<s.t),tag+': aufsteigend');assert.ok(R.vorSilben.every(s=>s.t<0),tag+': das Einzählen liegt vor dem Start');
      assert.equal(R.kuerzest,T.kuerzesterWert(R.noten,R.pausen));
      const teile=R.teile;
      /* eine Silbe der Unterteilung steht nur über einem Kopf, der an dieser Stelle beginnt, nie über einer Pause; die Hauptzählzeiten stehen immer */
      for(const sl of R.silben.filter(x=>!x.gross))assert.ok(R.noten.some(n=>n.nur!=='bindung'&&Math.abs(n.t-sl.t)<.004),`${tag}: Silbe ${sl.text} bei ${sl.t} steht über keiner Note`);
      assert.ok(teile===1||R.silben.some(x=>!x.gross),tag+': mit Unterteilung stehen auch Silben');
      assert.ok(R.silben.length<=R.ticks.length*Math.max(1,teile),tag+': nie mehr Silben als das Raster');
      /* jede Note beginnt auf einer Silbe (Raster) oder gehört zu einer Triole */
      for(const n of R.noten){if(n.nur==='bindung')continue;
        assert.ok(R.silben.some(s=>Math.abs(s.t-n.t)<.004)||(T.notenForm(n.achtel).triole)||T.notenForm(n.achtel).fahne>2||R.noten.some(q=>q!==n&&Math.abs(q.pos-n.pos)<1e-9),`${tag}: Note ${n.i} (${n.achtel}) liegt auf keiner Silbe`)}}}
  /* Marsch profi hat Triolen: die Zählzeit mit den drei Noten heißt „2 tri o“ */
  const mm=KNEU.melodien.marsch,kp=T.katalogFassung(mm,'profi'),Rm=T.rundenNoten(Z[A.nsDatei(mm,Z,undefined,kp.takte)],{instrument:'floete',takte:99,rate:1,katalog:kp,kreuze:2});
  assert.ok(Rm.silben.some(s=>s.text==='tri')&&Rm.silben.some(s=>s.text==='o'),'die Triole des Marschs wird in drei geteilt');
  assert.equal(Rm.silben.filter(s=>s.text==='tri').length,Rm.silben.filter(s=>s.text==='o').length)});

test('zaehlSatz und katalogZaehlen: Satz für Kinder je Fassung des Katalogs',()=>{
  const sa=(id,art)=>T.zaehlSatz(T.katalogFassung(KNEU.melodien[id],art));
  assert.equal(sa('marsch','einfach').text,'Zähl mit: eins, zwei, drei, vier.');   // die Achtel stehen nur auf den Zählzeiten, dazwischen Pausen: keine Silben der Unterteilung
  assert.match(sa('marsch','profi').text,/^Zähl mit: eins te und te, zwei te und te, drei te und te, vier te und te\. Wo drei Noten auf eine Zählzeit passen, zählst du „eins tri o“\.$/);
  assert.equal(sa('arabisch','einfach').text,'Zähl mit: eins, zwei, drei.');assert.equal(sa('arabisch','profi').text,'Zähl mit: eins te, zwei te, drei te.');
  assert.equal(sa('trepak','profi').teile,4);assert.equal(sa('trepak','einfach').teile,2);assert.equal(T.zaehlSatz({takt:'4/4',noten:[['c5',2],['d5',2],['e5',2],['f5',2]]}).text,'Zähl mit: eins, zwei, drei, vier.');
  for(const m of Object.values(KNEU.melodien))for(const art of['einfach','profi']){const s=T.zaehlSatz(T.katalogFassung(m,art));assert.ok(s.text.length<260,s.text);assert.doesNotMatch(s.text,/leicht|schwer|falsch|Fehler/)}});

test('Breite der Bahn: zwei Drücke stehen mindestens einen Kreisdurchmesser plus Rand auseinander (nie zwei zugleich im Kreis), Pausen bestimmen die Breite nicht (sie überlagern nichts), bei jedem Stück, jeder Fassung, jedem Tempo und jeder Bildgröße',()=>{
  let n=0;
  const D=T.druckAbstandA(1),r=T.kreisRadiusA(1);
  assert.equal(r,1.55);nahe(D,2*r+T.KREIS_RAND);assert.equal(T.KREIS_RAND,.4);
  for(const[id,m]of Object.entries(KNEU.melodien))for(const art of['einfach','profi'])for(const k of T.TEMPO_FOLGE){
    const{R}=bahnRunde(m,art,T.TEMPI[k].rate,1);
    for(const b of BILDER){
      const L=T.bahnLage(R,bahnO(b)),tag=`${id} ${art} ${k} ${b.name}`;
      const druck=R.noten.filter(x=>!x.nur);
      for(let i=1;i<druck.length;i++){
        const dx=(druck[i].t-druck[i-1].t)*L.pps;
        assert.ok(dx>=D*L.A-1e-6,`${tag}: Köpfe ${i-1} und ${i} stehen ${dx.toFixed(1)} Pixel auseinander, der Kreis mit Rand braucht ${(D*L.A).toFixed(1)}`);
        assert.ok(dx>=2*r*L.A,`${tag}: nie zwei Mitten zugleich im Kreis`)}
      assert.ok(L.pps>=(b.w-L.xk)/T.SICHT_MAX-1e-6,tag+': höchstens 6,2 Sekunden voraus');
      n++}}
  assert.ok(n>=180,'geprüft: '+n)});

test('Breite der Bahn: Tablet und Rechner behalten große Noten (A mindestens 20), mindestens zwei Zählzeiten voraus, ein Takt voraus, soweit das ohne kleinere Noten geht; die einfache Fassung wird nicht langsamer als früher',()=>{
  let klein=0;
  for(const[id,m]of Object.entries(KNEU.melodien))for(const art of['einfach','profi'])for(const k of T.TEMPO_FOLGE){
    const{R}=bahnRunde(m,art,T.TEMPI[k].rate,1),kr=Math.max(0,m.tonart);
    for(const b of BILDER){
      const L=T.bahnLage(R,bahnO(b)),tag=`${id} ${art} ${k} ${b.name}`,A0=Math.max(10,Math.min(b.h*.09,26));
      const boden=Math.min(istTelefon(b)?T.A_KLEIN:T.A_KLEIN_TABLET,A0),hart=Math.min(T.A_KLEIN,A0);
      assert.equal(T.A_KLEIN_TABLET,20);assert.ok(L.A<=A0+1e-9&&L.A>=hart-1e-9,tag+': A '+L.A);
      if(id!=='schneeflocken'){
        assert.ok(L.zaehlzeitenVoraus>=T.ZAEHLZEITEN_VORAUS-.02||L.A<=hart+.01,`${tag}: ${L.zaehlzeitenVoraus.toFixed(2)} Zählzeiten voraus bei A ${L.A.toFixed(1)}`);
        if(!istTelefon(b))assert.ok(L.A>=boden-1e-9||L.zaehlzeitenVoraus<=T.ZAEHLZEITEN_VORAUS+.05,`${tag}: Tablet und Rechner: A ${L.A.toFixed(1)} bleibt bei mindestens ${boden}`)}
      if(L.A>boden+.01)assert.ok(L.takteVoraus>=T.SICHT_TAKTE-.02,`${tag}: ${L.takteVoraus.toFixed(2)} Takte voraus bei A ${L.A.toFixed(1)}`);
      else klein++;
      nahe(L.takteVoraus,(b.w-L.xk)/(L.pps*R.vor),1e-9);nahe(L.taktBreite,L.pps*R.vor,1e-9);
      if(art==='einfach'&&id!=='schneeflocken'){const alt=bahnAlt(R,b.w,b.h,kr);assert.ok(L.pps>=.98*alt.pps,`${tag}: ${L.pps.toFixed(0)} Pixel je Sekunde, früher ${alt.pps.toFixed(0)}`);
        assert.ok(L.pps<=1.6*alt.pps+1e-6||istTelefon(b),`${tag}: einfach läuft nicht viel schneller: ${L.pps.toFixed(0)} gegen früher ${alt.pps.toFixed(0)}`)}}}   // ein Achtel mit Fähnchen und eine Achtelpause daneben brauchen 2,6 A, früher standen sie auf 1,4 A und überlagerten sich
  assert.ok(klein<=80,'Fälle am Boden des Maßstabs: '+klein)});

test('Zeichenkästen: keine Überschneidung (Kopf, Vorzeichen, Punkt, Hals, Fähnchen, Balken, Pause, Taktstrich, Triolenziffer, Bogen, Name, Zählzeile) bei allen Stücken, Fassungen, vier Stufen, drei Tempi und drei Bildgrößen',()=>{
  let n=0;
  for(const[id,m]of Object.entries(KNEU.melodien))for(const art of['einfach','profi'])for(const k of['schnecke','spaziergang','marsch'])for(const stufe of[1,2,3,4]){
    const{R,namen}=bahnRunde(m,art,T.TEMPI[k].rate,stufe);
    for(const b of BILDER){
      const meta={},L=T.bahnLage(R,bahnO(b,R,{namen,meta,silben:R.vorSilben.concat(R.silben)})),tag=`${id} ${art} ${k} Stufe ${stufe} ${b.name}`;
      const P=T.bahnPruefung(R,bahnO(b,R,{namen,silben:R.vorSilben.concat(R.silben),p:L.ppsA,cyA:L.cy/L.A,hA:b.h/L.A}));
      assert.deepEqual(P.ueberschneidungen.map(u=>u.a.art+'+'+u.b.art+' '+u.a.i+'/'+u.b.i),[],tag);
      assert.ok(P.kaesten.length>=R.noten.length,tag);n++}}
  assert.ok(n>=700,'geprüft: '+n)});

test('Zeichenkästen: die Prüfung findet echte Überschneidungen (zu schmale Bahn, falsch gesetzte Pause)',()=>{
  const m=KNEU.melodien.marsch,{R}=bahnRunde(m,'profi',.6,1),b=BILDER[0],L=T.bahnLage(R,bahnO(b)),o=bahnO(b,R,{p:L.ppsA,cyA:L.cy/L.A,hA:b.h/L.A});
  assert.equal(T.bahnPruefung(R,o).ueberschneidungen.length,0);
  const eng=T.bahnPruefung(R,Object.assign({},o,{p:L.ppsA/5}));assert.ok(eng.ueberschneidungen.length>10,'bei einem Fünftel der Breite überlagern sich viele Zeichen: '+eng.ueberschneidungen.length);
  const arten=new Set(eng.ueberschneidungen.flatMap(u=>[u.a.art,u.b.art]));assert.ok(arten.has('pause')&&arten.has('kopf'),[...arten].join());
  /* eine Pause, die über einen Kopf gelegt wird */
  const R2=JSON.parse(JSON.stringify(R));R2.pausen[0].t=R2.noten[1].t-.01;R2.pausen[0].d=.02;
  assert.ok(T.bahnPruefung(R2,o).ueberschneidungen.some(u=>[u.a.art,u.b.art].includes('pause')),'eine Pause über einem Kopf wird gemeldet')});

test('Zielkreis und Trefferfenster: der Kopf berührt den Kreis, solange seine Mitte höchstens Kreisradius plus halbe Kopfbreite entfernt ist; die Zeit dafür ist gemessen und nicht kürzer als das Trefferfenster der Wertung',()=>{
  const m=KNEU.melodien.marsch,res=[];
  for(const art of['einfach','profi'])for(const k of T.TEMPO_FOLGE){
    const{R}=bahnRunde(m,art,T.TEMPI[k].rate,1),L=T.bahnLage(R,bahnO(BILDER[0])),einseitig=T.kreisZeit(L.ppsA,1),mitte=T.kreisMitteZeit(L.ppsA,1);
    nahe(einseitig,(1.55+T.KOPF_SK*1.18/2)*L.A/L.pps,1e-9);nahe(mitte,1.55*L.A/L.pps,1e-9);
    res.push({art,k,beruehrt:Math.round(2*einseitig*1000),mitte:Math.round(2*mitte*1000)});
    assert.ok(mitte<einseitig);
    /* die Mitte liegt höchstens so lange im Kreis, wie zwei kürzeste Drücke auseinander liegen: nie zwei zugleich */
    assert.ok(2*mitte<=R.dtMin+1e-9,`${art} ${k}: ${(2*mitte*1000).toFixed(0)} ms im Kreis, kürzester Abstand ${(R.dtMin*1000).toFixed(0)} ms`)}
  /* das Fenster der Wertung: volle Punkte bei 0, linear bis STANDARD.fenster; als Treffer zählt, was STANDARD.treffer erreicht */
  const halb=T.STANDARD.fenster*(1-T.STANDARD.treffer/100);
  assert.equal(T.STANDARD.fenster,.3);nahe(halb,.15,1e-12);nahe(T.einsatzPunkte(halb,T.STANDARD.fenster),T.STANDARD.treffer,1e-9);
  assert.ok(res.length===6)});

test('Schlagwerk (Triangel, Tamburin, Kleine Trommel, Becken): die Bahn überschneidet nichts und lässt mindestens einen Takt voraus sehen; Köpfe stehen mindestens so weit auseinander wie früher',()=>{
  let n=0;
  for(const[id,m]of Object.entries(KNEU.melodien))for(const art of['einfach','profi'])for(const ins of['triangel','tamburin','kleinetrommel','becken'])for(const k of T.TEMPO_FOLGE){
    const kat=T.katalogFassung(m,art),R=T.rundenNoten(aufnahmeFuer(m,kat),{instrument:ins,takte:99,rate:T.TEMPI[k].rate,katalog:kat,kreuze:0}),nK=T.INSTRUMENTE[ins].knoepfe.length;
    for(const b of BILDER){
      const o={w:b.w,h:b.h,G:NSG,perk:true,knoepfe:nK,tamburin:ins==='tamburin'},L=T.bahnLage(R,o),tag=`${id} ${art} ${ins} ${k} ${b.name}`;
      const P=T.bahnPruefung(R,Object.assign({},o,{p:L.ppsA,cyA:L.cy/L.A,hA:b.h/L.A}));
      assert.deepEqual(P.ueberschneidungen.map(u=>u.a.art+'+'+u.b.art),[],tag);
      assert.ok(L.A<=Math.max(10,Math.min(b.h*.09,26))+1e-9&&(L.A>=Math.min(T.A_KLEIN,10)-1e-9));
      assert.ok(L.pps*R.dtMin>=2.88*L.A-1e-6,tag+': Köpfe mindestens 1,8 Kopfbreiten auseinander wie früher');n++}}
  assert.ok(n>=400,'geprüft: '+n)});

test('Zählsilben nur dort, wo etwas steht: Hauptzählzeiten immer, Unterteilung nur über Köpfen, nie über Pausen; Rohrflöten Profi mit durchlaufenden Sechzehnteln voll, Marsch Profi und einfach sparsam',()=>{
  const lauf=(id,art,rate)=>{const m=KNEU.melodien[id],kat=T.katalogFassung(m,art);return T.rundenNoten(Z[A.nsDatei(m,Z,undefined,kat.takte)],{instrument:'floete',takte:99,rate,katalog:kat,kreuze:Math.max(0,m.tonart)})};
  const ro=lauf('rohrfloeten','profi',.6),rasterRo=ro.ticks.length*4;
  assert.equal(ro.teile,4);assert.ok(ro.silben.filter(s=>!s.gross).length>=.55*(rasterRo-ro.ticks.length),'Rohrflöten Profi: die meisten Silben des Rasters stehen');
  const ma=lauf('marsch','profi',.6),rasterMa=ma.ticks.length*4;
  assert.ok(ma.silben.length<.75*rasterMa,`Marsch Profi: ${ma.silben.length} Silben statt ${rasterMa} im Raster`);
  for(const p of ma.pausen.filter(q=>!q.ganz))assert.ok(!ma.silben.some(s=>!s.gross&&Math.abs(s.t-p.t)<.004&&!ma.noten.some(n=>Math.abs(n.t-p.t)<.004)),'über einer Pause steht keine Silbe');
  assert.ok(ma.silben.some(s=>s.text==='tri'),'die Triole hat ihre Silben');
  const me=lauf('marsch','einfach',.6);assert.equal(me.teile,1);assert.ok(me.silben.every(s=>s.gross),'Marsch einfach: Achtelnoten nur auf den Zählzeiten und Pausen dazwischen: nur Zahlen');
  assert.equal(T.zeileSchrift({gross:false,zahl:2},false,10),14);assert.ok(T.SILBE_MIN>=14&&T.ZAHL_MIN>=16);
  assert.equal(T.zaehlTeileAusStellen('4/4',[0,2,4,6]),1);assert.equal(T.zaehlTeileAusStellen('4/4',[0,1,2]),2);assert.equal(T.zaehlTeileAusStellen('4/4',[0,.5]),4);assert.equal(T.zaehlTeileAusStellen('4/4',[0,2/3,4/3]),1,'Triolenstellen zählen nicht (die Zählzeit teilt sich dort in drei)');assert.equal(T.zaehlTeileAusStellen('3/8',[0,.5,1]),2)});
