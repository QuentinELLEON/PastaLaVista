# 06 — Caméra et vie privée

[← Sommaire](README.md)

> Ce document n'est pas un avis juridique. Il fixe une ligne prudente pour un projet pédagogique, à valider avec les enseignants. Les points de droit viennent de résumés de recherche : relire les textes liés avant de les citer à l'oral. Le fait qu'un simple comptage de visages échappe à la biométrie est **notre lecture**, non vérifiée.

## 1. Deux idées différentes dans les notes

| Idée | Ce qu'elle demande | Décision |
|---|---|---|
| **A.** Regarder le **visage** du client pour lui proposer des repas | Déduire quelque chose d'une personne à partir de son visage | **Écartée** (D1) |
| **B.** Savoir s'il est **accompagné** pour proposer une offre à plusieurs | Compter des présences, sans savoir qui | **Retenue** (D2) : simulateur, puis webcam, **sous conditions** |

## 2. Pourquoi l'analyse du visage est écartée

- **Règlement européen sur l'IA**, [article 5](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-5) : il interdit la catégorisation biométrique qui déduit notamment les convictions religieuses, les opinions politiques, l'origine ou l'orientation sexuelle. La reconnaissance des émotions est interdite au travail et dans l'enseignement ; ailleurs, elle relève en principe des systèmes à haut risque, avec des obligations de transparence. Les dates d'application ont pu être modifiées : vérifier le texte consolidé.
- **CNIL** : les caméras « augmentées » sont encadrées ([position de 2022](https://www.cnil.fr/fr/cameras-dites-augmentees-dans-les-espaces-publics-la-position-de-la-cnil), hors reconnaissance biométrique). En 2025, elle a jugé l'estimation de l'âge par caméra [ni nécessaire ni proportionnée dans les bureaux de tabac](https://cnil.fr/fr/node/167406). Ce cas n'est pas le nôtre, mais montre l'exigence de proportionnalité.
- **Utilité** : un visage ne dit pas ce qu'une personne veut ou peut manger. Le risque de se tromper et de vexer est élevé.
- **Alternative** : demander, ou observer les choix à l'écran ([03](03-detection.md)).

## 3. Détection de présence : conditions

| Exigence | Règle |
|---|---|
| Finalité unique | Savoir si **plus d'une personne** est devant la borne, pour une offre |
| Traitement | **Sur l'appareil** ; aucune image envoyée, enregistrée ni journalisée |
| Sortie | Une seule valeur : `alone`, `accompanied` ou `unknown` |
| Interdits | Identification, visage mémorisé, âge, genre, émotion, origine |
| Information | Affichage visible **avant** la captation, avec la finalité et la façon de refuser |
| Choix | Désactivée par défaut ; activable et désactivable ; la borne fonctionne sans elle |
| Démonstration | Webcam de l'ordinateur, avec des personnes **informées et d'accord** |

### « Sans dire que nous le savons »

La note demande de proposer l'offre sans dire que l'on sait que le client est accompagné. Il faut séparer :

- **la formulation de l'offre** : elle peut rester neutre (« Offre duo »), sans commenter qui est là ;
- **l'usage de la caméra** : il **doit** être annoncé. Une captation cachée serait contraire au devoir d'information du RGPD.

### Sans caméra

Un bouton **« Vous êtes plusieurs ? »**, ou l'offre duo visible par tous, répond au même besoin sans aucune captation. C'est la solution de **repli obligatoire** et le point de comparaison à présenter.

## 4. Chaîne de traitement

```mermaid
flowchart LR
    subgraph Appareil["Sur la borne uniquement"]
        W["Webcam"] --> D["Détection de visages<br/>positions et tailles"]
        D --> F["Filtre de proximité<br/>ignore les petits visages au loin"]
        F --> H["Stabilisation<br/>entrée 3 s, sortie 10 s"]
        D -. "images détruites aussitôt" .-> X["Rien n'est conservé"]
    end
    H --> M["Modèle utilisateur<br/>groupe : alone, accompanied, unknown"]
    M --> S["Moteur de suggestions<br/>offre duo"]
    B["Bouton Vous êtes plusieurs"] --> M
    N["Refus ou caméra absente"] --> M
```

## 5. Risques d'erreur

| Cas | Effet | Parade |
|---|---|---|
| File d'attente derrière le client | Faux « accompagné » | Filtre de taille et de position ; formulation neutre |
| Accompagnateur hors champ | Faux « seul » | Bouton explicite |
| Affiche ou écran avec un visage | Faux positif | Stabilité, zone utile |
| Éclairage, masque, personne en fauteuil, enfant | Détection manquée | Valeur `unknown` ; aucun service retiré |
| Deux personnes qui paient séparément | Offre inutile | « Ignorer », sans relance |

Une erreur ne doit **jamais** modifier un prix, retirer un produit ou afficher une affirmation sur le client.

## 6. Technique envisagée

- Un port `PresenceSensor` avec trois implémentations : **simulée** (panneau de debug), **webcam**, **désactivée** ([07](07-architecture.md)).
- Piste pour la webcam : le [détecteur de visages MediaPipe pour le web](https://developers.google.com/edge/mediapipe/solutions/vision/face_detector/web_js), qui s'exécute dans le navigateur et renvoie les visages détectés.
  - Il s'agit d'une **nouvelle dépendance** : accord de l'équipe nécessaire.
  - Le modèle et les fichiers doivent être **servis par l'application** ; vérifier qu'aucune requête externe ne part pendant l'usage.
  - La détection est synchrone d'après sa documentation : limiter la cadence ou utiliser un *worker*.
- Commencer par le **simulateur** : l'offre duo peut être développée, testée et montrée sans caméra.

## 7. Périmètre du sujet

La présence de tiers peut se lire comme :

- un **groupe d'utilisateurs** (« groupes qui commandent à plusieurs », cité parmi les groupes non retenus) : axe Utilisateurs ;
- ou un élément du **contexte physique** : axe Environnement, exclu.

**Décision de l'équipe (D3) :** présenter le client accompagné dans l'axe Utilisateurs, comme une extension, et **le faire confirmer par les enseignants**. En cas de refus, la présence et l'offre duo sont retirées.

## 8. Données traitées par le projet

| Donnée | Où | Durée | Base |
|---|---|---|---|
| Interactions (taps, délais, défilements) | Mémoire de la borne | Session | Information du client |
| Affinités et tendance végé ou viande | Mémoire de la borne | Session | Information, bouton « Ignorer » ([garde-fous](03-detection.md#6-découvrir-sans-demander)) |
| Filtres alimentaires | Mémoire | Session | Choix du client |
| Présence | Mémoire, une valeur | Quelques secondes à la session | Information et activation |
| Images | Nulle part | Non conservées | — |
| Compte, historique, carte (fictifs) | Serveur | Durée du compte | Connexion volontaire |

La base légale exacte de chaque traitement reste à établir pour tout usage réel.
