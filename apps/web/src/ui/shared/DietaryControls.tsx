import { ALLERGEN_CODES } from '@pastalavista/shared';
import { useUiConfig } from '../../adaptation/provider/AdaptationProvider';
import { DIET_FILTERS, EMPTY_DIETARY_FILTERS, hasDietaryFilters } from '../../shared/dietary';
import { useSession } from '../../state/SessionProvider';
import { Button } from './Button';

function toggle<T>(values: readonly T[], value: T): T[] {
  return values.includes(value) ? values.filter((entry) => entry !== value) : [...values, value];
}

/**
 * Filtres alimentaires. L'information sur les allergènes reste accessible à tout client : par
 * défaut un accès discret « Allergènes », en tête sous forme de panneau quand une règle le
 * propose (L32). Le contenu est le même ; seul le client coche un filtre.
 */
export function DietaryControls() {
  const {
    state: { dietaryFilters: filters },
    dispatch,
    t,
  } = useSession();
  const promoted = useUiConfig().content.dietaryControls;
  const count = filters.avoidedAllergens.length + filters.diets.length;
  return (
    <details
      className={`diet-controls${promoted ? '' : ' diet-controls--access'}`}
      data-sense-ignore
    >
      <summary>
        {t(promoted ? 'diet.filters' : 'diet.allergensAccess')}
        {count > 0 ? ` (${count})` : ''}
      </summary>
      <div className="diet-controls__content">
        <p>{t('diet.demo')}</p>
        <fieldset>
          <legend>{t('diet.avoid')}</legend>
          {ALLERGEN_CODES.map((allergen) => (
            <label key={allergen}>
              <input
                type="checkbox"
                checked={filters.avoidedAllergens.includes(allergen)}
                onChange={() =>
                  dispatch({
                    type: 'setDietaryFilters',
                    filters: {
                      ...filters,
                      avoidedAllergens: toggle(filters.avoidedAllergens, allergen),
                    },
                  })
                }
              />
              {t(`diet.allergen.${allergen}`)}
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>{t('diet.diets')}</legend>
          {DIET_FILTERS.map((diet) => (
            <label key={diet}>
              <input
                type="checkbox"
                checked={filters.diets.includes(diet)}
                onChange={() =>
                  dispatch({
                    type: 'setDietaryFilters',
                    filters: {
                      ...filters,
                      diets: toggle(filters.diets, diet),
                    },
                  })
                }
              />
              {t(`diet.tag.${diet}`)}
            </label>
          ))}
        </fieldset>
        {hasDietaryFilters(filters) ? (
          <Button
            onClick={() => dispatch({ type: 'setDietaryFilters', filters: EMPTY_DIETARY_FILTERS })}
          >
            {t('diet.clear')}
          </Button>
        ) : null}
      </div>
    </details>
  );
}
