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

### Aujourd'hui

```mermaid
sequenceDiagram
    actor C as Client
    participant T as Smartphone
    participant A as API
    participant B as Borne
    C->>T: Compose et valide son panier
    T->>A: Crée le brouillon (panier, mode, langue)
    A-->>T: Jeton et code PL-xxxx
    C->>B: Choisit la langue
    C->>B: Appuie sur Retrouver ma commande
    C->>B: Présente le QR (simulé) ou tape le code
    B->>A: Demande le brouillon
    A-->>B: Brouillon et profil client
    B-->>C: Récapitulatif et paiement
    C->>B: Payer
    B->>A: Paiement
    A->>A: Envoi en cuisine
```

Un lecteur réel pourrait ouvrir directement l'adresse contenue dans le QR et éviter les premiers appuis. Dans la démonstration, le scan est simulé depuis l'écran de récupération.

### Cible

```mermaid
sequenceDiagram
    actor C as Client
    participant T as Smartphone
    participant A as API
    participant B as Borne
    C->>T: Commence à composer
    T->>A: Enregistre panier et assiette en cours
    A-->>T: Jeton et code
    C->>B: Présente le QR dès le premier écran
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

### Ce qu'il faut ajouter

| Besoin des notes | Travail | Écart | Lot |
|---|---|---|---|
| Adapter une commande commencée sur le téléphone | Enregistrer l'**assiette en cours** et son étape ; reprendre au bon endroit | E7 | L14 |
| La modifier à la borne | Bouton « Modifier » sur chaque ligne ; réutiliser la composition | E8 | L14 |
| Valider facilement | Lecture du QR active dès le premier écran ; un seul bouton « Payer » | E6 | L15 |
| Ne pas confondre | Vocabulaire, écran dédié, priorité à la commande en cours | E10 | L13 |
| Reprendre en se connectant | Proposer la commande en cours après connexion (consentement : le client a lié sa commande à son compte) | E9 | L15 |

## 5. Écran de reprise (cible)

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

## 6. Cas limites

| Cas | Comportement |
|---|---|
| Jeton déjà utilisé par une autre borne | Message explicite (existant) |
| Commande expirée ou payée | Message et proposition de recommencer (existant) |
| Téléphone déchargé | Saisie du code (existant) |
| Produit devenu indisponible | À définir : signaler la ligne, proposer un remplacement |
| Allergène évité contenu dans la commande reprise | Avertir avant le paiement (avec L07) |
| Panier de borne non vide au moment de la reprise | Demander : remplacer ou ajouter |
| Abandon à la borne | Écran remis à zéro ; la commande expire côté serveur |
