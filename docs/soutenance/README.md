# Soutenance : supports

Supports de l'oral, à jour au **14/12/2026** (issue [L24](https://github.com/QuentinELLEON/PastaLaVista/issues/30)). L'argumentaire et les comparaisons avant / après sont dans [08-soutenance.md](../conception/08-soutenance.md).

| Fichier | Contenu |
|---|---|
| [adaptations.md](adaptations.md) | Chaque adaptation : qui, besoin, ce qu'on observe ou demande, ce qui change, retour, pourquoi |
| [demonstration.md](demonstration.md) | Scénario pas à pas, répété dans un navigateur |
| [questions.md](questions.md) | Questions probables et réponses courtes |
| [droit.md](droit.md) | Points de droit relus à la source |

## Le message

> Une adaptation répond à **un besoin**, déclenché par **un élément du contexte**, et le client **garde la main**.

À ne jamais confondre : **connecté** (on a des données) et **pressé** (il veut aller vite maintenant).

## Déroulé proposé

Format envisagé : **10 minutes de diapositives, puis 10 minutes de démonstration**. La durée imposée, le format et la répartition restent à confirmer par l'équipe. Les durées ci-dessous sont des **hypothèses**, non chronométrées.

| Partie | Durée | Contenu | Support |
|---|---|---|---|
| A | 2 min 30 | Problème, deux personas opposés, dimensions du client | [01](../conception/01-contexte.md), [08 §2](../conception/08-soutenance.md#2-ne-pas-mélanger) |
| B | 2 min 30 | IHM standard, identité, groupe, suggestions | [adaptations.md](adaptations.md) |
| C | 2 min 30 | Accompagnement, critères de détection, KLM et ses limites | [03](../conception/03-detection.md), [questions.md](questions.md) |
| D | 2 min 30 | Appareils et relais, éthique, architecture, limites | [04](../conception/04-parcours.md), [06](../conception/06-camera-vie-privee.md), [07](../conception/07-architecture.md) |
| Démonstration | 10 min | Une personne manipule, chacune commente sa partie | [demonstration.md](demonstration.md) |

## Critères du cours : où les montrer

| Critère | Où |
|---|---|
| Trois niveaux : contenu, présentation, dialogue | Démonstration d'Alexovitch : kcal et plats expliqués (contenu), lignes larges (présentation), vérification (dialogue) |
| Continuité de l'expérience | Commande préparée sur smartphone et reprise à la borne ; panier conservé quand l'IHM s'adapte |
| Accessibilité : contraste, taille des cibles | Bouton de contraste élevé ; cibles de 44 px au moins, 72 px à la borne ; texte agrandi et thème sombre demandés à l'assistant |
| Facteur temporel | Délai entre deux appuis comparé à la référence de l'écran : repère la lenteur |
| Vitesse de saisie | Appuis rapides et sans erreur : la borne **propose** le mode pressé |
| Motif de navigation | Retours et appuis manqués : la borne **propose** l'aide |
| Simultanéité des choix | Deux plats au panier : profil « accompagné », offre duo |
| Modification des recettes | Ajouts puis retraits rapides : aide ciblée |
| Matrices d'adaptation | [02 §5](../conception/02-adaptations.md#5-matrice-dadaptation-résumée) et matrice suggestions × profil (fiche A20) |

## Chiffres : mesure ou hypothèse

| Chiffre | Valeur | Nature |
|---|---|---|
| Appuis : invité, assiette composée | 11 | **Mesure** : comptés dans le prototype le 14/12/2026 |
| Appuis : habitué connecté par QR, ou commande préparée reprise | 2 et 1 scan | **Mesure** : comptés dans le prototype le 14/12/2026, sans lecteur de QR code |
| Temps d'un expert sur ces parcours | 22,40 s et 5,30 s | **Hypothèse** : estimation KLM, temps tactiles non vérifiés |
| Offre duo | −10 % (23,00 € → 20,70 €) | **Hypothèse** : décision d'équipe sur des prix de maquette |
| Habitué | 3 commandes au moins | **Hypothèse** |
| Lenteur | 4 actions, médiane au-dessus de 2 fois la référence | **Hypothèse** |
| Aide proposée / retirée | score ≥ 0,6 / < 0,3 pendant 20 s | **Hypothèse** |
| Bonus de langue hors français | +0,1 | **Hypothèse** (D5) |
| Inactivité | 60 s (120 s en guidé), puis 20 s d'avertissement | **Hypothèse** tirée d'un [benchmark](../benchmark-bornes.md), non relevée sur une vraie borne |

**Aucune mesure n'a été faite auprès de clients.** Ne présenter aucun gain comme prouvé.

## État à annoncer honnêtement

- **D3** (le client accompagné dans l'axe Utilisateurs) : **pas de réponse explicite des enseignants au 14/12/2026**. Le retour du 02/12/2026 va dans ce sens (groupe déduit du panier).
- **Mode pressé** : partiel ([#23](https://github.com/QuentinELLEON/PastaLaVista/issues/23)).
- **Webcam** : jamais essayée avec une vraie webcam ([#17](https://github.com/QuentinELLEON/PastaLaVista/issues/17)).
- **IA** : une version minimale existe dans la [PR 92](https://github.com/QuentinELLEON/PastaLaVista/pull/92), **non fusionnée et non validée**. Ne pas la montrer comme faite.
- **Textes russes** ajoutés depuis la relecture : à faire relire.

## À faire par l'équipe

- [ ] Confirmer la durée et le format, attribuer les parties A à D (note individuelle).
- [ ] Répéter avec un chronomètre.
- [ ] Enregistrer une vidéo de secours de la démonstration.
- [ ] Poser aux enseignants les questions D3 et [étape IA](../conception/10-plan-ia.md).
- [ ] Faire relire les textes russes montrés.
- [ ] Vérifier que les diapositives disent la même chose que ce dossier.
