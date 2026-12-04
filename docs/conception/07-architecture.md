# 07 — Architecture

[← Sommaire](README.md)

Ce document décrit l'architecture **cible** définie le 30/11/2026 et le chemin pour y arriver. Au 02/12/2026, les étapes 1 à 7 de la migration sont réalisées ; l'étape 8 (IA) reste un [plan](10-plan-ia.md). L'existant détaillé est dans [architecture.md](../architecture.md).

## 1. Vue d'ensemble du système

```mermaid
flowchart LR
    Client(("Client"))
    subgraph Web["apps/web (React)"]
        Borne["Interface borne"]
        Tel["Interface smartphone"]
        Coeur["Observation, modèle utilisateur,<br/>adaptation, suggestions"]
    end
    subgraph Api["apps/api (Fastify)"]
        Routes["Routes HTTP"]
        Services["Services métier"]
        Ports["Ports"]
        Mem["Dépôts en mémoire"]
    end
    Shared["packages/shared<br/>types, schémas, prix, nutrition"]
    Cam["Webcam facultative"]
    Client --> Borne
    Client --> Tel
    Borne --> Coeur
    Tel --> Coeur
    Cam -.-> Coeur
    Borne --> Routes
    Tel --> Routes
    Routes --> Services
    Services --> Ports
    Mem --> Ports
    Web --> Shared
    Api --> Shared
```

## 2. Ce qui change

| Sujet | Avant (30/11) | Cible, réalisée |
|---|---|---|
| Description du client | Un champ `profile` : `standard`, `regular` ou `guided` | **Dimensions** indépendantes avec source et confiance |
| Signaux | Délais, retours marqués, taps ratés | Flux d'**événements** typés (défilement, visibilité, répétition, annulation…) |
| Détection | Un calcul de score dans le fournisseur | Des **détecteurs** isolés, un par dimension |
| Suggestions | `upsell.ts` : trois modes | **Moteur de suggestions** : candidats, filtres, classement, limites |
| Règles | Plusieurs règles écrivent les mêmes clés (cause de E5) | Une clé a **un propriétaire**, ou une résolution écrite et testée |
| Préférences | Contraste seulement | Contraste, nutrition, rythme, filtres |
| Présence | Aucune | Port avec simulateur, webcam facultative |

Ce qui **ne change pas** : l'IHM standard fonctionne seule, les règles sont des données, l'interface `AdaptationEngine` reste remplaçable, l'état de la commande vit au-dessus de l'adaptation, `composition-root.ts` seul choisit les implémentations côté API.

## 3. La chaîne cible

```mermaid
flowchart LR
    subgraph O["sensing : observer"]
        E1["interactions"]
        E2["identité et commande"]
        E3["appareil"]
        E4["présence"]
        E5["choix explicites"]
    end
    Bus["InteractionEvent<br/>session uniquement"]
    subgraph M["usermodel : comprendre"]
        Det["détecteurs"]
        Arb["arbitrage<br/>explicite, compte, déduction"]
        Mod["UserModel"]
    end
    subgraph D["décider"]
        Ad["adaptation<br/>UiConfig"]
        Su["suggestion<br/>Suggestion[]"]
    end
    UI["ui : afficher"]
    Dbg["dev : preuves et avant / après"]
    E1 --> Bus
    Bus --> Det
    E2 --> Arb
    E3 --> Arb
    E4 --> Arb
    E5 --> Arb
    Det --> Arb
    Arb --> Mod
    Mod --> Ad
    Mod --> Su
    Cat["Catalogue, offres, allergènes"] --> Su
    Ad --> UI
    Su --> UI
    UI --> E1
    Mod --> Dbg
```

Une règle simple : **un détecteur ne touche jamais l'écran**, un composant **ne déduit jamais** rien.

## 4. Arborescence cible du front

```text
apps/web/src/
├── sensing/            # capter, sans interpréter
│   ├── interaction/    # taps, répétitions, retours, défilements, visibilité
│   ├── presence/       # PresenceSensor : simulé, webcam, désactivé
│   └── device/         # détection de l'appareil
├── usermodel/          # interpréter
│   ├── facets/         # types et valeurs de départ des dimensions
│   ├── detectors/      # lenteur, hésitation, rythme rapide, affinité, groupe
│   ├── klm/            # temps de référence par écran
│   ├── arbitration/    # priorités entre sources
│   └── provider/       # modèle de session, remis à zéro en fin de session
├── adaptation/         # décider COMMENT montrer
│   ├── rules/          # données, une famille par dimension
│   └── engine/         # interface AdaptationEngine
├── suggestion/         # décider QUOI proposer
│   ├── candidates/     # boisson, protéine, duo, favoris, affinité
│   ├── filters/        # allergènes, régime, panier, déjà ignoré
│   ├── ranking/        # classement et raison affichée
│   └── policy/         # nombre maximal par étape et par session
├── domain/             # panier, assiette, favoris (sans React)
├── ui/                 # composants et écrans, borne et smartphone
├── services/  state/  i18n/  shared/
└── dev/                # panneau de preuves, simulateurs, avant / après
```

Dépendances autorisées : `ui` → `suggestion`, `adaptation` → `usermodel` → `sensing` → `shared`. `domain` ne dépend d'aucune de ces couches. `AGENTS.md` devra être mis à jour avec cette arborescence.

## 5. Contrats principaux

Esquisse à affiner au moment du développement.

```ts
type FacetSource = 'default' | 'inferred' | 'account' | 'explicit';

interface Facet<T> {
  value: T;
  source: FacetSource;
  confidence: number; // de 0 à 1 ; 1 pour un choix explicite
  evidence: string[]; // signaux à l'origine, pour expliquer la décision
  since: number;
}

interface UserModel {
  identity: Facet<'guest' | 'known' | 'regular'>;
  pace: Facet<'free' | 'offered' | 'hurried'>; // « hurried » seulement après accord
  guidance: Facet<'autonomous' | 'offered' | 'guided'>;
  language: Facet<Locale>;
  nutrition: Facet<'hidden' | 'detailed' | 'protein'>;
  dietary: Facet<DietaryFilters>; // source toujours « explicit » ou « default »
  affinities: Facet<Affinity[]>; // dont la tendance végé ou viande : suggestions seulement
  party: Facet<'unknown' | 'alone' | 'accompanied'>;
}

interface Detector<T> {
  observe(event: InteractionEvent): void;
  propose(now: number): Facet<T> | null; // ne décide pas : propose
  reset(): void;
}

interface PresenceSensor {
  start(onChange: (party: 'unknown' | 'alone' | 'accompanied') => void): Promise<void>;
  stop(): void;
}

interface SuggestionEngine {
  suggest(input: SuggestionInput): Suggestion[];
}

interface Suggestion {
  id: string;
  placement: 'for-you' | 'after-add' | 'checkout';
  kind: 'product' | 'drink' | 'dessert' | 'topping' | 'offer';
  products: ProductDto[];
  offerId: OfferId | null; // offre duo
  reason: SuggestionReason; // popular, discovery, affinity, complementary-drink…
  ruleId: string; // règle de suggestion source (SG-…), affichée dans le panneau de développement
  strategy: SuggestionStrategyId; // standard, habitué, guidé, groupe, protéines, tendance, pressé (L35)
}
```

Le dispositif, l'état de la commande et l'accessibilité restent des entrées du `Context` à côté de ce modèle.

## 6. Moteur de suggestions

```mermaid
flowchart TD
    C["1 · Candidats"] --> F1["2 · Filtres obligatoires<br/>allergènes et régime"]
    F1 --> F2["3 · Filtres de bon sens<br/>déjà au panier, indisponible, refusé"]
    F2 --> L["4 · Plafond de chaque règle"]
    L --> R["5 · Classement interchangeable"]
    R --> P["6 · Politique de l'emplacement<br/>tuiles ou un seul bloc, offre en premier"]
    P --> A["7 · Affichage avec la raison"]
```

Depuis L34, le moteur est **unique** : chaque emplacement (`for-you`, `after-add`, `checkout`) lui demande ses suggestions par `ui/hooks/useSuggestions`, sur la borne comme sur le smartphone. Les candidats viennent des règles de suggestion, exprimées en données dans `adaptation/rules/suggestions.data.ts` (emplacement, source, nombre maximal, mode, type déjà au panier) ; les plafonds par emplacement sont dans `thresholds.config.ts`. L'affinité et l'offre duo sont des sources comme les autres.

Depuis L35, les règles de suggestion sont regroupées en **stratégies**, une par facette du modèle utilisateur. Une règle d'adaptation (`RU-suggest-*`) active chaque stratégie en écrivant un drapeau de la UiConfig (`suggestUsual`, `suggestGuided`...) ; le moteur lit les règles des stratégies actives, de la plus prioritaire à la moins prioritaire, la stratégie standard toujours en dernier. Le plafond d'un emplacement est le plus bas des stratégies actives. Détail par profil : [A20](02-adaptations.md#a20--suggestions-adaptées-au-profil-l35).

| Stratégie | Candidat privilégié |
|---|---|
| Standard | Populaires, boisson, sinon dessert |
| Habitué | Ses plats déjà commandés, son ajout habituel |
| Pressé | Au plus une suggestion, en un appui (réservée à #23) |
| Guidé | Plats emblématiques expliqués, un seul choix, rien au paiement |
| Protéines | Compositions, garniture et dessert les plus protéinés |
| Tendance | Compositions et garniture de la même tendance |
| Accompagné | De quoi varier, une boisson pour chacun, offre duo **à la place** d'une autre suggestion |

Les filtres obligatoires s'appliquent **avant** tout classement, y compris pour une future version à base d'IA.

## 7. Cycle d'une décision

```mermaid
sequenceDiagram
    participant UI
    participant S as sensing
    participant M as usermodel
    participant A as adaptation
    participant G as suggestion
    UI->>S: interaction
    S->>M: InteractionEvent
    M->>M: détecteurs puis arbitrage
    alt choix explicite
        M->>A: appliquer tout de suite
    else déduction
        M->>M: attendre la frontière d'étape
        M->>A: appliquer
    end
    A-->>UI: UiConfig
    UI->>G: demander les suggestions de l'étape
    G->>M: lire les dimensions
    G-->>UI: suggestions et raisons
```

Exception : les **offres** d'aide et de mode pressé peuvent apparaître immédiatement, car elles ne modifient rien sans réponse.

## 8. Accompagnement : états

```mermaid
stateDiagram-v2
    state "Aide proposée" as AideProposee
    state "Guidé" as Guide
    [*] --> Autonome
    Autonome --> AideProposee : signaux au seuil
    AideProposee --> Guide : accepte
    AideProposee --> Refus : refuse
    Guide --> Autonome : signaux bas et stables
    Guide --> Refus : désactive
    Refus --> [*] : fin de session
```

Dans l'état « Refus », la borne ne repropose plus ; le bouton « ? » reste disponible.

## 9. API et données

| Évolution | Détail | Lot |
|---|---|---|
| Allergènes et régimes | Nouveaux champs du catalogue, contrats de dépôts et données fictives | L06 |
| Assiette en cours | Champ facultatif du brouillon, avec étape | L14 |
| Commande en cours d'un client | Lecture après connexion, sans exposer le jeton à un tiers | L15 |
| Favoris choisis | Ajout et retrait, client authentifié | L16 |
| Offres | Offre duo à −10 %, définition et **calcul du prix côté serveur** | L12 |

Aucune donnée de comportement n'est envoyée à l'API.

## 10. Migration sans casse

Chaque étape laisse l'application et ses tests en état de marche.

```mermaid
flowchart LR
    P1["1 · UserModel<br/>qui reproduit le comportement actuel"] --> P2["2 · Séparer<br/>identité et rythme"]
    P2 --> P3["3 · Événements<br/>d'interaction"]
    P3 --> P4["4 · Détecteurs<br/>et références KLM"]
    P1 --> P5["5 · Moteur de suggestions<br/>qui reproduit upsell.ts"]
    P5 --> P6["6 · Allergènes,<br/>affinités, offres"]
    P3 --> P6
    P4 --> P7["7 · Présence simulée<br/>puis webcam"]
    P6 --> P7
    P7 --> P8["8 · Étape 2 : IA<br/>derrière les mêmes interfaces"]
```

## 11. Étape 2 : où placer l'IA

| Niveau | Interface remplacée ou complétée | Garde-fou |
|---|---|---|
| Identifier le contexte | `Detector` | Propose seulement ; l'arbitrage reste explicite |
| Suggérer | `SuggestionEngine` | Filtres obligatoires hors du modèle |
| Dialoguer | Assistant | Catalogue seul ; pas d'invention sur les allergènes |
| Générer l'IHM | `AdaptationEngine` | Sortie limitée à la bibliothèque de composants, puis validée |

Le panneau de développement doit permettre de comparer **règles** et **IA** sur les mêmes événements rejoués.

## 12. Tests attendus

| Cible | Test |
|---|---|
| Détecteurs | Horloge injectée, hystérésis, un seul signal ne suffit pas |
| Arbitrage | Un choix explicite l'emporte dans les deux sens |
| Suggestions | **Aucun** produit exclu ne sort, toutes combinaisons |
| Tendance végé ou viande | N'active aucun filtre, ne masque rien, absente des requêtes et des journaux |
| Score de guidage | Hors français, lent sans erreur : aucune offre ; avec un incident : offre |
| Compositions | Les cas de [02, section 6](02-adaptations.md#6-compositions-à-tester) |
| Parcours | Passage de relais avec assiette incomplète |
| Vie privée | Rien de comportemental dans les requêtes ni les journaux |
| Accessibilité | Contraste et tailles pour chaque variante |
