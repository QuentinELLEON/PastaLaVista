# 08 — Avant / après et soutenance

[← Sommaire](README.md)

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

« Avant » est toujours l'IHM standard. La colonne « Montrable » dit ce que le code permet au 02/12/2026. Le panneau de développement joue ces comparaisons.

### 3.1 Standard et connecté

| | Standard | Connecté (habitué) |
|---|---|---|
| Besoin | Commander | Retrouver ses plats |
| Accueil | Accroche, mode de consommation | « Bonjour Jérémy », habituelle, favoris |
| Paiement | Choix du moyen | Carte enregistrée par défaut |
| Suggestions (A20) | Populaires, boisson après un plat | Ses plats « Déjà commandé » en tête ; « Comme d'habitude ? » propose son parmesan |
| KLM, même plat | 13 appuis, 26,35 s | 2 appuis et 1 scan, 5,30 s |
| Montrable | Oui | Oui |

KLM : estimation théorique d'un expert, hors lecture, scan et paiement ([hypothèses](03-detection.md#4-klm--une-référence-de-temps)).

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
| Montrable | Oui | Oui (bouton ou simulateur ; webcam non essayée en réel) |

### 3.7 Borne seule et smartphone vers borne

| | Borne seule | Préparée sur smartphone |
|---|---|---|
| Besoin | Commander sur place | Préparer avant d'arriver |
| À la borne | 13 appuis | 1 appui et 1 scan |
| Montrable | Oui | Oui (scan simulé) |

```mermaid
flowchart LR
    subgraph Avant["Avant : invité, borne seule"]
        a1["Langue"] --> a2["Mode"] --> a3["Menu"] --> a4["Composer<br/>4 étapes"] --> a5["Menu"] --> a6["Payer"]
    end
    subgraph Apres["Après : commande préparée"]
        b1["Scan"] --> b2["Payer"]
    end
```

## 4. Plan de l'oral

Répartition indicative : à ajuster à la durée imposée. Chaque membre présente une partie (note individuelle).

| Temps | Partie | Support |
|---|---|---|
| 1 | Problème et enjeux du fast-food | Sujet |
| 2 | Deux personas, opposés | [01](01-contexte.md) |
| 3 | Nos dimensions : « connecté n'est pas pressé » | Schéma de la section 2 |
| 4 | IHM standard : elle suffit à tous | Démonstration |
| 5 | Adaptations : avant / après, une par besoin | Section 3 |
| 6 | Détection : signaux, délais, KLM et ses limites | [03](03-detection.md) |
| 7 | Smartphone vers borne | [04](04-parcours.md) |
| 8 | Éthique : ce qu'on refuse de déduire | [03](03-detection.md), [06](06-camera-vie-privee.md) |
| 9 | Architecture et étape 2 avec IA | [07](07-architecture.md) |
| 10 | Limites et suite | [09](09-reste-a-faire.md) |

## 5. Démonstration

Scénario réalisable **avec le code actuel**, à répéter avant l'oral.

1. **Standard** : choisir le français et commander librement.
2. **Jérémy** : forcer le persona dans le panneau « Dev », ou simuler le scan sur l'accueil ; montrer « Votre habituelle » et « Mes favoris ».
3. **Aide « ? »** : poser « Où puis-je payer par carte ? », puis revenir à la commande.
4. **Alexovitch** : forcer le persona dans « Dev » (il passe en russe et simule des difficultés), choisir « Русский » et continuer, puis **accepter l'aide** proposée pour montrer le mode guidé.
5. **Relais** : préparer sur `/m`, obtenir le code, terminer à la borne.
6. **Conclusion** : ouvrir la liste des règles déclenchées dans le panneau « Dev ».

Prévoir une vidéo de secours. Ne présenter comme fonctionnel que ce qui est marqué « Montrable ».

## 6. Questions probables

| Question | Réponse courte |
|---|---|
| Pourquoi ces deux personas ? | Ils s'opposent sur presque tous les critères |
| Et si la détection se trompe ? | L'aide est proposée, refusable et réversible ; l'état est conservé |
| Combien de temps pour reconnaître un client lent ? | Au moins 4 actions lentes ; nous exigeons en plus un retour ou un tap raté (2 en français, 1 hors français, avec le bonus D5), pour ne pas classer un simple lecteur |
| Et un client lent qui ne se trompe pas ? | Pas d'offre automatique, c'est un choix ; le bouton « ? » reste disponible |
| Comment savez-vous qu'il est pressé ? | Sa vitesse nous le fait **demander** ; lui seul décide |
| Vous déduisez qu'il est végétarien ? | Une tendance de session qui oriente les suggestions, sans rien masquer ni enregistrer ; jamais le halal ou les allergies |
| D'où viennent les seuils ? | Ce sont des hypothèses, réglables, à calibrer |
| Que valent les temps KLM ? | Ils comparent des parcours pour un expert ; ils ne remplacent pas des tests |
| Respect du RGPD ? | Session uniquement, rien de sensible déduit, caméra facultative et annoncée |
| Pourquoi pas la reconnaissance du visage ? | Risque légal et éthique, utilité faible, alternative plus simple |
| Où est l'IA ? | Étape 2, derrière les mêmes interfaces, avec les mêmes garde-fous |
| Le rush ? | Hors périmètre ; « pressé » désigne une personne, pas l'affluence |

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
