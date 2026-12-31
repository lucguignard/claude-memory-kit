# Publier une page

`outils/acces/ts` est la commande Tailscale ([acces-a-distance](acces-a-distance.md)).

| Besoin | Moyen |
|---|---|
| Toi seul, sur tes appareils | `ts serve` : réseau privé |
| Des amis, adresse fixe | `ts funnel` : public, ports 443, 8443 et 10000 seulement |
| Un soir, sans compte | tunnel Cloudflare rapide (`applis/tournoi`) : adresse qui change à chaque démarrage |

## Ports utilisés ici

| Appli | Port local | Adresse | Ouverture |
|---|---|---|---|
| centre | 8792 | 8446 | privée |
| veille | 8788 | 8445 | privée |
| vocal | 8796 | 8444 | privée |
| aujourdhui | 8799 | 8447 | privée, un seul téléphone |
| courses | 8790 | 443 | publique, codes d'accès |
| tournoi | 8787 | 8443, ou tunnel | publique, codes |
| cahier | 8789 | 10000 | publique, écriture seule |

`ts serve status` montre ce qui est ouvert. `ts serve --https=8446 off` ferme.

## Pièges rencontrés

- Funnel peut demander d'être autorisé dans la console Tailscale ; la commande affiche alors le lien.
- Sans droits administrateur, Tailscale refuse de servir un dossier. Lancer un petit serveur local et donner son port.
- Avec un chemin (`/cahier`), le préfixe est retiré avant d'arriver au serveur : écrire les appels en relatif dans la page.
- Les tunnels Cloudflare rapides retiennent les flux continus (SSE). Interroger le serveur par requêtes longues.
- Une page publique finit par être visitée par des robots : code long, limite d'essais, taille maximale d'envoi, aucune donnée lisible sans code.
- Une page qui donne des ordres au serveur reste privée, même avec un mot de passe.
