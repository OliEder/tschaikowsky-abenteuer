/* Drehbuch (tools/drehbuch.js): Jede gesprochene Zeile der Daten steht darin, nichts Kaputtes, neue Felder brechen nicht ab, die Ausgabe ist wiederholbar.
   Die Tests erzeugen das Drehbuch im Speicher und schreiben nichts. Ob docs/drehbuch.* zum Stand passt, prüft node tools/drehbuch.js --pruefen. */
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const DB=require('../tools/drehbuch.js'),WELT=require('../welt.js'),DATEN=require('../raeume.js');
const wurzel=path.join(__dirname,'..');
const lauf=(zusatz={})=>DB.erzeuge({quelle:wurzel,stand:'Test',...zusatz});
const E=lauf();
/* gesprochene Zeilen der Daten über die Funktionen der Regeln (wie tests/vertonung.test.js), je Stelle einmal */
function zeilenDerDaten(D){
  const aus=[];
  for(const r of Object.values(D.RAEUME))for(const o of r.orte)aus.push(...WELT.zeilenVon(o));
  for(const k of D.KOMBI)aus.push(...WELT.zeilenKombi(k));
  aus.push(...WELT.zeilenLeer(D.LEER),...D.PIP_WARTE,...D.KARTE_DRINNEN);
  for(const g of Object.values(D.GEGENSTAENDE))aus.push(...(Array.isArray(g.ansehen)?g.ansehen:[]));
  return aus}
const text=z=>z.slice(z.indexOf('|')+1);
/* Teil des Markdowns außerhalb des Abschnitts „Noch nicht beschrieben“ */
const ausserhalb=md=>{const a=md.indexOf('## Noch nicht beschrieben'),b=md.indexOf('## Zahlen und Stand');assert.ok(a>0&&b>a,'Abschnitte fehlen');return md.slice(0,a)+md.slice(b)};

test('jede gesprochene Zeile der Daten steht im Drehbuch (Markdown und HTML), mit Kennung',()=>{
  const daten=zeilenDerDaten(DATEN);
  assert.ok(daten.length>200,'zu wenige Zeilen gefunden: '+daten.length);
  for(const z of daten){
    assert.ok(E.md.includes(DB.mdEsc(text(z))),'fehlt im Markdown: '+z);
    assert.ok(E.html.includes(DB.esc(text(z))),'fehlt im HTML: '+z)}
  for(const z of E.zeilen)assert.match(z.id,/^[A-Z][A-Za-z0-9_-]*-\d{2,}$/,'Kennung: '+z.id);
  assert.equal(new Set(E.zeilen.map(z=>z.id)).size,E.zeilen.length,'Kennungen sind eindeutig');
});

test('Zählung: Stellen in den Daten gleich Stellen im Drehbuch, nichts unter „Noch nicht beschrieben“, keine Warnung',()=>{
  const n=zeilenDerDaten(DATEN).length;
  assert.equal(E.zahlen.stellenDaten,n,'die Suche in den Daten findet so viele Stellen wie welt.js');
  assert.equal(E.zahlen.stellenDrehbuch,n);
  assert.equal(E.zahlen.ohneBeschreibung,0);
  assert.deepEqual(E.unbeschrieben.felder.map(f=>f.pfad),[]);
  assert.deepEqual(E.warnungen,[]);
  assert.deepEqual(E.zahlen.gegenprobe,{stellen:n,fehlen:0});
});

test('kein „undefined“, „[object“, „NaN“ oder „(nicht vorhanden)“ außerhalb von „Noch nicht beschrieben“',()=>{
  for(const[name,s]of[['md',ausserhalb(E.md)],['html',E.html.slice(0,E.html.indexOf('id="unbeschrieben"'))+E.html.slice(E.html.indexOf('id="zahlen"'))]])
    for(const w of['undefined','[object','NaN','(nicht vorhanden)'])assert.ok(!s.includes(w),name+' enthält '+w);
});

test('Aufbau: Warnhinweis, noindex, Überblick, Räume, Notizbuch, Gegenstände, Karte, Merkzeichen, Zahlen; keine fremden Anfragen',()=>{
  assert.match(E.md,/Achtung, verrät alle Lösungen\./);
  assert.match(E.html,/<meta name="robots" content="noindex">/);
  assert.match(E.html,/Achtung, verrät alle Lösungen\./);
  let vorher=-1;
  for(const h of['## Überblick','## Räume','## Blätter zusammensetzen','## Notizbuch','## Gegenstände','## Stadtkarte','## Merkzeichen','## Noch nicht beschrieben','## Zahlen und Stand']){
    const i=E.md.indexOf(h);assert.ok(i>vorher,h);vorher=i}
  for(const r of Object.values(DATEN.RAEUME))assert.ok(E.md.includes('### '+r.titel),r.titel);
  assert.equal((E.md.match(/^Stand der Daten: Test$/gm)||[]).length,2);
  assert.ok(!/(src|href)="(https?:)?\/\//.test(E.html),'keine Adressen außerhalb');
  for(const b of E.bilder){assert.match(b.ziel,/^[a-z0-9-]+\.jpg$/);assert.ok(E.html.includes('src="drehbuch-bilder/'+b.ziel+'"'))}
  // Merkzeichen aus dem Zehn-Uhr-Tor und der Anlaufstelle haben eine Beschreibung in Worten
  for(const f of['zehn_uhr','tsch_blatt1','blatt_ganz','blatt1_benannt'])assert.match(E.md,new RegExp('\\| `'+f+'` \\| [A-ZÄÖÜ][^|]*\\|'),f);
  assert.ok(!E.md.includes('Noch ohne Beschreibung im Drehbuch'));
});

test('unbekanntes Feld, unbekannte Ort-Art, unbekannter Export und neues Sprecherkürzel brechen nicht ab und stehen unter „Noch nicht beschrieben“',()=>{
  const R=JSON.parse(JSON.stringify(DATEN.RAEUME));
  R.markt.orte[0].glitzer={farbe:'gold'};
  R.markt.orte.push({id:'zauberstab',art:'zauber',x:10,y:10,cap:'Zauberstab',lines:['P|Ein Satz an einem neuen Ort.']});
  R.markt.orte[1].neueZeilen=['E|Ein Satz in einem neuen Feld.'];
  R.buero.orte[0].sonst.push(['Z|Ein neuer Sprecher.']);
  const e=lauf({daten:{...DATEN,RAEUME:R,NEU:{saetze:['T|Ein Satz aus einem neuen Export.']}},welt:WELT});
  const rest=e.md.slice(e.md.indexOf('## Noch nicht beschrieben'));
  for(const s of['glitzer','zauber','neueZeilen','NEU'])assert.ok(rest.includes(s),s);
  for(const s of['Ein Satz an einem neuen Ort.','Ein Satz in einem neuen Feld.','Ein Satz aus einem neuen Export.','Ein neuer Sprecher.'])assert.ok(e.md.includes(s),s);
  assert.equal(e.zahlen.stellenDrehbuch,e.zahlen.stellenDaten,'auch die neuen Zeilen zählen');
  assert.ok(e.zahlen.ohneBeschreibung>=3);
  assert.ok(e.warnungen.some(w=>/glitzer/.test(w))&&e.warnungen.some(w=>/zauber/.test(w))&&e.warnungen.some(w=>/Sprecherkürzel „Z“/.test(w)));
  assert.ok(e.warnungen.some(w=>/Gegenprobe/.test(w)),'die Gegenprobe mit welt.js merkt das neue Feld');
});

test('fehlende Teile (leere Daten) brechen nicht ab',()=>{
  const e=lauf({daten:{RAEUME:{leer:{titel:'Leer',orte:[{art:'ansehen'}]}}},welt:WELT});
  assert.match(e.md,/## Räume/);
  for(const w of['undefined','[object','NaN'])assert.ok(!ausserhalb(e.md).includes(w),w);
});

test('wiederholbar: gleiche Daten ergeben dieselbe Ausgabe; ein anderer Stand ändert nur die Standzeilen',()=>{
  const a=lauf(),b=lauf({stand:'Commit abc1234 vom 2026-12-31'});
  assert.equal(a.md,E.md);assert.equal(a.html,E.html);
  assert.notEqual(b.md,E.md);
  assert.equal(DB.ohneStand(b.md),DB.ohneStand(E.md));
  assert.equal(DB.ohneStand(b.html),DB.ohneStand(E.html));
});
