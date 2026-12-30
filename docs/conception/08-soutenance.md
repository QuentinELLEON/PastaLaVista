# 08 — Avant / après et soutenance

[← Sommaire](README.md) · Supports de l'oral : [docs/soutenance/](../soutenance/README.md)

## 1. Le message

> « Une adaptation répond à **un besoin**, déclenché par **un élément du contexte**, et le client **garde la main**. »

Pour **chaque** adaptation, répondre dans cet ordre :

1. **Qui** et dans quelle situation ?
2. Quel **besoin** ?
3. Qu'**observe**-t-on, ou que demande-t-on ?
4. Qu'est-ce qui **change** : contenu, présentation, dialogue ?
5. Comment **revenir** en arrière ?
6. **Pourquoi** est-ce mieux pour le client et pour le restaurant ?

## 2. Ne pas mélanger

```mermaid
flowchart TD
    Q1["Qui est-il ?"] --> A1["Identité<br/>connecté ou invité<br/>donne des données"]
    Q2["A-t-il le temps ?"] --> A2["Rythme<br/>pressé ou libre<br/>change la longueur"]
    Q3["S'en sort-il ?"] --> A3["Accompagnement<br/>guidé ou autonome<br/>change l'aide"]
    Q4["Que veut-il savoir ?"] --> A4["Nutrition et filtres<br/>change l'information"]
    Q5["Est-il seul ?"] --> A5["Groupe<br/>change l'offre"]
    Q6["Sur quel appareil ?"] --> A6["Dispositif<br/>change la disposition"]
```

| Phrase à éviter | Phrase juste |
|---|---|
| « Jérémy est connecté donc pressé » | « Le compte nous donne ses favoris ; **il** nous dit s'il est pressé » |
| « Alexovitch est russe donc il faut le guider » | « La langue traduit et pèse peu ; ce sont les difficultés observées qui font **proposer** le guidage » |
| « La borne sait qu'il est sans gluten » | « Le client active le filtre sans gluten » |
| « La caméra reconnaît le client » | « Un capteur facultatif estime s'il y a plus d'une personne » |
| « KLM détecte les débutants » | « KLM donne un temps expert de référence » |

## 3. Avant / après

« Avant » est toujours l'IHM standard. La colonne « Montrable » dit ce que le code permet au 14/12/2026. Les appuis sont **comptés** dans le prototype ce jour-là ; les temps KLM sont des **estimations** (hypothèses). Le panneau de développement joue ces comparaisons.

### 3.1 Standard et connecté

| | Standard | Connecté (habitué) |
|---|---|---|
| Besoin | Commander | Retrouver ses plats |
| Accueil | Accroche, mode de consommation | « Bonjour Jérémy », habituelle, favoris |
| Paiement | Choix du moyen | Carte enregistrée par défaut |
| Suggestions (A20) | Populaires, boisson après un plat | Ses plats « Déjà commandé » en tête ; « Comme d'habitude ? » propose son parmesan |
| Même plat : appuis (mesure), temps KLM (hypothèse) | 11 appuis, 22,40 s | 2 appuis et 1 scan, 5,30 s |
| Montrable | Oui | Oui |

KLM : estimation théorique d'un expert, hors lecture, scan et paiement ([hypothèses](03-detection.md#4-klm--une-référence-de-temps)). Depuis le nouvel écran d'attente, choisir le français et « Continuer » ne sont plus des appuis. Le prototype n'a pas de lecteur de QR code : pour la commande préparée, l'un des deux appuis sert à ouvrir l'écran de reprise, et disparaîtrait avec un vrai lecteur (prévu dans le code, non essayé).

### 3.2 Standard et pressé

| | Standard | Pressé |
|---|---|---|
| Besoin | Commander | Finir vite **aujourd'hui** |
| Déclencheur | — | Gestes rapides, proposition, **accord** |
| Parcours | Tous les écrans | Écrans intermédiaires sautés |
| Suggestions | Boissons | Au plus une, en un appui |
| Sans compte | — | Fonctionne avec les populaires |
| Montrable | Oui | **En partie** (L17) |

### 3.3 Standard et information protéines

| | Standard | Protéines |
|---|---|---|
| Besoin | Commander | Choisir sur les grammes |
| Déclencheur | — | Choix du client |
| Choix | Nom, photo, prix | Protéines en tête, kcal |
| Tri | Ordre du menu | Par protéines |
| Panier | Prix | Prix, protéines, kcal |
| Suggestions (A20) | Populaires, boisson | Compositions les plus protéinées, poulet après un plat, yaourt grec avant de payer |
| Montrable | Oui | Oui |

### 3.4 Standard et guidé

| | Standard | Guidé |
|---|---|---|
| Besoin | Commander | Ne pas se perdre |
| Déclencheur | — | Difficultés observées, puis accord |
| Présentation | Tuiles | Lignes larges |
| Dialogue | Libre | Pas à pas avec vérification |
| Paiement | Standard | « Où payer » illustré |
| Suggestions (A20) | 4 tuiles, une suggestion à chaque moment | 3 plats emblématiques expliqués, un seul choix après un plat, aucune au paiement |
| Inactivité | 60 s | 120 s |
| Montrable | Oui | Oui, par le panneau de debug ; la détection a la limite E1 |

### 3.5 Standard et filtres alimentaires

| | Standard | Filtre actif |
|---|---|---|
| Besoin | Commander | Manger sans risque |
| Contenu | Aucun allergène | Allergènes, produits signalés |
| Suggestions | Toutes | Jamais un produit exclu |
| Montrable | Oui | Oui |

### 3.6 Seul et accompagné

| | Seul ou inconnu | Accompagné |
|---|---|---|
| Besoin | Un repas | Commander à deux |
| Offre | Habituelle | Duo à −10 % |
| Suggestions (A20) | Populaires, une boisson | De quoi varier, une boisson pour chacun |
| Formulation | — | Neutre, ignorable |
| Montrable | Oui | Oui (deux plats au panier ou simulateur ; webcam non essayée en réel) |

### 3.7 Borne seule et smartphone vers borne

| | Borne seule | Préparée sur smartphone |
|---|---|---|
| Besoin | Commander sur place | Préparer avant d'arriver |
| À la borne | 11 appuis (mesure) | 2 appuis et 1 scan (mesure) |
| Montrable | Oui | Oui (scan simulé) |

```mermaid
flowchart LR
    subgraph Avant["Avant : invité, borne seule"]
        a2["Sur place"] --> a3["Menu"] --> a4["Composer<br/>4 étapes"] --> a5["Menu"] --> a6["Payer"]
    end
    subgraph Apres["Après : commande préparée"]
        b0["Terminer ma commande"] --> b1["Scan"] --> b2["Payer"]
    end
```

### 3.8 Affichage standard et réglé par la conversation

| | Standard | Demandé |
|---|---|---|
| Besoin | Commander | Lire et toucher sans chercher un réglage |
| Déclencheur | — | Phrase écrite à l'assistant du smartphone |
| Écran | Thème clair, taille normale | Contraste, texte agrandi, thème sombre, avec « Annuler » |
| Montrable | Oui | Oui (smartphone ; à la borne, par le panneau « Dev ») |

## 4. Plan de l'oral

Le déroulé, la répartition proposée et les critères du cours sont dans les [supports](../soutenance/README.md#déroulé-proposé).

## 5. Démonstration

Le [scénario pas à pas](../soutenance/demonstration.md), rejoué le 14/12/2026, reste à répéter en équipe et à filmer (vidéo de secours).

## 6. Questions probables

Voir [questions.md](../soutenance/questions.md) et les [points de droit relus](../soutenance/droit.md).

## 7. Ce qu'il faudrait mesurer

| Mesure | Sert à juger |
|---|---|
| Durée de commande et nombre d'appuis | Gain pour l'habitué et le pressé |
| Taux d'abandon | Utilité du guidage |
| Erreurs et retours en arrière | Clarté |
| Offres d'aide acceptées, refusées, à tort | Qualité de la détection |
| Panier moyen et suggestions acceptées | Enjeu du restaurant |
| Satisfaction et sentiment d'être surveillé | Acceptabilité |

Aucune mesure n'a encore été réalisée : ne présenter aucun gain comme prouvé.
