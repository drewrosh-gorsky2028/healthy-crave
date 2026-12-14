// Auto-tags for recipes, worked out from the ingredient list.
// proteinPerServing: a rough estimate in grams. High protein = about 25 g or more per serving.
// antiInflammatory: lots of anti-inflammatory foods (fish, greens, berries, olive oil, turmeric, ginger,
// beans, nuts...) and little that drives inflammation (fried food, added sugar, processed meat, cream).

const n = (s) => {
  if (!s) return 0;
  const t = String(s).replace(/½/g, ' 0.5').replace(/¼/g, ' 0.25').replace(/¾/g, ' 0.75').replace(/⅓/g, ' 0.33').replace(/⅔/g, ' 0.67').replace(/⅛/g, ' 0.125');
  const m = t.match(/(\d+(?:\.\d+)?)(?:\s+(0\.\d+))?(?:\s*\/\s*(\d+))?/);
  if (!m) return 0;
  let v = parseFloat(m[1]);
  if (m[2]) v += parseFloat(m[2]);
  if (m[3]) v = v / parseFloat(m[3]);
  return v;
};

// [match, grams of protein per unit]. Units: lb, oz, cup, can, each, scoop, tbsp, block(14oz).
const PROTEIN = [
  [/chicken|turkey|beef|steak|pork|lamb|ribeye|chuck|carnitas|bison|lobster|crab|shrimp|salmon|tuna|cod|fish|tilapia|halibut|scallop/, { lb: 100, oz: 6.5, cup: 38, can: 30, each: 30, fillets: 30, fillet: 30, breast: 45, breasts: 45, thighs: 22, thigh: 22, drumsticks: 13, tenders: 12, wings: 6, whole: 150 }],
  [/bacon|sausage|pepperoni|salami|chorizo|\bham\b/, { lb: 60, oz: 4, slices: 3, slice: 3 }],
  [/eggs?\b/, { each: 6 }],
  [/greek yogurt|skyr/, { cup: 23, tbsp: 1.5 }],
  [/cottage cheese/, { cup: 25 }],
  [/protein powder|protein pasta/, { scoop: 22, oz: 6 }],
  [/chickpea pasta|lentil pasta/, { oz: 6 }],
  [/tofu|tempeh/, { oz: 2.5, block: 35, each: 35 }],
  [/lentils|black beans|chickpeas|kidney beans|pinto beans|white beans|cannellini|refried beans|edamame/, { can: 20, cup: 15 }],
  [/mozzarella|cheddar|parmesan|cheese|paneer|feta/, { cup: 25, oz: 7, slices: 5, slice: 5 }],
  [/peanut butter|almond butter/, { tbsp: 3.5 }],
  [/nutritional yeast/, { tbsp: 2.5, cup: 32 }],
  [/quinoa/, { cup: 24 }],
];

const unitOf = (amount, item) => {
  const a = String(amount || '').toLowerCase();
  if (/\blbs?\b|pound/.test(a)) return 'lb';
  if (/\boz\b|ounce/.test(a)) return 'oz';
  if (/\bcups?\b/.test(a)) return 'cup';
  if (/\bcans?\b/.test(a)) return 'can';
  if (/\bscoops?\b/.test(a)) return 'scoop';
  if (/\btbsps?\b|tablespoon/.test(a)) return 'tbsp';
  if (/\bslices?\b/.test(a)) return 'slices';
  if (/\bblock\b/.test(a)) return 'block';
  const it = String(item || '').toLowerCase();
  for (const u of ['breast', 'thighs', 'drumsticks', 'tenders', 'wings', 'fillets', 'whole']) if (it.includes(u)) return u;
  return 'each';
};

export function proteinPerServing(r) {
  if (!r?.ingredients?.length) return 0;
  let g = 0;
  for (const ing of r.ingredients) {
    const item = String(ing.item || '').toLowerCase();
    if (/broth|stock|sauce|powder(?!.*protein)|seasoning|bouillon|oil|dressing|ranch/.test(item) && !/protein powder/.test(item)) continue;
    const row = PROTEIN.find(([re]) => re.test(item));
    if (!row) continue;
    const table = row[1];
    let unit = unitOf(ing.amount, item);
    if (table[unit] == null) unit = table.each != null ? 'each' : Object.keys(table)[0];
    const qty = n(ing.amount) || 1;
    g += qty * table[unit];
  }
  return Math.round(g / Math.max(1, +r.servings || 1));
}

const GOOD = [
  /salmon|sardine|mackerel|trout|tuna|cod|white fish|halibut|anchov/, /turmeric/, /ginger/, /garlic/,
  /olive oil|avocado oil/, /avocado/, /spinach|kale|arugula|chard|greens|romaine|bok choy|collard|lettuce/,
  /broccoli|cauliflower|cabbage|brussels/, /berries|blueberr|strawberr|raspberr|cherr/,
  /walnut|almond|pecan|pistachio|cashew|chia|flax|hemp|pumpkin seeds|sesame seeds/,
  /lentil|chickpea|black beans|white beans|kidney beans|edamame|cannellini/,
  /tomato/, /sweet potato/, /beet/, /bell pepper|red pepper/, /onion|shallot|green onion|leek/,
  /quinoa|brown rice|oats|buckwheat/, /green tea|matcha|hibiscus/, /cinnamon/, /rosemary|oregano|thyme|basil|parsley|cilantro|mint|dill/,
  /lemon|lime/, /mushroom/, /pineapple|mango|orange|watermelon/, /cocoa|cacao|dark chocolate/, /tahini|hummus/,
  /cumin|coriander|garam masala|curry powder|cayenne|chili/, /zucchini|squash|carrot|celery|cucumber|asparagus|green beans/,
];
const BAD = [
  /oil for frying|frozen fries|tortilla chips|potato chips/, /\bsugar\b|powdered sugar|condensed milk|syrup(?!.*maple)|caramel|hot fudge|sprinkles|candy|cookie|brownie|marshmallow/,
  /cola|soda|root beer|dr pepper|lemonade/, /bacon|sausage|pepperoni|salami|chorizo|\bham\b|hot dog/,
  /heavy cream|half-and-half|whipped cream|cream cheese|american cheese|ice cream|butter\b(?! lettuce)/,
  /\bflour\b(?!.*(almond|coconut|chickpea|oat))|white bread|buns|tortillas?\b(?!.*corn)|pizza dough|puff pastry|biscuits|waffles|wonton/,
  /mayo|ranch|alfredo|queso/,
];

export function inflammationScore(r) {
  if (!r?.ingredients?.length) return 0;
  const items = r.ingredients.map((i) => String(i.item || '').toLowerCase());
  const good = GOOD.filter((re) => items.some((i) => re.test(i) && !/powder$/.test(i) || re.test(i))).length;
  const bad = BAD.reduce((t, re) => t + items.filter((i) => re.test(i)).length, 0);
  return good - bad * 2;
}

export const isHighProtein = (r) => proteinPerServing(r) >= 25;
export const isAntiInflammatory = (r) => (r.tags || []).includes('antiinf') || inflammationScore(r) >= 5;

export const GOALS = [
  { id: 'protein', label: 'High protein', test: isHighProtein },
  { id: 'antiinf', label: 'Anti-inflammatory', test: isAntiInflammatory },
];
export const matchesGoals = (r, goals = []) => goals.every((g) => GOALS.find((x) => x.id === g)?.test(r) ?? true);
