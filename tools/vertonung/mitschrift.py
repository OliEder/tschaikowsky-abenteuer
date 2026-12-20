#!/usr/bin/env python3
"""Mitschrift mit Whisper (faster-whisper, lokal, ohne Netz): schreibt je Datei eine JSON-Zeile
{"datei", "text", "woerter": [{"w", "start", "ende", "rms_db"}]} auf die Standardausgabe.
Aufruf: mitschrift.py DATEI [DATEI ...]   (Modell: Umgebungsvariable VERTONUNG_WHISPER, Standard "small", nur aus dem lokalen Zwischenspeicher)
Das Audio wird mit ffmpeg gelesen (nicht über av), weil av in manchen Umgebungen kaputt ist."""
import sys, os, json, subprocess
import numpy as np
from faster_whisper import WhisperModel

SR = 16000

def lade(pfad):
    roh = subprocess.run(['ffmpeg', '-v', 'error', '-i', pfad, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(roh, dtype=np.float32).copy()

def rms_db(a, von, bis):
    s = a[int(max(0, von) * SR):int(max(0, bis) * SR)]
    if len(s) == 0:
        return None
    return float(20 * np.log10(max(1e-9, np.sqrt(np.mean(s.astype(np.float64) ** 2)))))

def main():
    modell = WhisperModel(os.environ.get('VERTONUNG_WHISPER', 'small'), device='cpu', compute_type='int8', local_files_only=True)
    for datei in sys.argv[1:]:
        try:
            a = lade(datei)
            seg, _ = modell.transcribe(a, language='de', beam_size=5, word_timestamps=True, condition_on_previous_text=False)
            seg = list(seg)
            woerter = [{'w': w.word.strip(), 'start': round(w.start, 3), 'ende': round(w.end, 3), 'rms_db': rms_db(a, w.start, w.end)}
                       for s in seg for w in (s.words or [])]
            print(json.dumps({'datei': datei, 'text': ' '.join(s.text.strip() for s in seg), 'woerter': woerter}, ensure_ascii=False), flush=True)
        except Exception as e:
            print(json.dumps({'datei': datei, 'fehler': str(e)}, ensure_ascii=False), flush=True)

if __name__ == '__main__':
    main()
