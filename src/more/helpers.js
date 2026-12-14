// Compact recipe builder for the extra healthy recipes. Ids look like "pizza-x4".
export const SP = ['to taste|salt|A', 'to taste|black pepper|A'];
export const M = (craving, n, level, name, time, servings, ing, steps) => ({
  id: `${craving}-x${n}`, craving, level, name, time, servings,
  ingredients: ing.map((s) => { const [amount, item, aisle] = s.split('|'); return { amount, item, aisle }; }),
  steps,
});

// Comfort set extras: ids c-<craving>-x<n>
export const CM = (craving, n, level, name, time, servings, ing, steps) => ({
  ...M(craving, n, level, name, time, servings, ing, steps), id: `c-${craving}-x${n}`,
});
