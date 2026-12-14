# Démonstration

[← Supports](README.md)

Étapes 1 à 5 rejouées le **14/12/2026** sur la version de développement, dans un navigateur : borne 810 × 1440, smartphone 390 × 844. **Non chronométré** ; la répétition de l'équipe reste à faire.

## Préparer

```powershell
npm run dev
```

- Partir d'une **fenêtre neuve** : le smartphone garde son panier dans l'onglet.
- Borne : <http://localhost:5173/kiosk>. Smartphone : <http://localhost:5173/m>.
- Le panneau **Dev** est en bas à gauche.
- Après chaque commande de borne : « Nouvelle commande ». Pour abandonner : « Annuler ».

## 1. L'IHM standard suffit

| Faire | Voir | Dire |
|---|---|---|
| Borne : « Sur place » | Onglet « Pour vous » : populaires et une découverte | Sans rien savoir du client, tout fonctionne |
| Ajouter « La Classique » | « Une boisson avec ça ? » avec « Non merci » | Une suggestion, jamais bloquante |
| « Payer », puis « Payer » | Numéro de commande | Retour : « Nouvelle commande » |

## 2. Jérémy : du smartphone à la borne

| Faire | Voir | Dire |
|---|---|---|
| Smartphone : « Se connecter comme Jérémy » | « Commander en 1 touche », favoris | Connecté ne veut pas dire pressé |
| « Commander en 1 touche », « Obtenir mon QR code » | Code `PL-xxxx` | Aucun paiement sur le téléphone |
| Borne : « Terminer ma commande du téléphone », « Simuler le scan du QR code » | « Votre commande en cours », carte •••• 4242 | Rien à ressaisir |
| « Payer » | Numéro de commande | 2 appuis et 1 scan dans le prototype ; un vrai lecteur éviterait le premier |

Variante : sur la borne, « Prototype : toucher pour simuler » connecte Jérémy. « Bonjour Jérémy » affiche la commande en attente, ou « Votre habituelle » s'il n'y en a pas.

## 3. Alexovitch : l'aide proposée

| Faire | Voir | Dire |
|---|---|---|
| Borne : **Dev** → « Alexovitch » | L'écran passe en russe ; « Нужна помощь? » | Difficultés **simulées** ; l'aide est proposée, pas imposée |
| « Да, помогите » (oui, aidez-moi) | La liste des questions | Il garde la main |
| « Закрыть » (fermer) | L'accueil, en mode guidé | La fenêtre d'aide bloque l'écran tant qu'elle est ouverte |
| « Здесь, в зале » (sur place) | Le concept en 3 étapes | Contenu adapté à la langue |
| « Начать » (commencer) | Trois plats expliqués, kcal et protéines | Contenu et présentation |
| Ajouter « Классика » | « Больше белка? » : une seule suggestion | Dialogue simplifié |
| « Оплатить » (payer) | Où payer, en 3 étapes ; aucune suggestion | Pas de distraction au paiement |

Si l'on montre « ? » → « Где оплатить картой? », avoir **un plat au panier** : sinon l'écran de paiement est vide.

## 4. La preuve

Ouvrir **Dev** → « Règles déclenchées » : chaque adaptation vient d'une ligne de la matrice. « Signaux » montre ce qui est observé. La section « Avant / après » rejoue les comparaisons de [08](../conception/08-soutenance.md#3-avant--après) (non rejouée le 14/12).

## 5. L'assistant et un agent externe

| Faire | Voir | Dire |
|---|---|---|
| Smartphone, `/m/chat` : « Écrivez plus gros, thème sombre et plus de contraste » | « Affichage adapté », « Annuler » | Réglage demandé, réversible |
| « Beaucoup de protéines » | Deux propositions | Règles, sans modèle de langage |
| « Ajoute la première » | Il demande de toucher « Ajouter à la commande » | Rien sans confirmation |
| Terminal : [scénario MCP et ACP](../api.md#scénario-de-démonstration-mcp-et-acp), puis code à la borne | La commande apparaît | Un agent prépare, ne paie jamais |

La borne annonce cette commande comme « préparée sur votre téléphone » : limite connue.

## En cas de problème

| Problème | Parade |
|---|---|
| Commande introuvable | L'API a redémarré : les brouillons sont en mémoire, la refaire |
| Écran d'attente revenu | Inactivité : 60 s ; reprendre l'étape |
| Démonstration impossible | Vidéo de secours (**à enregistrer**) |

**Ne pas montrer** comme faits : la détection par une vraie webcam, le mode pressé complet, la solution avec IA.
