# Architecture technique — PastaLaVista

Ce document décrit l'architecture de l'application full-stack (borne + smartphone) : dossiers, couches, règles de dépendance, API, modèle de données, moteur d'adaptation, partage des composants et points d'ancrage pour une future base de données. Il est la référence humaine ; la version à destination des agents est dans `context.md` (section 12). Il décrit le code de `main` au 14/12/2026.

## 1. Choix techniques

| Sujet | Choix | Justification |
|---|---|---|
| Langage | **TypeScript strict** partout (front, back, types partagés) | Contrats typés entre l'API et le front, un seul langage |
| Gestion du dépôt | **Monorepo npm workspaces** : `apps/web`, `apps/api`, `packages/shared` | Types et schémas de validation partagés sans publication |
| Front | React 19 + Vite, React Router | Imposé par le projet ; deux routes racines `/kiosk/*` et `/m/*` |
| Back | **Fastify** | Serveur léger, journalisation structurée avec masquage intégré, `inject()` pour tester les routes sans ouvrir de port |
| Validation | **zod** (schémas dans `packages/shared`) | Une seule définition pour les DTO, utilisée par l'API et le front |
| Protocoles d'agents | SDK officiel **MCP** (`@modelcontextprotocol/server` et `client`) ; **ACP** écrit à la main | MCP a un SDK maintenu ; le sous-ensemble d'ACP retenu tient en trois routes, sans dépendance |
| Tests | **Vitest** (+ Testing Library pour les composants) | Même outil côté front et back, compatible Vite |
| Style | CSS natif avec variables (tokens) | Aucune dépendance ; les tokens sont dans un seul fichier |
| i18n | Dictionnaires TypeScript maison (fr, en, ru) | Trois langues seulement, pas de bibliothèque nécessaire |
| QR code | `qrcode.react` | Rendu SVG réel du QR code, petite bibliothèque |
| Comptage de personnes | `@mediapipe/tasks-vision` | Détection de visages **dans le navigateur**, sans envoi d'image ; facultatif |

## 2. Arborescence

```
/
├── apps/
│   ├── api/                     # Serveur Node (Fastify)
│   │   ├── src/
│   │   │   ├── main.ts          # Point d'entrée : lit la config, compose, écoute
│   │   │   ├── config/          # Configuration typée (variables d'environnement)
│   │   │   ├── domain/          # Entités, ports (interfaces), services : aucune dépendance de stockage
│   │   │   │   ├── entities/
│   │   │   │   ├── ports/       # Interfaces des dépôts, horloge, identifiants, ChatEngine, MenuSource, DraftTools, ConversationStore
│   │   │   │   └── services/    # Règles métier (brouillons, paiement, catalogue, auth mock, chat)
│   │   │   ├── infrastructure/
│   │   │   │   ├── memory/      # Dépôts en mémoire alimentés par les seeds
│   │   │   │   ├── mcp/         # Client MCP interne : menu et brouillons de l'assistant
│   │   │   │   ├── seed/        # Données fictives (menu, clients, commandes)
│   │   │   │   └── system/      # Horloge réelle, générateur d'identifiants
│   │   │   ├── chat/            # Implémentation à règles de ChatEngine
│   │   │   ├── mcp/             # Serveur MCP : outils au-dessus des services
│   │   │   ├── acp/             # L'assistant exposé comme agent ACP
│   │   │   ├── http/            # Routes, erreurs, journalisation (couche présentation)
│   │   │   └── composition-root.ts   # SEUL fichier qui choisit les implémentations
│   │   └── test/                # Tests de services, contrats de dépôts, intégration HTTP
│   └── web/                     # Application React
│       └── src/
│           ├── ui/              # Présentation : composants partagés, layouts, écrans
│           │   ├── shared/      # Composants communs borne + smartphone
│           │   ├── kiosk/       # Layout et écrans de la borne
│           │   └── phone/       # Layout et écrans du smartphone
│           ├── sensing/         # Capter sans interpréter : interactions, présence (mémoire seulement)
│           ├── usermodel/       # Modèle de session : facettes, détecteurs, arbitrage, références KLM
│           ├── adaptation/      # context/ (signaux), rules/ (données), engine/, provider/ : COMMENT montrer
│           ├── suggestion/      # QUOI proposer : candidats, filtres obligatoires, classement, limites
│           ├── domain/          # Panier, composition, catalogue côté client (sans React)
│           ├── services/        # Client HTTP de l'API
│           ├── i18n/            # Dictionnaires fr / en / ru
│           ├── state/           # Session (panier, étape, aide) et catalogue : au-dessus de l'IHM adaptative
│           ├── mock/            # Comptes de démonstration de l'authentification simulée
│           ├── shared/          # Constantes, utilitaires
│           └── dev/             # Panneau de debug et simulateurs (jamais dans les chemins de production)
├── packages/shared/             # Types, DTO, schémas zod, calcul de prix et de nutrition, schéma des règles
├── docs/                        # Documentation française
└── context.md / AGENTS.md / CLAUDE.md   # Fichiers pour les agents (anglais)
```

## 3. Couches et règles de dépendance

```
http (routes)  ──►  domain/services  ──►  domain/ports  ◄──  infrastructure/memory
                                                  ▲
                                   composition-root.ts (seul à connaître les implémentations)
```

- `domain` ne connaît ni Fastify, ni la mémoire, ni une base de données. Les services dépendent uniquement des **interfaces** (ports).
- `infrastructure` implémente les ports. Remplacer la mémoire par SQL = écrire de nouvelles classes et changer `composition-root.ts`.
- `http` traduit HTTP ⇄ services et les erreurs métier ⇄ codes HTTP. Aucune règle métier dedans.
- Côté web : `ui` → `adaptation` / `suggestion` / `domain` / `state` / `services` → `shared`, et `adaptation` → `usermodel` → `sensing` → `shared`. `usermodel` n'importe ni `adaptation` ni `ui`, et n'est jamais envoyé à l'API. `domain` ne connaît ni `ui`, ni `adaptation`, ni `suggestion`. L'UI standard fonctionne sans fournisseur d'adaptation (valeurs par défaut).

## 4. API REST `/api/v1`

Toutes les réponses sont du JSON. Les erreurs ont toutes la forme `{ "error": { "code": "...", "message": "...", "details"?: ... } }`. Référence complète : [api.md](api.md).

| Domaine | Endpoints |
|---|---|
| Santé | `GET /health` |
| Catalogue | `GET /catalog/categories`, `GET /catalog/products`, `GET /catalog/compositions` (populaires). Nutrition (kcal, protéines) incluse dans chaque produit. Libellés localisés via `?locale=fr\|en\|ru` |
| Auth (**mock**) | `POST /auth/mock-login`, `GET /auth/me`, `POST /kiosk-login/sessions`, `GET /kiosk-login/sessions/:id`, `POST /kiosk-login/sessions/:id/confirm`, `POST /kiosk-login/sessions/:id/end` |
| Favoris | `GET /favorites`, `PUT /favorites` |
| Brouillons | `POST /order-drafts`, `PUT /order-drafts/:id`, `GET /order-drafts/:id`, `POST /order-drafts/retrieve` (par jeton ou par code), `POST /order-drafts/retrieve-for-account` |
| Paiement (**mock**) | `POST /order-drafts/:id/pay` (borne uniquement) |
| Cuisine | `GET /kitchen/tickets` |
| Chatbot | `POST /chat` |
| Agents (MCP) | `POST /mcp`, hors préfixe (voir [api.md](api.md#serveur-mcp)) |
| Agents (ACP) | `GET /acp/agents`, `GET /acp/agents/{name}`, `POST /acp/runs` (voir [api.md](api.md#agent-acp)) |

### Assistant, agents et conversation

```
Application web ──► POST /chat ──┐
Agent ACP ──────► POST /acp/runs ┴─► ChatEngine (règles) ──► client MCP interne ─┐
                                        │                                        ├─► outils MCP ──► services
                                        └─► mémoire de conversation   Agent MCP ─┘
```

- L'assistant lit le menu et tient les brouillons **par les mêmes outils** qu'un agent externe (client MCP dans le même processus, sans réseau). Ces outils passent par les services : mêmes validations que l'API REST, et aucun paiement.
- La **mémoire de conversation** (port `ConversationStore`) garde les dernières propositions et la référence du brouillon, en mémoire vive, 10 minutes et 500 conversations au plus. Aucun message n'est conservé.
- L'application web garde **son panier** comme référence : l'assistant propose, le client confirme. Les clients sans panier (ACP, `keepDraft`) reçoivent un brouillon et son code.
- Les **réglages d'écran** demandés dans la conversation sont renvoyés au navigateur, qui les applique par le moteur d'adaptation (§6). Le serveur ne connaît pas l'état de l'écran.

### Cycle de vie d'un brouillon

```
draft ──retrieve (borne)──► retrieved ──pay (borne)──► paid ──► sent-to-kitchen
  └──────────── délai dépassé ────────────► expired
```

- Un brouillon créé sur smartphone est `draft` ; il porte un **jeton à usage unique** (échangeable une seule fois contre un brouillon `retrieved`) et un code `PL-xxxx`.
- Un brouillon créé sur la borne est directement `retrieved` (lié à la borne).
- Le brouillon peut porter l'**assiette en cours** et son étape, ainsi que l'offre acceptée (`offerId`) ; la remise est calculée par l'API.
- **Rien n'atteint la cuisine avant le paiement** : le ticket de cuisine n'est créé que par le service de paiement, après un statut `paid`.
- Le paiement n'est accepté que pour un brouillon `retrieved` par la **borne** qui le détient : le smartphone ne peut pas payer.
- Durée de validité configurable (`DRAFT_TTL_MINUTES`, 30 par défaut). Erreurs explicites : `DRAFT_EXPIRED`, `DRAFT_ALREADY_PAID`, `DRAFT_ALREADY_RETRIEVED`, `DRAFT_NOT_FOUND`.

## 5. Modèle de données

Les entités sont écrites comme des tables : identifiants opaques (chaînes), clés étrangères par identifiant, montants en centimes, dates ISO, statuts en unions de chaînes. Détail et plan de migration : [migration-base-de-donnees.md](migration-base-de-donnees.md).

`Category`, `Product` (+ `ProductTranslation`, composition = lignes `CompositionItem`, allergènes et étiquettes de régime), `Customer`, `SavedPaymentMethod`, favoris, `Kiosk`, `OrderDraft` (+ `OrderLine`, `OrderLineOption`), `Order`, `Payment`, `KitchenTicket`, `KioskLoginSession`, `AuthSession`.

Le calcul de prix et de nutrition est une fonction pure de `packages/shared`, utilisée à l'identique par le front (total en direct) et par le back (montant autoritaire à l'enregistrement et au paiement).

## 6. Adaptation (front)

```text
Gestes et appareil ─► sensing ─► usermodel (facettes) ─► adaptation/context
                                        │                       │
                                        ▼                       ▼
                         suggestion (quoi proposer)   AdaptationEngine.decide → UiConfig
                                        │                       │
                                        └────► composants ◄─────┘
```

- **Modèle utilisateur** : facettes indépendantes (identité, rythme, accompagnement, langue, nutrition, contraintes alimentaires, affinités, groupe), chacune avec sa source, sa confiance et ses indices. Arbitrage : choix explicite > compte > déduction > défaut, dans les deux sens. Il vit en mémoire pour la session.
- **Détection** : score de guidage = 0,4 lenteur + 0,3 retours + 0,3 taps ratés + 0,1 hors français, plafonné à 1 ; entrée ≥ 0,6, sortie < 0,3 tenue 20 s. La lenteur compare les délais à des références KLM par écran. Des gestes rapides font **proposer** le mode pressé ; les erreurs répétées déclenchent une aide ciblée ; la présence est stabilisée (3 s, 10 s). Ces valeurs sont des hypothèses, placées dans `adaptation/rules/thresholds.config.ts` ou la configuration de la capture.
- **Règles** : `{ id, levels, axis, priority, when, patch }` ; la condition est un petit arbre déclaratif (`all` / `any` / `not` / `compare`). Les règles sont dans `rules/rules.data.ts` (`RA*`, `RU*`, `RD*`) et, pour les réglages demandés, dans `rules/requestedSettings.data.ts` (`RQ-*`). Aucune règle n'est codée dans un composant.
- **Moteur** : applique, par priorité croissante, les correctifs des règles déclenchées sur une `UiConfig` de base (= IHM standard). Interface `AdaptationEngine` : une version IA pourra remplacer les règles sans toucher à l'UI (voir le [plan de l'étape 2](conception/10-plan-ia.md)).
- **Priorités** : accessibilité (1000, dont texte agrandi et thème sombre demandés) > langue (900) > dispositif (500) > réglages demandés (370) > choix de nutrition explicites (355 à 360) > aide acceptée (350) > mode pressé accepté (340) > compte (300) > aide refusée (250) > offre à plusieurs (210) > propositions déduites (200). Toute clé écrite par plusieurs règles est tranchée dans `rules/keyResolutions.ts` ; un test échoue sinon. Le dispositif décide de la disposition, l'utilisateur du contenu et du dialogue.
- **Suggestions** : candidats, filtres obligatoires (allergènes, régime) **avant** le classement, puis limites (une seule en mode pressé ; l'offre duo remplace la boisson).
- **Fournisseur** : applique le profil déduit aux **frontières d'étape** ; les choix explicites s'appliquent tout de suite. À la borne, l'offre d'aide s'affiche dès que le score atteint le seuil. Le panier et l'étape sont stockés au-dessus de l'interface adaptative.
- **Solution avec IA** (L22, désactivée par défaut, non validée) : un modèle logistique remplace le score (`context/guidanceScorer.ts`), et un moteur génératif (`engine/generative/`) ajoute des aides à l'IHM des règles, avec validation et repli. Mêmes interfaces, mêmes signaux ; détails et limites dans le [plan, section 11](conception/10-plan-ia.md#11-réalisation-et-résultats-sur-sessions-simulées).
- **Panneau de développement** (`dev/`) : forcer un persona, un appareil ou une présence, simuler lenteur, hésitations et taps ratés, comparer avant / après, lire les preuves.

## 7. Partage borne / smartphone

- Mêmes **tokens** (`ui/tokens.css`) et mêmes composants de base (`Button`, `QtyStepper`, `NutritionBadge`, `NutritionToggle`, `DietaryControls`, `QrCode`, `OrderCodeInput`, `LanguageGrid`, `ProductPhoto`, `ChatPanel`, `SuggestionCard`…).
- Seuls les **layouts** diffèrent : `KioskLayout` (810×1440, mis à l'échelle de la fenêtre) et `PhoneLayout` (une colonne, bouton principal en bas).
- Les écrans lisent le même état (panier, session) et la même `UiConfig`.
- Détection de l'appareil : surcharge du panneau de développement > borne configurée en mode borne > identifiant de borne dans l'adresse (donc smartphone) > route explicite > pointeur tactile et écran étroit. Jamais la taille d'écran seule.

## 8. Points d'ancrage pour une base de données

1. Interfaces de dépôts dans `domain/ports` : tout est asynchrone, renvoie des objets simples.
2. Implémentations en mémoire dans `infrastructure/memory`, chargées depuis `infrastructure/seed`.
3. Une suite de **tests de contrat** (`test/contracts`) exécutable sur n'importe quelle implémentation.
4. `composition-root.ts` est le seul fichier à modifier pour brancher SQL.
5. Les règles métier (expiration, transitions, « rien en cuisine avant paiement ») sont dans les services et testées sans stockage.

## 9. Décisions et hypothèses

- Le seed d'une commande de démonstration n'est pas pré-créé : un brouillon est créé depuis le smartphone (le code est alors aléatoire).
- Le jeton est à usage unique **pour un échange** : le même brouillon peut être relu par la borne qui l'a récupéré (rechargement de page) mais pas par une autre borne.
- L'expiration est glissante côté smartphone (chaque modification d'un brouillon `draft` repousse la date), fixe ensuite.
- Les langues proposées sont celles qui sont traduites (fr, en, ru) ; les textes russes sont à faire relire par un locuteur natif.
- Les identifiants du seed du catalogue sont lisibles (`pasta-penne`) ; les données créées par l'application ont des UUID. Le client ne les interprète jamais.
- Les compositions populaires ont un prix fixe (La Classique 9,50 €, La Veggie 10,00 €, La Protéinée 13,00 €) ; les modifier les transforme en assiette libre au prix calculé.
- La « Boisson » du catalogue d'extras est représentée par la rubrique Boissons (eau, limonade, jus d'orange).

### Écarts entre l'implémentation et les documents d'étude

| Sujet | Documents d'étude | Implémentation | Pourquoi |
|---|---|---|---|
| RD6 | Une règle | Deux règles : `RD6-chatbot` (smartphone) et `RD6-staff` (borne) | Une règle ne peut pas être conditionnée par l'appareil dans son action |
| RU3 | Interface traduite | Interface traduite, avec présentation du concept (écran « Bienvenue ») | Le client découvre le concept ; la langue ajoute par ailleurs 0,1 au score de guidage (D5) |
| Accessibilité | Priorité absolue, sans règle | Règle `RA1` (contraste élevé, priorité 1000) | Faire apparaître la priorité dans les données |
| RU8 | Score < 0,3 ou refus | Le refus est une règle ; la sortie par score est gérée par l'hystérésis du contexte (20 s de stabilité) | L'hystérésis a besoin de l'historique du score |
| RU2 | Parcours en 2 étapes pour l'habitué | Une seule suggestion et carte enregistrée ; **aucun** parcours express automatique | Être reconnu ne veut pas dire être pressé (décision D6) |
| RU5 à RU7 | Comportement déduit | Priorité 350, au-dessus du compte (300) | L'accord du client est un choix explicite : un habitué guidé reçoit la suggestion liée à son besoin et garde ses favoris |
| Inactivité | 30 s, 90 s en guidé (exemple) | 60 s, 120 s en guidé, panier vide ou non, puis 20 s d'avertissement | Étude des bornes (L26) ; voir [03](conception/03-detection.md#3-combien-de-temps-pour-identifier-) |
| Commandes nutrition et filtres (L32) | Interrupteurs et filtres visibles pour tous | Règles `RU-nutrition-*` et `RU-dietary-*` ; accès « Allergènes » permanent | Une commande montrée à tous est une fonctionnalité, pas une adaptation (retour du 02/12/2026) |
| Réglages d'écran demandés (L36) | Non prévus : seuls le contraste et les kcal avaient chacun leur champ | Liste fermée validée par `zod` (contraste, densité, parcours guidé, descriptions, kcal, langue, taille du texte, thème), origine « explicite » ou « devinée puis acceptée », annulable, refus valable pour la session ; règles `RQ-*` à la priorité 370, au-dessus de toute déduction (1000 pour la taille du texte et le thème, qui relèvent de l'accessibilité et ne sont jamais déduits) | Une demande extérieure (assistant) doit passer par les mêmes règles, et le client doit pouvoir revenir en arrière |
| Application du profil | Bascule en fin d'étape | Faits explicites (langue, compte, réponse à l'aide, contraste) appliqués tout de suite ; profil déduit du comportement appliqué à la frontière d'étape | Réactivité sur les choix explicites, stabilité sur les inférences |
