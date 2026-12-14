# 10 — Étape 2 : plan de la solution avec IA

[← Sommaire](README.md)

> **Statut : version minimale (L22a à L22d) réalisée avant la validation de l'équipe**, à sa demande de traiter toutes les issues. Elle reste **à valider** ([section 10](#10-à-valider-avant-de-coder)), et la question aux enseignants reste ouverte. Les règles restent la solution par défaut. Voir la [section 11](#11-réalisation-et-résultats-sur-sessions-simulées). Issue [L22](https://github.com/QuentinELLEON/PastaLaVista/issues/28).

## 1. Ce que demande le sujet

Pour la séance 8 : la solution à **règles statiques** (réalisée), puis une solution avec **plusieurs techniques d'IA à plusieurs niveaux**, au moins pour l'**identification du contexte** et la **génération d'IHM**.

Principe : l'IA ne remplace pas la solution à règles. Elle se branche **derrière les mêmes interfaces**, on peut basculer de l'une à l'autre, et l'application fonctionne si l'IA est indisponible.

## 2. Techniques proposées

| Niveau | Question | Technique | Où elle se branche | Priorité |
|---|---|---|---|---|
| N1 — Contexte | Le client a-t-il besoin d'aide ? | **Régression logistique** (apprentissage supervisé) | Calcul du score de guidage | Indispensable |
| N2 — IHM | Quelle interface pour ce client ? | **Génération par optimisation** : recherche de la description d'IHM de moindre coût, dans l'esprit de SUPPLE (Gajos et Weld, 2004) | `AdaptationEngine` | Indispensable |
| N3 — Suggestions | Que proposer en premier ? | **Recommandation par contenu** : similarité entre produits de la session | `SuggestionRanker` | Souhaitable |
| N4 — Dialogue | Que demande le client ? | **Classifieur bayésien naïf** d'intentions (fr, en, ru) | `ChatEngine` de l'API | Si le temps le permet |

Les quatre se programment en TypeScript **sans nouvelle dépendance, service externe, clé d'API ni coût d'usage**.

```mermaid
flowchart LR
    E["Événements d'interaction<br/>(mémoire de la borne)"] --> F["Variables<br/>sur une fenêtre"]
    F --> N1["N1 · classifieur<br/>probabilité de difficulté"]
    N1 --> G1{"Garde-fous<br/>hors du modèle"}
    G1 --> M["Modèle utilisateur"]
    M --> N2["N2 · générateur<br/>candidates et coût"]
    N2 --> V{"Validation<br/>schéma et contraintes"}
    V -- "valide" --> UI["IHM"]
    V -- "invalide ou erreur" --> R["Moteur à règles"]
    R --> UI
    M --> S["N3 · classement"]
    C["Catalogue"] --> FO["Filtres obligatoires"]
    FO --> S
    S --> UI
```

### N1 — Identifier le besoin d'aide

- **Entrées :** sur les derniers événements : médiane des rapports « délai / référence KLM », retours, taps ratés, taps répétés, appuis sur un élément inactif, inversions de défilement, retraits rapides, codes refusés, temps par écran.
- **Sortie :** une probabilité de difficulté, avec la **contribution de chaque variable**, affichée dans le panneau « Dev ».
- **Rôle :** il **propose** seulement. L'offre d'aide, la réponse du client et l'hystérésis ne changent pas.
- **Garde-fous appliqués après le modèle**, qu'il ne peut pas contourner : la lenteur seule ne déclenche rien (D11) ; la langue seule non plus (D5) ; un refus vaut pour la session ; trop peu d'événements : pas de décision.
- **Pourquoi cette technique :** poids lisibles, quelques kilo-octets, décision en moins d'une milliseconde (à mesurer), testable.
- **Non retenu :** un réseau de neurones. Sans données réelles, il serait moins explicable sans être plus fiable.

Le même procédé pourrait proposer le mode pressé (N1 bis). La proposition resterait suivie d'un accord (D6).

### N2 — Générer l'IHM

Le générateur construit des **descriptions d'IHM** (`UiConfig`), les évalue et garde la moins coûteuse.

| Réglage que le générateur peut choisir | Valeurs |
|---|---|
| Densité | `standard`, `comfortable` |
| Présentation des options | `tiles`, `rows` |
| Descriptions, kcal et protéines, aide au paiement | affichées ou non |
| Étape de vérification | présente ou non |

**Fonction de coût** (poids en configuration, hypothèses) :

| Terme | Mesure |
|---|---|
| Temps d'action | Appuis du parcours et références KLM déjà en place |
| Lecture | Quantité de texte et d'options affichées |
| Défilement | Hauteur estimée du contenu selon la densité |
| Besoin non couvert | Écart avec le modèle utilisateur, pondéré par la probabilité de N1 |
| Instabilité | Distance avec l'IHM précédente, pour éviter les allers-retours |

**Hors de portée du générateur** (valeurs imposées par les règles de dispositif, d'accessibilité et les réponses du client) : disposition, paiement sur l'appareil, contraste, langue, parcours guidé ou pressé et toute offre, qui restent soumis à **l'accord** du client, ainsi que la position des boutons critiques.

**Validation avant affichage :** schéma `zod` existant, valeurs prises dans la bibliothèque de composants, contraintes de continuité et d'accessibilité (cibles, contraste, kcal masquées sur choix explicite). Une sortie refusée est remplacée par celle des règles, et la raison apparaît dans le panneau.

**Limite à dire à l'oral :** il s'agit d'une génération par recherche et fonction de coût, pas d'un modèle génératif. Sa qualité dépend des poids choisis.

### N3 — Classer les suggestions

- Score de proximité entre chaque candidat et les produits **de la session** : catégorie, protéines, prix, composition.
- Le classement ne reçoit que les candidats **déjà filtrés** (allergènes, régime, panier). C'est le cas aujourd'hui avec `createSuggestionEngine`.
- Il faudra élargir la signature de `SuggestionRanker`, qui ne reçoit que les candidats et le mode.
- La tendance végé ou viande garde les garde-fous de D4. Rien d'autre n'est déduit.
- **Pas de bandit ni d'apprentissage en ligne** : il faudrait conserver les réactions des clients d'une session à l'autre.

### N4 — Comprendre le message de l'assistant

- Un classifieur bayésien naïf choisit l'intention (`recommend`, `show-menu`, `call-staff`, `greeting`, `fallback`) à partir d'un petit corpus **écrit par l'équipe** dans les trois langues.
- Sous un seuil de confiance, l'assistant actuel à règles répond.
- Les réponses restent construites à partir du **catalogue** : le modèle ne rédige rien, il ne peut donc pas inventer un allergène.
- Le message saisi part déjà vers l'API aujourd'hui ; rien de nouveau n'est envoyé.

### Option non retenue : un modèle de langage

| Variante | Ce qu'elle impliquerait | Position |
|---|---|---|
| Service hébergé | Clé d'API, coût, texte du client envoyé à un tiers | **Écartée** sans décision explicite de l'équipe |
| Modèle exécuté sur l'appareil | Nouvelle dépendance et modèle volumineux à télécharger ; nom, licence et taille **non étudiés** à ce jour | À instruire seulement si l'équipe ou les enseignants l'attendent |

Même avec un modèle de langage, les validations de N2 et les limites de N4 resteraient obligatoires.

## 3. Données

Aucune donnée réelle de client n'existe, et la règle actuelle interdit d'envoyer ou d'enregistrer le comportement.

| Besoin | Source proposée |
|---|---|
| Entraîner N1 | **Sessions simulées** par un générateur à graine fixe : profils (aisé, lecteur, lent sans erreur, en difficulté, pressé) décrits par des lois de délais et des fréquences d'erreurs |
| Évaluer N1 | Un second lot simulé, avec d'autres paramètres, et des traces écrites à la main |
| N2, N3 | Aucune donnée d'entraînement : poids en configuration |
| N4 | Phrases écrites par l'équipe (russe à relire) |
| Rejouer | Traces simulées versionnées dans le dépôt, au format `InteractionEvent` |

L'entraînement se fait **hors de l'application**, par un script ; seuls les poids sont versionnés, avec la graine et la date.

> **Limite essentielle :** un modèle entraîné sur nos simulations **réapprend nos hypothèses**. Ses bons résultats sur des données simulées ne prouvent rien sur de vrais clients.

Des mesures sur des personnes demanderaient leur accord, un protocole et une décision de l'équipe sur la conservation des données. Ce plan ne le suppose pas.

## 4. Vie privée et garde-fous

| Règle | Application |
|---|---|
| Rien de comportemental ne sort de l'appareil | N1 à N3 s'exécutent dans le navigateur ; test qui surveille les requêtes |
| Session uniquement | Variables en mémoire, effacées avec le journal d'interaction |
| Jamais de déduction sensible | Les filtres alimentaires, allergènes et choix de produits **n'entrent pas** dans N1 |
| Pas d'apprentissage sur les clients | Poids figés dans le dépôt |
| Aucun visage | La présence reste le comptage de [06](06-camera-vie-privee.md), non modifié |
| Accord conservé | Aide, mode pressé, offre et paiement restent des décisions du client |
| Repli | Erreur, sortie invalide ou poids absents : moteur à règles |
| Explicabilité | Panneau « Dev » : variables, contributions, candidates écartées et coût retenu |

## 5. Coût

| Poste | Estimation (hypothèse, non mesurée) |
|---|---|
| Argent | 0 € : ni service ni clé |
| Dépendances et téléchargements | Aucun |
| Exécution | N1 : négligeable ; N2 : quelques dizaines de candidates par frontière d'étape, à mesurer |
| Développement | Voir le découpage : l'essentiel porte sur N1, N2 et la comparaison |
| Risque principal | Passer du temps sur le modèle et pas assez sur la comparaison, qui est ce qui se montre |

## 6. Basculer et rejouer

1. Une **trace** est une suite d'`InteractionEvent` avec les réponses du client.
2. Un **rejeu** la fait passer dans la chaîne « règles » et dans la chaîne « IA », avec la même horloge simulée.
3. Il produit pour chacune : instant de l'offre d'aide, `UiConfig` à chaque étape, suggestions.
4. Le panneau « Dev » propose la bascule **Règles / IA** et le tableau des écarts.

En production, la solution à règles reste le choix par défaut ; l'autre s'active par configuration.

## 7. Évaluation

Les mesures viennent de [08, section 7](08-soutenance.md#7-ce-quil-faudrait-mesurer). On sépare ce qui se calcule sur des rejeux de ce qui demande des participants.

| Mesure | Rejeu simulé | Avec des participants |
|---|---|---|
| Offres d'aide à tort ou manquées | Oui, **par rapport à des étiquettes que nous écrivons** | Oui |
| Délai avant l'offre (appuis, secondes) | Oui | Oui |
| Nombre d'appuis et temps KLM de l'IHM produite | Oui (théorique, expert) | Oui (observé) |
| Contraintes violées par une sortie générée | Oui (objectif : aucune affichée) | — |
| Temps de décision | Oui | — |
| Durée de commande, abandons, erreurs, retours | **Non** | Oui |
| Offres acceptées ou refusées, panier moyen | **Non** | Oui |
| Satisfaction, sentiment d'être surveillé | **Non** | Oui |

Règle de présentation : **aucun gain n'est annoncé sans mesure**. Un résultat sur rejeu est dit « sur sessions simulées ».

## 8. Découpage proposé

Ces sous-lots ne sont **pas** créés comme issues.

| Sous-lot | Contenu | Taille | Dépend de |
|---|---|---|---|
| L22a | Traces simulées, rejeu, mesures, comparaison hors écran | M | — |
| L22b | Interface du calcul de score, variables, N1, entraînement, garde-fous | M | L22a |
| L22c | N2 : candidates, coût, validation, repli | L | L22a |
| L22d | Bascule Règles / IA et écarts dans le panneau | S | L22b, L22c |
| L22e | N3 : classement des suggestions | S | L22a |
| L22f | N4 : intentions de l'assistant | M | — |
| L22g | Documentation, résultats et support d'oral | S | L22d |

**Version minimale pour la séance 8 :** L22a, L22b, L22c et L22d. Elle couvre les deux niveaux exigés. L22e et L22f viennent ensuite.

Le calcul du score est aujourd'hui appelé directement par le fournisseur d'adaptation : L22b devra y introduire une interface, comme pour `AdaptationEngine`. Ce fichier est hors du périmètre cité par l'issue.

### Tests prévus

| Cible | Test |
|---|---|
| Garde-fous de N1 | Probabilité forcée à 1 : toujours aucune offre sur la lenteur seule ou la langue seule |
| Validation de N2 | Sorties invalides ou malveillantes (champ inconnu, composant absent, paiement sur smartphone, parcours sans accord, cibles réduites) : rejetées |
| Repli | Exception, poids absents, sortie vide : IHM des règles, état conservé |
| N3 | Aucun produit exclu, toutes combinaisons de filtres |
| N4 | Message hostile ou hors sujet : repli, aucune affirmation hors catalogue |
| Vie privée | Aucune requête ni journal contenant un événement |
| Reproductibilité | Même trace et même graine : mêmes résultats |

## 9. Correspondance avec les critères de l'issue

| Critère ou attente | Réponse du plan | État |
|---|---|---|
| Plan validé avant le code | Ce document | **En attente** |
| Deux solutions comparées sur des mesures définies | Sections 6 et 7 | Prévu |
| Identification du contexte et génération d'IHM | N1 et N2 | Prévu |
| Moteur à règles conservé, repli | Sections 4 et 6 | Prévu |

## 10. À valider avant de coder

| N° | Question | Proposition |
|---|---|---|
| 1 | Validez-vous ce plan et la version minimale ? | Oui |
| 2 | **Aux enseignants :** une régression logistique et une génération par optimisation répondent-elles à « plusieurs techniques d'IA », ou un modèle de langage est-il attendu ? | À demander **tôt** : la réponse change le plan |
| 3 | Des sessions simulées suffisent-elles pour N1, en le disant clairement ? | Oui, faute de données réelles |
| 4 | Faut-il instruire un modèle de langage exécuté sur l'appareil ? | Non, sauf réponse contraire à la question 2 |
| 5 | Faut-il N1 bis (mode pressé), N3 et N4 ? | Après la version minimale |
| 6 | Date de la séance 8 et répartition des sous-lots ? | À fixer en équipe |

## 11. Réalisation et résultats sur sessions simulées

### Ce qui est fait

| Sous-lot | Réalisation (`apps/web/src/`) |
|---|---|
| L22a | Sessions simulées à graine fixe et rejeu des deux solutions : `dev/replay/` |
| L22b | Interface de score (`adaptation/context/guidanceScorer.ts`), modèle et garde-fous (`usermodel/detectors/difficultyModel.ts`), poids versionnés |
| L22c | Génération d'IHM, validation et repli : `adaptation/engine/generative/` |
| L22d | Bascule **Règles / IA** et écarts dans le panneau « Dev » ; `VITE_ADAPTATION_ENGINE=ai` |

Non réalisé : N3 (classement), N4 (intentions), N1 bis (mode pressé).

- **N2 ne fait qu'ajouter** des aides à l'IHM des règles (grandes cibles, options en lignes, descriptions, kcal, aide au paiement, étape de vérification). Il ne change ni le paiement, ni le parcours, ni les offres, ne retire rien, et s'arrête si le client refuse l'aide ou a choisi le réglage.
- **À discuter :** comme le prévoit le tableau de la section 2, ces aides et l'étape de vérification apparaissent **avant** que le client ait répondu à l'offre d'aide.

### Comparaison

700 sessions simulées à la borne (7 profils × 100), lois et graine différentes de l'apprentissage. Commande : `npm run ai:report -w @pastalavista/web`.

| Mesure | Règles | IA |
|---|---|---|
| Aides manquées | 149 / 300 | 66 / 300 |
| Aides proposées à tort | 65 / 400 | 32 / 400 |
| Appuis avant l'offre (médiane) | 4 | 8 |
| Secondes simulées avant l'offre (médiane) | 122 | 140 |
| IHM générées refusées par la validation | — | 0 |
| Temps de décision moyen, sur le poste de développement | < 0,1 ms | < 0,1 ms |

| Profil simulé (100 sessions) | Aide nécessaire | Offres, règles | Offres, IA |
|---|---|---|---|
| Aisé | non | 0 | 7 |
| Curieux | non | 34 | 19 |
| Lent sans erreur | non | 0 | 0 |
| Étranger à l'aise | non | 31 | 6 |
| Hésitant | oui | 51 | 66 |
| Maladroit | oui | 0 | 68 |
| Perdu | oui | 100 | 100 |

### Comment lire ces chiffres

- **Ce ne sont pas des résultats sur des clients.** Profils, étiquettes et lois sont les nôtres : le modèle réapprend nos hypothèses, et nous l'évaluons sur d'autres lois que nous avons aussi écrites. Aucun gain n'est démontré.
- Le modèle voit des accrocs que le score à règles ignore (appuis répétés, boutons inactifs, retraits, codes refusés) : d'où les maladroits détectés. Il en propose parfois à un client aisé, ce que les règles ne font jamais.
- **L'IA propose plus tard.** Les médianes portent sur des ensembles différents (chacune sur les clients qu'elle a détectés) et ne se comparent qu'avec prudence.
- La lenteur a un poids presque nul, ce qui rejoint D11 ; les garde-fous l'imposent de toute façon.

