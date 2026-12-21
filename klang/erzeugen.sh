#!/bin/sh
# Notentexte neu erzeugen: Abschrift (Tonhöhen, Rhythmus) und danach die Vortragsangaben aus der gesetzten Suite.
set -e
cd "$(dirname "$0")/.."
python3 -I klang/abschrift/marsch.py
python3 -I klang/abschrift/walzer.py
python3 -I klang/abschrift/zuckerfee.py
python3 -I klang/abschrift/arabisch.py /Users/oliver-marcuseder/craft-out/arabischer-tanz/noten.json
for s in marsch walzer zuckerfee arabisch; do python3 -I klang/angaben.py $s; done
for s in marsch walzer zuckerfee arabisch; do python3 -I klang/abgleich.py $s | tail -1; done
