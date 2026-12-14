# Prototyp 2: Ablauf in Phasen, früh testbare Zwischenstände, Agenten, Bildmaterial zuerst, Sprache zuletzt

> **Dieses Dokument bestimmt die Reihenfolge.** Wo es der Übersicht oder den Strangplänen widerspricht, gilt dieses. Es ergänzt die Aufgaben M0, M3, A0 und V.

**Vorgaben des Auftraggebers (14.12.2026):** Umsetzung mit Subagenten. Kleine Teile früh selbst ausprobieren können. Weitere Agenten müssen sich leicht dazuholen lassen. Bildmaterial und Sprites zuerst, damit alles gleich mit den richtigen Assets entsteht. Sprache zuletzt.

---

## 1 Phasen, Tore und Zwischenstände

Ein **Tor (G)** ist eine Entscheidung des Auftraggebers, ohne die die nächste Phase nicht beginnt. Ein **Zwischenstand (T)** ist etwas, das der Auftraggeber selbst öffnen und ausprobieren kann.

| Phase | Aufgaben (parallel, wo die Spuren verschieden sind) | Tor, Zwischenstand |
|---|---|---|
| **0 Stil und Grundlagen** | M0 Stilprobe (medien) · M1 Klangprobe (medien-klang, braucht das Ja zum Download) · K7, K8, K10 (kern, nur Tests) | **G0** Stil gewählt · **G1** Klang gewählt · **T1** `npm test` grün mit neuen Fähigkeiten |
| **1 Bildmaterial Welle 1** (nach G0) | M3 Spieler (zwei Ausführungen), Szenen, Karte, Buchhändler · K9, K11 (kern) · A0 Spielerwahl (ansicht, sobald die Spielerbilder da sind) | **T2** der bisherige Prototyp mit neuer Heldin oder neuem Helden und neuen Kulissen · **G2** Galerie abgenommen |
| **2 Welt auf den neuen Bildern** | K12 Räume, Karte, Katalog, Gespräche (kern) · A8 Karte · A5 Orte mit Zustand und Hören · A6b Notizbuch · A7 Gespräche · A9 Rätsel (ansicht, in dieser Reihenfolge) | **T3a** Karte, **T3b** Hören und Notizbuch, **T3c** Gespräche, **T3d** Rätsel am Klavier |
| **3 Klang** (nach G1) | M2 Summen rendern (medien-klang), Noten aus K12 | **T4** Summen gegen Ausschnitt hören |
| **4 Zusammenführen** | Z, A10 Browser-Tests, Paket | **T5** Akt 1 ganz, auch auf dem iPad ohne Internet, dann mit Kindern |
| **5 Sprache (zuletzt)** | V | **T6** vertonte Fassung, danach `fertig:true` durch den Auftraggeber |

### Was du wann testest

| Stand | So öffnest du es | Worauf du achtest |
|---|---|---|
| T0 Stilprobe | Die Bilder liegen im Scratchpad, die Pfade nenne ich dir (vier Bilder: Mädchen, Junge, Markt, Karte) | Passt der Stil? Lesbar in klein? Mädchen und Junge als Paar? |
| T1 | `npm test` im Strang `kern`; ich melde die Zahl | nur Zahlen, nichts zu spielen |
| T2 | `python3 -m http.server 8002` im Ordner `.worktrees/ansicht`, `http://localhost:8002/`, „Neues Abenteuer“ | Wahl am Anfang, Held im Raum, Kulissen, Lesbarkeit der Tippstellen auf den neuen Bildern |
| G2 Galerie | `docs/galerie.html` im Ordner `.worktrees/medien` per `python3 -m http.server 8004` | alle Bilder auf einer Seite, hell und dunkel hinterlegt |
| T3a | wie T2, dann Wegweiser antippen | Karte, drei Stationen, Marke läuft, Textliste, Escape |
| T3b | im Markt Drehorgel antippen, Notizbuch-Knopf oben rechts | „Notiert“ groß beim ersten Mal, Reiter, Notenbild, Hinweis im Heft |
| T3c | Arbeitszimmer, Tschaikowski antippen | Antworten wählen, Ziffern, „Gespräch beenden“, andere Antwort beim Wiederkommen |
| T3d | Klavier mit dem Notenblatt | Notenbild, Summen, drei Klänge ohne Namen |
| T4 | Summen-Knopf im Notizbuch und im Rätsel | klingt das nach der Melodie, nach Musik und nicht nach Klingelton? |
| T5 | iPad, Flugmodus nach dem ersten Laden | alles lädt aus dem Speicher, Kinder ohne Hilfe |

---

## 2 Neue Aufgaben

### M0: Stilprobe (Tor G0)

Vier Bilder, um den Stil zu entscheiden, bevor irgendetwas in Serie entsteht. Modell „Nano Banana 2“ (wie die vorhandenen Figuren, mit Bezug auf `docs/medien.md`).

| Bild | Einstellung | Ziel |
|---|---|---|
| Mädchen, Ganzkörper, Blick nach rechts, vor reinem Grün | 2:3, 1K | Sprite-Stil, Lesbarkeit in klein |
| Junge, Ganzkörper, gleiche Kleidung und Farben | 2:3, 1K | als Paar mit dem Mädchen |
| Weihnachtsmarkt Sankt Petersburg 1892, Abend, Schnee, freie Gasse unten | 16:9, 2K | Kulissenstil |
| Stadtkarte Sankt Petersburg im Winter, Bilderbuch-Stil, ohne Beschriftung | 16:9, 2K | Kartenstil |

Stilanker für alle Prompts (nicht den Namen eines Studios nennen): *anime-style illustration in the manner of classic hand-drawn Japanese animated films, warm watercolor-like colors, clean dark-brown outlines, soft cel shading, gentle expressive faces, children's storybook mood, winter in Saint Petersburg in 1892*. Kosten: etwa 440 Credits. Ergebnis: vier Dateien im Scratchpad, dem Auftraggeber mit vollständigen Pfaden genannt. G0 heißt: Stil bestätigt, geändert oder neu.

### M3: Bildmaterial Welle 1 (nach G0)

Spur `medien` (Worktree `.worktrees/medien`, Branch `strang/medien`). Pipeline wie in `docs/medien.md`: Figuren vor einer reinen Farbe erzeugen, die Farbe entfernen (Eckfarbe, bei Bedarf mit `ffmpeg` `colorkey` und `despill`), auf den Inhalt beschneiden, als WebP speichern. **Hintergrundfarbe nach der Kleidung wählen:** Die Stilprobe zeigte dunkelgrüne Mäntel; für Figuren mit grüner Kleidung deshalb reines Magenta (`#FF00FF`), sonst Grün (`#00FF00`). Der Hintergrund darf in der Kleidung nicht vorkommen. Szenen als JPEG, Qualität etwa 80. Jede Datei bekommt einen Eintrag in `docs/medien.md` (Modell, Datum, Prompt, Nachbearbeitung). Zum Festhalten des Stils nach G0 das bestätigte Bild als Bezug (`input`) für alle weiteren Bilder angeben.

| Datei | Format | Inhalt |
|---|---|---|
| `img/spieler/maedchen.webp`, `junge.webp` | 300×500, transparent, höchstens 60 KB | Sprite, Blick nach rechts (links wird gespiegelt), stehend |
| `img/spieler/maedchen-portrait.webp`, `junge-portrait.webp` | 400×400, transparent | Brustbild für die Wahl am Anfang |
| `img/szenen/markt.jpg`, `buero.jpg`, `arbeitszimmer.jpg`, `buchladen.jpg` | 1280×714, höchstens 300 KB | Kulissen, Lage der Dinge siehe unten |
| `img/karte.jpg` | 1280×714 | Stadtplan mit freier Fläche für die Marken |
| `img/fig/buch.webp` | höchstens 520×620, transparent | Buchhändler für die Sprechblase |
| (nach G0 entscheiden) `img/fig/pip.webp`, `tsch.webp`, `erz.webp`, `koenig.webp` | wie bisher | gleiche Dateinamen, Figuren im neuen Stil (kein Codeunterschied) |

**Lage der Dinge in den Szenen** (Koordinaten aus `raeume.js`, Bereich 160×100; die Dinge müssen dort zu sehen sein, ein Spielraum von etwa 10 Einheiten ist erlaubt, sonst passt `kern` die Koordinaten an):

| Szene | Dinge und ungefähre Lage |
|---|---|
| Markt | geschnitzter Nussknacker auf einem Stand rechts oben (137,45); Marktstand rechts Mitte (116,70); Drehorgel links Mitte (50,66); Wegweiser oben Mitte (88,46); unten ein freier Weg (y 84 bis 90) |
| Büro | Wandkalender rechts oben (119,32); Gemälde eines Mannes mit Uniform links oben (62,34); Kommode mit Schublade Mitte (96,62); Spieluhr auf einem Regal links Mitte (62,64); Papierkorb links unten (30,80); Tür rechts (148,58); Fenster oder Ausgang zur Straße links (28,50) |
| Arbeitszimmer | Klavier rechts (116,70); Notenpult rechts oben (121,45); Platz für Tschaikowski Mitte (82,68); Tür oder Treppe links unten (40,82) |
| Buchladen | Bücherregal links oben (40,44) mit einem Nussknacker dazwischen; Tisch mit Musikdose rechts oben (126,44); Platz für den Buchhändler Mitte (96,66); Ladentür links unten (30,80) |

Weitere Aufgaben von M3: eine Galerie-Seite `docs/galerie.html` (reines HTML, keine fremden Anfragen), die alle neuen Bilder auf hellem und dunklem Grund zeigt; Eintrag der Bildrechte (KI-erzeugt, Modell, Datum) in `docs/medien.md`; nach Abnahme (G2) dem Auftraggeber `npm run paket` melden. `docs/galerie.html` kommt nicht ins Offline-Paket, weil `docs/` nicht darin liegt.

### A0: Spielerwahl und neuer Held (Spur `ansicht`, nach den Spielerbildern aus M3)

Am Anfang wählt das Kind eine von zwei Figuren; die Wahl bleibt im Spielstand (`z.spieler`). Vorher gespeicherte Stände ohne Wahl fragen beim nächsten Start nach. Der Held im Raum zeigt das Bild der Wahl (statt `img/held.svg`).

- [ ] **Schritt 1: Test** (`tests/ansicht.test.js`, anhängen): 
```js
test('SPIELER: zwei Ausführungen mit Sprite und Porträt, die Dateien existieren',()=>{
  const fs=require('node:fs'),path=require('node:path');
  assert.deepEqual(Object.keys(SPIELER).sort(),['junge','maedchen']);
  for(const s of Object.values(SPIELER))for(const f of[s.bild,s.portrait])assert.ok(fs.existsSync(path.join(__dirname,'..',f)),'Datei fehlt: '+f);
});
```
`SPIELER` in die Destrukturierung der Importe aufnehmen und in der Export-Zeile ergänzen. Erwartet rot.
- [ ] **Schritt 2: Code in `ansicht.js`** nach `SYMBOL`:
```js
const SPIELER={
 maedchen:{name:'Mädchen',bild:'img/spieler/maedchen.webp',portrait:'img/spieler/maedchen-portrait.webp'},
 junge:{name:'Junge',bild:'img/spieler/junge.webp',portrait:'img/spieler/junge-portrait.webp'}};
const heldBild=()=>W&&W.z.spieler&&SPIELER[W.z.spieler]?SPIELER[W.z.spieler].bild:'img/held.svg';
```
In `zeigeRaum` die Zeile mit `<image href="img/held.svg" …/>` ersetzen durch `<image href="${heldBild()}" x="-6" y="-20" width="12" height="20"/>`. In `startWelt` nach `W={…}` und dem Aufbau (`zeigeRaum()`) so ändern, dass erst gefragt wird:
```js
  const los=()=>zeigeRaum();
  if(!SPIELER[W.z.spieler])waehleSpieler(los);else los()}
```
Neue Funktion:
```js
/* Wahl am Anfang: zwei Figuren zur Auswahl, die Wahl bleibt im Spielstand */
function waehleSpieler(fertig){
  const ov=document.createElement('div');
  ov.className='ov2 spielerwahl';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Wer bist du?');
  setHTML(ov,`<div class="mbox"><div class="q">Wer tanzt am Theater?</div><div class="sp2">${Object.entries(SPIELER).map(([id,s])=>`<button class="btn" data-sp="${id}"><img src="${s.portrait}" alt="">${esc(s.name)}</button>`).join('')}</div></div>`);
  document.body.appendChild(ov);
  ov.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>{W.z.spieler=b.dataset.sp;speichere();ov.remove();fertig()});
  ov.querySelector('[data-sp]').focus()}
```
CSS (`welt.css`): `.sp2{display:flex;gap:12px;justify-content:center}.sp2 .btn{display:flex;flex-direction:column;align-items:center;gap:6px;min-width:140px}.sp2 img{width:110px;height:110px;object-fit:contain}`.
- [ ] **Schritt 3: E2E-Helfer ändern:** In `tests/e2e/prototyp.spec.js` und `tests/e2e/akt1.spec.js` `neuesSpiel` nach `await page.locator('#weltgo').click();` um `await page.locator('[data-sp="maedchen"]').click();` ergänzen. Zusätzlich ein Test: ohne Wahl ist `#sc` nicht sichtbar, nach der Wahl liegt das Bild `img/spieler/maedchen.webp` im Raum (`#heldk image` mit `href`).
- [ ] **Schritt 4: Testläufe** `npm test` und `npm run test:e2e`, beide grün. Commit `ansicht: Spielerwahl und neuer Held (A0)`.

Zusatz zu A8 (Karte): Das Bild `img/karte.jpg` kommt als erstes Kind in `.kartesvg`: `<image href="img/karte.jpg" width="160" height="100" preserveAspectRatio="xMidYMid slice"/>`. Der Farbverlauf bleibt als Rückfall im CSS.

Zusatz zu K12: Sobald `img/szenen/*.jpg` da sind, in `raeume.js` die Bilder `bild:'img/szenen/markt.jpg'`, `buero.jpg`, `arbeitszimmer.jpg`, `buchladen.jpg` eintragen und die Koordinaten der Orte an die Bilder anpassen (Abstand mindestens 20, Test „Tippstellen“). Das Platzhalterbild `img/szene3.jpg` entfällt. Der Test „Bilder existieren“ prüft die neuen Pfade.

### V: Sprache (zuletzt)

Beginnt erst, wenn **alle** Bedingungen stimmen: Texte vom Auftraggeber eingefroren, Bilder und Klang fertig, Kindertest abgeschlossen. Vorher entsteht keine Aufnahme (jede geänderte Zeile würde sonst neu bezahlt).

1. Alle Sätze der Räume mit `fertig:false` sammeln: `PRUEFUNG.texte(raum)` liefert sie ohne Sprecherkürzel, `tests/vertonung.test.js` zeigt, was fehlt.
2. Kosten vorab: je Stimme `mcp__claude_ai_artlist__get_generation_cost` mit `kind: "voiceover"`; die Gesamtsumme dem Auftraggeber nennen und seine Zustimmung abwarten.
3. Erzeugen wie in `STATUS.md` („Text ändern“): Stimmen Erzählerin „Susi“, Pip „Curiosity“, Tschaikowski „Professor“, Mäusekönig „Keen“ (nachträglich tiefer: `asetrate=44100*0.9,atempo=1.08`); für den Buchhändler und weitere Nebenfiguren eigene Stimmen, die der Auftraggeber vorher auswählt. Mehrere Sätze mit `<break time="2.0s" />` trennen und an den Pausen schneiden (`ffmpeg silencedetect`, −35 dB). Dateiname `audio/vo/<hash>.mp3` mit `hash()` aus `app.js`.
4. `npm test` (Vertonung), `npm run paket`; `fertig:true` setzt nur der Auftraggeber.

---

## 3 Agenten

**Regeln.** Ein Implementierer je Worktree zur selben Zeit; Parallelität entsteht über **verschiedene Spuren**, nie innerhalb einer. Nach jeder Aufgabe zwei Prüfer (zuerst Spezifikation, dann Qualität), beide nur lesend. Gemergt wird nur in der Integration (Aufgabe Z), nie in den Spuren. Übergaben zwischen den Spuren stehen unter „Wünsche“ in den Strangdateien `docs/arbeit/<strang>.md`.

| Spur | Worktree und Branch | Port | Besitzt | Aufgaben |
|---|---|---|---|---|
| kern | `.worktrees/kern`, `strang/kern` | 8001 | `welt.js`, `pruefung.js`, `raeume.js`, Tests dazu | K7 bis K12 |
| ansicht | `.worktrees/ansicht`, `strang/ansicht` | 8002 | `ansicht.js`, `welt.css`, `tests/ansicht.test.js`, `tests/e2e/**` | A0, A5 bis A10 |
| medien (Bild) | `.worktrees/medien`, `strang/medien` | 8004 | `img/**`, `docs/medien.md`, `docs/galerie.html` | M0, M3 |
| medien-klang | `.worktrees/medien-klang`, `strang/medien-klang` | 8005 | `audio/mel/**`, Abschnitt „Melodien“ in `docs/medien.md` | M1, M2 |
| offline | `.worktrees/offline`, `strang/offline` | 8003 | Paket, Service Worker | nur bei Z |
| Sprache | eigener Worktree `.worktrees/sprache`, `strang/sprache` | 8006 | `audio/vo/**` | V, erst in Phase 5 |

**Einen weiteren Agenten dazuholen** (Beispiel für eine neue Spur):
```bash
git fetch --all --prune
git worktree add .worktrees/<spur> -b strang/<spur> design/ueberarbeitung   # bis main die Pläne enthält
cd .worktrees/<spur> && npm install
```
Dann Claude Code in diesem Ordner starten und diesen Auftrag geben: *„Lies AGENTS.md, STATUS.md, `docs/arbeit/<spur>.md` und deinen Plan `docs/superpowers/plans/2026-12-14-ueberarbeitung-0X-….md`. Arbeite nur an Aufgabe <ID>, mit Test zuerst, committe in deinem Branch, trage Stand und Wünsche in die Strangdatei ein und melde dich mit Status DONE, DONE_WITH_CONCERNS, BLOCKED oder NEEDS_CONTEXT.“* Weitere Spuren, die sich anbieten: ein zweiter Bild-Agent für Welle 2 (Akte 2 bis 4) in `.worktrees/medien-b`, solange die Dateinamen verschieden sind, ein Prüf-Agent, der nur liest.

**Modelle.** Einfache, vollständig beschriebene Aufgaben (K7, K8, K10, K11, A0 bis A9) mit einem schnellen Modell, Aufgaben mit Urteil (K12 Inhalt, Klangbewertung, Bildabnahme) mit einem starken. Prüfer: Spezifikation schnell, Qualität stark.

## 4 Kosten und Grenzen
- **Bilder:** etwa 90 Credits je Figur (1K), 130 je Szene (2K) bei Nano Banana 2. Welle 1 mit Varianten etwa 2 000 Credits von 34 610 (Stand 14.12.2026, Erneuerung am 23.12.). M0 etwa 440.
- **Sprache:** Preis je Satz vorab erfragen (V Schritt 2), Zustimmung abwarten.
- **Speicher:** Die Szenen und Sprites erhöhen das Grundpaket um schätzungsweise 2 MB; `npm run paket` zeigt die neue Größe, Ziel bleibt unter 25 MB.
