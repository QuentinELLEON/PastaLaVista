# 02 — Besoins et adaptations

[← Sommaire](README.md)

## 1. Les dimensions du modèle utilisateur

Chaque dimension répond à **une question différente** et évolue indépendamment des autres.

| Dimension | Question | Valeurs | Source principale |
|---|---|---|---|
| **Identité** | Que sait-on déjà de lui ? | invité, reconnu, reconnu habitué | Compte (explicite) |
| **Rythme** | Veut-il aller vite maintenant ? | libre, proposition faite, pressé | Vitesse observée, puis **accord du client** |
| **Accompagnement** | A-t-il besoin d'être guidé ? | autonome, aide proposée, guidé | Comportement, puis réponse du client |
| **Langue** | Que comprend-il ? | fr, en, ru | Choix du client ; petit bonus au score hors français |
| **Nutrition** | Que veut-il voir ? | discrète, détaillée, axée protéines | Interrupteur, mode guidé |
| **Contraintes alimentaires** | Que ne doit-il pas ou ne veut-il pas manger ? | allergènes évités, régime choisi | **Explicite uniquement** |
| **Affinités** | Qu'est-ce qui semble l'intéresser ? | produits proches, tendance végé ou viande | Déduite, pour la session seulement |
| **Groupe** | Commande-t-il pour plusieurs ? | inconnu, seul, accompagné | Panier (2 plats ou plus), caméra si le client l'active ; jamais de question (L33) |
| **Dispositif** | Où est-il ? | borne, smartphone | Détection de l'appareil |
| **Commande** | A-t-il quelque chose en cours ? | nouvelle, à reprendre | Jeton, code ou compte |
| **Accessibilité** | Que lui faut-il pour lire et toucher ? | standard, contraste élevé | Choix du client |

### Connecté n'est pas pressé

C'est la confusion à éviter dans le code comme à l'oral.

| | **Pas pressé** | **Pressé** |
|---|---|---|
| **Invité** | IHM standard | Parcours raccourci **sans** historique : populaires, une validation |
| **Reconnu** | Ses favoris sont proposés, il **flâne** librement | Jérémy le mercredi midi : habituelle en un geste, carte enregistrée |

- **Identité** donne accès à des **données** (favoris, historique, carte).
- **Rythme** change la **longueur du parcours** (écrans intermédiaires, suggestions).
- Jérémy cumule souvent les deux, mais l'un n'implique pas l'autre.

De même, **lent n'est pas pas pressé** : Alexovitch est lent **et** n'a pas de contrainte de temps. Un client peut aussi être lent et pressé.

## 2. Règles d'arbitrage

```mermaid
flowchart TD
    A["1 · Sécurité alimentaire<br/>un produit exclu n'est jamais suggéré"] --> B["2 · Accessibilité et langue"]
    B --> C["3 · Dispositif<br/>disposition et lieu du paiement"]
    C --> D["4 · Choix explicite du client<br/>interrupteurs, réponses"]
    D --> E["5 · Données du compte"]
    E --> F["6 · Déductions de la session<br/>réversibles"]
```

- En cas de conflit, le niveau le plus haut l'emporte.
- Un choix explicite l'emporte toujours sur une déduction, **dans les deux sens** (activer ou désactiver).
- Une déduction modifie d'abord ce qui est **proposé**, pas ce qui est **masqué**.

## 3. Vue d'ensemble

| ID | Adaptation | Besoin couvert | Dimension | Niveaux | Statut |
|---|---|---|---|---|---|
| A01 | Reconnaître le client habitué | Ne pas tout refaire | Identité | Contenu | Fait |
| A02 | Favoris et « commander à nouveau » | Retrouver ses plats | Identité | Contenu, dialogue | Fait |
| A03 | Paiement enregistré | Payer sans ressaisie | Identité | Contenu, dialogue | Fait |
| A04 | Parcours pressé | Finir vite | Rythme | Dialogue, présentation | Partiel |
| A05 | Aide proposée et mode guidé | Ne pas se perdre | Accompagnement | Les trois | Fait |
| A06 | Aide « ? » contextuelle | Répondre à une question précise | Accompagnement | Contenu, dialogue | Fait |
| A07 | Langue, drapeaux et concept | Comprendre | Langue | Contenu | Fait |
| A08 | kcal et protéines à la demande | S'informer | Nutrition | Contenu | Fait |
| A09 | Mode protéines | Manger beaucoup de protéines et de sucres lents | Nutrition | Contenu, présentation | Fait |
| A10 | Allergènes et régimes | Manger sans risque et selon ses choix | Contraintes | Contenu, dialogue | Fait |
| A11 | Suggestions selon les affinités | Découvrir ce qui l'intéresse | Affinités | Contenu | Fait |
| A12 | Offre à plusieurs | Commander pour deux à meilleur prix | Groupe | Contenu | Fait |
| A13 | Disposition smartphone | Préparer à une main, en mobilité | Dispositif | Présentation, dialogue | Fait |
| A14 | Reprendre la commande en cours | Ne rien ressaisir | Commande, dispositif | Contenu, dialogue | Fait |
| A15 | Détection des erreurs et hésitations | Débloquer au bon moment | Accompagnement | Dialogue | Fait |
| A16 | Contraste élevé | Lire | Accessibilité | Présentation | Fait |
| A17 | Assistant conversationnel | Choisir selon un besoin | Accompagnement, dispositif | Dialogue | Fait sur smartphone (à règles) |
| A18 | Commandes nutrition et filtres selon le profil | Ne voir que ce qui sert | Nutrition, contraintes | Contenu, présentation | Fait (L32) |
| A19 | Onglet « Pour vous » et suggestions à chaque moment | Voir tout de suite ce qui lui va | Toutes (via le moteur de suggestions) | Contenu, dialogue | Fait (L34) |
| A20 | Suggestions adaptées au profil, une stratégie par facette | Se voir proposer ce qui correspond à sa façon de commander | Identité, accompagnement, groupe, nutrition, affinités (rythme réservé) | Contenu | Fait (L35) ; « pressé » attend #23 |
| A21 | Réglages d'écran demandés dans la conversation | Régler l'écran en le disant | Accessibilité, accompagnement, langue, nutrition | Les trois | Fait (L36 à L38) |

## 4. Fiches

Chaque fiche donne la phrase **« Pourquoi »** à reprendre à l'oral.

### A01 — Reconnaître le client habitué

- **Déclencheur :** connexion au compte, puis au moins 3 commandes (hypothèse, règle RU1).
- **Adaptation :** « Bonjour Jérémy », habituelle mise en avant, accès aux favoris.
- **Retour :** le catalogue complet reste accessible ; la fin de session efface tout.
- **Statut :** fait. Le QR de connexion est proposé dès l'écran d'attente et reprend la langue du compte.
- **Pourquoi :** un habitué a déjà fait ses choix ; les lui redemander lui fait perdre du temps.

### A02 — Favoris et « commander à nouveau »

- **Déclencheur :** client reconnu.
- **Adaptation :** « Les plus commandés » et « Historique récent » ; un appui ajoute au panier.
- **Statut :** fait. Le client choisit ses favoris avec l'étoile ; « Déjà commandés » et « Les plus commandés » viennent des 5 dernières commandes.
- **Pourquoi :** l'historique dit ce qu'il a pris, les favoris disent ce qu'il aime.

### A03 — Paiement enregistré

- **Déclencheur :** compte avec carte enregistrée.
- **Adaptation :** carte proposée par défaut ; « Autre moyen de paiement » reste visible.
- **Pourquoi :** supprimer un choix déjà connu, sans l'imposer.

### A04 — Parcours pressé

- **Déclencheur :** des gestes nettement plus rapides que la référence font **proposer** le mode (« Vous êtes pressé ? ») ; il ne s'active qu'après accord (D6). Seuil dans [03](03-detection.md#3-combien-de-temps-pour-identifier-).
- **Adaptation :** écrans intermédiaires sautés, habituelle ou populaires en tête, au plus **une** suggestion en un appui, récapitulatif court.
- **Retour :** un bouton le désactive ; le panier est conservé. Un refus n'est pas suivi d'une relance dans la session.
- **La vitesse seule ne décide jamais** : un expert rapide n'est pas forcément pressé. Un habitué reconnu n'est plus mis en express automatiquement.
- **Limite connue :** un client pressé mais lent ne recevra pas la proposition.
- **Statut :** partiel ([#23](https://github.com/QuentinELLEON/PastaLaVista/issues/23)). La proposition, l'accord, la suggestion unique au paiement et la désactivation existent. Restent : le bloc d'affinités encore affiché au menu, un récapitulatif à peine raccourci et un test de la disparition de la suggestion.
- **Pourquoi :** la contrainte de temps change d'un jour à l'autre, même pour le même client.
- **Limite de périmètre :** il s'agit de la hâte **d'une personne**. L'affluence du restaurant (rush) reste hors périmètre.

### A05 — Aide proposée et mode guidé

- **Déclencheur :** score de guidage au seuil (voir [03](03-detection.md)) ; guidage après **acceptation**.
- **Adaptation :** lignes larges, descriptions, kcal et protéines, étape de vérification, « où payer », délai d'inactivité porté à 120 s.
- **Retour :** « Désactiver l'aide », refus pour la session, ou score bas pendant 20 s.
- **Statut :** fait. Le bonus de langue (D5) est appliqué. La lenteur seule ne déclenche pas d'offre, par choix (D11).
- **Pourquoi :** un client perdu abandonne ; une aide imposée vexe.

### A06 — Aide « ? » contextuelle

- **Déclencheur :** bouton « ? ».
- **Adaptation :** cinq questions, la plus probable en premier ; réponse montrée sur l'écran concerné ; retour à la commande. Elle ne change pas de mode.
- **Statut :** fait, avec l'interrupteur kcal et protéines (A08).
- **Pourquoi :** répondre à la question posée sans transformer toute l'interface.

### A07 — Langue, drapeaux et concept

- **Déclencheur :** choix au début de chaque commande ; modifiable en cours de route sans perdre le panier.
- **Adaptation :** interface traduite ; hors français, présentation du concept en 3 étapes.
- **Score de guidage :** hors français, un bonus de 0,1 s'ajoute (D5). La langue seule ne déclenche rien.
- **Reste à faire :** relire les textes russes ajoutés depuis la relecture ([#29](https://github.com/QuentinELLEON/PastaLaVista/issues/29)).
- **Pourquoi :** on ne peut rien adapter d'utile pour un client qui ne comprend pas l'écran.

### A08 — kcal et protéines à la demande

- **Déclencheur :** interrupteur dans l'aide « ? » pour tout client ; en tête des écrans de choix seulement quand le profil le justifie (A18) ; activé par défaut en mode guidé, mais le client garde le dernier mot.
- **Adaptation :** kcal et protéines sur **tous** les produits, sur tous les écrans, borne et smartphone, panier compris.
- **Retour :** le même interrupteur.
- **Pourquoi :** l'information nutritionnelle intéresse aussi des clients qui n'ont besoin d'aucune aide.

### A09 — Mode protéines

- **Déclencheur :** le client choisit « Je vise les protéines » ; une affinité observée peut le **proposer**.
- **Adaptation :** tri par protéines, grammes mis en avant, total visible, pâtes complètes et portion XL signalées, supplément de protéine suggéré.
- **Statut :** fait. Mode protéines choisi par le client, tri par protéines et suggestion de protéine.
- **Limite :** aucune allégation de santé ni conseil sur un complément (la créatine citée dans les notes n'est pas au menu).
- **Pourquoi :** Alexovitch choisit sur les grammes, pas sur le nom du plat.

### A10 — Allergènes et régimes

Voir [05](05-alimentation.md).

- **Pourquoi :** une erreur ici n'est pas une gêne mais un risque ; on demande, on ne devine pas.

### A11 — Suggestions selon les affinités

- **Déclencheur :** au moins deux signaux concordants dans la session (voir [03](03-detection.md)).
- **Adaptation :** mise en avant discrète de produits proches, ou de plats végétariens ou à base de viande selon la tendance observée (D4) : première tuile de l'onglet « Pour vous » (A19) et bloc « Dans le même esprit » dans les autres rubriques, avec un bouton « Ignorer ». Le produit vient du moteur de suggestions (règle `SG-for-you-affinity`).
- **Limites :** jamais halal, allergies, gluten ni lactose ; aucun produit masqué ; aucune étiquette sur la personne ; effacé en fin de session.
- **Pourquoi :** aider à trouver sans interroger, tout en laissant le menu entier.

### A12 — Offre à plusieurs

- **Déclencheur :** le client dit commander pour plusieurs, ou la présence d'une seconde personne est détectée.
- **Adaptation :** offre « duo » : **10 % de remise** sur 2 plats et 2 boissons (D7), formulée sans commenter la personne. Exemple : 23,00 € deviennent 20,70 €.
- **Retour :** ignorée une fois, elle ne revient pas dans la session.
- **Pourquoi :** répondre aux groupes et augmenter le panier moyen, un enjeu du sujet.
- **Conditions :** voir [06](06-camera-vie-privee.md).
- **Statut :** offre faite ; détection par webcam pas encore essayée avec une vraie webcam ([#17](https://github.com/QuentinELLEON/PastaLaVista/issues/17)).

### A13 — Disposition smartphone

- **Adaptation :** une colonne, bouton principal en bas, pas de paiement, QR et code de commande.
- **Pourquoi :** le contexte (une main, en mobilité) change, le besoin de commander reste.

### A14 — Reprendre la commande en cours

Voir [04](04-parcours.md).

- **Pourquoi :** le passage d'un appareil à l'autre ne doit rien faire perdre.

### A15 — Détection des erreurs et hésitations

- **Adaptation :** aide **ciblée** sur le problème observé (exemples : rappeler où est « Étape suivante » après plusieurs taps sur un bouton inactif ; montrer le format du code après deux saisies refusées).
- **Pourquoi :** une aide précise au bon moment vaut mieux qu'un mode d'emploi.

### A16 — Contraste élevé

- **Pourquoi :** l'accessibilité passe avant toute autre adaptation.

### A17 — Assistant conversationnel

- **Existant :** assistant à règles sur smartphone, limité au catalogue, sans paiement.
- **Évolution :** modèle de langage à l'étape 2, avec les mêmes limites ; il ne répond sur un allergène qu'à partir des données du catalogue.
- **Pourquoi :** exprimer un besoin en une phrase évite de parcourir tout le menu.

### A18 — Commandes nutrition et filtres selon le profil (L32)

Retour du 02/12/2026 : des commandes montrées à tous sont des fonctionnalités, pas des adaptations. L'IHM standard n'affiche donc plus en tête ni l'interrupteur kcal/protéines, ni le mode protéines, ni le panneau des filtres.

| Commande | IHM standard | Apparaît en tête quand (règle) | Retour |
|---|---|---|---|
| Interrupteur kcal/protéines et mode protéines | Dans l'aide « ? » seulement | Affinité protéines déduite (`RU-nutrition-affinity`) ; client guidé dans une autre langue que le français, à qui le concept annonce les kcal (`RU-nutrition-concept`) ; aide acceptée (`RU5`) ; kcal ou mode protéines choisis dans l'aide (`RU-nutrition-explicit`) | « Masquer » (`RU-nutrition-dismissed`), qui l'emporte sur toutes ces règles et revient à l'affichage standard |
| Filtres alimentaires | Accès discret « Allergènes », qui ouvre les mêmes filtres | Filtres déjà touchés pendant la session (`RU-dietary-used`) ; pâtes sans gluten choisies (`RU-dietary-gluten-free`) | Aucun : les filtres repliés ne gênent pas |

- **Apparition :** annoncée par « Affiché d'après vos choix » (zone `status`), en 300 ms, sans animation si le client les réduit. Rien ne s'anime à l'arrivée sur un écran où elles étaient déjà.
- **Garnitures :** les kcal n'y sont plus affichées par défaut pour tous, seulement pour un client à qui les commandes sont proposées. C'est l'écran où les quantités changent le total, donc le plus utile à ce client ; pour les autres, l'aide « ? » (« Comment comparer les protéines ? ») les affiche.
- **Limites :** aucune règle ne coche un filtre ni ne déduit une allergie ou un régime (D4, D9) ; les pâtes sans gluten montrent seulement les filtres. L'accès « Allergènes » reste visible pour tout client, même sans règle (information obligatoire du consommateur, validé par l'équipe le 04/12/2026).
- **Non fait :** le compte ne porte encore aucune préférence nutritionnelle ni aucun filtre ; les déclencheurs « préférence du compte » attendent que l'API les stocke.
- **Preuve :** le panneau de développement (section « Commandes nutrition et filtres ») dit pour chacune si elle est visible et quelle règle en décide.
- **Pourquoi :** la machine s'adapte à son client au lieu de montrer à chacun toutes ses options.

### A19 — Onglet « Pour vous » et suggestions à chaque moment (L34)

Retour du 02/12/2026 : « Aucune suggestion, le tab n'est même pas présent. » Les suggestions sont le lieu principal de l'adaptation ; elles doivent se voir dès le premier écran de choix.

| Emplacement | Où | IHM standard (aucun signal) | Plafond |
|---|---|---|---|
| `for-you` | Premier onglet du rail de la borne et des rubriques du smartphone, ouvert à l'arrivée sur le menu | 3 compositions populaires et une découverte (dessert, sinon formule) ; l'affinité observée passe en tête | 4 tuiles |
| `after-add` | Sous le titre du menu, juste après l'ajout d'un plat (« Pour accompagner : … ») | Une boisson si le panier n'en a pas, sinon un dessert ; une garniture protéinée pour le client en mode protéines ou guidé | 3 cartes |
| `checkout` | Récapitulatif avant paiement (borne) ou avant le QR code (smartphone) | Boisson, sinon dessert ; l'offre duo (borne) remplace toute autre suggestion | 3 cartes |

- **Un seul moteur :** les trois emplacements, l'affinité (A11) et l'offre duo (A12) passent par `suggestion/` : candidats des règles de l'emplacement, filtres obligatoires (D9), produits déjà au panier et refus de la session, plafond de chaque règle, classement interchangeable, politique de l'emplacement. Règles et plafonds sont des données (`adaptation/rules/suggestions.data.ts`, `thresholds.config.ts`).
- **Présentation :** dans le flux, jamais de fenêtre bloquante ; un appui pour ajouter, « Non merci » de même taille pour refuser ; apparition en 300 ms, sans animation si le client réduit les mouvements. Aucune mention du profil déduit (D4).
- **Refus :** « Non merci » vaut pour toute la session : ce type de suggestion (boisson, dessert, garniture) ne revient ni après un autre plat ni avant de payer. L'onglet « Pour vous » reste une rubrique ; un refus ne le vide pas.
- **Retour au standard :** les autres rubriques restent à un appui ; sans signal, l'onglet montre les populaires, comme un menu sans adaptation.
- **Preuve :** le panneau de développement (section « Suggestions affichées ») liste chaque suggestion à l'écran, son emplacement, sa stratégie et sa facette (A20), sa raison et la règle qui l'a produite.
- **Limites :** l'axe Environnement (heure, météo, affluence) est hors périmètre ; les stratégies propres à chaque profil sont décrites en A20 ; le parcours pressé (#23) n'est pas modifié, sauf qu'un plat ajouté depuis « Pour vous » y mène au paiement comme depuis « Populaires ».
- **Pourquoi :** le client voit immédiatement des propositions qui lui correspondent, et le jury voit à quoi chacune tient.

### A20 — Suggestions adaptées au profil (L35)

Retour du 02/12/2026 : les suggestions doivent dépendre du profil. Chaque facette du modèle utilisateur active une **stratégie** de suggestion par une règle d'adaptation (`RU-suggest-*`) ; la stratégie standard s'applique toujours, sous les autres. Stratégies, règles et plafonds sont des données (`adaptation/rules/suggestions.data.ts`).

**Matrice suggestions × profil**

| Stratégie (facette) | Activée quand (règle) | « Pour vous » | Après un plat | Avant de payer |
|---|---|---|---|---|
| Standard (aucune) | Toujours | 3 populaires et une découverte ; l'affinité en tête | Boisson, sinon dessert | Boisson, sinon dessert |
| Habitué (identité) | Compte avec assez de commandes (`RU-suggest-usual`) | Ses plats déjà commandés en tête, du plus au moins fréquent | « Comme d'habitude ? » : son extra, sa boisson ou son dessert habituel | Une suggestion au plus (cohérent avec RU2) |
| Guidé (accompagnement) | Aide acceptée, ou autre langue que le français (`RU-suggest-guided`) | 3 plats emblématiques, chacun avec une explication | Un seul choix | Aucune suggestion |
| Accompagné (groupe) | Groupe détecté, par le panier ou la caméra (`RU-suggest-group`) | Des compositions d'une autre tendance que celles du panier, pour varier | Une boisson pour chacun tant qu'il en manque | Offre duo en premier, sinon une boisson pour chacun |
| Protéines (nutrition) | Affinité protéines ou mode protéines, commandes non masquées (`RU-suggest-protein`) | Compositions les plus protéinées | Garniture la plus protéinée | Dessert le plus protéiné (yaourt grec) |
| Tendance (affinités) | Tendance végé ou viande observée (`RU-suggest-tendency`, D4) | Compositions de la même tendance | Garniture de la même tendance | Comme le standard |
| Pressé (rythme) | Aucune règle : réservée au parcours pressé (#23) | Une seule suggestion | Aucune | Aucune |

- **Combinaison :** les stratégies actives se cumulent dans l'ordre pressé > guidé > habitué > groupe > protéines > tendance > standard. La plus prioritaire place ses candidats en premier et l'emporte en cas de doublon ; le plafond de chaque emplacement est le plus bas des stratégies actives (un client guidé et protéines voit une seule garniture, la plus protéinée, et rien au paiement).
- **Filtres d'abord :** les filtres alimentaires (D9), les produits déjà au panier et les refus de la session passent avant toute stratégie.
- **Présentation :** sur « Pour vous », chaque tuile dit pourquoi elle est là (« Déjà commandé », « Riche en protéines », « Recette de la maison : tout est déjà choisi »...), en parlant du plat, jamais du client (D4).
- **Transition :** les stratégies suivent la UiConfig appliquée : un nouveau signal change les suggestions à la frontière d'étape, comme le reste de l'adaptation.
- **Retour au standard :** la stratégie standard reste toujours active, et les autres rubriques sont à un appui ; l'aperçu « avant » (sans règles utilisateur) ne montre que la stratégie standard.
- **Écarts au retour :** « plats à partager » n'est pas possible, le catalogue n'en a pas ; le groupe a « de quoi varier » et « une boisson pour chacun ». L'habitué garde une suggestion au paiement plutôt qu'aucune, comme le prévoit RU2.
- **Preuve :** le panneau de développement montre, pour chaque suggestion affichée, sa stratégie et la facette qui la porte.
- **Pourquoi :** Jérémy et Alexei ne voient plus les mêmes propositions ; chacune s'explique par une facette de leur profil.

### A21 — Réglages d'écran demandés dans la conversation (L36 à L38)

- **Besoin :** régler l'écran en le disant (« écrivez plus gros »), sans chercher un menu de réglages.
- **Réglages (liste fermée) :** contraste élevé, texte agrandi, thème sombre ou clair, taille des boutons, parcours guidé, descriptions, kcal et protéines, langue. Tout autre champ est refusé.
- **Demande explicite :** appliquée tout de suite, avec « Annuler » (retour à la valeur précédente).
- **Besoin deviné** (« je n'arrive pas à lire ») : seulement **proposé** ; un refus empêche de le reproposer pendant la session. Une déduction n'écrase jamais un choix explicite.
- **Où :** la demande passe par l'assistant du smartphone ; à la borne, aucun bouton n'est ajouté (choix de l'utilisateur) et le panneau de développement simule la demande.
- **Niveaux :** présentation (contraste, texte, thème, boutons), contenu (descriptions, kcal, langue), dialogue (parcours guidé). Panier, étape et saisie sont conservés ; l'ossature ne bouge pas ; la demande est oubliée avec la session.
- **Pourquoi :** celui qui a du mal à lire ne doit pas avoir à lire un menu de réglages pour y remédier.

## 5. Matrice d'adaptation résumée

| Variable de contexte | Contenu | Présentation | Dialogue | Transition |
|---|---|---|---|---|
| Identité = habitué | Habituelle, favoris | Carte mise en avant | Ajout en un appui | Immédiate à la connexion |
| Rythme = pressé | Une suggestion au plus | Moins d'éléments | Écrans sautés | Après accord à la proposition |
| Accompagnement = guidé | Descriptions, concept, « où payer » | Cibles et lignes plus grandes | Pas à pas, vérification | Après acceptation |
| Nutrition = détaillée | kcal et protéines partout | Badges | Aucun changement | Immédiate, sur choix |
| Nutrition = protéines | Grammes en tête, total | Tri et mise en avant | Suggestion de protéine | Sur choix |
| Contrainte alimentaire | Allergènes, produits signalés | Badge texte et icône | Confirmation si conflit | Immédiate, sur choix |
| Intérêt nutritionnel (affinité protéines, guidé hors français, choix dans l'aide) | Interrupteur kcal et mode protéines en tête | Message « Affiché d'après vos choix » | « Masquer » | 300 ms, annoncée |
| Filtres déjà utilisés ou pâtes sans gluten choisies | Panneau des filtres en tête (sinon accès « Allergènes ») | Panneau au lieu d'un lien | Aucun filtre coché à la place du client | Immédiate |
| Affinité détectée | Produits proches | Première tuile de « Pour vous », bloc « Dans le même esprit » ailleurs | « Ignorer » | À la frontière d'étape |
| Plat ajouté | Boisson, sinon dessert (garniture en mode protéines) | Bandeau sous le titre du menu | « Non merci », valable toute la session | Immédiate, 300 ms |
| Identité = habitué (suggestions) | Plats déjà commandés en tête, ajout habituel après un plat | « Déjà commandé » sur la tuile | Une suggestion au plus au paiement | À la frontière d'étape |
| Accompagnement = guidé (suggestions) | 3 plats emblématiques expliqués, un choix après un plat | Explication sur la tuile | Aucune suggestion au paiement | À la frontière d'étape |
| Groupe = accompagné (suggestions) | De quoi varier, une boisson pour chacun | « Pour varier » sur la tuile | Offre duo en premier | À la frontière d'étape |
| Groupe = accompagné | Offre duo à −10 % | Bandeau discret | Une seule proposition | Après 3 s stables (hypothèse), à la frontière d'étape |
| Dispositif = smartphone | Récapitulatif court, QR | Une colonne | Pas de paiement | À l'ouverture |
| Réglage demandé dans la conversation (A21) | Descriptions, kcal, langue | Contraste, taille du texte, thème, boutons | Parcours guidé ; « Annuler » | Immédiate, sur choix, 300 ms |
| Besoin d'affichage deviné dans la conversation (A21) | Aucun tant qu'il n'est pas accepté | Aucune | Proposition à accepter ou refuser | Après accord |
| Commande à reprendre | Commande en cours | Bandeau | Valider ou modifier | À la réception du jeton |

## 6. Compositions à tester

| Combinaison | Comportement attendu |
|---|---|
| Habitué + guidé | Garde ses favoris **et** le parcours guidé ; pas de parcours express (corrige E5) |
| Habitué + pressé | Habituelle en un geste |
| Invité + pressé | Parcours court avec les populaires |
| Pressé + accompagné | La règle « une seule suggestion » s'applique : l'offre duo la remplace, elle ne s'ajoute pas |
| Allergène évité + toute suggestion | Le produit exclu n'apparaît dans aucune suggestion ni offre, ni dans « Pour vous » ; il reste signalé dans sa rubrique |
| Boisson refusée après un plat + paiement | Aucune boisson proposée avant de payer ; un dessert à la place |
| Guidé + russe + protéines | Parcours d'Alexovitch ; une seule garniture après un plat, la plus protéinée, et aucune suggestion au paiement |
| Habitué + accompagné | Ses plats déjà commandés en tête de « Pour vous » ; l'offre duo seule au paiement |
| Toutes les stratégies + allergène évité | Aucun produit exclu suggéré, quelle que soit la stratégie |
| Russe, lent, sans erreur | Pas d'offre d'aide (score 0,5) ; bouton « ? » disponible |
| Russe, lent, 1 retour ou tap raté | Offre d'aide (score 0,6) |
| Tendance viande + filtre ou choix contraire | Le choix explicite l'emporte, la tendance est abandonnée |
| Smartphone + habitué | Habituelle puis QR |
| Texte agrandi + thème sombre + contraste élevé | Les trois se cumulent ; ossature et boutons critiques à la même place |
| Réglage demandé + déduction contraire | Le réglage demandé l'emporte |
