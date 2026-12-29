---
name: pastalavista-design
description: Implement or review PastaLaVista kiosk and phone screens against the approved La recette maison (F) identity, including adaptive presentation, culinary controls and visual regression checks.
---

# La recette maison

Read the repository conventions and inspect apps/web/src/ui/tokens.css, culinary.css and recipe.css. The kiosk uses a portrait design space with two menu columns. The phone uses rows. Preserve the existing React state and domain hooks, the two distinct QR flows and each device's navigation.

- Use the double wine rule, local Fraunces italic headings and Nunito Sans interaction text. Use the Cyrillic fallback for Russian. Keep prices and safety-critical information in plain text. Check the three i18n dictionaries.
- Use Button's leaf shape to act, PennePanel to frame a shortcut, ParmesanBadge to mark an extra. Put decoration behind or inside a complete native target. An outlined leaf for a secondary choice is appropriate. A clipped hit area or a colour-only selection is not.
- Read steps from useComposer. SpaghettiProgress must allow the conditional review step. Preserve aria-current, data-signal, data-sense-back, data-compose-step and tutorial anchors.
- Pino is supplemental. Keep help and recovery instructions usable without it. Respect the session controls, accepted express mode, reduced motion, large type, dark and high contrast together. Keep the ingredient summary textual.
- Reuse credited photos from assets/products and keep unrelated art outside its WebP glob. Keep QR quiet zones white. Never capture live credentials.
- Check keyboard focus, touch targets after transforms (72 CSS px at the kiosk, 44 on mobile), text wrapping, price visibility and both bars. Run npm test and npm run test:browser -w apps/web with a local Playwright browser. Inspect screenshots before accepting a new baseline. Check physical reach and scanning separately.
