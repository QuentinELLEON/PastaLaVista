# Chaque adaptation : qui, quoi, pourquoi

[← Supports](README.md) · fiches détaillées : [02-adaptations.md](../conception/02-adaptations.md)

Lecture : **Qui** · **Besoin** · **Observé ou demandé** · **Ce qui change** · **Retour** · **Pourquoi**. Tout état est effacé à la fin de la session.

## Identité

| | A01 Habitué reconnu | A02 Favoris et historique | A03 Paiement enregistré |
|---|---|---|---|
| Qui | Jérémy, au moins 3 commandes | Client connecté | Client avec une carte enregistrée |
| Besoin | Ne pas tout refaire | Retrouver ses plats | Payer sans ressaisir |
| Observé ou demandé | Connexion volontaire par QR | Son historique et ses étoiles | Son compte |
| Change | « Bonjour Jérémy », habituelle en 1 touche | Favoris, plats déjà commandés | Carte proposée par défaut |
| Retour | Menu complet toujours là | Menu complet toujours là | « Autre moyen de paiement » |
| Pourquoi | Ses choix sont déjà faits | L'historique dit ce qu'il prend | Un choix connu en moins |

## Rythme et accompagnement

| | A04 Parcours pressé (partiel) | A05 Aide et mode guidé | A06 Aide « ? » | A15 Aide ciblée |
|---|---|---|---|---|
| Qui | Client aux gestes rapides | Client en difficulté, comme Alexovitch | Tout client | Client bloqué sur un point précis |
| Besoin | Finir vite aujourd'hui | Ne pas se perdre | Une réponse précise | Être débloqué au bon moment |
| Observé ou demandé | Vitesse, puis **accord** | Lenteur, retours, appuis manqués, puis **accord** | Appui sur « ? » | Appuis répétés, bouton inactif, défilement hésitant, ajout puis retrait, code refusé |
| Change | Au plus une suggestion, écrans sautés | Lignes larges, descriptions, kcal, vérification, « où payer » | La réponse sur l'écran concerné | Un message sur le problème observé |
| Retour | Désactivable, pas de relance | « Désactiver l'aide », refus, score bas 20 s | « Retour à la commande » | Fermé, il ne revient pas |
| Pourquoi | La hâte change d'un jour à l'autre | Une aide imposée vexe | Ne pas tout transformer | Mieux qu'un mode d'emploi |

La **vitesse seule ne décide jamais**, et la **lenteur seule ne fait jamais proposer l'aide** (D11).

## Langue, nutrition, contraintes

| | A07 Langue et concept | A08 kcal et protéines | A09 Mode protéines | A10 Allergènes et régimes |
|---|---|---|---|---|
| Qui | Client non francophone | Client qui veut s'informer | Alexovitch | Client avec une contrainte |
| Besoin | Comprendre | Comparer | Choisir sur les grammes | Manger sans risque |
| Observé ou demandé | Drapeau choisi | Interrupteur | Choix du client | **Choix explicite uniquement** |
| Change | Traduction, concept en 3 étapes hors français | Valeurs partout, panier compris | Tri, total, suggestion de protéine | Produits signalés, confirmation, jamais suggérés |
| Retour | Drapeau, panier conservé | Même interrupteur | « Masquer » | Filtres retirables |
| Pourquoi | Rien d'utile sans comprendre | Utile aussi sans aide | Il choisit ainsi | Une erreur est un risque |

## Affinités, groupe, suggestions

| | A11 Affinités | A12 Offre à plusieurs | A19 « Pour vous » | A20 Suggestions par profil |
|---|---|---|---|---|
| Qui | Client qui explore | Client accompagné | Tout client | Selon les facettes du profil |
| Besoin | Découvrir | Commander à deux | Voir tout de suite ce qui lui va | Des propositions à sa façon |
| Observé ou demandé | Deux signaux concordants | 2 plats au panier, ou caméra activée par le client | Rien : populaires par défaut | Identité, guidage, groupe, nutrition, tendance |
| Change | Produits proches mis en avant | Remise de 10 %, formulation neutre | Premier onglet, et après un plat, et avant de payer | Candidats, ordre et plafond |
| Retour | « Ignorer » | Ignorée, elle ne revient pas | « Non merci » pour la session | Stratégie standard toujours active |
| Pourquoi | Aider sans interroger | Enjeu du panier moyen | Les suggestions portent l'adaptation | Chacune s'explique |

Jamais déduits : halal, allergies, gluten, lactose, véganisme.

## Appareils, commande, accessibilité, conversation

| | A13 Smartphone | A14 Commande reprise | A16 Contraste | A17 Assistant | A18 Commandes selon le profil | A21 Réglages demandés |
|---|---|---|---|---|---|---|
| Qui | En mobilité | Qui a préparé sa commande | Qui lit mal | Qui exprime un besoin | Qui n'a pas besoin de tout voir | Qui a du mal à lire ou à toucher |
| Besoin | Commander à une main | Ne rien ressaisir | Lire | Choisir en une phrase | Moins de bruit | Régler l'écran en le disant |
| Observé ou demandé | Appareil | Compte, QR ou code | Bouton | Message écrit | Affinité, choix, guidage | Demande, ou besoin deviné puis proposé |
| Change | Une colonne, pas de paiement | La commande arrive à la borne | Contraste élevé | Propositions à confirmer | kcal et filtres en tête seulement si utile | Contraste, texte, thème, boutons, guidage, langue |
| Retour | Sans objet | « Modifier » | Même bouton | Rien n'est ajouté sans confirmation | « Masquer » | « Annuler », refus mémorisé |
| Pourquoi | Le contexte change, pas le besoin | Le relais ne perd rien | L'accessibilité d'abord | Évite de tout parcourir | Une adaptation, pas un menu d'options | Qui lit mal ne cherche pas un menu |

L'assistant fonctionne avec des **règles**, sans modèle de langage, sur smartphone seulement.
