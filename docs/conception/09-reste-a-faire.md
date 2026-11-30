# 09 — Reste à faire

[← Sommaire](README.md)

Ce document prépare la **création des issues** (deuxième temps). Aucune issue n'est encore créée. Chaque lot validé deviendra une issue, avec en description le **prompt** permettant de la réaliser.

## 1. Couverture des notes d'équipe

Aucune ligne des notes n'est écartée sans le dire.

| N° | Note | Où | Statut | Lots |
|---|---|---|---|---|
| N01 | Sans gluten | [05](05-alimentation.md) | À faire | L06, L07 |
| N02 | Pâtes complètes | [05](05-alimentation.md) | Produit présent ; mise en avant partielle | L09 |
| N03 | Liste de favoris | A02 | Partiel | L16 |
| N04 | Drapeau pour les langues | A07 | Fait | — |
| N05 | Plus d'adaptations pour l'habitué | A01 à A04 | Partiel | L02, L15, L16, L17 |
| N06 | Combien de temps pour identifier (tableau des signaux) | [03](03-detection.md#3-combien-de-temps-pour-identifier-) | Analysé ; calibrage à faire | L03, L04 |
| N07 | Utiliser KLM, comparer à GOMS-KLM | [03](03-detection.md#4-klm--une-référence-de-temps) | Analysé ; à intégrer | L04 |
| N08 | Allergènes et régimes en plus des calories | [05](05-alimentation.md) | À faire | L06, L07 |
| N09 | Découvrir sans demander et adapter (on peut aussi demander) | [03](03-detection.md#6-découvrir-sans-demander) | À faire | L03, L08, L09 |
| N10 | Pas de click and collect | [04](04-parcours.md#2-pas-de--click-and-collect-) | Respecté ; sens confirmé (D8) | — |
| N11 | Adapter une commande commencée sur le téléphone | [04](04-parcours.md#4-du-smartphone-à-la-borne) | Partiel | L14 |
| N12 | Valider facilement une commande prise en avance | [04](04-parcours.md#4-du-smartphone-à-la-borne) | Partiel | L15 |
| N13 | Images des drapeaux et de tous les plats | A07, [01](01-contexte.md#4-ce-qui-existe) | Fait, avec des photos **sous licence** plutôt que collectées par *scraping* ; quelques photos approximatives | L21 |
| N14 | Caméra sur le visage pour proposer des repas | [06](06-camera-vie-privee.md) | **Écarté** (D1) | — |
| N15 | Temps par écran ; le défilement indique-t-il une hésitation ? | [03](03-detection.md#2-signaux) | À faire | L03 |
| N16 | Suivre les erreurs et retours | A15 | Partiel | L03, L18 |
| N17 | Défilements haut-bas sans changer de page | [03](03-detection.md#3-combien-de-temps-pour-identifier-) | À faire | L03 |
| N18 | Temps devant une section, suggestions par régime supposé | [03](03-detection.md#6-découvrir-sans-demander) | À faire : affinités produit et tendance végé ou viande ; jamais halal ni allergies (D4) | L09 |
| N19 | Détection d'erreurs | A15 | Partiel | L18 |
| N20 | Webcam : seul ou accompagné, offre duo subtile | [06](06-camera-vie-privee.md) | À faire : usage de la caméra annoncé (D2) ; axe à confirmer (D3) | L10, L11, L12 |
| N21 | Refactoriser l'application et les suggestions selon l'utilisateur | [07](07-architecture.md) | À faire | L01, L02, L08 |
| N22 | « Pourquoi on ajoute ça ? » pour l'oral | [02](02-adaptations.md#4-fiches), [08](08-soutenance.md) | Rédigé | L24 |
| N23 | Avant / après des adaptations | [08](08-soutenance.md#3-avant--après) | Rédigé ; démonstration à outiller | L19, L24 |
| N24 | Clarifier le rôle et le besoin de chaque adaptation ; connecté n'est pas pressé | [02](02-adaptations.md#1-les-dimensions-du-modèle-utilisateur), [08](08-soutenance.md#2-ne-pas-mélanger) | Rédigé ; code à corriger | L02 |
| N25 | Commande commencée de Jérémy, sans confusion avec sa dernière commande | [04](04-parcours.md#1-deux-notions-à-ne-jamais-confondre) | À faire | L13 |
| N26 | kcal et protéines partout, activables, aussi depuis « ? » | A08, [05](05-alimentation.md) | À faire | L05 |

## 2. Décisions prises

Tranchées par l'équipe le 30/11/2026. Les valeurs chiffrées restent des **hypothèses** à calibrer.

| ID | Question | Décision | Conséquence | Lots |
|---|---|---|---|---|
| D1 | Analyser le visage pour recommander des plats ? | **Non** | Présenté à l'oral comme un refus argumenté ; aucun lot | — |
| D2 | Comment savoir si le client est accompagné ? | **Simulateur, puis webcam** | Comptage local, annoncé, facultatif ; bouton « Vous êtes plusieurs ? » en repli | L10, L11, L12 |
| D3 | Dans quel axe présenter le client accompagné ? | **Axe Utilisateurs, à confirmer** par les enseignants | Développement possible ; question à poser | L10 à L12 |
| D4 | Que déduire des préférences alimentaires ? | **Affinités produit, et tendance végé ou viande** | Pour les suggestions de la session seulement ; jamais halal, allergies, gluten ni lactose ([garde-fous](03-detection.md#6-découvrir-sans-demander)) | L09 |
| D5 | La langue compte-t-elle dans le score ? | **Oui, un peu** (remplace la décision du 26/11) | Bonus de **0,1** hors français (hypothèse), insuffisant seul | L04 |
| D6 | Comment savoir qu'un client est pressé ? | **Vitesse puis confirmation** | Des gestes rapides font proposer le mode ; rien sans accord ; plus d'express automatique pour l'habitué | L02, L04, L17 |
| D7 | Prix de l'offre duo ? | **Remise de 10 %** sur 2 plats et 2 boissons | Calculée par l'API ; 23,00 € deviennent 20,70 € | L12 |
| D8 | Sens de « pas de click and collect » ? | **Rien à distance** | Paiement et cuisine à la borne seulement ; pas d'heure de retrait | L13 à L15 |
| D9 | Produit exclu par un filtre ? | **Signalé** | Visible avec texte et icône ; ajout après confirmation ; jamais suggéré | L07 |
| D10 | Quels produits sans gluten ? | **Une pâte** | Avec photo et mention des traces possibles | L07 |
| D11 | La lenteur seule fait-elle proposer l'aide ? | **Non** | Il faut aussi au moins un retour ou un tap raté ; le bouton « ? » reste disponible | L04 |

### D5 et D11 ensemble

Le bonus de langue doit rester **inférieur à 0,2** : sinon un client étranger simplement lent recevrait l'aide, contrairement à D11.

| Situation, hors français | Score | Aide proposée |
|---|---|---|
| Aucune difficulté | 0,1 | Non |
| Lent, sans erreur | 0,4 + 0,1 = 0,5 | Non |
| Lent et 1 retour ou 1 tap raté | 0,4 + 0,1 + 0,1 = 0,6 | **Oui** |

### Reste à faire hors code

- [ ] Demander aux enseignants si le client accompagné relève bien de l'axe Utilisateurs (D3). En cas de refus, retirer L10 à L12.

### Points secondaires encore ouverts

À régler dans le lot concerné, sans bloquer sa création.

| Point | Lot |
|---|---|
| Enregistrer la préférence kcal et protéines dans le compte, avec accord | L05 |
| « Sans lactose » strict : quelle donnée ? | L07 |
| Nom, prix et valeurs de la pâte sans gluten ; accord pour télécharger sa photo | L07 |
| Produit devenu indisponible dans une commande reprise | L14 |
| Afficher les crédits des photos dans l'application | L21 |

## 3. Lots

**Priorité :** P1 = socle et défauts visibles ; P2 = nouvelles adaptations ; P3 = extensions. **Taille** indicative : S, M ou L.

| Lot | Titre | Résultat attendu | Dépend de | Priorité | Taille |
|---|---|---|---|---|---|
| L01 | Modèle utilisateur à dimensions | `UserModel` en place, comportement inchangé, tests verts | — | P1 | L |
| L02 | Séparer identité et rythme | Plus d'express automatique pour l'habitué ; règles sans conflit (E5, D6) | L01 | P1 | M |
| L03 | Événements d'interaction | Retours complets, taps répétés, éléments inactifs, défilements, visibilité, annulations | L01 | P1 | L |
| L04 | Détection revue et références KLM | Bonus de langue 0,1 ; aucune offre sur la lenteur seule ; détection d'un rythme rapide ; E13 corrigé ; références KLM | L03 | P1 | M |
| L05 | kcal et protéines à la demande | Interrupteur sur tous les écrans et dans « ? » | L01 | P1 | M |
| L06 | Données d'allergènes et de régimes | Catalogue, API, contrats et données fictives ; état « non renseigné » | — | P2 | M |
| L07 | Filtres alimentaires et sans gluten | Écrans de filtre, produits signalés avec confirmation, avertissement au paiement, une pâte sans gluten avec photo (D9, D10) | L06 | P2 | L |
| L08 | Moteur de suggestions | Remplace `upsell.ts` à comportement égal, avec raisons et limites | L01 | P1 | M |
| L09 | Affinités, tendance végé ou viande, mode protéines | Suggestions de session avec garde-fous ; tri et mise en avant des protéines (D4) | L03, L05, L08 | P2 | M |
| L10 | Présence simulée | Port, simulateur, stabilisation, bouton « Vous êtes plusieurs ? », tests | L01 | P2 | S |
| L11 | Présence par webcam | Détection locale, information, activation, repli | L10 | P3 | M |
| L12 | Offre duo | Remise de 10 % calculée par l'API, offre ignorable (D7) | L06, L08, L10 | P2 | M |
| L13 | Vocabulaire et écran de commande en cours | Les deux notions sont distinctes partout, en 3 langues | D8 | P1 | S |
| L14 | Assiette en cours et modification à la borne | Reprise à la bonne étape ; lignes modifiables (E7, E8) | L13 | P1 | L |
| L15 | Reconnaissance et validation simplifiées | QR actif dès le premier écran ; commande en cours proposée après connexion (E6, E9) | L13 | P1 | M |
| L16 | Favoris choisis par le client | Ajouter et retirer ; distincts de l'historique | L13 | P2 | M |
| L17 | Parcours pressé | Proposé après des gestes rapides, activé sur accord, désactivable, avec ou sans compte (D6) | L02, L04, L08 | P2 | M |
| L18 | Aide ciblée sur les erreurs | Réaction précise par type d'erreur | L03 | P2 | M |
| L19 | Panneau de preuves et avant / après | Dimensions, signaux, rapports KLM, bascule de comparaison | L01 | P2 | M |
| L20 | Documentation à jour | `api.md`, README, `architecture.md`, `AGENTS.md`, `context.md` | selon les lots | P2 | S |
| L21 | Vérification visuelle et photos | Tous les écrans contrôlés dans un navigateur ; photos faibles remplacées ; crédits visibles à décider | — | P1 | S |
| L22 | Étape 2 : IA multi-niveaux | Détecteur ou suggestions par IA derrière les interfaces, comparaison aux règles | L01, L03, L08 | P3 | L |
| L23 | Relecture du russe | Textes validés par un locuteur natif | — | P2 | S |
| L24 | Préparation de la soutenance | Supports, répétition, vidéo de secours, répartition | L19 | P1 | S |

L22 deviendra probablement plusieurs issues, et l'étape 2 est évaluée à la séance 8.

## 4. Dépendances

```mermaid
flowchart LR
    L01["L01 Modèle"] --> L02["L02 Identité et rythme"]
    L01 --> L03["L03 Événements"]
    L01 --> L05["L05 Nutrition"]
    L01 --> L08["L08 Suggestions"]
    L01 --> L10["L10 Présence simulée"]
    L01 --> L19["L19 Preuves"]
    L03 --> L04["L04 Détection et KLM"]
    L03 --> L09["L09 Affinités"]
    L03 --> L18["L18 Aide ciblée"]
    L05 --> L09
    L08 --> L09
    L06["L06 Données allergènes"] --> L07["L07 Filtres"]
    L06 --> L12["L12 Offre duo"]
    L08 --> L12
    L10 --> L12
    L10 --> L11["L11 Webcam"]
    L02 --> L17["L17 Pressé"]
    L04 --> L17
    L08 --> L17
    L13["L13 Vocabulaire"] --> L14["L14 Assiette en cours"]
    L13 --> L15["L15 Validation simple"]
    L13 --> L16["L16 Favoris choisis"]
    L19 --> L24["L24 Soutenance"]
    L03 --> L22["L22 IA"]
    L08 --> L22
```

## 5. Ordre conseillé

| Vague | Lots | Objectif |
|---|---|---|
| 1 | L21, L13, L01 | Vérifier l'existant, clarifier, poser le socle |
| 2 | L02, L03, L05, L08, L14, L15 | Corriger les confusions et le passage de relais |
| 3 | L04, L06, L19 | Détection fiable, données alimentaires, preuves |
| 4 | L07, L09, L10, L12, L16, L17, L18 | Nouvelles adaptations |
| 5 | L11, L22 | Extensions |
| En continu | L20, L23, L24 | Documentation, langue, oral |

La date de l'évaluation de l'étape 1 doit guider la coupe : si le temps manque, privilégier ce qui se **montre** (L13, L15, L05, L02, L19, L24).

**Travail à plusieurs :** L01 modifie le cœur de l'adaptation ; éviter de développer en parallèle L02, L03 ou L08 avant sa fusion.

## 6. Modèle des futures issues

Pour la deuxième étape, chaque description sera un prompt autonome de la forme suivante.

```markdown
## Prompt

Contexte : lis AGENTS.md, context.md, puis <documents de docs/conception>.
Objectif : <résultat attendu, en une phrase>.
Besoin utilisateur : <pourquoi>.
Périmètre : <fichiers et zones concernés> ; hors périmètre : <exclusions>.
Comportement attendu : <règles, niveaux contenu / présentation / dialogue, retour>.
Contraintes : état préservé, accessibilité, vie privée, 3 langues, borne et smartphone.
Critères d'acceptation : <liste vérifiable>.
Tests : <tests à ajouter> ; lancer tests, typecheck, lint et build.
Git : branche dédiée ; ne pas pousser sur main ; aucune mention d'IA.
Dépendances : <lots> ; décisions : <identifiants>.
```
