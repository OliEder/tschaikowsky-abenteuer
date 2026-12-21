/* Räume mit fertig:true müssen vollständig vertont sein. Entwürfe (fertig:false) brauchen noch keine Aufnahmen. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const PRUEFUNG=require('../pruefung.js'),{RAEUME,KOMBI,LEER,PIP_WARTE,KARTE_DRINNEN,GEGENSTAENDE,HAND_SAETZE}=require('../raeume.js'),WELT=require('../welt.js');
const{welt}=require('./beispielwelt.js');
const wurzel=path.join(__dirname,'..');
const{aufnahmeSchluessel}=require('../aufnahme.js'); // dieselbe Funktion wie im Spiel
const vertont=([sprecher,text])=>fs.existsSync(path.join(wurzel,'audio/vo',aufnahmeSchluessel(sprecher,text)+'.mp3'));
const ohneAufnahme=raum=>PRUEFUNG.saetze(raum).filter(t=>!vertont(t));

test('der Schlüssel passt zu vorhandenen Aufnahmen',()=>{
  assert.ok(vertont(['','Richtig!']),'ohne Kürzel spricht die Erzählerin');
  assert.ok(vertont(['E','Richtig!']));
  assert.ok(!vertont(['E','Dieser Satz wurde nie aufgenommen.']));
});

test('ohneAufnahme findet unvertonte Texte in der Beispielwelt',()=>{
  assert.deepEqual(ohneAufnahme(welt().a),PRUEFUNG.saetze(welt().a));
});

test('freigegebene Räume sind vollständig vertont',()=>{
  for(const[id,r]of Object.entries(RAEUME))if(r.fertig)assert.deepEqual(ohneAufnahme(r),[],id+': Texte ohne Aufnahme');
});

test('Kombinationstexte sind vertont, sobald alle Räume freigegeben sind',()=>{
  if(!Object.values(RAEUME).every(r=>r.fertig))return;
  const fehlt=KOMBI.flatMap(WELT.zeilenKombi).map(z=>[z.slice(0,z.indexOf('|')),z.slice(z.indexOf('|')+1)]).filter(t=>!vertont(t));
  assert.deepEqual(fehlt,[]);
});

test('Antworten auf leere Klicks sind vertont, sobald ihr Raum freigegeben ist (der allgemeine Vorrat mit dem ersten fertigen Raum)',()=>{
  for(const[id,r]of Object.entries(RAEUME))if(r.fertig)assert.deepEqual(PRUEFUNG.saetzeLeer(LEER,id).filter(t=>!vertont(t)),[],id+': Leerklicks ohne Aufnahme');
});

test('Pips Sätze beim Warten sind vertont, sobald ein Raum freigegeben ist',()=>{
  if(!Object.values(RAEUME).some(r=>r.fertig))return;
  assert.deepEqual(PRUEFUNG.saetzeWarte(PIP_WARTE).filter(t=>!vertont(t)),[]);
});

test('Die Sätze zum Stadtplan drinnen sind vertont, sobald ein Raum freigegeben ist (wie der allgemeine Vorrat der Leerklicks)',()=>{
  if(!Object.values(RAEUME).some(r=>r.fertig))return;
  assert.deepEqual(PRUEFUNG.saetzeDrinnen(KARTE_DRINNEN).filter(t=>!vertont(t)),[]);
});
test('Die Sätze zum Stadtplan drinnen sind gesprochene Sätze mit Kürzel (texteDrinnen entfernt es)',()=>{
  assert.equal(PRUEFUNG.saetzeDrinnen(KARTE_DRINNEN).length,KARTE_DRINNEN.length);
  for(const[,t]of PRUEFUNG.saetzeDrinnen(KARTE_DRINNEN))assert.ok(!/^[EP]\|/.test(t),t);
});

test('Die Sätze zum Ansehen der Gegenstände sind vertont, sobald ein Raum freigegeben ist',()=>{
  if(!Object.values(RAEUME).some(r=>r.fertig))return;
  assert.deepEqual(PRUEFUNG.saetzeGegenstaende(GEGENSTAENDE).filter(t=>!vertont(t)),[]);
});

test('Die Sätze der Hand sind vertont, sobald ein Raum freigegeben ist',()=>{
  assert.equal(PRUEFUNG.saetzeHand(HAND_SAETZE).length,HAND_SAETZE.passt.length+HAND_SAETZE.tasche.length);
  if(!Object.values(RAEUME).some(r=>r.fertig))return;
  assert.deepEqual(PRUEFUNG.saetzeHand(HAND_SAETZE).filter(t=>!vertont(t)),[]);
});
