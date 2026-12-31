# Recherche d'appartement

Chaque matin, relève les annonces qui correspondent à tes critères, calcule la mensualité et compare le prix aux ventes réelles du quartier. Aucun appel à Claude.

Il faut : Node 22, Python 3 pour les alertes par mail.

```bash
cd ~/Assistant/applis/immo
cp criteres.exemple.json criteres.json
node dvf-maj.js           # ventes réelles (données publiques DVF)
node veille-immo.js
```

- `insee` est le code INSEE de la commune, pas le code postal.
- `zones` : ouvrir `https://res.bienici.com/suggest.json?q=nantes` avec ta ville et recopier `zoneIds`.
- Leboncoin : crée une alerte sur le site, elle arrive par mail, `lbc-mails.py` la lit (lecture seule). Identifiants dans `~/.config/jarvis-mail/adresse` et `mdp-app`, en `chmod 600`.
- Les annonces viennent de l'interface que le site Bien'ici utilise pour lui-même. Elle n'est pas documentée et peut changer : un passage par jour, pour ton usage personnel.
- Résultats dans `data/`, affichés par la page de `applis/veille`.
