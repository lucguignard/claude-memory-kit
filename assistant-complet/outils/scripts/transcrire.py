import sys, os, json, shutil, subprocess, numpy as np
from faster_whisper import WhisperModel
ffmpeg = shutil.which('ffmpeg') or os.path.expanduser('~/.local/bin/ffmpeg')
raw = subprocess.run([ffmpeg,"-v","quiet","-i",sys.argv[1],"-f","s16le","-ac","1","-ar","16000","-"],capture_output=True,check=True).stdout
audio = np.frombuffer(raw,np.int16).astype(np.float32)/32768
m = WhisperModel(sys.argv[2] if len(sys.argv)>2 else "small", device="cpu", compute_type="int8")
segs, info = m.transcribe(audio, language="fr", word_timestamps=True)
words=[]
for s in segs:
    for w in s.words: words.append({"w":w.word.strip(),"s":round(w.start,2),"e":round(w.end,2),"p":round(w.probability,2)})
print(json.dumps(words, ensure_ascii=False))
