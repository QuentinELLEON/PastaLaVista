# 04 — Parcours et commande

[← Sommaire](README.md)

## 1. Deux notions à ne jamais confondre

| | **Commande en cours** | **Commander à nouveau** |
|---|---|---|
| Ce que c'est | Une commande **commencée et non payée** | La copie d'une commande **déjà payée** |
| Origine | Smartphone (ou borne) | Historique ou favoris du compte |
| Combien | Une à la fois | Plusieurs au choix |
| Durée de vie | Expire (30 min après la dernière modification sur smartphone, hypothèse) | Tant que le compte existe |
| Accès sans compte | Oui, par QR ou code | Non |
| Action | « Terminer ma commande » | « Recommander » |
| Effet sur le panier | La commande **devient** le panier | Les plats **s'ajoutent** au panier |

### Vocabulaire (validé le 30/11/2026, appliqué par le lot L13)

| Avant | Maintenant | Raison |
|---|---|---|
| « Retrouver ma commande » | **« Terminer ma commande du téléphone »** | Dit d'où elle vient et qu'elle n'est pas finie |
| « Votre habituelle » | Inchangé | Clair |
| « Mes favoris », onglet « Historique récent » | Onglet « Déjà commandés » ; les favoris choisis viendront avec le lot L16 | Sépare ce qu'on aime de ce qu'on a pris |
| « Recommander » | **« Commander à nouveau »** | « Recommander » peut se lire « conseiller » |

Si le client reconnu a une commande en cours **et** un historique, la borne montre la commande en cours **en premier**, avec sa date, son contenu et son origine.

Si la borne a déjà un panier, elle demande **avant** de récupérer la commande : *ajouter*, *remplacer* ou *annuler*. Annuler ne change rien, ni sur la borne ni sur le serveur. En cas d'ajout, tout est payé en une fois sous le code du téléphone.

## 2. Pas de « click and collect »

La note « pas de click en collect » signifie, d'après la décision D8 : **rien ne se fait à distance**.

- préparer sur smartphone **ne lance rien** en cuisine ;
- aucun paiement ni créneau de retrait sur smartphone ;
- le client **vient à la borne** pour valider et payer.

C'est déjà le fonctionnement du code. Le tableau comparatif antérieur mentionne une **heure de retrait** : elle n'est pas réalisée et contredirait cette règle.

## 3. Cycle de vie d'une commande

```mermaid
stateDiagram-v2
    state "Récupérée" as Recuperee
    state "Payée" as Payee
    state "En cuisine" as EnCuisine
    state "Expirée" as Expiree
    [*] --> Brouillon : préparée sur smartphone
    [*] --> Recuperee : créée à la borne
    Brouillon --> Brouillon : modification, expiration repoussée
    Brouillon --> Recuperee : scan ou code à la borne
    Brouillon --> Expiree : délai dépassé
    Recuperee --> Recuperee : ajustement avant paiement
    Recuperee --> Payee : paiement à la borne
    Recuperee --> Expiree : délai dépassé
    Payee --> EnCuisine : ticket créé
    EnCuisine --> [*]
    Expiree --> [*]
```

Dans le code, ces états se nomment `draft`, `retrieved`, `paid`, `sent-to-kitchen` et `expired`.

## 4. Du smartphone à la borne

### Parcours réalisé

```mermaid
sequenceDiagram
    actor C as Client
    participant T as Smartphone
    participant A as API
    participant B as Borne
    C->>T: Commence à composer
    T->>A: Enregistre panier et assiette en cours
    A-->>T: Jeton et code PL-xxxx
    C->>B: Présente le QR (simulé) dès le premier écran, ou tape le code
    B->>A: Demande la commande en cours
    A-->>B: Panier, assiette en cours, mode, langue, client
    alt assiette incomplète
        B-->>C: Reprend la composition à l'étape où il était
    else commande complète
        B-->>C: Un écran avec Payer et Modifier
    end
    C->>B: Payer
    B->>A: Paiement puis cuisine
```

Se connecter à son compte à la borne propose aussi la commande en cours. Le lecteur de QR reste **simulé** : un lecteur réel ouvrirait directement l'adresse contenue dans le QR.

### Besoins des notes couverts

| Besoin des notes | Réponse | Écart | Lot |
|---|---|---|---|
| Adapter une commande commencée sur le téléphone | L'**assiette en cours** et son étape sont enregistrées et reprises | E7 | L14 |
| La modifier à la borne | Bouton « Modifier » sur chaque ligne | E8 | L14 |
| Valider facilement | QR actif dès le premier écran ; un seul bouton « Payer » | E6 | L15 |
| Ne pas confondre | Vocabulaire distinct, priorité à la commande en cours | E10 | L13 |
| Reprendre en se connectant | La commande en cours est proposée après connexion | E9 | L15 |

## 5. Écran de reprise

```text
┌──────────────────────────────────────────┐
│ Votre commande en cours                  │
│ Préparée sur votre téléphone à 12:02     │
│                                          │
│ Penne · Bolognaise · Parmesan   10,00 €  │
│                              [Modifier]  │
│                                          │
│ [Ajouter autre chose]                    │
│                    Total        10,00 €  │
│ [Annuler]                      [Payer]   │
└──────────────────────────────────────────┘
```

## 6. Début d'une commande à la borne (L28)

Comme les bornes étudiées ([benchmark](../benchmark-bornes.md)), la commande ne commence plus par un écran de langue imposé.

| Écran | Contenu |
|---|---|
| Écran d'attente (`/kiosk`) | Visuel, slogan, « Touchez pour commander » ; drapeaux FR, EN, RU avec le nom de chaque langue écrit dans cette langue ; « Où mangez-vous ? » (sur place, à emporter) ; connexion par QR |
| Menu | Ouvert après « Sur place » ou « À emporter » |
| Concept | Présenté après ce choix si la langue n'est pas le français (RU3) |
| Changement de langue | Bouton de la barre du haut, sur tous les écrans ; le panier est conservé et « Retour » annule le choix |

- Le choix sur place / à emporter est sur le même écran que les langues : un client francophone arrive au menu en **un appui**.
- Toucher un drapeau change la langue tout de suite, sans bouton « Continuer ».
- La langue choisie alimente le modèle utilisateur comme avant (source « explicite ») et le bonus de guidage D5.
- En fin de session, la borne revient à l'écran d'attente, en français. Un client qui a seulement changé de langue puis est parti est aussi attendu par le délai d'inactivité.

## 7. Barre de commande pendant le choix (L29)

Comme les bornes étudiées ([benchmark](../benchmark-bornes.md), section 3.2), la borne n'affiche plus le détail de la commande à tout instant.

| Écran | Barre du bas |
|---|---|
| Menu | Barre compacte : « Ma commande · n articles », total, « Annuler », « Payer » |
| Composition | Barre compacte : « Mon assiette », total de l'assiette, « Retour », « Suivant » |
| Récapitulatif (`/kiosk/pay`) | Total à payer, « Retour », « Payer » ; au-dessus, la liste complète avec les quantités modifiables, le retrait et les suggestions de dernière minute (boisson, offre duo) |

- La barre a la même hauteur sur tous ces écrans (`--k-dock`, 232 px au lieu de 392 px) : « Payer » reste au même endroit et la place libérée revient aux produits.
- Un ajout se voit et s'entend : le compteur grossit brièvement (300 ms, rien avec la réduction des animations) et la zone `status` annonce le nouveau nombre d'articles.
- La remise duo acceptée reste comprise dans le total de la barre ; son détail est au récapitulatif.
- L'aide ciblée « Voir ma commande » affiche toujours le récapitulatif dans son encart.

## 8. Cas limites

| Cas | Comportement |
|---|---|
| Jeton déjà utilisé par une autre borne | Message explicite (existant) |
| Commande expirée ou payée | Message et proposition de recommencer (existant) |
| Téléphone déchargé | Saisie du code (existant) |
| Produit devenu indisponible | Ligne signalée et exclue du total ; paiement bloqué jusqu'à son retrait |
| Allergène évité contenu dans la commande reprise | Rappel de choisir ses filtres, confirmation avant le paiement |
| Panier de borne non vide au moment de la reprise | Demander : remplacer ou ajouter |
| Abandon à la borne | Écran remis à zéro ; la commande expire côté serveur |
