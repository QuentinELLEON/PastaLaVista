# PastaLaVista

Application de commande de pâtes pour un fast-food fictif : une **borne** (écran portrait réaliste) et un **smartphone** (une colonne) qui se partagent leurs composants, avec une IHM **adaptative** à l'utilisateur (axe Utilisateurs) et au dispositif (axe Dispositifs). Projet du cours « Adaptation » (SI5, 2026-2027).

> Toutes les données (menu, prix, kcal, clients, QR codes) sont **fictives**. L'authentification et le paiement sont **simulés**.

## Ce que fait l'application

- **Borne** `/kiosk` : écran d'attente qui sert d'accueil (langue par drapeaux, sur place ou à emporter), menu, composition pas à pas, panier permanent, paiement simulé, numéro de commande, « Mes favoris », reprise d'une commande préparée sur smartphone (QR code ou code `PL-xxxx`), connexion par QR code, aide « ? ».
- **Smartphone** `/m` : accueil réduit, menu, composition, récapitulatif, **QR code de commande** et code `PL-xxxx` (pas de paiement sur le téléphone), favoris, chatbot.
- **Adaptation à l'exécution** : IHM standard, client habitué (Jérémy), mode guidé (Alexovitch, en russe), mode pressé proposé après des gestes rapides, aide ciblée sur les erreurs. Un moteur de règles décide (données + seuils en configuration).
- **Informations et suggestions** : kcal et protéines à la demande, filtres alimentaires, mode protéines, suggestions selon les choix de la session, offre duo à −10 % pour les clients accompagnés.
- **Présence** : bouton « Vous êtes plusieurs ? » et, en option annoncée, comptage par webcam sur la borne (pas encore essayé avec une vraie webcam).
- **Passage de relais** smartphone → borne : le brouillon (articles, assiette en cours, mode, langue, client) est repris sans ressaisie ; rien n'arrive en cuisine avant le paiement à la borne.
- **Chatbot** à règles (français, anglais, russe), limité au catalogue réel : besoins, allergènes, calories, paiement, « ajoute la première », « enlève la boisson ».
- **Réglages d'écran depuis la conversation** : texte agrandi, thème sombre, contraste, langue, boutons, parcours guidé, descriptions, kcal. Une demande est appliquée et annulable ; un besoin deviné est seulement proposé.
- **Agents** : serveur MCP (menu et brouillons de commande) et agent ACP (le même assistant). Ni l'un ni l'autre ne paie : la commande se termine à la borne.

## Prérequis

- Node.js 22 ou plus (développé et testé avec Node 26), npm 10.

## Installation et lancement

1. **Récupérer le dépôt** :

```powershell
git clone https://github.com/QuentinELLEON/PastaLaVista.git
cd PastaLaVista
```

2. **Installer les dépendances** (une seule fois, à la racine : tous les paquets sont installés ensemble) :

```powershell
npm install
```

3. **Lancer l'API et le web en même temps** :

```powershell
npm run dev
```

Le terminal affiche les deux serveurs (`[api]` et `[web]`). Attendre les lignes « Server listening » (API) et « ready » (Vite), puis ouvrir :

| Quoi | Adresse |
|---|---|
| Borne (écran portrait, mis à l'échelle de la fenêtre) | <http://localhost:5173/kiosk> |
| Smartphone (idéalement avec l'émulation mobile du navigateur, F12) | <http://localhost:5173/m> |
| Prévisualisation de production (`preview`) | <http://localhost:4173/kiosk> |
| Racine (choix borne / smartphone si l'appareil n'est pas déterminé) | <http://localhost:5173> |
| Santé de l'API | <http://localhost:3001/api/v1/health> |

Arrêter avec `Ctrl+C`. L'API stocke tout en mémoire : **chaque redémarrage repart de zéro** (commandes, brouillons, cuisine).

> L'API doit tourner pour que le web fonctionne (menu, commandes). Si l'écran affiche « Service indisponible », vérifier le terminal `[api]` puis cliquer sur « Réessayer ».

### Lancer les deux serveurs séparément

```powershell
npm run dev -w @pastalavista/api
npm run dev -w @pastalavista/web
```

(dans deux terminaux). Utile pour lire les journaux d'un seul côté.

### Configuration (facultative)

Copier `.env.example` vers `.env` à la racine pour changer les valeurs par défaut : port de l'API, origines CORS, durée de validité des brouillons (30 min), désactivation de la connexion de démonstration, URL de l'API vue par le web (`VITE_API_URL`), identifiant de borne par défaut. Le fichier `.env` n'est jamais versionné. Redémarrer `npm run dev` après modification.

### Version de production (test local)

```powershell
npm run build
npm run start -w @pastalavista/api
npm run preview -w @pastalavista/web
```

Le panneau **Dev** et les boutons de simulation n'y sont pas actifs (sauf `VITE_ENABLE_DEV_TOOLS=true` à la construction). Voir [docs/api.md](docs/api.md) pour toutes les routes.

### Problèmes fréquents

- **Port déjà utilisé** (3001 ou 5173) : fermer l'ancien processus, ou changer `API_PORT` dans `.env` (et `VITE_API_URL` en conséquence).
- **Erreur CORS dans la console** : le web doit être ouvert sur `localhost:5173` (ou `127.0.0.1:5173`), ou ajouter l'origine à `API_CORS_ORIGINS`.
- **Commande introuvable après un redémarrage de l'API** : normal, les brouillons sont en mémoire ; refaire la commande sur le smartphone.
- **Node trop ancien** : vérifier `node -v` (22 minimum).

### Parcours de démonstration

`/kiosk` est à la fois l'**écran d'attente** et l'**accueil** : drapeaux FR, EN et RU, « Sur place » ou « À emporter », connexion par QR code.

1. **Jérémy, passage de relais** : ouvrir `/m`, « Se connecter comme Jérémy », « Commander en 1 touche », « Obtenir mon QR code ». Ouvrir ensuite `/kiosk` dans le même navigateur, « Terminer ma commande du téléphone », puis « Simuler le scan du QR code » (ou saisir le code `PL-xxxx`) : la commande apparaît, payer avec la carte enregistrée.
2. **Jérémy, connexion par QR code** : sur `/kiosk`, le bouton « Prototype : toucher pour simuler » joue le rôle du smartphone connecté. L'accueil passe dans la langue du compte et affiche « Votre habituelle » : deux appuis suffisent pour payer.
3. **Alexovitch** : sur `/kiosk`, bouton **Dev** (en bas à gauche) → « Alexovitch » (russe, lenteur et hésitations simulées) : l'offre d'aide « Нужна помощь? » apparaît aussitôt. L'accepter (« Да, помогите ») donne descriptions, kcal, protéines, lignes larges, étape de vérification et explication « où payer ». Fermer ensuite la liste des questions (« Закрыть ») avant de toucher « Здесь, в зале ». Sur `/m/chat`, en russe, « Много медленных углеводов и белка » propose une assiette adaptée.
4. **Panneau Dev** : forcer un persona, un appareil ou une présence, simuler lenteur, hésitations et taps ratés, jouer les comparaisons avant / après, lire les preuves (dimensions, signaux, règles déclenchées, `UiConfig`). Il n'existe qu'en développement (ou avec `VITE_ENABLE_DEV_TOOLS=true`).
5. **Assistant et agents** : sur `/m/chat`, écrire « Écrivez plus gros, thème sombre et plus de contraste », puis « Beaucoup de protéines » et « Ajoute la première ». Un agent externe prépare ensuite une commande par MCP ou ACP, et la borne la reprend avec son code `PL-xxxx`. Commandes à copier : [scénario de démonstration](docs/api.md#scénario-de-démonstration-mcp-et-acp).

## Scripts

| Commande | Rôle |
|---|---|
| `npm run dev` | API et web en parallèle |
| `npm run build` | Compile l'API (bundle) et le web |
| `npm test` | Tests de tous les paquets (Vitest) |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript strict |
| `npm run format` | Prettier (réécrit les fichiers) |
| `npm run format:check` | Vérifie le format sans modifier |

## Organisation

```
apps/api        API Node (Fastify) : domaine, services, dépôts en mémoire, routes
apps/web        Application React + Vite : ui, sensing, usermodel, adaptation, suggestion, domain, services, i18n
packages/shared Types, schémas zod, prix et nutrition, schéma des règles d'adaptation
docs/           Documentation (français)
prototypes/     Prototype HTML haute fidélité (référence visuelle)
```

## Documentation

Point d'entrée de la conception (besoins, détection, architecture, reste à faire) : [docs/conception](docs/conception/README.md).

- [Architecture](docs/architecture.md) : couches, API, moteur d'adaptation, partage des composants.
- [Vérification visuelle](docs/verification-visuelle.md) : écrans contrôlés, défauts corrigés, ce qui reste non vérifié.
- [Référence de l'API](docs/api.md), dont MCP, ACP et leur scénario de démonstration
- [Plan MCP / ACP](docs/plan-mcp-acp.md)
- [Migration vers une base de données](docs/migration-base-de-donnees.md)
- Étude : [réponse au sujet](docs/reponse-sujet-adaptation.md), [axe Utilisateurs](docs/axe-utilisateurs.md), [axe Dispositifs](docs/axe-dispositifs.md), [tableau comparatif](docs/tableau-comparatif-parcours.md), [lenteur d'Alexovitch](docs/adaptation-alexei-lenteur.md), [exigences du prototype](docs/requirements-prototype.md).

## Limites connues

- Pas de base de données : l'API repart de zéro à chaque démarrage (seeds uniquement).
- Les textes russes ajoutés depuis la relecture sont à faire relire par un locuteur natif.
- Le comptage par webcam n'a pas été essayé avec une vraie webcam ; ses seuils ne sont pas calibrés.
- Les seuils d'adaptation sont des hypothèses, non mesurées avec des utilisateurs.
- Le lecteur de QR code de la borne est **simulé** (aucune caméra) : bouton de simulation en développement, saisie du code `PL-xxxx` en secours.
- L'assistant fonctionne avec des **règles**, sans modèle de langage : il ne comprend que les tournures prévues, et ne retire pas une garniture seule.
- `/mcp` et `/acp` n'ont **aucune authentification** : usage local seulement. La mémoire de conversation est perdue au bout de 10 minutes sans message ou au redémarrage.
- ACP est un sous-ensemble synchrone d'un protocole archivé au profit d'A2A, non pris en charge. MCP a été essayé avec le client du SDK officiel, ACP avec des requêtes HTTP : aucun agent tiers n'a été branché.
- Une commande créée par un agent est annoncée à la borne comme « préparée sur votre téléphone ».
- L'axe Environnement (météo, rush) est hors périmètre.
