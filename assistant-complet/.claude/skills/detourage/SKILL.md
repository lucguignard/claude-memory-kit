---
name: detourage
description: Détoure une photo produit (fond retiré, PNG transparent) en local avec rembg, sans compte. À utiliser avant de poser un produit sur un fond dans un catalogue, une PLV ou un visuel.
---

# Détourage local

Commande : `python3 ~/Assistant/scripts/detourer.py entrée.jpg sortie.png [modèle]`
- Modèle par défaut `u2net` (déjà téléchargé dans ~/.rembg) ; `isnet-general-use` pour les contours fins (téléchargé au premier usage).
- Contrôle obligatoire : poser le PNG sur un fond contrasté (ex. magenta), capture 800 px, vérifier bracelet, aiguilles, reflets du verre. Si le bord est abîmé, le signaler « à vérifier » plutôt que le livrer en silence.
- Le PNG résultant reste léger (< 5 Mo) pour le dépôt ; les originaux HD restent sur le Drive.
