# Stufen, erzeugte Dokumente und Regeln für Mechaniken: Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Ziel:** README, `STATUS.md` und Drehbuch sind auf jedem Branch nachweislich aktuell; die Regeln für Stufen, Mechaniken und Konzeptfragen stehen in `AGENTS.md`, die Lehren in `LESSONS.md`.

**Aufbau:** Ein neues Werkzeug `tools/stand.js` schreibt und prüft einen markierten Block in `README.md` und `STATUS.md` und gibt den Stand der Branches aus. `npm test` ruft die Prüfungen zuerst auf, ein prüfender Hook tut dasselbe vor dem Commit. Alles Weitere ist Text.

**Technik:** Node (nur Standardbibliothek, `node:test`), Git, Shell. Entwurf: `docs/superpowers/specs/2026-12-17-stufen-doku-mechaniken-design.md`.

**Ort:** Arbeitsordner `.worktrees/integration`, Branch `integration/prototyp`. Alle Befehle dort. Commit-Nachrichten deutsch, mit der Zeile `Co-Authored-By: Claude <noreply@anthropic.com>` am Ende.

**Abweichungen vom Entwurf (im Entwurf nachgeführt, Aufgabe 1):**
- Der Block nennt keine Testzahlen. Die Browser-Tests entstehen in Schleifen, eine gezählte Zahl wäre falsch.
- `tools/paket.js` bleibt unverändert: Es nimmt nur aufgezählte Dateien und Ordner auf, `werkstatt/` ist also von selbst draußen. Ein Test hält das fest.
- Keine neue Version. `README.md`, `STATUS.md`, `tools/`, `docs/` und `werkstatt/` gehören nicht zum Paket, die Spielenden bekommen keinen Update-Hinweis. `main` rückt mit Commits „gemeinsam: …“ vor, wie schon bisher zwischen zwei Versionen.

---

## Dateien

| Datei | Aufgabe |
|---|---|
| `tools/stand.js` (neu) | Block „Stand“ lesen, schreiben, prüfen; Tabelle der Branches |
| `tests/stand.test.js` (neu) | Tests dazu |
| `tools/hooks/pre-commit` (neu) | prüfender Hook |
| `werkstatt/index.html` (neu) | Liste der Mechaniken in der Werkstatt |
| `tests/paket.test.js` | ein Test: `werkstatt/` nicht im Paket |
| `package.json` | Skripte `doku`, `pruefe:doku`, `stand`; `test` ruft `pruefe:doku` zuerst |
| `README.md`, `STATUS.md` | Marken und Block; `STATUS.md` auch erzählender Teil |
| `AGENTS.md`, `docs/arbeit/README.md`, `docs/arbeit/integration.md` | Regeln und Routine |
| `../../../agent-project-setup/LESSONS.md` (außerhalb des Repositorys) | Lehren |

---

### Aufgabe 1: Entwurf an die Abweichungen anpassen

**Dateien:** Ändern: `docs/superpowers/specs/2026-12-17-stufen-doku-mechaniken-design.md`

- [ ] **Schritt 1:** Im Abschnitt „Inhalt des Blocks ‚Stand‘“ die Zeile mit „Zahl der Räume, Zahl der Unit-Tests …“ ersetzen durch: `- Zahl der Räume der Spielwelt (Testzahlen stehen nicht im Block: Die Browser-Tests entstehen in Schleifen und lassen sich nicht aus den Dateien zählen),`
- [ ] **Schritt 2:** Im Abschnitt „Werkstatt“ die Zeile „Nicht im Offline-Paket: …“ ersetzen durch: `- Nicht im Offline-Paket: `tools/paket.js` nimmt nur aufgezählte Dateien und Ordner auf; ein Test hält fest, dass `werkstatt/` nicht dazugehört.`
- [ ] **Schritt 3:** Im Abschnitt „Umsetzung“ „`tools/paket.js` (Ausschluss, Absprache mit dem Strang `offline`, der ruht), “ streichen und den Satz „Veröffentlicht als 0.19.2-alpha; für die Spielenden ändert sich nichts.“ ersetzen durch: „Ohne neue Version: Nichts davon gehört zum Paket, `main` rückt mit Commits ‚gemeinsam: …‘ vor.“ Im Abschnitt „Prüfung des Ergebnisses“ „`tests/paket.test.js`: keine Datei aus `werkstatt/` im Paket.“ stehen lassen.
- [ ] **Schritt 4:** `git commit -am "Entwurf: Block ohne Testzahlen, Paket unverändert, keine neue Version"`

### Aufgabe 2: `tools/stand.js`, Block lesen, schreiben, prüfen

**Dateien:** Neu: `tools/stand.js`, `tests/stand.test.js`

- [ ] **Schritt 1: Tests schreiben** (`tests/stand.test.js`)

```js
/* Tests für tools/stand.js: Block „Stand“ in README.md und STATUS.md, Tabelle der Branches. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const{spawnSync}=require('node:child_process');
const{lese,block,setze,schreibe,veraltet,ANFANG,ENDE}=require('../tools/stand.js');

const INDEX=v=>`<meta name="stand" content="16.12.2026">\n<script src="app.js?v=${v}"></script>\n<script src="welt.js?v=${v}"></script>\n`;
const RAEUME=`const RAEUME={a:{},b:{},c:{}};const AKTE=[{akt:1,titel:'Eins',freigegeben:true},{akt:2,titel:'Zwei',freigegeben:false}];module.exports={RAEUME,AKTE};\n`;
const DOKU=`# Titel\n\n${ANFANG}\nalt\n${ENDE}\n\nText danach\n`;
function ordner(t){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'stand-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const datei=(rel,inhalt)=>fs.writeFileSync(path.join(root,rel),inhalt);
  datei('index.html',INDEX('1.2.3'));datei('raeume.js',RAEUME);datei('README.md',DOKU);datei('STATUS.md',DOKU);
  return{root,datei}}

test('lese: Version, Datum, Räume, Akte',(t)=>{
  const{root}=ordner(t);
  assert.deepEqual(lese(root),{version:'1.2.3',datum:'16.12.2026',raeume:3,akte:[{akt:1,titel:'Eins',frei:true},{akt:2,titel:'Zwei',frei:false}]});
});
test('lese: verschiedene Versionen an ?v= sind ein Fehler',(t)=>{
  const{root,datei}=ordner(t);
  datei('index.html',INDEX('1.2.3')+'<script src="x.js?v=9"></script>');
  assert.throws(()=>lese(root),/genau eine Version/);
});
test('block: nennt Version, Datum, freigegebene und gesperrte Akte, bei gleichen Daten byteweise gleich',(t)=>{
  const{root}=ordner(t),b=block(lese(root));
  assert.ok(b.startsWith(ANFANG+'\n')&&b.endsWith('\n'+ENDE));
  assert.match(b,/Version 1\.2\.3 vom 16\.12\.2026/);
  assert.match(b,/3 Räume/);
  assert.match(b,/freigegeben: Akt 1 „Eins“/);
  assert.match(b,/noch gesperrt: Akt 2 „Zwei“/);
  assert.equal(b,block(lese(root)));
});
test('setze: ersetzt nur den Block; fehlende Marken sind ein Fehler',()=>{
  assert.equal(setze(DOKU,ANFANG+'\nneu\n'+ENDE),`# Titel\n\n${ANFANG}\nneu\n${ENDE}\n\nText danach\n`);
  assert.throws(()=>setze('# ohne Marken\n','x'),/Marken/);
});
test('schreibe und veraltet: nach dem Schreiben aktuell, nach geänderter Version veraltet mit Dateinamen',(t)=>{
  const{root,datei}=ordner(t);
  assert.deepEqual(veraltet(root),['README.md','STATUS.md']);
  schreibe(root);
  assert.deepEqual(veraltet(root),[]);
  assert.match(fs.readFileSync(path.join(root,'README.md'),'utf8'),/Text danach/);
  datei('index.html',INDEX('1.2.4'));
  assert.deepEqual(veraltet(root),['README.md','STATUS.md']);
});
test('Aufruf --pruefen: Exit 1 und Dateiname, wenn veraltet; Exit 0 nach dem Schreiben',(t)=>{
  const{root}=ordner(t),lauf=a=>spawnSync(process.execPath,[path.join(__dirname,'../tools/stand.js'),...a,'--quelle',root],{encoding:'utf8'});
  const rot=lauf(['--pruefen']);
  assert.equal(rot.status,1);assert.match(rot.stderr,/README\.md/);assert.match(rot.stderr,/npm run doku/);
  assert.equal(lauf([]).status,0);
  assert.equal(lauf(['--pruefen']).status,0);
});
```

- [ ] **Schritt 2: Rot sehen.** `node --test tests/stand.test.js` → schlägt fehl mit `Cannot find module '../tools/stand.js'`.

- [ ] **Schritt 3: Werkzeug schreiben** (`tools/stand.js`)

```js
#!/usr/bin/env node
"use strict";
/* Stand: hält den erzeugten Block „Stand“ in README.md und STATUS.md aktuell und zeigt den Stand der Branches.
   Aufruf: node tools/stand.js             schreibt den Block zwischen den Marken in README.md und STATUS.md
           node tools/stand.js --pruefen   Exit 1 und Dateinamen, wenn ein Block nicht zu den Dateien passt
           node tools/stand.js --branches  Tabelle aller Branches gegenüber main (schreibt nichts)
           weiterer Schalter: --quelle <Ordner> (Standard: der Ordner über tools/)
   Der Block enthält nur, was aus den Dateien des Branches ablesbar ist (Version, Datum, Räume, Akte), keine Commit-Nummern:
   Gleiche Dateien ergeben byteweise denselben Block. Nach einem Merge nie von Hand auflösen, sondern neu erzeugen. */
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');

const DATEIEN=['README.md','STATUS.md'];
const ANFANG='<!-- stand:anfang -->',ENDE='<!-- stand:ende -->';

function lese(root){
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const v=[...new Set([...html.matchAll(/\?v=([^"'&\s]+)/g)].map(m=>m[1]))];
  if(v.length!==1)throw new Error('index.html: genau eine Version an allen ?v= erwartet, gefunden: '+(v.join(', ')||'keine'));
  const m=html.match(/<meta name="stand" content="([^"]*)">/);
  if(!m)throw new Error('index.html: <meta name="stand" content="…"> nicht gefunden');
  const datei=path.resolve(root,'raeume.js');
  delete require.cache[require.resolve(datei)];
  const D=require(datei);
  return{version:v[0],datum:m[1],raeume:Object.keys(D.RAEUME).length,akte:D.AKTE.map(a=>({akt:a.akt,titel:a.titel,frei:!!a.freigegeben}))}}

function block(d){
  const nenne=l=>l.length?l.map(a=>`Akt ${a.akt} „${a.titel}“`).join(', '):'keine';
  return[ANFANG,
    '<!-- Erzeugt mit `npm run doku` (tools/stand.js). Nicht von Hand ändern, nach einem Merge neu erzeugen. -->',
    `**Stand dieses Branches:** Version ${d.version} vom ${d.datum} · ${d.raeume} Räume der Spielwelt · freigegeben: ${nenne(d.akte.filter(a=>a.frei))} · noch gesperrt: ${nenne(d.akte.filter(a=>!a.frei))}`,
    ENDE].join('\n')}

function setze(text,b){
  const a=text.indexOf(ANFANG),e=text.indexOf(ENDE);
  if(a<0||e<a)throw new Error(`Marken ${ANFANG} und ${ENDE} nicht gefunden`);
  return text.slice(0,a)+b+text.slice(e+ENDE.length)}

function soll(root){
  const b=block(lese(root));
  return DATEIEN.map(f=>{
    const ist=fs.readFileSync(path.join(root,f),'utf8');
    try{return{f,ist,neu:setze(ist,b)}}catch(x){throw new Error(f+': '+x.message)}})}
const schreibe=root=>{for(const s of soll(root))if(s.ist!==s.neu)fs.writeFileSync(path.join(root,s.f),s.neu)};
const veraltet=root=>soll(root).filter(s=>s.ist!==s.neu).map(s=>s.f);

if(require.main===module){
  const arg=process.argv.slice(2),i=arg.indexOf('--quelle');
  const root=i>=0?path.resolve(arg[i+1]):path.join(__dirname,'..');
  try{
    if(arg.includes('--branches'))process.stdout.write(branches(root)+'\n');
    else if(arg.includes('--pruefen')){
      const v=veraltet(root);
      if(v.length){console.error('Block „Stand“ veraltet in: '+v.join(', ')+'. Bitte `npm run doku` ausführen.');process.exit(1)}
      console.log('Block „Stand“ ist aktuell')}
    else{schreibe(root);console.log('Block „Stand“ geschrieben: '+DATEIEN.join(', '))}
  }catch(x){console.error(x.message);process.exit(1)}
}
function branches(){throw new Error('--branches folgt in Aufgabe 3')}
module.exports={lese,block,setze,schreibe,veraltet,branches,ANFANG,ENDE,DATEIEN};
```

- [ ] **Schritt 4: Grün sehen.** `node --test tests/stand.test.js` → 6 bestanden.
- [ ] **Schritt 5: Commit.** `git add tools/stand.js tests/stand.test.js && git commit -m "gemeinsam: tools/stand.js schreibt und prüft den Block „Stand“ in README.md und STATUS.md"` (Hinweis: `npm test` ist hier noch unverändert und grün.)

### Aufgabe 3: `--branches`

**Dateien:** Ändern: `tools/stand.js`, `tests/stand.test.js`

- [ ] **Schritt 1: Test anhängen** (`tests/stand.test.js`)

```js
test('--branches: voraus, zurück, Urteil; schreibt keine Datei',(t)=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'stand-git-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const git=(...a)=>{const r=spawnSync('git',['-c','user.name=t','-c','user.email=t@t','-c','commit.gpgsign=false',...a],{cwd:root,encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r.stdout};
  git('init','-q','-b','main');
  fs.writeFileSync(path.join(root,'a'),'1');git('add','.');git('commit','-q','-m','eins');
  git('branch','fertig');
  git('checkout','-q','-b','arbeit');fs.writeFileSync(path.join(root,'b'),'2');git('add','.');git('commit','-q','-m','zwei');
  git('checkout','-q','main');
  const{branches}=require('../tools/stand.js'),aus=branches(root);
  assert.match(aus,/^arbeit\s+1\s+0\s+nein\s+\S+\s+wird gebraucht/m);
  assert.match(aus,/^fertig\s+0\s+0\s+nein\s+\S+\s+ganz in main/m);
  assert.match(aus,/^main\s/m);
  assert.equal(git('status','--porcelain'),'');
});
```

- [ ] **Schritt 2: Rot sehen.** `node --test tests/stand.test.js` → der neue Test scheitert mit „--branches folgt in Aufgabe 3“.

- [ ] **Schritt 3: Funktion ersetzen.** In `tools/stand.js` die Zeile `function branches(){throw …}` ersetzen durch:

```js
/* Spalten: Branch, voraus und zurück gegenüber main, auf GitHub (ja = gleicher Commit, anders, nein), Datum des letzten Commits, Urteil, Arbeitsordner */
function branches(root){
  const git=a=>cp.execFileSync('git',a,{cwd:root,encoding:'utf8'}).trim();
  const refs=git(['for-each-ref','--format=%(refname)\t%(objectname)\t%(committerdate:short)','refs/heads','refs/remotes/origin']).split('\n').filter(Boolean).map(z=>z.split('\t'));
  const lokal=new Map(),fern=new Map();
  for(const[ref,sha,datum]of refs){
    if(ref.startsWith('refs/heads/'))lokal.set(ref.slice(11),{sha,datum});
    else if(!ref.endsWith('/HEAD'))fern.set(ref.slice(20),{sha,datum})}
  const ordner=new Map();let pfad='';
  for(const z of git(['worktree','list','--porcelain']).split('\n')){
    if(z.startsWith('worktree '))pfad=z.slice(9);
    if(z.startsWith('branch refs/heads/'))ordner.set(z.slice(18),pfad)}
  const zeilen=[['Branch','voraus','zurück','GitHub','Datum','Urteil','Arbeitsordner']];
  for(const name of[...new Set([...lokal.keys(),...fern.keys()])].sort()){
    const l=lokal.get(name),f=fern.get(name),ref=l?name:'origin/'+name;
    const[zurueck,voraus]=lokal.has('main')?git(['rev-list','--left-right','--count','main...'+ref]).split(/\s+/):['?','?'];
    const urteil=name==='main'?'Produktion':voraus==='0'?'ganz in main':'wird gebraucht';
    zeilen.push([name+(l?'':' (nur GitHub)'),voraus,zurueck,!f?'nein':l&&l.sha!==f.sha?'anders':'ja',(l||f).datum,urteil,ordner.get(name)||'-'])}
  const breite=zeilen[0].map((_,i)=>Math.max(...zeilen.map(z=>z[i].length)));
  return zeilen.map(z=>z.map((s,i)=>s.padEnd(breite[i])).join('  ').trimEnd()).join('\n')}
```

- [ ] **Schritt 4: Grün sehen.** `node --test tests/stand.test.js` → 7 bestanden. Dann `node tools/stand.js --branches` im Arbeitsordner: Tabelle mit `main`, `integration/prototyp`, `strang/kern` (26 voraus) und den übrigen.
- [ ] **Schritt 5: Commit.** `git commit -am "gemeinsam: tools/stand.js --branches zeigt alle Branches gegenüber main"`

### Aufgabe 4: Marken, Skripte, Prüfung im Tor

**Dateien:** Ändern: `README.md`, `STATUS.md`, `package.json`, `tests/paket.test.js`

- [ ] **Schritt 1: Marken in `README.md`.** Nach der Zeile `**Spielen:** https://olieder.github.io/tschaikowsky-abenteuer/` und einer Leerzeile einfügen:

```markdown
<!-- stand:anfang -->
<!-- stand:ende -->
```

- [ ] **Schritt 2: Marken in `STATUS.md`.** Dieselben zwei Zeilen nach dem ersten Absatz („Lern-App zu Tschaikowskis …“), mit je einer Leerzeile davor und danach. Die Überschrift `# Tschaikowsky-Abenteuer – Stand 2026-12-16` wird zu `# Tschaikowsky-Abenteuer – Stand` (das Datum steht künftig im Block).

- [ ] **Schritt 3: Skripte in `package.json`.** Den Block `"scripts"` ersetzen durch:

```json
  "scripts": {
    "test": "npm run --silent pruefe:doku && node tests/check.js && node --test \"tests/*.test.js\"",
    "test:e2e": "playwright test",
    "paket": "node tools/paket.js",
    "pruefe:paket": "node tools/paket.js --pruefen",
    "drehbuch": "node tools/drehbuch.js",
    "pruefe:drehbuch": "node tools/drehbuch.js --pruefen",
    "pruefe:drehbuch:streng": "node tools/drehbuch.js --pruefen --streng",
    "doku": "node tools/drehbuch.js && node tools/stand.js",
    "pruefe:doku": "node tools/stand.js --pruefen && node tools/drehbuch.js --pruefen",
    "stand": "node tools/stand.js --branches"
  },
```

- [ ] **Schritt 4: Rot sehen.** `npm test` → Exit 1 mit „Block „Stand“ veraltet in: README.md, STATUS.md“.
- [ ] **Schritt 5: Erzeugen.** `npm run doku`, dann `npm test` → grün (1230 und die 7 neuen). In `README.md` steht jetzt „Version 0.19.1-alpha vom 16.12.2026“ mit Akt 1 und 2 als freigegeben.
- [ ] **Schritt 6: Gegenprobe von Hand.** In `index.html` an einer Stelle `0.19.1-alpha` in `0.19.9` ändern → `npm test` rot („genau eine Version“); an allen acht Stellen ändern → rot mit Dateinamen; `git checkout index.html` → grün.
- [ ] **Schritt 7: Test für die Werkstatt** in `tests/paket.test.js` anhängen:

```js
test('baue: der Ordner werkstatt gehört nicht zum Paket',(t)=>{
  const{root,datei}=werkstatt(t);
  datei('werkstatt/index.html','w');datei('werkstatt/takt/index.html','w');
  assert.equal(baue(root).grund.some(f=>f.startsWith('werkstatt')),false);
});
```

`node --test tests/paket.test.js` → grün (das Paket nimmt nur aufgezählte Ordner auf; der Test hält es fest).
- [ ] **Schritt 8: Commit.** `npm run pruefe:paket` (grün, `paket.json` unverändert), dann `git add -A && git commit -m "gemeinsam: npm run doku, pruefe:doku im Tor, Block „Stand“ in README.md und STATUS.md, npm run stand"`

### Aufgabe 5: Prüfender Hook

**Dateien:** Neu: `tools/hooks/pre-commit`

- [ ] **Schritt 1: Datei schreiben.**

```sh
#!/bin/sh
# Vor jedem Commit: Die erzeugten Dokumente müssen zu den Dateien passen. Der Hook prüft nur und ändert nichts.
# Einschalten einmal je Klon (gilt für alle Arbeitsordner): git config core.hooksPath tools/hooks
npm run --silent pruefe:doku || {
  echo "Commit abgebrochen: erst 'npm run doku' ausführen und die erzeugten Dateien mit aufnehmen." >&2
  exit 1
}
```

- [ ] **Schritt 2:** `chmod +x tools/hooks/pre-commit && git add tools/hooks/pre-commit && git commit -m "gemeinsam: prüfender Hook vor dem Commit (tools/hooks)"`
- [ ] **Schritt 3: Einschalten und Gegenprobe.** `git config core.hooksPath tools/hooks`. Dann `index.html` an allen acht Stellen auf `0.19.9` setzen, `git commit -am test` → bricht ab mit „Commit abgebrochen“. `git checkout index.html`. Hinweis: Der Hook liegt erst nach dem Merge von `main` in den Arbeitsordnern der Stränge; bis dahin läuft dort kein Hook (Git findet die Datei nicht und macht weiter).

### Aufgabe 6: Werkstatt

**Dateien:** Neu: `werkstatt/index.html`

- [ ] **Schritt 1: Datei schreiben.**

```html
<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>Werkstatt – Tschaikowsky-Abenteuer</title>
<style>
body{font-family:system-ui,sans-serif;max-width:40rem;margin:2rem auto;padding:0 1rem;line-height:1.5;background:#fdf8ee;color:#2b2118}
a{color:#7a2e1d}
</style>
</head>
<body>
<h1>Werkstatt</h1>
<p>Hier entstehen Rätsel und Spielmechaniken für das <a href="../">Tschaikowsky-Abenteuer</a>, bevor sie ins Spiel kommen. Alles hier ist unfertig und zum Ausprobieren gedacht.</p>
<p>Noch liegt keine Mechanik in der Werkstatt.</p>
</body>
</html>
```

- [ ] **Schritt 2:** `python3 -m http.server 8100` im Arbeitsordner, `http://localhost:8100/werkstatt/` zeigt die Seite; Server beenden. `npm run pruefe:paket` → unverändert grün.
- [ ] **Schritt 3:** `git add werkstatt && git commit -m "gemeinsam: Werkstatt für Mechaniken (werkstatt/, ausgeliefert, nicht im Paket)"`

### Aufgabe 7: `AGENTS.md` und begleitende Dokumente

**Dateien:** Ändern: `AGENTS.md`, `docs/arbeit/README.md`, `docs/arbeit/integration.md`, `STATUS.md`

- [ ] **Schritt 1: `AGENTS.md`, neuer Abschnitt nach „Jede Sitzung beginnt hier“:**

```markdown
## Stufen
| Stufe | Branch | Wer schreibt | Tor |
|---|---|---|---|
| Produktion | `main` | nur die Integration, per `git merge --ff-only` und Tag | ganzes Tor samt Browser-Tests |
| Nächste Version | `integration/prototyp` | Integration (Merges, gemeinsame Dateien, Version) | ganzes Tor vor jedem Push nach `main` |
| Entwicklung | `strang/<name>`, `design/<name>` | je eine Sitzung | `npm test` vor jedem Commit |

`npm run stand` zeigt alle Branches gegenüber `main`. Ein Branch, der ganz in `main` ist und ruht, wird samt Arbeitsordner gelöscht; das entscheidet der Auftraggeber.
```

- [ ] **Schritt 2: `AGENTS.md`, Regel 9 ersetzen durch:**

```markdown
9. **Erzeugte Dateien nie von Hand ändern oder mergen:** `paket.json`, die Zeile `const VERSION=…` in `sw.js`, `docs/drehbuch.md`, `docs/drehbuch.html` und der Block zwischen `<!-- stand:anfang -->` und `<!-- stand:ende -->` in `README.md` und `STATUS.md`. Nach jeder Änderung an Code, Bildern oder Aufnahmen `npm run paket` und `npm run doku`. Nach einem Merge neu erzeugen, nicht Konflikte auflösen. `npm test` ist rot, solange ein erzeugtes Dokument veraltet ist; das gilt auf jeder Stufe. Einmal je Klon `git config core.hooksPath tools/hooks` schaltet die Prüfung vor jedem Commit ein.
```

- [ ] **Schritt 3: `AGENTS.md`, drei neue Regeln nach Regel 13:**

```markdown
14. **Mechaniken und Rätsel:** Vor jedem neuen Rätsel stehen im Entwurf des Akts oder in `docs/entscheidungen.md` kurze Antworten: Warum diese Mechanik, was ist ihr Auftrag? Was lernt das Kind für das Fach? Wie macht sie Spaß? Wiederholen die Kinder sie gern, gibt sie einen Anreiz, das Spiel noch einmal zu spielen? Können die Kinder stolz sein, etwas gemeistert zu haben? Können sie sich daran messen? Gibt es eine bekannte Mechanik, die wenig Erklärung braucht? Einmalig oder wiederholbar und steigerbar? Wie kommt ein Kind weiter, das sie nicht meistert? Dann wird einer von drei Wegen gewählt: direkt einbauen (passt es überhaupt ins Spiel?), ersten Aufschlag einbauen, oder außerhalb rund machen in `werkstatt/<name>/` (eigene Seite, wird ausgeliefert, nicht im Paket) und erst nach Freigabe des Auftraggebers einbauen. Wird eine vorhandene Mechanik überarbeitet, gilt immer die Werkstatt.
15. **Immer ein Weg weiter:** Kein Rätsel hindert ein Kind am Weiterspielen. Jede Mechanik hat einen zweiten Weg, der Aufwand kostet (kein „Überspringen“, keine Lösung, die nach Fehlversuchen von selbst erscheint) und nicht beschämt (kein Text nennt ihn leichter, die Aufgabe zählt als gelöst wie sonst). Er macht die Mechanik leichter (beim Mittippen das Tempo) oder ist ein anderer Lösungsweg; ein anderer Lösungsweg liegt in der Welt wie ein Versteck und bringt etwas Eigenes mit, das Kinder auf dem ersten Weg nicht bekommen. Rätsel, an denen der Fortschritt hängt (wie das lose Plakat), haben keinen zweiten Weg: An ihnen kann man nicht scheitern, und was auf eine falsche Antwort folgt, gehört für alle zum Rätsel und fühlt sich nicht nach Sonderhilfe an (kein „Ich helfe dir“, kein Zähler für Fehlversuche). Der Entwurf markiert sie als „unabdingbar“.
16. **Konzeptfragen:** Offene Fragen zu Konzept und Anforderungen klärt die Koordination vor dem Bau mit dem Auftraggeber: eine Frage nach der anderen, zwei bis vier Antworten zur Auswahl, mit Empfehlung. Die Entscheidung kommt am selben Tag nach `docs/entscheidungen.md`.
```

- [ ] **Schritt 4: `AGENTS.md`, Abschnitt „Qualitätstor“:** im Codeblock die erste Zeile ersetzen durch `npm test                 # pruefe:doku (Block „Stand“, Drehbuch), tests/check.js und alle tests/*.test.js` und darunter die Zeile `npm run doku             # Drehbuch und Block „Stand“ neu erzeugen` einfügen.
- [ ] **Schritt 5: `AGENTS.md`, Dateitabelle:** in der Zeile `ansicht` am Ende `, `werkstatt/**`` anhängen; in der Zeile `gemeinsam` `tools/stand.js`, `tools/hooks/**`, `tests/stand.test.js` ergänzen. In der Tabelle „Dokumente aktuell halten“ die Zeile `| Block „Stand“, Drehbuch | `README.md`, `STATUS.md`, `docs/drehbuch.*` | `npm run doku` nach jeder Änderung, geprüft von `npm test` |` anfügen.
- [ ] **Schritt 6: `docs/arbeit/README.md`:** nach der Zeile mit `npm install` (Zeile 15) den Satz anfügen: „Einmal je Klon `git config core.hooksPath tools/hooks` (prüft vor jedem Commit, ob Drehbuch und Block ‚Stand‘ aktuell sind).“ In den vier Zeilen `git worktree add … design/spielwelt` und im Satz danach `design/spielwelt` durch `main` ersetzen (der Branch ist überholt).
- [ ] **Schritt 7: `docs/arbeit/integration.md`, Routine:** in Schritt 2 der Veröffentlichung „`STATUS.md` und `docs/entscheidungen.md` nachführen“ ersetzen durch „in `STATUS.md` den Abschnitt ‚Stand der Spielwelt‘ nachführen (Überschrift mit Version, was enthalten ist, was ungeprüft ist), `docs/entscheidungen.md` nachführen“; in Schritt 3 `npm run drehbuch` durch `npm run doku` ersetzen. Unter „Wo die Stränge stehen“ den Wunsch an kern anfügen: „**Wunsch an kern:** Sobald die erste Mechanik nach Regel 15 entsteht, zeigt der Suchlauf (`PRUEFUNG.loesbar`) für jede Mechanik mit Geschick, dass das Ziel des Akts auch ohne ihr Gelingen erreichbar ist.“
- [ ] **Schritt 8: `STATUS.md`, erzählender Teil.** Die Überschrift `## Stand der Spielwelt (16.12.2026, Version 0.17.0-alpha: Akt 1 und Akt 2 freigegeben)` ersetzen durch `## Stand der Spielwelt (Version und freigegebene Akte: Block oben)` und direkt darunter, vor dem bisherigen fetten Absatz, einfügen:

```markdown
**Veröffentlicht (17.12.2026):** 0.19.1-alpha. Seit 0.17.0-alpha kamen dazu: „Was ist neu?“, Update-Hinweis und vorläufiges App-Icon (0.18.x), Mittippen mit Erklärung, Einzählen und Zielkreis sowie Stabilitätsbefunde (0.19.0), Plätze der Kinder im Ballettsaal (0.19.1). Akt 2 ist einmal automatisch durchgespielt (A24e), aber nicht unabhängig geprüft, daher `-alpha`. Akt 3 entsteht auf `strang/kern` (K31a bis c fertig, K31d und e offen), seine Klänge liegen auf `strang/medien`; Akt 4 ist entworfen. Wo die Stränge stehen und was als Nächstes kommt: `docs/arbeit/integration.md`. Die folgenden Absätze beschreiben ältere Stände:
```

In der Karte von `STATUS.md` (Abschnitt „Karte“) die Zeile zum Drehbuch um den Satz ergänzen: „`npm run doku` erzeugt Drehbuch und Block ‚Stand‘, `npm run stand` zeigt die Branches (`tools/stand.js`); Werkstatt für Mechaniken: `werkstatt/`.“
- [ ] **Schritt 9:** `npm run doku && npm test` → grün. `git add -A && git commit -m "gemeinsam: AGENTS.md (Stufen, erzeugte Dokumente, Mechaniken, Immer ein Weg weiter, Konzeptfragen), STATUS.md und Übergabe nachgeführt"`

### Aufgabe 8: Lehren für künftige Projekte

**Dateien:** Ändern: `/Users/oliver-marcuseder/01-vibe-coding/agent-project-setup/LESSONS.md` (anderes Projekt; vorher lesen und Form, Sprache und Nummerierung der vorhandenen Einträge übernehmen)

- [ ] **Schritt 1:** Die Datei lesen, dann fünf Einträge in ihrer Form anfügen, mit diesem Inhalt:
  1. **Drehbuch zuerst.** Bei einem Spiel mit Geschichte wird das Drehbuch (Texte, Abläufe, Rätsel) zuerst geschrieben und vom Auftraggeber freigegeben; Umsetzung und Tests richten sich danach, und eine Prüfung vergleicht den Code mit dem Drehbuch. Anlass: Im Tschaikowsky-Abenteuer entstand die Lesefassung erst aus dem fertigen Code, der Auftraggeber sah Texte erst nach dem Bau.
  2. **Mechaniken mit Auftrag und Werkstatt.** Vor jedem Rätsel die Fragen nach Auftrag, Lernen, Spaß, Wiederholen, Stolz, Vergleich, bekannter Mechanik, Steigerung und dem Weg für Kinder, die es nicht schaffen; dann bewusst wählen zwischen direkt einbauen, erstem Aufschlag und Entwicklung außerhalb des Spiels. Überarbeitungen immer außerhalb. Anlass: Das Mittippen wurde im Spiel mehrfach umgebaut.
  3. **Immer ein Weg weiter.** Zweiter Weg mit Aufwand, ohne Beschämung, als eigener Fund; unabdingbare Rätsel ohne Scheitern und ohne fühlbare Sonderhilfe.
  4. **Erzeugte Dokumente mit Prüfung im Tor von Anfang an.** Was sich aus Code ablesen lässt (Version, Stand, Lesefassungen), wird erzeugt, und der Test ist rot, wenn es veraltet ist. Anlass: `STATUS.md` nannte drei Versionen lang einen alten Stand.
  5. **Stufen auf Branches von Anfang an** (Produktion, nächste Version, Entwicklung) mit einer Tabelle, wer wo schreibt; **Konzeptfragen als Auswahlfragen** mit Empfehlung, Entscheidung am selben Tag festhalten.
- [ ] **Schritt 2:** Ist der Ordner ein Git-Repository (`git -C … status`), dort committen: „Lehren aus dem Tschaikowsky-Abenteuer: Drehbuch zuerst, Mechaniken, Weg weiter, erzeugte Dokumente, Stufen“. Nicht pushen.

### Aufgabe 9: Tor, `main`, Stränge

- [ ] **Schritt 1: Ganzes Tor** im Arbeitsordner: `npm test`, `npm run pruefe:paket`, `npm run pruefe:drehbuch:streng`, dann `npm run test:e2e -- --shard=1/3` und `--shard=3/3` als Hintergrundlauf (Ausgabe in eine Datei, nur die Zusammenfassung lesen). Erwartet: 1238 Unit-Tests, 309 und 87 Browser-Tests grün, `paket.json` unverändert.
- [ ] **Schritt 2: Freigabe einholen.** Dem Auftraggeber sagen, dass `main` ohne neue Version vorrückt, und auf sein Ja warten (die Dauerfreigabe gilt für Versionen mit Neuem, das hier ist Ablauf).
- [ ] **Schritt 3:** Im Hauptordner `git merge --ff-only integration/prototyp && git push origin main integration/prototyp`. Danach `curl -s https://olieder.github.io/tschaikowsky-abenteuer/werkstatt/ | grep Werkstatt` (nach ein bis zwei Minuten) und `curl -s …/index.html | grep -o 'app.js?v=[^"]*'` → weiter `0.19.1-alpha`.
- [ ] **Schritt 4: Stränge nachziehen** (je Arbeitsordner `kern`, `ansicht`, `medien`, `ueberarbeitung`, nur wenn dort keine Sitzung arbeitet und der Ordner sauber ist): `git merge main`; bei Konflikten in `docs/drehbuch.*`, `README.md` oder `STATUS.md` im Block die Fassung von `main` nehmen (`git checkout --theirs <Datei>`), dann `npm run doku`, `npm run paket`, `npm test`, Commit „Merge main (Stufen, erzeugte Dokumente), Dokumente neu erzeugt“, `git push origin <branch>`.
- [ ] **Schritt 5: Gedächtnis.** Im Eintrag `ueberarbeitung-spielwelt-2026-12-14.md` den Satz zu `STATUS.md` (0.17.0-alpha) streichen und ergänzen: Regeln 14 bis 16 in `AGENTS.md`, `npm run doku`, `npm run stand`, Werkstatt, Hook. Den Eintrag `erfahrungen-fuer-kuenftige-projekte.md` nur ändern, wenn er etwas nennt, das jetzt falsch ist.
