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
  [/bacon|sausage|pepperoni|salami|chorizo|\bham\b/, { lb: 60, oz: 4, slices: 3, slice: 3 }],
  [/chicken|turkey|beef|steak|pork|lamb|ribeye|chuck|carnitas|bison|lobster|crab|shrimp|salmon|tuna|cod|fish|tilapia|halibut|scallop/, { lb: 100, oz: 6.5, cup: 38, can: 30, each: 30, fillets: 30, fillet: 30, breast: 45, breasts: 45, thighs: 22, thigh: 22, drumsticks: 13, tenders: 12, wings: 6, whole: 150 }],
  [/eggs?\b/, { each: 6 }],
  [/greek yogurt|skyr/, { cup: 23, tbsp: 1.5, scoop: 12 }],
  [/cottage cheese/, { cup: 25 }],
  [/protein powder|protein pasta/, { scoop: 22, oz: 6 }],
  [/chickpea pasta|lentil pasta/, { oz: 6 }],
  [/tofu|tempeh/, { oz: 2.5, block: 35, each: 35 }],
  [/lentils|black beans|chickpeas|kidney beans|pinto beans|white beans|cannellini|refried beans|edamame/, { can: 20, cup: 15 }],
  [/mozzarella|cheddar|parmesan|cheese|paneer|feta/, { cup: 25, oz: 7, slices: 5, slice: 5, tbsp: 2 }],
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
    if (table[unit] == null) { if (unit === 'each' && table.lb) unit = 'lb'; else continue; }
    const qty = n(ing.amount) || 1;
    g += qty * table[unit];
  }
  return Math.round(g / Math.max(1, +r.servings || 1));
}

// Anti-inflammatory foods, with why they help.
const GOOD = [
  [/salmon|sardine|mackerel|trout|tuna|cod|white fish|halibut|anchov/, 'omega-3 fats'],
  [/turmeric/, 'curcumin'], [/ginger/, 'gingerols'], [/garlic/, 'allicin'],
  [/olive oil|avocado oil/, 'healthy fats and polyphenols'], [/avocado(?! oil|-oil)/, 'healthy fats'],
  [/spinach|kale|arugula|chard|greens|romaine|bok choy|collard|lettuce/, 'leafy greens'],
  [/broccoli|cauliflower|cabbage|brussels/, 'sulforaphane'], [/berries|blueberr|strawberr|raspberr|cherr/, 'antioxidants'],
  [/walnut|almond(?! milk)|pecan|pistachio|cashew|chia|flax|hemp|pumpkin seeds|sesame seeds/, 'omega-3s and vitamin E'],
  [/lentil|chickpea|black beans|white beans|kidney beans|edamame|cannellini/, 'fiber'],
  [/tomato/, 'lycopene'], [/sweet potato/, 'beta-carotene'], [/beet/, 'betalains'], [/bell pepper/, 'vitamin C'],
  [/onion|shallot|leek/, 'quercetin'], [/quinoa|brown rice|\boats\b|oat flour|buckwheat/, 'whole grains'],
  [/green tea|matcha|hibiscus/, 'polyphenols'], [/cinnamon/, 'antioxidants'],
  [/rosemary|oregano|thyme|basil|parsley|cilantro|mint|dill/, 'herbs'], [/lemon|lime/, 'vitamin C'],
  [/mushroom/, 'antioxidants'], [/pineapple/, 'bromelain'], [/mango|orange|watermelon/, 'vitamin C'],
  [/cocoa|cacao|dark chocolate/, 'flavanols'], [/tahini|hummus/, 'healthy fats'],
  [/cumin|coriander|garam masala|curry powder|cayenne|chili|red pepper flakes/, 'spices'],
  [/zucchini|squash|carrot|celery|cucumber|asparagus|green beans/, 'veggies'],
];
const BAD = [
  /oil for frying|frozen fries|tortilla chips|potato chips/, /\bsugar\b|powdered sugar|condensed milk|syrup(?!.*maple)|caramel|hot fudge|sprinkles|candy|cookie|brownie|marshmallow/,
  /cola|soda|root beer|dr pepper|lemonade/, /bacon|sausage|pepperoni|salami|chorizo|\bham\b|hot dog/,
  /heavy cream|half-and-half|whipped cream|cream cheese|american cheese|ice cream|butter\b(?! lettuce)/,
  /\bflour\b(?!.*(almond|coconut|chickpea|oat))|white bread|buns|tortillas?\b(?!.*corn)|pizza dough|puff pastry|biscuits|waffles|wonton/,
  /mayo|ranch|alfredo|queso/,
];
const SKIP = /salt|sauce|powder$|seasoning|water|broth/;

// The anti-inflammatory ingredients in a recipe: [{ item, why }]
export function antiFoods(r) {
  const out = [];
  for (const ing of r?.ingredients || []) {
    const it = String(ing.item || '').toLowerCase();
    if (/salt|black pepper|white pepper/.test(it)) continue;
    const hit = GOOD.find(([re]) => re.test(it));
    if (hit && !out.some((o) => o.item.toLowerCase() === it)) out.push({ item: ing.item, why: hit[1] });
  }
  return out;
}

export function inflammationScore(r) {
  if (!r?.ingredients?.length) return 0;
  const items = r.ingredients.map((i) => String(i.item || '').toLowerCase());
  const good = GOOD.filter(([re]) => items.some((i) => re.test(i))).length;
  const bad = BAD.reduce((t, re) => t + items.filter((i) => re.test(i)).length, 0);
  return good - bad * 2;
}

// Rough calories. [match, kcal per unit]; unknown items (spices, herbs) count as 0.
const CAL = [
  [/oil for frying/, { cup: 120 }],
  [/olive oil|avocado oil|coconut oil|sesame oil|\boil\b|truffle oil/, { tbsp: 120, tsp: 40, cup: 1900 }],
  [/butter(?! lettuce)|ghee/, { tbsp: 100, cup: 1600 }],
  [/peanut butter|almond butter|tahini/, { tbsp: 95, cup: 1500 }],
  [/mayo|aioli/, { tbsp: 90, cup: 1400 }],
  [/heavy cream|coconut cream/, { tbsp: 50, cup: 800, can: 800 }],
  [/light coconut milk/, { cup: 150, can: 220 }], [/coconut milk/, { cup: 450, can: 550, tbsp: 30 }],
  [/cashew cream/, { cup: 400 }], [/sour cream|cream cheese/, { tbsp: 30, cup: 450, oz: 100 }],
  [/greek yogurt|coconut yogurt|\byogurt|tzatziki/, { cup: 140, tbsp: 9, scoop: 70 }], [/cottage cheese/, { cup: 200 }],
  [/milk|half-and-half/, { cup: 100, tbsp: 7 }],
  [/ice cream|frozen yogurt/, { scoop: 140, scoops: 140, cup: 270, pint: 1000 }],
  [/parmesan/, { cup: 430, tbsp: 22, oz: 110 }],
  [/cheese|mozzarella|cheddar|provolone|feta|ricotta|paneer|gruyère|curds|pepper jack|monterey/, { cup: 400, oz: 100, slices: 80, slice: 80, tbsp: 25 }],
  [/eggs?\b/, { each: 72 }],
  [/bacon/, { slices: 45, slice: 45 }], [/sausage|chorizo|carnitas/, { lb: 1200, oz: 75 }],
  [/pepperoni|salami/, { oz: 140 }],
  [/ground beef|beef chuck|ribeye|pork belly/, { lb: 1100, oz: 70 }],
  [/lean ground beef|flank steak|steak|beef|lamb|pork tenderloin/, { lb: 800, oz: 50, each: 250 }],
  [/chicken wings/, { lb: 900 }], [/chicken thighs?/, { lb: 650, each: 160 }], [/drumsticks/, { each: 110, lb: 700 }],
  [/whole chicken/, { each: 1600 }], [/chicken pieces/, { lb: 800 }],
  [/chicken breast|chicken tenders|ground chicken|ground turkey|cooked chicken|chicken|turkey/, { lb: 550, oz: 35, cup: 230, each: 230, breast: 230 }],
  [/salmon|tuna|trout/, { lb: 800, oz: 50, each: 300, fillets: 300 }],
  [/white fish|cod|tilapia|halibut/, { lb: 450, oz: 28, each: 150, fillets: 150 }],
  [/shrimp|crab|lobster|scallop/, { lb: 450, oz: 28, each: 25 }],
  [/smoked salmon/, { oz: 35 }],
  [/tofu|tempeh/, { oz: 22, block: 300 }],
  [/lentil pasta|chickpea pasta|protein pasta/, { oz: 100, lb: 1600 }],
  [/pasta|spaghetti|penne|macaroni|fettuccine|linguine|rotini|cavatappi|noodles/, { oz: 100, lb: 1600, cup: 220 }],
  [/cooked .*rice|cooked quinoa|sushi rice(?=.*cooked)/, { cup: 210 }],
  [/rice|quinoa|arborio/, { cup: 680 }],
  [/oat flour|rolled oats|oats/, { cup: 400 }], [/almond flour/, { cup: 640 }], [/coconut flour/, { cup: 480 }],
  [/chickpea flour/, { cup: 360 }], [/flour|cornstarch/, { cup: 455, tbsp: 30 }],
  [/breadcrumbs|panko/, { cup: 400, tbsp: 25 }],
  [/pizza dough/, { lb: 1100 }], [/buns|rolls|bread|pita|naan|flatbreads/, { each: 170, slices: 90 }],
  [/tortilla chips|chips/, { bag: 1400, cup: 140 }], [/tortillas|tostada|taco shells|wonton/, { each: 70 }],
  [/honey|maple syrup|agave|sugar|syrup|caramel|hot fudge|date caramel/, { tbsp: 55, cup: 800, tsp: 18 }],
  [/chocolate chips|dark chocolate/, { cup: 800, tbsp: 70 }],
  [/cookies|brownies|donut|waffles|biscuits|puff pastry|cookie dough/, { each: 150, sheet: 1000, can: 1200 }],
  [/condensed milk/, { can: 1300 }],
  [/cola|root beer|soda|dr pepper|lemonade|juice/, { can: 150, cup: 110 }],
  [/walnuts|almonds|pecans|cashews|peanuts|pistachios|seeds|chia/, { cup: 800, tbsp: 50 }],
  [/avocado|guacamole/, { each: 240, cup: 380 }],
  [/hummus/, { cup: 400, tbsp: 25 }], [/pesto/, { tbsp: 80, cup: 1200 }],
  [/ranch|dressing|caesar/, { tbsp: 70, cup: 1100 }],
  [/beans|chickpeas|lentils|edamame/, { can: 350, cup: 220 }],
  [/potatoes|sweet potato|plantain|potato/, { each: 160, lb: 350, bag: 1000 }],
  [/frozen fries/, { bag: 1800 }],
  [/bananas?/, { each: 105 }], [/mango|pineapple|berries|strawberries|blueberries|cherries|raspberries|apples?|watermelon|oranges|dates/, { cup: 80, each: 90 }],
  [/corn\b/, { cup: 130, each: 90 }], [/peas/, { cup: 120 }], [/squash purée|pumpkin purée|butternut/, { cup: 80 }],
  [/marinara|pizza sauce|tomato sauce|crushed tomatoes|diced tomatoes/, { cup: 70, can: 120, jar: 350 }],
  [/BBQ sauce|ketchup|teriyaki|hoisin|sweet chili|eel sauce/i, { tbsp: 30, cup: 450 }],
  [/protein powder/, { scoop: 120 }],
  [/granola/, { cup: 500, tbsp: 30 }],
  [/broccoli|cauliflower|spinach|kale|greens|lettuce|romaine|cabbage|zucchini|cucumber|celery|mushrooms|peppers?|onion|carrots?|tomato|green beans|asparagus|bok choy|eggplant/, { cup: 30, each: 30, lb: 120 }],
];

const unitOfCal = (amount, item) => {
  const a = String(amount || '').toLowerCase();
  const map = [[/\blbs?\b|pound/, 'lb'], [/\boz\b|ounce/, 'oz'], [/\bcups?\b/, 'cup'], [/\bcans?\b/, 'can'], [/\bscoops?\b/, 'scoop'], [/\btbsps?\b|tablespoon/, 'tbsp'], [/\btsps?\b|teaspoon/, 'tsp'], [/\bslices?\b/, 'slices'], [/\bblock\b/, 'block'], [/\bbag\b/, 'bag'], [/\bjar\b/, 'jar'], [/\bpint\b/, 'pint'], [/\bsheets?\b/, 'sheet']];
  for (const [re, u] of map) if (re.test(a)) return u;
  const it = String(item || '').toLowerCase();
  if (/breast/.test(it)) return 'breast';
  if (/fillets/.test(it)) return 'fillets';
  return 'each';
};

export function caloriesPerServing(r) {
  if (!r?.ingredients?.length) return 0;
  let k = 0;
  for (const ing of r.ingredients) {
    const item = String(ing.item || '').toLowerCase();
    if (/^(salt|black pepper|water|ice|sparkling water|club soda|cold water|hot water)\b/.test(item) || /to taste/.test(ing.amount || '')) continue;
    const row = CAL.find(([re]) => re.test(item));
    if (!row) continue;
    const table = row[1];
    let unit = unitOfCal(ing.amount, item);
    if (table[unit] == null) { if (table.each != null && unit === 'each') unit = 'each'; else continue; }
    k += (n(ing.amount) || 1) * table[unit];
  }
  return Math.round(k / Math.max(1, +r.servings || 1) / 10) * 10;
}

export const isHighProtein = (r) => proteinPerServing(r) >= 25;
export const isAntiInflammatory = (r) => (r.tags || []).includes('antiinf') || inflammationScore(r) >= 5;

export const GOALS = [
  { id: 'protein', label: 'High protein', test: isHighProtein },
  { id: 'antiinf', label: 'Anti-inflammatory', test: isAntiInflammatory },
];
export const matchesGoals = (r, goals = []) => goals.every((g) => GOALS.find((x) => x.id === g)?.test(r) ?? true);
