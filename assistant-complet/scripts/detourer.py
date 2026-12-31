#!/usr/bin/env python3
# Détourage local de photos produit (rembg + onnxruntime, sans compte). Usage : detourer.py entrée.jpg sortie.png [modele]
# Bibliothèques dans ~/Assistant/outils/rembg-lib ; modèle téléchargé une fois dans ~/.u2net (défaut : u2net).
import os, sys
sys.path.insert(0, os.path.expanduser("~/Assistant/outils/rembg-lib"))
if len(sys.argv) < 3:
    sys.exit("Usage : detourer.py entrée sortie.png [modèle]")
from PIL import Image
from rembg import remove, new_session
session = new_session(sys.argv[3] if len(sys.argv) > 3 else "u2net")
img = Image.open(sys.argv[1]).convert("RGBA")
remove(img, session=session).save(sys.argv[2])
print("OK", sys.argv[2])
