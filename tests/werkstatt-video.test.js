const test=require('node:test'),assert=require('node:assert/strict');
const V=require('../werkstatt/video/rein.js');
test('bildNr bleibt im Bereich und endet auf dem letzten Bild',()=>{
  assert.equal(V.bildNr(0,12,61),0);assert.equal(V.bildNr(84,12,61),1);assert.equal(V.bildNr(99999,12,61),60);assert.equal(V.bildNr(-5,12,61),0)});
test('fertig erst nach der Dauer der Folge',()=>{
  assert.equal(V.fertig(5000,12,61),false);assert.equal(V.fertig(5084,12,61),true);assert.ok(Math.abs(V.dauer(12,61)-5083.3)<.1)});
test('Formate, Bitrate, Rate, Speicher',()=>{
  assert.equal(V.kb(236076),'231 KB');assert.equal(V.kb(1572864),'1,50 MB');
  assert.equal(V.bitrate(78449,1),628);assert.equal(Math.round(V.rate([0,1000,2000])),1);
  assert.equal(V.speicher(800,448,61),87449600)});
test('ausgleich gibt CSS in Prozent der Szene',()=>{
  assert.equal(V.ausgleich(.99,12.8,7.14),'translate(1.000%,1.000%) scale(0.99)')});
