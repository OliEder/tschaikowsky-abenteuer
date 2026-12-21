"""Pfade der Klangwerkstatt an einer Stelle.

Eingecheckt ist nur, was zum Projekt gehört (Notentexte, MusicXML, Profile, Skripte). Alles, was außerhalb liegt
(Sample-Ordner, Partituren als PDF, Arbeitsordner für Rohdateien), steht in `klang/config.json` (lokal, in `klang/.gitignore`;
Vorlage `klang/config.beispiel.json`). Relative Pfade in der Konfiguration gelten ab `klang/`. Fehlt ein Eintrag oder
eine Datei, melden die Skripte das mit Namen des Schlüssels; Prüfungen, die das brauchen, werden übersprungen.

Schlüssel:
  bibliothek         DS Orchestra Complete (Decent Sampler)
  vsco               Klon von VSCO 2 CE (github.com/sgossner/VSCO-2-CE)
  stimme             Einzeltöne aus VocalSet (klang/stimme_zonen.py)
  dl                 Ordner mit weiteren Quellen: vsco/, sso/, vcsl/, freesound-6166/ (Samples), partituren/
  arbeit             Ordner für erzeugte Rohdateien: <arbeit>/audio/stuecke, audio/spiel, audio/pruef, abgabe-*
                     (Vorgabe: klang/arbeit/, nicht eingecheckt). Das Projekt-`audio/` wird nie beschrieben.
  partitur_gesetzt   PDF der mit LilyPond gesetzten Suite (IMSLP #263374; nur zum Abgleich)
  partitur_erstausgabe  PDF der Erstausgabe der Suite (IMSLP03208; nur zum Lesen)
  partitur_ballett   PDF der Ballett-Partitur (nur zum Lesen)
"""
import os, json

HIER = os.path.dirname(os.path.abspath(__file__))
PROJEKT = os.path.dirname(HIER)                      # Wurzel des Repositorys (oder des Arbeitsordners darin)
_PFAD = os.path.join(HIER, 'config.json')


def _laden():
    if os.path.exists(_PFAD):
        return json.load(open(_PFAD, encoding='utf-8'))
    return {}


CFG = _laden()


def pfad(schluessel, vorgabe=None):
    """Absoluter Pfad zum Schlüssel (relativ zu klang/ aufgelöst) oder `vorgabe`; ohne beides ''."""
    v = CFG.get(schluessel) or vorgabe
    if not v:
        return ''
    return os.path.normpath(v if os.path.isabs(v) else os.path.join(HIER, v))


def verlangt(schluessel, wozu=''):
    """Pfad, der existieren muss; sonst FileNotFoundError mit klarer Meldung."""
    p = pfad(schluessel)
    if not p or not os.path.exists(p):
        raise FileNotFoundError(f'klang/config.json: „{schluessel}“ fehlt oder zeigt ins Leere ({p or "nicht gesetzt"})'
                                + (f'; gebraucht für {wozu}' if wozu else '') + ' (Vorlage: klang/config.beispiel.json)')
    return p


BIB = pfad('bibliothek')
VSCO = pfad('vsco')
STIMME = pfad('stimme')
DL = pfad('dl')
ARBEIT = pfad('arbeit', os.path.join('arbeit'))
AUDIO = os.path.join(ARBEIT, 'audio')                # Rohdateien und Katalog (index.json) der Klangwerkstatt
