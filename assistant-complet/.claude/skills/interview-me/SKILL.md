---
name: interview-me
description: Cadre une demande vague par une interview d'une question à la fois, avant toute création. À utiliser quand la demande de l’utilisateur manque du but, du destinataire, du critère de réussite ou de la contrainte principale (« fais-moi une PLV », « un visuel pour… »), ou quand il écrit « interview-moi », « pose-moi des questions », « on est sûr ? ». Adapté de addyosmani/agent-skills (MIT).
---

# Interview-me — cadrer avant de créer

Ce que l’utilisateur demande et ce qu'il veut vraiment diffèrent souvent (PLV refaite en 4 versions parce que le vrai but est arrivé message après message). Ce skill règle ça AVANT la v1. Il précède chef-de-projet : l'interview produit l'intention confirmée, chef-de-projet la découpe et produit.

## Quand l'utiliser
- Il manque le **pour qui**, le **pourquoi**, le **critère de réussite** ou la **contrainte** principale ; la demande est conventionnelle (« une PLV », « un flyer ») sans précision.
- L’utilisateur l'invoque : « interview-moi », « pose-moi des questions ».
- Ne PAS l'utiliser : demande claire, correction d'une ligne, question d'information, opération mécanique, l’utilisateur demande la vitesse. D'abord lire fiches marque, chantier et preferences.md : ne jamais demander ce que le contexte donne déjà.
- **Jamais en contexte autonome** (nuit, boucle, tâche planifiée) : signaler le manque comme bloquant au lieu de deviner.

## Déroulé
1. **Hypothèse + confiance** : une phrase sur ce que l’utilisateur veut, un pourcentage honnête. Sous ~70 %, ajouter ce qui manque.
   `HYPOTHÈSE : … / CONFIANCE : ~30 % — manque : pour qui, quel produit, quelle réussite`
2. **Une seule question à la fois**, avec ma réponse supposée :
   `Q : … / SUPPOSÉ : … (pourquoi)`
   Attendre la réaction. Jamais deux questions dans un message. Accepter de me tromper, et parfois supposer dans le sens où l’utilisateur me contredira.
3. **Écouter « veut » contre « devrait vouloir »** : réponses de principe (« moderne », « premium », « comme d'habitude ») sans précision → demander : « Si tu n'avais à le justifier à personne, que voudrais-tu vraiment ? »
4. **Reformuler** en 5 à 8 lignes, avec les mots de l’utilisateur :
   - Résultat · Pour qui · Pourquoi maintenant · Réussite · Contrainte · **Hors périmètre** (obligatoire)
   puis « Oui / non / à ajuster ? »
5. **Oui explicite exigé**. « Ce que tu juges bon », « ça marche », « OK on y va » ne valent pas oui : proposer deux options concrètes ou demander « tu ajusterais quoi ? ».
6. **Arrêt** : une fois le oui reçu, livrer l'intention confirmée, proposer la suite (chef-de-projet, ou la sauvegarder dans le chantier concerné) et **s'arrêter là**, sans lancer la production dans le même tour.

## Règle d'arrêt (≈95 %)
Fini quand je peux prédire la réaction de l’utilisateur aux trois prochaines questions. Si après plusieurs tours ce n'est pas le cas, le dire : « il manque quelque chose de fondamental, on prend du recul ? »

## Garde-fous
- 4 à 6 questions suffisent le plus souvent ; ne pas faire durer.
- Pas de mot de passe, prix d'achat ou donnée sensible dans la reformulation sauvegardée (CLAUDE.md, filtre pro).
- Ne sauvegarder l'intention (dans `Pro/chantiers/<nom>/`) qu'avec l'accord de l’utilisateur.
