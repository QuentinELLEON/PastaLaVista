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

La décision **D3 n'est pas encore confirmée** par les enseignants (voir [section 7](#7-périmètre-du-sujet)).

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

### Sans caméra : le panier (L33)

Depuis le retour du 02/12/2026, la borne ne pose plus la question « Vous êtes plusieurs ? » : aucune enseigne étudiée ne la pose ([benchmark](../benchmark-bornes.md)). Le groupe se **déduit du panier** : à partir de **2 plats** (un plat en quantité 2 compte double), le client est jugé accompagné ; il ne l'est plus quand il ne reste qu'un plat (seuils `partyFromCart` dans `thresholds.config.ts`). Le panier ne dit jamais « seul ». Ce repli ne capte rien et fonctionne aussi sur le smartphone.

**Décision de l'équipe (03/12/2026) :** la caméra reste **désactivée par défaut**. Le client peut l'activer depuis l'accueil (« Compter les personnes par caméra »), avec l'indicateur visible et le moyen de la couper. Sans elle, le panier suffit.

Panier et caméra se combinent : un groupe vu par l'un l'emporte sur « seul » vu par l'autre (deux plats commandés par une personne seule devant la caméra sont sans doute pour deux). L'offre duo apparaît au récapitulatif, avec une formulation neutre, et disparaît si le deuxième plat est retiré.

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
    B["Panier<br/>2 plats ou plus"] --> M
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

## 6. Technique retenue

Un port `PresenceSensor` avec trois implémentations : **simulée** (panneau de debug), **webcam**, **désactivée** ([07](07-architecture.md)). La webcam est coupée par défaut.

| Sujet | Réalisation (`apps/web/src/sensing/presence/`) |
|---|---|
| Bibliothèque | [`@mediapipe/tasks-vision`](https://developers.google.com/edge/mediapipe/solutions/vision/face_detector/web_js) 1.2.3 (Apache 2.0), version exacte |
| Fichiers | WebAssembly et [modèle BlazeFace](../../apps/web/src/sensing/presence/models/README.md) **servis par l'application**, jamais par un CDN |
| Chargement | La bibliothèque n'est chargée qu'après « Activer la caméra » ; le modèle est prêt **avant** l'ouverture de la caméra |
| Cadence | Une image toutes les 500 ms (hypothèse), car la détection est synchrone |
| Proximité | Un visage de moins de 12 % de la largeur de l'image est ignoré (hypothèse) |
| Sortie | 0 visage proche : `unknown` ; 1 : `alone` ; 2 ou plus : `accompanied`. Puis la stabilisation commune (3 s, 10 s) |
| Images | La vidéo n'est ni affichée, ni conservée, ni envoyée, ni journalisée |
| Information | Finalité, traitement local et refus affichés **avant** l'activation ; bannière permanente tant que la caméra est sollicitée |
| Arrêt | Bouton « Couper la caméra », fin de session, refus ou erreur : les pistes vidéo sont arrêtées |

### Mesures envoyées par MediaPipe : bloquées

La [notice de confidentialité de MediaPipe Tasks](https://goo.gle/mediapipe-privacy), reproduite dans le paquet, indique que les images sont traitées sur l'appareil, **mais que la bibliothèque envoie à Google des mesures de performance et d'utilisation** de ses API (`odml.pa.googleapis.com`). Elle demande à l'éditeur de l'application d'obtenir le consentement des utilisateurs pour ce traitement. La version 1.2.3 ne propose pas de réglage pour l'arrêter.

L'application **empêche cet envoi** avec une [Content-Security-Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/connect-src) `connect-src` écrite dans la page : le navigateur n'autorise de requêtes que vers l'application et son API (`apps/web/src/shared/contentSecurityPolicy.ts`). La console signale alors une requête refusée ; c'est attendu.

> **À ne pas faire :** retirer ou élargir cette politique sans revoir ce point. **À revérifier** à chaque mise à jour de la bibliothèque et sur le navigateur de la borne réelle.

### Vérifications du 01/12/2026

| Vérifié | Comment |
|---|---|
| États, filtre de proximité, refus, erreur, arrêt de la caméra, fin de session | Tests automatisés avec caméra et détecteur **factices** |
| Aucun appel réseau par le capteur ; politique sans hôte de Google | Tests automatisés |
| MediaPipe démarre avec les fichiers de l'application (développement et build) | À la main, avec un **flux vidéo de synthèse** |
| Pendant la détection : aucune requête externe ; l'envoi de mesures est refusé par le navigateur | À la main, même flux |
| Pistes arrêtées après « Couper la caméra » et en fin de session | À la main, même flux |

**Pas encore vérifié :** la détection de vrais visages avec une vraie webcam (seuils non calibrés), les navigateurs autres que celui de l'essai, et la consommation sur une borne. Aucune personne n'a été filmée. Une démonstration ne doit filmer que des **personnes informées et d'accord**.

La page charge par ailleurs la police Manrope depuis Google Fonts à l'ouverture ; ce n'est pas lié à la caméra.

L'offre duo reste développable et démontrable sans caméra, avec le panier (deux plats) ou le simulateur.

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
