# La recette maison · version F

La référence F fournie par l’équipe guide l’accueil et la carte de la borne, la carte du téléphone et la composition. Les prix et les descriptions proviennent du catalogue. Les écrans conservent les commandes d’aide, de contraste, de connexion, les raisons des suggestions et le rappel du terminal. Le bouton de réglages permet de masquer Pino et de couper les animations pendant la session.

## Allergènes et régimes

L’accès est fixe sous l’en-tête du téléphone et en bas de la borne. La liste s’ouvre dans un panneau indépendant du menu. Les choix s’appliquent immédiatement, y compris si l’on ferme avec la croix, le bouton « Terminé », Échap ou le retour du navigateur. Seul « Effacer les filtres » réinitialise tous les choix pendant la commande. Le bouton d’accès affiche le nombre de filtres et un aperçu des sélections.

Sur les appareils de démonstration, cocher une option en bas de liste puis vérifier que les deux commandes de fermeture restent visibles. Essayer aussi le geste de retour du téléphone. Rouvrir les filtres et vérifier la sélection. Les filtres restent locaux à la session et ne sont pas transmis dans le QR. Le scénario automatisé se trouve dans `apps/web/browser/dietary.spec.ts`.

## Reproduire le contrôle

Depuis la racine, après installation des dépendances, lancer `npm run test:browser -w apps/web`. Utiliser le navigateur Chromium installé par `npx playwright install chromium` ou choisir Edge sous PowerShell avec `$env:PLV_BROWSER='msedge'`. Les tests démarrent leur propre API en mémoire sur le port 3101 et une prévisualisation locale sur le port 4173. Laisser ces deux ports libres.

Les scénarios de `apps/web/browser` couvrent les cibles de 44 et 72 px après transformation, les débordements, les trois langues, le contraste, les préférences, la composition et le transfert par code jusqu’au paiement simulé. Les captures des écrans d’accueil, de menu et de composition couvrent 320 × 568, 390 × 844, 430 × 932, 768 × 1024, 810 × 1440 et 1080 × 1920. Les captures masquent les QR, les codes de retrait et les numéros de commande.

Les autres scénarios couvrent le sélecteur de langue au clavier, la connexion, les favoris et l’historique, les allergènes, le mode protéines, l’aide, le chat, les erreurs de saisie, le panier et la confirmation. Le téléphone teste aussi la modification d’un plat après rechargement et son annulation par le bouton et par l’historique du navigateur. Les captures des écrans secondaires utilisent des dimensions choisies pour le scénario. La matrice des six dimensions concerne l’accueil, la carte et la composition.

Les tests de transfert comparent les tracés SVG affichés avec ceux produits par le même encodeur pour les URL attendues, puis ouvrent ces URL dans une seconde session de navigateur. Ils couvrent les deux sens du transfert et la reprise par code de secours. La lecture optique reste à vérifier sur place.

Pour les comparaisons locales, définir `$env:PLV_COMPARE='1'`. Créer les références manquantes avec `npm run test:browser -w apps/web -- --update-snapshots=missing`, examiner les PNG sous `apps/web/visual-baselines`, puis relancer normalement dans le même environnement. Les références et résultats locaux sont ignorés par Git. Une différence au-delà de 0,1 % des pixels exige une inspection.

Sur matériel, contrôler le défilement, la portée assise et debout, le clavier virtuel, le lecteur d’écran, les deux sens de lecture QR et la remise à zéro après paiement. Pour le test physique, servir l’application depuis une adresse accessible aux deux appareils. Vérifier la connexion en scannant la borne depuis le téléphone, puis transférer une préparation en présentant le QR du téléphone au lecteur de la borne. Contrôler le contenu du ticket, le total, le mode de service et la disparition des données après la fin de session. Le paiement reste simulé.

## Ressources

Les photos restent celles de `apps/web/src/assets/products/CREDITS.md`. Les dessins originaux sont intégrés aux composants et aux fichiers SVG de `apps/web/src/assets/art`. Les fichiers WOFF2 locaux proviennent des distributions Fontsource Variable 6.0.1 de Fraunces et Nunito Sans. Leurs licences SIL OFL sont conservées dans `apps/web/src/assets/fonts`.

---

# Vérification visuelle du 01/12/2026

Contrôle de la borne (810 × 1440) et du smartphone (390 × 844) en **français, anglais et russe**, demandé par [L21](https://github.com/QuentinELLEON/PastaLaVista/issues/27).

## Méthode

- Application lancée avec `npm run dev`, parcourue dans Google Chrome sans fenêtre, par de **vrais clics** sur les éléments (en vérifiant qu'aucun autre ne les recouvre).
- **218 captures**. Sur chacune, un contrôle automatique : débordements, textes coupés, éléments hors écran, cibles sous 72 px (borne) ou 44 px (smartphone), texte sous 18 px à la borne, contraste du texte (AA), images cassées, erreurs de console.
- Relecture à l'œil des planches : **toutes** les captures en français ; en russe, la borne et le smartphone en partie ; en anglais, quelques planches de la borne. Le contrôle automatique couvre les trois langues.
- Le panneau « Dev » est masqué. Les boutons de simulation (« Simuler le scan », « Prototype ») sont propres au mode développement.

Les captures ci-dessous montrent l'état **après corrections**, en français.

## Défauts constatés et corrections

| N° | Écran | Défaut | Correction |
|---|---|---|---|
| 1 | Borne, récupération | **Aucun bouton Retour** : ouvert par erreur, l'écran ne se quittait qu'à l'inactivité | Bouton « Retour » |
| 2 | Borne, filtres alimentaires | Texte de 16 px, cases minuscules | Texte de 22 à 24 px, cases de 28 px |
| 3 | Borne et smartphone, filtres en russe | Les listes débordaient en largeur | Colonnes adaptées aux libellés longs |
| 4 | Borne, avertissement d'allergène sur un produit | Texte de 16 px | 20 px |
| 5 | Borne, confirmation d'un produit signalé | Petits boutons et petit titre | Boutons en 24 px, titre en 34 px, boîte élargie |
| 6 | Borne, « Vous êtes pressé ? » | Question en 16 px à côté de grands boutons | 30 px, en gras |
| 7 | Borne, aide « ? » | Bouton « Fermer » de 59 px de haut | 72 px |
| 8 | Borne, paiement avec kcal | Les cartes de suggestion débordaient | La carte grandit avec son contenu |
| 9 | Borne, panier avec kcal | L'en-tête se cassait mot par mot | Le total passe proprement à la ligne |
| 10 | Borne, vérification en mode guidé | Lignes **tronquées** à l'endroit où l'on relit sa commande | Texte complet sur plusieurs lignes |
| 11 | Borne, tutoriel « comparer les protéines » | Le contour de mise en évidence recouvrait le prix | Écart ajouté |
| 12 | Smartphone, assistant | Réglages collés au bord de l'écran | Marges des autres écrans |

## Écrans contrôlés

« — » : aucun défaut relevé sur l'état final.

### Borne

| Écran (nom sur la planche) | Planche | Défaut |
|---|---|---|
| `langue`, `langue-choisie`, `accueil`, `accueil-options` | [1](verification-visuelle/kiosk-fr-1.webp) | — |
| `proposition-presse` | [1](verification-visuelle/kiosk-fr-1.webp) | n° 6 |
| `recuperation` | [1](verification-visuelle/kiosk-fr-1.webp) | n° 1 |
| `menu`, `menu-boissons` | [1](verification-visuelle/kiosk-fr-1.webp) | — |
| `menu-desserts`, `menu-menus` | [2](verification-visuelle/kiosk-fr-2.webp) | — (catégories vides, « Bientôt disponible ») |
| `menu-kcal` | [2](verification-visuelle/kiosk-fr-2.webp) | n° 9 |
| `filtres`, `menu-filtre`, `confirmation-allergene` | [2](verification-visuelle/kiosk-fr-2.webp) | n° 2 à 5 |
| `compo-1-pates`, `compo-2-sauce`, `compo-3-garnitures` | [2](verification-visuelle/kiosk-fr-2.webp), [3](verification-visuelle/kiosk-fr-3.webp) | — |
| `compo-4-extras`, `paiement` | [3](verification-visuelle/kiosk-fr-3.webp) | n° 8 avec kcal |
| `aide-offre`, `aide-questions` | [3](verification-visuelle/kiosk-fr-3.webp) | n° 7 |
| 5 tutoriels : `aide-payment`, `aide-sauce`, `aide-portion`, `aide-nutrition`, `aide-retrieve` | [3](verification-visuelle/kiosk-fr-3.webp) | n° 11 |
| `paiement-contraste` (contraste élevé) | [3](verification-visuelle/kiosk-fr-3.webp), [4](verification-visuelle/kiosk-fr-4.webp) | — |
| `fin`, `accueil-habitue`, `favoris`, `offre-duo`, `mode-presse`, `aide-proposee` | [4](verification-visuelle/kiosk-fr-4.webp) | — |
| `guide-menu`, `guide-compo` | [4](verification-visuelle/kiosk-fr-4.webp), [5](verification-visuelle/kiosk-fr-5.webp) | — |
| `guide-verification`, `guide-paiement` | [5](verification-visuelle/kiosk-fr-5.webp) | n° 10 |

La connexion au compte repasse l'interface dans la **langue du compte** (français pour Jérémy) : les écrans `accueil-habitue` et `favoris` restent donc en français quelle que soit la langue choisie avant. C'est le comportement prévu.

### Smartphone

| Écran | Planche | Défaut |
|---|---|---|
| `accueil`, `menu`, `compo-1-pates` à `compo-4-extras` | [1](verification-visuelle/phone-fr-1.webp) | n° 3 avec les filtres en russe |
| `recapitulatif`, `ticket`, `accueil-commande` | [1](verification-visuelle/phone-fr-1.webp) | — |
| `assistant` | [2](verification-visuelle/phone-fr-2.webp) (après correction) | n° 12 |
| `connexion-borne`, `accueil-connecte`, `favoris`, `aide` | [2](verification-visuelle/phone-fr-2.webp) | — |

### Réglages d'accessibilité

| Contrôle | Résultat |
|---|---|
| `prefers-reduced-motion` | Plus aucune animation ni transition de plus d'1 ms sur les écrans d'entrée de la borne et du smartphone |
| Focus au clavier | Contour de 4 px sur les six premiers éléments de ces deux écrans |
| Contraste du texte | Aucun écart AA signalé par le contrôle automatique sur les écrans parcourus |
| Contraste élevé | Relu seulement sur le paiement de la borne |

## Photos remplacées

Quatre photos jugées faibles, toutes sous licence libre ([crédits](../apps/web/src/assets/products/CREDITS.md)), en WebP 560 × 420, sans EXIF.

| Fichier | Raison | Nouvelle source | Licence | Source téléchargée | Fichier final |
|---|---|---|---|---|---|
| `pasta-penne.webp` | Sombre et en sauce alors que le choix porte sur les pâtes seules | « Barilla penne 4 », Mx. Granger | CC0 | 515 Ko | 23 Ko |
| `extra-pain-ail.webp` | Peu lisible, couvert en partie par une fourchette | « Home made garlic bread 2022 », Infrogmation of New Orleans | CC BY-SA 4.0 | 774 Ko (original : 12,9 Mo) | 37 Ko |
| `top-legumes.webp` | Aucune courgette, pourtant annoncée | « Verdure grigliate », Camelia.boban | CC BY-SA 4.0 | 242 Ko | 37 Ko |
| `comp-proteinee.webp` | Bords très sombres | **Même photo** (Daderot), recadrée et éclaircie | CC0 | 764 Ko (original : 1,6 Mo) | 37 Ko |

Aucune photo libre réunissant pâtes complètes, bolognaise et poulet n'a été trouvée : La Protéinée reste une illustration approchante. La nouvelle photo du pain à l'ail montre plus de deux tranches, alors que la description en annonce deux.

Les crédits ne sont **pas** affichés dans l'application (point à décider). Personne n'a été contacté, y compris l'auteur de la photo du thon qui dit apprécier d'être prévenu.

## Non vérifié

- Écran tactile et borne réels, autres navigateurs, lecteurs d'écran.
- Relecture du russe et de l'anglais **en tant que langues**. À signaler au relecteur : l'étape des garnitures s'intitule « Выберите белок » (choisissez la protéine) alors qu'elle propose aussi des légumes.
- Écrans rares non parcourus systématiquement : avertissement d'inactivité (aperçu seulement), choix « ajouter ou remplacer le panier », reprise à la borne d'une commande du téléphone, aides ciblées sur les erreurs, bannière de la caméra (contrôlée avec L11).

## Remarques non corrigées

| Constat | Pourquoi |
|---|---|
| L'onglet demande une icône absente (`favicon.ico`, erreur 404 en console) | Corrigé à la revue finale |
| Sur smartphone, la sauce tomate affiche « incluse · Incluse » | Corrigé à la revue finale |
| Sur smartphone, « Voir ma commande · 0 » tient sur deux lignes | Lisible, bouton inactif |

## Revue finale du 02/12/2026

Seconde passe sur les **états** de chaque écran (chargement, vide, erreur, succès, désactivé), avec la même méthode : borne en 810 × 1440, smartphone en 390 × 844, français, anglais et russe, vrais clics.

### Défauts corrigés

| N° | Écran | Défaut | Correction |
|---|---|---|---|
| 13 | Borne, service indisponible et chargement | Texte et bouton minuscules, message technique (« Vérifiez que l'API tourne ») | Dimensions de borne, message destiné au client |
| 14 | Paiement, enregistrement, connexion | Les messages d'erreur reprenaient le détail technique, non traduit | Message traduit qui dit ce qui est conservé et quoi faire |
| 15 | Borne, paiement et smartphone, enregistrement | Une erreur pouvait rester hors de la zone visible : le bouton semblait sans effet | L'erreur est amenée dans la vue |
| 16 | Borne, commande expirée ou déjà payée | Aucune issue proposée au paiement | Bouton « Recommencer une commande » |
| 17 | Borne, panier vidé au paiement | Suggestions et moyens de paiement restaient affichés | Message et retour au menu |
| 18 | Catégorie vide, favoris vides ou en erreur, récapitulatif vide | Impasse ou simple texte | Un bouton permet de continuer |
| 19 | Assistant, récupération, QR de connexion | Aucun signe d'attente | Message d'attente |
| 20 | Borne, messages d'attente et d'erreur courants | Texte de 16 px | 24 px |
| 21 | Compteurs | « article(s) », « commande(s) » | Accord au singulier et au pluriel |
| 22 | Smartphone, assistant | Fausse barre d'adresse affichée sous celle du navigateur | Retirée |
| 23 | Borne, accueil d'un habitué ou avec commande en cours | Réglages collés aux bords | Marges |
| 24 | Borne, habitué reconnu alors que l'accueil a défilé | La salutation restait hors de vue | L'accueil revient en haut |

### Vérifié

- Parcours principal : 218 captures, aucun problème de parcours. Seuls signalements du contrôle automatique : les libellés réservés aux lecteurs d'écran, masqués volontairement.
- Cas limites en trois langues : service indisponible, paiement et enregistrement en échec, panier vide, codes de commande mal formés ou inconnus, choix entre deux paniers, commande reprise, avertissement d'inactivité, appel d'un employé, caméra refusée, favoris vides ou en erreur, assistant en erreur, connexion en échec.
- Erreur de connexion sur smartphone : elle suit la langue choisie, y compris si on en change après l'échec.
- Erreur du code de commande à la borne : 26 px.
- L'erreur de paiement amenée dans la vue ne décale pas l'ossature de la borne, y compris dans une fenêtre plus basse que large.
- Relecture à l'œil : cas limites de la borne en français et du smartphone en français et en russe ; une partie des planches du parcours principal en français, anglais et russe.

### Non vérifié

- Les captures de cette revue ne sont pas versionnées ; les planches de ce document montrent l'état du 01/12/2026.
- Écran tactile et borne réels, autres navigateurs, lecteurs d'écran, relecture linguistique de l'anglais et du russe.
- Toutes les captures n'ont pas été relues à l'œil en anglais et en russe.
- Choix conservés à la demande de l'équipe : tuiles de langue désactivées, catégories Desserts et Menus vides, mention « Prototype : toucher pour simuler ».
