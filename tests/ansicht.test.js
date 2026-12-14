/* Tests der Lauf-Geometrie in ansicht.js (rein, ohne Browser). */
const test=require('node:test'),assert=require('node:assert/strict');
const{naechster,pfad,laenge,punktBei}=require('../ansicht.js');
const weg=[[0,0],[10,0],[10,10]];
const nah=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' ≠ '+b);

test('naechster: Punkt neben der Linie wird auf die Linie gelegt',()=>{
  const n=naechster(weg,[4,3]);assert.equal(n.i,0);nah(n.x,4);nah(n.y,0);nah(n.d,3);
});

test('pfad: vorwärts entlang der Laufbahn über die Ecke',()=>{
  assert.deepEqual(pfad(weg,[1,0],[10,8]),[[1,0],[10,0],[10,8]]);
});

test('pfad: rückwärts entlang der Laufbahn',()=>{
  assert.deepEqual(pfad(weg,[10,8],[1,0]),[[10,8],[10,0],[1,0]]);
});

test('pfad: Ziel abseits der Linie endet an der nächsten Stelle der Linie',()=>{
  const p=pfad(weg,[1,0],[5,-20]);
  assert.deepEqual(p[p.length-1],[5,0]);
});

test('laenge und punktBei: Mitte der Strecke, Blickrichtung',()=>{
  const p=pfad(weg,[0,0],[10,10]);nah(laenge(p),20);
  const[x,y,links]=punktBei(p,15);nah(x,10);nah(y,5);assert.equal(links,null);
  assert.equal(punktBei(p,5)[2],false);
  assert.equal(punktBei(pfad(weg,[10,10],[0,0]),5)[2],null);
  assert.equal(punktBei(pfad(weg,[10,10],[0,0]),15)[2],true);
});

test('naechster: Ziel hinter dem Ende bleibt am Ende der Laufbahn',()=>{
  const e=naechster(weg,[15,0]);nah(e.x,10);nah(e.y,0);
});

test('naechster: schräges Teilstück und doppelte Punkte',()=>{
  const n=naechster([[0,10],[10,0]],[0,0]);nah(n.x,5);nah(n.y,5);nah(n.t,.5);
  nah(naechster([[0,0],[0,0],[10,0]],[5,1]).x,5);
});

test('punktBei: Strecke vor dem Anfang und hinter dem Ende wird geklammert',()=>{
  const p=pfad(weg,[0,0],[10,10]);
  assert.deepEqual(punktBei(p,-3).slice(0,2),[0,0]);
  assert.deepEqual(punktBei(p,99).slice(0,2),[10,10]);
  assert.equal(punktBei(p,99)[2],null);
});
