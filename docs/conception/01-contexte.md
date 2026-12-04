# 01 — Contexte et état actuel

[← Sommaire](README.md)

## 1. Le sujet

Adapter **à l'exécution** un parcours de commande en restauration rapide : **choisir**, **commander**, **payer**. La borne est le point de contact principal. Deux enjeux : satisfaire un maximum de clients (files fluides) et augmenter le panier moyen par des ventes additionnelles **pertinentes**.

| Élément | Choix |
|---|---|
| IHM standard, satisfaisante pour tous | Obligatoire |
| Axe **Utilisateurs** | Obligatoire |
| Second axe | **Dispositifs** (smartphone et borne) |
| Axe Environnement (météo, rush) | **Hors périmètre** |

### Attentes des enseignants

- **Étape 1** (évaluation à la séance 4) : scénarios, maquettes haute fidélité, matrices d'adaptation, règles, code front, **compositions** d'adaptations.
- **Étape 2** (évaluation à la séance 8) : un moteur à **règles statiques**, puis une solution avec **plusieurs techniques d'IA à plusieurs niveaux** (identification du contexte et génération d'IHM).
- Trois niveaux d'adaptation : **contenu**, **présentation**, **dialogue**.
- Continuité : préserver l'état, transitions d'environ 300 ms, attendre un changement significatif et stable (hystérésis), garder l'ossature, rester réversible.
- Accessibilité minimale : contrastes et taille des zones tactiles.
- Données personnelles : RGPD.
- Note individuelle : chaque membre doit contribuer, avec un historique Git lisible.

### Repères du cours

| Notion | Ce qu'on en retient |
|---|---|
| Plasticité (Coutaz, 1999) | Adapter l'IHM au contexte d'usage sans perdre l'utilisabilité |
| Contexte d'usage | Utilisateur, plateforme, environnement |
| Matrice d'adaptation | Variables de contexte → composants d'IHM → règles de transition |
| Personnalisation | **Active** (le client déclare), **passive** (le système déduit), **interactive** (il apprend) |
| Déduction d'un profil | Historique, habitudes, état (stress, fatigue), contexte |

Le cours ne présente **ni KLM ni GOMS** : leur usage, demandé dans les notes, est un apport de l'équipe (voir [03](03-detection.md)).

## 2. Personas

| | **Jérémy Martin** | **Alexovitch Dimitri Alexei** |
|---|---|---|
| Groupe | Jeunes adultes et actifs | Touristes qui connaissent mal les pâtes et ne peuvent pas cuisiner |
| Contexte | Étudiant à Skema, vient chaque mercredi à midi avec des collègues | Bodybuilder russe, découvre le restaurant par hasard |
| Compte | Oui | Non |
| Technologie | À l'aise | Peu à l'aise, lent |
| Temps | Limité | Pas de contrainte |
| Besoin | Reprendre son plat vite | Comprendre ; beaucoup de sucres lents et de protéines |

Les scénarios complets sont dans [axe-utilisateurs.md](../axe-utilisateurs.md) et [axe-dispositifs.md](../axe-dispositifs.md). Un troisième cas figure dans les notes : le **client accompagné**. Ce n'est pas un persona validé (voir [06](06-camera-vie-privee.md)).

## 3. Décisions déjà prises

| Date | Décision |
|---|---|
| 23/11 | Axes Utilisateurs et Dispositifs ; Environnement exclu |
| 23/11 | Le smartphone prépare la commande ; la borne la retrouve, l'encaisse et l'envoie en cuisine |
| 23/11 | React, Vite, TypeScript, Fastify, sans base de données |
| 23/11 | La borne ressemble à une vraie borne, très différente du smartphone |
| 23/11 | L'aide est proposée, jamais imposée |
| 26/11 | La langue ne compte pas dans le score de guidage (**remplacée le 30/11** par D5, appliquée dans le code) |
| 30/11 | Borne alignée sur le prototype : langue en entrée, aide « ? » contextuelle, « Mes favoris », garnitures par portion |
| 30/11 | Photos sous licence libre pour les 21 produits |
| 30/11 | Décisions D1 à D11 sur les nouvelles adaptations, détaillées dans [09](09-reste-a-faire.md#2-décisions-prises) |

## 4. Ce qui existe

```mermaid
flowchart LR
    subgraph Borne["Borne /kiosk"]
        L["Langue"] --> H["Accueil"]
        L --> C["Concept<br/>si autre que français"]
        C --> Me["Menu"]
        H --> Me
        H --> F["Mes favoris"]
        H --> R["Retrouver ma commande"]
        Me --> Co["Composer"]
        Me --> P["Paiement"]
        Co --> Me
        F --> P
        R --> P
        P --> Fin["Numéro de commande"]
    end
    subgraph Tel["Smartphone /m"]
        TH["Accueil"] --> TC["Composer"]
        TH --> TM["Menu"]
        TH --> Chat["Assistant"]
        TC --> TR["Récapitulatif"]
        TM --> TR
        TR --> Q["QR et code PL-xxxx"]
    end
    Q -. "scan simulé ou code" .-> R
```

| Domaine | Présent dans le code au 02/12/2026 |
|---|---|
| Modèle utilisateur | Dimensions indépendantes avec source, confiance et indices, en mémoire pour la session |
| Adaptation | Moteur à règles statiques (19 règles), seuils en configuration, panneau de preuves et avant / après |
| Habitué | Reconnaissance dès l'écran d'attente, « Votre habituelle », favoris choisis et commandes passées, carte enregistrée |
| Guidage | Score à partir de la lenteur, des retours, des taps ratés et de la langue ; offre d'aide ; mode guidé ; aide ciblée sur les erreurs |
| Rythme | Proposition « Vous êtes pressé ? » et parcours raccourci, partiel ([#23](https://github.com/QuentinELLEON/PastaLaVista/issues/23)) |
| Alimentation | kcal et protéines à la demande, mode protéines, allergènes, filtres, pâte sans gluten |
| Suggestions | Moteur avec filtres obligatoires, affinités de session, offre duo à −10 % |
| Présence | Bouton, simulateur et webcam facultative (pas encore essayée avec une vraie webcam) |
| Aide « ? » | Cinq questions avec réponse mise en évidence sur l'écran concerné |
| Langues | Français, anglais, russe, avec drapeaux ; cinq autres affichées mais inactives |
| Passage de relais | Brouillon avec jeton à usage unique, code `PL-xxxx`, assiette en cours, paiement uniquement à la borne |
| Visuels | 22 photos WebP ([crédits](../../apps/web/src/assets/products/CREDITS.md)) |
| Simulé | Authentification, paiement, lecteur de QR ; menu, prix, allergènes et valeurs nutritionnelles fictifs |

Les écrans ont été contrôlés dans un navigateur les 01 et 02/12/2026 ([vérification visuelle](../verification-visuelle.md)). **Non vérifié :** borne et téléphone réels.

## 5. Écarts constatés dans le code

Constats du 30/11/2026, issus de la lecture du code (les deux premiers reproduits par un test temporaire). La dernière colonne donne l'état au 02/12/2026.

| N° | Constat | Conséquence | Lot | État au 02/12 |
|---|---|---|---|---|
| E1 | La lenteur seule donne un score de **0,4**, sous le seuil de 0,6 | Un client lent mais précis, comme Alexovitch, n'a jamais d'offre d'aide | **Conservé** (choix D11) | Conservé |
| E2 | Attendre avant le premier tap ne change pas le score (0 après 10 minutes) | Le client perdu qui n'ose rien toucher n'est pas détecté ; il garde le bouton « ? » | **Conservé** (cohérent avec D11) | Conservé |
| E3 | Le temps passé sur un écran est mesuré mais **non utilisé** | Un signal des notes est absent | L03 | Toujours vrai : mesuré, aucune décision ne l’utilise |
| E4 | Seuls les boutons marqués « retour » comptent ; ni le rail, ni les allers-retours entre produits, ni les taps répétés, ni les défilements | Détection de l'hésitation incomplète | L03 | Corrigé |
| E5 | La règle RU2 impose le parcours **express** à tout habitué ; elle l'emporte aussi sur le parcours guidé accepté | « Reconnu » et « pressé » sont confondus | L02 | Corrigé |
| E6 | Le QR de connexion est sur l'accueil, **après** l'écran de langue | L'habitué fait deux appuis avant de pouvoir être reconnu | L15 | Corrigé |
| E7 | Le brouillon du smartphone ne contient que le panier, pas **l'assiette en cours de composition** | Une composition commencée est perdue au passage à la borne | L14 | Corrigé |
| E8 | La borne permet de changer la quantité, pas de **modifier la composition** d'une ligne (action présente dans l'état, non reliée à l'écran) | La commande retrouvée est difficile à ajuster | L14 | Corrigé |
| E9 | Se connecter à la borne ne propose pas la commande commencée sur le smartphone | Il faut en plus scanner ou saisir le code | L15 | Corrigé |
| E10 | « Retrouver ma commande » (brouillon) et « Recommander » (historique) ne sont expliqués nulle part | Risque de confusion signalé dans les notes | L13 | Corrigé |
| E11 | kcal et protéines dépendent du mode guidé (sauf aux garnitures) ; le client ne peut pas les activer | Besoin nutritionnel non couvert | L05 | Corrigé |
| E12 | Aucune donnée d'allergène ni de régime | Aucun filtrage possible | L06 | Corrigé |
| E13 | La remise à zéro après 30 s d'inactivité, plus 10 s d'avertissement, vise aussi un client qui lit avec un panier rempli | Risque pour le lecteur lent | L04, L26 | Corrigé (L26) : 60 s (120 s en guidé), panier vide ou non, puis 20 s d'avertissement ([03](03-detection.md#3-combien-de-temps-pour-identifier-)) |
