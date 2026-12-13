# Tschaikowsky-Abenteuer – Stand 2026-12-13

Lern-App zu Tschaikowskis „Nussknacker“ für den Musikunterricht der 4. Klasse an einer bayerischen Grundschule.

## Karte
- Spielen: https://olieder.github.io/tschaikowsky-abenteuer/ (GitHub Pages, Branch `main`, Wurzelordner).
- `index.html` – die ganze App (~56 KB). Szenen und Hotspots: `SC[]`; Quizfragen: `CH[].steps`; Töne: Web Audio.
  Koordinaten 160×100. Hotspot mit `e:''` = Gegenstand, der schon im Bild ist.
- `img/szene0.jpg`–`szene8.jpg` (1280 px, 160–290 KB), `img/portraet.jpg` – KI-erzeugt. Nicht als Ganzes lesen.
- Spielstand: localStorage `nuss-v1`.

## Erledigt
- Manga-Hintergründe und Porträt eingebaut, Hotspots angepasst; alle 9 Szenen im Browser durchgespielt.

## Offen
- Figuren im Manga-Stil (Clara, Nussknacker, Maus, Zuckerfee).
- Inhalte mit den Unterrichtsmaterialien abgleichen: Tänze, Namen, Instrumente, Harfe/Celesta.
- Uraufführung 18.12.1892 (Bachtrack) vs. 17.12. (EBSCO); im Text steht der 18.
- Freie Originalaufnahmen (Lizenz je Stück prüfen).
- „Als Bild speichern → Herunterladen“ geht nur außerhalb des claude.ai-Artifacts.

## Testen
`python3 -m http.server` im Ordner, dann im Browser.
