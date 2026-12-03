# Étude des bornes et parcours de commande existants (lot L27)

Étude réalisée le 03/12/2026 pour répondre au retour du 02/12/2026 (« faire une passe de REA sur une borne McDo ou quelque chose comme ça »). Elle sert de référence aux lots L26 et L28 à L35 (issues #52 et #54 à #61).

Chaque constat est marqué selon sa nature :

- **Observé** : vu nous-mêmes sur le parcours public d'une enseigne (capture REA ou navigateur).
- **Documenté** : lu dans un guide ou une documentation (recommandation, pas une borne observée).
- **Non vérifié** : affirmé par une source peu fiable ou non observé.

## 1. Méthode et limites

- **Outil** : REA (*reverse engineer anything*), capture de scénarios dans un navigateur Chromium 158 (`capture_browser_scenario`) avec captures d'écran et arbre d'accessibilité, complété par une exploration dans un navigateur pour trouver les adresses et les éléments à cibler.
- **Parcours publics seulement** : sans compte, sans commande, sans paiement. Les cookies facultatifs ont été refusés. Aucun contournement de protection.
- **Ce que le web ne montre pas** : une borne physique (écran d'attente, choix de langue, délai d'inactivité) ne s'observe pas avec REA. Ces points viennent de la documentation et restent à relever en restaurant (section 5).
- **Pas de visuels de marque dans le dépôt** : ce document décrit des conventions. Les captures (qui contiennent logos et photos des enseignes) restent hors du dépôt, dans `adapt/benchmark-evidence/` (section 7).

## 2. Sources

| Source | Nature | Ce qui a été vu | Ce qui ne l'a pas été |
|---|---|---|---|
| Burger King France, Click & Collect sur le web (`burgerking.fr`, restaurant Nice Médecin, à emporter) | Observé (REA et navigateur) | Choix du restaurant et du mode de retrait, accueil de la carte, catégorie Burgers, fiche produit, informations produit, ajout au panier, fenêtre de suggestion avant le panier, page panier | Paiement, compte, borne physique |
| KFC France (`kfc.fr`) | Observé, partiel | Page d'accueil, structure de la carte (catégories), fenêtre « Passe sur l'app » | Fiche produit et panier (choix du restaurant non fait) |
| DigitalSignage.com, *Designing a Self-Ordering Kiosk Menu Interface* (mise à jour du 04/11/2026) | Documenté | Écran d'attente, langue, panier, suggestion, délais, nutrition, accessibilité | Aucune borne réelle |
| Square, *Manage Smart Upsells on Square Kiosk* | Documenté (documentation produit) | Suggestions à l'écran de revue avant paiement | Le reste |
| SeenLabs, *Pop-Up Fatigue* (30/12/2025) | Documenté (avis d'un fournisseur) | Nombre et forme des suggestions | Le reste |
| Guides grand public sur la borne McDonald's | Non vérifié | Langue souvent demandée en premier, puis sur place / à emporter | Rien n'a été observé ; à vérifier en restaurant |

## 3. Constats par sujet

### 3.1 Premier écran et langue (lot L28)

- **Observé (BK)** : sur le web, la commande commence par le lieu puis par le **mode de retrait** (« À emporter »), avant toute carte. Pas de choix de langue (site français).
- **Documenté (DigitalSignage)** : écran d'attente « Touchez pour commander », 10 mots au plus, **langues proposées sur cet écran** et **disponibles sur tous les écrans**. Sur place / à emporter demandé **une seule fois**, sur l'écran d'attente ou le premier écran.
- **Non vérifié (McDonald's)** : des guides grand public disent que la borne demande souvent la langue en premier. C'est contradictoire avec le guide ci-dessus et n'a pas été observé.

**Recommandation** : écran d'attente avec rangée de drapeaux, langue toujours accessible dans la barre du haut, sur place / à emporter juste après. Pas d'écran de langue imposé à tous.

### 3.2 Panier (lot L29)

- **Observé (BK)** : pendant le choix, seule une **barre compacte** reste en bas : « Mon panier (1) • 8,40 € ». Après l'ajout, la borne revient à la catégorie et affiche le message « Un produit a été ajouté à votre panier ». La **liste détaillée** n'apparaît que sur la page panier : quantités modifiables, « Ajouter un produit », suggestions, récapitulatif, « Payer ».
- **Documenté (DigitalSignage)** : le panier est un écran séparé de revue et de modification, juste avant le paiement, avec un indicateur d'étapes et un bouton retour à un endroit fixe.

**Recommandation** : confirmée. Barre compacte avec nombre d'articles et total ; liste complète seulement au récapitulatif.

### 3.3 Suggestions (lots L34 et L35)

**Observé (BK), trois moments de suggestion sur une seule commande :**

1. **Fiche produit, avant l'ajout** : interrupteur « Dans un menu ? » puis liste « Et autre chose ? » avec boutons + et −.
2. **En ouvrant le panier** : fenêtre « Et autre chose ? » proposant des **desserts** avec + et −, et un bouton « Non merci » sur toute la largeur.
3. **Page panier** : bandeau « Et autre chose ? » de 5 produits (burgers, snacks), sans bloquer le paiement.

**Observé (BK et KFC), mises en avant dans la carte** : catégories en tête « Nouveautés », « Bons Plans », « À partager » (BK) ; « En ce moment », « Les + populaires », « Bons plans » (KFC). L'accueil de la carte BK est une grille de catégories qui commence par « Nouveautés ».

**Observé** : sans compte, aucune personnalisation visible. BK pousse son programme de fidélité dans le panier ; KFC pousse son application par une fenêtre avec QR code.

**Documenté :**

- Square : jusqu'à **3 cartes** de suggestion sur l'écran de revue avant paiement ; « No thanks » ou fermeture.
- DigitalSignage : **un** écran de suggestion par commande, une offre, une photo, deux grands boutons ; « Non merci » de même taille et de même poids que l'acceptation.
- SeenLabs : un seul écran complet avant le paiement plutôt qu'une demande à chaque ajout ; pas de cases précochées, pas de refus culpabilisant, pas de petit bouton de fermeture ; suggérer des produits complémentaires, jamais ce qui est déjà dans le panier.

**Tension** : les enseignes multiplient les moments de suggestion ; les guides recommandent de les limiter pour ne pas faire abandonner la commande.

**Recommandation** :

- Un onglet **« Pour vous » en tête** de la carte, à la place des « Nouveautés » ou « Populaires » des enseignes. C'est notre différence : le contenu dépend du profil détecté, pas de la campagne du moment.
- Trois emplacements possibles, comme BK : dans la fiche ou la composition (boisson, garniture, « en formule »), une suggestion avant le récapitulatif (dessert), un bandeau non bloquant au récapitulatif.
- **Le nombre de moments et de suggestions est lui-même une adaptation** : au plus 3 cartes ; aucun ou un seul moment pour un client pressé ou guidé ; « Non merci » toujours de même taille que « Ajouter ».

### 3.4 Nutrition et allergènes (lot L32)

- **Observé (BK)** : **aucune kcal sur les tuiles**. Sur la fiche, un lien « Infos produit » ouvre une fenêtre avec description, ingrédients, allergènes et valeurs nutritionnelles (kcal, part de l'apport de référence de 2000 kcal). Un bouton discret **« Allergènes & Bacon »** en haut de chaque catégorie sert de filtre. Des puces de sous-catégorie **« Poulet », « Bœuf », « Poisson », « Veggie »** permettent un choix explicite.
- **Observé (KFC)** : « Informations allergènes » et « Informations Nutri-Score » sont des pages séparées, liées depuis le pied de page.
- **Documenté (DigitalSignage)** : calories à côté du prix (obligation américaine, 21 CFR 101.11, qui ne s'applique pas en France), icônes d'allergènes sur la fiche, filtre sur l'écran de catégorie.

**Recommandation** : par défaut, valeurs nutritionnelles à la demande sur la fiche et bouton discret « Allergènes » qui ouvre les filtres (convention observée). Les commandes kcal/protéines et le mode protéines n'apparaissent en tête que pour les profils concernés : c'est notre adaptation. Les puces explicites végé / viande de BK montrent qu'un choix explicite peut compléter l'inférence de tendance (D4) sans étiquette imposée.

### 3.5 Inactivité (lot L26)

- **Observé** : rien (comportement de borne physique).
- **Documenté (DigitalSignage)** : délai de **60 à 120 s**, avertissement **au moins 20 s** avant la remise à zéro avec un bouton « J'ai besoin de plus de temps », session effacée à l'expiration ; l'écran de confirmation revient à l'écran d'attente après environ 10 s.

**Recommandation** : 60 s pour le client standard, 120 s pour le client guidé, avertissement de **20 s** (au lieu de 10 s), « Je suis là » relance le délai complet. Les 5 s actuelles avec panier sont très en dessous de toutes les références.

### 3.6 Commande à plusieurs (lot L33)

- **Observé** : BK a une catégorie « À partager » et des menus enfants ; KFC a des buckets et des menus box. Aucune question « Vous êtes plusieurs ? » n'a été vue.
- **Documenté** : rien.

**Recommandation** : ne pas poser la question. Quand le groupe est détecté (panier), mettre en avant des produits à partager et l'offre duo dans les suggestions.

### 3.7 Accessibilité

- **Observé (BK)** : le pied de page déclare « Accessibilité : non conforme ».
- **Documenté (DigitalSignage)** : cibles d'au moins 44 px (repère de conception), contraste 4,5:1, commandes entre 38 et 122 cm du sol, prolongation du temps, « Besoin d'aide ? Commandez au comptoir ».

**Constat** : nos cibles de 72 px sur la borne vont au-delà. L'appel d'un employé existe déjà dans l'aide.

### 3.8 Smartphone et borne (lot L30)

- **Observé** : BK et KFC proposent la même carte sur le web et l'application. KFC pousse le passage du site à l'application par un QR code.

**Recommandation** : même catalogue et mêmes catégories sur les deux appareils ; différences limitées à ce que fait chaque appareil.

## 4. Synthèse par lot

| Lot | Convention à reprendre | Notre adaptation (ce qui nous distingue) |
|---|---|---|
| L26 (#52) inactivité | 60 à 120 s, avertissement de 20 s, « plus de temps » | Délai plus long pour le client guidé |
| L28 (#54) premier écran | Écran d'attente, drapeaux sur cet écran, langue toujours accessible, sur place / à emporter une fois | Langue non française = signal de guidage (D5), concept présenté (RU3) |
| L29 (#55) panier | Barre compacte, message à l'ajout, liste au récapitulatif | Récapitulatif plus détaillé pour le client guidé |
| L30 (#56) parité | Même carte partout | Tâches propres à chaque appareil |
| L31 (#57) desserts | Desserts proposés avant le panier | Dessert protéiné, dessert à partager |
| L32 (#58) nutrition | Infos à la demande, bouton « Allergènes » discret | Kcal/protéines en tête pour les profils concernés |
| L33 (#59) groupe | Pas de question, catégorie « à partager » | Groupe détecté par le panier, offre duo |
| L34 (#60) suggestions | Onglet de mise en avant en tête, 3 moments, au plus 3 cartes, « Non merci » de même taille | Onglet « Pour vous » personnalisé |
| L35 (#61) stratégies | Produits complémentaires, jamais déjà au panier | Contenu et nombre de suggestions selon le profil |

## 5. À relever en restaurant

À faire par un membre de l'équipe sur une vraie borne (McDonald's, Burger King ou KFC), **sans photographier de clients ni d'écran pendant la commande d'un autre** :

1. Écran d'attente : texte, place et forme du choix de langue, présence de sur place / à emporter.
2. Délai avant l'avertissement d'inactivité et durée du compte à rebours (chronomètre, sans toucher l'écran après un premier appui).
3. Panier : visible en permanence ou barre compacte.
4. Nombre, moment et forme des suggestions (formule, dessert, boisson), et forme du refus.
5. Kcal et allergènes : affichés d'emblée ou à la demande.
6. Mode accessibilité (interface abaissée, contraste), aide, appel d'un employé.

## 6. Non vérifié

- L'ordre réel des écrans de la borne McDonald's en France (langue d'abord ou écran d'attente).
- Les délais réels d'inactivité des bornes des enseignes.
- Les suggestions d'une borne physique et leur personnalisation (compte, historique).
- La fiche produit et le panier de KFC.

## 7. Preuves REA

Captures réalisées le 03/12/2026 avec Chromium 158 lancé par REA (profil temporaire, stockage vide).

| Preuve | Contenu |
|---|---|
| `ev_3ca1035cb5a012568ec26c8f3e2ebd41bc0df7b660fd1d46e550e3b5a0f9dadf` | Accueil `burgerking.fr` : arbre d'accessibilité et capture |
| `ev_155fdc86d16475eb17f4bda027b49a152fbeae0f41866e86d796bb1abf02c9bd` | Click & Collect : choix du restaurant |
| `ev_5ffa3b5518d9d1670cac8d93f292b8127b62ab0e1b274bb83e1cfacaa7f1a833` | Recherche « Nice » |
| `ev_97039d4e90b69f59f0c65374e9b1171db4e013ceccee3e05e3730be824e3e430` | Parcours mode de retrait → carte → catégorie Burgers → fiche produit, capture à chaque étape. Le clic « Ajouter au panier » a échoué (bouton non trouvé par son nom accessible) : la fenêtre de suggestion et le panier ont été observés dans le navigateur, sans capture REA |

Le paquet de preuves complet (captures d'écran comprises) est enregistré hors du dépôt : `adapt/benchmark-evidence/rea-bundle-2026-12-03.json`. Il contient des visuels de marque : ne pas l'ajouter au dépôt.

## Sources

- [DigitalSignage.com : Designing a Self-Ordering Kiosk Menu Interface](https://digitalsignage.com/digital_signage/docs/kiosk/kiosk-menu-ordering-interfaces/)
- [Square : Manage Smart Upsells on Square Kiosk](https://squareup.com/help/us/en/article/8661-manage-smart-upsells-on-square-kiosk)
- [SeenLabs : Pop-Up Fatigue](https://seenlabs.com/blog/pop-up-fatigue-how-aggressive-upselling-backfires-on-kiosk-conversions)
- [Flavor365 : Mastering the McDonald's Self-Service Kiosk in 2026](https://flavor365.com/mastering-the-mcdonalds-self-service-kiosk-in-2026/) (non vérifié)
- [Eathealthy365 : Your Ultimate Guide to McDonald's Kiosks & Ordering](https://eathealthy365.com/your-ultimate-guide-to-mcdonalds-kiosks-ordering/) (non vérifié)
- [UI Story : Case Study 7, The McDonald's Self-Service Kiosk](https://uistorybysms.home.blog/2018/11/02/case-study-7/) (2018, un seul restaurant)
- Parcours publics observés : [burgerking.fr](https://www.burgerking.fr/), [kfc.fr](https://www.kfc.fr/)
