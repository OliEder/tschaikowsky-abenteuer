/* Test der reinen Zustandsfunktion aus offline.js. */
const test=require('node:test'),assert=require('node:assert/strict');
const{zustandAus}=require('../offline.js');

test('zustandAus: Grundpaket und Musikpaket',()=>{
  const p={grund:['a','b'],musik:['m1','m2']};
  assert.deepEqual(zustandAus(p,3,2),{grund:'bereit',musik:'bereit'});
  assert.deepEqual(zustandAus(p,2,1),{grund:'unvollstaendig',musik:'teilweise'});
  assert.deepEqual(zustandAus(p,3,0),{grund:'bereit',musik:'nicht'});
  assert.deepEqual(zustandAus({grund:['a'],musik:[]},2,0),{grund:'bereit',musik:'keine'});
});
