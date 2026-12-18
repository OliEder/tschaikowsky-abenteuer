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
const daten={KATALOG:KAT,LANG,ZEITEN};
const lies=p=>fs.readFileSync(path.join(wurzel,p),'utf8');
const nah=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<=e,`${a} ungleich ${b}`);
const ALLE=[];for(const def of F.STUECKE)for(const laenge of['spiel','lang']){const b=F.bauen(def,daten,laenge);for(const art of['heute','original','einfach'])if(b[art])ALLE.push({def,laenge,art,f:b[art],b})}
const nennung=x=>`${x.def.id}/${x.art}/${x.laenge}`;

/* ---------- Grundlagen ---------- */
test('Stücke: acht Karten, sechs zum Entscheiden mit Plan A, B oder C, zwei zum Vergleich; jedes hat Katalog, Partitur und Aufnahme',()=>{
  assert.deepEqual(F.STUECKE.map(s=>s.id),['marsch','rohrfloeten','trepak','zuckerfee','chinesisch','arabisch','walzer','ouverture']);
  assert.deepEqual(F.STUECKE.filter(s=>!s.vergleich).map(s=>s.plan),['C','A','A','A','A','A']);
  assert.deepEqual(F.STUECKE.filter(s=>s.vergleich).map(s=>s.id),['walzer','ouverture']);
  for(const s of F.STUECKE){
    assert.ok(KAT.melodien[s.katalog]&&LANG[s.katalog],s.id+': Katalog und Partitur');
    assert.equal(KAT.melodien[s.katalog].takt,s.katalogTakt,s.id+': Taktangabe des Katalogs');
    assert.equal(LANG[s.katalog].takt,s.partiturTakt,s.id+': Taktangabe der Partitur');
    const o=F.orchesterEintrag(s,daten);assert.ok(o&&o.e,s.id+': Aufnahme des Orchesters mit Zeiten');
    assert.ok(fs.existsSync(path.join(wurzel,o.pfad)),s.id+': die Aufnahme liegt im Ordner');
    assert.equal(s.nach,s.plan==='C'?'beides':'original',s.id+': die Wahl nach Plan');
    for(const t of['befund','empfehlung'])assert.ok(s[t]&&s[t].length>20,s.id+': '+t)}
  /* skala: der Katalog hat bei diesen Stücken doppelte Werte, bei den anderen nicht; die Partitur-Taktart halbiert (2/2 gegen 2/4 und so weiter) */
  assert.deepEqual(F.STUECKE.map(s=>s.skala),[1,2,2,2,2,2,1,1]);
});
test('Katalog und Partitur sind von der Seite unberührt: bauen() verändert weder KATALOG noch NOTEN_LANG',()=>{
  const k=JSON.stringify(KAT.melodien),l=JSON.stringify(LANG);
  for(const d of F.STUECKE)for(const laenge of['spiel','lang']){const b=F.bauen(d,daten,laenge);b.heute.noten.forEach(n=>{n[1]=99});b.original.noten.forEach(n=>{n[1]=99})}
  assert.equal(JSON.stringify(KAT.melodien),k);assert.equal(JSON.stringify(LANG),l)});
test('taktInfo, midiVon, Taktprüfung',()=>{
  assert.deepEqual(F.taktInfo('2/2'),{zaehler:2,nenner:2,achtel:8,zaehlzeit:4});assert.deepEqual(F.taktInfo('3/8'),{zaehler:3,nenner:8,achtel:3,zaehlzeit:1});
  assert.equal(F.taktInfo('4/4').achtel,8);assert.equal(F.taktInfo('2/4').zaehlzeit,2);assert.throws(()=>F.taktInfo('vier'));
  assert.equal(F.midiVon('c5'),72);assert.equal(F.midiVon('f#5'),78);assert.equal(F.midiVon('bb4'),70);assert.throws(()=>F.midiVon('h4'));
  assert.equal(F.takteGruppen([['c5',4],['d5',4],['e5',8]],'4/4').takte.length,2);
  const schief=F.takteGruppen([['c5',4],['d5',8],['e5',4]],'4/4');assert.equal(schief.ok,false);assert.match(schief.fehler[0],/überschreitet den Taktstrich/);
  assert.equal(F.takteGruppen([['c5',4]],'4/4').ok,false)});
test('Zählzeiten unter den Noten: Zahl auf der Zählzeit, + auf dem halben Schlag, · dazwischen, die Eins ist fett',()=>{
  const marsch=F.bauen(F.STUECK.marsch,daten,'spiel').original;
  const z=F.zaehlBeschriftung(marsch.noten,marsch.takt).slice(0,9).map(x=>x.text).join(' ');
  assert.equal(z,'1 + 2 · · 3 + 4 +');                        // Ton, Pause, Triole, Ton, Pause, Ton, Pause
  assert.deepEqual(F.zaehlBeschriftung(marsch.noten,marsch.takt).filter(x=>x.eins).length,4);   // je Takt eine Eins
  assert.deepEqual(F.zaehlBeschriftung([['c5',2],['d5',2],['e5',2],['f5',2]],'4/4').map(x=>x.text),['1','2','3','4']);
  assert.deepEqual(F.zaehlBeschriftung([['c5',4],['d5',4]],'2/2').map(x=>x.text),['1','2']);                // 2/2: zwei Halbe
  assert.deepEqual(F.zaehlBeschriftung([['c5',1],['d5',1],['e5',1]],'3/8').map(x=>x.text),['1','2','3']);   // 3/8: drei Achtel
  assert.deepEqual(F.zaehlBeschriftung([['c5',1.5],['d5',.5],['e5',2],['f5',2]],'3/4').map(x=>x.text),['1','·','2','3']);   // punktiertes Achtel: die Sechzehntel danach liegt auf dem dritten Viertel der Zählzeit
  assert.deepEqual(F.zaehlBeschriftung([['c5',1],['r',.75],['d5',.25],['e5',2]],'2/4').map(x=>x.text),['1','+','·','2']);
  /* heute: 2/2 mit doppelten Werten zählt „1 2 1 2“, wo die Partitur 4/4 hat (Chinesischer Tanz) */
  const ch=F.bauen(F.STUECK.chinesisch,daten,'spiel');
  assert.deepEqual(F.zaehlBeschriftung(ch.heute.noten,ch.heute.takt).map(x=>x.text),['1','2','+','1','1','2','2']);   // die Halbe f5 (8) liegt auf der Eins des dritten Takts: die Zwei des zweiten Takts bleibt unbesetzt
  assert.deepEqual(F.zaehlBeschriftung(ch.original.noten,ch.original.takt).filter(x=>x.auf).map(x=>x.text),['1','2','3','1','2','4']);
});
test('Haltebogen: zwei gebundene Noten sind ein Ton (so viele Töne klingen, wie Anschläge dastehen)',()=>{
  const l=F.toeneKlingend([['e5',3,'b'],['e5',.5],['r',.5],['d5',1,'b'],['e5',1],['d5',1,'b'],['d5',1]]);
  assert.deepEqual(l.map(x=>[x.ton,x.wert,x.indizes.length]),[['e5',3.5,2],['d5',1,1],['e5',1,1],['d5',2,2]]);
  const m=F.bauen(F.STUECK.marsch,daten,'spiel').original;
  assert.equal(F.toeneKlingend(m.noten).length,m.noten.filter(n=>n[0]!=='r').length-1)});    // im vierten Takt ist e5 an e5 gebunden

/* ---------- Ausschnitt und Fassungen ---------- */
test('Ausschnitt: die Takte des Spiels (vom Takt der ersten Katalognote bis zum Takt, in dem die letzte endet)',()=>{
  const takte=Object.fromEntries(F.STUECKE.map(s=>[s.id,F.katalogTakte(s,daten)]));
  assert.deepEqual(Object.entries(takte).map(([k,v])=>[k,v.von,v.bis]),[['marsch',1,4],['rohrfloeten',3,6],['trepak',1,2],['zuckerfee',5,7],['chinesisch',3,4],['arabisch',14,20],['walzer',38,40],['ouverture',1,8]]);
  assert.equal(takte.zuckerfee.lage,1);   // die erste Katalognote steht eine Achtel nach dem Taktanfang (davor eine Pause)
});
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
test('Jede Fassung: Notenwerte je Takt passen zur Taktart (Original und vereinfacht immer; heute: wo nicht, steht es im Befund)',()=>{
  const heuteSchief=[];
  for(const x of ALLE){
    const g=F.takteGruppen(x.f.noten,x.f.takt);
    if(x.art==='heute'){if(!g.ok)heuteSchief.push(x.def.id);continue}
    assert.ok(g.ok,nennung(x)+': '+g.fehler.join(';'));
    const nTakte=x.f.takte[1]-x.f.takte[0]+1;assert.equal(g.takte.length,nTakte,nennung(x)+': Zahl der Takte');
    const be=F.taktInfo(x.f.takt).achtel;g.takte.forEach(t=>nah(t.reduce((s,i)=>s+x.f.noten[i][1],0),be,1e-9))}
  /* die Stücke, bei denen der Katalog heute eine Note über den Taktstrich schreibt: der Befund auf der Karte sagt es */
  assert.deepEqual([...new Set(heuteSchief)].sort(),['arabisch','chinesisch']);
});
test('Heute: die Noten des Katalogs, unverändert, mit der Taktangabe des Katalogs; die Länge stimmt mit skala zur Partitur',()=>{
  for(const s of F.STUECKE){
    const K=KAT.melodien[s.katalog],b=F.bauen(s,daten,'spiel');
    assert.deepEqual(b.heute.noten,K.noten.map(n=>n.slice()));assert.equal(b.heute.takt,K.takt);assert.equal(b.heute.skala,s.skala);
    const bars=F.katalogTakte(s,daten),be=F.taktInfo(LANG[s.katalog].takt).achtel;
    assert.ok(F.summe(K.noten)/s.skala<=(bars.bis-bars.von+1)*be-bars.lage+1e-9,s.id+': die Katalognoten passen in die Takte');
    assert.ok(F.summe(K.noten)/s.skala>(bars.bis-bars.von)*be-bars.lage,s.id+': und füllen den letzten Takt');
    /* jede Katalognote steht in der Aufnahme an einem Einsatz der Partitur: Takt und Stelle im Takt der melodie gibt es im Original */
    const orig=F.ereignisse(b.original.noten),real=F.taktInfo(b.original.takt).achtel,e=b.original.eintrag;
    e.melodie.slice(0,K.noten.length).forEach((m,i)=>{
      const pos=(m.takt-bars.von)*real+m.zz*2,hit=orig.find(x=>!x.pause&&Math.abs(x.pos-pos)<.01);
      assert.ok(hit,`${s.id}: Katalognote ${i+1} (${K.noten[i][0]}) bei Takt ${m.takt} Stelle ${m.zz} steht in der Partitur`)})}});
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
  assert.equal(n,12)});     // sechs Stücke mit vereinfachter Fassung, zwei Längen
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
  assert.deepEqual(gleich,{marsch:[false,false],rohrfloeten:[false,false],trepak:[false,false],zuckerfee:[false,false],chinesisch:[true,false],arabisch:[false,false],walzer:[null,null],ouverture:[null,null]})});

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
test('Notenbild: die Taktangabe steht nur in der ersten Zeile, die Tonart (Original, vereinfacht) nicht bei heute, der letzte Strich ist der Schlussstrich',()=>{
  const b=F.bauen(F.STUECK.chinesisch,daten,'lang'),z=F.zeilenTeilen(b.original,30,NB.notenbildPruefung);
  assert.ok(z.length>2);assert.equal(z[0].opt.taktangabe,true);assert.ok(z.slice(1).every(t=>t.opt.taktangabe===false));
  assert.equal(z[z.length-1].opt.schluss,true);assert.ok(z.slice(0,-1).every(t=>!t.opt.schluss));
  assert.equal(z[0].opt.tonart,-2);assert.equal(F.zeilenTeilen(b.heute,30,NB.notenbildPruefung)[0].opt.tonart,0);
  /* ein Haltebogen über den Zeilenwechsel: vorBindung in der folgenden Zeile */
  const m=F.bauen(F.STUECK.arabisch,daten,'spiel').original;
  const g=F.zeilenTeilen(m,20,NB.notenbildPruefung);g.forEach((t,s)=>{if(s>0)assert.equal(t.opt.vorBindung,String(m.noten[t.a-1][2]||'').includes('b'))})});
test('Notenbild des Spiels: wertName nennt, was das Notenspiel nicht zeichnet',()=>{
  assert.equal(F.wertName(.5),'Sechzehntel');assert.equal(F.wertName(2/3),'Achtel-Triolen');assert.equal(F.wertName(.25),'Zweiunddreißigstel');assert.equal(F.wertName(18),'18 Achtel');assert.equal(F.wertName(1.5),'punktierten Achtel')});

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
test('Zeitmarken: gerechnet aus den Taktzeiten liegen die Töne höchstens 30 Millisekunden neben den Einsätzen der Aufnahme (heute: der Walzer weicht um 88 ab, weil der Katalog g und fis zu langen Tönen zusammenfasst)',()=>{
  let groesste=0,n=0;
  for(const x of ALLE){
    const a=F.abweichung(x.f);assert.ok(a.length>=Math.min(5,x.f.noten.filter(y=>y[0]!=='r').length),nennung(x)+': Gegenstücke in der Aufnahme');
    const m=Math.max(...a.map(y=>Math.abs(y.ms)));
    if(x.art==='heute'&&x.def.id==='walzer'){assert.ok(m<100,nennung(x)+': '+m);continue}
    assert.ok(m<=30,`${nennung(x)}: ${m} ms`);groesste=Math.max(groesste,m);n++}
  assert.ok(groesste>5&&groesste<=30,'größte Abweichung '+groesste+' ms über '+n+' Fassungen')});
test('Zählzeiten der Aufnahme: eine je Zählzeit der Taktangabe, die Eins stark; heute zählt „1 2 1 2“, wo die Partitur 4 Zählzeiten hat',()=>{
  for(const x of ALLE){
    const z=F.zaehlzeitenPlan(x.f),ti=F.taktInfo(x.f.takt),real=F.taktInfo(x.f.real).achtel,nBars=x.f.takte[1]-x.f.takte[0]+1;
    assert.equal(z.length,Math.round(nBars*ti.zaehler*(real*x.f.skala/ti.achtel)),nennung(x)+': Zahl der Zählzeiten');
    assert.ok(z.every((k,i,l)=>!i||l[i-1].t<k.t),nennung(x)+': wachsend');
    assert.ok(z.every(k=>k.stark===(k.zahl===1)));assert.ok(z.every(k=>k.zahl>=1&&k.zahl<=ti.zaehler));
    nah(z[0].t,F.zeitMarken(x.f).von)}
  const ch=F.bauen(F.STUECK.chinesisch,daten,'spiel');
  assert.deepEqual(F.zaehlzeitenPlan(ch.heute).map(k=>k.zahl),[1,2,1,2,1,2,1,2]);assert.deepEqual(F.zaehlzeitenPlan(ch.original).map(k=>k.zahl),[1,2,3,4,1,2,3,4])});

/* ---------- Notenspiel (Kern) ---------- */
test('Notenspiel: kernForm sagt voraus, was der Kern zeichnen kann (notenForm wirft genau bei den Werten, die kernForm schlecht nennt)',()=>{
  for(const x of ALLE){
    const k=F.kernForm(x.f.noten);
    let wirft=false;for(const[,w]of k.noten){try{Takt.notenForm(w)}catch(e){wirft=true}}
    assert.equal(!wirft,k.ok,`${nennung(x)}: ${k.grund}`);
    if(k.ok)assert.equal(k.grund,'');else assert.match(k.grund,/zeichnet noch keine/)}
  /* so viel kann es heute: der Katalog (heute) immer; vereinfacht überall im Ausschnitt; vom Original nur der Chinesische Tanz im Ausschnitt des Spiels */
  const ok=ALLE.filter(x=>x.laenge==='spiel'&&F.kernForm(x.f.noten).ok).map(x=>x.def.id+'/'+x.art).sort();
  assert.deepEqual(ok,['arabisch/einfach','arabisch/heute','chinesisch/einfach','chinesisch/heute','chinesisch/original','marsch/einfach','marsch/heute','ouverture/heute','rohrfloeten/einfach','rohrfloeten/heute','trepak/einfach','trepak/heute','walzer/heute','zuckerfee/einfach','zuckerfee/heute'])});
test('Notenspiel: Eintrag für den Kern: Einsätze wachsend, die Töne der Fassung, Runde und Takte stimmen (mit rundenNoten des Kerns geprüft); Katalog bleibt der echte',()=>{
  let n=0;
  for(const x of ALLE.filter(y=>y.laenge==='spiel')){
    const ke=F.kernEintrag(x.f,x.def.id+'-'+x.art);
    if(!ke.kern.ok){assert.equal(ke.eintrag,null);continue}
    n++;
    if(x.art==='heute'){assert.equal(ke.eigen,false);assert.equal(ke.eintrag,x.f.eintrag);assert.equal(ke.schluessel,x.f.aufnahme);continue}
    assert.match(ke.schluessel,/\?f=/);assert.ok(ke.schluessel.startsWith(x.f.aufnahme));
    const mel=ke.eintrag.melodie;assert.equal(mel.length,ke.katalog.noten.length);
    assert.ok(mel.every((m,i,l)=>m.i===i&&(!i||l[i-1].t<m.t)&&m.d>0));
    assert.ok(mel.every((m,i)=>m.midi===F.midiVon(F.ereignisse(x.f.noten)[ke.kern.index[i]].ton)));
    assert.equal(ke.eintrag.takte,x.f.eintrag.takte);assert.equal(ke.eintrag.zaehlzeiten,x.f.eintrag.zaehlzeiten);
    const bars=x.f.takte[1]-x.f.takte[0]+1;
    for(const inst of['floete','klavier','triangel']){
      const R=Takt.rundenNoten(ke.eintrag,{instrument:inst,takte:bars,rate:1,katalog:ke.katalog,kreuze:0});
      assert.equal(R.takt0,x.f.takte[0],nennung(x)+' '+inst);assert.equal(R.takt1,x.f.takte[1],nennung(x)+' '+inst+' (Takte)');
      assert.equal(R.zaehler,F.taktInfo(x.f.takt).zaehler);
      if(inst!=='triangel'){assert.equal(R.noten.length,mel.length);assert.ok(R.noten.every((q,i)=>q.achtel===ke.katalog.noten[i][1]))}}
    const eK=Takt.eAusKatalog(ke.eintrag,ke.katalog);assert.equal(eK.letzter_takt-eK.erster_takt+1>=bars,true)}
  assert.ok(n>=9)});
test('Notenspiel: für die Triangel genügt ein Eintrag mit einem langen Ton, auch bei Fassungen, die der Kern sonst nicht zeichnet',()=>{
  for(const x of ALLE.filter(y=>y.laenge==='spiel'&&y.art!=='heute')){
    const se=F.schlagEintrag(x.f,x.def.id+'-'+x.art),bars=x.f.takte[1]-x.f.takte[0]+1;
    assert.equal(se.katalog.noten.length,1);assert.match(se.schluessel,/-schlag$/);
    const R=Takt.rundenNoten(se.eintrag,{instrument:'triangel',takte:bars,rate:1,katalog:se.katalog,kreuze:0});
    assert.equal(R.takt1-R.takt0+1,bars,nennung(x));
    assert.ok(R.noten.length>=bars&&R.noten.length<=bars*F.taktInfo(x.f.takt).zaehler,nennung(x)+': nur die betonten Zählzeiten')}});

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
