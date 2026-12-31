# Parler à l'assistant

Une page : tu appuies, tu parles, il répond à voix haute, phrase par phrase. Pensée pour la voiture et la cuisine.

Il faut : Node 22, `claude` connecté, edge-tts pour la voix.

```bash
pip install --user --break-system-packages edge-tts     # la commande ET le module pour /usr/bin/python3
mkdir -p ~/.config/jarvis-vocal && (umask 077; openssl rand -hex 24 > ~/.config/jarvis-vocal/token)
~/Assistant/outils/services/installe.sh vocal
~/Assistant/outils/acces/ts serve --bg --https=8444 http://127.0.0.1:8796
~/Assistant/outils/liens/vocal-lien.sh
```

- Le jeton doit exister avant le démarrage, sinon le service s'arrête.
- **Vie privée** : le texte des réponses part chez Microsoft, qui le transforme en voix. Ta voix est transcrite par la fonction de reconnaissance vocale du navigateur, qui peut l'envoyer à son éditeur.
- Page à garder sur le réseau privé (`serve`).
- Ce qui a rendu la conversation fluide : `claude` reste ouvert entre deux questions, la réponse est lue dès la première phrase, le programme de voix reste ouvert lui aussi. Premier son environ 2 secondes après la question. Une pause de 1,8 s marque la fin de ta phrase ; à 1 s, elle coupait les gens.
- Journal : `~/.cache/jarvis-vocal.log`.
