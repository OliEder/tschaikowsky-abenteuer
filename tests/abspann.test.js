/* Daten und reine Teile des Abspanns (abspann.js, abspannZeilen in ansicht.js). */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs');
const{ABSPANN}=require('../abspann.js');
const{abspannZeilen,abspannLaenge,abspannDauer,abspannTempo}=require('../ansicht.js');
const credits=()=>JSON.parse(fs.readFileSync(__dirname+'/../data.js','utf8').match(/^const CREDITS=(\[.*\]);\s*$/m)[1]);
test('Abspann-Daten: Titel, Text ohne HTML, jeder Abschnitt hat eine Überschrift',()=>{
  assert.ok(ABSPANN.titel&&ABSPANN.schluss&&Number.isInteger(ABSPANN.jahr));
  for(const a of ABSPANN.abschnitte){
    assert.ok(typeof a.ueberschrift==='string'&&a.ueberschrift.trim(),'Abschnitt ohne Überschrift');
    assert.ok(Array.isArray(a.zeilen));
    for(const z of a.zeilen)assert.ok(typeof z==='string'&&z.trim()&&!/[<>]/.test(z),'Zeile: '+z)}
  assert.ok(!/[<>]/.test(ABSPANN.titel+ABSPANN.untertitel+ABSPANN.schluss))});
test('Abspann nennt jede Aufnahme aus CREDITS mit Urheber und Lizenz',()=>{
  const alle=ABSPANN.abschnitte.flatMap(a=>a.zeilen);
  for(const[n,urheber,lizenz]of credits())assert.ok(alle.some(z=>z.includes(n)&&z.includes(urheber)&&z.includes(lizenz)),'fehlt: '+n)});
test('Abspann: Name des Spiels nur an einer Stelle, keine Namen von Personen in den Feldern des Auftraggebers',()=>{
  const a=ABSPANN.abschnitte;
  for(const u of['Idee, Leitung und Texte','Erste Tester'])assert.deepEqual(a.find(x=>x.ueberschrift===u).zeilen,[],u+' bleibt leer');
  assert.equal(a.flatMap(x=>x.zeilen).filter(z=>z.includes(ABSPANN.titel)).length,0)});
test('abspannZeilen: leere Abschnitte fallen weg, Reihenfolge Titel bis Jahr',()=>{
  const z=abspannZeilen(ABSPANN),arten=z.map(x=>x.art);
  assert.equal(arten[0],'titel');assert.equal(arten.at(-1),'jahr');assert.ok(arten.includes('schluss'));
  const ue=z.filter(x=>x.art==='ueberschrift').map(x=>x.text);
  assert.ok(!ue.includes('Erste Tester')&&!ue.includes('Idee, Leitung und Texte'));
  assert.ok(ue.includes('Musik'));
  const e=abspannZeilen({titel:'T',schluss:'S',jahr:1,abschnitte:[{ueberschrift:'A',zeilen:['x',' ']},{ueberschrift:'',zeilen:['y']},{ueberschrift:'B',zeilen:[]},{ueberschrift:'C'}]});
  assert.deepEqual(e.filter(x=>x.art==='ueberschrift'||x.art==='zeile').map(x=>x.text),['A','x']);
  assert.deepEqual(abspannZeilen(null),[])});
test('Dauer aus Länge und Tempo',()=>{
  assert.equal(abspannLaenge(2000,800),2400);
  assert.equal(abspannTempo(800),36);assert.equal(abspannTempo(300),30);
  assert.equal(abspannDauer(2400,800,40),70);
  const z=abspannDauer(2600,900);assert.ok(z>45&&z<120,'ruhig lesbar: '+z)});
