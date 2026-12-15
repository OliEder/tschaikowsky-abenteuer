# Strang ansicht: Prototyp 2 Implementation Plan

> **Für Ausführende:** Nutze superpowers:subagent-driven-development oder superpowers:executing-plans. Die Schritte haben Kästchen. Übersicht und Regeln: `2026-12-14-ueberarbeitung-00-uebersicht.md`, `AGENTS.md`. Die Schnittstellen aus `kern` stehen in `docs/arbeit/kern.md` unter „Wünsche“ und in `2026-12-14-ueberarbeitung-02-kern.md`.

**Ziel:** Die Ansicht zeigt Orte mit Zustand, Hören-Orte, Gespräche mit Auswahl, das Notizbuch, die Karte als Mittelpunkt und das Rätsel „Welches Stück passt?“.

**Architektur:** Alles bleibt in `ansicht.js` und `welt.css` (keine neuen Skripte, daher keine Änderung an `index.html`). Rein berechnete Teile (`notenbild`) sind in Node testbar und liegen im oberen Teil der Datei, die Bedienung im unteren. Zur Anzeige nutzt die Ansicht die vorhandenen Bausteine aus `app.js`: `sprich` (Dialog), `panel`, `setHTML`, `clip`, `clipBtn`, `solved`, `shuf`, `shake`, `hintLine`, `talk`, `gen`, `later`.

**Technik:** `node --test` für `tests/ansicht.test.js`, Playwright für `tests/e2e/akt1.spec.js`. Arbeitsordner `.worktrees/ansicht`, Branch `strang/ansicht`, Port 8002.

**Reihenfolge:** A6 (nur das Notenbild), dann `git merge strang/kern`, sobald K12 fertig ist, dann A5, A7, A8, A9, A10. Die Browser-Tests laufen erst mit dem Inhalt aus K12. Bis dahin sind Code und Tests schreibbar, aber nicht lauffähig. Vor jeder Aufgabe `git fetch --all --prune` und `git merge main`.


**Reihenfolge der Aufgaben:** A0, A8, A5, A6b, A7, A9, A10 (je ein früh testbarer Stand, siehe `-06-`); A6a vorab. Spielerwahl A0 und das Kartenbild stehen in `-06-`.
---

### Aufgabe A6a: Notenbild (rein, in Node testbar)

> **Nach der Qualitätsprüfung nachgebessert (maßgeblich ist der Code in `ansicht.js`):** Töne nur von c4 bis c6 (sonst wirft `tonStufe`), Takt und Dauer werden geprüft und werfen verständliche Fehler, das `aria-label` lautet „Notenbild im 4/4-Takt, 8 Noten“, die Stiellänge reicht bis zur mittleren Linie, die Tests prüfen Lage und Richtung, nicht nur Anzahlen.

**Dateien:** Ändern `ansicht.js` (Abschnitt „Geometrie“), `tests/ansicht.test.js`.

- [ ] **Schritt 1: Test schreiben** (an `tests/ansicht.test.js` anhängen; die Datei hat `require('../ansicht.js')` schon im Kopf, dort `notenbild` in die Destrukturierung aufnehmen)

```js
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
```
- [ ] **Schritt 2: Testlauf, erwartet rot** (`notenbild is not a function`): `node --test tests/ansicht.test.js`.
- [ ] **Schritt 3: Code in `ansicht.js`** nach `punktBei` (der Notenschlüssel fehlt mit Absicht: Kinder lesen Verlauf und Rhythmus, Tonhöhen nur relativ; ein Schlüssel kann später als Bild dazukommen):

```js
/* ---------- Notenbild (rein, in Node testbar) ---------- */
/* Ton → Stufe auf dem Fünfliniensystem: e4 (untere Linie) ist 0, jede Linie und jeder Zwischenraum zählt eine Stufe. */
const TONSTUFE={c:0,d:1,e:2,f:3,g:4,a:5,b:6};
function tonStufe(ton){
  const m=typeof ton==='string'?ton.match(/^([a-g])([#b]?)(\d)$/):null;
  if(!m)throw new Error('Ungültiger Ton: '+ton);
  return{stufe:+m[3]*7+TONSTUFE[m[1]]-30,vorzeichen:m[2]}}
/* noten: [[Ton, Dauer in Achteln]], takt: '4/4'. Rückgabe: SVG als Text. */
function notenbild(noten,takt){
  const A=3,Y0=26,X0=22,DX=13,breite=X0+noten.length*DX+4,y=s=>Y0-s*A/2;
  const[zaehler,nenner]=String(takt).split('/').map(n=>parseInt(n,10)||0);
  let svg=`<svg class="noten" viewBox="0 0 ${breite} 40" role="img" aria-label="Notenbild, Takt ${zaehler} Viertel von ${nenner}">`;
  for(let i=0;i<5;i++)svg+=`<line class="ls" x1="2" x2="${breite-2}" y1="${y(i*2)}" y2="${y(i*2)}"/>`;
  svg+=`<text class="tk" x="9" y="${y(6)+2}" text-anchor="middle">${zaehler}</text><text class="tk" x="9" y="${y(2)+2}" text-anchor="middle">${nenner}</text>`;
  noten.forEach(([ton,d],i)=>{
    const{stufe,vorzeichen}=tonStufe(ton),x=X0+i*DX,yy=y(stufe),offen=d>=4,runter=stufe>=4;
    if(vorzeichen)svg+=`<text class="vz" x="${x-6}" y="${yy+1.6}" text-anchor="middle">${vorzeichen==='#'?'♯':'♭'}</text>`;
    for(let s=-2;s>=stufe;s-=2)svg+=`<line class="hl" x1="${x-4}" x2="${x+4}" y1="${y(s)}" y2="${y(s)}"/>`;
    for(let s=10;s<=stufe;s+=2)svg+=`<line class="hl" x1="${x-4}" x2="${x+4}" y1="${y(s)}" y2="${y(s)}"/>`;
    svg+=`<ellipse class="n${offen?' offen':''}" cx="${x}" cy="${yy}" rx="2.4" ry="1.7" transform="rotate(-20 ${x} ${yy})"/>`;
    if(d<8)svg+=runter?`<line class="st" x1="${x-2.3}" x2="${x-2.3}" y1="${yy}" y2="${yy+9}"/>`:`<line class="st" x1="${x+2.3}" x2="${x+2.3}" y1="${yy}" y2="${yy-9}"/>`;
    if(d===1)svg+=runter?`<line class="fl" x1="${x-2.3}" y1="${yy+9}" x2="${x+1}" y2="${yy+5.5}"/>`:`<line class="fl" x1="${x+2.3}" y1="${yy-9}" x2="${x+5.5}" y2="${yy-5.5}"/>`;
    if(d===3||d===6)svg+=`<circle class="pk" cx="${x+4.6}" cy="${stufe%2===0?yy-1.5:yy}" r=".7"/>`});
  return svg+'</svg>'}
```
Die Export-Zeile am Ende wird `module.exports={naechster,pfad,laenge,punktBei,notenbild};`.
- [ ] **Schritt 4: Testlauf, erwartet grün** (`node --test tests/ansicht.test.js`, danach `npm test`).
- [ ] **Schritt 5: Commit** `git commit -am "ansicht: Notenbild als SVG (A6a)"`

---

### Aufgabe A5: Orte mit Zustand, Wissen und Hören-Orte anzeigen

**Dateien:** Ändern `ansicht.js`, `welt.css`; Test: `tests/e2e/akt1.spec.js` (Anlage in A10, hier nur die Zeilen zu diesem Punkt).

Was sich ändert: `antwort()` kennt jetzt `reaktion`, `wissen`, `verweis` (alles in `lines` und `wissen`), `hoeren`, `gespraech`, `karte`. Nach dem Lesen von Wissen ruft die Ansicht `WELT.gelesen` und zeigt „Notiert“. Die ersten drei Einträge sind groß und der Notizbuch-Knopf pulsiert.

- [ ] **Schritt 1: E2E-Zeilen schreiben** (in `tests/e2e/akt1.spec.js`, siehe A10, Abschnitt „Markt“ und „Büro“): Nach dem Antippen der Drehorgel ist `.notiz` sichtbar und enthält „Melodie“; nach dem Kalender enthält `.notiz` „Kalender“; ein zweites Antippen des Kalenders zeigt in `#p .say` das Wort „Notizbuch“.
- [ ] **Schritt 2: Code in `ansicht.js`**

In `antwort`, `case 'ansehen':case 'figur':case 'gegenstand':return sprich(r.lines,weiter);` ersetzen durch:
```js
    case 'ansehen':case 'figur':return sprich(r.lines,()=>{if(r.wissen)notiereWissen(r.wissen);weiter()});
    case 'gegenstand':return sprich(r.lines,weiter);
    case 'hoeren':return hoeren(r,weiter);
    case 'gespraech':return gespraech(r);
    case 'karte':return karteOeffnen(von);
```
Neue Funktionen nach `sprich`:
```js
/* „Notiert“-Hinweis: Die ersten drei Einträge groß und länger, der Notizbuch-Knopf pulsiert; danach nur kurz */
function notiere(text){
  const gross=WELT.zaehle(W.z,'eintraege')<=3,el=document.createElement('div');
  el.className='notiz'+(gross?' gross':'');el.setAttribute('role','status');
  setHTML(el,`<b>📝 Notiert</b><span>${esc(text)}</span>`);
  $('.world').appendChild(el);
  const nb=$('#nbbtn');if(nb){nb.classList.add('puls');later(()=>nb.classList.remove('puls'),gross?4000:1200)}
  later(()=>el.remove(),gross?4000:1800)}
/* Wissen zu Ende gelesen: Flagge setzen, Eintrag im Notizbuch melden */
function notiereWissen(id){
  WELT.gelesen(W.z,id);speichere();
  const w=KATALOG.wissen[id];if(w)notiere(w.text)}
/* Hören-Ort: der Ausschnitt spielt, beim ersten Mal erzählt die Erzählerin und die Noten kommen ins Notizbuch */
function hoeren(r,weiter){
  const m=KATALOG.melodien[r.melodie];
  clip(m.ausschnitt);
  sprich(r.lines,()=>{if(r.erstmals)notiere('Eine Melodie '+m.fundort+'. Die Noten stehen im Notizbuch.');weiter()})}
```
In `pruefeEnde` die beiden Zeilen ersetzen durch:
```js
    return sprich(['P|Geschafft! Das erste von acht Notenblättern ist gerettet.','E|Hier endet der Ausschnitt. Die ganze Geschichte folgt.'],fokus)}
```
CSS an `welt.css` anhängen:
```css
/* „Notiert“-Hinweis und Notizbuch-Knopf */
.welt .notiz{position:absolute;left:50%;top:10px;transform:translateX(-50%);z-index:4;max-width:80%;background:var(--card);border:2px solid var(--gold);border-radius:12px;padding:6px 12px;font-size:15px;text-align:center}
.welt .notiz b{display:block}
.welt .notiz.gross{font-size:18px;padding:10px 16px;box-shadow:0 0 0 4px #f2c14e66}
.nbbtn{position:absolute;right:72px;top:8px;z-index:3;width:56px;height:56px;border-radius:50%;background:var(--card);border:2px solid var(--gold);font-size:26px;padding:0}
.nbbtn.puls{box-shadow:0 0 0 6px #f2c14e88;outline:3px solid var(--gold)}
@media (prefers-reduced-motion:no-preference){.nbbtn.puls{animation:nbpuls .8s ease-in-out infinite alternate}@keyframes nbpuls{to{transform:scale(1.12)}}}
```
- [ ] **Schritt 3: Prüfen** (nach `git merge strang/kern` mit K12): `npx playwright test tests/e2e/akt1.spec.js -g "Markt"` , erwartet grün (der Test entsteht in A10; bis dahin im Browser: `python3 -m http.server 8002`, `http://localhost:8002/`, „Los geht’s“, Drehorgel antippen).
- [ ] **Schritt 4: Commit** `git commit -am "ansicht: Orte mit Zustand, Wissen und Hören-Orte (A5)"`

---

### Aufgabe A6b: Notizbuch

**Dateien:** Ändern `ansicht.js`, `welt.css`.

Der Knopf `#nbbtn` sitzt oben rechts neben Pip, ist per Tastatur erreichbar und beschriftet und bleibt auch in Rätseln sichtbar (die Regel für `.world.raetsel` verbirgt nur Leiste und Pip). Das Fenster liegt über dem Spiel, sperrt es per `inert`, pausiert ein laufendes Gespräch und schließt mit Escape.

- [ ] **Schritt 1: E2E-Zeilen** (A10): `#nbbtn` ist sichtbar; nach der Drehorgel zeigt das Notizbuch unter „Melodien“ den Titel „Eine Melodie vom Weihnachtsmarkt“, Escape schließt es; im Rätsel am Klavier ist `#nbbtn` sichtbar.
- [ ] **Schritt 2: Code in `ansicht.js`**

In `startWelt` im HTML nach dem Pip-Knopf `<button class="nbbtn" id="nbbtn" aria-label="Notizbuch öffnen">📒</button>` einfügen und nach `$('#pip').onclick=pipFragt;` `$('#nbbtn').onclick=()=>notizbuch();`. Neue Funktion nach `notiereWissen`:
```js
/* Notizbuch: Fenster über dem Spiel mit den Reitern Melodien, Gelernt, Fragen. Immer erreichbar, auch im Rätsel. */
function notizbuch(tab='melodien'){
  if($('.ov2.notizbuch'))return;
  const nb=WELT.notizbuch(W.z,KATALOG),play=$('.play'),pausiert=!!(talk&&talk.pause);
  if(pausiert)talk.pause();
  const ov=document.createElement('div');
  ov.className='ov2 notizbuch';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Notizbuch');
  const REITER=[['melodien','🎵 Melodien'],['gelernt','📖 Gelernt'],['fragen','❓ Fragen']];
  const inhalt={
    melodien:()=>nb.melodien.length?nb.melodien.map(m=>`<div class="mel"><b>${esc(m.titel)}</b>${notenbild(m.noten,m.takt)}<div class="row2">${clipBtn(m.summen,'🎶 Summen')}${clipBtn(m.ausschnitt,'🔊 Anhören')}</div></div>`).join(''):'<p class="note">Noch keine Melodie notiert. Hör dich in der Stadt um!</p>',
    gelernt:()=>nb.gelernt.length?`<ul class="gel">${nb.gelernt.map(g=>`<li>${esc(g.text)}${g.zusatz?' <small>Zusatz</small>':''}</li>`).join('')}</ul>`:'<p class="note">Noch nichts notiert.</p>',
    fragen:()=>nb.fragen.length?`<ul class="gel">${nb.fragen.map(q=>`<li>${esc(q.text)}</li>`).join('')}</ul>`:'<p class="note">Gerade keine offenen Fragen. Schau dich weiter um!</p>'};
  const zu=()=>{ov.remove();if(play)play.inert=false;stopClip();if(pausiert&&talk)talk.toggle();const b=$('#nbbtn');if(b)b.focus()};
  const zeichne=t=>{
    setHTML(ov,`<div class="mbox"><div class="q">📒 Notizbuch</div><div class="reiter" role="tablist">${REITER.map(([id,n])=>`<button class="btn sm${id===t?'':' alt'}" role="tab" aria-selected="${id===t}" data-t="${id}">${n}${nb[id].length?' ('+nb[id].length+')':''}</button>`).join('')}</div><div class="nbinhalt" role="tabpanel">${inhalt[t]()}</div><button class="btn" id="nbzu">✕ Schließen</button></div>`);
    ov.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{zeichne(b.dataset.t);ov.querySelector('[data-t="'+b.dataset.t+'"]').focus()});
    ov.querySelector('#nbzu').onclick=zu};
  ov.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();zu()}});
  if(play)play.inert=true;
  document.body.appendChild(ov);zeichne(tab);
  ov.querySelector('[data-t]').focus()}
```
CSS an `welt.css`:
```css
/* Notizbuch */
.notizbuch .reiter{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}
.notizbuch .nbinhalt{max-height:50vh;overflow:auto;margin:8px 0}
.notizbuch .mel{border-bottom:1px solid #fff3;padding:8px 0}
.notizbuch svg.noten{height:90px;width:auto;max-width:100%;display:block;background:#fff;border-radius:8px;margin:6px 0} /* feste Höhe: Noten sind bei jedem Stück gleich groß */
.noten .ls,.noten .hl,.noten .st,.noten .fl{stroke:#222;stroke-width:.35;fill:none}
.noten .n{fill:#222}.noten .n.offen{fill:none;stroke:#222;stroke-width:.5}
.noten .tk{font-size:6px;font-weight:700;fill:#222}.noten .vz{font-size:6px;fill:#222}.noten .pk{fill:#222}
.notizbuch .gel{padding-left:20px}.notizbuch .gel li{margin:6px 0}
```
- [ ] **Schritt 3: Prüfen** wie in A5 (nach dem Merge von `kern`): Notizbuch öffnen, Reiter wechseln, Escape, auch im Rätsel.
- [ ] **Schritt 4: Commit** `git commit -am "ansicht: Notizbuch mit Reitern (A6b)"`

---

### Aufgabe A7: Gespräche mit Auswahl

**Dateien:** Ändern `ansicht.js`, `welt.css`.

Ablauf: `ausloesen` liefert `{art:'gespraech',ort,knoten}`. Die Ansicht zeigt die Zeilen des Knotens als Dialog, setzt danach (falls der Knoten Wissen enthält) `gelesen` und zeigt die Antworten als Knöpfe mit Ziffern 1 bis 4. Die gewählte Zeile erscheint kurz als Text, danach folgt `waehle`. „Gespräch beenden“ gibt es immer. Wiederholt sich ein Knoten, stehen dort `lines` und `wiederholt` schon richtig von `WELT.knoten`.

- [ ] **Schritt 1: E2E-Zeilen** (A10, „Arbeitszimmer“): Tschaikowski antippen, Zeilen wegklicken, Antwort „Wer sind Sie eigentlich?“ per Klick, Zeilen wegklicken, `.notiz` zeigt „Wotkinsk“, Antwort „Danke, das merke ich mir.“, dann „Ich schaue mich noch um.“; beim zweiten Antippen erscheint der Knoten „wieder“ („Da bist du ja wieder“). Die Taste „1“ wählt die erste Antwort.
- [ ] **Schritt 2: Code in `ansicht.js`** (nach `hoeren`):

```js
/* Gespräch: Knoten sprechen, dann die Antworten als Knöpfe. Ziffern wählen, „Gespräch beenden“ geht immer. */
function gespraech(r){
  const o=r.ort,g=gen;
  const ende=()=>{document.onkeydown=null;setHTML(panel(),'');mode('task');W.busy=false;pruefeEnde()};
  const zeige=kid=>{
    const k=WELT.knoten(W.z,RAEUME,o,kid);
    sprich(k.lines,()=>{
      if(k.wissen)notiereWissen(k.wissen);
      antworten(kid,k)})};
  const antworten=(kid,k)=>{
    if(g!==gen)return;
    W.busy=true;
    const box=panel(),opt=k.optionen;
    setHTML(box,`<div class="antw" role="group" aria-label="Antworten">${opt.map((a,n)=>`<button class="opt" data-i="${a.i}">${n+1}. ${esc(a.text)}</button>`).join('')}</div><button class="btn sm alt" id="gend">Gespräch beenden</button>`);
    const waehle=i=>{
      document.onkeydown=null;
      const a=opt.find(x=>x.i===i),w=WELT.waehle(W.z,RAEUME,o,kid,i);
      if(!w.ok)return antworten(kid,k);
      speichere();
      setHTML(box,`<div class="du" aria-live="polite">${esc(a.text)}</div>`);
      later(()=>{if(w.ende||!w.weiter)ende();else zeige(w.weiter)},700)};
    box.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>waehle(+b.dataset.i));
    $('#gend').onclick=ende;
    document.onkeydown=e=>{const n=+e.key;if(n>=1&&n<=opt.length)waehle(opt[n-1].i);if(e.key==='Escape')ende()};
    const erste=box.querySelector('[data-i]');if(erste)erste.focus()};
  zeige(r.knoten)}
```
CSS an `welt.css`:
```css
/* Gespräche: Antworten als große Knöpfe */
.welt .antw{display:flex;flex-direction:column;gap:8px;margin:6px 0}
.welt .antw .opt{text-align:left;min-height:44px;font-size:17px}
.welt .du{font-style:italic;padding:10px 12px;border-left:4px solid var(--gold);background:#ffffff14;border-radius:8px}
```
- [ ] **Schritt 3: Prüfen** (nach dem Merge von `kern`): Gespräch mit Tschaikowski durchspielen, mit Maus und mit den Tasten 1 bis 3, mit „Gespräch beenden“ mittendrin, danach erneut antippen.
- [ ] **Schritt 4: Commit** `git commit -am "ansicht: Gespräche mit Auswahl (A7)"`

---

### Aufgabe A8: Karte als Mittelpunkt

**Dateien:** Ändern `ansicht.js`, `welt.css`.

Alle Stationen sind sichtbar, antippen (oder die Textliste darunter) schickt die Figur dorthin: Die Marke läuft auf `WELT.karteWeg`, dann `WELT.reise`. Die aktuelle Station ist markiert. Die Karte ist modal (`inert` hinter ihr), Escape und „Zurück“ schließen sie.

- [ ] **Schritt 1: E2E-Zeilen** (A10): Wegweiser antippen öffnet `.ov2.karte`, drei Ziel-Knöpfe `button[data-st]`, Klick auf `theater` führt in „Theaterbüro“; der Knopf der aktuellen Station zeigt „📍“.
- [ ] **Schritt 2: Code in `ansicht.js`**

`wechsle` ersetzen (die Karten-Darstellung entfällt, Ausgänge zur Karte laufen über `art:'karte'`):
```js
/* Raumwechsel über Tür oder Platz: eine Überblendung. Die Karte ist ein eigener Weg (karteOeffnen). */
function wechsle(r,von){
  const da=()=>{W.zuletzt=null;zeigeRaum();speichere();W.busy=false;pruefeEnde()};
  const s=$('#stage');
  if(ruhig())return da();
  s.classList.add('aus');later(()=>{da();later(()=>s.classList.remove('aus'),30)},260)}
```
Die alte Funktion `karte(von,nach,fertig)` ganz ersetzen durch:
```js
/* Karte: alle Stationen sichtbar, Antippen schickt die Figur dorthin */
function karteOeffnen(von){
  const aktuell=WELT.stationVon(KARTE,von),S=KARTE.stationen,g=gen,play=$('.play');
  const ov=document.createElement('div');
  ov.className='ov2 karte';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Karte');
  const punkt=id=>[S[id].x,S[id].y];
  const wege=KARTE.wege.map(([a,b,via])=>`<polyline class="kpfad" points="${[punkt(a),...via,punkt(b)].map(p=>p.join(',')).join(' ')}"/>`).join('');
  const pins=Object.entries(S).map(([id,s])=>`<g class="pin${id===aktuell?' hier':''}" data-st="${id}" transform="translate(${s.x} ${s.y})"><circle r="3.4"/><text y="-5.5" text-anchor="middle">${esc(s.name)}</text></g>`).join('');
  setHTML(ov,`<div class="mbox"><div class="q">🗺️ Karte</div><svg viewBox="0 0 160 100" class="kartesvg" aria-hidden="true">${wege}${pins}<g id="kmarke" transform="translate(${S[aktuell].x} ${S[aktuell].y})"><circle r="2.4"/></g></svg><div class="ziele" role="group" aria-label="Ziele">${Object.entries(S).map(([id,s])=>`<button class="btn sm${id===aktuell?' alt':''}" data-st="${id}">${id===aktuell?'📍 ':''}${esc(s.name)}</button>`).join('')}</div><button class="btn sm alt" id="kzu">↩ Zurück</button></div>`);
  let wache=0,unterwegs=false;
  const zu=()=>{clearInterval(wache);ov.remove();if(play)play.inert=false};
  const bleibe=()=>{zu();W.busy=false;fokus()};
  const fahre=id=>{
    if(unterwegs)return;
    if(id===aktuell)return bleibe();
    const pts=WELT.karteWeg(KARTE,aktuell,id);if(!pts)return;
    unterwegs=true;ov.querySelectorAll('button').forEach(b=>b.disabled=true);
    animiere(pts,38,(x,y)=>{const m=$('#kmarke');if(m)m.setAttribute('transform',`translate(${x.toFixed(2)} ${y.toFixed(2)})`)},
      ()=>{zu();if(g!==gen)return;WELT.reise(W.z,RAEUME,KARTE,id);W.zuletzt=null;zeigeRaum();speichere();W.busy=false;pruefeEnde()})};
  ov.querySelectorAll('[data-st]').forEach(e=>e.onclick=()=>fahre(e.dataset.st));
  ov.querySelector('#kzu').onclick=bleibe;
  ov.addEventListener('keydown',e=>{if(e.key==='Escape'&&!unterwegs){e.stopPropagation();bleibe()}});
  if(play)play.inert=true;
  document.body.appendChild(ov);
  wache=setInterval(()=>{if(g!==gen||!ov.isConnected)zu()},250);
  ov.querySelector('button[data-st]:not(.alt)').focus()}
```
`welt.css`: bei `.kartesvg .pin.ziel circle` ersetzen durch `.kartesvg .pin.hier circle{fill:#4cc38a}`; Zeilen für die Zielknöpfe:
```css
.ov2.karte .ziele{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:8px 0}
.kartesvg .pin{cursor:pointer}
```
- [ ] **Schritt 3: Prüfen:** Wegweiser auf dem Markt, alle drei Stationen, Escape, „Zurück“, Fahrt in die aktuelle Station, Reduzierte Bewegung (Marke springt).
- [ ] **Schritt 4: Commit** `git commit -am "ansicht: Karte als Mittelpunkt mit Stationen (A8)"`

---

### Aufgabe A9: Rätsel „Welches Stück passt?“

**Dateien:** Ändern `ansicht.js`, `welt.css`.

- [ ] **Schritt 1: E2E-Zeilen** (A10): Klavier mit gewähltem Notenblatt antippen: im Panel steht `.passt` mit einem Notenbild (`svg.noten`), einem Summen-Knopf und drei Klang-Knöpfen; ein falscher Klick färbt den Knopf mit `.bad`, ein richtiger setzt `.ok`.
- [ ] **Schritt 2: Code in `ansicht.js`**: in `loese(q,id)` nach der Zeile für `q.hear` einfügen:
```js
  if(q.passt){passtRaetsel(q,ende);return zurueck()}
```
und neue Funktion nach `loese`:
```js
/* „Welches Stück passt?“: das Blatt mit Notenbild und Summen, drei Ausschnitte als Knöpfe 1 bis 3 ohne Namen, gemischt. */
function passtRaetsel(q,ende){
  const mel=KATALOG.melodien,ziel=mel[q.passt],opts=shuf(q.optionen.map(id=>({id,ok:id===q.passt}))),box=panel();
  setHTML(box,`<div class="q">Welcher Klang passt zu den Noten auf deinem Blatt?</div><div class="passt"><div class="blatt">${notenbild(ziel.noten,ziel.takt)}${clipBtn(ziel.summen,'🎶 Summen')}</div><div class="klaenge">${opts.map((v,n)=>`<div class="kl"><button class="btn sm alt" data-clip="${mel[v.id].ausschnitt}" aria-label="Klang ${n+1} anhören">▶ ${n+1}</button><button class="opt" data-i="${n}">Das ist Klang ${n+1}</button></div>`).join('')}</div></div><div id="fb"></div>`);
  let fertig=false;
  box.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{
    if(fertig)return;
    const v=opts[+b.dataset.i];
    if(v.ok){fertig=true;stopClip();b.classList.add('ok');box.querySelectorAll('.opt').forEach(x=>x.disabled=true);setHTML($('#fb'),'');solved(box,ende)}
    else{shake(b);b.classList.add('bad');b.disabled=true;stopClip();hintLine(q.why)}})}
```
CSS:
```css
/* Rätsel „Welches Stück passt?“ */
.welt .passt{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:start}
.welt .passt svg.noten{height:90px;width:auto;max-width:100%;background:#fff;border-radius:8px;margin-bottom:6px}
.welt .passt .kl{display:flex;gap:6px;margin-bottom:6px}
@media (max-height:480px){.welt .passt{gap:6px}.welt .passt .opt{min-height:38px;font-size:15px}}
```
- [ ] **Schritt 3: Prüfen:** Klavier-Rätsel im Browser spielen, Summen-Knopf (stumm, bis `medien` M2 die Dateien liefert, das Spiel darf deshalb nicht stocken), niedriges Querformat 568×320.
- [ ] **Schritt 4: Commit** `git commit -am "ansicht: Rätsel Welches Stück passt (A9)"`

---

### Aufgabe A10: Browser-Tests des Akt-1-Ausschnitts

**Dateien:** Anlegen `tests/e2e/akt1.spec.js`; Ändern `tests/e2e/prototyp.spec.js`. In `AGENTS.md` die Zeile `ansicht` um `tests/e2e/akt1.spec.js` ergänzen (gemeinsame Datei, Absprache laut Übersicht).

- [ ] **Schritt 1: `tests/e2e/akt1.spec.js` schreiben**

```js
/* Akt-1-Ausschnitt im Browser: Markt, Karte, Büro, Arbeitszimmer, Buchladen, Notizbuch, Gespräche, Rätsel am Klavier. */
const { test, expect } = require('@playwright/test');

const ort = (page, id) => page.locator(`#sc [data-id="${id}"]`);
const titel = page => page.locator('.hud b');
const talk = page => page.locator('.play[data-mode="talk"]');
const slot = (page, g) => page.locator(`#inv .slot[data-g="${g}"]`);
const antwort = (page, text) => page.locator('#p .antw .opt', { hasText: text });

async function spricht(page) {
  await talk(page).waitFor({ timeout: 15000 });
  for (let i = 0; i < 14 && (await talk(page).count()); i++) {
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
async function reise(page, station, raumTitel) {
  await page.locator('.ov2.karte').waitFor();
  await page.locator(`.ov2.karte button[data-st="${station}"]`).click();
  await expect(titel(page)).toContainText(raumTitel);
}
/* Spricht mit einer Person, wählt die Antworten der Reihe nach und beendet das Gespräch (sonst bleibt das Spiel beschäftigt) */
async function gespraech(page, id, wahl) {
  await ort(page, id).click();
  for (const w of wahl) {
    await spricht(page);
    await antwort(page, w).click();
  }
  await spricht(page);
  await page.locator('#gend').click();
  await expect(page.locator('#p .antw')).toHaveCount(0);
}

test('Akt 1: vom Markt bis zum ersten Notenblatt, in freier Reihenfolge der Stationen', async ({ page }) => {
  const fehler = [];
  page.on('pageerror', e => fehler.push(e.message));
  await neuesSpiel(page);
  await expect(titel(page)).toContainText('Weihnachtsmarkt');
  await expect(page.locator('#nbbtn')).toBeVisible();

  // Markt: Pip, Drehorgel (Hören, Notizbuch), Marktstand
  await ort(page, 'hebel').click(); await spricht(page);
  await ort(page, 'drehorgel').click(); await spricht(page);
  await expect(page.locator('.notiz').last()).toContainText('Melodie');
  await page.locator('#nbbtn').click();
  await expect(page.locator('.ov2.notizbuch .mel b')).toContainText('Eine Melodie vom Weihnachtsmarkt');
  await page.keyboard.press('Escape');
  await expect(page.locator('.ov2.notizbuch')).toHaveCount(0);
  await ort(page, 'stand').click(); await spricht(page);
  await expect(page.locator('#inv .slot')).toHaveCount(1);

  // Karte: alle drei Stationen, weiter ins Theater
  await ort(page, 'wegweiser').click();
  await expect(page.locator('.ov2.karte button[data-st]')).toHaveCount(3);
  await reise(page, 'theater', 'Theaterbüro');

  // Büro: Kalender gibt Wissen, ein zweites Antippen verweist aufs Notizbuch
  await ort(page, 'kalender').click(); await spricht(page);
  await expect(page.locator('.notiz').last()).toContainText('Kalender');
  await ort(page, 'kalender').click();
  await talk(page).waitFor();
  await expect(page.locator('#p .say')).toContainText('Notizbuch');
  await spricht(page);
  await ort(page, 'spieluhr').click(); await spricht(page);
  await ort(page, 'papierkorb').click(); await spricht(page);
  await slot(page, 'blatt_a').click(); await slot(page, 'blatt_b').click(); await spricht(page);
  await expect(slot(page, 'notenblatt')).toHaveCount(1);

  // Schublade: Zahlenschloss mit der Zahl aus dem Notizbuch
  await ort(page, 'schublade').click();
  for (const k of ['1', '8', '9', '2']) await page.locator(`.keys [data-k="${k}"]`).click();
  await page.locator('#nx').click().catch(() => {});
  await spricht(page);
  await expect(slot(page, 'schluessel')).toHaveCount(1);

  // Tür mit dem Schlüssel, Arbeitszimmer
  await slot(page, 'schluessel').click(); await ort(page, 'tuer').click();
  await expect(titel(page)).toContainText('Arbeitszimmer');

  // Klavier ist noch gesperrt: Melodien fehlen
  await slot(page, 'notenblatt').click(); await ort(page, 'klavier').click();
  await talk(page).waitFor();
  await expect(page.locator('#p .say')).toContainText('Melodien');
  await spricht(page);

  // Gespräch mit Tschaikowski: Lebenslauf, dann gehen
  await ort(page, 'tsch').click(); await spricht(page);
  await antwort(page, 'Wer sind Sie eigentlich?').click(); await spricht(page);
  await expect(page.locator('.notiz').last()).toContainText('Wotkinsk');
  await antwort(page, 'Danke, das merke ich mir.').click(); await spricht(page);
  await antwort(page, 'Ich schaue mich noch um.').click();
  await expect(page.locator('#p .antw')).toHaveCount(0);

  // Zurück ins Büro, auf die Straße, in den Buchladen
  await ort(page, 'treppe').click();
  await ort(page, 'strasse').click();
  await reise(page, 'buchladen', 'Buchladen');
  await ort(page, 'musikdose').click(); await spricht(page);
  await ort(page, 'buchhaendler').click(); await spricht(page);
  await antwort(page, 'Was ist das für ein Buch').click(); await spricht(page);
  await expect(page.locator('.notiz').last()).toContainText('1816');
  await antwort(page, 'Danke!').click(); await spricht(page);
  await antwort(page, 'Ich schaue mich nur um.').click();

  // Tschaikowski nennt die Melodien beim Namen
  await ort(page, 'tuer_raus').click();
  await reise(page, 'theater', 'Theaterbüro');
  await ort(page, 'tuer').click();
  await expect(titel(page)).toContainText('Arbeitszimmer');
  await gespraech(page, 'tsch', ['Ich habe unterwegs Melodien gehört.', 'Die von der Drehorgel auf dem Markt.']);

  // Klavier: das Rätsel; ein Klick nach dem anderen, bis der richtige Klang gefunden ist
  await slot(page, 'notenblatt').click(); await ort(page, 'klavier').click();
  await expect(page.locator('#p .passt svg.noten')).toBeVisible();
  await expect(page.locator('#nbbtn')).toBeVisible();
  const opts = page.locator('#p .passt .opt');
  await expect(opts).toHaveCount(3);
  for (let i = 0; i < 3; i++) {
    await opts.nth(i).click();
    if (await page.locator('#p .passt .opt.ok').count()) break;
  }
  await expect(page.locator('#p .passt .opt.ok')).toHaveCount(1);
  await page.locator('#nx').click(); await spricht(page);

  // Notenpult: erstes Blatt, Ende des Ausschnitts
  await slot(page, 'notenblatt').click(); await ort(page, 'notenpult').click(); await spricht(page);
  await talk(page).waitFor();
  await expect(page.locator('#p .say')).toContainText('acht');
  await spricht(page);
  expect(fehler).toEqual([]);
});

test('Notizbuch: Reiter Gelernt und Fragen, Zusatzwissen ist gekennzeichnet', async ({ page }) => {
  await neuesSpiel(page);
  await ort(page, 'drehorgel').click(); await spricht(page);
  await page.locator('#nbbtn').click();
  await page.locator('.ov2.notizbuch [data-t="fragen"]').click();
  await expect(page.locator('.ov2.notizbuch .nbinhalt')).toContainText('Was war das für eine Melodie');
  await page.locator('.ov2.notizbuch [data-t="gelernt"]').click();
  await expect(page.locator('.ov2.notizbuch .nbinhalt')).toContainText('Noch nichts notiert');
});
```
- [ ] **Schritt 2: Testlauf, erwartet grün** nach dem Merge von `strang/kern` mit K12: `npx playwright test tests/e2e/akt1.spec.js`. Beim ersten Lauf können kleine Selektoren (zum Beispiel die Knöpfe nach `solved`) abweichen: den Test an das tatsächliche Verhalten anpassen, nie umgekehrt. Fehlt `audio/mel/…`, bleibt der Summen-Knopf stumm, das Spiel läuft weiter.
- [ ] **Schritt 3: Alte Tests nachziehen.** `npx playwright test tests/e2e/prototyp.spec.js` zeigt, was am neuen Inhalt scheitert. Den ersten Test („Prototyp: vom Markt bis zum ersten Notenblatt“) und alle Tests, die Orte oder Texte des alten Prototyps nennen (`zum_theater`, `#kgo`, `zum_markt`, `zurueck`, `Klavier` mit Auswahl „Marsch“), entfernen oder auf die neuen Ids umstellen. Die Tests zum Zahlenschloss im niedrigen Querformat laufen über die Schublade im Büro weiter (Raum erreichen über Karte, Markt, `wegweiser`, `theater`). Jeder gestrichene Test steht im Commit-Text mit Grund.
- [ ] **Schritt 4: Qualitätstor** `npm test && npm run test:e2e` (erwartet: alle grün, ein `todo` zu den Summen-Dateien).
- [ ] **Schritt 5: Commit**
```bash
git add tests/e2e/akt1.spec.js tests/e2e/prototyp.spec.js
git commit -m "ansicht: Browser-Tests des Akt-1-Ausschnitts, alte Tests nachgezogen (A10)"
```

---

### Aufgabe A11: Strangdatei aktualisieren

- [ ] `docs/arbeit/ansicht.md`: Stand (A5 bis A10 erledigt, Testzahlen), Nächster Schritt (iPad und Kindertest, dann Rätselart „Die andere Hälfte“, Celesta zusammensetzen, Instrumentensammlung im Notizbuch), Wünsche an `medien` (Summen-Dateien `audio/mel/<id>-summen.mp3`, Platzhalterbild Buchladen ersetzen, endgültige Karte), an den Auftraggeber (Sprecher `B` in `app.js` und `data.js`, `?v=`, Paket, `AGENTS.md`-Tabelle).
- [ ] `git commit -am "ansicht: Strangdatei nach A5 bis A10"`
