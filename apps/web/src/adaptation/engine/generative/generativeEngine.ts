import type { UiConfig } from '@pastalavista/shared';
import type { Context } from '../../context/types';
import { StaticRulesEngine, type AdaptationEngine, type Explanation } from '../engine';
import { addedSettings } from './freeSettings';
import { searchBestUi, type UiSearch } from './search';
import { validateGenerated } from './validate';

/**
 * Moteur avec génération d'IHM : part de l'IHM des règles (dispositif, accessibilité, langue et
 * réponses du client), ajoute les aides choisies par coût, et revient aux règles au moindre doute.
 */
export class GenerativeUiEngine implements AdaptationEngine {
  constructor(
    private readonly rules: AdaptationEngine = new StaticRulesEngine(),
    private readonly search: UiSearch = searchBestUi,
  ) {}

  decide(context: Context, previous?: UiConfig): UiConfig {
    return this.explain(context, previous).config;
  }

  explain(context: Context, previous?: UiConfig): Explanation {
    const baseline = this.rules.explain?.(context) ?? {
      config: this.rules.decide(context),
      firedRuleIds: [],
    };
    const fallback = (rejected: string): Explanation => ({
      ...baseline,
      generation: { added: [], rejected },
    });
    try {
      const proposal = this.search(baseline.config, context, previous);
      const checked = validateGenerated(proposal, baseline.config, context);
      if (!checked.ok) return fallback(checked.reason);
      const added = addedSettings(baseline.config, checked.config);
      return { ...baseline, config: checked.config, generation: { added, rejected: null } };
    } catch (error) {
      return fallback(`erreur du générateur : ${String(error)}`);
    }
  }
}
