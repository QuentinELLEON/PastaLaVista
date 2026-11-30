import { ALLERGEN_CODES } from '@pastalavista/shared';
import { DIET_FILTERS, EMPTY_DIETARY_FILTERS, hasDietaryFilters } from '../../shared/dietary';
import { useSession } from '../../state/SessionProvider';
import { Button } from './Button';

function toggle<T>(values: readonly T[], value: T): T[] {
  return values.includes(value) ? values.filter((entry) => entry !== value) : [...values, value];
}

export function DietaryControls() {
  const {
    state: { dietaryFilters: filters },
    dispatch,
    t,
  } = useSession();
  const count = filters.avoidedAllergens.length + filters.diets.length;
  return (
    <details className="diet-controls" data-sense-ignore>
      <summary>
        {t('diet.filters')}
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
