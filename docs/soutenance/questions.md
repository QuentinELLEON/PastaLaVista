# Questions probables

[← Supports](README.md)

## Besoins et détection

| Question | Réponse courte |
|---|---|
| Pourquoi ces deux personas ? | Ils s'opposent sur presque tous les critères |
| Et si la détection se trompe ? | L'aide est proposée, refusable et réversible ; le panier est conservé |
| Comment savez-vous qu'il est pressé ? | Sa vitesse nous le fait **demander** ; lui seul décide |
| Que change le mode pressé ? | Une suggestion au plus au paiement, et un plat populaire mène au paiement. Il reste partiel (#23) |
| Affichage kcal ou mode protéines ? | L'affichage **informe** ; le mode **réordonne**, totalise et suggère des protéines |
| Vous déduisez qu'il est végétarien ? | Une tendance de session qui oriente les suggestions, sans rien masquer ; jamais le halal ni les allergies |
| D'où viennent les seuils ? | Ce sont des hypothèses, réglables, à calibrer |

## Alexovitch : la conséquence de D5 et D11

**D11** : la lenteur seule ne fait pas proposer l'aide. **D5** : hors français, le score gagne 0,1.

| Situation, hors français | Score | Aide proposée |
|---|---|---|
| Aucune difficulté | 0,1 | Non |
| Lent, sans erreur | 0,5 | **Non** |
| Lent, et 1 retour ou 1 appui manqué | 0,6 | Oui |

Donc un Alexovitch lent mais qui ne se trompe pas **ne reçoit aucune offre**. C'est un choix : ne pas traiter un étranger qui lit comme un client perdu. Le bouton « ? » reste disponible. Le bonus doit rester sous 0,2, sinon ce choix serait annulé. Tous ces chiffres sont des **hypothèses**.

## Limites de KLM

- Il prédit un **expert sans erreur** : ni lecture, ni découverte, ni hésitation.
- Ses temps viennent du clavier et de la souris ; nos temps tactiles sont **non vérifiés**.
- Il compare des parcours et sert de **référence** pour repérer un écart. Il ne classe personne à lui seul et ne remplace pas des essais.

## Pourquoi pas l'analyse du visage ?

1. **Droit** : déduire d'un visage l'origine ou les convictions est interdit dans l'Union ; la reconnaissance des émotions est à haut risque ([droit.md](droit.md)).
2. **Utilité** : un visage ne dit pas ce qu'une personne veut ou peut manger ; se tromper vexe.
3. **Alternative** : demander, ou observer les choix à l'écran.

La webcam, facultative et désactivée par défaut, compte seulement les personnes, **sur l'appareil**, sans image conservée. Elle n'a jamais été essayée avec une vraie webcam, et les « émotions » évoquées restent une idée non réalisée.

## Vie privée

| Question | Réponse courte |
|---|---|
| Qu'est-ce qui est enregistré ? | Les signaux restent en mémoire le temps de la session, jamais dans l'API ni les journaux |
| Et le compte ? | Fictif : historique et carte simulés, connexion volontaire |
| Est-ce conforme au RGPD ? | Nous minimisons les données ; la base légale de chaque traitement reste à établir pour un usage réel |

## IA et architecture

| Question | Réponse courte |
|---|---|
| Où est l'IA ? | La démonstration repose sur des **règles**. Une version avec un modèle statistique et une génération d'IHM existe en [PR 92](https://github.com/QuentinELLEON/PastaLaVista/pull/92), non fusionnée, évaluée sur **sessions simulées** seulement |
| L'assistant est-il un modèle de langage ? | Non : des règles. Il passe par les outils MCP du serveur |
| À quoi servent MCP et ACP ? | Un agent externe peut consulter le menu et **préparer** une commande, jamais la payer |
| Est-ce sécurisé ? | Non pour un usage réel : aucune authentification sur `/mcp` et `/acp`, usage local seulement |
| Pourquoi des règles « en données » ? | Une règle correspond à une ligne de la matrice et se vérifie ; le moteur est remplaçable |
| Le rush ? | Hors périmètre : « pressé » désigne une personne, pas l'affluence |
