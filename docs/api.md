# Référence de l'API

API REST JSON, préfixe **`/api/v1`**. Par défaut : `http://localhost:3001`. CORS limité aux origines de `API_CORS_ORIGINS`. Les journaux ne contiennent ni données personnelles ni corps de requête (méthode et motif de route seulement).

> **Authentification et paiement SIMULÉS** : aucune vraie connexion, aucun vrai paiement. Toutes les données (menu, prix, clients) sont fictives.

## Conventions

- Montants en **centimes** (`850` = 8,50 €), dates en ISO 8601, identifiants opaques.
- Langues : `fr`, `en`, `ru` (`?locale=` ; repli sur le français).
- En-têtes : `Authorization: Bearer <sessionToken>` (session simulée), `x-draft-token: <jeton>` (brouillon).
- **Erreurs** : toujours `{ "error": { "code", "message", "details"? } }`.

| Code | HTTP | Signification |
|---|---|---|
| `VALIDATION_ERROR` | 400 | Données invalides (`details` = liste des problèmes zod) |
| `BAD_REQUEST` | 400 | JSON mal formé |
| `UNAUTHORIZED` | 401 | Session absente ou invalide |
| `INVALID_DRAFT_TOKEN`, `WRONG_KIOSK`, `MOCK_AUTH_DISABLED` | 403 | Jeton invalide, borne différente, connexion de démonstration désactivée |
| `NOT_FOUND`, `DRAFT_NOT_FOUND`, `CUSTOMER_NOT_FOUND`, `KIOSK_NOT_FOUND`, `LOGIN_SESSION_NOT_FOUND` | 404 | Ressource ou route inconnue |
| `DRAFT_ALREADY_PAID`, `DRAFT_ALREADY_RETRIEVED`, `DRAFT_NOT_RETRIEVED`, `CONCURRENT_UPDATE` | 409 | Conflit d'état |
| `DRAFT_EXPIRED`, `LOGIN_SESSION_EXPIRED` | 410 | Expiré |
| `UNKNOWN_PRODUCT`, `NO_SAVED_CARD` | 422 | Produit inconnu, pas de carte enregistrée |
| `CODE_GENERATION_FAILED` | 503 | Plus de code `PL-xxxx` disponible |
| `INTERNAL_ERROR` | 500 | Erreur non prévue, sans détail interne |

## Serveur MCP

`POST /mcp` (**hors** du préfixe `/api/v1`) expose le menu et les brouillons de commande à des agents, par le [protocole MCP](https://modelcontextprotocol.io/) en « Streamable HTTP », sans état. Les dépôts sont ceux de l'API REST : un brouillon créé par MCP se récupère à la borne.

| Outil | Entrée | Réponse |
|---|---|---|
| `list_products` | `{ locale }` | `{ products }` : mêmes champs que `GET /catalog/products`, avec les kcal et protéines des compositions et formules calculées |
| `create_order_draft` | `{ mode, locale, lines }` | `{ draft, token }` ; `draft.code` (`PL-xxxx`) se présente à la borne |
| `get_order_draft` | `{ id, token }` | `{ draft }` |
| `update_order_draft` | `{ id, token, mode, locale, lines }` | `{ draft }` |

- Entrées validées avec les schémas partagés ; tout champ en trop est refusé. Aucun outil n'accepte ni ne renvoie de `customerId`, et le paiement n'est pas exposé.
- Une erreur métier revient comme erreur d'outil (`{ "error": { "code", "message" } }`, codes du tableau ci-dessus), sans détail interne.
- **Pas d'authentification** : la route n'accepte que les en-têtes `Host` et `Origin` de la machine locale, et l'API écoute sur `127.0.0.1` par défaut. Ne pas l'exposer sur un réseau en l'état.

## Agent ACP

L'assistant est aussi exposé par un sous-ensemble d'[ACP](https://github.com/i-am-bee/acp) (Agent Communication Protocol), sous le préfixe **`/acp`** (choix du projet, hors `/api/v1`).

| Route | Réponse |
|---|---|
| `GET /acp/agents?limit=&offset=` | `{ agents: [manifeste] }` : un seul agent, `pastalavista-assistant` |
| `GET /acp/agents/{name}` | Son manifeste |
| `POST /acp/runs` | Une exécution terminée : `{ agent_name, session_id, run_id, status: "completed", output, created_at, finished_at }` |

```json
{
  "agent_name": "pastalavista-assistant",
  "session_id": "<UUID facultatif>",
  "input": [{ "role": "user", "parts": [{ "content_type": "text/plain", "content": "Ajoute une eau" }] }]
}
```

- **Langue** : en-tête `Accept-Language` (`fr`, `en` ou `ru` ; français à défaut). ACP n'a pas de champ prévu pour cela.
- **Sortie** : une partie `text/plain` et, au besoin, une partie `application/json` : `{ intent, suggestions, settings?, draft?, callStaff? }`. Les réglages sont seulement proposés : un client ACP ne change l'écran d'aucune borne ni d'aucun téléphone.
- **`session_id`** : reprend la mémoire de conversation décrite plus bas (10 minutes, en mémoire vive). Sans lui, le serveur en crée un. Comme le protocole laisse le client le choisir, il doit être un UUID aléatoire : qui le connaît peut poursuivre la conversation. La commande est tenue dans un brouillon (`keepDraft`).
- **Erreurs** (format ACP) : `{ code, message, data? }`, `code` valant `invalid_input`, `not_found` ou `server_error`.
- **Limites de conformité** : mode `sync` seulement (`async` et `stream` sont refusés), pas de `/ping`, ni de reprise, d'annulation, d'événements ou de sessions distribuées (`session`) ; seul le dernier message `user` est lu, en `text/plain` sur place. ACP est archivé au profit d'A2A, qui n'est pas pris en charge.
- **Pas d'authentification** : usage local seulement, comme le reste de l'API.

## Scénario de démonstration MCP et ACP

Le même scénario est vérifié automatiquement par `apps/api/test/scenario-mcp-acp.test.ts`. Lancer `npm run dev`, puis :

1. **Conversation et adaptation** (smartphone, <http://localhost:5173/m/chat>) : « Écrivez plus gros, thème sombre et plus de contraste » (appliqué, annulable), « Beaucoup de protéines », « Ajoute la première » puis toucher « Ajouter à la commande », « Ajoute une eau » puis confirmer, « Enlève la boisson » puis « Retirer ».
2. **Agent MCP** (PowerShell) : créer une commande et lire son code.

```powershell
$api = 'http://127.0.0.1:3001'
$call = '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"create_order_draft","arguments":{"mode":"dine-in","locale":"fr","lines":[{"productId":"pasta-penne","quantity":1,"extraXl":false,"options":[{"productId":"sauce-bolognaise","quantity":1}]}]}}}'
$reply = Invoke-RestMethod "$api/mcp" -Method Post -ContentType 'application/json' -Headers @{ Accept = 'application/json, text/event-stream' } -Body $call
(($reply -split 'data: ')[1] | ConvertFrom-Json).result.structuredContent.draft.code
```

3. **Borne** (<http://localhost:5173/kiosk>) : « Terminer ma commande du téléphone », saisir le code, payer (simulé). La commande n'arrive en cuisine qu'à ce moment (`GET /api/v1/kitchen/tickets`).
4. **Agent ACP** (même fenêtre PowerShell) : la conversation garde le fil et rend un second code, à reprendre à la borne.

```powershell
$session = [guid]::NewGuid().ToString()
function Send-Acp($text) {
  $body = @{ agent_name = 'pastalavista-assistant'; session_id = $session; input = @(@{ role = 'user'; parts = @(@{ content_type = 'text/plain'; content = $text }) }) } | ConvertTo-Json -Depth 6
  (Invoke-RestMethod "$api/acp/runs" -Method Post -ContentType 'application/json; charset=utf-8' -Body $body).output[0].parts.content
}
Send-Acp 'Beaucoup de protéines'
Send-Acp 'Ajoute la première'
```

## Santé

`GET /health` → `{ "status": "ok", "time": "..." }`

## Catalogue

| Endpoint | Réponse |
|---|---|
| `GET /catalog/categories?locale=` | `{ categories: [{ id, name, sortOrder }] }` |
| `GET /catalog/products?locale=&kind=&categoryId=` | `{ products: [...] }` : `id, kind, categoryId, name, description, priceCents, kcal, proteinG, xlKcal, xlProteinG, isSlowCarb, compositionItems, allergenStatus, allergens, dietTags` |
| `GET /catalog/compositions?locale=` | `{ compositions: [...] }` : compositions populaires (La Classique, La Veggie, La Protéinée) |

Les deux réponses exposent les mêmes champs alimentaires. Les données du menu de démonstration,
allergènes compris, sont fictives et restent à valider par l'équipe produit par produit.

- `allergenStatus` vaut `declared` pour une déclaration complète et `unknown` si des données manquent. Une déclaration inconnue peut contenir des présences déjà connues. Une liste vide avec `unknown` signifie que l'information est indisponible.
- `allergens` liste les couples `{ code, presence }`. Les 14 codes correspondent aux catégories de l'[annexe II du règlement INCO](https://eur-lex.europa.eu/eli/reg/2011/1169/oj/fra/pdf). `presence` vaut `contains` ou `may-contain`. Si les deux mentions existent pour un même code, `contains` l'emporte dans le cumul.
- Les compositions cumulent les allergènes de leurs ingrédients. Le calcul partagé `computeAllergens` couvre également une assiette avec ses options. Un ingrédient sans déclaration complète rend le cumul `unknown`.
- `dietTags` contient les étiquettes renseignées dans le catalogue (`vegetarian`, `vegan`, `pork-free`, `meat`, `poultry`, `halal`). `halal` exige un champ `certification` renseigné sur la base d'une certification réelle. Le catalogue fictif n'en comporte aucune.

`kind` : `pasta`, `sauce`, `topping`, `extra`, `drink`, `dessert`, `composition`.

## Authentification simulée et connexion par QR code

| Endpoint | Description |
|---|---|
| `POST /auth/mock-login` `{ customerId }` | Renvoie `{ sessionToken, customer }`. Clients fictifs : `cust-jeremy` (habitué : 5 commandes, habituelle, carte ••••4242), `cust-camille` (1 commande) |
| `GET /auth/me` (Bearer) | `{ customer }` |
| `POST /kiosk-login/sessions` `{ kioskId }` | **La borne** crée une session et affiche un QR code `.../m/login?kiosk=<id>&session=<id>` → `201 { session, kioskToken }`. Elle conserve `kioskToken` en mémoire. |
| `GET /kiosk-login/sessions/:id` (Bearer de la borne) | La borne vérifie le statut `pending` \| `authenticated` \| `expired`. Le profil est disponible après confirmation. |
| `POST /kiosk-login/sessions/:id/confirm` (Bearer) | **Le smartphone** connecté confirme : la borne reconnaît le client |
| `POST /kiosk-login/sessions/:id/end` (Bearer de la borne) | Termine la session et révoque sa preuve : `204`. |

Après confirmation, la borne peut appeler `POST /order-drafts/retrieve-for-account` avec `Authorization: Bearer <kioskToken>` et `x-kiosk-login-session: <id>`. L'API retourne `{ draft }` ou `{ draft: null }`. Le QR de connexion ne contient que l'identifiant public de la session. Le jeton de commande est réservé au passage par QR de commande ou code. Les modifications et le paiement d'un brouillon repris via le compte utilisent les mêmes en-têtes de session.

Pour lier une nouvelle commande au compte, le smartphone transmet son Bearer à la création et le `customerId` de la session doit correspondre au brouillon.

`customer` : `{ id, displayName, locale, orderCount, usualOrder, savedCard, recentOrders }`.

- `usualOrder` : `{ mode, lines }` ou `null` ; `savedCard` : `{ brand, last4 }` ou `null`.
- `recentOrders` : les **5** dernières commandes au plus, de la plus récente à la plus ancienne, sous la forme `{ id, createdAt, lines }`, sans montant ni moyen de paiement.

Bornes fictives : `kiosk-01`, `kiosk-02`.

### Favoris choisis

| Route | Effet |
|---|---|
| `GET /favorites` | Liste `{ favorites: [{ id, line }] }` du compte authentifié. |
| `PUT /favorites` | `{ line, selected }` ajoute (`true`) ou retire (`false`) le plat, puis renvoie la liste à jour. |

L'API utilise le Bearer du smartphone ou les deux en-têtes d'une session de borne confirmée. Le compte découle de cette session. Un favori conserve le produit, la portion XL et les options. Sa quantité est ramenée à un. Répéter l'ajout avec les mêmes options laisse un seul favori. Une référence de catalogue inconnue est refusée à l'ajout.

## Brouillons de commande (smartphone → borne)

Cycle : `draft` → `retrieved` → `paid` → `sent-to-kitchen`, ou `expired`. Validité : `DRAFT_TTL_MINUTES` (30 min par défaut), glissante tant que le brouillon est modifié depuis le smartphone.

| Endpoint | Description |
|---|---|
| `POST /order-drafts` | Crée un brouillon `{ origin: "smartphone"\|"kiosk", mode, locale, customerId?, kioskId?, lines, plateInProgress?, offerId? }` → `201 { draft, token }`. Sur smartphone : statut `draft`, code `PL-xxxx`, **jeton à usage unique**. Sur borne : directement `retrieved` (`kioskId` obligatoire) |
| `PUT /order-drafts/:id` (`x-draft-token`) | Modifie `{ mode, locale, lines, plateInProgress?, offerId? }` tant que le brouillon est `draft` ou `retrieved`. Omettre `plateInProgress` ou `offerId` conserve la valeur. Envoyer `null` l'efface. |
| `GET /order-drafts/:id` (`x-draft-token`) | Relit le brouillon |
| `POST /order-drafts/retrieve` | **La borne** présente un jeton ou un code : `{ kioskId, token }` ou `{ kioskId, code }` → `{ draft, token, customer }`. Le brouillon passe à `retrieved` et se lie à la borne. La même borne peut le relire ; une autre reçoit `DRAFT_ALREADY_RETRIEVED` |
| `POST /order-drafts/:id/pay` (`x-draft-token`) | Paiement **simulé**, borne uniquement : `{ kioskId, method: "card"\|"mobile"\|"cash", useSavedCard? }` → `{ order, payment, ticket }` |

`lines[]` : `{ productId, quantity, extraXl, options: [{ productId, quantity }] }`. Le prix et la nutrition sont recalculés côté serveur (`draft.totals`).

Règles : un brouillon jamais présenté à une borne ne peut pas être payé (`DRAFT_NOT_RETRIEVED` : pas de paiement sur smartphone) ; **rien n'est envoyé en cuisine avant le paiement** ; un brouillon payé ou expiré est refusé explicitement.

`plateInProgress` contient `step` (`pasta`, `sauce`, `toppings`, `extras` ou `review`) et `plate` (`pastaId`, `sauceId`, `extraXl`, `toppings`, `extras`). Les identifiants de pâtes et de sauce peuvent être `null`. `toppings` et `extras` associent des identifiants de produits à leurs quantités. `lines` peut être vide si l'assiette contient une sélection. Le serveur refuse le paiement tant qu'une assiette est en cours ou que le panier est vide.

Le serveur recalcule les montants au paiement. Si un produit du brouillon a disparu, `unavailableProductIds` indique les références manquantes. Le brouillon conserve les lignes concernées et son total exclut leurs montants. Le paiement reste bloqué jusqu'à leur correction ou leur retrait.

### Offre duo

`offerId` vaut `"duo"` quand le client accepte l'offre : **10 %** de remise, une seule fois par commande, sur les 2 plats (pâtes ou compositions) et les 2 boissons les plus chers. Le client n'envoie jamais de montant. L'API calcule la remise à la lecture du brouillon et au paiement : `totals.totalCents` est le montant déjà remisé et `totals.discountCents` la remise, absente tant que le panier ne remplit pas l'offre. La commande payée porte la même remise.

## Cuisine

`GET /kitchen/tickets` → `{ tickets: [{ id, orderId, displayNumber, status, lines, mode, createdAt }] }` (file en mémoire, dans l'ordre d'arrivée).

## Chatbot

`POST /chat` `{ message, locale, conversationId?, keepDraft? }` → `{ intent, locale, text, suggestions, callStaff, conversationId?, settings?, remove?, draft? }`.

- `intent` : `greeting`, `recommend`, `show-menu`, `call-staff`, `adjust-display`, `allergens`, `diet`, `calories`, `payment`, `add-to-order`, `remove-from-order`, `fallback`.
- Reconnaît en français, anglais et russe : sucres lents, protéines, budget (« moins de 12 € »), menu, allergènes, sans gluten ou végétarien, calories d'un plat, paiement, appel d'un employé.
- Salutation, paiement, appel d'un employé et réglages : réponse directe. Pour le reste, l'assistant lit le menu en appelant l'outil MCP `list_products` (client interne, même processus, sans réseau).
- Allergènes : d'après le catalogue seulement. Une information incomplète est dite comme telle, et aucune réponse ne déclare un produit sans risque ; un employé est toujours proposé.
- `suggestions[]` : `{ id, title, lines, totals: { totalCents, kcal, proteinG } }`, **toujours construites à partir du catalogue réel** (jamais de produit inventé).
- **Conversation** : la réponse donne un `conversationId` aléatoire dès qu'il y a quelque chose à retenir ; le renvoyer permet « ajoute la première ». Le serveur garde en mémoire vive les dernières propositions et la référence du brouillon, **jamais les messages**, au plus 500 conversations, oubliées après 10 minutes sans message. Sans conversation valide, l'assistant demande une précision.
- **Commandes** (« ajoute la première », « enlève la boisson ») : par défaut, le panier du client reste la référence. L'ajout revient dans `suggestions`, le retrait dans `remove: { productIds }` ; le client confirme.
- **`keepDraft: true`** (client sans panier) : l'assistant tient la commande dans un brouillon, par les outils `create_order_draft`, `get_order_draft` et `update_order_draft`, et renvoie `draft: { code, lines, totals }`. Un brouillon déjà passé à la borne n'est plus modifié.
- Implémentation à règles derrière l'interface `ChatEngine` : un modèle de langage contraint par le catalogue pourra la remplacer.

Exemple : « beaucoup de sucres lents et de protéines » → Complètes XL, Bolognaise, Poulet grillé × 2 : 17,00 €, 1 300 kcal, 104 g.
