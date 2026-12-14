# Spielwelt, Strang ansicht: Darstellung und Bedienung

> **Umsetzungsstand:** Dieser Plan wurde am 13. und 14.12.2026 mit Subagenten ausgeführt. Der Code in den Blöcken ist die erste Fassung. Nach Prüfungen wurde er gehärtet und erweitert (Randfälle, Fehlermeldungen, Tests). Maßgeblich ist der Code im Repository; den Verlauf zeigt `git log` der Stränge. Abweichungen und Zahlen: Abschnitt „Umsetzungsstand" in `2026-12-13-spielwelt-00-uebersicht.md`.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Den Raum zeichnen, die Hauptfigur sichtbar zum angetippten Ort laufen lassen, Leiste, Karte und Pip-Hinweise bedienbar machen und das alles im Browser testen.

**Architecture:** `ansicht.js` hat einen reinen Geometrieteil (Weg entlang der Laufbahn, in Node getestet) und einen Darstellungsteil, der nur `welt.js` fragt und die vorhandenen Bausteine aus `app.js` nutzt (`dialog`, `code`, `choice`, `GAMES`, `hud`, `hudWire`, `mode`). Einhängepunkt ist `weltKnopf()`. Verträge: `2026-12-13-spielwelt-00-uebersicht.md`.

**Tech Stack:** JavaScript im Browser (SVG), `node:test`, Playwright.

**Dateien (Strang ansicht):** `ansicht.js`, `welt.css`, `img/held.svg`, `tests/ansicht.test.js`, `tests/e2e/prototyp.spec.js`, `docs/arbeit/ansicht.md`.

---

### Aufgabe A0: Arbeitsordner

- [ ] **Schritt 1: Arbeitsordner und Branch anlegen**

```sh
cd "$(git rev-parse --path-format=absolute --git-common-dir)/.."
git worktree add .worktrees/ansicht -b strang/ansicht design/spielwelt
cd .worktrees/ansicht && npm install
npm test
```
Erwartet: `OK: 171 Texte vertont, alle Dateien vorhanden` und `# tests 0`. Existiert `.worktrees/ansicht` schon, arbeitest du darin weiter und überspringst diese Aufgabe.

### Aufgabe A1: Lauf-Geometrie

**Dateien:** Create `tests/ansicht.test.js`. Replace `ansicht.js` (bisher leeres Gerüst).

- [ ] **Schritt 1: Tests schreiben**

Der Weg der Figur führt immer entlang der Laufbahn, vorwärts, rückwärts und mit einem Ziel abseits der Linie.

Datei `tests/ansicht.test.js`:

```js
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
```

- [ ] **Schritt 2: Tests laufen lassen, sie müssen fehlschlagen**

Run: `node --test tests/ansicht.test.js`
Erwartet: `# tests 5`, `# fail 5`, Fehler wie `TypeError: pfad is not a function`.

- [ ] **Schritt 3: Geometrie schreiben**

Datei `ansicht.js` (ersetzt das Gerüst, der Darstellungsteil folgt in A2):

```js
"use strict";
/* Ansicht der Spielwelt: Raum zeichnen, Figur laufen lassen, Leiste, Karte, Hinweise.
   Die Regeln stehen in welt.js, der Inhalt in raeume.js. Hier gibt es nur Darstellung und Bedienung.
   Von app.js kommen $, setHTML, dialog, speak, hud, hudWire, mode, panel, code, choice, GAMES, gen, P, save, draw, leave. */

/* ---------- Geometrie (rein, in Node testbar) ---------- */
/* nächster Punkt auf der Laufbahn: {i: Teilstück, t: Anteil darauf, x, y, d: Abstand} */
function naechster(weg,p){
  let best=null;
  for(let i=0;i<weg.length-1;i++){
    const[x1,y1]=weg[i],[x2,y2]=weg[i+1],dx=x2-x1,dy=y2-y1,l2=dx*dx+dy*dy||1;
    const t=Math.max(0,Math.min(1,((p[0]-x1)*dx+(p[1]-y1)*dy)/l2));
    const x=x1+t*dx,y=y1+t*dy,d=Math.hypot(p[0]-x,p[1]-y);
    if(!best||d<best.d)best={i,t,x,y,d}}
  return best}
/* Weg von einem Punkt zu einem anderen, immer entlang der Laufbahn */
function pfad(weg,von,nach){
  const a=naechster(weg,von),b=naechster(weg,nach),pts=[[a.x,a.y]];
  if(a.i+a.t<=b.i+b.t){for(let i=a.i+1;i<=b.i;i++)pts.push(weg[i])}
  else{for(let i=a.i;i>b.i;i--)pts.push(weg[i])}
  pts.push([b.x,b.y]);return pts}
const strecke=(pts,i)=>Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
const laenge=pts=>pts.reduce((s,p,i)=>i?s+strecke(pts,i):0,0);
/* Punkt nach d Einheiten entlang der Linie: [x, y, links]. links ist true, false oder null (senkrecht: Richtung beibehalten). */
function punktBei(pts,d){
  let acc=0,i=1;
  while(i<pts.length-1&&acc+strecke(pts,i)<d){acc+=strecke(pts,i);i++}
  const s=strecke(pts,i),u=s?Math.max(0,Math.min(1,(d-acc)/s)):1,a=pts[i-1],b=pts[i];
  return[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,b[0]<a[0]?true:b[0]>a[0]?false:null]}

if(typeof module!=='undefined')module.exports={naechster,pfad,laenge,punktBei};
```

- [ ] **Schritt 4: Tests laufen lassen**

Run: `node --test tests/ansicht.test.js`
Erwartet: `# tests 5`, `# pass 5`, `# fail 0`.

- [ ] **Schritt 5: Commit**

```sh
git add ansicht.js tests/ansicht.test.js
git commit -m "ansicht: Lauf-Geometrie (Weg entlang der Laufbahn) mit Tests"
```

### Aufgabe A2: Darstellung

**Dateien:** Modify `ansicht.js`. Create `welt.css` (ersetzt das Gerüst), `img/held.svg`.

- [ ] **Schritt 1: Darstellungsteil in `ansicht.js` einfügen**

Füge den folgenden Block in `ansicht.js` unmittelbar **vor** der letzten Zeile (`if(typeof module!=='undefined')module.exports=…`) ein. Er zeichnet den Raum, lässt die Figur laufen (Pip folgt), verwaltet die Leiste (auswählen, kombinieren, benutzen), die Karte, Pips Hinweise und den Raumwechsel. `weltKnopf()` ist der Einhängepunkt für die Seite „Reise".

```js
/* ---------- Darstellung ---------- */
const SYMBOL={ansehen:'🔍',gegenstand:'✨',figur:'💬',raetsel:'❓',tuer:'🚪',platz:'⬅️',karte:'🗺️'};
let W=null; // laufendes Spiel: {z: Zustand, busy, sel: gewählter Gegenstand}

const weltZustand=()=>{const z=P.welt;return z&&RAEUME[z.raum]&&Array.isArray(z.tasche)&&Array.isArray(z.pos)?z:null};
const speichere=()=>{P.welt=W.z;save()};
const ruhig=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Einhängepunkt für app.js: Karte „Reise" */
function weltKnopf(){
  const z=weltZustand();
  preHTML($('#app'),`<div class="card"><b>🧭 Neues Abenteuer (Prototyp)</b><div class="note">Ein Kind der Theaterschule im Sankt Petersburg von 1892. Noch in Arbeit.</div><button class="btn" id="weltgo">${z?'Weiter spielen':'Los geht’s'}</button>${z?'<button class="btn alt" id="weltneu">Neu beginnen</button>':''}</div>`);
  $('#weltgo').onclick=()=>startWelt();
  const n=$('#weltneu');if(n)n.onclick=()=>{P.welt=null;save();startWelt()}}

function startWelt(){
  leave();
  const z=weltZustand()||(P.welt=WELT.neu(RAEUME,START));
  W={z,busy:false,sel:null};
  setHTML(app(),`<div class="play welt" data-mode="task">${hud('')}<div class="world"><div id="stage"></div><div id="cast" aria-hidden="true"></div><div id="inv" aria-label="Tasche"></div><button class="pipbtn" id="pip" aria-label="Pip um einen Tipp bitten"><img src="img/fig/pip.webp" alt=""></button><div id="p" aria-live="polite"></div></div></div>`);
  hudWire();$('#pip').onclick=pipFragt;
  zeigeRaum()}

function zeigeRaum(){
  const z=W.z,r=RAEUME[z.raum];
  $('.hud b').textContent='🧭 '+r.titel;
  $('.world').style.backgroundImage=`url(${r.bild})`;
  setHTML($('#stage'),`<svg id="sc" viewBox="0 0 160 100" role="group" aria-label="${esc(r.titel)}"><image href="${r.bild}" width="160" height="100" preserveAspectRatio="xMidYMid slice"/>${r.snow?flakes(r.snow):''}<g id="spl"></g><g id="held" transform="translate(${z.pos[0]} ${z.pos[1]})"><g id="heldk"><image href="img/fig/pip.webp" x="-14" y="-10" width="6.1" height="10"/><image href="img/held.svg" x="-6" y="-20" width="12" height="20"/></g></g></svg>`);
  const sc=$('#sc');
  sc.onclick=e=>{const g=e.target.closest('[data-id]');if(g)tippe(g.dataset.id)};
  sc.onkeydown=e=>{const g=e.target.closest('[data-id]');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();tippe(g.dataset.id)}};
  zeichneOrte();zeichneLeiste()}

function zeichneOrte(){
  const z=W.z,r=RAEUME[z.raum];
  setHTML($('#spl'),r.orte.filter(o=>!(o.art==='gegenstand'&&z.erledigt[WELT.key(z.raum,o.id)])).map(o=>{
    const fertig=o.art==='raetsel'&&z.erledigt[WELT.key(z.raum,o.id)];
    const e=o.e||SYMBOL[o.art==='ausgang'?o.darstellung||'platz':o.art];
    return `<g class="sp${o.art==='gegenstand'?'':' obj'}${fertig?' done':''}" data-id="${o.id}" tabindex="0" role="button" aria-label="${esc(o.cap)}" transform="translate(${o.x} ${o.y})"><circle class="halo" r="9"/><text class="em" font-size="13" text-anchor="middle" dominant-baseline="central">${e}</text><text class="cap" y="12" text-anchor="middle">${esc(o.cap)}</text>${fertig?'<text class="ck" x="4" y="-5">✅</text>':''}</g>`}).join(''))}

function zeichneLeiste(){
  setHTML($('#inv'),W.z.tasche.map(g=>`<button class="slot${W.sel===g?' on':''}" data-g="${g}" aria-pressed="${W.sel===g}" aria-label="${esc(GEGENSTAENDE[g].name)}">${GEGENSTAENDE[g].e}</button>`).join(''));
  $$('#inv .slot').forEach(b=>b.onclick=()=>waehle(b.dataset.g))}

/* Antippen in der Leiste: auswählen, abwählen oder mit dem schon gewählten Gegenstand kombinieren */
function waehle(g){
  if(W.busy)return;
  if(W.sel&&W.sel!==g){
    const a=W.sel,r=WELT.kombinieren(W.z,KOMBI,a,g);W.sel=null;zeichneLeiste();
    if(r.ok){speichere();return sprich(r.lines)}
    return sprich(['P|Das passt nicht zusammen.'])}
  W.sel=W.sel===g?null:g;zeichneLeiste()}

/* Sprechblasen im Raum; danach geht es mit done weiter */
function sprich(lines,done){
  if(!lines||!lines.length){if(done)done();return}
  W.busy=true;
  dialog(panel(),lines,()=>{setHTML(panel(),'');W.busy=false;if(done)done()})}

/* Bewegung: Linie entlang laufen, setze(x, y, links) zeichnet jeden Schritt */
function animiere(pts,tempo,setze,fertig){
  const g=gen,L=laenge(pts),ende=pts[pts.length-1];
  if(ruhig()||L<1){setze(ende[0],ende[1],false);return fertig()}
  const dauer=L/tempo*1000,t0=performance.now();let links=false;
  const lauf=t=>{
    if(g!==gen)return;
    const f=Math.min(1,(t-t0)/dauer),[x,y,l]=punktBei(pts,f*L);
    if(l!==null)links=l;
    setze(x,y-Math.abs(Math.sin(f*L*.6))*1.2*(f<1?1:0),links);
    if(f<1)requestAnimationFrame(lauf);else fertig()};
  requestAnimationFrame(lauf)}

function gehe(ziel,fertig){
  const z=W.z,pts=pfad(RAEUME[z.raum].weg,z.pos,ziel);
  animiere(pts,40,(x,y,links)=>{
    const h=$('#held');if(!h)return;
    h.setAttribute('transform',`translate(${x.toFixed(2)} ${y.toFixed(2)})`);
    $('#heldk').setAttribute('transform',links?'scale(-1 1)':'')},
  ()=>{z.pos=pts[pts.length-1].slice();fertig()})}

/* Tippen auf einen Ort: hingehen, dann die Regeln fragen */
function tippe(id){
  if(W.busy)return;
  const z=W.z,o=WELT.ort(RAEUME,z.raum,id),von=z.raum,benutzt=W.sel;
  W.busy=true;
  gehe([o.x,o.y],()=>{
    const r=WELT.ausloesen(z,RAEUME,id,benutzt);
    W.sel=null;if(r.art!=='ausgang')zeichneOrte();zeichneLeiste();speichere();
    antwort(r,id,von)})}

function antwort(r,id,von){
  const weiter=()=>{W.busy=false;pruefeEnde()};
  switch(r.art){
    case 'gesperrt':{
      const L=[r.sperrgrund];
      if(r.hatGegenstand)L.push('P|Du hast etwas dafür dabei. Tippe es unten an und dann noch einmal hier.');
      return sprich(L,weiter)}
    case 'ansehen':case 'figur':case 'gegenstand':return sprich(r.lines,weiter);
    case 'raetsel':return loese(r.raetsel,id);
    case 'ausgang':return wechsle(r,von);
    default:return weiter()}}

/* Rätsel aus data.js-Bausteinen: Zahlenschloss, Auswahl, Hörrätsel, Reihenfolge, Zuordnung, Spiel */
function loese(q,id){
  const ende=()=>{
    const g=WELT.geloest(W.z,RAEUME,id);
    mode('task');setHTML(panel(),'');zeichneOrte();zeichneLeiste();speichere();
    sprich(g.lines,()=>{W.busy=false;pruefeEnde()})};
  mode('task');
  if(q.code)return code(q,ende);
  if(q.choice)return choice(panel(),{q:q.choice,a:q.a,why:q.why},ende);
  if(q.hear)return choice(panel(),{q:q.hear,a:q.a,why:q.why,clip:q.clip},ende);
  if(q.order)return order(q,ende);
  if(q.pairs)return pairs(q,ende);
  if(q.game){const los=()=>GAMES[q.game](panel(),q,ende);return q.intro?dialog(panel(),[q.intro],los):los()}
  ende()}

/* Raumwechsel: Karte für darstellung:'karte', sonst eine Überblendung */
function wechsle(r,von){
  const da=()=>{zeigeRaum();speichere();W.busy=false;pruefeEnde()};
  if(r.darstellung==='karte')return karte(von,r.raum,da);
  const s=$('#stage');
  if(ruhig())return da();
  s.classList.add('aus');later(()=>{da();later(()=>s.classList.remove('aus'),30)},260)}

/* Karte: Marke läuft den Pfad vom alten zum neuen Ort */
function karte(von,nach,fertig){
  const pv=KARTE.raumPunkt[von],pn=KARTE.raumPunkt[nach];
  if(pv===pn)return fertig();
  const pts=pfad(KARTE.pfad,KARTE.punkte[pv],KARTE.punkte[pn]);
  const ov=document.createElement('div');
  ov.className='ov2 karte';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Karte');
  const pin=([x,y,name],id)=>`<g class="pin${id===pn?' ziel':''}" transform="translate(${x} ${y})"><circle r="3.2"/><text y="-5.5" text-anchor="middle">${esc(name)}</text></g>`;
  setHTML(ov,`<div class="mbox"><div class="q">🗺️ Karte</div><svg viewBox="0 0 160 100" class="kartesvg" aria-hidden="true"><polyline class="kpfad" points="${KARTE.pfad.map(p=>p.join(',')).join(' ')}"/>${Object.entries(KARTE.punkte).map(([id,p])=>pin(p,id)).join('')}<g id="kmarke" transform="translate(${pts[0][0]} ${pts[0][1]})"><circle r="2.4"/></g></svg><button class="btn" id="kgo">➜ Weiter zu: ${esc(KARTE.punkte[pn][2])}</button></div>`);
  document.body.appendChild(ov);
  const g=gen;
  $('#kgo').focus();
  $('#kgo').onclick=()=>{
    $('#kgo').disabled=true;
    animiere(pts,38,(x,y)=>{const m=$('#kmarke');if(m)m.setAttribute('transform',`translate(${x.toFixed(2)} ${y.toFixed(2)})`)},
      ()=>{ov.remove();if(g===gen)fertig()})};}

/* Pip: nächste Hinweisstufe */
function pipFragt(){
  if(W.busy)return;
  const h=WELT.hinweis(W.z,RAEUME,KOMBI);speichere();
  sprich([h?h.text:'P|Hier gibt es gerade nichts mehr zu tun. Probier einen anderen Raum!'])}

/* Ziel des Prototyps: das erste Notenblatt */
function pruefeEnde(){
  const z=W.z;
  if(ZIEL(z)&&!z.flaggen.ende_gezeigt){
    z.flaggen.ende_gezeigt=true;speichere();
    sprich(['P|Geschafft! Das erste von sieben Notenblättern ist gerettet.','E|Hier endet der Prototyp. Die ganze Geschichte folgt.'])}}
```

- [ ] **Schritt 2: Stil für Leiste, Pip-Knopf, Überblendung und Karte**

Datei `welt.css` (ersetzt das Gerüst):

```css
/* Spielwelt: Leiste, Pip-Knopf, Figur, Überblendung, Karte */
.welt #stage{transition:opacity .25s}
.welt #stage.aus{opacity:0}
#held{pointer-events:none}
.welt #inv{position:absolute;left:8px;top:8px;z-index:3;display:flex;gap:6px;flex-wrap:wrap;max-width:60%;margin:0}
.welt #inv:empty{display:none}
.slot{min-width:48px;min-height:48px}
.pipbtn{position:absolute;right:8px;top:8px;z-index:3;width:56px;height:56px;padding:2px;border-radius:50%;background:var(--card);border:2px solid var(--gold)}
.pipbtn img{width:100%;height:100%;object-fit:contain;object-position:center top}
.kartesvg{width:100%;height:auto;display:block;border-radius:14px;background:linear-gradient(160deg,#1c2f7a,#2c4aa8 60%,#7fb5ff)}
.kartesvg .kpfad{fill:none;stroke:#fff;stroke-width:1.2;stroke-dasharray:2.5 2.5;opacity:.8}
.kartesvg .pin circle{fill:#f2c14e;stroke:#101a3a;stroke-width:.9}
.kartesvg .pin.ziel circle{fill:#4cc38a}
.kartesvg .pin text{font-size:5px;fill:#fff;stroke:#101a3a;stroke-width:1px;paint-order:stroke;font-weight:700}
.kartesvg #kmarke circle{fill:#fff;stroke:#101a3a;stroke-width:.9}
@media (prefers-reduced-motion:reduce){.welt #stage{transition:none}}
```

- [ ] **Schritt 3: Platzhalterfigur**

Eine einfache Silhouette der Hauptfigur, bis der Strang `medien` die endgültige Figur liefert. Datei `img/held.svg`:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 100"><ellipse cx="30" cy="97" rx="18" ry="3" fill="#0006"/><path d="M14 92 Q16 52 30 46 Q44 52 46 92 Z" fill="#2c3e73" stroke="#f4f1e8" stroke-width="2.5" stroke-linejoin="round"/><rect x="26" y="42" width="8" height="7" fill="#f1c7a0"/><circle cx="30" cy="30" r="15" fill="#f1c7a0" stroke="#f4f1e8" stroke-width="2.5"/><path d="M15 29 Q17 10 31 12 Q46 12 45 29 Q36 21 15 29Z" fill="#5b3a29"/></svg>
```

Prüfen: `node --check ansicht.js` und `node --test tests/ansicht.test.js` (5 bestanden).

- [ ] **Schritt 4: Im Browser ausprobieren (braucht `strang/kern` ab K3)**

```sh
git merge strang/kern
python3 -m http.server 8002
```
Öffne `http://127.0.0.1:8002/index.html`. Auf der Seite „Reise" steht oben die Karte „Neues Abenteuer (Prototyp)". Erwartet: „Los geht's" öffnet den Markt, die Figur steht mit Pip auf dem Schnee, die Orte pulsieren, oben links ist die Leiste leer, oben rechts steckt der Pip-Knopf. Tippe den Marktstand an: Die Figur läuft hin, ein Gespräch beginnt, danach liegt ein halbes Blatt in der Leiste. Spiele bis zum Notenpult im Arbeitszimmer durch.

- [ ] **Schritt 5: Commit**

```sh
git add ansicht.js welt.css img/held.svg
git commit -m "ansicht: Darstellung der Spielwelt (Raum, Figur, Leiste, Karte, Hinweise)"
```

### Aufgabe A3: Browser-Test

**Dateien:** Create `tests/e2e/prototyp.spec.js`.

- [ ] **Schritt 1: Test schreiben**

Der Test spielt den Prototyp vom Markt bis zum ersten Notenblatt durch (Gegenstand, Karte, gesperrte Tür, Pip-Hinweise, Zahlenschloss, Kombinieren, Schlüssel benutzen, Hörrätsel, Notenpult) und prüft, dass der Spielstand nach dem Neuladen bleibt. Ein zweiter Test bedient einen Ort nur mit der Tastatur (Tab-Fokus, Enter). Ein dritter läuft mit Bewegung und prüft, dass die Figur zum Ort geht, statt zu springen.

Datei `tests/e2e/prototyp.spec.js`:

```js
/* Prototyp der Spielwelt im Browser: Markt → Theaterbüro → Arbeitszimmer bis zum ersten Notenblatt. */
const { test, expect } = require('@playwright/test');

const ort = (page, id) => page.locator(`#sc [data-id="${id}"]`);
const titel = page => page.locator('.hud b');
const talk = page => page.locator('.play[data-mode="talk"]');

/* Klickt Sprechblasen weg, solange eine offen ist. Folgt direkt ein zweites Gespräch, wird es mit weggeklickt. */
async function spricht(page) {
  await talk(page).waitFor({ timeout: 15000 });
  for (let i = 0; i < 12 && (await talk(page).count()); i++) {
    await page.locator('#nx').click();
    await page.waitForTimeout(60);
  }
}

async function neuesSpiel(page) {
  await page.goto('/index.html');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('nuss-v2', JSON.stringify({ auto: false, mute: true })); });
  await page.reload();
  await page.locator('#weltgo').click();
  await page.locator('#sc').waitFor();
}

test('Prototyp: vom Markt bis zum ersten Notenblatt', async ({ page }) => {
  const fehler = [];
  page.on('pageerror', e => fehler.push(e.message));

  await neuesSpiel(page);
  await expect(titel(page)).toContainText('Weihnachtsmarkt');

  await ort(page, 'hebel').click(); await spricht(page);
  await ort(page, 'stand').click(); await spricht(page);
  await expect(page.locator('#inv .slot')).toHaveCount(1);

  // Karte: zum Theater
  await ort(page, 'zum_theater').click();
  await page.locator('#kgo').click();
  await expect(titel(page)).toContainText('Theaterbüro');

  // Tür ist gesperrt und sagt warum; Pip gibt drei Stufen, die sich unterscheiden
  await ort(page, 'tuer').click();
  await talk(page).waitFor();
  await expect(page.locator('#p .say')).toContainText('abgeschlossen');
  await spricht(page);
  const hinweise = [];
  for (let i = 0; i < 2; i++) {
    await page.locator('#pip').click();
    await talk(page).waitFor();
    hinweise.push(await page.locator('#p .say').innerText());
    await spricht(page);
  }
  expect(hinweise[0]).not.toBe(hinweise[1]);

  // Wissensschloss: Jahr vom Kalender
  await ort(page, 'kalender').click(); await spricht(page);
  await ort(page, 'schublade').click();
  for (const k of ['1', '8', '9', '2']) await page.locator(`.keys [data-k="${k}"]`).click();
  await page.locator('#nx').click();
  await spricht(page);
  await expect(page.locator('#inv [data-g="schluessel"]')).toHaveCount(1);

  // zweite Papierhälfte, beide kombinieren
  await ort(page, 'papierkorb').click(); await spricht(page);
  await expect(page.locator('#inv .slot')).toHaveCount(3);
  await page.locator('#inv [data-g="blatt_a"]').click();
  await page.locator('#inv [data-g="blatt_b"]').click();
  await spricht(page);
  await expect(page.locator('#inv [data-g="notenblatt"]')).toHaveCount(1);
  await expect(page.locator('#inv .slot')).toHaveCount(2);

  // Schlüssel benutzen: erst antippen, dann die Tür
  await page.locator('#inv [data-g="schluessel"]').click();
  await ort(page, 'tuer').click();
  await expect(titel(page)).toContainText('Arbeitszimmer');

  // Notenpult ist noch leer, solange das Klavier nicht gespielt wurde
  await page.locator('#inv [data-g="notenblatt"]').click();
  await ort(page, 'notenpult').click();
  await talk(page).waitFor();
  await expect(page.locator('#p .say')).toContainText('leer');
  await spricht(page);

  // Musikort: Hörrätsel
  await ort(page, 'klavier').click();
  await page.locator('.opt', { hasText: 'Marsch' }).first().click();
  await page.locator('#nx').click();
  await spricht(page);

  // Notenblatt auf das Pult: Ziel erreicht
  await page.locator('#inv [data-g="notenblatt"]').click();
  await ort(page, 'notenpult').click();
  await spricht(page);
  const welt = await page.evaluate(() => JSON.parse(localStorage.getItem('nuss-v2')).welt);
  expect(welt.blaetter).toEqual(['b1']);

  // Spielstand bleibt nach dem Neuladen
  await page.reload();
  await expect(page.locator('#weltgo')).toContainText('Weiter');
  await page.locator('#weltgo').click();
  await expect(titel(page)).toContainText('Arbeitszimmer');

  expect(fehler).toEqual([]);
});

test('Orte lassen sich per Tastatur bedienen', async ({ page }) => {
  await neuesSpiel(page);
  await ort(page, 'stand').focus();
  await page.keyboard.press('Enter');
  await talk(page).waitFor();
  await expect(page.locator('#p .say')).toContainText('Notenblatt');
});

test.describe('mit Bewegung', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });
  test('die Figur läuft zum Ort, statt zu springen', async ({ page }) => {
    await neuesSpiel(page);
    const vorher = await page.locator('#held').getAttribute('transform');
    await ort(page, 'stand').dispatchEvent('click');
    await page.waitForTimeout(500);
    const unterwegs = await page.locator('#held').getAttribute('transform');
    expect(unterwegs).not.toBe(vorher);
    await talk(page).waitFor();
    const da = await page.locator('#held').getAttribute('transform');
    expect(da).not.toBe(unterwegs);
  });
});
```

- [ ] **Schritt 2: Test laufen lassen**

Run: `npm run test:e2e`
Erwartet: drei Tests grün (`Prototyp: vom Markt bis zum ersten Notenblatt`, `Orte lassen sich per Tastatur bedienen`, `die Figur läuft zum Ort, statt zu springen`). Schlägt der erste Test beim Klicken fehl mit „element is not stable", läuft die Seite nicht mit reduzierter Bewegung. Dann prüfe `playwright.config.js` (`contextOptions`).

- [ ] **Schritt 3: Commit**

```sh
git add tests/e2e/prototyp.spec.js
git commit -m "ansicht: Browser-Test für den Prototyp"
```

### Aufgabe A4: Abschluss

**Dateien:** Modify `docs/arbeit/ansicht.md`.

- [ ] **Schritt 1: Alles zusammen laufen lassen**

Run: `npm test && npm run test:e2e`
Erwartet: `# tests 32`, `# pass 32` (mit eingemischtem `strang/kern`: 27 + 5) und drei grüne Browser-Tests.

- [ ] **Schritt 2: Strangdatei aktualisieren**

Datei `docs/arbeit/ansicht.md` komplett ersetzen:

```markdown
# Strang ansicht

Stand: Aufgaben A1 bis A4 sind erledigt. Lauf-Geometrie, Darstellung (Raum, Figur mit Pip, Leiste, Karte, Hinweise) und der Browser-Test für den Prototyp liegen vor. 5 Unit-Tests und 3 Browser-Tests sind grün.
Plan: `docs/superpowers/plans/2026-12-13-spielwelt-03-ansicht.md`. Meine Dateien: Tabelle in `AGENTS.md`.

## Nächster Schritt
Warten auf die Zusammenführung durch den Auftraggeber und den Test mit Kindern (M1 in `ROADMAP.md`). Danach Rückmeldungen der Kinder einarbeiten.

## Blockiert durch
Nichts.

## Wünsche an andere Stränge
Strang medien: endgültige Hauptfigur als Bild in zwei Blickrichtungen (heute Platzhalter `img/held.svg`) und eine gezeichnete Karte statt der Platzhalterkarte.

## Notizen
Die Figur ist ein Platzhalter. Die Karte ist eine einfache Zeichnung aus SVG. `reduzierte Bewegung` lässt die Figur zum Ziel springen.
```

- [ ] **Schritt 3: Commit**

```sh
git add docs/arbeit/ansicht.md
git commit -m "ansicht: Strangdatei aktualisiert"
```
