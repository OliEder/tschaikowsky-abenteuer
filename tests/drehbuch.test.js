/* Drehbuch (tools/drehbuch.js). Hart geprüft wird nur, was nie passieren darf, damit neue Felder in den Daten keinen Strang blockieren:
   Der Generator bricht nicht ab; jede gesprochene Zeile der Daten steht im Drehbuch (an ihrem Platz oder unter „Noch nicht beschrieben“);
   keine „undefined“ oder „[object“; die Ausgabe ist wiederholbar; unbekannte Felder werden als Warnung gemeldet statt verschwiegen.
   Ob alles beschrieben ist (0 Warnungen, 0 Zeilen unter „Noch nicht beschrieben“), prüft die Integration mit node tools/drehbuch.js --pruefen --streng.
   Die Tests erzeugen das Drehbuch im Speicher und schreiben nichts ins Projekt. */
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const DB=require('../tools/drehbuch.js'),WELT=require('../welt.js'),DATEN=require('../raeume.js');
const wurzel=path.join(__dirname,'..');
const lauf=(zusatz={})=>DB.erzeuge({quelle:wurzel,stand:'Test',...zusatz});
const E=lauf();
const ZEILE=/^([A-Z][A-Z0-9]?)\|([\s\S]+)$/;
/* eigene Suche: alle gesprochenen Zeilen („X|…“) in allen Exporten von raeume.js, unabhängig vom Generator */
function zeilenDerDaten(D){
  const aus=[],gesehen=new Set();
  const gehe=x=>{if(typeof x==='string'){if(ZEILE.test(x))aus.push(x);return}
    if(x&&typeof x==='object'){if(gesehen.has(x)&&!Array.isArray(x))return;gesehen.add(x);for(const v of Object.values(x))gehe(v)}};
  for(const v of Object.values(D))gehe(v);
  return aus}
const text=z=>z.slice(z.indexOf('|')+1);
/* der Teil des Markdowns außerhalb von „Noch nicht beschrieben“ */
const ausserhalb=md=>{const a=md.indexOf('## Noch nicht beschrieben'),b=md.indexOf('## Zahlen und Stand');return a>0&&b>a?md.slice(0,a)+md.slice(b):md};

test('der Generator bricht mit den Daten des Projekts nicht ab und meldet seine Zahlen',t=>{
  assert.ok(E.md.length>1000&&E.html.length>1000);
  assert.ok(Array.isArray(E.warnungen));
  t.diagnostic(E.warnungen.length+' Warnungen, '+E.zahlen.ohneBeschreibung+' Zeilen noch nicht beschrieben (streng prüft: node tools/drehbuch.js --pruefen --streng)');
});

test('jede gesprochene Zeile der Daten steht im Drehbuch (Markdown und HTML), an ihrem Platz oder unter „Noch nicht beschrieben“',()=>{
  const daten=zeilenDerDaten(DATEN);
  assert.ok(daten.length>100,'zu wenige Zeilen gefunden: '+daten.length);
  for(const z of daten){
    assert.ok(E.md.includes(DB.mdEsc(text(z))),'fehlt im Markdown: '+z);
    assert.ok(E.html.includes(DB.esc(text(z))),'fehlt im HTML: '+z)}
  // auch die Zeilen, die die Regeln selbst kennen (welt.js), stehen darin
  for(const r of Object.values(DATEN.RAEUME))for(const o of r.orte||[])for(const z of WELT.zeilenVon(o))assert.ok(E.md.includes(DB.mdEsc(text(z))),'fehlt: '+z);
  assert.equal(E.zahlen.stellenDrehbuch,E.zahlen.stellenDaten,'jede Stelle ist abgedeckt');
  assert.equal(new Set(E.zeilen.map(z=>z.id)).size,E.zeilen.length,'Kennungen sind eindeutig');
});

test('kein „undefined“ und kein „[object“ in der Ausgabe; „NaN“ und „(nicht vorhanden)“ höchstens unter „Noch nicht beschrieben“',()=>{
  for(const[name,s]of[['md',E.md],['html',E.html]])for(const w of['undefined','[object'])assert.ok(!s.includes(w),name+' enthält '+w);
  for(const w of['NaN','(nicht vorhanden)'])assert.ok(!ausserhalb(E.md).includes(w),'md enthält '+w);
});

test('Grundgerüst: Warnhinweis, noindex, Stand, keine fremden Anfragen, Bilder neben der Seite',()=>{
  assert.match(E.md,/Achtung, verrät alle Lösungen\./);
  assert.match(E.html,/<meta name="robots" content="noindex">/);
  for(const h of['## Räume','## Noch nicht beschrieben','## Zahlen und Stand'])assert.ok(E.md.includes(h),h);
  assert.ok((E.md.match(/^Stand der Daten: Test$/gm)||[]).length>=1);
  assert.ok(!/(src|href)="(https?:)?\/\//.test(E.html),'keine Adressen außerhalb');
  for(const b of E.bilder)assert.ok(E.html.includes('src="drehbuch-bilder/'+b.ziel+'"'),b.ziel);
});

test('unbekanntes Feld, unbekannte Ort-Art, unbekannter Export und neues Sprecherkürzel: kein Abbruch, Warnung, Zeilen unter „Noch nicht beschrieben“',()=>{
  const R=JSON.parse(JSON.stringify(DATEN.RAEUME)),raeume=Object.keys(R),r0=R[raeume[0]],r1=R[raeume[1]||raeume[0]];
  r0.orte[0].glitzer={farbe:'gold'};
  r0.orte.push({id:'zauberstab',art:'zauber',x:10,y:10,cap:'Zauberstab',lines:['P|Ein Satz an einem neuen Ort.']});
  r1.orte[0].neueZeilen=['E|Ein Satz in einem neuen Feld.'];
  r1.orte[0].lines=[...(Array.isArray(r1.orte[0].lines)?r1.orte[0].lines:[]),'XQ|Ein neuer Sprecher.'];
  const e=lauf({daten:{...DATEN,RAEUME:R,NEU:{saetze:['T|Ein Satz aus einem neuen Export.']}},welt:WELT});
  const rest=e.md.slice(e.md.indexOf('## Noch nicht beschrieben'));
  for(const s of['glitzer','zauber','neueZeilen','NEU'])assert.ok(rest.includes(s),s);
  for(const s of['Ein Satz an einem neuen Ort.','Ein Satz in einem neuen Feld.','Ein Satz aus einem neuen Export.','Ein neuer Sprecher.'])assert.ok(e.md.includes(s),s);
  assert.equal(e.zahlen.stellenDrehbuch,e.zahlen.stellenDaten,'auch die neuen Zeilen zählen');
  assert.ok(e.zahlen.ohneBeschreibung>=e.zahlen.ohneBeschreibung&&e.zahlen.ohneBeschreibung>E.zahlen.ohneBeschreibung);
  for(const w of[/glitzer/,/zauber/,/neueZeilen/,/NEU/,/Sprecherkürzel „XQ“/])assert.ok(e.warnungen.some(x=>w.test(x)),String(w));
  assert.ok(e.warnungen.length>E.warnungen.length);
});

test('fehlende Teile (fast leere Daten) brechen nicht ab',()=>{
  const e=lauf({daten:{RAEUME:{leer:{titel:'Leer',orte:[{art:'ansehen'}]}}},welt:WELT});
  assert.match(e.md,/## Räume/);
  for(const w of['undefined','[object'])assert.ok(!e.md.includes(w),w);
});

test('wiederholbar: gleiche Daten ergeben dieselbe Ausgabe; ein anderer Stand ändert nur die Standzeilen',()=>{
  const a=lauf(),b=lauf({stand:'Commit abc1234 vom 2026-12-31'});
  assert.equal(a.md,E.md);assert.equal(a.html,E.html);
  assert.notEqual(b.md,E.md);
  assert.equal(DB.ohneStand(b.md),DB.ohneStand(E.md));
  assert.equal(DB.ohneStand(b.html),DB.ohneStand(E.html));
});

test('„Texte der Bedienung“ liest ansicht.js, zählt nicht zu den Zeilen der Daten und bricht ohne Datei nicht ab',()=>{
  const ohne=lauf({ansicht:path.join(__dirname,'gibt-es-nicht.js')});
  assert.equal(ohne.zahlen.stellenDaten,E.zahlen.stellenDaten);
  assert.equal(ohne.zeilen.length,E.zeilen.length,'Texte der Bedienung bekommen keine Kennung');
  const tmp=path.join(os.tmpdir(),'drehbuch-ansicht-test-'+process.pid+'.js');
  fs.writeFileSync(tmp,"const a='P|Ein Satz der Bedienung.';\nconst b=`<button>Weiter spielen</button>`;\nthrow new Error('Interner Fehler hier');\n");
  try{const e=lauf({ansicht:tmp});
    assert.ok(e.md.includes('Ein Satz der Bedienung.'));
    assert.ok(e.md.includes('Weiter spielen'));
    assert.ok(!e.md.includes('Interner Fehler'));
    assert.equal(e.zahlen.stellenDaten,E.zahlen.stellenDaten)}
  finally{fs.rmSync(tmp,{force:true})}
});
