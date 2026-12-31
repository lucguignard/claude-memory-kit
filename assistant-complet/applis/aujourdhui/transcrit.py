#!/usr/bin/env python3
"""transcrit.py <audio> : écrit le texte sur la sortie standard (faster-whisper medium, processeur du serveur)."""
import sys, json, subprocess, pathlib
import numpy as np
from faster_whisper import WhisperModel
ICI = pathlib.Path(__file__).parent
# Noms propres que tu dis souvent (projets, lieux, marques) : ils sont bien mieux reconnus s'ils sont annoncés.
VOCABULAIRE = json.loads((ICI / 'config.json').read_text()).get('vocabulaire', '')
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-f', 's16le', '-ac', '1', '-ar', '16000', '-'], capture_output=True)
if raw.returncode or not raw.stdout: sys.exit('audio illisible : ' + raw.stderr.decode()[-300:])
audio = np.frombuffer(raw.stdout, np.int16).astype(np.float32) / 32768
m = WhisperModel('medium', device='cpu', compute_type='int8', cpu_threads=4)
segs, _ = m.transcribe(audio, language='fr', vad_filter=True,
    initial_prompt='Note à Jarvis.' + (f' Noms possibles : {VOCABULAIRE}.' if VOCABULAIRE else ''))
print(' '.join(s.text.strip() for s in segs))
