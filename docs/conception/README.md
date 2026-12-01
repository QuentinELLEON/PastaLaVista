# Conception consolidée — PastaLaVista

Ce dossier met en commun le contexte du projet, l'existant et les notes d'équipe du 30/11/2026. C'est le **point d'entrée** pour la suite : issues, développement et soutenance.

## L'idée en une phrase

> La borne ne range pas le client dans **un** profil : elle tient à jour plusieurs **dimensions indépendantes** (qui il est, s'il est pressé, s'il a besoin d'aide, ce qu'il veut voir, s'il est accompagné), et chaque adaptation répond à **un** besoin.

```mermaid
flowchart LR
    subgraph S["1 · Observer"]
        S1["Choix explicites"]
        S2["Compte client"]
        S3["Interactions<br/>taps, retours, défilements"]
        S4["Appareil et commande"]
        S5["Présence<br/>webcam, facultative"]
    end
    M["2 · Modèle utilisateur<br/>dimensions indépendantes<br/>source et confiance"]
    subgraph D["3 · Décider"]
        D1["Moteur d'adaptation<br/>comment montrer"]
        D2["Moteur de suggestions<br/>quoi proposer"]
    end
    U["4 · Interface<br/>contenu, présentation, dialogue"]
    S --> M
    M --> D1
    M --> D2
    D1 --> U
    D2 --> U
    U -- "réactions du client" --> S3
```

## Sommaire

| N° | Document | À lire pour |
|---|---|---|
| 01 | [Contexte et état actuel](01-contexte.md) | Le sujet, les contraintes, les personas, ce qui existe et les écarts constatés |
| 02 | [Besoins et adaptations](02-adaptations.md) | Les dimensions, et une fiche par adaptation avec son « pourquoi » |
| 03 | [Détection, KLM et GOMS](03-detection.md) | Les signaux, les délais d'identification, ce qu'on peut déduire ou non |
| 04 | [Parcours et commande](04-parcours.md) | Smartphone vers borne, « commande en cours » et « commander à nouveau » |
| 05 | [Nutrition, allergènes et régimes](05-alimentation.md) | kcal et protéines à la demande, filtres alimentaires, modèle de données |
| 06 | [Caméra et vie privée](06-camera-vie-privee.md) | Présence, offre à plusieurs, limites légales |
| 07 | [Architecture](07-architecture.md) | Architecture actuelle, architecture cible, contrats et migration |
| 08 | [Avant / après et soutenance](08-soutenance.md) | Comparaisons et fil de l'oral |
| 09 | [Reste à faire](09-reste-a-faire.md) | Couverture des notes, décisions prises, lots avant création des issues |
| 10 | [Étape 2 : plan IA](10-plan-ia.md) | Techniques par niveau, données, vie privée, évaluation et découpage — **à valider** |

## Comment lire les statuts

| Statut | Sens |
|---|---|
| **Fait** | Présent dans le code de `main` au 30/11/2026 |
| **Partiel** | Une partie existe ; l'écart est décrit |
| **À faire** | Rien dans le code |
| **Écarté** | Décision de l'équipe : ne pas réaliser |

Les **11 décisions** de l'équipe du 30/11/2026 sont dans [09](09-reste-a-faire.md#2-décisions-prises). Une seule attend une confirmation externe (D3, enseignants).

Les durées, seuils et prix marqués **hypothèse** ne sont pas validés. Aucun n'a été mesuré avec des utilisateurs.

## Documents antérieurs

Ils sont conservés. En cas de contradiction avec ce dossier, le code dit ce qui existe, et les décisions de [09](09-reste-a-faire.md) disent ce qui est visé.

| Document | État |
|---|---|
| [axe-utilisateurs.md](../axe-utilisateurs.md), [axe-dispositifs.md](../axe-dispositifs.md) | Textes de l'équipe, toujours la référence des personas et scénarios |
| [requirements-prototype.md](../requirements-prototype.md) | À jour |
| [adaptation-alexei-lenteur.md](../adaptation-alexei-lenteur.md) | Le principe reste valable ; [03](03-detection.md) montre que la lenteur seule ne déclenche rien |
| [reponse-sujet-adaptation.md](../reponse-sujet-adaptation.md) | Réponse au sujet ; n'intègre pas les nouvelles notes |
| [tableau-comparatif-parcours.md](../tableau-comparatif-parcours.md) | Antérieur à la borne réaliste ; certaines lignes décrivent des fonctions non réalisées (heure de retrait, allergènes) |
| [architecture.md](../architecture.md) | Décrit l'existant ; cite encore l'ancien composant `BowlIllustration` |
| [api.md](../api.md) | Ne mentionne pas encore `recentOrders` |
| [migration-base-de-donnees.md](../migration-base-de-donnees.md) | Non revu pour ce dossier |
| [README du projet](../../README.md) | Le scénario de démonstration ne tient pas compte de l'écran de langue |
