// Compact recipe builder for the extra healthy recipes. Ids look like "pizza-x4".
export const SP = ['to taste|salt|A', 'to taste|black pepper|A'];
export const M = (craving, n, level, name, time, servings, ing, steps) => ({
  id: `${craving}-x${n}`, craving, level, name, time, servings,
  ingredients: ing.map((s) => { const [amount, item, aisle] = s.split('|'); return { amount, item, aisle }; }),
  steps,
});
