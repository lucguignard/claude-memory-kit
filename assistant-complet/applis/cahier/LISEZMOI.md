# Cahier

Formulaire public et anonyme pour recueillir des avis. Il écrit, il ne montre rien : les réponses restent dans `data/refs.jsonl`.

```bash
cd ~/Assistant/applis/cahier
~/Assistant/outils/services/installe.sh cahier
./adresse.sh              # met en ligne et affiche l'adresse ; ./arreter.sh la coupe
```

- Limites : 120 envois par heure et par connexion, 5 Mo au total.
- Le formulaire ne demande pas de nom, mais une réponse peut en citer un. Préviens les gens et efface le fichier quand tu as fini.
- Les questions sont dans `public/`, à remplacer par les tiennes.
