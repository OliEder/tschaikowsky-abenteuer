#!/bin/sh
# Alle Fassungen der Phase 1 rendern und prüfen (Aufruf im Ordner über klang/: sh klang/phase1.sh).
# Dauer etwa 25 Minuten. Ergebnis: audio/stuecke/<id>/…, audio/stuecke/index.json, klang/berichte/.
set -e
cd "$(dirname "$0")/.."
export KLANG_LEISE=1
python3 -I klang/render.py arabisch orchester --mp3
for p in orchester spieluhr summen summen-chor klavier celesta; do
  python3 -I klang/render.py marsch "$p" 1 16 --mp3
  python3 -I klang/render.py walzer "$p" 34 60 --mp3
  python3 -I klang/render.py zuckerfee "$p" 1 16 --mp3
  python3 -I klang/render.py arabisch "$p" 5 32 --mp3
done
python3 -I klang/render.py marsch drehorgel 1 16 --mp3
python3 -I klang/render.py walzer drehorgel 34 60 --mp3
python3 -I klang/render.py zuckerfee drehorgel 1 16 --mp3
python3 -I klang/pruefe.py --alle
python3 -I klang/zeiten.py marsch walzer zuckerfee
