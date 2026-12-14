# Plan d'intégration : MCP, ACP et adaptation depuis la conversation

Schéma validé : [architecture-mcp-acp.html](architecture-mcp-acp.html).

## Point de départ

Le moteur d'adaptation n'est **pas à réécrire** : ses règles sont des données, derrière une interface. Ce qui change :

- son **entrée** : un modèle unique de réglages d'écran demandés (L36) ;
- la **feuille de style** : les tailles de texte sont fixées en pixels, et aucun thème n'existe (L37).

## Lots

| Ordre | Lot | Issue | Contenu | Dépend de | Taille |
|---|---|---|---|---|---|
| 1 | L36 | #74 | Réglages d'écran demandés | — | M |
| 2 | L37 | #75 | Taille du texte et thèmes | L36 | L |
| 3 | L38 | #76 | Adaptation depuis la conversation | L36 | M |
| 4 | L39 | #77 | Serveur MCP | — | M |
| 5 | L40 | #78 | L'assistant appelle MCP | L38, L39 | M |
| 6 | L41 | #79 | Mémoire de conversation et commande | L40 | L |
| 7 | L42 | #80 | ACP | L41 | M |
| 8 | L43 | #81 | Vérification et documentation | L37, L42 | M |

L39 peut avancer en parallèle de L36 à L38. L37 et L38 touchent tous deux la liste des réglages : les fusionner l'un après l'autre.

## Hypothèses

- L'assistant fonctionne avec des **règles**, sans modèle de langage. Le moteur reste remplaçable (L22, #28).
- Le chatbot reste **sur smartphone**.
- L'ajout de la dépendance MCP demande un accord au début de L39.
- Durée totale : de l'ordre de 6 à 9 jours de travail (estimation, non mesurée).
