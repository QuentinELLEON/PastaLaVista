# 03 — Détection, KLM et GOMS

[← Sommaire](README.md)

## 1. Trois façons de connaître le client

| Mode | Exemple | Fiabilité | Règle |
|---|---|---|---|
| **Demander** | Interrupteur, question « Vous êtes pressé ? », filtre allergène | Haute | Obligatoire pour la santé et les convictions |
| **Savoir** | Compte et historique | Haute | Après une connexion volontaire |
| **Déduire** | Lenteur, hésitation, affinité | Incertaine | Proposer, ne pas imposer ; réversible ; session uniquement |

On peut toujours **demander**. La bonne question est : *une question courte au bon moment* ou *une déduction discrète* ?

## 2. Signaux

| Signal | Ce qu'il peut indiquer | Autre explication possible | Dans le code |
|---|---|---|---|
| Temps avant le premier tap | Découverte, ne sait pas quoi faire | Il discute, il n'est pas encore là | Absent du score (E2) |
| Délai entre deux actions | Lenteur d'interaction | Il lit, il hésite entre deux envies | Médiane des rapports aux références KLM |
| Temps passé sur un écran | Il lit, cherche à comprendre | Borne abandonnée | Mesuré, non utilisé (E3) |
| Retours arrière | Hésitation, erreur | Comparaison volontaire | Score de guidage à partir des retours captés par L03 |
| Allers-retours entre produits | Hésitation | Comparaison | Les retours sur un choix remontent via L03 |
| Défilements haut-bas sans changer de page | Cherche quelque chose | Lecture normale | Captés par L03 |
| Taps hors bouton | Peu à l'aise avec le tactile | Écran sale, manche | **Fait** |
| Taps répétés au même endroit | Pas de retour visible compris | Habitude | Interrompent la série d'appuis sans erreur |
| Appui sur un élément inactif | N'a pas compris la condition | Maladresse | Interrompt la série d'appuis sans erreur |
| Ajout puis retrait rapide | Erreur, hésitation | Changement d'avis | Capté par L03 |
| Erreurs de saisie du code | Difficulté de saisie | Mauvais code | Interrompent la série d'appuis sans erreur |
| Temps devant une section | Intérêt | Distraction | Capté par L03 |
| Langue autre que le français | Besoin de contenu traduit | Francophone qui préfère l'anglais | **Fait** |
| QR de connexion non scanné | Client **traité comme invité** | A un compte mais ne l'utilise pas | **Fait** (invité par défaut) |

**Sur la langue (D5).** Hors français, elle déclenche la traduction et le concept, et ajoute un **bonus de 0,1** au score de guidage (hypothèse). À elle seule, la langue donne un score inférieur au seuil d'entrée.

> **Score** = 0,4 × lenteur + 0,3 × retours + 0,3 × taps ratés + 0,1 hors français, plafonné à 1.

Les termes « retours » et « taps ratés » sont proportionnels au nombre d'événements et saturent chacun à trois. Un retour ou un tap raté ajoute donc 0,1 jusqu'à saturation.

**Sur la lenteur (D11).** La lenteur seule ne fait **pas** proposer l'aide, même hors français (0,5 < 0,6). Il faut au moins un retour ou un tap raté. Conséquence assumée : un Alexovitch lent mais sans aucune erreur ne reçoit pas d'offre ; le bouton « ? » reste son recours. L'attente avant le premier tap ne déclenche rien non plus à elle seule.

**Sur le QR non scanné.** Ce n'est pas une preuve que la personne n'a pas de compte. « Invité » est la valeur de départ, modifiable à tout moment.

## 3. Combien de temps pour identifier ?

### Aujourd'hui

| Ce qu'on identifie | Condition actuelle | Délai |
|---|---|---|
| Langue | Appui sur un drapeau de l'écran d'attente | Immédiat |
| Client reconnu | Confirmation sur le smartphone | Au plus 1,5 s après confirmation (interrogation périodique), hors réseau |
| Habitué | Reconnu avec au moins 3 commandes | Même instant |
| Commande à reprendre | Jeton ou code valide | Dès la réponse du serveur |
| Lenteur | 4 actions observées ; médiane des 4 rapports « délai / référence » supérieure à 2 | Au plus tôt à la 4e action |
| **Offre d'aide** | Score ≥ 0,6 : par exemple la lenteur plus 2 incidents (retours ou taps ratés), ou, sans lenteur, 3 retours et 3 taps ratés | Variable ; **jamais** avec la lenteur seule (E1) |
| Sortie du mode guidé | Score < 0,3 pendant 20 s | Au moins 20 s |
| Rythme rapide à la borne (D6) | Médiane des rapports < 0,5 sur 4 appuis consécutifs sans erreur | Dimension `offered` une fois par session |
| Inactivité, panier vide ou non (L26) | 60 s (120 s en guidé), puis 20 s d'avertissement | 80 s (140 s) |

Le délai d'inactivité se mesure depuis le dernier geste. Les valeurs suivent l'étude des bornes ([benchmark](../benchmark-bornes.md#35-inactivité-lot-l26)) : 60 à 120 s, avertissement d'au moins 20 s ; elles restent à relever sur une vraie borne. Pendant l'avertissement, toucher ailleurs ne relance rien ; « Je suis là » relance le délai complet sans effacer le panier, et un nouvel avertissement repart de 20 s. Un changement de profil ou de panier pendant l'avertissement ne raccourcit pas le compte à rebours affiché. La remise à zéro ramène à l'écran d'attente, en français. L'écran initial déjà vide reste disponible et un paiement en cours suspend le décompte.

La dimension rythme reste `offered` jusqu'à la fin de la session. Un retour, un tap raté ou répété, un appui sur un élément inactif ou un code refusé interrompt la série d'appuis utilisée pour la détection. Le client confirme le mode pressé par la question « Vous êtes pressé ? » (L17, partiel).

### Seuils retenus, à calibrer (hypothèses)

| Détection | Seuil proposé | Réaction |
|---|---|---|
| Taps répétés | 3 appuis au même endroit en 1 s | Retour visuel, puis aide ciblée |
| Élément inactif | 2 appuis | Expliquer la condition manquante |
| Défilement hésitant | 3 inversions d'au moins 150 px en 10 s, sans choix | Renvoyer vers l'aide « ? » |
| Ajout puis retrait | Moins de 15 s, 2 fois | Proposer un récapitulatif |
| Saisie du code | 2 refus | Montrer le format, proposer de l'aide |
| Affinité | 2 signaux concordants, dont 8 s cumulées devant une section | Mise en avant discrète |
| Présence d'un tiers | 2 visages proches pendant 3 s ; fin après 10 s sans | Voir [06](06-camera-vie-privee.md) |

Ces valeurs sont des **points de départ**. Elles se règlent en configuration et se calibrent par des essais.

## 4. KLM : une référence de temps

Le **Keystroke-Level Model** (Card, Moran et Newell) estime la durée d'une tâche en additionnant des opérations élémentaires.

Le guide de David Kieras donne **0,1 s pour une pression ou un relâchement**. Un clic comprend les deux opérations, soit **2B = 0,2 s**. [Using the Keystroke-Level Model to Estimate Execution Times](https://ftp.eecs.umich.edu/people/kieras/GOMS/KLM.pdf)

| Opérateur | Sens | Valeur classique |
|---|---|---|
| **M** | Préparation mentale | 1,35 s |
| **P** | Pointer une cible (à la souris) | 1,1 s |
| **B** | Presser ou relâcher un bouton de souris | 0,1 s (clic : 0,2 s) |
| **K** | Frappe au clavier | 0,2 à 0,28 s pour un utilisateur moyen, 1,2 s pour un débutant |
| **H** | Changer de périphérique | 0,4 s (sans objet au tactile) |
| **R** | Réponse du système | Dépend du système |

### Limites à dire clairement

- KLM prédit la durée d'un **utilisateur expert, sans erreur**.
- Il ne modélise **ni la lecture, ni la découverte, ni l'hésitation**.
- Ses valeurs viennent du clavier et de la souris. Des variantes tactiles existent (par exemple le *Touch-Level Model* de Rice et Lartigue, 2014), mais **nous n'en avons pas vérifié les temps**.

### Convention retenue (hypothèse)

| Type d'appui | Formule | Temps |
|---|---|---|
| **Choix** (décider puis toucher) | M + P + 2B | **2,65 s** |
| **Confirmation attendue** (« Continuer », « Étape suivante ») | P + 2B | **1,30 s** |

### Prédictions sur le parcours actuel

Tâche : commander des penne bolognaise avec parmesan. Le scan, la lecture, la réponse du système et le terminal de paiement sont **exclus**.

| Parcours | Choix | Confirmations | Appuis | Temps prédit |
|---|---|---|---|---|
| Invité, par la composition | 6 | 5 | 11 | **22,40 s** |
| Habitué connecté : QR dès le premier écran, « Commander en 1 touche », « Payer » | 2 | 0 | 2 + 1 scan | **5,30 s** |
| Commande préparée sur smartphone, côté borne : « Terminer ma commande du téléphone », scan, « Payer » | 2 | 0 | 2 + 1 scan | **5,30 s** |

Détail des 11 appuis : Sur place ; Composer mon assiette ; Penne, Étape suivante ; Bolognaise, Étape suivante ; Étape suivante (aucune garniture) ; Parmesan, Ajouter à ma commande ; Payer (menu), Payer (paiement). Les choix sont Sur place, Composer mon assiette, Penne, Bolognaise, Parmesan et le dernier Payer. Le français est affiché d'emblée : il ne demande aucun appui.

Pour la commande préparée, le premier appui vient du prototype, sans lecteur de QR code : la simulation du scan se trouve sur l'écran de reprise. Un lecteur réel, en ouvrant l'adresse contenue dans le QR code, éviterait cet appui et ne laisserait que « Payer » (prévu dans le code, non essayé avec un lecteur).

### Comparer l'observé au prédit

> **Référence par appui** = (temps KLM expert de l'écran + budget de lecture) / nombre d'appuis modélisés.
>
> **Rapport** = délai avant l'appui / référence par appui de l'écran.

| Rapport | Lecture possible |
|---|---|
| Proche du temps expert | Client à l'aise ; cela **ne prouve pas** qu'il est pressé |
| Nettement au-dessus de la référence « client moyen » | Lenteur, lecture ou hésitation : à croiser avec d'autres signaux |

La configuration `klmScreens` décrit un parcours représentatif par écran. Par exemple, une étape de composition avec un choix, une confirmation et 9 s de lecture a une référence de **6,475 s par appui**. Aux garnitures, 11 s de lecture portent cette référence à **7,475 s**. Une étape sans paramètre propre utilise la référence de la composition. Le premier appui de chaque écran est mesuré depuis son arrivée sur cet écran, les suivants depuis l'appui précédent. La lecture sans appui ne crée aucune mesure.

Les budgets de lecture représentent la quantité de texte et d'options à parcourir. Les temps tactiles et les budgets restent des hypothèses à calibrer avec des participants (voir [08](08-soutenance.md)).

KLM ne sert donc pas à classer un novice à lui seul : il donne le **point de comparaison**. La même référence sert à repérer un rythme rapide (D6) : le seuil de 0,5 devra être vérifié une fois les références recalculées.

## 5. GOMS : les méthodes de Jérémy

**G**oals (buts), **O**perators (opérations), **M**ethods (méthodes), **S**election rules (règles de choix). KLM est la version la plus simple de la famille GOMS.

```mermaid
flowchart TD
    G["But : obtenir mon plat habituel"] --> S{"Règle de choix"}
    S -- "commande prête sur le téléphone" --> M1["Méthode 1<br/>scanner, payer"]
    S -- "compte disponible" --> M2["Méthode 2<br/>se connecter, commander en 1 appui, payer"]
    S -- "veut changer un peu" --> M3["Méthode 3<br/>Mes favoris, modifier, payer"]
    S -- "sans compte" --> M4["Méthode 4<br/>composer étape par étape, payer"]
```

L'adaptation consiste à **mettre en avant la méthode la plus courte** que le contexte autorise.

## 6. Découvrir sans demander

```mermaid
flowchart TD
    O["Observation<br/>section vue, produit consulté, filtre, ajout"] --> T{"Halal, allergie, gluten,<br/>lactose, santé ?"}
    T -- "Oui" --> X["Ne rien déduire<br/>offrir un filtre que le client active lui-même"]
    T -- "Non" --> C{"Deux signaux<br/>concordants ?"}
    C -- "Non" --> N["Ne rien changer"]
    C -- "Oui" --> P["Affinité de session<br/>produits proches, tendance végé ou viande"]
    P --> S["Suggestion discrète<br/>rien n'est masqué"]
    S --> R{"Réaction"}
    R -- "choisit" --> K["Conserver jusqu'à la fin de session"]
    R -- "ignore ou choix contraire" --> D["Abandonner"]
```

| Régime cité dans les notes | Déduire ? | Pourquoi | Ce qu'on fait |
|---|---|---|---|
| Halal | **Non** | Révèle une conviction religieuse | Information explicite, **seulement** avec une certification réelle |
| Sans gluten, sans lactose | **Non** | Révèle potentiellement une donnée de santé | Filtre choisi par le client |
| Sans œufs, sans soja | **Non** | Allergie probable : santé et sécurité | Filtre choisi par le client |
| Végétarien | **Oui, comme tendance** (D4) | Préférence utile aux suggestions | Mettre en avant des plats végétariens |
| Viande, bœuf, volaille | **Oui, comme tendance** (D4) | Préférence utile aux suggestions | Mettre en avant des plats à base de viande |
| Riche en protéines | Affinité, puis **proposer** le mode | Préférence nutritionnelle | « Voulez-vous voir les protéines ? » |

### Garde-fous de la tendance végé ou viande

Le végétarisme, et plus encore le véganisme, peut relever de convictions. L'équipe retient la déduction (D4) avec ces limites, obligatoires :

1. **Suggestions uniquement** : la tendance n'active jamais un filtre et ne masque ni n'exclut aucun produit.
2. **Aucune étiquette** : l'écran public n'affiche jamais « vous êtes végétarien » ; la formulation porte sur les plats (« Dans le même esprit »).
3. **Session uniquement** : jamais envoyée à l'API, journalisée ni rattachée à un compte.
4. **Réversible** : « Ignorer » ou un choix contraire l'abandonne.
5. **Pas d'extension** : rien n'est déduit sur le halal, les allergies, le gluten, le lactose ou le véganisme.
6. **Pas d'allégation de santé** (la créatine citée dans les notes n'est pas au menu).

Le RGPD protège particulièrement les données de santé et de convictions religieuses ou philosophiques (article 9). La Cour de justice de l'Union européenne a jugé que des données qui révèlent **indirectement** une information sensible relèvent aussi de cet article ([synthèse de l'arrêt C-184/20](https://www.insideprivacy.com/eu-data-protection/special-category-data-by-inference-cjeu-significantly-expands-the-scope-of-article-9-gdpr/)). Cet arrêt ne porte pas sur l'alimentation : son application à nos cas est **notre lecture prudente**. Les garde-fous réduisent le risque sans garantir la conformité d'un usage réel.

## 7. Garde-fous

- Données de comportement en mémoire, **effacées en fin de session**, jamais rattachées à un compte.
- Aucune conclusion à partir d'**un seul** signal.
- Seuils distincts pour entrer et sortir d'un état (hystérésis).
- Changements appliqués à la **frontière d'étape**, sauf choix explicite.
- Chaque déduction est visible dans le panneau de debug : valeur, signaux à l'origine, confiance.
- Distinguer le **client** du **bruit** : pause, conversation, borne abandonnée.

## Sources

- KLM : [modèle KLM (Wikipédia)](https://en.wikipedia.org/wiki/Keystroke-level_model), [note de cours de l'université du Maryland](https://www.cs.umd.edu/~golbeck/INST631/KSM.pdf), [GOMS (Wikipédia)](https://en.wikipedia.org/wiki/GOMS).
- La valeur de B vient de la littérature KLM classique ; elle n'apparaissait pas dans les extraits consultés : à vérifier avant l'oral.
