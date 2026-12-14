# PastaLaVista — complete project context

AI-facing file (English). It is the single place that gathers everything known about the project. **Read it fully before working.** Keep it accurate: update it whenever a decision changes. Human-facing documents are in French under `docs/`; agent rules are in `AGENTS.md` (and `CLAUDE.md`, which imports it).

If this file conflicts with the instructors' PDFs (`subject_definition/`), the PDFs win. If it conflicts with a more recent instruction from the user, the user wins and this file must be updated.

## Table of contents

1. Project identity and rules of engagement
2. The subject (assignment) in detail
3. The course (theory to apply)
4. Decisions log
5. Business domain and mock data
6. Personas and scenarios
7. Users axis: specification
8. Devices axis: specification
9. Composition of adaptations
10. Adaptation rules (catalogue)
11. UI design specification (kiosk, smartphone, tokens, screens, components)
12. Technical architecture (React + Vite)
13. Stage 2: adaptation engine and AI
14. Quality: continuity, accessibility, privacy, testing
15. Repository map and artefacts
16. Glossary (FR/EN)
17. Open questions, risks, assumptions
18. Do and don't for AI agents
19. Team notes of 2026-11-30 and consolidated design
20. Feedback of 2026-12-02 and kiosk benchmark (work packages L25-L35)

---

> **Read section 19 too.** It records the team notes of 2026-11-30, the consolidated design in `docs/conception/`, and where older sections are out of date.
>
> **Read section 20 before any work on issues #51-#61 (L25-L35).** It records the reviewer feedback of 2026-12-02 and the kiosk benchmark (`docs/benchmark-bornes.md`) that these issues must follow.

## 1. Project identity and rules of engagement

- **Name:** PastaLaVista (a fictional pasta fast-food chain; French context).
- **Course:** SI5, semester S10, "Adaptation" (adaptive UIs / plasticity), academic year 2026-2027.
- **Instructors:** Christian Brel and Anne-Marie Pinna. They must be invited to the Git repository. Slack: `#si5-adaptation` plus a private group channel `#si5-adaptation-<GROUP NAME>` (group name not decided).
- **Team:** a group of at most 4 students. Every member is graded **individually**: contributions must be visible and attributable (readable history, no AI as co-author).
- **Repository:** local folder `PastaLaVista/`, GitHub `QuentinELLEON/PastaLaVista`. `main` is updated through pull requests only; work packages L01-L24 are GitHub issues #7 to #30.
- **Language policy (hard rule):** files read by humans (docs, READMEs, comments, commit messages, PR text) are in **French**; files read by AI agents (`AGENTS.md`, `CLAUDE.md`, `context.md`, memory) are in **English**; code identifiers are in English.
- **Git policy (hard rule):** never add an AI as co-author (no `Co-Authored-By`, no "Generated with" lines); never push or commit on `main`; use branches; commit or push only when asked.
- **Scope policy:** do only what is asked. No extra features, docs or dependencies.

## 2. The subject (assignment) in detail

Title: *Adaptation d'un parcours de commande (menu / commande / paiement) dans un fastfood.*

**Customer tasks:** 1. choose products, 2. order, 3. pay.

**Business stakes (kiosk = main touchpoint):** fluidify queues when necessary and maximise the average basket, notably through relevant upselling. Objectives: (1) have a maximum of customers and satisfy them; (2) get a maximum of orders (push products and offers).

**Deliverables for every group:**
- the **standard UIs** (satisfying for all customers);
- the study and implementation of the adaptations for the **Users axis** and for **one other axis** of the group's choice (Devices **or** Environment). The adaptations are **runtime** adaptations that favour how people order, pay and react to promotional offers.

### 2.1 Users axis (mandatory)

Personalise the ordering journey dynamically from the first seconds. Points to answer:
1. Identify different user groups.
2. Choose 2 groups quite different in their expectations.
3. Build a **comparison table of UI journeys**: identify comparison criteria relative to the main tasks of the personas.
4. **Mock up** the standard UIs and those of the 2 chosen personas.
5. Identify how to **recognise a profile dynamically**.
6. Identify how to **switch from a standard UI to a personalised UI**.

### 2.2 Devices axis (chosen)

Some fast-foods offer a hybrid solution: smartphone and kiosk. The customer uses the smartphone to configure the order on the move or before coming, and uses the physical kiosk to finalise the purchase and start kitchen preparation. Points to answer:
1. Identify the **tasks offered on each device**.
2. Build a **comparison table of UI journeys**: criteria relative to the tasks assigned to each device and to the specifics of the devices.
3. Identify the **impacted standard UIs** and **mock up the new adapted smartphone UIs**.
4. Identify how to **recognise dynamically the change of device**.
5. Identify how to **go from the smartphone UI to the kiosk UI**.
6. Identify the **possibility of adding a chatbot** for taking orders.

### 2.3 Environment axis (NOT chosen, reference only)

Two sub-topics: **weather** (scenarios: heatwave/bright sun, or heavy rain/freezing cold) and **rush** (calm restaurant mode vs rush mode). Both ask for: new UI goals, impact on the journey, comparison table, impacted UIs and mock-ups, dynamic detection, transition standard ↔ adapted and back. **Out of scope for this project.**

### 2.4 Stages and expected work

**Stage 1 — UX research and specifications (first 3 sessions; evaluation at session 4):**
- usage scenarios;
- high-fidelity mock-ups;
- comparison tables = adaptation matrices;
- adaptation rules;
- front-end code of the interfaces, **without interconnection**;
- consider the **compositions** of the chosen adaptations.

Instructors' expectations for stage 1 (mock-ups and front-end must take into account): (1) adaptation levels: **presentation** (visuals, components), **content** (useful information), **behaviour** (interactions); (2) experience-continuity guidelines; (3) minimal accessibility (contrasts, minimum click-target size). Also identify **detection criteria** (time factor, input speed, navigation pattern, simultaneity of choices, modification of recipes...) and fill in the adaptation matrices.

**Stage 2 — implementation analysis and proof of concept (3 sessions; evaluation at session 8):**
- a solution with an **adaptation engine and static adaptation rules**;
- a solution with **several AI techniques and a multi-level use** (context identification and UI generation).

**Organisation:** groups of at most 4; front design and implementation during the first 3 weeks; adaptations implemented during 3 weeks (with and without AI); code on Git with instructors invited; everyone involved (individual grade).

## 3. The course (theory to apply)

Source: `IHMAdaptativesCours1-20262027.pdf`.

- **Plasticity** (Joëlle Coutaz, Interact'99): capacity of a UI to adapt to its context of use while respecting its usability.
- **Context of use = triplet:** User, Platform, Environment. This project covers **User** and **Platform**.
- **Design-time adaptation** (initiated by the user, then handled by the system) vs **runtime adaptation** (initiated and handled by the system). Runtime is the target here.
- **Plasticity domain and threshold:** the contexts covered by the UI; beyond the threshold, usability is lost.
- **Feature ≠ adaptation:** a feature answers a user need; a context change keeps the need but introduces a variation.
- **Where do changes come from:** devices (purchase, breakdown, place), environment (mobility, noise, day/night), user abilities (occupied hands, acquired expertise).
- **Adaptation matrix (3 parts):** (1) context variables (inputs), (2) UI components (outputs: modality, layout, textual content, dialogue flow, i.e. content/presentation/dialogue), (3) transition rules (state A → state B). Build it by listing the possible values of each triplet element, specifying when a value changes, identifying tasks needing an adapted view, listing the impact on content/presentation/dialogue, then defining transition rules. A matrix can be simplified when the impact is limited (e.g. brightness changes presentation only).
- **Worked examples:** ADHD children QCM (add explanations, an animation, a relaxing game, condition on response time; "progressive but visible arrival of new possibilities"); brightness (thresholds X and Y for contrast); battery low → app migrates to a nearby smartphone (device continuity).
- **Cognitive load:** hide information irrelevant at time T; facilitate task execution and verify it was done correctly.
- **Transitions (4 rules):** preserve state (focus, typed data, open option, cart); smooth visuals (about 300 ms ease-in-out, no flicker, elements move apart when text grows); identify the right moment (only a significant and stable change, e.g. "bright sun" if > 10 000 lux for 3 s; **hysteresis**: activate above 80 %, deactivate below 50 %); keep the structure (skeleton, critical buttons in the same place, reconfigure rather than jump screens).
- **Layout changes:** split-screen/list, focused/large grid, linear tunnel; consider whether the change is occasional or persistent (inattentive child vs ADHD child).
- **Personalisation:** static (user-declared profile, or pre-existing expert profile), passive/dynamic (automatic profiling, starting from a prototype profile, refined as used), interactive (neutral product that learns; user both active and passive; AI-enabled).
- **User profile inference:** interaction history, behavioural habits, psychological state (stress, fatigue), context identification.
- **Sensitive data:** GDPR (privacy, individual rights) and adequate security.

## 4. Decisions log

| Date | Decision |
|---|---|
| 2026-11-23 | Project folder `PastaLaVista/`; agent rules in `AGENTS.md` and `CLAUDE.md`; this file created |
| 2026-11-23 | User groups: tourists unfamiliar with pasta who cannot cook; young adults / working people |
| 2026-11-23 | Personas: **Jérémy Martin** (regular, has an account) and **Alexovitch Dimitri Alexei** (Russian tourist, no French, slow) |
| 2026-11-23 | **Second axis = Devices** (smartphone + kiosk). Environment (weather, rush) is **not** done |
| 2026-11-23 | Tasks: smartphone prepares the order (no payment); kiosk retrieves it by QR code, pays, starts the kitchen. Hypothesis to validate |
| 2026-11-23 | Chatbot considered on smartphone for Alexovitch (point 6 of the Devices axis) |
| 2026-11-23 | Kiosk UI redesigned to look like a **real kiosk** (strongly different from the smartphone UI) |
| 2026-11-23 | **Stack: React + Vite**; maximise reusable components shared by kiosk and smartphone |
| 2026-11-23 | High-fidelity prototype built in a Claude Design canvas and exported as a standalone HTML file |
| 2026-11-23 | Human docs in French, AI files in English; never AI co-author; never push to `main` |
| 2026-11-23 | Help is offered; with no answer the UI stays on the current journey. |
| 2026-11-30 | Team notes added (section 19) and a consolidated design written in `docs/conception/`. Team decided D1-D11 (section 19.6). D5 supersedes the 2026-11-26 rule that language is independent of the score |
| 2026-12-03 | Reviewer feedback of 2026-12-02 turned into issues #51-#61 (L25-L35); kiosk benchmark written in `docs/benchmark-bornes.md` (section 20) |
| 2026-11-26 | The kiosk offers help in a modal as soon as interaction signals reach the threshold. Language is independent of the score. Guidance starts after acceptance. |
| 2026-11-23 | **Full-stack implementation**: npm-workspaces monorepo (`apps/web`, `apps/api`, `packages/shared`), TypeScript strict everywhere, Fastify API, no database yet (in-memory repositories behind domain ports), Vitest. See section 12 and `docs/architecture.md` |

## 5. Business domain and mock data

All data below is **fictitious mock data** used by the prototype. Replace it before any real use.

**Order modes:** on site (*sur place*) or takeaway (*à emporter*).

**Pasta (base price):** Penne 8,50 €; Spaghetti 8,50 €; Tagliatelle 9,00 €; Complètes (whole-wheat, slow carbs) 9,00 €. Portion XL: +2,00 €. Corn and rice fusilli (`pasta-gluten-free`) 9,50 €: made without gluten ingredients, `may-contain` gluten.
**Sauces:** Tomate basilic (included); Bolognaise +1,00 €; Pesto +1,00 €; Crème champignons +1,00 €.
**Toppings (garnitures):** Poulet grillé +2,50 €; Thon +2,00 €; Œuf +1,00 €; Mozzarella +1,50 €; Légumes grillés +1,50 €.
**Extras:** Parmesan +0,50 €; Pain à l'ail +1,50 €; Boisson +1,50 €.
**Drinks:** Eau 1,50 €; Limonade 1,50 €; Jus d'orange 2,00 €.
**Popular compositions:** La Classique 9,50 € (Penne, tomate basilic); La Veggie 10,00 € (Spaghetti, pesto, légumes); La Protéinée 13,00 € (Complètes, bolognaise, poulet).
**Desserts (L31, #57):** Tiramisu 4,00 € (340 kcal / 6 g); Panna cotta fruits rouges 3,50 € (280 / 3; gelatine, so no vegetarian or pork-free tag); Cannoli à partager, three pieces, 4,50 € (660 / 15; the sharing dessert); Yaourt grec, miel et noix 3,50 € (270 / 19; the high-protein dessert). Allergens are declared for all four. Ids `dessert-*`.
**Formulas (category Menus, team decision of 2026-12-03):** product kind `formula`, fixed bundles of one popular composition, one drink and one dessert, 1,50 € cheaper than separately: Menu Classique 13,00 € (La Classique, limonade, panna cotta); Menu Veggie 14,50 € (La Veggie, jus d'orange, tiramisu); Menu Protéiné 16,50 € (La Protéinée, eau, yaourt grec). Like compositions, their nutrition, allergens and diets come from their items (`isBundleKind`). They are not plates: not editable in the composer, not counted by the duo offer, not proposed by the chat or the popular list. The customer cannot swap the drink or dessert yet. Photos are montages of the item photos. Ids `menu-*`.

**Menu categories:** Composer, Populaires, Boissons, Desserts, Menus.

**Nutrition (per portion, mock):** Poulet grillé 165 kcal / 31 g protein; Thon 110 / 24; Œuf 78 / 6; Spaghetti complètes XL 720 kcal / 28 g; Sauce bolognaise 250 kcal / 14 g.

**Reference orders used in the prototype:**
- Standard cart: Penne + tomate basilic + poulet grillé = **11,00 €**.
- Jérémy's usual: Penne bolognaise + parmesan = **10,00 €** (8,50 + 1,00 + 0,50); optional drink +1,50 €; saved card ending 4242; order code **PL-4821**.
- Alexovitch, composition step: Spaghetti complètes XL (11,00) + bolognaise (1,00) + poulet ×2 (5,00) = **17,00 €**, 1 300 kcal, 104 g protein. Final order adds an egg: **18,00 €**, 1 378 kcal, 110 g protein.

**Order lifecycle (target):** draft (smartphone or kiosk) → retrieved at kiosk → paid at kiosk → sent to kitchen → order number given to the customer. Nothing reaches the kitchen before payment.

## 6. Personas and scenarios

### 6.1 Jérémy Martin — the regular ("habitué au choix déjà fait")

- Skema student (#startupnation), finishes at noon on Wednesday afternoon, goes to the restaurant weekly with colleagues.
- Comfortable with technology, **has an account**, needs to be served and eat quickly to go back to work.
- Smartphone always at hand; prepares the order before arriving.
- Needs: speed, repeat a known choice, minimal steps, no surprises.
- Risks: wasting time, frustration with unnecessary questions.
- **Kiosk scenario (Users axis):** stands in front of the kiosk, scans a QR code with his phone to log into his account; the home page offers either the build-your-own-plate menu (pasta, toppings, extras...) or the most popular compositions; as a regular he picks his favourite, already composed dish: a real time gain.
- **Device scenario (Devices axis):** in the tram at noon, opens his account on the phone, finds his favourite, validates it in seconds (can still change pasta, toppings, extras), chooses on site, gets a QR code. At the kiosk he scans the QR code: the order appears complete, he checks the recap, pays with his saved method, the kitchen starts.
- **Device-change scenario:** his phone battery is almost empty on arrival; he finishes at the kiosk by typing his order code or identifying himself; then pays and starts the preparation.

### 6.2 Alexovitch Dimitri Alexei — the tourist

- Russian bodybuilder; wants large amounts of **slow carbs and protein**; healthy food above all **adapted to his needs**.
- Wants to eat a lot, **no time constraint**; **does not speak French**; not comfortable with technology; **slow**; no account.
- Needs: understanding, reassurance, descriptions, kcal and protein figures, explicit guidance (where to pay, eat in vs takeaway), his language.
- Risks: getting lost, not understanding, abandoning.
- **Kiosk scenario:** found the restaurant in a random street, intrigued by the storefront; enters, finds a kiosk, changes the language, discovers the concept. Needs a description of what each dish contains and kcal/protein quantities (as an option). After ordering and adding supplements, he must be guided to takeaway or on site and told explicitly where to pay. He eats in the restaurant.
- **Device scenario:** a QR code shown on the kiosk and on the storefront opens the smartphone web version without installing anything and in his language; he discovers dishes, descriptions, kcal and protein, composes his plate; if lost, a **chatbot** helps him choose by need ("lots of slow carbs and protein"); gets a QR code, scans it at the kiosk, the kiosk explains explicitly where to pay and pick up.

### 6.3 Dropped scenario

"Same customer during a rush" was a scenario of the Environment axis and was dropped.

## 7. Users axis: specification

### 7.1 Identified user groups

Retained: (a) young adults and working people; (b) tourists unfamiliar with pasta who cannot cook. Possible extra groups (not retained, listed to show the plasticity domain): families with children, seniors, people with disabilities (low vision, reduced mobility), nutrition-focused customers, groups ordering together.

### 7.2 Why these two personas

They are opposite on nearly every criterion: speed vs comprehension, known choice vs discovery, saved account vs guest, French vs Russian, tech-savvy vs not, time-constrained vs relaxed, stable basket vs large basket.

### 7.3 Comparison criteria (journey comparison table)

Criteria are tied to the three tasks and the three adaptation levels. Full table in `docs/tableau-comparatif-parcours.md`. Summary:

| Task | Criterion | Standard | Jérémy | Alexovitch |
|---|---|---|---|---|
| Home | Recognition | none | QR scan, known account | interaction signals |
| Home | Content | where do you eat, populars | "Your usual" first | language choice, 3-step concept |
| Choose | Entry point | categories | favourites, usual | guided path (Pasta › Sauce › Protein › Extras › Review) |
| Choose | Information | name, photo, price | name, price | simple description, **kcal and protein**, "slow carbs" |
| Order | Personalisation | standard options | prefilled options and cart | suggestions by need (XL, protein ×2) |
| Order | Upsell | generic | **one**, light | relevant to his need, no pressure |
| Pay | Method | free choice | saved card by default | card with illustrated instructions |
| Pay | Guidance | standard | minimal | explicit "where to pay", numbered steps, his language |
| Overall | Target time | medium | very short | long tolerated |
| Overall | Basket | moderate | maintained | high |

### 7.4 Dynamic recognition of a profile

- **Mode:** passive/dynamic personalisation. Start from a prototype profile ("standard"), refine during use. Jérémy: **explicit** recognition (account via QR). Alexovitch: guidance need inferred from behaviour. Language controls localisation.
- **Signals:** QR login and account; order history; chosen language; time before first tap; time between actions; time spent on a screen; back-and-forth between screens/products; missed or repeated taps; product/recipe modifications; simultaneity of choices; navigation pattern.
- **Proposed algorithm (thresholds are hypotheses):**
  1. Start in `standard`.
  2. Known account with at least 3 previous orders → `regular`.
  3. Compute a **guidance score** in [0, 1]: relative slowness 0,4; back-and-forth 0,3; missed taps 0,3; plus 0,1 when the language is not French (D5), capped at 1.
  4. Relative slowness = median delay over the last 4 actions greater than 2× the reference delay of the current screen.
  5. Enter `guided` mode at score ≥ 0,6; leave when the score stays < 0,3 (**hysteresis**) for a stability delay (hypothesis: 20 s).
  6. At the kiosk, offer help immediately on reaching the threshold and apply the guided UI only after acceptance. Preserve the current step and cart. The inferred mode applies at step boundaries.
- **Cautions:** do not mislabel someone who simply reads the menu (cross signals, relative threshold). Behavioural data is session-only and never linked to a person (GDPR).
- Details in `docs/adaptation-alexei-lenteur.md`.

### 7.5 Switching from standard to personalised UI

| From | Trigger | Transition | Return |
|---|---|---|---|
| Standard → regular (Jérémy) | QR scanned, regular account | Home reconfigures on the same skeleton: "Your usual" first, cart prefilled; about 300 ms animation, state preserved | "Modify" and "Compose" keep the full catalogue reachable |
| Standard → guided (Alexovitch) | Guidance score ≥ 0,6 | **Help prompt** ("Нужна помощь?": accept / call staff / decline); help elements appear progressively; larger buttons; descriptions and kcal visible | Decline, or score < 0,3: back to standard at the end of the step |

### 7.6 Adaptation matrices

**Regular (context variable: customer recognised as regular)**

| Task | Content | Presentation | Dialogue | Transition rule |
|---|---|---|---|---|
| Home | "Hello Jérémy", usual, favourites | big highlighted card | one touch to order | triggered by scan, no screen jump |
| Choose | favourites and populars | rail with "My favourites" first | no help questions | full catalogue always reachable |
| Order | prefilled cart | permanent cart unchanged | a single suggestion | suggestion dropped if ignored |
| Pay | saved card | one big choice | no guidance | "Other payment method" available |

**Guided (context variable: guidance score ≥ 0,6)**

| Task | Content | Presentation | Dialogue | Transition rule |
|---|---|---|---|---|
| Home | language, 3-step concept, kcal/protein announced | large buttons | guided path after acceptance | the concept can be shown after language selection |
| Choose | simple descriptions, kcal, protein | wide option rows with quantity steppers | numbered steps | next step at his own pace |
| Order | suggestions by need (XL, protein) | kcal/protein total always visible | confirmation at each step | no sales pressure |
| Pay | explicit "where to pay" | arrow and numbered steps | longer inactivity timeout | human help offered if blocked |

## 8. Devices axis: specification

### 8.1 Tasks per device (hypothesis to validate)

| Task | Smartphone | Kiosk |
|---|---|---|
| Choose products, compose plate | yes | yes (full journey if nothing prepared) |
| Descriptions, kcal, protein | yes | yes |
| Favourites and usual | yes | yes (if logged in) |
| On site vs takeaway | yes | yes |
| Language | yes | yes |
| Chatbot | **yes** | no (team decision of 2026-12-04) |
| Generate order QR code | **yes** | no |
| Scan QR code, retrieve order | no | **yes** |
| Review recap | yes (short) | **yes** (final) |
| Last-minute changes | yes, before finalisation | yes |
| **Pay** | **no** | **yes** |
| Start kitchen preparation | no | **yes** |
| Get order number | no | **yes** |

### 8.2 Device specifics and journey comparison

| Criterion | Smartphone | Kiosk |
|---|---|---|
| Nature | personal, mobile, small screen, one-handed, variable network | public, fixed, large touch screen, physical card reader, camera or QR reader |
| Place and time | anywhere, before arriving | in the restaurant, when finalising |
| Identification | account already logged in | QR code or order code |
| Layout | single column, one topic per screen, main button at the bottom | multi-zone skeleton: top bar, steps, rail, content, permanent cart, terminal strip |
| Touch targets | at least 44 px, thumb-friendly | at least 72 px; main buttons up to 110 px |
| Density | low | higher but structured |
| Input | keyboard, chatbot | touch, scan, order-code entry as fallback |
| Payment | none | card, mobile, cash |
| Session | short, interruptible | continuous, inactivity timeout |
| Language | web version without install, in the customer's language | language chosen on screen or carried over from the order |
| Accessibility | phone settings | dedicated accessibility button, large targets |
| Privacy | account data on a personal device | public screen: show nothing after the session |

### 8.3 Impacted standard UIs and new smartphone UIs

| Standard kiosk UI | Impact | Smartphone UI |
|---|---|---|
| Home | strong: no big home, no terminal | reduced home: greeting, on site/takeaway, usual |
| Menu | strong: no rail, no 2-column grid | single-column list |
| Compose | medium: rail replaced | steps one by one, one column |
| Payment | **removed** on phone | "Your order is ready" screen with QR code and code PL-4821 |
| Permanent cart | replaced | short recap, main button at the bottom |
| (new) | chatbot | chat screen with suggestion card |
| (new, kiosk) | order retrieved | kiosk screen after QR scan |

### 8.4 Dynamic detection of the device change

| Signal | Meaning | Reliability |
|---|---|---|
| viewport width, coarse pointer, user agent | smartphone vs kiosk | medium |
| kiosk identifier carried by the QR code shown on the kiosk | the scanning device is a smartphone in front of a given kiosk | high |
| order token presented to the kiosk (phone QR) | customer **moves** from phone to kiosk | high |
| device configured in kiosk mode | kiosk | high |
| account logged in then scan | same customer on two devices | high |
| order code typed | handover without phone (empty battery) | high |

The device change is detected when the kiosk **receives a valid order token** (scan or code entry). It is never inferred from screen size alone.

### 8.5 Handover protocol (smartphone → kiosk)

```mermaid
sequenceDiagram
    participant P as Smartphone
    participant S as Order server
    participant B as Kiosk
    P->>S: Save draft (items, mode, language, customer)
    S-->>P: Token + code PL-4821
    P->>P: Show QR code and code
    B->>P: Customer presents the QR code (scan) or types the code
    B->>S: Fetch draft with token
    S-->>B: Draft, language, customer
    B->>B: "Order retrieved" screen, prefilled cart
    B->>S: Payment validated, send to kitchen
```

Rules: nothing goes to the kitchen before payment; the draft carries items, options, mode, language and customer identity; the token is single-use and expires (hypothesis 30 min); an expired or already paid draft shows an explicit message and offers to restart; fallback by typing `PL-xxxx`; the language of the phone is kept; the kiosk skeleton does not change (only the "Order retrieved" banner and the prefilled cart).

**Two QR directions exist:** (1) kiosk → phone: QR shown on the kiosk/storefront; scanned by the phone to log in or open the web app (carries the kiosk id); (2) phone → kiosk: order QR shown on the phone; scanned by the kiosk.

### 8.6 Chatbot (point 6)

**Verdict: yes**, mainly on smartphone and for customers who do not know what to choose (Alexovitch).

| Question | Answer |
|---|---|
| Where | smartphone only (team decision of 2026-12-04); the kiosk offers the "?" help and "call staff" instead |
| For whom | Alexovitch (translation, choice by need: slow carbs, protein); Jérémy does not need it |
| Functions | suggest a dish from a need, show kcal and protein, answer ingredient questions, add to cart, **call staff** |
| Limits | no payment in chat; only real catalogue products; no medical advice |
| Simple implementation | rule-based flows (question tree, filters by kcal and protein) |
| AI implementation | language model constrained by the catalogue (function calling, structured outputs), automatic translation |
| Risks | invented answers, nonexistent products, personal data in messages |
| Mitigations | answers limited to the catalogue, minimal logging, human handover |

## 9. Composition of adaptations

User and device adaptations are active at the same time.

| | Smartphone | Kiosk |
|---|---|---|
| **Jérémy** | phone layout + regular content: usual first, no payment, QR code | kiosk layout + regular: scan, order retrieved, express payment |
| **Alexovitch** | phone layout + guided: language, descriptions, kcal/protein, chatbot | kiosk layout + guided: numbered steps, help offer, "where to pay" |

**Priority and conflict resolution:**
1. Accessibility and language override everything.
2. The **device** decides the **layout** (zones, sizes, where payment lives).
3. The **user** decides **content and dialogue** (what is shown, questions asked, suggestions).
4. Extended inactivity timeouts apply to the kiosk only (public screen).
5. If a rush mode were ever added: queue fluidity would beat upselling (out of scope).

## 10. Adaptation rules (catalogue)

Thresholds are configuration, not constants in components. Each rule traces back to a row of a matrix.

| ID | Condition | Action | Level |
|---|---|---|---|
| RU1 | known account with at least 3 orders | regular profile: usual first, prefilled cart | content |
| RU2 | regular profile | one suggestion, saved card default (no express journey since 2026-11-30, see 19.6 D6) | dialogue |
| RU3 | language ≠ French | translated UI; concept introduction | content |
| RU4 | guidance score ≥ 0,6 | offer help in a modal on the kiosk; apply guidance after acceptance | dialogue |
| RU5 | guided mode | descriptions, kcal, protein visible; larger buttons; one topic per screen | content, presentation |
| RU6 | guided mode on kiosk | longer inactivity timeout (60 s → 120 s, with or without a cart) with a 20 s warning before reset | dialogue |
| RU7 | guided mode | upsell tied to the need (XL, protein), no pressure | content |
| RU8 | score < 0,3 or help declined | back to standard at the end of the step | dialogue |
| RD1 | narrow touch device outside kiosk mode | smartphone layout | presentation |
| RD2 | smartphone | no payment; generate token, QR code, code | dialogue |
| RD3 | kiosk receives a valid token | "Order retrieved" screen, cart and language carried over | content, dialogue |
| RD4 | phone unavailable | type the order code at the kiosk | dialogue |
| RD5 | draft expired or already paid | explicit message, offer to restart | content |
| RD6 | guided profile or help requested on smartphone | offer the chatbot; "call staff" on kiosk | dialogue |
| RU-pace-offer | fast clean gestures on the kiosk | offer the hurried mode | dialogue |
| RU-pace-express | hurried mode accepted | shorter journey, at most one suggestion | dialogue |
| RU-group-offer | accompanied customer on the kiosk | offer the duo deal instead of the drink suggestion | content |
| RA1 | high contrast requested | high contrast, highest priority | presentation |

All adaptations must: preserve state, animate for about 300 ms, keep skeleton and critical buttons in place, be reversible, use configurable thresholds.

## 11. UI design specification

### 11.1 Design direction

- The kiosk must look like a **real kiosk used today** (portrait, multi-zone, permanent cart, physical terminal cue) and be **clearly different** from the smartphone UI (single column, bottom CTA). This was explicit user feedback after a first version that looked like a phone.
- Reuse as many components as possible between kiosk and smartphone: shared tokens and base components; layouts differ.
- The prototype uses no design system (none available in the account): its own look.

### 11.2 Design tokens

| Token | Value |
|---|---|
| ink | `#1C1B1A` |
| ink2 | `#2C2A28` |
| muted | `#5B5650` |
| bg | `#F1EEE9` |
| line | `#DDD7CF` |
| red (primary) | `#C8321B`; red-soft `#FCE9E4` |
| green (success, nutrition, connected) | `#1F6B43`; green-soft `#E1F1E7` |
| accent (food art) | `#E9B44C`, `#FFF1D6` |
| Font | Manrope 500 to 800 (Cyrillic supported) |

Contrast (manual estimates, to confirm with a tool): red on white ≈ 5,3:1; green on white ≈ 6,5:1; muted on white ≈ 7:1.

### 11.3 Kiosk skeleton (810×1440, portrait)

| Zone | Size | Content |
|---|---|---|
| Top bar | 112 px, dark | logo; language button, accessibility button, help button (or green "✓ Jérémy M." badge) |
| Step indicator | 72 px | 1 Choose › 2 Order › 3 Pay (done steps green, active red) |
| Rail | 196 px wide | categories (Composer, Populaires, Boissons, Desserts, Menus) or composition steps; each item 144 px high |
| Content | remaining | 2-column grid of tiles (300 px high) or option rows |
| Cart dock | 232 px on every screen (`--k-dock`) | compact bar: item count (live `status`, brief bump on change), total, `Annuler`/`Retour`, `Payer`/`Suivant`; no order lines while choosing, the full list is on the pay screen (L29); border-top 5 px |
| Terminal strip | 84 px | card-reader slot + text; **green** on payment screens |

Touch targets on the kiosk: tools 72 px; main buttons 100 to 110 px; quantity buttons 62 to 72 px; language buttons 64 to 172 px.

### 11.4 Smartphone skeleton (390×844)

Top bar 64 px (logo, connected badge or language); body with single column; bottom bar with the main button (56 px high). The chat screen has chat bubbles, suggestion card, quick-reply chips, input with 52 px controls.

### 11.5 Screen inventory and flow map

This inventory describes the **design canvas and the standalone prototype**, not the application routes (see `apps/web/src/App.tsx`). File names are the Claude Design artboard names; the standalone HTML uses the same names as anchors.

| Group | Screen (file stem) | Links to |
|---|---|---|
| Standard | **Choix de la langue** (`kiosk-language`): shared kiosk entry screen with flags and native language names; French and Russian are navigable in the standalone HTML | `Main` (French); `alexei-2-concept` (Russian); previous screen if invoked from the globe and the language is kept |
| Standard | **Accueil** (`Main`): hero, "where do you eat", QR login | `standard-menu` (Sur place, À emporter); `jeremy-1-accueil` (QR); `kiosk-language` (globe) |
| Standard | **Menu** (`standard-menu`): rail + populaires + "Composer" tile, cart dock | `standard-2-composer`; `standard-3-paiement` (Payer); `Main` (Annuler) |
| Standard | **Composer** (`standard-2-composer`): rail steps Pâtes/Sauce/Garnitures/Extras; step 1 shown | `standard-menu` (Retour) |
| Standard | **Paiement** (`standard-3-paiement`): order line + stepper, drink suggestion, payment methods, checkout dock, green terminal strip | `standard-menu` (Retour) |
| Jérémy | **Accueil reconnu** (`jeremy-1-accueil`): "Votre habituelle" card, populars, prefilled cart | `jeremy-favorites`; `jeremy-2-paiement`; `standard-2-composer` (Modifier) |
| Jérémy | **Mes favoris** (`jeremy-favorites`, standalone HTML): dishes ranked by order frequency and recent demo orders by date | `jeremy-2-paiement` (Recommander with the selected dish); `jeremy-1-accueil` |
| Jérémy | **Paiement express** (`jeremy-2-paiement`): one line, one drink suggestion, saved card •••• 4242 | `jeremy-1-accueil` (Retour); `standard-3-paiement` (autre moyen) |
| Alexovitch | **Concept** (`alexei-2-concept`): welcome and 3 steps, kcal/protein note | `kiosk-language`; `alexei-3-composer` |
| Alexovitch | **Composition guidée** (`alexei-3-composer`): steps rail with done marks, protein options with quantity, nutrition bar, help prompt, dock 17,00 € | `alexei-2-concept`; `alexei-4-paiement` |
| Alexovitch | **Récapitulatif et où payer** (`alexei-4-paiement`): eat-in/takeaway, lines, 1 378 kcal / 110 g, "pay on the terminal below", 18,00 € | `alexei-3-composer` |
| Smartphone | **Jérémy prépare** (`phone-1-jeremy`): greeting, on site/takeaway, usual card, populars | `phone-2-jeremy-qr` |
| Smartphone | **QR de commande** (`phone-2-jeremy-qr`): recap, QR, PL-4821, "pay at the kiosk" | `kiosk-retrouver-commande` (tap QR); `phone-1-jeremy` |
| Smartphone | **Alexovitch et chatbot** (`phone-3-alexei-chatbot`), in Russian | none |
| Kiosk | **Commande retrouvée** (`kiosk-retrouver-commande`): banner "order PL-4821 retrieved", recap, saved card, code entry fallback | `Main` (Retour) |

Prototype affordances: "Prototype: touch to simulate the scan" labels mark QR hot spots. Static selections do not change on click.

### 11.6 Russian copy (Alexovitch screens)

UI strings are written in Russian by the assistant and **should be reviewed by a native speaker**: "Выберите язык" (choose language), "Продолжить"/"Далее"/"Назад"/"Начать" (continue/next/back/start), "Выбор · Заказ · Оплата" (Choose · Order · Pay), "Нужна помощь?" (need help?), "Да, подсказки" (yes, hints), "Позвать сотрудника" (call staff), "Оплатить" (pay), "Итого" (total), "ккал", "г белка".

### 11.7 Component inventory (React)

| Component | Role | Used by |
|---|---|---|
| `KioskLayout` | skeleton: TopBar, StepIndicator, middle zone, CartDock, TerminalStrip | all kiosk screens |
| `Button` | variants primary, secondary, danger; 100 px on kiosk, 56 px on phone | kiosk + phone |
| `TopBar`, `ToolButton` | logo; language, accessibility, help; connected-customer badge | kiosk |
| `StepIndicator` | Choose › Order › Pay with done/active/todo | kiosk |
| `CategoryRail`, `RailItem` | categories **and** composition steps (`items`, `activeId`, `doneIds`) | kiosk |
| `ProductTile` | visual, name, description, price, + button; `selected`, dashed variant | kiosk |
| `OptionRow`, `QtyStepper`, `NutritionBadge` | guided choice with quantity and kcal/protein | kiosk (Alexovitch) |
| `CartDock` | compact action bar (count + total + critical buttons); `checkout` variant | kiosk |
| `TerminalStrip` | card-reader reminder; `active` variant | kiosk |
| `LanguageGrid` | language buttons with codes | kiosk + phone |
| `HelpPrompt` | adaptive help offer (accept / call staff / decline) | kiosk |
| `QrCode`, `OrderCodeInput` | QR display and code entry | kiosk + phone |
| `ChatPanel`, `SuggestionCard` | chatbot UI | phone |
| `ProductPhoto` | licensed WebP product photo (22 products) | kiosk + phone |
| `NutritionToggle`, `DietaryControls`, `DietaryNotice` | kcal/protein switch, protein mode, dietary filters and warnings | kiosk + phone |

The component sheet is also in the Claude Design canvas ("Composants React").

## 12. Technical architecture (React + Vite)

**Decided (2026-11-23):** React 19 + Vite, **TypeScript (strict) everywhere**, npm workspaces monorepo, Node API with **Fastify** (light, structured logging with redaction, `inject()` for route tests), **zod** for validation (schemas in `packages/shared`), **Vitest** (+ Testing Library) for tests, plain CSS with design tokens (CSS variables in one file), hand-written i18n dictionaries (fr, en, ru), `qrcode.react` for QR rendering, React Router for `/kiosk/*` and `/m/*`. **No database yet**: repositories are interfaces in the domain, with in-memory implementations loaded from seed files; only `composition-root.ts` knows the implementations. Human-facing detail: `docs/architecture.md`, `docs/migration-base-de-donnees.md`, `docs/api.md`.

### 12.1 Target layout

```
PastaLaVista/
├── AGENTS.md  CLAUDE.md  context.md     # AI-facing (English)
├── README.md  docs/                     # human-facing (French)
├── subject_definition/                  # instructors' PDFs, read-only
├── prototypes/                          # standalone HTML prototype (visual reference)
├── packages/shared/                     # DTO types, zod schemas, pricing/nutrition, adaptation rule schema
├── apps/api/src/{config,domain,infrastructure,chat,http}/ + composition-root.ts
└── apps/web/src/{ui,sensing,usermodel,adaptation,suggestion,domain,state,services,i18n,shared,mock,dev}/
```

Rules: dependencies point inward (`ui` -> `adaptation`/`suggestion`/`domain`/`state`/`services` -> `shared`, and `adaptation` -> `usermodel` -> `sensing` -> `shared`); `usermodel` is never sent to the API; `domain` knows nothing about UI, adaptation or suggestion; the standard UI works with the engine disabled; adaptation rules are **data**; detection, decision and rendering are separate; mocks and the debug panel live in `dev/`, never in production paths. On the API side: `http` -> `domain/services` -> `domain/ports` <- `infrastructure/memory`.

### 12.2 Domain model

Types and DTOs live in `packages/shared` (`order.ts`, `catalog.ts`, `api.ts`); entities in `apps/api/src/domain/entities`. All entities are flat, table-like: opaque string ids, foreign keys by id, money as integer cents, ISO dates, string-union statuses.

```ts
type OrderMode = "dine-in" | "takeaway";
type DraftStatus = "draft" | "retrieved" | "paid" | "sent-to-kitchen" | "expired";
type OrderLine = { id: string; productId: string; quantity: number; extraXl: boolean; options: { productId: string; quantity: number }[] };
// OrderDraft: id, code "PL-xxxx", token (single use), status, origin "smartphone"|"kiosk", mode, locale, customerId, kioskId, lines, expiresAt ...
```

Pricing and nutrition are one pure function shared by web and API (`computeTotals`). Reference orders of section 5 are unit-tested (11,00 EUR; 10,00 EUR; 17,00 EUR / 1 300 kcal / 104 g; 18,00 EUR / 1 378 kcal / 110 g).

**Order lifecycle (implemented):** a smartphone draft is `draft` with a single-use token + code; the kiosk retrieves it (`retrieved`, bound to that kiosk; the same kiosk may re-read it, another kiosk is refused); only the kiosk that holds it can pay (`paid`); the kitchen ticket is created only after the payment record exists (`sent-to-kitchen`). A draft created at the kiosk is directly `retrieved`. Draft TTL is configurable (`DRAFT_TTL_MINUTES`, default 30), sliding while the phone edits. Explicit errors: `DRAFT_EXPIRED`, `DRAFT_ALREADY_PAID`, `DRAFT_ALREADY_RETRIEVED`, `DRAFT_NOT_RETRIEVED`.

### 12.3 Sensing, user model and context

`sensing/` captures interaction events and presence (memory only, never sent or logged). `usermodel/` derives independent facets (`identity`, `pace`, `guidance`, `language`, `nutrition`, `dietary`, `affinities`, `party`), each with `source`, `confidence`, `evidence`, `since`; arbitration is explicit > account > inferred > default. `Context` (`adaptation/context`) = `{ user, device, language, customerId, customerOrderCount, signals, guidanceScore, guidanceMode, helpAnswer, helpRequested, highContrast, requested, handoverReceived, draftProblem }`. `guidanceScore` = 0,4 relative slowness (against per-screen KLM references) + 0,3 back-and-forth + 0,3 missed taps + 0,1 outside French, capped at 1; `guidanceMode` enters at 0,6 and leaves when strictly < 0,3 for 20 s. Device detection (`detectDevice`): dev override > kiosk mode configured > kiosk id in the URL (a QR scan means smartphone) > explicit route > touch AND narrow; screen size alone never decides.

### 12.4 Engine, rules and suggestions

`AdaptationEngine.decide(context): UiConfig` (+ optional `explain`) behind an interface; `StaticRulesEngine` applies rules sorted by ascending priority over the standard `UiConfig` (last wins). Rules are DATA (`rules.data.ts`, plus the requested-setting rules of `requestedSettings.data.ts`): `{ id, summary, levels, axis, priority, when, patch }`, `when` is a declarative tree (`all`/`any`/`not`/`fact op value`), values may be `{ threshold: "path" }` references into `thresholds.config.ts`. Schema in `packages/shared/src/adaptation.ts`. Priorities: accessibility 1000 (RA1) > language 900 (RU3) > device 500 (RD1-RD6) > requested display settings 370-371 (RQ-*) > explicit nutrition choices 355-360 (RU-nutrition-explicit, RU-nutrition-dismissed, RU-dietary-used) > accepted help 350 (RU5-RU7) and guided suggestions 350 (RU-suggest-guided) > accepted hurried mode 340 (RU-pace-express) > account 300 (RU1, RU2, RU-suggest-usual) > RU8 250 > group offer and group suggestions 210 (RU-suggest-group) > nutrition for a guided non-French customer 205 > inferred offers 200 (RU4, RU-pace-offer, RU-nutrition-affinity, RU-dietary-gluten-free, RU-suggest-protein, RU-suggest-tendency). Every key written by several rules is declared in `rules/keyResolutions.ts` and checked by `validateRules`, which also enforces key ownership per axis (the device decides `layout`). Differences from the catalogue of section 10: see `docs/architecture.md` section 9. `suggestion/` is the single suggestion engine (L34): per placement (`for-you`, `after-add`, `checkout`), candidates come from data rules (`rules/suggestions.data.ts`, ids `SG-*`), then mandatory dietary filters, cart and session-refusal filters, per-rule caps, an interchangeable ranker, then the placement policy (tiles for "Pour vous"; one block elsewhere; one suggestion in hurried mode; the duo offer replaces any other). Screens call it only through `ui/hooks/useSuggestions`. Since L35 suggestion rules belong to strategies, one per user-model facet (standard always on; hurried, guided, regular, group, protein, tendency in priority order); `RU-suggest-*` rules turn them on through `UiConfig.content.suggest*` flags, and a placement's cap is the lowest of the active strategies.

Stage 2 (L22): `VITE_ADAPTATION_ENGINE=ai` or the dev panel switches to a logistic difficulty model with guards outside the model (no help on slowness or language alone, weights learned on SIMULATED sessions) and a UI generator that only ADDS assistance on top of the rules output, validated by `uiConfigSchema` with fallback to rules. Rules stay the default. Replay and comparison: `apps/web/src/dev/replay/`, `npm run ai:report -w @pastalavista/web`; never present those figures as measured on users.

### 12.5 State and transitions

Requested display settings (L36, `#74`) are one model (`SessionState.display`): closed zod list in `packages/shared/src/displaySettings.ts` (`highContrast`, `density`, `journey: guided`, `showDescriptions`, `showNutrition`, `language`, plus `textScale` and `theme` since L37 `#75`), origin `explicit` or `accepted` (inferred then accepted; explicit wins), apply / cancel (back to the previous value) / refuse (no more guesses for the session), reset with the session. The contrast button and the kcal switch write into it; a language request is mirrored into `SessionState.language`, and picking a language on screen replaces it. On screen, the only client-facing way in is the phone assistant (L38 `#76`): `/chat` returns an optional `settings` field (`explicit` or `inferred`, validated by `chatSettingsSchema` on both sides, ignored as a whole if malformed), recognised from the data in `apps/api/src/chat/setting-phrases.ts`; `ChatPanel` applies explicit requests with an undo, and only proposes inferred ones. The dev panel simulates the rest. Text size and theme are accessibility settings (`RQ-text-large`, `RQ-theme-dark`): sizes are tokens in `tokens.css` scaled by `--text-scale` / `--title-scale`, the dark theme only redefines the colour tokens, and no rule ever infers them.

Session state (cart, in-progress plate and step, help answer, customer) lives above the adaptive UI (`state/SessionProvider`, pure reducer in `domain/session`). `AdaptationProvider` applies explicit facts immediately and commits the behaviour-inferred guided mode at step boundaries (`useStepBoundary`). The kiosk can offer help immediately based on the score. Accepting the offer applies the guided UI on the current screen. Transitions are CSS (300 ms ease-in-out via `--adapt-transition`, disabled under `prefers-reduced-motion`); screens never remount on a profile change. The kiosk skeleton (`KioskLayout`: top bar, steps, rail, content, dock, terminal) never changes. The dev panel (`apps/web/src/dev`, lazy-loaded only when `DEV_TOOLS_ENABLED`) forces persona/device and simulates slow, hesitant, mis-tapping behaviour; its clicks are ignored by the signal collector (`data-dev-tools`).

### 12.6 API (`/api/v1`, Fastify)

Catalogue (categories, products with nutrition, allergens and diet tags, compositions), mock auth + kiosk QR login sessions, customer favorites, order drafts (create/update/retrieve by token, code or account; plate in progress; duo offer priced by the API), simulated payment (kiosk only), kitchen queue, rule-based chat behind `ChatEngine` (needs, menu, allergens, gluten-free/vegetarian, calories, payment, display settings, call staff; it reads the menu through the MCP `list_products` tool via the `MenuSource` port, only when needed; allergen answers come from the catalogue only and never claim a product is safe; « add the first one » / « remove the drink » rely on a random conversation id and a RAM-only, 10-minute, size-bounded memory holding the last suggestions and draft reference, never messages; the web cart stays the reference and the customer confirms, while `keepDraft` clients get a server draft through the MCP order tools), MCP server on `/mcp` (menu and order drafts, no payment, localhost only, outside the REST prefix), minimal synchronous ACP agent under `/acp` (`pastalavista-assistant`, locale from `Accept-Language`, `session_id` mapped to the conversation memory), health. The replayable demo (chat settings, MCP order, kiosk retrieval, ACP) is `apps/api/test/scenario-mcp-acp.test.ts` and the last MCP/ACP section of `docs/api.md`; known limits: no authentication on `/mcp` and `/acp` (localhost only), rule-based understanding, no topping-only removal, agent drafts shown at the kiosk as prepared on the customer's phone. Consistent error format `{ error: { code, message, details? } }`, zod validation, CORS for the Vite dev server, logs without personal data. Full reference: `docs/api.md`. Database migration plan: `docs/migration-base-de-donnees.md` (repository ports, in-memory implementations, contract tests, only `composition-root.ts` knows the implementations).

## 13. Stage 2: adaptation engine and AI

**Solution 1 — static rules engine (implemented):** rules as data, thresholds in config, debug panel with before/after comparisons and evidence.

**Solution 2 is not implemented.** The plan is `docs/conception/10-plan-ia.md`; the team has not validated it, and whether its techniques count as AI must be asked to the instructors (issue #28).

**Initial sketch of solution 2 — multi-level AI** (the plan above supersedes it):

| Level | Role | Technique |
|---|---|---|
| Context identification | estimate profile and guidance need from interactions | classifier on interaction features (delays, back-and-forth, missed taps), calibrated on simulated sessions |
| Dialogue | chatbot ordering, translation | language model constrained by the catalogue (structured outputs, function calling) |
| UI generation | choose and compose UI variants | generate a **UI description (JSON)** limited to the component library, validated by continuity and accessibility rules |

Evaluation: ordering time, abandonment rate, tap errors, average basket, satisfaction, false help triggers. Keep both solutions behind the same `AdaptationEngine` interface so they are interchangeable.

## 14. Quality: continuity, accessibility, privacy, testing

- **Continuity checklist:** state preserved; transitions about 300 ms, no flicker; significant and stable changes only, with hysteresis; same skeleton and critical buttons in place; reconfigure rather than change screens; every adaptation reversible.
- **Accessibility (minimum bar):** WCAG AA contrast (4,5:1 text, 3:1 large text and UI parts); touch targets at least 44×44 px (kiosk 72 px and more); never rely on colour alone; visible focus; real `button`/`a`/`input` elements; `aria-label` on icon-only buttons; adapted variants never degrade accessibility.
- **Privacy (GDPR):** minimal profiling, transparent, session-only behavioural data, no sensitive data stored without need; the account holds history and saved payment method; kiosk shows nothing after the session; tokens single-use and expiring.
- **Testing:** unit-test rules and detection (including hysteresis and combined cases user × device); component tests for variants; end-to-end of the handover flow with mocks.

## 15. Repository map and artefacts

| Path | Content |
|---|---|
| `AGENTS.md`, `CLAUDE.md` | agent rules (English) |
| `context.md` | this file |
| `README.md` | French run instructions, demo scenarios, scripts |
| `subject_definition/` | `SujetAdaptation2627VF.pdf`, `IHMAdaptativesCours1-20262027.pdf` |
| `docs/axe-utilisateurs.md` | Users axis text (French) |
| `docs/axe-dispositifs.md` | Devices axis text (French) |
| `docs/tableau-comparatif-parcours.md` | journey comparison table (French; older study, with a note listing what differs from the application) |
| `docs/adaptation-alexei-lenteur.md` | detecting and adapting to slowness (French) |
| `docs/requirements-prototype.md` | instructors' prototype requirements (French) |
| `docs/reponse-sujet-adaptation.md` | point-by-point answer to the subject (French) |
| `docs/axe-dispositifs.pdf` | PDF added by the user (not authored by the assistant) |
| `prototypes/pastalavista-prototype-hifi.html` | standalone navigable prototype based on the canvas, with interactive help and a mock favourites screen |
| `apps/web`, `apps/api`, `packages/shared` | the implementation (React + Vite, Fastify, shared types and schemas) |
| `docs/architecture.md`, `docs/api.md`, `docs/migration-base-de-donnees.md` | technical docs (French) |
| `docs/conception/` | consolidated design, status per work package, stage 2 plan (French) |
| `docs/benchmark-bornes.md` | benchmark of real ordering flows (Burger King, KFC) and kiosk guidelines, with a recommendation per work package L26-L35 (French) |
| `docs/verification-visuelle.md` | screens checked in a browser, fixed defects, what is not verified (French) |
| Claude Design canvas | https://claude.ai/artifact/56Pd41hKfBxiUmm6gVZE4W (private; 14 screens + "Composants React" sheet; Share › Export for PDF/PNG) |

The standalone HTML started as a canvas export and includes local interaction demos. Preserve these demos when updating the export. In the application, the kiosk variants share one set of React screens driven by `UiConfig` (Home, Menu, Compose, Pay, Language, Concept, Retrieve, Done).

## 16. Glossary (FR/EN)

| FR | EN |
|---|---|
| borne | kiosk (self-order terminal) |
| panier moyen | average basket |
| vente additionnelle | upselling |
| persona / groupe d'utilisateurs | persona / user group |
| matrice d'adaptation | adaptation matrix |
| contexte d'usage | context of use (user, platform, environment) |
| dispositif | device |
| passage de relais | handover |
| habitué | regular customer |
| plasticité | plasticity |
| IHM | UI (human–machine interface) |
| sur place / à emporter | dine-in / takeaway |
| rush | peak of attendance (out of scope) |
| score de guidage | guidance score |
| hystérésis | hysteresis (different enter/exit thresholds) |

## 17. Open questions, risks, assumptions

**Open questions (ask the team, do not decide silently):**
- (Resolved 2026-11-23: TypeScript, plain CSS tokens, Vitest.)
- Final split of tasks between smartphone and kiosk (assumed: no payment on phone).
- Handover mechanism details (QR, code, account, NFC) and token lifetime.
- (Resolved 2026-12-04: the chatbot stays on the smartphone only.)
- Native review of the Russian strings added after issue #29 was closed.
- Group name and Slack channel.
- Stage 2: validate the plan, and ask the instructors whether logistic regression and optimisation-based UI generation count as AI.
- D3 (accompanied customer under the Users axis): not confirmed by the instructors.
- Webcam presence: never tried with a real webcam; MediaPipe tries to send metrics, blocked only by the CSP `connect-src` (issue #17).
- Show the photo credits in the application or not.
- Whether `docs/tableau-comparatif-parcours.md` should be rewritten rather than only annotated.

- The kiosk QR reader is simulated (no camera): dev button + typed `PL-xxxx`. A real scanner would open the URL `/kiosk/retrieve?token=...` carried by the phone QR code.
- Persistence: none yet (in-memory); see `docs/migration-base-de-donnees.md`.

**Assumptions to validate:** all thresholds and weights (3 orders for "regular", score 0,6/0,3, 2× slowness, 20 s stability, 30 min token, 60 s → 120 s timeout and 20 s warning); all menu data; the QR code on the storefront; saved card and account features.

**Risks:** over-adapting and losing the user (mitigated by hysteresis, step-boundary switches, reversibility); mislabelling a slow reader; privacy of behavioural data; inventing chatbot answers; divergence between the canvas, the HTML export and the React code.

## 18. Do and don't for AI agents

**Do:** read this file and the relevant code first; keep the standard UI working without adaptation; express adaptation as data; reuse components; write docs for humans in French and AI files in English; verify and report honestly; ask on open questions.

**Don't:** add an AI co-author; push or commit on `main`; build the Environment axis; hard-code thresholds in components; invent menu items as if real; modify `subject_definition/`; add unrequested features, dependencies or documentation; present assumptions as facts.

## 19. Team notes of 2026-11-30 and consolidated design

### 19.1 Where the design lives

`docs/conception/` (French) is the consolidated entry point: `README.md` (index and status of older docs), `01-contexte` (current state and code gaps E1-E13), `02-adaptations` (user-model dimensions, adaptation sheets A01-A17, compositions), `03-detection` (signals, identification delays, KLM/GOMS, inference limits), `04-parcours` (phone to kiosk), `05-alimentation` (nutrition, allergens, diets), `06-camera-vie-privee`, `07-architecture` (target architecture and migration), `08-soutenance` (before/after, oral), `09-reste-a-faire` (note coverage N01-N26, open decisions D1-D11, work packages L01-L24).

**Status at 2026-12-02:** work packages L01-L10, L12-L16, L18, L19, L21 and L23 are merged and their issues closed; L20 is the documentation refresh (#26). Still open: L11 (#17, merged but never tried with a real webcam), L17 (#23, partly implemented, assigned to a team member: do not take it over without asking), L22 (#28: minimal AI version L22a-L22d on branch `feat/ai-adaptation`, off by default, pull request left open until the team validates the plan and the instructors answer), L24 (#30, defence preparation). Decisions D1-D11 were made by the team on 2026-11-30 (19.6); thresholds remain hypotheses and D3 awaits the instructors.

### 19.2 Team notes (translated; the user's own requests)

- Gluten-free option; whole-wheat pasta; favourites list; flags for languages; more adaptations for the regular customer.
- How long does identification take? Signals: time before first tap, mean time between actions, time on one screen, back-and-forth between screens or products, missed or repeated taps, non-French language, no scanned QR (guest). **Use KLM** and compare with GOMS-KLM.
- Besides calories: allergens and dietary regime.
- Discover user information without being told and adapt interactions dynamically and passively (interests, specific needs); asking the user is also allowed.
- No click and collect.
- Adapt an order started on the phone; make validating a pre-prepared order very easy; do not confuse Jérémy's **in-progress order** with **re-ordering a past order**.
- Pictures for flags and every dish.
- Camera looking at the customer's face to recommend meals.
- Track time per screen (is scrolling hesitation?), errors and back navigation, up-and-down scrolling without leaving the page; time spent on a section to suggest dishes by presumed diet (veggie, carnivore and beef/creatine, halal, poultry, gluten/lactose/egg/soy free); error detection.
- Use the webcam to tell whether the customer is accompanied, then subtly (without saying so) propose multi-dish offers, e.g. 2 mains and 2 drinks cheaper than separately.
- Refactor the app and the suggestion system around the user.
- For the oral: why each adaptation exists; before/after (standard vs hurried, standard vs logged in, standard vs protein information, etc.); present clearly each adaptation's role and need, never mixing up **logged in** and **in a hurry**.
- All food shows kcal and protein on a toggle, also offered from the "?" button.

### 19.3 Key proposals (see the French docs for detail)

- Replace the single `UiConfig.profile` notion as the description of a customer with **independent facets**: identity, pace, guidance, language, nutrition display, dietary filters, affinities, party, plus device, order state and accessibility. Each facet has a source (`explicit` > `account` > `inferred` > `default`), a confidence and evidence.
- Target front layers: `sensing/`, `usermodel/`, `adaptation/`, `suggestion/`.
- Never infer health or religious information (allergens, gluten, lactose, halal); explicit filters only. A session-only veggie/meat tendency is allowed for suggestions (D4, safeguards in `03-detection.md` section 6). No face analysis for recommendations (D1). Presence detection only as an on-device, announced, optional head-count with a button fallback (D2, D3).
- KLM gives an expert error-free baseline, not a novice classifier. Touch timings are unverified hypotheses (choice tap 2.65 s, anticipated confirmation 1.30 s).

### 19.4 Code gaps found on 2026-11-30

E1 and E2 are kept on purpose (D11: slowness alone never triggers help; waiting before the first tap changes nothing). E3 (time on a screen) is still measured but not used in any decision. E4 to E12 are fixed. E13 is fixed (L26, #52): the kiosk warns after 60 s without interaction (120 s in guided mode), with or without a cart, then resets after a 20 s warning; "Je suis là" restarts the full delay and a later warning starts again from 20 s; a profile or cart change during the warning never shortens it. Details: `docs/conception/01-contexte.md`, section 5.

### 19.5 Corrections to earlier sections

Sections 11.5 and 11.7 partly describe the design artefacts. In the application: `/kiosk` is the attract and home screen (L28): FR/EN/RU flags that switch the language at once, the eat-in or takeaway choice and QR login; the concept follows the eat-in choice when the language is not French (RU3); `/kiosk/language` is only the mid-order language change from the top bar, and `/kiosk/home` no longer exists; favorites exist on both devices (`/kiosk/favorites`, `/m/favorites`), with dishes chosen by the customer and past orders; the kiosk "?" opens contextual help topics; product art is `ProductPhoto` with 22 licensed WebP photos. Screens were checked in headless Chrome on 2026-12-01 and 2026-12-02 (`docs/verification-visuelle.md`), not on a real kiosk or phone.

### 19.6 Team decisions (2026-11-30)

| ID | Decision |
|---|---|
| D1 | No face analysis to recommend meals |
| D2 | Presence: **revised 2026-12-03 (L33)**: inferred from the cart (2 dishes or more, hysteresis `partyFromCart`), on both devices; on the kiosk, the on-device webcam head-count stays optional, announced and **off by default** (team decision 2026-12-03). Cart and camera combine (a group seen by either wins over "alone"). No "Are you several?" question any more |
| D3 | Present the accompanied customer under the Users axis; the 2026-12-02 feedback points that way (party inferred from the cart), explicit confirmation by the instructors still pending |
| D4 | Infer product affinities and a veggie or meat tendency: suggestions only, never a filter, nothing hidden, no label on screen, session only. Never halal, allergies, gluten, lactose or veganism |
| D5 | Non-French language adds a small bonus to the guidance score (0.1, hypothesis). It must stay below 0.2 to respect D11. Supersedes the 2026-11-26 decision. Implemented |
| D6 | Fast gestures make the kiosk **offer** the hurried mode; it applies only after acceptance. Regulars are no longer put in express automatically |
| D7 | Duo offer: 10 % off 2 mains + 2 drinks, price computed by the API |
| D8 | No click and collect: nothing remote; payment and kitchen launch at the kiosk only, no pickup time |
| D9 | Products excluded by a dietary filter stay visible and flagged; adding needs confirmation; never suggested |
| D10 | Add one gluten-free pasta to the mock menu, with photo and "may contain" information (photo download needs the user's approval) |
| D11 | Slowness alone never triggers the help offer; at least one back or missed tap is also required |

Where they conflict, these decisions **supersede** sections 7.4 and 7.5 (guidance score, regular journey) and rules RU2 and RU4 of section 10. The code on `main` applies them, except for the remaining gaps of the hurried journey (issue #23).

## 20. Feedback of 2026-12-02 and kiosk benchmark (work packages L25-L35)

### 20.1 The reviewer's principle

A human reviewer (probably an instructor) tested the app on 2026-12-02 (raw notes: `../Feedbacks_2_12.txt`, outside the repo). The key message: **the course is about the machine adapting to its user, so suggestions must carry most of the adaptations.** A control shown to everyone (nutrition toggles, dietary filter panel, "Vous êtes plusieurs ?" button, language-first screen) is a feature, not an adaptation. When in doubt, prefer: detect silently, then change what is suggested or shown; keep a discreet explicit entry point for safety-critical information (allergens).

Work packages created from it (issue number = lot number + 26): L25 #51 kiosk dialogs contained in the scaled frame; L26 #52 inactivity 60 s and countdown reset; L27 #53 benchmark (this section); L28 #54 attract screen with language flags; L29 #55 compact cart bar, full order only at review; L30 #56 kiosk/phone parity; L31 #57 desserts; L32 #58 nutrition/protein/dietary controls shown by profile; L33 #59 party detected from the cart, no question; L34 #60 "Pour vous" tab and single suggestion engine; L35 #61 one suggestion strategy per user-model facet. Suggested order: #51 #52 #57, then #54 #59 #55 #58 #56, then #60 #61. Do not touch #23 (L17).

**Kiosk/phone parity (L30, 2026-12-04):** both devices list menu categories through `menuCategories(catalog)` (`domain/catalog`): catalogue order, "Composer" opens the plate composer (rail entry on the kiosk, chip on the phone menu), a category without orderable item is hidden on both (the empty-category message is gone). The kiosk menu rail shows "Mes favoris" under the same condition as the kiosk home (QR login, or regular with history). `catalogParity.e2e` checks that both expose the same categories and products. Remaining device differences and their justification: `docs/reponse-sujet-adaptation.md`, section 4, point 1.

**"Pour vous" tab and single suggestion engine (L34, 2026-12-04):** a "Pour vous" tab is the first entry of the kiosk rail and of the phone category chips, selected on arrival on the menu. Three placements share one engine and the same rules on both devices: `for-you` (standard: 3 popular compositions + 1 discovery, a dessert or else a formula; an observed affinity goes first; max 4), `after-add` (banner under the menu title right after a dish is added: drink if none in the cart, else dessert; protein topping in need-based mode; max 3), `checkout` (kiosk pay screen and phone recap: drink, else dessert; the duo offer, kiosk only, comes first and replaces the rest; max 3). Every suggestion carries a reason code and the id of its `SG-*` rule. "Non merci" (same size as add) records the suggestion kind in `declinedSuggestions`: it does not come back in the session (the tab is not emptied by it). Products excluded by a dietary filter never appear in "Pour vous" nor in any suggestion; they stay flagged in their own category (D9 unchanged). The debug panel lists displayed suggestions with reason and rule. `suggestAffinityProduct` was replaced by the `affinity` source; caps live in `THRESHOLDS.suggestions`. Profile-specific strategies are L35. Hurried journey (#23) untouched, except that a dish added from "Pour vous" goes to payment like one from "Populaires".

**Profile-specific suggestion strategies (L35, 2026-12-04):** each user-model facet turns on one suggestion strategy through a user-axis rule writing a `UiConfig.content` flag: regular (`RU-suggest-usual`, identity: dishes already ordered first in "Pour vous", the usual add-on such as parmesan after a dish, at most 1 at checkout as RU2), guided (`RU-suggest-guided`, accepted help or language other than French: 3 signature dishes each with a short explanation, one choice after a dish, nothing at checkout), group (`RU-suggest-group`, party accompanied: compositions of another tendency "to vary", a drink for each while drinks < dishes, duo offer first at checkout), protein (`RU-suggest-protein`, protein affinity or protein nutrition display unless nutrition controls were dismissed: most protein compositions, chicken topping, Greek yoghurt dessert), tendency (`RU-suggest-tendency`, observed vegetarian/meat tendency, D4: same-tendency compositions and topping). The hurried strategy (`suggestHurried`, 1/0/0) is data only: no rule sets it, #23 will. The standard strategy always applies last; dietary filters, cart and refusals still come first. Strategy changes follow the applied UiConfig, so they take effect at step boundaries. "Pour vous" tiles show why each dish is there (about the dish, never the customer). The debug panel shows each displayed suggestion's strategy and facet. Shared dishes are not possible (no such products in the catalogue). New facts: `nutritionDisplay`, `foodTendency`. Russian strings need a native review.

**Profile-driven controls (L32, team decision of 2026-12-04):** the standard UI shows neither the kcal/protein switch, nor protein mode, nor the dietary filter panel at the top of choice screens. `UiConfig.content.nutritionControls` is set by rules on an inferred protein affinity, a guided non-French customer, accepted help (RU5) or an explicit kcal/protein choice (from the "?" help, which always keeps the switch); "Masquer" (`nutritionControlsDismissed`) wins over all of them and also clears `showNutrition`. `content.dietaryControls` turns the discreet, always-visible "Allergènes" access into the "Filtres alimentaires" panel when the customer has already used the filters in the session or chose gluten-free pasta; no rule ever ticks a filter or infers an allergy or diet. Toppings show kcal by default only when nutrition controls are on. Account preferences do not exist yet (no API field), so the "account" triggers of the issue are not implemented. The debug panel explains each control.

### 20.2 Benchmark findings to apply (details and evidence in `docs/benchmark-bornes.md`)

Observed on Burger King France web Click & Collect with REA and a browser (2026-12-03, no account, no order), plus KFC France's menu structure; kiosk-only behaviour comes from published guidelines, not observation.

- **Start (L28):** the order starts with the pickup/eat-in choice; guidelines put "Touch to order" plus the language choice on the attract screen and keep the language reachable on every screen. Consumer guides claim McDonald's asks language first: unverified and contradicted.
- **Cart (L29):** while browsing only a compact bar "Mon panier (n) • total"; a toast confirms each addition; the detailed list, quantity edits and extra suggestions appear only on the review page before payment.
- **Suggestions (L34, L35):** three moments on one order: on the product page before adding ("Dans un menu ?" toggle + "Et autre chose ?" list), an interstitial of desserts when opening the cart with a full-width "Non merci", and a non-blocking strip of 5 products on the cart page. Promoted categories come first ("Nouveautés", "Bons Plans", "À partager"; KFC "Les + populaires"). No personalisation without an account. Guidelines: at most 3 suggestion cards, one suggestion screen per order, decline button the same size as accept, never suggest what is already in the cart. Our differentiator: a "Pour vous" tab whose content, and the number of suggestion moments, depend on the detected profile.
- **Nutrition (L32):** no kcal on tiles; nutrition, ingredients and allergens on demand from the product page; a discreet "Allergènes" filter button on each category; explicit chips Poulet / Bœuf / Poisson / Veggie.
- **Inactivity (L26):** not observable on the web; guideline 60-120 s timeout with a warning of at least 20 s and an "I need more time" button. Recommended: 60 s standard, 120 s guided, 20 s warning.
- **Group (L33):** no "are you several?" question anywhere; sharing products have their own category.

Unverified and to measure in a restaurant (list in `docs/benchmark-bornes.md` section 5): real kiosk start screen, real inactivity delays, kiosk suggestions.

### 20.3 How agents should use it

- Read `docs/benchmark-bornes.md` before working on #52 and #54-#61, and follow its recommendation for the lot unless a team decision says otherwise.
- Keep the distinction observed / documented / unverified when citing it in docs or in the oral.
- Never copy brand names, logos, photos or wording of these chains into the app. The REA evidence bundle (with brand screenshots) is in `adapt/benchmark-evidence/`, outside the repo: never commit it.
- To extend the benchmark with REA: `capture_browser_scenario` with `browser: {mode: "launch", executable_path: "C:\Program Files\Google\Chrome\Application\chrome.exe"}`, locators of kind `role`, `css` or `test_id`, `capture: {after_each_step: ["screenshot"], at_end: ["accessibility"]}`, `detail: "summary"`, and `timeout_ms` on every step. Burger King deep links: `/commande/K0407/choix-retrait`, `/commande/K0407/a-emporter/catalogue/cc-burger`, `/commande/K0407/a-emporter/panier`; the cookie banner reject button is `#onetrust-reject-all-handler`. Public flows only: no account, no order, no payment, no bot-protection bypass.
