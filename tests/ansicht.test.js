/* Tests der Lauf-Geometrie in ansicht.js (rein, ohne Browser). */
const test=require('node:test'),assert=require('node:assert/strict');
const{naechster,pfad,laenge,punktBei,notenbild}=require('../ansicht.js');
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

test('notenbild: fünf Linien, Köpfe, Hilfslinien, Stiele und Taktzahlen',()=>{
  const s=notenbild([['e4',2],['c4',2],['g5',4],['a5',8]],'4/4');
  assert.equal((s.match(/class="ls"/g)||[]).length,5);
  assert.equal((s.match(/class="n"/g)||[]).length,2);
  assert.equal((s.match(/class="n offen"/g)||[]).length,2);
  assert.equal((s.match(/class="hl"/g)||[]).length,2);   // c4 darunter, a5 darüber
  assert.equal((s.match(/class="st"/g)||[]).length,3);   // die ganze Note hat keinen Stiel
  assert.ok(s.startsWith('<svg')&&s.includes('>4<'));
});
test('notenbild: Vorzeichen, Punkt und Fähnchen',()=>{
  const s=notenbild([['f#4',1],['bb4',3],['d5',2],['e5',2]],'3/4');
  assert.ok(s.includes('♯')&&s.includes('♭'));
  assert.equal((s.match(/class="pk"/g)||[]).length,1);
  assert.equal((s.match(/class="fl"/g)||[]).length,1);
});
test('notenbild: ein ungültiger Ton wirft',()=>{
  assert.throws(()=>notenbild([['h5',2]],'4/4'),/Ungültiger Ton/);
});
