# 05 — Nutrition, allergènes et régimes

[← Sommaire](README.md)

## 1. Trois informations différentes

| Information | Nature | Affichage | Déduction possible |
|---|---|---|---|
| **kcal et protéines** | Information, au choix du client | Interrupteur | On peut proposer de l'activer |
| **Allergènes** | Information de **sécurité** | Toujours **accessible** ; mise en évidence si le client en évite un | **Jamais** |
| **Régime** | Choix ou conviction du client | Filtre | **Jamais** comme filtre. Seule une tendance végé ou viande peut orienter les suggestions ([garde-fous](03-detection.md#6-découvrir-sans-demander)) |

## 2. kcal et protéines (A08)

- Interrupteur « Afficher kcal et protéines », accessible depuis **le bouton « ? »** pour tout client, et en tête des écrans de choix pour les profils concernés (A18, L32).
- Valable sur **tous** les produits : pâtes (portion XL comprise), sauces, garnitures, extras, boissons, compositions, panier et totaux. Le catalogue fournit déjà ces deux valeurs par produit.
- Borne **et** smartphone.
- Effet immédiat, panier et étape conservés.
- Durée : la session, y compris pour le client connecté.

| Situation | Valeur de départ | Le client peut changer |
|---|---|---|
| Standard | Masqué, garnitures comprises (L32) | Oui, depuis l'aide « ? » |
| Commandes proposées d'après le profil (A18) | Masqué, sauf aux garnitures | Oui |
| Mode guidé accepté | Affiché | Oui |
| Mode protéines | Affiché, protéines en tête | Oui |

Priorité : **dernier choix explicite** > règle automatique.

## 3. Allergènes

La réglementation européenne (règlement INCO n° 1169/2011) liste **14 allergènes** à déclarer, y compris pour les produits non préemballés. En France, le décret n° 2015-447 demande une information **écrite** et accessible. Documents repérés mais **non lus en entier**, à consulter avant tout usage réel : [document de la base FAOLEX](https://faolex.fao.org/docs/pdf/fra147954.pdf), [fiche de la préfecture des Hauts-de-Seine](https://www.hauts-de-seine.gouv.fr/contenu/telechargement/23858/169754/file/Allerg%C3%A8nes%20alimentaires%20X.pdf). La liste ci-dessous est à recouper avec l'annexe II du règlement.

| Code proposé | Allergène |
|---|---|
| `gluten` | Céréales contenant du gluten |
| `crustaceans` | Crustacés |
| `eggs` | Œufs |
| `fish` | Poissons |
| `peanuts` | Arachides |
| `soy` | Soja |
| `milk` | Lait, lactose compris |
| `tree-nuts` | Fruits à coque (liste réglementaire précise) |
| `celery` | Céleri |
| `mustard` | Moutarde |
| `sesame` | Graines de sésame |
| `sulphites` | Anhydride sulfureux et sulfites au-delà du seuil réglementaire |
| `lupin` | Lupin |
| `molluscs` | Mollusques |

### Règles

1. Les données viennent du **catalogue** : saisies, jamais devinées par le code ni par une IA.
2. Le menu étant fictif, les allergènes le seront aussi : l'écran doit l'indiquer en démonstration.
3. **Inconnu** n'est pas **absent**. Un produit sans donnée est « non renseigné » et ne passe aucun filtre « sans ».
4. Prévoir « **peut contenir** » (contamination croisée) en plus de « contient ».
5. Une composition ou une assiette **cumule** les allergènes de ses éléments.
6. Un produit exclu n'est **jamais** suggéré, ni dans une offre, ni par l'assistant.
7. Prévoir « Demander à un employé ».
8. Un accès « Allergènes » reste **visible pour tout client** sur les écrans de choix, même sans adaptation (L32, validé par l'équipe le 04/12/2026). Il devient le panneau « Filtres alimentaires » en tête quand le client a déjà utilisé les filtres ou choisi des pâtes sans gluten.

## 4. Régimes et « sans »

| Filtre | Comment le calculer | Condition |
|---|---|---|
| Sans gluten | Aucun `gluten`, ni contenu ni traces | Une pâte sans ingrédient contenant du gluten ajoutée (D10), traces possibles déclarées |
| Sans lactose | Aucun `milk` si le filtre vise le lait ; le « sans lactose » strict demande une donnée dédiée | À décider |
| Sans œufs, sans soja | Absence de l'allergène | Données complètes |
| Végétarien, végétalien | Étiquette explicite par produit | Saisie par le restaurant |
| Halal | Étiquette **seulement** si certification réelle | Ne jamais calculer à partir des ingrédients |
| Sans porc | Étiquette explicite | Ne signifie pas halal |

**Nouveau produit (D10) :** une pâte sans gluten, avec sa photo sous licence libre et la mention des traces possibles. Son nom, son prix et ses valeurs, fictifs, restent à saisir. Télécharger sa photo demandera un accord préalable. Les traces possibles dépendent de la préparation : si le restaurant les déclare, la pâte ne doit pas passer pour garantie sans gluten.

Les **pâtes complètes** existent déjà (« Complètes », signalées comme sucres lents). Elles ne sont **pas** sans gluten par nature : ne pas associer les deux notions.

## 5. Filtrage

```mermaid
flowchart TD
    P["Produit"] --> K{"Données<br/>d'allergènes renseignées ?"}
    K -- "Non" --> U["Marqué non renseigné<br/>exclu si un filtre sans est actif"]
    K -- "Oui" --> C{"Contient ou peut contenir<br/>un allergène évité ?"}
    C -- "Oui" --> E["Signalé avec texte et icône<br/>jamais suggéré"]
    C -- "Non" --> R{"Respecte le régime choisi ?"}
    R -- "Non" --> E
    R -- "Oui" --> O["Proposable"]
```

**Signaler plutôt que cacher** (décision D9) : un produit exclu reste visible et expliqué, pour éviter qu'un client croie qu'il a disparu du menu. Il ne peut être ajouté qu'après confirmation.

## 6. Modèle de données proposé

```mermaid
classDiagram
    class Product {
        id
        kind
        priceCents
        kcal
        proteinG
        allergenStatus
    }
    class ProductAllergen {
        allergenCode
        presence
    }
    class DietTag {
        code
        certification
    }
    class Offer {
        id
        priceCents
        active
    }
    class OfferSlot {
        productKind
        quantity
    }
    Product "1" --> "0..*" ProductAllergen
    Product "0..*" --> "0..*" DietTag
    Offer "1" --> "1..*" OfferSlot
```

- `allergenStatus` : `declared` ou `unknown`.
- `presence` : `contains` ou `may-contain`.
- `certification` : obligatoire pour une étiquette qui l'exige.
- `Offer` sert à l'offre duo ([06](06-camera-vie-privee.md)) ; son prix est calculé et vérifié **par l'API**.

## 7. Vie privée

- Les filtres alimentaires restent dans la **session** et disparaissent avec elle.
- Les enregistrer dans un compte reviendrait à conserver une donnée potentiellement sensible : cela exigerait un consentement explicite. **Proposition : ne pas le faire** dans ce projet.
- Aucun filtre dans les journaux, ni dans le ticket de cuisine au-delà de ce que la préparation exige.

## 8. Desserts (L31)

Quatre desserts **fictifs** remplissent la catégorie « Desserts », sur la borne comme sur le smartphone. Valeurs pour une portion, estimées.

| Identifiant | Nom | Prix | kcal | Protéines | Allergènes | Régimes | Rôle prévu pour les suggestions |
|---|---|---|---|---|---|---|---|
| `dessert-tiramisu` | Tiramisu | 4,00 € | 340 | 6 g | gluten, œufs, lait | végétarien, sans porc | Dessert classique |
| `dessert-panna-cotta` | Panna cotta fruits rouges | 3,50 € | 280 | 3 g | lait | aucun (gélatine) | Dessert léger |
| `dessert-cannoli` | Cannoli à partager (3 pièces) | 4,50 € | 660 | 15 g | gluten, œufs, lait, fruits à coque (pistache) | végétarien, sans porc | Dessert à partager (groupe) |
| `dessert-yaourt-grec` | Yaourt grec, miel et noix | 3,50 € | 270 | 19 g | lait, fruits à coque | végétarien, sans porc | Dessert riche en protéines (mode protéines) |

La panna cotta contient de la gélatine : elle ne porte ni l'étiquette végétarienne ni « sans porc », et le filtre végétarien la signale. Les suggestions de dessert elles-mêmes relèvent des lots L34 et L35.

## 9. Formules (catégorie « Menus »)

Décision d'équipe du 03/12/2026 : la catégorie « Menus » propose des **formules** plutôt que d'être masquée. Une formule (type de produit `formula`) réunit un plat populaire, une boisson et un dessert, pour 1,50 € de moins qu'à l'unité.

| Identifiant | Nom | Contenu | Prix | Prix à l'unité |
|---|---|---|---|---|
| `menu-classique` | Menu Classique | La Classique, limonade, panna cotta | 13,00 € | 14,50 € |
| `menu-veggie` | Menu Veggie | La Veggie, jus d'orange, tiramisu | 14,50 € | 16,00 € |
| `menu-proteine` | Menu Protéiné | La Protéinée, eau, yaourt grec | 16,50 € | 18,00 € |

- Comme pour une composition, la nutrition, les allergènes et les régimes se déduisent des éléments : un filtre « sans lait » signale le Menu Classique à cause de la panna cotta.
- Une formule n'est pas une assiette : elle ne se modifie pas dans l'écran de composition, ne compte pas dans l'offre duo et n'est proposée ni par l'assistant ni dans les plats populaires.
- Le client ne peut pas encore changer la boisson ou le dessert d'une formule.
- Dans le panier, la ligne d'une formule rappelle son contenu.
