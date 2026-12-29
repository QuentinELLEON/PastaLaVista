import type { ProductAllergen } from '@pastalavista/shared';

// Croquis au trait. Le nom de l'allergène accompagne toujours son dessin.
const drawings: Record<ProductAllergen['code'], string> = {
  gluten:
    'M5 44 31 18M31 18Q29 7 42 5Q43 17 31 18ZM24 25Q15 20 21 9Q30 14 24 25ZM16 33Q7 28 12 17Q21 22 16 33ZM24 25Q29 34 40 28Q35 19 24 25ZM16 33Q21 42 32 37Q27 28 16 33Z',
  crustaceans:
    'M14 9C33 0 46 14 40 29Q35 42 21 38L13 43 14 30 21 34Q31 34 29 24Q7 28 5 12L14 9ZM15 15h1M19 8Q16 1 4 6M25 21l8-12M28 24l13-4M29 30l9 5M12 23l-2 5M18 25v5',
  eggs: 'M5 28C5 15 13 5 19 5S33 18 33 28C33 48 5 48 5 28ZM12 25q0-5 4-9M30 13Q39 9 43 28Q45 44 27 40',
  fish: 'M5 24Q18 6 35 20L44 12V36L35 28Q18 42 5 24ZM15 15Q22 24 15 33M12 22h1M22 18l3-7 7 6M23 23l6 1-5 4',
  peanuts:
    'M22 10C32-3 49 12 39 23Q29 28 26 37C17 51 0 37 8 25Q19 20 22 10ZM17 28q-6 2-4 7m17-22q5-4 7 2M17 20l11 10',
  soy: 'M6 38Q7 10 39 7Q48 25 28 36Q16 42 6 38ZM6 38l-3 6M13 30a4 4 0 1 0 8 0 4 4 0 1 0-8 0M22 21a4 4 0 1 0 8 0 4 4 0 1 0-8 0M31 14q3-4 6 0',
  milk: 'M17 5h14v6H17zM19 11v5Q12 23 12 28v12q0 3 3 3h18q3 0 3-3V28q0-5-7-12v-5M12 26q6-4 12 0t12 0M18 31v6',
  'tree-nuts':
    'M24 7C6 3 2 32 19 42L24 45 29 42C46 32 42 3 24 7ZM24 7q-6 6 0 14t0 24M11 20l7-3-1-6M11 30l6-3 2 6M31 16l5 4M31 24l4 4-5 6',
  celery:
    'M15 42l-4-25M34 17l-3 25H15M21 36 18 18M26 36l2-18M10 19C0 18 4 7 12 11Q10 1 19 6L23 14Q23 1 32 5L32 11C43 5 45 20 34 19',
  mustard:
    'M12 17h24l3 22q0 4-4 4H13q-4 0-4-4ZM19 17l3-13h4l3 13M11 25h26M10 36h28M22 30h1M27 32h1',
  sesame:
    'M9 9Q25 12 19 23Q9 28 9 9ZM35 5Q43 22 31 21Q22 18 35 5ZM8 40Q10 23 20 30Q25 40 8 40ZM28 27Q44 26 41 39Q32 44 28 27Z',
  sulphites:
    'M15 5h11v6H15zM17 11v10l-6 7v15h19V28l-6-7V11M11 31h19M11 38h19M37 9q-10 14 0 14t0-14Z',
  lupin:
    'M24 44V12M24 36Q17 26 6 31Q11 42 24 36ZM24 30Q37 19 43 28Q36 36 24 30ZM24 24Q4 17 13 12Q18 10 24 19Q30 5 36 12Q40 18 24 24ZM24 14Q14 5 24 3Q34 5 24 14Z',
  molluscs:
    'M18 39 6 25Q0 16 10 14Q8 6 18 8Q24 1 30 8Q40 6 38 14Q48 16 42 25L30 39ZM18 39l-2 4h16l-2-4M10 14l10 19M18 8l5 25M30 8l-4 25M38 14l-9 19',
};
export function DietaryIcon({ code }: { code: ProductAllergen['code'] }) {
  return (
    <svg
      className="diet-art"
      aria-hidden="true"
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={drawings[code]} />
    </svg>
  );
}
