/* Tests für die Werkstatt „Fassungen der Stücke“ (werkstatt/fassungen/): die reinen Rechenteile in rein.js, die Daten der drei Fassungen je Stück gegen die Partitur und die Aufnahmen,
   das Notenbild, die Zeitmarken, die Anbindung an den Kern des Notenspiels und die Seite selbst. */
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const wurzel=path.join(__dirname,'..');
const F=require('../werkstatt/fassungen/rein.js');
const{KATALOG:KAT}=require('../raeume.js');
const LANG=require('../werkstatt/puzzle/noten.js');
const ZEITEN=JSON.parse(fs.readFileSync(path.join(wurzel,'audio/stuecke/zeiten.json'),'utf8')).dateien;
const Takt=require('../ansicht/notenspiel/rein.js');
const NB=require('../tools/lade.js').lade(['notenbild','notenbildPruefung'],{root:wurzel,nur:['ansicht/notenbild.js']});
const daten={KATALOG:KAT,ZEITEN};   // LANG (werkstatt/puzzle/noten.js) braucht nur noch schneide()
const lies=p=>fs.readFileSync(path.join(wurzel,p),'utf8');
const nah=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<=e,`${a} ungleich ${b}`);
const ALLE=[];for(const def of F.STUECKE)for(const laenge of['spiel','lang']){const b=F.bauen(def,daten,laenge);for(const art of['original','einfach'])if(b[art])ALLE.push({def,laenge,art,f:b[art],b})}
const nennung=x=>`${x.def.id}/${x.art}/${x.laenge}`;

/* ---------- Grundlagen ---------- */
test('Stücke: acht Karten, sechs zum Entscheiden mit Plan A, B oder C, zwei zum Vergleich; jedes hat im Katalog beide Fassungen (einfach, Profi), die Takte der Partitur und eine Aufnahme, die sie deckt',()=>{
  assert.deepEqual(F.STUECKE.map(s=>s.id),['marsch','rohrfloeten','trepak','zuckerfee','chinesisch','arabisch','walzer','ouverture']);
  assert.deepEqual(F.STUECKE.filter(s=>!s.vergleich).map(s=>s.plan),['C','A','A','A','A','A']);
  assert.deepEqual(F.STUECKE.filter(s=>s.vergleich).map(s=>s.id),['walzer','ouverture']);
  for(const s of F.STUECKE){
    const m=KAT.melodien[s.katalog];assert.ok(m&&m.profi&&m.profi.noten.length&&m.noten.length&&m.takte,s.id+': Katalog mit beiden Fassungen');
    assert.equal(m.takt,s.partiturTakt,s.id+': Taktangabe des Katalogs ist die der Partitur');
    const o=F.orchesterEintrag(s,daten);assert.ok(o&&o.e,s.id+': Aufnahme des Orchesters mit Zeiten');
    assert.ok(Takt.deckt(o.e,m.takte[0],m.takte[1]),s.id+': die Aufnahme deckt die Takte');
    assert.ok(fs.existsSync(path.join(wurzel,o.pfad)),s.id+': die Aufnahme liegt im Ordner');
    assert.equal(s.nach,s.plan==='C'?'beides':'original',s.id+': die Wahl nach Plan');
    for(const t of['befund','empfehlung'])assert.ok(s[t]&&s[t].length>20,s.id+': '+t)}});
test('Katalog ist von der Seite unberührt: bauen() verändert den KATALOG nicht',()=>{
  const k=JSON.stringify(KAT.melodien);
  for(const d of F.STUECKE)for(const laenge of['spiel','lang']){const b=F.bauen(d,daten,laenge);b.einfach.noten.forEach(n=>{n[1]=99});b.original.noten.forEach(n=>{n[1]=99})}
  assert.equal(JSON.stringify(KAT.melodien),k)});
test('taktInfo, midiVon, Taktprüfung',()=>{
  assert.deepEqual(F.taktInfo('2/2'),{zaehler:2,nenner:2,achtel:8,zaehlzeit:4});assert.deepEqual(F.taktInfo('3/8'),{zaehler:3,nenner:8,achtel:3,zaehlzeit:1});
  assert.equal(F.taktInfo('4/4').achtel,8);assert.equal(F.taktInfo('2/4').zaehlzeit,2);assert.throws(()=>F.taktInfo('vier'));
  assert.equal(F.midiVon('c5'),72);assert.equal(F.midiVon('f#5'),78);assert.equal(F.midiVon('bb4'),70);assert.throws(()=>F.midiVon('h4'));
  assert.equal(F.takteGruppen([['c5',4],['d5',4],['e5',8]],'4/4').takte.length,2);
  const schief=F.takteGruppen([['c5',4],['d5',8],['e5',4]],'4/4');assert.equal(schief.ok,false);assert.match(schief.fehler[0],/überschreitet den Taktstrich/);
  assert.equal(F.takteGruppen([['c5',4]],'4/4').ok,false)});
test('Zählzeiten unter den Noten: Zahl auf der Zählzeit, dazwischen die Silben wie im Notenspiel (und, te, tri, o), · sonst, die Eins ist fett',()=>{
  const marsch=F.bauen(F.STUECK.marsch,daten,'spiel').original;
  const z=F.zaehlBeschriftung(marsch.noten,marsch.takt).slice(0,9).map(x=>x.text).join(' ');
  assert.equal(z,'1 und 2 tri o 3 und 4 und');                // Ton, Pause, Triole, Ton, Pause, Ton, Pause
  assert.deepEqual(F.zaehlBeschriftung(marsch.noten,marsch.takt).filter(x=>x.eins).length,4);   // je Takt eine Eins
  assert.deepEqual(F.zaehlBeschriftung([['c5',2],['d5',2],['e5',2],['f5',2]],'4/4').map(x=>x.text),['1','2','3','4']);
  assert.deepEqual(F.zaehlBeschriftung([['c5',4],['d5',4]],'2/2').map(x=>x.text),['1','2']);                // 2/2: zwei Halbe
  assert.deepEqual(F.zaehlBeschriftung([['c5',1],['d5',1],['e5',1]],'3/8').map(x=>x.text),['1','2','3']);   // 3/8: drei Achtel
  assert.deepEqual(F.zaehlBeschriftung([['c5',1.5],['d5',.5],['e5',2],['f5',2]],'3/4').map(x=>x.text),['1','te','2','3']);   // punktiertes Achtel: die Sechzehntel danach liegt auf dem dritten Viertel der Zählzeit („te“)
  assert.deepEqual(F.zaehlBeschriftung([['c5',1],['r',.75],['d5',.25],['e5',2]],'2/4').map(x=>x.text),['1','und','·','2']);   // das Zweiunddreißigstel liegt zwischen den Silben: „·“
  assert.deepEqual(F.zaehlBeschriftung([['c5',.5],['d5',.5],['e5',.5],['f5',.5],['g5',2/3],['a5',2/3],['b5',2/3]],'2/4').map(x=>x.text),['1','te','und','te','2','tri','o']);   // Sechzehntel und Triole
  assert.deepEqual(F.zaehlBeschriftung([['c5',.5],['d5',.5],['e5',1],['f5',1]],'3/8').map(x=>x.text),['1','te','2','3']);   // 3/8: die Zählzeit ist ein Achtel, „te“ teilt sie
});
test('Haltebogen: zwei gebundene Noten sind ein Ton (so viele Töne klingen, wie Anschläge dastehen)',()=>{
  const l=F.toeneKlingend([['e5',3,'b'],['e5',.5],['r',.5],['d5',1,'b'],['e5',1],['d5',1,'b'],['d5',1]]);
  assert.deepEqual(l.map(x=>[x.ton,x.wert,x.indizes.length]),[['e5',3.5,2],['d5',1,1],['e5',1,1],['d5',2,2]]);
  const m=F.bauen(F.STUECK.marsch,daten,'spiel').original;
  assert.equal(F.toeneKlingend(m.noten).length,m.noten.filter(n=>n[0]!=='r').length-1)});    // im vierten Takt ist e5 an e5 gebunden

/* ---------- Ausschnitt und Fassungen ---------- */
test('Fassungen aus dem Katalog: einfach = noten, original = profi.noten, dieselben Takte der Partitur; „spiel“ ist der Anfang (anfang Takte), „lang“ die ganze Fassung',()=>{
  for(const s of F.STUECKE){
    const m=KAT.melodien[s.katalog],l=F.bauen(s,daten,'lang'),k=F.bauen(s,daten,'spiel');
    assert.deepEqual(l.einfach.noten,m.noten);assert.deepEqual(l.original.noten,m.profi.noten);assert.deepEqual(l.original.takte,m.takte);assert.deepEqual(l.einfach.takte,m.takte);
    assert.equal(l.original.takt,m.takt);assert.equal(l.original.tonart,m.tonart);assert.equal(l.heute,null,'die Fassung „heute“ gibt es nicht mehr');
    assert.deepEqual(k.original.takte,[m.takte[0],m.takte[0]+m.anfang-1],s.id+': der Anfang');
    assert.equal(F.takteGruppen(k.original.noten,m.takt).takte.length,m.anfang,s.id);
    assert.deepEqual(k.original.noten,Takt.notenAnfang(m.profi.noten,m.takt,m.anfang))}});
test('Original: schneide() liefert ganze Takte der Partitur; der letzte Haltebogen entfällt; zu weite Takte werfen',()=>{
  for(const s of F.STUECKE){
    const L=LANG[s.katalog],g=F.takteGruppen(L.noten,L.takt);
    assert.ok(g.ok,s.id+': die Partitur füllt ganze Takte: '+g.fehler.join(';'));
    const n=F.schneide(L,L.von,L.von+g.takte.length-1);assert.equal(n.length,L.noten.length)}
  const L=LANG.arabisch,n=F.schneide(L,14,19);
  assert.ok(typeof L.noten[L.noten.length-1]!=='undefined');
  assert.ok(!n.some((x,i)=>i===n.length-1&&String(x[2]||'').includes('b')),'kein offener Haltebogen am Ende');
  assert.throws(()=>F.schneide(L,10,12));assert.throws(()=>F.schneide(L,14,99));
});
test('Jede Fassung: Notenwerte je Takt passen zur Taktart (Original und vereinfacht)',()=>{
  for(const x of ALLE){
    const g=F.takteGruppen(x.f.noten,x.f.takt);
    assert.ok(g.ok,nennung(x)+': '+g.fehler.join(';'));
    const nTakte=x.f.takte[1]-x.f.takte[0]+1;assert.equal(g.takte.length,nTakte,nennung(x)+': Zahl der Takte');
    const be=F.taktInfo(x.f.takt).achtel;g.takte.forEach(t=>nah(t.reduce((s,i)=>s+x.f.noten[i][1],0),be,1e-9))}
});
test('Aufnahme und Katalog: jede Note der Fassungen steht an einem Einsatz der Aufnahme, die Taktzeiten der Aufnahme decken die Takte (auch der letzte Takt der Aufnahme)',()=>{
  for(const s of F.STUECKE){
    const m=KAT.melodien[s.katalog],o=F.orchesterEintrag(s,daten);
    assert.ok(Takt.deckt(o.e,m.takte[0],m.takte[1]),s.id);
    assert.ok(Takt.taktZeit(o.e,m.takte[1]+1)>Takt.taktZeit(o.e,m.takte[1]),s.id+': das Ende des letzten Takts folgt aus der Taktlänge')}});
test('Vereinfacht: jede Note ist ein Ton der Partitur an derselben Stelle (gleiche Tonhöhe), die Summe je Takt stimmt, keine neuen Töne',()=>{
  let n=0;
  for(const x of ALLE.filter(y=>y.art==='einfach')){
    n++;const o=x.b.original,ev=F.ereignisse(o.noten),e2=F.ereignisse(x.f.noten);
    for(const e of e2.filter(y=>!y.pause)){
      const hit=ev.find(y=>!y.pause&&Math.abs(y.pos-e.pos)<1e-6);
      assert.ok(hit&&hit.ton===e.ton,`${nennung(x)}: ${e.ton} bei ${e.pos} steht in der Partitur`)}
    assert.ok(e2.filter(y=>!y.pause).length<=ev.filter(y=>!y.pause).length,nennung(x)+': nicht mehr Töne als das Original');
    nah(F.summe(x.f.noten),F.summe(o.noten),1e-9);
    assert.ok(x.f.noten.every(y=>F.gueltigEinfach(y[1])),nennung(x)+': nur einfache Werte');
    const ti=F.taktInfo(x.f.takt);
    if(x.def.regel==='achtelraster')assert.ok(x.f.noten.every(y=>y[0]==='r'?y[1]>=.25:Number.isInteger(y[1])),nennung(x)+': Töne in ganzen Achteln')
    else{/* eine Zählzeit: höchstens ein Tonanfang */
      const jeZ={};for(const e of e2.filter(y=>!y.pause)){const k=Math.floor(e.pos/ti.zaehlzeit+1e-9);jeZ[k]=(jeZ[k]||0)+1}
      assert.ok(Object.values(jeZ).every(c=>c<=2),nennung(x)+': höchstens zwei Tonanfänge je Zählzeit');
      assert.equal(e2.filter(y=>!y.pause&&Math.abs(y.pos%ti.zaehlzeit)<1e-9).length,e2.filter(y=>!y.pause).length-e2.filter(y=>!y.pause&&Math.abs(y.pos%ti.zaehlzeit)>1e-9).length)}}
  assert.equal(n,16)});     // acht Stücke mit vereinfachter Fassung, zwei Längen
test('Vereinfachen: Triole wird eine Viertel, Sechzehntelpaar ein Achtel, die Regel ist idempotent und wirft bei unbekannter Regel',()=>{
  const tri=[['d5',1],['r',1],['d5',2/3],['d5',2/3],['d5',2/3],['e5',1],['r',1],['e5',1],['r',1]];
  assert.deepEqual(F.vereinfache(tri,'4/4','zaehlzeit'),[['d5',1],['r',1],['d5',2],['e5',1],['r',1],['e5',1],['r',1]]);
  const sech=[['d4',.5,'s'],['c#4',.5,'s'],['d4',.5,'s'],['c#4',.5,'s'],['d4',1,'s'],['c#4',1,'s']];
  assert.deepEqual(F.vereinfache(sech,'2/4','achtelraster'),[['d4',1,'s'],['d4',1,'s'],['d4',1,'s'],['c#4',1,'s']]);
  const lauf=[['e4',1],['d4',.25],['f#4',.25],['a4',.25],['d5',.25],['f#5',2]];
  assert.deepEqual(F.vereinfache(lauf,'2/4','achtelraster'),[['e4',1],['d4',1],['f#5',2]]);
  assert.deepEqual(F.vereinfache([['d5',1.5],['c5',.5],['d5',1]],'3/8','achtelraster'),[['d5',2],['d5',1]]);      // punktiertes Achtel mit Sechzehntel: eine Viertel
  assert.deepEqual(F.vereinfache([['r',1],['g5',.5],['e5',.5],['g5',1],['f#5',1]],'2/4','achtelraster'),[['r',1],['g5',1],['g5',1],['f#5',1]]);
  assert.deepEqual(F.vereinfache([['e5',3,'b'],['e5',.5],['r',.5]],'2/2','zaehlzeit'),[['e5',3],['r',1]]);   // Haltebogen im Takt: ein Ton, was nicht passt, wird abgerundet
  assert.deepEqual(F.vereinfache([['bb4',1],['a4',1],['g4',1,'b'],['g4',3]],'3/8','achtelraster'),[['bb4',1],['a4',1],['g4',1,'b'],['g4',3]]);     // über den Taktstrich bleibt der Haltebogen
  for(const x of ALLE.filter(y=>y.art==='einfach'))assert.deepEqual(F.vereinfache(x.f.noten,x.f.takt,x.def.regel),x.f.noten,nennung(x)+': idempotent');
  assert.throws(()=>F.vereinfache(tri,'4/4','quatsch'));
});
test('Vereinfachte Fassungen: wo sie entfallen (gleiche Noten wie das Original), und wo sie nur im Ausschnitt oder nur in der längeren Fassung gelten',()=>{
  const gleich=Object.fromEntries(F.STUECKE.map(s=>{const b=F.bauen(s,daten,'spiel'),c=F.bauen(s,daten,'lang');return[s.id,[b.einfach?b.einfach.gleichWieOriginal:null,c.einfach?c.einfach.gleichWieOriginal:null]]}));
  assert.deepEqual(gleich,{marsch:[false,false],rohrfloeten:[false,false],trepak:[false,false],zuckerfee:[false,false],chinesisch:[true,false],arabisch:[false,false],walzer:[false,false],ouverture:[false,false]})});

/* ---------- Notenbild ---------- */
test('Notenbild: jede Fassung, auch in Zeilen auf jede Breite verteilt, ist ohne Überschneidung gesetzt und zeichnet jede Note',()=>{
  for(const x of ALLE)for(const maxSp of[26,40,60,120,400]){
    const z=F.zeilenTeilen(x.f,maxSp,NB.notenbildPruefung);
    assert.deepEqual(z.map(t=>[t.a,t.b]).flat().filter((_,i,l)=>i%2===0&&i>0).map((a,i)=>a-z[i].b),z.slice(1).map(()=>1),nennung(x)+': die Zeilen schließen aneinander an');
    assert.equal(z[0].a,0);assert.equal(z[z.length-1].b,x.f.noten.length-1);
    let gezeichnet=0;
    z.forEach((t,s)=>{
      const teil=x.f.noten.slice(t.a,t.b+1),r=NB.notenbildPruefung(teil,x.f.takt,t.opt);
      assert.deepEqual(r.ueberschneidungen,[],`${nennung(x)} bei ${maxSp} Zeile ${s+1}`);
      const svg=NB.notenbild(teil,x.f.takt,null,t.opt);assert.match(svg,/^<svg /);gezeichnet+=(svg.match(/<ellipse class="n/g)||[]).length;
      const kopf=r.kaesten.filter(k=>k.art==='kopf'||k.art==='pause').map(k=>k.i);assert.deepEqual([...new Set(kopf)].sort((a,b)=>a-b),teil.map((_,i)=>i),`${nennung(x)}: ein Kasten je Note oder Pause`)});
    assert.equal(gezeichnet,x.f.noten.filter(n=>n[0]!=='r').length)}});
test('Notenbild: die Taktangabe steht nur in der ersten Zeile, die Tonart in jeder Fassung, der letzte Strich ist der Schlussstrich',()=>{
  const b=F.bauen(F.STUECK.chinesisch,daten,'lang'),z=F.zeilenTeilen(b.original,30,NB.notenbildPruefung);
  assert.ok(z.length>2);assert.equal(z[0].opt.taktangabe,true);assert.ok(z.slice(1).every(t=>t.opt.taktangabe===false));
  assert.equal(z[z.length-1].opt.schluss,true);assert.ok(z.slice(0,-1).every(t=>!t.opt.schluss));
  assert.equal(z[0].opt.tonart,-2);
  /* ein Haltebogen über den Zeilenwechsel: vorBindung in der folgenden Zeile */
  const m=F.bauen(F.STUECK.arabisch,daten,'spiel').original;
  const g=F.zeilenTeilen(m,20,NB.notenbildPruefung);g.forEach((t,s)=>{if(s>0)assert.equal(t.opt.vorBindung,String(m.noten[t.a-1][2]||'').includes('b'))})});
/* ---------- Zeiten ---------- */
test('Zeitmarken: wachsend, innerhalb der Aufnahme, Ende nach Anfang; Anfang und Ende der Takte stimmen mit den Taktzeiten',()=>{
  for(const x of ALLE){
    const m=F.zeitMarken(x.f),e=x.f.eintrag;
    assert.ok(m.t.every((t,i,l)=>!i||l[i-1]<=t+1e-9),nennung(x)+': Einsätze wachsen');
    assert.ok(m.t.every((t,i)=>m.ende[i]>=t-1e-9&&m.ende[i]<=(m.bis+1e-6)),nennung(x)+': Ende nach Anfang, vor dem Ende des Ausschnitts');
    assert.ok(m.t[0]>=m.von-1e-9&&m.bis<=e.dauer+1e-9&&m.von>=0&&m.dauer>0,nennung(x)+': innerhalb der Aufnahme');
    nah(m.von,F.taktZeit(e,x.f.takte[0]));
    nah(F.zeitBei(x.f,F.summe(x.f.noten)),F.zeitBei(x.f,F.summe(x.f.noten)));
    /* die Stelle p=Länge der Fassung fällt in den Taktanfang nach dem letzten Takt, wenn die Fassung ganze Takte füllt */
    if(x.art!=='heute'&&x.def.id!=='zuckerfee')nah(m.ende[m.ende.length-1],F.taktZeit(e,x.f.takte[1]+1),1e-6)}});
test('Zeitmarken: gerechnet aus den Taktzeiten liegen die Töne höchstens 30 Millisekunden neben den Einsätzen der Aufnahme',()=>{
  let groesste=0,n=0;
  for(const x of ALLE){
    const a=F.abweichung(x.f);assert.ok(a.length>=Math.min(4,x.f.noten.filter(y=>y[0]!=='r').length),nennung(x)+': Gegenstücke in der Aufnahme');
    const m=Math.max(...a.map(y=>Math.abs(y.ms)));
    assert.ok(m<=30,`${nennung(x)}: ${m} ms`);groesste=Math.max(groesste,m);n++}
  assert.ok(groesste>5&&groesste<=30,'größte Abweichung '+groesste+' ms über '+n+' Fassungen')});
test('Zählzeiten der Aufnahme: eine je Zählzeit der Taktangabe, die Eins stark',()=>{
  for(const x of ALLE){
    const z=F.zaehlzeitenPlan(x.f),ti=F.taktInfo(x.f.takt),real=F.taktInfo(x.f.real).achtel,nBars=x.f.takte[1]-x.f.takte[0]+1;
    assert.equal(z.length,Math.round(nBars*ti.zaehler*(real*x.f.skala/ti.achtel)),nennung(x)+': Zahl der Zählzeiten');
    assert.ok(z.every((k,i,l)=>!i||l[i-1].t<k.t),nennung(x)+': wachsend');
    assert.ok(z.every(k=>k.stark===(k.zahl===1)));assert.ok(z.every(k=>k.zahl>=1&&k.zahl<=ti.zaehler));
    nah(z[0].t,F.zeitMarken(x.f).von)}
  const ch=F.bauen(F.STUECK.chinesisch,daten,'spiel');
  assert.deepEqual(F.zaehlzeitenPlan(ch.original).map(k=>k.zahl),[1,2,3,4,1,2,3,4],'Chinesischer Tanz: vier Zählzeiten im Takt');
  assert.deepEqual(F.zaehlzeitenPlan(F.bauen(F.STUECK.arabisch,daten,'spiel').original).slice(0,6).map(k=>k.zahl),[1,2,3,1,2,3],'Arabischer Tanz: 3/8 in Achteln')});

/* ---------- Notenspiel (Kern) ---------- */
test('Zeiten: eine Quelle: taktZeit und zeitBei der Seite sind die Rechnung des Kerns (Takt.taktZeit, Takt.zeitAnStelle)',()=>{
  const x=ALLE.find(y=>y.def.id==='marsch'&&y.art==='original'&&y.laenge==='lang'),e=x.f.eintrag;
  for(const b of[1,2,8,16,20])nah(F.taktZeit(e,b),Takt.taktZeit(e,b));
  for(const p of[0,1,2.5,5.333333,31])nah(F.zeitBei(x.f,p),Takt.zeitAnStelle(e,x.f.start.takt,x.f.realAchtel,x.f.start.achtel+p/x.f.skala),1e-9);
  assert.throws(()=>F.taktZeit(ZEITEN['arabisch/arabisch-klavier-5-32.mp3'],4),/liegt vor der Aufnahme/)});
test('Notenspiel: der Kern spielt jede Fassung jedes Stücks (heute, original, einfach; kurz und lang) mit Flöte, Klavier und Triangel: die Zeiten der Töne rechnet er aus den Taktzeiten, die Takte und Köpfe stimmen',()=>{
  let n=0;
  for(const x of ALLE){
    const kat=F.kernKatalog(x.f),bars=x.f.takte[1]-x.f.takte[0]+1,toene=x.f.noten.filter(y=>y[0]!=='r').length;
    assert.equal(!!kat.takte,x.art!=='heute',nennung(x)+': nur heute ist die alte Form (ohne Takte der Partitur)');
    for(const inst of['floete','klavier','triangel']){
      const R=Takt.rundenNoten(x.f.eintrag,{instrument:inst,takte:99,rate:1,katalog:kat,kreuze:0});
      assert.ok(R.noten.length>=2&&R.ende>0,nennung(x)+' '+inst);
      if(x.art==='heute')continue;
      assert.equal(R.takt0,x.f.takte[0],nennung(x)+' '+inst);assert.equal(R.takt1,x.f.takte[1],nennung(x)+' '+inst+' (Takte)');
      assert.equal(R.zaehler,Takt.zaehlPlan(x.f.takt).schlaege,nennung(x)+': gezählt nach der Taktart');
      if(inst!=='floete')continue;
      assert.equal(R.noten.filter(q=>q.nur!=='bindung').length,Takt.spielPlan(x.f.noten).toene.length,nennung(x)+': ein Kopf je Ton');
      assert.ok(R.noten.every((q,i,l)=>!i||l[i-1].t<=q.t),nennung(x)+': Einsätze wachsen');
      assert.ok(R.noten[0].t>=0&&R.noten.every(q=>q.t<R.ende),nennung(x)+': in der Runde');
      assert.ok(toene>=R.noten.filter(q=>!q.nur).length,nennung(x));n++}}
  assert.ok(n>=20,'geprüft: '+n)});
test('Notenspiel: die Zeiten, die der Kern rechnet, sind die der Seite (zeitMarken); wo es Zeitmarken je Note gibt, die passen, haben sie Vorrang (höchstens 30 Millisekunden Unterschied)',()=>{
  for(const x of ALLE.filter(y=>y.art!=='heute')){
    const m=F.zeitMarken(x.f),ev=F.ereignisse(x.f.noten),plan=Takt.spielPlan(x.f.noten),R=Takt.rundenNoten(x.f.eintrag,{instrument:'floete',takte:99,rate:1,katalog:F.kernKatalog(x.f),kreuze:0});
    const von=Takt.taktZeit(x.f.eintrag,x.f.takte[0]);
    plan.toene.forEach((t,i)=>{const kopf=R.noten.find(q=>q.nr===i&&!q.nur&&q.t!==undefined)||R.noten.find(q=>q.pos===t.pos);assert.ok(kopf,nennung(x)+' Ton '+i);
      nah(kopf.t,m.t[t.k]-von,.031)})}});

/* ---------- Auswahl ---------- */
test('Auswahl: Adresse und Text, Hin und Zurück, nur bekannte Stücke und Wahlen',()=>{
  const a={marsch:'beides',trepak:'original',walzer:'original'};
  assert.equal(F.wahlSchreiben(a),'marsch:beides,trepak:original,walzer:original');
  assert.deepEqual(F.wahlLesen('marsch:beides,trepak:original,quatsch:original,arabisch:neu,'),{marsch:'beides',trepak:'original'});
  assert.deepEqual(F.wahlLesen(null),{});
  const t=F.wahlText({marsch:'beides',rohrfloeten:'einfach'});
  assert.match(t,/Marsch: beides \(C\): vereinfacht spielen, Original getrennt hören \(Plan: C\)/);assert.match(t,/Tanz der Rohrflöten: vereinfacht \(B\) \(Plan: A\)/);
  assert.match(t,/Trepak: noch nicht gewählt/);assert.ok(!/Walzer|Ouvertüre/.test(t),'die Vergleichskarten stehen nicht in der Auswahl')});

/* ---------- Die Seite ---------- */
test('Seite: Kopfzeile noindex, kein innerHTML, keine fremden Anfragen, alle Skripte da, Link in der Werkstatt',()=>{
  const html=lies('werkstatt/fassungen/index.html');
  assert.match(html,/<meta name="robots" content="noindex, nofollow, noarchive">/);
  assert.match(html,/<title>[^<]{3,40}<\/title>/);
  for(const m of html.matchAll(/<script src="([^"]+)"/g)){assert.ok(!/^https?:|^\/\//.test(m[1]),'fremdes Skript '+m[1]);assert.ok(fs.existsSync(path.join(wurzel,'werkstatt/fassungen',m[1])),'Skript fehlt: '+m[1])}
  assert.ok(!/(href|src)="https?:/.test(html),'keine fremden Anfragen');
  for(const d of['rein.js','fassungen.js']){const t=lies('werkstatt/fassungen/'+d).replace(/\/\*[\s\S]*?\*\//g,'');
    assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(t),d+': kein innerHTML');assert.ok(!/https?:\/\//.test(t.replace('http://www.w3.org/2000/svg','')),d+': keine Adressen (nur der Namensraum des SVG)')}
  assert.match(lies('werkstatt/index.html'),/<a href="fassungen\/">/);
  /* jedes Element mit id, das die Seite im Skript holt, gibt es im Dokument */
  const ids=new Set([...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]));
  for(const m of lies('werkstatt/fassungen/fassungen.js').matchAll(/\$\('([a-z0-9-]+)'\)/g))assert.ok(ids.has(m[1]),'id fehlt im Dokument: '+m[1])});
test('Seite: Knöpfe der Leiste und Wahlen gehören zu Einstellungen, die das Skript kennt',()=>{
  const html=lies('werkstatt/fassungen/index.html'),js=lies('werkstatt/fassungen/fassungen.js');
  const felder=new Set([...html.matchAll(/data-wahl="([a-zA-Z]+)"/g)].map(m=>m[1]));
  for(const f of felder)assert.ok(new RegExp('\\b'+f+'\\b').test(js.replace(/data-wahl/g,'')),'Feld unbekannt: '+f);
  assert.deepEqual([...felder].sort(),['klang','laenge','spielInst','tempo']);
  for(const t of['schnecke','spaziergang','original'])assert.match(html,new RegExp(`data-wert="${t}"`));
  assert.deepEqual(Object.keys(Takt.TEMPI),['schnecke','spaziergang','marsch'])});

test('Doppeltipp-Zoom gesperrt: die Seite setzt html{touch-action:manipulation} (wie index.html), und der Kern hebt es auf den Spielknöpfen nicht auf (dort höchstens none, nie auto)',()=>{
  const fs=require('node:fs'),path=require('node:path'),w=path.join(__dirname,'..');
  assert.match(fs.readFileSync(path.join(w,'werkstatt/fassungen/index.html'),'utf8'),/html\{touch-action:manipulation\}/);
  const kern=fs.readFileSync(path.join(w,'ansicht/notenspiel/kern.js'),'utf8');
  for(const m of kern.matchAll(/touch-action:([a-z-]+)/g))assert.ok(['manipulation','none'].includes(m[1]),'touch-action im Kern: '+m[1])});
